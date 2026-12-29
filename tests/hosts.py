"""Optional read-only checks against pinned, local QSOL-IMC repositories."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import shutil
from subprocess import check_output
import sys
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import sync_playwright

parent = Path(sys.argv[1] if len(sys.argv) > 1 else '..').resolve()
pins = {
    'FPSJS': 'f0cc54bb5b9df01b3a65ea1c90f3cbedb43050e12c1107b0c112890bff8862e7',
    'RailShooterLab': '9abb67ab8183ce1067499bd8329e25ed7935f4ba',
    'PhaseOne': 'ef4878c1a17a3562379dc45ac30e4d7e9429f608',
    'VANILLAJS': '3c2940176c20891fcd4c6e6d92d668872c76011f',
}


def source(repo, file):
    return check_output(['git', '-C', parent/repo, 'show', pins[repo]+':'+file])


for name in ['modules/proving-ground/mesh.js', 'modules/materials/program.js', 'vendor/vanillajs/modules/math/index.js',
             'vendor/vanillajs/modules/render-webgl/index.js']:
    assert source('FPSJS', name) == (Path('examples/vendor/fpsjs')/name).read_bytes()

with TemporaryDirectory() as tmp, sync_playwright() as p:
    folder = Path(tmp)
    for repo, paths in {
        'PhaseOne': ['src/web/inductor.js']+['src/web/vendor/'+name for name in
                     ['three.module.min.js', 'loaders/GLTFLoader.js', 'utils/BufferGeometryUtils.js']],
        'RailShooterLab': ['tools/foundry.py']+['site/src/'+name+'.js' for name in
                           'foundry foundry-data mesh sim arsenal pump routes tactics spans paint'.split()],
        'VANILLAJS': ['modules/render-lit/index.js', 'modules/math/index.js'],
    }.items():
        for f in paths:
            path = folder/repo/f
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(source(repo, f))
    assert (folder/'PhaseOne/src/web/vendor/three.module.min.js').read_bytes() == Path('vendor/three.module.min.js').read_bytes()
    print(check_output([sys.executable, folder/'RailShooterLab/tools/foundry.py', '.', '--check'], text=True))
    shutil.copytree('examples/src', folder/'examples/src')
    shutil.copytree('build/integration/rail', folder/'rail')
    for f in ['examples/samples.js', 'presentation.js', 'tests/hosts.js']:
        shutil.copy(f, folder/Path(f).name)
    (folder/'index.html').write_text('''<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">
    <script type="importmap">{"imports":{"three":"./PhaseOne/src/web/vendor/three.module.min.js"}}</script>
    <script src="samples.js"></script><script type="module" src="hosts.js"></script>''')
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=tmp))
    Thread(target=server.serve_forever, daemon=True).start()
    browser = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),
                                args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:140]) if m.type == 'error' else None)
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    assert not errors, errors
    page.evaluate('preload()')
    page.context.set_offline(True)
    result = page.evaluate('verify()')
    assert not errors, errors
    (Path('build/integration')/'hosts.json').write_text(json.dumps(dict(pins=pins, results=result), indent=2)+'\n')
    print(result)
    browser.close()
    server.shutdown()
