# Weapon Model Foundry roadmap

[Back to the workshop](README.md)

The workshop lets artists inspect, customise and export original game props offline. A different finish or stock counts as a variant of the same model. Kestrel C9, Tern P4, Swift S6, Heron H8, Osprey R7, Puffin P6, Kingfisher K7, Ibis I8 and Peregrine S9 count as nine designs.

## The refinement phase · Nine designs first

The workshop has 40 silhouettes, 200 classic configurations and 400 patterned configurations. The next reviews focus on those nine designs. The longer-term catalogue target remains in WMF-007. New finishes, clips and levels of detail do not increase the design count.

### First · Can the artist see the same finish after export?

Use the current [livery sheet](docs/Liveries.png) and the Kestrel C9 Field / Reflex / Short configuration. Compare Dune with Kintsugi. Keep a copy of the original files and record the camera, light, render scale and source revision.

- [ ] Capture Hip and ADS at full and 65% resolution. Mark the outline, clear sight opening and any panel seam that disappears at the lower scale. Refine one surface at a time and report the added triangles.
- [ ] Complete the neutral, warm and cool lighting comparison in WMF-003. Apply one optional wear treatment. With wear off, recover the original finish. Check the pattern at part boundaries and keep the classic finish free of added texture cost.
- [ ] Reopen the exported GLBs in Blender and 3D Lab with networking disabled. Compare part transforms, UVs, material factors, embedded image dimensions and colour samples. Keep visual judgements under matched lighting separate from the data comparison.
- [ ] Repeat the [catalogue checks](tests/test.mjs) and [browser checks](tests/browser.py). Compare all 600 configurations against their own starting geometry and material roles. Record file-size changes for classic and patterned exports separately.

### Next · One mechanical animation through the whole pipeline

Start WMF-004 with a single inspect clip for the Tern P4. Give each moving piece a named pivot in the editable source. Keep the existing static export available.

1. Capture the first, middle and last poses. Scrub backwards and interrupt the preview by switching families. Returning to idle must restore the original transforms.
2. Reopen the animated GLB in a second viewer and compare the same poses. Check for clipping and a clear sight line, then export the static version and compare it with the original at rest.
3. Try the static model in Pier Zero at its actual display size. Record which details survive the consumer's mesh conversion. Keep timing and hit detection in the game. Use the result to choose which details WMF-006 must protect.

### Later · Make reduced models and presets portable

| Review | First case | Failure to catch |
| --- | --- | --- |
| WMF-005 | Save a non-default part and pattern combination, undo it and reload the preset offline. | An unknown part silently changes the current model. |
| WMF-006 | Compare the Puffin lamp ring and the Kingfisher fork at three distances. Measure bytes, triangles and draw calls. | A cheaper mesh fills an opening or loses its identifying colour at inventory scale. |
| WMF-008 | Load, replace and dispose of the same small set in each client. | Transforms, materials or retained GPU resources accumulate after repeated swaps. |

Attach matched images, the model configuration, source and export hashes and any remaining hardware checks to each review. Keep the open WMF-001 and WMF-001A checks below visible until there is evidence for them.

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
| WMF-004 · The Animator | Planned | Preview and export first-person animation clips |
| WMF-005 · The Workshop | Planned | Save and share compatible part combinations |
| WMF-006 · The Optimiser | Planned | Generate and measure lower-detail models |
| WMF-007 · The Arsenal | Planned | Search a growing offline library |
| WMF-008 · The Integration Engine | Planned | Test exported assets in independent game clients |

## WMF-001 · The Model Foundry

The prototype establishes the baseline for future comparisons. It contains one model, eight geometry variants and five finishes. The default Field / Reflex / Short / Dune export has 27,600 triangles.

- [x] Generate named meshes with Blender Python and embed the asset and Three.js in a standalone HTML file.
- [x] Provide Orbit, Side, Hip, ADS and Spin views, lighting controls and a 65% render scale.
- [x] Check all 40 configurations and re-import all eight Dune variants in Blender.
- [x] Publish the source, build instructions and standalone download together with SHA-256 checksums.
- [ ] Verify the workshop on real WebGL 2 hardware with networking disabled. Record browser, GPU, viewport, build revision and results at both render scales.
- [ ] Publish a GitHub Pages demo and compare its exported model with the offline build.

