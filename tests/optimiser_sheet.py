"""Arrange the actual offline renders from optimiser_review.py on matching backgrounds."""
import json
import os
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

folder = Path('build/optimiser' + ('-gpu' if os.getenv('WMF_GPU') else '-sw')).resolve()
cases = json.loads((folder/'measurements.json').read_text())['cases']
levels = [('Close', 'Close-up', 1), ('World', 'World', 3), ('Distant', 'Distant', 8)]
style = """<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}
body{margin:0;background:#10171c;color:#f3f3e9;padding:36px 42px 30px;font:16px Arial}
b,small,footer,h3{font:700 15px monospace;letter-spacing:2px;color:#ff9568;text-transform:uppercase}
i{display:inline-block;width:28px;height:16px;margin-right:12px;transform:skew(-18deg);vertical-align:-2px;
  background:repeating-linear-gradient(90deg,#ff7844 0 6px,transparent 6px 11px)}
small,span{float:right;font-weight:400;color:#a9bcc8}
h1{font-size:39px;letter-spacing:-1px;margin:14px 0 24px}
h1 span{font-size:22px;letter-spacing:0;margin-top:15px}
section{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
article{height:280px;position:relative;overflow:hidden;border-radius:6px;
  background:radial-gradient(ellipse at 48% 41%,#52636c,#263136 60%,#141b20 100%)}
img{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);max-width:none}
h2{margin:18px 0 10px;font-size:21px}h2 span{font:16px monospace;line-height:26px}
h2 b{margin-left:12px}h3{margin:0;padding:10px 16px;background:#1d292e;letter-spacing:1px}
h3:first-child,h3:nth-child(3){color:#adbdc5}
footer{margin-top:22px;font-size:14px;color:#b9cbd6}
.native{grid-template-columns:repeat(2,1fr);gap:14px}.native article{height:552px}
.native.World article{height:244px}.native.Distant article{height:156px}
.native article img{top:calc(50% + 14px)}
.native div{display:flex;align-items:center;justify-content:center;width:50%;height:100%;position:absolute}
.native div+div{right:0;border-left:1px solid #718086}
.native h3{position:absolute;top:0;z-index:1;width:100%;text-align:center;background:transparent}
</style><small>QSOL-IMC &nbsp; / &nbsp; WMF-R006</small><b><i></i>The Optimiser</b>"""


def capture(name, html):
    path = folder/'sheet.html'
    path.write_text(style+html)
    page.goto(path.as_uri())
    page.evaluate('Promise.all([...document.images].map(i=>i.decode()))')
    page.screenshot(path=folder/(name+'.jpg'),quality=96,full_page=True)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'))
    page = browser.new_page(offline=True,viewport=dict(width=1600,height=800))
    for family, title in [('Puffin','Puffin P6 · Lantern / Bail'), ('Kingfisher','Kingfisher K7 · Vault / Stirrup')]:
        html = f'<h1><span>Porcelain &nbsp; / &nbsp; Neutral &nbsp; / &nbsp; Orbit</span>{title}</h1><section>'
        for scale in [100,65]:
            html += f'<h3>Original &nbsp; · &nbsp; {scale}%</h3><h3>Optimiser &nbsp; · &nbsp; {scale}%</h3>'
        html += '</section>'
        side = f'<h1><span>Porcelain &nbsp; / &nbsp; Neutral &nbsp; / &nbsp; Side</span>{title}</h1>'
        for level, label, distance in levels:
            pair = cases[f'{family}-{level}-Orbit-100']
            info = pair['after']
            saving = 1-info['triangles']/pair['before']['triangles']
            row = (f'<h2><span>{info["triangles"]:,} triangles &nbsp; / &nbsp; {saving:.0%} saved'
                   f' &nbsp; / &nbsp; {info["bytes"]:,} B GLB</span>{label}<b>{distance}× distance</b></h2>')
            html += row+'<section>'
            side += row+f'<section class="native {level}">'
            for scale in [100,65]:
                side += '<article>'
                for suffix, name in [('-original','Original'),('','Optimiser')]:
                    key = f'{family}-{level}-Orbit-{scale}{suffix}.png'
                    html += f'<article><img src="{key}" style="width:{distance*174}%"></article>'
                    side += (f'<div><h3>{name} · {scale}%</h3><img src="{key.replace("Orbit","Side")}"></div>'
                             if distance>1 else '')
                if distance==1:
                    # Close-up fills the frame. Its geometry is the archived master.
                    assert pair['before']['bytes']==info['bytes']
                    side += f'<h3>Close-up · {scale}%</h3><img src="{key.replace("Orbit","Side")}">'
                side += '</article>'
            html += '</section>'
            side += '</section>'
        capture(family,html+'<footer>Matched crops enlarged for inspection'
                '<span>100% &nbsp; 1280 × 720 &nbsp; / &nbsp; 65% &nbsp; 832 × 468</span></footer>')
        capture(family+'-pixels',side+'<footer>Native pixels &nbsp; / &nbsp; View at actual size'
                '<span>Close-up uses original geometry</span></footer>')
    browser.close()
