"""Offline workshop acceptance. Start after bun tests/workshop.mjs."""
from pathlib import Path
import hashlib
import json
import os
import shutil
from playwright.sync_api import sync_playwright

out=Path('build/presets').resolve()
errors=[]


def session(width=1440,height=960):
    page=browser.new_page(offline=True,viewport=dict(width=width,height=height))
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    page.on('console',lambda m:errors.append(m.text[:150]) if m.type=='error' else None)
    page.add_init_script("""const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        const ctx=get.call(this,type,...args);
        if(type==='webgl2'&&ctx)window.gpu=ctx;
        return ctx;
      }""")
    page.goto(Path('index.html').resolve().as_uri())
    page.wait_for_function("document.querySelector('#status').textContent.includes('WebGL 2  /')")
    return page


def select(group,name):
    page.click(f'#{group} [data-id="{name}"]')


def settle():
    page.evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))")


def photo(name):
    page.evaluate('scrollTo(0,0)')
    settle()
    page.screenshot(path=out/(name+'.jpg'),quality=94)


def save(selector):
    with page.expect_download() as event:
        page.click(selector)
    download=event.value
    raw=download.path().read_bytes()
    assert download.suggested_filename.endswith('.wmf.json' if selector=='#savePreset' else '.glb')
    return raw


def load(raw,error=''):
    page.evaluate("document.querySelector('#notice').hidden=true")
    with page.expect_file_chooser() as event:
        page.click('#loadPreset')
    event.value.set_files(dict(name='offline.wmf.json',mimeType='application/json',buffer=raw))
    page.wait_for_selector('#notice')
    message=page.inner_text('#notice')
    assert (error in message and message.startswith('Preset not loaded')) if error else message.startswith('Loaded'),message


def same_frame():
    settle()
    # Both panes have even CSS widths in this fixture. Compare actual pixels.
    result=page.evaluate("""()=>{
      const data=id=>{
        const c=document.getElementById(id);
        return c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      };
      const a=data('reference'),b=data('stage');
      let pixels=0,diff=0;
      for(let i=0;i<a.length;i++){
        diff+=Math.abs(a[i]-b[i]);
        if(i%4===3&&a[i])pixels++;
      }
      return [a.length,b.length,pixels,diff/a.length];
    }""")
    assert result[0]==result[1] and result[2]>1000 and result[3]<.05,result
    return result[3]


