import {lazy,Suspense,useState,useRef} from 'react';
import {ShieldCheck,Camera,FileUp} from 'lucide-react';
import {organs} from './medical.js';
import LabReportExplorer from './LabReportExplorer';
import type {LabRow} from './biomarkerMap';
const Anatomy=lazy(()=>import('./Anatomy'));
export default function PublicAnatomy(){
 const [selected,setSelected]=useState<string|null>(null),[hi,setHi]=useState(false),[stage,setStage]=useState<'report'|'body'>('report'),[rows,setRows]=useState<LabRow[]>([]);
 const [reading,setReading]=useState(''),[extracted,setExtracted]=useState(''),[error,setError]=useState('');const token=useRef(0);
 const organ=selected?organs[selected as keyof typeof organs]:null;
 async function read(file?:File){if(!file)return;const t=++token.current;setError('');setRows([]);setExtracted('');setReading('Reading report…');try{if(file.size>15*1024*1024)throw Error('Maximum 15 MB');if(!/\.(pdf|png|jpe?g|webp|txt)$/i.test(file.name))throw Error('Supported: PDF, JPG, PNG, WEBP, TXT');const {recognize}=await import('./ocr');const s=await recognize(file,p=>{if(t===token.current)setReading(p)});if(t===token.current){setExtracted(s);if(!s.trim())setError('No text detected. Try a clearer image.')}}catch(e){if(t===token.current)setError(String(e))}finally{if(t===token.current)setReading('')}}
 return <main className="public-atlas"><header><a className="brand" href="/"><ShieldCheck size={28}/>VedaShield AI</a><div className="row wrap"><button className="secondary" onClick={()=>{setHi(!hi);document.documentElement.lang=hi?'en':'hi'}}>{hi?'English':'हिंदी'}</button><a className="secondary" href="/">Health workspace</a></div></header>
 {stage==='report'?<section className="card" style={{maxWidth:780,margin:'24px auto'}}><span className="eyebrow">STEP 01 · REPORT INTAKE</span><h1>{hi?'अपनी रिपोर्ट जोड़ें':'Turn your report into a health map'}</h1><p>Upload a lab report, take a photo, or explore the full body without a report. Review every extracted value before applying it.</p>
 <div className="row wrap"><label className="secondary"><FileUp size={20}/> PDF / image / TXT <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt" onChange={e=>void read(e.target.files?.[0])}/></label><label className="secondary"><Camera size={20}/> Take report photo <input type="file" accept="image/*" capture="environment" onChange={e=>void read(e.target.files?.[0])}/></label></div>
 {reading&&<p role="status">{reading}</p>}{error&&<p role="alert">{error}</p>}
 <LabReportExplorer key={extracted} initialText={extracted} rows={rows} onRows={setRows} onFocus={r=>{setSelected(r.organ);setStage('body')}}/>
 <p>{rows.length} reviewed biomarkers ready</p><div className="row wrap"><button disabled={!!reading||!rows.length} onClick={()=>setStage('body')}>View report on 3D body</button><button className="secondary" onClick={()=>{token.current++;setReading('');setRows([]);setStage('body')}}>Explore full body without report</button></div><small>Local text extraction. OCR language assets may require a first-time download. No diagnosis.</small></section>:<><div className="row wrap"><button className="secondary" onClick={()=>{setStage('report');setSelected(null);setExtracted('')}}>← Report intake</button></div><section className="card"><Suspense fallback={<p className="empty">Loading anatomy explorer…</p>}><Anatomy large initialLabRows={rows} selected={selected} onSelect={setSelected} hi={hi}/></Suspense>{organ&&<div className="public-organ-description" aria-live="polite"><h2>{organ[hi?'hi':'en']}</h2><p>{organ.description[hi?1:0]}</p></div>}</section></>}</main>
}
