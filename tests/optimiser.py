"""Independent Blender import of all default levels and two decorated examples.
Optional -- PATH_TO_LAB3D checks each file with the local native validator too.
"""
import json
from pathlib import Path
import struct
import subprocess
import sys
import bpy

folder = Path('build/lod').resolve()
table = json.loads((folder/'catalogue.json').read_text())
args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []


def bounds(points):
    return [op(t) for op in (min,max) for t in zip(*points)]


files = sorted(folder.glob('*.glb'))
assert len(files) == 31
for path in files:
    data = path.read_bytes()
    size, = struct.unpack_from('<I',data,12)
    doc = json.loads(data[20:20+size])
    level = doc['asset'].get('extras',{}).get('detail','Close')
    family = path.name.split('-')[0]
    animated = 'animations' in doc
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert bpy.ops.import_scene.gltf(filepath=str(path)) == {'FINISHED'}
    objects = {o.name:o for o in bpy.context.scene.objects}
    assert set(objects) == {n['name'] for n in doc['nodes']}
    total = 0
    for n in doc['nodes']:
        o = objects[n['name']]
        if 'mesh' not in n:
            assert animated and o.name in ('Tern_Wrist','Tern_Hinge')
            assert {t.name for t in o.animation_data.nla_tracks} == {'Inspect','Equip','Reload','Idle'}
            continue
        primitives = doc['meshes'][n['mesh']]['primitives']
        assert {m.name for m in o.data.materials} == {doc['materials'][p['material']]['name'] for p in primitives}
        count = sum(doc['accessors'][p['indices']]['count']//3 for p in primitives)
        assert count == len(o.data.loop_triangles)
        assert all(t.area>0 for t in o.data.loop_triangles)
        total += count
        if not animated:
            assert o.matrix_world.is_identity
        # Compare local geometry with the actual position stream, independent
        # of importer's order, normal splits and glTF to Blender basis change.
        points=[]
        for p in primitives:
            accessor = doc['accessors'][p['attributes']['POSITION']]
            view = doc['bufferViews'][accessor['bufferView']]
            start = 28+size+view['byteOffset']
            points.extend(struct.iter_unpack('<3f',data[start:start+view['byteLength']]))
        actual = bounds([(v.co.x,v.co.z,-v.co.y) for v in o.data.vertices])
        assert max(abs(a-b) for a,b in zip(actual,bounds(points))) < 1e-6
    if 'images' in doc:
        assert len([img for img in bpy.data.images if img.packed_file and tuple(img.size)==(512,256)]) == 2
    else:
        assert table[family][level]['triangles'] == total
        assert table[family][level]['file'] == len(data)
    if args:
        result = json.loads(subprocess.check_output([args[0],'validate',str(path)]))
        assert result['ok'] and result['result']['info']['triangles']==total
print('LOD import',bpy.app.version_string,len(files),'files, bounds, roles, triangle counts, maps and animation tracks passed')
