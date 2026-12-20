"""Package an isolated handoff, test a changed JSON return and verify its receipt."""
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json,sys,subprocess

root=Path(__file__).resolve().parents[1]
kit=root/'handoff/002A'
dest=root/'build'
dest.mkdir(exist_ok=True)
archive=dest/'WMF-002A-Antigravity.zip'
files=['LICENSE','START.md','PROMPT.txt','model.py','proof.py','bundle.py','tern.json']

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

with ZipFile(archive,'w') as z:
    lines=''
    for p in [kit/f for f in files]+[root/'docs/Kestrel.jpg']:
        data=p.read_bytes()
        z.writestr(ZipInfo(p.name),data,compress_type=ZIP_DEFLATED,compresslevel=9)
        lines+=sha256(data).hexdigest()+'  '+p.name+'\n'
    z.writestr(ZipInfo('SHA256SUMS'),lines)
assert verified(archive)==set(files+['SHA256SUMS','Kestrel.jpg'])
print(archive.name,archive.stat().st_size,sha256(archive.read_bytes()).hexdigest(),flush=True)
with TemporaryDirectory() as folder:
    path=Path(folder)
    with ZipFile(archive) as z:z.extractall(path)
    def run(*args,valid=True):
        result=subprocess.run([sys.executable,'-S',*args],cwd=folder,stderr=subprocess.PIPE)
        assert (result.returncode==0)==valid,result.stderr
    run('proof.py')
    data=json.loads((path/'tern.json').read_bytes())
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
    row[1]='signal'
    save()
    run('bundle.py')
    images={f'proof/{v}-{n}.png' for v in ['side','rear'] for n in [100,65]}
    returned=path/'WMF-002A-Return.zip'
    assert verified(returned)==images|{'candidate.json','REPORT.md','SHA256SUMS'}
    with ZipFile(returned) as z:
        assert z.read('candidate.json')==candidate.read_bytes()
        for name in images:
            assert z.read(name)!=(path/'baseline'/Path(name).name).read_bytes()
