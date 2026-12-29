"""Package and test the standalone owner review sheet without saving a decision."""
import json
import sys
import shutil
from playwright.sync_api import sync_playwright
from candidate import pinned, digest, out, root

if not __debug__ or sys.argv[1:] not in ([], ['--gpu']):
    sys.exit('Run python qualification/sheet.py [--gpu] with assertions enabled')
folder = out/'art-gpu' if sys.argv[1:]==['--gpu'] else out/'art'
data = json.loads((folder/'captures.json').read_text())
assert data['archive']==digest(pinned())
images = json.loads((folder/'images.json').read_text())
assert len(images)==96 and all(image.startswith('data:image/jpeg;base64,') for image in images.values())
html = (root/'qualification/review.html').read_text()
html = html.replace('/* CAPTURES */', json.dumps(data)).replace('/* IMAGES */', json.dumps(images))
target = folder/'review.html'
target.write_text(html)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'))
    page = browser.new_page(offline=True, viewport=dict(width=1440,height=900))
    errors = []
    page.on('pageerror', lambda error:errors.append(str(error)))
    page.on('request', lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    page.goto(target.as_uri())
    for tab in ['Catalogue','Kestrel comparison']:
        page.get_by_role('button',name=tab).click()
        for view in ['Orbit','Side','Hip','ADS']:
            page.get_by_role('button',name=view,exact=True).click()
            for scale in ['100%','65%']:
                page.get_by_role('button',name=scale).click()
                page.evaluate('''async width=>{
                  const images=[...document.querySelectorAll('img[data-frame]')];
                  await Promise.all(images.map(i=>i.decode()));
                  if(images.length!==13||images.some(i=>i.naturalWidth!==width))throw Error('Missing proof');
                }''',1280 if scale=='100%' else 832)
                if (tab,view,scale) in [('Catalogue','Orbit','100%'),('Kestrel comparison','Hip','65%'),
                                       ('Kestrel comparison','Side','100%')]:
                    page.screenshot(path=folder/(view+'.jpg'),full_page=True,quality=95)
    page.get_by_role('button',name='Catalogue').click()
    page.locator('#grid img').first.press('Enter')
    assert page.is_visible('dialog')
    page.keyboard.press('Escape')
    page.locator('summary').first.click()
    page.locator('select').first.select_option(label='Revise')
    page.locator('textarea').first.fill('Temporary test')
    page.set_viewport_size(dict(width=360,height=760))
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    with page.expect_download() as event:
        page.click('#save')
    review = json.loads(event.value.path().read_text())
    assert review['candidateSHA256']==data['archive'] and len(review['notes'])==9
    assert review['notes'][0]['notes']=='Temporary test' and review['notes'][0]['decision']=='Revise'
    assert all(item['decision']=='Unreviewed' for item in review['notes'][1:])
    page.reload()
    assert page.inner_text('#progress').startswith('0 / 9')
    assert not errors,errors
    print('Review sheet',target.stat().st_size,'bytes, all views, note export and reset passed')
    browser.close()
