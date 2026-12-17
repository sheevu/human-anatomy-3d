import React, { useMemo, useRef, useEffect, Suspense } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { ANATOMY_CATALOG, OrganId } from '../../data/anatomyCatalog';
import { GOVERNANCE_COLORS, VisualAttentionState } from '../../data/sampleHealthGraph';
import { BiomarkerVisualStatus, VISUAL_STATUS_RULES } from '../../data/biomarkerMap';

const extendMeshoptLoader = (loader: any) => {
  if (loader && typeof loader.setMeshoptDecoder === 'function') {
    loader.setMeshoptDecoder(MeshoptDecoder);
  }
};

export const GLB_ORGAN_CONFIG: Partial<
  Record<
    OrganId,
    {
      url: string;
      naturalColor: string;
      translucent?: boolean;
      opacity?: number;
    }
  >
> = {
  brain: {
    url: '/models/atlas/brain_lod2.glb',
    naturalColor: '#e58e99',
  },
  heart: {
    url: '/models/atlas/heart_lod2.glb',
    naturalColor: '#dc2626',
  },
  right_lung: {
    url: '/models/atlas/lungs_lod2.glb',
    naturalColor: '#38bdf8',
    translucent: true,
    opacity: 0.48,
  },
  liver: {
    url: '/models/atlas/liver_lod2.glb',
    naturalColor: '#d97706',
  },
  stomach: {
    url: '/models/atlas/stomach_lod2.glb',
    naturalColor: '#2dd4bf',
  },
  pancreas: {
    url: '/models/atlas/pancreas_lod2.glb',
    naturalColor: '#f59e0b',
  },
  right_kidney: {
    url: '/models/atlas/kidneys_lod2.glb',
    naturalColor: '#9f1239',
  },
  large_intestine: {
    url: '/models/atlas/intestines_lod2.glb',
    naturalColor: '#60a5fa',
  },
  spleen: {
    url: '/models/atlas/lymphatic_lod2.glb',
    naturalColor: '#a855f7',
  },
  ureters: {
    url: '/models/atlas/urinary_tract_lod2.glb',
    naturalColor: '#c084fc',
  },
};

/**
 * Subtle orbiting holographic particle highlight for 'elevated' status organs
 */
function ElevatedParticleHalo({
  center,
  colorHex,
}: {
  center: [number, number, number];
  colorHex: string;
}) {
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const count = 36;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = 0.08 + (i % 3) * 0.02;
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] = Math.sin(i * 1.7) * 0.045;
      arr[i * 3 + 2] = Math.sin(a) * r;
    }
    return arr;
  }, []);

  useFrame((state) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y = state.clock.getElapsedTime() * 1.1;
    }
  });

  return (
    <points ref={pointsRef} position={center}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        color={colorHex}
        size={0.008}
        transparent
        opacity={0.85}
        sizeAttenuation
      />
    </points>
  );
}

interface RealGlbOrganProps {
  organId: OrganId;
  url: string;
  naturalColor: string;
  translucent?: boolean;
  defaultOpacity?: number;
  visualState: VisualAttentionState;
  labStatus?: BiomarkerVisualStatus | null;
  hasAnyLabData?: boolean;
  isSelected: boolean;
  isHovered: boolean;
  isDimmed: boolean;
  explodeFactor: number;
  clipPlane: THREE.Plane | null;
  onSelect: (id: OrganId) => void;
  onHover: (id: OrganId | null) => void;
}