with sync_playwright() as p:
    args=(['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl'] if os.getenv('WMF_GPU')
          else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    browser=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=args)
    page=session()
    print(browser.version,page.evaluate("gpu.getParameter(gpu.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)"))
    assert page.is_disabled('#undo') and page.is_disabled('#redo')
    original=save('#save')
    page.click('#compare')
    for group,name in [('stock','PDW'),('optic','Irons'),('front','Sleeve'),('patterns','Kintsugi'),
                       ('badges','Vector'),('tints','Glacier')]:
        select(group,name)
    page.evaluate("""()=>{
      const wear=document.getElementById('wear');
      for(const v of [5,40,72]){wear.value=v;wear.dispatchEvent(new Event('input'))}
      wear.dispatchEvent(new Event('change'));
    }""")
    page.click('#undo')
    assert page.input_value('#wear')=='0'
    page.keyboard.press('Control+Shift+z')
    assert page.input_value('#wear')=='72'
    page.locator('#seed').fill('905')
    page.locator('#seed').press('Enter')
    photo('comparison')
    preset=save('#savePreset')
    export=save('#save')
    assert preset==(out/'Vector.json').read_bytes() and export==(out/'Vector.glb').read_bytes()
    page.click('#useA')
    assert save('#save')==original
    page.keyboard.press('Control+z')
    assert save('#save')==export
    page.click('#compare')
    photo('saved')
    saved_pixels=page.eval_on_selector('#stage','c=>c.toDataURL()')
    page.click('#compare')
    print('Identical wear comparison, mean RGBA delta',same_frame())
    page.click('#eco')
    same_frame()
    page.click('#eco')
    select('badges','Horizon')
    assert save('#save')==(out/'Horizon.glb').read_bytes() and page.is_disabled('#redo')
    select('modes','Side')
    photo('badges')
    page.select_option('#history','0')
    assert save('#save')==original
    assert page.is_enabled('#redo')
    page.close()

    # New incognito context, no browser storage or in-memory history.
    page=session()
    select('families','Puffin')
    select('front','Float')
    puffin=save('#save')
    load(preset)
    assert save('#savePreset')==preset and save('#save')==export
    assert page.inner_text('#finish')=='Kintsugi'
    assert page.get_attribute('#badges [data-id=Vector]','aria-pressed')=='true'
    photo('reopened')
    assert page.eval_on_selector('#stage','c=>c.toDataURL()')==saved_pixels
    select('modes','Side')
    load(preset)
    assert page.get_attribute('#modes [data-id=Orbit]','aria-pressed')=='true'
    page.click('#undo')
    assert save('#save')==puffin and page.is_hidden('#badgeRow')
    page.click('#redo')
    assert save('#save')==export
    print('Clean offline context',len(preset),len(export),hashlib.sha256(export).hexdigest())

    page.click('#compare')
    select('families','Tern')
    page.click('#editor summary')
    page.select_option('#poseKey','3')
    page.locator('#roll').fill('12')
    animated=save('#animate')
    motion=save('#savePreset')
    assert motion==Path('docs/r003/Tern.wmf.json').read_bytes()
    (out/'Tern.wmf.json').write_bytes(motion)
    (out/'Tern.glb').write_bytes(animated)
    assert json.loads(motion)['motion']['Inspect'][3][2]==12
    page.click('#undo')
    assert page.input_value('#roll')=='29'
    page.click('#redo')
    assert page.input_value('#roll')=='12'
    page.click('#editor summary')
    page.locator('#timeline').fill('1.6')
    photo('across')
    page.set_viewport_size(dict(width=390,height=844))
    photo('mobile')
    page.set_viewport_size(dict(width=1440,height=960))
    cursor=page.input_value('#history')
    bad=json.loads(preset)
    bad['parts']['front']='Stub'
    for raw,reason in [(json.dumps(bad).encode(),'Stub'),(b'{','Invalid JSON'),(b' '*16385,'16 KiB'),
                       (preset.replace(b'"version": 1',b'"version": 2'),'version')]:
        load(raw,reason)
        assert page.input_value('#history')==cursor and page.input_value('#timeline')=='1.6'
        assert page.is_visible('#reference') and save('#animate')==animated
        if reason=='Stub':
            photo('rejected')
    for w,h in [(320,700),(370,844),(390,844),(401,820),(541,800),(660,740),(661,740),
                (780,840),(781,820),(844,390),(1041,720),(1280,720),(1920,1080)]:
        page.set_viewport_size(dict(width=w,height=h))
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
    page.set_viewport_size(dict(width=1440,height=960))
    page.click('#compare')
    select('families','Kestrel')
    load(motion)
    assert save('#animate')==animated and save('#savePreset')==motion
    assert page.input_value('#timeline')=='0'
    page.locator('#timeline').fill('1.6')
    page.click('#compare')
    same_frame()
    frozen=page.eval_on_selector('#reference','c=>c.toDataURL()')
    page.click('#rest')
    settle()
    assert page.eval_on_selector('#reference','c=>c.toDataURL()')==frozen
    assert page.eval_on_selector('#stage','c=>c.toDataURL()')!=frozen
    page.click('#compare')
    # A pending read must not replace an edit made after choosing a file.
    page.evaluate("""()=>{
      const read=File.prototype.text;
      File.prototype.text=function(){return new Promise(resolve=>{
        window.finishRead=()=>resolve(read.call(this));
      })};
    }""")
    page.locator('#presetFile').set_input_files(out/'Vector.json')
    select('front','Stub')
    page.evaluate('finishRead()')
    page.wait_for_function("document.querySelector('#notice').textContent.includes('Design changed')")
    assert page.inner_text('#family')=='TERN' and page.text_content('#variant').endswith('Stub')
    assert not errors,errors
    print('History, animated preset, invalid imports, viewport widths and delayed file read passed')
    browser.close()
