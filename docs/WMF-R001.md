# WMF-R001 · The Surface Refinery

[Workshop](../README.md) · [Roadmap](../ROADMAP.md)

## Starting point

The immutable [source snapshot](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/tree/90d03031e4c25106e917bc8d3df71f88b5e690f9) contains the original geometry, materials and defaults. Restore the entire snapshot with `git archive 90d03031e4c25106e917bc8d3df71f88b5e690f9 | tar -x -C build/start` after creating that directory. Check [original checksums](r001/original.sha256) there. This is the WMF-003A workshop, distinct from the much earlier WMF-001 proof in `build/baseline.html`.

### Audit before editing

- The published HTML passed checksum, repack, Bun catalogue and smoke, headless Chrome with SwiftShader at the local project prefix and offline file, Blender imports and the eight isolated return tests. Blender 5.0.1 passed the geometry checks but changed the HTML digest. The pinned Blender 4.3.2 reproduced it exactly in a clean directory. Keep the toolchain fixed for byte comparisons.
- The catalogue has 8 Kestrel silhouettes and 4 each for Tern, Swift, Heron, Osprey, Puffin, Kingfisher, Ibis and Peregrine. Each has 5 classic choices (Dune or Porcelain plus 4 shared) and the same 10 patterns. Enumeration confirms 40 × 5 = 200 classic and 40 × 10 = 400 patterned exports. Dune and Porcelain are family defaults, so there are six different classic names across the workshop.
- Kestrel uses batched prisms. The other eight share checked convex profiles and mirrored pairs from the original handoff reader. The bevel pass uses one segment and welds very close vertices. Alternatives overlap by design in the masters. The workshop selects groups and repacks indexed primitives, one per material per part. Positions already carry the transforms. No hierarchy or animation needs baking.
- The [original geometry record](../tests/original-geometry.json) fingerprints oriented triangles per part and role. Across the nine masters each material group had closed, consistently paired edges after welding by position, finite coordinates, unit normals, positive signed normal agreement, no collapsed or duplicate triangles. This does not rule out intersections between decorative solids. The layered rails, pads and inset plates include buried faces. Avoid indiscriminate unions across roles or interchangeable parts.
- The original length projection collapsed 972 coat triangles across the complete masters to zero UV area, including 70 on Kestrel. An end face with constant Z had constant U. The runtime culled back faces while the GLB advertised double-sided materials. Reopening Kintsugi Hip in Three under the same lights changed 93,407 RGBA components on SwiftShader at 1280 × 720. Chrome also requested a missing root favicon on HTTP.
- The rear housing appears almost solid black in ADS. Two adjacent orange rectangles coalesce at reduced resolution. The thin steel line and five tiny heel pads on Field have less screen presence than its broad shoulder and triangular opening. Hip loses the near panel seam against the repeated top ribs. Retain the opening, the stepped top line and the warm accent family.
- Changing families disposes mesh buffers and materials. All ten RGBA rasters and PNGs are retained at startup, even for classic users. The two preview canvases share one renderer, which also rebuilds a shadow map on every spin frame. The camera looks down −Z with Y up in ADS. The vertical field of view stays fixed even on narrow, tall screens.

## What changed

Implementation `b5668e36f6027a90d5b844b13ee1ea0e5273c010`. The [original and revised views](r001/comparison.jpg) use the same lamps, orientation, framing, resolution and exposure. See the uncropped [100%](r001/views100.jpg) and [65%](r001/views65.jpg) sheets for both finishes and all five cameras. JPEG sheets are for review. The comparison tests read the WebGL drawing buffers before compression.

![Kestrel profile, hip and sight comparison](r001/comparison.jpg)

| Kestrel C9 · Field / Reflex / Short | Original | Revised | Change |
| --- | ---: | ---: | ---: |
| Body triangles | 6,892 | 6,608 | −284 |
| Field triangles | 2,012 | 1,872 | −140 |
| Reflex triangles | 2,488 | 3,084 | +596 |
| Complete selection | 21,624 | 21,796 | +172 |
| Indexed vertices across primitives | 45,044 | 24,556 | −20,488 |
| Meshes / materials | 8 / 8 | 8 / 8 | 0 / 0 |
| Orbit / Hip draw calls | 40 / 25 | 40 / 25 | 0 / 0 |
| Visible attribute and index bytes, clean | 1,215,168 | 722,456 | −492,712 |
| Dune GLB bytes | 1,237,552 | 746,776 | −490,776 |
| Kintsugi GLB bytes | 1,275,588 | 782,768 | −492,820 |
| Standalone HTML bytes | 6,418,767 | 5,690,434 | −728,333 |

