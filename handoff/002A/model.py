"""Small exterior art format shared by the raster proof and Blender importer."""
from pathlib import Path
import json, math

colours = dict(coat='e3dfcc', edge='84959b', ink='303d48', dark='101821',
               steel='bccdd1', signal='ff5829', rubber='20282e', white='ffffff')
# The original standalone Tern kit needs no profile. Later kits supply job.json.
profile=Path(__file__).with_name('job.json')
job=json.loads(profile.read_text(encoding='utf8')) if profile.exists() else {
    'job':'WMF-002A','model':'Tern P4','source':'tern.json',
    'common':['Frame','Grip','Shell'],'upper':['Low','Halo'],'rear':['Stub','Sweep']
}
def parts(spec):
    common=tuple(spec['common'])
    variants=[(a,b) for a in spec['upper'] for b in spec['rear']]
    names=common+tuple(spec['upper'])+tuple(spec['rear'])
    return common,variants,names

common,variants,names=parts(job)

def unique(pairs):
    if len(dict(pairs)) != len(pairs):
        raise ValueError('Duplicate JSON key')
    return dict(pairs)

def number(x):
    if type(x) not in (int,float) or not -10 <= x <= 10:
        raise ValueError(f'Invalid art value {x!r}')
    return x

def parse(row):
    kind, role, *args = row
    if role not in colours:
        raise ValueError('Unknown colour role')
    if kind == 'box':
        x,y,z,w,h,d,c,k = map(number,args)
        a,b = w/2,h/2
        if not 0 <= c < min(a,b) or 0 < c < .005:
            raise ValueError('Check box dimensions or corner cut')
        outline = [(-a,-b),(a,-b),(a,b),(-a,b)] if not c else [
            (-a+c,-b),(a-c,-b),(a,-b+c),(a,b-c),(a-c,b),(-a+c,b),(-a,b-c),(-a,-b+c)]
        pts = [(x+u+k*v, y+v) for u,v in outline]
    elif kind == 'panel':
        z,d,points = args
        z,d = number(z),number(d)
        if not isinstance(points,list) or not 3 <= len(points) <= 16:
            raise ValueError('Panel needs 3 to 16 points')
        pts = [(number(x),number(y)) for x,y in points]
    else:
        raise ValueError('Use box or panel')
    if d < .008 or z < 0 or (z and z <= d/2):
        raise ValueError('Invalid depth or mirrored pair')
    if not all(-3.35 <= x <= 2.2 and -2.35 <= y <= 1.68 for x,y in pts) or z+d/2 > .56:
        raise ValueError('Outside proof frame')
    # Each vertex must lie strictly on the same side of every nonincident edge.
    signs=[]
    for i,(x,y) in enumerate(pts):
        u,v = pts[i-1]
        for j,(a,b) in enumerate(pts):
            if j not in (i,(i-1)%len(pts)):
                signs.append((x-u)*(b-v)-(y-v)*(a-u))
    if min(signs) <= 1e-6 and max(signs) >= -1e-6:
        raise ValueError('Use a simple, strictly convex panel')
    if max(signs)<0:
        pts.reverse()
    for center in ([z,-z] if z else [0]):
        yield role, [[(x,y,center+t*d) for x,y in pts] for t in (-.5,.5)]

def read(path,spec=job):
    common,variants,names=parts(spec)
    data=Path(path).read_bytes()
    if len(data)>60000:
        raise ValueError('Keep JSON under 60 KB')
    doc=json.loads(data.decode('utf8'),object_pairs_hook=unique)
    if set(doc)!={'model','format','parts'} or doc['model']!=spec['model'] or doc['format']!='wmf-art/1':
        raise ValueError('Wrong model or format')
    if set(doc['parts'])!=set(names):
        raise ValueError('Preserve seven part names')
    meshes={}
    for name in names:
        rows=doc['parts'][name]
        if not isinstance(rows,list) or not 1<=len(rows)<=48:
            raise ValueError(f'{name} needs 1 to 48 rows')
        meshes[name]=[]
        for i,row in enumerate(rows):
            try:
                meshes[name].extend(parse(row))
            except (ValueError,TypeError) as e:
                raise ValueError(f'{name} row {i+1}: {e}') from e
    for pair in variants:
        solids=[s for key in common+pair for s in meshes[key]]
        cost=sum(len(rings[0])*4-4 for _,rings in solids)
        if cost>3200:
            raise ValueError(f'{pair} exceeds 3200 raw triangles')
        print(*pair, cost, 'triangles before bevels')
    return meshes
