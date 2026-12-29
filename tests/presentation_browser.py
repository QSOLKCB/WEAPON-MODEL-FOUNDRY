"""Exercise the actual preview, frame buffers and downloads in offline Chrome."""
import json
import os
from pathlib import Path
import shutil
import struct
from playwright.sync_api import sync_playwright

out = Path('build/presentation' + ('-gpu' if os.getenv('WMF_GPU') else ''))
out.mkdir(parents=True,exist_ok=True)
errors = []


def session():
    tab=browser.new_page(offline=True,viewport=dict(width=1600,height=1000))
    tab.on('pageerror',lambda e:errors.append(str(e)))
    tab.on('console',lambda m:errors.append(m.text[:300]) if m.type=='error' else None)
    tab.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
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
    page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
    assert not errors, errors
    assert page.evaluate('gpu.getError()')==0


def download(control,filename=None):
    settle()
    with page.expect_download() as e:
        page.click('#'+control)
    data=e.value.path().read_bytes()
    if filename:
        (out/filename).write_bytes(data)
    return data


def upload(path,why='Restored shot'):
    page.evaluate("document.querySelector('#notice').hidden=true")
    page.locator('#presetFile').set_input_files(path)
    page.wait_for_selector('#notice')
    assert why in page.inner_text('#notice'),page.inner_text('#notice')
    settle()


def frame(name,size=(1280,720)):
    png=download('gamePNG',name+'.png' if name else None)
    assert struct.unpack('>II',png[16:24])==size
    return png


def wait_for_pose(t):
    page.wait_for_function("t=>document.querySelector('#travel').value===t",arg=str(t))
    settle()


