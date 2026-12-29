# Authoring and exchange

[Workshop](../README.md) · [Measurements](../docs/WMF-R001.md)

## Review the candidate

Open the [offline art sheet](../README.md#review-the-offline-candidate) and inspect all nine families at both scales. Check negative space in Side, highlight boundaries in Orbit, and sight contrast in Hip and ADS. Compare the [two Kestrel stocks](../docs/r012/Side.jpg) against the WMF-001 source under the same lights. Include the stock, view and scale in revision notes. Export the decisions before closing. Keep the resulting JSON with the matching [candidate digest](../docs/r012/CANDIDATE.sha256). The [technical results](../docs/WMF-R012.md) leave every aesthetic decision to the owner.

## Agent Workbench masters

Run the [build example](../workbench/requests/build.json) with the [Workbench CLI](../workbench/README.md#rebuilding-from-source) for editable Blender files. Each master contains all interchangeable parts. Hide the alternatives before judging silhouettes or using a master for a render. The [generator](../workbench/rebuild.py) runs the trusted recipes in a temporary tree. It saves Kestrel directly from the generated scene. For the eight profile families it saves the generator’s re-imported master. Both paths contain editable meshes with the bevels applied.

Keep the Python and profile JSON for procedural edits. Keep the emitted preset for finish, wear, strokes and Tern key edits. The configured GLBs combine the selected parts, materials and optional motion. Their inspection profile excludes raw masters. The preview shows the selected geometry at rest. It cannot verify clip timing or the first-person sight picture.

## Check an export in a client

Open the same GLB in the [three offline examples](../README.md#try-the-integration-clients). In Studio, check negative space and accent boundaries. In Hip and ADS, compare the optic position at both scales. Use the same clip and timestamp to compare animated Tern. A screen-space match can hide a missing pattern. The [Kingfisher close comparison](../docs/WMF-R010.md#the-missing-gold-seam) shows why the UV stream matters.

Preserve the original node names and glTF metre scale. Keep +Y up and the front towards −Z. The reader uses the family and selected optic to choose its presentation rig. See the [asset contract](../docs/WMF-R010.md#asset-contract) before changing pivots, material roles or packed channels. The examples do not modify your source or exported files.

## Catalogue credits and previews

[Arsenal records](arsenal.json) associate each original with its art handoff and search tags. [The build](../build.py) adds QSOL-IMC, Apache-2.0 and the SHA-256 of the editable Kestrel script or family JSON. This hash identifies one source file. It does not cover shared generators or a user's paint and animation edits. Every exported GLB, preset and preview has its own checksum in the [pack catalogue](../docs/WMF-R009.md#pack-format).

Inspect the preview in **Arsenal** after a profile or material change. Check the silhouette, cutouts, accent placement and contrast at card size. Use the studio for lighting and material approval. The thumbnail uses a fixed orthographic camera, a simple light model and the geometry at the saved level. Personal tags and saved variants live separately from the original artwork.

## Edit the source

Use [kestrel.py](kestrel.py) for Kestrel. Keep the section markers consumed by the historical proof tool. The remaining eight families use [tern.py](tern.py), the [validated profile reader](../handoff/002A/model.py) and the reviewed JSON here. Keep candidate files outside the handoffs. Test candidates with the [isolated workflow](../README.md#isolated-artwork).

Build closed exterior solids. Share a material slot for like surfaces within a named part. Let flat faces end at the chamfer, and use smooth normals only on shallow transitions. A split normal, UV or colour can require another glTF vertex. A smaller vertex count can coexist with a higher triangle count. Confirm the sight opening, negative spaces and accent visibility with the browser after a bevel change.

## Add compatible cosmetics

The first export in [kestrel.py](kestrel.py) preserves the original 11-part `build/kestrel.glb`. The second adds two optional enamel plates in `build/kestrel-workshop.glb`. Author both flanks as one named part. Keep its bounds inside the family envelope so the coat projection remains stable. The two alternatives occupy the same space. Choose at most one. Each graphic uses five existing material roles, cut corners and shallow layers. Vector adds 248 triangles and Horizon adds 456.

Register the part ID in the family's `badges` list in [app.js](../app.js). The screen label can change independently of the stored ID. Kestrel supports `None` as an empty slot. The other families omit the slot entirely. Preserve the [versioned preset contract](../docs/WMF-R003.md#portable-designs) and run the geometry, preset and interchange checks before replacing the standalone. Keep the approved master and proof archives intact.

**Signal colour** remaps only the existing Signal or signal material. Factory keeps the authored colour. Glacier, Citrine, Flare and Amber use sRGB swatches converted to linear factors for both Three.js and glTF. A custom colour adds no texture or material. Check it on the rear indices as well as the plate.

## Author a finish

The [ten panels](skins.json) use a 256 × 128 indexed grid. [Validation](livery.py) checks names, distinct designs, dimensions, ink coverage and numeric bounds. Grain offsets live in the deterministic palette raster in [livery.js](../livery.js). UI swatches, WebGL and PNG export use that raster. Pattern scale follows the entire family envelope. Signed X contributes to both UV axes to unwrap transverse caps. The projection is continuous in object space, with clamp-to-edge sampling. It can stretch on shallow angles and crop at the image boundary. Inspect matching positions across a seam. This projection is unsuitable for readable two-sided text without a dedicated decal layout.

| Surface | Representation |
| --- | --- |
| Cerakote or coat | Classic factors, or an opaque sRGB PNG multiplied by white. Kintsugi uses metallic 0.24 and roughness 0.36. |
| Trim or edge | Classic secondary colour or pattern trim. Optional burnishing moves the colour to vertices. |
| Graphite or ink | Dark housing, kept distinct from recesses and matte rubber. Shares the optional wear treatment. |
| Titanium or steel, signal and stencil | Separate metallic highlights, colour accents and readable indices. No bloom or transparency required. |

Classic swatches are sRGB inputs converted to linear factors by Three. The original Blender palettes retain their authored power-2.2 conversion. The workshop uses those resulting linear values directly. glTF base-colour and emissive **images** use sRGB. Colour factors, vertex colours, normals, metallic, roughness and occlusion are linear. No emissive image, tangent-space normal map, packed occlusion/roughness/metallic map, clearcoat extension or shader dependency ships here.

Edge wear is an artistic exposure approximation. The weight combines normal slope, orientation, height and a seeded spatial patch. It favours sloped, upward-facing edges. Curved or sloping panels can pick up broader marks. It does not measure physical damage or true curvature. The slider controls blending towards pale alloy and reduces role roughness by at most 0.08. Set a seed from 0 to 65535. The same object-space position always samples the same patch. Clean removes the colour stream from export and resets the seed to 41. The renderer reuses any allocated colour buffer until the family changes. No new panel images are made.

## Painted coats

Use [Texture Foundry](../README.md#paint-the-coat) on a classic swatch or an existing livery. The original selection supplies the base colour. The new coating controls its response to light. Satin starts at roughness 144/255 and metallic 38/255, Enamel at 75/255 and 15/255, Alloy at 96/255 and 190/255. These are artistic targets. Printed graphics use less metal. Chips and the Bare metal brush expose a high-metallic surface.

[texture.js](../texture.js) computes coverage from the visible coat triangles using rest-space UVs. Sloping and upward-facing surfaces and the projected perimeter receive more wear. Grain modulates colour and roughness within seeded patches. The geometry guides the chip mask. It does not measure curvature, physical ageing or contact. Treat ink, chips, decorative marks and the existing trim burnish as separate decisions.

[paint.js](../paint.js) maps the first visible triangle under the pointer to the same coordinate system as the panel. A hit on trim or a badge leaves paint alone. Markings can appear on multiple surfaces sharing a pixel. Keep readable text off this projection. Inspect both sides and the end caps before approving a design. The mask uses the selected parts, so a swapped part can change wear coverage. A paused Tern pose retains its UVs.

| 512 × 256 panel | Use |
| --- | --- |
| [Colour](../docs/r004/Vector-Colour.png) | Opaque sRGB base colour. |
| [Packed](../docs/r004/Vector-Packed.png) | Linear data. Red stores exposed metal, green roughness and blue metallic. Only green and blue drive glTF rendering. Leave occlusion unbound. |
| [Chips](../docs/r004/Vector-Chips.png), Roughness, Metallic | Optional greyscale PNG extractions of the packed channels. Interpret as data. |

The PNG button exports a full panel in its original orientation. In the GLB, the colour and packed textures share `TEXCOORD_0` and a sampler. The three material factors are white or one. Blender should connect the second image as Non-Color through Separate Color. Use [a preset](../docs/WMF-R004.md#portable-recipes) to edit source strokes again.

## Read a GLB

Use the exported selection, since the editable masters contain overlapping alternatives. The static glTF 2.0 default scene lists independent named meshes with identity transforms, one indexed triangle primitive per role. Positions and normals are float32. Units follow glTF metres, Y up, front along −Z. The artwork uses arbitrary proportions. The source maps a point (x, y, z) to (−0.1z, 0.1y, 0.1x) in glTF. Blender converts back to Z up on import. Apply any gameplay scale at the consumer root. Keep cameras and lights outside the asset.

Without the additional paint layer, a livery adds float32 TEXCOORD_0 only on the coat and one embedded indexed PNG, sampled without a vertical flip in Three. Linear filtering, mipmaps and clamping match the workshop. Wear adds normalized unsigned-short RGBA COLOR_0 to affected roles with a white base factor, plus optional asset extras for amount and seed. Multiply vertex colour into the base colour in custom consumers. Ignoring COLOR_0 makes those parts white. Export Clean for a factor-only consumer. Signal, steel and rubber retain their own materials.

The generated studio environment, shadows, centre marker, camera, tone mapper and render scale never enter the GLB. The neutral reference uses ACES filmic at exposure 1.21. A studio EV adjustment multiplies this by two per stop. An engine can legitimately display a different highlight even when all imported factors agree. Use [the round-trip sheet](../docs/r001/reopen.jpg) to separate matched-camera results from independent import checks.

## Send a project

Use [Interchange](../README.md#exchange-a-design) for one editable selection. The ZIP opens in 3DLab. Each numbered GLB is independently usable. Match the path to its original filename in the manifest’s `asset` field. Do not combine all the levels or the static and moving copies into one visible scene.

Keep the original ZIP beside the authoring files. The workshop rebuilds its preset or shot against the local masters. Changes to an extracted mesh in another editor must be kept separately. For material work, compare the decoded colour and packed maps before judging a relit surface. For animation, compare world transforms at the same time. [WMF-R008](../docs/WMF-R008.md) records the axes, pivot convention, Godot bake rate and measured differences.

[The bundled 3DLab settings](3dlab-studio.json) are a stock studio project from QSOL-IMC, Apache-2.0. Regenerate them only against a reviewed [source revision](../docs/WMF-R008.md#sources-and-attribution). No external checkout is needed to build the workshop.

## Inspect and photograph a surface

Review a saved design under Neutral first. Then try Loft to check broad highlights on enamel and Polar to separate dark trim from the body. Rotate the environment while keeping the key fixed. A moving highlight can hide a projection seam. Use [Base colour](../docs/r005/inspection.jpg) to examine pigment alone. Roughness and Metallic show the effective linear values, including the texture and material factors. White means one. View normals encode the camera-space normal from −1…1 into 0…1. They change when the camera moves.

For asset exchange, keep the design preset and GLB. To reproduce a review image, keep the [shot JSON](../docs/WMF-R005.md#shot-files) and standalone build as well. Studio sets, inspection passes and the floor never become export materials or nodes. Use **Lit model** before judging the finish. Choose **Transparent** with the floor off if a catalogue will supply its own backdrop.

## First-person presentation

Use [First-person preview](../README.md#preview-at-gameplay-size) to check the prop against the Quay 07 horizon. Switch to the grid to separate silhouette changes from background detail. Work at the target aspect and check the actual PNG at 100% and 65% scale. The inset, ordinary inspection views and studio still use the original framing. Narrow first-person previews may widen the lens to keep the sight visible. The 5% rectangle is a composition guide. A grip may leave through the bottom and the stock can extend behind the eye.

Keep the Hip eye and target in the family definition in [app.js](../app.js). The ADS eye uses the selected optic height. Measure the most downward point on the sight in the Hip camera and leave clearance when setting the minimum slope in [framing.js](../framing.js). Verify shift and drop together. A screen-space offset applies only to the Hip contribution. The Kestrel Open sight has a solid centre index. Reflex and the other eight families have a clear centre at rest.

Save the [studio shot](../docs/r007/Vector.studio.json) for artist review. Save the GLB and [camera file](../docs/r007/Vector.camera.json) together for a consumer. The [camera module](../presentation.js) works in glTF coordinates, in metres with Y up and forward along negative Z. The [example](../docs/WMF-R007.md#threejs-consumer) uses a second camera. Do not bake its offsets, background or centre marker into a mesh or an animation track.

## Levels of detail

Author in the original [Kestrel recipe](kestrel.py) or the reviewed profiles used by [the importer](tern.py). Preserve part and role names. Each reduced solid needs two matching parallel caps with a simple, nonzero outline and positive thickness along X or Z in glTF. [The packer](optimiser.py) stores cyclic coordinates at micrometre precision. Check concave corners, winding, seams and narrow gaps after quantisation. A new type of solid needs explicit packer and triangulation support.

Use Close-up for hands and material review. World keeps the master coat, sight, signal and white details. Distant keeps the outlines and drops bevels. Unbevelled enamel badges stay intact. Changing level preserves the design and embedded images. Edge wear responds to the normals available on that mesh, and highlights can disappear. Inspect both the [Puffin ring](../docs/r006/Puffin-pixels.jpg) and the [Kingfisher gap](../docs/r006/Kingfisher-pixels.jpg) at actual size before approving the cheaper model.

Export each required level from the same design. The separate GLBs share part names, materials, scale, axes and Tern pivots. Reduced files set `asset.extras.detail` to `World` or `Distant`. An absent field means Close-up. There is no required extension, embedded switching rule or texture downsampling. Choose switching distances in the consumer according to projected size and field of view. Keep the same pose and transform when changing meshes. Check [the budgets and reproduction steps](../docs/WMF-R006.md#budgets) after editing the profiles.

## Author a Tern clip

Keep [the approved profiles](tern.json) unchanged. Edit [tern-motion.json](tern-motion.json) and repack with [build.py](../build.py). This separate file holds the named glTF pivots and the editable poses. It uses the same coordinate system as the exported meshes. The [runtime](../motion.js) samples the same curves for the two canvases and the GLB.

| Column | Meaning |
| --- | --- |
| seconds | Local time from zero, strictly increasing with at least 0.001 s between keys |
| x, y, z | Displacement of Tern_Wrist in metres relative to its rest position |
| pitch, yaw, roll | Wrist angles in degrees about X, Y and Z, composed in Three.js YXZ order |
| hinge | Tern_Hinge angle in degrees about its local X axis. Negative values lower either front profile. |

Use the editor ranges for authored poses. Pitch runs from −20° to 20°, yaw from −60° to 60°, roll from −45° to 45° and hinge from −60° to 0°. Keep a middle pose to edit. End each clip with zero displacement and angles. Only Equip starts away from rest. Idle loops from rest to rest. The controls lock rest keys. Test any change against both interchangeable fronts and sights. In particular, the Low opening is sensitive to vertical motion.

A [Tern preset](../docs/r003/Tern.wmf.json) stores edited angles against the version 1 timing and displacement columns. A change to key layout, order, timings or pivots needs a preset version or migration.

The animated scene has a Tern_Wrist root. Frame, Grip, Shell, the selected sight and Tern_Hinge are its children. Only the selected front is under Tern_Hinge. Each mesh carries the inverse translation of its bind pivot. At rest those translations cancel through the hierarchy. The meshes retain the static geometry, normals, material assignments, colours and UVs. Preserve the hierarchy when playing clips. Read the scene without playing a clip for the rest pose.

For Blender 4.3, import the animated GLB or open `build/animation/HaloSweep.blend` after [regeneration](../docs/WMF-R002.md#reproduction). The pivots are empties. Inspect is active. Select the matching action on **both** empties to edit another clip. The importer stores the other actions in muted NLA tracks. The editable source uses seconds, the verification scene uses 24 fps and the last Inspect key is at frame 76.8. Editing a Blender action does not write back to the JSON.

Play each named animation using the consumer's clock. The workshop's 180 ms transition, Idle loop policy, cameras and overlays belong to preview. The GLB contains four separate rigid clips without a skeleton, hand meshes or game events. A consumer that expects independent identity nodes can keep using the static option.
