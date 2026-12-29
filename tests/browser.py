"""Exercise the served project path and standalone file using real WebGL 2."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from threading import Thread
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
out = root/'build'
shots = out/'screens'
shots.mkdir(exist_ok=True)
with sync_playwright() as p, TemporaryDirectory() as directory:
    folder = Path(directory)/'WEAPON-MODEL-FOUNDRY'
    folder.mkdir()
    shutil.copy(root/'index.html',folder)
    server = ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=directory))
    Thread(target=server.serve_forever,daemon=True).start()
    site = f'http://127.0.0.1:{server.server_port}/{folder.name}/'
    browser = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),
                                args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    print('Chrome',browser.version)
    page = browser.new_page(viewport={'width':1280,'height':800})
    errors, requests = [], []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:requests.append(r.url) if r.url.startswith('http') else None)
    page.set_default_timeout(20000)
    def painted():
        page.evaluate('() => new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
        assert page.evaluate("""() => ['stage','preview'].every(id=>{
          const c=document.getElementById(id), pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
          let count=0;
          for(let i=3;i<pixels.length;i+=128)if(pixels[i])count++;
          return count>c.width*c.height/6400;
        })""")
    def select(group,name):
        page.click(f'#{group} [data-id="{name}"]')
    def capture(tag):
        painted()
        page.screenshot(path=shots/(tag+'.png'),full_page=True)
    def export():
        for k,v in [('stock','PDW'),('optic','Irons'),('front','Sleeve'),('swatches','Oxide')]:
            select(k,v)
        painted()
        with page.expect_download() as event:
            page.click('#save')
        assert event.value.suggested_filename=='Kestrel-C9-PDW-Irons-Sleeve-Oxide.glb'
        return event.value.path().read_bytes()
    def patterns(tag):
        page.click('#reset')
        select('modes','Side')
        names=['Breakwater','Crucible','Saltpan','Relay','Aurora','Contour','Sunburst','Terrazzo','FoundryShift','Kintsugi']
        assert page.locator('#patterns button').count()==len(names)
        seen=set()
        for name in names:
            select('patterns',name)
            painted()
            assert page.inner_text('#finish')==name
            assert page.locator('#swatches [aria-pressed=true]').count()==0
            assert page.locator('#patterns [aria-pressed=true]').count()==1
            seen.add(page.eval_on_selector('#stage','canvas=>canvas.toDataURL()'))
        assert len(seen)==10
        capture(tag+'-kintsugi')
        with page.expect_download() as event:
            page.click('#save')
        assert event.value.suggested_filename=='Kestrel-C9-Field-Reflex-Short-Kintsugi.glb'
        data=event.value.path().read_bytes()
        select('swatches','Basalt')
        assert page.locator('#patterns [aria-pressed=true]').count()==0
        select('families','Peregrine')
        select('patterns','Breakwater')
        select('modes','Hip')
        page.click('#eco')
        capture(tag+'-breakwater-hip')
        select('families','Kestrel')
        assert page.inner_text('#finish')=='Dune'
        return data
    def tern(tag):
        select('families','Tern')
        assert page.is_hidden('#stockRow')
        assert page.inner_text('#finish')=='Porcelain'
        assert '4,900' in page.inner_text('#stats')
        capture(tag+'-tern')
        page.locator('#timeline').fill('1.6')
        capture(tag+'-inspect')
        with page.expect_download() as event:
            page.click('#animate')
        assert event.value.suggested_filename=='Tern-P4-Halo-Sweep-Porcelain-Animated.glb'
        motion=event.value.path().read_bytes()
        page.click('#rest')
        page.click('#swap')
        for mode in ('Side','Hip','ADS'):
            select('modes',mode)
            capture(tag+'-tern-'+mode)
        page.click('#eco')
        select('optic','Low')
        select('front','Stub')
        select('swatches','Lichen')
        capture(tag+'-tern-low-65')
        select('modes','Side')
        capture(tag+'-tern-side-65')
        with page.expect_download() as event:
            page.click('#save')
        assert event.value.suggested_filename=='Tern-P4-Low-Stub-Lichen.glb'
        data=event.value.path().read_bytes()
        page.click('#reset')
        assert page.inner_text('#finish')=='Porcelain'
        assert '4,900' in page.inner_text('#stats')
        select('families','Kestrel')
        assert page.is_visible('#stockRow')
        assert page.inner_text('#finish')=='Dune'
        assert '21,796' in page.inner_text('#stats')
        return data,motion
    def swift(tag):
        select('families','Swift')
        assert page.is_hidden('#stockRow')
        assert page.text_content('#profileLabel')=='Rear brace'
        assert '4,472' in page.inner_text('#stats')
        assert page.inner_text('#finish')=='Porcelain'
        capture(tag+'-swift')
        page.click('#swap')
        for mode in ('Side','Hip','ADS'):
            select('modes',mode)
            capture(tag+'-swift-'+mode)
        page.click('#eco')
        select('front','Fin')
        select('modes','Side')
        assert '4,480' in page.inner_text('#stats')
        capture(tag+'-swift-fin-65')
        select('optic','Blade')
        assert '4,436' in page.inner_text('#stats')
        select('modes','ADS')
        capture(tag+'-swift-blade-65')
        select('front','Loop')
        select('swatches','Lichen')
        assert '4,428' in page.inner_text('#stats')
        with page.expect_download() as event:
            page.click('#save')
        assert event.value.suggested_filename=='Swift-S6-Blade-Loop-Lichen.glb'
        data=event.value.path().read_bytes()
        page.click('#reset')
        assert '4,472' in page.inner_text('#stats')
        assert page.inner_text('#finish')=='Porcelain'
        assert page.get_attribute('#eco','aria-pressed')=='false'
        select('families','Kestrel')
        assert page.is_visible('#stockRow')
        assert page.text_content('#profileLabel')=='Front profile'
        return data
    def inspect_family(tag,family,high,low,open_brace,closed_brace,counts,filename,label='Rear brace'):
        default,closed,alternate,export_count=counts
        prefix=tag+'-'+family.lower()
        select('families',family)
        assert page.is_hidden('#stockRow')
        assert page.text_content('#profileLabel')==label
        assert page.text_content('#variant')==f'{high}  /  {open_brace}'
        assert default in page.inner_text('#stats')
        capture(prefix)
        page.click('#swap')
        for mode in ('Side','Hip','ADS'):
            select('modes',mode)
            capture(prefix+'-'+mode)
        page.click('#eco')
        select('front',closed_brace)
        select('modes','Side')
        assert closed in page.inner_text('#stats')
        capture(prefix+'-'+closed_brace.lower()+'-65')
        select('optic',low)
        select('modes','ADS')
        assert alternate in page.inner_text('#stats')
        capture(prefix+'-'+low.lower()+'-65')
        select('front',open_brace)
        select('swatches','Lichen')
        assert export_count in page.inner_text('#stats')
        with page.expect_download() as event:
            page.click('#save')
        assert event.value.suggested_filename==filename
        data=event.value.path().read_bytes()
        page.click('#reset')
        assert page.text_content('#variant')==f'{high}  /  {open_brace}'
        assert page.inner_text('#finish')=='Porcelain'
        assert page.get_attribute('#eco','aria-pressed')=='false'
        select('families','Kestrel')
        assert page.is_visible('#stockRow')
        assert page.inner_text('#finish')=='Dune'
        return data
    def heron(tag):
        return inspect_family(tag,'Heron','Beacon','Fork','Sled','Shield',
                              ('4,600','4,664','4,500','4,436'),'Heron-H8-Fork-Sled-Lichen.glb')
    def peregrine(tag):
        return inspect_family(tag,'Peregrine','Meridian','Prism','Truss','Glacier',
                              ('2,944','2,896','2,632','2,680'),'Peregrine-S9-Prism-Truss-Lichen.glb','Stock')
    def ibis(tag):
        return inspect_family(tag,'Ibis','Canopy','Sill','Kite','Keel',
                              ('3,272','3,196','2,940','3,016'),'Ibis-I8-Sill-Kite-Lichen.glb')
    def kingfisher(tag):
        return inspect_family(tag,'Kingfisher','Vault','Skim','Stirrup','Pod',
                              ('3,728','3,616','3,400','3,512'),'Kingfisher-K7-Skim-Stirrup-Lichen.glb')
    def puffin(tag):
        return inspect_family(tag,'Puffin','Lantern','Reed','Bail','Float',
                              ('3,884','3,764','3,548','3,668'),'Puffin-P6-Reed-Bail-Lichen.glb')
    def osprey(tag):
        return inspect_family(tag,'Osprey','Crown','Notch','Arc','Mantle',
                              ('3,256','3,264','3,100','3,092'),'Osprey-R7-Notch-Arc-Lichen.glb')
    try:
        page.goto(site)
        page.wait_for_function("document.querySelector('#status').textContent.includes('WebGL 2  /')")
        print(page.evaluate("""()=>{let gl=document.createElement('canvas').getContext('webgl2');
          let ext=gl.getExtension('WEBGL_debug_renderer_info');
          return gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)}"""))
        page.context.set_offline(True)
        page.click('#openArsenal')
        page.fill('#findAsset','rescue')
        page.click('#selectResults')
        page.check('#addClips')
        with page.expect_download() as event:
            page.click('#exportBatch')
        with ZipFile(event.value.path()) as result, ZipFile(out/'arsenal/Selection.zip') as expected:
            assert result.namelist() == expected.namelist()
            for name in expected.namelist():
                if name.startswith(('models/', 'presets/')) or name == 'LICENSE':
                    assert result.read(name) == expected.read(name), name
        page.click('#closeArsenal')
        # The Pages URL still has Web Crypto after going offline. Check the
        # real browser ZIP against the published standalone module in Bun.
        page.click('#exchange')
        with page.expect_download() as event:
            page.click('#savePackage')
        assert event.value.path().read_bytes() == (out/'exchange/Kestrel.zip').read_bytes()
        # Import a non-default design under the Pages prefix while offline.
        page.locator('#presetFile').set_input_files(out/'presets/Vector.json')
        page.wait_for_selector('#notice')
        assert page.inner_text('#notice').startswith('Loaded Kestrel')
        with page.expect_download() as event:
            page.click('#save')
        assert event.value.path().read_bytes()==(out/'presets/Vector.glb').read_bytes()
        page.evaluate("document.querySelector('#notice').hidden=true")
        page.locator('#presetFile').set_input_files(out/'textures/Vector.wmf.json')
        page.wait_for_selector('#notice')
        assert page.inner_text('#notice').startswith('Loaded Kestrel')
        with page.expect_download() as event:
            page.click('#save')
        assert event.value.path().read_bytes()==(out/'textures/Vector.glb').read_bytes()
        served_skin=patterns('served')
        served=export()
        served_tern,served_motion=tern("served")
        served_swift=swift("served")
        served_heron=heron("served")
        served_osprey=osprey("served")
        served_puffin=puffin("served")
        served_peregrine=peregrine("served")
        served_ibis=ibis("served")
        served_kingfisher=kingfisher("served")
        for name,path in [('before',out/'baseline.html'),('after',root/'index.html')]:
            page.goto(path.as_uri())
            page.wait_for_function("document.querySelector('#status').textContent.includes('WebGL 2  /')")
            capture(name+'-orbit')
            page.click('#swap')
            for scale in (100,65):
                if scale==65:
                    page.click('#eco')
                for mode in ('Side','Hip','ADS'):
                    select('modes',mode)
                    capture(f'{name}-{mode}-{scale}')
                assert page.evaluate("s=>['stage','preview'].every(id=>{const c=document.getElementById(id);return c.width===Math.round(c.clientWidth*s/100)})",scale)
                select('stock','PDW')
                select('modes','Side')
                capture(f'{name}-compact-{scale}')
                select('stock','Field')
        page.click('#reset')
        assert '21,796' in page.inner_text('#stats')
        assert page.get_attribute('#eco','aria-pressed')=='false'
        skin=patterns('offline')
        assert skin==served_skin==(out/'expected-skin.glb').read_bytes()
        (out/'browser-skin.glb').write_bytes(skin)
        actual=export()
        assert actual==served==(out/'expected.glb').read_bytes()
        (out/'browser.glb').write_bytes(actual)
        downloaded,motion=tern('offline')
        assert motion==served_motion
        assert downloaded==served_tern==(out/'expected-tern.glb').read_bytes()
        (out/'browser-tern.glb').write_bytes(downloaded)
        downloaded=swift('offline')
        assert downloaded==served_swift==(out/'expected-swift.glb').read_bytes()
        (out/'browser-swift.glb').write_bytes(downloaded)
        downloaded=heron('offline')
        assert downloaded==served_heron==(out/'expected-heron.glb').read_bytes()
        (out/'browser-heron.glb').write_bytes(downloaded)
        downloaded=osprey('offline')
        assert downloaded==served_osprey==(out/'expected-osprey.glb').read_bytes()
        (out/'browser-osprey.glb').write_bytes(downloaded)
        downloaded=puffin('offline')
        assert downloaded==served_puffin==(out/'expected-puffin.glb').read_bytes()
        (out/'browser-puffin.glb').write_bytes(downloaded)
        downloaded=peregrine('offline')
        assert downloaded==served_peregrine==(out/'expected-peregrine.glb').read_bytes()
        (out/'browser-peregrine.glb').write_bytes(downloaded)
        downloaded=ibis('offline')
        assert downloaded==served_ibis==(out/'expected-ibis.glb').read_bytes()
        (out/'browser-ibis.glb').write_bytes(downloaded)
        downloaded=kingfisher('offline')
        assert downloaded==served_kingfisher==(out/'expected-kingfisher.glb').read_bytes()
        (out/'browser-kingfisher.glb').write_bytes(downloaded)
        page.set_viewport_size({'width':390,'height':844})
        capture('mobile')
        assert page.evaluate("document.documentElement.scrollWidth<=390")
        select('families','Tern')
        capture('mobile-tern')
        assert page.evaluate("document.documentElement.scrollWidth<=390")
        select('families','Swift')
        capture('mobile-swift')
        select('families','Heron')
        capture('mobile-heron')
        select('families','Osprey')
        capture('mobile-osprey')
        select('families','Puffin')
        capture('mobile-puffin')
        select('families','Kingfisher')
        capture('mobile-kingfisher')
        select('families','Ibis')
        capture('mobile-ibis')
        select('families','Peregrine')
        select('patterns','FoundryShift')
        capture('mobile-peregrine')
        for w in (320,370,371,390,430,431,540,541,780,781,1200,1201,1280,1470,1471,1730,1731,1990,1991):
            page.set_viewport_size({'width':w,'height':844})
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),w
        assert not errors,errors
        assert requests==[site],requests
        print('Both scales rendered. Project, file and CLI exports identical.',len(actual))
    except Exception:
        print(errors,requests)
        page.screenshot(path=shots/'failure.png')
        raise
    finally:
        browser.close()
        server.shutdown()
        server.server_close()
