"""Render matched visual evidence and measure synchronised warm Hip draws."""
import argparse
from io import BytesIO
import json
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from playwright.sync_api import sync_playwright
from candidate import digest, pinned, root, out
from browser import require_gpu

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--gpu', action='store_true')
parser.add_argument('--baseline', type=Path, default=root/'build/baseline.html')
args = parser.parse_args()
folder = out/('art-gpu' if args.gpu else 'art')
folder.mkdir(parents=True, exist_ok=True)
if not __debug__:
    parser.error('Enable Python assertions')
archive = pinned()
with ZipFile(BytesIO(archive)) as z:
    originals = json.loads(z.read('catalogue/manifest.json'))['items'][:9]
    current = z.read('index.html')
rows = [(item['preset']['family'], None) for item in originals]+[('Kestrel', 'PDW')]
baseline = args.baseline.read_bytes()
report = dict(archive=digest(archive), installed=digest(current), baseline=digest(baseline), rows={})
images, errors = {}, []
with sync_playwright() as pw, TemporaryDirectory() as tmp:
    flags = (['--enable-gpu', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=gl'] if args.gpu else
             ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    browser = pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'), args=flags)
    report['chrome'] = browser.version
    page = browser.new_page(offline=True, viewport=dict(width=1280, height=720))
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    for old, source in [(False,current),(True,baseline)]:
        path = Path(tmp)/'test.html'
        hook = (root/'qualification/capture.js').read_text()
        path.write_text(source.decode().replace('\n</script>', '\n'+hook+'\n</script>'))
        page.goto(path.as_uri())
        page.wait_for_function('!!window.capture')
        for i,(name,stock) in enumerate(rows):
            if old and name!='Kestrel':
                continue
            key = name+('-PDW' if stock else '')
            label = ('Archive-' if old else '')+key
            shots = {}
            for scale in [100,65]:
                for mode in ['Orbit','Side','Hip','ADS']:
                    timed = not old and not stock and mode=='Hip'
                    result = page.evaluate('args=>capture(args)',dict(name=name,stock=stock,mode=mode,scale=scale,
                                                                      samples=30 if timed else 0))
                    frame = mode+str(scale)
                    images[label+frame] = result.pop('image')
                    shots[frame] = {k:result.pop(k) for k in ('camera','area','centreAlpha','ms','calls','triangles')}
                    if not stock and not old:
                        assert result['glbSHA256']==originals[i]['levels'][0]['models'][0]['sha256']
                    if old:
                        installed = report['rows'][key]
                        assert shots[frame]['camera']==installed['shots'][frame]['camera']
                        assert result['lighting']==installed['lighting'] and result['exposure']==installed['exposure']
                    if len(shots)==1:
                        shared = result
                    assert shared==result
            if args.gpu:
                require_gpu(shared['renderer'])
            if name=='Kestrel':
                assert shared['stats']['triangles']==((25604 if stock else 27600) if old else (21020 if stock else 21796))
            report['rows'][label] = dict(**shared,shots=shots)
            print(label,shared['stats']['triangles'],shared['glbSHA256'],flush=True)
    assert not errors,errors
    browser.close()
(folder/'captures.json').write_text(json.dumps(report,indent=2)+'\n')
(folder/'images.json').write_text(json.dumps(images)+'\n')
print(shared['renderer'],len(images),'views')
