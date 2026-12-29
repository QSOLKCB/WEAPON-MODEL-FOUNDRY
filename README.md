# Weapon Model Foundry v2.0.0 — THE ARSENAL

[![Release v2.0.0](docs/v2/release.svg)](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/releases/tag/v2.0.0)
[![Foundry checks on main](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/actions/workflows/workshop.yml/badge.svg?branch=main)](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/actions/workflows/workshop.yml?query=branch%3Amain)
[![Offline HTML · 5.74 MiB](docs/v2/offline.svg)](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/releases/download/v2.0.0/Weapon-Model-Foundry-v2.0.0.html)
[![2,700 configured GLB checks](docs/v2/exports.svg)](docs/r012/matrix.json)
[![Apache 2.0 licence](docs/v2/licence.svg)](LICENSE)

**[Open the workshop](https://qsolkcb.github.io/WEAPON-MODEL-FOUNDRY/)** · **[Download the offline pack](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/releases/download/v2.0.0/Foundry-offline.zip)** · [All downloads](#release-downloads) · [Release notes](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/releases/tag/v2.0.0) · [Roadmap](ROADMAP.md)

Design fictional game props, paint their surfaces and check how they look in first person. The workshop runs offline in a WebGL 2 browser. Start with **nine original designs**, **40 silhouettes** and **600 base configurations**.

| [Lighting Studio · Ember](#photograph-a-design) | [First-person preview · Quay 07](#preview-at-gameplay-size) |
| --- | --- |
| ![A blue and orange Kestrel C9 with a Slipstream coat under warm studio light](docs/v2/studio-ember.webp) | ![The same Kestrel framed against the cranes and sunset at Quay 07](docs/v2/quay.webp) |

**Try it with Tern P4.** Press **A**, search for `rescue` and open Tern. Play **Inspect**, then pause at 1.25 seconds. Switch from **Hip** to **ADS** and toggle **65% scale**. Can you still distinguish the three orange marks? Export **Animated GLB** and compare the same pose in the [offline clients](#try-the-integration-clients).

| [Tern P4 · Inspect](#animate-tern-p4) | [Tern P4 · Three.js client](#try-the-integration-clients) |
| --- | --- |
| ![An Isobar finish on the Tern P4 during the Inspect clip, with its timeline and pose controls](docs/v2/inspect.webp) | ![The exported Tern P4 in first person on the Three.js client’s dockside scene](docs/v2/three.webp) |

[Browse the Arsenal](#browse-the-arsenal) · [Paint a design](#paint-the-coat) · [Exchange a project](#exchange-a-design) · [Run the Agent Workbench](#run-the-agent-workbench) · [Read the authoring guide](art/README.md)

## Release downloads

| [v2.0.0 · THE ARSENAL](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/releases/tag/v2.0.0) | Size | Where to start |
| --- | ---: | --- |
| [Standalone HTML](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/releases/download/v2.0.0/Weapon-Model-Foundry-v2.0.0.html) | 6,020,045 bytes | Open the file directly for the complete editor. |
| [Offline pack](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/releases/download/v2.0.0/Foundry-offline.zip) | 18,057,060 bytes | Extract all 52 files. Open `index.html` for the workshop or `catalogue/index.html` for 11 editable presets and 13 GLBs. Three clients live in `examples/`. |
| [Blender masters](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/releases/download/v2.0.0/Foundry-Blender-v2.0.0.zip) | 6,360,945 bytes | Edit one of nine `.blend` files in `masters/`. The gallery links to 39 configured GLBs across three detail levels. |
| [Qualification and art review](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/releases/download/v2.0.0/Foundry-Qualification-v2.0.0.zip) | 4,617,721 bytes | Open `review.html` for 96 matched captures. See `exports.json` for all 2,700 export hashes. |
| [ASSETS.json](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/releases/download/v2.0.0/ASSETS.json) | 952 bytes | Check the source revision, sizes, file counts and SHA-256 values. |
| [SHA256SUMS](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/releases/download/v2.0.0/SHA256SUMS) | 455 bytes | Verify the other five files before extraction. |

Save all six release attachments in one folder. On Linux, run the following there. Each file should report `OK`.

```sh
sha256sum -c SHA256SUMS
```

The offline pack preserves the exact [R012 archive](docs/r012/CANDIDATE.sha256), including its review label. Extract each ZIP into its own folder to keep its gallery, manifest and internal checksums together. GitHub’s source archives have separate contents.

[Build revision `26cd60f`](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/commit/26cd60fa79ad98a9b0575c8086210de5db332789) · [Final qualification](docs/WMF-R012.md) · [Art review](#review-the-offline-candidate) · [Source and handoffs](handoff/) · [Engineering gallery](#engineering-gallery)

## Open the workshop

Open the [live editor](https://qsolkcb.github.io/WEAPON-MODEL-FOUNDRY/) or save the [single HTML file](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/releases/download/v2.0.0/Weapon-Model-Foundry-v2.0.0.html). It embeds Three.js and all nine models. You can disconnect before opening the local file. No account, build tools or server are required.

1. Choose **Kestrel C9**, **Tern P4**, **Swift S6**, **Heron H8**, **Osprey R7**, **Puffin P6**, **Kingfisher K7**, **Ibis I8** or **Peregrine S9** at the top. Drag in **Orbit** to rotate, scroll to zoom, or select **Spin** for a turntable.
2. Select **Side** and switch the inset from **Hip** to **ADS** to compare silhouettes and the sight picture together. Try the controls below. The light slider changes the key light, and **65% scale** reduces both drawing buffers while keeping labels sharp.
3. Choose **Export GLB** (labelled **Static GLB** on Tern) to save the current variant at rest. **Reset** restores the selected family's own defaults, camera, lighting and scale. Switching families also resets the controls.

## Review the offline candidate

Extract the [qualification ZIP](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/releases/download/v2.0.0/Foundry-Qualification-v2.0.0.zip), open **review.html** and switch between **100%** and **65%**. Click a frame to enlarge it. Choose **Kestrel comparison** for the Field and Compact stocks. **Export notes** before closing or reloading. Decisions start unreviewed and stay in the tab.

To rebuild the offline pack from the [source revision](https://github.com/QSOLKCB/WEAPON-MODEL-FOUNDRY/commit/26cd60fa79ad98a9b0575c8086210de5db332789), use Bun and Python to run `uv run --offline --no-project python qualification/candidate.py --check`. This recreates `build/qualification/Foundry-offline.zip` and checks it against the [pinned digest](docs/r012/CANDIDATE.sha256). See [START.txt](qualification/START.txt) and the [reproduction instructions](docs/WMF-R012.md#reproduction).

## Run the Agent Workbench

![The illustrated catalogue with Kestrel, Tern and Swift GLBs, previews and editable presets](docs/v2/catalogue.webp)

Use Bun from a local checkout. The browser workshop runs independently. To export the [sample batch](workbench/requests/batch.json), choose a new output path.

```sh
bun workbench/cli.mjs workbench/requests/batch.json --out build/my-review
(cd build/my-review && sha256sum -c SHA256SUMS)
```

Open `build/my-review/index.html` directly from disk. Compare Kestrel, Tern and Kingfisher, download the static or animated GLBs and reopen the presets in the workshop. The manifest records the recipes, source credits, material and geometry measurements, and file hashes.

Use the [SDK guide](workbench/README.md) to discover compatible parts, validate a selection, generate a single asset, inspect an export or run the [headless Blender build](workbench/requests/build.json). Only the build command needs Blender.

## Try the integration clients

Open [Three.js](examples/three.html), [FPSJS](examples/fpsjs.html) or [WebGL 2](examples/webgl2.html) from the checkout. Keep [samples.js](examples/samples.js) beside the pages. On GitHub, download the repository first. No server is needed.

1. Compare Kestrel C9 in **Studio**, **Hip** and **ADS**. The renderer links keep your sample, view and resolution. Try **65%** to check the sight at reduced resolution.
2. Select Tern P4, choose **Inspect** and scrub to 1.25 seconds. Check the hinge in **Reload**. Try Kingfisher K7 to compare the Kintsugi pattern on Distant geometry.
3. Use **Open GLB** with a static or animated Foundry export, including a GLB extracted from an Arsenal pack. Select local files separately in each client. **Release** removes the current model and frees its resources.

The clients use the default Foundry camera calibration for the selected optic. Each reads the workshop's GLB profile up to 4 MiB. See the [host integration guide](docs/WMF-R010.md#using-the-adapters) for renderer ownership and limitations.

## Browse the Arsenal

![The Arsenal showing the nine original families with Kestrel and Tern marked as favourites](docs/v2/arsenal.webp)

1. Click **Arsenal** or press **A**. Search for `rescue` to see Tern, Swift and Heron. Search covers the parts and finishes on the displayed designs. Use **Details** for the artwork source, handoff, licence and source checksum. Click a preview to open that design.
2. Star favourites. Choose **Select results** or tick individual cards, then use **Tags…** to add or remove a personal tag. Selection survives filtering. **Selected** shows the batch once you clear the search and tag filter.
3. Choose **Export pack**. Tick **Tern clips** to include all four clips on any selected Tern. Extract the ZIP and open its **index.html** locally. Each card links to a GLB and an editable preset. The pack includes a catalogue, licence and SHA-256 checksums. ZIP downloads need the file opened directly, localhost or HTTPS.
4. To keep your own version, edit a design in the workshop, reopen **Arsenal** and choose **+ Save current**. It keeps the design, paint, level and clip edits. Use **Catalogue ↓** to back up the whole collection as JSON, including favourites and personal tags. **Restore…** asks before replacing the collection. Back up before moving the HTML or clearing browser storage. If storage is unavailable, edits last for the session.

Use **Load preset** on an extracted `.wmf.json` to edit one design. Select the level listed on its card. For an editable project with multiple levels or a saved camera, use **Interchange**.

## Exchange a design

![The Kestrel Interchange panel with level and camera options](docs/v2/interchange.webp)

1. Choose **Interchange** alongside **Save preset**. The highlighted row opens first in 3DLab. Keep all three detail levels or untick the first option for the current level. Tern can include animated GLBs alongside the static files.
2. For a reproducible pose, pause or scrub first and tick **Keep this shot and camera settings**. First-person shots also include a camera recipe. The panel captures the state when the options change. The preview lists the exact ZIP size.
3. Select **Download ZIP**. Use **Open project** in 3DLab to inspect the package offline. For Blender, Three.js or Godot, extract the numbered GLBs under `models/`. Find their original names, detail levels and SHA-256 values in `manifest.json`. Use a 120 Hz bake for [tested Godot playback](docs/WMF-R008.md#animation).
4. Keep the original ZIP. **Load preset** or **Interchange → Load ZIP** checks the transfer and rebuilds from the editable source. A project saved again by 3DLab drops the Foundry source. ZIP checksums need Web Crypto, available from the standalone file, localhost or HTTPS.

Try the [painted Kestrel](docs/r007/Vector.studio.json) or [edited Tern](docs/r007/Tern.studio.json) in **Load preset**. See the [format and importer checks](docs/WMF-R008.md). Single GLB and JSON downloads remain available.

## Preview at gameplay size

1. Select **First-person preview** in Configuration or press **P**. Press **3** for Hip or **4** for ADS. Reverse the transition mid-move or drag **Blend** to hold a pose. **Travel** sets the duration in milliseconds. Use **Play sway** for a gentle four-second loop. Sway fades out at ADS. The ordinary Hip and ADS inspection buttons still cut directly outside this panel.
2. Pick a viewport and try **65% scale**. The panel renders the requested buffer and fits it inside the editor. Use **Frame PNG** to see the actual pixels. Try Quay 07, Calibration grid or Transparent. The optional centre point and 5% guides stay out of the PNG.
3. Change **World** to move the background projection independently of the prop. Adjust the Hip and ADS lenses, then shift or lower the Hip composition. The top bar shows the effective vertical field of view after fitting. **Reset view** keeps the design.
4. Pause Tern during Inspect. Press **Compare** and change B in **Optimiser** to [compare detail levels at one pose](docs/r007/tern-compare.jpg). Both panes share the presentation controls. A keeps its pinned animation pose.
5. **Save shot** pauses motion and saves the scene, lens, design, render scale and pose. Reopen it with **Load preset**. Try the raw [Tern Halo / Stub](docs/r007/Pier.studio.json), [painted Kestrel](docs/r007/Vector.studio.json) or [mid-Inspect Tern](docs/r007/Tern.studio.json) examples. **Camera JSON** exports a separate Three.js camera recipe for the matching GLB. Press **P** or **Done** to leave.

[View the framing sheet](docs/r007/framing.jpg) · [Author a first-person view](art/README.md#first-person-presentation)

## Choose a level of detail

![The Kingfisher K7 with the open space between its orange-tipped forks visible in Orbit](docs/v2/kingfisher.webp)

1. Select **Puffin P6**, **Side** and **Compare**. Open **Optimiser** under Configuration. A keeps the original Close-up mesh. Select **World** or **Distant** for B. Watch the triangle count, vertex count, primitives and active geometry bytes change.
2. Choose **Match level** for a fitted Side view at 1×, 3× or 8× respectively. Both sides share the camera distance. Try **65% scale** and check the orange ring. Repeat with Kingfisher K7 and look through the fork. You can set **Distance** independently in Side, Orbit and Spin. Hip and ADS use their own cameras.
3. Export B at each level you need. Close-up keeps the original filename and bevels. World retains highlights on the painted coat and sight. Distant uses sharp edges. The smaller GLBs have a `-World` or `-Distant` suffix, also available on animated Tern. Each file contains one level. Your game chooses when to swap.
4. **Use A** restores its design and detail at rest. **Reset**, changing families or loading a design preset starts at Close-up and 1×. To keep a particular level and distance use **Save shot**. Try loading [this painted Kestrel](docs/r006/Vector-Distant.studio.json) at Distant detail and 3× distance for inspection.

See [the measured budgets](docs/WMF-R006.md#budgets) and [export guidance](art/README.md#levels-of-detail). Geometry bytes cover visible mesh buffers. Cached levels, pinned copies and textures add to memory use.

## Photograph a design

![Cool Polar lighting on the painted Kestrel, with the studio controls visible](docs/v2/studio-polar.webp)

1. Download the raw [Ember shot](docs/r005/Vector.studio.json) and choose **Load preset**. Or open **Lighting Studio** beside Configuration for your current design. Set up a pose in the Tern animator before entering the studio.
2. Start with Neutral. Try **Loft** for broad daylight reflections, **Ember** for warm grazing light or **Polar** for a cold rim. Adjust key angle and height, rim power, exposure, shadows and the floor. Switch reflections on to rotate the light panels. See [the controls](docs/r005/studio.jpg).
3. Switch **Lit model** to Base colour, Roughness, Metallic or View normals to [inspect the surface](docs/r005/inspection.jpg). **Reset studio & camera** returns to the neutral view while preserving your design.
4. Set the orbit and tilt. Step by 45° or spin in either direction. **Photo PNG** saves the current view at the selected size. **8 views PNG** fits a complete turn on one sheet. Both pause motion, omit the controls and photograph B alone in Compare. Choose Transparent and untick Floor for a cutout.
5. **Save shot** stores a separate `.studio.json` file with the editable design, lights, camera, pass, output size, spin rate and paused pose. **Load shot** and **Load preset** accept both kinds of file. Try the [paused Tern](docs/r005/Tern.studio.json) and compare its [square photograph](docs/r005/Tern.jpg).

## Paint the coat

1. Choose a finish or load the raw [Vector design](docs/r003/Vector.wmf.json). Select **Compare** to hold the original as A. In Configuration choose **Texture Foundry** to add an editable coating to B.
2. Try **Slipstream** racing bands, **Faultline** stepped camouflage or **Isobar** contours. **Plain** keeps the base artwork. Pick an ink, a Satin, Enamel or Alloy coating and a seed. Adjust the pattern scale and angle, grain and exposed chips.
3. Draw on the projected map or enable **Paint model** to draw directly on the live coat. Ink paints, Bare metal exposes the substrate and Erase restores the generated layer. Wing and Bars stamp decals. One drag is one undo step. Select **Stop painting** or press Escape to orbit. Shared UVs can repeat a mark on another face.
4. Inspect Colour, Roughness, Metallic, Chips or Packed. **PNG** saves the full selected map. The dim preview outside the coat is a guide. **Clear paint** removes strokes. **Remove layer** recovers the underlying finish, including any separate trim wear.
5. Choose **Done** to return to Configuration. **Save preset** keeps the editable recipe. Both GLB export modes embed the finished maps. The [painted Tern example](docs/r004/Tern.wmf.json) also has edited Inspect keys.

[Side-by-side workshop](docs/r004/comparison.jpg) · [Brushes and material channels](art/README.md#painted-coats) · [Recipe format and limits](docs/WMF-R004.md#portable-recipes)

## Save and compare designs

![The same camera on a Field Kestrel in Dune and an edited Compact in Kintsugi](docs/v2/comparison.webp)

1. Press **Compare** to pin the current design and pose as A. Edit B or switch families. Drag either view to orbit both. Lighting and render scale are shared. **Use A** copies its design back at rest. Exports always use B. **Exit compare** releases the pin.
2. On Kestrel, try **Compact / Open / Sleeved** with **Kintsugi**, **Vector**, **Glacier**, 72% wear and seed 905. **None** removes the badge. **Factory** restores the original signal colour on any model.
3. Select **Save preset** to download a small `.wmf.json` file. Open the workshop offline again, choose **Load preset** and select the file. You can also download the raw [Vector](docs/r003/Vector.wmf.json), [Horizon](docs/r003/Horizon.wmf.json) or [edited Tern](docs/r003/Tern.wmf.json) example. Loading an incompatible design explains the problem and keeps your work intact.
4. **Undo**, **Redo** and the numbered history menu revisit the last 64 designs in this tab, including loads, resets, clip edits and family changes. Each slider drag is one edit. A new edit replaces the redo branch. Use Ctrl or Command with Z to undo, Shift+Z to redo, outside form fields.

Presets keep model, parts, finish, signal colour, wear, seed and edited Tern keys. Loading starts in neutral Orbit at rest. Use **Save shot** to include camera, lighting and playback time. History and the pin stay in this tab. Save the file before closing the tab. See the [version 1 preset contract](docs/WMF-R003.md#portable-designs) and [version 2 texture fields](docs/WMF-R004.md#portable-recipes).

## Animate Tern P4

1. Select **02 · Tern P4**. Press **Play** under the inset to see Inspect. Watch the three orange marks turn into view. Try **Hip** or **ADS** with the same pose.
2. Switch clips while playing to blend into Idle, Equip or Reload. Idle loops. The other clips settle at rest. Drag the timeline in either direction to pause and scrub. **Rest** returns to the original transforms and keeps your edits.
3. Open **Edit key poses** to jump to a key and adjust pitch, yaw, roll or the front hinge. An orange line marks edited clips. **Reset clip** restores that clip. Changing parts or finishes keeps the edits. Use **Undo** after a reset or family switch to recover edits. Save a preset to keep them across sessions.
4. **Animated GLB** exports the selected parts, finish and all four clips including edits. **Static GLB** exports the same parts without animation, even during playback. All 60 Tern configurations support both options. The other eight families retain static export.

See the [animation source and interchange guide](art/README.md#author-a-tern-clip) for timing, Blender actions and integration.

## Compare a finish

1. Start with **Field / Reflex / Short**. Choose **Dune** or **Kintsugi**. Keys **1–5** select Orbit, Side, Hip, ADS and Spin in order.
2. Use **Neutral studio** for colour review. Compare **Warm industrial** and **Cool industrial** at the same key angle. **Original** recalls the WMF-003A lamps. **Reflections** adds procedural softboxes on supported WebGL 2 devices. Reset returns to neutral, −36°, full resolution and the starting camera.
3. Increase **Edge wear** and edit the number beside it to change the seed. **Clean** removes wear while keeping the selected finish, parts and camera. Try 80% with seed 41 for the [review sheet](docs/r001/lighting.jpg). Worn files include the amount and seed in their names.
4. For a matched comparison, check [full resolution](docs/r001/views100.jpg) and [65%](docs/r001/views65.jpg). The orange rear marks, open centre and split shoulder panel are useful landmarks. The before-and-after captures use the original framing even though the revised heel changes the fitted bounds slightly.

## WMF-003A · The Livery Lab

Choose a round swatch for a classic finish or select a patterned tile below it. Each tile shows the actual artwork. Hover or focus to identify a design. The finish name above the swatches tracks the selection. Try **Kintsugi** on Kestrel in Side view, then **Breakwater** on Peregrine in Hip view.

| Top row | Bottom row |
| --- | --- |
| Breakwater · teal swells and white wakes | Contour · ivory elevation lines |
| Crucible · ember fissures | Sunburst · mustard and orange fans |
| Saltpan · eroded mineral flats | Terrazzo · coloured stone chips |
| Relay · mint traces and gold contacts | FoundryShift · hazard bars and registration marks |
| Aurora · violet and turquoise ribbons | Kintsugi · gold seams on cobalt |

![Ten pattern studies in row order on Kestrel, Tern and Peregrine](docs/Liveries.png)

The [indexed artwork](art/skins.json) defines a 256 × 128 panel, ink palette, trim, grain, roughness and metalness for each design. The projection uses the full family bounds so swapping parts keeps the artwork in place. Only the coat receives the texture. Trim uses its own flat colour. Signal colours and indices stay separate from the pattern. Optional burnishing affects trim and graphite.

With no Texture Foundry layer, **Export GLB** embeds a single palette PNG and coat UV coordinates for the selected pattern. For example, `Kestrel-C9-Field-Reflex-Short-Kintsugi.glb` opens in Blender without a texture folder. The 400 patterned exports add 35,044–43,624 bytes each compared with their stock counterparts. The original 200 configurations remain texture-free.

The handoff artwork and study sheet came from the WMF-003A Antigravity return against `09461effcd1dd13d2e7687d05e7716a5d51da5f1`. The original kit verified all 580 coverage checks. The artwork SHA-256 is `57a9b0e33a22a6ea88b7745bc596de9b9203b39b364828513bee3b6aa8b818a8`.

## Peregrine S9 · The Long Watch

![Peregrine S9 with Meridian and Truss in Porcelain, rendered in Blender](docs/Peregrine.jpg)

Choose **09 · Peregrine S9** for the mountain observatory’s fictional sniper rifle. In **Side**, swap the open **Truss** stock for the solid **Glacier** and compare the compact **Prism** with the longer **Meridian**. Switch from **Hip** to **ADS** and try **65% scale**. Both frames leave the centre clear. The reticle belongs to the preview and stays out of the GLB.

**Reset** restores Meridian / Truss / Porcelain. The default export is `Peregrine-S9-Meridian-Truss-Porcelain.glb`. Every export includes Chassis, Grip, Shroud, one optic and one stock. All four silhouettes come in Porcelain, Basalt, Lichen, Frost and Oxide.

| Peregrine silhouette | Before bevels | Exported triangles |
| --- | ---: | ---: |
| Prism / Truss | 772 | 2,680 |
| Prism / Glacier | 768 | 2,632 |
| Meridian / Truss | 844 | 2,944 |
| Meridian / Glacier | 840 | 2,896 |

The [reviewed JSON](art/peregrine.json) matches the [WMF-002H](handoff/002H/START.md) return byte for byte. Its SHA-256 is `9f750a6457069fc7eeebabbd6932b322e9cf5fbaed12cadd619c4a0ecdb9aa1b`. The complete return ZIP reproduced exactly, including twelve proof images. The framing check measures the open area and the nearest edge at both scales. The inventory check looks for a single vermilion band at 120 and 240 pixels.

## Ibis I8 · The Wind Harp

![Ibis I8 with Canopy and Kite in Porcelain, rendered in Blender](docs/Ibis.jpg)

Choose **08 · Ibis I8** to inspect the cableway rescue crew’s wind reader. In **Side**, look for three vermilion tips separated by two open slots. Swap the triangular **Kite** for the solid **Keel**. In **ADS**, switch between the low shoulders of **Sill** and the framed window of **Canopy**. The white index sits just below the centre in both views.

**Reset** restores Canopy / Kite / Porcelain. The default export is `Ibis-I8-Canopy-Kite-Porcelain.glb`. Each export includes Shell, Grip, Vanes, one upper and one rear brace.

| Ibis silhouette | Before bevels | Exported triangles |
| --- | ---: | ---: |
| Sill / Kite | 872 | 3,016 |
| Sill / Keel | 860 | 2,940 |
| Canopy / Kite | 936 | 3,272 |
| Canopy / Keel | 924 | 3,196 |

The [reviewed JSON](art/ibis.json) matches the [WMF-002G](handoff/002G/START.md) return byte for byte. Its SHA-256 is `6086d83eeb659a7c6fb46a4f35563a05430198b444b4db82a4c4af9954e2158f`. All twelve proofs reproduced exactly. The thumbnail test counts three separate caps at 120 and 240 pixels in each pairing. Three.js checks both sides of the bevelled model for the caps, slots and rear opening. It also checks the white index and both first-person centres.

## Kingfisher K7 · The Echo Fork

![Kingfisher K7 with Vault and Stirrup in Porcelain, rendered in Blender](docs/Kingfisher.jpg)

Select **07 · Kingfisher K7** for the flooded station rescue crew’s echo scanner. In **Side**, look between the two vermilion tips. The background should show through the open fork. Switch from **Stirrup** to **Pod** to close the cutout at the rear. In **ADS**, compare the open shoulders of **Skim** with the high window of **Vault**. Both leave the centre clear with a white index just below it.

**Reset** restores Vault / Stirrup / Porcelain. The default export is `Kingfisher-K7-Vault-Stirrup-Porcelain.glb`. Each GLB includes Chassis, Grip, Fork, one upper and one rear brace. Try Basalt and Oxide at 65% scale to check the contrast of the tip panels against the body.

| Kingfisher silhouette | Before bevels | Exported triangles |
| --- | ---: | ---: |
| Skim / Stirrup | 1,012 | 3,512 |
| Skim / Pod | 988 | 3,400 |
| Vault / Stirrup | 1,076 | 3,728 |
| Vault / Pod | 1,052 | 3,616 |

The [reviewed JSON](art/kingfisher.json) preserves the [WMF-002F](handoff/002F/START.md) submission byte for byte. Its SHA-256 is `66d0cefefa48f5c6426e9afd8e1235ab1f51b9d9f9c524bc701737409fe1afa3`. All twelve supplied proof sheets reproduced exactly. The Three.js tests sample the index, both coloured tips, the gap from both sides, the rear opening and the centre of both first-person views after bevels.

## Puffin P6 · The Tide Lantern

![Puffin P6 with Lantern and Bail in Porcelain, rendered in Blender](docs/Puffin.jpg)

Choose **06 · Puffin P6** to inspect the rescue crew’s route marker. In **Side**, look for the crescent between the suspended lamp and the body. Swap the open **Bail** for the solid **Float**. In **ADS**, switch between **Reed** and **Lantern**. The white index should sit below the centre dot at both 100% and 65% scale.

**Reset** restores Lantern / Bail / Porcelain. The default download is `Puffin-P6-Lantern-Bail-Porcelain.glb`. Each export contains Body, Grip, Lamp, one sight and one brace. The vermilion ring keeps its colour across Porcelain, Basalt, Lichen, Frost and Oxide. Lighting effects belong to the game.

| Puffin silhouette | Before bevels | Exported triangles |
| --- | ---: | ---: |
| Reed / Bail | 1,180 | 3,668 |
| Reed / Float | 1,156 | 3,548 |
| Lantern / Bail | 1,244 | 3,884 |
| Lantern / Float | 1,220 | 3,764 |

The [reviewed art](art/puffin.json) matches the [WMF-002E](handoff/002E/START.md) submission byte for byte. Candidate SHA-256 `dca0db84fcff1d3dae0bfea6e7e4c9699102136f692e5c7f354cb7915a223646`. The original kit reproduced all ten proof sheets, including both perspective eye views. Blender 4.3.2 re-imported all 20 workshop exports.

## Osprey R7 · The Signal Bridge

![Osprey R7 with Crown and Arc in Porcelain, rendered in Blender](docs/Osprey.jpg)

Choose **05 · Osprey R7** to inspect the survey crew’s prop. In **Side**, the swept ceramic arch leaves a gap above the long graphite spine. Switch from the hooked **Arc** to **Mantle** to close the rear cutout. In **ADS**, compare the white index beneath the reticle through the low **Notch** and the taller **Crown**. Try both at **65% scale**.

**Reset** restores Crown / Arc / Porcelain. The default download is `Osprey-R7-Crown-Arc-Porcelain.glb`. Every export includes Spine, Grip, Bow, one sight and one brace. The other finishes are Basalt, Lichen, Frost and Oxide.

| Osprey silhouette | Before bevels | Exported triangles |
| --- | ---: | ---: |
| Notch / Arc | 904 | 3,092 |
| Notch / Mantle | 916 | 3,100 |
| Crown / Arc | 940 | 3,256 |
| Crown / Mantle | 952 | 3,264 |

[Osprey art](art/osprey.json) preserves the [WMF-002D](handoff/002D/START.md) candidate byte for byte. SHA-256 `20561af965b85ddaa77e07b36eadbb7b07249ed4979a46fc36687347e1fef326`. All eight proof images reproduced exactly. Blender 4.3.2 re-imported all 20 configurations. The workshop tests check the centre of both sights, the white index and the openings in the profile.

## Heron H8 · Rescue foam

![Heron H8 with Beacon and Sled in Porcelain, rendered in Blender](docs/Heron.jpg)

Choose **04 · Heron H8** and switch to **Side**. Compare the open Sled with the solid Shield rear brace. Orbit above the model to see the two porcelain shells and the dark channel between them. Select **ADS**, switch between Fork and Beacon and try **65% scale**. A small orange marker should remain visible below the reticle.

**Reset** restores Beacon / Sled / Porcelain. The default download is `Heron-H8-Beacon-Sled-Porcelain.glb`. Every export includes Keel, Grip, Cowl, one sight and one brace. The five finishes use the same coat and edge roles as Tern and Swift.

| Heron silhouette | Before bevels | Exported triangles |
| --- | ---: | ---: |
| Fork / Sled | 1,300 | 4,436 |
| Fork / Shield | 1,332 | 4,500 |
| Beacon / Sled | 1,336 | 4,600 |
| Beacon / Shield | 1,368 | 4,664 |

The [reviewed model](art/heron.json) comes from the [WMF-002C study](handoff/002C/START.md). The original return ZIP reproduced byte for byte, including its eight proof images. Its candidate SHA-256 was `48eb96bd0ce4da044d59c8644351883c2284254498936578c54f7b840e10a1c8`. One marker was completely inside the dark housing. Its X coordinate changed from −2.7 to −2.634 in the artwork. All four Blender 4.3.2 re-import counts stayed the same. The reviewed JSON SHA-256 is `0a34394314fef398e4a2a178f881e9a50f0dbad275ca6b3ab5a62d374d9aa03e`.

## Swift S6 · Flood rescue

![Swift S6 with Arch and Loop in Porcelain, rendered in Blender](docs/Swift.jpg)

Choose **03 · Swift S6** and **Side** to see the swept canopy. Switch the rear brace from **Loop** to **Fin** to replace the open frame with a solid porcelain panel. In **ADS**, toggle between the low **Blade** and the taller **Arch**. Try **65% scale** to check how well the three vermilion marks read at reduced resolution.

The default export is `Swift-S6-Arch-Loop-Porcelain.glb`. Each Swift file contains Hull, Grip, Spine, the chosen sight and the chosen rear brace. Porcelain keeps the submitted colours. Basalt, Lichen, Frost and Oxide recolour the coat and edge.

| Swift silhouette | Before bevels | Exported triangles |
| --- | ---: | ---: |
| Blade / Loop | 1,296 | 4,428 |
| Blade / Fin | 1,312 | 4,436 |
| Arch / Loop | 1,308 | 4,472 |
| Arch / Fin | 1,324 | 4,480 |

[Swift art](art/swift.json) preserves the WMF-002B Antigravity candidate byte for byte. SHA-256 `117b7bbba5fd44746f0696ac263204c3b2f6bc1c7efe12321a5bce435efee479`. The six side, rear and end proof sheets at 100% and 65% reproduced exactly with the original kit. Blender 4.3.2 re-imported the four workshop exports with no collapsed triangles.

## Tern P4 · Rescue sidearm

![Tern P4 with Halo and Sweep in Porcelain, rendered in Blender](docs/Tern.jpg)

Choose Low or Halo and Stub or Sweep. The default Halo / Sweep / Porcelain keeps the artist's original colours. Basalt, Lichen, Frost and Oxide recolour the coat and edge materials. The export contains Frame, Grip, Shell and the two selected alternatives.

| Tern silhouette | Before bevels | Exported triangles |
| --- | ---: | ---: |
| Low / Stub | 1,248 | 4,152 |
| Low / Sweep | 1,388 | 4,632 |
| Halo / Stub | 1,316 | 4,420 |
| Halo / Sweep | 1,456 | 4,900 |

[Reviewed art](art/tern.json) is the unchanged candidate from the WMF-002A Antigravity handoff. Its SHA-256 is `02fcb4e501a7406d92cc3d5db8fbdede84629a14180cde3a44738ff3b7c37b08`. All four pre-bevel proofs reproduced byte for byte with the supplied tools. The export counts above come from local Blender 4.3.2 re-imports.

## Kestrel C9 · Compact carbine

![WMF-001A reference render of Kestrel C9 in Dune, before WMF-R001](docs/Kestrel.jpg)

| Control | Choices | Names in GLB |
| --- | --- | --- |
| Stock | Field, Compact | Field, PDW |
| Sight | Reflex, Open | Reflex, Irons |
| Front profile | Short, Sleeved | Short, Sleeve |
| Enamel badge | None, Vector, Horizon | Omitted, Vector, Horizon |
| Finish | Dune, Basalt, Lichen, Frost, Oxide | Cerakote and Trim material colours |

The default export is `Kestrel-C9-Field-Reflex-Short-Dune.glb` with 21,796 triangles in WMF-R001. Each file has Body, Grip, Magazine, Fore, Bridge and three selected meshes, plus one mesh if a badge is selected. Y is up and the front points toward −Z. The export includes material colours, metallic and roughness values. Camera, lights, reticle and scale stay in the workshop.

All nine models support static export. Tern also supports animated export. Your game supplies behaviour. The editor reads a known, untextured mesh layout. The Blender masters contain overlapping alternatives, 11 meshes for the original Kestrel, 13 in the workshop master and seven each for Tern, Swift, Heron, Osprey, Puffin, Kingfisher, Ibis and Peregrine. Use the editor export for games.

## Engineering gallery

Open a study for the original comparison images, sample files and measurements. These captures document the builds used in each study.

<details>
<summary>WMF-R012 · Final qualification</summary>

![The nine original designs under neutral lights](docs/r012/Orbit.jpg)

[Try the demo](https://qsolkcb.github.io/WEAPON-MODEL-FOUNDRY/) · [Build the review copy](#review-the-offline-candidate) · [Qualification results](docs/WMF-R012.md) · [Compare Kestrel](docs/r012/Side.jpg)

</details>

<details>
<summary>WMF-R011 · Agent Workbench</summary>

![Offline Workbench batch with three rest previews and four GLBs](docs/r011/review.jpg)

[Run a batch](#run-the-agent-workbench) · [SDK and commands](workbench/README.md) · [JSON schema](workbench/request.schema.json) · [Workbench report](docs/WMF-R011.md)

</details>

<details>
<summary>WMF-R010 · Integration clients</summary>

![Three.js view of the Kestrel at Quay 07](docs/r010/three.jpg)

[Try the clients](#try-the-integration-clients) · [Matched views](docs/r010/comparison.jpg) · [Integration report](docs/WMF-R010.md) · [Adapter source](examples/src/)

</details>

<details>
<summary>WMF-R009 · Arsenal</summary>

![All nine originals with Tern, Swift and Heron selected for a pack](docs/r009/arsenal.jpg)

[Browse the Arsenal](#browse-the-arsenal) · [Phone layout](docs/r009/phone.jpg) · [Extracted gallery](docs/r009/gallery.jpg) · [Arsenal report](docs/WMF-R009.md)

</details>

<details>
<summary>WMF-R008 · Interchange</summary>

![Portable Tern P4 package with all levels and clips](docs/r008/panel.jpg)

[Exchange a design](#exchange-a-design) · [Matched imports](docs/r008/matched.jpg) · [3DLab playback](docs/r008/lab-Tern.jpg) · [Interchange report](docs/WMF-R008.md)

</details>

<details>
<summary>WMF-R007 · First-person presentation</summary>

![Kestrel C9 moving between Hip and ADS in the Quay 07 preview](docs/r007/transition.gif)

[First-person preview](#preview-at-gameplay-size) · [Presentation report](docs/WMF-R007.md) · [Controls](docs/r007/workshop.jpg) · [Viewport sheet](docs/r007/aspects.jpg) · [Three.js integration](docs/WMF-R007.md#threejs-consumer)

</details>

<details>
<summary>WMF-R006 · Detail levels</summary>

![Close-up and World Kingfishers side by side at the same distance](docs/r006/Kingfisher-compare.jpg)

[Compare detail](#choose-a-level-of-detail) · [Optimiser report](docs/WMF-R006.md) · [Puffin ring](docs/r006/Puffin.jpg) · [Kingfisher fork](docs/r006/Kingfisher.jpg) · [Distant shot](docs/r006/Vector-Distant.studio.json)

</details>

<details>
<summary>WMF-R005 · Studio lighting</summary>

![The painted Kestrel under the previous neutral lights and three new studio sets](docs/r005/lighting.jpg)

[Open the studio](#photograph-a-design) · [Lighting report](docs/WMF-R005.md) · [Ember shot](docs/r005/Vector.studio.json) · [Loft shot](docs/r005/Tern.studio.json) · [Eight views](docs/r005/turntable.jpg)

</details>

<details>
<summary>WMF-R004 · Texture painting</summary>

![Original and painted Kestrels reopened under matched studio lighting](docs/r004/lighting.jpg)

[Paint the coat](#paint-the-coat) · [Texture report](docs/WMF-R004.md) · [Slipstream preset](docs/r004/Vector.wmf.json) · [Isobar Tern preset](docs/r004/Tern.wmf.json)

</details>

<details>
<summary>WMF-R003 · Design comparison</summary>

![Original Kestrel in Dune pinned beside an edited Kintsugi design](docs/r003/comparison.jpg)

[Workshop report](docs/WMF-R003.md) · [Example Kestrel preset](docs/r003/Vector.wmf.json) · [Example Tern preset](docs/r003/Tern.wmf.json) · [Mobile comparison](docs/r003/mobile.jpg)

</details>

<details>
<summary>WMF-R002 · Tern animation</summary>

![Tern P4 turning in the workshop during Inspect](docs/r002/inspect.gif)

[Animation report](docs/WMF-R002.md) · [Inspect after export](docs/r002/inspect.jpg) · [Four clips](docs/r002/clips.jpg) · [Workshop controls](docs/r002/workshop.jpg)

</details>

<details>
<summary>WMF-R001 · Surface refinement</summary>

![Kestrel C9 before and after the surface pass under the original lights](docs/r001/comparison.jpg)

[Surface Refinery report and measurements](docs/WMF-R001.md) · [Lighting sheet](docs/r001/lighting.jpg) · [Reopened GLBs](docs/r001/reopen.jpg) · [Material and export guide](art/README.md)

</details>

## Rebuild and test

Run in the repository root with Blender 4.3.2, Python 3.10+, Bash and Bun 1.3.5 or later. The legacy Node 24 fallback skips the Bun-dependent offline ZIP checks. The generated editor is committed, so run in a clean working copy to compare the result.

```sh
sha256sum -c SHA256SUMS
bash check.sh
git diff --exit-code -- index.html
```

- `art/kestrel.py` defines the carbine. `art/tern.py` builds Tern, Swift, Heron, Osprey, Puffin, Kingfisher, Ibis and Peregrine from the reviewed JSON files using a shared importer. `check.sh` also builds the original in a separate directory, regenerates SVG proofs and writes eight Dune and thirty-two Porcelain samples in `build/check/`. Blender re-imports them and checks mesh names and triangle areas.
- `studio.html` and `app.js` define the UI and exporter. `workshop.js` handles presets, history and pinned designs. `texture.js` generates painted maps and `paint.js` connects the brushes and controls. `art/livery.py` validates the panel data at build time. `livery.js` produces the texture, PNG and UVs offline. `lighting.js` defines the light rigs, camera sheet and shot file. `photography.js` renders the studio and captures PNGs. Use `uv run --no-project python build.py` to repack the HTML with `build/kestrel-workshop.glb`, `build/tern.glb`, `build/swift.glb`, `build/heron.glb`, `build/osprey.glb`, `build/puffin.glb`, `build/kingfisher.glb`, `build/ibis.glb` and `build/peregrine.glb`. After intentional changes, review the output before updating the manifest with `sha256sum index.html vendor/* > SHA256SUMS`.
- `bun tests/test.mjs` checks 200 classic and 400 patterned configurations, material roles, camera framing and sight clearance and a Kestrel → Tern → Swift → Heron → Osprey → Puffin → Kingfisher → Ibis → Peregrine → Kestrel round trip. `bun tests/smoke.mjs` substitutes the renderer to check UI logic.
- `bun tests/geometry.mjs` compares the part and role inventory to WMF-003A, checks oriented triangles and UVs, exercises seeded transitions and rejects faulty fixtures. Run it on the published workshop or a Blender 4.3.2 rebuild. The [reproduction guide](docs/WMF-R001.md#reproduction) covers independent import and photography.
- `bun tests/animation.mjs` checks the static catalogue against the merge of PR #12 and produces four animated GLBs. `check.sh` also replays them in Blender and writes editable files under `build/animation/`. See [WMF-R002 reproduction](docs/WMF-R002.md#reproduction) for offline playback and consumer checks.
- `bun tests/workshop.mjs` round-trips 840 part and finish combinations. `check.sh` imports both decorated examples into Blender. See [workshop verification](docs/WMF-R003.md#reproduction) for the fresh-session and rejection tests.
- `bun tests/texture.mjs` checks both PNG encodings and all 40 silhouettes. Blender checks both embedded maps against the exported samples. See [texture reproduction](docs/WMF-R004.md#reproduction) for independent 3DLab validation and the lighting sheet.
- `bun tests/lighting.mjs` checks framing, shot validation and GLB isolation. See [lighting reproduction](docs/WMF-R005.md#reproduction) for the archived build comparison, resource measurements and sheets.
- `art/optimiser.py` packs the source outlines. `optimiser.js` builds indexed meshes on demand. `bun tests/optimiser.mjs` checks every detail budget and writes 31 [Blender import samples](tests/optimiser.py) under `build/lod/`. See [Optimiser reproduction](docs/WMF-R006.md#reproduction) for both renderers and matched captures.
- `presentation.js` is a reusable camera module. `framing.js`, `backplate.js` and `game-view.js` connect it to the workshop. `bun tests/presentation.mjs` checks all 40 silhouettes and three detail levels. See [presentation reproduction](docs/WMF-R007.md#reproduction) for camera reopens, screenshots and the motion proof.
- `interchange.js` assembles the package, `archive.js` handles the stored ZIP and `package-panel.js` manages previews. `bun tests/package.mjs` generates 12 [reference packages](docs/r008/ZIP-SHA256SUMS) for Blender and [optional consumers](docs/WMF-R008.md#reproduction).
- `arsenal.js` manages the collection and batches, `thumbnail.js` draws the preview and `arsenal-panel.js` handles the inventory. Run `bun tests/arsenal.mjs` then `uv run --no-project python tests/arsenal.py` to [check the gallery against the GLBs](docs/WMF-R009.md#reproduction).
- `bun tests/workbench.mjs` checks the SDK and CLI. Add `--build` to exercise the background Blender path. See the [rebuild and inspection checks](docs/WMF-R011.md#reproduction).
- `bun tests/qualification.mjs` checks misleading GLB metadata. Run `bun qualification/matrix.mjs` separately to reproduce the [2,700-export ledger](docs/r012/matrix.json).
- `bun examples/build.mjs` verifies the published examples and writes single-file copies with embedded samples to `build/clients/`. After intentional source changes, use `bun examples/build.mjs --write` to refresh the checked-in pages and their [checksums](examples/SHA256SUMS). Run `bun tests/integration.mjs` before the [client browser and host checks](docs/WMF-R010.md#reproduction).
- To render Kestrel, run `blender -b --factory-startup --python-exit-code 1 -P art/render.py` after the checks. Append `-- --tern` for Tern, `-- --swift` for Swift, `-- --heron` for Heron, `-- --osprey` for Osprey, `-- --puffin` for Puffin, `-- --kingfisher` for Kingfisher, `-- --ibis` for Ibis or `-- --peregrine` for Peregrine. The original PNG appears in `build/`.

### Browser checks

With Chrome installed, run these after the build. The browser test captures the same views of both revisions at full and 65% scale, checks a mobile viewport, and compares the Kestrel Compact / Open / Sleeved / Oxide, Tern Low / Stub / Lichen, Swift Blade / Loop / Lichen, Heron Fork / Sled / Lichen, Osprey Notch / Arc / Lichen, Puffin Reed / Bail / Lichen, Kingfisher Skim / Stirrup / Lichen, Ibis Sill / Kite / Lichen and Peregrine Prism / Truss / Lichen downloads from a local project URL with both the offline and command-line exports.

```sh
uv run --no-project --with playwright==1.56.0 python tests/browser.py
uv run --no-project --with playwright==1.56.0 python tests/qualify.py
uv run --no-project --with playwright==1.56.0 python tests/motion_browser.py
uv run --no-project --with playwright==1.56.0 python tests/workshop.py
uv run --no-project --with playwright==1.56.0 python tests/texture_browser.py
uv run --no-project --with playwright==1.56.0 python tests/lighting_browser.py
uv run --no-project --with playwright==1.56.0 python tests/optimiser_browser.py
uv run --no-project --with playwright==1.56.0 python tests/presentation_browser.py
uv run --no-project --with playwright==1.56.0 python tests/package_browser.py
uv run --no-project --with playwright==1.56.0 python tests/arsenal_browser.py
uv run --no-project --with playwright==1.56.0 python tests/integration_browser.py
uv run --no-project --with playwright==1.56.0 python tests/workbench_browser.py
blender -b --factory-startup --python-exit-code 1 -P art/verify.py -- --browser
```

The [workflow](.github/workflows/workshop.yml) saves screenshots, the offline candidate and the owner sheet in its review artifact. CI uses Python 3.11 with bpy 4.3.0 for a second geometry build and Chrome with software WebGL 2. The exact file checksum applies to the local Blender 4.3.2 build. [Desktop and live Pages checks](docs/WMF-R012.md#desktop-and-pages) cover one physical GPU. Physical mobile and additional GPU families remain open.

## Surface study

The uploaded ZIP and text edition were matching starter materials. This repository's revision was authored directly from their brief. [Compare the original render](handoff/001A/Kestrel.jpg) with the one above. The Field stock now has a tapered cheek panel and an open lower brace. Compact uses two exposed bars with a swept heel. The sight has contrast on the rear facets. Wider spaced grip ribs, rail sections and simpler fasteners keep costs down.

| Blender 4.3.2 triangles | WMF-001 | WMF-001A |
| --- | ---: | ---: |
| Field / Reflex / Short | 27,600 | 21,624 |
| Lightest configuration | 23,652 | 18,732 |
| Heaviest configuration | 28,304 | 22,328 |

## Isolated artwork

[WMF-001A](handoff/001A/) preserves the source kit and matching text edition. Its proof tool executes Python, so use it only with reviewed, trusted code. The [Tern P4 study](handoff/002A/START.md), [Swift S6 study](handoff/002B/START.md), [Heron H8 study](handoff/002C/START.md), [Osprey R7 study](handoff/002D/START.md), [Puffin P6 study](handoff/002E/START.md), [Kingfisher K7 study](handoff/002F/START.md), [Ibis I8 study](handoff/002G/START.md) and [Peregrine S9 study](handoff/002H/START.md) use data-only returns.

Run `uv run --no-project python tests/handoff.py` to build all eight JSON handoff ZIPs under `build/` and exercise isolated round trips. The packer combines shared tools with the matching brief and reference art. Puffin adds its own perspective proof and clearance checks. Kingfisher adds a Hip view, fork clearance check and twenty-variant finish sheet. Ibis adds the two slot checks and inventory thumbnails. Peregrine checks for a fully enclosed opening in both optics. These later kits use reduced copies of earlier renders in `handoff/references/`. The handoff folders retain the initial blockouts for comparison. Active models come from the reviewed files under `art/`.

Inspect any returned JSON and report outside the checkout. Use trusted repository scripts for validation. For a **Tern** trial, run `blender -b --factory-startup --python-exit-code 1 -P art/tern.py -- /path/to/candidate.json`. For **Swift**, run `blender -b --factory-startup --python-exit-code 1 -P art/tern.py -- --swift /path/to/candidate.json`. For **Heron**, run `blender -b --factory-startup --python-exit-code 1 -P art/tern.py -- --heron /path/to/candidate.json`. For **Osprey**, run `blender -b --factory-startup --python-exit-code 1 -P art/tern.py -- --osprey /path/to/candidate.json`. For **Puffin**, run `blender -b --factory-startup --python-exit-code 1 -P art/tern.py -- --puffin /path/to/candidate.json`. For **Kingfisher**, run `blender -b --factory-startup --python-exit-code 1 -P art/tern.py -- --kingfisher /path/to/candidate.json`. For **Ibis**, run `blender -b --factory-startup --python-exit-code 1 -P art/tern.py -- --ibis /path/to/candidate.json`. For **Peregrine**, run `blender -b --factory-startup --python-exit-code 1 -P art/tern.py -- --peregrine /path/to/candidate.json`. Each trial master goes to its family folder under `build/` as `candidate.glb`. Omit the JSON path to rebuild the reviewed master.

Original artwork and code © QSOL-IMC, Apache-2.0. The geometry workflow builds on [PhaseOne](https://github.com/QSOLKCB/PhaseOne). [Three.js r169](vendor/three.module.min.js) retains its [MIT licence](vendor/three-LICENSE.txt).
