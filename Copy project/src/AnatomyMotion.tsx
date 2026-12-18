import { useEffect, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, Vector3 } from 'three';

export type Quality = 'auto' | 'mobile' | 'balanced' | 'studio';
export type Timeline = MutableRefObject<number>;

// The same displacement drives the camera, cut plane, mesh and tracked label.
export function offset(center: Vector3, distance: number) {
  return new Vector3(center.x, center.y - .9, center.z).normalize().multiplyScalar(distance);
}

export function motionScale(id: string, time: number, out: Vector3) {
  if (id === 'heart') {
    const phase = time * 1.15 % 1;
    const beat = (at:number,width:number) => Math.exp(-(((phase-at)/width)**2));
    const contraction = .044*beat(.24,.112) + .012*beat(.49,.07);
    return out.set(1-contraction, 1-.68*contraction, 1-contraction);
  }
  if (id === 'lungs') {
    const phase = time % 4;
    const breath = .5 - .5*Math.cos(Math.PI*(phase < 1.65 ? phase/1.65 : (4-phase)/2.35));
    return out.set(1+.022*breath,1+.04*breath,1+.032*breath);
  }
  return out.setScalar(1);
}

export function StudioDriver({time,playing,speed,quality,focus}:{
  time:Timeline; playing:boolean; speed:number; quality:Quality; focus:boolean;
}) {
  const setDpr = useThree(s=>s.setDpr);
  const size = useThree(s=>s.size);
  const sample = useRef({frames:0,seconds:0});
  const cap = quality==='mobile' ? 1 : quality==='balanced' ? 1.4 : quality==='studio' ? 2 :
    Math.min(size.width<520 ? 1.35 : 1.85, window.devicePixelRatio*(focus?1.35:1));
  useEffect(()=>{ setDpr(cap); sample.current={frames:0,seconds:0} },[cap,setDpr]);
  useFrame(({viewport},delta)=>{
    if(playing) time.current += Math.min(delta,.08)*speed;
    if(quality!=='auto' || delta>.15) {
      sample.current.frames=sample.current.seconds=0;
      return;
    }
    const s=sample.current;
    s.frames++;
    s.seconds+=delta;
    if(s.seconds<1.25)return;
    const fps=s.frames/s.seconds;
    const next=MathUtils.clamp(viewport.dpr+(fps<42?-.2:fps>56?.1:0),.85,cap);
    if(next!==viewport.dpr)setDpr(next);
    s.frames=s.seconds=0;
  },-2);
  return null;
}
