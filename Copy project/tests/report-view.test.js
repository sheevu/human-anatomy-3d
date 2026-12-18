import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewRows,parseReport,sampleText,targetFor,rangeStatus} from '../src/medical.js';
test('mixed tests retain numeric, qualitative, unknown and repeated results',()=>{
 const rows=reviewRows('ALT: 35 U/L | 7–56\nALT 80 U/L 7-56\nTSH 5 mIU/L\nH. pylori Positive\nPlatelets 246 K/uL');
 assert.deepEqual(rows.map(r=>targetFor(r.name)),['liver','liver','general','stomach','circulatory']);
 assert.deepEqual(rows.map(rangeStatus),['within','high','unknown','unknown','unknown']);
 assert.equal(parseReport(sampleText).length,8);
});
test('skeletal headings route by study rather than radiograph interpretation',()=>{
 for(const study of ['X-ray chest','DXA','Bone density','CXR','X Ray knee','एक्स-रे']){
 const rows=reviewRows(study+'\nNo report values');
 assert.equal(rows.length,1);assert.equal(rows[0].value,'Study only');
 assert.equal(targetFor(rows[0].name),'skeletal');
 }
 assert.equal(targetFor('Xylitol'),'general');
 assert.equal(reviewRows('',[],true)[0].name,'X-ray');
});
test('do not overwrite OCR values, or assume missing ranges are normal',()=>{
 const r={name:'Serum Creatinine',value:'<0.5',unit:'mg/dL',range:''};
 assert.deepEqual(reviewRows('Creatinine 2 mg/dL',[r]),[r]);
 assert.equal(rangeStatus(r),'unknown');
 assert.equal(targetFor(r.name),'kidneys');
});
