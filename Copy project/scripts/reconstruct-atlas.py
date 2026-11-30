"""Build independently selectable BodyParts3D surfaces with one mm-to-m transform.
Run after npm ci. Pass a directory for caching the six upstream STL downloads.
"""
import csv
import hashlib
import os
import json
import re
import struct
import subprocess
import sys
import tempfile
import urllib.request
from collections import defaultdict
from pathlib import Path

import numpy as np
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/models/dissection'
OUT.mkdir(exist_ok=True)
CACHE = Path(sys.argv[1])
CACHE.mkdir(exist_ok=True)
layers = defaultdict(list)
catalog = []
seen_geometry = set()
seen_representations = set()
source = 'https://raw.githubusercontent.com/Kevin-Mattheus-Moerman/BodyParts3D/main/assets/BodyParts3D_data/stl/'

def classify(number, name):
    if name == 'Skin': return 'skin'
    if 3152 <= number <= 3395:
        return 'joints' if 'disk' in name.lower() or 'cartilage' in name.lower() else 'skeleton'
    if 1380 <= number <= 1601:
        return 'fascia' if re.search('tendon|membrane|tract|fascia|linea alba|retinaculum', name, re.I) else 'muscles'
    if 1729 < number < 1843 and re.search('gyrus|cerebell|pons|medulla oblongata|thalamus|spinal cord|hemisphere',name,re.I): return 'neural'
    if 2417 <= number <= 2439 and 'Cavity' not in name: return 'heart'
    if name in ('Pancreas','Stomach','Trachea','Spleen','Esophagus','Appendix','Ascending colon','Descending colon','Transverse colon','Rectum','Gallbladder','Diaphragm','Urinary bladder','Left kidney','Right kidney','Left ureter','Right ureter') or re.search('part of (jejunum|ileum)$',name,re.I): return 'organs'
    if re.search(r'^(?:(?:Right|Left) )?(?:(?:common|external|internal|ascending|descending|abdominal|thoracic|superior|inferior) )?(?:aorta|vena cava|pulmonary trunk|(?:carotid|brachial|radial|ulnar|iliac|subclavian|femoral|popliteal|axillary|jugular|tibial|hepatic|mesenteric|renal|pulmonary|coronary) (?:artery|vein))$',name,re.I):
        return 'veins' if re.search('vein|cava',name,re.I) else 'arteries'

def add(key,name,layer,points,faces,concept):
    points=np.array(points,dtype='<f4')
    points=(points[:,[0,2,1]]-[0,785,-100])*[.001,.001,-.001]
    index=np.asarray(faces,dtype='<u4').reshape(-1,3)
    fingerprint=hashlib.sha256(points.tobytes()+index.tobytes()).digest()
    if fingerprint in seen_geometry: return
    seen_geometry.add(fingerprint)
    if not np.isfinite(points).all() or index.max()>=len(points): raise ValueError(key)
    triangles=points[index]
    normals=np.cross(triangles[:,1]-triangles[:,0],triangles[:,2]-triangles[:,0])
    valid=np.linalg.norm(normals,axis=1)>1e-14
    index=index[valid]; normals=normals[valid]
    n=np.zeros_like(points)
    for i in range(3): np.add.at(n,index[:,i],normals)
    n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
    lo,hi=points.min(0),points.max(0)
    layers[layer].append((key,points.astype('<f4'),n.astype('<f4'),index))
    catalog.append(dict(id=key,name=name,system=layer,fma=concept,center=((lo+hi)/2).round(5).tolist(),size=(hi-lo).round(5).tolist()))

for f in sorted((ROOT.parent/'isa_BP3D_4.0_obj_99').glob('*.obj')):
    with f.open() as stream:
        header=stream.read(1600).split('\nv ')[0]
        stream.seek(0)
        match=re.search(r'^# English name :[ \t]*(.+)$',header,re.M)
        if not match: continue
        name=match[1].strip()
        if not name: continue
        layer=classify(int(f.stem[2:].rstrip('M')),name)
        if not layer: continue
        # Some FJ exports are alternative tessellations of the same representation.
        identity=tuple(re.findall(r'^# (?:Representation ID|Bounds\(mm\)):[ \t]*(.+)$',header,re.M))
        rep=re.search(r'^# Representation ID : (BP\d+)',header,re.M)
        if rep and identity:
            signature=(rep[1],identity)
            if signature in seen_representations: continue
            seen_representations.add(signature)
        points=[]; faces=[]
        for line in stream:
            if line.startswith('v '): points.append(line.split()[1:4])
            if line.startswith('f '): faces.append([int(s.split('/')[0])-1 for s in line.split()[1:]])
        add(f.stem,name,layer,points,faces,(re.findall(r'Concept ID : (FMA\d+)',header) or [''])[0])

