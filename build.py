"""Compile the offline workshop from a Blender master and local Three.js."""
import base64
from hashlib import sha256
import json
import math
from pathlib import Path
import sys
from art.livery import collection
from art.optimiser import outlines

root = Path(__file__).resolve().parent
build = root / 'build'
build.mkdir(exist_ok=True)

def encode(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')

def art_records():
    records = json.loads((root/'art/arsenal.json').read_text())
    for family, credit in records.items():
        path = 'art/kestrel.py' if family == 'Kestrel' else 'art/'+family.lower()+'.json'
        if not (root/'handoff'/credit['handoff']/'START.md').is_file():
            raise ValueError('Missing handoff for '+family)
        credit.update(author='QSOL-IMC', license='Apache-2.0', source=path,
                      sourceSHA256=sha256((root/path).read_bytes()).hexdigest())
    return json.dumps(records, separators=(',', ':'))

def motion():
    source = json.loads((root / 'art/tern-motion.json').read_text())
    if (source['format'] != 'wmf-motion/1' or
            source['columns'] != 'seconds x y z pitch yaw roll hinge'.split() or
            set(source['pivots']) != {'Tern_Wrist', 'Tern_Hinge'} or
            set(source['clips']) != {'Inspect', 'Idle', 'Equip', 'Reload'}):
        raise ValueError('Unexpected Tern rig or clip layout')
    for point in source['pivots'].values():
        if len(point) != 3 or not all(math.isfinite(v) and abs(v) < 1 for v in point):
            raise ValueError('Invalid pivot')
    for name, keys in source['clips'].items():
        if name != 'Equip' and any(keys[0][1:]):
            raise ValueError(f'{name} must start at rest')
    return 'const motionSource=' + json.dumps(source, allow_nan=False) + ';\n' + (root / 'motion.js').read_text()

def assemble(model, target, tern=build/'tern.glb', swift=build/'swift.glb', heron=build/'heron.glb',
             osprey=build/'osprey.glb', puffin=build/'puffin.glb', kingfisher=build/'kingfisher.glb',
             ibis=build/'ibis.glb', peregrine=build/'peregrine.glb', *, archived=False):
    html = (root / 'studio.html').read_text()
    for token, value in [
        ('THREEMODULE', 'data:text/javascript;base64,' + encode(root / 'vendor/three.module.min.js')),
        ('MODELBASE', encode(model)),
        ('TERNBASE', encode(tern)),
        ('SWIFTBASE', encode(swift)),
        ('HERONBASE', encode(heron)),
        ('OSPREYBASE', encode(osprey)),
        ('PUFFINBASE', encode(puffin)),
        ('KINGFISHERBASE', encode(kingfisher)),
        ('IBISBASE', encode(ibis)),
        ('PEREGRINEBASE', encode(peregrine)),
        ('/* PANELS */', 'const panels=' + collection() + ';'),
        ('/* LIVERY */', (root / 'livery.js').read_text()),
        ('/* TEXTURE */', (root / 'texture.js').read_text()),
        ('/* MOTION */', motion()),
        ('/* WORKSHOP */', (root / 'workshop.js').read_text()),
        ('/* MODEL */', (root / 'app.js').read_text()),
        ('/* ARCHIVE */', (root / 'archive.js').read_text()),
        ('/* INTERCHANGE */', (root / 'interchange.js').read_text()),
        ('/* STUDIO DEFAULTS */', (root / 'art/3dlab-studio.json').read_text().strip()),
        ('/* LICENCE */', json.dumps((root / 'LICENSE').read_text())),
        ('/* PACKAGE PANEL */', (root / 'package-panel.js').read_text()),
        ('/* ARSENAL */', (root / 'arsenal.js').read_text()),
        ('/* ART RECORDS */', art_records()),
        ('/* THUMBNAILS */', (root / 'thumbnail.js').read_text()),
        ('/* ARSENAL PANEL */', (root / 'arsenal-panel.js').read_text()),
        ('/* ARSENAL STYLE */', (root / 'arsenal.css').read_text()),
        ('/* OPTIMISER */', (root / 'optimiser.js').read_text()),
        ('/* OUTLINES */', outlines(archived)),
        ('/* VIEW CAMERA */', (root / 'presentation.js').read_text()),
        ('/* FRAMING */', (root / 'framing.js').read_text()),
        ('/* GAME VIEW */', (root / 'game-view.js').read_text()),
        ('/* BACKPLATE */', (root / 'backplate.js').read_text()),
        ('/* LIGHTING */', (root / 'lighting.js').read_text()),
        ('/* PHOTOGRAPHY */', (root / 'photography.js').read_text()),
        ('/* PAINT */', (root / 'paint.js').read_text()),
        ('</head>', '<!--\n' + (root / 'vendor/three-LICENSE.txt').read_text() +
         '\nOriginal WMF art and code, QSOL-IMC, Apache-2.0.\n-->\n</head>'),
    ]:
        assert html.count(token) == 1, token
        html = html.replace(token, value)
    target.write_text(html)

if __name__ == '__main__':
    if sys.argv[1:] == ['--baseline']:
        assemble(build/'original/kestrel.glb', build/'baseline.html', archived=True)
    elif sys.argv[1:]:
        raise SystemExit('usage: python3 build.py [--baseline]')
    else:
        assemble(build/'kestrel-workshop.glb', root/'index.html')
