"""Test the pinned candidate in a fresh offline profile. Pages is opt-in."""
import argparse
from io import BytesIO
import json
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from playwright.sync_api import sync_playwright
from candidate import digest, out, pinned


def require_gpu(renderer):
    value = renderer.lower()
    if not any(k in value for k in ['nvidia','intel','amd','radeon','apple']) or any(
            k in value for k in ['swiftshader','llvmpipe','software','softpipe']):
        raise ValueError('Expected a hardware renderer, got '+renderer)


pages = 'https://qsolkcb.github.io/WEAPON-MODEL-FOUNDRY/'
viewport = dict(width=1440, height=960)
probe = """const original=HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext=function(type,...args){
  const ctx=original.call(this,type,...args);
  if(type==='webgl2'&&ctx&&!window.observed)window.observed=ctx;
  return ctx;
};"""
measure = """async ()=>{
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
  const canvas=document.getElementById('stage'), w=canvas.width,h=canvas.height;
  const data=canvas.getContext('2d').getImageData(0,0,w,h).data;
  let visible=0;
  for(let i=3;i<data.length;i+=4)visible+=data[i]>=128;
  if(visible<1000||observed.getError())throw Error('Missing WebGL view');
  return {w,h,visible};
}"""


def workshop(page, folder, entries, dest, live):
    url = pages if live else (folder/'index.html').as_uri()
    response = page.goto(url)
    if live:
        page.context.set_offline(True)
    local = digest((folder/'index.html').read_bytes())
    if live:
        assert response.ok and digest(response.body()) == local, 'Deployed build differs from candidate'
    page.wait_for_function("document.querySelector('#status').textContent.includes('WebGL 2  /')")
    renderer = page.evaluate("""()=>{
      const ext=observed.getExtension('WEBGL_debug_renderer_info');
      return observed.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:observed.RENDERER);
    }""")
    report = dict(html=local, renderer=renderer, views={}, downloads={})
    print('Pages' if live else 'Disk', renderer, flush=True)
    for entry in entries:
        page.evaluate("document.querySelector('#notice').hidden=true")
        page.locator('#presetFile').set_input_files(folder/'catalogue'/entry['recipe']['path'])
        page.wait_for_selector('#notice')
        assert page.inner_text('#notice').startswith('Loaded'), page.inner_text('#notice')
        for scale in (100, 65):
            if page.get_attribute('#eco', 'aria-pressed') != str(scale == 65).lower():
                page.click('#eco')
            for mode in ('Hip', 'ADS'):
                page.click('#modes [data-id='+mode+']')
                key = entry['id']+'-'+mode+'-'+str(scale)
                view = page.evaluate(measure)
                assert page.get_attribute('#modes [aria-pressed=true]', 'data-id') == mode
                if scale == 65:
                    previous = report['views'][key[:-2]+'100']
                    assert all(abs(view[k]-.65*previous[k]) <= 1 for k in ('w', 'h'))
                report['views'][key] = view
                if entry['id']=='vector-paint':
                    page.screenshot(path=dest/(('pages-' if live else 'disk-')+key+'.jpg'), quality=92)
            for model in entry['levels'][0]['models']:
                with page.expect_download() as event:
                    page.click('#animate' if model['clips'] else '#save')
                raw = event.value.path().read_bytes()
                name = model['path']
                assert raw == (folder/'catalogue'/name).read_bytes() and digest(raw)==model['sha256'], name
                report['downloads'][name+'@'+str(scale)] = digest(raw)
                if not live:
                    target = dest/name
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_bytes(raw)
    assert len(report['downloads']) == 26 and len(report['views']) == 44
    return report


def exercise(browser, folder, result, dest, live):
    # Playwright WebKit's offline emulation rejects even file: navigation.
    # Block HTTP(S) before loading anything and still fail on any request.
    routed = not live and result['engine']=='webkit'
    context = browser.new_context(offline=not live and not routed, viewport=viewport, device_scale_factor=1)
    if routed:
        context.route('http**', lambda route: route.abort())
    page = context.new_page()
    page.set_default_timeout(25000)
    errors, requests = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:180]) if m.type == 'error' else None)
    page.on('request', lambda r: requests.append(r.url) if r.url.startswith('http') else None)
    page.add_init_script(probe)
    if live:
        # Only the public workshop may load. All exports run after going offline.
        page.route('**/*', lambda r: r.continue_() if r.request.url==pages else r.abort())
    entries = json.loads((folder/'catalogue/manifest.json').read_text())['items']
    report = workshop(page, folder, entries, dest, live)
    if live:
        assert report['downloads'] == result['disk']['downloads']
        report['url'] = pages
    else:
        page.goto((folder/'catalogue/index.html').as_uri())
        assert page.locator('img').count()==11
        assert page.evaluate('[...document.images].every(i=>i.naturalWidth===480)')
        for client in ['three','fpsjs','webgl2']:
            page.goto((folder/'examples'/(client+'.html')).as_uri())
            page.locator('#title').filter(has_text='Kestrel C9').wait_for()
            page.locator('#file').set_input_files(dest/entries[-2]['levels'][0]['models'][0]['path'])
            page.locator('#summary').filter(has_text='Close.glb').wait_for()
            assert page.is_hidden('#message')
            page.click('#release')
            page.locator('#title').filter(has_text='No model loaded').wait_for()
    assert requests == ([pages] if live else []) and not errors, (requests, errors)
    report['requests'] = requests
    report['network'] = 'blocked HTTP(S)' if routed else 'offline after navigation' if live else 'offline'
    result['pages' if live else 'disk'] = report
    context.close()


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--pages', action='store_true')
    p.add_argument('--headed', action='store_true')
    p.add_argument('--gpu', action='store_true', help='require Chrome hardware acceleration')
    p.add_argument('--engine', choices=['chrome','firefox','webkit'], default='chrome')
    args = p.parse_args()
    if args.gpu and args.engine!='chrome':
        p.error('--gpu is a Chrome option')
    if not __debug__:
        p.error('Enable Python assertions')
    key = args.engine+('-gpu' if args.gpu else '')+('-headed' if args.headed else '')+('-pages' if args.pages else '')
    dest = out/key
    dest.mkdir(exist_ok=True, parents=True)
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        folder = Path(tmp)
        data = pinned()
        with ZipFile(BytesIO(data)) as archive:
            archive.extractall(folder)
        if args.engine=='chrome':
            flags = (['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl'] if args.gpu else
                     ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            browser = pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),
                                         args=flags, headless=not args.headed)
        else:
            browser = getattr(pw,args.engine).launch(headless=not args.headed)
        result = dict(archive=digest(data), engine=args.engine, browser=browser.version, viewport=viewport, headed=args.headed)
        exercise(browser, folder, result, dest, False)
        if args.pages:
            exercise(browser, folder, result, dest, True)
        if args.gpu:
            for origin in ['disk','pages'] if args.pages else ['disk']:
                require_gpu(result[origin]['renderer'])
        browser.close()
    (dest/'result.json').write_text(json.dumps(result, indent=2)+'\n')
    print(key, '44 views and 26 downloads per origin, 3 clients and 11 previews passed')


if __name__=='__main__':
    main()
