# WMF-002G · Ibis I8
## The Wind Harp

A cableway has stopped above an alpine gorge. A rescuer steps out onto a service walkway with a wind reader. Through the fog the player sees three bright, staggered tips above the ceramic shell. The reader is a fictional, static exterior game prop. Keep artwork original and suitable for Apache-2.0. Exclude real brands, functional internals, hands, logos and diagrams.

## Art direction

Study all seven .jpg renders. Borrow the family palette, clean plane breaks and careful edge treatment. Give the Ibis its own outline. Kingfisher has a horizontal fork. Ibis should have three rising, swept vanes with two slots open to the sky. A player should count the caps before seeing the smaller details.

- **Shell, Grip and Vanes** are shared. Make the root of the vanes feel integral to the shell. Separate each vermilion cap from the body with a distinct change of value. Keep the signal material exclusive to the three caps. Place a white index below the Eye centre, visible with both upper options.
- **Sill** has low, open shoulders. **Canopy** frames the viewing window with an overhang. Consider how the rear surfaces catch light, especially on Basalt.
- **Kite** has a large triangular cutout. **Keel** has a continuous descending mass. Separate their outlines in profile and from behind. Use the five finishes without adding palette entries.
- Build two real alternatives. Try long forward tips and a low belly for A. Try a shorter terraced shell and a deep stepped base for B. Change the masses, spacing and transitions, keeping the slots clear. The starter establishes scale and visibility. Replace its plain boxes with your own design.

## Offline review

Run in the extracted folder with Python 3.10 or newer and the standard library. Keep the supplied files intact.

1. Verify with `sha256sum -c SHA256SUMS`. Run `python3 proof.py` and `python3 thumbnail.py`. Inspect baseline/ and both thumbnail sheets.
2. Save your studies as study-a.json and study-b.json. Run `python3 compare.py study-a.json study-b.json`. Inspect compare-profile.png and compare-quarter.png. Rows show starter, A and B. Columns show Sill/Kite, Sill/Keel, Canopy/Kite and Canopy/Keel.
3. Save your refined design as candidate.json. Run `python3 compare.py study-a.json study-b.json candidate.json`. Explain the winning silhouette using what you can see at small size.
4. Run `python3 audit.py candidate.json`. Aim for empty contact lists for slots 1 and 2, viewing window, detached solids, buried pieces and missing colours in every pairing. Numbers identify expanded solids within a part from 1. Mirrored rows count twice. These tests are advisory. They may miss hidden faces, flush overlaps or pieces that separate after bevels.
5. Run `python3 proof.py candidate.json`. Inspect all twelve sheets under proof/ at 100% and 65%. The views are side, rear quarter, end, top, eye and hip. Sill is on top, Canopy below. Kite is on the left and Keel on the right. Both perspective centres should read clear. Keep the white index visible below the Eye mark. The gold cross is added after pixel sampling.
6. Run `python3 finishes.py candidate.json`. In finishes.png the rows are Porcelain, Basalt, Lichen, Frost and Oxide. Columns follow the comparison sheets. Look for tips that disappear against Oxide and upper frames that disappear against Basalt.
7. Run `python3 thumbnail.py candidate.json`. Inspect thumbnail-240.png and thumbnail-120.png. Each side silhouette should show three distinct caps and two gaps. The tool counts four-connected visible signal patches of at least four pixels and prints their areas. It cannot tell where an accent belongs. Check the pictures yourself. The starter has three patches in all eight cases.
8. Write REPORT.md in UTF-8 up to 30,000 bytes. Include your design choice, raw triangle counts for four pairings, audit findings, white and signal pixel counts, thumbnail results, originality statement and limitations. Distinguish measured previews from pending Blender, Three.js and browser verification.
9. Recheck `sha256sum -c SHA256SUMS`. Run `python3 bundle.py` and `python3 verify_return.py`. The packer regenerates the twelve proofs. Deliver WMF-002G-Return.zip below 1,000,000 bytes containing candidate.json, REPORT.md, twelve proof PNGs and SHA256SUMS. Leave tools, studies, thumbnails, references and finish sheets in your workspace.

## Geometry and camera checks

Use a UTF-8 JSON object up to 60,000 bytes. Preserve exactly the three keys format, model and parts, with values "wmf-art/1", "Ibis I8" and the seven named part arrays in ibis.json. Each part accepts 1–48 rows.

- `["box",role,x,y,z,width,height,depth,corner,lean]` describes a centred chamfered box. Use a corner of zero or at least 0.005 and strictly below half the smaller profile dimension. Lean adds the local vertical offset times lean to X.
- `["panel",role,z,depth,[[x,y],...]]` describes a strictly convex profile with 3–16 vertices in perimeter order. Split concave forms into convex pieces and build around openings.

In profile the front is left. X increases rightwards, Y upwards and Z towards the viewer. Coordinates are arbitrary art units. Stay within X [−3.35, 2.20], Y [−2.35, 1.68] and |Z| ≤ 0.56 after expansion. Minimum depth is 0.008. Use Z zero for one centre piece or positive Z greater than half the depth for a mirrored pair.

Reserve empty air through the full depth in two profile rectangles. Slot 1 spans X [−2.600, −2.488] and slot 2 spans X [−2.056, −1.944]. Both span Y [−0.10, 0.09]. Leave them open above, allowing the channels to slope with the vanes. Keep the central viewing strip |Z| ≤ 0.16 clear at Y [0.90, 1.06] for Sill and [0.95, 1.33] for Canopy. Use all eight material roles in every pairing. Finishes change coat and edge. The other roles are ink, dark, steel, rubber, signal and white. Aim below 2,400 raw triangles per pairing. The reader caps each at 3,200.

The gold preview cross is drawn after sampling. Inspect the images as well as the reported role counts. Aim for a clear centre in Eye and Hip and a visible white index below the Eye cross. Eye uses a 40-degree vertical field of view with art X 4.1, Z 0 and Y 0.98 for Sill or 1.14 for Canopy. Hip uses 58 degrees. The simulated Three.js camera starts at (−0.124, 0.180, 0.420) and looks towards (−0.046, 0.117, −0.260) after mapping art coordinates to (−Z, Y, X) times 0.1. Preview shading approximates the palette without Blender bevels or live lighting.

## Provenance

QSOLKCB/WEAPON-MODEL-FOUNDRY revision 8e3db416910b67fa218ac951109df91728d3b1ec. Includes reduced Blender renders of all seven families. The Ibis starter, slot checks, camera profile and inventory thumbnails belong to this handoff. See LICENSE.
