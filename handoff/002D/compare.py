"""Compare three silhouettes at a small display size with no material cues."""
import sys
from pathlib import Path
from proof import render,png
from model import read,common,variants,job

def compare(paths):
    width,height=300,216
    for label,angle,pitch in [('profile',0,0),('quarter',.82,.31)]:
        rows=len(paths)
        buf=bytearray(b'\x15\x1e\x24'*(width*4*height*rows))
        for row,path in enumerate(paths):
            print(label,'row',row+1,path)
            models=read(path)
            for col,pair in enumerate(variants):
                shapes=[s for k in common+pair for s in models[k]]
                rgb=render(shapes,width,height,angle,pitch)
                for i in range(width*height):
                    if rgb[3*i:3*i+3]!=b'\x22\x30\x39':
                        y,x=divmod(i,width)
                        index=3*((row*height+y)*width*4+col*width+x)
                        buf[index:index+3]=b'\xef\xe8\xd2'
        png(Path('compare-'+label+'.png'),width*4,height*rows,buf)

if __name__=='__main__':
    if not 2<=len(sys.argv)<=4:
        raise SystemExit('Use python3 compare.py study-a.json study-b.json [candidate.json]')
    compare([job['source'],*sys.argv[1:]])
