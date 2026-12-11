import {useState} from 'react';
import {Download,Copy,MessageCircle,Check} from 'lucide-react';
import {downloadBlob} from './api';
import {rangeStatus} from './medical.js';
import type {Profile,Report} from './types';
export function summaryText(profile:Profile,report:Report,hi:boolean,includeName:boolean){return [hi?'वेदाशील्ड • सत्यापित स्वास्थ्य सारांश':'VedaShield • Verified health summary',...(includeName?[profile.name]:[]),`${report.title} | ${report.date}`,...report.rows.map(r=>`${r.name}: ${r.value} ${r.unit} (${hi?'लैब सीमा':'lab range'}: ${r.range||'not provided'}) — ${hi?({within:'सीमा में',high:'ऊपर',low:'नीचे',unknown:'अज्ञात'} as Record<string,string>)[rangeStatus(r)]:rangeStatus(r)}`),...(report.medicines?[`${hi?'दवा नाम (उपयोगकर्ता द्वारा जांचे गए)':'Medicine names (user-checked)'}: ${report.medicines}`]:[]),hi?'चिकित्सक से पूछें: क्या यह सीमा मुझ पर लागू होती है? क्या किसी जांच को दोहराना चाहिए?':'Ask your clinician: Does this range apply to me? Does anything need follow-up testing?',hi?'यह शैक्षिक जानकारी है, निदान या प्रिस्क्रिप्शन नहीं।':'Educational information only. Not a diagnosis or prescription.'].join('\n')}
export default function Summary({profile,report,hi}:{profile:Profile;report:Report;hi:boolean}){
 const [includeName,setIncludeName]=useState(false),[approved,setApproved]=useState(false),[copied,setCopied]=useState(false),[error,setError]=useState('');
 // Family delegation must be verified server-side before sharing is enabled.
 const eligible=profile.relationship==='Self' && report.verified===true;
 const text=eligible&&approved?summaryText(profile,report,hi,includeName):'';
 if(!eligible)return <p role="alert">{hi?'परिवार के सदस्य की सत्यापित अनुमति आवश्यक है।':'Verified family-member consent is required before a summary can be generated. Family sharing is disabled until verification is available.'}</p>;
 return <div className="summary-content">
 <label className="check"><input type="checkbox" checked={includeName} onChange={e=>{setIncludeName(e.target.checked);setApproved(false);setCopied(false)}}/>{hi?'प्रोफ़ाइल नाम शामिल करें':'Include profile name'}</label>
 <label className="check"><input type="checkbox" checked={approved} onChange={e=>{setApproved(e.target.checked);setCopied(false)}}/>{hi?'मैं अपनी स्वास्थ्य जानकारी साझा करने की अनुमति देता हूं।':'I authorize generating a summary of my own health information.'}</label>
 {approved&&<><p>{hi?'भेजने से पहले नीचे का टेक्स्ट जांचें।':'Review the exact text before sharing. You choose the recipient and send it yourself.'}</p><pre>{text}</pre><div className="row wrap"><button className="primary" onClick={()=>window.open('https://wa.me/?text='+encodeURIComponent(text),'_blank','noopener,noreferrer')}><MessageCircle size={17}/>{hi?'WhatsApp ड्राफ्ट खोलें':'Open WhatsApp draft'}</button><button className="secondary" onClick={async()=>{try{await navigator.clipboard.writeText(text);setCopied(true)}catch{setError('Clipboard unavailable.')}}}>{copied?<Check size={16}/>:<Copy size={16}/>} {copied?'Copied':'Copy'}</button><button className="secondary" onClick={()=>downloadBlob(new Blob([text],{type:'text/plain;charset=utf-8'}),'vedashield-summary.txt')}><Download size={16}/>Download</button></div></>}
 {error&&<p role="alert">{error}</p>}</div>;
}
