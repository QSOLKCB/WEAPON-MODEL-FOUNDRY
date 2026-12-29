"""Exercise the shipped texture tools offline. Optional local 3DLab for GLTFLoader."""
import base64
import json
import os
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright
from offline_loader import with_loader

out = Path('build/textures').resolve()
lab = Path(sys.argv[1]) if len(sys.argv) > 1 else None
errors = []


def session(path):
    tab = browser.new_page(offline=True, viewport={'width':1600, 'height':1000})
    tab.on('pageerror', lambda e:errors.append(str(e)))
    tab.on('console', lambda m:errors.append(m.text[:200]) if m.type == 'error' else None)
    tab.on('request', lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    tab.add_init_script("""const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        const c=get.call(this,type,...args);
        if(type==='webgl2'&&c)window.gpu=c;
        return c;
      }""")
    tab.goto(path.resolve().as_uri())
    tab.wait_for_function("document.querySelector('#status').textContent.includes('WebGL 2  /')")
    return tab


def settle():
    page.evaluate("new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")


def photo(name):
    page.evaluate('scrollTo(0,0)')
    settle()
    page.screenshot(path=out/(name+'.jpg'), quality=94)


def download(selector):
    with page.expect_download() as event:
        page.click(selector)
    return event.value.path().read_bytes()


def load(path, why='Loaded'):
    page.evaluate("document.querySelector('#notice').hidden=true")
    with page.expect_file_chooser() as chooser:
        page.click('#loadPreset')
    chooser.value.set_files(path)
    page.wait_for_selector('#notice')
    assert why in page.inner_text('#notice'), page.inner_text('#notice')


def snapshot(selector='#stage'):
    settle()
    return page.eval_on_selector(selector, 'canvas=>canvas.toDataURL()')


def stroke():
    box = page.locator('#coatPanel').bounding_box()
    page.mouse.move(box['x']+box['width']*.29, box['y']+box['height']*.43)
    page.mouse.down()
    page.mouse.move(box['x']+box['width']*.63, box['y']+box['height']*.41, steps=8)
    page.mouse.up()
    settle()


with sync_playwright() as p:
    args = (['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl'] if os.getenv('WMF_GPU')
            else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    browser = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'), args=args)
    path = Path('index.html')
    page = session(path)
    print(browser.version, page.evaluate("gpu.getParameter(gpu.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)"))
    load('docs/r003/Vector.wmf.json')
    original = download('#save')
    assert original == Path('build/presets/Vector.glb').read_bytes()
    photo('original')
    page.click('#textureOpen')
    page.select_option('#motif', 'Slipstream')
    page.select_option('#coatMaterial', 'Enamel')
    for key, value in [('grain',48), ('chips',57), ('angle',42), ('scale',130), ('coatSeed',905)]:
        page.locator('#'+key).fill(str(value))
    page.locator('#coatSeed').press('Enter')
    plain = download('#save')
    expect = json.loads((out/'Vector.wmf.json').read_bytes())
    expect['texture']['strokes'] = []
    assert json.loads(download('#savePreset')) == expect
    page.select_option('#brush','Wing')
    page.click('#paintToggle')
    page.locator('#stage').hover(position={'x':423,'y':362})
    assert page.is_visible('#brushCursor')
    page.locator('#stage').click(position={'x':423,'y':362})
    direct = json.loads(download('#savePreset'))
    assert direct['texture']['strokes'][0][:3] == ['Wing','#ff7236',10]
    assert download('#save') != plain
    page.keyboard.press('Escape')
    assert page.get_attribute('#paintToggle','aria-pressed') == 'false'
    page.click('#undo')
    assert download('#save') == plain
    page.select_option('#brush','Strip')
    stroke()
    painted = download('#save')
    assert painted != plain
    assert page.inner_text('#paintCount').startswith('1 /')
    page.click('#undo')
    assert download('#save') == plain
    page.click('#redo')
    assert download('#save') == painted
    page.click('#clearPaint')
    assert download('#save') == plain
    page.click('#coatOff')
    assert download('#save') == original
    assert download('#savePreset') == Path('docs/r003/Vector.wmf.json').read_bytes()
    page.click('#compare')
    load(out/'Vector.wmf.json')
    page.click('#textureOpen')
    photo('comparison')
    page.click('#compare')
    photo('painted')
    saved = snapshot()
    preset = download('#savePreset')
    assert preset == (out/'Vector.wmf.json').read_bytes()
    assert download('#save') == (out/'Vector.glb').read_bytes()
    for channel in ['Colour','Roughness','Metallic','Chips','Packed']:
        page.select_option('#channel',channel)
        assert download('#saveMap') == (out/('Vector-'+channel+'.png')).read_bytes()
    page.select_option('#channel','Colour')
    page.click('#compare')
    held = snapshot('#reference')
    assert held == snapshot()
    page.select_option('#motif','Faultline')
    assert held == snapshot('#reference') and held != snapshot()
    page.click('#eco')
    photo('comparison65')
    page.click('#eco')
    page.click('#compare')
    photo('faultline')
    page.select_option('#motif','Isobar')
    photo('isobar')
    page.select_option('#channel','Chips')
    photo('mask')
    page.select_option('#channel','Colour')
    for w in [320,370,390,540,541,661,780,781,844,1000,1280,1471,1920]:
        page.set_viewport_size({'width':w,'height':840})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), w
        assert page.locator('#brush').bounding_box()['width'] >= 100
        if w == 390:
            page.screenshot(path=out/'mobile.jpg',full_page=True,quality=90)
    page.close()

    page = session(path)
    load(dict(name='saved.wmf.json',mimeType='application/json',buffer=preset))
    reopened = snapshot()
    if reopened != saved:
        for tag, data in [('saved', saved), ('reopened', reopened)]:
            (out/f'{tag}-canvas.png').write_bytes(base64.b64decode(data.split(',')[1]))
    assert download('#save') == (out/'Vector.glb').read_bytes(), 'Reopened GLB differs'
    assert reopened == saved, 'Reopened canvas differs'
    page.click('#textureOpen')
    page.click('#coatOff')
    assert download('#save') == original
    page.click('#undo')
    assert download('#savePreset') == preset
    load(out/'Tern.wmf.json')
    assert download('#animate') == (out/'Tern.glb').read_bytes()
    page.locator('#timeline').fill('1.6')
    page.click('#textureOpen')
    photo('tern')
    bad = json.loads(preset)
    bad['texture']['strokes'][0][3] = 512
    load(dict(name='bad.json',mimeType='application/json',buffer=json.dumps(bad).encode()), 'outside the panel')
    assert page.input_value('#timeline') == '1.6'
    page.click('#textureBack')
    settle()
    assert page.eval_on_selector('#preview','c=>c.width===c.clientWidth && c.width>100')
    assert download('#animate') == (out/'Tern.glb').read_bytes()
    page.click('#families [data-id=Swift]')
    assert json.loads(download('#savePreset'))['version'] == 1
    assert page.inner_text('#memory') == 'No finish texture'
    page.close()
    print('Offline map and model painting, undo, redo, masks, pin isolation, family changes, mobile, static and animated exports passed')

    # Inspect renderer ownership and optional imported views in a disposable copy.
    html = with_loader(path.read_text(), lab) if lab else path.read_text()
    hook = Path('tests/review.js').read_text()+"""
      window.paintMetrics=()=>{
        const render=()=>{cancelAnimationFrame(token);paint(performance.now());};
        const counts=()=>[gl.info.memory.geometries,gl.info.memory.textures,gl.info.programs.length];
        const times=[];
        for(let i=0;i<24;i++){
          coat.seed++;
          const t=performance.now();
          bakeCoat();
          times.push(performance.now()-t);
        }
        const t=performance.now();
        const bytes=pack().length;
        const exportMs=performance.now()-t;
        const cycles=[];
        for(let i=0;i<6;i++){
          $('compare').click();render();
          const held=counts();
          $('compare').click();render();
          const live=counts();
          const d=design();
          $('coatOff').click();render();
          cycles.push([held,live,counts()]);
          restoreDesign(d,'Restore');render();
        }
        return {times,bytes,exportMs,cycles};
      };"""
    instrumented = Path('build/texture-review.html')
    instrumented.write_text(html.replace('\n</script>', '\n'+hook+'\n</script>'))
    page = session(instrumented)
    load(out/'Vector.wmf.json')
    if lab:
        page.evaluate("bytes=>review.reopen(bytes)",base64.b64encode((out/'Vector.glb').read_bytes()).decode())
        for mode, scale in [('Side',100), ('Orbit',65), ('Hip',100), ('ADS',65)]:
            result = page.evaluate("args=>review.view(...args)",[mode,scale,'Neutral'])
            print('Independent Three', mode, scale, result['mean'], result['max'])
            assert result['mean'] < .05
            for kind in ['live','imported']:
                (out/f'{mode}-{kind}.png').write_bytes(base64.b64decode(result[kind].split(',')[1]))
    metrics = page.evaluate('paintMetrics()')
    (out/'metrics.json').write_text(json.dumps(metrics,indent=2)+'\n')
    print('Texture counts', metrics['cycles'][-1])
    for cycle in metrics['cycles'][1:]:
        assert cycle == metrics['cycles'][-1]
        assert cycle[0][1] == cycle[1][1]+2 == cycle[2][1]+4
    assert not errors, errors
    browser.close()