function RealGlbOrgan({
  organId,
  url,
  naturalColor,
  translucent = false,
  defaultOpacity = 0.96,
  visualState,
  labStatus = null,
  hasAnyLabData = false,
  isSelected,
  isHovered,
  isDimmed,
  explodeFactor,
  clipPlane,
  onSelect,
  onHover,
}: RealGlbOrganProps) {
  const { scene } = useGLTF(url, false, false, extendMeshoptLoader);
  const groupRef = useRef<THREE.Group>(null);
  const item = ANATOMY_CATALOG[organId];

  const { cloned, materials } = useMemo(() => {
    const clone = scene.clone(true);
    const mats: THREE.MeshPhysicalMaterial[] = [];
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        if (m.geometry && !m.geometry.attributes.normal) {
          m.geometry.computeVertexNormals();
        }
        const mat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(naturalColor),
          roughness: translucent ? 0.18 : 0.28,
          metalness: 0.05,
          clearcoat: translucent ? 0.85 : 0.55,
          clearcoatRoughness: 0.18,
          transparent: true,
          opacity: defaultOpacity,
          depthWrite: !translucent,
          clippingPlanes: clipPlane ? [clipPlane] : [],
          clipShadows: true,
        });
        m.material = mat;
        m.castShadow = true;
        m.receiveShadow = true;
        mats.push(mat);
      }
    });
    return { cloned: clone, materials: mats };
  }, [scene, naturalColor, translucent, defaultOpacity, clipPlane]);

  // Deterministic Lab Biomarker Status Color & Opacity Rules
  const effectiveRule = labStatus ? VISUAL_STATUS_RULES[labStatus] : null;
  const computedOpacity = useMemo(() => {
    if (isDimmed && !isSelected) return 0.10; // Dim unrelated organs to 10% opacity
    if (hasAnyLabData && !labStatus && !isSelected) return 0.35; // Unmapped organs remain in 35% ghost mode
    return defaultOpacity;
  }, [isDimmed, isSelected, hasAnyLabData, labStatus, defaultOpacity]);

  useEffect(() => {
    const targetHex = effectiveRule
      ? effectiveRule.colorHex
      : isSelected
      ? '#00f0ff'
      : visualState !== 'neutral' && visualState !== 'info'
      ? GOVERNANCE_COLORS[visualState].hex
      : naturalColor;

    const emissiveHex = effectiveRule
      ? effectiveRule.emissiveHex
      : isSelected
      ? '#0284c7'
      : visualState !== 'neutral'
      ? GOVERNANCE_COLORS[visualState].hex
      : isHovered
      ? '#38BDF8'
      : '#000000';

    materials.forEach((mat) => {
      mat.color.set(targetHex);
      mat.emissive.set(emissiveHex);
      mat.emissiveIntensity = isSelected
        ? 0.52
        : effectiveRule
        ? 0.36
        : visualState !== 'neutral'
        ? 0.24
        : isHovered
        ? 0.25
        : 0.05;
      mat.opacity = computedOpacity;
      mat.depthWrite = computedOpacity >= 0.9 && !translucent;
      mat.needsUpdate = true;
    });
  }, [
    materials,
    effectiveRule,
    isSelected,
    isHovered,
    computedOpacity,
    visualState,
    naturalColor,
    translucent,
  ]);

  useEffect(() => {
    return () => {
      materials.forEach((m) => m.dispose());
    };
  }, [materials]);

  // Real-time shader emissive pulse (1.0x optimal, 1.3x attention, 1.6x elevated) + explode lerp
  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();
    const [ex, ey, ez] = item.explodeVector;
    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, ex * explodeFactor, 0.14);
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, ey * explodeFactor, 0.14);
    groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, ez * explodeFactor, 0.14);

    if (effectiveRule && !isDimmed) {
      const pulse = 0.28 + Math.sin(t * 2.4 * effectiveRule.pulseSpeed) * 0.18;
      materials.forEach((mat) => {
        mat.emissiveIntensity = isSelected ? pulse + 0.22 : pulse;
      });
    }

    if (organId === 'heart') {
      const beat = 1 + Math.max(0, Math.sin(t * 7.2)) * 0.028;
      groupRef.current.scale.set(beat, beat, beat);
    } else if (organId === 'right_lung' || organId === 'left_lung') {
      const breath = 1 + Math.sin(t * 1.4) * 0.022;
      groupRef.current.scale.set(breath, 1 + (breath - 1) * 0.6, breath);
    } else if (organId === 'stomach' || organId === 'large_intestine') {
      const peristalsis = 1 + Math.sin(t * 2.1 + (organId === 'stomach' ? 0 : 1.5)) * 0.014;
      groupRef.current.scale.set(peristalsis, 1, peristalsis);
    }
  });

  return (
    <group>
      <group
        ref={groupRef}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(organId);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(organId);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onHover(null);
          document.body.style.cursor = 'default';
        }}
      >
        <primitive object={cloned} />
      </group>

      {effectiveRule?.particlesEnabled && !isDimmed && (
        <ElevatedParticleHalo
          center={[
            item.position[0] + item.explodeVector[0] * explodeFactor,
            item.position[1] + item.explodeVector[1] * explodeFactor,
            item.position[2] + item.explodeVector[2] * explodeFactor,
          ]}
          colorHex={effectiveRule.colorHex}
        />
      )}
    </group>
  );
}

interface OrganMeshProps {
  organId: OrganId;
  visualState: VisualAttentionState;
  labStatus?: BiomarkerVisualStatus | null;
  hasAnyLabData?: boolean;
  isSelected: boolean;
  isHovered: boolean;
  isDimmed: boolean;
  explodeFactor: number;
  clipPlane: THREE.Plane | null;
  crossSectionActive: boolean;
  onSelect: (id: OrganId) => void;
  onHover: (id: OrganId | null) => void;
}

export function OrganMesh(props: OrganMeshProps) {
  const glb = GLB_ORGAN_CONFIG[props.organId];
  if (!glb) return null;

  return (
    <Suspense fallback={null}>
      <RealGlbOrgan
        organId={props.organId}
        url={glb.url}
        naturalColor={glb.naturalColor}
        translucent={glb.translucent}
        defaultOpacity={glb.opacity ?? 0.96}
        visualState={props.visualState}
        labStatus={props.labStatus}
        hasAnyLabData={props.hasAnyLabData}
        isSelected={props.isSelected}
        isHovered={props.isHovered}
        isDimmed={props.isDimmed}
        explodeFactor={props.explodeFactor}
        clipPlane={props.clipPlane}
        onSelect={props.onSelect}
        onHover={props.onHover}
      />
    </Suspense>
  );
}
