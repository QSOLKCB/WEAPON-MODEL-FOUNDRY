# WMF-R008 · The Interchange

[Workshop](../README.md#exchange-a-design) · [Package controls](r008/panel.jpg) · [Art guide](../art/README.md#send-a-project) · [ZIP checksums](r008/ZIP-SHA256SUMS)

An artist can carry one design between offline tools. Open the original ZIP in Foundry for the editable design, open it in 3DLab for inspection and playback, or extract individual GLBs for Blender, Godot and Three.js. The existing nine families, 40 silhouettes, 600 base combinations, optional badges and historical handoffs are unchanged.

![Three matched views in Foundry and the independent GLTFLoader path](r008/matched.jpg)

## Package contract

The [panel](../package-panel.js) shows the active level, numbered files, triangle counts, rounded KiB and exact ZIP bytes. All levels are included by default. The one-level option uses the selected detail. Tern can add one animated file per level alongside each static file. Selecting **Keep this shot and camera settings** captures the current pose when the preview is made. Pause first for repeatability. A crossfade must finish or be scrubbed before saving a shot.

[Interchange](../interchange.js) builds a standard `3dlab.portable/1` ZIP with a `3dlab.project/1` studio scene. The workshop needs no 3DLab installation. The [stored ZIP profile](../archive.js) uses fixed ASCII paths and 1980-01-01 timestamps. Read its files in this order.

| Location | Consumer contract |
| --- | --- |
| `manifest.json` | Zero-based `selected`, `showModel`, SHA-256 of the project and one record per GLB. Each record has a numbered path, short display name, original `asset` filename, level, motion flag, optional playback pose, byte count and SHA-256. |
| `project.json` | Stock studio settings with `wmf.format` equal to `wmf-interchange/1`, attribution and Apache licence. `wmf.source` is a complete preset or shot. `wmf.detail` records the current level. `wmf.levels` holds each level's vertex, triangle and primitive totals and rest bounds and material roles per part. |
| `models/01.glb` through at most `models/06.glb` | One self-contained glTF 2.0 binary per selection. Multiple levels run Close, World, Distant. Within each level the static file comes first. Only one file needs to be loaded in a game. |

The default project opens the current detail in 3DLab, preferring the animated file if present. A Tern shot supplies the clip index and seconds for playback. 3DLab uses its own lighting and camera. The optional `wmf.camera` exists only for a first-person shot. It names the static companion by the original filename. Match it to `manifest.models[].asset` and load that entry's `path`. Use the [camera example](WMF-R007.md#threejs-consumer) for either companion, applying the clip pose separately to an animated model. No environment, camera, time or render scale changes the GLB bytes.

The model uses right-handed metre coordinates, +Y up, local −Z forward. All bounds use rest geometry in this frame. Static nodes have identity transforms. Painted colour uses sRGB. Packed green drives roughness and blue drives metallic as linear data. Red is a paint mask. [Material notes](../art/README.md#painted-coats) cover the common UVs, clamp sampling and vertex wear.

### Restoring safely

Keep the original ZIP. Foundry imports the validated source using installed artwork. It does not ingest edited GLBs or execute the project. Saving again from 3DLab serialises its own supported project fields and drops the extra Foundry recipe. Store external edits separately. Rebuilds against future masters may differ.

Foundry accepts up to six 2 MiB models and two 256 KiB JSON files, with 4 KiB allowance for headers. The source still has a 16 KiB limit. Fixed path order, local headers, CRCs, central directory, footer, sizes and SHA-256 are checked before source restoration. Digests detect transfer damage. They do not authenticate an author or prove that a rehashed replacement model matches the design. Web Crypto needs the offline file, localhost or HTTPS. Ordinary GLB and preset export remain available independently.

The [Bun fixture](../tests/package.mjs) damages headers, CRCs and the directory, truncates the archive, changes a path, alters a model with a fresh CRC, rehashes an incompatible Tern part, interrupts packing and changes family during hashing. It checks recovery of the selected level and containment of stale data. The [browser fixture](../tests/package_browser.py) verifies the previous shot survives a rejected ZIP. Option changes invalidate pending previews. Standard undo history covers design changes as for a loaded preset.

## Independent verification

[Bun](../tests/package.mjs) produced 12 packages containing 36 static and six animated GLBs. Nine default designs cover every family. Additional cases are Field / Reflex / Short Kintsugi with wear 80 and seed 501, [Vector](r007/Vector.studio.json) with Slipstream paint and [Isobar](r007/Tern.studio.json) with edited Tern keys. The last two select World. Each packaged model matched its direct export. All [31 previously recorded GLBs](r006/GLB-SHA256SUMS) were also matched to the published masters.

| Import path | Checks that passed |
| --- | --- |
| [Blender 4.3.2](../tests/package_blender.py) | Python ZIP reader and SHA-256, all 42 imports, part bounds after basis change, material names, triangle totals, static identity, packed images decoded and row-corrected against live RGBA hashes, sRGB and Non-Color assignment, G/B connections and imported actions. |
| [Three.js r169 GLTFLoader](../tests/package_three.js) | All 42 decoded files compared to live position, index, normal, UV and vertex colour arrays, material colours, factors, map assignment, colour space and flip. AnimationMixer sampled imported tracks. Five view pairs rendered on each of two backends. |
| [Godot 4.8 stable 6b1d9928d](../tests/package_godot.gd) | ZIPReader and GLTFDocument, all 42 files. Named parts, bounds, roles, triangles, vertex colour use, UV presence, full decoded texture hashes, packed channel selection, wrist and hinge hierarchy and AnimationPlayer sampling. |
| 3DLab native | Built the pinned Rust CLI locally and ran `lab3d validate` on each whole ZIP. Compared vertex and triangle totals, clip counts and decoded image hashes for all 42 entries. |
| [3DLab browser](../tests/package_browser.py) | Loaded the actual Vector and Tern browser downloads offline on both backends. Checked selected slot, Tern pose at 1.25 s, four timelines and playback. All nine original GLBs downloaded again byte-for-byte. |

![Edited Tern reopened in the independent 3DLab model studio](r008/lab-Tern.jpg)

### Animation

Six animated files × four clips × six sample times × five mesh parts give **720 world matrices per importer**. The fixture samples 0%, 15.3%, 37%, 50%, 79% and 100% of each clip against live workshop transforms. The two pivots are editable nodes. `wmf.pivots` records their absolute rest positions. The hinge translation in the GLB is relative to the wrist. Blender converts +Y up to +Z up. The audit changes both world and local bases back before comparing individual matrix elements.

| Consumer | Largest absolute element difference |
| --- | ---: |
| Three.js | 0.0000001434 |
| Blender | 0.000001913 |
| Godot at 30 Hz | 0.00722250 |
| Godot at 60 Hz | 0.00481304 |
| Godot at 120 Hz | 0.00017968 |
| Godot at 240 Hz | 0.00005074 |
| Godot at 480 Hz | 0.00001427 |

**Godot import setting.** The default 30 Hz bake and a 60 Hz trial exceeded the 0.001 tolerance at intermediate times. Godot resamples the nonuniform glTF keys. With the same files, `loader.generate_scene(state, 120)` passed. The fixture accepts an optional second argument for the bake rate. A higher import rate costs additional keys. This test covers the runtime importer. Editor import presets, other versions and complete continuous-time equivalence remain unverified.

**Fixture correction.** The first comparison reported a missing Low mesh on a Halo export. Sampling immediately after choosing a family included hidden alternatives before visibility synchronised. The fixture now calls `setModel()` before collecting the five references and asserts the total sample count. No mesh was added or renamed.

### Rendering

The [matched views](r008/matched.jpg) compare a live scene with a second scene decoded by GLTFLoader. The [capture test](../tests/package_three.py) uses a private sRGB target with the workshop Neutral lights and shadows. Orbit uses yaw −0.38, elevation 0.229, zoom 1.06 and distance 1. The camera cases use the two linked shots at their stored scales. The table gives mean absolute difference across **all RGBA channels / largest single channel difference** in 8-bit units, before JPEG encoding.

| View | NVIDIA ANGLE OpenGL | SwiftShader ANGLE Vulkan |
| --- | ---: | ---: |
| Dune Close · 700 × 370 | 0 / 0 | 0 / 0 |
| Vector World · 700 × 370 | 0.0007732 / 134 | 0.0006429 / 148 |
| Vector camera · 832 × 468 | 0 / 0 | 0 / 0 |
| Isobar World Inspect · 700 × 370 | 0.0000531 / 16 | 0.00000483 / 1 |
| Isobar camera · 1280 × 720 | 0.00000163 / 1 | 0.00000082 / 1 |

The low means include the background. Some individual pixels differ substantially. The cause of every outlier has not been isolated. The images establish a matched Three.js comparison only. Distinct lighting, tone mapping, shadow sampling, native triangulation or animation resampling can change other views. Blender and Godot were headless import tests. No cross-engine pixel identity or artistic approval is claimed.

## Cost and reproducibility

Baseline `366551a640db504a9e34ff68b11214005b3d7e01` from PR #18. Implementation through `ced51f24f60006f09ca4159aaeb6f5628b8ddf11`. The standalone grew **29,486 bytes**. The single-file GLB export stays available for small builds.

| HTML | Bytes | SHA-256 |
| --- | ---: | --- |
| WMF-R007 | 5,950,072 | `33875954672da6a5283cf41ab8bf5b6fdc3e90ad83e2afff938476f53cf6f9c2` |
| WMF-R008 | 5,979,558 | `917ad37cc48c745a05a9cf981ba3ba4010994b5c8c0e3ed72553db1592322685` |

| Fixture | Close / World / Distant triangles | Total GLB bytes | ZIP bytes |
| --- | --- | ---: | ---: |
| Kestrel Dune | 21,796 / 9,868 / 7,040 | 1,559,872 | 1,581,852 |
| Kestrel Kintsugi worn | 21,796 / 9,868 / 7,040 | 1,819,400 | 1,841,461 |
| Kestrel Vector | 19,400 / 7,628 / 6,668 | 2,324,588 | 2,348,648 |
| Tern Porcelain | 4,900 / 2,964 / 1,456 | 1,208,708 | 1,229,793 |
| Tern Isobar | 4,900 / 2,964 / 1,456 | 2,826,300 | 2,849,206 |

Tern totals include three static and three animated files. Each GLB carries its own PNGs. Initial packaging encoded them repeatedly. Sharing the two encoded arrays inside one synchronous snapshot preserved every ZIP hash and reduced painted export time. The [test](../tests/package.mjs) counts encodes and times snapshot through Blob creation, excluding disk writes. These are local observations from Bun 1.4.5, three warm-ups and 25 trials per case. System load varied.

| Fixture | Initial median ms | Final median ms | Final p95 ms | Final worst ms |
| --- | ---: | ---: | ---: | ---: |
| Kestrel Dune | 9.03 | 5.54 | 6.39 | 6.84 |
| Vector | 77.62 | 22.56 | 23.85 | 24.89 |
| Isobar | 136.97 | 23.22 | 24.81 | 25.94 |

A clean Blender 4.3.2 reconstruction reproduced the standalone, 31 prior GLBs and all 12 ZIPs. The full catalogue gates retain 600 base exports, 840 designs at three levels, 180 animated exports and the seeded transition and disposal tests. Headless Chrome 159.0.8154.107 ran on Ubuntu 26.04.1 LTS, Ryzen 9 5950X with a physical NVIDIA GeForce RTX 5060 Ti via ANGLE/OpenGL and software SwiftShader via ANGLE/Vulkan. The [Pages-path test](../tests/browser.py) uses loopback HTTP and takes the browser offline after loading. Both standalone and project-prefix tests use local resources. A live Pages deployment, visible windows, physical mobile, other browsers and GPUs and owner art review remain open.

## Reproduction

Start with the [build prerequisites](../README.md#rebuild-and-test). The workflow runs the package matrix, Blender import and offline Chrome smoke check. Godot and the pinned 3DLab build are additional local checks. Use a spare directory for 3DLab so the source checkout stays untouched.

```sh
bash check.sh
WMF_BENCH=1 bun tests/package.mjs
(cd build/exchange && sha256sum -c ../../docs/r008/ZIP-SHA256SUMS)
uv run --no-project python tests/repack.py
uv run --no-project --with playwright==1.56.0 python tests/browser.py
godot --headless --script "$PWD/tests/package_godot.gd" -- "$PWD/build/exchange"

mkdir -p build/lab
git -C ../3DLab archive 870b2ccfacd05aa6c5648a1d7191ae7381a9c019 | tar -x -C build/lab
(cd build/lab && uv run --no-project python tools/standalone.py)
cargo build --locked --release --manifest-path build/lab/cli/Cargo.toml
blender -b -t 4 --factory-startup --python-exit-code 1 -P tests/package_blender.py -- build/lab/cli/target/release/lab3d
uv run --no-project --with playwright==1.56.0 python tests/package_browser.py build/lab
uv run --no-project --with playwright==1.56.0 python tests/package_three.py build/lab
```

Set `WMF_GPU=1` on the last two commands to request hardware ANGLE on Linux. Check the reported renderer. See `build/exchange/browser/` or `build/exchange/gpu/` for the downloads, captures and `three.json`. The two browser downloads use fixture labels Vector and Tern. The latter matches `Isobar.zip` in the Bun matrix.

## Sources and attribution

Original Foundry code, models and fixtures by QSOL-IMC, [Apache-2.0](../LICENSE). [3DLab at 870b2ccfacd05aa6c5648a1d7191ae7381a9c019](https://github.com/QSOLKCB/3DLab/tree/870b2ccfacd05aa6c5648a1d7191ae7381a9c019), copyright 2026 Trent Slade and contributors, Apache-2.0. Its [NOTICE](https://github.com/QSOLKCB/3DLab/blob/870b2ccfacd05aa6c5648a1d7191ae7381a9c019/NOTICE) records upstream credits.

- Adapted `site/src/archive.js` into [archive.js](../archive.js), removing ES exports for the inline build and changing the archive error. Consulted `site/src/portable.js`, `project.js`, `motion.js`, `model.js`, `cli/src/portable.rs`, `tests/portable.py` and `godot/viewer.gd` for the wire format and consumer behaviour.
- [Studio defaults](../art/3dlab-studio.json) are the unmodified serialised output of `project('studio',initialMap,{})` from `site/src/project.js` with `initialMap` from `site/src/sim.js`. The project format includes the stock Signal Rush map and sound settings from `site/src/audio.js`. No 3DLab gameplay or audio runtime is bundled. Modified projects include the Foundry source, measurements, notice and licence.
- Three.js r169 by the three.js authors remains [MIT licensed](../vendor/three-LICENSE.txt). The optional [loader helper](../tests/offline_loader.py) uses the pinned checkout's `site/vendor/three/loaders/GLTFLoader.js` and `utils/BufferGeometryUtils.js`, verifies the local Three module bytes and redirects the relative import for a disposable offline page. Older motion and texture regression runs used the previously [recorded checkout](WMF-R007.md#sources-and-attribution). No other repository was modified.
