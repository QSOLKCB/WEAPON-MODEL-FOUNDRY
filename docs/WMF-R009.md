# WMF-R009 · The Arsenal

[Open the inventory](../README.md#browse-the-arsenal) · [Phone layout](r009/phone.jpg) · [Art guide](../art/README.md#catalogue-credits-and-previews) · [Roadmap](../ROADMAP.md#wmf-007--the-arsenal)

An artist working offline can search for `rescue`, select the three matches and hand off a folder a colleague can browse from disk. Tern, Swift and Heron carry the selected parts and finishes, their own editable recipes and a link back to the original artwork. This implements the WMF-007 inventory review for nine originals.

![Offline workshop with Tern, Swift and Heron selected and Kestrel and Ibis starred](r009/arsenal.jpg)

## Inventory and storage

The nine original cards use each family's reset configuration at Close detail. The existing workshop still offers 40 silhouettes × five classic and ten patterned finishes, giving 200 classic and 400 patterned configurations. Badges, coats, levels and motion edits never increment the original count. Search matches all words across an entry's name, parts, finish, accent, detail, material, motif, category, tags, ID and credits. The first nine cards index their displayed defaults. Save a configuration to make it searchable in its own right.

[Arsenal](../arsenal.js) derives entries from the installed catalogue and [art records](../art/arsenal.json). The [panel](../arsenal-panel.js) keeps up to 32 named snapshots, eight personal tags per card and a set of favourites under `qsol.wmf.arsenal/1` in local storage. Each snapshot keeps a validated WMF preset and a detail level. Use an [Interchange project](WMF-R008.md) to keep the camera and shot. IDs such as `V0001` are local to one collection and can be reused after deletion.

**Catalogue ↓** writes `Arsenal.catalogue.json` in the `wmf-catalogue/1` format. It contains inventory totals, searchable entries and the personal `collection`. Restore reads only the format and collection, revalidates every preset and derives all credits and totals again. It rejects files over 1 MiB, duplicate keys, invalid references and incompatible recipes before asking to replace the collection. The browser may isolate storage by origin or file path. Access failures, invalid stored data, failed writes and detected conflicting writes leave the current edits in memory. Keep a JSON backup before leaving the page. Concurrent edits have no merge facility.

## Pack format

![The three exported models in the extracted offline HTML gallery](r009/gallery.jpg)

**Export pack** writes a stored ZIP in catalogue order. Filters change visibility and the selection count reports hidden items. The following files travel together.

| Path | Contents |
| --- | --- |
| `index.html` | Script-free local gallery with relative links and escaped user labels. Extract the archive before opening. |
| `catalogue.json` | `wmf-arsenal/1` with selected records, names, tags, favourite flags, parts, finish, detail, credit, triangle count, animation flag and file descriptors. |
| `models/<id>.glb` | One GLB per selection. **Tern clips** includes all four animations on each selected Tern. Other entries remain static. |
| `presets/<id>.wmf.json` | Editable design including optional painted strokes and Tern keys. Load in Foundry and choose the level on the card. |
| `previews/<id>.png` | 480 × 240 RGB rest view. The preview descriptor also records the corresponding GLB SHA-256. |
| `LICENSE` | Exact Apache-2.0 repository licence, referenced by the pack and each entry's artwork credit. |
| `SHA256SUMS` | SHA-256 for every other member. Run `sha256sum -c SHA256SUMS` inside the extracted directory. |

Only fixed original IDs and numbered variant IDs enter paths. The manifest records path, bytes and SHA-256 for the licence and each GLB, preset and preview. Names and personal tags are visible to recipients. Check them before sharing. Restore personal data with the catalogue backup. The pack ZIP is a delivery format, separate from the single-design 3DLab project.

## Geometry and rendering

The viewport and batch builder now share mesh preparation and GLB encoding. The batch owns private Three.js objects, level caches, exposed surface masks, painted maps and clip state. Each operation releases its geometry, textures and materials on exit. It never swaps the live family to take pictures. The browser renders one pending preview per frame, reuses cards across searches and revokes image URLs when discarding the tiles. A batch yields between assets. Cancellation suppresses the download even if a hash is still pending.

[Thumbnail generation](../thumbnail.js) projects the selected indexed triangles at rest. A fixed orthographic direction of (−1, 0.26, −0.44) and fitted projected bounds leave room for the long Peregrine and the tall Ibis. Four depth samples per pixel preserve openings. Linear base factors, worn vertex colours, sRGB base maps and linear roughness and metalness feed a simple key, rim, strip highlight and local depth shading. The final pixels use sRGB encoding. This CPU proof approximates lighting and samples the nearest texel. Use Studio for material review.

No master geometry, PBR settings, motion definitions, historical handoffs or vendor files changed. The nine default static GLBs still match the [published level hashes](r006/GLB-SHA256SUMS). Existing [Interchange archives](r008/ZIP-SHA256SUMS) also reproduced.

## Measurements

Measured from merged PR #19 at `6f93baf16da19ee9745ef7f091b32898bcbbc803`. Runtime implementation through `2188af22c4cf5cb4da6ddd4d73c30a389886997b`. The standalone HTML went from 5,979,558 to 6,020,045 bytes, an increase of 40,487 bytes (0.68%). Previews are generated on demand. A clean Blender rebuild reproduced the new HTML byte for byte.

| Fixture | Assets | Triangles | GLB bytes | Preview bytes | ZIP bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bun Selection, three rescue models | 3 | 13,972 | 883,260 | 1,037,799 | 1,942,339 |
| Chrome Rescue, same selection plus Night shift tag | 3 | 13,972 | 883,260 | 1,037,799 | 1,942,450 |
| Bun All, originals plus World Vector and Distant Tern | 11 | 61,936 | 3,771,056 | 3,805,263 | 7,625,451 |
| Full, originals plus 32 painted Close Kestrels | 41 | 673,652 | 34,621,096 | 14,183,253 | 48,972,102 |

On an AMD Ryzen 9 5950X with Bun 1.4.5, the eleven-asset pack took a median 2,151 ms over 11 warm builds after one warm-up, range 1,093–2,557 ms. This includes assembly, preview generation, hashes and ZIP construction in memory. It excludes disk writes and browser scheduling. PNGs use stored blocks and cost 345,933 bytes each. The browser buffers the archive and caps the payload at 64 MiB before ZIP headers. Slower devices can pause during individual models. No mobile performance budget has been established.

## Verification and corrections

- **Offline acceptance.** Headless Chrome 159.0.8154.107 passed with SwiftShader and with physical NVIDIA GeForce RTX 5060 Ti through ANGLE OpenGL. Both produced identical tagged Rescue ZIPs. The browser compared each downloaded PNG byte for byte with its displayed image, reopened the extracted gallery, restored an edited animated Tern and matched the individual animated export. A localhost project prefix also passed offline after initial load.
- **Independent preview check.** [Python](../tests/arsenal.py) uses the standard library to decode ZIPs, PNG chunks and GLB triangles. It compares the projected silhouette with non-background pixels every fourth pixel in each direction. The minimum intersection over union was 0.9699 across the eleven entries, against a 0.96 threshold. Replacing two previews and recomputing the checksums still failed. This test measures shape. Two finishes on identical geometry can share a mask.
- **Coverage.** All 40 silhouettes at Close, World and Distant with alternating patterned finishes and varying wear passed the same audit, as did the 41-entry pack. Blender 4.3.2 and the native 3DLab CLI independently opened the eleven GLBs. Blender checked selected parts, triangle counts, painted map sizes and Tern tracks. The CLI checked triangle and clip counts. The previous 42-GLB Interchange matrix also passed Blender, Three.js r169, 3DLab and headless Godot 4.8 at 120 Hz.
- **Layout.** At 1280 × 800 grid rows initially shrank below card height and covered Details. Intrinsic row sizing fixed the overlap. The [browser test](../tests/arsenal_browser.py) checks card rectangles and horizontal overflow at 1470 × 1240, 1280 × 800, 844 × 390, 390 × 844 and 320 × 660.
- **Labels and recovery.** Quoted names could break an image's alt attribute. Gallery output now encodes quotes and the test reopens a label containing markup and quotes. Other fixtures exercise corrupt imports, fake credits, blocked storage, cancellation, failed model visits, filtered selection and deletion. A first restore comparison mistakenly used the static download for an animated Tern. The corrected test compares the two animated files.
- **Open review.** Phone sizes are simulated. Physical mobile, additional browsers and GPU families, visible-window checks, deployed GitHub Pages and owner art approval remain open. No claim of cross-renderer pixel equivalence or external project editing is made.

## Reproduction

Start with the [build prerequisites](../README.md#rebuild-and-test). Run from the repository root. The larger matrix and benchmark are optional. To check another locally generated pack, pass its path to `tests/arsenal.py` in the same source revision.

```sh
bash check.sh
uv run --no-project python tests/repack.py
uv run --no-project python tests/handoff.py
WMF_BENCH=1 WMF_MATRIX=1 bun tests/arsenal.mjs
uv run --no-project python tests/arsenal.py
uv run --no-project python tests/arsenal.py build/arsenal/check-*.zip
uv run --no-project --with playwright==1.56.0 python tests/arsenal_browser.py
uv run --no-project --with playwright==1.56.0 python tests/browser.py
```

Set `WMF_GPU=1` for the inventory browser test on a Linux GPU host and check the printed renderer. To add native validation, follow the [pinned 3DLab build](WMF-R008.md#reproduction) and run the following command.

```sh
blender -b -t 4 --factory-startup --python-exit-code 1 -P tests/arsenal_blender.py -- build/lab/cli/target/release/lab3d
```

## Sources and attribution

Original models and implementation by QSOL-IMC, [Apache-2.0](../LICENSE). Source hashes identify [Kestrel](../art/kestrel.py) or the eight reviewed JSON files, with references to [001A and 002A–H](../handoff/). The thumbnail renderer follows the projection and depth-buffer approach of the repository's [Ibis thumbnail](../handoff/002G/thumbnail.py) and [Puffin proof](../handoff/002E/proof.py) at the baseline revision. The JavaScript version uses live indexed buffers, UVs, material maps, painted surfaces and fitted bounds. The unchanged [archive writer](../archive.js) comes from QSOLKCB/3DLab `site/src/archive.js` at `870b2ccfacd05aa6c5648a1d7191ae7381a9c019`, copyright 2026 Trent Slade and contributors, Apache-2.0. See the [adaptation record](WMF-R008.md#sources-and-attribution). Three.js r169 retains its [MIT licence](../vendor/three-LICENSE.txt).
