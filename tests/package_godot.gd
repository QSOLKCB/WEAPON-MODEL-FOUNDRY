# Godot 4.8. Read package.mjs fixtures directly from ZIP into GLTFDocument.
extends SceneTree

var peak := 0.0
var matrices := 0
var files := 0
var bake_fps := 120

func pixels(texture, expected) -> bool:
    if texture == null or texture.get_size() != Vector2(expected.width, expected.height):
        return false
    var image = texture.get_image()
    image.clear_mipmaps()
    image.convert(Image.FORMAT_RGBA8)
    var hash = HashingContext.new()
    hash.start(HashingContext.HASH_SHA256)
    hash.update(image.get_data())
    return hash.finish().hex_encode() == expected.rgba

func vec(values) -> Vector3:
    return Vector3(values[0], values[1], values[2])

func inspect(obj, stats, maps, poses) -> bool:
    var triangles := 0
    var textured := false
    for part in stats.parts:
        var node = obj.find_child(part, true, false)
        if not (node is MeshInstance3D or node is ImporterMeshInstance3D):
            return false
        var mesh = node.mesh.get_mesh() if node is ImporterMeshInstance3D else node.mesh
        var box = mesh.get_aabb()
        var expected = stats.parts[part]
        if box.position.distance_to(vec(expected.min)) > 0.00001 or box.end.distance_to(vec(expected.max)) > 0.00001:
            return false
        if not poses and not node.global_transform.is_equal_approx(Transform3D.IDENTITY):
            return false
        var roles = expected.roles.duplicate()
        for i in mesh.get_surface_count():
            var arrays = mesh.surface_get_arrays(i)
            triangles += arrays[Mesh.ARRAY_INDEX].size() / 3
            var mat = mesh.surface_get_material(i)
            if not roles.has(mat.resource_name):
                return false
            roles.erase(mat.resource_name)
            if arrays[Mesh.ARRAY_COLOR] != null and not mat.vertex_color_use_as_albedo:
                return false
            if not maps.is_empty() and mat.resource_name == maps[0].role:
                if arrays[Mesh.ARRAY_TEX_UV] == null or not pixels(mat.albedo_texture, maps[0]):
                    return false
                if maps.size() == 2:
                    if not pixels(mat.roughness_texture, maps[1]) or not pixels(mat.metallic_texture, maps[1]):
                        return false
                    if mat.roughness_texture_channel != BaseMaterial3D.TEXTURE_CHANNEL_GREEN or mat.metallic_texture_channel != BaseMaterial3D.TEXTURE_CHANNEL_BLUE:
                        return false
                textured = true
        if not roles.is_empty():
            return false
    var players = obj.find_children("*", "AnimationPlayer", true, false)
    if triangles != stats.triangles or textured == maps.is_empty():
        return false
    if not poses:
        return players.is_empty()
    if players.size() != 1 or obj.find_child("Tern_Hinge", true, false).get_parent().name != "Tern_Wrist":
        return false
    var player = players[0]
    for clip in poses:
        if not player.has_animation(clip):
            return false
        player.play(clip)
        for sample in poses[clip]:
            player.seek(sample.seconds, true)
            for part in sample.parts:
                var m = obj.find_child(part, true, false).global_transform
                var columns = [m.basis.x, m.basis.y, m.basis.z, m.origin]
                for c in range(4):
                    for r in range(3):
                        peak = max(peak, abs(columns[c][r] - sample.parts[part][4*c+r]))
                matrices += 1
        player.stop()
    return true

func audit():
    var args = OS.get_cmdline_user_args()
    var folder = args[0]
    if args.size() > 1:
        bake_fps = int(args[1])
    var refs = JSON.parse_string(FileAccess.get_file_as_string(folder + "/reference.json"))
    for label in refs:
        var zip = ZIPReader.new()
        if zip.open(folder + "/" + label + ".zip") != OK:
            quit(1)
            return
        var manifest = JSON.parse_string(zip.read_file("manifest.json").get_string_from_utf8())
        var wmf = JSON.parse_string(zip.read_file("project.json").get_string_from_utf8()).wmf
        for entry in manifest.models:
            var loader = GLTFDocument.new()
            var state = GLTFState.new()
            state.handle_binary_image = GLTFState.HANDLE_BINARY_EMBED_AS_UNCOMPRESSED
            if loader.append_from_buffer(zip.read_file(entry.path), "", state) != OK:
                quit(1)
                return
            var obj = loader.generate_scene(state, bake_fps)
            root.add_child(obj)
            var poses = refs[label].poses if entry.motion else null
            var ok = inspect(obj, wmf.levels[entry.level], refs[label].maps, poses)
            obj.free()
            if not ok:
                push_error(entry.name + " failed, peak error " + str(peak))
                quit(1)
                return
            files += 1
        zip.close()
    print(bake_fps, " Hz, ", files, " GLBs, ", matrices, " matrices, peak error ", peak)
    quit(0 if files == 42 and matrices == 720 and peak < 0.001 else 1)

func _initialize():
    audit.call_deferred()
