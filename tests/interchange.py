"""Independent import. Pass -- DIR LAB3D_BINARY or -- --presets [LAB3D_BINARY]."""
from collections import Counter
from pathlib import Path
import hashlib
import json
import struct
import subprocess
import sys
import zlib
import bpy

args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
presets = args[:1] == ['--presets']
folder = Path('build/presets' if presets else args[0] if args else 'build/after').resolve()


def close(a, b, delta=1e-5):
    assert len(a) == len(b) and all(abs(x-y) < delta for x,y in zip(a,b)), (a,b)


def linear(c):
    v = c/255
    return v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4


def decode(png):
    assert png[:8] == b'\x89PNG\r\n\x1a\n'
    i, chunks = 8, {}
    while i < len(png):
        length, kind = struct.unpack_from('>I4s', png, i)
        chunks[kind] = png[i+8:i+8+length]
        assert zlib.crc32(kind+chunks[kind]) == struct.unpack_from('>I',png,i+8+length)[0]
        i += 12+length
    assert struct.unpack('>IIBBBBB',chunks[b'IHDR']) == (256,128,8,3,0,0,0)
    rows = zlib.decompress(chunks[b'IDAT'])
    assert len(rows)==257*128 and not any(rows[::257])
    palette = chunks[b'PLTE']
    return b''.join(palette[k*3:k*3+3]+b'\xff' for i,k in enumerate(rows) if i%257)


