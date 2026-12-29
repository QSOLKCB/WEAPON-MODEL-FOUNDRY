"""Pack one axis and one outline per authored prism, in glTF coordinates."""
import json
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
from .kestrel import profiles

root = Path(__file__).resolve().parents[1]
source = spec_from_file_location('wmf_art', root/'handoff/002A/model.py')
art = module_from_spec(source)
source.loader.exec_module(art)


def outline(a, b):
    # Use cyclic axes so counterclockwise caps face towards increasing depth.
    axis, = [k for k in range(3) if a[0][k] != b[0][k]]
    u, v = (axis+1)%3, (axis+2)%3
    for p, q in zip(a, b, strict=True):
        if (p[axis] != a[0][axis] or q[axis] != b[0][axis] or
                (p[u],p[v]) != (q[u],q[v])):
            raise ValueError('Expected parallel, aligned caps')
    lo, hi = sorted([a[0][axis], b[0][axis]])
    pts = [(p[u],p[v]) for p in a]
    area = sum(pts[i-1][0]*y - pts[i-1][1]*x for i,(x,y) in enumerate(pts))
    if not area:
        raise ValueError('Empty contour')
    if area < 0:
        pts.reverse()
    # Integers in micrometres keep the HTML small and remove float noise.
    return [axis, *(round(t*1_000_000) for t in [lo,hi,*(x for p in pts for x in p)])]


def outlines(archived=False):
    # The 001A proof build has its own Kestrel with different part geometry.
    models = {} if archived else {'Kestrel':profiles}
    for letter in 'ABCDEFGH':
        job = art.job if letter=='A' else json.loads((root/f'handoff/002{letter}/job.json').read_text())
        parts = art.read(root/'art'/job['source'],job)
        models[job['model'].split()[0]] = {
            part:[(role,[[(-.1*z,.1*y,.1*x) for x,y,z in cap] for cap in caps])
                  for role,caps in solids] for part,solids in parts.items()
        }
    result = {}
    for name,parts in models.items():
        result[name] = {}
        for part,solids in parts.items():
            if part in ('Vector','Horizon'):  # already unbevelled
                continue
            roles = result[name][part] = {}
            for role,caps in solids:
                roles.setdefault(role,[]).append(outline(*caps))
    return json.dumps(result, separators=(',',':'))
