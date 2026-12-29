"""Optional silent motion proof from the shipped WebGL canvas. Requires ffmpeg."""
import base64
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright

out=Path('build/animation/frames')
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),
                              args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport=dict(width=1280,height=672),offline=True)
    page.goto(Path('index.html').resolve().as_uri())
    page.click('#families [data-id=Tern]')
    for frame in range(64):
        data=page.evaluate("""async frame=>{
          const timeline=document.querySelector('#timeline');
          timeline.value=frame/20;
          timeline.dispatchEvent(new Event('input'));
          await new Promise(done=>requestAnimationFrame(done));
          const stage=document.querySelector('#stage');
          const canvas=document.createElement('canvas');
          canvas.width=560;canvas.height=368;
          const c=canvas.getContext('2d');
          c.fillStyle='#182126';
          c.fillRect(0,0,560,368);
          const bg=c.createRadialGradient(280,202,24,280,202,330);
          bg.addColorStop(0,'#4d5e66');bg.addColorStop(1,'#222d33');
          c.fillStyle=bg;c.fillRect(0,40,560,324);
          c.imageSmoothingQuality='high';
          c.drawImage(stage,0,40,560,560*stage.height/stage.width);
          c.fillStyle='#ff8559';c.fillRect(0,364,560*(frame+1)/64,4);
          c.font='bold 14px monospace';c.fillText('TERN P4   /   INSPECT',17,25);
          c.fillStyle='#d2dfe5';c.fillText('HALO  +  SWEEP      '+(frame/20).toFixed(2)+' s',321,25);
          return canvas.toDataURL();
        }""",frame)
        (out/f'{frame:02}.png').write_bytes(base64.b64decode(data.split(',')[1]))
    browser.close()
subprocess.run(['ffmpeg','-v','error','-y','-framerate','20','-i',str(out/'%02d.png'),
                '-filter_complex','split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=4',
                '-loop','0',str(out.parent/'inspect.gif')],check=True)
