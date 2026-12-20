"""Depth-tested art previews. Python 3.10+, standard library only."""
from pathlib import Path
from math import cos,sin,ceil,floor,dist
from struct import pack
import argparse,zlib
from model import read,common,variants,colours,job

views=[('side',0,0),('rear',.82,.31),('end',1.5707963267948966,0),
       ('top',0,1.5707963267948966),('eye',0,0),('hip',0,0)]
heights={'Prism':.70,'Meridian':.85}

def dot(a,b):
    return sum(u*v for u,v in zip(a,b))

def unit(v):
    length=dist(v,(0,0,0))
    return tuple(x/length for x in v)

def cross(a,b):
    x,y,z=a
    i,j,k=b
    return (y*k-z*j,z*i-x*k,x*j-y*i)

# Same lookAt frame as Three.js, in tenths of a workshop unit.
origin=(-1.24,1.8,4.2)
target=(-.46,1.17,-2.6)
back=unit(tuple(a-b for a,b in zip(origin,target)))
right=unit(cross((0,1,0),back))
up=cross(back,right)


def png(path,w,h,buf):
    if len(buf)!=w*h*3: raise ValueError('Image size mismatch')
    def chunk(k,b):
        return pack('>I',len(b))+k+b+pack('>I',zlib.crc32(k+b))
    rows = b''.join(b'\0'+buf[i:i+3*w] for i in range(0,len(buf),3*w))
    path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',pack('>IIBBBBB',w,h,8,2,0,0,0))+
                     chunk(b'IDAT',zlib.compress(rows,9))+chunk(b'IEND',b''))

def render(solids,w,h,angle,pitch,eye=None,labels=None,palette=colours):
    pixels=bytearray(b'\x22\x30\x39'*(w*h))
    depth=[-100.]*(w*h)
    def project(p):
        x,y,z=p
        if eye=='hip':
            v=tuple(a-b for a,b in zip((-z,y,x),origin))
            return (dot(v,right),dot(v,up),dot(v,back))
        if eye is not None:
            return (-z,y-eye,x-4.1)
        x+=.54
        y+=.29
        u,v=x*cos(angle)-z*sin(angle),z*cos(angle)+x*sin(angle)
        return (u,y*cos(pitch)-v*sin(pitch),v*cos(pitch)+y*sin(pitch))
    def triangle(a,b,c,rgb):
        x,y,z=a
        dx,dy=b[0]-x,b[1]-y
        ex,ey=c[0]-x,c[1]-y
        det=dx*ey-ex*dy
        if abs(det)<1e-9:return
        i0=max(0,ceil(min(x,b[0],c[0])))
        i1=min(w-1,floor(max(x,b[0],c[0])))
        for j in range(max(0,ceil(min(y,b[1],c[1]))),min(h-1,floor(max(y,b[1],c[1])))+1):
            for i in range(i0,i1+1):
                l=((i-x)*ey-(j-y)*ex)/det
                r=((j-y)*dx-(i-x)*dy)/det
                if l< -1e-8 or r< -1e-8 or l+r>1.00000001:continue
                d=z+l*(b[2]-z)+r*(c[2]-z)
                idx=j*w+i
                if d>depth[idx]:
                    depth[idx]=d
                    pixels[3*idx:3*idx+3]=rgb
                    if labels is not None:
                        labels[idx]=role
    for role,rings in solids:
        a,b=rings
        faces=[a[::-1],b]+[[a[i-1],a[i],b[i],b[i-1]] for i in range(len(a))]
        for face in faces:
            pts=list(map(project,face))
            u,v,t=pts[:3]
            edge=[b-a for a,b in zip(u,v)]
            other=[b-a for a,b in zip(u,t)]
            x,y,z=edge
            i,j,k=other
            normal=(y*k-z*j,z*i-x*k,x*j-y*i)
            if eye is None:
                if normal[2]<=0:continue
            elif sum(a*b for a,b in zip(normal,u))>=0:
                continue
            l=dist(normal,(0,0,0))
            diffuse=sum(a*b for a,b in zip(normal,(-.41,.71,.57)))/l
            factor=.63+.52*max(0,diffuse)+.13*(1-normal[2]/l)
            rgb=bytes(min(255,round(c*factor)) for c in bytes.fromhex(palette[role]))
            if eye is None:
                p=[(w/2+h/4.45*x,h/2-h/4.45*y,z) for x,y,z in pts]
            else:
                # All allowed solids lie in front of the camera. Interpolate
                # reciprocal distance for perspective-correct occlusion.
                # Half-angle tangents for 58 degrees (hip) and 40 (eye).
                f=h/(2*(.554309051452769 if eye=='hip' else .36397023426620234))
                p=[(w/2-f*x/z,h/2+f*y/z,-1/z) for x,y,z in pts]
            for i in range(2,len(p)):triangle(p[0],p[i-1],p[i],rgb)
    return pixels

def proof(source,out):
    models=read(source)
    out.mkdir(exist_ok=True)
    for scale in (100,65):
        for name,ang,pitch in views:
            width,height=(640,360) if name in ('eye','hip') else (720,520)
            w,h=width*scale//100,height*scale//100
            buf=bytearray(w*h*12)
            for index,pair in enumerate(variants):
                solids=[s for p in common+pair for s in models[p]]
                eye=heights[pair[0]] if name=='eye' else ('hip' if name=='hip' else None)
                labels=[None]*(w*h) if name in ('side','eye','hip') else None
                segment=render(solids,w,h,ang,pitch,eye,labels)
                if eye is not None:
                    mid=w*(h//2)+w//2
                    white_count=sum(labels[y*w+x]=='white' for y in range(h//2+1,h//2+h//8)
                              for x in range(w//2-max(2,w//60),w//2+max(2,w//60)+1))
                    if name=='eye':
                        print(*pair,scale,'eye centre',labels[mid] or 'clear','white pixels below',white_count)
                    else:
                        print(*pair,scale,'hip centre',labels[mid] or 'clear','signal pixels',labels.count('signal'))
                    for d in (-w,-1,0,1,w):
                        segment[3*(mid+d):3*(mid+d)+3]=bytes.fromhex('ffe385')
                elif name=='side':
                    print(*pair,scale,'side signal pixels',labels.count('signal'))
                for y in range(h):
                    a=((index//2*h+y)*2*w+index%2*w)*3
                    buf[a:a+3*w]=segment[y*3*w:(y+1)*3*w]
            path=out/f'{name}-{scale}.png'
            png(path,w*2,h*2,buf)
            print(path)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('file',nargs='?',default=job['source'])
    args=parser.parse_args()
    proof(args.file,Path('proof' if args.file!=job['source'] else 'baseline'))
