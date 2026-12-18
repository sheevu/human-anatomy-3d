import {lazy,Suspense,useState,useRef} from 'react';
import {ShieldCheck,Camera,FileUp} from 'lucide-react';
import {organs,reviewRows,organFor,LAB_PRESETS} from './medical.js';
import LabReportExplorer from './LabReportExplorer';
import type {Row,Report} from './types';
import type {LabRow} from './biomarkerMap';
const Anatomy=lazy(()=>import('./Anatomy'));
export default function PublicAnatomy(){
 const [selected,setSelected]=useState<string|null>(null),[hi,setHi]=useState(false),[stage,setStage]=useState<'report'|'body'>('report'),[rows,setRows]=useState<LabRow[]>([]);
 const [reading,setReading]=useState(''),[extracted,setExtracted]=useState(''),[error,setError]=useState('');const token=useRef(0);
 const [draft,setDraft]=useState<Row[]>([]),[checked,setChecked]=useState(false);
 const [study,setStudy]=useState(false);
 const [lab,setLab]=useState(''),[date,setDate]=useState('');
 const [sample,setSample]=useState<typeof LAB_PRESETS[number]>();
 const report:Report={id:'local',date,lab,title:'Local report',type:'lab',text:extracted,medicines:'',verified:true,rows:draft};
 function edit(data:Row[]){setDraft(data);setChecked(false);setRows([])}
 const organ=selected?organs[selected as keyof typeof organs]:null;
 async function read(file?:File){if(!file)return;const t=++token.current;setError('');edit([]);setExtracted('');setReading('Reading report…');try{if(file.size>15*1024*1024)throw Error('Maximum 15 MB');if(!/\.(pdf|png|jpe?g|webp|txt)$/i.test(file.name))throw Error('Supported: PDF, JPG, PNG, WEBP, TXT');const {recognize}=await import('./ocr');const s=await recognize(file,p=>{if(t===token.current)setReading(p)});if(t===token.current){setExtracted(s);edit(reviewRows(s,[],study));if(!s.trim())setError('No text detected. Try a clearer image.')}}catch(e){if(t===token.current)setError(String(e))}finally{if(t===token.current)setReading('')}}
 return <main className="public-atlas"><header><a className="brand" href="/"><ShieldCheck size={28}/>VedaShield AI</a><div className="row wrap"><button className="secondary" onClick={()=>{setHi(!hi);document.documentElement.lang=hi?'en':'hi'}}>{hi?'English':'हिंदी'}</button><a className="secondary" href="/">Health workspace</a></div></header>
 {stage==='report'?<section className="card" style={{maxWidth:780,margin:'24px auto'}}><span className="eyebrow">STEP 01 · REPORT INTAKE</span><h1>{hi?'अपनी रिपोर्ट जोड़ें':'Turn your report into a health map'}</h1><p>Upload a lab report, take a photo, or explore the full body without a report. Review every extracted value before applying it.</p>
 <section className="sample-strip"><strong>{hi?'उदाहरण रिपोर्ट':'Try a sample report'}</strong>
 <div>{LAB_PRESETS.slice(-4).map(p=><button type="button" className="secondary" key={p.id} disabled={!!reading} onClick={()=>{
   setSample(p);setSelected(null);setStage('body');
 }}>{p.title}</button>)}</div>
 <small>{hi?'ये काल्पनिक उदाहरण हैं।':'Illustrative values only. Your draft stays separate.'}</small></section>
 <div className="row wrap"><label className="secondary"><FileUp size={20}/> PDF / image / TXT <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt" onChange={e=>void read(e.target.files?.[0])}/></label><label className="secondary"><Camera size={20}/> Take report photo <input type="file" accept="image/*" capture="environment" onChange={e=>void read(e.target.files?.[0])}/></label></div>
 {reading&&<p role="status">{reading}</p>}{error&&<p role="alert">{error}</p>}
 <div className="local-review">
   <label>Report text<textarea rows={4} value={extracted} placeholder="ALT 68 U/L 7–56" onChange={e=>{setExtracted(e.target.value);edit([])}}/></label>
   <label><input type="checkbox" checked={study} onChange={e=>{setStudy(e.target.checked);edit(reviewRows(extracted,[],e.target.checked))}}/> X-ray / bone study · printed text only</label>
   <div className="row wrap"><button disabled={!!reading} onClick={()=>edit(reviewRows(extracted,[],study))}>Extract results</button>
   <button className="secondary" onClick={()=>edit([...draft,{name:'',value:'',unit:'',range:''}])}>Add missing row</button></div>
   {!!draft.length&&<>
    <p>Check every row against the original. Correct errors or add missing tests before continuing.</p>
    <div className="row wrap"><label>Lab<input value={lab} onChange={e=>setLab(e.target.value)}/></label><label>Report date<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label></div>
    {draft.map((r,i)=><fieldset key={i}><legend>Result {i+1}</legend>
      {(['name','value','unit','range'] as const).map(k=><label key={k}>{k}<input value={r[k]} onChange={e=>edit(draft.map((x,j)=>j===i?{...x,[k]:e.target.value}:x))}/></label>)}
      <button className="secondary" onClick={()=>edit(draft.filter((_,j)=>j!==i))}>Remove</button>
    </fieldset>)}
    <label><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/> I checked these results against my report.</label>
    <button disabled={!!reading||!checked||draft.some(r=>!r.name.trim()||!r.value.trim())} onClick={()=>setStage('body')}>View report on 3D body</button>
   </>}
 </div>
 <LabReportExplorer key={extracted} rows={rows} onRows={r=>{edit([]);setRows(r)}} onFocus={r=>{setSelected(organFor(r.biomarker));setStage('body')}}/>
 {!!rows.length&&<button disabled={!!reading} onClick={()=>setStage('body')}>View imported results in 3D</button>}
 <button className="secondary" onClick={()=>{token.current++;setReading('');edit([]);setStage('body')}}>Explore full body without report</button>
 <p>On-device text extraction. No X-ray interpretation or diagnosis.</p></section>:<><div className="row wrap"><button className="secondary" onClick={()=>{setStage('report');setSelected(null);setSample(undefined)}}>← Report intake</button></div><section className="card"><Suspense fallback={<p className="empty">Loading anatomy explorer…</p>}><Anatomy reports={sample?[{...report,lab:sample.lab,title:sample.title,text:sample.text,date:'',rows:reviewRows(sample.text)}]:draft.length?[report]:[]} large initialLabRows={sample?[]:rows} selected={selected} onSelect={setSelected} hi={hi}/></Suspense>{organ&&<div className="public-organ-description" aria-live="polite"><h2>{organ[hi?'hi':'en']}</h2><p>{organ.description[hi?1:0]}</p></div>}</section></>}</main>
}
