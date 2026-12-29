"""Exercise the catalogue and downloaded gallery in a network-disabled browser."""
import base64
import json
import os
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from playwright.sync_api import sync_playwright
from arsenal import audit

out = Path('build/arsenal') / ('gpu' if os.getenv('WMF_GPU') else 'browser')
out.mkdir(parents=True, exist_ok=True)
errors = []
cards = '.shelfTile'
tern = '[data-asset=Tern-P4]'


def download(button, name):
    with page.expect_download() as event:
        page.click('#'+button)
    path = out/name
    event.value.save_as(path)
    return path


def ready(count):
    page.wait_for_function("""n=>{
      const cards=[...document.querySelectorAll('.shelfTile img')];
      return cards.length===n && cards.every(i=>i.naturalWidth===480 && i.naturalHeight===240)
    }""", arg=count)


def check_layout(label, width, height):
    page.set_viewport_size(dict(width=width, height=height))
    assert page.evaluate("""()=>{
      const rects=[...document.querySelectorAll('.shelfTile')].map(e=>e.getBoundingClientRect());
      return ['arsenal','arsenalBody','catalogueGrid'].every(id=>{
        const e=document.getElementById(id);return e.scrollWidth<=e.clientWidth+1;
      }) && rects.every((r,i)=>rects.slice(i+1).every(s=>r.right<=s.left||r.bottom<=s.top||s.right<=r.left));
    }"""), label
    page.screenshot(path=out/(label+'.jpg'), quality=93)


def check_images(pack):
    audit(pack)
    with ZipFile(pack) as z:
        entries = json.loads(z.read('catalogue.json'))['entries']
        for e in entries:
            uri = page.eval_on_selector('[data-asset='+e['id']+'] img', '''async img=>{
              const reader=new FileReader(),blob=await (await fetch(img.src)).blob();
              return new Promise(resolve=>{
                reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(blob);
              });
            }''')
            assert base64.b64decode(uri) == z.read(e['preview']['path'])
        return entries


