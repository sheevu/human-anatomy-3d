import * as T from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export type Part = {id:string; name:string; system:string; fma:string; center:[number,number,number]; size:[number,number,number]};
export const layers:Record<string,[string,string,string]> = {
  skeleton:['Skeleton','कंकाल','#e6d1ae'], muscles:['Muscles','मांसपेशियाँ','#b1584c'],
  organs:['Viscera','आंतरिक अंग','#bc7970'], heart:['Heart','हृदय','#ae4944'],
  arteries:['Arteries','धमनियाँ','#c34943'], veins:['Veins','शिराएँ','#577d9f'],
  fascia:['Connective tissue','संयोजी ऊतक','#d7c4a6'], joints:['Discs & cartilage','डिस्क और उपास्थि','#8eb4ad'],
  neural:['Brain structures','मस्तिष्क','#d5ab98'], skin:['Skin','त्वचा','#c39678']
};
export function clinicalKey(p:Part) {
  if (p.id.startsWith('group-')) return p.id.slice(6);
  if (p.system==='heart') return 'heart';
  if (p.system==='neural') return 'brain';
  if (/lung/i.test(p.name)) return 'lungs';
  if (/kidney/i.test(p.name)) return 'kidneys';
  if (/jejunum|ileum|colon|rectum|appendix/i.test(p.name)) return 'intestines';
  return ['liver','stomach','pancreas'].find(k=>p.name.toLowerCase()===k) || null;
}
export function organGroups(parts:Part[]):Part[]{
  const labels:Record<string,string>={heart:'Heart',lungs:'Lungs',kidneys:'Kidneys',brain:'Brain structures',intestines:'Intestinal structures'};
  return Object.entries(labels).flatMap(([key,name])=>{
    const members=parts.filter(p=>clinicalKey(p)===key);if(!members.length)return [];
    const bounds=new T.Box3();
    for(const p of members){
      const center=new T.Vector3(...p.center),half=new T.Vector3(...p.size).multiplyScalar(.5);
      bounds.expandByPoint(center.clone().sub(half));bounds.expandByPoint(center.add(half));
    }
    return [{id:'group-'+key,name,system:members[0].system,fma:'',center:bounds.getCenter(new T.Vector3()).toArray(),size:bounds.getSize(new T.Vector3()).toArray()}];
  });
}
export type Settings={enabled:string[]; half:boolean; selected:string|null; mode:'normal'|'isolate'|'ghost'; plane:string; cut:number; spread:number; highlighted:string[]};
function tissue(p:Part) {
  if (/lung/i.test(p.name)) return '#d59a91';
  if (/liver/i.test(p.name)) return '#885047';
  if (/gallbladder/i.test(p.name)) return '#82955c';
  if (/kidney|spleen/i.test(p.name)) return '#984d52';
  if (/pancreas/i.test(p.name)) return '#d3a46b';
  if (/ileum|jejunum/i.test(p.name)) return '#cc8c77';
  return layers[p.system][2];
}
export class Dissection {
  private renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  private scene=new T.Scene();
  private camera=new T.PerspectiveCamera(30,1,.008,18);
  private controls:OrbitControls;
  private loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private meshes=new Map<string,T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>>();
  private loading=new Map<string,Promise<void>>();
  private byId:Map<string,Part>;
  private frame=0;
  private ended=false;
  private observer:ResizeObserver;
  private down=[0,0];
  private clip=new T.Plane();
  private targetPart:Part|null=null;
  private lod:string;
  private interacting=false;
  private lastDraw=0;
  private ray=new T.Raycaster();
  private activePointers=new Set<number>();
  private multitouch=false;
  private state:Settings|null=null;
  constructor(private host:HTMLElement,parts:Part[],private pick:(p:Part)=>void) {
    this.byId=new Map(parts.map(p=>[p.id,p]));
    this.lod=matchMedia('(max-width: 700px)').matches?'mobile':'standard';
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,this.lod==='mobile'?1.5:2));
    this.renderer.localClippingEnabled=true;
    this.renderer.toneMapping=T.ACESFilmicToneMapping;
    this.renderer.setClearColor(0,0);
    const canvas=this.renderer.domElement;
    canvas.setAttribute('aria-label','Interactive 3D human anatomy');
    host.appendChild(canvas);
    this.controls=new OrbitControls(this.camera,canvas);
    this.controls.minDistance=.025; this.controls.maxDistance=6;
    this.controls.addEventListener('change',this.draw);
    this.controls.addEventListener('start',()=>{this.interacting=true;this.lastDraw=0});
    this.controls.addEventListener('end',()=>{
      this.interacting=false;
      this.renderer.setPixelRatio(Math.min(devicePixelRatio,this.lod==='mobile'?1.5:2));this.draw();
    });
    this.scene.add(new T.HemisphereLight(0xfff3e9,0x68727a,1.55));
    for(const [x,y,z,color,power] of [[2,4,4,0xffedda,2.45],[-3,1,2,0xffe1cd,.85],[1,2,-3,0xc2dced,1.7]]) {
      const light=new T.DirectionalLight(color,power); light.position.set(x,y,z);this.scene.add(light);
    }
    canvas.addEventListener('pointerdown',this.start);
    canvas.addEventListener('pointerup',this.end);
    canvas.addEventListener('pointercancel',this.cancel);
    this.observer=new ResizeObserver(()=>this.resize());
    this.observer.observe(host);this.resize();
  }
  private draw=()=>{
    if(this.ended || this.frame) return;
    this.frame=requestAnimationFrame(time=>{
      this.frame=0;
      if(this.interacting&&this.lastDraw&&time-this.lastDraw>40){
        const ratio=this.renderer.getPixelRatio();
        if(ratio>.8)this.renderer.setPixelRatio(Math.max(.8,ratio*.85));
      }
      this.lastDraw=time;this.renderer.render(this.scene,this.camera);
    });
  };
  private resize(){
    const w=this.host.clientWidth,h=this.host.clientHeight;
    if(!w||!h)return;
    this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
    this.focus(this.targetPart);
  }
  focus(p:Part|null){
    this.targetPart=p;
    const center=new T.Vector3(...(p?.center||[0,0,0] as [number,number,number]));
    const mesh=p && this.meshes.get(p.id);
    if(mesh && p)center.addScaledVector(this.explosion(p),this.state?.spread||0);
    const size=p?.size||[.69,1.73,.32];
    const tangent=Math.tan(T.MathUtils.degToRad(this.camera.fov/2));
    const distance=Math.max(.06,Math.max(size[1],size[0]/this.camera.aspect)/(2*tangent)*1.08+size[2]/2);
    this.controls.target.copy(center);
    this.camera.position.copy(center).add(new T.Vector3(0,0,distance));
    this.controls.update(); this.draw();
  }
  private start=(e:PointerEvent)=>{this.activePointers.add(e.pointerId);if(this.activePointers.size>1)this.multitouch=true;this.down=[e.clientX,e.clientY]};
  private cancel=(e:PointerEvent)=>{this.activePointers.delete(e.pointerId);if(!this.activePointers.size)this.multitouch=false};
  private end=(e:PointerEvent)=>{
    const multi=this.multitouch;this.cancel(e);
    if(multi||e.button!==0||Math.hypot(e.clientX-this.down[0],e.clientY-this.down[1])>5)return;
    const r=this.host.getBoundingClientRect();
    this.ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),this.camera);
    const hit=this.ray.intersectObjects([...this.meshes.values()].filter(m=>m.visible && m.material.opacity>.2),false)
      .find(h=>!this.state?.plane || this.clip.distanceToPoint(h.point)>=0);
    if(hit){const p=this.byId.get(hit.object.name);if(p)this.pick(p)}
  };
  private explosion(p:Part){
    const v=new T.Vector3(...p.center);
    v.y*=.28;v.z+=.045;
    return v.normalize().multiplyScalar(.13+Math.abs(p.center[1])*.12);
  }
  private async load(layer:string){
    const {scene}=await this.loader.loadAsync('/models/dissection/'+layer+'-'+this.lod+'.glb');
    scene.updateMatrixWorld(true);
    const items:T.Mesh[]=[];
    scene.traverse(o=>{if(o instanceof T.Mesh)items.push(o)});
    for(const m of items){
      const original=m.material as T.Material;
      const id=this.byId.has(m.name)?m.name:m.parent?.name;
      const p=id && this.byId.get(id);
      if(this.ended||!p){m.geometry.dispose();original.dispose();continue}
      const material=new T.MeshStandardMaterial({color:tissue(p),vertexColors:!!m.geometry.attributes.color,roughness:p.system==='skeleton'?.73:.52,side:T.DoubleSide});
      if(!['skeleton','joints'].includes(p.system)){
        // Low-cost wrapped backlight for soft tissue; does not change geometry.
        material.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
            #include <lights_fragment_end>
            #if NUM_DIR_LIGHTS > 0
              float backlight = max(0.0, dot(-normal, directionalLights[0].direction));
              reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.12,0.045,0.025) * backlight;
            #endif
          `);
        };
      }
      const mesh=new T.Mesh(m.geometry,material);
      m.matrixWorld.decompose(mesh.position,mesh.quaternion,mesh.scale);
      mesh.name=p.id;mesh.userData.origin=mesh.position.clone();
      this.scene.add(mesh);this.meshes.set(p.id,mesh);original.dispose();
    }
  }
  async update(state:Settings){
    this.state=state;this.apply();
    await Promise.all(state.enabled.map(layer=>{
      let job=this.loading.get(layer);
      if(!job){job=this.load(layer).catch(e=>{this.loading.delete(layer);throw e});this.loading.set(layer,job)}
      return job;
    }));
    if(!this.ended)this.apply();
  }
  private apply(){
    const s=this.state;if(!s)return;
    const axis=s.plane==='sagittal'?0:s.plane==='transverse'?1:2;
    const extent=[.36,.88,.17][axis];
    this.clip.normal.set(0,0,0).setComponent(axis,-1);this.clip.constant=s.cut*extent;
    for(const [id,m] of this.meshes){
      const p=this.byId.get(id)!;const selected=id===s.selected || s.selected==='group-'+clinicalKey(p);
      m.visible=s.enabled.includes(p.system) && (selected || !s.half || p.system!=='muscles' || p.center[0]<0) && (s.mode!=='isolate'||selected);
      if(!m.visible)continue;
      m.position.copy(m.userData.origin).addScaledVector(this.explosion(p),s.spread);
      const mat=m.material;
      const ghost=s.mode==='ghost'&&!selected;
      mat.opacity=ghost?.085:1;mat.transparent=ghost;mat.depthWrite=!ghost;
      mat.side=ghost?T.FrontSide:T.DoubleSide;
      mat.color.set(selected?'#f4bb70':tissue(p));
      mat.emissive.set(selected?'#6c3614':s.highlighted.includes(clinicalKey(p)||'-')?'#66370e':'#000000');
      if(Boolean(mat.clippingPlanes?.length)!==Boolean(s.plane)){mat.clippingPlanes=s.plane?[this.clip]:null;mat.needsUpdate=true}
    }
    this.draw();
  }
  destroy(){
    this.ended=true;cancelAnimationFrame(this.frame);this.observer.disconnect();
    this.controls.dispose();this.meshes.forEach(m=>{m.geometry.dispose();m.material.dispose()});
    this.renderer.dispose();this.renderer.domElement.remove();
  }
}
