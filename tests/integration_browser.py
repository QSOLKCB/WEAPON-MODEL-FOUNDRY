"""Check shipped pages, actual GL lifetimes and matched frames without networking."""
import base64
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import json
import os
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright

root = Path('build/integration')
out = root / ('gpu' if os.getenv('WMF_GPU') else 'browser')
out.mkdir(parents=True, exist_ok=True)
refs = json.loads((root/'references.json').read_text())
clients = ['three', 'fpsjs', 'webgl2']
cases = [
    ('Kestrel', None, 'Studio'),
    ('Kestrel', 0, 'Hip'),
    ('Kestrel', 1, 'ADS'),
    ('Tern', 0, 'Inspect'),
    ('Kingfisher', None, 'Studio'),
]
errors, requests, results, masks = [], [], {}, {}
count = 350 if os.getenv('WMF_STRESS') else 18


def loaded(title):
    page.locator('#title').filter(has_text=title).wait_for()
    assert page.is_hidden('#message'), page.inner_text('#message')


def controls(key):
    loaded('Kestrel C9')
    assert page.locator('a[aria-current]').evaluate('a=>a.pathname').endswith('/'+key+'.html')
    page.click('#views button:text("ADS")')
    page.click('#scale')
    page.select_option('#model', 'Tern')
    loaded('Tern P4')
    page.select_option('#clip', 'Inspect')
    page.click('#play')
    expect(page.locator('#seek')).not_to_have_value('0')
    page.click('#play')
    page.eval_on_selector('#seek', 'e=>{e.value=1.25;e.oninput()}')
    assert '1.25' in page.input_value('#seek')
    page.select_option('#clip', 'Reload')
    assert page.input_value('#seek') == '0'
    page.click('#release')
    loaded('No model loaded')
    assert page.is_hidden('#motion') and page.is_hidden('#prop')
    for path in sorted(root.glob('*.glb')):
        page.locator('#file').set_input_files(path)
        loaded(path.stem+' ')
        assert path.name == page.inner_text('#summary')
    page.locator('#file').set_input_files(dict(name='invalid.glb', mimeType='model/gltf-binary', buffer=b'x'*128))
    page.locator('#message').filter(has_text='Could not open').wait_for()
    assert page.inner_text('#title').startswith('Tern')
    page.select_option('#model', 'Kingfisher')
    loaded('Kingfisher K7')
    page.set_viewport_size(dict(width=390, height=844))
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.set_viewport_size(dict(width=1280, height=900))


def proof(key, temp):
    hook = Path('tests/client_probe.js').read_text()
    path = temp/(key+'-proof.html')
    path.write_text(Path('build/clients', key+'.html').read_text().replace(
        '\n</script>\n</body>', '\n'+hook+'\n</script>\n</body>'))
    page.goto(path.as_uri())
    loaded('Kestrel C9')
    report = page.evaluate('refs=>probe(refs)', refs)
    for family, travel, mode in cases:
        params = dict(key=family, travel=travel)
        if mode == 'Inspect':
            params.update(clip=mode, time=1.25)
        shot = page.evaluate('params=>capture(params)', params)
        if family == 'Kingfisher':
            assert shot['gold'] > 50 and shot['blue'] > 700, (key, shot['gold'], shot['blue'])
            report['seam'] = dict(gold=shot['gold'], blue=shot['blue'])
        name = family+'-'+mode
        bits = int.from_bytes(base64.b64decode(shot['mask']), 'little')
        assert bits.bit_count() > 1000, (key, name, 'empty')
        masks.setdefault(name, []).append(bits)
        (out/(key+'-'+name+'.jpg')).write_bytes(base64.b64decode(shot['image'].split(',')[1]))
    report['swaps'] = page.evaluate('count=>churn(count)', count)
    assert not report['swaps']['empty']['Buffer'] and not report['swaps']['empty']['Bitmap']
    assert len(report['swaps']['live']) == 3
    for state in report['swaps']['live'].values():
        assert state['Buffer'] > 0
    page.select_option('#model', 'Tern')
    loaded('Tern P4')
    page.evaluate('recover()')
    page.locator('#message').filter(has_text='Graphics context lost').wait_for()
    page.wait_for_selector('#message', state='hidden')
    loaded('Tern P4')
    assert page.is_visible('#motion')
    return report


