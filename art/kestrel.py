# QSOL-IMC • Weapon Model Foundry / Apache-2.0
# WMF-R001 • sculpted contact panels, rib spacing and Reflex trim.
# Original decorative game mesh. Coordinates in arbitrary art units.
# Mesh batching and bevel pattern adapted from PhaseOne scripts/art/foundry.py.
import math
from math import sin,cos,tau
from pathlib import Path
# Importing the recipe for the offline packer only records pre-bevel solids.
# Running it in Blender still produces the two original editable masters.
profiles={}
if __name__=='__main__':
    import bpy, bmesh
    if not bpy.app.background: raise RuntimeError('Use Blender in background mode')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    base=Path(__file__).resolve().parents[1]/'build'
    base.mkdir(exist_ok=True)
else:
    bpy=None
def mat(name,c,m,r):
    if bpy is None:return name
    a=bpy.data.materials.new(name); a.use_nodes=True
    s=a.node_tree.nodes['Principled BSDF'].inputs
    s['Base Color'].default_value=[((c>>k & 255)/255)**2.2 for k in (16,8,0)]+[1]
    s['Roughness'].default_value=r
    s['Metallic'].default_value=m
    return a
coat=mat('Cerakote',0xb39c77,.34,.49)
edge=mat('Trim',0x776850,.38,.51)
ink=mat('Graphite',0x30363b,.42,.37)
rub=mat('Elastomer',0x202328,0,.82)
gap=mat('Recess',0x0c1014,.18,.72)
steel=mat('Titanium',0x687179,.78,.29)
gold=mat('Signal',0xff5724,.08,.31)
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
    disc(steel,x,y,z,.032,r,8);disc(gap,x,y,z,.036,r*.53,6)
def finish(name,width=.012):
    if bpy is None:
        solids=profiles[name]=[]
        i=0
        while i<len(f):
            # prism() writes its two caps before the connecting quads.
            caps=[[(v[j][0],v[j][2],-v[j][1]) for j in face] for face in f[i:i+2]]
            solids.append((mats[slots[i]],caps))
            i+=len(f[i])+2
        for arr in (v,f,slots,mats):arr.clear()
        return
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(v,[],f)
    for m in mats:mesh.materials.append(m)
    for face,i in zip(mesh.polygons,slots):face.material_index=i
    bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(mesh);bm.free()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    # The small enamel graphics use cut corners without extra subdivisions.
    if width:
        bevel=obj.modifiers.new('Highlights','BEVEL');bevel.width=width*.1;bevel.segments=1;bevel.limit_method='ANGLE'
        # Weld coincident vertices produced where bevels meet on thin details.
        bpy.context.view_layer.objects.active=obj
        bpy.ops.object.modifier_apply(modifier=bevel.name)
    bm=bmesh.new();bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.0000003)
    bmesh.ops.dissolve_degenerate(bm,edges=bm.edges[:],dist=.0000003)
    # Smooth only shallow transitions on the round collars and fasteners.
    # Face splits keep the planar panels, chamfers and cap boundaries crisp.
    bm.normal_update()
    for face in bm.faces:face.smooth=True
    for edge in bm.edges:edge.smooth=edge.calc_face_angle(math.pi)<math.radians(32)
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
    # Recessed inventory plate with a cut stencil glyph and short index stripes
    block(ink,.005,-.105,.299*s,.72,.121,.02,.015)
    for x in (-.27,-.17,-.07):
        block(white,x,-.105,.312*s,.053,.066,.009,0,.33)
    block(steel,.144,-.105,.312*s,.227,.026,.009)
# Broad alternating planes catch the overhead light at low render scales.
slab(ink,-.83,.473,4.31,.088,.311,.024)
for i in range(18):
    # One wider shoulder every third rib gives the top edge a cadence.
    slab(ink,-2.92+i*.245,.545,.15,.068,.36 if i%3==2 else .318,.024)
# Recessed registration stripe along the raised shoulders.
for s in (-1,1):
    block(edge,.065,.362,.286*s,1.63,.053,.033,0,.44)
    block(gold,.738,.362,.304*s,.225,.054,.012,0,.44)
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
    for i in range(7):block(rub,.77+.036*i,-.715-.11*i,s*.218,.345,.057,.029,.021,-.3)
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
    for i in range(5):
        x=-2.807+i*.338
        block(edge,x,.215,.28*s,.259,.158,.026,.044,.36)
        block(gap,x,.215,.295*s,.206,.102,.014,.036,.36)
    block(ink,-2.111,-.054,s*.29,1.585,.217,.063,.065)
    for i in range(5):block(gap,-2.703+i*.296,-.054,s*.323,.206,.084,.016,.026)
    for x in (-2.835,-1.389):stud(x,-.057,s*.321,.042)
    for x in (-3.041,-1.12):stud(x,.121,s*.302,.043)
for i in range(8):slab(rub,-2.79+i*.197,-.31,.124,.072,.362,.02)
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
# Field • sculpted cheek rest, recessed split panel and deep triangular cutout.
side(coat,0,.466,[(1.958,.25),(2.209,.405),(3.502,.405),(3.85,.206),
                  (3.85,-.42),(3.487,-.33),(2.22,-.162),(1.958,-.098)])
side(rub,0,.505,[(2.18,.388),(2.37,.467),(3.34,.467),(3.54,.375),(3.46,.329),(2.25,.329)])
block(ink,3.716,-.34,0,.315,1.274,.471,.078,.083)
block(rub,3.94,-.327,0,.192,1.439,.492,.08,.071)
for i in range(3):block(ink,4.024+.022*i,-.74+i*.307,0,.075,.171,.42,.029,.071)
side(edge,0,.339,[(2.17,-.115),(2.459,-.132),(3.72,-.753),
                   (3.719,-.975),(3.383,-.905),(2.17,-.29)])
