"""Run only the trusted Foundry generators in a private, disposable tree."""
from hashlib import sha256
import json
from pathlib import Path
import runpy
import shutil
import sys

import bpy

if not bpy.app.background:
    raise RuntimeError('Background Blender required')
root = Path(__file__).resolve().parents[1]
scratch = Path.cwd()
art = scratch/'art'
art.mkdir()
out = scratch/'build'
out.mkdir()
families = sys.argv[sys.argv.index('--')+1:]
records = json.loads((root/'art/arsenal.json').read_text())
sources = {}


def copy(name):
    target = scratch/name
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(root/name, target)
    sources[name] = sha256(target.read_bytes()).hexdigest()
    return str(target)


for family in families:
    handoff = records[family]['handoff']
    options = []
    if family == 'Kestrel':
        script = copy('art/kestrel.py')
    else:
        script = copy('art/tern.py')
        copy('handoff/002A/model.py')
        copy('art/'+family.lower()+'.json')
        if family != 'Tern':
            copy('handoff/'+handoff+'/job.json')
            options.append('--'+family.lower())
    sys.argv = [script, '--', *options]
    runpy.run_path(script, run_name='__main__')
    # Kestrel leaves its generated meshes live. The profile generator ends
    # with its own re-import of the full master, including alternate parts.
    target = out/(family+'.blend')
    if bpy.ops.wm.save_as_mainfile(filepath=str(target), compress=True) != {'FINISHED'}:
        raise RuntimeError('Could not save '+family)
(out/'sources.json').write_text(json.dumps(dict(version=bpy.app.version_string, sources=sources)))
