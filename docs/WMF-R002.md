# WMF-R002 · The Animator

[Open the workshop](../README.md#animate-tern-p4) · [Source guide](../art/README.md#author-a-tern-clip) · [Roadmap](../ROADMAP.md)

Tern P4 is the first animated family. Inspect turns the three signal bars towards the viewer, tips the front panel, rolls past the upper edge and settles back onto the original sight line. Idle keeps the opening clear. Equip lifts the prop into view. Reload is a fictional front-module gesture. The workshop supplies visual motion only. The consumer decides when to play it and what happens in the game.

![Inspect in the shipping workshop](r002/inspect.gif)

## What changed

The baseline is the merge of PR #12 at `bc433f51cb2e948f9c9af945d02ae47f99d3cd87`. Implementation commit `478145bbb9f1ba307944006808dd3ba2760e1bbe` adds [editable poses](../art/tern-motion.json), [sampling and glTF output](../motion.js) and the [workshop controls](r002/workshop.jpg). The original masters, approved JSON, historical handoffs, finish definitions and bundled Three.js r169 are unchanged.

The wrist moves the whole assembly. A second pivot at the front seam carries Stub or Sweep. Both profiles share the same motion. Pitch, yaw, roll and hinge are editable per key. The editor marks changed clips and protects rest keys. Edits last until reset or family change and travel in the animated GLB. Portable presets belong to WMF-R003.

| Clip | Seconds | Authored poses | Export samples | End behaviour in preview |
| --- | ---: | ---: | ---: | --- |
| Inspect | 3.20 | 9 | 81 | Rest |
| Idle | 4.00 | 5 | 98 | Loop through rest |
| Equip | 0.80 | 5 | 23 | Rest |
| Reload | 2.00 | 9 | 53 | Rest |

![All four clips at five points in time](r002/clips.jpg)

The baker uses shape-preserving Hermite tangents. Each segment has enough subdivisions for at least 24 intervals per second and includes its authored endpoints. Times, wrist displacement and unit quaternions become float32 tracks. Three samples the same keys that the GLB carries. The GLB uses linear translation and shortest-path quaternion interpolation. A consumer needs only core glTF 2.0 node animation. No new runtime dependencies, animation textures, skinning or per-frame mesh rebuilds.

Playback uses elapsed time. Selecting a clip while playing eases the current pose into the new first key over 180 ms. Pausing preserves an in-progress transition. Seeking cancels it. The transition is local to the workshop. Shadows and the inset update with the pose. Orbit and Side use cached rest bounds so changing finish or exporting during a turn cannot move the camera. Tern gets extra horizontal clearance on narrow viewports. A 16:9 first-person view retains the original lens.

## Export measurements

Porcelain, clean, in bytes. Static and animated versions use the same five meshes and eight materials. Two additional nodes carry the animation.

| Sight / front | Triangles | Static | Animated | Added |
| --- | ---: | ---: | ---: | ---: |
| Halo / Sweep | 4,900 | 301,824 | 317,732 | 15,908 |
| Halo / Stub | 4,420 | 272,724 | 288,624 | 15,900 |
| Low / Sweep | 4,632 | 284,524 | 300,424 | 15,900 |
| Low / Stub | 4,152 | 255,424 | 271,324 | 15,900 |

The standalone HTML grew from 5,690,434 to 5,703,959 bytes (+13,525). The 255 samples contribute 12,240 bytes of float data across the four clips. The rest of the increase per GLB comes from hierarchy, animation metadata and alignment. The browser also exported a Halo / Stub Kintsugi file with 80% wear and seed 41 at 356,432 bytes while switching families. Its PNG, wear metadata and clips survived the switch.

| Artifact | SHA-256 |
| --- | --- |
| Merged standalone | `fc26d9598200ecfa082983b6f630ff3d519a64e9edcee3d71095d22d148db45a` |
| Animator standalone | `8d1dfe59779f4a262df0a52d5725f84189644147faf99178e2e41ab691fa0b00` |
| Motion JSON | `5b31f02bdc5f52b61e5cea35d86381337f22bf5bc01daa8c426f7123fb5c9b97` |
| Halo / Sweep static, both revisions | `5187a0d7c1d323878312595ac7d262aac355ee6a9f24682a0983c1064278b47c` |
| Halo / Sweep animated | `a2aa702229ece37a19ec670c41d5dbd39f8907264921c88d22ddc5842d37526e` |
| Static catalogue in declaration order, filename followed by GLB bytes for each selection | `50d6d9d4c557f359cbdf1435cee0e715cc93196d4dd21d4a8966f3064e39dcae` |

## Does the exported motion match?

![Inspect at 0, 1.6 and 3.2 seconds in the workshop, imported Three.js and 3DLab](r002/inspect.jpg)

The sheet uses Halo / Sweep / Porcelain at 0, 1.60 and 3.20 seconds. The first two rows use the same camera, lights and crop. Hip and ADS show the actual first-person framing without the overlay. The last row shows 3DLab's own camera and lights. The supplied comparison sheets use SwiftShader. The silent GIF samples the live timeline at 20 fps and has a separate title strip.

- **Bun 1.4.5** checked the static digest over 600 configurations, including Tern exports during Inspect and Reload. All 60 animated variants retained the static geometry, material and image payloads. Four silhouettes × four clips × 101 times gave 1,616 sampled poses. The test also exercised 64 transitions, including restarts, and compared reverse seeks. Orbit and Side stayed in frame at aspect ratios 0.7 and 16/9. The first-person grip may leave through the bottom edge. Both sights stayed clear during Idle and at the end of each clip. Other clips move through the centre by design.
- **Blender 4.3.2 and bpy 4.3.0** reopened four GLBs and replayed all four clips backwards at five sample times per clip. The largest absolute element difference across 400 mesh world matrices per importer was 0.00000127 after conversion to Y up. Blender interpolates quaternion components differently between keys. The [test](../tests/animation.py) saves an editable scene for each pairing with Inspect active.
- **Headless Chrome 159.0.8154.107** ran offline on ANGLE/OpenGL with a physical NVIDIA GeForce RTX 5060 Ti and separately on software SwiftShader. A stock Three GLTFLoader and AnimationMixer replayed the downloaded Halo / Sweep file. Across 30 pairs of 960 × 540 frames, the largest matrix difference was below 0.00000004. Maximum per-frame mean absolute RGBA differences on the 0–255 scale were 0.000102 on RTX and 0.000235 on SwiftShader. These results apply to the matched Three setup. They do not imply a lighting match across engines.
- **3DLab** validated all four Porcelain GLBs in its native CLI. Its offline studio reported 4,900 triangles and 0.0834 × 0.371 × 0.5128 m at rest for Halo / Sweep. We played each clip and scrubbed to 0%, 50% and 100%. The independent studio coverage measures visible paint and timing, without asserting pixel equality.
- **Packaging** passed the standalone file, project-prefixed loopback HTTP and network-disabled checks. Served and local animated downloads matched. The existing regression suite covered all 40 silhouettes, 80 wear round trips, 1,000 seeded configuration switches, WebGL context restoration, the handoff packages and Kestrel re-imports. The [workflow](../.github/workflows/workshop.yml) retains the generated animation samples and Blender scenes. External repositories are optional for local cross-checks.

## Pier Zero at display size

![The first Pier Zero frame at its native 1280 by 720 resolution](r002/pier.jpg)

RailShooterLab consumes Frame, Grip, Shell, Halo and Stub from the approved profile JSON. Its converter matched the eight-family subset byte for byte (`c676d079e6e30d1e6acd52340fe767f9552d90f9b4db918b30ca364a5765e1ff`). Its extrusion produced 818 vertices and 1,316 triangles for Tern. The equivalent bevelled workshop static model has 4,420 triangles. The game uses its own palette, lens, shading and bitmap cache. This checks the static consumer path. It does not demonstrate a GLB importer or animation integration in the game.

The [probe](../tests/pier.py) mirrored the actual 660 × 760 bitmap draw using the game's transform on the first 1280 × 720 canvas. At alpha ≥ 128, 50,141 pixels occupied a 295 × 227 rectangle starting at (694, 493), before the HUD. The upper plane, dark recess, three orange bars, Halo opening and paired orange tips survive. Protect them in WMF-006. Small chamfer highlights are lost in the conversion and the grip sits below the frame. Retain a separate close-up model for Inspect.

## Corrections and limits

- The first Idle draft obstructed the Low centre ray at 27 of 101 times. The lift and pitch exceeded the clearance. Reducing the peak lift from 3 to 1 mm in asset space and pitch from 0.3° to 0.1° cleared every sampled Idle pose.
- Inspect crossed the left edge in narrow ADS. The resting lens assumed a static silhouette. Tern now reserves horizontal space for motion. The [framing test](../tests/animation.mjs) projects actual vertices through preview cameras and checks transition samples.
- Immediate GPU readback in the comparison harness sometimes captured empty or partial frames. Capturing on the following animation frame fixed the matched Three comparison. An independently paused, just-opened 3DLab view also occasionally showed only part of the prop on ANGLE/OpenGL. The browser check now plays each clip before seeking and checks visible coat pixels as well as the clock. The cold-load cause remains unresolved. No external viewer was changed.
- Optional hands, other animated families, persistent presets and game-specific timing remain outside this pass. No guarantee covers all artist edits, decorative intersections, physical mobile devices, visible-window presentation, other driver combinations or the live Pages deployment. Owner review remains the artistic acceptance step.

## Reproduction

Use Blender 4.3.2 on PATH for byte comparison. Run from the repository root. The first four commands need only this checkout and the indicated tools. The optional GIF step uses FFmpeg.

```sh
bash check.sh
uv run --no-project python tests/repack.py
uv run --no-project --with playwright==1.56.0 python tests/browser.py
uv run --no-project --with playwright==1.56.0 python tests/motion_browser.py
uv run --no-project --with playwright==1.56.0 python tests/motion_gif.py
```

For the optional consumer checks use disposable copies of the revisions below. Build 3DLab with its standalone packer and native CLI, and RailShooterLab with Bun in those copies. The scripts use local files. Omit `WMF_GPU` to request software rendering and check the printed renderer before reporting hardware results.

```sh
(cd ../3DLab && uv run --no-project python tools/standalone.py && cargo build --release --locked --manifest-path cli/Cargo.toml)
for file in build/animation/{Halo,Low}{Stub,Sweep}.glb; do ../3DLab/cli/target/release/lab3d validate "$file"; done
WMF_GPU=1 uv run --no-project --with playwright==1.56.0 python tests/motion_browser.py ../3DLab
uv run --no-project --with playwright==1.56.0 python tests/motion_browser.py ../3DLab
uv run --no-project --with playwright==1.56.0 python tests/motion_sheets.py
uv run --no-project python ../RailShooterLab/tools/foundry.py . --check
(cd ../RailShooterLab && bun tools/build.js)
uv run --no-project --with playwright==1.56.0 python tests/pier.py ../RailShooterLab/build/RailShooterLab.html
```

## Sources and attribution

Original Tern artwork and new motion by QSOL-IMC under [Apache-2.0](../LICENSE). The [WMF-002A handoff](../handoff/002A/START.md) and its approved [profiles](../art/tern.json) are unchanged. The [Three.js licence](../vendor/three-LICENSE.txt) remains embedded. Sources below were used for verification only.

- [3DLab at a717f8e](https://github.com/QSOLKCB/3DLab/tree/a717f8e4c86241532cab038b0db6f52b6f78fa12), QSOL-IMC, Apache-2.0. Used `site/src/glb.js`, `site/src/motion.js`, `site/src/motion-panel.js`, `tests/portable.py`, `tools/standalone.py` and the native `cli/`. The [test-only loader helper](../tests/offline_loader.py) imports `site/vendor/three/loaders/GLTFLoader.js` and `utils/BufferGeometryUtils.js` from its Three r169 distribution under MIT. It rewrites a relative import in memory for data URLs. The new loader stays out of the published HTML.
- [RailShooterLab at 17f862a](https://github.com/QSOLKCB/RailShooterLab/tree/17f862ad5ee6ed3abf39e1f9ba619d68152ddac8), Trent Slade and contributors, QSOL-IMC, Apache-2.0. Used `tools/foundry.py`, `tools/build.js`, `site/src/foundry.js`, `site/src/mesh.js`, `site/src/models.js`, `site/src/arsenal.js` and `tests/browser.py`. The first-frame capture is a JPEG of the game canvas. See its [NOTICE](https://github.com/QSOLKCB/RailShooterLab/blob/17f862ad5ee6ed3abf39e1f9ba619d68152ddac8/NOTICE) for art, fonts and upstream credits.
