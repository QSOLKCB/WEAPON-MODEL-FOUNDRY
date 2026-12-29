# Agent Workbench SDK

[Foundry](../README.md) · [Request schema](request.schema.json) · [Batch fixture](requests/batch.json) · [Blender fixture](requests/build.json) · [Verification](../docs/WMF-R011.md)

Use a trusted source checkout and Bun. The CLI and SDK work offline without installing a package, launching a browser, opening a socket or setting up a project. Only the `build` command needs Blender. The other commands use the workshop distributed in this checkout.

## First run

From the repository root, ask what this build can generate. Use a **new directory** for each export.

```sh
echo '{"format":"wmf-workbench/1","command":"catalogue"}' | bun workbench/cli.mjs
bun workbench/cli.mjs workbench/requests/batch.json --out build/my-review
```

Open `build/my-review/index.html`. Click the image for a full-size preview. Download a GLB to try in the [clients](../README.md#try-the-integration-clients), or open its preset in the [workshop](../index.html) and select the same level to continue editing. Verify the hashes from inside the output directory.

```sh
(cd build/my-review && sha256sum -c SHA256SUMS)
echo '{"format":"wmf-workbench/1","command":"inspect"}' | bun workbench/cli.mjs --asset build/my-review/assets/02-drift/World-Animated.glb
bun workbench/cli.mjs workbench/requests/build.json --out build/my-masters
```

## Wire contract

Use `bun workbench/cli.mjs [request.json | -] [--asset file.glb] [--out NEW_DIR] [--bpy]`. An omitted request path or `-` reads one UTF-8 JSON document from stdin. Paths are relative to the caller's working directory. Path arguments stay outside the JSON. Protect the checkout, executable search path and destination parent as trusted inputs.

Every request requires `"format":"wmf-workbench/1"` and a case-sensitive `command`. The [schema](request.schema.json) describes the structure. The runtime checks catalogue membership, combinations, size, strokes and clip edits. Duplicate JSON keys, unknown fields and incompatible values fail. The request limit is 256 KiB.

| Command | Additional JSON fields | Result on success |
| --- | --- | --- |
| `catalogue` | None | `catalogue` with counts, families, compatible IDs, finishes, badges, credits, default presets, levels, clip names and texture options |
| `validate` | `items` | Normalised `items` with full presets, levels and animation flags. No generation or output files |
| `generate` | `item` | One design, its levels and proofs in a new `--out` folder |
| `batch` | `items` | One review folder for the whole selection in request order |
| `build` | `items` | Rebuild each distinct family once in background Blender, include editable masters, then generate the selection with those fresh masters |
| `inspect` | None | `asset` measurements for one configured Foundry GLB supplied via `--asset` |

Pass one to 32 items. Test the same array with `validate` before starting a long build. Validation checks recipes. Output limits, Blender and geometry checks run during generation.

```json
{
  "format": "wmf-workbench/1",
  "command": "generate",
  "item": {
    "id": "harbour",
    "family": "Kestrel",
    "parts": {"stock": "PDW", "badge": "Vector"},
    "levels": ["Close", "Distant"],
    "finish": "Kintsugi",
    "accent": "Glacier",
    "wear": 24,
    "seed": 905,
    "texture": {"pattern": "Slipstream", "material": "Satin", "grain": 18}
  }
}
```

- Give each item a unique `id` of 1–32 lowercase ASCII letters, digits or hyphens, beginning with a letter. Output folders include a two-digit position and the ID.
- Choose exactly one source. Supply a `family` and optional overrides as above, or supply a complete `preset` object from a workshop v1 or v2 file. A preset preserves edited Tern motion keys. Read the object into the request instead of sending a filename. Studio shots, packages and collections have separate formats.
- Unspecified parts and finish use that family's original. Kestrel accepts a badge. Defaults are Factory accent, wear 0 and seed 41. Wear is an integer percentage, and seeds are integers from 0 to 65535. Omit `texture` to keep the underlying finish. Providing an object, even an empty one, activates procedural paint. It starts with `catalogue.texture.defaults` and inherits the item seed unless given its own. Use exported presets for [paint strokes](../docs/WMF-R004.md).
- `levels` defaults to `["Close"]`. Pick distinct values from Close, World and Distant. Every level has a static file. Set `animated` to true on Tern to add an animated file with all four clips per level. The current preset format stores design and key edits. Choose detail and animation again when reusing a preset.

## Bun SDK

Import from the checkout. No CLI subprocess or output directory is required to consume the results in memory.

```js
import {run} from './workbench/sdk.mjs';

const command = (command, fields = {}) =>
  JSON.stringify({format: 'wmf-workbench/1', command, ...fields});
const preset = await Bun.file('docs/r004/Tern.wmf.json').json();
const item = {id: 'tern', preset, animated: true, levels: ['World']};
const {result, files} = run(command('generate', {item}));
const model = result.items[0].levels[0].models[1];
const reopened = run(command('inspect'), {asset: files.get(model.path)});
console.log(reopened.result.asset.sha256 === model.sha256);
```

`run(text, options)` is synchronous. Pass the original JSON string to retain duplicate-field checks. The API returns a detached JSON-compatible `result` and a `Map<string, Uint8Array>` named `files`. Read-only commands return an empty map. The optional `output` boolean asserts that the command should or should not create files. The optional `bpy: true` selects the same Python environment as CLI `--bpy`. A failed command throws `WorkbenchError` with `code` and `message`. A failed module import such as a missing workshop rejects the import itself.

## Reading a result

The CLI writes one JSON object to stdout. Success exits 0 with `format: "wmf-workbench-result/1"`, `ok: true`, `command`, `workshopSHA256` and the command-specific fields above. On error it exits 1 with the same format, `ok: false` and `error: {code, message}`. Branch on the code. Messages are diagnostic text and may include item positions or local paths.

| Error | Meaning |
| --- | --- |
| USAGE | Incorrect flags or output mode |
| INPUT | Missing or unexpected asset bytes, invalid file type or input size |
| REQUEST | Invalid JSON, unsupported version or invalid item |
| ASSET | Unreadable or incompatible configured GLB |
| BLENDER | Background build, source check or master packaging failed |
| EXPORT | Generation, inspection or output budget failed |
| IO | File, encoding or CLI setup error, including an existing destination |

Export results are also saved as `manifest.json`. The 64 MiB limit covers all output bytes, including previews, masters, the offline sheet, licence and checksums. All files are prepared before the CLI creates the destination. It refuses an existing directory, including an empty one. `SHA256SUMS` is written last and covers the other files. Check it before consuming a folder after an interruption. Checksums detect drift and transfer errors. They do not authenticate authorship.

- `items[]` records the canonical preset, preset file, artwork credit and master SHA-256. Each `levels[]` entry has a rest preview and one or two `models[]`. File records use relative `path`, `bytes` and lowercase hex `sha256`.
- Each configured model contains the same measurements as `inspect`, plus its path. Counts cover indexed vertices, triangles, primitives and named mesh parts. Bounds are rest-space metres in right-handed +Y up, −Z forward coordinates. Materials report linear factors and zero-based map indices when present. Image records distinguish sRGB base colour from linear roughness and metalness. Clip durations are seconds.
- `geometrySHA256` uses oriented triangle positions grouped by part and material. It ignores triangle ordering, vertex splits, normals, UVs, paint and keyframes. Use the whole-file SHA-256 to compare exact bytes. The inspector reads the [bounded configured GLB subset](../docs/WMF-R010.md#asset-contract) up to 4 MiB and checks the Foundry PNG encoding. Raw Blender masters, re-exported third-party assets and general glTF extensions are outside this profile.
- [Qualification fixtures](../tests/qualification.mjs) exercise position and time bounds, attribute normalisation, rigid pivots, sidedness, sampler state and UV bindings. A structurally readable file can still fail with `ASSET` when these declarations differ from the configured export profile.

## Rebuilding from source

Use Blender 4.3.2 on PATH for the recorded baseline. `--bpy` uses a `python` executable with the [CI dependencies](../requirements-ci.txt) instead. Blender runs in a temporary directory with a 180-second timeout. It executes the reviewed scripts in the checkout. No user scripts, paths or commands are taken from the JSON. The builder checks the credited art file against the installed workshop. Rebuild the workshop first after intentional art edits.

`blender.sources` records hashes of the copied generator inputs. `blender.masters[]` lists each GLB, editable Blender file and installed reference hash. These files contain alternate parts together. Use the configured GLBs under `assets/` for a single assembled design. The [source notes](../art/README.md#agent-workbench-masters) explain which edits live in the preset, master and source files. Keep the review folder with its licence when sharing.
