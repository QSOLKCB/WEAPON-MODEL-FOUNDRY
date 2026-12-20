"""WMF-002H. Enlarge the Eye view and measure the visible scope opening."""
from pathlib import Path
import sys
from model import read, common, variants, job
from proof import heights, render, png

def opening(labels,w,h):
    # Four-connected background reachable from the centre, before the cross.
    mid=w*(h//2)+w//2
    if labels[mid] is not None:
        return 'blocked',0,0
    seen={mid}
    queue=[mid]
    nearest=w*w+h*h
    for p in queue:
        y,x=divmod(p,w)
        if x in (0,w-1) or y in (0,h-1):
            return 'unframed',0,0
        for q in (p-1,p+1,p-w,p+w):
            if labels[q] is not None:
                r,c=divmod(q,w)
                nearest=min(nearest,(r-h//2)**2+(c-w//2)**2)
            elif q not in seen:
                seen.add(q)
                queue.append(q)
    return 'framed',len(seen),nearest**.5

def inspect(path):
    parts=read(path)
    for scale in (100,65):
        w,h=640*scale//100,360*scale//100
        tile,zoom=120,3
        side=tile*zoom*2
        sheet=bytearray(side*side*3)
        for n,pair in enumerate(variants):
            solids=[s for part in common+pair for s in parts[part]]
            labels=[None]*(w*h)
            pixels=render(solids,w,h,0,0,heights[pair[0]],labels)
            status,area,radius=opening(labels,w,h)
            print(scale,*pair,status,'open pixels',area,'nearest edge px',round(radius,2))
            for y in range(tile):
                for x in range(tile):
                    p=(h//2+y-tile//2)*w+w//2+x-tile//2
                    rgb=pixels[3*p:3*p+3]
                    if x==y==tile//2:
                        rgb=bytes.fromhex('ffe385')
                    a=((n//2*tile+y)*side+n%2*tile+x)*zoom
                    for row in range(zoom):
                        i=3*(a+side*row)
                        sheet[i:i+3*zoom]=rgb*zoom
        png(Path(f'framing-{scale}.png'),side,side,sheet)

if __name__=='__main__':
    inspect(sys.argv[1] if len(sys.argv)>1 else job['source'])
