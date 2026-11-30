import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowUpRight,Box,Check,ChevronDown,Focus,Layers,RotateCcw,ScanLine,Search,X} from 'lucide-react';
import {clinicalKey,Dissection,organGroups,layers,type Part,type Settings} from './dissection';
import './dissection.css';

export interface AnatomyProps {
  selected:string|null;onSelect:(s:string|null)=>void;highlighted?:string[];hi?:boolean;large?:boolean;
  onOpenCareModal?:()=>void;onOpenChatWithOrgan?:(organ:string)=>void;
}
const initial=():Settings=>({enabled:['skeleton','muscles','organs','heart','arteries'],half:true,selected:null,mode:'normal',plane:'',cut:0,spread:0,highlighted:[]});
const empty:string[]=[];
export default function Anatomy({selected,onSelect,highlighted=empty,hi=false,large=false,onOpenCareModal,onOpenChatWithOrgan}:AnatomyProps){
  const [parts,setParts]=useState<Part[]>([]),[state,setState]=useState(initial);
  const [panel,setPanel]=useState(''),[query,setQuery]=useState(''),[busy,setBusy]=useState(true),[error,setError]=useState('');
  const host=useRef<HTMLDivElement>(null),engine=useRef<Dissection|null>(null);
  const [retry,setRetry]=useState(0);
  const entries=useMemo(()=>[...organGroups(parts),...parts],[parts]);
  const active=entries.find(p=>p.id===state.selected);
  const key=active && clinicalKey(active);
  const tr=(en:string,hindi:string)=>hi?hindi:en;
  function select(p:Part,notify=true){
    setState(s=>({...s,selected:p.id,enabled:s.enabled.includes(p.system)?s.enabled:[...s.enabled,p.system]}));
    setPanel('');engine.current?.focus(p);
    if(notify)onSelect(clinicalKey(p));
  }
  const pick=useRef(select);pick.current=select;
  useEffect(()=>{
    const ctrl=new AbortController();
    fetch('/models/dissection/parts.json',{signal:ctrl.signal}).then(r=>{if(!r.ok)throw Error(String(r.status));return r.json()})
      .then(setParts).catch(e=>{if(!ctrl.signal.aborted)setError(String(e))});
    return ()=>ctrl.abort();
  },[retry]);
  useEffect(()=>{
    if(!parts.length||!host.current)return;
    try{engine.current=new Dissection(host.current,parts,p=>pick.current(p))}catch(e){setError(String(e));return}
    return ()=>{engine.current?.destroy();engine.current=null};
  },[parts]);
  useEffect(()=>{
    if(!engine.current)return;
    let current=true;setBusy(true);
    engine.current.update({...state,highlighted}).then(()=>{if(current)setBusy(false)}).catch(e=>{if(current)setError(String(e))});
    return ()=>{current=false};
  },[state,parts,highlighted.join('|')]);
  useEffect(()=>{
    if(selected && parts.length && (!active || clinicalKey(active)!==selected)){
      const match=entries.find(p=>clinicalKey(p)===selected);
      if(match)pick.current(match,false);
    }
  },[selected,parts]);
  function reset(){setState(initial());setPanel('');setQuery('');onSelect(null);engine.current?.focus(null)}
  function toggleLayer(id:string){
    setState(s=>{
      const enabled=s.enabled.includes(id)?s.enabled.filter(k=>k!==id):[...s.enabled,id];
      const removed=active?.system===id&&!enabled.includes(id);
      return {...s,enabled,selected:removed?null:s.selected,mode:removed?'normal':s.mode};
    });
  }
  const search=query.toLowerCase().trim();
  const matches=entries.filter(p=>(p.name+' '+p.fma+' '+p.system+' '+(clinicalKey(p)||'')).toLowerCase().includes(search));
  const action=(name:string)=>setPanel(v=>v===name?'':name);
  return <section className={'dissector '+(large?'full':'')} aria-label="Anatomy explorer">
    <div className="ds-stage" ref={host}/>
    <div className="ds-caption"><span className="ds-accent"/><div><small>VEDASHIELD AI</small><h2>{tr('Human anatomy','मानव शरीर रचना')}</h2></div></div>
    <div className="ds-tools">
      <button title={tr('Find structure','संरचना खोजें')} aria-label="Find structure" onClick={()=>action('search')}><Search/></button>
      <button title={tr('Reset view','मूल दृश्य')} aria-label="Reset view" onClick={reset}><RotateCcw/></button>
    </div>
    <div className="ds-foot">
      <div className="ds-info" aria-live="polite"><span>{active?layers[active.system][hi?1:0]:tr('Dissection view','विच्छेदन दृश्य')}</span><strong>{active?active.name:tr('Whole body','संपूर्ण शरीर')}</strong>
        {active && <button aria-label="Focus selection" title="Focus selection" onClick={()=>engine.current?.focus(active)}><Focus size={17}/></button>}
      </div>
      <nav aria-label="Atlas tools">
        <button aria-expanded={panel==='layers'} onClick={()=>action('layers')}><Layers/>{tr('Layers','परतें')}</button>
        <button aria-expanded={panel==='section'} onClick={()=>action('section')}><ScanLine/>{tr('Sections','कटाव')}</button>
        <button aria-expanded={panel==='inspect'} onClick={()=>action('inspect')}><Box/>{tr('Inspect','निरीक्षण')}</button>
      </nav>
    </div>
    {busy&&!error&&<div className="ds-status" role="status">{tr('Loading anatomy…','मॉडल लोड हो रहा है…')}</div>}
    {error&&<div className="ds-status" role="alert">{tr('Anatomy could not load.','मॉडल लोड नहीं हुआ।')} <button onClick={()=>{setError('');setRetry(v=>v+1)}}>{tr('Retry','पुनः प्रयास')}</button></div>}
    {panel&&<aside className="ds-panel" aria-label={panel}>
      <header><strong>{{layers:tr('Anatomical layers','शरीर की परतें'),section:tr('Section plane','कटाव तल'),search:tr('Find a structure','संरचना खोजें'),inspect:tr('Inspect anatomy','संरचना निरीक्षण')}[panel]}</strong><button aria-label="Close panel" onClick={()=>setPanel('')}><X size={18}/></button></header>
      {panel==='layers'&&<><div className="ds-grid">{Object.entries(layers).map(([id,l])=><button key={id} aria-pressed={state.enabled.includes(id)} onClick={()=>toggleLayer(id)}><i style={{background:l[2]}}/>{l[hi?1:0]}{state.enabled.includes(id)&&<Check size={13}/>}</button>)}</div>
        <label><input type="checkbox" checked={state.half} onChange={e=>setState({...state,half:e.target.checked})}/>{tr('Show muscles on right half only','केवल दाईं ओर की मांसपेशियाँ')}</label></>}
      {panel==='search'&&<><input className="ds-search" autoFocus aria-label="Search anatomy" placeholder={tr('Name or FMA identifier','नाम या FMA पहचान')} value={query} onChange={e=>setQuery(e.target.value)}/><div className="ds-results">{matches.slice(0,60).map(p=><button key={p.id} onClick={()=>select(p)}>{p.name}<small>{p.fma}</small></button>)}{!matches.length&&tr('No matching structure','कोई संरचना नहीं मिली')}</div></>}
      {panel==='section'&&<><select aria-label="Section plane" value={state.plane} onChange={e=>setState({...state,plane:e.target.value,cut:0})}>
        {['','coronal','sagittal','transverse'].map((v,i)=><option key={v} value={v}>{hi?['पूरा मॉडल','कोरोनल','सैजिटल','अनुप्रस्थ'][i]:['Whole model','Coronal','Sagittal','Transverse'][i]}</option>)}</select>
        <label>{tr('Cut position','कटाव की स्थिति')}<input type="range" aria-label="Cut position" disabled={!state.plane} min="-1" max="1" step=".01" value={state.cut} onChange={e=>setState({...state,cut:+e.target.value})}/></label></>}
      {panel==='inspect'&&<><label>{tr('Exploded view','संरचनाएँ अलग करें')}<input aria-label="Exploded view" type="range" min="0" max="1" step=".01" value={state.spread} onChange={e=>setState({...state,spread:+e.target.value})}/></label>
        {active?<><strong>{active.name}</strong><div className="ds-grid">{(['normal','isolate','ghost'] as const).map((mode,i)=><button key={mode} aria-pressed={mode===state.mode} onClick={()=>setState({...state,mode})}>{hi?['सामान्य','अलग करें','आसपास पारदर्शी'][i]:['Context','Isolate','Ghost context'][i]}</button>)}</div>
        {key&&onOpenCareModal&&<button onClick={onOpenCareModal}>{tr('Organ insights','अंग की जानकारी')}<ArrowUpRight size={14}/></button>}
        {key&&onOpenChatWithOrgan&&<button onClick={()=>onOpenChatWithOrgan(key)}>{tr('Discuss this organ','इस अंग पर चर्चा करें')}</button>}</>:<button onClick={()=>action('search')}>{tr('Select a structure to isolate or ghost','अलग देखने के लिए संरचना चुनें')}<ChevronDown size={14}/></button>}
        <a href="/models/dissection/CREDITS.txt" target="_blank" rel="noreferrer">BodyParts3D · {tr('Source credits','स्रोत')}</a></>}
    </aside>}
  </section>
}
