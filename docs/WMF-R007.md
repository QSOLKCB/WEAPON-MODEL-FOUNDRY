# WMF-R007 · The Presentation Engine

[Workshop](../README.md#preview-at-gameplay-size) · [Controls](r007/workshop.jpg) · [Four-second motion proof](r007/transition.gif) · [Tern detail comparison](r007/tern-compare.jpg) · [Art guide](../art/README.md#first-person-presentation)

**Result.** A separate first-person preview renders the current design at a chosen game resolution. The artist can change the world lens without moving the prop, scrub between Hip and ADS and save the frame, editable shot or camera calibration. The default 16:9 Hip and ADS views reproduce the existing camera transforms. The GLB keeps its original rest frame and optional animation tracks.

![Kestrel Hip, halfway and ADS, alongside a Tern consumer framing example](r007/framing.jpg)

## What changes in the view

Press **P** in Configuration. The preview starts at the current ADS endpoint if selected, otherwise Hip. **3** and **4** drive a reversible transition. Scrubbing Blend stops it. Travel defaults to 260 ms and supports 0–600 ms. A reduced-motion browser preference selects instant cuts. Sway is opt-in. Its four-second loop uses camera-local translation up to 2.4 mm horizontally and 1.6 mm vertically with 0.005 radians of roll. Its amplitude, Hip shift and Hip drop reach zero at ADS. Pausing preserves the phase. The [motion proof](r007/transition.gif) samples a 400 ms travel in each direction at 25 frames per second with a title strip and progress line.

The [camera module](../presentation.js) keeps the Hip eye and look target for each family. ADS looks down −Z through the selected optic. Smoothstep maps elapsed travel to a shared weight for eye position, shortest-path quaternion interpolation and interpolation of the half-height of the projection plane at unit depth. Changing direction retraces the curve. It does not preserve instantaneous velocity across a reversal.

The Hip setting spans 58–80° vertically and ADS 40–58°. Horizontal clearance is bounded by each family's minimum width divided by aspect ratio. Shifting Hip by up to 8% of frame width reserves room on the closer edge. Lowering it by up to 24% of frame height reserves vertical space based on the sight's downward slope. The top bar shows the **effective** vertical lens after these adjustments. The near and far distances are 0.002 and 12 metres. The whole grip and stock need not be visible. The Kestrel Open sight intentionally has an index at the centre.

The [Quay 07 backdrop](../backplate.js) is an original procedural illustration with a seeded skyline, port cranes and perspective lines. It uses a 45–95° world lens and a single cached canvas shared by A and B. The illustration has no world depth or interactive objects. Choose Grid to inspect perspective or Transparent to composite over another scene. The render uses the current model lighting. The background supplies no shadow or reflection data. The safe rectangle and centre marker are optional DOM overlays.

## Viewports and calibration

![Portrait Hip before and after fitting, and ultrawide ADS at both scales](r007/aspects.jpg)

The canvas uses the requested buffer size independently of editor space and device pixel ratio. CSS fits the canvas without cropping. Both projections use the nominal aspect even when a scaled dimension rounds by half a pixel. A 5% inset is a guide, with no requirement for all geometry to stay inside it.

| Viewport | 100% buffer | 65% buffer |
| --- | --- | --- |
| HD | 1280 × 720 | 832 × 468 |
| Full HD | 1920 × 1080 | 1248 × 702 |
| QHD | 2560 × 1440 | 1664 × 936 |
| Ultrawide | 3440 × 1440 | 2236 × 936 |
| Landscape | 844 × 390 | 549 × 254 |
| Portrait | 390 × 844 | 254 × 549 |

Kestrel Field / Reflex / Short in Dune has the same eye positions in WMF-R006 and the new preview. Hip uses (−0.103, 0.142, 0.287) and ADS uses (0, 0.0945, 0.294). At 390 × 844 the Hip lens widens from 103.11° to 108.12° for extra clearance. Portrait ADS stays at 54.22°. The full and reduced 16:9 transparent endpoint PNGs and portrait ADS matched the previous revision on each tested renderer. The sheets show cropped-to-frame artwork against the same background.

### Pier Zero comparison

The [Tern shot](r007/Pier.studio.json) uses Halo / Stub / Porcelain at 1280 × 720 with Hip 64°, right shift 4% and drop 24%. [Pier Zero](../tests/pier.py) measures the held bitmap in the first frame of an offline RailShooterLab build. The Foundry check reads the transparent canvas. Bounds are pixel indices from the upper left with alpha ≥ 128.

| Tern P4 | Left | Top | Width | Height | Covered pixels |
| --- | ---: | ---: | ---: | ---: | ---: |
| Pier Zero | 695 | 485 | 291 | 235 | 50,077 |
| Foundry, NVIDIA | 700 | 490 | 224 | 230 | 37,391 |
| Foundry, SwiftShader | 699 | 490 | 225 | 230 | 37,604 |

This matches placement within five pixels on the top and left. The silhouette is narrower. The consumer projects a differently posed, converted mesh into a cached bitmap. The preview projects the bevelled GLB directly. RailShooterLab's eight-model conversion check retained SHA-256 `c676d079e6e30d1e6acd52340fe767f9552d90f9b4db918b30ca364a5765e1ff`. No changes were made to the consumer.

## Portable files

- **Frame PNG** pauses motion and captures B without overlays, at the current render scale. Lighting Studio photography remains separate.
- **Save shot** in Presentation writes `wmf-shot` version 3. It extends version 2 with the boolean `eco` and a strict `presentation` object for viewport, scene, lenses, offsets, transition duration, normalised travel and phase, guides and marker. Playback resumes paused on load. The [painted Kestrel](r007/Vector.studio.json) opens at 36.5% travel and 65% resolution. The [painted Tern](r007/Tern.studio.json) opens halfway through camera travel with Inspect at 1.25 s. The camera controls stay out of design history. Versions 1 and 2 still open in Lighting Studio.
- **Camera JSON** writes `wmf-camera` version 1. It carries the static GLB filename, rig, nominal viewport, scale, vertical world FOV, duration in milliseconds, linear playhead and sway phase. It is an integration file. Load the studio shot to restore the design, lighting, backdrop, texture recipe and clip time. The consumer controls animation separately.

### Three.js consumer

Pair [Pier.camera.json](r007/Pier.camera.json) with the static GLB exported from the [matching shot](r007/Pier.studio.json). For another example try [Vector.camera.json](r007/Vector.camera.json) and the [World design](r007/Vector.studio.json). [Hip](r007/Hip.camera.json) and [ADS](r007/ADS.camera.json) share the default Kestrel GLB. Keep the module and files local. This example assumes the consumer already loaded a trusted camera file and a matching GLB, provided a lit prop scene with a transparent background and created two unparented perspective cameras. Use one renderer with the same viewport for both passes.

```js
import { applyViewCamera, advanceView } from './presentation.js'

const [w, h] = file.viewport
renderer.setPixelRatio(1)
renderer.setSize(Math.round(w * file.scale), Math.round(h * file.scale), false)
worldCamera.aspect = w / h
worldCamera.fov = file.worldFov
worldCamera.updateProjectionMatrix()
propScene.add(gltf.scene)
let travel = file.travel

function draw(elapsedMs, target = travel, phase = file.phase) {
  travel = advanceView(travel, target, elapsedMs, file.durationMs)
  applyViewCamera(propCamera, file.rig, w / h, travel, phase)
  const clear = renderer.autoClear
  try {
    renderer.autoClear = true
    renderer.render(worldScene, worldCamera)
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(propScene, propCamera)
  } finally {
    renderer.autoClear = clear
  }
}
```

Call `draw(0)` for the saved frame. Pass target 0 or 1 with nonnegative elapsed milliseconds to move. Advance phase by elapsed milliseconds divided by 4,000 modulo one for sway. The automated [import probe](../tests/presentation_review.py) loads the JSON and GLB through the standalone camera module and GLTFLoader and compares the prop pass. World compositing in a specific game remains consumer work.

## Verification

Baseline `11468146c27211fbccf3d11cfa55b3c85277e72e` merged PR #17. Implementation `3e1ea16b786004c6fb3b6628bdc976e25b8fcb7f`. The standalone grew by 23,189 bytes (0.39%). No runtime download or new library is required.

| Edition | HTML bytes | SHA-256 |
| --- | ---: | --- |
| WMF-R006 | 5,926,883 | `e5de06bb81d8b6b90f9a7abd1cf18eb80db527fb1e43fe8af63a5299ac20a5cc` |
| WMF-R007 | 5,950,072 | `33875954672da6a5283cf41ab8bf5b6fdc3e90ad83e2afff938476f53cf6f9c2` |

- **Geometry and animation.** [Bun](../tests/presentation.mjs) projected sight vertices at 40 silhouettes × 3 detail levels × 6 sizes × 3 shift/drop settings × 11 playhead positions. Across those 23,760 samples the largest absolute screen coordinate in normalised device space was 0.98235 rounded up. The minimum sight depth was 0.1730 m. Another 6,048 Tern samples exercised four silhouettes, three detail levels, four clips, 21 times, two aspects and three camera positions. Idle kept the opening clear at ADS. Arbitrary user key edits can still cross the frame.
- **Packaging.** A clean archive with Blender 4.3.2 and Bun 1.4.5 reproduced the standalone and all [31 WMF-R006 hashes](r006/GLB-SHA256SUMS). The existing 600 base cases, 840 designs at three details and 180 animated exports passed. Blender re-imported the samples and the local 3DLab CLI validated them. The browser suite exercised the direct file and loopback project prefix.
- **Browser.** Headless Chrome 159.0.8154.107 on Ubuntu 26.04.1, Ryzen 9 5950X. [The new browser test](../tests/presentation_browser.py) ran on [RTX 5060 Ti via ANGLE/OpenGL](r007/nvidia.json) and [SwiftShader via ANGLE/Vulkan](r007/swiftshader.json). Both passed actual buffer dimensions, reduced motion, reversal, lens isolation, context restoration, painted and animated shot replay, invalid input and older files. The supplied sheets and animation use the NVIDIA run.
- **Independent import.** Four pairs cover Kestrel Hip and ADS, Pier Tern and painted World Kestrel. Five NVIDIA probe runs and one SwiftShader run produced equal RGBA values on the first and second comparisons in a dedicated sRGB render target. The JSON reports keep one run per renderer. This checks the selected cameras and GLBs with the same Three.js version and lights. It makes no claim about other renderers or display compositors.

### Defects and remaining checks

- With a full right shift at 390 × 844 the original aperture let the Kestrel sight reach about 1.13 in horizontal normalised coordinates. The new width and downward slope guards reserve room for off-axis framing. The vertex sweep guards the frame edge.
- Interrupting a move with Blend, pausing at 40% for 300 ms and then selecting ADS used to snap to 100%. The last frame time survived the interruption. Starting from a stopped playhead now resets that clock. A controlled browser test checks a reversal, a pause, the first resumed frame at 40% and the next sample at 90% after 130 ms.
- Selecting Transparent after Quay or Grid sometimes copied the previous picture from a resized canvas. Transparent now bypasses the cached canvas. The browser test checks alpha and matches the two clear PNGs across a world lens edit.
- On NVIDIA, reopening the painted shot changed 12 background pixels by one channel step. The cached illustration now requests a readback-friendly 2D surface. Reopening and restoring the context then recovered identical PNGs. This leaves the WebGL prop pass on the selected renderer.
- An early test switched scenes and read the browser display buffer directly. Two of five NVIDIA Hip probes differed. A second-frame ADS comparison also differed in a follow-up. Waiting one frame was insufficient. The import test now isolates a private render target and checks both samples. The display-buffer cause remains unresolved. Visible windows, physical mobile, other browsers and GPU vendors, deployed Pages and owner artistic acceptance remain open.

## Reproduction

Use the [build and browser prerequisites](../README.md#rebuild-and-test). The final two commands additionally use the [local 3DLab checkout](WMF-R004.md#reproduction) and ffmpeg for the silent GIF. The capture harness verifies the archived HTML hash before loading.

```sh
bash check.sh
uv run --no-project python tests/repack.py
(cd build/lod && sha256sum -c ../../docs/r006/GLB-SHA256SUMS)
git show 11468146c27211fbccf3d11cfa55b3c85277e72e:index.html > build/r006-original.html
uv run --no-project --with playwright==1.56.0 python tests/presentation_browser.py
uv run --no-project --with playwright==1.56.0 python tests/presentation_review.py build/r006-original.html ../3DLab
uv run --no-project --with playwright==1.56.0 python tests/presentation_sheet.py
```

The default output is `build/presentation/`. Set `WMF_GPU=1` on the last three commands for ANGLE/OpenGL, then verify the renderer string in `build/presentation-gpu/metrics.json`. For the independent Pier measurement use [the existing consumer procedure](WMF-R002.md#reproduction) with a disposable archive at the revision below.

## Sources and attribution

Original QSOL-IMC workshop code, camera math and procedural backdrop under [Apache-2.0](../LICENSE). The bundled Three.js r169 remains under [MIT](../vendor/three-LICENSE.txt). These QSOL-IMC Apache-2.0 repositories were reviewed without modifying them or copying their source into the runtime.

- [GameTricks](https://github.com/QSOLKCB/GameTricks/tree/e5590358f1427542ea8c4a4abe25a349e7e21522) `e5590358f1427542ea8c4a4abe25a349e7e21522`, Lab 11 in `src/viewmodel.js` and `src/spatial.js`. Reviewed separate projection, focal length and scaling about the eye. Foundry uses vertical FOV and a separately drawn background.
- [RailShooterLab](https://github.com/QSOLKCB/RailShooterLab/tree/45e2c8b6683e03cb2123414813a2b5e3ffa8e4f4) `45e2c8b6683e03cb2123414813a2b5e3ffa8e4f4`, Trent Slade and contributors. Measured the original `site/src/models.js`, `site/src/arsenal.js`, `site/src/foundry.js` and `site/src/main.js` path with `tools/foundry.py` and `tools/build.js` in a disposable checkout. The Pier shot supplied here uses original Foundry art.
- [QwakeTF](https://github.com/QSOLKCB/QwakeTF/tree/3852d20c9744350b883e38560f492a5683f2e492) `3852d20c9744350b883e38560f492a5683f2e492`, `src/main.js` and `src/renderer.js` for independent depth and presentation. [BlackSector](https://github.com/QSOLKCB/BlackSector/tree/6dc9d1eb3ccb7d05cc3de028a9505c9271a73c27) `6dc9d1eb3ccb7d05cc3de028a9505c9271a73c27`, `src/game/engine/weapon-feel.js` for bounded lens and transition settings.
- [3DLab](https://github.com/QSOLKCB/3DLab/tree/a717f8e4c86241532cab038b0db6f52b6f78fa12) `a717f8e4c86241532cab038b0db6f52b6f78fa12`. The optional [test helper](../tests/offline_loader.py) redirects the MIT `site/vendor/three/loaders/GLTFLoader.js` utility import to `site/vendor/three/utils/BufferGeometryUtils.js` in memory. The CLI validation uses the existing local binary.
