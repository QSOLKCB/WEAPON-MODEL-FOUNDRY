"""Lay out the recorded WMF-R002 frames after motion_browser.py with 3DLab."""
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

folder = Path('build/animation').resolve()
dest = Path(sys.argv[1] if len(sys.argv)>1 else 'build/animation/sheets')
dest.mkdir(exist_ok=True,parents=True)
style = """
*{box-sizing:border-box}
body{margin:0;background:#11181c;color:#fbf8ee;padding:40px 48px;font:17px Arial,sans-serif}
header,footer,article{display:flex;align-items:center;justify-content:space-between}
header,footer,article,.labels{font:600 17px monospace;letter-spacing:1.5px;text-transform:uppercase}
header,span{color:#ff865b}
i{display:inline-block;background:repeating-linear-gradient(90deg,#ff7849 0 9px,transparent 9px 15px);width:42px;height:19px;transform:skew(-20deg);margin-right:16px}
h1{font-size:52px;letter-spacing:-2px;margin:16px 0 21px}
article{margin:21px 0 9px;font-size:16px}
.grid,.labels{display:grid;gap:6px;grid-template-columns:repeat(var(--cols),1fr)}
.labels div{border-top:2px solid #41535b;padding-top:15px;color:#cbd9de}
.labels div:nth-child(2){color:#ff9161}
figure{position:relative;margin:0;overflow:hidden;background:radial-gradient(ellipse at 48% 43%,#53656f,#233036)}
img{display:block;width:100%}
.orbit img{width:120%;margin:-6% 0 -5% -10%}
.lab img{width:164%;margin:-23% 0 -30% -12%}
p{position:absolute;top:12px;left:13px;font:14px monospace;margin:0;color:#d2e5ec}
footer{margin-top:22px;font-size:14px;color:#b5c5cc}
"""


def sheet(name,title,labels,rows,width):
    html = f'''<!doctype html><meta charset="utf-8"><style>{style}</style>
    <body style="--cols:{len(labels)}"><header><div><i></i>Weapon Model Foundry</div>WMF–R002　/　The Animator</header>
    <h1>{title}</h1><div class="labels">'''
    html += ''.join(f'<div>{text}</div>' for text in labels)+'</div>'
    for left,right,style_name,files in rows:
        html += f'<article>{left}<span>{right}</span></article><div class="grid">'
        for filename,caption in files:
            html += f'<figure class="{style_name}"><img src="{filename}"><p>{caption}</p></figure>'
        html += '</div>'
    html += '<footer><div>Tern P4　/　Halo　/　Sweep　/　Porcelain</div>QSOL-IMC　·　Rigid animation</footer>'
    path=folder/(name+'.html')
    path.write_text(html)
    page.set_viewport_size(dict(width=width,height=720))
    page.goto(path.as_uri())
    assert page.evaluate('Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)')
    page.screenshot(path=dest/(name+'.jpg'),quality=94,full_page=True)


with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'))
    page=browser.new_page(offline=True)
    frames=(0,50,100)
    rows=[]
    for view,who,caption in [('Orbit','live','Workshop'),('Orbit','reopened','GLB · Three.js'),
                             ('Hip','live','Workshop · Hip'),('ADS','live','Workshop · ADS')]:
        rows.append((caption,'Neutral studio',view.lower(),[(f'Inspect-{view}-{t}-{who}.png','') for t in frames]))
    rows.append(('GLB · 3D Lab','Independent camera and lighting','lab',[(f'lab-Inspect-{t}.jpg','') for t in frames]))
    sheet('inspect','Inspect　/　The same pose after export',
          ['01　·　Rest　/　0.00 s','02　·　Turn　/　1.60 s','03　·　Return　/　3.20 s'],rows,1632)
    rows=[]
    for name,duration in [('Inspect',3.2),('Idle',4),('Equip',.8),('Reload',2)]:
        files=[(f'{name}-Orbit-{t}-live.png',f'{duration*t/100:.2f} s') for t in (0,25,50,75,100)]
        rows.append((name,f'{duration:.2f} s','orbit',files))
    sheet('clips','Tern P4　/　Four presentation clips',['Start','25%','50%','75%','End'],rows,1920)
    shutil.copyfile(folder/'workshop.jpg',dest/'workshop.jpg')
    browser.close()
