import {useEffect,useRef,useState} from 'react';
import {Bot, Send} from 'lucide-react';
import type {Profile,Report} from './types';
import {rangeStatus} from './medical.js';

type Page='scan'|'anatomy';
type Message={user:boolean;text:string};
export default function Chat({profile,latestReport,initialHi=false,onNavigate}:{
  profile?:Profile; latestReport?:Report|null;initialHi?:boolean;onNavigate:(page:Page)=>void
}){
  const [hi,setHi]=useState(initialHi),[busy,setBusy]=useState(false),[input,setInput]=useState('');
  const [messages,setMessages]=useState<Message[]>([]);
  const log=useRef<HTMLDivElement>(null);
  const rows=latestReport?.verified?latestReport.rows:[];
  const name=profile?.name?.split(' ')[0]||'';
  const self=!name||name==='User'||profile?.relationship?.toLowerCase()==='self';
  const welcome=hi?'नमस्ते! '+(self?'अपनी रिपोर्ट':name+' की रिपोर्ट')+' देखें या नई जाँच जोड़ें?':'Hi! Would you like to '+(rows.length?'review '+(self?'your ':name+'’s ')+rows.length+' results or explore them in 3D?':'add a report or explore the body in 3D?');
  useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight},[messages,busy]);
  function local(q:string,h:boolean){
    if(/^(hi|hello|hey|namaste|नमस्ते|हेलो)[!. ]*$/i.test(q))return h?'नमस्ते! किस जाँच के बारे में जानना चाहते हैं?':'Hello! Which test would you like to look at?';
    if(/doctor|डॉक्टर/i.test(q))return h?'पूछें कि इस जाँच का क्या अर्थ है, कौन सी सीमा आप पर लागू है और क्या दोबारा जाँच चाहिए।':'Ask which range applies to you, what may affect the value and whether follow-up is needed.';
    const matches=rows.filter(r=>r.name&&q.toLowerCase().includes(r.name.toLowerCase()));
    if(matches.length||/report|result|रिपोर्ट|जाँच|नतीज/i.test(q)){
      if(!rows.length)return h?'पहले रिपोर्ट जोड़ें और मान जाँचें।':'Add a report and check the values first.';
      return (latestReport?.title||'')+' · '+latestReport?.date+'\n'+(matches.length?matches:rows).map(r=>{
        const state=rangeStatus(r);
        const label=({high:['Above','अधिक'],low:['Below','कम'],within:['Within','सीमा में'],unknown:['Not compared','तुलना उपलब्ध नहीं']}[state]||[])[h?1:0];
        return r.name+' · '+r.value+' '+r.unit+' — '+label+(r.range?' ('+r.range+')':'');
      }).join('\n')+(h?'\nकिस जाँच पर बात करें?':'\nWhich test shall we look at next?');
    }
    if(/3d|body|skeleton|शरीर/i.test(q))return h?'3D खोलें और जाँच चुनें। एक्स-रे के लिए कंकाल चुनें।':'Open 3D and tap a result. Choose Skeleton for an X-ray study. The model does not interpret images.';
    return '';
  }
  async function send(q=input){
    q=q.trim();if(!q||busy)return;
    const h=hi||/[\u0900-\u097f]/.test(q);
    setMessages(v=>[...v,{user:true,text:q}]);setInput('');setBusy(true);
    let reply=local(q,h);
    if(!reply){
      try{
        const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(10000),
          body:JSON.stringify({message:q,language:h?'hi':'en',history:messages.filter(m=>m.user).slice(-3).map(m=>m.text)})});
        if(response.ok&&response.headers.get('content-type')?.includes('application/json'))reply=(await response.json()).reply;
      }catch{}
    }
    setMessages(v=>[...v,{user:false,text:reply||(h?'अभी स्थानीय सहायता उपलब्ध है। रिपोर्ट चुनें या जाँच का नाम लिखें।':'Live chat is unavailable. I can still show reviewed results, help with 3D or suggest questions for your doctor.')}]);setBusy(false);
  }
  return <section className="card twin-chat">
    <header><Bot/><strong>VedaShield AI</strong><button className="secondary" onClick={()=>setHi(!hi)}>{hi?'English':'हिंदी'}</button></header>
    <div ref={log} role="log" aria-live="polite"><p>{welcome}</p>
      {messages.map((m,i)=><p className={m.user?'mine':''} key={i}>{m.text}</p>)}
      {busy&&<small>{hi?'उत्तर तैयार हो रहा है…':'Thinking…'}</small>}
    </div>
    <nav>
      {rows.length>0&&<button onClick={()=>send(hi?'रिपोर्ट दिखाएँ':'Show report results')}>{hi?'रिपोर्ट':'Review results'}</button>}
      <button onClick={()=>onNavigate('scan')}>{hi?'स्कैन करें':'Scan report'}</button>
      <button onClick={()=>onNavigate('anatomy')}>{hi?'3D खोलें':'Open 3D'}</button>
      <button onClick={()=>send(hi?'डॉक्टर से क्या पूछें?':'Questions for my doctor?')}>{hi?'डॉक्टर से पूछें':'Doctor questions'}</button>
    </nav>
    <form onSubmit={e=>{e.preventDefault();void send()}}><input aria-label="Message" maxLength={2000} value={input} onChange={e=>setInput(e.target.value)} placeholder={hi?'जाँच का नाम या सवाल…':'Test name or question…'}/><button className="primary" disabled={busy||!input.trim()} aria-label="Send"><Send size={18}/></button></form>
    <small>{hi?'केवल जानकारी। अन्य सवाल AI को भेजे जा सकते हैं।':'Educational only. General questions may be sent to AI. Avoid personal details.'}</small>
  </section>
}