with sync_playwright() as p:
    flags = (['--enable-gpu', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=gl']
             if os.getenv('WMF_GPU') else ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    browser = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'), args=flags)
    page = browser.new_page(offline=True, viewport=dict(width=1470, height=1240))
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    page.on('console', lambda m: errors.append(m.text[:200]) if m.type == 'error' else None)
    site = Path('index.html').resolve().as_uri()
    page.goto(site)
    page.wait_for_function("document.querySelector('#status').textContent.includes('WebGL 2  /')")
    print(browser.version, page.evaluate("""()=>{
      const gl=document.createElement('canvas').getContext('webgl2');
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }"""))
    page.keyboard.press('a')
    ready(9)
    assert page.inner_text('#totalDesigns') == '9 originals · 40 silhouettes · 600 configurations'
    page.click(tern+' .tileFoot button')
    for text in ['WMF-002A', 'QSOL-IMC', 'Apache-2.0', 'art/tern.json', 'Source SHA-256']:
        assert text in page.inner_text('#editInfo')
    page.click('#editCancel')
    page.click('[data-asset=Kestrel-C9] .tileStar')
    page.click('[data-asset=Ibis-I8] .tileStar')
    page.fill('#findAsset', 'no such model')
    assert page.is_visible('.emptyShelf')
    page.fill('#findAsset', 'rescue')
    ready(3)
    page.click('#selectResults')
    page.check('#addClips')
    page.fill('#findAsset', '')
    ready(9)
    check_layout('arsenal', 1470, 1240)
    check_layout('phone', 390, 844)
    check_layout('small', 320, 660)
    check_layout('landscape', 844, 390)
    check_layout('laptop', 1280, 800)
    page.click('#tagBatch')
    page.fill('#editName', 'Night shift')
    page.click('#editSubmit')
    page.select_option('#assetTag', 'Night shift')
    ready(3)
    page.fill('#findAsset', 'foam')
    assert '2 hidden' in page.inner_text('#batchCount')
    page.fill('#findAsset', '')
    selected = download('exportBatch', 'Rescue.zip')
    entries = check_images(selected)
    assert [e['motion'] for e in entries] == [True, False, False]
    assert all('Night shift' in e['tags'] for e in entries)
    page.click('#tagBatch')
    page.fill('#editName', 'Night shift')
    page.click('#editExtra')
    ready(9)
    page.click('#clearBatch')
    assert page.is_disabled('#exportBatch')
    page.click('#selectResults')
    # Interrupt before the first job gets its frame. No stale download is allowed.
    downloads = []
    page.on('download', lambda d: downloads.append(d.suggested_filename))
    page.evaluate("()=>{exportBatch.click();stopBatch.click()}")
    page.click('#closeArsenal')
    page.wait_for_selector(cards, state='detached')
    page.reload()
    page.click('#openArsenal')
    page.click('#assetFilters button:text("Favourites")')
    ready(2)
    assert page.is_disabled('#exportBatch') and not downloads
    page.keyboard.press('Escape')
    page.locator('#presetFile').set_input_files('docs/r007/Tern.studio.json')
    page.locator('#notice').filter(has_text='Restored shot').wait_for()
    original = download('gameShot', 'before.json').read_bytes()
    page.keyboard.press('a')
    page.click('#keepVariant')
    label = 'Pier <Blue> " onload="oops'
    page.fill('#editName', label)
    page.click('#editSubmit')
    ready(1)
    assert page.inner_text('.tileText strong') == label
    page.click('#selectResults')
    page.check('#addClips')
    saved = download('saveCatalogue', 'Arsenal.catalogue.json')
    single = download('exportBatch', 'Pier.zip')
    entry, = check_images(single)
    assert entry['motion'] and entry['detail'] == 'World'
    assert entry['design'] == json.loads(original)['design']
    page.click('#closeArsenal')
    assert original == download('gameShot', 'after.json').read_bytes()
    page.click('#gameBack')
    page.click('#openArsenal')
    page.click('[data-asset=Kestrel-C9] .tileOpen')
    page.click('#openArsenal')
    page.click('[data-asset=V0001] .tileFoot button')
    page.click('#editExtra')
    page.click('#editSubmit')
    ready(9)
    page.locator('#catalogueFile').set_input_files(dict(name='bad.json', mimeType='application/json', buffer=b'{}'))
    page.locator('#storageHint').filter(has_text='Catalogue not loaded').wait_for()
    ready(9)
    page.locator('#catalogueFile').set_input_files(saved)
    page.click('#editSubmit')
    ready(10)
    page.select_option('#assetSort', 'recent')
    assert page.locator(cards).first.get_attribute('data-asset') == 'V0001'
    page.click('[data-asset=V0001] .tileOpen')
    assert json.loads(download('savePreset', 'restored.json').read_bytes()) == entry['design']
    with ZipFile(single) as z:
        assert download('animate', 'restored.glb').read_bytes() == z.read(entry['model']['path'])
    # Both the labels and the gallery are inert. Open the extracted fixtures from disk.
    with TemporaryDirectory() as folder:
        for pack in (single, selected):
            with ZipFile(pack) as z:
                z.extractall(folder)
                page.goto((Path(folder)/'index.html').as_uri())
                assert page.locator('article img').count() == len(json.loads(z.read('catalogue.json'))['entries'])
                assert page.locator('article img').evaluate_all('list=>list.every(img=>img.naturalWidth===480)')
                assert not page.locator('script,[onload]').count()
                if pack == single:
                    assert page.inner_text('h2') == label
        page.screenshot(path=out/'gallery.jpg', quality=92)
    page.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}})")
    page.goto(site)
    page.click('#openArsenal')
    page.click(tern+' .tileStar')
    assert 'Session only' in page.inner_text('#storageHint')
    page.click('#closeArsenal')
    page.click('#openArsenal')
    page.click('#assetFilters button:text("Favourites")')
    ready(1)
    assert json.loads(download('saveCatalogue', 'session.json').read_bytes())['collection']['favourites'] == ['Tern-P4']
    assert not errors, errors
    print('Offline search, multi-select, exact previews, saved variants, recovery and gallery passed')
    browser.close()
