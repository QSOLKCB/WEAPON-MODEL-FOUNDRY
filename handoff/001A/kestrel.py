# QSOL-IMC • Weapon Model Foundry / Apache-2.0
# Original decorative game mesh. Coordinates in arbitrary art units.
# Mesh batching and bevel pattern adapted from PhaseOne scripts/art/foundry.py.
import bpy, bmesh, math
from math import sin,cos,tau
from pathlib import Path
if not bpy.app.background: raise RuntimeError('Use Blender in background mode')
bpy.ops.wm.read_factory_settings(use_empty=True)
base=Path(__file__).parent
def mat(name,c,m,r):
    a=bpy.data.materials.new(name); a.use_nodes=True
    s=a.node_tree.nodes['Principled BSDF'].inputs
    s['Base Color'].default_value=[((c>>k & 255)/255)**2.2 for k in (16,8,0)]+[1]
    s['Roughness'].default_value=r
    s['Metallic'].default_value=m
    return a
coat=mat('Cerakote',0xb39c77,.34,.49)
edge=mat('Trim',0x776850,.38,.51)
ink=mat('Graphite',0x30363b,.63,.38)
rub=mat('Elastomer',0x202328,.05,.76)
gap=mat('Recess',0x0c1014,.18,.72)
steel=mat('Titanium',0x687179,.81,.3)
gold=mat('Signal',0xff5724,.17,.36)
white=mat('Stencil',0xe8e3ce,.1,.52)
v=[]; f=[]; slots=[]; mats=[]
def prism(a,b,m):
    i=len(v); n=len(a)
    if m not in mats:mats.append(m)
    v.extend((-.1*z,-.1*x,.1*y) for x,y,z in a+b)
    A=list(range(i,i+n));B=list(range(i+n,i+n+n))
    f.extend([A,B]);f.extend([A[k-1],A[k],B[k],B[k-1]] for k in range(n))
    slots.extend([mats.index(m)]*(n+2))
def side(m,z,d,pts):
    prism(*[[(x,y,z+t*d) for x,y in pts] for t in (-.5,.5)],m)
def block(m,x,y,z,w,h,d,c=0,sl=0):
    X=w/2;Y=h/2;c=min(c,X*.95,Y*.95)
    pts=[(-X,-Y),(X,-Y),(X,Y),(-X,Y)] if not c else [(-X+c,-Y),(X-c,-Y),(X,-Y+c),(X,Y-c),(X-c,Y),(-X+c,Y),(-X,Y-c),(-X,-Y+c)]
    side(m,z,d,[(x+u+sl*t,y+t) for u,t in pts])
def cross(m,x,w,pts):
    prism(*[[(x+t*w,y,z) for y,z in pts] for t in (-.5,.5)],m)
def slab(m,x,y,w,h,d,c):
    Y=h/2;Z=d/2
    cross(m,x,w,[(y+t,u) for t,u in [(-Y,-Z+c),(-Y,Z-c),(-Y+c,Z),(Y-c,Z),(Y,Z-c),(Y,-Z+c),(Y-c,-Z),(-Y+c,-Z)]])
def disc(m,x,y,z,d,r,n=12,long=False):
    def ring(t):
        return [(x+t*d,y+r*cos(i*tau/n),z+r*sin(i*tau/n)) if long else (x+r*cos(i*tau/n),y+r*sin(i*tau/n),z+t*d) for i in range(n)]
    prism(ring(-.5),ring(.5),m)
def stud(x,y,z,r=.049):
    disc(gap,x,y,z,.024,r);disc(steel,x,y,z,.032,r*.81,8);disc(gap,x,y,z,.036,r*.45,6)
def finish(name,width=.012):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(v,[],f)
    for m in mats:mesh.materials.append(m)
    for face,i in zip(mesh.polygons,slots):face.material_index=i
    bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(mesh);bm.free()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    bevel=obj.modifiers.new('Highlights','BEVEL');bevel.width=width*.1;bevel.segments=1;bevel.limit_method='ANGLE'
    # Weld coincident vertices produced where bevels meet on thin details.
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    bm=bmesh.new();bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.0000003)
    bmesh.ops.dissolve_degenerate(bm,edges=bm.edges[:],dist=.0000003)
    bm.to_mesh(obj.data);bm.free();obj.data.update()
    for arr in (v,f,slots,mats):arr.clear()

