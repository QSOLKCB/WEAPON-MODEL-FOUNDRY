"""Run under Blender after tests/test.mjs. Check every exported silhouette."""
import bpy
import itertools
import math
from pathlib import Path

out = Path(__file__).resolve().parents[1]/'build'
parts = {'Body', 'Grip', 'Fore', 'Bridge', 'Magazine'}

def verify(path, choices, base=parts):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path))
    objects = list(bpy.context.scene.objects)
    assert len(objects) == len(base)+len(choices) and {o.name for o in objects} == base.union(choices)
    assert all(o.type == 'MESH' and o.data.polygons for o in objects)
    polys = [p for o in objects for p in o.data.polygons]
    assert all(len(p.vertices) == 3 and math.isfinite(p.area) and p.area >= 1e-14 for p in polys)
    assert len(polys) <= 23000
    print('Audit', path.name, len(objects), len(polys), 'zero collapsed')
    return len(polys)

for group in itertools.product(('Field','PDW'), ('Reflex','Irons'), ('Short','Sleeve')):
    verify(out/'check'/(''.join(group)+'.glb'), group)
tern={'Frame','Grip','Shell'}
for pair,expected_count in zip(itertools.product(('Low','Halo'),('Stub','Sweep')),(4152,4632,4420,4900)):
    assert verify(out/'check'/(''.join(pair)+'.glb'),pair,tern)==expected_count
swift={'Hull','Grip','Spine'}
for pair,expected_count in zip(itertools.product(('Blade','Arch'),('Loop','Fin')),(4428,4436,4472,4480)):
    assert verify(out/'check'/(''.join(pair)+'.glb'),pair,swift)==expected_count
heron={'Keel','Grip','Cowl'}
for pair,expected_count in zip(itertools.product(('Fork','Beacon'),('Sled','Shield')),(4436,4500,4600,4664)):
    assert verify(out/'check'/(''.join(pair)+'.glb'),pair,heron)==expected_count
osprey={'Spine','Grip','Bow'}
for pair,expected_count in zip(itertools.product(('Notch','Crown'),('Arc','Mantle')),(3092,3100,3256,3264)):
    assert verify(out/'check'/(''.join(pair)+'.glb'),pair,osprey)==expected_count
puffin={'Body','Grip','Lamp'}
for pair,expected_count in zip(itertools.product(('Reed','Lantern'),('Bail','Float')),(3668,3548,3884,3764)):
    assert verify(out/'check'/(''.join(pair)+'.glb'),pair,puffin)==expected_count
kingfisher={'Chassis','Grip','Fork'}
for pair,expected_count in zip(itertools.product(('Skim','Vault'),('Stirrup','Pod')),(3512,3400,3728,3616)):
    assert verify(out/'check'/(''.join(pair)+'.glb'),pair,kingfisher)==expected_count
ibis={'Shell','Grip','Vanes'}
for pair,expected_count in zip(itertools.product(('Sill','Canopy'),('Kite','Keel')),(3016,2940,3272,3196)):
    assert verify(out/'check'/(''.join(pair)+'.glb'),pair,ibis)==expected_count
peregrine={'Chassis','Grip','Shroud'}
for pair,expected_count in zip(itertools.product(('Prism','Meridian'),('Truss','Glacier')),(2680,2632,2944,2896)):
    assert verify(out/'check'/(''.join(pair)+'.glb'),pair,peregrine)==expected_count
if '--browser' in __import__('sys').argv:
    assert verify(out/'browser.glb', ['PDW','Irons','Sleeve']) == 19436
    colour = bpy.data.materials['Cerakote'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value
    expected = [((n/255+.055)/1.055)**2.4 for n in (182,82,50)]
    assert max(abs(a-b) for a,b in zip(colour, expected)) < .00001

    for family,choices,base,count in [('tern',['Low','Stub'],tern,4152),('swift',['Blade','Loop'],swift,4428),
                                       ('heron',['Fork','Sled'],heron,4436),('osprey',['Notch','Arc'],osprey,3092),
                                       ('puffin',['Reed','Bail'],puffin,3668),
                                       ('kingfisher',['Skim','Stirrup'],kingfisher,3512),
                                       ('ibis',['Sill','Kite'],ibis,3016),
                                       ('peregrine',['Prism','Truss'],peregrine,2680)]:
        assert verify(out/f'browser-{family}.glb',choices,base)==count
        colour=bpy.data.materials['coat'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value
        expected=[((n/255+.055)/1.055)**2.4 for n in (129,132,100)]
        assert max(abs(a-b) for a,b in zip(colour,expected)) < .00001
