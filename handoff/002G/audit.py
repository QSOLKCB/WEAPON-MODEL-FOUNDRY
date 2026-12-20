"""WMF-002G. Check raw silhouette connectivity and central negative space."""
from pathlib import Path
import sys
from model import common, variants, read, colours

def touches(a,b):
    # All solids are convex XY polygons swept along Z. The separating axes
    # are Z and the in-plane normals of each profile's edges.
    if a[1][0][2]<b[0][0][2]-1e-9 or b[1][0][2]<a[0][0][2]-1e-9:
        return False
    for outline in (a[0],b[0]):
        for i,(x,y,_) in enumerate(outline):
            u,v,_=outline[i-1]
            nx,ny=v-y,x-u
            left=[nx*p+ny*q for p,q,_ in a[0]]
            right=[nx*p+ny*q for p,q,_ in b[0]]
            if max(left)<min(right)-1e-9 or max(right)<min(left)-1e-9:
                return False
    return True

def encloses(outer,inner):
    # The shared parser normalises each XY loop to counter-clockwise order.
    if inner[0][0][2]<=outer[0][0][2]+1e-8 or inner[1][0][2]>=outer[1][0][2]-1e-8:
        return False
    for i,(x,y,_) in enumerate(outer[0]):
        u,v,_=outer[0][i-1]
        if any((x-u)*(b-v)-(y-v)*(a-u)<=1e-8 for a,b,_ in inner[0]):
            return False
    return True

def audit(file):
    models=read(file)
    for upper,rear in variants:
        solids=[(f'{name}#{i}',rings) for name in (*common,upper,rear)
                for i,(_,rings) in enumerate(models[name],1)]
        buried=[(tag,host) for tag,shape in solids for host,other in solids
                if tag!=host and encloses(other,shape)]
        seen={0}
        todo=[0]
        while todo:
            src=solids[todo.pop()][1]
            for i,(_,rings) in enumerate(solids):
                if i not in seen and touches(src,rings):
                    seen.add(i)
                    todo.append(i)
        detached=[tag for i,(tag,_) in enumerate(solids) if i not in seen]
        lo,hi=(.95,1.33) if upper=='Canopy' else (.90,1.06)
        window=[[(x,y,z) for x,y in ((-4,lo),(3,lo),(3,hi),(-4,hi))]
                for z in (-.16,.16)]
        blocked=[tag for tag,rings in solids if touches(window,rings)]
        # Two profile windows between the swept vanes. No foreground trim.
        for i,centre in enumerate((-2.544,-2.0),1):
            x0,x1=centre-.056,centre+.056
            gap=[[(x,y,z) for x,y in ((x0,-.10),(x1,-.10),(x1,.09),(x0,.09))]
                 for z in (-.6,.6)]
            print(upper,rear,'| slot',i,'contacts',[tag for tag,shape in solids if touches(gap,shape)])
        missing=sorted(set(colours)-{role for part in (*common,upper,rear) for role,_ in models[part]})
        print(upper,rear,'| solid count',len(solids),'| detached',detached,'| window contacts',blocked,'| missing colours',missing,'| buried inside',buried)
    print('Advisory only. IDs index expanded solids per part, starting at 1. Mirrored rows count twice.')

if __name__=='__main__':
    audit(Path(sys.argv[1] if len(sys.argv)>1 else 'candidate.json'))