**Body.** Wider spaced ribs alternate in width every third step. A warm registration strip separates the shoulder from the dark top. At 65% in Hip the broad strip and black rib silhouette read better than a hairline groove. The small fastener centres still disappear.

**Field.** The shoulder tapers into a sloping contact pad. A broad alloy insert, two slashes and a contrasting lower strip frame the open triangle. Three larger heel blocks replace five. Compact retains its exposed bars. The revised heel extends the reference Z maximum from 0.408920 to 0.410909. The crown raises the Y maximum from 0.123300 to 0.123550. Camera fitting normally follows the selection. The capture harness pins the original Z envelope for both revisions.

**Reflex.** The inset cartouche and three orange diagonal marks sit below the opening. Separate long and short side indicators retain a dark gap at 65%. The central channel stays clear. From the side the smallest dark inset merges with the rim at reduced scale. Owner review should assess whether the bright lower inlay competes with the centre dot.

**Normals and roles.** Retain one bevel segment. Recalculate before export, smooth Kestrel transitions below 32° and keep planar boundaries sharp. This reduces vertex splits and rounds the appearance of collars without increasing their segment counts. The other eight use a much smaller coplanarity threshold of 0.001 radians and distinct responses for steel, ceramic paint, polymer, rubber, recess and indicators. The geometry test compares every unedited group's winding-preserving position digest to its baseline. It permits only the named three Kestrel group changes, with fixed deltas and role sets. Each of the 600 exports checks its own names, roles and counts. The other families retain the JSON and profile silhouettes, including Heron's cowl marker, Osprey's bridge, Puffin's crescent, Kingfisher's fork, Ibis's slots and Peregrine's stock opening.

## Finish and lighting

![Clean and worn Dune and Kintsugi under three studio rigs](r001/lighting.jpg)

[Authoring and export contract](../art/README.md). Neutral uses white directional lights. Warm and Cool change the sky, ground, key, rim and front-fill colours while holding intensities and directions constant. Original recalls the archived mixed lighting. The reference uses a −36° key, 1536² filtered shadow map, ACES filmic exposure 1.21, no environment and no screen overlay. The key shadow refreshes on geometry selection, lighting changes and context restoration. Spin and camera movement reuse it. An optional locally generated linear 256 × 128 panorama supplies softbox reflections when floating-point colour targets are available. Three filters it for roughness. It is off by default and unavailable under Original. A development run with reflections enabled reached 98.4 ms median at full scale in SwiftShader. This exploratory measurement preceded the final benchmark harness. No bloom or post-process occlusion was added.

- The artwork, grain sequence and palettes are unchanged. The signed projection moves some colour boundaries, particularly on end faces and the far side. Swapping parts retains the projection. The revised master audit found zero exactly collapsed coat UV triangles. Independent UV import matched at four decimal places. The artwork carries no readable text that would need a separate unmirrored projection.
- Dune has no texture. Kintsugi has one 256 × 128 PNG, 131,072 decoded RGBA bytes, 174,764 bytes for an ideal full RGBA8 mip chain including the base. This excludes alignment, renderer internals, shadows and encoded copies. The ten CPU-side base rasters occupy 1,310,720 bytes. No additional image is needed for wear.
- Wear at 80%, seed 41, raises visible attribute bytes to 793,560. Dune grows to 819,932 bytes and Kintsugi to 855,924 bytes. Each increase is 73,156 bytes including glTF metadata. Clean recovers the exact **revised** unmodified finish bytes. The original revision remains separately recoverable. Vertex colours avoid another texture, UV layout, shader dependency or atlas bleed. The trade-off is interpolation across broad faces and the need for vertex-colour support. A packed material atlas and baked normal details remain proposals.

## Interchange results

![Matched live and GLTFLoader views](r001/reopen.jpg)

The reference selection comprises Body, Grip, Magazine, Fore, Bridge, Field, Reflex and Short. Eight root meshes have identity transforms. The reimported world-space bounds in glTF axes are (−0.050300, −0.180350, −0.392400) through (0.050300, 0.123550, 0.410909). No external URI or material extension is needed.

