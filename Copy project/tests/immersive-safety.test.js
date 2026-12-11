import test from 'node:test';
import assert from 'node:assert/strict';
import {organFor,rangeStatus} from '../src/medical.js';
test('thyroid markers never highlight brain',()=>{for(const n of ['TSH','Free T4','T3','Thyroid stimulating hormone'])assert.equal(organFor(n),null)});
test('recognized lab associations and no substring false positives',()=>{assert.equal(organFor('HbA1c'),'pancreas');assert.equal(organFor('SGPT (ALT)'),'liver');assert.equal(organFor('Serum Creatinine'),'kidneys');assert.equal(organFor('Serum Lipase'),'pancreas');assert.equal(organFor('Salt'),null)});
test('unknown or invalid reference ranges fail closed',()=>{assert.equal(rangeStatus({value:'10',range:''}),'unknown');assert.equal(rangeStatus({value:'10',range:'20-5'}),'unknown');assert.equal(rangeStatus({value:'10',range:'5-20'}),'within');assert.equal(rangeStatus({value:'25',range:'5-20'}),'high')});
