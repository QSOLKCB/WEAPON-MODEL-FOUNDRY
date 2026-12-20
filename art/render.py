import bpy,mathutils,sys
from pathlib import Path

# Pair each review render with its exported sample and camera.
shots={
    'Kestrel':('FieldReflexShort',(-1.27,.526,.32),(0,0,-.029),55),
    'Tern':('HaloSweep',(-1.08,.43,.36),(0,.04,-.015),51),
    'Swift':('ArchLoop',(-1.03,.46,.31),(0,.057,-.025),51),
    'Heron':('BeaconSled',(-.90,.424,.309),(0,.055,-.02),55),
    'Osprey':('CrownArc',(-.935,.425,.29),(0,.056,-.023),55),
    'Peregrine':('MeridianTruss',(-.88,.385,.235),(0,.062,.005),55),
    'Ibis':('CanopyKite',(-.96,.438,.294),(0,.065,-.024),55),
    'Kingfisher':('VaultStirrup',(-.957,.416,.286),(0,.065,-.021),55),
    'Puffin':('LanternBail',(-.96,.433,.285),(0,.055,-.024),55),
}
family=next((key for key in shots if '--'+key.lower() in sys.argv),'Kestrel')
sample,location,pivot,lens=shots[family]
base=Path(__file__).resolve().parents[1]/'build'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(base/'check'/(sample+'.glb')))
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
sc.render.resolution_x=1440;sc.render.resolution_y=704 if family=='Kestrel' else 930
sc.render.resolution_percentage=100
for p,k,c in [((-1.2,0,1.5),55,(1,.96,.89)),((.08,.4,.9),34,(.78,.91,1)),((-.7,1,0),18,(1,.81,.58))]:
    bpy.ops.object.light_add(type='AREA',location=p)
    o=bpy.context.object;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
    o.data.energy=k;o.data.size=1.1;o.data.color=c
bpy.ops.object.camera_add(location=location)
o=bpy.context.object;o.rotation_euler=(mathutils.Vector(pivot)-o.location).to_track_quat('-Z','Y').to_euler()
o.data.lens=lens;sc.camera=o
sc.render.filepath=str(base/(family+'.png'))
bpy.ops.render.render(write_still=True)
