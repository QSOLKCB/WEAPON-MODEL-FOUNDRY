"""Compare archived WMF-R004 and current offline builds. Run after lighting_browser.py."""
import base64
from hashlib import sha256
import json
import os
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

out = Path('build/lighting' + ('-gpu' if os.getenv('WMF_GPU') else ''))
original = Path(sys.argv[1])
assert sha256(original.read_bytes()).hexdigest() == '75c3d7083171b95d18fc65614aff82ca7d8f63076c7bf4bee6be02dc2cf3ff94'
errors = []
# Use the same authoring camera and 2D copy for both versions. Hooks only
# run in disposable copies. There are no benchmark exports in the product.
common = """
window.still=async(source,rig)=>{
  restoreDesign(readPreset(source),'Review');
  $('lighting').value=rig;
  $('lighting').onchange();
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const c=document.createElement('canvas');
  c.width=1280;c.height=720;
  gl.setSize(c.width,c.height,false);
  gl.render(scene,camera('Orbit',16/9));
  gl.getContext().finish();
  c.getContext('2d').drawImage(gl.domElement,0,0);
  return c.toDataURL();
};
"""
measure = """
window.sample=()=>{
  const c=document.createElement('canvas');
  c.width=1280;c.height=720;
  const ctx=c.getContext('2d'),cam=camera('Orbit',16/9);
  const frame=()=>{
    renderPhoto(ctx,0,0,c.width,c.height,cam,root,'Orbit');
    gl.getContext().readPixels(0,0,1,1,gl.getContext().RGBA,gl.getContext().UNSIGNED_BYTE,pixel);
  };
  const pixel=new Uint8Array(4), results={}, memory=[];
  for(let i=0;i<6;i++){
    for(const rig of ['Neutral','Loft','Ember','Polar']){
      $('lighting').value=rig;
      $('lighting').onchange();
      frame();
      if(i===0){
        const times=[];
        for(let j=0;j<30;j++){
          const start=performance.now();
          frame();
          times.push(performance.now()-start);
        }
        times.sort((x,y)=>x-y);
        results[rig]={median:(times[14]+times[15])/2,p95:times[28],worst:times[29],calls:gl.info.render.calls};
      }
      if(i===0)results[rig].png=c.toDataURL();
      else if(c.toDataURL()!==results[rig].png)throw Error('Changed pixels in '+rig+' cycle '+i);
    }
    memory.push([gl.info.memory.geometries,gl.info.memory.textures,gl.info.programs.length]);
  }
  for(const row of Object.values(results))delete row.png;
  return {results,memory};
};
"""
with sync_playwright() as p:
    args = (['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl'] if os.getenv('WMF_GPU')
            else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    browser = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'), args=args)
    tab = browser.new_page(offline=True, viewport={'width':1600,'height':1000})
    tab.on('pageerror', lambda e:errors.append(str(e)))
    tab.on('request', lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    before = {}
    for version, source in enumerate([original, Path('index.html')]):
        path = out/'review.html'
        path.write_text(source.read_text().replace('\n</script>', common + (measure if version else '') + '\n</script>'))
        tab.goto(path.resolve().as_uri())
        tab.wait_for_function('!!window.still')
        for design in ['Tern','Vector']:
            preset = Path('docs/r004/'+design+'.wmf.json').read_text()
            for rig in ['Original','Neutral','Warm','Cool']:
                data = tab.evaluate('args=>still(...args)', [preset,rig])
                image = base64.b64decode(data.split(',')[1])
                key = design+'-'+rig
                (out/(key+'-'+str(version)+'.png')).write_bytes(image)
                if version:
                    assert before[key] == sha256(image).hexdigest(), key
                else:
                    before[key] = sha256(image).hexdigest()
                    if key == 'Vector-Neutral':
                        assert image == (out/'Neutral.png').read_bytes()
        if version:
            report = tab.evaluate('sample()')
            report.update(baseline=before, browser=browser.version)
            print(report['results'],report['memory'])
            assert all(x == report['memory'][0] for x in report['memory'])
            (out/'review.json').write_text(json.dumps(report, indent=2)+'\n')
    assert not errors, errors
    print('Eight legacy captures matched. Six rig cycles stable.')
    browser.close()
