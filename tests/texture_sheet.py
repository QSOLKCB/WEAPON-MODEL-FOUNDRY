"""Match Kestrel exports under the three studio rigs using 3DLab's Three loader."""
from pathlib import Path
import json
import os
import shutil
import sys
from playwright.sync_api import sync_playwright
from offline_loader import with_loader

folder = Path('build/textures')
folder.mkdir(exist_ok=True, parents=True)
args = (['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl'] if os.getenv('WMF_GPU')
        else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
html = with_loader(Path('index.html').read_text(), Path(sys.argv[1]))
hook = Path('tests/review.js').read_text()+"""
window.review.loadPaint=async json=>{
  restoreDesign(readPreset(json),'Load');
  const bytes=pack();
  let raw='';
  for(let i=0;i<bytes.length;i+=32768)raw+=String.fromCharCode(...bytes.subarray(i,i+32768));
  await review.reopen(btoa(raw));
  return bytes.length;
};"""
probe = folder.parent/'texture-sheet.html'
probe.write_text(html.replace('\n</script>', '\n'+hook+'\n</script>'))
original = Path('docs/r003/Vector.wmf.json').read_text()
painted = Path('docs/r004/Vector.wmf.json').read_text()
clean = json.loads(painted)
clean['wear'] = clean['texture']['chips'] = 0
clean['texture']['strokes'] = [s for s in clean['texture']['strokes'] if s[0] != 'Strip']
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=args)
    page = browser.new_page(offline=True,viewport=dict(width=1600,height=1080))
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    page.goto(probe.resolve().as_uri())
    page.wait_for_function('!!window.review')
    print(page.evaluate('review.renderer'))
    frames = {}
    for case, preset in [('Kintsugi',original),('Clean',json.dumps(clean)),('Slipstream',painted)]:
        size = page.evaluate('json=>review.loadPaint(json)',preset)
        page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
        for light in ['Neutral','Warm','Cool']:
            view = page.evaluate("light=>review.view('Side',100,light)",light)
            assert view['mean'] < .05
            print(case,light,size,view['mean'],view['max'])
            frames[case+light] = view['imported']
    assert not errors,errors
    sheet = browser.new_page(offline=True,viewport=dict(width=1600,height=996))
    sheet.set_content("""<style>
      *{box-sizing:border-box}body{margin:0;padding:34px 44px;background:#10171c;color:#f3f3e9;font:16px Arial}
      h1{margin:10px 0 24px;font-size:36px;letter-spacing:-1px}
      b,small{font:700 15px monospace;letter-spacing:1.8px;color:#ff9b69;text-transform:uppercase}
      small{float:right;color:#a8c5c9;font-weight:400}main{display:grid;grid-template-columns:1fr 1fr;gap:16px}
      article{background:radial-gradient(#49606b,#1c272e);border-radius:8px;overflow:hidden}
      h2{font-size:18px;margin:18px 0 0 22px}span{color:#aac3c9;font-weight:400}
      canvas{display:block;width:100%;height:auto}
      footer{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
      p{margin:24px 0 14px;font:16px monospace;color:#d0e0e6}
      </style><small>QSOL-IMC &nbsp; / &nbsp; WMF-R004</small><b>The Texture Foundry</b>
      <h1>Kestrel C9 &nbsp; <span> / &nbsp; Compact · Open · Sleeved · Vector</span></h1>
      <main></main>
      <p>REOPENED GLBs &nbsp; / &nbsp; Slipstream enamel under matched studio lighting</p><footer></footer>
      <p>Top detail &nbsp;·&nbsp; Clean &nbsp; &nbsp; / &nbsp; &nbsp; Bottom detail &nbsp;·&nbsp; Chips 57% &nbsp;·&nbsp; Trim wear 72% &nbsp;·&nbsp; Seed 905</p>""")
    sheet.evaluate("""async frames=>{
      async function panel(parent,title,names,crop){
        const card=document.createElement('article');
        document.querySelector(parent).append(card);
        const h=document.createElement('h2');h.textContent=title;card.append(h);
        for(const name of names){
          const img=new Image();img.src=frames[name];await img.decode();
          const c=document.createElement('canvas');c.width=crop[2];c.height=crop[3];
          c.getContext('2d').drawImage(img,...crop,0,0,c.width,c.height);
          card.append(c);
        }
      }
      await panel('main','01   /   Kintsugi',['KintsugiNeutral'],[0,160,1120,445]);
      await panel('main','02   /   Kintsugi + Slipstream',['SlipstreamNeutral'],[0,160,1120,445]);
      for(const light of ['Neutral','Warm','Cool']){
        await panel('footer',light,['Clean'+light,'Slipstream'+light],[187,222,535,178]);
      }
    }""",frames)
    sheet.screenshot(path=folder/'lighting.jpg',quality=95,full_page=True)
    browser.close()
