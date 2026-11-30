import {lazy,Suspense,useState} from 'react';
import {organs} from './medical.js';
const Anatomy=lazy(()=>import('./Anatomy'));
export default function PublicAnatomy(){
  const [selected,setSelected]=useState<string|null>(null),[hi,setHi]=useState(false);
  const organ=selected?organs[selected as keyof typeof organs]:null;
  return <main className="anatomy-page"><header><a href="/">{hi?'← स्वास्थ्य कार्यक्षेत्र':'← Health workspace'}</a>
    <button onClick={()=>{setHi(!hi);document.documentElement.lang=hi?'en':'hi'}}>{hi?'English':'हिंदी'}</button></header>
    <Suspense fallback={<p>Loading anatomy…</p>}><Anatomy large selected={selected} onSelect={setSelected} hi={hi}/></Suspense>
    {organ&&<section aria-live="polite"><h2>{organ[hi?'hi':'en']}</h2><p>{organ.description[hi?1:0]}</p></section>}</main>
}
