# WMF-R012 · The Final Qualification

[Build the review copy](../README.md#review-the-offline-candidate) · [Archive digest](r012/CANDIDATE.sha256) · [Export ledger summary](r012/matrix.json) · [Desktop evidence](r012/evidence.json)

**Release context · v2.0.0 — THE ARSENAL**

This audit used the proposed v1.0.0 label. The first public release uses [v2.0.0](../README.md#release-downloads). The standalone editor, offline ZIP and export ledger from [the merged build](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/commit/26cd60fa79ad98a9b0575c8086210de5db332789) match the digests below. The offline review sheet starts with no decisions recorded.

| Check | Evidence | Status |
| --- | --- | --- |
| Source and packaging | Clean Blender rebuild, 52-file review ZIP, checksums and altered-archive tests | Passed locally |
| Geometry and export | Nine designs, 40 silhouettes, 600 base configurations, optional badges and motion, three levels | Passed locally |
| Interchange | Browser downloads reopened in Blender and validated by 3DLab. Separate playback fixtures in Blender, Three.js and Godot | Passed for the tested files |
| Desktop | Chrome on RTX and SwiftShader, Firefox and WebKit on Linux. Chrome also checked the deployed editor | Passed for the tested paths |
| Art | 96 matched frames per renderer and an offline note sheet | Awaiting owner |
| Devices | One physical desktop GPU. Narrow and wide simulated viewports | Physical mobile, touch and a second GPU family pending |

## Candidate identity

Starting main after PR #22 was `c16418a06eb5d38b487bc7d7306703f290accd56`. Qualification implementation through `4e094e78caeed377200ea418ea915848900cd63f` includes the inspector correction in `5e1acbb7372883ead2689d37c6fbbfc10055e17f`. The [standalone editor](../index.html), art sources, original handoffs and existing asset checksums are unchanged.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| index.html, before and after | 6,020,045 | `32d7790086596babcd054fb21f43a61f81cf2863c1930ac1f7051de132d41cbd` |
| Foundry-offline.zip | 18,057,060 | `77a9f7f53e626e3b9733738261774130058566a0b5036a5ea7a1f0fba2d58746` |
| exports.json | 545,619 | `0f18022cf185f492d2c4988be63a01d2f053deabecee1621b2de5b429bc25052` |

[The builder](../qualification/candidate.py) checks the two published checksum lists, uses an explicit file list and generates the catalogue in a fresh folder. It sorts entries, fixes timestamps and permissions and uses uncompressed ZIP members. Inside are [instructions](../qualification/START.txt), the standalone editor, an illustrated catalogue with eleven presets, eleven previews and thirteen GLBs, three clients with their sample library, licences, notices, manifests and checksums. The two Tern examples each have static and animated exports. The owner sheet is separate so device-dependent JPEGs and timings cannot change this ZIP.

The [verifier](../qualification/test_candidate.py) compares all members and the archive envelope with an independent rebuild from the checkout. A corrupt byte, a replacement editor with recomputed sums, a removed licence, a parent-directory member and a changed ZIP comment all failed. It never extracts the supplied file. The reference digest pins the exact review copy. An intentional change needs a new review of the payload, ledger, artwork and digests before updating these records.

## Art review

![Nine original designs in the neutral studio](r012/Orbit.jpg)

[The capture script](../qualification/capture.py) uses temporary instrumented copies and the existing workshop renderer. Each set contains nine defaults, Compact Kestrel and the two WMF-001 stock variants. Orbit, Side, Hip and ADS were captured at 1280 × 720 and 832 × 468. The original geometry was rebuilt from [the archived recipe](../handoff/001A/kestrel.py) with the current presentation code. Both Kestrel rows use Dune / Reflex / Short and a shared camera frame. Each before/after pair checks position, rotation, field of view, dimensions, lighting and exposure. Neutral uses sun −36, height 91, key and rim 100, exposure 1.21, no floor or reflections. The sheet adds the same gradient behind each transparent render.

![WMF-001 at left and the candidate at right, both stocks in Side](r012/Side.jpg)

| Close-up stock | WMF-001 triangles | Current | Difference | Original → current configured GLB bytes |
| --- | ---: | ---: | ---: | ---: |
| Field | 27,600 | 21,796 | −5,804 | 1,567,176 → 746,776 |
| Compact (PDW) | 25,604 | 21,020 | −4,584 | 1,455,008 → 715,876 |

These deltas span the programme. WMF-001A's [intermediate count](../README.md#surface-study) preceded the sight refinements and indexed export. R012 contributes no new geometry. Field's tapered cheek panel and split lower brace read in Side. The swept heel and exposed bars separate Compact from Field. Hip largely conceals the stocks. The longer orange uprights and three marks on the rear sight are easier to pick out than the small side-panel ticks at 65%.

![Matched Hip crops at 65 percent showing the sight and rail](r012/Hip.jpg)

In the catalogue, trace Tern's short back edge against Swift's open loop, then compare Heron's broad cowl with Osprey's open bridge. Puffin's orange ring, Kingfisher's fork gap, Ibis's three caps and Peregrine's long top housing remain useful identifiers at card size. Check the narrow dark seams enlarged. A clear centre pixel in every ADS capture is a limited obstruction check. It cannot establish sight comfort, highlight stability in motion or artistic acceptance.

[Open the review sheet](../README.md#review-the-offline-candidate) and record both stock observations on the Kestrel card. The sheet exports `wmf-art-review/1` JSON with both hashes and nine decisions. All entries start unreviewed. Edits stay in the tab. The automated test exports a disposable revision note and reloads to verify the reset. Owner notes belong outside the historical handoffs.

## Geometry and defects

The [matrix](../qualification/matrix.mjs) runs each part selection through the Workbench generator and inspector. At each level the 200 classic and 400 patterned base exports plus 240 optional Kestrel badge combinations give 840 static files. Another 60 animated Tern files per level give **2,700** unique selections. The inspector checks topology and role membership. The matrix checks decreasing triangle counts, constant geometry across finishes and playback variants, and ten distinct image digests. The geometry hash ignores triangle order, normals and UVs. The ledger also records the whole-file digest.

| Independent maxima in this matrix | Triangles | Vertices | Primitives | GLB bytes |
| --- | ---: | ---: | ---: | ---: |
| Close | 22,956 | 25,940 | 47 | 827,408 |
| World | 10,772 | 16,626 | 47 | 530,728 |
| Distant | 7,944 | 13,562 | 47 | 439,000 |

The maxima exclude arbitrary paint, strokes and key edits. The [Optimiser budgets](WMF-R006.md) remain in force. The existing suites also checked 600 static hashes against WMF-R001, 1,000 seeded transitions, 48,918 Three.js disposal events, 23,760 camera samples, 6,048 Tern pose/camera samples, 31 LOD exports, 12 exchange archives and 39 configured Workbench exports from nine editable sources. Disposal event counts alone cannot prove memory recovery.

### Inspector correction

Nine of twelve isolated faults initially passed inspection. The client reader consumed usable buffers while ignoring declarations another importer could honour. Reproduce with `bun tests/qualification.mjs`. The [fixtures](../tests/qualification.mjs) rewrite only the JSON of a generated animated Isobar Tern. The expected result is an `ASSET` error for every mutation and an identical report for the untouched control.

| Mutation | Previous failure and correction |
| --- | --- |
| Stale position minimum, incorrect key time maximum, normalised position data | Values were read directly. [Inspection](../workbench/inspect.mjs) now recomputes extrema from float streams and checks normalisation by accessor type. |
| TEXCOORD_1, missing sampler, repeat wrap, double-sided coat | Local rendering used its own assumptions. Inspection requires the configured UV set, clamp sampler, filtering and single-sided materials. |
| Skin reference or a shifted wrist with an opposite translation on its children | Rest bounds can survive a damaged rig. Check rigid nodes and rest offsets against the named motion pivots before trusting playback. |
| Removed primitive, missing image or duplicate child | Existing role, map and hierarchy checks already rejected these. All twelve now fail as expected. |

This is a strict Foundry profile. It cannot certify arbitrary glTF or rule out every hidden overlap, texture stretch or nearly coplanar surface.

## Desktop and Pages

Local qualification ran on Linux, AMD Ryzen 9 5950X and NVIDIA GeForce RTX 5060 Ti with driver 595.112.07. Playwright used 1440 × 960 at device scale 1 for [the candidate checks](../qualification/browser.py). Each origin loaded all eleven presets, took 44 nonempty Hip and ADS readings, toggled both scales and downloaded 26 GLBs. The 13 distinct byte streams matched the archive at both scales. Disk runs also decoded eleven catalogue previews and opened and released the painted Kestrel in each client.

| Browser | Execution | Network observation |
| --- | --- | --- |
| Chrome 159.0.8154.107 | Visible window, ANGLE OpenGL on RTX 5060 Ti | Disk offline. Separate [live Pages](https://qsolkcb.github.io/WEAPON-MODEL-FOUNDRY/) profile fetched the matching HTML once, then went offline. |
| Chrome 159.0.8154.107 | Headless SwiftShader | Offline disk |
| Playwright Firefox 153.0 | Visible window, masked renderer string | Offline disk |
| Playwright WebKit 26.5 | Visible window, masked renderer string | WebKit's offline flag blocked local file navigation. Routing blocked HTTP(S) before navigation. Zero HTTP(S) requests observed. |

No unexpected web requests, page exceptions or console errors occurred in these candidate runs. Firefox and WebKit display generic GPU names on this same machine. These runs give no evidence about an Apple device or another physical GPU. WebKit needed host libraries for event, backtrace, controller and HID support. The existing Chrome tests also passed offline and under the local project prefix, including resize, context loss and restoration, keyboard controls, interrupted exports and a repeated model switch. The six viewport checks range from 390 × 844 to 3440 × 1440.

### Independent imports

- [Blender 4.3.2](../qualification/reopen.py) imported all thirteen distinct downloads from each Chrome disk run. Mesh names, triangles, roles, unlinked factors, packed image sizes and colour spaces, clip names and world bounds matched. Maximum rest bounds difference was 0 m after mapping Blender coordinates back to glTF. The first comparison measured 0.001128 m of movement because Blender starts at frame 1. Selecting Inspect at frame 0 on both pivots restored the shared rest pose. Native 3DLab also validated the thirteen hardware-run files.
- Separate [Interchange fixtures](WMF-R008.md#reproduction) exercised 42 GLBs and 720 sampled part matrices per playback implementation. Peak absolute errors were 0.000001913 in Blender, 0.000000144 in Three.js r169 and 0.000179673 in Godot 4.8.stable.official.6b1d9928d headless at 120 Hz, rounded up. Native 3DLab validated those 42 assets and eleven Arsenal assets. Three.js Vector Orbit showed a peak channel difference of 148 with a mean of 0.000643. A matching file or pose does not guarantee identical pixels.
- The [read-only host checks](../tests/hosts.py) passed with the pinned FPSJS, RailShooterLab, PhaseOne and VANILLAJS sources. They cover eight RailShooterLab conversions and three client samples. See [integration provenance](WMF-R010.md) and [Interchange provenance](WMF-R008.md) for paths, changes, licences and 3DLab revision `870b2ccfacd05aa6c5648a1d7191ae7381a9c019`. No consumer repository changed.

## Warm draw measurements

Headless Chrome, Neutral Hip, two warm-ups and 30 timed [draws](../qualification/capture.js) per cell. Each draw includes the canvas copy and a one-pixel synchronous readback. Values are median / nearest-rank p95 / maximum in milliseconds. These measure one prop in a short run. They cannot predict game frame rates. Hip can cull complete primitives. Only Orbit and Side must submit the full triangle count.

| Default | Hip calls | Geometry bytes | RTX 100% | RTX 65% | SwiftShader 100% | SwiftShader 65% |
| --- | ---: | ---: | --- | --- | --- | --- |
| Kestrel | 25 | 722,456 | 0.7 / 1.2 / 1.4 | 0.7 / 0.8 / 1 | 15.7 / 17.6 / 17.9 | 10.3 / 11.2 / 12 |
| Tern | 27 | 288,312 | 0.7 / 0.9 / 2.5 | 0.7 / 0.8 / 0.9 | 11.8 / 13.3 / 13.6 | 5.8 / 6.4 / 6.6 |
| Swift | 27 | 265,584 | 0.7 / 0.9 / 1 | 0.7 / 0.7 / 2.3 | 10.2 / 11 / 11.1 | 5.15 / 5.7 / 5.8 |
| Heron | 29 | 272,880 | 0.7 / 0.8 / 0.9 | 0.65 / 0.7 / 0.8 | 10.35 / 11.1 / 11.3 | 5.6 / 6.1 / 6.2 |
| Osprey | 27 | 194,704 | 0.7 / 1.5 / 2.5 | 0.7 / 0.8 / 0.8 | 9.3 / 10 / 10.1 | 4.3 / 4.7 / 4.8 |
| Puffin | 26 | 227,496 | 0.7 / 0.8 / 0.9 | 0.7 / 1 / 2.5 | 9.25 / 10.1 / 10.4 | 4.55 / 4.9 / 4.9 |
| Kingfisher | 26 | 221,856 | 0.7 / 0.8 / 0.8 | 0.6 / 0.7 / 0.7 | 9.6 / 10.2 / 10.3 | 4.8 / 5.4 / 5.4 |
| Ibis | 25 | 195,168 | 0.7 / 0.8 / 2.4 | 0.6 / 0.7 / 0.7 | 9.5 / 10.6 / 10.9 | 4.9 / 5.3 / 5.6 |
| Peregrine | 27 | 176,432 | 0.7 / 0.9 / 1 | 0.6 / 0.7 / 0.8 | 7.7 / 8.4 / 8.9 | 3.6 / 3.9 / 4 |

The physical GPU [client stress test](../tests/integration_browser.py) ran 350 swaps per client. Median / p95 / worst swap times were 9.5 / 12.8 / 16.7 ms in Three.js, 6.3 / 14.3 / 24.4 in FPSJS and 3.5 / 5.6 / 6.8 in native WebGL 2. Tracked resources returned to the empty-client baselines, including zero model buffers and bitmaps. Framework-owned textures or programs can persist. Driver allocations and long-session thermal behaviour remain unmeasured.

## Reproduction

Use a clean checkout with Blender 4.3.2 on PATH. Local runs used Bun 1.4.5, Python 3.14.4 and uv 0.13.9. Bun 1.3.6 reproduced the ZIP. The generated candidate only requires a WebGL 2 browser to use. After installing the test tools, the default path works offline.

```sh
bash check.sh
uv run --no-project python tests/repack.py
uv run --no-project python tests/handoff.py
uv run --no-project python tests/links.py
bun qualification/matrix.mjs
cmp docs/r012/matrix.json build/qualification/matrix.json
uv run --no-project python qualification/candidate.py --verify build/qualification/Foundry-offline.zip --check
uv run --no-project --with playwright==1.56.0 python qualification/browser.py
blender -b -t 4 --factory-startup --python-exit-code 1 -P qualification/reopen.py
uv run --no-project --with playwright==1.56.0 python qualification/capture.py
uv run --no-project --with playwright==1.56.0 python qualification/sheet.py
```

Open `build/qualification/art/review.html` on disk. The [workflow](../.github/workflows/workshop.yml) saves the review materials and the full export ledger as separate artifacts. The [existing browser suites](../README.md#browser-checks) and [read-only host tests](WMF-R010.md#reproduction) exercise the surrounding editor and clients. For the full desktop evidence, prepare the [pinned 3DLab binary](WMF-R008.md#reproduction), Chrome, Playwright Firefox and WebKit with their Linux libraries. Only the Pages check contacts the public workshop. It should fail if the deployment differs.

```sh
uv run --no-project --with playwright==1.56.0 python qualification/browser.py --gpu --headed --pages
uv run --no-project --with playwright==1.62.0 python qualification/browser.py --engine firefox --headed
uv run --no-project --with playwright==1.62.0 python qualification/browser.py --engine webkit --headed
blender -b -t 4 --factory-startup --python-exit-code 1 -P qualification/reopen.py -- chrome-gpu-headed-pages build/lab/cli/target/release/lab3d
uv run --no-project --with playwright==1.56.0 python qualification/capture.py --gpu
uv run --no-project --with playwright==1.56.0 python qualification/sheet.py --gpu
uv run --no-project python qualification/evidence.py
```

[Evidence assembly](../qualification/evidence.py) cross-checks the local results and writes `build/qualification/evidence.json`. Keep the capture settings in each `captures.json`. Record browser, driver, hardware, device scale, viewport, network mode, visible defects and the digest when repeating on another device. On a phone test touch selection, Orbit drag, file import, Hip and ADS in both orientations and scales, then save and reopen a painted export. Compare first and settled frames and repeat after backgrounding.

## Remaining decisions

The owner must judge the nine originals and both stocks. Keep the separate Antigravity source return open. Other GPU families, touch devices, sustained gameplay, unrestricted third-party re-exports and renderer-wide pixel equivalence remain outside this evidence. The [Blender version limitation](WMF-R011.md) still applies. Preserve the pinned 4.3.2 toolchain for exact rebuilds. Record new evidence alongside the digest and device details for the build tested.

Original art and qualification code by QSOL-IMC under [Apache-2.0](../LICENSE). Keep the [Three.js MIT licence](../vendor/three-LICENSE.txt), [client notice](../examples/NOTICE) and nested FPSJS and VANILLAJS notices with the review copy.
