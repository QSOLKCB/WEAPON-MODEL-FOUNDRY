"""Check whether the three painted caps survive at inventory scale."""
from pathlib import Path
import sys
from model import read,common,variants,job
from proof import png,render

def components(labels,w):
    todo={i for i,role in enumerate(labels) if role=='signal'}
    groups=[]
    while todo:
        seed=todo.pop()
        group=[seed]
        for p in group:
            for q in (p-1,p+1,p-w,p+w):
                if q in todo and abs(p%w-q%w)<=1:
                    todo.remove(q)
                    group.append(q)
        groups.append(group)
    return sorted(groups,key=lambda g:min(i%w for i in g))

def sheet(path):
    model=read(path)
    for w,h in ((240,174),(120,87)):
        pixels=bytearray(w*h*12)
        for index,pair in enumerate(variants):
            shapes=[s for part in common+pair for s in model[part]]
            labels=[None]*(w*h)
            rgb=render(shapes,w,h,0,0,labels=labels)
            groups=components(labels,w)
            # Ignore isolated raster specks. This is a visual hint, not geometry validation.
            large=[g for g in groups if len(g)>=4]
            print(w,*pair,'visible signal patches',len(large),'pixel areas',[len(g) for g in large])
            if len(large)!=3:print('Review the silhouette and separate the three caps.')
            for row in range(h):
                start=3*((index//2*h+row)*2*w+index%2*w)
                pixels[start:start+3*w]=rgb[3*row*w:3*(row+1)*w]
        png(Path(f'thumbnail-{w}.png'),w*2,h*2,pixels)

if __name__=='__main__':
    sheet(sys.argv[1] if len(sys.argv)>1 else job['source'])
