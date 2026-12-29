// Run on the shipped module and on the independent bpy rebuild.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {load} from './load.mjs';
import {readAsset,maxBytes} from '../examples/src/asset.js';
import {lens,pose} from '../examples/src/pose.js';
import {session} from '../examples/src/session.js';
import {applyViewCamera} from '../presentation.js';

const read=f=>fs.readFileSync(f,'utf8'),rebuilt=process.argv[2];
const html=read(rebuilt??'index.html');
const app=await load(html.split('<script type="module">')[1].split('// UI')[0]+`
export {T,catalogue,choose,state,applyDesign,pack,selectDetail,defaultView,viewRig,viewFrame,
  root,seekMotion,player,levels,originals,liveries};
`);
const {profiles,samples}=JSON.parse(read('examples/samples.js').split('const wmfSamples=')[1].trim().slice(0,-1));
const out=rebuilt?'build/rebuilt-clients':'build/integration';
fs.mkdirSync(out+'/rail',{recursive:true});
const buffer=key=>Uint8Array.from(Buffer.from(samples[key].glb,'base64'));
const parse=bytes=>readAsset(bytes,profiles);
const identity=new app.T.Matrix4().elements;
let peak=0,cases=0,cameras=0;
function compare(a,b){
  const error=Math.max(...a.map((x,k)=>Math.abs(x-b[k])));
  assert.ok(error<2e-5,'matrix difference '+error);
  peak=Math.max(peak,error);
}
function camera(rig,aspect,travel){
  const cam=applyViewCamera(new app.T.PerspectiveCamera(),rig,aspect,travel);
  return new app.T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).elements;
}
const references={};
for(const orig of app.originals()){
  const family=orig.design.family,spec=app.catalogue[family];
  app.choose(family);
  const all=Object.entries(spec.choices).reduce((rows,[slot,choices])=>
    rows.flatMap(p=>Object.keys(choices).map(k=>({...p,[slot]:k}))),[{}]);
  for(const parts of all){
    Object.assign(app.state,parts);
    const rig=app.viewRig(app.viewFrame(),app.defaultView());
    for(const level of app.levels){
      app.selectDetail(level);
      const finishes=level==='Close'?[...Object.keys(spec.finishes),...app.liveries.keys()]:['Porcelain'];
      if(level!=='Close')finishes[0]=orig.design.finish;
      for(const finish of finishes){
        app.state.swatches=finish;
        const asset=parse(app.pack());
        assert.equal(asset.id,orig.id);
        assert.equal(asset.detail,level);
        assert.deepEqual(asset.rig,rig);
        assert.deepEqual(asset.order.map(n=>n.name).sort(),[...spec.base,...Object.values(parts)].sort());
        assert.equal(asset.pngs.length,Number(app.liveries.has(finish)));
        cases++;
      }
      for(const aspect of [16/9,43/18,390/844])for(const travel of [0,.17,.5,.83,1]){
        compare(lens({aspect,travel,rig}).vp,camera(rig,aspect,travel));cameras++;
      }
    }
  }
  app.applyDesign(orig.design,true);app.selectDetail('Close');
  fs.writeFileSync(out+'/'+family+'.glb',app.pack());
  // Match RailShooterLab/tools/foundry.py. Its four vehicle mounts take
  // only the body, housing and sight from the complete example GLBs.
  if(family!=='Kestrel'){
    app.selectDetail('Distant');
    if(family==='Tern')app.state.front='Stub';
    if(family==='Swift')Object.assign(app.state,{optic:'Blade',front:'Fin'});
    fs.writeFileSync(out+'/rail/'+family+'.glb',app.pack());
  }
}
assert.equal(cases,680);assert.equal(cameras,1800);
for(const key of Object.keys(samples)){
  const bytes=buffer(key),asset=parse(bytes);
  const design=app.originals().find(o=>o.design.family===key).design;
  if(key==='Kingfisher')Object.assign(design,{finish:'Kintsugi',wear:45});
  app.applyDesign(key==='Tern'?JSON.parse(read('docs/r007/Tern.studio.json')).design:design,true);
  app.selectDetail(asset.detail);
  const packed=app.pack(key==='Tern');
  if(!rebuilt)assert.deepEqual(bytes,packed);
  const poses=[];
  for(const m of pose(asset,null,0))if(!asset.clips.length)compare(m,identity);
  for(const clip of asset.clips)for(const f of [0,.137,.333,.5,.801,1]){
    const seconds=f*clip.duration;
    app.seekMotion(clip.name,seconds);
    app.root.updateMatrixWorld(true);
    const transforms={},world=pose(asset,clip,seconds);
    for(const g of app.root.children.filter(g=>g.visible)){
      transforms[g.name]=g.matrixWorld.toArray();
      compare(world[asset.order.find(n=>n.name===g.name).i],transforms[g.name]);
    }
    poses.push({name:clip.name,seconds,transforms});
  }
  references[key]={poses,cameras:[0,.5,1].map(t=>camera(asset.rig,16/9,t)),triangles:asset.triangles};
}
fs.writeFileSync(out+'/references.json',JSON.stringify(references));
const edit=fn=>{
  const bytes=buffer('Tern'),v=new DataView(bytes.buffer);
  const n=v.getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+n)));
  fn(doc,bytes,28+n);
  const json=JSON.stringify(doc),aligned=(Buffer.byteLength(json)+3)&~3;
  const result=Buffer.alloc(bytes.length+aligned-n,32);
  result.set(bytes.subarray(0,20));result.writeUInt32LE(result.length,8);result.writeUInt32LE(aligned,12);
  result.write(json,20);result.set(bytes.subarray(20+n),20+aligned);
  return result;
};
for(const defect of [
  d=>d.buffers[0].uri='missing.bin',d=>d.images[0].uri='remote.png',d=>d.scenes[0].nodes.push(0),
  d=>d.nodes.at(-1).children.push(5),d=>d.nodes[0].translation[1]+=.1,d=>d.asset.generator='unknown',
  d=>d.accessors[0].count=1e9,d=>d.bufferViews[0].byteOffset=-1,d=>d.materials[0].alphaMode='BLEND',
  d=>d.materials[0].pbrMetallicRoughness.roughnessFactor=-1,d=>d.animations[0].channels[1].target.node=42,
  d=>d.animations[0].samplers[0].interpolation='STEP',
  d=>d.animations[1].name=d.animations[0].name,
  d=>d.meshes[2].primitives=[],
  (d,b,start)=>{const i=d.meshes[0].primitives[0].attributes.NORMAL;
    b.fill(0,start+d.bufferViews[d.accessors[i].bufferView].byteOffset,start+d.bufferViews[d.accessors[i].bufferView].byteOffset+12);},
  (d,b,start)=>b[start+16]=255,
  (d,b,start)=>new DataView(b.buffer).setFloat32(start+d.bufferViews[d.accessors[0].bufferView].byteOffset,NaN,true),
  (d,b,start)=>{const i=d.meshes[0].primitives[0].indices;
    new DataView(b.buffer).setUint16(start+d.bufferViews[d.accessors[i].bufferView].byteOffset,65535,true);}
])assert.throws(()=>parse(edit(defect)));
assert.throws(()=>parse(new Uint8Array(maxBytes+1)));
assert.throws(()=>parse(buffer('Kestrel').slice(1)));

let live=0,fail=false;
const api=session({prepare(){if(fail)throw Error('Upload failed');live++;return {dispose(){live--;}};},dispose(){}},profiles);
const good=buffer('Kestrel');
let resolve;
const pending=api.open(new Promise(done=>resolve=done));
assert.equal(await api.open(good),true);
resolve(good);assert.equal(await pending,false);
assert.equal(live,1);
await assert.rejects(api.open(good.slice(5)));
fail=true;await assert.rejects(api.open(good),/Upload failed/);
assert.equal(api.asset.id,'Kestrel-C9');
api.dispose();api.dispose();
assert.equal(live,0);
console.log(cases,'static imports,',cameras,'view matrices, 120 animated part matrices, peak delta',peak);
