# WMF-002E · Puffin P6
## The Tide Lantern

A rescue crew marks safe paths through the flooded ferry terminal. The power has failed. A compact tide lantern hangs from a gloved hand, recognisable by one big, ringed lamp and a short tail. Show the instrument alone. The first-person artist needs an original static exterior that reads at 65% resolution.

This is model six. Study the five supplied Blender renders. Borrow the hierarchy of dark structure, pale ceramic and restrained vermilion. Make the lamp the focal point. Leave enough dark border around the ring to read on both pale and dark finishes. Break the outline deliberately. The starter is a disposable volume study. Replace its plain shapes with your own designed transitions, overlapping lips, recessed panels and a recognisable silhouette. Keep decoration sparse. Imagine where a hand could carry this prop without drawing the hand.

## Art direction

- In study A, explore a deep faceted buoy with the ceramic shell rolling around the circular light. In B, suspend a smaller light between two swept cheeks with a large crescent opening. Use different outlines and mass distribution. Avoid a straight Osprey bridge or a pair of Heron pontoons.
- Body, Grip and Lamp stay common. Reed is low and open. Lantern is a tall framed opening. Bail has a large, unmistakable hole. Float reads as a solid buoyant wedge. Both rear styles must connect to the body. Keep the white centre index visible below the gold preview dot through both upper options.
- Use only original exterior game art suitable for Apache-2.0. Exclude branding, replicas, functional internals, engineering drawings, third-party assets and external downloads.

## Working sequence

Run commands from this folder with Python 3.10 or later. The tools use only its standard library. Keep all supplied inputs unchanged.

1. Run `sha256sum -c SHA256SUMS`, then `python3 proof.py`. Inspect baseline/ and the five JPGs.
2. Create study-a.json and study-b.json from puffin.json. Run `python3 compare.py study-a.json study-b.json`. Inspect compare-profile.png and compare-quarter.png. Rows run from starter through A and B. Columns show Reed/Bail, Reed/Float, Lantern/Bail and Lantern/Float. Check the silhouette at thumbnail size. Pick the better study and explain why.
3. Refine the winner into candidate.json. Run `python3 compare.py study-a.json study-b.json candidate.json` and compare the new final row.
4. Run `python3 audit.py candidate.json`. Aim for empty detached, window contacts, missing colours and buried inside lists for every pairing. The IDs count solids within each part starting at one. Mirrored pairs take two IDs. The checks consider raw convex solids. Touching can pass even when a seam opens after bevels. Several overlapping solids can hide a detail together.
5. Run `python3 proof.py candidate.json` and inspect all ten images in proof/. Each run overwrites proof/. The top row shows Reed, the bottom Lantern. Bail is left, Float is right. At 100% and 65%, check side, rear three-quarter, end, top and eye. Check the circular motif, silhouette, negative spaces, seams, floating pieces and surface flicker risks.
6. In the perspective eye sheets, a small gold cross marks the centre. It is drawn after measurement. Look for "eye centre clear" in every pairing at both scales. Aim for a few visible white pixels below it and a clear signal ring in side view. The counts describe material pixels, so inspect the images to confirm they belong to the intended details. The preview looks along negative X from X 4.1, Z 0 at Y 0.98 for Reed and 1.14 for Lantern, with 40 degrees vertical field of view. These are provisional game camera positions. Proofs omit Blender bevels and WebGL lighting.
7. Write REPORT.md in UTF-8, up to 30,000 bytes. Include your study choice, revisions, all four raw counts, audit results, visibility observations at both scales, untested items and originality statement. Identify anything still questionable. Leave Blender and live browser tests for integration.
8. Run `sha256sum -c SHA256SUMS`, `python3 bundle.py` and `python3 verify_return.py`. The packer regenerates the proof sheets. Return WMF-002E-Return.zip under 1,000,000 bytes with its printed byte count and SHA-256. It contains candidate.json, REPORT.md, ten proof PNGs and SHA256SUMS. Keep scratch files and the reference renders out of the return. If file delivery fails, paste the full JSON and report in separate blocks.

## Geometry contract

Use a UTF-8 JSON object up to 60,000 bytes with exactly the keys format, model and parts. Preserve "wmf-art/1", "Puffin P6" and all seven part names from puffin.json. Use 1 to 48 rows per part. The only row types are

- `["box",role,x,y,z,width,height,depth,corner,lean]` for a centred chamfered box. Cut is zero or at least 0.005 and strictly less than half the smaller profile side. Lean adds lean times the local Y offset to X.
- `["panel",role,z,depth,[[x,y],...]]` for a strictly convex ordered profile of 3 to 16 vertices. Split concave forms into convex panels. Layer contrasting concentric profiles for an inset disk. Use individual segments around an actual opening.

X increases to the right in profile, Y upwards and Z towards the viewer. The front is left. These are arbitrary art coordinates. Keep expanded vertices within X [−3.35, 2.20], Y [−2.35, 1.68] and |Z| ≤ 0.56. Minimum depth is 0.008. Z zero creates a single centre piece. A positive Z strictly above half-depth creates a mirrored pair automatically.

Keep the central strip |Z| ≤ 0.16 clear for Y [0.90, 1.06] with Reed and [0.95, 1.33] with Lantern. Use all eight roles in every pairing. Coat and edge change with the finish. The other six are ink, dark, steel, rubber, white and signal. Use the exact lowercase spellings in JSON. Target fewer than 2,400 raw triangles per pairing. The reader caps each at 3,200. The starter has 860 with Reed and 888 with Lantern.

## Source

QSOLKCB/WEAPON-MODEL-FOUNDRY revision 186490d0c64bb77bd9a7ba3b6aba371db772befa. This kit uses the shared reader, packer, return verifier, silhouette comparison and five reference renders. The starter, job, brief, audit adaptation and perspective preview are specific to WMF-002E. Licence in LICENSE.
