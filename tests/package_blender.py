"""Independent ZIP, Blender and optional 3DLab CLI audit of package.mjs output."""
from array import array
from hashlib import sha256
import json
from pathlib import Path
import struct
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_STORED

import bpy
from mathutils import Matrix

folder = Path('build/exchange')
refs = json.loads((folder/'reference.json').read_text())
args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
basis = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))


def maps_match(maps):
    if not maps:
        assert not [im for im in bpy.data.images if im.packed_file]
        return
    nodes = bpy.data.materials[maps[0]['role']].node_tree.nodes
    sockets = nodes['Principled BSDF'].inputs
    images = [sockets['Base Color'].links[0].from_node.image]
    if len(maps) == 2:
        r, m = (sockets[name].links[0] for name in ('Roughness', 'Metallic'))
        assert r.from_node == m.from_node
        assert (r.from_socket.name, m.from_socket.name) == ('Green', 'Blue')
        images.append(r.from_node.inputs[0].links[0].from_node.image)
    for i, (image, ref) in enumerate(zip(images, maps, strict=True)):
        assert image.packed_file and image.colorspace_settings.name == ('Non-Color' if i else 'sRGB')
        w, h = image.size
        assert [w, h] == [ref['width'], ref['height']]
        values = array('f', [0]) * (w*h*4)
        image.pixels.foreach_get(values)
        pixels = bytes(round(v*255) for v in values)
        source = b''.join(pixels[y*w*4:(y+1)*w*4] for y in reversed(range(h)))
        assert sha256(source).hexdigest() == ref['rgba']


def check_scene(path, stats, poses, maps):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 24
    assert bpy.ops.import_scene.gltf(filepath=str(path)) == {'FINISHED'}
    meshes = {o.name: o for o in scene.objects if o.type == 'MESH'}
    assert meshes.keys() == stats['parts'].keys()
    assert sum(len(m.data.loop_triangles) for m in meshes.values()) == stats['triangles']
    maps_match(maps)
    for name, mesh in meshes.items():
        part = stats['parts'][name]
        assert sorted(m.name for m in mesh.data.materials) == sorted(part['roles'])
        # Blender local Z up back to glTF Y up, independent of vertex order.
        bounds = list(zip(*[(v.co.x, v.co.z, -v.co.y) for v in mesh.data.vertices]))
        for key, op in [('min', min), ('max', max)]:
            assert max(abs(op(column)-x) for column, x in zip(bounds, part[key])) < 1e-6
        if not poses:
            assert mesh.matrix_world.is_identity and not mesh.animation_data
    if not poses:
        assert len(scene.objects) == len(meshes)
        return []
    pivots = [scene.objects[name] for name in ('Tern_Wrist', 'Tern_Hinge')]
    assert pivots[1].parent == pivots[0] and not pivots[0].parent
    actions = [{t.name: t.strips[0].action for t in p.animation_data.nla_tracks} for p in pivots]
    assert all(a.keys() == poses.keys() for a in actions)
    errors = []
    for clip, samples in poses.items():
        for pivot, tracks in zip(pivots, actions):
            pivot.animation_data.action = tracks[clip]
        for sample in samples:
            frame = sample['seconds']*scene.render.fps
            scene.frame_set(int(frame), subframe=frame % 1)
            for name, columns in sample['parts'].items():
                matrix = basis.transposed() @ meshes[name].matrix_world @ basis
                errors.append(max(abs(matrix[i][j]-columns[j*4+i]) for i in range(4) for j in range(4)))
    assert max(errors) < 1e-4, max(errors)
    return errors


def audit(path, ref, target):
    assert sha256(path.read_bytes()).hexdigest() == ref['sha256']
    if args:
        report = json.loads(subprocess.check_output([args[0], 'validate', str(path)]))
        assert report['ok']
    with ZipFile(path) as z:
        manifest = json.loads(z.read('manifest.json'))
        project = z.read('project.json')
        assert sha256(project).hexdigest() == manifest['projectSHA256']
        assert all(f.compress_type == ZIP_STORED for f in z.infolist())
        wmf = json.loads(project)['wmf']
        models = manifest['models']
        assert z.namelist() == ['manifest.json', 'project.json']+[m['path'] for m in models]
        if 'camera' in wmf:
            selected = models[manifest['selected']]['asset']
            assert selected.replace('-Animated.glb', '.glb') == wmf['camera']['asset']
        errors = []
        for i, item in enumerate(models):
            raw = z.read(item['path'])
            assert sha256(raw).hexdigest() == item['sha256'] and len(raw) == item['size']
            n, = struct.unpack_from('<I', raw, 12)
            doc = json.loads(raw[20:20+n])
            assert len(doc['buffers']) == 1 and 'uri' not in doc['buffers'][0]
            assert not any('uri' in image for image in doc.get('images', []))
            level = doc['asset'].get('extras', {}).get('detail', 'Close')
            stats = wmf['levels'][level]
            animated = 'animations' in doc
            assert level == item['level'] and animated == item['motion']
            assert animated == item['asset'].endswith('-Animated.glb')
            if i == manifest['selected']:
                assert level == wmf['detail'] and animated == bool(ref['poses'])
            if args:
                info = report['result']['models'][i]['info']
                assert info['triangles'] == stats['triangles'] and info['vertices'] == stats['vertices']
                assert info['clips'] == (4 if animated else 0)
                assert [x['rgbaSHA256'] for x in info['images']] == [m['rgba'] for m in ref['maps']]
            target.write_bytes(raw)
            errors.extend(check_scene(target, stats, ref['poses'] if animated else None, ref['maps']))
        return len(models), errors


with TemporaryDirectory() as tmp:
    results = [audit(folder/(key+'.zip'), ref, Path(tmp)/'asset.glb') for key, ref in refs.items()]
errors = [err for _, values in results for err in values]
assert len(results) == 12 and sum(n for n, _ in results) == 42 and len(errors) == 720
print('Package audit', bpy.app.version_string, '42 GLBs, 720 matrices, peak error', max(errors),
      '3DLab native' if args else 'Blender only')
