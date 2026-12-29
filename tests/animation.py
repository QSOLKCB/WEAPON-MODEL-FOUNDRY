"""Reopen the four Bun exports in Blender, replay imported actions, save editable rigs."""
import json
from pathlib import Path
import bpy
from mathutils import Matrix

root = Path('build/animation').resolve()
# glTF Y up -> Blender Z up, including the change of local basis on mesh data.
basis = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
pivots = ['Tern_Wrist', 'Tern_Hinge']
for optic in ['Halo', 'Low']:
    for front in ['Sweep', 'Stub']:
        file = root / (optic + front + '.glb')
        poses = json.loads(file.with_suffix('.json').read_text())
        bpy.ops.wm.read_factory_settings(use_empty=True)
        scene = bpy.context.scene
        scene.render.fps = 24
        assert bpy.ops.import_scene.gltf(filepath=str(file)) == {'FINISHED'}
        parts = {'Frame', 'Shell', 'Grip', optic, front}
        objects = {o.name: o for o in scene.objects}
        assert set(objects) == parts.union(pivots)
        wrist, hinge = [objects[p] for p in pivots]
        assert not wrist.parent and hinge.parent == wrist
        for part in parts:
            assert objects[part].parent == (hinge if part == front else wrist)
        actions = {}
        for p in pivots:
            anim = objects[p].animation_data
            actions[p] = {t.name: t.strips[0].action for t in anim.nla_tracks}
            assert set(actions[p]) == set(poses)
            assert all(t.mute for t in anim.nla_tracks)
        maximum = 0
        for name, samples in poses.items():
            for p in pivots:
                objects[p].animation_data.action = actions[p][name]
            for sample in reversed(samples):
                frame = sample['seconds'] * scene.render.fps
                scene.frame_set(int(frame), subframe=frame % 1)
                for part, columns in sample['parts'].items():
                    expected = Matrix([columns[i::4] for i in range(4)])
                    actual = basis.transposed() @ objects[part].matrix_world @ basis
                    error = max(abs(actual[i][j]-expected[i][j]) for i in range(4) for j in range(4))
                    maximum = max(maximum, error)
                    # Blender linearly interpolates quaternion components between baked keys.
                    assert error < 0.0001, (file, name, frame, part, error)
        print('Motion audit', file.name, bpy.app.version_string, 'maximum matrix error', maximum)
        for p in pivots:
            objects[p].animation_data.action = actions[p]['Inspect']
        scene.frame_start = 0
        scene.frame_end = round(poses['Inspect'][-1]['seconds'] * scene.render.fps)
        scene.frame_set(0)
        bpy.ops.wm.save_as_mainfile(filepath=str(file.with_suffix('.blend')))
