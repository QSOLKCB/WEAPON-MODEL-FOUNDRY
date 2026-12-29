"""Independently verify the colour and response PNGs after GLB import.
Run after bun tests/texture.mjs. Optionally pass -- PATH_TO_LAB3D.
"""
from array import array
import hashlib
import json
from pathlib import Path
import struct
import subprocess
import sys
import zlib
import bpy

root = Path('build/textures').resolve()
args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
width, height = 512, 256


def rgba(png):
    assert png[:8] == b'\x89PNG\r\n\x1a\n'
    i, chunks = 8, {}
    while i < len(png):
        n, kind = struct.unpack_from('>I4s', png, i)
        chunks[kind] = png[i+8:i+8+n]
        assert zlib.crc32(kind+chunks[kind]) == struct.unpack_from('>I', png, i+8+n)[0]
        i += 12+n
    indexed = b'PLTE' in chunks
    assert struct.unpack('>IIBBBBB', chunks[b'IHDR']) == (width, height, 8, 3 if indexed else 2, 0, 0, 0)
    rows = zlib.decompress(chunks[b'IDAT'])
    stride = (1 if indexed else 3)*width+1
    assert len(rows) == height*stride and not any(rows[::stride])
    data = b''.join(rows[i+1:i+stride] for i in range(0, len(rows), stride))
    if indexed:
        palette = chunks[b'PLTE']
        data = b''.join(palette[i*3:i*3+3] for i in data)
    assert len(data) == width*height*3
    return b''.join(data[i:i+3]+b'\xff' for i in range(0, len(data), 3))


def centre(pixels, channel, srgb=False):
    def component(offset):
        v = pixels[offset*4+channel]/255
        if not srgb:
            return v
        return v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4
    return sum(component(y*width+x) for x in (255, 256) for y in (127, 128))/4


for name, role in [('Vector', 'Cerakote'), ('Tern', 'coat')]:
    path = root/(name+'.glb')
    raw = path.read_bytes()
    n, = struct.unpack_from('<I', raw, 12)
    doc = json.loads(raw[20:20+n])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert bpy.ops.import_scene.gltf(filepath=str(path)) == {'FINISHED'}
    objects = {o.name for o in bpy.context.scene.objects}
    assert objects == {node['name'] for node in doc['nodes']}
    if name == 'Tern':
        for pivot in ('Tern_Wrist', 'Tern_Hinge'):
            tracks = bpy.data.objects[pivot].animation_data.nla_tracks
            assert {t.name for t in tracks} == {'Inspect', 'Equip', 'Idle', 'Reload'}
    inputs = bpy.data.materials[role].node_tree.nodes['Principled BSDF'].inputs
    rough, metal = (inputs[key].links[0] for key in ('Roughness', 'Metallic'))
    assert rough.from_node == metal.from_node
    assert rough.from_socket.name == 'Green' and metal.from_socket.name == 'Blue'
    images = [inputs['Base Color'].links[0].from_node.image, rough.from_node.inputs[0].links[0].from_node.image]
    pixels = []
    assert len(doc['images']) == 2
    for i, image in enumerate(images):
        desc = doc['images'][i]
        assert 'uri' not in desc and desc['mimeType'] == 'image/png'
        view = doc['bufferViews'][desc['bufferView']]
        offset = 28+n+view['byteOffset']
        png = raw[offset:offset+view['byteLength']]
        channel = ['Colour', 'Packed'][i]
        assert png == (root/f'{name}-{channel}.png').read_bytes()
        expected = rgba(png)
        assert tuple(image.size) == (width, height) and image.packed_file
        assert image.colorspace_settings.name == ('Non-Color' if i else 'sRGB')
        # Blender presents rows bottom up. Compare every channel in file order.
        values = array('f', [0])*len(expected)
        image.pixels.foreach_get(values)
        actual = bytes(round(v*255) for v in values)
        stride = width*4
        assert expected == b''.join(actual[y*stride:(y+1)*stride] for y in reversed(range(height)))
        pixels.append(expected)
    triangles = sum(len(o.data.loop_triangles) for o in bpy.context.scene.objects if o.type == 'MESH')
    if args:
        result = json.loads(subprocess.check_output([args[0], 'validate', str(path)]))
        assert result['ok']
        info = result['result']['info']
        assert info['triangles'] == triangles
        assert [x['rgbaSHA256'] for x in info['images']] == [hashlib.sha256(b).hexdigest() for b in pixels]
        mat = next(m for m in info['materials'] if m['name'] == role)
        assert mat['maps']['baseColorTexture']['srgb'] and not mat['maps']['metallicRoughnessTexture']['srgb']
        sample = mat['sample']
        for i in range(3):
            assert abs(sample['baseColor'][i]-centre(pixels[0], i, True)) < 1e-5
        for i, key in enumerate(['roughness', 'metallic'], 1):
            assert abs(sample['lit'][key]-centre(pixels[1], i)) < 1e-5
        print('3DLab centre', sample)
    print('Texture audit', name, bpy.app.version_string, triangles, 'triangles, both maps matched')
