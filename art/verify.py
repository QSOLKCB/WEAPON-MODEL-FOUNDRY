"""Run under Blender after tests/test.mjs. Check every exported silhouette."""
import bpy
import itertools
import math
from pathlib import Path

out = Path(__file__).resolve().parents[1]/'build'
parts = {'Body', 'Grip', 'Fore', 'Bridge', 'Magazine'}

def verify(path, choices):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path))
    objects = list(bpy.context.scene.objects)
    assert len(objects) == 8 and {o.name for o in objects} == parts.union(choices)
    assert all(o.type == 'MESH' and o.data.polygons for o in objects)
    polys = [p for o in objects for p in o.data.polygons]
    assert all(len(p.vertices) == 3 and math.isfinite(p.area) and p.area >= 1e-14 for p in polys)
    assert len(polys) <= 23000
    print('Audit', path.name, len(objects), len(polys), 'zero collapsed')
    return len(polys)

for group in itertools.product(('Field','PDW'), ('Reflex','Irons'), ('Short','Sleeve')):
    verify(out/'check'/(''.join(group)+'.glb'), group)
if '--browser' in __import__('sys').argv:
    assert verify(out/'browser.glb', ['PDW','Irons','Sleeve']) == 19436
    colour = bpy.data.materials['Cerakote'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value
    expected = [((n/255+.055)/1.055)**2.4 for n in (182,82,50)]
    assert max(abs(a-b) for a,b in zip(colour, expected)) < .00001
