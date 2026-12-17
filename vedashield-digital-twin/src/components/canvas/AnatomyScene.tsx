import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { CameraControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  ANATOMY_CATALOG,
  ORGAN_LIST,
  OrganId,
  REGION_PRESETS,
} from '../../data/anatomyCatalog';
import { OrganGovernanceSummary } from '../../data/sampleHealthGraph';
import { aggregateOrganLabStatuses, resolveLabReportRows } from '../../data/biomarkerMap';
import { useHealthExplorerStore } from '../../store/useHealthExplorerStore';
import { OrganMesh, GLB_ORGAN_CONFIG } from './OrganMesh';
import { CalloutOverlay } from './CalloutOverlay';

const extendMeshoptLoader = (loader: any) => {
  if (loader && typeof loader.setMeshoptDecoder === 'function') {
    loader.setMeshoptDecoder(MeshoptDecoder);
  }
};

/**
 * Real Z-Anatomy Human Silhouette with Fresnel Cyan Rim-Light Shader
 */
function RealFresnelBodyShell({ visible }: { visible: boolean }) {
  const { scene } = useGLTF('/models/atlas/body_lod2.glb', false, false, extendMeshoptLoader);

  const { cloned, material } = useMemo(() => {
    const clone = scene.clone(true);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color('#0c4a6e') },
        uRimColor: { value: new THREE.Color('#7dd3fc') },
        uOpacity: { value: 0.16 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform vec3 uRimColor;
        uniform float uOpacity;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.2);
          vec3 col = mix(uColor, uRimColor, fresnel);
          float alpha = clamp(uOpacity * 0.45 + fresnel * 0.65, 0.04, 0.85);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      blending: THREE.AdditiveBlending,
    });

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.material = mat;
        m.raycast = () => null;
      }
    });
    return { cloned: clone, material: mat };
  }, [scene]);

  useEffect(() => () => material.dispose(), [material]);
  if (!visible) return null;
  return <primitive object={cloned} />;
}

/**
 * Real Z-Anatomy Translucent Skeletal & Vascular Systems
 */
function RealSystemLayer({
  url,
  tintColor,
  opacity,
  preserveVertexColors = false,
  clipPlane,
}: {
  url: string;
  tintColor: string;
  opacity: number;
  preserveVertexColors?: boolean;
  clipPlane: THREE.Plane | null;
}) {
  const { scene } = useGLTF(url, false, false, extendMeshoptLoader);

  const { cloned, sharedMat } = useMemo(() => {
    const clone = scene.clone(true);
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(tintColor),
      roughness: 0.34,
      metalness: 0.08,
      transparent: opacity < 0.98,
      opacity,
      depthWrite: opacity >= 0.9,
      clippingPlanes: clipPlane ? [clipPlane] : [],
      clipShadows: true,
    });
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        if (!preserveVertexColors) {
          m.material = mat;
        } else {
          const orig = m.material as THREE.MeshStandardMaterial;
          if (orig) {
            orig.transparent = opacity < 0.98;
            orig.opacity = opacity;
            orig.clippingPlanes = clipPlane ? [clipPlane] : [];
          }
        }
        m.raycast = () => null;
      }
    });
    return { cloned: clone, sharedMat: mat };
  }, [scene, tintColor, opacity, preserveVertexColors, clipPlane]);

  useEffect(() => () => sharedMat.dispose(), [sharedMat]);
  return <primitive object={cloned} />;
}

interface AnatomySceneProps {
  healthGraph: Record<OrganId, OrganGovernanceSummary>;
}

