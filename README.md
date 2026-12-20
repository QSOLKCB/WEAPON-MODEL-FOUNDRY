# Weapon Model Foundry

**WMF-001A · Kestrel C9** is an offline Three.js workshop for original first-person game art. Try eight silhouettes in five finishes. Check the profile, compare the player's view and export just the selected parts in a binary glTF file.

[Standalone editor](index.html) · [Art handoffs](handoff/) · [Roadmap](ROADMAP.md) · [Apache-2.0](LICENSE)

![Revised Field stock, Reflex sight and Short front profile in Dune, rendered in Blender](docs/Kestrel.jpg)

## Open the workshop

Download the repository and open **index.html** in a browser with WebGL 2. Alternatively open the [file on GitHub](index.html), use **Download raw file** and open the download. The HTML embeds Three.js and the model. There are no runtime downloads, accounts or servers. The root also supports GitHub Pages from main at the repository root.

1. Drag in **Orbit** to rotate, scroll to zoom, or select **Spin** for a turntable.
2. Select **Side** and switch the inset from **Hip** to **ADS** to compare silhouettes and the sight picture together. Try the controls below. The light slider changes the key light, and **65% scale** reduces both drawing buffers while keeping labels sharp.
3. Choose **Export GLB** to save the current variant. **Reset** restores Field, Reflex, Short and Dune, the camera, lighting and scale.

| Control | Choices | Names in GLB |
| --- | --- | --- |
| Stock | Field, Compact | Field, PDW |
| Sight | Reflex, Open | Reflex, Irons |
| Front profile | Short, Sleeved | Short, Sleeve |
| Finish | Dune, Basalt, Lichen, Frost, Oxide | Cerakote and Trim material colours |

The default export is `Kestrel-C9-Field-Reflex-Short-Dune.glb`. Each file has Body, Grip, Magazine, Fore, Bridge and three selected meshes. Y is up and the front points toward −Z. The export includes material colours, metallic and roughness values. Camera, lights, reticle and scale stay in the workshop.

This is a static exterior prop. Your game supplies poses, animations and behaviour. The editor reads a known, untextured mesh layout. The Blender master contains all 11 meshes with overlapping alternatives. Use the editor export for games.

## Rebuild and test

Run in the repository root with Blender 4.3.2, Python 3.10+, Bash and Bun 1.3.5. Node 24 can substitute for Bun. The generated editor is committed, so run in a clean working copy to compare the result.

```sh
sha256sum -c SHA256SUMS
bash check.sh
git diff --exit-code -- index.html
```

- `art/kestrel.py` defines the new geometry. `check.sh` also builds the original in a separate directory, regenerates SVG proofs and writes the eight Dune samples in `build/check/`. Blender re-imports them and checks mesh names and triangle areas.
- `studio.html` and `app.js` define the UI and exporter. Use `python3 build.py` to repack the HTML with an existing `build/kestrel.glb`. After intentional changes, review the output before updating the manifest with `sha256sum index.html vendor/* > SHA256SUMS`.
- `bun tests/test.mjs` checks 40 configurations, material roles, camera framing and reflex clearance. `bun tests/smoke.mjs` substitutes the renderer to check UI logic.
- To generate the image above, run `blender -b --factory-startup --python-exit-code 1 -P art/render.py` after the checks. The original PNG appears in `build/`.

### Browser checks

With Chrome installed, run these after the build. The browser test captures the same views of both revisions at full and 65% scale, checks a mobile viewport, and compares a Compact / Open / Sleeved / Oxide download from a local project URL with both the offline and command-line exports.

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

[WMF-001A](handoff/001A/) preserves the source kit and matching text edition. Its proof tool executes Python, so use it only with reviewed, trusted code. The new [WMF-002A Tern P4 study](handoff/002A/START.md) uses a JSON-only art return. It is an independent study for the future catalogue. Kestrel is the sole model in the current workshop.

Run `python3 tests/handoff.py` to create the starter ZIP under `build/` and exercise an isolated round trip. Use [the prompt](handoff/002A/PROMPT.txt) with this ZIP. For returned artwork, inspect the JSON and report, use the repository's own scripts, and keep untrusted files outside the code tree. Run `blender -b --factory-startup --python-exit-code 1 -P art/tern.py -- /path/to/candidate.json` to generate and re-import four trial GLBs under `build/tern/`. Omit the final two arguments to test the starter.

Original artwork and code © QSOL-IMC, Apache-2.0. The geometry workflow builds on [PhaseOne](https://github.com/QSOLKCB/PhaseOne). [Three.js r169](vendor/three.module.min.js) retains its [MIT licence](vendor/three-LICENSE.txt).
