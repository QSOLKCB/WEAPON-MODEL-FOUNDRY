"""Exercise the published Lighting Studio in offline Chrome. WMF_GPU=1 requests ANGLE/GL."""
import json
import os
from pathlib import Path
import shutil
import struct
from playwright.sync_api import sync_playwright

out = Path('build/lighting' + ('-gpu' if os.getenv('WMF_GPU') else ''))
out.mkdir(parents=True, exist_ok=True)
errors = []


def session():
    tab = browser.new_page(offline=True, viewport={'width':1600, 'height':1000})
    tab.on('pageerror', lambda e:errors.append(str(e)))
    tab.on('console', lambda m:errors.append(m.text[:450]) if m.type == 'error' else None)
    tab.on('request', lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    tab.add_init_script("""const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        const c=get.call(this,type,...args);
        if(type==='webgl2'&&c)window.gpu=c;
        return c;
      }""")
    tab.goto(Path('index.html').resolve().as_uri())
    tab.wait_for_function("document.querySelector('#status').textContent.includes('WebGL 2  /')")
    return tab


def settle():
    page.evaluate("new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
    assert not errors, errors
    assert page.evaluate('gpu.getError()') == 0


def download(selector):
    with page.expect_download() as event:
        page.click('#'+selector)
    return event.value.path().read_bytes()


def load(path, why='Loaded'):
    page.evaluate("document.querySelector('#notice').hidden=true")
    with page.expect_file_chooser() as chooser:
        page.click('#loadPreset')
    chooser.value.set_files(path)
    page.wait_for_selector('#notice')
    assert why in page.inner_text('#notice'), page.inner_text('#notice')
    settle()


def capture(name, sheet=False, size=(1280,720)):
    settle()
    png = download('sheet' if sheet else 'photo')
    assert png[:8] == b'\x89PNG\r\n\x1a\n'
    assert struct.unpack('>II', png[16:24]) == ((2560,720) if sheet else size)
    (out/(name+'.png')).write_bytes(png)
    print(name, len(png))
    return png


def stage(selector='#stage'):
    settle()
    return page.eval_on_selector(selector, 'c=>c.toDataURL()')


with sync_playwright() as p:
    args = (['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl'] if os.getenv('WMF_GPU')
            else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    browser = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'), args=args)
    page = session()
    print(browser.version, page.evaluate("gpu.getParameter(gpu.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)"))
    load('docs/r004/Vector.wmf.json')
    glb = download('save')
    history = page.input_value('#history')
    page.click('#studioOpen')
    rigs = {}
    for rig in ['Neutral','Loft','Polar','Ember']:
        page.select_option('#lighting',rig)
        rigs[rig] = capture(rig)
    assert len(set(rigs.values())) == 4
    page.evaluate('scrollTo(0,0)')
    page.screenshot(path=out/'studio.jpg', quality=95)
    shot = download('saveShot')
    (out/'Vector.studio.json').write_bytes(shot)
    assert json.loads(shot)['design'] == json.loads(Path('docs/r004/Vector.wmf.json').read_text())
    sheet = capture('Vector-turn', True)
    layers = set()
    for layer in ['Base','Normals','Roughness','Metallic']:
        page.select_option('#pass',layer)
        layers.add(capture(layer))
    assert len(layers) == 4
    page.select_option('#pass','Lit')
    assert download('photo') == rigs['Ember']
    assert download('save') == glb and history == page.input_value('#history')
    assert not errors, errors
    # Hold the camera and background constant to isolate each lighting control.
    original = stage()
    page.uncheck('#reflect')
    assert stage() != original
    page.check('#reflect')
    assert stage() == original
    page.uncheck('#floor')
    no_floor = stage()
    assert no_floor != original
    shadows = {no_floor}
    for shadow in ['Off','Crisp','Standard']:
        page.select_option('#shadow', shadow)
        shadows.add(stage())
    assert len(shadows) == 4
    page.select_option('#shadow','Soft')
    page.check('#floor')
    assert stage() == original
    page.select_option('#pass','Metallic')
    plain = stage()
    page.locator('#ev').fill('12')
    page.locator('#rotation').fill('108')
    assert stage() == plain
    page.select_option('#pass','Lit')
    assert stage() != original

    # A shot must reopen independently of the preview size, render scale and pin.
    page.close()
    page = session()
    load(out/'Vector.studio.json', 'Restored shot')
    assert download('saveShot') == shot
    page.click('#eco')
    page.click('#compare')
    assert stage() == stage('#reference')
    page.select_option('#pass','Base')
    assert stage() == stage('#reference')
    page.select_option('#pass','Lit')
    assert download('photo') == rigs['Ember']
    page.click('#compare')
    page.set_viewport_size(dict(width=390,height=844))
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert download('sheet') == sheet
    page.set_viewport_size(dict(width=1600,height=1000))
    page.evaluate("""()=>{window.loss=gpu.getExtension('WEBGL_lose_context');loss.loseContext()}""")
    page.wait_for_function("document.querySelector('#status').textContent.includes('context lost')")
    page.evaluate("loss.restoreContext()")
    page.wait_for_function("document.querySelector('#status').textContent.includes('WebGL 2  /')")
    assert download('photo') == rigs['Ember']
    invalid = json.loads(shot)
    invalid['lighting']['power'] = 999
    load(dict(name='bad.json',mimeType='application/json',buffer=json.dumps(invalid).encode()), 'not loaded')
    assert download('saveShot') == shot
    page.click('#studioReset')
    assert download('photo') == rigs['Neutral']
    assert download('save') == glb
    page.select_option('#rate','-4')
    page.click('#rotate')
    page.wait_for_function("Number(document.querySelector('#azimuth').value)<-24")
    page.click('#rotate')
    assert page.inner_text('#rotate') == 'Spin'
    print('Fresh session, pin, scale, mobile layout, context restoration and rejection passed')

    load('docs/r004/Tern.wmf.json')
    page.locator('#timeline').fill('1.25')
    animated = download('animate')
    page.click('#studioOpen')
    page.select_option('#lighting','Loft')
    page.select_option('#photoSize','Square')
    page.locator('#ev').fill('-3')
    page.locator('#azimuth').fill('18')
    page.locator('#tilt').fill('14')
    page.click('#nextView')
    page.select_option('#rate','-2')
    pose = download('saveShot')
    (out/'Tern.studio.json').write_bytes(pose)
    data = json.loads(pose)
    assert data['pose'] == dict(clip='Inspect',time=1.25) and data['rate'] == -2
    square = capture('Tern',size=(2048,2048))
    page.click('#families [data-id=Swift]')
    assert page.input_value('#lighting') == 'Neutral' and page.is_hidden('#studioPanel')
    load(out/'Tern.studio.json', 'Restored shot')
    assert download('photo') == square
    assert download('saveShot') == pose
    page.click('#studioBack')
    assert download('animate') == animated
    assert not errors, errors
    print('Edited Tern pose, camera, square photo and animated GLB replay passed')

    # Both panels replace Configuration. A toolbar load must exit the brush
    # even when the shot is coated and the current family does not change.
    for name in ('Tern', 'Vector'):
        page.click('#textureOpen')
        page.click('#paintToggle')
        assert page.is_visible('#textureEditor')
        assert page.get_attribute('#paintToggle','aria-pressed') == 'true'
        example = Path('docs/r005')/(name+'.studio.json')
        load(example, 'Restored shot')
        assert page.eval_on_selector('#textureEditor','editor=>editor.hidden')
        assert page.get_attribute('#paintToggle','aria-pressed') == 'false'
        assert page.is_visible('#studioPanel') and page.is_visible('#studioBack')
        assert json.loads(download('saveShot')) == json.loads(example.read_bytes())
        page.click('#studioBack')
        assert page.is_visible('#textureOpen')
    assert not errors, errors
    print('Same-family and cross-family studio shots exit the texture editor and brush')
    browser.close()
