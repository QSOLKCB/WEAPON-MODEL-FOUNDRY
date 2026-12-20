# WMF-002D · Osprey R7

## The Signal Bridge

The survey crew enters a turbine hall ahead of the rescue team. In silhouette, Osprey should look light enough to carry over a flooded gantry. A long dark spine spans a visible gap, a porcelain shoulder breaks the line near the middle and a short rear shape balances the far end. A vermilion mark should draw the eye to one place. Keep this readable in flat light.

Kestrel.jpg shows material hierarchy. Tern.jpg shows how a small number of ceramic panels establish direction. Swift.jpg shows restraint with signal colour. Heron.jpg is the reviewed WMF-002C submission in Beacon / Sled, rendered in Blender after the marker correction. Heron's broad front half is a useful contrast. Give Osprey a slimmer silhouette and an open forward bridge. All four references are original QSOL-IMC game art.

## Make the outline work first

1. In a clean directory run `sha256sum -c SHA256SUMS` and `python3 proof.py`. Check baseline/. Keep all kit files unchanged. Work locally with Python 3.10 or later and no dependencies. The disposable blockout lives in osprey.json.
2. Create study-a.json and study-b.json. Explore a straight slab suspended over a long opening in A and a taller swept arch over a tapered opening in B. Change the rhythm and placement of the main masses. Use original exterior forms only. Keep real products, branding, functional internals and construction drawings out of the project.
3. Run `python3 compare.py study-a.json study-b.json`. Read compare-profile.png and compare-quarter.png by rows from the starter through A and B. Columns show Notch/Arc, Notch/Mantle, Crown/Arc and Crown/Mantle. Judge the opening and the rear silhouette without colour. Then use `python3 proof.py study-a.json` and preserve proof/ as study-a-proof/. Repeat for B. Every non-baseline proof run overwrites proof/.
4. Pick a study and refine candidate.json. Notch should give a low, separated outline. Crown needs a taller open frame. Arc should have a returning hook and a generous cutout. Mantle should read as a continuous ceramic wedge. Check the back of the grip, the top corners and the joins with the spine.
5. Run `python3 audit.py candidate.json` and `python3 proof.py candidate.json`. Inspect side, rear three-quarter, end and top at both 100% and 65%. Each sheet shows Notch above Crown, Arc left of Mantle. A strong result has four readable silhouettes. Run the comparison again with candidate.json as the third argument to inspect the final outline.
6. Aim for empty lists in all audit columns. Check projections for clipping, tiny slivers, coincident surfaces, floating decoration, and paint that is present in JSON but invisible. A small accent buried inside a larger host passes simple contact checks. The extra containment test flags a whole primitive strictly inside a single convex host. Multiple overlapping hosts may still conceal it. The audit uses unmodified solids. Check the visuals too.
7. Write REPORT.md in UTF-8, at most 30,000 bytes. Record the comparison, chosen direction, refinements, measured raw triangle counts and audit findings for each pairing, what you inspected, anything untested, and the origin of the artwork. Use original QSOL-IMC work suitable for Apache-2.0 distribution. Keep pre-bevel proofs distinct from Blender, game camera and live WebGL checks.

## Artwork contract

The file is one UTF-8 JSON object up to 60,000 bytes. Preserve exactly format `wmf-art/1`, model `Osprey R7`, and parts. Use 1–48 rows in each of the seven named parts. Spine, Grip and Bow are common. Pick one of Notch or Crown and one of Arc or Mantle per assembly. No new fields or external assets.

Use arbitrary artwork coordinates. X increases to the right in profile, Y upwards and Z towards the viewer. The front is left. Keep expanded vertices in X [−3.35, 2.2], Y [−2.35, 1.68] and |Z| ≤ 0.56. Preserve open space at |Z| ≤ 0.16 in Y [0.90, 1.06] for Notch and [0.95, 1.33] for Crown. These are visual checks on the central opening.

- `["box",role,x,y,z,width,height,depth,corner,lean]` is a centred profile with a corner cut of zero or at least 0.005 and strictly less than half the smaller profile side. Lean adds lean × local Y offset to X.
- `["panel",role,z,depth,[[x,y],...]]` extrudes a strictly convex outline of 3–16 ordered vertices. Split concave designs into convex panels.
- Depth must be at least 0.008. Zero z makes a single centred part. Positive z greater than half the depth makes a mirrored pair. Do not add a second copy. Audit indices are one-based after expansion, so a mirrored row uses two.
- Keep all eight colour roles visible in every assembly. Use coat for main ceramic surfaces and edge for secondary trim. The rest are ink, dark, steel, signal, rubber and white.
- Target fewer than 2,400 raw triangles per pairing. The hard ceiling is 3,200. The supplied starter uses 696, 716, 752 and 772 in comparison column order.

## Return the work

Run `python3 bundle.py` and `python3 verify_return.py`. The requested file is **WMF-002D-Return.zip** under 1,000,000 bytes. Check the name and print its SHA-256 and byte count. It contains only candidate.json, REPORT.md, eight proof PNGs and SHA256SUMS. Keep the original input archive, tools, comparison sheets, concept studies and family renders out of the return. If ZIP delivery fails, paste the complete candidate JSON and the report in two separate blocks.

This handoff shares the JSON reader, proof generator and packer with Tern and the containment audit and return verifier with Heron. It adds the silhouette comparison tool.