with sync_playwright() as pw:
    args=(['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl'] if os.getenv('WMF_GPU')
          else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    browser=pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=args)
    page=session()
    print(browser.version,page.evaluate("gpu.getParameter(gpu.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)"))
    initial=download('save','Kestrel.glb')
    history=page.input_value('#history')
    page.keyboard.press('p')
    page.wait_for_selector('#gamePanel')
    hip=frame('Hip')
    download('gameCamera','Hip.camera.json')
    page.screenshot(path=out/'workshop.jpg',quality=96)
    page.fill('#travel','500')
    middle=frame('Blend')
    page.keyboard.press('Tab')
    page.click('#modes [data-id=ADS]')
    wait_for_pose(1000)
    ads=frame('ADS')
    download('gameCamera','ADS.camera.json')
    assert len({hip,middle,ads})==3
    page.check('#guides')
    page.uncheck('#marker')
    assert frame(None)==ads
    page.click('#sway')
    page.wait_for_function("document.querySelector('#phase').value!=='0'")
    assert frame(None)==ads
    assert page.get_attribute('#sway','aria-pressed')=='false'
    page.fill('#phase','0')
    page.emulate_media(reduced_motion='reduce')
    page.keyboard.press('Tab')
    page.click('#modes [data-id=Hip]')
    assert page.input_value('#travel')=='0'
    page.emulate_media(reduced_motion='no-preference')
    # Drive actual UI events at deterministic frame times. Reverse, interrupt
    # with the slider, wait 300 ms and start again from the scrubbed fraction.
    settle()
    travel=page.evaluate("""()=>{
      const raf=window.requestAnimationFrame;
      let next;
      window.requestAnimationFrame=cb=>{next=cb;return 1;};
      try{
        const slider=document.getElementById('travel'),values=[];
        const sample=t=>{next(t);values.push(+slider.value);};
        const mode=name=>document.querySelector('#modes [data-id='+name+']').click();
        mode('ADS');sample(0);sample(130);
        mode('Hip');sample(195);
        slider.value=400;slider.dispatchEvent(new Event('input'));sample(210);
        mode('ADS');sample(510);sample(640);
        mode('Hip');sample(900);
        return values;
      }finally{window.requestAnimationFrame=raf;}
    }""")
    assert travel==[0,500,250,400,400,900,0],travel
    assert frame(None)==hip
    assert page.input_value('#history')==history
    print('Hip / ADS, reverse, sway, reduced motion, clean capture and history passed')

    page.select_option('#viewScene','Clear')
    clear=frame('Clear1')
    assert page.eval_on_selector('#stage',"c=>c.getContext('2d').getImageData(0,0,1,1).data[3]")==0
    assert page.is_disabled('#worldFov')
    page.select_option('#viewScene','Grid')
    grid=frame('Grid')
    page.fill('#worldFov','90')
    assert frame(None)!=grid
    page.select_option('#viewScene','Clear')
    assert frame('Clear2')==clear
    page.fill('#hipFov','75')
    assert frame(None)!=clear
    page.click('#gameReset')
    page.click('#modes [data-id=ADS]')
    wait_for_pose(1000)
    sizes={'HD':(1280,720),'FullHD':(1920,1080),'QHD':(2560,1440),'Wide':(3440,1440),
           'Landscape':(844,390),'Portrait':(390,844)}
    for choice,(w,h) in sizes.items():
        page.select_option('#viewport',choice)
        for percent in [100,65]:
            if percent==65:
                page.click('#eco')
            settle()
            size=((w*percent+50)//100,(h*percent+50)//100)
            result=page.eval_on_selector('#stage',"""c=>{
              const r=c.getBoundingClientRect(),pixel=c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data;
              return [c.width,c.height,r.width,r.height,pixel[3]];
            }""")
            assert tuple(result[:2])==size and result[4]==255,(choice,percent,result)
            assert abs(result[2]-result[3]*w/h)<.1,result
            if choice in ['Portrait','Wide','HD']:
                frame(choice+str(percent),size)
        page.click('#eco')
    assert download('save')==initial
    print('Six actual buffer sizes × two scales, CSS fit and lens isolation passed')
    page.click('#gameBack')
    upload('docs/r004/Vector.wmf.json','Loaded')
    page.click('#gameOpen')
    page.click('#optimiser summary')
    page.click('#lodWorld')
    page.fill('#offset','6')
    page.fill('#drop','10')
    page.fill('#phase','310')
    page.fill('#travel','365')
    page.fill('#hipFov','65')
    page.fill('#adsFov','48')
    page.fill('#worldFov','78')
    page.check('#guides')
    page.click('#eco')
    shot=download('gameShot','Vector.studio.json')
    camera=download('gameCamera','Vector.camera.json')
    glb=download('save','Vector.glb')
    assert glb==Path('build/lod/Vector-World.glb').read_bytes()
    assert json.loads(camera)['asset'].endswith('-World.glb')
    saved=frame('Vector',(832,468))
    assert json.loads(shot)['version']==3
    page.close()
    page=session()
    upload(out/'Vector.studio.json')
    assert download('gameShot')==shot and download('gameCamera')==camera
    assert download('save','restored.glb')==glb
    assert frame('restored',(832,468))==saved
    bad=json.loads(shot)
    bad['presentation']['size']='__proto__'
    (out/'invalid.json').write_text(json.dumps(bad))
    upload(out/'invalid.json','Preset not loaded')
    assert download('gameShot')==shot
    page.click('#compare')
    page.click('#optimiser summary')
    page.click('#lodDistant')
    settle()
    assert page.eval_on_selector('#reference','c=>c.toDataURL()!==document.querySelector("#stage").toDataURL()')
    assert json.loads(download('gameShot'))['presentation']==json.loads(shot)['presentation']
    page.evaluate("window.loss=gpu.getExtension('WEBGL_lose_context');loss.loseContext()")
    page.wait_for_function("document.querySelector('#status').textContent.includes('context lost')")
    page.evaluate("loss.restoreContext()")
    page.wait_for_function("document.querySelector('#status').textContent.includes('WebGL 2  /')")
    page.click('#compare')
    page.click('#lodWorld')
    assert frame('recovered',(832,468))==saved and download('save')==glb
    print('Fresh painted shot, pin, invalid input, context recovery and GLB passed')

    page.click('#families [data-id=Tern]')
    page.click('#front [data-id=Stub]')
    page.click('#gameOpen')
    page.fill('#hipFov','64')
    page.fill('#offset','4')
    page.fill('#drop','24')
    download('gameShot','Pier.studio.json')
    download('gameCamera','Pier.camera.json')
    download('save','Pier.glb')
    frame('Pier')
    page.select_option('#viewScene','Clear')
    frame('Pier-layer')
    footprint=page.eval_on_selector('#stage',"""c=>{
      const {width:w,height:h}=c,d=c.getContext('2d').getImageData(0,0,w,h).data;
      let left=w,right=0,top=h,bottom=0,pixels=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[4*(w*y+x)+3]>=128){
        left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);pixels++;
      }
      return {left,top,width:right-left+1,height:bottom-top+1,pixels};
    }""")
    print('Tern Halo / Stub',footprint)
    assert abs(footprint['left']-695)<15 and abs(footprint['top']-485)<15
    upload('docs/r004/Tern.wmf.json','Loaded')
    assert page.is_hidden('#gamePanel')
    page.click('#gameOpen')
    page.locator('#timeline').fill('1.25')
    page.fill('#travel','500')
    page.click('#compare')
    page.click('#lodWorld')
    settle()
    page.evaluate('scrollTo(0,0)')
    page.screenshot(path=out/'tern-compare.jpg',quality=95)
    page.click('#compare')
    animated=download('animate','Tern.glb')
    assert animated==Path('build/lod/Tern-World.glb').read_bytes()
    tern=download('gameShot','Tern.studio.json')
    assert json.loads(tern)['pose']['time']==1.25
    tern_frame=frame('Tern')
    page.click('#families [data-id=Puffin]')
    assert page.is_hidden('#gamePanel')
    upload(out/'Tern.studio.json')
    assert download('gameShot')==tern and frame(None)==tern_frame
    for w,h in [(320,680),(390,844),(540,720),(781,800),(844,390),(1200,720),(1920,1080)]:
        page.set_viewport_size(dict(width=w,height=h))
        settle()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
    page.keyboard.press('Escape')
    assert page.is_hidden('#gamePanel')
    upload('docs/r006/Vector-Distant.studio.json')
    assert page.is_hidden('#gamePanel') and page.is_visible('#studioPanel')
    settle()
    print('Tern pose, animated download, family reset, seven layouts and v2 shot passed')
    browser.close()
