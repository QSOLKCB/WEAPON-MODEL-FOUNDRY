"""Check the shipped template, application and vendor against the embedded GLB."""
from pathlib import Path
import sys,base64,re
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
from build import assemble,build

target=root/'index.html'
def extract(name):
    key=name+r":Uint8Array\.from\(atob\('([^']+)'"
    data,=re.findall(key,target.read_text())
    path=build/('published-'+name.lower()+'.glb')
    path.write_bytes(base64.b64decode(data,validate=True))
    return path

assemble(extract('Kestrel'),build/'repacked.html',extract('Tern'),extract('Swift'),extract('Heron'),extract('Osprey'),extract('Puffin'),extract('Kingfisher'),extract('Ibis'),extract('Peregrine'))
assert target.read_bytes()==(build/'repacked.html').read_bytes()
print('Published file matches template, editor and dependency')
