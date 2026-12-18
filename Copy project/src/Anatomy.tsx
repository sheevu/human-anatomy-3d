import {
  Component,
  lazy,
  Suspense,
  useCallback, useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Canvas, useThree, useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html, Line, CameraControls, CameraControlsImpl, useGLTF } from '@react-three/drei';
import {
  Mesh,
  MeshStandardMaterial,
  Box3,
  Vector3,
  DoubleSide,
  PerspectiveCamera,
  Group,
  MeshPhysicalMaterial,
  ShaderMaterial,
  Color,
  FrontSide,
  Plane,
  MathUtils,
} from 'three';
import type { CameraControls as CameraControlsType } from '@react-three/drei';
import {
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Eye,
  EyeOff,
  Focus,
  Search,
  Maximize,
  Minimize,
  RotateCw,
  Activity,
  HeartPulse,
  Sparkles,
  Database,
  Bone,
  Flame,
  MessageSquare,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Info,
  Layers,
  HelpCircle,
  Apple,
  Ban,
  Clock,
  Sliders,
} from 'lucide-react';
import { organs } from './medical.js';
import { systems, fitDistance, type AtlasPart, type AtlasManifest } from './atlas';
import { DeepAnatomyModal } from './DeepAnatomyModal';
import { StudioDriver, offset, motionScale, type Quality, type Timeline } from './AnatomyMotion';
const DetailedAtlasExplorer=lazy(()=>import('./DetailedAtlasExplorer'));
import LabReportExplorer from './LabReportExplorer';
import {statusColors,rangeLabel,type LabRow} from './biomarkerMap';

type Organ = keyof typeof organs;
type Bounds = { center: [number, number, number]; size: [number, number, number] };
type View = { bounds: Bounds; direction: 'front' | 'back' | 'side' | 'chest' | 'abdomen' | 'head'; revision: number };

