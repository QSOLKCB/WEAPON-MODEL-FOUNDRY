"""Optional archived renders and camera JSON + GLB playback via Three GLTFLoader.
Run after presentation_browser.py. Arguments are WMF-R006 HTML and the local 3DLab path.
"""
import base64
import hashlib
import json
import os
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright
from offline_loader import with_loader

archive,lab=map(Path,sys.argv[1:])
assert hashlib.sha256(archive.read_bytes()).hexdigest()=='e5de06bb81d8b6b90f9a7abd1cf18eb80db527fb1e43fe8af63a5299ac20a5cc'
out=Path('build/presentation'+('-gpu' if os.getenv('WMF_GPU') else ''))
camera_source=base64.b64encode(Path('presentation.js').read_bytes()).decode()
hook="""
const gpu=gl.getContext();
window.hardware=gpu.getParameter(gpu.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
const renderPixelData=(cam,w,h,target=null)=>{
  if(gl.domElement.width!==w||gl.domElement.height!==h)gl.setSize(w,h,false);
  gl.setRenderTarget(target);
  key.shadow.needsUpdate=true;
  gl.render(scene,cam);gpu.finish();
  const data=new Uint8Array(w*h*4);
  if(target){
    gl.setRenderTarget(null);
    gl.readRenderTargetPixels(target,0,0,w,h,data);
  }else gpu.readPixels(0,0,w,h,gpu.RGBA,gpu.UNSIGNED_BYTE,data);
  if(gpu.getError())throw Error('GL error');
  return data;
};
window.proof=({mode,w,h,portrait,original})=>{
  const current=original?camera(mode,w/h):viewCamera(viewFrame(),
    {...defaultView(),size:portrait?'Portrait':'HD',travel:Number(mode==='ADS')});
  renderPixelData(current,w,h);
  return {fov:current.fov,eye:current.position.toArray(),png:gl.domElement.toDataURL()};
};
window.exchange=async({file,bytes,shot})=>{
  if(shot)restoreShot(checkShot(shot));
  else{
    choose('Kestrel');resetView();
    state.modes=file.travel?'ADS':'Hip';
    openPreview({...defaultView(),travel:file.travel});sync();
  }
  if(file.asset!==filename())throw Error('Wrong asset');
  const {GLTFLoader}=await import('loader');
  const asset=await new GLTFLoader().parseAsync(Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)).buffer,'');
  asset.scene.traverse(m=>{if(m.isMesh)m.receiveShadow=m.castShadow=true;});
  const {applyViewCamera}=await import('data:text/javascript;base64,CAMERA_MODULE');
  const [w,h]=file.viewport.map(n=>Math.round(n*file.scale));
  const cam=applyViewCamera(new T.PerspectiveCamera(),file.rig,
    file.viewport[0]/file.viewport[1],file.travel,file.phase);
  // Read the two passes from a private target. This removes browser
  // compositing and automatic front-buffer resolution from the import test.
  const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace});
  const measure=()=>{
    const live=renderPixelData(viewCamera(viewFrame(),presentation),w,h,target);
    scene.remove(root);scene.add(asset.scene);
    const reopened=renderPixelData(cam,w,h,target);
    scene.remove(asset.scene);scene.add(root);
    let sum=0,max=0;
    for(let i=0;i<live.length;i++){
      const d=Math.abs(live[i]-reopened[i]);
      sum+=d;max=Math.max(max,d);
    }
    return {mean:sum/live.length,max};
  };
  // Report the first draw separately. Do not pick the best of several samples.
  cancelAnimationFrame(token);
  const cold=measure();
  await new Promise(resolve=>requestAnimationFrame(resolve));
  const warm=measure();
  target.dispose();
  return {w,h,cold,warm,drawnTriangles:gl.info.render.triangles};
};
""".replace('CAMERA_MODULE',camera_source)
report={}
with sync_playwright() as pw:
    args=(['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl'] if os.getenv('WMF_GPU')
          else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    browser=pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=args)
    errors=[]
    page=browser.new_page(offline=True,viewport=dict(width=1280,height=720))
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    for label,src in [('original',archive),('current',Path('index.html'))]:
        path=out/'review.html'
        path.write_text(with_loader(src.read_text(),lab).replace('\n</script>',hook+'\n</script>'))
        page.goto(path.resolve().as_uri())
        page.wait_for_function('!!window.proof')
        report.update(browser=browser.version,renderer=page.evaluate('window.hardware'))
        for mode in ['Hip','ADS']:
            for w,h in [(1280,720),(832,468),(390,844)]:
                name=f'{mode}-{w}'
                data=page.evaluate('opts=>proof(opts)',dict(mode=mode,w=w,h=h,portrait=w==390,original=label=='original'))
                png=base64.b64decode(data.pop('png').split(',')[1])
                (out/f'{label}-{name}.png').write_bytes(png)
                data['sha256']=hashlib.sha256(png).hexdigest()
                report[label+'-'+name]=data
                if label=='current':
                    old=report['original-'+name]
                    assert data['eye']==old['eye']
                    if w!=390 or mode=='ADS':
                        assert data==old,(mode,w,old,data)
    print(report['browser'],report['renderer'],'matched endpoints and render scales')
    for label in ['Hip','ADS','Pier','Vector']:
        page.reload()
        page.wait_for_function('!!window.exchange')
        path=out/(label+'.studio.json')
        params=dict(file=json.loads((out/(label+'.camera.json')).read_text()),
                    bytes=base64.b64encode((out/(('Kestrel' if label in ('Hip','ADS') else label)+'.glb')).read_bytes()).decode(),
                    shot=json.loads(path.read_text()) if path.exists() else None)
        data=page.evaluate('opts=>exchange(opts)',params)
        print(label,data)
        assert max(data[k]['mean'] for k in ('cold','warm'))<.05
        report[label]=data
    assert not errors,errors
    (out/'metrics.json').write_text(json.dumps(report,indent=2)+'\n')
    browser.close()