function SceneInner({
  healthGraph,
  zoomDelta,
}: AnatomySceneProps & { zoomDelta: { seq: number; amount: number } }) {
  const controlsRef = useRef<CameraControls>(null);
  const {
    selectedOrganId,
    hoveredOrganId,
    activeRegionPreset,
    explodeFactor,
    ghostMode,
    clipPlane: clipConfig,
    crossSectionOrgans,
    layers,
    language,
    showCallouts,
    labReportRows,
    selectedBiomarkerId,
    hiddenOrgans,
    isolateMode,
    selectOrgan,
    setHoveredOrgan,
  } = useHealthExplorerStore();

  const evaluatedLabRows = useMemo(() => resolveLabReportRows(labReportRows), [labReportRows]);
  const organLabMap = useMemo(() => aggregateOrganLabStatuses(evaluatedLabRows), [evaluatedLabRows]);

  // Smooth Drei CameraControls flight to Organ or Region Preset
  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;

    if (selectedOrganId && ANATOMY_CATALOG[selectedOrganId]) {
      const wp = ANATOMY_CATALOG[selectedOrganId].cameraFocus;
      ctrl.setLookAt(
        wp.position[0],
        wp.position[1],
        wp.position[2],
        wp.target[0],
        wp.target[1],
        wp.target[2],
        true
      );
    } else {
      const preset = REGION_PRESETS[activeRegionPreset];
      ctrl.setLookAt(
        preset.cameraPos[0],
        preset.cameraPos[1],
        preset.cameraPos[2],
        preset.cameraTarget[0],
        preset.cameraTarget[1],
        preset.cameraTarget[2],
        true
      );
    }
  }, [selectedOrganId, activeRegionPreset]);

  useEffect(() => {
    if (zoomDelta.seq > 0 && controlsRef.current) {
      controlsRef.current.dolly(zoomDelta.amount, true);
    }
  }, [zoomDelta]);

  const threeClipPlane = useMemo(() => {
    if (!clipConfig.enabled) return null;
    if (clipConfig.axis === 'sagittal') {
      return new THREE.Plane(new THREE.Vector3(-1, 0, 0), clipConfig.offset);
    }
    if (clipConfig.axis === 'coronal') {
      return new THREE.Plane(new THREE.Vector3(0, 0, -1), clipConfig.offset);
    }
    return new THREE.Plane(new THREE.Vector3(0, -1, 0), clipConfig.offset);
  }, [clipConfig]);

  // Pre-seed featured overview callouts matching the reference layout on desktop
  const featuredOverviewIds: OrganId[] = ['right_lung', 'heart', 'liver', 'large_intestine'];

  const visibleOrgans = ORGAN_LIST.filter(
    (org) =>
      GLB_ORGAN_CONFIG[org.id] &&
      layers[org.systemLayer] &&
      !hiddenOrgans.includes(org.id) &&
      (!isolateMode || !selectedOrganId || selectedOrganId === org.id)
  );

  return (
    <>
      <color attach="background" args={['#091522']} />
      <ambientLight intensity={0.85} color="#f1f5f9" />
      <hemisphereLight args={['#bae6fd', '#08121e', 0.65]} />
      <directionalLight position={[2.2, 4.0, 3.8]} intensity={2.1} color="#ffffff" castShadow />
      <directionalLight position={[-2.8, 1.8, 2.5]} intensity={1.0} color="#7dd3fc" />
      <directionalLight position={[0, 2.5, -3.5]} intensity={1.3} color="#38BDF8" />

      {/* Subtle Spatial Coordinate Floor Grid */}
      <gridHelper args={[4.5, 28, '#164e63', '#0c2338']} position={[0, 0.25, 0]} />

      <CameraControls
        ref={controlsRef}
        makeDefault
        minDistance={0.28}
        maxDistance={3.2}
        dampingFactor={0.08}
      />

      {/* Glowing Fresnel Outer Human Silhouette */}
      <Suspense fallback={null}>
        <RealFresnelBodyShell visible={layers.skin} />
      </Suspense>

      {/* Real Translucent Ivory-Glass Skeleton */}
      {layers.skeletal && (
        <Suspense fallback={null}>
          <RealSystemLayer
            url="/models/atlas/skeleton_lod2.glb"
            tintColor="#cbd5e1"
            opacity={ghostMode ? 0.16 : 0.42}
            clipPlane={threeClipPlane}
          />
        </Suspense>
      )}

      {/* Real Arterial Crimson & Venous Blue Vascular Network */}
      {layers.vascular && (
        <Suspense fallback={null}>
          <RealSystemLayer
            url="/models/atlas/vascular_lod2.glb"
            tintColor="#ef4444"
            preserveVertexColors
            opacity={ghostMode ? 0.18 : 0.88}
            clipPlane={threeClipPlane}
          />
        </Suspense>
      )}

      {/* Interactive Modular Real GLB Organs */}
      {visibleOrgans.map((org) => {
        const summary = healthGraph[org.id];
        const organLab = organLabMap[org.id];
        const isSelected = selectedOrganId === org.id;
        const isHovered = hoveredOrganId === org.id;
        const isDimmed = ghostMode && Boolean(selectedOrganId) && !isSelected;
        const isFeaturedOverview = !selectedOrganId && featuredOverviewIds.includes(org.id);

        return (
          <React.Fragment key={org.id}>
            <OrganMesh
              organId={org.id}
              visualState={summary?.state || 'neutral'}
              labStatus={organLab?.status || null}
              hasAnyLabData={evaluatedLabRows.length > 0}
              isSelected={isSelected}
              isHovered={isHovered}
              isDimmed={isDimmed}
              explodeFactor={explodeFactor}
              clipPlane={threeClipPlane}
              crossSectionActive={Boolean(crossSectionOrgans[org.id])}
              onSelect={(id) => selectOrgan(id === selectedOrganId ? null : id)}
              onHover={setHoveredOrgan}
            />

            <CalloutOverlay
              organId={org.id}
              summary={summary}
              labRows={organLab?.rows || []}
              selectedBiomarkerId={selectedBiomarkerId}
              language={language}
              explodeFactor={explodeFactor}
              isSelected={isSelected}
              visible={Boolean(showCallouts && (isSelected || isHovered || isFeaturedOverview))}
              onSelect={(id) => selectOrgan(id)}
            />
          </React.Fragment>
        );
      })}
    </>
  );
}

