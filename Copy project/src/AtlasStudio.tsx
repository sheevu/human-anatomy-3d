import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { BufferGeometry, DirectionalLight, Float32BufferAttribute, Vector3 } from 'three';

export type Quality = 'Auto' | 'Eco' | 'Studio';

// Shared cached GLBs are position-only. Derive shading from adjacent faces once,
// without displacing any vertices or changing topology / picking indices.
export function shadeSurface(g: BufferGeometry) {
  if (!g.attributes.normal) g.computeVertexNormals();
  const idx = g.index, pos = g.attributes.position;
  if (!idx || g.attributes.color) return;
  const n = g.attributes.normal;
  const sum = new Float32Array(pos.count), count = new Uint32Array(pos.count);
  const edge = new Vector3(), vertex = new Vector3(), normal = new Vector3();
  for (let i = 0; i < idx.count; i++) {
    const a = idx.getX(i), b = idx.getX(i % 3 === 2 ? i - 2 : i + 1);
    edge.fromBufferAttribute(pos,b).sub(vertex.fromBufferAttribute(pos,a)).normalize();
    sum[a] += edge.dot(normal.fromBufferAttribute(n,a));
    count[a]++;
  }
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const cavity = Math.min(.42, Math.max(0, sum[i] / (count[i] || 1)) * 1.6);
    colors.fill(1 - cavity, i*3, i*3+3);
  }
  g.setAttribute('color', new Float32BufferAttribute(colors,3));
}

export function Studio({quality, focused}: {quality: Quality; focused: boolean}) {
  const setDpr = useThree(s=>s.setDpr);
  const invalidate = useThree(s=>s.invalidate);
  const fill = useRef<DirectionalLight>(null);
  const budget = useRef({frames:0, elapsed:0, ratio:1, cap:1});
  useEffect(()=>{
    const cap = quality==='Eco' ? 1 : quality==='Studio' ? 2 : matchMedia('(pointer: coarse)').matches ? 1.35 : 1.7;
    const ratio = Math.min(cap,window.devicePixelRatio || 1);
    budget.current={frames:0,elapsed:0,ratio,cap:ratio};
    setDpr(ratio);
    invalidate();
  },[quality,setDpr,invalidate]);
  useFrame(({camera},dt)=>{
    if (fill.current) {
      fill.current.position.copy(camera.position).normalize().multiplyScalar(6);
      fill.current.intensity += ((focused ? 1.05 : .58)-fill.current.intensity)*(1-Math.exp(-8*dt));
    }
    if (quality!=='Auto' || dt > .25 || dt<=0) return;
    const b=budget.current;
    b.elapsed+=dt;
    if (++b.frames < 45) return;
    const fps=b.frames/b.elapsed;
    const next=Math.min(b.cap, Math.max(.85,b.ratio+(fps<38?-.2:fps>56?.1:0)));
    b.frames=b.elapsed=0;
    if (Math.abs(next-b.ratio)>.01) setDpr(b.ratio=next);
  });
  return <>
    <hemisphereLight args={['#e3f4ff','#524462',.86]} />
    <directionalLight position={[4,6,4]} intensity={2.15} color="#fff1df"/>
    <directionalLight position={[-4,2,-3]} intensity={2.55} color="#81dfff"/>
    <directionalLight ref={fill} intensity={.58} color="#f4faff"/>
  </>;
}
