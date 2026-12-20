import bpy,mathutils,sys
tern="--tern" in sys.argv
swift="--swift" in sys.argv
osprey="--osprey" in sys.argv
heron="--heron" in sys.argv
from pathlib import Path
base=Path(__file__).resolve().parents[1]/'build'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(base/'check'/('CrownArc.glb' if osprey else 'BeaconSled.glb' if heron else 'ArchLoop.glb' if swift else 'HaloSweep.glb' if tern else 'FieldReflexShort.glb')))
# Slate backdrop catches soft shadows from the model.
bpy.ops.mesh.primitive_plane_add(size=50, location=(.165,0,0),rotation=(0,-1.57079633,0))
bg=bpy.data.materials.new('Studio slate');bg.use_nodes=True
bg.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.022,.031,.043,1)
bg.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.92
bpy.context.object.data.materials.append(bg)
sc=bpy.context.scene
sc.world=bpy.data.worlds.new('studio')
sc.world.color=(.17,.19,.225)
sc.render.engine='CYCLES'
sc.cycles.samples=32;sc.cycles.use_denoising=False
sc.render.resolution_x=1440;sc.render.resolution_y=930 if tern or swift or heron or osprey else 704
sc.render.resolution_percentage=100
for p,k,c in [((-1.2,0,1.5),55,(1,.96,.89)),((.08,.4,.9),34,(.78,.91,1)),((-.7,1,0),18,(1,.81,.58))]:
    bpy.ops.object.light_add(type='AREA',location=p)
    o=bpy.context.object;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
    o.data.energy=k;o.data.size=1.1;o.data.color=c
if osprey:
    location,pivot,lens=(-.935,.425,.29),(0,.056,-.023),55
elif heron:
    location,pivot,lens=(-.90,.424,.309),(0,.055,-.02),55
elif swift:
    location,pivot,lens=(-1.03,.46,.31),(0,.057,-.025),51
elif tern:
    location,pivot,lens=(-1.08,.43,.36),(0,.04,-.015),51
else:
    location,pivot,lens=(-1.27,.526,.32),(0,0,-.029),55
bpy.ops.object.camera_add(location=location)
o=bpy.context.object;o.rotation_euler=(mathutils.Vector(pivot)-o.location).to_track_quat('-Z','Y').to_euler()
o.data.lens=lens;sc.camera=o
sc.render.filepath=str(base/('Osprey.png' if osprey else 'Heron.png' if heron else 'Swift.png' if swift else 'Tern.png' if tern else 'Kestrel.png'));bpy.ops.render.render(write_still=True)
