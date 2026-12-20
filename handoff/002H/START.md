# WMF-002H · Peregrine S9
## The Long Watch

Design an original sniper rifle silhouette for a fictional first-person game set around an abandoned mountain observatory. The model is an unanimated exterior prop. The host game supplies all behaviour and screen graphics. Use the supplied abstract art coordinates. Leave out real products, brands, functioning parts, manufacturing details and external assets. The work must be suitable for Apache-2.0.

## Design brief

Open all eight JPGs. Look at Kestrel’s dark recesses against large panels, Osprey’s open shapes and Ibis’s use of a small area of warm colour. Translate that visual language into an immediately recognisable long, slim silhouette. The starter is deliberately plain. Redesign the surfaces and contours in all seven groups.

| Part | Visual goal |
| --- | --- |
| Chassis | Low central mass with a crisp shoulder line. Group smaller details around one inset and leave some broad surfaces uninterrupted. |
| Grip | Dark sculpted shape that reads separately from the stock. No hands. |
| Shroud | A long, slim projection with a stepped ceramic transition and one vermilion band near its front. Keep the band visible from either side. Reserve signal for this accent. |
| Prism | Compact raised optic with a short, angular hood. Make its outline clear against the sky. |
| Meridian | Dominant long scope silhouette with distinct end collars. Try a faceted frame with dark inner edges and a brushed highlight visible in Hip. |
| Truss | Airy, triangular stock with a strong diagonal and a clear cutout. |
| Glacier | Solid, sloping stock with a contrasting dark end pad. Give it a distinct rear silhouette. |

Use two different visual rhythms. For A try a swept glider wing, longer flat planes and a low tail. For B try a terraced, angular polar expedition silhouette. Change shape and negative space. Evaluate both without colour before polishing either. Avoid repeated tiny ribs that break into noise at 65%.

A complete variant uses Chassis, Grip and Shroud plus one optic and one stock. The intended workshop default is Meridian / Truss / Porcelain. All combinations must read in Porcelain, Basalt, Lichen, Frost and Oxide. Preserve the fixed palette roles. The workshop changes coat and edge between finishes.

## Offline workflow

Extract once into a clean directory. Run commands from that directory with Python 3.10+ and the standard library. Verify the supplied files before and after your work. Keep the original blockout and tools intact.

1. Run `sha256sum -c SHA256SUMS`, then `python3 proof.py`, `python3 framing.py` and `python3 thumbnail.py`. Inspect baseline/ and the local framing and thumbnail sheets. These establish camera placement, scale and a lower bound on readability.
2. Save both alternatives as study-a.json and study-b.json. Run `python3 compare.py study-a.json study-b.json`. Inspect compare-profile.png and compare-quarter.png. Rows show the starter, A, then B. Within each row the columns show Prism/Truss, Prism/Glacier, Meridian/Truss, Meridian/Glacier. Run `python3 thumbnail.py study-a.json` and repeat for study-b.json. Save a copy of each sheet before the next run overwrites it.
3. Refine the stronger study into candidate.json. Run the following checks, inspect the sheets and iterate.

```sh
python3 compare.py study-a.json study-b.json candidate.json
python3 audit.py candidate.json
python3 proof.py candidate.json
python3 framing.py candidate.json
python3 thumbnail.py candidate.json
python3 finishes.py candidate.json
```

- **Audit** checks contacts in the raw art. Aim for empty detached, window contacts, missing colours and buried inside lists. Truss should leave the rear sample clear. Glacier should cover it. The sample spans profile X [1.24, 1.53] and Y [−0.135, −0.055]. IDs count expanded solids per part from 1, including both mirrored copies. Inspect seams and junctions yourself. A single point of contact can separate after bevels. Avoid flush overlapping faces.
- **Proof** writes twelve depth-tested PNGs in proof/. Inspect Side, Rear quarter, End, Top, Eye and Hip at 100% and 65%. In each grid Prism is above Meridian and Truss is left of Glacier. The gold cross is a preview overlay added after sampling. Both perspective centres should be clear. The white lower index in Eye and the vermilion accent in Hip should each register visible pixels at both scales.
- **Framing** writes framing-100.png and framing-65.png. Each tile magnifies the central 120 × 120 pixels of Eye by 3×. The script follows connected background pixels from the centre. A solid centre is blocked. An opening that leaks to the image edge is unframed. Aim for eight framed results with a nearest edge of at least 7 pixels at 65%. The blockout gives 11 and 12 pixels at that scale. Keep the viewing area empty and place a small white graphic just below it. No lens geometry or baked crosshair.
- **Thumbnail** writes thumbnail-240.png and thumbnail-120.png. Look for one connected signal patch of at least four pixels on each profile and a clear difference between the two stocks. Check that the colour is in the correct place. The tool cannot judge that.
- **Finishes** writes finishes.png with one row per finish in the order above and four columns in the comparison order. Check the dark edges in Basalt and front band in Oxide. A good design works in every column.

These checks are visual diagnostics. The packer enforces the file contract and regenerates the proofs. It does not qualify the final art. Report unresolved findings. Blender bevels and Three.js shading will be verified during integration.

## Data contract

Use the file structure in peregrine.json. Each study and candidate is a UTF-8 JSON document up to 60,000 bytes. Keep exactly the keys format, model and parts. Use "wmf-art/1", "Peregrine S9" and the seven case-sensitive part names in job.json. Supply 1–48 rows per part.

- `["box",role,x,y,z,width,height,depth,corner,lean]` gives a centred box with chamfered profile corners. Corner is zero or at least 0.005 and strictly below half the smaller profile dimension. Lean shifts X by lean times local vertical offset.
- `["panel",role,z,depth,[[x,y],...]]` gives a strictly convex profile with 3–16 vertices in perimeter order. Build concave outlines and empty regions from several convex pieces.
- Front points left. X increases to the right, Y up, Z towards the profile viewer. Keep expanded geometry within X [−3.35, 2.20], Y [−2.35, 1.68], |Z| ≤ 0.56. Minimum depth is 0.008. Z zero produces one central piece. Positive Z greater than half the depth produces a mirrored pair.
- Use coat, edge, ink, dark, steel, signal, rubber and white in every pairing. Aim for fewer than 2,400 raw triangles per pairing. The parser rejects more than 3,200. Each expanded solid with n profile vertices costs 4n − 4 before bevels.
- Eye uses a 40° vertical field of view from art X 4.1, Z 0, Y 0.70 for Prism or 0.85 for Meridian. Keep the central strip |Z| ≤ 0.11 and |Y − Eye Y| ≤ 0.11 clear. The Hip preview uses 58°, with the same camera as Ibis. These are screen composition tests in abstract art space.

## Return

Write REPORT.md in UTF-8, up to 30,000 bytes. Explain the two studies, selected silhouette, refinements, all four raw triangle counts, audit findings, framing and visibility measurements, limitations and originality. State which previews you inspected. Include no machine-specific paths or links.

```sh
sha256sum -c SHA256SUMS
python3 bundle.py
python3 verify_return.py
```

Return only WMF-002H-Return.zip below 1,000,000 bytes with candidate.json, REPORT.md, twelve proof PNGs and SHA256SUMS. State its byte count and SHA-256. The studies, framing crops, thumbnail sheets, finishes, references and tools stay local.

## Provenance

Prepared for QSOLKCB/WEAPON-MODEL-FOUNDRY at 41f3521c3fe221090ef1b27955379b62a04e9f3d. Eight reference renders, shared JSON parser and return protocol from the Foundry. The Peregrine blockout, camera profiles and review checks belong to this handoff. See LICENSE.