const whole: Bounds = { center: [0, -0.14, 0], size: [1.94, 4.8, 0.82] };
const organKeys = Object.keys(organs) as Organ[];
// Educational palette: colors identify anatomy, never clinical severity.
const atlasColors: Record<string,string> = { brain:'#c99bf1', heart:'#f43e58', lungs:'#20b8eb', liver:'#e68a32', stomach:'#23c6ba', pancreas:'#ffcb55', kidneys:'#e45b87', intestines:'#8771e8' };
const atlasNames: Record<string,[string,string]> = {brain:['Brain','मस्तिष्क'],heart:['Heart','हृदय'],lungs:['Lungs','फेफड़े'],liver:['Liver','यकृत'],stomach:['Stomach','आमाशय'],pancreas:['Pancreas','अग्न्याशय'],kidneys:['Kidneys','गुर्दे'],intestines:['Intestines','आंतें']};
const atlasDescriptions: Record<string,[string,string]> = {brain:['Coordinates movement and thought.','विचार और गति का समन्वय।'],heart:['Pumps blood through the body.','शरीर में रक्त पंप करता है।'],lungs:['Exchange oxygen and carbon dioxide.','ऑक्सीजन और कार्बन डाइऑक्साइड का आदान-प्रदान।'],liver:['Processes nutrients and produces bile.','पोषक तत्वों का प्रसंस्करण और पित्त निर्माण।'],stomach:['Mixes and breaks down food.','भोजन को मिलाता और तोड़ता है।'],pancreas:['Produces digestive enzymes and hormones.','पाचक एंजाइम और हार्मोन बनाता है।'],kidneys:['Filter blood and regulate fluid balance.','रक्त छानते और तरल संतुलन रखते हैं।'],intestines:['Absorb nutrients and water.','पोषक तत्व और पानी अवशोषित करती हैं।']};
// HOLOGRAM_V2: illustrative microtexture, not fabricated anatomical structures.
// These indexed BodyParts3D files ship without normals or UVs. Generate smooth
// shared normals once on the cached geometry, without changing its topology.
function prepareSurface(mesh:Mesh) {
  if (!mesh.geometry.hasAttribute('normal')) mesh.geometry.computeVertexNormals();
}
function anatomyMaterial(color:string, id:string, baked:boolean) {
  const soft=id==='brain'||id==='lungs';
  const material=new MeshPhysicalMaterial({
    color, vertexColors:baked, roughness:soft?.59:.39, metalness:0,
    clearcoat:soft?.06:.21, clearcoatRoughness:.42, specularIntensity:.62,
    sheen:.16, sheenColor:new Color(color), emissive:color, emissiveIntensity:.1,
    side:DoubleSide, forceSinglePass:true
  });
  // Soft backscatter approximation, using the actual view-space surface normal.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge = pow(1.0-saturate(dot(normal,normalize(vViewPosition))), 2.5);
      outgoingLight += diffuseColor.rgb * (0.07 + 0.36 * edge);
      #include <opaque_fragment>
    `);
  };
  return material;
}
// View-dependent rim: translucent context, not an opaque skin or clinical signal.
function shellMaterial() {
  return new ShaderMaterial({
    uniforms:{tint:{value:new Color('#8de4ff')},opacity:{value:0.2}},
    vertexShader:`varying vec3 n; varying vec3 v; void main(){vec4 p=modelViewMatrix*vec4(position,1.0);n=normalize(normalMatrix*normal);v=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform vec3 tint; uniform float opacity; varying vec3 n; varying vec3 v;
      void main(){float rim=pow(1.0-clamp(abs(dot(normalize(n),normalize(v))),0.0,1.0),1.85);
      gl_FragColor=vec4(tint*(0.45+rim*0.9),clamp(opacity*(0.07+rim*2.85),0.0,0.85));
      #include <colorspace_fragment>
      }`,
    transparent:true,depthWrite:false,side:FrontSide,toneMapped:false
  });
}

// Authentic anatomical data mapped from Z-Anatomy TA2.csv, FMA, and Ayurveda
export const ORGAN_DATA: Record<
  string,
  {
    center: [number, number, number];
    ta2Id: string;
    latin: string;
    fmaId: string;
    ayurveda: { dosha: string; dhatu: string; subdosha: string };
    simpleExplainEn: string;
    simpleExplainHi: string;
  }
> = {
  heart: {
    center: [0.05, 1.22, 0.07],
    ta2Id: 'TA2:4105',
    latin: 'Cor',
    fmaId: 'FMA7274',
    ayurveda: { dosha: 'Pitta-Kapha', dhatu: 'Rasa / Rakta', subdosha: 'Sadhaka Pitta & Avalambaka Kapha' },
    simpleExplainEn: 'Pumps oxygen-rich blood ~100,000 times a day to nourish every cell and tissue.',
    simpleExplainHi: 'प्रतिदिन लगभग 1 लाख बार धड़ककर पूरे शरीर में ऑक्सीजन और पोषण युक्त रक्त पहुंचाता है।',
  },
  brain: {
    center: [0.0, 2.15, -0.04],
    ta2Id: 'TA2:5270',
    latin: 'Encephalon',
    fmaId: 'FMA50801',
    ayurveda: { dosha: 'Vata', dhatu: 'Majja', subdosha: 'Prana Vayu & Tarpaka Kapha' },
    simpleExplainEn: 'Central command center managing thoughts, memory, hormones, reflexes, and restful sleep.',
    simpleExplainHi: 'विचार, स्मृति, हार्मोन संतुलन, सजगता और गहरी नींद को नियंत्रित करने वाला मुख्य तंत्रिका केंद्र।',
  },
  lungs: {
    center: [-0.01, 1.21, 0.0],
    ta2Id: 'TA2:3421',
    latin: 'Pulmones',
    fmaId: 'FMA7333',
    ayurveda: { dosha: 'Kapha', dhatu: 'Rasa', subdosha: 'Avalambaka Kapha & Udana Vayu' },
    simpleExplainEn: 'Breathes in fresh oxygen from the air into your bloodstream and expels carbon dioxide.',
    simpleExplainHi: 'हवा से शुद्ध ऑक्सीजन को रक्त में मिलाते हैं और कार्बन डाइऑक्साइड को बाहर निकालते हैं।',
  },
  liver: {
    center: [-0.13, 0.93, 0.1],
    ta2Id: 'TA2:2978',
    latin: 'Hepar',
    fmaId: 'FMA7197',
    ayurveda: { dosha: 'Pitta', dhatu: 'Rakta', subdosha: 'Ranjaka Pitta' },
    simpleExplainEn: 'Master chemical filter that neutralizes toxins, digests dietary fats, and stores energy.',
    simpleExplainHi: 'शरीर की सबसे बड़ी फिल्टर ग्रंथि जो खून को साफ करती है, वसा पचाती है और ऊर्जा संचित रखती है।',
  },
  stomach: {
    center: [0.08, 0.77, 0.1],
    ta2Id: 'TA2:2905',
    latin: 'Gaster',
    fmaId: 'FMA7148',
    ayurveda: { dosha: 'Kapha-Pitta', dhatu: 'Rasa', subdosha: 'Kledaka Kapha & Pachaka Pitta' },
    simpleExplainEn: 'Churns ingested food with gastric acids and enzymes to prepare nutrients for absorption.',
    simpleExplainHi: 'पाचक अम्ल और एंजाइम से भोजन को तोड़कर शरीर के अवशोषण योग्य बनाता है।',
  },
  pancreas: {
    center: [-0.02, 0.71, 0.11],
    ta2Id: 'TA2:3032',
    latin: 'Pancreas',
    fmaId: 'FMA7198',
    ayurveda: { dosha: 'Pitta', dhatu: 'Meda', subdosha: 'Pachaka Pitta' },
    simpleExplainEn: 'Produces insulin to regulate blood glucose and secretes vital digestive fluid.',
    simpleExplainHi: 'इंसुलिन बनाकर रक्त शर्करा (शुगर) को नियंत्रित रखता है और आवश्यक पाचक एंजाइम बनाता है।',
  },
  kidneys: {
    center: [0.0, 0.65, -0.06],
    ta2Id: 'TA2:3561',
    latin: 'Ren',
    fmaId: 'FMA7203',
    ayurveda: { dosha: 'Vata', dhatu: 'Meda / Rakta', subdosha: 'Apana Vayu' },
    simpleExplainEn: 'Filters 180 liters of blood fluid daily, removes waste, and controls water and blood pressure.',
    simpleExplainHi: 'रक्त से अपशिष्ट और अतिरिक्त तरल छानकर पेशाब बनाते हैं और बीपी व इलेक्ट्रोलाइट्स संतुलित रखते हैं।',
  },
  intestines: {
    center: [0.0, 0.35, 0.1],
    ta2Id: 'TA2:2930',
    latin: 'Intestinum',
    fmaId: 'FMA7199',
    ayurveda: { dosha: 'Vata', dhatu: 'Purisha', subdosha: 'Samana & Apana Vayu' },
    simpleExplainEn: 'Absorbs essential nutrients, vitamins, and fluids while supporting your gut microbiome.',
    simpleExplainHi: 'पोषक तत्वों और पानी को अवशोषित करती हैं और पेट के स्वस्थ बैक्टीरिया को पोषण देती हैं।',
  },
};

class ViewerBoundary extends Component<{ children: ReactNode; retry: () => void }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="empty" role="alert">
        <p>The 3D anatomical view encountered a graphics issue. You can still inspect structure insights.</p>
        <button className="secondary" onClick={this.props.retry}>
          Retry 3D view
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}

// Realistic Organ Mesh Component with Physiological Heartbeat & Respiration Animations
function OrganGeometry({
  url,
  color,
  selected,
  onSelect,
  opacity = 1,
  hidden,
  isolate,
  organId,
  onBounds,
  highlighted = false,
  illuminated = true,
  ghost = false,
  exploded = 0,
  clipping,
  time, reduced,
  hotspot = false,
  hi = false,
  labMode = false,
  labRow,
  labFocus,
}: {
  url: string;
  color: string;
  selected: string | null;
  onSelect: (id: string) => void;
  opacity?: number;
  hidden: Set<string>;
  isolate: boolean;
  organId: string;
  onBounds?: (id: string, bounds: Bounds) => void;
  highlighted?: boolean;
  illuminated?: boolean;
  ghost?: boolean;
  exploded?: number;
  clipping: Plane[];
  time: Timeline; reduced:boolean;
  hotspot?: boolean;
  hi?: boolean;
  labMode?: boolean;
  labRow?: LabRow;
  labFocus?: LabRow;
}) {
  const source = useDeferredValue(url);
  const { scene } = useGLTF(source);
  const meshRef = useRef<Group>(null);
  const invalidate = useThree(s => s.invalidate);

  const copy = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((o) => {
      if (o instanceof Mesh) {
        prepareSurface(o);
        o.material = anatomyMaterial(color,organId,o.geometry.hasAttribute('color'));
        o.userData.atlasId = organId;
      }
    });
    return clone;
  }, [scene, color, organId]);

  const pivot = useMemo(()=>new Box3().setFromObject(copy).getCenter(new Vector3()),[copy]);
  const displacement=useMemo(()=>offset(pivot,exploded),[pivot,exploded]);
  const scratch=useMemo(()=>new Vector3(),[]);
  const motionPivot=useMemo(()=>{
    const center=pivot.clone();
    if(organId==='lungs')center.y=new Box3().setFromObject(copy).max.y;
    return center;
  },[copy,pivot,organId]);
  const surfaces=useMemo(()=>{
    const result:MeshPhysicalMaterial[]=[];
    copy.traverse(o=>{if(o instanceof Mesh)result.push(o.material)});
    return result;
  },[copy]);
  useFrame((_,dt)=>{
    const t=time.current;
    const alpha=reduced?1:1-Math.exp(-12*Math.min(dt,.1));
    const group=meshRef.current;
    if(!group)return;
    group.position.lerp(displacement,alpha);
    if(group.position.distanceToSquared(displacement)>1e-7)invalidate();
    else group.position.copy(displacement);
    motionScale(organId,t,copy.scale);
    copy.position.copy(motionPivot).sub(scratch.copy(motionPivot).multiply(copy.scale));
    for(const m of surfaces){
      const target=m.userData.alpha as number|undefined;
      if(target!==undefined && m.opacity!==target){
        m.opacity=MathUtils.lerp(m.opacity,target,alpha);
        if(Math.abs(m.opacity-target)<.002){
          m.opacity=target;
          m.depthWrite=target>=.95;
          if(target===1){m.transparent=false;m.needsUpdate=true}
        }else invalidate();
      }
      if(labRow && labRow.status!=='unknown'){
        const speed=labRow.status==='optimal'?1:labRow.status==='attention'?1.3:1.6;
        m.emissiveIntensity=.32+.1*Math.sin(t*speed*2);
      }
    }
  });
  useEffect(() => {
    copy.traverse((o) => {
      if (o instanceof Mesh) {
        const id = o.userData.atlasId || o.name;
        const active = id === selected;
        const material = o.material as MeshPhysicalMaterial;
        o.visible = !hidden.has(id) && (!isolate || active);
        const side=ghost && selected && !active && !clipping.length ? FrontSide : DoubleSide;
        if(material.side!==side){material.side=side;material.needsUpdate=true}
        material.color.set(color);
        material.emissive.set(labRow&&labRow.status!=='unknown' ? statusColors[labRow.status] : highlighted ? '#e6a132' : color);
        material.emissiveIntensity = labRow&&labRow.status!=='unknown' ? 0.48 : highlighted ? 0.38 : active ? 0.11 : illuminated ? 0.17 : 0.025;
        const alpha = ghost && selected && !active ? 0.12 : labMode&&(!labRow||labRow.status==='unknown')&&!active ? 0.35 : active&&organId==='lungs'?0.72:opacity;
        const target=Math.min(opacity,alpha,organId==='lungs'&&!active&&illuminated?.56:1);
        if(material.userData.alpha===undefined)material.opacity=target;
        material.userData.alpha=target;
        const transparent = target<1 || material.opacity<1;
        if(material.transparent!==transparent)material.needsUpdate=true;
        material.transparent=transparent;
        material.depthWrite = !material.transparent;
        if(material.clippingPlanes?.length!==clipping.length)material.needsUpdate=true;
        material.clippingPlanes = clipping;
      }
    });
    invalidate();
  }, [copy, selected, color, opacity, hidden, isolate, highlighted, illuminated, ghost, clipping, labMode, labRow, organId, invalidate]);

  useEffect(() => {
    if (organId && onBounds) {
      const box = new Box3().setFromObject(copy);
      onBounds(organId, {
        center: box.getCenter(new Vector3()).toArray(),
        size: box.getSize(new Vector3()).toArray(),
      });
    }
    return () => {
      copy.traverse((o) => {
        if (o instanceof Mesh) (o.material as MeshPhysicalMaterial).dispose();
      });
    };
  }, [copy, organId, onBounds]);

  // Preserve anatomical registration; avoid scaling off-origin meshes during selection.

  const select = (e: ThreeEvent<MouseEvent>) => {
    if (hidden.has(organId) || (isolate && selected!==organId)) return;
    if (clipping.some(plane=>plane.distanceToPoint(e.point)<0)) return;
    e.stopPropagation();
    onSelect(organId);
  };

  const anchor=pivot;
  const label=anchor.clone().add(new Vector3(0.16,0.12,0.18));
  return <group ref={meshRef}><primitive object={copy} onClick={select} dispose={null} />
    {selected===organId&&hotspot&&labFocus?.organ===organId&&<><Line points={[anchor.toArray(),label.toArray()]} color="#78e8ff" lineWidth={1.5}/><mesh position={anchor.toArray()}><sphereGeometry args={[0.008,12,12]}/><meshBasicMaterial color="#a5f5ff"/></mesh>{labFocus?.organ===organId&&<Html position={label.toArray()} center zIndexRange={[10,9]}><div className="lab-callout">{labFocus.biomarker}: {labFocus.value} {labFocus.unit}<small>Ref {rangeLabel(labFocus)} · {labFocus.testDate}</small><small>{labFocus.labSource}</small></div></Html>}</>}
    {hotspot && !selected && !hidden.has(organId) && (!isolate || selected===organId) && <Html position={pivot.toArray()} center zIndexRange={[8,2]}><button type="button" className={'atlas-live-hotspot '+(['liver','kidneys','lungs'].includes(organId)?'pin-left':'pin-right')} aria-label={atlasNames[organId]?.[hi?1:0]||organId} onClick={e=>{e.stopPropagation();onSelect(organId)}} style={{'--hotspot':color} as React.CSSProperties}><span className="atlas-hotspot-dot"/><span>{atlasNames[organId]?.[hi?1:0]||organId}</span></button></Html>}
  </group>;
}

// Authentic Bone & Skeletal Assembly from BodyParts3D
function SkeletalAssembly({
  visible = true,
  opacity = 0.92,
  onSelect,
}: {
  visible: boolean;
  opacity?: number;
  onSelect: (name: string) => void;
}) {
  const { scene } = useGLTF('/models/skeleton.glb');
  const copy = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((o) => {
      if (o instanceof Mesh) {
        prepareSurface(o);
        o.material = new MeshStandardMaterial({
          color: '#f2e9d8', // Authentic bone ivory, with restrained educational rim glow
          emissive: '#37a3ca',
          emissiveIntensity: 0.06,
          roughness: 0.43,
          metalness: 0.04,
          side: DoubleSide,
          transparent: opacity < 1,
          depthWrite: opacity >= 0.95,
          opacity: opacity,
        });
      }
    });
    return clone;
  }, [scene]);
  useEffect(()=>()=>{copy.traverse(o=>{if(o instanceof Mesh)o.material.dispose()})},[copy]);

  useEffect(() => {
    copy.traverse((o) => {
      if (o instanceof Mesh) {
        o.visible = visible;
        (o.material as MeshStandardMaterial).opacity = opacity;
        (o.material as MeshStandardMaterial).transparent = opacity < 1;
        (o.material as MeshStandardMaterial).forceSinglePass = true;
      }
    });
  }, [copy, visible, opacity]);

  if (!visible) return null;
  return (
    <primitive
      object={copy}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (opacity < .4) return;
        e.stopPropagation();
        onSelect('Thoracic Rib Cage & Spine (BodyParts3D)');
      }}
      dispose={null}
    />
  );
}

// Authentic Vascular & Circulatory Network from BodyParts3D (Aorta, Vena Cava, Pulmonary vessels)
function VascularNetwork({
  visible = true,
  opacity = 0.95,
  onSelect,
}: {
  visible: boolean;
  opacity?: number;
  onSelect: (name: string) => void;
}) {
  const { scene } = useGLTF('/models/vascular.glb');
  const copy = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((o) => {
      if (o instanceof Mesh) {
        prepareSurface(o);
        o.material = new MeshStandardMaterial({
          color: '#f05371', // Actual vascular GLB, not simulated vessel paths
          emissive: '#e63c63',
          emissiveIntensity: 0.12,
          roughness: 0.36,
          metalness: 0.08,
          side: DoubleSide,
          transparent: opacity < 1,
          depthWrite: opacity >= 0.95,
          opacity: opacity,
        });
      }
    });
    return clone;
  }, [scene]);
  useEffect(()=>()=>{copy.traverse(o=>{if(o instanceof Mesh)o.material.dispose()})},[copy]);

  useEffect(() => {
    copy.traverse((o) => {
      if (o instanceof Mesh) {
        o.visible = visible;
        (o.material as MeshStandardMaterial).opacity = opacity;
        (o.material as MeshStandardMaterial).transparent = opacity < 1;
        (o.material as MeshStandardMaterial).forceSinglePass = true;
      }
    });
  }, [copy, visible, opacity]);

  if (!visible) return null;
  return (
    <primitive
      object={copy}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (opacity < .4) return;
        e.stopPropagation();
        onSelect('Aorta & Major Vessels (BodyParts3D)');
      }}
      dispose={null}
    />
  );
}

// Transparent Medical Body Skin Surface
function BodySilhouette({ hd, opacity = 0.12, visible = true }: { hd:boolean; opacity: number; visible: boolean }) {
  const { scene } = useGLTF(useDeferredValue(hd?'/models/high-detail/body.glb':'/models/body.glb'));
  const invalidate = useThree(s => s.invalidate);
  const copy = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((o) => {
      if (o instanceof Mesh) {
        prepareSurface(o);
        o.material = shellMaterial();
        o.renderOrder=2;
        o.raycast=()=>{};
      }
    });
    return clone;
  }, [scene]);
  useEffect(() => {
    copy.traverse((o) => {
      if (o instanceof Mesh) {
        o.visible = visible;
        (o.material as ShaderMaterial).uniforms.opacity.value=opacity;
      }
    });
    invalidate();
  }, [copy, visible, opacity, invalidate]);
  useEffect(()=>()=>{copy.traverse(o=>{if(o instanceof Mesh)(o.material as ShaderMaterial).dispose();});},[copy]);
  return visible ? <primitive object={copy} dispose={null} /> : null;
}

function shiftedBounds(bounds:Bounds,spacing:number):Bounds{
  const center=new Vector3(...bounds.center);
  return {...bounds,center:center.add(offset(center,spacing)).toArray()};
}
// Smooth Camera Controller
function CameraRig({view,controls,rotating}:{view:View;controls:React.RefObject<CameraControlsType|null>;rotating:boolean}){
 const {camera,size,invalidate}=useThree();
 useEffect(()=>{const c=controls.current;if(!c||!(camera instanceof PerspectiveCamera))return;const center=new Vector3(...view.bounds.center);const distance=fitDistance(view.bounds.size,Math.max(.1,size.width/Math.max(1,size.height)),camera.fov);const direction=view.direction==='back'?new Vector3(0,0,-1):view.direction==='side'?new Vector3(1,0,0):new Vector3(0,0,1);const dest=center.clone().addScaledVector(direction,distance);void c.setLookAt(dest.x,dest.y,dest.z,center.x,center.y,center.z,!window.matchMedia('(prefers-reduced-motion: reduce)').matches);invalidate()},[camera,controls,size.width,size.height,view,invalidate]);
 useFrame((_,dt)=>{if(rotating)void controls.current?.rotate(Math.min(dt,.06)*.22,0,false)});return null;
}

export interface AnatomyProps {
  initialLabRows?: LabRow[];
  selected: string | null;
  onSelect: (s: string | null) => void;
  highlighted?: string[];
  hi?: boolean;
  large?: boolean;
  onOpenCareModal?: () => void;
  onOpenChatWithOrgan?: (organ: string) => void;
}

export default function Anatomy({
  selected,
  onSelect,
  highlighted = [],
  initialLabRows = [],
  hi = false,
  large = false,
  onOpenCareModal,
  onOpenChatWithOrgan,
}: AnatomyProps) {
  // Layer toggles
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [showVascular, setShowVascular] = useState(true);
  const [showSkin, setShowSkin] = useState(true);
  const [showOrgans, setShowOrgans] = useState(true);
  const [ghost, setGhost] = useState(!!selected);
  // VIBRANT_LOCAL_V1
  const [animate,setAnimate]=useState(false);
  const time=useRef(0);
  const [speed,setSpeed]=useState(1);
  const [quality,setQuality]=useState<Quality>('auto');
  const [immersive,setImmersive]=useState(false);
  useEffect(()=>{
    if(!immersive)return;
    const exit=(e:KeyboardEvent)=>{if(e.key==='Escape')setImmersive(false)};
    window.addEventListener('keydown',exit);
    return ()=>window.removeEventListener('keydown',exit);
  },[immersive]);
  const [labRows,setLabRows]=useState<LabRow[]>(initialLabRows);
  const [labFocus,setLabFocus]=useState<LabRow>();
  const [layer,setLayer]=useState(2);
  const reveal = Math.max(0,layer-1);
  const structure = 1-Math.abs(1-layer);
  const labByOrgan=useMemo(()=>{const map:Record<string,LabRow>={};const rank={unknown:-1,optimal:0,attention:1,elevated:2};for(const row of labRows)if(!map[row.organ]||rank[row.status]>rank[map[row.organ].status])map[row.organ]=row;return map},[labRows]);
  const [hotspots,setHotspots]=useState(true);
  const [systemMode,setSystemMode]=useState('all');
  const [disabledSystems,setDisabledSystems]=useState<Set<string>>(new Set());
  const [reducedMotion,setReducedMotion]=useState(false);
  useEffect(()=>{const q=window.matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>{setReducedMotion(q.matches);if(q.matches){setAnimate(false);setRotating(false)}};sync();q.addEventListener('change',sync);return()=>q.removeEventListener('change',sync)},[]);
  const [inspectionOpen,setInspectionOpen]=useState(false);
  const [highDetailAvailable,setHighDetailAvailable]=useState(false);
  const [highDetail,setHighDetail]=useState(false);
  useEffect(()=>{const controller=new AbortController();fetch('/models/high-detail/manifest.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('No high-detail tier');return r.json()}).then(m=>{if(!controller.signal.aborted)setHighDetailAvailable(organKeys.every(k=>Number.isFinite(m[k]?.triangles)&&m[k].triangles>0&&typeof m[k].sha256==='string'))}).catch(()=>{});return()=>controller.abort()},[]);
  const [exploded, setExploded] = useState(0);
  const [section, setSection] = useState('none');
  const [sectionOffset, setSectionOffset] = useState(0);
  const [internalSection,setInternalSection]=useState(false);
  const clipping = useMemo(() => section === 'none' ? [] : [new Plane(new Vector3(section === 'sagittal' ? 1 : 0, section === 'transverse' ? 1 : 0, section === 'coronal' ? 1 : 0), -sectionOffset)], [section, sectionOffset]);
  const [opacity, setOpacity] = useState(0.14);
  const [illuminated, setIlluminated] = useState(true);
  const [organSearch, setOrganSearch] = useState('');
  const [detailMode, setDetailMode] = useState(false);

  // States
  const [isolate, setIsolate] = useState(false);
  const [labels, setLabels] = useState(true);
  const [reset, setReset] = useState(0);
  const [rotating, setRotating] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [view, setView] = useState<View>({ bounds: whole, direction: 'front', revision: 0 });
  const [organBounds, setOrganBounds] = useState<Record<string, Bounds>>({});

  const controls = useRef<CameraControlsType | null>(null);
  const root = useRef<HTMLDivElement>(null);

  const rememberBounds = useCallback(
    (id: string, bounds: Bounds) => setOrganBounds((prev) => ({ ...prev, [id]: bounds })),
    []
  );

  // Auto-focus when selected changes
  useEffect(() => {
    if (selected && organKeys.includes(selected as Organ)) {
      setHidden((prev) => {
        const next = new Set(prev);
        next.delete(selected);
        return next;
      });
      if (ORGAN_DATA[selected]) {
        const coord = ORGAN_DATA[selected].center;
        setView({
          bounds: shiftedBounds(organBounds[selected] ?? { center: coord, size: [.7,.7,.7] },exploded),
          direction: 'front',
          revision: Date.now(),
        });
      }
    }
  }, [selected, selected ? organBounds[selected] : null, exploded]);

  const activeOrgan = selected as Organ | null;
  const activeOrganMeta = activeOrgan ? organs[activeOrgan] : null;
  const activeAnatomyData = activeOrgan ? ORGAN_DATA[activeOrgan] : null;
  const isAbnormal = activeOrgan ? highlighted.includes(activeOrgan) : false;

  function chooseOrgan(id: string) {
    setDetailMode(false);setLayer(2);setShowOrgans(true);setSystemMode('all');setDisabledSystems(new Set());setInternalSection(false);setGhost(true);setLabFocus(undefined);
    onSelect(id);
    setHidden((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    if (ORGAN_DATA[id]) {
      const coord = ORGAN_DATA[id].center;
      setView({
        bounds: shiftedBounds(organBounds[id] ?? { center: coord, size: [.7,.7,.7] },exploded),
        direction: 'front',
        revision: Date.now(),
      });
    }
  }

  function fitPreset(preset: 'front' | 'back' | 'side' | 'chest' | 'abdomen' | 'head') {
    if (preset === 'chest') {
      setView({ bounds: { center: [0, 1.25, 0], size: [1.2, 1.2, 0.8] }, direction: 'chest', revision: Date.now() });
    } else if (preset === 'abdomen') {
      setView({ bounds: { center: [0, 0.7, 0], size: [1.1, 1.1, 0.75] }, direction: 'abdomen', revision: Date.now() });
    } else if (preset === 'head') {
      setView({ bounds: { center: [0, 2.15, 0], size: [0.8, 0.8, 0.7] }, direction: 'head', revision: Date.now() });
    } else {
      setView({ bounds: whole, direction: preset, revision: Date.now() });
    }
  }

  function applySystem(mode:string){
    setLayer(2);setSystemMode(mode);onSelect(null);setIsolate(false);setHidden(new Set());setGhost(false);setExploded(0);setSection('none');setShowSkin(true);setShowSkeleton(mode==='all'||mode==='skeletal');setShowVascular(mode==='all'||mode==='circulatory');setShowOrgans(mode!=='skeletal');setView({bounds:whole,direction:'front',revision:Date.now()});
  }
  function restore() {
    setDetailMode(false);setLabFocus(undefined);
    setSystemMode('all');setDisabledSystems(new Set());setAnimate(false);time.current=0;setOpacity(.14);setLayer(2);setHotspots(true);
    setHidden(new Set());
    setIsolate(false);
    setOpacity(0.14);
    setIlluminated(true);
    setRotating(false);
    setShowSkeleton(true);
    setShowVascular(true);
    setShowSkin(true);
    setShowOrgans(true); setGhost(false); setExploded(0); setSection('none'); setSectionOffset(0);setInternalSection(false);
    onSelect(null);
    setView({ bounds: whole, direction: 'front', revision: Date.now() });
  }

  function zoom(factor:number){const ctl=controls.current;if(ctl)void ctl.dollyTo(Math.max(.08,Math.min(30,ctl.distance*factor)),!reducedMotion)}
  function region(name:string){setLayer(2);onSelect(null);setGhost(false);setIsolate(false);setDetailMode(false);setSystemMode('all');setDisabledSystems(new Set());setShowOrgans(true);setShowSkin(true);setShowSkeleton(true);setShowVascular(true);setHidden(new Set());setSection('none');setExploded(0);setLabFocus(undefined);if(name==='renal'){setView({bounds:organBounds.kidneys??{center:ORGAN_DATA.kidneys.center,size:[.85,.85,.7]},direction:'front',revision:Date.now()})}else if(name==='skeletal'){applySystem('skeletal')}else fitPreset(name==='thorax'?'chest':name==='abdomen'?'abdomen':'front')}
  return (
    <div
      ref={root}
      className={'anatomy ' + (large ? 'anatomy-large ' : '') + (expanded ? 'anatomy-expanded ' : '') + (detailMode ? 'anatomy-detail-active' : '')}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        backgroundColor: '#0c1613',
        borderRadius: '16px',
        padding: '16px',
        border: '1px solid #1a3027',
        color: '#e2ece7',
      }}
    >
      {/* Top Header Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              padding: '6px',
              borderRadius: '8px',
              backgroundColor: '#14382c',
              border: '1px solid #235c48',
              color: '#34d399',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <HeartPulse size={18} />
          </div>
          <div>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 800,
                letterSpacing: '1px',
                color: '#6ee7b7',
                textTransform: 'uppercase',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <span className="live-dot" />
              {hi ? 'यथार्थवादी 3D मानव शरीर रचना' : 'AUTHENTIC 3D HUMAN ANATOMY'}
            </span>
            <small style={{ fontSize: '10px', color: '#82998e' }}>
              Z-Anatomy TA2 & BodyParts3D Authentic Geometry
            </small>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Deep Catalog Modal Trigger */}
          <button
            type="button"
            onClick={() => setShowCatalogModal(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              backgroundColor: '#153328',
              border: '1px solid #2d6652',
              color: '#a7f3d0',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Database size={14} />
            <span>{hi ? '2,234 संरचनाएं खोजें' : 'Deep Anatomy Catalog (2,234 Meshes)'}</span>
          </button>

          {/* Fullscreen Expand */}
          <button
            data-expand
            className="icon-button"
            aria-label={expanded ? 'Exit expanded anatomy' : 'Expand anatomy'}
            onClick={() => setExpanded(!expanded)}
            style={{
              padding: '6px',
              borderRadius: '8px',
              backgroundColor: '#14251f',
              border: '1px solid #1f3b31',
              color: '#94a39b',
              cursor: 'pointer',
            }}
          >
            {expanded ? <Minimize size={16} /> : <Maximize size={16} />}
          </button>
        </div>
      </div>

      <nav className="atlas-vibrant-systems" aria-label="Camera waypoints">{[['full','Full Body','पूरा शरीर'],['thorax','Thorax','वक्ष'],['abdomen','Abdomen','पेट'],['renal','Renal','गुर्दे'],['skeletal','Skeletal','कंकाल']].map(([id,en,h])=><button key={id} type="button" onClick={()=>region(id)}>{hi?h:en}</button>)}</nav>
      <div className="atlas-vibrant-actions"><button type="button" onClick={()=>zoom(.75)} aria-label="Zoom in">＋ Zoom in</button><button type="button" onClick={()=>zoom(1.33)} aria-label="Zoom out">− Zoom out</button><button type="button" onClick={restore}>Reset full body</button></div>
      <details className="atlas-inspection-details"><summary>{hi?'अंग सूची':'Accessible organ index'}</summary><div className="atlas-vibrant-actions">{organKeys.map(k=><button type="button" key={k} onClick={()=>chooseOrgan(k)}>{atlasNames[k][hi?1:0]}</button>)}</div></details>
      <LabReportExplorer rows={labRows} onRows={r=>{setLabRows(r);setLabFocus(undefined);setGhost(false);onSelect(null);fitPreset('front')}} onFocus={r=>{setDetailMode(false);chooseOrgan(r.organ);setLabFocus(r);setGhost(true);setIsolate(false);setSection('none');setExploded(0)}}/>
      <label className="atlas-layer-slider">{hi?'परत':'Layer depth'} · {['Shell','Skeleton / vessels','Deep organs'][Math.round(layer)]}
        <input type="range" min={0} max={2} step={.02} value={layer} onChange={e=>{
          const depth=Number(e.target.value);
          setLayer(depth);setShowSkin(true);setShowSkeleton(depth>0);setShowVascular(depth>0);
          setShowOrgans(depth>1);setSystemMode('all');setIsolate(false);setGhost(false);
          setDisabledSystems(new Set());
        }}/>
      </label>
      <nav className="atlas-vibrant-systems" aria-label={hi?'शारीरिक तंत्र':'Body systems'}>{[['all','Full body','पूरा शरीर'],['skeletal','Skeletal','कंकाल'],['digestive','Digestive','पाचन'],['circulatory','Circulatory','रक्त संचार'],['respiratory','Respiratory','श्वसन'],['nervous','Brain','मस्तिष्क']].map(([id,en,h])=><button type="button" key={id} aria-pressed={systemMode===id&&!detailMode} onClick={()=>{setDetailMode(false);applySystem(id)}}>{hi?h:en}</button>)}</nav>
      <div className="atlas-vibrant-actions"><button type="button" aria-pressed={animate} disabled={reducedMotion} onClick={()=>setAnimate(v=>!v)}>{hi?'शैक्षिक गति':'Heartbeat & breathing'} {animate?(hi?'रोकें':'· Pause'):(hi?'चलाएँ':'· Play')}</button><button type="button" aria-pressed={hotspots} onClick={()=>setHotspots(v=>!v)}>{hi?'अंग लेबल':'3D hotspots'}</button><button type="button" aria-pressed={ghost} onClick={()=>setGhost(v=>!v)}>{hi?'पारदर्शी दृश्य':'Ghost mode'}</button><button type="button" aria-pressed={exploded>0} onClick={()=>setExploded(v=>v>0?0:0.35)}>{hi?'अलग दृश्य':'Exploded view'}</button></div>
      <div className="studio-playback">
        <button disabled={reducedMotion} type="button" onClick={()=>{time.current=0;setAnimate(true)}}><RotateCcw size={14}/>{hi?'फिर चलाएँ':'Replay'}</button>
        <label>{hi?'गति':'Speed'} <select disabled={reducedMotion} value={speed} onChange={e=>setSpeed(Number(e.target.value))}>
          {[.25,.5,1,1.5,2].map(n=><option key={n} value={n}>{n}×</option>)}
        </select></label>
        <label>{hi?'गुणवत्ता':'Quality'} <select value={quality} onChange={e=>setQuality(e.target.value as Quality)}>
          <option value="auto">Auto</option><option value="mobile">Mobile</option><option value="balanced">Balanced</option><option value="studio">Studio</option>
        </select></label>
      </div>
      {animate&&<small className="atlas-motion-notice">{hi?'शैक्षिक एनीमेशन, वास्तविक स्वास्थ्य माप नहीं।':'Illustrative motion · not measured patient physiology.'}</small>}
      <details className="atlas-inspection-details" open={inspectionOpen} onToggle={e=>setInspectionOpen(e.currentTarget.open)}><summary>{hi?'निरीक्षण उपकरण':'Inspection tools'}</summary><fieldset className="immersive-controls" style={{display:'flex',flexWrap:'wrap',gap:12,alignItems:'center',border:'1px solid #234739',borderRadius:10,padding:10}}>
        <legend>{hi ? 'इमर्सिव निरीक्षण' : 'Immersive inspection'}</legend>
        {highDetailAvailable&&<label><input type="checkbox" checked={highDetail} onChange={e=>setHighDetail(e.target.checked)}/> {hi?'उच्च विवरण':'High-detail meshes'}</label>}
        <label><input type="checkbox" checked={ghost} onChange={e=>setGhost(e.target.checked)}/> {hi ? 'अन्य अंग पारदर्शी' : 'Ghost mode'}</label>
        <label><input type="checkbox" checked={showOrgans} onChange={e=>setShowOrgans(e.target.checked)}/> {hi ? 'अंग' : 'Organs'}</label>
        {[['cardiopulmonary','Cardiopulmonary'],['digestive','Digestive / metabolic'],['renal','Renal']].map(([id,label])=><label key={id}><input type="checkbox" checked={!disabledSystems.has(id)} onChange={e=>setDisabledSystems(prev=>{const n=new Set(prev);if(e.target.checked)n.delete(id);else n.add(id);return n})}/>{label}</label>)}
        <label>{hi ? 'अंगों की दूरी' : 'Exploded spacing'} {Math.round(exploded/0.6*100)}% <input aria-label="Exploded spacing" type="range" min={0} max={0.6} step={0.02} value={exploded} onChange={e=>setExploded(Number(e.target.value))}/></label>
        <label>{hi ? 'कटाव' : 'Organ section'} <select value={section} onChange={e=>{setSection(e.target.value);setSectionOffset(e.target.value==='transverse'?0.9:0)}}><option value="none">{hi?'बंद':'Off'}</option><option value="sagittal">Sagittal</option><option value="coronal">Coronal</option><option value="transverse">Transverse</option></select></label>
        {(selected==='heart'||selected==='kidneys')&&<label><input type="checkbox" checked={internalSection} onChange={e=>setInternalSection(e.target.checked)}/> Section selected organ (surface cutaway)</label>}
        {section !== 'none' && <label>{hi?'कटाव स्थिति':'Section position'} <input type="range" aria-label="Section position" min={section==='transverse'?-2.5:-0.8} max={section==='transverse'?2.5:0.8} step={0.02} value={sectionOffset} onChange={e=>setSectionOffset(Number(e.target.value))}/></label>}
      </fieldset></details>
      {/* Layer Visibility Toggles (Ribs, Vessels, Organs, Skin) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
          padding: '8px 12px',
          backgroundColor: '#0f1f1a',
          borderRadius: '10px',
          border: '1px solid #1a382e',
        }}
      >
        <span style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', color: '#688c7c', letterSpacing: '0.5px' }}>
          {hi ? 'शारीरिक परतें:' : 'LAYERS:'}
        </span>

        {/* Skeletal Cage Toggle */}
        <button
          type="button"
          onClick={() => setShowSkeleton(!showSkeleton)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 10px',
            borderRadius: '6px',
            fontSize: '11px',
            fontWeight: 600,
            cursor: 'pointer',
            border: showSkeleton ? '1px solid #38bdf8' : '1px solid #253a33',
            backgroundColor: showSkeleton ? '#0c3547' : '#142520',
            color: showSkeleton ? '#e0f2fe' : '#7d9188',
          }}
        >
          <Bone size={13} color={showSkeleton ? '#38bdf8' : '#6b7280'} />
          <span>{hi ? 'पसली पिंजर व रीढ़' : 'Skeletal Cage (Ribs & Spine)'}</span>
        </button>

        {/* Vascular Tree Toggle */}
        <button
          type="button"
          onClick={() => setShowVascular(!showVascular)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 10px',
            borderRadius: '6px',
            fontSize: '11px',
            fontWeight: 600,
            cursor: 'pointer',
            border: showVascular ? '1px solid #f43f5e' : '1px solid #253a33',
            backgroundColor: showVascular ? '#4c0d17' : '#142520',
            color: showVascular ? '#ffe4e6' : '#7d9188',
          }}
        >
          <Activity size={13} color={showVascular ? '#f43f5e' : '#6b7280'} />
          <span>{hi ? 'रक्त वाहिकाएं (महाधमनी)' : 'Vascular Network (Aorta & Veins)'}</span>
        </button>

        {/* Skin Opacity Slider */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto' }}>
          <button
            type="button"
            onClick={() => setShowSkin(!showSkin)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 8px',
              borderRadius: '6px',
              fontSize: '10px',
              cursor: 'pointer',
              border: showSkin ? '1px solid #22c55e' : '1px solid #253a33',
              backgroundColor: showSkin ? '#133526' : '#142520',
              color: showSkin ? '#86efac' : '#7d9188',
            }}
          >
            {showSkin ? <Eye size={12} /> : <EyeOff size={12} />}
            <span>{hi ? 'त्वचा' : 'Body Skin'}</span>
          </button>

          {showSkin && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <input
                type="range"
                min="0.02"
                max="0.6"
                step="0.02"
                value={opacity}
                onChange={(e) => setOpacity(+e.target.value)}
                style={{ width: '65px', accentColor: '#22c55e', cursor: 'pointer' }}
                title="Adjust Body Transparency"
              />
              <span style={{ fontSize: '10px', color: '#94a39b', minWidth: '24px' }}>
                {Math.round(opacity * 100)}%
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="atlas-workspace-switch" role="group" aria-label={hi ? '3D दृश्य' : 'Anatomy visualization mode'}>
        <button type="button" aria-pressed={!detailMode} onClick={() => setDetailMode(false)}>
          {hi ? 'शरीर का पूरा दृश्य' : 'Whole body'}
        </button>
        <button type="button" aria-pressed={detailMode} onClick={() => setDetailMode(true)}>
          {hi ? 'विस्तृत 3D संरचनाएं' : 'Detailed 3D atlas'}
        </button>
        <span>{hi ? 'हर संरचना अलग से देखें' : 'Explore real anatomical structures individually'}</span>
      </div>
      {detailMode ? <Suspense fallback={<p>Loading detailed atlas…</p>}><DetailedAtlasExplorer hi={hi} /></Suspense> : (
      <>
      {/* Dedicated label rails sit outside the interactive canvas. */}
      <div className="atlas-reference-layout atlas-reference-premium">
      {labels && <aside className="atlas-label-rail" aria-label="Anatomy labels">
        {['brain','lungs','liver','kidneys'].map(k=><button key={k} type="button" className="atlas-label-card" aria-pressed={selected===k} onClick={()=>chooseOrgan(k)} style={{borderLeftColor:atlasColors[k],'--organ-color':atlasColors[k]} as React.CSSProperties}><strong style={{color:atlasColors[k]}}>{atlasNames[k][hi?1:0]}</strong><span>{atlasDescriptions[k][hi?1:0]}</span></button>)}
      </aside>}
      <div
        className={'atlas-stage atlas-stage-v3'+(immersive?' studio-immersive':'')}
        style={{
          position: 'relative',
          width: '100%',
          height: expanded ? '72vh' : large ? '540px' : '420px',
          borderRadius: '12px',
          overflow: 'hidden',
          backgroundColor: '#081827',
          border: '1px solid #1a526c',
        }}
      >
        <ViewerBoundary
          key={reset}
          retry={() => {
            useGLTF.clear('/models/body.glb');
            useGLTF.clear('/models/skeleton.glb');
            useGLTF.clear('/models/vascular.glb');
            setHighDetail(false);setHighDetailAvailable(false);
            setReset((v) => v + 1);
          }}
        >
          <Canvas
            camera={{ position: [0, 0, 9], fov: 36, near: 0.005, far: 100 }}
            dpr={1}
            frameloop={!reducedMotion && (rotating || animate) ? 'always' : 'demand'}
            gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
            onCreated={({gl})=>{gl.localClippingEnabled=true}}
            onPointerMissed={() => {
              onSelect(null);
              setIsolate(false);
            }}
          >
            <StudioDriver time={time} playing={animate&&!reducedMotion} speed={speed} quality={quality} focus={!!selected}/>
            {/* Reference-inspired medical studio lighting; realistic material detail remains visible. */}
            <ambientLight intensity={0.28} color="#ffffff" />
            <hemisphereLight args={['#dceeff', '#344960', 0.65]} />
            <directionalLight position={[4, 7, 5]} intensity={selected?2.15:2.55} color="#fff5ee" />
            <directionalLight position={[-4, 2, -4]} intensity={2.35} color="#c3e8ff" />
            <directionalLight position={[0, -5, 2]} intensity={0.65} color="#ffffff" />

            <Suspense
              fallback={
                <Html center>
                  <div
                    style={{
                      padding: '8px 16px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(7, 16, 14, 0.9)',
                      border: '1px solid #22c55e',
                      color: '#6ee7b7',
                      fontSize: '12px',
                      fontWeight: 600,
                    }}
                  >
                    {hi ? '3D एनाटॉमी मॉडल लोड हो रहे हैं…' : 'Loading Anatomical Structures…'}
                  </div>
                </Html>
              }
            >
              {/* 1. Body Skin Surface */}
              {showSkin&&<Suspense fallback={null}><BodySilhouette hd={highDetailAvailable&&(highDetail||quality==='studio')} opacity={isolate ? 0 : selected&&ghost ? opacity*.25 : opacity} visible={showSkin} /></Suspense>}

              {/* 2. Authentic Skeletal Thoracic Assembly from BodyParts3D */}
              {showSkeleton&&!isolate&&<Suspense fallback={null}><SkeletalAssembly
                visible={showSkeleton && !isolate}
                opacity={selected && ghost ? 0.012 : systemMode==='skeletal' ? .78 : .78*structure + reveal*(illuminated?.055:.65)}
                onSelect={(name) => chooseOrgan('heart')} // Framing chest on rib click
              /></Suspense>}

              {/* 3. Authentic Vascular Tree from BodyParts3D */}
              {showVascular&&!isolate&&<Suspense fallback={null}><VascularNetwork
                visible={showVascular && !isolate}
                opacity={selected && ghost ? 0.035 : systemMode==='circulatory' ? .85 : .85*structure + reveal*(illuminated?.16:.92)}
                onSelect={() => chooseOrgan('heart')}
              /></Suspense>}

              {/* 4. Visceral Organs (All 8 key organs) */}
              {showOrgans && organKeys.filter(k=>systemMode==='all'||(systemMode==='digestive'&&['liver','stomach','pancreas','intestines'].includes(k))||(systemMode==='circulatory'&&k==='heart')||(systemMode==='respiratory'&&k==='lungs')||(systemMode==='nervous'&&k==='brain' )).filter(k=>!disabledSystems.has(['heart','lungs'].includes(k)?'cardiopulmonary':['liver','stomach','pancreas','intestines'].includes(k)?'digestive':k==='kidneys'?'renal':'other')).map((k) => (
                <Suspense key={k} fallback={null}><OrganGeometry
                  key={k}
                  url={(highDetailAvailable&&(highDetail||quality==='studio'||(selected===k&&quality!=='mobile'))?'/models/high-detail/':'/models/') + k + '.glb'}
                  organId={k}
                  opacity={reveal}
                  color={atlasColors[k] ?? organs[k].color}
                  selected={selected}
                  hidden={hidden}
                  isolate={isolate}
                  onSelect={chooseOrgan}
                  onBounds={rememberBounds}
                  labMode={labRows.length>0}
                  labRow={labByOrgan[k]}
                  labFocus={labFocus}
                  time={time} reduced={reducedMotion}
                  hotspot={!immersive&&hotspots&&labels&&section==='none'&&(selected===k||(!selected&&['brain','heart','liver','intestines'].includes(k)))}
                  hi={hi}
                  ghost={ghost}
                  exploded={exploded}
                  clipping={internalSection&&selected===k?[new Plane(new Vector3(1,0,0),-(organBounds[k]?shiftedBounds(organBounds[k],exploded).center[0]:ORGAN_DATA[k].center[0]))]:clipping}
                  highlighted={highlighted.includes(k)}
                  illuminated={illuminated}
                /></Suspense>
              ))}


              {/* 6. Labels are rendered outside the canvas to avoid occlusion. */}
            </Suspense>

            <CameraControls ref={controls} makeDefault minDistance={0.08} maxDistance={30} smoothTime={0.42} draggingSmoothTime={.095} dollySpeed={.84} restThreshold={.001} mouseButtons={{left:CameraControlsImpl.ACTION.ROTATE,middle:CameraControlsImpl.ACTION.DOLLY,right:CameraControlsImpl.ACTION.TRUCK,wheel:CameraControlsImpl.ACTION.DOLLY}} touches={{one:CameraControlsImpl.ACTION.TOUCH_ROTATE,two:CameraControlsImpl.ACTION.TOUCH_DOLLY_TRUCK,three:CameraControlsImpl.ACTION.TOUCH_TRUCK}} />
            <CameraRig view={view} controls={controls} rotating={rotating&&!reducedMotion}/>
          </Canvas>
        </ViewerBoundary>

        {selected&&labels&&hotspots&&!immersive&&!hidden.has(selected)&&showOrgans&&
          <span className="studio-current" role="status">{atlasNames[selected]?.[hi?1:0]}</span>}
        <button type="button" className="studio-focus" aria-pressed={immersive} onClick={()=>setImmersive(v=>!v)}>
          {immersive ? <Minimize size={15}/> : <Maximize size={15}/>}
          {immersive ? (hi?'बाहर':'Exit') : (hi?'पूर्ण स्क्रीन':'Immerse')}
        </button>
        <button type="button" className="atlas-illumination-switch"
          aria-pressed={illuminated}
          onClick={() => setIlluminated((value) => !value)}
          title={hi ? 'अंगों की शैक्षिक रोशनी' : 'Educational organ illumination, not diagnostic'}>
          <Sparkles size={15}/>
          {illuminated ? (hi ? 'रोशनी चालू' : 'Organ illumination ON') : (hi ? 'रोशनी बंद' : 'Illuminate organs')}
        </button>
        <div className="atlas-educational-disclaimer">
          {hi ? 'सिर्फ शारीरिक शिक्षा • रोग का निदान नहीं' : 'ANATOMY VISUALIZATION · NOT A DIAGNOSIS'}
        </div>

        {/* Viewport Floating Controls: View Presets & Zoom Tools */}
        <div
          className="studio-presets"
          style={{
            position: 'absolute',
            bottom: '12px',
            left: '12px',
            display: 'flex',
            gap: '6px',
            flexWrap: 'wrap',
            zIndex: 10,
          }}
        >
          <button
            type="button"
            onClick={() => region('full')}
            style={{
              padding: '5px 10px',
              borderRadius: '6px',
              backgroundColor: 'rgba(15, 31, 26, 0.85)',
              border: '1px solid #234739',
              color: '#d1fae5',
              fontSize: '11px',
              fontWeight: 600,
              cursor: 'pointer',
              backdropFilter: 'blur(4px)',
            }}
          >
            {hi ? 'पूरा शरीर' : 'Full Body'}
          </button>
          <button
            type="button"
            onClick={() => fitPreset('chest')}
            style={{
              padding: '5px 10px',
              borderRadius: '6px',
              backgroundColor: 'rgba(15, 31, 26, 0.85)',
              border: '1px solid #234739',
              color: '#d1fae5',
              fontSize: '11px',
              fontWeight: 600,
              cursor: 'pointer',
              backdropFilter: 'blur(4px)',
            }}
          >
            {hi ? 'हृदय व छाती' : 'Chest & Ribs'}
          </button>
          <button
            type="button"
            onClick={() => fitPreset('abdomen')}
            style={{
              padding: '5px 10px',
              borderRadius: '6px',
              backgroundColor: 'rgba(15, 31, 26, 0.85)',
              border: '1px solid #234739',
              color: '#d1fae5',
              fontSize: '11px',
              fontWeight: 600,
              cursor: 'pointer',
              backdropFilter: 'blur(4px)',
            }}
          >
            {hi ? 'पेट व आंतें' : 'Abdomen'}
          </button>
          <button
            type="button"
            onClick={() => fitPreset('head')}
            style={{
              padding: '5px 10px',
              borderRadius: '6px',
              backgroundColor: 'rgba(15, 31, 26, 0.85)',
              border: '1px solid #234739',
              color: '#d1fae5',
              fontSize: '11px',
              fontWeight: 600,
              cursor: 'pointer',
              backdropFilter: 'blur(4px)',
            }}
          >
            {hi ? 'मस्तिष्क' : 'Cranial / Head'}
          </button>
        </div>

        {/* Floating Quick Camera Action Bar */}
        <div
          className="studio-tools"
          style={{
            position: 'absolute',
            top: '12px',
            right: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            zIndex: 10,
          }}
        >
          <button
            type="button"
            title="Zoom In" aria-label="Zoom in canvas"
            onClick={() => zoom(0.8)}
            style={{
              padding: '8px',
              borderRadius: '8px',
              backgroundColor: 'rgba(15, 31, 26, 0.85)',
              border: '1px solid #234739',
              color: '#d1fae5',
              cursor: 'pointer',
            }}
          >
            <ZoomIn size={16} />
          </button>
          <button
            type="button"
            title="Zoom Out" aria-label="Zoom out canvas"
            onClick={() => zoom(1.25)}
            style={{
              padding: '8px',
              borderRadius: '8px',
              backgroundColor: 'rgba(15, 31, 26, 0.85)',
              border: '1px solid #234739',
              color: '#d1fae5',
              cursor: 'pointer',
            }}
          >
            <ZoomOut size={16} />
          </button>
          <button
            type="button"
            title="Toggle Labels"
            onClick={() => setLabels(!labels)}
            style={{
              padding: '8px',
              borderRadius: '8px',
              backgroundColor: labels ? '#134e3a' : 'rgba(15, 31, 26, 0.85)',
              border: labels ? '1px solid #34d399' : '1px solid #234739',
              color: '#d1fae5',
              cursor: 'pointer',
            }}
          >
            <Eye size={16} />
          </button>
          <button
            type="button"
            title="Auto Rotate Turntable"
            disabled={reducedMotion} aria-pressed={rotating} onClick={() => setRotating(!rotating)}
            style={{
              padding: '8px',
              borderRadius: '8px',
              backgroundColor: rotating ? '#134e3a' : 'rgba(15, 31, 26, 0.85)',
              border: rotating ? '1px solid #34d399' : '1px solid #234739',
              color: '#d1fae5',
              cursor: 'pointer',
            }}
          >
            <RotateCw size={16} />
          </button>
          <button
            type="button"
            title="Reset View"
            onClick={restore}
            style={{
              padding: '8px',
              borderRadius: '8px',
              backgroundColor: 'rgba(15, 31, 26, 0.85)',
              border: '1px solid #234739',
              color: '#d1fae5',
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={16} />
          </button>
        </div>
      </div>
      {labels && <aside className="atlas-label-rail atlas-label-rail-right" aria-label="More anatomy labels">
        {['heart','stomach','pancreas','intestines'].map(k=><button key={k} type="button" className="atlas-label-card" aria-pressed={selected===k} onClick={()=>chooseOrgan(k)} style={{borderLeftColor:atlasColors[k],'--organ-color':atlasColors[k]} as React.CSSProperties}><strong style={{color:atlasColors[k]}}>{atlasNames[k][hi?1:0]}</strong><span>{atlasDescriptions[k][hi?1:0]}</span></button>)}
      </aside>}
      </div>
      </>
      )}

      <div className="atlas-search-v3"><input aria-label={hi ? 'अंग खोजें' : 'Search anatomy'} placeholder={hi ? 'अंग खोजें…' : 'Search organs…'} value={organSearch} onChange={(e) => setOrganSearch(e.target.value)} /><button type="button" aria-pressed={isolate} disabled={!selected} onClick={() => setIsolate(v => !v)}>{isolate ? (hi ? 'पूरा शरीर' : 'Show body') : (hi ? 'अलग देखें' : 'Isolate organ')}</button></div>
      <div className="atlas-organ-list-v3" style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
        {organKeys.filter(k => (k + ' ' + organs[k].en + ' ' + organs[k].hi).toLowerCase().includes(organSearch.trim().toLowerCase())).map((k) => {
          const isSel = selected === k;
          const isHigh = highlighted.includes(k);
          return (
            <button
              key={k}
              type="button"
              onClick={() => chooseOrgan(k)}
              aria-pressed={isSel}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '20px',
                fontSize: '11px',
                fontWeight: isSel ? 800 : 600,
                cursor: 'pointer',
                backgroundColor: isSel ? '#10b981' : isHigh ? 'rgba(239, 68, 68, 0.15)' : '#12241e',
                border: isSel
                  ? '1px solid #34d399'
                  : isHigh
                  ? '1px solid #ef4444'
                  : '1px solid #233e33',
                color: isSel ? '#042f24' : isHigh ? '#fca5a5' : '#c3d6cd',
                transition: 'all 0.15s ease',
              }}
            >
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: isHigh ? '#ef4444' : organs[k].color,
                }}
              />
              <span>{organs[k][hi ? 'hi' : 'en']}</span>
              {isHigh && (
                <span
                  style={{
                    fontSize: '9px',
                    backgroundColor: '#7f1d1d',
                    color: '#fecaca',
                    padding: '1px 5px',
                    borderRadius: '10px',
                    fontWeight: 800,
                  }}
                >
                  ALERT
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Enhanced Simple Insights Panel for the Selected Organ */}
      {activeOrgan && activeOrganMeta && activeAnatomyData ? (
        <section
          style={{
            backgroundColor: '#0f231b',
            border: isAbnormal ? '1.5px solid #dc2626' : '1px solid #204c3a',
            borderRadius: '14px',
            padding: '16px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
          }}
        >
          {/* Header row: Nomenclature & Health Status */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '50%',
                    backgroundColor: activeOrganMeta.color,
                  }}
                />
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 900, color: '#f0fdf4' }}>
                  {activeOrganMeta[hi ? 'hi' : 'en']}
                </h3>
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontFamily: 'monospace',
                    backgroundColor: '#1b3b2e',
                    color: '#6ee7b7',
                    border: '1px solid #285a46',
                  }}
                >
                  {activeAnatomyData.latin} · {activeAnatomyData.ta2Id}
                </span>
              </div>
              <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#9bb1a7', fontFamily: 'monospace' }}>
                FMA ID: {activeAnatomyData.fmaId} · Dosha: {activeAnatomyData.ayurveda.dosha} ({activeAnatomyData.ayurveda.dhatu})
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {isAbnormal ? (
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 10px',
                    borderRadius: '20px',
                    backgroundColor: '#450a0a',
                    border: '1px solid #ef4444',
                    color: '#fca5a5',
                    fontSize: '11px',
                    fontWeight: 700,
                  }}
                >
                  <AlertTriangle size={13} />
                  {hi ? 'जांच रिपोर्ट में ध्यान देने योग्य' : 'Lab Biomarker Attention'}
                </span>
              ) : (
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 10px',
                    borderRadius: '20px',
                    backgroundColor: '#064e3b',
                    border: '1px solid #10b981',
                    color: '#a7f3d0',
                    fontSize: '11px',
                    fontWeight: 700,
                  }}
                >
                  <CheckCircle2 size={13} />
                  {hi ? 'सामान्य व स्वस्थ स्थिति' : 'Healthy / Normal Range'}
                </span>
              )}

              {onOpenCareModal && (
                <button
                  type="button"
                  onClick={onOpenCareModal}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '8px',
                    backgroundColor: '#16a34a',
                    border: 'none',
                    color: '#ffffff',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <Sparkles size={14} />
                  <span>{hi ? 'पूर्ण आहार व देखभाल' : 'Full Care Guide'}</span>
                </button>
              )}
            </div>
          </div>

          {/* 1. Simple Plain-Language Explanation */}
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '8px',
              backgroundColor: '#0b1b15',
              border: '1px solid #1a382c',
              fontSize: '13px',
              lineHeight: 1.5,
              color: '#d1fae5',
            }}
          >
            <strong>{hi ? 'यह अंग क्या करता है (सरल शब्दों में): ' : 'What this organ does: '}</strong>
            <span>{hi ? activeAnatomyData.simpleExplainHi : activeAnatomyData.simpleExplainEn}</span>
          </div>

          {/* 2. Key Connected Lab Biomarkers */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#82a393' }}>
              {hi ? 'संबंधित लैब टेस्ट:' : 'Monitored Biomarkers:'}
            </span>
            {activeOrganMeta.markers.map((marker) => (
              <span
                key={marker}
                style={{
                  padding: '3px 8px',
                  borderRadius: '6px',
                  fontSize: '10px',
                  fontWeight: 600,
                  backgroundColor: '#163328',
                  border: '1px solid #234f3e',
                  color: '#6ee7b7',
                }}
              >
                {marker}
              </span>
            ))}
          </div>

          {/* 3. Daily Actionable Food & Habit Insights */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '10px',
              paddingTop: '6px',
            }}
          >
            {/* Foods to Eat */}
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                backgroundColor: '#0a1a14',
                border: '1px solid #1b4030',
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  color: '#4ade80',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  marginBottom: '4px',
                }}
              >
                <Apple size={13} />
                {hi ? 'लाभकारी भोजन (खाएं):' : 'Foods to Favor:'}
              </span>
              <p style={{ margin: 0, fontSize: '11px', color: '#a7f3d0', lineHeight: 1.4 }}>
                {(activeOrganMeta.care?.[hi ? 'hi' : 'en']?.foodsToEat || []).slice(0, 2).join(' • ')}
              </p>
            </div>

            {/* Foods to Avoid */}
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                backgroundColor: '#170f10',
                border: '1px solid #4a191f',
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  color: '#fb7185',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  marginBottom: '4px',
                }}
              >
                <Ban size={13} />
                {hi ? 'सीमित करें या बचें:' : 'Foods to Limit:'}
              </span>
              <p style={{ margin: 0, fontSize: '11px', color: '#fecdd3', lineHeight: 1.4 }}>
                {(activeOrganMeta.care?.[hi ? 'hi' : 'en']?.foodsToAvoid || []).slice(0, 2).join(' • ')}
              </p>
            </div>

            {/* Daily Habit */}
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                backgroundColor: '#0a171d',
                border: '1px solid #163c4e',
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  color: '#38bdf8',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  marginBottom: '4px',
                }}
              >
                <Clock size={13} />
                {hi ? 'स्वस्थ दिनचर्या आदत:' : 'Simple Daily Habit:'}
              </span>
              <p style={{ margin: 0, fontSize: '11px', color: '#bae6fd', lineHeight: 1.4 }}>
                {(activeOrganMeta.care?.[hi ? 'hi' : 'en']?.lifestyle || []).slice(0, 1)[0] ||
                  'Daily 20-30 min physical activity & hydration'}
              </p>
            </div>
          </div>
        </section>
      ) : (
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: '#0f1f1a',
            borderRadius: '10px',
            border: '1px solid #1a382e',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            color: '#94a39b',
            fontSize: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Info size={16} color="#34d399" />
            <span>
              {hi
                ? '3D मॉडल पर किसी भी अंग (जैसे हृदय, लिवर, पैंक्रियाज) पर क्लिक करें या ऊपर बटन चुनें।'
                : 'Click any organ (Heart, Liver, Pancreas, Kidneys, etc.) in the 3D body to inspect realistic structure & simple health care insights.'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => chooseOrgan('heart')}
            style={{
              padding: '5px 12px',
              borderRadius: '6px',
              backgroundColor: '#1b4332',
              border: '1px solid #2d6a4f',
              color: '#a7f3d0',
              fontWeight: 600,
              fontSize: '11px',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {hi ? 'उदाहरण: हृदय चुनें' : 'Try: Select Heart'}
          </button>
        </div>
      )}

      {/* Deep BodyParts3D & Z-Anatomy 2,234 Meshes Catalog Modal */}
      <DeepAnatomyModal
        isOpen={showCatalogModal}
        onClose={() => setShowCatalogModal(false)}
        onSelectOrgan={(org) => chooseOrgan(org)}
        hi={hi}
      />
    </div>
  );
}
