import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const root=new URL('../public/models/', import.meta.url);
const read=path=>readFileSync(new URL(path,root));
const base=JSON.parse(read('manifest.json'));
const detail=JSON.parse(read('high-detail/manifest.json'));

function mesh(bytes){
  assert.equal(bytes.toString('ascii',0,4),'glTF');
  const gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  const primitive=gltf.meshes[0].primitives[0];
  return {bounds:gltf.accessors[primitive.attributes.POSITION],
    faces:gltf.accessors[primitive.indices].count/3, colors:primitive.attributes.COLOR_0};
}
for(const id of ['body','brain','heart','lungs','liver','stomach','pancreas','kidneys','intestines']){
  test(id+' retains source IDs, registration and higher detail',()=>{
    const bytes=read('high-detail/'+id+'.glb');
    const low=mesh(read(id+'.glb')), high=mesh(bytes);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),detail[id].sha256);
    assert.deepEqual(detail[id].files,base[id].files);
    assert.equal(high.faces,detail[id].triangles);
    assert.ok(high.faces>low.faces);
    if(id!=='body')assert.ok(Number.isInteger(high.colors));
    for(const edge of ['min','max'])for(let i=0;i<3;i++){
      assert.ok(Math.abs(high.bounds[edge][i]-low.bounds[edge][i])<.025);
    }
  });
}