export function AnatomyScene({ healthGraph }: AnatomySceneProps) {
  const [zoomDelta, setZoomDelta] = React.useState<{ seq: number; amount: number }>({ seq: 0, amount: 0 });

  return (
    <div className="relative w-full h-full bg-[#091522] overflow-hidden">
      {/* Subtle Reference-Style Hex & Telemetry Corner Accents */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.09)_0%,transparent_68%)] z-[1]" />

      {/* Explicit Zoom In / Zoom Out / Reset Camera Controls */}
      <div className="absolute bottom-24 right-3 z-20 flex flex-col gap-1.5">
        <button
          onClick={() => setZoomDelta((z) => ({ seq: z.seq + 1, amount: 0.38 }))}
          className="w-8 h-8 rounded-lg glass-panel border border-cyan-400/40 text-cyan-200 hover:text-white hover:border-cyan-300 font-black text-base flex items-center justify-center shadow-lg"
          title="Zoom In"
        >
          +
        </button>
        <button
          onClick={() => setZoomDelta((z) => ({ seq: z.seq + 1, amount: -0.38 }))}
          className="w-8 h-8 rounded-lg glass-panel border border-cyan-400/40 text-cyan-200 hover:text-white hover:border-cyan-300 font-black text-base flex items-center justify-center shadow-lg"
          title="Zoom Out"
        >
          −
        </button>
      </div>

      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.92, 2.25], fov: 42 }}
        gl={{ antialias: true, localClippingEnabled: true, powerPreference: 'high-performance' }}
      >
        <SceneInner healthGraph={healthGraph} zoomDelta={zoomDelta} />
      </Canvas>
    </div>
  );
}