def sheet():
    # A separate HTML page lays out the actual renderer readbacks.
    panels = ['<h1>Integration Engine</h1><strong>WMF–R010 &nbsp; / &nbsp; 01–03</strong>',
              '<h2>Three.js &nbsp; <small>STANDARD</small></h2>',
              '<h2>FPSJS &nbsp; <small>TEXTURED ATLAS</small></h2>',
              '<h2>WebGL 2 &nbsp; <small>INDEXED</small></h2>']
    labels = ['Kestrel C9 · Dune / Close', 'Hip · Quay 07', 'ADS · Quay 07',
              'Tern P4 · Isobar / World · Inspect at 1.25 s', 'Kingfisher K7 · Kintsugi / Distant']
    for i, (family, _, mode) in enumerate(cases):
        panels.append(f'<div>0{i+1} &nbsp; / &nbsp; {labels[i]}</div>')
        for key in clients:
            data = (out/f'{key}-{family}-{mode}.jpg').read_bytes()
            panels.append('<img src="data:image/jpeg;base64,'+base64.b64encode(data).decode()+'">')
    page.goto('about:blank')
    page.set_viewport_size(dict(width=1584, height=900))
    page.set_content('''<!doctype html><style>
      body{display:grid;gap:12px;grid-template-columns:repeat(3,496px);margin:28px 36px;
        background:#10171d;color:#f4f3ed;font:16px Arial;align-items:center}
      h1{font-size:38px;grid-column:span 2;margin:0}strong{text-align:right;color:#ff976e;font:700 17px monospace}
      h2{margin:10px 0 0;padding:12px;background:#1e2c36;font-size:23px;border-left:4px solid #ff905c}
      small{color:#91c9c7;font:13px monospace}div{grid-column:span 3;font:bold 17px Arial;margin-top:9px}
      img{width:496px;height:279px;border-radius:4px}
    </style>'''+''.join(panels))
    page.screenshot(path=out/'comparison.jpg', quality=94, full_page=True)


with sync_playwright() as p, TemporaryDirectory() as directory:
    temp = Path(directory)
    folder = temp/'WEAPON-MODEL-FOUNDRY'/'examples'
    folder.mkdir(parents=True)
    for filename in ['samples.js']+[k+'.html' for k in clients]:
        shutil.copy(Path('examples', filename), folder)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=directory))
    Thread(target=server.serve_forever, daemon=True).start()
    prefix = f'http://127.0.0.1:{server.server_port}/WEAPON-MODEL-FOUNDRY/examples/'
    flags = (['--enable-gpu', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=gl']
             if os.getenv('WMF_GPU') else ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    browser = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'), args=flags)
    print('Chrome', browser.version)
    page = browser.new_page(offline=True, viewport=dict(width=1280, height=900))
    page.set_default_timeout(15000)
    page.add_init_script(path='tests/client_resources.js')
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:190]) if m.type == 'error' else None)
    page.on('request', lambda r: requests.append(r.url) if r.url.startswith('http') else None)
    for key in clients:
        page.goto((folder/(key+'.html')).as_uri())
        loaded('Kestrel C9')
        page.screenshot(path=out/(key+'.jpg'), quality=92)
        controls(key)
        assert not requests, requests
        results[key] = proof(key, temp)
        print(key, results[key])
        assert not errors and not requests, (errors, requests)
    results['iou'] = {}
    for name, (three, fps, native) in masks.items():
        score = (three & fps & native).bit_count()/(three | fps | native).bit_count()
        assert score > .985, (name, score)
        results['iou'][name] = score
    page.context.set_offline(False)
    page.goto(prefix+'three.html?model=Tern&view=ADS&scale=65')
    for key in clients:
        if key != 'three':
            page.locator('nav a[href*="'+key+'."]').click()
        loaded('Tern P4')
        assert page.inner_text('#scale') == '65%' and page.inner_text('#views [aria-pressed=true]') == 'ADS'
    page.context.set_offline(True)
    page.select_option('#model', 'Kestrel')
    loaded('Kestrel C9')
    assert all(url.startswith(prefix) for url in requests) and not errors, (errors, requests)
    sheet()
    (out/'proof.json').write_text(json.dumps(results, indent=2)+'\n')
    print('Silhouette overlap', results['iou'])
    browser.close()
    server.shutdown()
