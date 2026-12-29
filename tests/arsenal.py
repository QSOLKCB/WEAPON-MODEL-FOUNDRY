"""Independent read-only audit of WMF-R009 pack fixtures. Standard library only."""
from hashlib import sha256
from html import escape
from io import BytesIO
import json
from math import ceil, floor, hypot
from pathlib import Path
import re
from struct import unpack_from, iter_unpack
import sys
from zipfile import ZipFile, ZIP_STORED
import zlib

root = Path(__file__).resolve().parents[1]
width, height, step = 480, 240, 4


def digest(data):
    return sha256(data).hexdigest()


def ink(png):
    """Decode the Foundry's unfiltered RGB rows and sample the non-background mask."""
    assert png[:8] == b'\x89PNG\r\n\x1a\n'
    chunks = []
    at = 8
    while at < len(png):
        length, kind = unpack_from('>I4s', png, at)
        end = at + 8 + length
        assert zlib.crc32(png[at+4:end]) == unpack_from('>I', png, end)[0]
        chunks.append((kind, png[at+8:end]))
        at = end + 4
    assert [k for k, data in chunks] == [b'IHDR', b'IDAT', b'IEND']
    assert unpack_from('>2I5B', chunks[0][1]) == (width, height, 8, 2, 0, 0, 0)
    decoder = zlib.decompressobj()
    stride = width * 3 + 1
    rows = decoder.decompress(chunks[1][1], height*stride+1)
    assert decoder.eof and not decoder.unused_data and len(rows) == height*stride
    assert not any(rows[::stride])
    pixels = set()
    for y in range(0, height, step):
        for x in range(0, width, step):
            glow = max(0, 1 - ((x/width-.47)**2 + (.48-y/height)**2*.53)*2.7)
            bg = 24 + floor(42*glow+.5) + (14 if x % 24 == y % 24 == 0 else 0)
            pos = stride*y+1+3*x
            if rows[pos:pos+3] != bytes([bg, bg+15, bg+23]):
                pixels.add((x//step, y//step))
    return pixels


def silhouette(data, entry):
    """Independently project the GLB rest triangles onto a sparse pixel grid."""
    magic, version, size, length, kind = unpack_from('<4sIII4s', data)
    assert (magic, version, size, kind) == (b'glTF', 2, len(data), b'JSON')
    gltf = json.loads(data[20:20+length])
    size, kind = unpack_from('<I4s', data, 20+length)
    binary = memoryview(data)[28+length:]
    assert kind == b'BIN\0' and len(binary) == size
    assert all('uri' not in item for key in ('buffers', 'images') for item in gltf.get(key, []))
    design = entry['design']
    assert gltf['asset']['generator'].split(' · ')[-1].split('-')[0] == design['family']
    assert gltf['asset'].get('extras', {}).get('detail', 'Close') == entry['detail']
    assert set(design['parts'].values()) - {'None'} <= {n['name'] for n in gltf['nodes']}
    clips = {a['name'] for a in gltf.get('animations', [])}
    assert clips == ({'Equip', 'Inspect', 'Idle', 'Reload'} if entry['motion'] else set())

    def accessor(index):
        a = gltf['accessors'][index]
        view = gltf['bufferViews'][a['bufferView']]
        start = view.get('byteOffset', 0) + a.get('byteOffset', 0)
        fmt = {5126: '<fff', 5125: '<I', 5123: '<H', 5121: '<B'}[a['componentType']]
        values = list(iter_unpack(fmt, binary[start:start+view['byteLength']]))
        assert len(values) == a['count']
        return values

    # Tern's two pivot translations cancel at rest. Project directly from POSITION.
    points, indices = [], []
    r, length = hypot(1, .44), hypot(1, .44, .26)
    for mesh in gltf['meshes']:
        for p in mesh['primitives']:
            base = len(points)
            points.extend(((z-.44*x)/r, -(.26*x+r*r*y+.26*.44*z)/(r*length))
                          for x, y, z in accessor(p['attributes']['POSITION']))
            indices.extend(base+i for i, in accessor(p['indices']))
    assert len(indices) == 3*entry['triangles']
    xs, ys = zip(*points)
    scale = min(.91*width/(max(xs)-min(xs)), .78*height/(max(ys)-min(ys)))
    mx, my = (min(xs)+max(xs))/2, (min(ys)+max(ys))/2
    xy = [(((x-mx)*scale + (width-1)/2)/step, ((y-my)*scale + (height-1)/2)/step) for x, y in points]
    mask = set()
    for a, b, c in zip(*[iter(indices)]*3):
        (x, y), (u, v), (s, t) = xy[a], xy[b], xy[c]
        if (u-x)*(t-y) >= (v-y)*(s-x):
            continue
        for j in range(ceil(min(y, v, t)), floor(max(y, v, t))+1):
            for i in range(ceil(min(x, u, s)), floor(max(x, u, s))+1):
                if ((u-x)*(j-y) <= (v-y)*(i-x) and (s-u)*(j-v) <= (t-v)*(i-u)
                        and (x-s)*(j-t) <= (y-t)*(i-s)):
                    mask.add((i, j))
    return mask


def audit(path):
    with ZipFile(path) as archive:
        members = archive.infolist()
        assert len(members) == len(set(archive.namelist())) <= 4+3*41
        assert all(f.compress_type == ZIP_STORED for f in members)
        assert sum(f.file_size for f in members) < 65*1024*1024
        files = {f.filename: archive.read(f) for f in members}
    lines = files.pop('SHA256SUMS').decode().splitlines()
    assert sorted(lines) == sorted(digest(data)+'  '+name for name, data in files.items())
    manifest = json.loads(files.pop('catalogue.json'))
    page = files.pop('index.html').decode()
    assert manifest['format'] == 'wmf-arsenal/1' and manifest['entries']

    def read(record, name):
        assert record['path'] == name
        data = files.pop(name)
        assert record['bytes'] == len(data) and record['sha256'] == digest(data)
        return data

    assert read(manifest['license'], 'LICENSE') == (root/'LICENSE').read_bytes()
    metadata = json.loads((root/'art/arsenal.json').read_text())
    scores = []
    for e in manifest['entries']:
        key, credit, family = e['id'], e['credit'], e['design']['family']
        assert re.fullmatch(r'V[0-9]{4}|[A-Za-z]+-[A-Z][0-9]', key)
        assert credit['author'] == 'QSOL-IMC' and credit['license'] == 'Apache-2.0'
        assert credit['handoff'] == metadata[family]['handoff']
        source = 'art/kestrel.py' if family == 'Kestrel' else 'art/'+family.lower()+'.json'
        assert credit['source'] == source and credit['sourceSHA256'] == digest((root/source).read_bytes())
        assert json.loads(read(e['preset'], 'presets/'+key+'.wmf.json')) == e['design']
        glb = read(e['model'], 'models/'+key+'.glb')
        png = read(e['preview'], 'previews/'+key+'.png')
        assert e['preview']['modelSHA256'] == digest(glb)
        assert (e['preview']['width'], e['preview']['height']) == (width, height)
        label = escape(e['name'], quote=False).replace('"', '&quot;')
        assert f'src="previews/{key}.png" alt="{label}"' in page and f'href="models/{key}.glb"' in page
        expected, actual = silhouette(glb, e), ink(png)
        score = len(expected & actual)/len(expected | actual)
        assert score >= .96, ('Preview mismatch', key, score)
        scores.append(score)
    assert not files
    print(f'{len(scores)} GLBs, presets, licences and checksums passed. Minimum sampled silhouette IoU {min(scores):.4f}')


def swapped_preview(path):
    # Recompute all hashes after switching two PNGs. Geometry must still catch it.
    with ZipFile(path) as archive:
        data = {name: archive.read(name) for name in archive.namelist() if name != 'SHA256SUMS'}
    doc = json.loads(data['catalogue.json'])
    a, b = (e['preview'] for e in doc['entries'][:2])
    data[a['path']], data[b['path']] = data[b['path']], data[a['path']]
    a['sha256'], b['sha256'] = b['sha256'], a['sha256']
    data['catalogue.json'] = json.dumps(doc).encode()
    bad = BytesIO()
    with ZipFile(bad, 'w') as z:
        for name, content in data.items():
            z.writestr(name, content)
        z.writestr('SHA256SUMS', ''.join(digest(d)+'  '+n+'\n' for n, d in data.items()))
    try:
        audit(bad)
    except AssertionError as error:
        assert error.args[0][0] == 'Preview mismatch'
    else:
        raise AssertionError('Accepted swapped previews')


if __name__ == '__main__':
    if len(sys.argv) > 1:
        for path in sys.argv[1:]:
            audit(path)
    else:
        audit('build/arsenal/Selection.zip')
        audit('build/arsenal/All.zip')
        swapped_preview('build/arsenal/All.zip')
