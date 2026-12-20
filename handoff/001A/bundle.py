"""Build a compact WMF-001A return after reviewing the local candidate."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import subprocess
import sys
from zipfile import ZipFile, ZIP_DEFLATED

base = Path(__file__).resolve().parent
target = base / 'WMF-001A-Return.zip'
files = ['candidate.py', 'REPORT.md']
for name in files:
    if not (base / name).read_bytes().strip():
        raise SystemExit(f'Empty {name}')
subprocess.run([sys.executable, 'proof.py', 'candidate.py'], cwd=base, check=True)
proofs = [f'{part}-{angle}.svg' for part in ('field','compact') for angle in ('side','angle')]
for names in (files + proofs, files):
    buf = BytesIO()
    with ZipFile(buf, 'w', ZIP_DEFLATED, compresslevel=9) as z:
        sums = []
        for name in names:
            data = (base / name).read_bytes()
            z.writestr(name, data)
            sums.append(f'{sha256(data).hexdigest()}  {name}\n')
        z.writestr('SHA256SUMS', ''.join(sums))
    if len(buf.getvalue()) < 1000000:
        target.write_bytes(buf.getvalue())
        if names == files:
            print('Size limit reached. Proofs omitted. Regenerate them with proof.py.')
        print(target.name, target.stat().st_size, 'bytes', sha256(buf.getvalue()).hexdigest())
        break
else:
    raise SystemExit('Source and report exceed the limit. Shorten REPORT.md and retry.')
