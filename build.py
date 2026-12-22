"""Compile the offline workshop from a Blender master and local Three.js."""
import base64
from pathlib import Path
import sys
from art.livery import collection

root = Path(__file__).resolve().parent
build = root / 'build'
build.mkdir(exist_ok=True)

def encode(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')

def assemble(model, target, tern=build/'tern.glb', swift=build/'swift.glb', heron=build/'heron.glb',
             osprey=build/'osprey.glb', puffin=build/'puffin.glb', kingfisher=build/'kingfisher.glb',
             ibis=build/'ibis.glb', peregrine=build/'peregrine.glb'):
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
        ('/* MODEL */', (root / 'app.js').read_text()),
        ('</head>', '<!--\n' + (root / 'vendor/three-LICENSE.txt').read_text() +
         '\nOriginal WMF art and code, QSOL-IMC, Apache-2.0.\n-->\n</head>'),
    ]:
        assert html.count(token) == 1, token
        html = html.replace(token, value)
    target.write_text(html)

if __name__ == '__main__':
    if sys.argv[1:] == ['--baseline']:
        assemble(build/'original/kestrel.glb', build/'baseline.html')
    elif sys.argv[1:]:
        raise SystemExit('usage: python3 build.py [--baseline]')
    else:
        assemble(build/'kestrel.glb', root/'index.html')
