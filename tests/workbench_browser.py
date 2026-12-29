"""Open the review sheet and reproduce exported bytes in the standalone workshop."""
import json
from pathlib import Path
import shutil

from playwright.sync_api import sync_playwright
from arsenal import ink, silhouette

folder = Path('build/workbench/review').resolve()
manifest = json.loads((folder/'manifest.json').read_text())
scores, errors = [], []
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),
                                args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page(offline=True, viewport=dict(width=1440, height=780))
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    page.on('console', lambda m: errors.append(m.text[:180]) if m.type == 'error' else None)
    for name in ('source', 'review'):
        directory = folder.parent/name
        page.goto((directory/'index.html').as_uri())
        for path in page.locator('a').evaluate_all('links=>links.map(a=>a.getAttribute("href"))'):
            assert (directory/path).is_file(), path
        assert page.locator('img').evaluate_all('imgs=>imgs.length>0 && imgs.every(i=>i.naturalWidth===480)')
        for width in [390, 1440]:
            page.set_viewport_size(dict(width=width, height=780))
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.screenshot(path=folder.parent/'review.jpg', full_page=True, quality=95)
    page.goto(Path('index.html').resolve().as_uri())
    page.wait_for_function("document.querySelector('#status').textContent.includes('WebGL 2  /')")
    page.click("#optimiser summary")
    for entry in manifest['items']:
        page.evaluate("document.querySelector('#notice').hidden=true")
        page.locator('#presetFile').set_input_files(folder/entry['recipe']['path'])
        page.wait_for_selector('#notice')
        assert page.inner_text('#notice').startswith('Loaded')
        for level in entry['levels']:
            page.click('#lod'+level['detail'])
            actual = ink((folder/level['preview']['path']).read_bytes())
            for model in level['models']:
                with page.expect_download() as event:
                    page.click('#animate' if model['clips'] else '#save')
                data = event.value.path().read_bytes()
                assert data == (folder/model['path']).read_bytes(), model['path']
                expected = silhouette(data, dict(design=entry['preset'], detail=level['detail'],
                                                 motion=bool(model['clips']), triangles=model['triangles']))
                scores.append(len(expected & actual)/len(expected | actual))
    assert len(scores) == 4 and min(scores) >= .96, scores
    assert not errors, errors
    print('Workbench offline Chrome', browser.version, 'four byte matches, preview IoUs', scores)
    browser.close()
