import {targetFor} from './medical.js';
import {type LabOrgan,normalize,meshIds,canonicalKey,type Biomarker} from './biomarkerMap';
export interface BiomarkerEntry {id:string;biomarker:string;organId:string;value:number;unit:string;refMin:number|null;refMax:number|null;rawLine:string}
export interface ParsedLabReport {biomarkers:BiomarkerEntry[];warnings:string[]}
const num='[+-]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)';
const numeric=new RegExp('^'+num+'$');
function number(s:string){if(!numeric.test(s.trim()))throw Error('Not an exact numeric value');const n=Number(s);if(!Number.isFinite(n))throw Error('Invalid number');return n}
function bound(s:string){return s.trim()?number(s):null}
function range(s:string):[number|null,number|null]{
 if(!s.trim())return [null,null];
 const pair=s.trim().match(new RegExp('^('+num+')\\s*(?:-|–|—|to)\\s*('+num+')$','i'));
 if(pair)return [number(pair[1]),number(pair[2])];
 // Strict inequalities cannot be represented as inclusive bounds; retain raw line for review.
 const one=s.trim().match(new RegExp('^(<=|>=|≤|≥)\\s*('+num+')$'));
 if(one)return one[1]==='<='||one[1]==='≤'?[null,number(one[2])]:[number(one[2]),null];
 throw Error('Unsupported reference range; use explicit inclusive bounds');
}
function entry(name:string,v:string,unit:string,min:number|null,max:number|null,rawLine:string):BiomarkerEntry{
 const key=normalize(name),organ=targetFor(name) as LabOrgan;if(!name.trim())throw Error('Missing test name');
 if(!unit.trim()||unit.length>50)throw Error('Missing or invalid unit');
 if(min!==null&&max!==null&&min>=max)throw Error('Invalid reference bounds');
 return {id:canonicalKey(key),biomarker:name.trim(),organId:meshIds[organ],value:number(v),unit:unit.trim(),refMin:min,refMax:max,rawLine};
}
function csvRows(s:string){const rows:{fields:string[];raw:string}[]=[];let fields:string[]=[],field='',quoted=false,closed=false,start=0;
 for(let i=0;i<s.length;i++){const c=s[i];if(quoted){if(c==='"'){if(s[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}else field+=c;continue}
 if(c==='"'&&!field&&!closed){quoted=true;continue}if(c===','||c==='\n'){fields.push(field);field='';closed=false;if(c==='\n'){rows.push({fields,raw:s.slice(start,i)});fields=[];start=i+1}continue}if(closed||c==='"')throw Error('Malformed CSV quoting');field+=c}
 if(quoted)throw Error('Unclosed CSV quote');if(field||fields.length){fields.push(field);rows.push({fields,raw:s.slice(start)})}return rows}
export function parseLabReport(input:string,format:'csv'|'text'):ParsedLabReport{
 if(input.length>1000000)throw Error('Maximum 1 MB');const s=input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');const biomarkers:BiomarkerEntry[]=[],warnings:string[]=[];
 if(format==='csv'){
 const rows=csvRows(s).filter(r=>r.raw.trim());const header=rows.shift()?.fields.map(normalize)||[];
 const col=(...names:string[])=>header.findIndex(h=>names.includes(h));
 const n=col('biomarker','test','name'),v=col('value','result'),u=col('unit','units'),lo=col('refmin','lower'),hi=col('refmax','upper'),rr=col('range','referencerange');
 if([n,v,u].some(i=>i<0))throw Error('CSV needs biomarker,value,unit headers');
 for(const r of rows){try{if(r.fields.length!==header.length)throw Error('Column count mismatch');const [a,b]=rr>=0?range(r.fields[rr]):[bound(r.fields[lo]||''),bound(r.fields[hi]||'')];biomarkers.push(entry(r.fields[n],r.fields[v],r.fields[u],a,b,r.raw))}catch(e){warnings.push(r.raw+': '+String(e))}}
 }else{
 for(const line of s.split('\n').filter(x=>x.trim())){try{
 const m=line.trim().match(new RegExp('^(.+?)\\s*[:=]?\\s+('+num+')\\s+([^\\s|]+)(?:\\s*(?:\\||;|\\s)\\s*(?:ref(?:erence)?\\s*:?\\s*)?(.+))?$','i'));
 if(!m)throw Error('Expected test value unit [reference range]');const [a,b]=range(m[4]||'');biomarkers.push(entry(m[1].replace(/[:=]\s*$/,''),m[2],m[3],a,b,line))
 }catch(e){warnings.push(line+': '+String(e))}}
 }
 if(biomarkers.length>500)throw Error('Maximum 500 biomarkers');return {biomarkers,warnings};
}
export function toMapper(report:ParsedLabReport,labSource:string,testDate:string):{biomarkers:Biomarker[]}{return {biomarkers:report.biomarkers.map(r=>({...r,labSource,testDate}))}}
