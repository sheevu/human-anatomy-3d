import {targetFor} from './medical.js';
export type LabOrgan='general'|'skeletal'|'circulatory'|'stomach'|'intestines'|'liver'|'heart'|'kidneys'|'lungs'|'brain'|'pancreas';
export type LabStatus='optimal'|'attention'|'elevated'|'unknown';
export type Biomarker={biomarker:string;value:number;unit:string;refMin:number|null;refMax:number|null;labSource:string;testDate:string;id?:string;organId?:string;rawLine?:string};
export type LabRow=Biomarker&{organ:LabOrgan;status:LabStatus};
export const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const definitions:[string,LabOrgan,string[]][]=[
 ['alt','liver',['ALT','SGPT','ALT (SGPT)']],['ast','liver',['AST','SGOT','AST (SGOT)']],['bilirubin','liver',['Bilirubin','Total Bilirubin']],['alp','liver',['Alkaline Phosphatase','ALP']],
 ['ldl','heart',['LDL','LDL Cholesterol']],['hdl','heart',['HDL','HDL Cholesterol']],['triglycerides','heart',['Triglycerides']],['hscrp','heart',['hs-CRP']],['troponin','heart',['Troponin']],
 ['creatinine','kidneys',['Serum Creatinine','Creatinine']],['egfr','kidneys',['eGFR']],['bun','kidneys',['Blood Urea Nitrogen','BUN']],['uricacid','kidneys',['Uric Acid']],
 ['spo2','lungs',['SpO2']],['po2','lungs',['pO2']],['pco2','lungs',['pCO2']],['b12','brain',['Vitamin B12']],['d3','brain',['Vitamin D3']],['glucose','pancreas',['Fasting Glucose']],['hba1c','pancreas',['HbA1c']]];
const aliases=Object.fromEntries(definitions.flatMap(([id,organ,names])=>names.map(name=>[normalize(name),{id,organ}])));
export const biomarkerMap=Object.fromEntries(Object.entries(aliases).map(([k,v])=>[k,v.organ])) as Record<string,LabOrgan>;
export const canonicalKey=(key:string)=>aliases[key]?.id||key;
export const meshIds:Record<LabOrgan,string>={general:'body',skeletal:'skeleton',circulatory:'vascular',stomach:'stomach',intestines:'intestines',liver:'liver_mesh',heart:'heart_mesh',kidneys:'kidney_left',lungs:'lungs_mesh',brain:'brain_mesh',pancreas:'pancreas_mesh'};
export const statusColors:Record<LabStatus,string>={optimal:'#00f0ff',attention:'#ffaa00',elevated:'#ff3b5c',unknown:'#9caeb8'};
export function classify(r:Biomarker):LabStatus{
 const lo=r.refMin,hi=r.refMax;
 if(lo===null&&hi===null)return 'unknown';
 const d=Math.max(lo===null?0:lo-r.value,hi===null?0:r.value-hi,0);
 if(d===0)return lo!==null&&hi!==null?'optimal':'unknown';
 return lo!==null&&hi!==null&&d/(hi-lo)>0.2?'elevated':'attention';
}
export function rangeLabel(r:Biomarker){return r.refMin===null?r.refMax===null?'Not supplied':'≤ '+r.refMax:r.refMax===null?'≥ '+r.refMin:r.refMin+'–'+r.refMax}
export function parseLab(input:unknown):LabRow[]{
 if(!input||typeof input!=='object'||!('biomarkers' in input)||!Array.isArray(input.biomarkers)||input.biomarkers.length>500)throw Error('Expected biomarkers array (maximum 500).');
 return input.biomarkers.map((r:unknown,i:number)=>{
 if(!r||typeof r!=='object')throw Error('Invalid row '+(i+1));
 const x=r as Record<string,unknown>;
 for(const k of ['biomarker','unit','labSource','testDate'])if(typeof x[k]!=='string'||!(x[k] as string).trim()||(x[k] as string).length>200)throw Error('Missing/invalid '+k+' in row '+(i+1));
 if(typeof x.value!=='number'||!Number.isFinite(x.value))throw Error('Invalid value');
 for(const k of ['refMin','refMax'])if(x[k]!==null&&(typeof x[k]!=='number'||!Number.isFinite(x[k])))throw Error('Invalid '+k);
 const row=x as Biomarker;
 if(row.refMin!==null&&row.refMax!==null&&row.refMin>=row.refMax)throw Error('Invalid range');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(row.testDate)||!Number.isFinite(Date.parse(row.testDate))||new Date(row.testDate).toISOString().slice(0,10)!==row.testDate)throw Error('Invalid date');
 const key=normalize(row.biomarker),organ=targetFor(row.biomarker) as LabOrgan;
 return {...row,id:canonicalKey(key),organId:meshIds[organ],organ,status:classify(row)};
 });
}
export const sampleReport={biomarkers:[
 {biomarker:'ALT',value:68,unit:'U/L',refMin:7,refMax:56},
 {biomarker:'LDL',value:155,unit:'mg/dL',refMin:0,refMax:100},
 {biomarker:'Serum Creatinine',value:0.9,unit:'mg/dL',refMin:0.6,refMax:1.2},
 {biomarker:'SpO2',value:98,unit:'%',refMin:95,refMax:100},
 {biomarker:'Vitamin B12',value:350,unit:'pg/mL',refMin:200,refMax:900},
 {biomarker:'HbA1c',value:5.5,unit:'%',refMin:4,refMax:5.6}
].map(r=>({...r,labSource:'Synthetic demo — not a real lab',testDate:'2026-12-01'}))};
