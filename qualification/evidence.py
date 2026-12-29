"""Join the full desktop run. No automatic release or art approval."""
from io import BytesIO
import json
from zipfile import ZipFile
from candidate import digest, out, pinned, root

if not __debug__:
    raise RuntimeError('Enable Python assertions')
archive = pinned()
with ZipFile(BytesIO(archive)) as z:
    html = digest(z.read('index.html'))
    items = json.loads(z.read('catalogue/manifest.json'))['items']
    models = {m['path']:m['sha256'] for item in items for m in item['levels'][0]['models']}
    for path,sha in models.items():
        assert digest(z.read('catalogue/'+path))==sha
matrix = (out/'matrix.json').read_bytes()
assert matrix==(root/'docs/r012/matrix.json').read_bytes()
ledger = json.loads(matrix)
assert ledger['workshopSHA256']==html and ledger['matrixSHA256']==digest((out/'exports.json').read_bytes())
expected = {name+'@'+scale:sha for name,sha in models.items() for scale in ['65','100']}
views = {item['id']+'-'+mode+'-'+scale for mode in ['Hip','ADS'] for scale in ['65','100'] for item in items}
record = dict(format='wmf-evidence/1',status='review',archive=digest(archive),bytes=len(archive),
              workshop=html,matrix=ledger['matrixSHA256'],models=models,browsers={},captures={},
              pending=['owner art review','physical mobile and touch','another physical GPU family'])


def read(key,name):
    data = json.loads((out/key/name).read_text())
    assert data['archive']==record['archive'], key
    return data


desktop = 'chrome-gpu-headed-pages'
for key in ['chrome',desktop,'firefox-headed','webkit-headed']:
    data = read(key,'result.json')
    summary = {k:data[k] for k in ['engine','browser','viewport','headed']}
    assert data['headed']==('headed' in key) and key.startswith(data['engine'])
    for origin in (['disk','pages'] if key==desktop else ['disk']):
        page = data[origin]
        assert page['downloads']==expected and page['html']==html
        assert page['requests']==([page['url']] if origin=='pages' else [])
        assert page['views'].keys()==views and min(v['visible'] for v in page['views'].values())>=1000
        summary[origin] = dict(renderer=page['renderer'],network=page['network'],requests=page['requests'],
                               downloads=len(expected),views=len(views))
    record['browsers'][key] = summary

reopened = read(desktop,'reopen.json')
assert reopened['native3DLab'] and reopened['boundsErrors'].keys()==models.keys()
assert max(reopened['boundsErrors'].values())<1e-6
record['reopen'] = reopened

for key in ['art','art-gpu']:
    captures = read(key,'captures.json')
    assert captures['installed']==html and len(captures['rows'])==12
    renderer = record['browsers'][desktop if key=='art-gpu' else 'chrome']['disk']['renderer']
    rows = captures['rows']
    measurements = {}
    for name,row in rows.items():
        assert len(row['shots'])==8 and row['renderer']==renderer and row['lighting']['rig']=='Neutral'
        assert all(s['area']>=1000 and (not k.startswith('ADS') or s['centreAlpha']==0)
                   for k,s in row['shots'].items())
        if name.startswith('Archive-'):
            current = rows[name.removeprefix('Archive-')]
            assert all(s['camera']==current['shots'][k]['camera'] for k,s in row['shots'].items())
            assert all(row[k]==current[k] for k in ['preset','lighting','exposure'])
        elif name!='Kestrel-PDW':
            assert row['glbSHA256'] in models.values()
        shots = {k:[round(s['ms'][metric],2) for metric in ['median','p95','max']]
                 for k,s in row['shots'].items() if s['ms'] and s['ms']['samples']==30}
        measurements[name] = dict(glb=row['glbSHA256'],bytes=row['glbBytes'],geometry=row['stats'],ms=shots)
    assert sum(len(v['ms']) for v in measurements.values())==18
    record['captures'][key] = dict(chrome=captures['chrome'],renderer=renderer,baseline=captures['baseline'],
                                   columns=['median','p95','max'],rows=measurements)
assert record['captures']['art']['baseline']==record['captures']['art-gpu']['baseline']
(out/'evidence.json').write_text(json.dumps(record,indent=2)+'\n')
print('Matched the ledger, four profiles, Pages, reimports and two capture sets to',record['archive'])
