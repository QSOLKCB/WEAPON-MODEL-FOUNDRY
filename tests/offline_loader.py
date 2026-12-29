"""Embed an optional, matching Three loader in a disposable test page."""
import base64
import json
from pathlib import Path


def with_loader(html, lab):
    vendor = lab/'site/vendor/three'
    assert (vendor/'three.module.min.js').read_bytes() == Path('vendor/three.module.min.js').read_bytes()
    def module(path):
        return 'data:text/javascript;base64,'+base64.b64encode((vendor/path).read_bytes()).decode()
    imports = {'three': module('three.module.min.js'), 'utils': module('utils/BufferGeometryUtils.js')}
    # Relative imports in a data URL cannot resolve against the document.
    loader = (vendor/'loaders/GLTFLoader.js').read_text().replace('../utils/BufferGeometryUtils.js','utils')
    imports['loader'] = 'data:text/javascript;base64,' + base64.b64encode(loader.encode()).decode()
    html = html.replace('</head>', '<script type="importmap">'+json.dumps(dict(imports=imports))+'</script></head>')
    return html
