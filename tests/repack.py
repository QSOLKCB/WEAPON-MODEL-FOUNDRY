"""Check the shipped template, application and vendor against the embedded GLB."""
from pathlib import Path
import sys,base64
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
from build import assemble,build

target=root/'index.html'
data=target.read_text().split("Uint8Array.from(atob('",1)[1].split("')",1)[0]
master=build/'published.glb'
master.write_bytes(base64.b64decode(data,validate=True))
assemble(master,build/'repacked.html')
assert target.read_bytes()==(build/'repacked.html').read_bytes()
print('Published file matches template, editor and dependency')