for s in (-1,1):
    side(edge,.238*s,.034,[(2.22,.12),(2.381,.274),(3.424,.274),
                           (3.599,.091),(3.548,-.15),(2.29,-.007)])
    side(ink,.256*s,.017,[(2.344,.104),(2.44,.196),(3.359,.196),
                          (3.475,.071),(3.456,-.04),(2.43,.046)])
    # Continuous enamel keyline and an asymmetric, clipped alloy insert.
    side(steel,.266*s,.012,[(2.46,.085),(2.515,.161),(3.16,.161),(3.105,.109)])
    side(ink,.176*s,.022,[(2.56,-.364),(2.78,-.358),(3.493,-.709),(3.46,-.792)])
    for x in (3.235,3.342):block(gold,x,.087,.267*s,.063,.155,.018,0,.43)
    for x in (2.131,3.769):stud(x,.057,s*.239,.058)
finish('Field',.016)
# Compact • a pair of exposed graphite bars terminating in a swept heel.
slab(ink,2.332,.194,.913,.178,.381,.061)
slab(steel,2.362,-.045,.941,.096,.309,.031)
block(ink,2.863,-.189,0,.354,1.033,.401,.069,-.27)
block(rub,3.017,-.24,0,.146,1.125,.442,.053,-.27)
for s in (-1,1):
    block(edge,2.838,-.135,.204*s,.236,.768,.036,.057,-.27)
    stud(2.783,.113,s*.224,.056)
    for i in range(3):
        block(ink,2.845+i*.023,-.128-i*.089,.226*s,.129,.042,.018,0,-.27)
    block(gold,2.914,-.392,.226*s,.142,.061,.018,0,-.27)
finish('PDW',.014)
# Clear sight frame and low irons
slab(ink,.341,.649,.855,.168,.456,.05)
slab(steel,.33,.711,.62,.105,.393,.028)
# A stepped enamel cartouche on the rear face. Keep the centre unobstructed.
slab(edge,.778,.647,.055,.135,.408,.041)
slab(gap,.808,.647,.016,.088,.328,.027)
slab(steel,.817,.647,.013,.034,.234,.012)
for i in (-1,0,1):
    cross(gold,.827,.012,[(.615,.052*i-.024),(.615,.052*i+.004),
                           (.679,.052*i+.024),(.679,.052*i-.004)])
for s in (-1,1):
    block(ink,.275,.931,.196*s,.34,.48,.067,.044,-.306)
    block(edge,.255,.977,.232*s,.223,.327,.025,.048,-.306)
    block(ink,.233,1.017,.247*s,.143,.16,.016,.042,-.306)
    # Rear facets frame the sight without crossing the clear central channel.
    block(steel,.435,.953,.197*s,.035,.324,.078,.012,-.306)
    block(gap,.454,.957,.197*s,.013,.25,.054,0,-.306)
    block(gold,.464,.984,.197*s,.012,.121,.032,0,-.306)
    for x in (.02,.633):stud(x,.643,.234*s)
    disc(ink,.343,.83,.246*s,.117,.097,16)
    disc(steel,.343,.83,.308*s,.016,.064,16)
    block(gap,.343,.83,.32*s,.081,.016,.01)
    block(gold,.496,.884,.197*s,.014,.031,.032,0,-.306)
slab(ink,.194,1.181,.333,.097,.457,.044)
slab(edge,.203,1.197,.357,.072,.385,.031)
slab(rub,.212,1.22,.268,.031,.228,.012)
finish('Reflex',.012)
for x in (-2.794,1.07):slab(ink,x,.644,.254,.155,.374,.048)
for s in (-1,1):
    block(ink,1.074,.787,s*.119,.122,.196,.099,.027)
    block(white,1.138,.834,s*.104,.014,.034,.04)
block(ink,-2.807,.773,0,.106,.19,.051)
block(gold,-2.753,.855,0,.016,.044,.046)
finish('Irons')
# bpy.ops.export_scene.gltf( marks the end of the archived 001A proof section.
if bpy:
    bpy.ops.export_scene.gltf(filepath=str(base/'kestrel.glb'),export_format='GLB',export_apply=True,export_yup=True,export_cameras=False)

# WMF-R003 · Optional enamel badges, mirrored across the ribbed lower panel.
# The original master above remains an independent, undecorated export.
for badge in ('Vector','Horizon'):
    for s in (-1,1):
        def tile(m,x,y,z,w,h,d,c=0):
            block(m,-.807+x+.196*y,-1.012+y,z*s,w,h,d,c,.196)
        tile(ink,0,0,.221,.59,.535,.028,.057)
        tile(steel,0,0,.237,.555,.497,.012,.05)
        tile(gap,0,0,.244,.505,.447,.011,.044)
        if badge=='Vector':
            # Two folded chevrons and an ivory index.
            for i,m in enumerate((gold,white)):
                y=.087-i*.161
                pts=[(0,y+.096),(.188,y-.004),(.188,y-.091),(0,y+.009),
                     (-.188,y-.091),(-.188,y-.004)]
                side(m,.253*s,.012,[(-.807+x+.196*t,-1.012+t) for x,t in pts])
        else:
            disc(gold,-.797,-.95,.253*s,.012,.124,16)
            tile(ink,0,-.064,.256,.44,.074,.018,.008)
            for i in range(2):
                tile(white,0,-.064-.079*i,.253 if i else .268,.384-.112*i,.036,.012,.009)
    finish(badge,0)
if bpy:
    bpy.ops.export_scene.gltf(filepath=str(base/'kestrel-workshop.glb'),export_format='GLB',export_apply=True,export_yup=True,export_cameras=False)
