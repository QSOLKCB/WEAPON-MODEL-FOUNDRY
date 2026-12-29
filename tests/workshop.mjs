// Exercise the exact preset implementation embedded in the standalone workshop.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {load} from './load.mjs';

const source=fs.readFileSync(process.argv[2]||'index.html','utf8').split('<script type="module">')[1].split('// UI')[0];
const app=await load(source+`export {catalogue,liveries,accents,design,applyDesign,readPreset,designHistory,
  pack,choose,setModel,root,player,seekMotion,pinDesign,T,motionSource,filename};`);
const {catalogue,liveries,accents,design,applyDesign,readPreset,choose,pack,T}=app;
const out=process.argv[2]?'build/rebuilt-presets':'build/presets';
fs.mkdirSync(out,{recursive:true});
const read=object=>readPreset(JSON.stringify(object));
function parse(bytes){
  const length=new DataView(bytes.buffer).getUint32(12,true);
  return JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+length)));
}

let cases=0,max=0;
for(const [family,spec] of Object.entries(catalogue)){
  const slots={...spec.choices};
  if(spec.badges)slots.badge={None:0,Vector:1,Horizon:2};
  const parts=Object.entries(slots).reduce((all,[k,map])=>
    all.flatMap(row=>Object.keys(map).map(id=>({...row,[k]:id}))),[{}]);
  choose(family);
  const base=design();
  for(const part of parts)for(const finish of [...Object.keys(spec.finishes),...liveries.keys()]){
    const accent=Object.keys(accents)[cases%5];
    const value={...base,parts:part,finish,accent,wear:cases%2?75:0,seed:(cases*1973)%65536};
    applyDesign(value);
    const snapshot=design(),bytes=pack(),j=parse(bytes);
    assert.deepEqual(snapshot,value);
    const names=[...spec.base,...Object.values(part).filter(id=>id!=='None')];
    assert.deepEqual(j.nodes.map(n=>n.name).sort(),names.sort());
    const material=j.materials.find(m=>m.name.toLowerCase()==='signal');
    if(accent!=='Factory'){
      const colour=new T.Color(...material.pbrMetallicRoughness.baseColorFactor);
      assert.equal('#'+colour.getHexString(),accents[accent]);
    }
    max=Math.max(max,app.setModel());
    choose(family==='Kestrel'?'Puffin':'Kestrel');
    applyDesign(read(snapshot),true);
    assert.deepEqual(design(),snapshot);
    assert.deepEqual(pack(),bytes);
    cases++;
  }
}
assert.equal(cases,840);
assert(max<=23000);
console.log(cases,'part and finish round trips with varying accents and wear, peak triangles',max);