names={r['concept id']:r['en'] for r in csv.DictReader((ROOT.parent/'bodyparts3d_partof_parts_list_e.csv').open())}
for key in ['FMA7333','FMA7337','FMA7370','FMA7371','FMA7383','FMA7197']:
    path=CACHE/(key+'.stl')
    if not path.exists(): urllib.request.urlretrieve(source+path.name,path)
    data=np.fromfile(path,offset=84,dtype=[('vectors','<f4',(4,3)),('attr','<u2')])
    verts,indices=np.unique(data['vectors'][:,1:].reshape(-1,3),axis=0,return_inverse=True)
    add(key,names[key].capitalize(),'organs',verts,indices,key)

def bake_occlusion(scene,points,normals):
    # Short rays capture tissue folds without baking lights from other systems.
    origins=np.ascontiguousarray(points+normals*0.00012,dtype='f')
    occluded=np.zeros(len(points))
    weight=np.zeros(len(points))
    for step in range(24):
        z=1-2*(step+.5)/24
        angle=step*np.pi*(3-np.sqrt(5))
        ray=np.array([np.sqrt(1-z*z)*np.cos(angle),z,np.sqrt(1-z*z)*np.sin(angle)],dtype='f')
        w=np.maximum(0,normals@ray)
        mask=w>0
        if not mask.any(): continue
        count=np.count_nonzero(mask)
        hits=scene.run(origins[mask],np.tile(ray,(count,1)),np.full(count,.014,dtype='f'))
        weight[mask]+=w[mask]
        occluded[mask]+=w[mask]*(hits>=0)
    shade=(1-.47*occluded/np.maximum(weight,.001)).astype('<f4')
    return np.repeat(shade[:,None],3,axis=1)

for layer,parts in layers.items():
    if os.environ.get('ATLAS_LAYER') and layer!=os.environ['ATLAS_LAYER']: continue
    scene=EmbreeScene()
    geometry=[TriangleMesh(scene,p,indices=i.astype('i')) for _,p,_,i in parts]
    blob=bytearray()
    doc=dict(asset={'version':'2.0'},scene=0,scenes=[{'nodes':list(range(len(parts)))}],nodes=[],meshes=[],bufferViews=[],accessors=[])
    def accessor(array,kind,component):
        offset=len(blob); blob.extend(array.tobytes())
        doc['bufferViews'].append(dict(buffer=0,byteOffset=offset,byteLength=array.nbytes))
        record=dict(bufferView=len(doc['bufferViews'])-1,componentType=component,count=len(array),type=kind)
        if kind=='VEC3': record.update(min=array.min(0).tolist(),max=array.max(0).tolist())
        doc['accessors'].append(record)
        return len(doc['accessors'])-1
    for key,points,n,index in parts:
        attrs=dict(POSITION=accessor(points,'VEC3',5126),NORMAL=accessor(n,'VEC3',5126),COLOR_0=accessor(bake_occlusion(scene,points,n),'VEC3',5126))
        prim=dict(attributes=attrs,indices=accessor(index.ravel(),'SCALAR',5125))
        doc['nodes'].append(dict(name=key,mesh=len(doc['meshes'])))
        doc['meshes'].append(dict(primitives=[prim]))
    doc['buffers']=[dict(byteLength=len(blob))]
    meta=json.dumps(doc,separators=(',',':')).encode(); meta+=b' '*(-len(meta)%4)
    with tempfile.NamedTemporaryFile(suffix='.glb') as tmp:
        tmp.write(struct.pack('<5I',0x46546c67,2,28+len(meta)+len(blob),len(meta),0x4e4f534a)+meta+struct.pack('<2I',len(blob),0x004e4942)+blob);tmp.flush()
        for lod,ratio in [('standard','0.70'),('mobile','0.25')]:
            subprocess.run([ROOT/'node_modules/.bin/gltfpack','-i',tmp.name,'-o',OUT/f'{layer}-{lod}.glb','-kn','-c','-ce','ext','-si',ratio,'-se','0.003'],check=True)
    print(layer,len(parts),flush=True)
(OUT/'parts.json').write_text(json.dumps(catalog,separators=(',',':')))
