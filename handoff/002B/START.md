# WMF-002B · Swift S6

Design an original, fictional compact rescue prop for an FPS art catalogue. This is a static exterior mesh study. All coordinates are arbitrary artwork units. No real-world mechanisms, specifications, construction details, copied designs, logos or external assets.

## Art direction

A flood rescue crew marked this equipment for quick recognition in a dark industrial environment. Family references are Kestrel.jpg and Tern.jpg. Borrow the graphite structure, porcelain shell, brushed edges and three vermilion strokes. Invent a new silhouette. Try a continuous swept canopy against a broken stepped spine. Keep the rear face distinctive in both versions, with a clear opening in Arch. Give Loop a strong negative space and Fin an unmistakably solid outline. Reserve small contrasting marks for important edges. Judge readability first at 65%.

## Work order

1. Work offline from the extracted kit root with Python 3.10+ and the standard library. Verify with `sha256sum -c SHA256SUMS`. Leave every supplied file unchanged. Run `python3 proof.py` to create baseline/.
2. Inspect the six PNGs in baseline/. Each sheet contains Blade above Arch, with Loop left and Fin right. The side view shows the profile, rear is elevated three-quarter, and end looks directly along the length from behind. These are depth-tested previews before bevels. They do not simulate the game camera.
3. Work in separate scratch JSON copies of swift.json. Run `python3 proof.py study-a.json` and preserve proof/ elsewhere before rendering the other direction. Compare both at 100% and 65%. Pick the stronger read, then refine its panel rhythm, joins and contrast into candidate.json.
4. Run `python3 proof.py candidate.json`. Inspect the six final images for floating panels, buried accents, closed negative spaces, clipping, gaps and contact between the three common parts and both alternatives. The validator checks input geometry and triangle counts. It cannot check appearance or contact. Report any view you could not inspect.
5. Write REPORT.md in UTF-8, at most 30,000 bytes. Describe both concepts, selection, revisions, four measured raw counts, originality, licence compatibility, inspection results and limitations. Blender bevels, WebGL, camera checks and game integration belong to the maintainer.
6. Run `python3 bundle.py`. Verify the ZIP in a fresh directory against its SHA256SUMS. Send only WMF-002B-Return.zip and your brief results. No executable files or starter kit. If delivery fails, paste candidate.json in full and the report.

## JSON art contract

Keep format wmf-art/1, model Swift S6 and exactly seven parts. Hull, Grip and Spine are common. Each combination selects one of Blade or Arch and one of Loop or Fin. Do not add keyframes, textures, metadata or new parts. Use 1–48 rows per part and under 60,000 bytes for the complete file.

- X increases to the right in profile, Y up and Z toward the viewer. A central solid uses Z = 0. Positive Z creates a mirrored pair and must exceed half its depth.
- `["box",role,x,y,z,width,height,depth,corner,lean]` makes a centred rectangle with clipped corners. Lean shifts X by lean times local Y offset. Use 0 for square corners or at least 0.005 and less than half the shorter side.
- `["panel",role,z,depth,[[x,y],...]]` makes a strictly convex prism from 3–16 perimeter vertices. Split concave shapes into convex pieces. All depths must be at least 0.008.
- Roles are coat, edge, ink, dark, steel, signal, rubber and white. Keep X within [−3.35, 2.2], Y within [−2.35, 1.68] and absolute Z ≤0.56 after all offsets. Avoid coincident visible faces.
- Aim for fewer than 2,400 raw triangles per combination. The hard ceiling is 3,200. Read the numbers printed by proof.py. The starter is deliberately simple.

Original QSOL-IMC kit and references, Apache-2.0. Submit original artwork compatible with that licence.
