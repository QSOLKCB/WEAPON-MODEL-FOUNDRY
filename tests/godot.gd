# Optional independent import. No project, editor cache or external resource path.
extends SceneTree

func inspect(path: String) -> bool:
    var loader = GLTFDocument.new()
    var state = GLTFState.new()
    state.handle_binary_image = GLTFState.HANDLE_BINARY_EMBED_AS_UNCOMPRESSED
    if loader.append_from_buffer(FileAccess.get_file_as_bytes(path), "", state) != OK:
        return false
    var scene = loader.generate_scene(state)
    var parts = ["Body", "Bridge", "Field", "Fore", "Grip", "Magazine", "Reflex", "Short"]
    var count = 0
    var colour = false
    var patterned = false
    for obj in scene.get_children():
        if not (obj is MeshInstance3D or obj is ImporterMeshInstance3D) or not parts.has(str(obj.name)) or not obj.transform.is_equal_approx(Transform3D.IDENTITY):
            return false
        parts.erase(str(obj.name))
        var mesh = obj.mesh.get_mesh() if obj is ImporterMeshInstance3D else obj.mesh
        for i in mesh.get_surface_count():
            var arrays = mesh.surface_get_arrays(i)
            count += arrays[Mesh.ARRAY_INDEX].size() / 3
            var mat = mesh.surface_get_material(i)
            if arrays[Mesh.ARRAY_COLOR] != null:
                if not mat.vertex_color_use_as_albedo:
                    return false
                colour = true
            if mat.albedo_texture:
                if mat.albedo_texture.get_size() != Vector2(256,128) or arrays[Mesh.ARRAY_TEX_UV] == null:
                    return false
                patterned = true
    scene.free()
    print(path.get_file(), " triangles ", count, " vertex paint ", colour, " texture ", patterned)
    return parts.is_empty() and count == 21796 and colour == path.get_file().contains("-worn") and patterned == path.get_file().begins_with("Kintsugi")

func _initialize():
    var files = OS.get_cmdline_user_args()
    if files.is_empty():
        quit(1)
        return
    for path in files:
        if not inspect(path):
            push_error(path)
            quit(1)
            return
    quit()
