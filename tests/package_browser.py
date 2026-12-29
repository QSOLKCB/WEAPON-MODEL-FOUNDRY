"""Download and restore real ZIPs. Optionally open them in an offline 3DLab build."""
import json
import os
from pathlib import Path
import shutil
import sys
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

out = Path('build/exchange') / ('gpu' if os.getenv('WMF_GPU') else 'browser')
out.mkdir(parents=True, exist_ok=True)
errors = []


def open_panel(rows):
    page.click('#exchange')
    ready(rows)


def ready(rows):
    page.wait_for_selector('#savePackage:enabled')
    assert page.locator('#packageFiles .row').count() == rows
    assert page.locator('#packagePanel').evaluate('e=>e.scrollWidth===e.clientWidth')


def download(button):
    with page.expect_download() as event:
        page.click('#'+button)
    return event.value.path().read_bytes()


def load(data, expected):
    page.eval_on_selector('#notice', "e=>e.textContent=''")
    page.locator('#presetFile').set_input_files(data)
    page.locator('#notice').filter(has_text=expected).wait_for()


def load_zip(path):
    open_panel(3)
    with page.expect_file_chooser() as chooser:
        page.click('#loadPackage')
    chooser.value.set_files(path)
    page.locator('#notice').filter(has_text='Restored ZIP source').wait_for()


def lab_import(path):
    with ZipFile(path) as z:
        manifest = json.loads(z.read('manifest.json'))
        page.locator('#importProject').set_input_files(path)
        models = manifest['models']
        page.wait_for_function("name=>document.querySelector('#title').textContent===name",
                               arg=models[manifest['selected']]['name'])
        assert page.input_value('#modelSlot') == str(manifest['selected'])
        assert page.locator('#modelSlot option').count() == len(models)
        if models[manifest['selected']]['motion']:
            assert page.inner_text('#clipTime') == '1.25 / 3.20 s'
        for i, item in enumerate(models):
            page.select_option('#modelSlot', str(i))
            page.wait_for_function("name=>document.querySelector('#title').textContent===name", arg=item['name'])
            assert len(page.inner_text('#dimensions')) > 10
            page.click('#export')
            assert download('glb') == z.read(item['path'])
            if item['motion']:
                for index, seconds in enumerate([3.2, 4, .8, 2]):
                    page.select_option('#clip', str(index))
                    page.locator('#timeline').fill('500')
                    assert page.inner_text('#clipTime') == f'{seconds/2:.2f} / {seconds:.2f} s'
                page.select_option('#clip', '0')
                page.click('#spin')
                page.wait_for_function("document.querySelector('#timeline').value>510")
                page.click('#spin')
                page.locator('#timeline').fill('370')
            if i == manifest['selected']:
                page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
                page.screenshot(path=out/('lab-'+path.stem+'.jpg'), quality=94)
        print('3DLab re-exported', len(models), 'original GLBs from', path.name)


with sync_playwright() as p:
    flags = (['--enable-gpu', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=gl']
             if os.getenv('WMF_GPU') else ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    browser = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'), args=flags)
    page = browser.new_page(offline=True, viewport=dict(width=1500, height=945))
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    page.on('console', lambda m: errors.append(m.text[:200]) if m.type == 'error' else None)
    page.goto(Path('index.html').resolve().as_uri())
    page.wait_for_function("document.querySelector('#status').textContent.includes('WebGL 2  /')")
    print(browser.version, page.eval_on_selector('#stage', '''c=>{
      const gl=document.createElement('canvas').getContext('webgl2');
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }'''))
    page.click('#optimiser summary')
    page.click('#lodDistant')
    open_panel(3)
    assert page.is_hidden('#motionOption')
    page.uncheck('#allLevels')
    ready(1)
    single = out/'Single.zip'
    single.write_bytes(download('savePackage'))
    with ZipFile(single) as z:
        assert z.read('models/01.glb') == download('save')
        assert 'camera' not in json.loads(z.read('project.json'))['wmf']
    page.click('#families [data-id=Ibis]')
    load_zip(single)
    assert page.get_attribute('#lodDistant', 'aria-pressed') == 'true'
    for label, count in [('Vector', 3), ('Tern', 6)]:
        load('docs/r007/'+label+'.studio.json', 'Restored shot')
        original = download('gameShot')
        open_panel(count)
        if label == 'Tern':
            page.uncheck('#withMotion')
            ready(3)
            page.check('#withMotion')
        page.check('#withShot')
        ready(count)
        page.screenshot(path=out/(label+'.jpg'), quality=94)
        path = out/(label+'.zip')
        path.write_bytes(download('savePackage'))
        assert original == download('gameShot')
        with ZipFile(path) as z:
            wmf = json.loads(z.read('project.json'))['wmf']
            assert wmf['source'] == json.loads(original)
            assert wmf['camera'] == json.loads(download('gameCamera'))
            assert z.read('models/03.glb' if count == 6 else 'models/02.glb') == download('save')
        page.click('#families [data-id=Swift]')
        load_zip(path)
        assert download('gameShot') == original
        bad = bytearray(path.read_bytes())
        bad[-70] ^= 1
        load(dict(name='damaged.zip', mimeType='application/zip', buffer=bytes(bad)), 'Preset not loaded')
        assert download('gameShot') == original
    load(out/'Tern.zip', 'Restored ZIP source')
    page.click('#gameBack')
    open_panel(6)
    page.keyboard.press('Escape')
    page.wait_for_selector('#packagePanel', state='hidden')
    page.click('#modes [data-id=Side]')
    open_panel(6)
    page.screenshot(path=out/'panel.jpg', quality=95)
    for width in [1040, 931, 781, 660, 390, 320]:
        page.set_viewport_size(dict(width=width, height=680))
        ready(6)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
    page.keyboard.press('Escape')
    assert not errors, errors
    print('Offline download, restore, corrupt ZIP and responsive panel passed')
    if len(sys.argv) > 1:
        page.set_viewport_size(dict(width=1440, height=960))
        page.goto((Path(sys.argv[1])/'build/3DLab.html').resolve().as_uri())
        page.wait_for_selector('#screen[data-scene=road]')
        lab_import(out/'Vector.zip')
        lab_import(out/'Tern.zip')
        assert not errors, errors
    browser.close()
