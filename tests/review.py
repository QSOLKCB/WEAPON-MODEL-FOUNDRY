"""Capture a fixed Kestrel contact set directly from the standalone workshop.
Optional 3DLab checkout supplies Three r169 GLTFLoader for an offline round trip.
"""
import base64
import hashlib
import json
import os
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

source, dest = map(Path, sys.argv[1:3])
dest.mkdir(exist_ok=True, parents=True)
html = source.read_text()
lab = Path(sys.argv[3]) if len(sys.argv) > 3 else None
if lab:
    vendor = lab/'site/vendor/three'
    assert (vendor/'three.module.min.js').read_bytes() == Path('vendor/three.module.min.js').read_bytes()
    def module(path):
        return 'data:text/javascript;base64,'+base64.b64encode((vendor/path).read_bytes()).decode()
    imports = {'three': module('three.module.min.js'), 'utils': module('utils/BufferGeometryUtils.js')}
    # Relative imports in a data URL cannot resolve against the document.
    loader = (vendor/'loaders/GLTFLoader.js').read_text().replace('../utils/BufferGeometryUtils.js','utils')
    imports['loader'] = 'data:text/javascript;base64,' + base64.b64encode(loader.encode()).decode()
    html = html.replace('</head>', '<script type="importmap">'+json.dumps(dict(imports=imports))+'</script></head>')
hook = Path(__file__).with_name('review.js').read_text()
page_path = (dest/'instrumented.html').resolve()
page_path.write_text(html.replace('\n</script>', '\n'+hook+'\n</script>'))
report = dict(sha256=hashlib.sha256(source.read_bytes()).hexdigest(), bytes=source.stat().st_size, cases={})
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),
                                args=(['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl']
                                      if os.getenv('WMF_GPU') else
                                      ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']))
    page = browser.new_page(viewport=dict(width=1280,height=720), offline=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    page.goto(page_path.as_uri())
    page.wait_for_function("!!window.review")
    report.update(browser=browser.version, renderer=page.evaluate('review.renderer'))
    refined = page.locator('#wear').count()
    report['resources'] = page.evaluate('review.cycle()')
    assert all(x==report['resources'][1] for x in report['resources'][2:]),report['resources']
    for finish in ['Dune','Kintsugi']:
        for worn in range(2 if refined else 1):
            name = finish+('-worn' if worn else '')
            case = page.evaluate('args=>review.select(...args)',[finish, worn])
            with page.expect_download() as event:
                page.evaluate("document.querySelector('#save').click()")
            file = dest/(name+'.glb')
            event.value.save_as(file)
            case.update(bytes=file.stat().st_size, sha256=hashlib.sha256(file.read_bytes()).hexdigest(), views={})
            if lab:
                page.evaluate("bytes=>review.reopen(bytes)",base64.b64encode(file.read_bytes()).decode())
            for light in (['Neutral','Warm','Cool'] if worn else
                          ['Original','Neutral','Warm','Cool'] if refined else ['Original']):
                for scale in ([100,65] if light=='Original' else [100]):
                    for mode in (['Orbit','Hip','ADS','Side','Spin'] if light=='Original' else ['Orbit']):
                        key = f'{light}-{mode}-{scale}'
                        data = page.evaluate('args=>review.view(...args)',[mode,scale,light])
                        for kind in ('live','imported'):
                            if kind in data:
                                image = base64.b64decode(data.pop(kind).split(',')[1])
                                (dest/f'{name}-{key}-{kind}.png').write_bytes(image)
                        if lab and refined:
                            assert data['mean']<.03,(name,key,data)
                        case['views'][key] = data
            report['cases'][name] = case
            print(name,case['bytes'],case['triangles'],case['vertices'],flush=True)
    report['performance'] = page.evaluate('review.benchmark()')
    assert not errors,errors
    (dest/'metrics.json').write_text(json.dumps(report,indent=2)+'\n')
    browser.close()
