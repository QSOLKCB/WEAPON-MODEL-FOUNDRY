# WMF-R005 · The Lighting Studio

[Workshop](../README.md#photograph-a-design) · [Roadmap](../ROADMAP.md) · [Studio controls](r005/studio.jpg) · [Kestrel shot](r005/Vector.studio.json) · [Tern shot](r005/Tern.studio.json)

**Result.** An artist can now reopen an editable design at a chosen camera, pose and lighting setup and produce a PNG offline. The two painted WMF-R004 designs matched their previous renders under Original, Neutral, Warm and Cool after settling. The new studio sets change the presentation while preserving the GLB.

![Kestrel under WMF-R004 Neutral and three new studio sets](r005/lighting.jpg)

The first panel uses the archived renderer. Its transparent 1280 × 720 PNG also matched the new Neutral download on the same backend. The sheet supplies a dark workshop background behind that panel. All four panels use the same [Kestrel design](r004/Vector.wmf.json), 32° vertical field of view, yaw −0.38 radians, elevation 0.229 radians and unit zoom. Look at the top rail under Loft, the warm edge of the magazine under Ember and the sight against Polar. The floor shadows make the stance easier to judge. Ember's long shadow can leave the frame.

## Studio controls

[Lighting source](../lighting.js) · [Display and capture](../photography.js) · [Art guide](../art/README.md#inspect-and-photograph-a-surface)

- **Neutral** remains the default. Original retains the WMF-003A lamps and disables reflections. Warm and Cool let the artist compare colours at a shared key angle. Use Reset studio & camera for the reference settings without removing the coating.
- **Loft** pairs a skylight and bounce card with high, soft illumination. **Ember** and **Polar** use opposed amber and blue strips with different rotations, intensities, lamp colours and shadow filters. The key and rim percentages scale the original 3.3 and 4.1 intensities. Height is relative to the unit horizontal light radius. ACES filmic exposure is 1.21 multiplied by two to the power of EV.
- **Reflections** use procedurally generated linear radiance. Three.js prefilters the maps for rough surfaces. The legacy 256 × 128 RGBA8 Softboxes input costs 128 KiB. Windows and Strips each use 512 × 256 RGBA16F, 1 MiB per input. They are generated on demand and shared across models. The three input arrays total 2,228,224 bytes when warm. This excludes Three's filtered targets, driver allocations and the shadow map. Without float colour buffers, presets use direct lights and a shot requesting reflections is rejected.
- **Shadows** use a fixed light-space projection and a 1536² key map. Off disables the caster. Crisp uses Basic, Standard retains PCFSoft and Soft uses PCF with a 3.5 radius. The optional transparent floor follows the lowest visible point of the posed model in Orbit and Spin. It disappears below the plane and in the other views. This is a directional shadow. It does not estimate indirect light or ambient occlusion.
- **Inspection** samples the displayed mesh with one temporary shader override. Base colour combines the linear factor, active vertex colour and sRGB-decoded map, then converts to display sRGB without tone mapping. The linear green and blue channels multiply roughness and metallic respectively. View normals use the transformed and normalised vertex normal. The four views ignore scene lights and omit the floor. The backdrops are 2D gradients and do not illuminate the model.

![Base colour, camera-space normals, roughness and metallic for the painted Kestrel](r005/inspection.jpg)

## Shot files

A version 1 `wmf-shot` contains the complete [v1 or v2 design](WMF-R004.md#portable-recipes), lighting controls, pass, photo size, signed rotation rate, mode, yaw, elevation, zoom and an optional Tern clip and time. The camera angles are radians. Lamp controls use degrees and EV tenths. Tern requires a valid pose. The shared 16 KiB file reader rejects duplicate keys, extra fields, unknown IDs and out-of-range controls before applying anything. A shot load records its design in history. Camera, lighting, pin and playback adjustments stay outside design undo. Preset files retain their previous format.

**Photo PNG** freezes playback and Spin, using Orbit for the stopped angle. A transient clip blend must finish or be scrubbed before capture. The export uses the live model's own framing, independent of the pin, device scale, preview resolution, HUD and inset. Choose 1280 × 720, 1920 × 1080 or 2048². A deliberate close-up can crop the model. The [Loft example](r005/Tern.studio.json) restores edited Inspect keys at 1.25 s, 63° orbit, 14° tilt and −0.3 EV. [See the square photo](r005/Tern.jpg).

**8 views PNG** creates a 2560 × 720 strip of two rows of four 640 × 360 views. Adjacent cameras differ by 45° in the selected spin direction. The first view uses the orbit angles, or zero angles from Side. The fit starts at unit zoom. It projects visible vertices into each camera, then moves every camera back by the same maximum distance needed to fit the model inside 90% of the frame. Floor shadows can extend beyond this margin. No object or pivot moves for the turntable.

![Eight views of the Kestrel in Ember](r005/turntable.jpg)

## Measurements

| Item | WMF-R004 | WMF-R005 |
| --- | ---: | ---: |
| Standalone HTML | 5,794,184 B | 5,816,950 B |
| Painted Vector static GLB | 997,208 B | 997,208 B |
| Painted Tern animated GLB | 588,804 B | 588,804 B |
| Vector / Tern triangles | 19,400 / 4,900 | 19,400 / 4,900 |
| Vector / Tern shot JSON | unavailable | 822 / 1,141 B |

The HTML grew by 22,766 bytes. Geometry, model names, texture artwork, animation samplers, catalogues, asset transforms and the GLB writer are unchanged. The shadow catcher adds two preview triangles when visible. Both painted models retain two 512 × 256 maps each. Art masters and handoffs were left intact.

| Build or export | Revision or SHA-256 |
| --- | --- |
| Starting main, PR #15 | `816a4490bc9d6157e0961bbf5e2c964f5ee7ae85` |
| Implementation | `2c2e1fe8d7333aafaa480eada5ac21c0cba4d0d7` |
| Archived HTML | `75c3d7083171b95d18fc65614aff82ca7d8f63076c7bf4bee6be02dc2cf3ff94` |
| Studio HTML | `24c38ce2985b7d689f840d3ba88336741a6faaa37cf91d535e655523a67cbd50` |
| Vector GLB | `8c94d97c3460ae15b10d878fedbe0b76bb8cca3fd8295ac12fde6bf2c51d232f` |
| Tern GLB | `25441c371d402a8cf8e69dc54c7ba90795ced1457154221fa8e5c3cabd66de8a` |

Headless Chrome 159.0.8154.107 on Ubuntu 26.04.1, Ryzen 9 5950X. The [measurement script](../tests/lighting_review.py) repeats 30 warm fixed-camera renders of the painted Kestrel per rig at 1280 × 720. It includes the 2D copy, GPU synchronisation and a one-pixel readback. The shadow map is reused. It excludes PNG encoding, input handling, startup and initial environment filtering.

| Set | Three draw calls | RTX 5060 Ti median / p95 / worst, ms | SwiftShader median / p95 / worst, ms |
| --- | ---: | ---: | ---: |
| Neutral | 43 | 1.3 / 1.8 / 2.1 | 43.85 / 52.0 / 73.3 |
| Loft | 44 | 2.3 / 2.8 / 3.3 | 112.25 / 127.1 / 152.7 |
| Ember | 44 | 2.3 / 2.8 / 3.0 | 101.5 / 118.3 / 119.1 |
| Polar | 44 | 2.5 / 4.9 / 5.4 | 81.35 / 97.9 / 99.9 |

The physical NVIDIA run used ANGLE/OpenGL. SwiftShader used software Vulkan. Each backend returned the same PNG for each rig over six cycles. Three reported 54 geometries, 8 textures and 14 programs after each cycle on both backends. These counters do not measure total GPU memory. Cross-device pixels and timing can differ. Keep Neutral for lightweight inspection. Performance budgets and lower-detail assets remain WMF-R006 work.

## Qualification and failed trials

- **Build and catalogue.** A clean archive with Blender 4.3.2 and Bun 1.4.5 reproduced the standalone and both painted GLBs byte for byte. The shell checks passed 600 static exports, 840 preset cases, 1,000 seeded transitions, 60 animated payloads, 1,616 poses and the texture and geometry checks. [Studio tests](../tests/lighting.mjs) projected every visible vertex across 648 sheet views covering the 40 silhouettes and an edited pose.
- **Browser.** The local GitHub Pages project prefix and direct disk loads passed on Chrome. [Studio acceptance](../tests/lighting_browser.py) ran offline on both backends. It checked fresh-session replay, pinning, 65% preview, mobile layout, the four shadow modes, inspection, a rejected shot, a restored context and edited Tern animation. The replay comparisons use original PNG downloads. The linked JPEGs are review copies.
- **Panel handoff.** With Paint model active, use the toolbar to load a coated shot. The labelled load calls `resetView`, which ends the stroke, disables painting and hides the texture editor before opening the studio. Both same-family and cross-family loads left Done visible. The browser suite exercises both cases using the published example files.
- **Additional local probes.** All nine default models produced 1920 × 1080 PNGs with transparent corners and opaque geometry on both backends. On a test plane, an sRGB map of (128, 240, 80) with combined linear multipliers (0.5, 0.5, 0.25) read back as (92, 176, 39). Green 140 × 0.5 gave roughness 70 and blue 188 × 0.25 gave metallic 47. The two backends rounded the forward normal's midpoint to 127 or 128.
- **Asset exchange.** Blender and the 3DLab CLI accepted both painted downloads and checked their material maps. Independent Three.js reopens of painted Vector had mean absolute RGBA channel differences below 0.0012 on the 0–255 scale across the tested views, with a maximum of 59. A GLB consumer supplies its own lighting.
- **Context recovery defect fixed.** Lose and restore the WebGL context, then load a different family. The image recovered but Chrome logged INVALID_OPERATION as old disposal callbacks attempted to delete buffers, vertex arrays and textures from another context. Releasing renderer bindings while lost preserves the CPU data for re-upload. Both backends now reproduce the photo and switch to Tern without a WebGL error.
- **Observed rendering limits.** An immediate Tern Original capture differed at 42 pixels on the NVIDIA path. The matched test waits for two animation frames before sampling. One concurrent hardware run of the independent GLB comparison also lost later material draws in a live Dune Spin image. The isolated repeat passed all views with Dune identical and Kintsugi mean channel error below 0.0014. The cause of the incomplete draw remains unresolved. Keep the strict comparison and inspect any recurrence.
- **Outstanding.** Physical touch devices, visible-window rendering, other GPU vendors, other browser engines and the deployed Pages URL remain unverified. No calibrated cross-engine appearance match or owner artistic approval is claimed.

## Reproduction

Use the [build prerequisites](../README.md#rebuild-and-test). Run the archived comparison in a checkout containing the baseline commit. The regular CI studio checks use the shipped page alone. Set `WMF_GPU=1` consistently on the three Python commands to request hardware rendering and verify the renderer string. Software outputs go to `build/lighting/` and hardware-requested runs to `build/lighting-gpu/`.

```sh
bash check.sh
uv run --no-project python tests/repack.py
sha256sum -c SHA256SUMS
git show 816a4490bc9d6157e0961bbf5e2c964f5ee7ae85:index.html > build/r004-original.html
uv run --no-project --with playwright==1.56.0 python tests/lighting_browser.py
uv run --no-project --with playwright==1.56.0 python tests/lighting_review.py build/r004-original.html
uv run --no-project --with playwright==1.56.0 python tests/lighting_sheet.py
```

## Sources

The studio, light panels and inspection shader are original QSOL-IMC work under [Apache-2.0](../LICENSE). The runtime retains the vendored Three.js r169 [MIT licence](../vendor/three-LICENSE.txt). No external HDR files, textures or runtime packages are needed.

- QSOL-IMC [GameTricks at beddf0c5ef7261308a1b6abc9385acbff6c2c86e](https://github.com/QSOLKCB/GameTricks/tree/beddf0c5ef7261308a1b6abc9385acbff6c2c86e), Apache-2.0. Reviewed `src/shadow-path.js` and `src/studio-view.js`. The Foundry uses a fixed, single light projection and separate material views.
- QSOL-IMC [3DLab at a717f8e4c86241532cab038b0db6f52b6f78fa12](https://github.com/QSOLKCB/3DLab/tree/a717f8e4c86241532cab038b0db6f52b6f78fa12), Apache-2.0. Reviewed `site/src/view.js`, `site/src/lighting-render.js` and `site/src/lighting.js` for camera fitting, repeatable frames and light isolation. Neither repository was changed. No source from those implementations was copied into the studio.
- Independent import used the existing [test-only import map](../tests/offline_loader.py) and [3DLab validation procedure](WMF-R004.md#reproduction). It redirects the MIT Three.js loader's utility import to the matching embedded module.