| Reader | Observed result | Boundary |
| --- | --- | --- |
| Three.js r169 GLTFLoader | Offline reload of the downloaded GLBs. All 16 clean/worn Dune view pairs matched exactly on each renderer. Kintsugi had small residual differences. | Same camera, lights and tone mapper. Includes original lights at both scales for clean and three Orbit rigs for clean and worn. |
| Blender 4.3.2 and bpy 4.3.0 | All four matched named parts, transforms, oriented triangles, coat UVs and material factors. Max component error 0.000177 in normals and 0.003183 in worn colours. Five PNG samples matched at each patterned import. | Triangle order and index splits may change. Compare positions at six decimal places, nearest matching split normals and decoded colours. Blender imported the u16 paint as byte colour here. |
| 3DLab native and browser | Native validator matched counts, bounds, factors and full decoded RGBA digest. Kintsugi linear centre sample (0.013708, 0.068486, 0.287450, 1). The offline studio opened all four in WebGL 2 at 21,796 triangles and 0.1006 × 0.3039 × 0.8033. | The native material report describes material inputs. It does not establish final per-vertex shading. The browser's Sunset lighting and camera differ. |
| Godot 4.8 stable 6b1d9928d | Headless in-memory GLTFDocument import passed on all four. Eight named meshes, identity transforms, 21,796 triangles, texture dimensions, UV presence and vertex paint use as appropriate. | No calibrated Godot framebuffer comparison. |
| RailShooterLab | The converter's read-only check reproduced its eight-family subset, SHA-256 `c676d079e6e30d1e6acd52340fe767f9552d90f9b4db918b30ca364a5765e1ff`. | Reads art JSON, remaps palettes and replaces four sets of grips and stocks. No automatic GLB or Kestrel uptake. |

For Kintsugi the largest frame mean absolute component difference on the 0–255 scale was 0.001313 on NVIDIA and 0.001588 on SwiftShader, rounded up. At most 336 and 377 components respectively changed in a frame. Individual differences reached 59 and 75. The live DataTexture and the loader's decoded image follow distinct upload paths. Filtering or mip generation could account for the residual. Its cause remains unconfirmed. Different engine lighting and display transforms can yield much larger visible differences. The four GLBs had matching hashes across the two local browser backends. This is separate evidence of reproducible export.

## Defects and failed trials

| Reproduction and expected behaviour | Finding and cause | Correction and regression |
| --- | --- | --- |
| Inspect a transverse coat cap. Each textured triangle needs area. | Constant Z collapsed U, and folded V could coincide on symmetric vertices. | Signed oblique projection. [Geometry](../tests/geometry.mjs) and [pattern](../tests/skins.mjs) checks passed. |
| Reopen clean Kintsugi Hip at 1280 × 720. Closed shells should shade consistently. | Blender's double-sided flag disagreed with workshop culling and shadow behaviour. | Export single-sided closed solids. Changed components fell from 93,407 to 20 on SwiftShader and 91,047 to 15 on NVIDIA. |
| Rapidly resize Hip and ADS from ultrawide to portrait. Expect complete paint and visible geometry. | Chrome ANGLE/OpenGL sometimes copied an incomplete shared WebGL buffer, losing later draws or an entire small frame without a GL error. | A one-pixel readback removed the symptom. Explicit completion before each canvas copy also passed, without data transfer. [Qualification](../tests/qualify.py) checks coverage, orange paint and a clear centre. This synchronisation can stall a driver. |
| Lose and restore the WebGL context. Expect both canvases to repaint. | A static view had no guaranteed redraw after restoration. | Invalidate shadows and schedule a fresh pair of draws. Loss, restore, Clean and re-export passed. |
| Load only the HTML under a project prefix. Expect no missing paths. | Chrome probed the site root for a favicon and received a 404. | Inline empty favicon. The final HTTP trace contained only the project document. |
| Rebuild the baseline with the system Blender. Expect the pinned byte digest only on the recorded version. | 5.0.1 changed exporter output. Also, Blender image pixel access returned encoded sRGB bytes normalised to floats, whereas the initial assertion expected linear values. | Kept the original digest, rebuilt with 4.3.2 and separated decoded pixel checks from linear sampling. Both tests passed. |

## Qualification

Linux x86-64, AMD Ryzen 9 5950X, Chrome 159.0.8154.107 headless via Playwright 1.56.0. One backend used the physical NVIDIA GeForce RTX 5060 Ti, driver 595.112.07, ANGLE OpenGL ES 3.2. The other used ANGLE SwiftShader software Vulkan. The measurements are local runs, not portable frame-rate promises.

