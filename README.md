# Weapon Model Foundry

**WMF-002A · The Armoury** is an offline Three.js workshop for original first-person game art. Switch between Kestrel C9 and Tern P4. The two families offer 12 silhouettes and 60 configurations. Check the profile, compare the player's view and export just the selected parts in a binary glTF file.

[Standalone editor](index.html) · [Art handoffs](handoff/) · [Roadmap](ROADMAP.md) · [Apache-2.0](LICENSE)

![Tern P4 with Halo and Sweep in Porcelain, rendered in Blender](docs/Tern.jpg)

## Open the workshop

Download the repository and open **index.html** in a browser with WebGL 2. Alternatively open the [file on GitHub](index.html), use **Download raw file** and open the download. The HTML embeds Three.js and both models. There are no runtime downloads, accounts or servers. The root also supports GitHub Pages from main at the repository root.

1. Choose **Kestrel C9** or **Tern P4** at the top. Drag in **Orbit** to rotate, scroll to zoom, or select **Spin** for a turntable.
2. Select **Side** and switch the inset from **Hip** to **ADS** to compare silhouettes and the sight picture together. Try the controls below. The light slider changes the key light, and **65% scale** reduces both drawing buffers while keeping labels sharp.
3. Choose **Export GLB** to save the current variant. **Reset** restores the selected family's own defaults, camera, lighting and scale. Switching families also resets the controls.

## Tern P4 · Rescue sidearm

Choose Low or Halo and Stub or Sweep. The default Halo / Sweep / Porcelain keeps the artist's original colours. Basalt, Lichen, Frost and Oxide recolour the coat and edge materials. The export contains Frame, Grip, Shell and the two selected alternatives.

| Tern silhouette | Before bevels | Exported triangles |
| --- | ---: | ---: |
| Low / Stub | 1,248 | 4,152 |
| Low / Sweep | 1,388 | 4,632 |
| Halo / Stub | 1,316 | 4,420 |
| Halo / Sweep | 1,456 | 4,900 |

[Reviewed art](art/tern.json) is the unchanged candidate from the WMF-002A Antigravity handoff. Its SHA-256 is `02fcb4e501a7406d92cc3d5db8fbdede84629a14180cde3a44738ff3b7c37b08`. All four pre-bevel proofs reproduced byte for byte with the supplied tools. The export counts above come from local Blender 4.3.2 re-imports.

## Kestrel C9 · Compact carbine

![Kestrel C9 with Field, Reflex and Short in Dune](docs/Kestrel.jpg)

| Control | Choices | Names in GLB |
| --- | --- | --- |
| Stock | Field, Compact | Field, PDW |
| Sight | Reflex, Open | Reflex, Irons |
| Front profile | Short, Sleeved | Short, Sleeve |
| Finish | Dune, Basalt, Lichen, Frost, Oxide | Cerakote and Trim material colours |

The default export is `Kestrel-C9-Field-Reflex-Short-Dune.glb`. Each file has Body, Grip, Magazine, Fore, Bridge and three selected meshes. Y is up and the front points toward −Z. The export includes material colours, metallic and roughness values. Camera, lights, reticle and scale stay in the workshop.

Both models are static exterior props. Your game supplies poses, animations and behaviour. The editor reads a known, untextured mesh layout. The Blender masters contain overlapping alternatives, 11 meshes for Kestrel and seven for Tern. Use the editor export for games.

## Rebuild and test

Run in the repository root with Blender 4.3.2, Python 3.10+, Bash and Bun 1.3.5. Node 24 can substitute for Bun. The generated editor is committed, so run in a clean working copy to compare the result.

```sh
sha256sum -c SHA256SUMS
bash check.sh
git diff --exit-code -- index.html
```

- `art/kestrel.py` defines the carbine. `art/tern.py` builds the second master from the reviewed JSON. `check.sh` also builds the original in a separate directory, regenerates SVG proofs and writes eight Dune and four Porcelain samples in `build/check/`. Blender re-imports them and checks mesh names and triangle areas.
- `studio.html` and `app.js` define the UI and exporter. Use `python3 build.py` to repack the HTML with both `build/kestrel.glb` and `build/tern.glb`. After intentional changes, review the output before updating the manifest with `sha256sum index.html vendor/* > SHA256SUMS`.
- `bun tests/test.mjs` checks 60 configurations, material roles, camera framing and sight clearance and a Kestrel → Tern → Kestrel round trip. `bun tests/smoke.mjs` substitutes the renderer to check UI logic.
- To render Kestrel, run `blender -b --factory-startup --python-exit-code 1 -P art/render.py` after the checks. Append `-- --tern` for Tern. The original PNG appears in `build/`.

### Browser checks

With Chrome installed, run these after the build. The browser test captures the same views of both revisions at full and 65% scale, checks a mobile viewport, and compares the Kestrel Compact / Open / Sleeved / Oxide and Tern Low / Stub / Lichen downloads from a local project URL with both the offline and command-line exports.

```sh
uv run --no-project --with playwright==1.56.0 python tests/browser.py
blender -b --factory-startup --python-exit-code 1 -P art/verify.py -- --browser
```

The [workflow](.github/workflows/workshop.yml) saves the images under `build/screens/` in its review artifact. CI uses Python 3.11 with bpy 4.3.0 for a second geometry build and Chrome with software WebGL 2. The exact file checksum applies to the local Blender 4.3.2 build. Physical GPU review and production Pages deployment are separate steps.

## Surface study

The uploaded ZIP and text edition were matching starter materials. This repository's revision was authored directly from their brief. [Compare the original render](handoff/001A/Kestrel.jpg) with the one above. The Field stock now has a tapered cheek panel and an open lower brace. Compact uses two exposed bars with a swept heel. The sight has contrast on the rear facets. Wider spaced grip ribs, rail sections and simpler fasteners keep costs down.

| Blender 4.3.2 triangles | WMF-001 | WMF-001A |
| --- | ---: | ---: |
| Field / Reflex / Short | 27,600 | 21,624 |
| Lightest configuration | 23,652 | 18,732 |
| Heaviest configuration | 28,304 | 22,328 |

## Isolated artwork

[WMF-001A](handoff/001A/) preserves the source kit and matching text edition. Its proof tool executes Python, so use it only with reviewed, trusted code. The [Tern P4 study](handoff/002A/START.md) and [Swift S6 study](handoff/002B/START.md) use data-only returns.

Run `python3 tests/handoff.py` to build both ZIPs under `build/` and exercise isolated round trips. The packer includes the common proof tools from 002A, the matching brief and reference art. For Swift, send **WMF-002B-Antigravity.zip** with [the prompt](handoff/002B/PROMPT.txt). Swift is a new blockout awaiting art review and is not selectable yet.

Inspect any returned JSON and report outside the checkout. Use trusted repository scripts for validation. For a **Tern** trial, run `blender -b --factory-startup --python-exit-code 1 -P art/tern.py -- /path/to/candidate.json`. The trial master is written under `build/tern/`, separate from the workshop master. Omitting the path builds the reviewed Tern.

Original artwork and code © QSOL-IMC, Apache-2.0. The geometry workflow builds on [PhaseOne](https://github.com/QSOLKCB/PhaseOne). [Three.js r169](vendor/three.module.min.js) retains its [MIT licence](vendor/three-LICENSE.txt).
