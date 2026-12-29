"""Independently reopen the Workbench master files and final GLBs."""
from hashlib import sha256
import json
from pathlib import Path

import bpy

folder = Path('build/workbench/source').resolve()
manifest = json.loads((folder/'manifest.json').read_text())


def checked(record):
    path = folder/record['path']
    assert sha256(path.read_bytes()).hexdigest() == record['sha256']
    return str(path)


for master in manifest['blender']['masters']:
    assert bpy.ops.wm.open_mainfile(filepath=checked(master['blend']), load_ui=False, use_scripts=False) == {'FINISHED'}
    objects = {obj.name for obj in bpy.context.scene.objects if obj.type == 'MESH' and obj.data.polygons}
    assert len(objects) >= 7, objects
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert bpy.ops.import_scene.gltf(filepath=checked(master['glb'])) == {'FINISHED'}
    assert objects == {obj.name for obj in bpy.context.scene.objects}, objects

count = 0
for item in manifest['items']:
    for level in item['levels']:
        for info in level['models']:
            bpy.ops.wm.read_factory_settings(use_empty=True)
            assert bpy.ops.import_scene.gltf(filepath=checked(info)) == {'FINISHED'}
            objects = bpy.context.scene.objects
            meshes = [obj for obj in objects if obj.type == 'MESH']
            assert sorted(obj.name for obj in meshes) == sorted(info['meshes'])
            assert sum(len(obj.data.loop_triangles) for obj in meshes) == info['triangles']
            assert {slot.name for obj in meshes for slot in obj.material_slots} == {m['name'] for m in info['materials']}
            assert sorted(tuple(i.size) for i in bpy.data.images if i.packed_file) == sorted(
                (im['width'], im['height']) for im in info['images'])
            for name in ['Tern_Wrist', 'Tern_Hinge']:
                node = objects.get(name)
                if info['clips']:
                    assert {track.name for track in node.animation_data.nla_tracks} == {clip['name'] for clip in info['clips']}
                else:
                    assert node is None
            count += 1
assert count == 39
print('Workbench import', bpy.app.version_string, '9 editable masters and', count, 'configured GLBs')
