# WMF-R004 · The Texture Foundry

[Controls](../README.md#paint-the-coat) · [Material guide](../art/README.md#painted-coats) · [Roadmap](../ROADMAP.md#wmf-003--the-material-laboratory)

**Result.** The [WMF-R003 Vector design](r003/Vector.wmf.json) now accepts an editable coating. Its [473-byte painted preset](r004/Vector.wmf.json) reproduced the 997,208-byte export offline. Both embedded maps matched their decoded Blender and 3DLab data. Removing the layer recovered the 766,156-byte reference GLB.

![Imported Kestrel before and after Slipstream, with clean and worn detail under three rigs](r004/lighting.jpg)

The top row compares Kintsugi with Slipstream enamel over the same Kintsugi base. Both have Glacier signal paint, the Vector badge and 72% trim wear. The lower pairs isolate wear on Slipstream. Clean disables chips and trim wear and omits the Bare metal stroke. The worn row uses 57% chips and 72% trim wear, both seeded at 905. The three columns use identical Side cameras at 1280 × 720 and −36° key angle. The sheet crops the imported views.

| Inspect | Evidence |
| --- | --- |
| Neutral Orbit at 1600 × 1000 | [Original](r004/original.jpg) · [Painted](r004/painted.jpg) · [Pinned A/B](r004/comparison.jpg) |
| Alternate prints | [Faultline](r004/faultline.jpg) · [Isobar](r004/isobar.jpg) · [Animated Tern](r004/tern.jpg) |
| Independent Three.js import | [Live Side](r004/Side-live.png) · [Reopened Side](r004/Side-imported.png) |
| Panel tools | [Colour](r004/Vector-Colour.png) · [Packed channels](r004/Vector-Packed.png) · [Chip mask](r004/Vector-Chips.png) · [Mobile layout](r004/mobile.jpg) |

## Surface construction

[texture.js](../texture.js) rasterises the selected coat triangles into a rest-space coverage mask. Sloped normals, upper faces and the perimeter increase exposure. A seeded patch field and short horizontal scuffs break up that mask. Slipstream uses diagonal bands and offset checkers, Faultline nests stepped islands, and Isobar bends contour lines around regularly spaced index bands. Ink and metal marks replay over a cached substrate. Erase restores those underlying pixels. The three coatings vary roughness and metallic response without changing geometry, trim, signal paint, normal data or the ten original livery files.

The live model owns two 512 × 256 RGBA8 textures, 1 MiB before mipmaps. The unpainted substrate cache uses another 1 MiB of CPU arrays and the exposure mask 128 KiB. A pin owns a separate pair so brush updates cannot change A. The PNG writer stores repeated colours losslessly in a palette and switches to RGB when a 257th colour appears. In the first unmarked Kestrel probe, this cut the two-map GLB from 1,520,596 to 997,196 bytes. The four-stroke review fixture below is slightly larger.

## Portable recipes

Both [version 1](WMF-R003.md#portable-designs) and version 2 use `wmf-preset`. Only a design with an active texture layer writes version 2. The additional required `texture` object has the following fields.

| Fields | Accepted values |
| --- | --- |
| `pattern`, `material` | Plain, Slipstream, Faultline or Isobar and Satin, Enamel or Alloy |
| `ink`, `seed` | Lowercase six-digit hex colour with leading # and integer 0–65535. The top-level seed still controls trim wear. |
| `scale`, `angle` | Integer 50–200 percent and 0–359 degrees |
| `grain`, `chips` | Integer 0–100 percent |
| `strokes` | Ordered arrays of tool, ink, radius and alternating integer x, y pixel coordinates from the upper left. Radius 1–24, x 0–511, y 0–255. Ink, Strip and Erase accept paths. Wing and Bars take a single point. |

A layer accepts up to 80 strokes, 900 points and 8,192 pixels of summed horizontal and vertical travel. The file limit stays 16 KiB. Brush size and the active tool are session settings. A saved stroke keeps its own colour even when the pattern ink changes. The [painted Tern file](r004/Tern.wmf.json) combines the layer with the existing Inspect edit. Keep the HTML with archival recipes. The GLB carries the baked result for consumers.

## Measurements and verification

| Fixture | Triangles | Original GLB | Painted GLB | Difference |
| --- | ---: | ---: | ---: | ---: |
| Compact / Open / Sleeved / Vector, Kintsugi | 19,400 | 766,156 B | 997,208 B | +231,052 B |
| Halo / Sweep / Porcelain, four clips with edited Inspect | 4,900 | 317,732 B | 588,804 B | +271,072 B |

| Revision or file | Git SHA or SHA-256 |
| --- | --- |
| Merged PR #14 | `0cb08476fbc4b903231d7a806e2fed580c470155` |
| Implementation | `1f453dbd751331ee3386600ec764aa1fe10b14fc` |
| Starting HTML, 5,769,550 B | `005975180b6c7c38ddc094300a31467be5f14254105ea5971a6c5d0c6cafbc92` |
| Painted editor, 5,794,184 B (+24,634) | `75c3d7083171b95d18fc65614aff82ca7d8f63076c7bf4bee6be02dc2cf3ff94` |
| Painted Vector GLB | `8c94d97c3460ae15b10d878fedbe0b76bb8cca3fd8295ac12fde6bf2c51d232f` |
| Animated Tern GLB | `25441c371d402a8cf8e69dc54c7ba90795ced1457154221fa8e5c3cabd66de8a` |

- **Build and catalogue.** A clean Blender 4.3.2 build reproduced the standalone HTML and both painted GLBs byte for byte. Bun 1.4.5 passed the existing 600-export compatibility digest, 840 preset cases, 1,000 seeded transitions, 80 wear round trips and Tern animation checks. Each of the 40 silhouettes received a sampled coating, full PNG decode, family switch, restoration and layer removal. Corrupt recipes, excessive work, invalid map dimensions and pin ownership have isolated tests.
- **Independent import.** Blender matched every RGBA byte of the Kestrel and Tern maps after row conversion, checked sRGB and Non-Color assignments, traced green to roughness and blue to metallic, and imported the four Tern actions on both pivots. The 3DLab CLI matched both decoded hashes, triangle counts and linear centre samples. Red stores the exposed-metal mask and has no occlusion binding.
- **Rendering.** Chrome 159.0.8154.107 on Ubuntu 26.04.1 passed file and local project-prefix tests. Headless ANGLE/OpenGL on an RTX 5060 Ti and software SwiftShader exercised direct and panel painting, undo, pinning, map downloads, a fresh session and invalid files. Three.js GLTFLoader reopens across Side, Orbit, Hip and ADS had mean absolute RGBA errors below 0.0012 on the 0–255 scale. A single channel differed by up to 59. Exact texture recovery does not guarantee an identical framebuffer.
- **Cost.** For 24 successive seed changes on Vector, median / p95 CPU bake time was 4.8 / 5.2 ms in the hardware session and 6.45 / 11.2 ms in the software session. One subsequent in-memory pack took 31.8 and 39 ms respectively. These timings exclude screen refresh and file I/O. In both loader runs, six pin, unpin and layer removal cycles settled at eight, six and four tracked textures respectively, including the independent viewer resources.

## Corrections and open limits

A flexible size slider initially squeezed the brush selector down to its arrow. Giving the selector a fixed share kept it readable across 320–1920 pixel widths. Hiding the configuration inset during painting also risked a 1 × 1 redraw. The renderer skips the hidden inset and refreshes it on Done. Browser checks cover both.

One headless NVIDIA run during concurrent browser tests failed a combined canvas and GLB assertion. It did not identify which comparison failed. An isolated repeat matched both, 20 additional fresh contexts reproduced the saved canvas and the final full run passed. The checks now identify the failing comparison and retain mismatched canvases. The original cause remains unconfirmed.

Shared UVs can duplicate a mark or stretch it around caps. Chips approximate exposure, and the editor has one bounded layer. Physical mobile input, visible windows, other browsers, deployed Pages, Godot review of the painted files and owner artistic acceptance remain open.

## Reproduction

Run with the [workshop prerequisites](../README.md#rebuild-and-test). The shell suite includes [Bun PNG checks](../tests/texture.mjs) and [Blender re-import](../tests/texture.py). Chrome captures and example exports go to `build/textures/`.

```sh
bash check.sh
uv run --no-project python tests/repack.py
uv run --no-project --with playwright==1.56.0 python tests/texture_browser.py
uv run --no-project --with playwright==1.56.0 python tests/browser.py
```

For the optional [3DLab checkout](https://github.com/QSOLKCB/3DLab/tree/a717f8e4c86241532cab038b0db6f52b6f78fa12), follow [the local build instructions](WMF-R002.md#reproduction). Omit `WMF_GPU` for SwiftShader and confirm the reported renderer.

```sh
blender -b -t 4 --factory-startup --python-exit-code 1 -P tests/texture.py -- ../3DLab/cli/target/release/lab3d
WMF_GPU=1 uv run --no-project --with playwright==1.56.0 python tests/texture_browser.py ../3DLab
WMF_GPU=1 uv run --no-project --with playwright==1.56.0 python tests/texture_sheet.py ../3DLab
```

New artwork, brushes and map generation are original QSOL-IMC work under [Apache-2.0](../LICENSE). The optional verification used the unmodified 3DLab CLI, including `cli/src/glb/surface.rs`, and its test-only Three r169 GLTFLoader and BufferGeometryUtils via [the existing helper](../tests/offline_loader.py). See [licences and paths](WMF-R002.md#reproduction). The offline runtime retains the vendored [Three.js licence](../vendor/three-LICENSE.txt).
