"""Offline playback and download. Optionally pass a local 3DLab checkout."""
import base64
import hashlib
import json
import os
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright
from offline_loader import with_loader

out = Path('build/animation').resolve()
out.mkdir(exist_ok=True, parents=True)
lab = Path(sys.argv[1]) if len(sys.argv) > 1 else None
durations = {'Inspect': 3.2, 'Idle': 4, 'Equip': .8, 'Reload': 2}
errors = []


def save(selector, name):
    with page.expect_download() as event:
        page.click(selector)
    download = event.value
    assert download.suggested_filename == name
    download.save_as(out/name)
    return (out/name).read_bytes()


def seek(seconds):
    page.locator('#timeline').fill(f'{seconds:g}')
    assert page.inner_text('#play') == 'Play'
    assert abs(float(page.input_value('#timeline')) - seconds) < .0001


def select(name):
    page.click(f'#clips [data-id={name}]')
    assert float(page.get_attribute('#timeline', 'max')) == durations[name]


def next_frame():
    page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')


with sync_playwright() as p:
    args = (['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl'] if os.getenv('WMF_GPU')
            else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    browser = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=args)
    page = browser.new_page(viewport=dict(width=1440,height=960), offline=True)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    page.on('console', lambda m: errors.append(m.text[:200]) if m.type=='error' else None)
    page.add_init_script("""const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...opts){
        const ctx=get.call(this,type,...opts);
        if(type==='webgl2'&&ctx)window.gpu=ctx;
        return ctx;
      }""")
    page.goto(Path('index.html').resolve().as_uri())
    page.wait_for_function("document.querySelector('#status').textContent.includes('WebGL 2  /')")
    print(browser.version,page.evaluate("gpu.getParameter(gpu.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)"))
    assert page.is_hidden('#animator')
    page.click('#families [data-id=Tern]')
    page.click('#play')
    page.wait_for_function("Number(document.querySelector('#timeline').value) > .04")
    page.click('#play')
    seek(1.6)
    next_frame()
    page.screenshot(path=out/'workshop.jpg',quality=92)
    original = save('#animate', 'Tern-P4-Halo-Sweep-Porcelain-Animated.glb')
    static = save('#save', 'Tern-P4-Halo-Sweep-Porcelain.glb')
    assert hashlib.sha256(static).hexdigest()=='5187a0d7c1d323878312595ac7d262aac355ee6a9f24682a0983c1064278b47c'
    assert float(page.input_value('#timeline')) == 1.6
    page.click('#editor summary')
    page.select_option('#poseKey','3')
    page.locator('#roll').fill('12')
    assert page.input_value('#timeline') == '1.16'
    edited = save('#animate', 'Tern-P4-Halo-Sweep-Porcelain-Animated.glb')
    assert edited != original
    assert save('#save','Tern-P4-Halo-Sweep-Porcelain.glb') == static
    page.click('#undoClip')
    assert page.input_value('#roll') == '29'
    assert save('#animate','Tern-P4-Halo-Sweep-Porcelain-Animated.glb') == original
    page.click('#editor summary')
    page.click('#play')
    select('Idle')
    page.wait_for_function("Number(document.querySelector('#timeline').value) > .01")
    page.click('#front [data-id=Stub]')
    page.click('#patterns [data-id=Kintsugi]')
    page.locator('#wear').fill('80')
    page.click('#eco')
    with page.expect_download() as event:
        page.evaluate("""()=>{document.querySelector('#animate').click();
                         document.querySelector('#families [data-id=Swift]').click()}""")
    textured=event.value
    assert textured.suggested_filename=='Tern-P4-Halo-Stub-Kintsugi-Wear80-41-Animated.glb'
    textured.save_as(out/textured.suggested_filename)
    raw=textured.path().read_bytes()
    doc=json.loads(raw[20:20+int.from_bytes(raw[12:16],'little')])
    assert len(doc['animations'])==4 and doc['images'][0]['mimeType']=='image/png'
    assert doc['asset']['extras']==dict(wear=80,seed=41)
    assert page.is_hidden('#animator')
    page.click('#families [data-id=Tern]')
    assert page.inner_text('#play')=='Play' and page.input_value('#timeline')=='0'
    assert page.input_value('#wear')=='0'
    select('Equip')
    page.click('#play')
    page.wait_for_function("document.querySelector('#play').textContent==='Play'")
    assert page.input_value('#timeline')=='0.8'
    page.click('#rest')
    assert save('#save','Tern-P4-Halo-Sweep-Porcelain.glb')==static
    page.click('#editor summary')
    for w,h in [(320,700),(390,844),(541,800),(780,880),(844,390),(1280,720)]:
        page.set_viewport_size(dict(width=w,height=h))
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
    page.set_viewport_size(dict(width=1440,height=960))
    print('Static, edited, interrupted and patterned downloads passed')

    html = Path('index.html').read_text()
    hook = Path(__file__).with_suffix('.js').read_text()
    test_page = out/'motion.html'
    if lab:
        html = with_loader(html,lab)
    test_page.write_text(html.replace('\n</script>', '\n'+hook+'\n</script>'))
    page.goto(test_page.as_uri())
    page.click('#families [data-id=Tern]')
    if lab:
        assert page.evaluate('b=>motionCheck.open(b)',base64.b64encode(original).decode()) == list(durations)
    reports={}
    for name, duration in durations.items():
        select(name)
        for fraction in (1,.75,.5,.25,0):
            seek(fraction*duration)
            for mode in (['Orbit','Hip','ADS'] if name=='Inspect' else ['Orbit']):
                result=page.evaluate('mode=>motionCheck.compare(mode)',mode)
                key=f'{name}-{mode}-{int(100*fraction)}'
                for kind in ['live','reopened']:
                    if kind in result:
                        (out/f'{key}-{kind}.png').write_bytes(base64.b64decode(result.pop(kind).split(',')[1]))
                if lab:
                    assert result['error']<1e-5 and result['mean']<.05,(key,result)
                reports[key]=result
    (out/'motion.json').write_text(json.dumps(reports,indent=2)+'\n')
    print(len(reports),'captures',max(r.get('error',0) for r in reports.values()) if lab else 'without loader')
    if lab:
        page.goto((lab/'build/3DLab.html').resolve().as_uri())
        page.wait_for_selector('#screen[data-scene=road]')
        page.locator('#importGLB').set_input_files(out/'Tern-P4-Halo-Sweep-Porcelain-Animated.glb')
        page.wait_for_selector('#screen[data-scene=studio]')
        assert page.locator('#clip option').all_text_contents() == [*durations,'Turntable']
        for i,(name,duration) in enumerate(durations.items()):
            page.select_option('#clip',str(i))
            page.click('#spin')
            page.wait_for_function("Number(document.querySelector('#timeline').value)>100")
            page.click('#spin')
            for percent in (0,50,100):
                page.locator('#timeline').fill(str(percent*10))
                next_frame()
                assert page.inner_text('#clipTime')==f'{percent*duration/100:.2f} / {duration:.2f} s'
                shot=page.screenshot(path=out/f'lab-{name}-{percent}.jpg')
                # A loaded timeline alone cannot prove the coat reached the GPU.
                bright=page.evaluate('''async jpeg=>{
                  const img=new Image();
                  img.src='data:image/jpeg;base64,'+jpeg;
                  await img.decode();
                  const c=document.createElement('canvas');
                  c.width=760;c.height=400;
                  const ctx=c.getContext('2d');
                  ctx.drawImage(img,-150,-205);
                  const rgba=ctx.getImageData(0,0,760,400).data;
                  let bright=0;
                  for(let i=0;i<rgba.length;i+=4)if(rgba[i]>120&&rgba[i+1]>120&&rgba[i+2]>100)bright++;
                  return bright;
                }''',base64.b64encode(shot).decode())
                assert bright>500,(name,percent,bright)
        print('3DLab',page.inner_text('#modelInfo'),page.inner_text('#dimensions'))
    assert not errors,errors
    browser.close()
