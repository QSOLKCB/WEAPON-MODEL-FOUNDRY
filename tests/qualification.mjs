// Keep source defects out of the approved artwork. Rebuild only the JSON
// chunk of disposable exports, preserving all binary offsets and payloads.
import assert from 'node:assert/strict';
import {run} from '../workbench/sdk.mjs';

const request=JSON.stringify({format:'wmf-workbench/1',command:'generate',
  item:{id:'test',family:'Tern',animated:true,texture:{pattern:'Isobar'},wear:34}});
const {result,files}=run(request);
const raw=files.get(result.items[0].levels[0].models[1].path);
const view=new DataView(raw.buffer),n=view.getUint32(12,true);
const original=JSON.parse(new TextDecoder().decode(raw.subarray(20,20+n)));
const inspect=asset=>run('{"format":"wmf-workbench/1","command":"inspect"}',{asset}).result.asset;
function fixture(edit){
  const doc=structuredClone(original);
  edit(doc);
  const text=JSON.stringify(doc);
  const length=(Buffer.byteLength(text)+3)&~3;
  const out=Buffer.alloc(raw.length+length-n,32);
  out.set(raw.subarray(0,20));
  out.writeUInt32LE(out.length,8);
  out.writeUInt32LE(length,12);
  out.write(text,20);
  out.set(raw.subarray(20+n),20+length);
  return out;
}
const coat=d=>d.materials.find(m=>m.name==='coat').pbrMetallicRoughness;
const flaws={
  'stale bounds':d=>d.accessors[0].min[2]=-1,
  'normalised positions':d=>d.accessors[0].normalized=true,
  'wrong texture coordinates':d=>coat(d).baseColorTexture.texCoord=1,
  'missing image sampler':d=>d.textures[0].sampler=7,
  'wrapping instead of clamping':d=>d.samplers[0].wrapS=10497,
  'two-sided coat':d=>d.materials.find(m=>m.name==='coat').doubleSided=true,
  'missing primitive role':d=>d.meshes[0].primitives.pop(),
  'unadvertised skin':d=>d.nodes[0].skin=1,
  'off-axis pivot':d=>{
    // Moving the wrist and counter-translating its children preserves
    // the rest bounds but breaks playback as soon as a key takes over.
    const wrist=d.nodes.find(n=>n.name==='Tern_Wrist');
    wrist.translation[0]+=.1;
    for(const i of wrist.children)d.nodes[i].translation[0]-=.1;
  },
  'wrong clip bounds':d=>d.accessors[d.animations[0].samplers[0].input].max=[80],
  'missing image':d=>d.images.pop(),
  'duplicate child':d=>d.nodes.at(-1).children.push(d.nodes.at(-1).children[0])
};
assert.deepEqual(inspect(fixture(()=>{})),inspect(raw));
const missed=[];
for(const [what,edit] of Object.entries(flaws)){
  const data=fixture(edit);
  try{inspect(data);missed.push(what);}
  catch(error){assert.equal(error.code,'ASSET');}
}
assert.deepEqual(missed,[]);
console.log(Object.keys(flaws).length,'isolated GLB defects rejected');
