# WMF-002F · Kingfisher K7
## The Echo Fork

A rescue team has reached the flooded platforms of a silent underground station. The Kingfisher marks hollow spaces in the game world. Its defining shape is the open strip of air between two forward ceramic arms. One small vermilion signal panel on each tip makes the pair easy to spot. The scanner is an original static exterior game prop. Keep the image free of hands, branding, real products, internals and construction diagrams.

## Art direction

Study the six supplied JPGs. Look at the large planes, the way ceramic overlaps graphite and the contrast between quiet areas and a single focal point. Keep the split head recognisable alongside Puffin's circular lamp and Osprey's enclosed bridge. Leave a path from the gap to the background on the left. No front crossbar. Use an inset face or a stepped rim to keep the vermilion visible against both Basalt and Oxide.

- Chassis, Grip and Fork are shared. Give the arms a convincing connection to the chassis. Spend detail where the player sees it. Keep the top surfaces legible in Hip and the back silhouette distinctive.
- Skim is a low, open pair of shoulders. Vault is a high framed window. Both must reveal the small white index on the shared head below the gold preview mark.
- Stirrup has an open rear cutout. Pod is a solid, sloping tail. Make their widths and outlines visibly different from behind.
- Study A should feel light and long with swept wings. Study B should have a shorter, deeper body with a wave-shaped cutout. Change the overall mass and contour between studies. The supplied blockout establishes the contract and camera fit. Replace the plain volumes with your own design.

## Offline workflow

Work in the extracted directory. Use Python 3.10 or newer with the standard library. Keep the supplied files unchanged and save studies separately.

1. Run `sha256sum -c SHA256SUMS` then `python3 proof.py`. Inspect baseline/ and the JPGs.
2. Create study-a.json and study-b.json using kingfisher.json as the starting point. Run `python3 compare.py study-a.json study-b.json`. Inspect compare-profile.png and compare-quarter.png. Rows show starter, A and B. Columns show Skim/Stirrup, Skim/Pod, Vault/Stirrup and Vault/Pod. Pick a direction using the small silhouettes.
3. Refine the winner into candidate.json and repeat `python3 compare.py study-a.json study-b.json candidate.json`. The bottom row now shows the final candidate.
4. Run `python3 audit.py candidate.json`. Check all four pairings. Aim for empty lists for detached solids, window contacts, fork gap contacts, missing colours and buried pieces. IDs count expanded solids within each part from 1. A mirrored row produces two solids. These checks are advisory. A touch may separate after bevels and multiple pieces can jointly hide a detail. Avoid overlapping flush faces.
5. Run `python3 proof.py candidate.json` and inspect all twelve PNG sheets under proof/. Every run replaces the sheets. The upper row shows Skim, the lower Vault. Stirrup is on the left and Pod on the right. Inspect side, rear quarter, end, top, eye and hip views at 100% and 65%. Check for a clean fork opening and two readable tips. Look at the rear of the scanner from the player's position.
6. Run `python3 finishes.py candidate.json`. Inspect finishes.png, especially the signal panels against Oxide and the rim against Basalt. Rows are Porcelain, Basalt, Lichen, Frost and Oxide. The four columns match the comparison sheets. All twenty previews share the same shape data. Keep the finish and comparison sheets local.
7. Write REPORT.md in UTF-8, up to 30,000 bytes. Explain the choice between A and B, improvements, four raw triangle counts, audit findings and visual checks. Report centre clearance and white pixel counts at both scales. Note any unresolved seams, occlusions or colour issues. Confirm originality and suitability for Apache-2.0. The maintainer handles Blender bevels, re-import, Three.js and WebGL checks.
8. Run `sha256sum -c SHA256SUMS`, then `python3 bundle.py` and `python3 verify_return.py`. The packer rerenders the proofs. Return only WMF-002F-Return.zip with byte count and SHA-256. It contains candidate.json, REPORT.md, twelve proof PNGs and a checksum manifest. Do not add scripts, reference images, studies or other scratch files. Keep the ZIP below 1,000,000 bytes.

## Geometry and camera checks

Use a UTF-8 JSON object up to 60,000 bytes. Preserve exactly the three keys format, model and parts, with values "wmf-art/1", "Kingfisher K7" and the seven named part arrays in kingfisher.json. Each part accepts 1–48 rows.

- `["box",role,x,y,z,width,height,depth,corner,lean]` describes a centred chamfered box. Use a corner of zero or at least 0.005 and strictly below half the smaller profile dimension. Lean adds the local vertical offset times lean to X.
- `["panel",role,z,depth,[[x,y],...]]` describes a strictly convex profile with 3–16 vertices in perimeter order. Split concave forms into convex pieces and build around openings.

In profile the front is left. X increases rightwards, Y upwards and Z towards the viewer. Coordinates are arbitrary art units. Stay within X [−3.35, 2.20], Y [−2.35, 1.68] and |Z| ≤ 0.56 after expansion. Minimum depth is 0.008. Use Z zero for one centre piece or positive Z greater than half the depth for a mirrored pair.

Reserve empty air in the fork at X [−3.35, −2.05], Y [−0.13, 0.13] through the entire depth. Keep the central viewing strip |Z| ≤ 0.16 clear at Y [0.90, 1.06] for Skim and [0.95, 1.33] for Vault. Use all eight material roles in every pairing. Finishes change coat and edge. The other roles are ink, dark, steel, rubber, signal and white. Aim below 2,400 raw triangles per pairing. The reader caps each at 3,200.

The gold preview cross is drawn after sampling. Inspect the images as well as the reported role counts. Aim for a clear centre in Eye and Hip and a visible white index below the Eye cross. Eye uses a 40-degree vertical field of view with art X 4.1, Z 0 and Y 0.98 for Skim or 1.14 for Vault. Hip uses 58 degrees. The simulated Three.js camera starts at (−0.124, 0.180, 0.420) and looks towards (−0.046, 0.117, −0.260) after mapping art coordinates to (−Z, Y, X) times 0.1. Preview shading approximates the palette without Blender bevels or live lighting.

## Provenance

QSOLKCB/WEAPON-MODEL-FOUNDRY main revision 929eacef002271a6f128a3c179e5d7240a6f414f. This kit includes reduced copies of the six Blender renders and the shared reader, comparison, packer and return checker. The starter, job, brief, fork audit, hip camera and finish sheet are specific to WMF-002F. See LICENSE.
