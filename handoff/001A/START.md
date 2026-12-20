# WMF-001A · Kestrel C9 surface study

Work offline in this folder. Refine the exterior of the fictional Kestrel C9 first-person game prop. The player sees the upper edges, rear sight and stock at close range. Make the two stock silhouettes distinct, the moulded panels believable and the materials easy to distinguish under flat light. Favour restrained highlights and broad contours over tiny repeated details. Keep the sight opening clear. Use original game art compatible with Apache-2.0.

## Workflow

1. Read kestrel.py and proof.py. Inspect Kestrel.jpg if supplied. It shows the baseline Field configuration rendered in Blender. No Blender install, GitHub access or additional downloads are needed.
2. Run `python3 proof.py` with Python 3.10 or later. Look at the four baseline SVGs in the browser and keep them for comparison. These are approximate flat-colour views before bevels. Open the side and angled views at 1100 × 460 and 715 × 299 to check readability. If the ZIP included SHA256SUMS, verify it before starting.
3. Copy kestrel.py to candidate.py. Change only the exterior art definitions in the copy. Preserve all helper interfaces, material roles, 11 mesh names, coordinate conventions and section markers used by proof.py. Keep the alternative parts interchangeable. Aim to reduce detail where it does not affect the silhouette. The full editor applies five finishes downstream.
4. Run `python3 proof.py candidate.py` to regenerate all four views. Compare each against the original and iterate. The proof script executes trusted local geometry code. Review any outside edits before running them.
5. Write REPORT.md with the changes, checks actually performed and limitations. The original default configuration has 27,600 triangles after Blender export. The proof script counts pre-bevel faces only. Leave final triangle counts and live WebGL validation pending if untested.
6. Run `python3 bundle.py` and return WMF-001A-Return.zip. The script regenerates the candidate proofs and checks the archive size. Do not include GLBs, full-size screenshots or the original working folder. If file delivery fails, paste the complete candidate.py in one fenced code block and summarise the report.

The full editor, source archive and Blender verification remain with the project maintainer.
