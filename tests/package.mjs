// Exercise the actual standalone module, including its ZIP envelope.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {load} from './load.mjs';
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
const app=await load(html.split('<script type="module">')[1].split('// UI')[0]+`
export {choose,catalogue,applyDesign,design,root,player,materials,seekMotion,selectDetail,detail,distance,
  pack,setModel,exchangeSnapshot,packageProject,readPackage,exchangePaths,readArchive,writeArchive,projectJSON,sha256};
export function setView(v){
  applyDesign(v.design,true);
  selectDetail(v.detail,v.distance);
  state.modes=v.view.mode;
  presentation=v.presentation;eco=v.eco;
  if(v.pose)seekMotion(v.pose.clip,v.pose.time);
}
export function failPack(){
  const saved=pack;
  pack=()=>{throw Error('Failed export')};
  try{exchangeSnapshot({all:true});}finally{pack=saved;}
}
export function paintCalls(){
  const saved=coatPNG,calls=[];
  coatPNG=k=>{calls.push(k);return saved(k);};
  try{exchangeSnapshot({all:true,animated:true});return calls;}finally{coatPNG=saved;}
}
`);
const {choose,exchangeSnapshot,packageProject,readPackage,design,pack,selectDetail}=app;
const folder=process.argv[2]?'build/rebuilt-exchange':'build/exchange';
fs.mkdirSync(folder,{recursive:true});
const binary=async blob=>new Uint8Array(await blob.arrayBuffer());
const hash=b=>app.sha256(b);
const hashes=Object.fromEntries(fs.readFileSync('docs/r006/GLB-SHA256SUMS','utf8').trim().split('\n')
  .map(s=>s.split('  ').reverse()));
