"""Additional offline real-renderer checks. Optional arguments: 3DLab standalone and export directory."""
import json
import os
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

out = Path('build/qualification')
out.mkdir(parents=True,exist_ok=True)
errors = []
with sync_playwright() as p:
    args = (['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl'] if os.getenv('WMF_GPU')
            else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    browser = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=args)
    page = browser.new_page(offline=True)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('pageerror',lambda e:print(e))
    page.on('console',lambda m: errors.append(m.text[:200]) if m.type=='error' else print(m.type,m.text[:220]))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    # Observe the actual WebGL context without adding any hooks to production.
    page.add_init_script("""const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        const result=original.call(this,type,...args);
        if(type==='webgl2'&&result&&!window.context)window.context=result;
        return result;
      };""")
    page.goto(Path('index.html').resolve().as_uri())
    page.wait_for_function("document.querySelector('#status').textContent.includes('WebGL 2  /')")
    print(browser.version,page.evaluate("context.getParameter(context.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)"))
    def painted(signal=True):
        page.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
        return page.evaluate("""signal=>{
          const canvas=document.querySelector('#stage'), {width:w,height:h}=canvas;
          const data=canvas.getContext('2d').getImageData(0,0,w,h).data;
          let hits=0,orange=0;
          for(let i=3;i<data.length;i+=128)if(data[i])hits++;
          for(let i=0;i<data.length;i+=4)if(data[i]>180&&data[i+1]<150&&data[i+2]<95)orange++;
          if(signal&&orange<6)throw Error("Missing signal paint "+[w,h,orange]);
          if(hits<w*h/6400||document.documentElement.scrollWidth>innerWidth)throw Error('Empty or too wide '+[w,h,hits,innerWidth,document.documentElement.scrollWidth,context.getError()]);
          return [w,h,data[4*(Math.floor(h/2)*w+Math.floor(w/2))+3]];
        }""",signal)
    sizes = {}
    for w,h in [(1280,720),(1920,1080),(2560,1440),(3440,1440),(844,390),(390,844)]:
        page.set_viewport_size(dict(width=w,height=h))
        for scale in [100,65]:
            page.evaluate("s=>{if(document.querySelector('#eco').ariaPressed!==String(s===65))document.querySelector('#eco').click()}",scale)
            for key,mode in [('3','Hip'),('4','ADS')]:
                page.keyboard.press(key)
                assert page.locator('#modes button[aria-pressed=true]').get_attribute('data-id')==mode
                dims=painted()
                assert dims[2]==0,(w,h,mode,dims)
                sizes[f'{w}x{h}-{mode}-{scale}']=dims[:2]
                page.screenshot(path=out/f'{w}-{mode}-{scale}.png')
    print(sizes)
    page.set_viewport_size(dict(width=1440,height=960))
    page.click('#reset')
    page.click('#patterns [data-id=Kintsugi]')
    page.locator('#wear').fill('80')
    page.locator('#seed').fill('905')
    page.locator('#seed').press('Enter')
    with page.expect_download() as event:
        page.evaluate("""()=>{document.querySelector('#save').click();
                           document.querySelector('#families [data-id=Tern]').click()}""")
    download=event.value
    assert download.suggested_filename.endswith('Kintsugi-Wear80-905.glb')
    raw=download.path().read_bytes()
    doc=json.loads(raw[20:20+int.from_bytes(raw[12:16],'little')])
    assert doc['asset']['extras']==dict(wear=80,seed=905) and len(doc['nodes'])==8
    assert page.input_value('#wear')=='0' and page.input_value('#lighting')=='Neutral'
    page.click('#families [data-id=Kestrel]')
    page.click('#patterns [data-id=Kintsugi]')
    page.locator('#wear').fill('80')
    page.select_option('#lighting','Cool')
    page.check('#reflect')
    page.click('#modes [data-id=Hip]')
    painted(False)
    page.screenshot(path=out/'workshop.png',full_page=True)
    page.evaluate("""()=>{window.loss=context.getExtension('WEBGL_lose_context');loss.loseContext()}""")
    page.wait_for_function("document.querySelector('#status').textContent.includes('context lost')")
    page.evaluate("loss.restoreContext()")
    page.wait_for_function("document.querySelector('#status').textContent.includes('WebGL 2  /')")
    painted(False)
    assert page.input_value('#wear')=='80' and page.inner_text('#finish')=='Kintsugi'
    page.click('#clean')
    assert page.input_value('#wear')=='0'
    with page.expect_download() as event:
        page.click('#save')
    assert event.value.path().read_bytes()==Path('build/expected-skin.glb').read_bytes()
    assert not errors,errors
    print('Offline resize, keyboard, export snapshot, restore and clean passed')
    if len(sys.argv)>1:
        page.goto(Path(sys.argv[1]).resolve().as_uri())
        page.wait_for_selector('#screen[data-scene=road]')
        for path in sorted(Path(sys.argv[2]).resolve().glob('*.glb')):
            page.locator('#importGLB').set_input_files(path)
            page.wait_for_function("""name=>!document.querySelector('#error').hidden||
              (document.querySelector('#screen').dataset.scene==='studio'&&document.querySelector('#title').textContent===name)""",arg=path.stem)
            assert not page.is_visible('#error'),page.inner_text('#error')
            print(path.name,page.locator('#screen').get_attribute('data-renderer'),page.inner_text('#modelInfo'),page.inner_text('#dimensions'))
            page.screenshot(path=out/('3DLab-'+path.stem+'.png'))
        assert not errors,errors
    browser.close()
