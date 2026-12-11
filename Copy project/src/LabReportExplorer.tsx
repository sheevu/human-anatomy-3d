import {useState,useRef} from 'react';
import {parseLab,sampleReport,statusColors,rangeLabel,type LabRow} from './biomarkerMap';
import {parseLabReport,toMapper,type ParsedLabReport} from './labReportParser';
const labels={optimal:'Within range',attention:'Outside range',elevated:'Further outside range',unknown:'Range incomplete'};
export default function LabReportExplorer({rows,onRows,onFocus,initialText=''}:{initialText?:string;rows:LabRow[];onRows:(r:LabRow[])=>void;onFocus:(r:LabRow)=>void}){
 const [error,setError]=useState(''),[confirmed,setConfirmed]=useState(false),[text,setText]=useState(initialText),[source,setSource]=useState(''),[date,setDate]=useState(''),[draft,setDraft]=useState<ParsedLabReport>(),[json,setJson]=useState<LabRow[]>();
 const generation=useRef(0);
 function reset(){generation.current++;setConfirmed(false);setDraft(undefined);setJson(undefined);setError('')}
 function extract(s:string,format:'csv'|'text'){reset();try{setDraft(parseLabReport(s,format))}catch(e){setError(String(e))}}
 return <details className="lab-hud" open={initialText?true:undefined}><summary>Lab Report Explorer · offline</summary>
 <div className="lab-actions"><button type="button" onClick={()=>{reset();onRows(parseLab(sampleReport))}}>Load sample report</button><button type="button" onClick={()=>{reset();onRows([]);setText('');setSource('');setDate('')}}>Clear</button></div>
 <label>Upload CSV or JSON <input type="file" accept=".csv,.json,text/csv,application/json" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;reset();const token=generation.current;try{if(f.size>1000000)throw Error('Maximum 1 MB');const s=await f.text();if(token!==generation.current)return;if(f.name.toLowerCase().endsWith('.json'))setJson(parseLab(JSON.parse(s)));else extract(s,'csv')}catch(err){if(token===generation.current)setError(String(err))}}}/></label>
 <label>Paste report text<textarea rows={4} value={text} placeholder="ALT: 68 U/L | 7–56" onChange={e=>{reset();setText(e.target.value)}}/></label><button type="button" onClick={()=>extract(text,'text')}>Extract biomarkers</button>
 {draft&&<><label>Lab source <input value={source} onChange={e=>{setSource(e.target.value);setConfirmed(false)}}/></label><label>Test date <input type="date" value={date} onChange={e=>{setDate(e.target.value);setConfirmed(false)}}/></label></>}
 {(draft||json)&&<section><h4>Review extracted values</h4>{(draft?.biomarkers||json||[]).map((r,i)=><div key={i} className="lab-review"><strong>{r.biomarker}: {r.value} {r.unit}</strong><small>Ref: {rangeLabel({...r,labSource:'',testDate:''})}</small><small>{r.rawLine||''}</small></div>)}{draft?.warnings.map((w,i)=><p key={i} role="status">Skipped: {w}</p>)}
 <label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I checked the extracted values, units and ranges against the original.</label>
 <button type="button" disabled={!confirmed||!(draft?.biomarkers.length||json?.length)} onClick={()=>{try{onRows(json||parseLab(toMapper(draft!,source,date)));reset()}catch(e){setError(String(e))}}}>Apply to 3D anatomy</button></section>}
 {error&&<p role="alert">{error}</p>}
 {Array.from(new Set(rows.map(r=>r.organ))).map(organ=><section key={organ}><h4>{organ.toUpperCase()}</h4>{rows.filter(r=>r.organ===organ).map((r,i)=><button className="lab-row" key={i} type="button" onClick={()=>onFocus(r)}><span style={{color:statusColors[r.status]}}>{r.biomarker}: {r.value} {r.unit} · {labels[r.status]}</span><small>Ref: {rangeLabel(r)} · {r.labSource} · {r.testDate}</small></button>)}</section>)}
 <small>Visual representation of recorded lab report values for educational exploration only. Not a medical diagnosis. Source is user supplied, not independently verified. Color bands describe numeric distance from supplied range, not clinical severity.</small>
 </details>
}
