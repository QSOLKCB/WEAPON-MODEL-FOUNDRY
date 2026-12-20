# Weapon Model Foundry

**An offline 3D workshop for original first-person game props.**

Choose a silhouette, check the view down the sights and export the model as a binary glTF file (`.glb`). Blender Python generates the geometry. A self-contained Three.js editor lets artists compare variants in the browser without installing Blender or running a server.

**QSOL-IMC** · **WMF-001 prototype** · [Roadmap](ROADMAP.md) · [Apache-2.0](LICENSE)

## Meet the Kestrel C9

The first model is a fictional compact carbine. Its eight silhouettes share the same body, grip, magazine, fore-end and bridge. Each silhouette supports five finishes, giving **40 configurations**.

| Control | Choices |
| --- | --- |
| Stock | Field, Compact |
| Sight | Reflex, Open |
| Front profile | Short, Sleeved |
| Finish | Dune, Basalt, Lichen, Frost, Oxide |

Try **Field / Reflex / Short / Dune** first. Switch the main camera to **Side** and the inset to **ADS** (aim down sights). Change the stock, then the sight. You can judge the outline and the player's view at the same time.

## Open the workshop

WMF-001 is currently distributed as a standalone HTML file and a separate Studio Kit. These instructions use those prototype files. Publishing the kit and a browser demo from this repository is [planned](ROADMAP.md).

1. Open `WMF-001-Weapon-Model-Foundry.html` in a browser with WebGL 2 enabled. If you have `WMF-001-Studio-Kit.zip`, extract it first and open the HTML inside.
2. Drag in **Orbit** to rotate the model. Scroll to zoom or choose **Spin** for a turntable view.
3. Compare **Hip** and **ADS**. Move **Studio light** to check edge highlights. Toggle **65% scale** to preview a lower rendering resolution while keeping the interface sharp.
4. Select **Export GLB** to download the current configuration. **Reset** restores the default design and camera.

The HTML embeds the model and Three.js. Once downloaded, it works locally without an account, CDN or network connection.

## Use the export in a game

The default download is `Kestrel-C9-Field-Reflex-Short-Dune.glb`. Import it into Blender or a glTF 2.0 viewer to check the result. The Studio Kit also includes all eight Dune variants in `check/`.

| Export property | WMF-001 behaviour |
| --- | --- |
| Orientation | Y up, front toward −Z |
| Meshes | Five shared meshes and one choice from each of three part groups |
| Materials | Selected colours, roughness and metallic values stored in the GLB |
| Geometry | 23,652–28,304 triangles per variant, with 27,600 in the default configuration |
| Preview only | Camera, lights, reticle and render scale stay in the editor |

**Use the exported GLB for your game.** The working file `kestrel.glb` holds all 11 source meshes, including overlapping alternatives. In filenames and mesh names, Compact maps to `PDW`, Open to `Irons` and Sleeved to `Sleeve`.

The prototype exports static, untextured geometry. Your game supplies the hand poses, animations and gameplay behaviour. The editor currently understands the bundled asset layout and cannot import arbitrary GLBs.

## Rebuild from the Studio Kit

The following commands run from the extracted kit directory. The tested setup used Blender 4.3.2, Python 3.12, Bash and Node.js 24. Node runs the test scripts only. The kit includes Three.js r169 and uses the Python standard library.

Verify the original files before rebuilding. The build overwrites generated assets and logs, so work in a copy if you need to preserve them.

```sh
sha256sum -c SHA256SUMS
python3 proof.py
bash check.sh
cat smoke.log
```

| Task | Files and results |
| --- | --- |
| Edit geometry | `kestrel.py` defines the parts and materials. Blender applies bevels and exports the master GLB. |
| Review silhouettes | `proof.py` generates four flat SVG views before bevels. It runs without Blender. |
| Edit the workshop | `studio.html` and `app.js` define the interface, preview and exporter. Run `python3 build.py` to repack the HTML using the existing master GLB. |
| Inspect a camera render | Run `blender -b --factory-startup --python-exit-code 1 -P render.py` after the checks to render the default Dune sample. |

### What the checks cover

The WMF-001 baseline passed all 40 configuration checks. Blender re-imported all eight Dune variants with eight meshes each and zero collapsed triangles. The JavaScript checks also test camera framing and a clear centre ray through the reflex sight.

The UI smoke test substitutes the browser and renderer. **Live WebGL verification is still pending.** To verify a build, open it with networking disabled, inspect both first-person views at full and 65% scale, export a non-default finish and compare the result in Blender. Record the browser, GPU, configuration and build checksum with any report.

## Contribute artwork

For an isolated art pass, use the compact WMF-001A handoff kit. Its `START.md` explains how to edit a copy of the source, regenerate previews and return a ZIP under 1 MB. Review incoming Python before running it. The preview script executes geometry code from the supplied file.

Contribute original fictional game art and document any third-party sources or licences. The project focuses on exterior visuals, animation and game integration.

## Credits and licence

QSOL-IMC developed the geometry workflow from [PhaseOne](https://github.com/QSOLKCB/PhaseOne). Original Foundry code and artwork use the [Apache License 2.0](LICENSE). The bundled Three.js library retains its MIT licence in the Studio Kit's `three-LICENSE.txt`.
