# WMF-002C · Heron H8

Design the fourth original prop for Weapon Model Foundry. The supplied model is a rough silhouette for you to replace. This assignment covers static exterior art for a fictional rescue-foam projector. Stay with invented forms and arbitrary artwork coordinates. Do not include real designs, mechanisms, logos, engineering specifications or outside assets.

## Visual brief

Picture a piece of rescue equipment parked in a cold, steel-blue turbine gallery. The viewer should pick out three large shapes in poor light. Lead with a wide porcelain front shell, follow it with a low dark waist and finish with a distinctive rear brace. Keep the grip visibly behind the centre of the body. The forebody should carry the weight of the silhouette.

Look at Kestrel.jpg for surface hierarchy, Tern.jpg for ceramic colour breaks and Swift.jpg for the three vermilion slashes. Heron needs its own outline. Explore a folded mantle in one study and two separate pontoons in the other. Compare both with all colour removed in your imagination. If only their decorations differ, take another pass. Concentrate on readable openings, strong shape transitions and a few large edge highlights.

## Work order

1. Extract to a new directory. From that directory run `sha256sum -c SHA256SUMS`. Leave the supplied files unchanged. Use Python 3.10+ with no packages or external services.
2. Run `python3 proof.py` and inspect the eight sheets in baseline/. The four views are side, elevated rear three-quarter, straight behind (end) and top. Each sheet shows Fork above Beacon and Sled left of Shield. The two scales are 100% and 65%.
3. Create study-a.json and study-b.json as separate working copies. Change the major masses and outline. Render with `python3 proof.py study-a.json` and rename proof/ to study-a-proof/ before rendering study-b.json. Preserve its proof directory too. Every non-baseline render reuses proof/.
4. Pick a direction using the reduced views. Refine it in candidate.json. Give Fork low separated tips. Leave a clear framed window in the taller Beacon. Preserve a strong open cutout in Sled. Make Shield a solid contrasting mass. Check each pairing, especially the joins at the rear of Keel and the underside of Cowl.
5. Run `python3 audit.py candidate.json`. Aim for empty detached, missing colour, window contact and buried detail lists for all four pairings. The checker tests contact between convex solids before bevels. Its labels count expanded solids from one within each part, so mirrored rows consume two labels. A buried detail fits strictly inside another solid. Several solids can conceal a detail together, so check the images as well. A point contact can still look disconnected after bevels. Inspect the joins visually. The test screens the centre strip |Z| ≤ 0.16 at Y 0.90–1.06 for Fork and 0.95–1.33 for Beacon. It is an art readability check only.
6. Run `python3 proof.py candidate.json`. Inspect every final sheet for obvious gaps, buried decoration, coincident faces, clipped corners and legibility. These are depth-tested flat previews. Do not claim Blender bevels, final triangle counts, game camera or WebGL verification.
7. Write REPORT.md in UTF-8, at most 30,000 bytes. Include the design comparison, chosen concept, refinements, four measured raw counts, audit and visual results, anything you could not inspect, and the origin and licence compatibility of the art. Original QSOL-IMC work for Apache-2.0 distribution.
8. Run `python3 bundle.py` and then `python3 verify_return.py`. The bundle regenerates the eight images and contains only candidate.json, REPORT.md, those PNGs and SHA256SUMS. Provide WMF-002C-Return.zip, its printed byte count and SHA-256. No scripts, PDFs, reference images or study files belong in the return.

## Art format

Use the same top-level fields as heron.json. Keep format `wmf-art/1` and model `Heron H8`. Keep all seven keys in parts, with 1–48 primitive rows per part. Keel, Grip and Cowl are always visible. Pick one of Fork / Beacon and one of Sled / Shield per assembly. The validator tests every pairing. No new keys, disabled parts, materials or textures. Keep JSON below 60,000 UTF-8 bytes.

- X increases rightwards in profile, Y upwards and Z towards the viewer. The front faces left. Stay within X [−3.35, 2.2], Y [−2.35, 1.68] and |Z| ≤ 0.56 including corner offsets and lean.
- `["box",role,x,y,z,width,height,depth,corner,lean]` describes a centred box in profile. Corner is zero or at least 0.005 and strictly less than half the smaller side. Lean adds lean × local Y offset to X.
- `["panel",role,z,depth,[[x,y],...]]` extrudes a strictly convex polygon with 3–16 ordered points. Split concave shapes into several convex pieces.
- Depth is at least 0.008. Set z to zero for one centred solid. Positive z greater than half the depth creates a mirrored pair. Do not add the negative copy yourself.
- Use only coat, edge, ink, dark, steel, signal, rubber and white. Keep the main ceramic areas in coat and the secondary trim in edge so the Foundry finish controls work. Retain visible examples of all eight roles in every combination.
- Aim below 2,400 raw triangles per assembly. The hard cap is 3,200. The blockout uses 788 for either Sled combination and 804 for either Shield combination. Quality is judged by silhouette and coherent detail.

## Provenance

Built from QSOLKCB/WEAPON-MODEL-FOUNDRY main at 562999683bd4366b8348069b4c48dac0ce234d98. The shared model reader and bundler come from handoff/002A. The proof renderer includes an extra overhead view for this assignment. job.json defines the part names for the shared importer. The project supplies all references. Keep this kit isolated from other jobs.
