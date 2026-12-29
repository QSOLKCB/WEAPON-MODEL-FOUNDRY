"""Optional review sheets and silent WebGL motion proof. Run after presentation_review.py."""
import base64
import os
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright

out=Path('build/presentation'+('-gpu' if os.getenv('WMF_GPU') else '')).resolve()
frames=out/'frames'
frames.mkdir(exist_ok=True)
with sync_playwright() as pw:
    args=(['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl'] if os.getenv('WMF_GPU')
          else ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    browser=pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=args)
    page=browser.new_page(offline=True,viewport=dict(width=1600,height=780))
    style="""<!doctype html><meta charset="utf-8"><style>
    *{box-sizing:border-box}body{margin:0;background:#10171c;color:#f3f3e9;padding:36px 42px 30px;font:16px Arial}
    b,small,footer{font:700 15px monospace;letter-spacing:2px;color:#ff9568;text-transform:uppercase}
    i{display:inline-block;width:28px;height:16px;margin-right:12px;transform:skew(-18deg);vertical-align:-2px;
      background:repeating-linear-gradient(90deg,#ff7844 0 6px,transparent 6px 11px)}
    small,span{float:right;font-weight:400;color:#a9bcc8}
    h1{font-size:39px;letter-spacing:-1px;margin:14px 0 26px}
    h1 span{font-size:22px;letter-spacing:0;margin-top:15px}
    main{display:grid;grid-template-columns:1fr 1fr;gap:18px}
    article{border-radius:8px;overflow:hidden;background:radial-gradient(ellipse at 48% 43%,#52636c,#263136 54%,#141b20 90%)}
    img{display:block;width:100%}h2{background:#1b252b;margin:0;padding:15px 18px;font-size:21px}
    h2 b{margin-right:15px;font-size:16px}h2 span{font:15px monospace;line-height:24px}
    footer{margin-top:22px;font-size:14px;color:#b9cbd6}
    .wide{grid-template-columns:1fr 1fr 2.36fr}.wide article:last-child{display:flex;flex-direction:column;gap:18px;background:none}
    .wide img{border-radius:6px 6px 0 0}.wide h2{font-size:18px}
    </style><small>QSOL-IMC &nbsp; / &nbsp; WMF-R007</small><b><i></i>The Presentation Engine</b>"""

    def sheet(name,body):
        html=out/'sheet.html'
        html.write_text(style+body)
        page.goto(html.as_uri())
        page.evaluate('Promise.all([...document.images].map(i=>i.decode()))')
        page.screenshot(path=out/(name+'.jpg'),quality=96,full_page=True)

    body='<h1><span>1280 × 720 &nbsp; / &nbsp; Neutral</span>First-person framing</h1><main>'
    for n,(key,title,note) in enumerate([
        ('Hip','Hip','Kestrel C9 · Dune · 58°'),('Blend','Mid-transition','Kestrel C9 · 50% travel'),
        ('ADS','ADS','Kestrel C9 · Reflex · 40°'),('Pier','Consumer framing','Tern P4 · Halo / Stub · 64°')],1):
        body+=f'<article><img src="{key}.png"><h2><span>{note}</span><b>0{n}</b>{title}</h2></article>'
    sheet('framing',body+'</main><footer>Quay 07 &nbsp; / &nbsp; World lens 68°<span>Close-up &nbsp; · &nbsp; 100% scale</span></footer>')
    sheet('aspects',"""<h1><span>Kestrel C9 &nbsp; / &nbsp; Field · Reflex · Short</span>Protecting the sight frame</h1>
    <main class="wide"><article><img src="original-Hip-390.png"><h2>Original · 103.1°</h2></article>
    <article><img src="current-Hip-390.png"><h2>Preview · 108.1°</h2></article>
    <article><div><img src="Wide100.png"><h2><span>3440 × 1440</span>ADS · 100%</h2></div>
    <div><img src="Wide65.png"><h2><span>2236 × 936</span>ADS · 65%</h2></div></article></main>
    <footer>Hip &nbsp; / &nbsp; 390 × 844 &nbsp; / &nbsp; 100%<span>Matched eyes &nbsp; · &nbsp; Vertical FOV</span></footer>""")

    page.goto(Path('index.html').resolve().as_uri())
    page.click('#gameOpen')
    page.fill('#duration','400')
    for i in range(100):
        # One full four-second loop. Sample the actual blend and phase controls.
        pos=min(1,max(0,min((i-18)/10,(69-i)/10)))
        data=page.evaluate("""async ([i,t])=>{
          for(const [id,v] of [['travel',t*1000],['phase',i*10]]){
            const el=document.getElementById(id);
            el.value=v;el.dispatchEvent(new Event('input'));
          }
          await new Promise(r=>requestAnimationFrame(r));
          const board=document.createElement('canvas');
          board.width=704;board.height=440;
          const c=board.getContext('2d');
          c.fillStyle='#121a20';c.fillRect(0,0,704,440);
          c.imageSmoothingQuality='high';
          c.drawImage(document.querySelector('#stage'),0,40,704,396);
          c.font='bold 14px monospace';c.fillStyle='#ff965c';
          c.fillText('KESTREL C9   /   QUAY 07',18,25);
          c.fillRect(0,436,704*t,4);
          c.textAlign='right';c.fillStyle='#c0d6d8';
          c.fillText(t===0?'HIP   /   SWAY':t===1?'ADS   /   REFLEX':'TRAVEL   /   '+Math.round(t*100)+'%',686,25);
          return board.toDataURL();
        }""",[i,pos])
        (frames/f'{i:03}.png').write_bytes(base64.b64decode(data.split(',')[1]))
    browser.close()
subprocess.run(['ffmpeg','-v','error','-y','-framerate','25','-i',str(frames/'%03d.png'),
                '-filter_complex','split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=4',
                '-loop','0',str(out/'transition.gif')],check=True)
