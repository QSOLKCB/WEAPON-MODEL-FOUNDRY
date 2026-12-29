# WMF-R010 · The Integration Engine

[Run the clients](../README.md#try-the-integration-clients) · [Source](../examples/src/) · [Host checks](r010/hosts.json) · [Renderer comparison](r010/comparison.jpg)

## Results

The same three exported props now run in separate Three.js, FPSJS and native WebGL 2 pages. Each can also open an individual Foundry GLB from disk. The nine original families, 40 silhouettes, 600 base configurations, Blender sources, historical handoffs and 6,020,045-byte workshop are unchanged.

![The same five views in Three.js, FPSJS and native WebGL 2](r010/comparison.jpg)

Read across each row. The Kestrel sight aperture stays centred in ADS. Tern's upper body follows the same Inspect pose. The gold line on Kingfisher's upper fork crosses a broad face with very few vertices. Lighting, highlights and the apparent brightness of the paint differ between renderers.

| Shared GLB | Level | Triangles | Bytes | Feature under review |
| --- | --- | ---: | ---: | --- |
| Kestrel C9 · Dune | Close | 21,796 | 746,776 | Field / Reflex / Short framing and sight opening |
| Tern P4 · Isobar | World | 2,964 | 472,268 | [Edited keys and painted surface](r007/Tern.studio.json), wrist and hinge |
| Kingfisher K7 · Kintsugi | Distant | 1,076 | 117,460 | Fork silhouette, livery and 45% wear |

The [builder](../examples/build.mjs) uses the actual published workshop module to export the samples and derive per-optic rigs. The clients share a [bounded reader](../examples/src/asset.js), [session owner](../examples/src/session.js), interface and the existing [Quay 07 illustration](../backplate.js). They run without the workshop, other checkouts or any runtime installation. They are rendering examples. The host owns input, simulation, timing policy, hit detection and camera movement through the world. The model never updates game rules.

## Asset contract

- The rest frame is right-handed, in metres, +Y up and −Z forward. Leave the model at identity. Draw the world first, then clear depth for an independent presentation camera or use a separate transparent canvas. The backdrop uses a 68° vertical lens. The model uses the selected optic's [default camera calibration](../framing.js), 58° Hip and 40° ADS before aspect compensation, 0.002–12 m clipping and 260 ms travel. The lens uses display aspect even at 65% drawing resolution.
- The generator's family ID and the named parts identify the rig. Each included mesh retains its part name and material groups. Kestrel roles are Graphite, Cerakote, Trim, Recess, Titanium, Signal, Stencil and Elastomer. The profile families use coat, edge, steel, ink, rubber, signal, dark and white. Bind by name. Material order may change.
- Indexed triangles use float positions, normals and optional UVs. Use linear base factors and normalised linear vertex tint. Sample base colour as sRGB. The optional second PNG is linear with roughness in green and metalness in blue. Keep the first row at the glTF UV origin. The embedded map sizes are 256 × 128 for a livery or 512 × 256 for each painted channel.
- Tern's optional rigid hierarchy uses `Tern_Wrist` at (0, −0.078, 0.108) and `Tern_Hinge` at (0, −0.016, −0.202) in rest space. The hinge is a child of the wrist. Its local translation is the difference between those pivots. The front attaches to the hinge. Counter-translations on the meshes preserve rest geometry. Evaluate the LINEAR tracks for Inspect, Idle, Equip and Reload in seconds. Rotations are XYZW quaternions with shortest-arc interpolation.
- The examples accept the current self-contained WMF GLB subset up to 4 MiB, 50,000 triangles and 100,000 vertices, including badge and painted designs. Keep files as exported. A renamed file still works. Foreign hierarchies, general-purpose glTF extensions, sidecar camera overrides, external images, project ZIPs and skeletal animation are outside this reader's scope.

## Using the adapters

The page owns its renderer and [keeps only the latest selection](../examples/src/main.js). Use the following pattern in a served ES module or package the same imports for disk use. The [sample script](../examples/samples.js) supplies `wmfSamples.profiles`. Map `three` to the repository's local r169 module if using the Three adapter.

```js
import {session} from './examples/src/session.js';
import {client} from './examples/src/webgl2.js';

const props = session(client(canvas), wmfSamples.profiles);
async function select(file) {
  const changed = await props.open(file.arrayBuffer().then(b => new Uint8Array(b)));
  if (changed) props.render(canvas.clientWidth / canvas.clientHeight, 0);
}
// Render again after resize or when advancing the presentation clock.
// props.render(aspect, 1)                    ADS
// props.render(aspect, 0, 'Inspect', 1.25)   Tern at 1.25 seconds in Hip
// props.render(aspect, null)                 studio framing
// props.clear()                              release the asset, keep the client
// props.dispose()                            close the client
```

Set drawing-buffer dimensions before drawing. Check upload size before reading a file, as the example page does. A new selection stages decoded images and resources before retiring the previous model. A later request supersedes an earlier decode. Release closes bitmaps, drops the active instance and invalidates pending work. A restored context rebuilds from the active source.

| Client | Integration |
| --- | --- |
| [Three.js](../examples/src/three.js) | Builds BufferGeometry, MeshStandardMaterial, a node hierarchy and AnimationMixer tracks. The page uses [applyViewCamera](../presentation.js). Pass an existing r169 renderer as the second argument to `client(canvas, renderer)` for a host-owned second pass. It preserves colour, uses the host viewport, clears depth, restores autoClear and leaves the renderer alive. |
| [FPSJS](../examples/src/fpsjs.js) | Uses the Proving Ground MeshAtlas and MeshPainter with the pinned VANILLAJS WebGL 1 renderer and FPSJS shader linker. Expands indices into XYZ/RGB draw ranges. A parallel normal/UV buffer and per-pixel colour and response sampling retain detail. Highlights use a compact gloss approximation. |
| [WebGL 2](../examples/src/webgl2.js) | Uses indexed vertex arrays, sRGB and linear texture formats, hemisphere lighting and a GGX specular term. No Three.js runtime. This client and FPSJS evaluate [rigid transforms and lens math](../examples/src/pose.js) with the pinned VANILLAJS math helpers. |

### The missing gold seam

An early FPSJS implementation sampled the coat once per vertex. The export was correct and the silhouette matched, but most gold seams vanished between vertices. The corrected pass carries the original UVs to the fragment shader. A regression fixture counts both gold and blue pixels inside the upper fork at 832 × 468. The RTX capture had 157 gold and 1,491 blue pixels there. The checks require more than 50 and 700 respectively.

| First FPSJS pass | Textured FPSJS pass |
| --- | --- |
| ![Gold seams missing from the upper fork](r010/vertex-only.jpg) | ![Gold pattern restored across the fork](r010/textured.jpg) |

## Verification

The [Bun suite](../tests/integration.mjs) checks 600 Close exports and 80 reduced variants, 1,800 view matrices and 120 animated part transforms. The peak absolute matrix difference was 4.04 × 10⁻⁷ or less. Malformed fixtures include external resource references, invalid accessor sizes, non-finite positions, broken indices, missing primitives, bad normals, cycles and invalid clip bindings. Stale loads and upload failures leave the last valid selection intact.

The [browser suite](../tests/integration_browser.py) opens all nine families in each client, switches view and scale, exercises playback, rejects a damaged file, restores a lost context and checks links under a local Pages prefix. The [readbacks](../tests/client_probe.js) compare coverage at alpha ≥ 128 before compositing. Three-way mask intersection divided by union was 1.000 on the five displayed cases in both tested environments. This measures the projected silhouette. It does not imply identical colours or driver behaviour.

Headless Chrome 159.0.8154.107 ran on an AMD Ryzen 9 5950X host with [NVIDIA GeForce RTX 5060 Ti via ANGLE OpenGL](r010/nvidia.json) and [software SwiftShader](r010/swiftshader.json). Instrumentation tracked WebGL create/delete calls and ImageBitmap close calls independently of the adapters. After warm-up the hardware run issued 350 seeded selections per client at 320 × 180. Software ran 18 each. Counts stayed stable for each model. All releases returned to zero model buffers, vertex arrays and open bitmaps.

| Hardware run | Median ms | p95 ms | Max ms | Retained after asset release |
| --- | ---: | ---: | ---: | --- |
| Three.js | 8.3 | 11.8 | 17.6 | Four renderer default textures |
| FPSJS | 6.0 | 14.4 | 20.9 | Two renderer programs |
| WebGL 2 | 4.2 | 7.8 | 11.3 | One renderer program |

The timings cover a selection from memory, validation, image decode, setup and submission of one draw. They include repeated choices and exclude disk access and GPU completion. They are local observations under concurrent test load. The counters establish API ownership only. Physical driver memory and frame pacing were not measured.

## Host checks and attribution

[The optional harness](../tests/hosts.py) reads pinned files with Git into a temporary directory. After loading the host modules and eight reference GLBs over loopback, it disables networking and [exercises the selected interfaces](../tests/hosts.js). [Recorded results](r010/hosts.json) cover the following repositories. No changes were made to the other projects.

| QSOLKCB source and exact revision | Scope and result |
| --- | --- |
| FPSJS `f0cc54bb5b9df01b3a65ea1c90f3cbedb43050e12c1107b0c112890bff8862e7` | Inspected `modules/proving-ground/render.js`, `viewmodel.js` and `modules/materials/pass.js`. Copied `modules/proving-ground/mesh.js` and `modules/materials/program.js` verbatim. Verified those files and both vendored support modules against the pinned tree. |
| VANILLAJS `9d95d74b355ec17add32db0b55f0f71130f9c004` and `3c2940176c20891fcd4c6e6d92d668872c76011f` | The first supplies `modules/math/index.js` and `modules/render-webgl/index.js` via FPSJS v1.0.0. The second supplied `modules/render-lit/index.js` and math for an independent check. The lit renderer accepted expanded geometry and material factors, drew 40, 29 and 28 groups and freed all meshes. Its minimum near plane is 0.01 m. This check omits texture sampling and animation. |
| RailShooterLab `9abb67ab8183ce1067499bd8329e25ed7935f4ba` | Ran `tools/foundry.py . --check` and the existing `site/src/arsenal.js`, `mesh.js` and `foundry.js` path. For its eight mounts, 1,765 distinct profile points across the models found a YZ match within 0.000002 m. Map (x, y, z) to (x, −y, centreZ − z) at metre scale. Exclude grips and rear assemblies on the four vehicle mounts. This compares shared Distant outlines. The host retains its own lamps, bevels and palette. |
| PhaseOne `ef4878c1a17a3562379dc45ac30e4d7e9429f608` | Reviewed `scripts/art/tide.py`, `src/web/breakwater.js` and `src/web/inductor.js`. Its `src/web/vendor/loaders/GLTFLoader.js` matched the three rest bounds within 10⁻⁶ m and clip counts. A borrowed renderer kept its background during the overlay pass and drew the original inductor after the Foundry client shut down. |

Original art, example code and QSOL-IMC host sources use [Apache-2.0](../LICENSE). See [client attribution](../examples/NOTICE), [FPSJS notice](../examples/vendor/fpsjs/NOTICE), [VANILLAJS notice](../examples/vendor/fpsjs/vendor/vanillajs/NOTICE) and the existing [Three.js MIT licence](../vendor/three-LICENSE.txt). The packer only changes import specifiers in copied modules. The other host modules are used for checks and remain outside the distribution.

## Reproduction

Baseline after PR #20 was `d81a7ff42001e6aa549200ef1779d24fb6ecfcdd`. Client implementation through `ea198be410a0c40d3336c94a36a7455dae3e8ab6`. Local verification used Bun 1.4.5, Blender 4.3.2 and Playwright 1.56.0. Start at the repository root.

```sh
bash check.sh
bun examples/build.mjs
(cd examples && sha256sum -c SHA256SUMS)
bun tests/integration.mjs
uv run --no-project --with playwright==1.56.0 python tests/integration_browser.py
WMF_GPU=1 WMF_STRESS=1 uv run --no-project --with playwright==1.56.0 python tests/integration_browser.py
```

For the optional host checks supply a parent folder containing local Git clones named FPSJS, VANILLAJS, RailShooterLab and PhaseOne with the pinned objects available.

```sh
uv run --no-project --with playwright==1.56.0 python tests/hosts.py ..
```

The [published pages](../examples/SHA256SUMS) share a local 1,787,228-byte sample script. The builder also writes these self-contained copies under `build/clients/`. Keep them together for switching between renderer links.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| three.html | 2,761,440 | `8357a3dbbd18cf591b3d8d49a2c888c6216232f8b450dac98d5d37455328cc5e` |
| fpsjs.html | 1,870,093 | `d4884aa65520a58667176a17ef1493f1e27a8db3b2d06a65ca43a4df2a5d70c5` |
| webgl2.html | 1,853,042 | `3dc49bc090ed258af6fe6e530d9e1774faa37e6cef0643655139f75d1e33c00c` |

**Outstanding review.** The tests cover selected consumer modules in isolation. End-to-end game builds, physical mobile devices, visible browser windows, additional GPUs and browsers, deployed Pages and artistic acceptance remain open. WMF-R011 remains a proposal.
