"""Run after package.mjs with a local 3DLab checkout for r169 GLTFLoader."""
import base64
import json
import os
from pathlib import Path
import shutil
import sys
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
from offline_loader import with_loader

root = Path('build/exchange')
out = root / ('gpu' if os.getenv('WMF_GPU') else 'browser')
out.mkdir(parents=True, exist_ok=True)
refs = json.loads((root/'reference.json').read_text())
html = with_loader(Path('index.html').read_text(), Path(sys.argv[1]))
hook = Path('tests/package_three.js').read_text()
path = out/'three.html'
path.write_text(html.replace('\n</script>', '\n'+hook+'\n</script>'))
rows = {'Kestrel': (0, '01    Kestrel C9    /    Dune    /    Close-up'),
        'Vector': (1, '02    Kestrel C9    /    Slipstream    /    World'),
        'Isobar': (2, '03    Tern P4    /    Isobar    /    World    /    Inspect 1.25 s')}
errors, results = [], []
with sync_playwright() as p:
    args = (['--enable-gpu', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=gl']
            if os.getenv('WMF_GPU') else ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    browser = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'), args=args)
    page = browser.new_page(offline=True)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    page.on('console', lambda m: errors.append(m.text[:200]) if m.type == 'error' else None)
    page.goto(path.resolve().as_uri())
    page.wait_for_function('!!window.proofPackage')
    for label, ref in refs.items():
        with ZipFile(root/(label+'.zip')) as z:
            manifest = json.loads(z.read('manifest.json'))
            wmf = json.loads(z.read('project.json'))['wmf']
            for i, item in enumerate(manifest['models']):
                params = dict(wmf=wmf, item=item, poses=ref['poses'],
                              bytes=base64.b64encode(z.read(item['path'])).decode())
                if label in rows and i == manifest['selected']:
                    params['row'], params['title'] = rows[label]
                result = page.evaluate('input=>proofPackage(input)', params)
                results.append(dict(name=item['name'], **result))
                if result['renders']:
                    print(label, result)
    sheet = page.evaluate('sheetURL()')
    (out/'matched.jpg').write_bytes(base64.b64decode(sheet.split(',')[1]))
    (out/'three.json').write_text(json.dumps(results, indent=2)+'\n')
    browser.close()
assert not errors, errors
assert len(results) == 42 and sum(r['matrices'] for r in results) == 720
peak = max(r['peak'] for r in results)
assert peak < 1e-5, peak
assert all(v['mean'] < .05 for r in results for v in r['renders'].values())
print('Three r169, 42 GLBs, 720 matrices, peak error', peak)