- [GPU original](r001/before.json) and [GPU revised](r001/after.json) include HTML and GLB hashes, camera positions and quaternions, lights, exposure, resolution, per-part costs and raw comparison results. [Software original](r001/software-before.json) and [software revised](r001/software-after.json) use the same protocol. The captures are 1280 × 720 and 832 × 468. Orbit and Side use 32°, Hip 58°, ADS 40°, near 0.002 and far 12. Spin is sampled at 0.76 radians. The first-person camera widens vertically when needed to retain horizontal coverage on tall screens. It never moves an exported mesh.
- Both backends passed the 24 Hip/ADS checks at 100% and 65% in 1280 × 720, 1920 × 1080, 2560 × 1440, 3440 × 1440, 844 × 390 and 390 × 844 **browser windows**. The stage excludes the UI. For example the 1280-wide window used 960 × 604 or 624 × 393. Real mobile devices and visible-window driver testing remain open.
- The standalone file and loopback `/WEAPON-MODEL-FOUNDRY/` both produced the same downloads as Bun 1.4.5. The browser went offline after loading the HTTP document and before opening the file. The additional qualification session began offline. The project prefix simulates Pages. No deployment was made.
- All eight handoff ZIP digests matched the baseline. A clean 4.3.2 rebuild including verification took 19.82 s here. This includes tests and excludes the separate browser suite. The [Blender checker](../art/verify.py) ran 59 audits including browser downloads. Structural tests reject invalid names, material and texture faults, NaN, infinity, index and budget violations, reversed winding, zero area, duplicates, open edges, invalid normals and collapsed UV fixtures.
- The 1,000 seeded Bun transitions made 48,918 observed geometry/material disposal calls. After each of five rendered cycles through ten patterned selections and back to Kestrel the renderer reported 40 geometries, 11 textures and 2 programs on both backends. These are renderer counters. They do not measure process heap or driver memory. Resource tests exclude optional reflections.

### Timing samples

Milliseconds, median / p95 / worst, four warmups. Spin uses 30 synchronous WebGL frames per scale including completion and one-pixel readback. It excludes DOM copying, display scheduling and input latency. Orbit uses 40 colour-pass calls both before and after. Switching uses 40 alternating Kestrel/Tern constructions, 100 alternating Kestrel finishes and 50 clean Kintsugi packs. The baseline uses its original lights and revised uses neutral. Timer resolution makes a zero median inconclusive.

| Test | Original | Revised |
| --- | ---: | ---: |
| NVIDIA Spin 100% | 0.8 / 1.2 / 1.8 | 0.5 / 0.8 / 1.7 |
| NVIDIA Spin 65% | 0.8 / 2.2 / 3.4 | 0.5 / 1.3 / 2.2 |
| SwiftShader Spin 100% | 43.7 / 54.7 / 66.5 | 26.6 / 28.3 / 29.2 |
| SwiftShader Spin 65% | 29.3 / 38.7 / 41.8 | 16.7 / 25.9 / 26.7 |
| NVIDIA session family switch | 0.7 / 1.1 / 1.3 | 0.8 / 1.3 / 4.7 |
| NVIDIA session finish switch | 0 / 0.1 / 0.1 | 0 / 0.1 / 1.0 |
| NVIDIA session GLB pack | 1.2 / 1.6 / 2.1 | 0.7 / 0.9 / 1.6 |

The existing close-up ceiling stays at 23,000 triangles (observed maximum 22,500). The clean export regression guard is 900,000 bytes. For this reference, review increases past 40 Orbit calls, 800,000 active geometry bytes or 6,000,000 HTML bytes. Treat p95 above 2 ms hardware or 35 ms software at full resolution on this host as a repeat-measurement trigger. World, inventory and distant budgets await WMF-R006.

## Reproduction

