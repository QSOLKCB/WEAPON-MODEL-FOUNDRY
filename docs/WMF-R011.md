# WMF-R011 · The Agent Workbench

[CLI and SDK](../workbench/README.md) · [Schema](../workbench/request.schema.json) · [Review recipe](../workbench/requests/batch.json) · [Reference hashes](r011/BATCH-SHA256SUMS)

## Can a tool reproduce an artist’s export?

Yes for the four configured files below. The command-line batch and the browser workshop produced identical GLBs from the same presets and detail levels. The three design cards are rendered by the existing Arsenal thumbnail code. The static and animated Tern share the same rest preview.

![The generated offline review sheet with Kestrel, Tern and Kingfisher](r011/review.jpg)

| Design | Detail | Indexed vertices | Triangles | GLB bytes |
| --- | --- | ---: | ---: | ---: |
| Kestrel C9 · Field / Reflex / Short · Dune | Close | 24,556 | 21,796 | 746,776 |
| Tern P4 · Halo / Sweep · Basalt with Isobar paint | World | 6,164 | 2,964 | 455,548 |
| Same Tern with four clips | World | 6,164 | 2,964 | 471,468 |
| Kingfisher K7 · Vault / Stirrup · Kintsugi · 45% wear | Distant | 2,076 | 1,076 | 117,460 |

The starting revision after PR #21 was `6a5b0d4931b0909c01a984b3348f24d2436da847`. Implementation and tests through `b5439451f50c03a3be259a4ec52413273176f70f`. The workshop stayed at 6,020,045 bytes with SHA-256 `32d7790086596babcd054fb21f43a61f81cf2863c1930ac1f7051de132d41cbd`. Its nine families, 40 silhouettes, 600 base configurations, art and historical handoffs are unchanged.

The example output totals 2,868,753 bytes. SHA-256 of its [file list](r011/BATCH-SHA256SUMS) is `4049d1d5b4185b7b4c79c7b1d6d4583be357f65812c7adb82f89728fbcbfb74f`. Six local invocations matched, as did the clean checkout. On an AMD Ryzen 9 5950X with Bun 1.4.5, after one warm-up, the median of five runs was 754.2 ms (688.9 to 768.9 ms). Each timed a new CLI process through exit, including engine load, generation, inspection and writes to a new temporary folder. Other tests were active. File verification ran outside the timer.

## Implementation

- [Request handling](../workbench/request.mjs) expands partial recipes from installed defaults and passes every item through the same [preset validator](../workshop.js) before work starts. An artist can also pass an entire edited preset. No request can set a script, file path or renderer import.
- [The engine](../workbench/engine.mjs) checks the installed HTML against the repository checksum and loads its non-UI module with the embedded Three.js dependency in private temporary storage. The [SDK](../workbench/sdk.mjs) uses the existing [isolated asset path](../arsenal.js), [geometry packing](../app.js), [paint](../texture.js) and [previews](../thumbnail.js). The review sheet runs from disk without JavaScript.
- [Blender](../workbench/rebuild.py) regenerates each requested family from copied repository sources. The builder records input digests and master hashes. Only the generated master for the current family replaces its installed bytes during synchronous assembly. The original is restored even if export fails. Detail reduction uses the same published outline profiles as the editor. Source masters contain all part options. See [editing notes](../art/README.md#agent-workbench-masters).
- [Inspection](../workbench/inspect.mjs) combines the [client reader](../examples/src/asset.js), installed part and material roles, bounded PNG decoding, re-encoding and the [topology checks](../workbench/topology.mjs) extracted from the existing regression suite. Every configured model is inspected before publication. An independent digest covers oriented triangles per part and role. A reordered triangle fixture changes the byte hash and preserves that digest.
- [The CLI](../workbench/cli.mjs) creates a new directory after generation, opens files exclusively and writes checksums last. The 64 MiB limit applies to final files. Peak process memory can be higher. A killed process can leave an incomplete directory. Use a fresh destination and verify the complete file list.
- Bun already runs the exact Three.js workshop code and Blender supplies geometry generation. A Rust CLI would still need this engine or a second implementation of the export path. The measured batch supplies no reason to add another mandatory toolchain.

## Verification and limitations

| Local check | Observed result |
| --- | --- |
| [CLI and SDK](../tests/workbench.mjs) | All 600 base configurations generated and inspected. All 31 WMF-R006 hashes matched, including painted and animated fixtures. Invalid recipes, duplicate keys, oversized requests, broken PNGs, collapsed triangles, non-finite positions and output collisions rejected. |
| [Source builds](../tests/workbench_blender.py) | Blender 4.3.2 and the 4.3.0 bpy wheel each produced nine matching master GLBs and 39 byte-identical configured exports against the installed generator. Reopened nine editable scenes, nine master GLBs and 39 configured GLBs in each version. Checked mesh names, triangle counts, roles, image sizes and clip tracks. |
| [Offline review](../tests/workbench_browser.py) | Playwright 1.56.0 and headless Chrome 159.0.8154.107 with software SwiftShader. Sheet links and widths checked at 390 and 1440 CSS pixels. Four workshop downloads matched. Independent projection against preview pixels gave a minimum sampled silhouette intersection over union of 0.9823. |
| Cross-version experiment | Blender 5.0.1 built the [two-family example](../workbench/requests/build.json). Both master byte hashes differed. Close and World geometry digests changed despite matching triangle counts. Distant outputs matched. The cause of the geometry differences remains open. |
| Historical checks | A fresh checkout passed `check.sh`, repack, the eight profile handoff audits, the 31 GLB and 12 Interchange ZIP checksum lists. |

An early loader worked with Bun 1.4.5 but exceeded the data URL module path limit in Bun 1.3.6. Private temporary modules worked in both. Assuming all 512-wide maps used truecolour also rejected four valid painted references. The inspector now reads PNG colour type and checks both indexed and RGB rows. The first in-memory SDK response included unset map fields that JSON omitted. The SDK returns the same JSON values as the CLI and manifest.

The command interface is synchronous and bound to this checkout’s asset profile. It does not import arbitrary glTF, generate new families, run remote jobs or produce an animated Blender rig. Editable Blender scene bytes are outside the deterministic export claim. The CLI needs no physical GPU. The preview checks measure coverage, and the GLB comparisons measure file identity. Physical mobile, visible-window and wider GPU checks, deployed Pages, artistic approval and release qualification remain open.

## Reproduction

Use the repository root, a new output path and Blender 4.3.2 on PATH. The normal Bun suite validates the 600 recipes and replays the reference files. Enable the full matrix to generate and inspect every configuration.

```sh
bun workbench/cli.mjs workbench/requests/batch.json --out build/my-review
cmp build/my-review/SHA256SUMS docs/r011/BATCH-SHA256SUMS
(cd build/my-review && sha256sum -c SHA256SUMS)
WMF_MATRIX=1 bun tests/workbench.mjs
bun tests/workbench.mjs --build
blender -b --factory-startup --python-exit-code 1 -P tests/workbench_blender.py
uv run --no-project --with playwright==1.56.0 python tests/workbench_browser.py
bash check.sh
```

The two Bun test invocations prepare `build/workbench/review` and `build/workbench/source` for the import and browser tests. The [CI workflow](../.github/workflows/workshop.yml) uses the existing pinned Python environment with `--build --bpy` and collects both folders and the screenshot in its review artifact.
