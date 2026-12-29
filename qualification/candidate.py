"""Assemble or verify a local review copy. No publication, network or Git writes."""
import argparse
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_STORED

root = Path(__file__).resolve().parents[1]
out = root/'build/qualification'
candidate = out/'Foundry-offline.zip'
reference = root/'docs/r012/CANDIDATE.sha256'


def digest(data):
    return sha256(data).hexdigest()


def checksums(files):
    return ''.join(digest(data)+'  '+name+'\n' for name, data in sorted(files.items())).encode()


def pinned():
    data = candidate.read_bytes()
    if digest(data)+'  '+candidate.name+'\n' != reference.read_text():
        raise ValueError('Unrecognised candidate')
    return data


def workbench(command, outdir=None, **fields):
    payload = json.dumps(dict(format='wmf-workbench/1', command=command, **fields))
    args = ['bun', 'workbench/cli.mjs']
    if outdir:
        args.extend(['--out', str(outdir)])
    result = run(args, cwd=root, input=payload, text=True, capture_output=True)
    if result.returncode:
        raise RuntimeError((result.stderr or result.stdout)[:600])
    return json.loads(result.stdout)


def payload():
    # An allowlist keeps private working files, historical handoffs and
    # previous build products out of the distribution.
    paths = ['index.html', 'LICENSE', 'vendor/three-LICENSE.txt', 'examples/NOTICE',
             'examples/vendor/fpsjs/NOTICE', 'examples/vendor/fpsjs/vendor/vanillajs/NOTICE']
    files = {name: (root/name).read_bytes() for name in paths}
    for directory in ('', 'examples/'):
        for line in (root/directory/'SHA256SUMS').read_text().splitlines():
            expected, name = line.split('  ')
            data = (root/directory/name).read_bytes()
            if digest(data) != expected:
                raise ValueError('Checksum drift in '+name)
    for name in ('samples.js', 'three.html', 'fpsjs.html', 'webgl2.html'):
        files['examples/'+name] = (root/'examples'/name).read_bytes()
    files['START.txt'] = (root/'qualification/START.txt').read_bytes()
    catalogue = workbench('catalogue')['catalogue']
    counts = {k: catalogue[k] for k in ('designs', 'silhouettes', 'configurations')}
    if counts != dict(designs=9, silhouettes=40, configurations=600):
        raise ValueError('Catalogue changed')
    items = [dict(id=row['family'].lower(), family=row['family'], animated=row['family']=='Tern')
             for row in catalogue['families']]
    for family in ['Vector', 'Tern']:
        preset = json.loads((root/'docs/r004'/(family+'.wmf.json')).read_text())
        items.append(dict(id=family.lower()+'-paint', preset=preset, animated=family=='Tern'))
    with TemporaryDirectory() as tmp:
        folder = Path(tmp)/'catalogue'
        result = workbench('batch', items=items, outdir=folder)
        if result['workshopSHA256'] != digest(files['index.html']) or len(result['items']) != 11:
            raise ValueError('Catalogue provenance mismatch')
        for path in folder.rglob('*'):
            if path.is_file():
                files['catalogue/'+path.relative_to(folder).as_posix()] = path.read_bytes()
    manifest = dict(format='wmf-qualification/1', status='review', inventory=counts,
                    files={name: dict(bytes=len(data), sha256=digest(data)) for name, data in sorted(files.items())})
    files['manifest.json'] = (json.dumps(manifest, indent=2)+'\n').encode()
    files['SHA256SUMS'] = checksums(files)
    return files


def archive(files):
    stream = BytesIO()
    with ZipFile(stream, 'w', compression=ZIP_STORED) as z:
        for name, data in sorted(files.items()):
            entry = ZipInfo(name)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            z.writestr(entry, data)
    return stream.getvalue()


def verify(data, expected):
    # Never extract a supplied archive. Compare against a fresh build, not
    # checksums supplied by the file under review.
    with ZipFile(BytesIO(data)) as z:
        if z.namelist() != sorted(expected):
            raise ValueError('Unexpected, duplicate or missing members')
        for item in z.infolist():
            original = expected[item.filename]
            if item.compress_type != ZIP_STORED or item.file_size != len(original) or z.read(item) != original:
                raise ValueError('Changed member '+item.filename)
    if data != archive(expected):
        raise ValueError('Non-canonical archive envelope')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verify', type=Path, help='verify an existing local ZIP without extracting it')
    parser.add_argument('--check', action='store_true', help='also require the reviewed whole-archive digest')
    args = parser.parse_args()
    expected = payload()
    data = args.verify.read_bytes() if args.verify else archive(expected)
    verify(data, expected)
    checksum = digest(data)+'  '+candidate.name+'\n'
    if args.check and checksum != reference.read_text():
        raise ValueError('Candidate differs from the reviewed archive')
    if not args.verify:
        out.mkdir(parents=True, exist_ok=True)
        candidate.write_bytes(data)
        (out/'CANDIDATE.sha256').write_text(checksum)
    print(len(expected), 'files,', len(data), 'bytes, SHA-256', digest(data))


if __name__ == '__main__':
    main()
