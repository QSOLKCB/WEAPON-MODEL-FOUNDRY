"""Reopen actual downloads in Blender and optionally native 3DLab."""
from io import BytesIO
import json
from pathlib import Path
import subprocess
import sys
from zipfile import ZipFile

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from candidate import pinned, out, digest

if not __debug__:
    raise RuntimeError('Enable Python assertions')
args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
folder = out/(args[0] if args else 'chrome')
data = pinned()
report = json.loads((folder/'result.json').read_text())
assert report['archive']==digest(data)
results = {}


def examine(path, model):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert bpy.ops.import_scene.gltf(filepath=str(path)) == {'FINISHED'}
    objects = bpy.context.scene.objects
    meshes = [o for o in objects if o.type=='MESH']
    assert sorted(o.name for o in meshes)==sorted(model['meshes'])
    assert sum(len(o.data.loop_triangles) for o in meshes)==model['triangles']
    clips = {c['name'] for c in model['clips']}
    for pivot in ('Tern_Wrist','Tern_Hinge'):
        joint = objects.get(pivot)
        if clips:
            tracks = {t.name:t.strips[0].action for t in joint.animation_data.nla_tracks}
            assert tracks.keys()==clips
            # Both Inspect fixtures start at rest. Blender opens at frame 1.
            joint.animation_data.action = tracks['Inspect']
        else:
            assert joint is None
    assert {slot.name for o in meshes for slot in o.material_slots}=={m['name'] for m in model['materials']}
    for mat in model['materials']:
        inputs = bpy.data.materials[mat['name']].node_tree.nodes['Principled BSDF'].inputs
        for field, key in [('Metallic','metal'),('Roughness','rough'),('Base Color','base')]:
            socket = inputs[field]
            if socket.is_linked:
                assert model['images']
            elif field=='Base Color':
                assert max(abs(a-b) for a,b in zip(socket.default_value,mat[key]))<1e-6
            else:
                assert abs(socket.default_value-mat[key])<1e-6
    images = [(tuple(i.size),i.colorspace_settings.name) for i in bpy.data.images if i.packed_file]
    assert sorted(images)==sorted(((im['width'],im['height']), 'sRGB' if i==0 else 'Non-Color')
                                  for i,im in enumerate(model['images']))
    bpy.context.scene.frame_set(0)
    points = [o.matrix_world @ v.co for o in meshes for v in o.data.vertices]
    # Blender's Z-up import of a glTF point is (x, -z, y).
    axes = list(zip(*((p.x,p.z,-p.y) for p in points)))
    error = max(abs(f(axis)-value) for k,f in [('min',min),('max',max)]
                for axis,value in zip(axes,model['bounds'][k]))
    assert error<1e-6,(path,error)
    if len(args)>1:
        native = json.loads(subprocess.check_output([args[1], 'validate', path]))
        info = native['result']['info']
        assert native['ok'] and info['triangles']==model['triangles'] and info['clips']==len(clips)
    return error


with ZipFile(BytesIO(data)) as z:
    for item in json.loads(z.read('catalogue/manifest.json'))['items']:
        for model in item['levels'][0]['models']:
            name = model['path']
            path = folder/name
            raw = path.read_bytes()
            assert raw==z.read('catalogue/'+name) and digest(raw)==model['sha256']
            assert all(report['disk']['downloads'][name+'@'+s]==model['sha256'] for s in ['65','100'])
            results[name] = examine(path,model)
assert len(results)==13
receipt = dict(archive=digest(data),blender=bpy.app.version_string,native3DLab=len(args)>1,boundsErrors=results)
(folder/'reopen.json').write_text(json.dumps(receipt,indent=2)+'\n')
print('Reopened', len(results), 'downloads in Blender', bpy.app.version_string,
      'and native 3DLab' if len(args)>1 else '', 'max bounds error', max(results.values()))
