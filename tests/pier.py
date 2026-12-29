"""Optional static consumer probe. Pass a built RailShooterLab HTML file."""
import base64
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

out = Path('build/animation')
out.mkdir(exist_ok=True, parents=True)
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'))
    page = browser.new_page(offline=True, viewport=dict(width=1280,height=720))
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    # Hold the initial frame. Mirror the consumer's existing bitmap draw onto a
    # transparent canvas with the same transform and clipping rectangle.
    page.add_init_script("""
      let next;
      window.requestAnimationFrame=f=>{next=f;return 1};
      window.step=()=>next(1);
      const draw=CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
        if(this.canvas.width===1280&&this.canvas.height===720&&image.width===660&&image.height===760){
          const copy=document.createElement('canvas');
          copy.width=1280;copy.height=720;
          const ctx=copy.getContext('2d');
          ctx.setTransform(this.getTransform());
          draw.call(ctx,image,...args);
          window.weaponLayer=copy;
        }
        return draw.call(this,image,...args);
      };
    """)
    page.goto(Path(sys.argv[1]).resolve().as_uri())
    page.locator('#pier .start').evaluate('button=>button.click()')
    page.evaluate('step()')
    assert page.is_visible('#armBtn')
    for name,expression in [('pier',"document.querySelector('canvas')"),('layer','weaponLayer')]:
        data=page.evaluate(expression+'.toDataURL()')
        (out/(name+'.png')).write_bytes(base64.b64decode(data.split(',')[1]))
    metrics=page.evaluate("""()=>{
      const data=weaponLayer.getContext('2d').getImageData(0,0,1280,720).data;
      let left=1280,right=0,top=720,bottom=0,pixels=0;
      for(let y=0;y<720;y++)for(let x=0;x<1280;x++){
        if(data[4*(1280*y+x)+3]<128)continue;
        left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
        pixels++;
      }
      return {left,top,width:right-left+1,height:bottom-top+1,pixels};
    }""")
    print('Pier Zero 1280 × 720',metrics)
    assert metrics['pixels']>0 and not errors,errors
    browser.close()
