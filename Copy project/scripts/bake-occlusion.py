"""Run after download-anatomy.py --high-detail. Requires trimesh, scipy and embreex."""
import hashlib
import json
from pathlib import Path

import numpy as np
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector

root = Path(__file__).resolve().parents[1] / 'public/models/high-detail'
manifest = json.loads((root / 'manifest.json').read_text())
for name, record in manifest.items():
    path = root / (name + '.glb')
    mesh = trimesh.load(path, force='mesh', process=False)
    base = trimesh.load(root.parent / path.name, force='mesh', process=False)
    assert np.max(np.abs(mesh.bounds - base.bounds)) < 0.025, name
    if name == 'body':
        continue
    # Cosine-weighted visibility over a sphere. No geometry changes or invented markings.
    normals = mesh.vertex_normals
    rays = RayMeshIntersector(mesh)
    blocked = np.zeros(len(normals))
    total = np.zeros_like(blocked)
    for direction in trimesh.creation.icosphere(subdivisions=1).vertices:
        weight = np.maximum(normals @ direction, 0)
        ids = np.flatnonzero(weight)
        start = mesh.vertices[ids] + normals[ids] * 0.0004
        hits = rays.intersects_any(start, np.tile(direction, (len(ids), 1)))
        blocked[ids] += hits * weight[ids]
        total += weight
    light = 1 - .58 * blocked / np.maximum(total, 1e-6)
    mesh.visual.vertex_colors = np.repeat(np.round(light[:,None]*255).astype('uint8'),3,axis=1)
    mesh.export(path, include_normals=False)
    record['sha256'] = hashlib.sha256(path.read_bytes()).hexdigest()
    print(name, len(mesh.faces), flush=True)
(root / 'manifest.json').write_text(json.dumps(manifest, indent=2))
