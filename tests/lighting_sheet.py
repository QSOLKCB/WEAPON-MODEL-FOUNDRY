"""Lay out the captured PNGs in Chrome. Run after lighting_browser.py and lighting_review.py."""
import os
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

folder=Path('build/lighting' + ('-gpu' if os.getenv('WMF_GPU') else '')).resolve()
assert (folder/'Neutral.png').read_bytes()==(folder/'Vector-Neutral-0.png').read_bytes()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'))
    page=browser.new_page(offline=True,viewport=dict(width=1600,height=900))
    def sheet(name, heading, cards):
        path=folder/'sheet.html'
        page_html="""<!doctype html><meta charset="utf-8"><style>
        *{box-sizing:border-box}body{margin:0;background:#10171c;color:#f3f3e9;padding:36px 42px 30px;font:16px Arial}
        b,small,footer{font:700 15px monospace;letter-spacing:2px;color:#ff9568;text-transform:uppercase}
        i{display:inline-block;width:28px;height:16px;margin-right:12px;transform:skew(-18deg);vertical-align:-2px;
          background:repeating-linear-gradient(90deg,#ff7844 0 6px,transparent 6px 11px)}
        small,span{float:right;font-weight:400;color:#a9bcc8}
        h1{font-size:39px;letter-spacing:-1px;margin:14px 0 26px}h1 span{font-size:22px;letter-spacing:0;margin-top:15px}
        main{display:grid;grid-template-columns:1fr 1fr;gap:18px}
        article{border-radius:9px;overflow:hidden;background:radial-gradient(ellipse at 48% 43%,#52636c,#263136 54%,#141b20 90%)}
        img{display:block;width:100%}
        h2{background:#1b252b;margin:0;padding:16px 20px;font-size:21px}
        h2 b{margin-right:15px;font-size:16px}h2 span{font:15px monospace;line-height:24px}
        footer{margin-top:22px;font-size:14px;color:#b9cbd6}
        </style><small>QSOL-IMC &nbsp; / &nbsp; WMF-R005</small><b><i></i>The Lighting Studio</b>
        <h1><span>Kestrel C9 &nbsp; / &nbsp; Vector &nbsp; · &nbsp; Slipstream enamel</span>"""+heading+'</h1><main>'
        for i,(image,title,details) in enumerate(cards,1):
            page_html+=f'<article><img src="{image}.png"><h2><span>{details}</span><b>0{i}</b>{title}</h2></article>'
        path.write_text(page_html+"""</main><footer>Fixed orbit &nbsp; / &nbsp; 32° vertical FOV &nbsp; / &nbsp; 1280 × 720
            <span>Compact &nbsp; · &nbsp; Open &nbsp; · &nbsp; Sleeved &nbsp; · &nbsp; Kintsugi</span></footer>""")
        page.goto(path.as_uri())
        page.evaluate("Promise.all([...document.images].map(i=>i.decode()))")
        page.screenshot(path=folder/(name+'.jpg'),quality=96,full_page=True)

    sheet('lighting','One finish under four lights',[
        ('Vector-Neutral-0','Neutral','WMF-R004 reference'),
        ('Loft','Loft','Windows  /  Soft shadows'),
        ('Ember','Ember','Strips +42°  /  Soft shadows'),
        ('Polar','Polar','Strips −65°  /  Crisp shadows')])
    sheet('inspection','Reading the surface',[
        ('Base','Base colour','sRGB  /  Unlit'),
        ('Normals','Normals','View space'),
        ('Roughness','Roughness','Linear  /  Green channel × factor'),
        ('Metallic','Metallic','Linear  /  Blue channel × factor')])
    browser.close()
