#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p build/original build/proof
runtime=${JS_RUNTIME:-bun}
if ! command -v "$runtime" >/dev/null; then runtime=node; fi
blend() { blender -b -t 4 --factory-startup --python-exit-code 1 -P "$@"; }
(cd handoff/001A && sha256sum -c SHA256SUMS)
cp handoff/001A/kestrel.py build/original/
blend art/tern.py > build/tern.log
blend art/tern.py -- --swift > build/swift.log
blend art/tern.py -- --heron > build/heron.log
blend art/tern.py -- --osprey > build/osprey.log
blend art/tern.py -- --puffin > build/puffin.log
blend art/tern.py -- --kingfisher > build/kingfisher.log
blend art/tern.py -- --ibis > build/ibis.log
blend art/tern.py -- --peregrine > build/peregrine.log
blend build/original/kestrel.py > build/original.log
python3 build.py --baseline
blend art/kestrel.py > build/art.log
python3 build.py
(cd build/proof && python3 ../../handoff/001A/proof.py ../../art/kestrel.py)
"$runtime" tests/test.mjs
"$runtime" tests/smoke.mjs
"$runtime" tests/geometry.mjs
"$runtime" tests/animation.mjs
"$runtime" tests/workshop.mjs
"$runtime" tests/texture.mjs
"$runtime" tests/lighting.mjs
"$runtime" tests/optimiser.mjs
"$runtime" tests/presentation.mjs
"$runtime" tests/package.mjs
"$runtime" tests/arsenal.mjs
"$runtime" examples/build.mjs
"$runtime" tests/integration.mjs
"$runtime" tests/workbench.mjs
"$runtime" tests/qualification.mjs
if command -v bun >/dev/null; then
    python3 qualification/candidate.py --check
    python3 qualification/test_candidate.py
fi
"$runtime" tests/workbench.mjs --build
blend tests/workbench_blender.py | grep "Workbench import"
(cd examples && sha256sum -c SHA256SUMS)
python3 tests/arsenal.py
(cd build/exchange && sha256sum -c ../../docs/r008/ZIP-SHA256SUMS)
blend tests/package_blender.py | grep "Package audit"
blend tests/arsenal_blender.py | grep "Arsenal import"
blend tests/optimiser.py | grep "LOD import"
blend tests/texture.py | grep "Texture audit"
blend tests/interchange.py -- --presets | grep Verified
blend tests/animation.py | grep "Motion audit"
blend art/verify.py | grep Audit
sha256sum -c SHA256SUMS