const refs={};
function poses(){
  // Workshop matrices, sampled before export. Include interpolated frames.
  return Object.fromEntries(Object.entries(app.player.clips).map(([clip,c])=>[clip,
    [0,.153,.37,.5,.79,1].map(t=>{
      app.seekMotion(clip,t*c.duration);
      app.root.updateMatrixWorld(true);
      return {seconds:app.player.time,parts:Object.fromEntries(app.root.children.filter(g=>g.visible)
        .map(g=>[g.name,g.matrixWorld.toArray()]))};
    })]));
}
let count=0,matched=0;
async function exercise(label,shot=false){
  const original=design(),level=app.detail,range=app.distance;
  const animated=Boolean(app.player);
  app.setModel();
  const reference=animated?poses():null;
  if(animated)app.seekMotion('Inspect',1.25);
  const before=pack(animated);
  const options={all:true,animated,shot};
  const snapshot=exchangeSnapshot(options);
  if(process.env.WMF_BENCH&&['Kestrel','Vector','Isobar'].includes(label)){
    const times=[];
    for(let i=0;i<28;i++){
      const start=performance.now();
      await packageProject(exchangeSnapshot(options));
      if(i>=3)times.push(performance.now()-start);
    }
    times.sort((a,b)=>a-b);
    console.log(label,'pack ms p50/p95/max',...[12,23,24].map(i=>times[i].toFixed(2)));
  }
  assert.equal(app.detail,level);
  assert.equal(app.distance,range);
  assert.deepEqual(before,pack(animated));
  if(animated)assert.equal(app.player.time,1.25);
  const zip=await packageProject(snapshot);
  const bytes=await binary(zip);
  assert.equal(await hash(bytes),await hash(await binary(await packageProject(exchangeSnapshot(options)))));
  const result=await readPackage(zip);
  assert.deepEqual(result.source,shot?snapshot.wmf.source:original);
  assert.equal(result.detail,level);
  assert.equal(Boolean(snapshot.wmf.camera),shot);
  const files=app.readArchive(bytes,app.exchangePaths).slice(2);
  for(const [i,{asset,level,motion}] of snapshot.models.entries()){
    selectDetail(level);
    const direct=pack(motion);
    assert.deepEqual(files[i],direct);
    // R006 uses shorter labels for the two decorated handoffs. Its hashes
    // pin the published 4.3.2 masters. CI also builds with bpy 4.3.0.
    const legacy=label==='Vector'||(label==='Isobar'&&motion);
    const key=legacy&&level!=='Close'?(label==='Vector'?'Vector':'Tern')+'-'+level+'.glb':asset;
    if(!process.argv[2]&&hashes[key]){
      assert.equal(await hash(direct),hashes[key]);
      matched++;
    }
    count++;
  }
  selectDetail(level);
  fs.writeFileSync(folder+'/'+label+'.zip',bytes);
  const maps=[];
  const coat=app.materials.find(m=>m.map);
  if(coat)for(const texture of [coat.map,coat.roughnessMap].filter(Boolean)){
    const {width,height,data}=texture.image;
    maps.push({role:coat.name,width,height,rgba:await hash(data)});
  }
  refs[label]={sha256:await hash(bytes),poses:reference,maps};
  console.log(label,files.length,'GLBs',zip.size,'bytes');
}
for(const family of Object.keys(app.catalogue)){
  choose(family);
  await exercise(family);
}
choose('Kestrel');
assert.throws(()=>exchangeSnapshot({animated:true}),/Only Tern/);
app.applyDesign({...design(),wear:80,seed:501,finish:'Kintsugi'});
selectDetail('Distant',8);
await exercise('Kintsugi');
for(const id of ['Vector','Tern']){
  app.setView(JSON.parse(fs.readFileSync('docs/r007/'+id+'.studio.json','utf8')));
  await exercise(id==='Tern'?'Isobar':id,true);
}
fs.writeFileSync(folder+'/reference.json',JSON.stringify(refs));
assert.equal(count,42);
if(!process.argv[2])assert.equal(matched,31);
const last=pack(true);
assert.deepEqual(app.paintCalls(),['Colour','Packed']);
assert.throws(app.failPack,/Failed export/);
assert.equal(app.detail,'World');
assert.deepEqual(last,pack(true));
const one=exchangeSnapshot();
assert.equal(one.models.length,1);
const pending=packageProject(one);
choose('Ibis');
const zip=await pending,bytes=await binary(zip);
assert.equal((await readPackage(zip)).source.family,'Tern');
assert.equal(design().family,'Ibis');
const active=design();
for(const index of [0,6,8,12,14,18,22,30,56,bytes.length-25,bytes.length-12,bytes.length-1]){
  const corrupt=bytes.slice();corrupt[index]^=1;
  await assert.rejects(readPackage(new Blob([corrupt])),/unsupported ZIP/);
}
await assert.rejects(readPackage(zip.slice(0,-1)),/unsupported ZIP/);
await assert.rejects(readPackage({size:100000000}),/too large/);
// Valid ZIP CRC with invalid inner payload, including a rehashed bad preset.
const parse=bytes=>JSON.parse(new TextDecoder().decode(bytes));
async function mutate(change){
  const [m,p,data]=app.readArchive(bytes.slice(),app.exchangePaths);
  const manifest=parse(m),project=parse(p);
  const rehash=change(manifest,project,data);
  const settings=app.projectJSON(project);
  if(rehash)manifest.projectSHA256=await hash(settings);
  return readPackage(app.writeArchive([app.projectJSON(manifest),settings,data].map((b,i)=>[app.exchangePaths[i][0],b])));
}
await assert.rejects(mutate(m=>{m.models[0].path='../a.glb';}),/integrity/);
await assert.rejects(mutate((m,p,d)=>{d[10]^=1;}),/integrity/);
await assert.rejects(mutate((m,p)=>{p.wmf.detail='Close';}),/checksum/);
await assert.rejects(mutate((m,p)=>{p.wmf.source.parts.front='Field';return true;}),/incompatible/);
await assert.rejects(mutate((m,p)=>{delete p.wmf;return true;}),/editable source/);
assert.deepEqual(design(),active);
console.log('Exchange passed',count,'GLBs and corruption, isolation and recovery checks');
