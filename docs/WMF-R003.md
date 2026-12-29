# WMF-R003 · The Workshop

[Workshop controls](../README.md#save-and-compare-designs) · [Roadmap](../ROADMAP.md#wmf-005--the-workshop) · [Cosmetic authoring](../art/README.md#add-compatible-cosmetics)

**Result.** A 249-byte [Kestrel preset](r003/Vector.wmf.json) restored the same visible parts, finish and wear in a fresh offline browser context. Its neutral Orbit canvas matched the saved canvas exactly on each tested renderer. The browser and Bun exported the same 766,156-byte GLB. The two checks cover appearance and exported data separately.

![Pinned Field, Reflex, Short and Dune beside Compact, Open, Sleeved and Kintsugi](r003/comparison.jpg)

| Review at 1440 × 960 | First capture | Second capture |
| --- | --- | --- |
| Field / Reflex / Short / Dune, neutral Orbit | [PR #13](r003/before.jpg) | [With design toolbar](r003/after.jpg) |
| Compact / Open / Sleeved / Vector, Kintsugi, Glacier, 72% wear, seed 905 | [Saved design](r003/saved.jpg) | [Reopened from disk](r003/reopened.jpg) |
| A/B controls | [Vector and Horizon in Side](r003/badges.jpg) | [Invalid part during Tern inspection](r003/rejected.jpg) |

The toolbar reduced the default 1120-pixel-wide viewport from 844 to 786 pixels high at this window size. The file round trip compares equal-sized canvases before JPEG capture. [Narrow screens](r003/mobile.jpg) stack the panes at 540 CSS pixels and below.

## Portable designs

[workshop.js](../workshop.js) snapshots the same fields for history and file export. Save downloads UTF-8 JSON with a trailing newline. Version 1 uses the following contract.

| Field | Meaning |
| --- | --- |
| `format`, `version` | Literal `wmf-preset` and integer `1`. Reject unknown versions. |
| `family`, `parts` | Exact family ID and a complete set of slots from [the catalogue](../app.js). All have `optic` and `front`. Kestrel also requires `stock` and `badge`. Compact, Open and Sleeved use the IDs `PDW`, `Irons` and `Sleeve`. |
| `finish`, `accent` | One family finish or original pattern and a signal colour ID. Factory preserves the source pigment. |
| `wear`, `seed` | Integer percentage 0–100 and integer 0–65535. |
| `motion` | Optional for [edited Tern](r003/Tern.wmf.json) only. Lists of pitch, yaw, roll and hinge degrees for every key of each original clip. [Source timing, translations and pivots](../art/tern-motion.json) stay in the workshop. Rest keys are locked. |

A file refers to the embedded catalogue. It contains no meshes, image URLs, scripts or playback clock. Keep the standalone alongside files for archival use. Future incompatible changes to part IDs, key order, palettes or bindings need migration or a new format version.

The loader checks the 16 KiB limit, JSON syntax, duplicate and unknown fields, IDs, part availability, texture shape, numeric ranges and motion layout before applying a design. It discards superseded reads and rejects a slow read if an intervening edit changed history. Loading a valid file resets presentation to neutral Orbit at rest. Undo can restore the previous design. History holds 64 snapshots in this tab, coalesces a slider drag and drops the redo branch on a new edit.

Compare freezes the current pose and copies visible geometry and materials once. Both views share immutable livery textures, lights and orbit controls. Within a family they share the combined longitudinal bounds. ADS uses each sight's offset. Across families the cameras keep their own framing, so the panes cannot measure relative size. **Use A** restores the pinned design at rest. Only B reaches either exporter.

## Geometry and packaging

Original QSOL-IMC artwork and code under [Apache-2.0](../LICENSE). The [Blender script](../art/kestrel.py) writes the unchanged 853,424-byte master before adding the mirrored enamel graphics to an 888,084-byte workshop master. Cut corners preserve the border without a bevel pass on each thin layer. The chevrons and sunset reuse five material roles. On first use a badge allocates one group of five primitives. The badge adds no texture. Signal colour overrides work on all nine families.

| Kintsugi fixture | Badge triangles | GLB vertices | Triangles | Meshes | GLB bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Vector](r003/Vector.wmf.json) | 248 | 21,676 | 19,400 | 9 | 766,156 |
| [Horizon](r003/Horizon.wmf.json) | 456 | 21,948 | 19,608 | 9 | 774,716 |

Both contain eight materials and one 256 × 128 embedded PNG, 128 KiB decoded RGBA before mipmaps. The 40 base silhouettes and 15 finishes still give 600 static exports. Eight Kestrel silhouettes × two extra badges × 15 finishes add 240 cases. The 840 cases rotate colours, wear and seeds. This samples those settings without exhausting them. The largest selection measured 22,956 triangles.

| Reference | Revision or SHA-256 |
| --- | --- |
| PR #13 merge | `c58633bc0d623fcfd4ba0cb9ab9d49cd1a38b040` |
| Workshop implementation | `52bb4d7b9851d3680039fd835d0f96f839de7488` |
| Original HTML, 5,703,959 bytes | `8d1dfe59779f4a262df0a52d5725f84189644147faf99178e2e41ab691fa0b00` |
| Current HTML, 5,769,550 bytes (+65,591) | `005975180b6c7c38ddc094300a31467be5f14254105ea5971a6c5d0c6cafbc92` |
| Original Kestrel master | `6a9ddb9025ae8b35e60adfb42883a95f6f070a632e94455763c964ba6b392e0d` |
| Workshop master | `ade036b41e8cceaab6fe2f6ebb93740873a3ed8f57526962991763986ec648fc` |
| Vector GLB | `a59c373eb15a583d6db1f8605c95de38539f4014c640caf0a2b0b1d4ae49ca0d` |
| Horizon GLB | `df43ed4ab1b5bef23b3c7c8ce3a18a694c56ff15310672c7e8f26b3f7f0aa587` |

## Measurements

Ubuntu 26.04.1, Chrome 159.0.8154.107 headless, Three r169, 1280 × 720 window. [Review probe](../tests/review.js) with Vector, four warmups, 30 camera updates or 40 in-memory preset restores. Milliseconds show median / p95 / maximum. Rendering includes the visible canvas copies, shadow updates and a final WebGL pixel readback. The inset stays unchanged as during a drag. Restores exclude file and DOM work. These samples do not measure display refresh or predict game frame rates.

| Operation | RTX 5060 Ti, ANGLE/OpenGL | SwiftShader, software |
| --- | --- | --- |
| Parse, validate and apply, same family | 0.1 / 0.2 / 0.2 | 0.1 / 0.2 / 0.2 |
| Single, 100% | 1.1 / 2.0 / 2.3 | 16.4 / 18.3 / 18.3 |
| A/B, 100% | 1.7 / 2.7 / 4.5 | 25.6 / 27.2 / 27.3 |
| A/B, 65% | 2.0 / 2.3 / 2.4 | 19.8 / 21.9 / 22.3 |

Each pin added 43 tracked geometries and zero textures. After unpinning, counts returned to 98 geometries, 12 textures and four programs on the GPU run with the independent loader, and 58, 11 and four in the software run without it. Eight additional cycles per run returned to those same counts. The Bun test also checks disposal events across 30 pin, edit and family changes. These counts cover Three.js resources only.

## Qualification and corrections

- A fresh build with Blender 4.3.2 reproduced the HTML, original Kestrel and both decorated exports byte for byte. Bun 1.4.5 passed the legacy 600-export digest, 80 wear round trips, 1,000 seeded transitions, 60 animated payloads, 1,616 pose samples, 64 transitions and the new preset suite. The archived handoff tests also passed.
- Blender matched oriented triangles, UVs, part names, transforms, factors and embedded texture samples. Maximum normal component error was below 0.00016 and colour error below 0.00318 for both badges. The [3DLab CLI](https://github.com/QSOLKCB/3DLab/tree/a717f8e4c86241532cab038b0db6f52b6f78fa12/cli) confirmed bounds, counts, factors, decoded image hashes and centre samples. The same unmodified checkout supplied test-only Three.js loading and Tern playback following [WMF-R002 provenance](WMF-R002.md). No runtime dependency was added.
- Enabling wear after a clean comparison initially left dark trim on one side. The renderer reused an earlier vertex upload. Invalidating the shadow pass when burnishing refreshed the colour stream. Identical panes matched at 100% and 65% in the browser fixture.
- Wide history controls overflowed at 320 pixels. Compact labels and wrapped controls passed the [viewport sweep](../tests/workshop.py). The test also freezes Tern at 1.6 seconds and returns only the live view to rest.
- A Kestrel file with Tern's Stub front now explains the incompatible choice. It preserves the current animation download, timeline, pin and history. Invalid versions, missing fields, corrupted texture fixtures, duplicate keys and delayed reads also have regression coverage.
- Chrome loaded the file offline and served project-relative HTML with networking disabled after the document request. WebGL context restoration and exports passed. Owner review, visible windows, physical mobile, other browser engines, live Pages and independent visual calibration of the new cosmetics remain open.

## Reproduction

Run the [build prerequisites](../README.md#rebuild-and-test) from a clean checkout with Chrome installed. The first command includes the Bun preset matrix and Blender badge imports.

```sh
bash check.sh
uv run --no-project python tests/repack.py
uv run --no-project --with playwright==1.56.0 python tests/workshop.py
uv run --no-project --with playwright==1.56.0 python tests/browser.py
uv run --no-project --with playwright==1.56.0 python tests/review.py index.html build/after
```

For the optional consumer checks, use the [pinned 3DLab build](WMF-R002.md#reproduction). Confirm the reported renderer before attributing a run to hardware.

```sh
WMF_GPU=1 uv run --no-project --with playwright==1.56.0 python tests/workshop.py
WMF_GPU=1 uv run --no-project --with playwright==1.56.0 python tests/review.py index.html build/after ../3DLab
blender -b -t 4 --factory-startup --python-exit-code 1 -P tests/interchange.py -- --presets ../3DLab/cli/target/release/lab3d
```

Inspect `build/presets/` for exported fixtures and screenshots and `build/after/metrics.json` for timings. See the [remaining browser and animation checks](../README.md#browser-checks).
