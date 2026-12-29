# WMF-R006 · The Optimiser

[Workshop](../README.md#choose-a-level-of-detail) · [Roadmap](../ROADMAP.md#wmf-006--the-optimiser) · [Art guide](../art/README.md#levels-of-detail) · [Example shot](r006/Vector-Distant.studio.json)

**Result.** Puffin P6 drops from 3,884 to 1,244 triangles at Distant. Kingfisher K7 drops from 3,728 to 1,076. The ring and the two orange tips still read at 65% scale. Their narrow highlights soften and the fork gap is only a few pixels high. Both retain 28 draws in the measured view. These reductions save buffer and download bytes. The physical GPU showed little change in warm frame time.

## Matched views

![Puffin lamp ring before and after reduction at three distances and two scales](r006/Puffin.jpg)

![Kingfisher fork before and after reduction at three distances and two scales](r006/Kingfisher.jpg)

[Native-size Puffin](r006/Puffin-pixels.jpg) · [Native-size Kingfisher](r006/Kingfisher-pixels.jpg) · [Compare at one distance in the editor](r006/Kingfisher-compare.jpg)

The Orbit sheets enlarge the original and current crops equally within each pair. Open the Side sheets at actual size to see the available pixels. Each uses the same Neutral rig, transparent background, no floor, default Porcelain and unmodified parts. The charcoal background is added during sheet layout. The four sheets use RTX captures. The editor screenshot uses SwiftShader.

The comparison pairs the WMF-R005 master with each selected level at its own review distance. Camera radius is 1×, 3× or 8× the fitted radius at unit zoom. Both builds use the same 32° vertical field of view, model centre, yaw −0.38 and elevation 0.229 radians in Orbit, zero angles in Side. The harness applies reciprocal zoom to both versions to reach the same camera positions, including beyond the old slider. Full frames are 1280 × 720 and 65% frames are 832 × 468.

Each renderer produced 48 pairs across Puffin Lantern / Bail, Kingfisher Vault / Stirrup, Tern Halo / Sweep and Kestrel Field / Reflex / Short. Kestrel uses Dune. Each pair checks equal camera positions and draw counts. The minimum foreground intersection over union at alpha ≥ 128 was **98.96%** on NVIDIA (Puffin) and **98.75%** on SwiftShader (Kingfisher), both in Distant Orbit at 65%. The review threshold is 98%. For Puffin and Kingfisher the orange pixel count stayed above 96% of the original in each pair against an 85% guard. The test counts opaque-enough pixels where red exceeds green by more than 40 and green exceeds blue by more than 10. This catches a missing colour block. Separate landmark rays check openings. Owner review still decides whether the shapes and finish read well.

## Geometry and files

All table entries use the default static design. Slash-separated entries follow **Close-up / World / Distant**. [Catalogue measurements](r006/catalogue.json) include vertices, primitive counts and raw bytes. [GLB hashes](r006/GLB-SHA256SUMS) cover the 27 default files, painted Vector at both lower levels and the two painted animated Terns.

| Family | Triangles | Active geometry in bytes | GLB in bytes | Primitives |
| --- | ---: | ---: | ---: | ---: |
| Kestrel | 21,796 / 9,868 / 7,040 | 722,456 / 427,544 / 335,856 | 746,776 / 451,820 / 361,276 | 40 |
| Tern | 4,900 / 2,964 / 1,456 | 288,312 / 171,816 / 75,552 | 301,824 / 185,256 / 93,420 | 29 |
| Swift | 4,472 / 2,712 / 1,308 | 265,584 / 159,840 / 69,432 | 278,136 / 172,324 / 87,072 | 29 |
| Heron | 4,600 / 2,752 / 1,336 | 272,880 / 162,096 / 70,368 | 287,392 / 176,528 / 89,892 | 32 |
| Osprey | 3,256 / 1,936 / 940 | 194,704 / 115,408 / 50,424 | 208,044 / 128,652 / 68,256 | 29 |
| Puffin | 3,884 / 2,196 / 1,244 | 227,496 / 127,080 / 64,632 | 238,700 / 138,228 / 81,192 | 28 |
| Kingfisher | 3,728 / 1,952 / 1,076 | 221,856 / 115,152 / 57,768 | 235,136 / 128,360 / 75,148 | 28 |
| Ibis | 3,272 / 1,740 / 936 | 195,168 / 103,176 / 50,640 | 208,224 / 116,160 / 67,520 | 27 |
| Peregrine | 2,944 / 1,612 / 844 | 176,432 / 96,296 / 46,248 | 190,428 / 110,216 / 63,856 | 28 |

Puffin uses 8,184 / 4,422 / 2,286 vertices. Kingfisher uses 8,074 / 4,072 / 2,076. The geometry figure sums index and attribute array lengths on visible meshes, including the projected UVs and any allocated wear colour attributes. It excludes inactive alternatives, cached detail buffers, CPU objects, driver overhead, pin A, textures and render targets. A full master remains available for editing. The workshop can therefore retain more memory after previewing both versions. For a small consumer, load just the required GLB.

## Budgets

[The Bun suite](../tests/optimiser.mjs) measures 40 silhouettes × 15 finishes and another 240 badge combinations at each level. These are clean static exports including the original ten patterned finishes. Additional paint, vertex wear and animation have their own data costs and fall outside the file budgets. Each cell below gives **observed maximum / enforced limit**. The maxima can come from different designs.

| Level | Triangles | Geometry bytes | File bytes | Primitives |
| --- | ---: | ---: | ---: | ---: |
| Close-up | 22,956 / 23,000 | 762,632 / 770,000 | 827,408 / 850,000 | 47 / 47 |
| World | 10,772 / 11,000 | 465,992 / 470,000 | 530,728 / 550,000 | 47 / 47 |
| Distant | 7,944 / 8,000 | 374,304 / 380,000 | 439,000 / 460,000 | 47 / 47 |

World must stay within 68% of its own Close-up triangle and geometry totals and 75% of its GLB size. Distant limits are 37%, 52% and 56% respectively. Triangles and file size must decrease at each step. Primitive counts must match. Keeping every part and material boundary costs draw calls but preserves interchangeable parts, baked coatings and Tern motion. Fault fixtures exceed the absolute file ceiling and the relative triangle budget.

## Warm frame measurements

One Ubuntu 26.04.1 LTS workstation, AMD Ryzen 9 5950X, headless Chrome 159.0.8154.107, WebGL 2. The [physical NVIDIA run](r006/nvidia.json) used an RTX 5060 Ti through ANGLE/OpenGL ES 3.2. The [software run](r006/swiftshader.json) used ANGLE/Vulkan SwiftShader. Each file records camera eyes, counts, bytes, overlap and colour samples. The timing array gives median, nearest-rank p95 and worst milliseconds. Untimed views have a null array.

Each Side measurement follows two animation frames and one warm photo. It times 30 consecutive renders of one fixed prop, including WebGL completion, 2D canvas copy and a one-pixel synchronisation read. PNG encoding, changing models, the inset camera and display refresh are excluded. The table shows **archived median → current median (current p95)** in milliseconds at matching distance. Small differences are sensitive to scheduling and browser timer granularity.

| Design | Level | Scale | RTX 5060 Ti | SwiftShader |
| --- | --- | ---: | ---: | ---: |
| Puffin | Close-up | 100% | 0.90 → 0.80 (1.40) | 12.00 → 11.05 (14.40) |
| Puffin | Close-up | 65% | 0.80 → 0.70 (1.10) | 6.30 → 5.65 (6.30) |
| Puffin | World | 100% | 0.70 → 0.80 (0.90) | 5.85 → 4.80 (5.30) |
| Puffin | World | 65% | 0.70 → 0.70 (1.20) | 2.85 → 2.20 (2.60) |
| Puffin | Distant | 100% | 0.70 → 0.70 (0.80) | 4.70 → 3.80 (4.50) |
| Puffin | Distant | 65% | 0.70 → 0.70 (0.90) | 2.40 → 1.85 (2.50) |
| Kingfisher | Close-up | 100% | 0.80 → 0.80 (0.90) | 11.60 → 10.30 (10.80) |
| Kingfisher | Close-up | 65% | 0.80 → 0.70 (0.90) | 5.80 → 5.60 (6.50) |
| Kingfisher | World | 100% | 0.80 → 0.70 (0.90) | 5.20 → 5.30 (6.30) |
| Kingfisher | World | 65% | 0.70 → 0.70 (0.80) | 2.70 → 2.35 (2.60) |
| Kingfisher | Distant | 100% | 0.80 → 0.70 (0.80) | 4.30 → 4.20 (4.90) |
| Kingfisher | Distant | 65% | 0.70 → 0.70 (0.80) | 2.20 → 1.70 (2.00) |

Investigate repeated p95 above 2 ms on this GPU, or above 16 / 8 / 6 ms on this CPU with SwiftShader for Close-up / World / Distant. These local review targets round up the observed current maxima. Repeat under comparable load before diagnosing a regression. Shared CI gates the deterministic budgets. The fixed-view measurements cannot predict a busy game frame, cost of swapping levels or mobile performance.

## Design and trade-offs

- **Close-up** uses the existing Blender mesh, normals and exporter paths. All nine default GLBs matched the archived files byte for byte. The original 600-case static regression remains in place. No handoff or model definition was replaced.
- **Distant** starts from the authored solids before bevels. [The packer](../art/optimiser.py) converts the two aligned caps into a counterclockwise outline, extrusion axis and depth limits in glTF space. It rounds coordinates to integer micrometres. [The renderer](../optimiser.js) triangulates concave caps with Three.js ShapeUtils, reverses the lower cap, shares quad indices and splits normals at hard edges. Keeping separate solids protects gaps between contours. Existing unbevelled badges use the master throughout.
- **World** keeps master geometry for the painted coat, selected sight, white indices and signal material. Other primitives share their reduced geometry with Distant. This retains wider highlights near the camera without authoring a third asset set. Generic decimation, solid merging and texture downsampling were left out to protect small slots and material boundaries.
- **Surface and animation** use the same projection frame, material roles, image bytes, part names, node transforms and animation tracks. Generating a chip mask from a sharp mesh would lose the bevel cues, so the mask always samples the master. Vertex wear still depends on the current normals. Inspect sharp edges before using Distant near the camera. The two 512 × 256 painted PNGs remain full resolution.
- **Lifetime** is bounded to one reduced buffer set per visited primitive in the current family alongside its master. A comparison pin owns its copies. Family changes release both levels. Context loss removes stale GPU bindings even for cached geometry. Repeated switching tests inspect buffer reuse and disposal events. These checks do not measure total driver memory.
- **Interchange** uses ordinary GLB 2.0 with separate filenames and optional `asset.extras.detail`. Each file contains only the selected level. The consumer chooses swap thresholds. Compare shares distance and keeps A's level. Hip and ADS keep independent cameras. The selected level also applies to static and animated downloads, photos and turntables. The eight-view sheet always fits the turn at 1×.
- **Portable shots** keep version 1 at Close-up and 1×. Otherwise version 2 adds `detail` (Close, World or Distant) and `distance` (1, 3 or 8). Design files and undo history remain independent of the preview. The historical 001A proof build has a different Kestrel with no matching profiles. It hides those level controls for that master and rejects its version 2 shots.

## Verification and provenance

Baseline [merged WMF-R005](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/commit/2ba7e0ad4bd33b2bc7a8508503d0a86bb1779131) at `2ba7e0ad4bd33b2bc7a8508503d0a86bb1779131`. Runtime implementation `e5e6fb1363f2b1622fcbf7beeccefab048c03cbf`. Standalone size grew by 109,933 bytes (1.89%) for the profiles, controls, exporter and runtime. No new runtime libraries or network requests.

| HTML | Bytes | SHA-256 |
| --- | ---: | --- |
| WMF-R005 | 5,816,950 | `24c38ce2985b7d689f840d3ba88336741a6faaa37cf91d535e655523a67cbd50` |
| WMF-R006 | 5,926,883 | `e5de06bb81d8b6b90f9a7abd1cf18eb80db527fb1e43fe8af63a5299ac20a5cc` |

- A clean source archive, Blender 4.3.2 and Bun 1.4.5 reproduced the standalone and all 31 sample GLBs exactly. The workshop Kestrel master retained SHA-256 `ade036b41e8cceaab6fe2f6ebb93740873a3ed8f57526962991763986ec648fc`. Blender imports independently checked names, bounds after basis conversion, triangle counts and areas, material roles, packed image dimensions and animated tracks. The 3DLab CLI validated all 31 files and their triangle counts.
- Bun checked 2,520 static and 180 animated variants, including part identity and sampler data. Geometry checks cover winding, normals, duplicate and zero-area faces, edge pairing and UVs. Sight and landmark rays run at all three levels. A 1,000-change cycle alternates Puffin levels then changes family and checks disposal. This exercises a bounded cache under repeated use.
- Offline Chrome matched downloads to Bun and restored a painted shot, pin, context and edited animated Tern. The existing regression suite exercised virtual viewport widths, the local Pages prefix and the original GLBs. The new LOD controls ran on both renderers. No live deployment, visible-window test, physical mobile, other GPU vendor, other browser engine or independent game switching test was performed. Artistic acceptance remains with the owner.
- Original QSOL-IMC work under [Apache-2.0](../LICENSE). [Kestrel](../art/kestrel.py) now exposes the pre-bevel profiles when imported. The other eight models use the existing [002A reader](../handoff/002A/model.py), 002A–H jobs and reviewed JSON in [art](../art/). The runtime uses the vendored Three.js r169 under [MIT](../vendor/three-LICENSE.txt).
- Reviewed QSOL-IMC [GameTricks](https://github.com/QSOLKCB/GameTricks/tree/e5590358f1427542ea8c4a4abe25a349e7e21522) at `e5590358f1427542ea8c4a4abe25a349e7e21522`, Apache-2.0, `src/alpine.js` and `src/kernels.js` for distance-based detail and comparison with full geometry. The Foundry uses fixed review distances and its own solid construction.
- QSOL-IMC [3DLab](https://github.com/QSOLKCB/3DLab/tree/a717f8e4c86241532cab038b0db6f52b6f78fa12) at `a717f8e4c86241532cab038b0db6f52b6f78fa12`, Apache-2.0, provided the optional CLI validator and existing material checks in `cli/src/glb/surface.rs`. The earlier [offline loader](../tests/offline_loader.py) remains test-only. Neither repository was modified. No code from either was added to the runtime.

## Reproduction

Start in a clean checkout with the [build prerequisites](../README.md#rebuild-and-test). Use the archived HTML from the merge commit for the comparison. The archive hash is checked before loading. Run one renderer at a time.

```sh
bash check.sh
uv run --no-project python tests/repack.py
(cd build/lod && sha256sum -c ../../docs/r006/GLB-SHA256SUMS)
git show 2ba7e0ad4bd33b2bc7a8508503d0a86bb1779131:index.html > build/r005-original.html
uv run --no-project --with playwright==1.56.0 python tests/optimiser_browser.py
uv run --no-project --with playwright==1.56.0 python tests/optimiser_review.py build/r005-original.html
uv run --no-project --with playwright==1.56.0 python tests/optimiser_sheet.py
```

The default run writes PNGs, sheets and measurements under `build/optimiser-sw/`. Repeat the last three commands with `WMF_GPU=1` on a machine with ANGLE/OpenGL and check the actual renderer string in `build/optimiser-gpu/measurements.json`. For independent CLI validation follow [the 3DLab build instructions](WMF-R004.md#reproduction), then run the following from the Foundry root with the path to the local binary.

```sh
blender -b -t 4 --factory-startup --python-exit-code 1 -P tests/optimiser.py -- /path/to/lab3d
```
