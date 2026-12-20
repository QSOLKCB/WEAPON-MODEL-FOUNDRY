"""Review 20 palette and part combinations. A contact sheet for local use."""
from pathlib import Path
import sys
from model import read, common, variants, colours, job
from proof import png, render

def sheet(path):
    models=read(path)
    paints={'Porcelain':(colours['coat'],colours['edge']),
            'Basalt':('50585e','313941'),'Lichen':('818464','54593d'),
            'Frost':('d0d2cb','8d9597'),'Oxide':('b65232','743527')}
    w,h=350,252
    stride=w*3*len(variants)
    buf=bytearray(stride*h*len(paints))
    for row,(name,(coat,edge)) in enumerate(paints.items()):
        print('Row',row+1,name)
        palette=dict(colours,coat=coat,edge=edge)
        for col,pair in enumerate(variants):
            solids=[s for part in common+pair for s in models[part]]
            image=render(solids,w,h,.42,.23,palette=palette)
            for y in range(h):
                start=(row*h+y)*stride+col*w*3
                buf[start:start+w*3]=image[y*w*3:(y+1)*w*3]
    png(Path('finishes.png'),w*len(variants),h*len(paints),buf)
    print('finishes.png | columns', *('/'.join(v) for v in variants))

if __name__=='__main__':
    sheet(sys.argv[1] if len(sys.argv)>1 else job['source'])
