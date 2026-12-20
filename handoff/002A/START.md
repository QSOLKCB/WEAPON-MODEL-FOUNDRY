# WMF-002A · Tern P4

A visual study for the next family in Weapon Model Foundry. Treat this as an original fictional first-person game prop. Work offline on exterior artwork only. Leave functional mechanics, real-world specifications, branding, third-party assets and game behaviour out of the design.

## Brief

The Tern belongs to a ceramic-clad rescue equipment family. Keep a strong silhouette, a distinctive rear view, a graphite grip with broad moulded facets, cut ivory panels and a restrained vermilion accent that ties together both ends. Echo the three slashes on the Kestrel without copying the carbine silhouette. Make Low and Halo read differently from behind and Stub and Sweep read differently from the side. Protect the empty centre of the Halo. Check the seam between the shell and grip. Spend the budget on silhouette and legible material breaks before small details.

1. With Python 3.10+ and the standard library, verify the input using `sha256sum -c SHA256SUMS` if supplied. Run `python3 proof.py` and inspect the four generated PNGs in baseline/. Each image shows Low above Halo, Stub on the left and Sweep on the right. Rear is an elevated three-quarter view. These are flat shaded, depth-tested previews before Blender bevels.
2. Copy tern.json to candidate.json. Explore two different silhouettes in scratch copies. Inspect at full and 65% scale. Choose the strongest one and refine it. Keep all starter files unchanged.
3. Run `python3 proof.py candidate.json` after revisions. Inspect every image in proof/ including the rear and reduced views. Check that all four combinations are connected and fit, with no floating details, overlapping alternatives or blocked opening. If the runner has no image viewer, report that. The validator checks geometry inputs and cost. It cannot establish visual quality or clearance.
4. Write REPORT.md describing the two directions, selection, differences, measured raw counts, visual checks performed and limitations. Keep it under 30 KB. Leave Blender, WebGL, sight camera and editor integration checks for the maintainer.
5. Run `python3 bundle.py` and return WMF-002A-Return.zip. Include its SHA-256 in the response. If file delivery fails, paste the complete candidate.json followed by the report. Do not send new Python or the starter kit back.

## JSON art format

Use the same format, model and seven part names as tern.json. Frame, Grip and Shell always appear. The other four are alternatives in pairs. All values are arbitrary artwork coordinates. X increases right in profile, Y up and Z toward the viewer. Each row makes a flat-colour solid.

- `["box",role,x,y,z,width,height,depth,corner,lean]` is a centred rectangle with clipped corners. Lean shifts x by lean times the local y offset. Use 0 for square corners or at least 0.005 and less than half the shorter side.
- `["panel",role,z,depth,[[x,y],...]]` uses 3–16 strictly convex vertices in perimeter order. Split concave artwork into convex pieces.
- Both types use z=0 for a central solid. A positive z creates a mirrored pair. Keep z greater than half the depth for pairs. Minimum depth is 0.008.
- Roles are coat, edge, ink, dark, steel, signal, rubber and white. See model.py for the palette. Use only these role names.
- Stay within X [−3.35,2.2], Y [−2.35,1.68], absolute Z ≤0.56 including corner and lean offsets. Use 1–48 rows per part, ≤3,200 triangles per assembled variant before bevels, and <60,000 bytes of JSON. Prefer fewer than 2,400 triangles. Avoid coincident visible faces.

The return is data for artistic review. Source art and utilities are Apache-2.0. Contribute only original art compatible with that licence.
