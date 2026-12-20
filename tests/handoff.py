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
    files=[tools/f for f in ('LICENSE','model.py','proof.py','bundle.py')]
    files+=[kit/f for f in ('START.md','PROMPT.txt',source)]+[root/'docs/Kestrel.jpg']
    if code in ('002B','002C','002D'):
        files+=[kit/'job.json',root/'docs/Tern.jpg']
    if code in ('002C','002D'):
        checks=root/'handoff/002C'
        files+=[checks/'audit.py',checks/'verify_return.py',root/'docs/Swift.jpg']
        if code=='002D':
            files+=[kit/'compare.py',root/'docs/Heron.jpg']
        files.sort(key=lambda p:p.name)
    with ZipFile(archive,'w') as z:
        lines=''
        for p in files:
            data=p.read_bytes()
            z.writestr(ZipInfo(p.name),data,compress_type=ZIP_DEFLATED,compresslevel=9)
            lines+=sha256(data).hexdigest()+'  '+p.name+'\n'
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
        if code in ('002C','002D'):
            views.append('top')
            candidate.write_bytes((root/'art'/source).read_bytes())
            (path/'REPORT.md').write_text('Round-trip test of the reviewed artwork.')
            if code=='002D':
                run('compare.py','candidate.json')
                for view in ('profile','quarter'):
                    assert (path/f'compare-{view}.png').read_bytes().startswith(b'\x89PNG')
            summary=run('audit.py')
            assert summary.count(b'detached [] | window contacts [] | missing colours [] | buried inside []')==4
        else:
            row[1]='signal'
            save()
        run('bundle.py')
        if code in ('002C','002D'):
            run('verify_return.py')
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
