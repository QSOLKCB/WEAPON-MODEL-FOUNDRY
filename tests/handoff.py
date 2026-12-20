"""Package an isolated handoff, test a changed JSON return and verify its receipt."""
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json,sys,subprocess

root=Path(__file__).resolve().parents[1]
tools=root/'handoff/002A'
dest=root/'build'
dest.mkdir(exist_ok=True)

def verified(path):
    assert path.stat().st_size<1000000
    with ZipFile(path) as z:
        assert z.testzip() is None
        assert sum(i.file_size for i in z.infolist())<1000000
        manifest=z.read('SHA256SUMS').decode().splitlines()
        assert sorted(row.split('  ')[1] for row in manifest)==sorted(set(z.namelist())-{'SHA256SUMS'})
        for line in manifest:
            digest,name=line.split('  ')
            assert sha256(z.read(name)).hexdigest()==digest
        return set(z.namelist())

def exercise(code,source):
    kit=root/'handoff'/code
    archive=dest/f'WMF-{code}-Antigravity.zip'
    hip=code in ('002F','002G','002H')
    perspective=code=='002E' or hip
    references=root/'handoff/references' if hip else root/'docs'
    proof_tools=kit if perspective else tools
    files=[tools/'LICENSE',tools/'model.py',proof_tools/'proof.py',tools/'bundle.py']
    files+=[kit/f for f in ('START.md','PROMPT.txt',source)]+[references/'Kestrel.jpg']
    if code!='002A':
        files+=[kit/'job.json',references/'Tern.jpg']
    if code not in ('002A','002B'):
        checks=root/'handoff/002C'
        files+=[(kit if perspective else checks)/'audit.py',checks/'verify_return.py',references/'Swift.jpg']
        if code=='002D' or perspective:
            files+=[root/'handoff/002D/compare.py',references/'Heron.jpg']
        if perspective:
            files.append(references/'Osprey.jpg')
        if hip:
            files+=[references/'Puffin.jpg',root/'handoff/002F/finishes.py']
        if code in ('002G','002H'):
            files+=[references/'Kingfisher.jpg',kit/'thumbnail.py']
        if code=='002H':
            files+=[references/'Ibis.jpg',kit/'framing.py']
        files.sort(key=lambda p:p.name)
    with ZipFile(archive,'w') as z:
        lines=''
        for p in files:
            data=p.read_bytes()
            z.writestr(ZipInfo(p.name),data,compress_type=ZIP_DEFLATED,compresslevel=9)
            lines+=sha256(data).hexdigest()+'  '+p.name+'\n'
        if perspective:
            z.writestr(ZipInfo('SHA256SUMS'),lines,compress_type=ZIP_DEFLATED,compresslevel=9)
        else:
            z.writestr(ZipInfo('SHA256SUMS'),lines)
    assert verified(archive)=={p.name for p in files}|{'SHA256SUMS'}
    print(archive.name,archive.stat().st_size,sha256(archive.read_bytes()).hexdigest(),flush=True)
    with TemporaryDirectory() as folder:
        path=Path(folder)
        with ZipFile(archive) as z:z.extractall(path)
        def run(*args,valid=True):
            result=subprocess.run([sys.executable,'-S',*args],cwd=folder,capture_output=True)
            assert (result.returncode==0)==valid,result.stderr
            return result.stdout
        run('proof.py')
        data=json.loads((path/source).read_bytes())
        candidate=path/'candidate.json'
        def save():candidate.write_text(json.dumps(data))
        (path/'REPORT.md').write_text('Synthetic colour edit to verify packaging.')
        save()
        run('bundle.py',valid=False)
        row=data['parts']['Grip'][0]
        for wrong in ['unknown',None,False]:
            row[1]=wrong
            save()
            run('proof.py','candidate.json',valid=False)
        views=['side','rear']
        if code!='002A':
            views.append('end')
        if code not in ('002A','002B'):
            views.append('top')
            if perspective:
                views.append('eye')
            if hip:
                views.append('hip')
            candidate.write_bytes((root/'art'/source).read_bytes())
            (path/'REPORT.md').write_text('Round-trip test of the reviewed artwork.')
            if code=='002D' or perspective:
                run('compare.py','candidate.json')
                for view in ('profile','quarter'):
                    assert (path/f'compare-{view}.png').read_bytes().startswith(b'\x89PNG')
            summary=run('audit.py')
            if hip:
                if code in ('002G','002H'):
                    if code=='002G':
                        for slot in (1,2):
                            assert summary.count(f'slot {slot} contacts []'.encode())==4
                    else:
                        assert summary.count(b'Truss | stock sample [] expected clear')==2
                        assert summary.count(b"Glacier | stock sample ['Glacier#")==2
                        frames=run('framing.py','candidate.json').splitlines()
                        for scale in (100,65):
                            rows=[r for r in frames if r.startswith(f'{scale} '.encode())]
                            assert len(rows)==4 and all(b'framed open pixels' in r and
                                b'nearest edge px' in r and float(r.split()[-1])>=7 for r in rows)
                            assert (path/f'framing-{scale}.png').read_bytes().startswith(b'\x89PNG')
                    icons=run('thumbnail.py','candidate.json').splitlines()
                    assert not any(line.startswith(b'Review') for line in icons)
                    patches=3 if code=='002G' else 1
                    for width in (120,240):
                        assert sum(line.startswith(f'{width} '.encode()) and
                                   f'visible signal patches {patches} pixel areas'.encode() in line for line in icons)==4
                        assert (path/f'thumbnail-{width}.png').read_bytes().startswith(b'\x89PNG')
                else:
                    assert summary.count(b'fork gap contacts []')==4
                run('finishes.py','candidate.json')
                assert (path/'finishes.png').read_bytes().startswith(b'\x89PNG')
            assert summary.count(b'detached [] | window contacts [] | missing colours [] | buried inside []')==4
        else:
            row[1]='signal'
            save()
        proof=run('bundle.py')
        if perspective:
            eyes=[line for line in proof.splitlines() if b'eye centre' in line]
            assert len(eyes)==8 and all(b'eye centre clear' in line and int(line.split()[-1])>0 for line in eyes)
        if code not in ('002A','002B'):
            run('verify_return.py')
        if hip:
            hips=[line for line in proof.splitlines() if b'hip centre' in line]
            assert len(hips)==8 and all(b'hip centre clear' in line and int(line.split()[-1])>0 for line in hips)
        images={f'proof/{v}-{n}.png' for v in views for n in [100,65]}
        returned=path/f'WMF-{code}-Return.zip'
        assert verified(returned)==images|{'candidate.json','REPORT.md','SHA256SUMS'}
        with ZipFile(returned) as z:
            assert z.read('candidate.json')==candidate.read_bytes()
            for name in images:
                assert z.read(name)!=(path/'baseline'/Path(name).name).read_bytes()

exercise('002A','tern.json')
exercise('002B','swift.json')
exercise('002C','heron.json')
exercise('002D','osprey.json')
exercise('002E','puffin.json')
exercise('002F','kingfisher.json')
exercise('002G','ibis.json')
exercise('002H','peregrine.json')
