"""Lay out captured canvas PNGs in a local HTML contact sheet and photograph it offline."""
import json
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

before, after, out = map(Path,sys.argv[1:])
out.mkdir(exist_ok=True,parents=True)
old, new = [json.loads((folder/'metrics.json').read_text()) for folder in (before,after)]
for finish,c in old['cases'].items():
    for key,view in c['views'].items():
        other = new['cases'][finish]['views'][key]
        for field in ['w','h','eye','rotation','fov','lights','exposure','environment']:
            assert view[field]==other[field],(key,field)
style = """
*{box-sizing:border-box}
body{margin:0;background:#121a1f;color:#f4f4ed;font:18px Arial,sans-serif;padding:44px 48px 36px}
header,footer,.labels{display:flex;align-items:center;justify-content:space-between}
header,footer,p,.labels{font:600 18px monospace;text-transform:uppercase;letter-spacing:1.6px;color:#becdd4}
header span,p span{color:#ff875c}
i{display:inline-block;background:repeating-linear-gradient(90deg,#ff7849 0 9px,transparent 9px 15px);width:42px;height:19px;transform:skew(-20deg);margin-right:16px}
h1{font-size:53px;letter-spacing:-2px;margin:17px 0 24px}
.labels,.grid{display:grid;gap:6px;grid-template-columns:repeat(var(--cols),1fr)}
.labels{margin-bottom:14px}.labels div{border-top:2px solid #475861;padding-top:16px}
.labels div:nth-child(even){color:#ff996f}
figure{position:relative;margin:0;overflow:hidden;background:radial-gradient(ellipse at 48% 43%,#52636c,#2b383e 66%,#253137)}
img{width:100%;display:block}
p{position:absolute;left:18px;top:16px;margin:0;color:white;font-size:16px;letter-spacing:1px}
.hip img{width:160%;margin:-40% 0 0 -46%}
.ads img{width:154%;margin:-14% 0 -18% -27%}
footer{margin-top:27px;font-size:15px}
"""
def sheet(name,title,labels,rows,caption,width):
    body = f'<style>{style}</style><body style="--cols:{len(labels)}"><header><span><i></i>Weapon Model Foundry</span>WMF–R001　/　Kestrel C9</header><h1>{title}</h1><div class="labels">'
    body += ''.join(f'<div>{label}</div>' for label in labels)+'</div><div class="grid">'
    for row in rows:
        for folder,filename,tag,crop in row:
            url = (folder/(filename+'.png')).resolve().as_uri()
            body += f'<figure class="{crop}"><img src="{url}"><p>{tag}</p></figure>'
    body += f'</div><footer><div>Field　/　Reflex　/　Short</div>{caption}</footer>'
    html = (Path('build')/(name+'.html')).resolve()
    html.write_text(body)
    page.set_viewport_size(dict(width=width,height=900))
    page.goto(html.as_uri())
    assert page.evaluate('Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)')
    page.screenshot(path=out/(name+'.jpg'),quality=94,full_page=True)

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'))
    page=browser.new_page(offline=True)
    rows=[]
    for finish,mode,scale in [('Dune','Orbit',100),('Kintsugi','Hip',65),('Dune','ADS',100),('Kintsugi','Side',100)]:
        rows.append([(folder,f'{finish}-Original-{mode}-{scale}-live',f'{mode}　/　{finish}　·　{scale}%',mode.lower()) for folder in (before,after)])
    sheet('comparison','The Surface Refinery',['Before　/　WMF–003A','After　/　WMF–R001'],rows,
          'Original lighting　·　Hip and ADS shown as matched crops',1664)
    rows=[]
    for finish in ['Dune','Kintsugi']:
        for wear,tag in [('', 'Clean'),('-worn','Wear 80%')]:
            rows.append([(after,f'{finish}{wear}-{light}-Orbit-100-live',finish+'　/　'+tag,'') for light in ['Neutral','Warm','Cool']])
    sheet('lighting','Light and edge wear',['Neutral studio','Warm industrial','Cool industrial'],rows,
          'Orbit　·　100%　·　Seed 41　·　Reflections off',1944)
    for scale in [100,65]:
        rows=[]
        for mode in ['Orbit','Side','Hip','ADS','Spin']:
            rows.append([(folder,f'{finish}-Original-{mode}-{scale}-live',mode,'') for finish in ['Dune','Kintsugi'] for folder in (before,after)])
        sheet('views'+str(scale),f'Five views at {scale}%',['Dune　/　Before','Dune　/　After','Kintsugi　/　Before','Kintsugi　/　After'],
              rows,'Original lighting　·　Spin fixed at 0.76 rad',2496)
    rows=[]
    for finish in ['Dune','Kintsugi']:
        for view,crop in [('Original-Hip-100','hip'),('Neutral-Orbit-100','')]:
            rows.append([(after,f'{finish}-{view}-{kind}',finish+'　/　'+view.split('-')[0],crop) for kind in ('live','imported')])
    sheet('reopen','Offline GLB round trip',['Workshop','Three.js GLTFLoader'],rows,'100%　·　Clean　·　Hip and Orbit',1664)
    browser.close()
