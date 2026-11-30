import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
const root = new URL('../public/models/dissection/', import.meta.url);
const parts = JSON.parse(readFileSync(new URL('parts.json',root)));
test('each searchable structure has one finite, named surface in both levels of detail',()=>{
  assert.equal(new Set(parts.map(p=>p.id)).size,parts.length);
  for(const part of parts){
    assert.ok(part.name.trim());
    assert.ok(part.center.every(Number.isFinite));
    assert.ok(part.size.every(n=>Number.isFinite(n) && n>0));
  }
  const bounds=parts.map(p=>JSON.stringify([p.name,p.center,p.size]));
  assert.equal(new Set(bounds).size,parts.length,'duplicate source representation');
  for(const system of new Set(parts.map(p=>p.system))){
    const expected=parts.filter(p=>p.system===system).map(p=>p.id).sort();
    for(const level of ['standard','mobile']){
      const data=readFileSync(new URL(system+'-'+level+'.glb',root));
      assert.equal(data.readUInt32LE(8),data.length);
      const doc=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)));
      assert.ok(doc.extensionsRequired.includes('EXT_meshopt_compression'));
      assert.deepEqual(doc.nodes.map(n=>n.name).filter(Boolean).sort(),expected);
      assert.ok(doc.meshes.some(m=>m.primitives.some(p=>p.attributes.COLOR_0!==undefined)));
      for(const m of doc.meshes)for(const primitive of m.primitives){
        assert.ok(primitive.attributes.NORMAL!==undefined);
      }
    }
  }
});
