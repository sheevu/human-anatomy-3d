import {useMemo} from 'react';
import {Html,useGLTF} from '@react-three/drei';
import {Box3,DoubleSide,Mesh,Plane,Vector3} from 'three';

// Source identifiers in public/models/atlas/manifest.json. Keep original scale.
// Offset the four meshes in the anterior view so the posterior atrium stays visible.
export const chambers=[
 {id:'vessels-dd9470a0f74c',color:'#57c9ff',x:-.155,y:.155,
  name:['Right atrium','दायाँ आलिंद'],info:['Receives oxygen-poor blood from the body and passes it to the right ventricle.','शरीर से कम ऑक्सीजन वाला रक्त लेकर दाएँ निलय में भेजता है।']},
 {id:'vessels-f36d47841d28',color:'#548afc',x:-.155,y:-.155,
  name:['Right ventricle','दायाँ निलय'],info:['Pumps blood to the lungs, where it picks up oxygen.','रक्त को फेफड़ों में भेजता है, जहाँ उसे ऑक्सीजन मिलती है।']},
 {id:'vessels-8e79b7834756',color:'#ff9685',x:.155,y:.155,
  name:['Left atrium','बायाँ आलिंद'],info:['Receives oxygen-rich blood from the lungs and passes it to the left ventricle.','फेफड़ों से ऑक्सीजन युक्त रक्त लेकर बाएँ निलय में भेजता है।']},
 {id:'vessels-44ed1ae3f45a',color:'#ff526c',x:.155,y:-.155,
  name:['Left ventricle','बायाँ निलय'],info:['Pumps oxygen-rich blood through the aorta to the rest of the body.','महाधमनी से ऑक्सीजन युक्त रक्त पूरे शरीर में भेजता है।']}
];
export const heartCenter:[number,number,number]=[.052,1.223,.075];
export function HeartChambers({active,choose,cut,labels,hi}:{active:number;choose:(n:number)=>void;cut:boolean;labels:boolean;hi:boolean}){
 const {scene}=useGLTF('/models/atlas/vessels.glb');
 const parts=useMemo(()=>chambers.map(c=>{
   const source=scene.getObjectByName(c.id);
   if(!(source instanceof Mesh))throw Error('Missing heart chamber');
   const center=new Box3().setFromObject(source).getCenter(new Vector3());
   const pos=new Vector3(...heartCenter).add(new Vector3(c.x,c.y,0));
   return {geometry:source.geometry,offset:pos.clone().sub(center),pos};
 }),[scene]);
 const planes=useMemo(()=>cut?[new Plane(new Vector3(0,0,-1),heartCenter[2])]:[],[cut]);
 return <group>{parts.map(({geometry,offset,pos},i)=>{
   const c=chambers[i];
   return <group key={c.id}>
    <mesh geometry={geometry} position={offset} onClick={e=>{e.stopPropagation();choose(i)}}>
     <meshPhysicalMaterial color={c.color} roughness={.42} clearcoat={.18} side={DoubleSide}
       emissive={c.color} emissiveIntensity={active===i?.22:.035} clippingPlanes={planes}/>
    </mesh>
    {labels&&<Html center position={pos} zIndexRange={[10,8]}>
     <button className={'chamber-pin '+(c.x<0?'pin-west':'pin-east')} type="button" aria-label={c.name[+hi]} aria-pressed={active===i}
      style={{'--accent':c.color} as React.CSSProperties} onClick={()=>choose(i)}>{i+1}</button>
    </Html>}
   </group>;
 })}</group>;
}
