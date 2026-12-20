"""Review the artist-authored exterior before bevels with standard Python."""
import math,sys
from pathlib import Path
src=Path(sys.argv[1] if len(sys.argv)>1 else 'kestrel.py').read_text()
raw=src[src.index('coat=mat('):src.index('def finish(')]
parts=src[src.index('# Silhouette'):src.index('bpy.ops.export_scene.gltf(')]
out={}
def mat(name,c,*args):return '#%06x'%c
def finish(name,*args):
    out[name]=[([tuple(-10*t for t in v[i][:2][::-1])+(10*v[i][2],) for i in face],mats[slot]) for face,slot in zip(f,slots)]
    for a in (v,f,slots,mats):a.clear()
from math import cos,sin,tau
# Run only after reading and trusting the local geometry source.
exec(raw+parts)
assert set(out)==set('Body Grip Magazine Fore Bridge Field PDW Reflex Irons Short Sleeve'.split())
def render(name,parts,angle,pitch):
    shapes=[]
    for part in parts:
        for poly,col in out[part]:
            pts=[]
            for x,z,y in poly:
                xx=x*cos(angle)+z*sin(angle)
                zz=z*cos(angle)-x*sin(angle)
                yy=y*cos(pitch)-zz*sin(pitch)
                pts.append((xx,yy,zz*cos(pitch)+y*sin(pitch)))
            assert all(math.isfinite(t) for p in pts for t in p)
            xy=' '.join('%.2f,%.2f'%(560+115*x,212-115*y) for x,y,z in pts)
            shapes.append((sum(z for x,y,z in pts)/len(pts),f'<polygon points="{xy}" fill="{col}" stroke="#111821" stroke-width=".45"/>'))
    Path(name+'.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 460"><rect width="100%" height="100%" fill="#3f4c54"/>'+''.join(poly for _,poly in sorted(shapes))+'</svg>')
for name,choice in [('field','Field Reflex Short'),('compact','PDW Irons Sleeve')]:
    for angle in (0,.43):render(name+('-angle' if angle else '-side'),('Body Grip Magazine Fore Bridge '+choice).split(),angle,.22 if angle else 0)
print('Pre-bevel faces', {k:len(v) for k,v in out.items()})
