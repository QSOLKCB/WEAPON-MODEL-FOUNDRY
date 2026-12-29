"""Build a WMF-002 workshop master and variant proofs from reviewed JSON with Blender 4.3.2."""
from pathlib import Path
import sys, json
import bpy
import bmesh

root=Path(__file__).resolve().parents[1]
kit=root/'handoff/002A'
sys.path.insert(0,str(kit))
from model import read,parts,colours,job

if not bpy.app.background:
    raise RuntimeError('Run in a new background Blender process')
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
profiles={'--swift':'002B','--heron':'002C','--osprey':'002D','--puffin':'002E','--kingfisher':'002F','--ibis':'002G','--peregrine':'002H'}
if args and args[0] in profiles:
    job=json.loads((root/'handoff'/profiles[args[0]]/'job.json').read_text())
    args=args[1:]
common,variants,names=parts(job)
family=Path(job['source']).stem
if len(args)>1:
    raise SystemExit('Pass one path to a JSON art file')
meshes=read(args[0] if args else root/'art'/job['source'],job)
# Metallic / roughness, in linear units. Keep the submitted palette.
response={'coat':(.14,.45),'edge':(.30,.38),'steel':(.76,.29),'ink':(.36,.39),
          'rubber':(0,.82),'signal':(.08,.31),'dark':(.08,.69),'white':(.05,.54)}
out=root/'build'/family
out.mkdir(parents=True,exist_ok=True)
for pair in [*variants, names[len(common):]]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    palette={}
    for role,value in colours.items():
        mat=bpy.data.materials.new(role)
        mat.use_nodes=True
        slots=mat.node_tree.nodes['Principled BSDF'].inputs
        slots['Base Color'].default_value=[(c/255)**2.2 for c in bytes.fromhex(value)]+[1]
        slots['Metallic'].default_value,slots['Roughness'].default_value=response[role]
        palette[role]=mat
    for name in common+pair:
        verts,faces,roles=[],[],[]
        for role,(left,right) in meshes[name]:
            n=len(left)
            a=list(range(len(verts),len(verts)+n))
            b=[i+n for i in a]
            verts.extend((-.1*z,-.1*x,.1*y) for x,y,z in left+right)
            faces.extend([a[::-1],b])
            faces.extend([a[i-1],a[i],b[i],b[i-1]] for i in range(n))
            roles.extend([role]*(n+2))
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(verts,[],faces)
        used=list(dict.fromkeys(roles))
        for role in used:mesh.materials.append(palette[role])
        for p,key in zip(mesh.polygons,roles):p.material_index=used.index(key)
        obj=bpy.data.objects.new(name,mesh)
        bpy.context.collection.objects.link(obj)
        bpy.context.view_layer.objects.active=obj
        bevel=obj.modifiers.new('Edge light','BEVEL')
        bevel.width=.001
        bevel.segments=1
        bevel.limit_method='ANGLE'
        bpy.ops.object.modifier_apply(modifier=bevel.name)
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.0000003)
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
        # Share coplanar vertices. Preserve sharp bevel boundaries.
        bm.normal_update()
        for face in bm.faces:face.smooth=True
        for edge in bm.edges:edge.smooth=edge.calc_face_angle(1)<.001
        bm.to_mesh(mesh)
        bm.free()
    if len(pair)>2:
        # Scratch submissions must never overwrite the reviewed workshop master.
        path=out/'candidate.glb' if args else root/'build'/(family+'.glb')
    else:
        path=out/(job['model'].replace(' ','-')+'-'+'-'.join(pair)+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_apply=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path))
    objs=list(bpy.context.scene.objects)
    assert len(objs)==len(common+pair) and {o.name for o in objs}==set(common+pair)
    tris=[p for o in objs for p in o.data.polygons]
    assert tris and all(len(p.vertices)==3 and p.area>=1e-14 for p in tris)
    print(job['model'],'audit',path.name,len(tris),'triangles')
