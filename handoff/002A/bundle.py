"""Validate an art submission and return data, report, images and manifest."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
import json
from proof import proof,views
from model import job

def bundle():
    source,report=Path('candidate.json'),Path('REPORT.md')
    if json.loads(source.read_bytes())==json.loads(Path(job['source']).read_bytes()):
        raise ValueError('The candidate is unchanged')
    if not report.read_text(encoding='utf-8').strip() or report.stat().st_size>30000:
        raise ValueError('Provide a short REPORT.md')
    proof(source,Path('proof'))
    items=[source,report]+[Path(f'proof/{view}-{size}.png') for view,_,_ in views for size in (100,65)]
    buf=BytesIO()
    with ZipFile(buf,'w') as archive:
        lines=''
        for path in items:
            data=path.read_bytes()
            archive.writestr(ZipInfo(path.as_posix()),data,compress_type=ZIP_DEFLATED)
            lines+=sha256(data).hexdigest()+'  '+path.as_posix()+'\n'
        archive.writestr(ZipInfo('SHA256SUMS'),lines)
    payload=buf.getvalue()
    if len(payload)>=1000000:
        raise ValueError('Return must fit below 1 MB')
    target=Path(job['job']+'-Return.zip')
    target.write_bytes(payload)
    print(target,len(payload),'bytes',sha256(payload).hexdigest())

if __name__=='__main__':
    bundle()