**Ready for release when** a user can open the published HTML offline, change parts, export a non-default configuration and re-import it with the expected geometry and finish.

## WMF-001A · Surface Study

Improve the surfaces closest to the first-person camera. Start with the stock contours, panel edges and sight housing. Compare the same views under the same lighting so that the effect of the geometry edits is visible.

- [x] Package editable source, a Blender reference render and a Python preview tool in a handoff ZIP under 1,000,000 bytes.
- [x] Test the ZIP and plain-text fallback through preview generation and return packaging.
- [ ] Review the returned artwork and source diff. Preserve the 11 source mesh names, material roles and interchangeable parts.
- [x] Regenerate the Blender assets and compare triangle counts, collapsed faces and sight clearance with WMF-001.
- [ ] Capture matching before-and-after views at full and reduced resolution. Document any increase in geometry cost.

**Ready for review when** both stock designs are easy to distinguish at reduced resolution, the reflex view stays clear and the exported variants pass the existing checks. The two starter uploads were identical in content. The local revision reduces default geometry by 5,976 triangles. Review of a separate Antigravity return remains open.

## WMF-002 · The Armoury

The workshop now has a shared catalogue with model-specific parts, camera positions and finishes. Kestrel C9, Tern P4, [Swift S6](art/swift.json), [Heron H8](art/heron.json), [Osprey R7](art/osprey.json), [Puffin P6](art/puffin.json), [Kingfisher K7](art/kingfisher.json), [Ibis I8](art/ibis.json) and [Peregrine S9](art/peregrine.json) offer 40 silhouettes and 200 classic configurations. The [Heron H8 brief](handoff/002C/START.md) describes the rescue-foam prop. Its review added a check for fully buried decoration and a camera test for the orange cowl marker. The [Osprey R7 brief](handoff/002D/START.md) adds a silhouette comparison tool. Camera tests check both sight frames and the open bridge. The [Puffin P6 brief](handoff/002E/START.md) adds perspective proofs at both preview scales. The editor checks the white index, vermilion ring and crescent opening against the exported geometry. The [Kingfisher K7 brief](handoff/002F/START.md) adds a Hip camera, an open fork check and previews of all twenty finish and part combinations. The [Ibis I8 brief](handoff/002G/START.md) adds two open vane slots and checks the three coloured caps at inventory scale. The [Peregrine S9 brief](handoff/002H/START.md) adds a framing test for both optics and checks the red band against both stocks.

**Acceptance test** — Switch between families, reset each to its own defaults and export one of each. Check that the previous model's parts, camera offsets and materials do not carry over.

## WMF-003 · The Material Laboratory

**WMF-003A · The Livery Lab** adds [ten original patterns](art/skins.json), deterministic grain, surface properties and embedded GLB textures. All 600 configurations are checked.

Remaining work includes optional wear and original markings. Provide neutral, warm and cool lighting presets for review. Keep a lightweight finish available for smaller offline builds.

**Acceptance test** — Compare a clean and worn finish under all three lights. Re-open each export in an independent viewer, confirm all required textures are embedded and record the added file size.

## WMF-004 · The Animator

Create named idle, equip, inspect and reload clips with optional first-person hand poses. Keep a static export option for games that animate props themselves.

**Acceptance test** — Scrub each clip, check transitions for visible clipping and replay the exported animation in a second viewer. Confirm the static option still exports a usable model.

## WMF-005 · The Workshop

Add compatible cosmetic parts, undo and redo, side-by-side comparisons and portable JSON presets. Store stable part identifiers and a format version so older presets can be recognised.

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

## Evidence for each release

Record the exact commit and package SHA-256, tool versions, tests run and any unverified behaviour. For visible changes, include matching before-and-after captures. Keep automated results, browser observations and maintainer approval separate so readers can tell what was actually checked.