choose('Tern');
const original=pack(true),tern=design();
const keys=Object.fromEntries(Object.entries(app.motionSource.clips).map(([k,rows])=>[k,rows.map(r=>r.slice(4))]));
keys.Inspect[3][2]=12;
keys.Equip[0][1]=-5;
const edited={...tern,accent:'Flare',motion:keys};
applyDesign(read(edited));
assert.deepEqual(design(),edited);
const animated=pack(true);
assert.notDeepEqual(original,animated);
app.seekMotion('Inspect',1.6,true);
const old=app.root;
for(const value of [null,[],{},false,0,'Tern',
  ...['format','version','family','finish','parts','wear','accent','seed'].map(k=>{
    const d=structuredClone(tern);delete d[k];return d;
  }),
  ...[0,2,1.5,'1',true].map(version=>({...tern,version})),
  ...['constructor','__proto__','toString','Kestrel',null,[]].flatMap(bad=>[
    {...tern,family:bad},{...tern,finish:bad},{...tern,accent:bad},
    {...tern,parts:{...tern.parts,optic:bad}}]),
  ...[-1,1.4,65536,'3',null,true].flatMap(bad=>[{...tern,wear:bad},{...tern,seed:bad}]),
  {...tern,wear:101},{...tern,finish:'Dune'},{...tern,badge:'Vector'},
  {...tern,parts:{...tern.parts,badge:'None'}},{...tern,parts:{optic:'Halo'}},
  {...tern,parts:{...tern.parts,front:'Sleeve'}},{...tern,motion:{}},
  ...[[0,2,5],[3,0,21],[3,1,null],[3,2,'2'],[3,2,{toString:0}],[3,3,-5.01],[8,3,-7]].map(([i,k,v])=>{
    const d=structuredClone(edited);d.motion.Inspect[i][k]=v;return d;
  })
])assert.throws(()=>read(value),RangeError);
for(const text of ['{',' '.repeat(16385),JSON.stringify(tern).replace('{','{"__proto__":1,'),
  JSON.stringify(tern).replace('"optic"','"op\\u0074ic":"Missing","optic"')]){
  assert.throws(()=>readPreset(text),RangeError);
}
const texture=liveries.get('Kintsugi').map.image;
texture.width=0;
assert.throws(()=>read({...tern,finish:'Kintsugi'}),/texture/);
texture.width=256;
assert.equal(app.root,old);
assert.equal(app.player.playing,true);
assert.equal(app.player.time,1.6);
assert.deepEqual(pack(true),animated);
choose('Kestrel');
assert.throws(()=>read({...design(),motion:keys}),/Only Tern/);
assert.throws(()=>read({...design(),parts:{...design().parts,badge:'Signal'}}),/badge/);
applyDesign(read(edited),true);
assert.deepEqual(pack(true),animated);
assert.equal(app.player.time,0);
assert(!app.player.playing);

const history=app.designHistory(4);
for(let i=0;i<6;i++)history.record({i},String(i));
assert.equal(history.entries.length,4);
assert.equal(history.go(-1),null);
assert.deepEqual(history.go(0),{i:2});
assert.deepEqual(history.go(2),{i:4});
assert(!history.record({i:4},'noop'));
assert.equal(history.entries.length,4);
for(let i=20;i<=81;i++)history.record({i},'wear','slider');
history.end();
assert.deepEqual(history.go(2),{i:4});
assert.deepEqual(history.go(3),{i:81});
assert.deepEqual(history.go(1),{i:3});
history.record({i:100},'branch');
assert.equal(history.go(3),null);
console.log('Version, compatibility, duplicate keys, motion bounds, history and rejection atomicity passed');

choose('Kestrel');
const fixture={...design(),parts:{stock:'PDW',optic:'Irons',front:'Sleeve',badge:'Vector'},
  finish:'Kintsugi',accent:'Glacier',wear:72,seed:905};
for(const badge of ['Vector','Horizon']){
  fixture.parts.badge=badge;
  applyDesign(read(fixture));
  const example=fs.readFileSync('docs/r003/'+badge+'.wmf.json','utf8');
  assert.equal(JSON.stringify(design(),null,2)+'\n',example);
  fs.writeFileSync(out+'/'+badge+'.json',example);
  fs.writeFileSync(out+'/'+badge+'.glb',pack());
}
const before=pack();
for(let i=0;i<30;i++){
  const pin=app.pinDesign();
  let geometries=0,disposed=0;
  const materials=new Set();
  pin.model.traverse(m=>{
    if(!m.isMesh)return;
    geometries++;
    m.geometry.addEventListener('dispose',()=>disposed++);
    materials.add(m.material);
  });
  for(const m of materials)m.addEventListener('dispose',()=>disposed++);
  const colour=pin.model.getObjectByName('Body').children.find(m=>m.geometry.attributes.color).geometry.attributes.color;
  const held=colour.array.slice();
  applyDesign({...fixture,wear:3,seed:i});
  assert.deepEqual(colour.array,held);
  choose('Tern');
  pin.dispose();
  assert.equal(disposed,geometries+materials.size);
  applyDesign(pin.design);
  assert.deepEqual(pack(),before);
}
console.log('Pinned wear buffers, material ownership, family swaps and export isolation passed');
