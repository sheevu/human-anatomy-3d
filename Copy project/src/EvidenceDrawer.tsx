import {organs,organFor,rangeStatus} from './medical.js';
import type {Report} from './types';
export default function EvidenceDrawer({organ,reports,hi,onClose}:{organ:string;reports:Report[];hi:boolean;onClose:()=>void}){
 const meta=organs[organ as keyof typeof organs];
 const evidence=reports.filter(r=>r.verified&&r.type==='lab').flatMap(r=>r.rows.filter(row=>organFor(row.name)===organ).map((row,i)=>({row,report:r,key:r.id+':'+i})));
 return <section aria-label={hi?'अंग की जानकारी':'Organ evidence'} style={{border:'1px solid #315568',borderRadius:12,padding:16,background:'#10232e',color:'#e7f1f5',overflowWrap:'anywhere'}}>
 <div style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'center'}}><h3>{meta?(hi?meta.hi:meta.en):organ}</h3><button type="button" className="secondary" onClick={onClose}>{hi?'बंद करें':'Close'}</button></div>
 <p>{meta?.description[hi?1:0]}</p>
 <p><strong>{hi?'यह क्यों दिख रहा है?':'Why am I seeing this?'}</strong> — {hi?'जांच का अंग से शैक्षिक संबंध है, अंग की क्षति का प्रमाण नहीं।':'Educational association only; not evidence of organ damage.'}</p>
 {evidence.length===0?<p>{hi?'इस अंग से जुड़ा सत्यापित परिणाम नहीं है।':'No linked verified result in this snapshot.'}</p>:evidence.map(({row,report,key})=><article key={key} style={{borderTop:'1px solid #315568',padding:'10px 0'}}><strong>{row.name}: {row.value} {row.unit}</strong><div>{report.title} · {report.date} · {report.lab}</div><div>EXPLICIT — {hi?'रिपोर्ट की सीमा':'Reported range'}: {row.range||'—'}</div><div>DERIVED — {rangeStatus(row)}</div><div>INFERRED — {hi?'शैक्षिक अंग संबंध':'Educational organ association'}</div></article>)}
 <p>{hi?'दवा या जड़ी-बूटी का अंग से सत्यापित संबंध उपलब्ध नहीं है। कोई दवा स्वयं न बदलें।':'Verified medication or herb associations are not available in this view. Do not change medicines based on this visualization.'}</p>
 </section>;
}
