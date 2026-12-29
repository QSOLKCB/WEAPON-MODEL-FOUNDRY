"""Check actual standalone controls, exports, pinning, scale and recovery offline."""
import json
import os
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

out=Path('build/lod')
errors=[]


def settle():
    page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
    assert not errors,errors
    assert page.evaluate('gpu.getError()')==0


def load(path,expected):
    page.evaluate("document.querySelector('#notice').hidden=true")
    page.locator('#presetFile').set_input_files(path)
    page.wait_for_selector('#notice')
    assert expected in page.inner_text('#notice'),page.inner_text('#notice')
    settle()


def download(name,fixture=None):
    with page.expect_download() as event:
        page.click('#'+name)
    item=event.value
    data=item.path().read_bytes()
    if fixture:
        assert item.suggested_filename==fixture
        assert data==(out/fixture).read_bytes()
    return data


def select(family):
    page.click('#families [data-id='+family+']')
    assert page.get_attribute('#lodClose','aria-pressed')=='true'
    assert page.input_value('#viewDistance')=='1'


def area():
    settle()
    return page.eval_on_selector('#stage',"""c=>{
      const p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      let n=0;
      for(let i=3;i<p.length;i+=4)if(p[i]>=128)n++;
      return n;
    }""")


with sync_playwright() as p:
    args=(['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl'] if os.getenv('WMF_GPU')
          else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    browser=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=args)
    page=browser.new_page(offline=True,viewport=dict(width=1600,height=1000))
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    page.add_init_script("""const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(name,...args){
      const c=original.call(this,name,...args);
      if(c&&name==='webgl2')window.gpu=c;
      return c;
    };""")
    page.goto(Path('index.html').resolve().as_uri())
    page.wait_for_function("document.querySelector('#status').textContent.includes('WebGL 2  /')")
    print(browser.version,page.evaluate("gpu.getParameter(gpu.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)"))
    page.click('#optimiser summary')
    for family,stem in [('Puffin','Puffin-P6-Lantern-Bail-Porcelain'),('Kingfisher','Kingfisher-K7-Vault-Stirrup-Porcelain')]:
        select(family)
        history=page.input_value('#history')
        page.click('#modes [data-id=Side]')
        page.click('#compare')
        for i,(level,distance) in enumerate([('Close',1),('World',3),('Distant',8)]):
            page.click('#lod'+level)
            if i==1:
                page.evaluate('scrollTo(0,0)')
                settle()
                page.screenshot(path=out/(family+'-compare.jpg'),quality=95)
            page.click('#matchDistance')
            assert page.input_value('#viewDistance')==str(distance)
            download('save',stem+('-'+level if i else '')+'.glb')
            full=area()
            page.click('#eco')
            small=area()
            assert .36<small/full<.49
            page.click('#eco')
            if i:
                assert previous>full*4
                assert 'saved' in page.inner_text('#detailCost')
            previous=full
        assert page.input_value('#history')==history
        page.click('#useA')
        assert page.get_attribute('#lodClose','aria-pressed')=='true'
        page.click('#compare')
    load('docs/r004/Vector.wmf.json','Loaded')
    page.click('#lodDistant')
    page.select_option('#viewDistance','3')
    initial=download('save')
    assert initial==(out/'Vector-Distant.glb').read_bytes()
    page.click('#studioOpen')
    shot=download('saveShot')
    (out/'Vector-Distant.studio.json').write_bytes(shot)
    assert json.loads(shot)['version']==2
    select('Tern')
    load(out/'Vector-Distant.studio.json','Restored shot')
    assert download('saveShot')==shot and download('save')==initial
    page.click('#studioBack')
    assert page.input_value('#viewDistance')=='3'
    page.click('#lodWorld')
    page.click('#compare')
    page.click('#lodDistant')
    page.evaluate("window.loss=gpu.getExtension('WEBGL_lose_context');loss.loseContext()")
    page.wait_for_function("document.querySelector('#status').textContent.includes('context lost')")
    page.evaluate("loss.restoreContext()")
    page.wait_for_function("document.querySelector('#status').textContent.includes('WebGL 2  /')")
    page.click('#useA')
    assert download('save')==(out/'Vector-World.glb').read_bytes()
    page.click('#compare')
    load('docs/r004/Tern.wmf.json','Loaded')
    page.click('#lodWorld')
    page.locator('#timeline').fill('1.25')
    assert download('animate')==(out/'Tern-World.glb').read_bytes()
    for w in (320,390,541,780,781,980,1440):
        page.set_viewport_size(dict(width=w,height=844))
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
    select('Puffin')
    page.click('#lodDistant')
    page.click('#reset')
    assert page.get_attribute('#lodClose','aria-pressed')=='true'
    settle()
    print('Matched distance, both scales, pinned geometry, exact GLBs, shots, context loss, animation and widths passed')
    browser.close()