# Silhouette and stepped upper
slab(ink,.19,.08,2.64,.74,.54,.09)
slab(coat,.16,.156,2.44,.59,.59,.095)
side(edge,0,.50,[(-1.09,-.14),(1.36,-.14),(1.36,-.32),(.98,-.47),(.52,-.48),(.34,-.37),(-.19,-.37),(-.28,-.66),(-1.09,-.55)])
block(ink,-.69,-.57,0,.91,.15,.55,.044,.13)
block(ink,1.45,.044,0,.25,.81,.6,.07)
slab(ink,-1.12,.074,.14,.74,.62,.07)
for s in (-1,1):
    block(edge,.10,.12,.294*s,2.12,.34,.035,.08)
    block(ink,.01,.173,.317*s,1.77,.137,.035,.046)
    block(gap,.025,.176,.337*s,1.57,.077,.012,.032)
    block(steel,.506,.176,.35*s,.55,.056,.019,.017)
    block(ink,.66,.173,.405*s,.169,.117,.168,.025)
    block(steel,.66,.173,.495*s,.128,.076,.016,.016)
    for x in (-.92,1.18):stud(x,.32,s*.296)
    for x in (-.94,-.41,.96):stud(x,-.27,s*.257)
    disc(ink,.55,-.252,s*.266,.075,.098)
    block(ink,.67,-.249,.31*s,.27,.068,.049,.023)
    block(gold,.74,-.248,.336*s,.055,.036,.01)
    for i in range(3):block(gold,-.80+i*.094,-.266,.253*s,.05,.125,.018,0,.38)
    block(rub,.005,-.105,.299*s,.72,.102,.02,.015)
    for i in range(12):block(white,-.30+i*.023,-.107,.312*s,.014 if i%3 else .006,.057,.006)
    for i in range(4):block(steel,.10+.052*i,-.105,.312*s,.028,.034,.006)
# Narrow rail casts a comb-like highlight
slab(ink,-.83,.473,4.31,.088,.311,.024)
for i in range(31):slab(ink,-2.94+i*.14,.545,.089,.068,.33,.022)
# Negative space below action
block(ink,.086,-.683,0,.84,.088,.21,.028)
block(ink,-.25,-.531,0,.08,.32,.206,.01,-.20)
side(ink,0,.088,[(.142,-.356),(.267,-.356),(.22,-.519),(.13,-.612),(.064,-.614),(.132,-.499)])
finish('Body',.012)
block(rub,.862,-1.007,0,.57,1.228,.398,.09,-.326)
block(ink,.667,-.50,0,.60,.22,.425,.05,-.29)
block(ink,1.073,-1.602,0,.637,.131,.424,.043,-.16)
for s in (-1,1):
    block(ink,.884,-1.049,s*.20,.432,.89,.021,.055,-.326)
    for i in range(11):block(rub,.768+.023*i,-.694-.071*i,s*.218,.348,.036,.029,.012,-.3)
    stud(1.028,-1.508,.197*s,.036)
finish('Grip')
block(ink,-.821,-1.124,0,.69,1.25,.391,.047,.196)
block(rub,-.938,-1.728,0,.764,.151,.429,.032,.15)
for s in (-1,1):
    for i in range(3):
        x=-1.015+.184*i
        block(rub,x,-1.164,s*.196,.135,.859,.037,.035,.196)
        block(gap,x,-1.164,s*.217,.083,.758,.013,.026,.196)
    block(edge,-.837,-1.372,.23*s,.68,.103,.021,0,.196)
    block(gold,-.60,-1.372,.243*s,.103,.081,.008)
finish('Magazine',.011)
# Fore-end
slab(ink,-2.114,.079,1.91,.688,.492,.102)
slab(coat,-2.106,.09,1.801,.685,.564,.107)
slab(ink,-3.036,.076,.112,.72,.58,.099)
slab(ink,-2.09,-.259,1.67,.086,.35,.029)
for s in (-1,1):
    for i in range(6):
        x=-2.832+i*.277
        block(edge,x,.215,.28*s,.224,.133,.026,.044)
        block(gap,x,.215,.295*s,.188,.087,.014,.042)
    block(ink,-2.111,-.054,s*.29,1.585,.217,.063,.065)
    for i in range(5):block(gap,-2.703+i*.296,-.054,s*.323,.206,.084,.016,.026)
    for x in (-2.835,-1.389):stud(x,-.057,s*.321,.042)
    for x in (-3.041,-1.12):stud(x,.121,s*.302,.043)
