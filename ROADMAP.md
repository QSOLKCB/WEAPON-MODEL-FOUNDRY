# Weapon Model Foundry roadmap

[Open the workshop](https://qsolkcb.github.io/WEAPON-MODEL-FOUNDRY/) · [Release downloads](README.md#release-downloads) · [Refinement missions](#refinement-missions) · [Authoring guide](art/README.md)

## v2.0.0 — THE ARSENAL

The first public release brings together **23 pull requests**. The first ten built the nine-design workshop and Livery Lab. [PR #11](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/pull/11) set the priorities for twelve refinements, from the Surface Refinery to [Final Qualification](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/pull/23).

[Release build `26cd60f`](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/commit/26cd60fa79ad98a9b0575c8086210de5db332789) · [Build checks](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/actions/runs/52519412173) · [Qualification report](docs/WMF-R012.md) · [Offline ZIP digest](docs/r012/CANDIDATE.sha256)

| What we checked | Result |
| --- | --- |
| Offline workshop | The standalone editor matches the one in the 52-file offline pack. The pack keeps its original R012 review label and SHA-256. |
| [Configured GLBs](docs/r012/matrix.json) | 2,700 exports across three detail levels, including 720 optional Kestrel badge cases and 180 animated Tern cases. |
| [Exchange](docs/WMF-R008.md) | 42 files checked in Blender, Three.js and Godot. The Tern pose check passed at 120 Hz in Godot 4.8. |
| [Art review](README.md#review-the-offline-candidate) | 96 matched captures at two scales. The owner can save decisions against the exact archive digest. |

### Next checks

- [ ] Review all nine originals and both Kestrel stocks. Track the WMF-001A Antigravity source return separately.
- [ ] Repeat the workshop and export checks on a physical phone with touch and on a second GPU family. Check sustained use and recovery after backgrounding.
- [ ] Investigate the [Godot 30 and 60 Hz pose errors](docs/WMF-R008.md#animation) and repeat the same animation samples at all three rates.

The longer-term goal is 100 original game props. Review the current nine before expanding the catalogue.

The workshop lets artists inspect, customise and export original game props offline. A different finish or stock counts as a variant of the same model. Kestrel C9, Tern P4, Swift S6, Heron H8, Osprey R7, Puffin P6, Kingfisher K7, Ibis I8 and Peregrine S9 count as nine designs.

## The refinement phase · Nine designs first

The individual reviews record the limits at each milestone. [WMF-R012](docs/WMF-R012.md) consolidates the current desktop, deployed Pages and import evidence. Owner art approval, physical mobile and another GPU family remain outstanding.

The base catalogue has 40 silhouettes, 200 classic configurations and 400 patterned configurations. Two optional Kestrel badges add 240 part and finish combinations to the preset checks. The next reviews focus on those nine designs. New finishes, clips and levels of detail do not increase the design count.

### First · Can the artist see the same finish after export?

Use the current [livery sheet](docs/Liveries.png) and the Kestrel C9 Field / Reflex / Short configuration. Compare Dune with Kintsugi. Keep a copy of the original files and record the camera, light, render scale and source revision.

- [x] Capture Hip and ADS at full and 65% resolution. Mark the outline, clear sight opening and any panel seam that disappears at the lower scale. Refine one surface at a time and report the added triangles.
- [x] Complete the neutral, warm and cool lighting comparison in WMF-003. Apply one optional wear treatment. With wear off, recover the original finish. Check the pattern at part boundaries and keep the classic finish free of added texture cost.
- [x] Reopen the exported GLBs in Blender and 3D Lab with networking disabled. Compare part transforms, UVs, material factors, embedded image dimensions and colour samples. Keep visual judgements under matched lighting separate from the data comparison.
- [x] Repeat the [catalogue checks](tests/test.mjs) and [browser checks](tests/browser.py). Compare all 600 configurations against their own starting geometry and material roles. Record file-size changes for classic and patterned exports separately.

**WMF-R001 · The Surface Refinery** implements this first comparison. See the [engineering report](docs/WMF-R001.md), [matched captures](docs/r001/comparison.jpg) and [lighting matrix](docs/r001/lighting.jpg). The original art, licences and proof archives remain available. Technical verification covers static exports. Artistic acceptance belongs to the owner.

**Open limits.** The same Three.js rig matched Dune exactly in the tested views. Kintsugi retained small framebuffer differences despite matching decoded pixels. Blender quantises imported colour attributes. Godot was checked headlessly for data and 3DLab used its own studio lights. Neither has a calibrated image match. No universal guarantee covers intersections inside layered decoration, texture distortion on every surface or all GPU drivers. Headless RTX 5060 Ti and SwiftShader passed. Visible-window, physical mobile and other vendor checks remain open. Project-relative HTTP was tested locally. The deployed Pages comparison is pending. The byte checksum requires Blender 4.3.2. The 5.0.1 baseline rebuild differed. RailShooterLab's eight JSON conversions still match. WMF-R002 checks Tern in Pier Zero. Broader gameplay review and the separate Antigravity return remain open.

### Second · One mechanical animation through the whole pipeline

**WMF-R002 · The Animator** implements WMF-004 for Tern P4. Inspect was the first case. Idle, Equip and Reload use the same [two named pivots](art/tern-motion.json). See the [engineering report](docs/WMF-R002.md), [pose sheet](docs/r002/clips.jpg) and [matched Inspect captures](docs/r002/inspect.jpg).

- [x] Scrub each clip backwards, switch families during playback and return to rest. Compare first, middle and last poses. Check both sights throughout Idle. The presentation moves intentionally leave the sight line during the turn.
- [x] Replay exported poses in Blender, Three.js and 3DLab. Check transitions and camera clearance. All 600 static files still match the merged WMF-R001 baseline.
- [x] Check the [static Tern in Pier Zero](docs/r002/pier.jpg) at its actual 1280 × 720 canvas size. Protect the Halo opening, orange bars, white upper plane and dark recess in WMF-006. The game converts Halo / Stub from the reviewed JSON and owns its timing and hit detection.

**Open limits.** The animated path covers Tern only. WMF-R003 now saves edited keys in presets. Optional hands and animation for other families remain open. A cold, paused 3DLab frame sometimes lacked the coat in headless ANGLE/OpenGL on the RTX 5060 Ti. Playback followed by scrubbing passed. SwiftShader also passed. Arbitrary edits, visible-window and physical mobile presentation, other GPU drivers, deployed Pages and owner artistic acceptance remain unverified.

### Third · Can an artist reopen the same design offline?

**WMF-R003 · The Workshop** implements WMF-005. See the [engineering report](docs/WMF-R003.md), [pinned comparison](docs/r003/comparison.jpg) and [portable example](docs/r003/Vector.wmf.json).

- [x] Save Compact / Open / Sleeved with Kintsugi, Vector, Glacier and seeded wear. Undo, reload in a fresh offline context and check both the canvas and the exported GLB.
- [x] Reject an incompatible front while preserving a paused, edited Tern, its clip, history and the pinned reference. Save and restore edited Tern angles.
- [x] Round-trip 840 part and finish combinations. Keep all 600 original static exports byte-compatible. Reopen both decorated examples in Blender and validate them in 3DLab.

**Open limits.** History and the pinned view live in the tab. Version 1 presets store the original design fields. WMF-R004 adds version 2 for painted designs. Future changes to IDs or clip layouts need compatibility handling. Enamel badges fit Kestrel only. The new presets were checked on headless Chrome with SwiftShader and an RTX 5060 Ti. Visible-window, physical touch devices, other browsers, the deployed Pages URL and owner artistic acceptance remain open.

### Fourth · Can an artist paint a saved design and reopen the result offline?

**WMF-R004 · The Texture Foundry** adds a projected paint layer, three procedural patterns, two decal stamps, seeded chips and a portable material mask. See [the report](docs/WMF-R004.md), [reopened surfaces](docs/r004/lighting.jpg) and [editable example](docs/r004/Vector.wmf.json).

- [x] Start with the WMF-R003 Vector design. Pin the original, paint the coat on the model and map, undo a stroke and reopen a version 2 preset offline.
- [x] Export embedded colour and metallic-roughness PNGs from Kestrel and animated Tern. Check the pixels, channel interpretation and material bindings in Blender and 3DLab. Compare the reopened Kestrel under neutral, warm and cool lights.
- [x] Exercise all 40 silhouettes. Remove the treatment and recover the original export. Keep all 600 base configurations and 840 preset cases. Classic exports remain texture-free with the new layer off.

**Open limits.** The existing projection shares pixels across some faces and can stretch stamps. The editor supports one layer and bounded stroke history. Independent Three.js reopens showed small pixel differences. One headless RTX run failed the combined reload comparison. Separate checks, a full rerun and 20 additional canvas comparisons passed. The original cause remains unconfirmed. Live Pages, physical touch devices, other browser engines, visible-window presentation and owner art review remain open.

### Fifth · Can an artist reproduce a catalogue shot offline?

**WMF-R005 · The Lighting Studio** adds Loft, Ember and Polar, adjustable reflections and shadows, inspection channels, turntables and portable shots. See [the report](docs/WMF-R005.md), [matched lighting](docs/r005/lighting.jpg) and [the turntable](docs/r005/turntable.jpg).

- [x] Reopen the painted Kestrel and Tern. Compare all four existing rigs with the WMF-R004 build at the same Orbit camera. Keep Neutral as the default.
- [x] Inspect base colour, roughness, metallic and view normals. Export single PNGs and an eight-view sheet. Test all 40 silhouettes for clipping on the sheet.
- [x] Reopen a shot offline with its design, lighting and camera intact. Recover an edited Tern pose. Preserve the static and animated GLBs. Exercise context recovery followed by a family switch.

**Open limits.** Reproducibility was checked within each headless Chrome renderer. A concurrent NVIDIA run of the independent Dune comparison lost late draws in one frame. The isolated run passed. Cold frames can differ from settled frames. Physical mobile, visible-window review, other GPU vendors, other browsers, deployed Pages and owner artistic approval remain open. Reflections require float colour buffers.

### Sixth · Which details survive at gameplay size?

**WMF-R006 · The Optimiser** implements WMF-006 for all nine families. See the [measurements and budget gates](docs/WMF-R006.md), [Puffin lamp ring](docs/r006/Puffin.jpg) and [Kingfisher fork](docs/r006/Kingfisher.jpg).

- [x] Generate Close-up, World and Distant from the same artwork. Check 840 designs at each level, including all 600 base combinations, and preserve Tern animation tracks.
- [x] Compare the original and reduced meshes at 1×, 3× and 8× under Neutral at 100% and 65%. Measure geometry, files, draw calls and warm frames on an RTX 5060 Ti and SwiftShader.
- [x] Enforce triangle, geometry byte, primitive and GLB budgets. Reopen 31 samples in Blender and validate them in 3DLab. Reproduce the HTML and samples in a clean Blender 4.3.2 build.

**Open limits.** Each GLB carries one level. Switching thresholds belong to the consumer. Draw counts and texture resolution stay fixed. Frame times varied and the benchmark covers a single prop in headless Chrome. Device-specific thresholds, physical mobile, visible-window and additional browser and GPU checks, deployed Pages and owner art review remain open.

### Seventh · Will the framing survive a change of screen?

**WMF-R007 · The Presentation Engine** adds a [calibrated preview](README.md#preview-at-gameplay-size), [motion proof](docs/r007/transition.gif) and [camera exchange example](docs/WMF-R007.md#threejs-consumer) for the existing catalogue.

- [x] Separate world and prop lenses. Reverse, scrub and save Hip to ADS travel. Keep cosmetic sway out of the asset and fade it out at the sight.
- [x] Test six [viewport sizes](docs/r007/aspects.jpg) at both render scales and project all 40 silhouettes at all three detail levels. Compare Tern at a shared clip time.
- [x] Measure Tern Halo / Stub against Pier Zero and provide a [portable shot](docs/r007/Pier.studio.json). Reopen a GLB with its camera JSON in Three.js. Keep the 31 WMF-R006 file hashes.

**Open limits.** RailShooterLab's framing is approximate. Its bitmap and the Foundry silhouette differ. Headless NVIDIA display-buffer import comparisons intermittently differed on both first and subsequent draws. A private render target passed repeated checks. The cause of the display-buffer differences, physical mobile, visible-window and other renderer checks, deployed Pages and owner artistic review remain open. See [the report](docs/WMF-R007.md#verification).

### Eighth · Can another editor reopen the design and play the clips?

**WMF-R008 · The Interchange** adds [portable offline projects](README.md#exchange-a-design) with editable Foundry source, static and animated GLBs and optional shot and camera data.

- [x] Restore a design in Foundry, open the same ZIP in [3DLab](docs/r008/lab-Tern.jpg) and compare re-exported originals. Preserve the 31 WMF-R006 hashes.
- [x] Import 42 GLBs across all nine families in Blender, Three.js and Godot. Check orientation, material maps, part bounds, pivots and Tern playback. Validate the packages with the native 3DLab reader.
- [x] Record [matched Three.js views](docs/r008/matched.jpg) separately from geometry checks and byte comparisons.

**Open limits.** Godot 4.8 at 30 and 60 Hz exceeded the sampled pose tolerance. [120 Hz passed](docs/WMF-R008.md#animation). Blender and Godot checks are headless data and playback tests. Cross-engine pixel parity, arbitrary GLB editing, physical mobile, other GPU and browser combinations, visible-window checks, deployed Pages and owner art review remain open. Only the original ZIP retains the editable source after a trip through 3DLab.

### Ninth · Can an artist take a selection offline and identify every file?

**WMF-R009 · The Arsenal** implements the [searchable inventory](README.md#browse-the-arsenal) for the nine originals. See the [engineering report](docs/WMF-R009.md) and [exported gallery](docs/r009/gallery.jpg).

- [x] Generate previews from the selected geometry and finish. Keep handoff references, authorship, licence and editable source hashes with each entry.
- [x] Separate originals from saved variants. Filter, star, tag, back up and restore the collection offline.
- [x] Select Tern, Swift and Heron with networking disabled. Check the resulting GLBs, editable presets, previews, licence and checksums. Detect a pair of switched images even after their checksums are updated.
- [x] Reopen the eleven-asset test pack in Blender and validate its GLBs with native 3DLab. Exercise all 40 silhouettes at three levels and the 32-variant storage limit.

**Open limits.** The thumbnails use approximate lighting. Browser storage can be session-only, so keep a catalogue backup. Pack generation runs on the main thread and buffers up to 64 MiB of payload. Physical mobile, other browsers, visible-window testing, deployed Pages and owner review remain open. Catalogue growth towards 100 originals is deferred.

### Tenth · Does the same export fit each client?

**WMF-R010 · The Integration Engine** implements the [three offline clients](README.md#try-the-integration-clients) for WMF-008. See the [matched captures](docs/r010/comparison.jpg) and [integration report](docs/WMF-R010.md).

- [x] Compare Kestrel, Tern and Kingfisher in Three.js, FPSJS and native WebGL 2. Check rest scale, Hip and ADS, Tern playback and painted detail.
- [x] Load all nine families from disk. Instrument allocations, release and context recovery. Run 350 seeded swaps per client on the RTX 5060 Ti.
- [x] Check the eight RailShooterLab mounts, PhaseOne loader and viewmodel pass, FPSJS atlas and VANILLAJS renderer using [pinned local sources](docs/r010/hosts.json).

**Open limits.** The examples read the current Foundry GLB subset and use default camera rigs. Shading differs between clients. The host checks exercise selected modules in isolation. Full-game integration, driver memory profiling, other browsers and GPU families, physical mobile, visible windows, deployed Pages and artistic acceptance remain open.

### Eleventh · Can a tool reproduce an artist’s export?

**WMF-R011 · The Agent Workbench** implements the [versioned command interface and SDK](workbench/README.md). See the [offline review sheet](docs/r011/review.jpg) and [engineering report](docs/WMF-R011.md).

- [x] Discover compatible parts and validate complete batches. Generate and inspect all 600 base configurations. Match the 31 historical GLB hashes.
- [x] Build all nine masters headlessly, reopen the editable Blender files and check 39 final GLBs. Keep source and preset hashes separate.
- [x] Load the three sample presets in the offline workshop. Match four downloaded GLBs, including Tern animation, and compare the previews to independently projected silhouettes.

**Open limits.** The SDK handles the installed catalogue and configured Foundry GLBs. Blender 5.0.1 produced different Close and World geometry on the two example designs. Use 4.3.2 for the reference build. Editable Blender files have no byte reproducibility guarantee. Bun already runs the shared generator, so a separate Rust CLI is deferred.

### Twelfth · WMF-R012 · The Final Qualification

**Implemented for technical review.** See the [engineering report](docs/WMF-R012.md), [nine-family sheet](docs/r012/Orbit.jpg), [measured results](docs/r012/evidence.json) and [review instructions](README.md#review-the-offline-candidate).

- [x] Rebuild the standalone editor and the offline candidate. Exercise 2,700 configured exports, isolated defects and the existing regression suites.
- [x] Reopen browser downloads independently. Compare the deployed workshop with the extracted copy on a visible desktop at both scales. Measure synchronised Hip draws on hardware and software.
- [x] Prepare matched images of the original and current Kestrel and give the owner an offline review sheet for all nine families.
- [ ] Record owner decisions for the candidate digest. Resolve any requested changes and rerun the affected evidence.
- [ ] Repeat on physical mobile with touch and a second physical GPU family. The current desktop offers one NVIDIA GPU. Additional browser engines and emulated viewport sizes do not establish device coverage.
- [x] Verify the v2.0.0 editor, offline ZIP and export ledger against the recorded R012 digests.

### Portable designs and reduced models

| Review | First case | Failure to catch |
| --- | --- | --- |
| WMF-005 | Save a non-default part and pattern combination, undo it and reload the preset offline. | An unknown part silently changes the current model. |
| WMF-006 | Compare the Puffin lamp ring and the Kingfisher fork at three distances. Measure bytes, triangles and draw calls. | A cheaper mesh fills an opening or loses its identifying colour at inventory scale. |
| WMF-008 | Load, replace and dispose of the same small set in each client. | Transforms, materials or retained GPU resources accumulate after repeated swaps. |

Attach matched images, the model configuration, source and export hashes and any remaining hardware checks to each review. Keep the separate WMF-001A art return visible until it can be reviewed.

## Where the project stands

| Mission | Status | Outcome |
| --- | --- | --- |
| WMF-001 · The Model Foundry | Offline workshop | Configure and export the Kestrel C9 |
| WMF-001A · Surface Study | Integrated | Refine the Kestrel exterior and compare it with the baseline |
| WMF-002 · The Armoury | In progress | Choose from several original model families |
| WMF-002A · Tern P4 | Implemented | Select, reset, preview and export either family |
| WMF-002B · Swift S6 | Implemented | Compare Blade and Arch with Loop and Fin across five finishes |
| WMF-002C · Heron H8 | Implemented | Inspect the twin cowl and export Fork or Beacon with Sled or Shield in five finishes |
| WMF-002D · Osprey R7 | Implemented | Compare Notch and Crown, swap Arc for Mantle and export in five finishes |
| WMF-002E · Puffin P6 | Implemented | Compare Reed and Lantern, swap Bail for Float and inspect the lamp ring in five finishes |
| WMF-002F · Kingfisher K7 | Implemented | Compare Skim and Vault, swap Stirrup for Pod and check the open fork and two signal tips in five finishes |
| WMF-002G · Ibis I8 | Implemented | Check three tips and two slots, compare Sill and Canopy and export Kite or Keel in five finishes |
| WMF-002H · Peregrine S9 | Implemented | Compare Prism and Meridian at both preview scales and export Truss or Glacier in five finishes |
| WMF-003 · The Material Laboratory | In progress | Distinguish metal, polymer and worn surfaces under different lighting |
| WMF-003A · The Livery Lab | Implemented | Apply ten patterned finishes to 40 silhouettes and re-import textured GLBs in Blender |
| WMF-004 · The Animator | Implemented for Tern P4 | Edit, scrub, transition and export four clips alongside static GLB |
| WMF-005 · The Workshop | Implemented | Compare and restore compatible designs, including Tern key edits |
| WMF-006 · The Optimiser | Implemented | Compare and export three levels across all nine designs |
| WMF-007 · The Arsenal | Implemented for nine originals | Search and organise the collection, then export illustrated packs offline |
| WMF-008 · The Integration Engine | Implemented for three offline clients | Compare exported models, camera framing, playback and resource disposal |

## WMF-001 · The Model Foundry

The prototype establishes the baseline for future comparisons. It contains one model, eight geometry variants and five finishes. The default Field / Reflex / Short / Dune export has 27,600 triangles.

- [x] Generate named meshes with Blender Python and embed the asset and Three.js in a standalone HTML file.
- [x] Provide Orbit, Side, Hip, ADS and Spin views, lighting controls and a 65% render scale.
- [x] Check all 40 configurations and re-import all eight Dune variants in Blender.
- [x] Publish the source, build instructions and standalone download together with SHA-256 checksums.
- [x] Verify the workshop on real WebGL 2 hardware with networking disabled. Record browser, GPU, viewport, build revision and results at both render scales.
- [x] Compare the existing [GitHub Pages demo](https://qsolkcb.github.io/WEAPON-MODEL-FOUNDRY/) with the offline build. [Both origins](docs/WMF-R012.md#desktop-and-pages) delivered matching exports.

**Ready for release when** a user can open the published HTML offline, change parts, export a non-default configuration and re-import it with the expected geometry and finish.

## WMF-001A · Surface Study

Improve the surfaces closest to the first-person camera. Start with the stock contours, panel edges and sight housing. Compare the same views under the same lighting so that the effect of the geometry edits is visible.

- [x] Package editable source, a Blender reference render and a Python preview tool in a handoff ZIP under 1,000,000 bytes.
- [x] Test the ZIP and plain-text fallback through preview generation and return packaging.
- [ ] Review the returned artwork and source diff. Preserve the 11 source mesh names, material roles and interchangeable parts.
- [x] Regenerate the Blender assets and compare triangle counts, collapsed faces and sight clearance with WMF-001.
- [x] Capture matching before-and-after views at full and reduced resolution. See the [stock comparison](docs/WMF-R012.md#art-review).

**Ready for review when** both stock designs are easy to distinguish at reduced resolution, the reflex view stays clear and the exported variants pass the existing checks. The two starter uploads were identical in content. WMF-001A reduced default geometry by 5,976 triangles. The current Field is 5,804 triangles below WMF-001. Review of a separate Antigravity return remains open.

## WMF-002 · The Armoury

The workshop now has a shared catalogue with model-specific parts, camera positions and finishes. Kestrel C9, Tern P4, [Swift S6](art/swift.json), [Heron H8](art/heron.json), [Osprey R7](art/osprey.json), [Puffin P6](art/puffin.json), [Kingfisher K7](art/kingfisher.json), [Ibis I8](art/ibis.json) and [Peregrine S9](art/peregrine.json) offer 40 silhouettes and 200 classic configurations. The [Heron H8 brief](handoff/002C/START.md) describes the rescue-foam prop. Its review added a check for fully buried decoration and a camera test for the orange cowl marker. The [Osprey R7 brief](handoff/002D/START.md) adds a silhouette comparison tool. Camera tests check both sight frames and the open bridge. The [Puffin P6 brief](handoff/002E/START.md) adds perspective proofs at both preview scales. The editor checks the white index, vermilion ring and crescent opening against the exported geometry. The [Kingfisher K7 brief](handoff/002F/START.md) adds a Hip camera, an open fork check and previews of all twenty finish and part combinations. The [Ibis I8 brief](handoff/002G/START.md) adds two open vane slots and checks the three coloured caps at inventory scale. The [Peregrine S9 brief](handoff/002H/START.md) adds a framing test for both optics and checks the red band against both stocks.

**Acceptance test** — Switch between families, reset each to its own defaults and export one of each. Check that the previous model's parts, camera offsets and materials do not carry over.

## WMF-003 · The Material Laboratory

**WMF-003A · The Livery Lab** adds [ten original patterns](art/skins.json), deterministic grain, surface properties and embedded GLB textures. All 600 configurations are checked.

**WMF-R001** adds deterministic burnishing, a three-bar rear inlay, three review lights, optional local reflections and texture-free classic exports. Review the [material guide](art/README.md). The [WMF-R004 authoring guide](art/README.md#painted-coats) covers painted surfaces and decorative markings. Artistic approval remains open.

**Acceptance test** — Compare a clean and worn finish under all three lights. Re-open each export in an independent viewer, confirm all required textures are embedded and record the added file size.

## WMF-004 · The Animator

Tern P4 now has named Idle, Equip, Inspect and Reload clips and an independent static export for games that animate props themselves. [Edit key poses](README.md#animate-tern-p4) in the workshop or author the source offline. Optional first-person hands remain a proposal.

**Acceptance test** — Scrub each clip, check transitions for visible clipping and replay the exported animation in a second viewer. Confirm the static option still exports a usable model.

## WMF-005 · The Workshop

Use [the design controls](README.md#save-and-compare-designs) to choose compatible cosmetics, undo and redo, pin a comparison and save a versioned JSON preset. Files use stable part identifiers. Unknown versions are rejected before any changes.

**Acceptance test** — Save a preset, open it in a fresh offline session and reproduce the same visible parts and finish. Loading an unknown part should explain the issue and preserve the current design.

## WMF-006 · The Optimiser

Generate separate close-up, world and distant levels of detail. Protect contours and sight openings during simplification. Measure triangles, draw calls, file size and frame time on named test systems.

**Acceptance test** — Compare all levels at their intended distances and both render scales. Publish the measurements alongside matching screenshots. Establish performance budgets from those results.

## WMF-007 · The Arsenal

Build a searchable offline catalogue with thumbnails, tags, authorship, licence records, favourites and batch export. Grow towards 100 distinct designs while tracking variants separately.

**Acceptance test** — With networking disabled, filter the catalogue, select several designs and export a pack. Verify that every asset has a matching preview, licence entry and checksum.

## WMF-008 · The Integration Engine

Provide small example clients for Three.js, FPSJS and native WebGL 2. Document orientation, pivots, material names, animation clips and the boundary between a visual asset and game logic.

**Acceptance test** — Load the same model in each example, compare orientation and first-person framing, then switch models repeatedly and check that GPU resources are released. Keep each example runnable offline.

## Refinement missions

All twelve missions have implementations and recorded checks. Each detailed review above records the limits at that stage.

| Mission | Delivered in v2.0.0 |
| --- | --- |
| WMF-R001 · The Surface Refinery | Refined the Kestrel C9 surfaces and compared exported finishes under three lights. Preserved the original geometry for comparison. |
| WMF-R002 · The Animator | Implemented WMF-004 for Tern P4. Inspect, Idle, Equip and Reload share editable pivots, scrubbing, transition preview and animated GLB alongside static export. |
| WMF-R003 · The Workshop | Implemented WMF-005 with compatible cosmetics, portable JSON presets, undo and redo, comparison, history and reproducible saved designs. |
| WMF-R004 · The Texture Foundry | Implemented coat painting, procedural Satin, Enamel and Alloy finishes, original patterns, decals, masks and embedded colour and material maps. |
| WMF-R005 · The Lighting Studio | Implemented local studio lights, environment reflections, shadow filters, channel inspection, turntable sheets and repeatable catalogue shots. |
| WMF-R006 · The Optimiser | Implemented three detail levels, profile-based reduction, matched distance previews, export and budget checks for WMF-006. |
| WMF-R007 · The Presentation Engine | Implemented first-person travel, cosmetic sway, calibrated previews, portable shots and a Three.js camera example. |
| WMF-R008 · The Interchange | Implemented portable projects and checked static and animated GLBs, maps, orientation and playback in Blender, Three.js, Godot and 3DLab. |
| WMF-R009 · The Arsenal | Implemented searchable inventory, rendered previews, artwork credits, tags, favourites, catalogue backups and multi-design ZIP export for WMF-007. |
| WMF-R010 · The Integration Engine | Implemented WMF-008 offline clients and checked orientation, framing, materials, clips and disposal. Verified selected RailShooterLab, PhaseOne, FPSJS and VANILLAJS interfaces. |
| WMF-R011 · The Agent Workbench | Implemented the offline Bun SDK, versioned commands, procedural generation, editable Blender masters, inspection and illustrated batches. |
| WMF-R012 · The Final Qualification | Implemented offline candidate verification, the full export ledger, desktop checks and owner review tools. Owner art review and further device testing remain open. |

## Evidence for each release

Record the exact commit and package SHA-256, tool versions, tests run and any unverified behaviour. For visible changes, include matching before-and-after captures. Keep automated results, browser observations and maintainer approval separate so readers can tell what was actually checked.