def verify(path, badge_triangles=None):
    source = path.read_bytes()
    size = struct.unpack_from('<I',source,12)[0]
    doc = json.loads(source[20:20+size])
    blob = source[28+size:]
    assert doc['buffers'] == [{'byteLength':len(blob)}]
    parts = set('Body Grip Magazine Fore Bridge'.split())
    parts.update(['PDW','Irons','Sleeve',path.stem] if badge_triangles else ['Field','Reflex','Short'])
    assert doc['scenes']==[dict(nodes=list(range(len(parts))))] and doc['scene']==0
    def view(index):
        v = doc['bufferViews'][index]
        return blob[v['byteOffset']:v['byteOffset']+v['byteLength']]
    def data(index):
        a = doc['accessors'][index]
        width = dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4)[a['type']]
        fmt = '<'+str(width)+{5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']]
        values = list(struct.iter_unpack(fmt,view(a['bufferView'])[a.get('byteOffset',0):]))
        assert len(values)==a['count']
        return values
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert bpy.ops.import_scene.gltf(filepath=str(path))=={'FINISHED'}
    objects = {o.name:o for o in bpy.context.scene.objects}
    assert set(objects)==parts
    if badge_triangles:
        badge = objects[path.stem].data
        assert len(badge.loop_triangles)==badge_triangles
        assert {m.name for m in badge.materials}=={'Graphite','Titanium','Recess','Signal','Stencil'}
        assert badge.color_attributes.active_color and len(doc['images'])==1
        signal = bpy.data.materials['Signal'].node_tree.nodes['Principled BSDF']
        close(signal.inputs['Base Color'].default_value,[0.05448028,0.69387176,1,1])
    coords, count = [], 0
    normal_error = color_error = 0
    # Compare oriented triangles with their material, preserving corner attributes
    # across vertex splitting, index renumbering and cyclic rotation.
    for node in doc['nodes']:
        mesh = doc['meshes'][node['mesh']]
        assert set(node)=={'name','mesh'} and node['name']==mesh['name']
        obj = objects[node['name']]
        assert obj.parent is None
        close([v for row in obj.matrix_world for v in row],[int(i%5==0) for i in range(16)])
        expected, actual = Counter(), Counter()
        # Retain hard-edge splits for an independent corner-normal check.
        values = {}
        def triangle(role,points):
            return (role,min(tuple(points[i:]+points[:i]) for i in range(3)))
        def corner(pos,uv):
            return tuple(round(v,6) for v in pos)+tuple(round(v,4) for v in uv)
        for prim in mesh['primitives']:
            attrs = prim['attributes']
            role = doc['materials'][prim['material']]['name']
            positions = data(attrs['POSITION'])
            coords.extend(positions)
            uv = data(attrs['TEXCOORD_0']) if 'TEXCOORD_0' in attrs else [()]*len(positions)
            corners = [corner(p,t) for p,t in zip(positions,uv)]
            normals = data(attrs['NORMAL'])
            colors = data(attrs['COLOR_0']) if 'COLOR_0' in attrs else [None]*len(corners)
            for pt,normal,color in zip(corners,normals,colors):
                values.setdefault((role,pt),[]).append((normal,color))
            ids = data(prim['indices'])
            for i in range(0,len(ids),3):
                expected[triangle(role,[corners[j] for j, in ids[i:i+3]])]+=1
        m = obj.data
        for face in m.polygons:
            role = m.materials[face.material_index].name
            points = []
            for i in face.loop_indices:
                x,y,z = m.vertices[m.loops[i].vertex_index].co
                tex = ()
                if role=='Cerakote' and 'images' in doc:
                    u,v = m.uv_layers.active.data[i].uv
                    tex = (u,1-v)
                pt = corner((x,z,-y),tex)
                points.append(pt)
                x,y,z = m.corner_normals[i].vector
                def distance(pair):
                    return max(abs(a-b) for a,b in zip(pair[0],(x,z,-y)))
                pair = min(values[role,pt],key=distance)
                normal_error = max(normal_error,distance(pair))
                if pair[1] is not None:
                    paint = m.color_attributes[0]
                    index = i if paint.domain=='CORNER' else m.loops[i].vertex_index
                    for c,v in zip(paint.data[index].color,pair[1]):
                        color_error = max(color_error,abs(c-v/65535))
            actual[triangle(role,points)]+=1
        assert actual==expected,(node['name'],(expected-actual).most_common(1),(actual-expected).most_common(1))
        count += len(m.polygons)
    bounds = [[f(axis) for axis in zip(*coords)] for f in [min,max]]
    rgba = None
    for mat in doc['materials']:
        role = mat['name']
        p = mat['pbrMetallicRoughness']
        inputs = bpy.data.materials[role].node_tree.nodes['Principled BSDF'].inputs
        close([inputs[key].default_value for key in ('Metallic','Roughness')],[p['metallicFactor'],p['roughnessFactor']])
        base = inputs['Base Color']
        if 'baseColorTexture' in p:
            desc, = doc['images']
            assert 'uri' not in desc
            rgba = decode(view(desc['bufferView']))
            image = base.links[0].from_node.image
            assert image.packed_file and tuple(image.size)==(256,128) and image.colorspace_settings.name=='sRGB'
            for x,y in [(0,0),(12,23),(127,63),(128,64),(255,127)]:
                i,j = (y*256+x)*4,((127-y)*256+x)*4
                close(image.pixels[j:j+4],[c/255 for c in rgba[i:i+4]])
        elif base.is_linked:
            assert 'extras' in doc['asset'] and role in ('Graphite','Trim')
        else:
            close(base.default_value,p['baseColorFactor'])
    if len(args)>1:
        r = json.loads(subprocess.check_output([args[1],'validate',str(path)]))
        assert r['ok']
        info = r['result']['info']
        assert (info['vertices'],info['triangles'])==(len(coords),count)
        close(info['bounds']['min'],bounds[0])
        close(info['bounds']['max'],bounds[1])
        for m in info['materials']:
            p = doc['materials'][m['index']]['pbrMetallicRoughness']
            for k in ['baseColorFactor','metallicFactor','roughnessFactor']:
                assert m[k]==p[k]
            if 'baseColorTexture' in p:
                expected = [sum(linear(rgba[(256*y+x)*4+c]) for y in (63,64) for x in (127,128))/4 for c in range(4)]
                close(m['sample']['baseColor'],expected)
                assert info['images']==[dict(width=256,height=128,mimeType='image/png',rgbaSHA256=hashlib.sha256(rgba).hexdigest())]
                print('Linear centre',m['sample']['baseColor'])
    print('Max component error',normal_error,color_error)
    assert normal_error<.001 and color_error<.005
    print('Verified',path.name,len(coords),count,bounds)


if presets:
    verify(folder/'Vector.glb',248)
    verify(folder/'Horizon.glb',456)
else:
    for finish in ('Dune','Kintsugi','Dune-worn','Kintsugi-worn'):
        verify(folder/(finish+'.glb'))