for i in range(11):slab(rub,-2.825+i*.146,-.31,.086,.072,.362,.02)
for x,d,r,m in [(-3.206,.282,.144,steel),(-3.34,.114,.179,ink),(-3.46,.16,.138,ink),(-3.56,.066,.152,steel)]:
    disc(m,x,.079,0,d,r,20,True)
finish('Fore',.009)
disc(ink,-3.744,.079,0,.345,.155,16,True)
disc(gap,-3.918,.079,0,.012,.1,16,True)
for s in (-1,1):
    for i in range(3):block(gap,-3.835+.086*i,.079,s*.148,.044,.114,.018,.008,.19)
finish('Short')
disc(ink,-4.084,.079,0,1.108,.255,24,True)
for i in range(5):disc(rub,-3.647-i*.17,.079,0,.065,.27,24,True)
disc(steel,-4.572,.079,0,.05,.262,24,True)
disc(gap,-4.638,.079,0,.019,.139,24,True)
finish('Sleeve')
# Shoulder silhouettes
slab(ink,1.975,.106,.922,.387,.35,.073)
slab(steel,1.747,.112,.172,.423,.394,.067)
for i in range(3):slab(rub,1.641+.064*i,.114,.032,.44,.421,.075)
finish('Bridge')
side(coat,0,.466,[(1.958,.278),(2.101,.397),(3.709,.397),(3.90,.244),(3.872,-.206),(2.13,-.206),(1.958,-.098)])
block(rub,2.947,.393,0,1.552,.122,.491,.052)
block(ink,3.74,-.306,0,.322,1.417,.463,.069,.05)
block(rub,3.949,-.302,0,.193,1.505,.486,.067,.054)
for i in range(10):block(ink,4.035+.006*i,-.906+i*.129,0,.043,.046,.396,.011)
side(edge,0,.349,[(2.243,-.177),(2.574,-.177),(3.738,-.785),(3.729,-1.002),(3.466,-.933),(2.243,-.335)])
for s in (-1,1):
    block(edge,2.91,.077,.237*s,1.303,.232,.04,.071)
    block(ink,2.933,.084,.26*s,1.07,.098,.016,.042)
    for x in (2.146,3.744):stud(x,.067,s*.239,.06)
    block(gold,3.341,.084,.271*s,.145,.062,.016)
finish('Field',.022)
slab(ink,2.397,.107,1.034,.363,.403,.077)
block(rub,2.954,-.216,0,.192,1.094,.429,.066,.049)
block(edge,2.813,-.185,0,.209,1.037,.37,.035,.054)
for s in (-1,1):
    stud(2.81,.085,s*.192,.061)
    block(gold,2.809,-.49,.192*s,.105,.052,.022)
finish('PDW')
# Clear sight frame and low irons
slab(ink,.341,.649,.855,.168,.456,.05)
slab(steel,.33,.711,.62,.105,.393,.028)
for s in (-1,1):
    block(ink,.275,.931,.196*s,.34,.48,.067,.044,-.306)
    block(rub,.272,.94,.232*s,.20,.38,.022,.035,-.306)
    for x in (.02,.633):stud(x,.643,.234*s)
    disc(ink,.343,.83,.246*s,.117,.097,16)
    disc(steel,.343,.83,.308*s,.016,.064,16)
    block(gap,.343,.83,.32*s,.081,.016,.01)
    block(gold,.46,.971,.194*s,.033,.05,.035)
slab(ink,.194,1.175,.333,.085,.444,.032)
block(rub,.185,1.216,0,.197,.034,.237,.01)
finish('Reflex',.012)
for x in (-2.794,1.07):slab(ink,x,.644,.254,.155,.374,.048)
for s in (-1,1):
    block(ink,1.074,.787,s*.119,.122,.196,.099,.027)
    block(white,1.138,.834,s*.104,.014,.034,.04)
block(ink,-2.807,.773,0,.106,.19,.051)
block(gold,-2.753,.855,0,.016,.044,.046)
finish('Irons')
bpy.ops.export_scene.gltf(filepath=str(base/'kestrel.glb'),export_format='GLB',export_apply=True,export_yup=True,export_cameras=False)
