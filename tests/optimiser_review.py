"""Matched captures and warm frame timings in offline Chrome.
Pass the archived WMF-R005 HTML as the only argument. Set WMF_GPU=1 for ANGLE/GL.
"""
import base64
import hashlib
import json
import os
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

archive = Path(sys.argv[1])
assert hashlib.sha256(archive.read_bytes()).hexdigest() == '24c38ce2985b7d689f840d3ba88336741a6faaa37cf91d535e655523a67cbd50'
out = Path('build/optimiser' + ('-gpu' if os.getenv('WMF_GPU') else '-sw'))
out.mkdir(parents=True,exist_ok=True)
hook = """
const board=document.createElement('canvas'), paint2d=board.getContext('2d',{willReadFrequently:true});
const gpu=gl.getContext();
window.renderer=gpu.getParameter(gpu.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
window.select=(name,level)=>{
  choose(name);resetView();
  if(typeof selectDetail==='function')selectDetail(level,1);
  setModel();
  return pack().length;
};
window.capture=async(mode,scale,range,timed)=>{
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  // Use the archived camera formula too. The slider's lower zoom limit
  // does not apply to this test-only hook.
  const w=board.width=1280*scale/100,h=board.height=720*scale/100;
  const cam=camera(mode,w/h,viewFrame(),{yaw:-.38,elevation:.229,zoom:1/range});
  const pixel=new Uint8Array(4);
  function frame(){
    renderPhoto(paint2d,0,0,w,h,cam,root,mode);
    gpu.readPixels(0,0,1,1,gpu.RGBA,gpu.UNSIGNED_BYTE,pixel);
  }
  frame();
  const times=[];
  if(timed)for(let i=0;i<30;i++){
    const start=performance.now();
    frame();times.push(performance.now()-start);
  }
  if(gpu.getError())throw Error('WebGL error');
  times.sort((a,b)=>a-b);
  const info=gl.info.render;
  return {eye:cam.position.toArray(),calls:info.calls,triangles:info.triangles,
    timing:timed?[(times[14]+times[15])/2,times[28],times[29]]:null,png:board.toDataURL()};
};
window.compare=async before=>{
  const img=new Image();img.src=before;await img.decode();
  const w=board.width,h=board.height;
  const current=paint2d.getImageData(0,0,w,h).data;
  paint2d.clearRect(0,0,w,h);paint2d.drawImage(img,0,0);
  const old=paint2d.getImageData(0,0,w,h).data;
  let union=0,both=0,orange=0,original=0;
  function signal(data,i){return data[i+3]>=128&&data[i]>data[i+1]+40&&data[i+1]>data[i+2]+10;}
  for(let i=0;i<current.length;i+=4){
    const a=current[i+3]>=128,b=old[i+3]>=128;
    if(a||b)union++;
    if(a&&b)both++;
    if(signal(current,i))orange++;
    if(signal(old,i))original++;
  }
  return {iou:both/union,orange,original};
};
"""
with sync_playwright() as p:
    args = (['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl'] if os.getenv('WMF_GPU')
            else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    browser = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=args)
    errors=[]
    page=browser.new_page(offline=True,viewport=dict(width=1280,height=800))
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    results={}
    for old,source in [(True,archive),(False,Path('index.html'))]:
        path=out/'capture.html'
        path.write_text(source.read_text().replace('\n</script>',hook+'\n</script>'))
        page.goto(path.resolve().as_uri())
        page.wait_for_function('!!window.capture')
        renderer=page.evaluate('window.renderer')
        print(browser.version, renderer)
        for family in ['Puffin','Kingfisher','Tern','Kestrel']:
            for level,distance in [('Close',1),('World',3),('Distant',8)]:
                size=page.evaluate('args=>window.select(...args)',[family,level])
                for mode in ['Side','Orbit']:
                    for scale in [100,65]:
                        key=f'{family}-{level}-{mode}-{scale}'
                        data=page.evaluate('args=>window.capture(...args)',
                            [mode,scale,distance,mode=='Side' and family in ('Puffin','Kingfisher')])
                        data['bytes']=size
                        png=base64.b64decode(data.pop('png').split(',')[1])
                        prior=out/(key+'-original.png')
                        (prior if old else out/(key+'.png')).write_bytes(png)
                        if old:
                            results[key]={'before':data}
                        else:
                            assert data['eye']==results[key]['before']['eye']
                            assert data['calls']==results[key]['before']['calls']
                            data.update(page.evaluate('before=>window.compare(before)','data:image/png;base64,'+base64.b64encode(prior.read_bytes()).decode()))
                            assert data['iou']>=.98, (key,data)
                            if family in ('Puffin','Kingfisher'):
                                assert data['orange']>=.85*data['original']>0, (key,data)
                            results[key]['after']=data
                            print(key,data['triangles'],size,round(data['iou'],5),data['orange'],data['original'])
    assert not errors,errors
    (out/'measurements.json').write_text(json.dumps(dict(browser=browser.version,renderer=renderer,cases=results),indent=2)+'\n')
    browser.close()