Run the [build and browser instructions](../README.md#rebuild-and-test) in a clean checkout. The following commands assume a separate 3DLab checkout at the revision below with its CLI built. Omit the 3DLab argument to the capture and Blender scripts for a Foundry-only check. The reopen sheet requires the loader. Set `WMF_GPU=1` on the browser commands to request ANGLE/OpenGL and inspect the reported renderer before labelling a run hardware.

```sh
mkdir -p build/start
git archive 90d03031e4c25106e917bc8d3df71f88b5e690f9 | tar -x -C build/start
(cd build/start && sha256sum -c SHA256SUMS)
uv run --no-project --with playwright==1.56.0 python tests/review.py build/start/index.html build/before ../3DLab
uv run --no-project --with playwright==1.56.0 python tests/review.py index.html build/after ../3DLab
uv run --no-project --with playwright==1.56.0 python tests/sheets.py build/before build/after build/sheets
blender -b -t 4 --factory-startup --python-exit-code 1 -P tests/interchange.py -- build/after ../3DLab/cli/target/release/lab3d
uv run --no-project --with playwright==1.56.0 python tests/qualify.py ../3DLab/build/3DLab.html build/after
godot --headless --script tests/godot.gd -- "$PWD"/build/after/*.glb
```

The photography script injects the [capture harness](../tests/review.js) only into a disposable offline copy. It loads the actual downloaded bytes. [Sheet generation](../tests/sheets.py) checks camera, scale, light and exposure equality before arranging the images. Neither script is part of the workshop.

## Related implementation review

The following QSOLKCB repositories credit their respective authors and contributors under Apache-2.0 (root LICENSE). The review used these source revisions without modifying the repositories. No external runtime code or art was added. The existing PhaseOne adaptation remains credited in the Blender source. The optional test harness maps the matching Three r169 loader's utility import to an offline data module. Three.js authors retain the [MIT licence](../vendor/three-LICENSE.txt).

| Repository and revision | Reviewed paths and application |
| --- | --- |
| 3DLab `a717f8e4c86241532cab038b0db6f52b6f78fa12` | `site/src/glb.js`, `cli/src/glb/surface.rs`, `tests/portable.py`, `site/vendor/three/loaders/GLTFLoader.js`, `site/vendor/three/utils/BufferGeometryUtils.js`. Independent validation, linear centre sampling, offline file input and test-only import. Studio HTML SHA-256 `32e7299d806fe5095752e4ae167cfed23e5acb9d14f2ca9e9e2d56cbd382d3a7`. |
| 2DLab `9a14a1ea246cd2029a80756ff2ab83617852b3a4` | `src/turn-models.mjs` uses flat face colours. Keep silhouette review separate from PBR fidelity. |
| GameTricks `eec5be0cb4df6a853b2aba1c17cb1043fdb0481f` | Lab 11, `src/viewmodel.js`. Independent presentation focal length and depth informed the aperture tests. No world-depth simulation in the editor. |
| VANILLAJS `ce4dbdf87586abd0bf74005e687de9568bb7d53a` | `modules/render-lit/index.js` validates material ranges, normals and bounded vertex payloads. Local guards keep the existing indexed Three layout. |
| RailShooterLab `17f862ad5ee6ed3abf39e1f9ba619d68152ddac8` | `tools/foundry.py`, `site/src/foundry.js`, `NOTICE`. Ran `tools/foundry.py . --check` from Foundry. Preserved the pinned Tern, Swift, Heron, Peregrine, Ibis, Osprey, Kingfisher and Puffin JSON. |
| PhaseOne `086cd79fdd8edb4e53c0e4ebda68ce5695a30b4d` | `scripts/art/foundry.py` uses batched solids, normal recalculation and a single bevel segment. Refined the existing local helper's smoothing after its weld. |
| BlackSector `6dc9d1eb3ccb7d05cc3de028a9505c9271a73c27` | `foundry/preview-resources.js` separates image and mesh lifetimes. Dispose test imports and close decoded bitmaps when replacing them. |
| CorpoWars3d `5701949e4ef7047b715db808b777450c3bf49d53` | `src/renderer.js` uses a separate presentation lens. Keep workshop views independent of game camera settings. |
| QwakeTF `3852d20c9744350b883e38560f492a5683f2e492` | `src/main.js` and `src/renderer.js` separate viewmodel motion and rendering. Game poses stay outside static export. |
| Vehicular-Warfare `1c1085ba2edae2e78cb77f67794c1e110da3e08c` | `game/column-layer.js` and `game/combined-view.js` use drawing-buffer aspect and mode-specific FOV. Test portrait and landscape independently. |

**Remaining review.** Approve or revise the visual treatment after inspecting the sheets. The original Antigravity review, live Pages comparison, calibrated cross-engine lighting, exhaustive intersection and shimmer detection, other devices and in-game presentation remain open in the [roadmap](../ROADMAP.md).
