import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = path => readFileSync(new URL('../public/models/'+path, import.meta.url));
const base = JSON.parse(read('manifest.json'));
const fine = JSON.parse(read('high-detail/manifest.json'));

function mesh(file) {
  const bytes = read(file);
  assert.equal(bytes.toString('ascii',0,4),'glTF');
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  const json = JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  const primitive = json.meshes[0].primitives[0];
  return {
    sha256:createHash('sha256').update(bytes).digest('hex'),
    triangles:json.accessors[primitive.indices].count/3,
    bounds:json.accessors[primitive.attributes.POSITION]
  };
}

for (const name of Object.keys(base).filter(k=>k!=='body')) {
  test(name+' preserves source IDs, registration and detail budget',()=>{
    const low=mesh(name+'.glb'), high=mesh('high-detail/'+name+'.glb');
    assert.deepEqual(fine[name].files,base[name].files);
    assert.equal(high.sha256,fine[name].sha256);
    assert.equal(high.triangles,fine[name].triangles);
    assert.ok(high.triangles>=low.triangles);
    for(const end of ['min','max']) for(let axis=0;axis<3;axis++){
      assert.ok(Math.abs(high.bounds[end][axis]-low.bounds[end][axis])<.03);
    }
  });
}
