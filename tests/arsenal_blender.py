"""Reopen each GLB produced by tests/arsenal.mjs in Blender and optionally 3DLab."""
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import bpy

args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
with ZipFile('build/arsenal/All.zip') as pack, TemporaryDirectory() as tmp:
    entries = json.loads(pack.read('catalogue.json'))['entries']
    assert len(entries) == 11
    for item in entries:
        path = Path(tmp)/'asset.glb'
        path.write_bytes(pack.read(item['model']['path']))
        bpy.ops.wm.read_factory_settings(use_empty=True)
        assert bpy.ops.import_scene.gltf(filepath=str(path)) == {'FINISHED'}
        scene = bpy.context.scene
        meshes = {o.name: o for o in scene.objects if o.type == 'MESH'}
        assert set(item['design']['parts'].values()) - {'None'} <= meshes.keys()
        assert sum(len(o.data.loop_triangles) for o in meshes.values()) == item['triangles']
        clips = {'Equip', 'Inspect', 'Idle', 'Reload'} if item['motion'] else set()
        for pivot in ('Tern_Wrist', 'Tern_Hinge'):
            joint = scene.objects.get(pivot)
            assert {t.name for t in joint.animation_data.nla_tracks} == clips if clips else joint is None
        if 'texture' in item['design']:
            assert sorted(tuple(i.size) for i in bpy.data.images if i.packed_file) == [(512, 256)]*2
        if args:
            report = json.loads(subprocess.check_output([args[0], 'validate', path]))
            info = report['result']['info']
            assert report['ok'] and info['triangles'] == item['triangles'] and info['clips'] == len(clips)
    print('Arsenal import', len(entries), 'assets in Blender', bpy.app.version_string,
          'and native 3DLab' if args else '')
