"""Read back the exact WMF-002C payload and compare it with the local files."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile
from model import job
from proof import views

path=Path(job['job']+'-Return.zip')
def require(condition,reason):
    if not condition:
        raise ValueError(reason)

expected={'REPORT.md','candidate.json'}|{f'proof/{view}-{scale}.png' for view,_,_ in views for scale in (100,65)}
require(path.stat().st_size<1_000_000,'Return exceeds upload budget')
with ZipFile(path) as z:
    require(sorted(z.namelist())==sorted(expected|{'SHA256SUMS'}),'Unexpected, missing or duplicate files')
    rows=z.read('SHA256SUMS').decode('utf8').splitlines()
    require(len(rows)==len(expected),'Unexpected checksum count')
    for row in rows:
        digest,name=row.split('  ',1)
        require(name in expected,'Unexpected checksum entry')
        expected.remove(name)
        data=z.read(name)
        require(sha256(data).hexdigest()==digest and Path(name).read_bytes()==data,'Mismatch in '+name)
print('Verified',len(rows),'files.',path,path.stat().st_size,'bytes',sha256(path.read_bytes()).hexdigest())
