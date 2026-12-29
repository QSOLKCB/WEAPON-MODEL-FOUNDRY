// Geometric topology, independent of glTF's normal and UV vertex splits.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {load} from './load.mjs';

export function audit(T,g){
  const {position:p,normal:n,uv}=g.attributes,ids=g.index.array;
  assert(p.count<=150000 && ids.length<=3*23000 && ids.length%3===0,'budget');
  const names=[],faces=new Set(),edges=new Map(),triangles=[];
  let flatUV=0;
  const v=i=>new T.Vector3().fromBufferAttribute(p,i);
  const normal=i=>new T.Vector3().fromBufferAttribute(n,i);
  for(let i=0;i<p.count;i++){
    const pos=v(i);
    assert(pos.toArray().every(Number.isFinite),'position');
    assert(Math.abs(normal(i).length()-1)<1e-5,'normal');
    names.push(pos.toArray().join(','));
  }
  for(let i=0;i<ids.length;i+=3){
    const a=ids[i],b=ids[i+1],c=ids[i+2];
    assert(Math.max(a,b,c)<p.count,'index');
    const cross=v(b).sub(v(a)).cross(v(c).sub(v(a)));
    assert(cross.length()>=2e-14,'area');
    const points=[names[a],names[b],names[c]];
    const face=[...points].sort().join('/');
    assert(!faces.has(face),'duplicate');faces.add(face);
    assert([a,b,c].every(j=>cross.dot(normal(j))>0),'winding');
    for(let j=0;j<3;j++){
      const u=points[j],v=points[(j+1)%3],key=u<v?u+'/'+v:v+'/'+u;
      const entry=edges.get(key)??{count:0,balance:0};
      entry.count++;entry.balance+=u<v?1:-1;edges.set(key,entry);
    }
    const first=points.indexOf([...points].sort()[0]);
    triangles.push([...points.slice(first),...points.slice(0,first)].join('/'));
    if(uv){
      const u=j=>uv.getX(j)-uv.getX(a),w=j=>uv.getY(j)-uv.getY(a);
      const det=u(b)*w(c)-u(c)*w(b);
      assert(Number.isFinite(det),'uv');
      if(!det)flatUV++;
    }
  }
  const seams=[...edges.values()].filter(e=>e.count!==2||e.balance!==0).length;
  return {flatUV,seams,digest:createHash('sha256').update(triangles.sort().join(';')).digest('hex')};
}

const source=fs.readFileSync(process.argv[2]||'index.html','utf8').split('<script type="module">')[1].split('// UI')[0];
const app=await load(source+'\nexport {T,catalogue,choose,root,setModel,state,pack,panels,materials,filename,camera,liveries,surface,design,applyDesign,selectDetail,sources};export function treatment(w,s){wear=w;seed=s;}');
const {T,catalogue,choose,state,setModel,pack,panels}=app;
const inventory={};
for(const [family,spec] of Object.entries(catalogue)){
  choose(family);
  const groups={};
  for(const group of app.root.children){
    const roles={};
    for(const mesh of group.children){
      const name=group.name+'/'+mesh.material.name;
      try{
        const g=mesh.geometry,stats=audit(T,g);
        if(stats.seams||stats.flatUV)console.log(family,name,stats.seams,'edges',stats.flatUV,'flat UVs');
        roles[mesh.material.name]={...stats,count:g.index.count/3};
      }catch(e){console.error(family,name);throw e;}
    }
    groups[group.name]=roles;
  }
  inventory[family]=groups;
}
fs.writeFileSync('build/geometry.json',JSON.stringify(inventory,null,2)+'\n');

const baseline=JSON.parse(fs.readFileSync('tests/original-geometry.json'));
const edits={Body:-284,Field:-140,Reflex:596};
const sum=group=>Object.values(group).reduce((total,r)=>total+r.count,0);
assert.deepEqual(Object.keys(inventory),Object.keys(baseline));
let total=0;
function parse(bytes){
  const len=new DataView(bytes.buffer).getUint32(12,true);
  return JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+len)));
}
for(const [family,spec] of Object.entries(catalogue)){
  const current=inventory[family],original=baseline[family];
  const delta=key=>family==='Kestrel'?(edits[key]??0):0;
  assert.deepEqual(Object.keys(current).sort(),Object.keys(original).sort());
  for(const [part,roles] of Object.entries(current)){
    assert.deepEqual(Object.keys(roles).sort(),Object.keys(original[part]).sort());
    assert.equal(sum(roles),sum(original[part])+delta(part));
    for(const [role,stats] of Object.entries(roles)){
      assert.equal(stats.flatUV+stats.seams,0,part+' '+role);
      if(!delta(part))assert.equal(stats.digest,original[part][role].digest,part+' '+role);
    }
  }
  choose(family);
  const choices=Object.entries(spec.choices).reduce((rows,[key,map])=>
    rows.flatMap(row=>Object.keys(map).map(id=>({...row,[key]:id}))),[{}]);
  // World mixes master primitives and distant primitives. Audit each
  // reduced buffer once, including alternatives hidden on initial load.
  app.selectDetail('Distant');
  for(const choice of choices){
    Object.assign(state,choice);
    setModel();
  }
  for(const [mesh,{reduced}] of app.sources){
    const {seams,flatUV}=audit(T,reduced);
    assert.equal(seams+flatUV,0,[family,mesh.parent.name,mesh.material.name].join('/'));
  }
  app.selectDetail('Close');
  for(const choice of choices)for(const swatches of [...Object.keys(spec.finishes),...panels.map(p=>p.name)]){
    Object.assign(state,choice,{swatches});
    const bytes=pack(),j=parse(bytes);
    const names=[...spec.base,...Object.values(choice)].sort();
    assert.deepEqual(j.nodes.map(n=>n.name).sort(),names);
    for(const node of j.nodes){
      const key=node.name,prims=j.meshes[node.mesh].primitives;
      assert.deepEqual(prims.map(p=>j.materials[p.material].name).sort(),Object.keys(original[key]).sort());
      assert.equal(prims.reduce((n,p)=>n+j.accessors[p.indices].count/3,0),sum(original[key])+delta(key));
    }
    assert(j.materials.every(m=>!m.doubleSided&&(m.alphaMode??'OPAQUE')==='OPAQUE'));
    assert(!j.meshes.some(m=>m.primitives.some(p=>'COLOR_0' in p.attributes)));
    assert(bytes.length<900000);
    if(swatches===spec.defaults.swatches||swatches==='Kintsugi'){
      app.treatment(80,41);
      const worn=pack(),d=parse(worn);
      assert.deepEqual(d.nodes,j.nodes);
      assert.deepEqual(d.asset.extras,{wear:80,seed:41});
      assert.equal(d.images?.length,j.images?.length);
      for(const p of d.meshes.flatMap(m=>m.primitives)){
        const {COLOR_0,POSITION}=p.attributes,role=d.materials[p.material].name;
        assert.equal(COLOR_0!==undefined,['ink','Graphite',spec.roles[1]].includes(role));
        if(COLOR_0===undefined)continue;
        const a=d.accessors[COLOR_0];
        assert(a.normalized&&a.componentType===5123&&a.type==='VEC4'&&a.count===d.accessors[POSITION].count);
      }
      assert.deepEqual(pack(),worn);
      app.treatment(80,42);assert.notDeepEqual(pack(),worn);
      app.treatment(0,41);assert.deepEqual(pack(),bytes);
    }
    total++;
  }
}
assert.equal(total,600);
console.log(total,'exports vs original groups and geometry, 80 wear round trips');

// Optional badges are created on first selection. Audit them independently
// of the original group manifest above, including the mirrored backs.
choose('Kestrel');
for(const badge of ['Vector','Horizon']){
  const d=app.design();
  d.parts.badge=badge;
  app.applyDesign(d);
  const group=app.root.getObjectByName(badge);
  let count=0;
  for(const mesh of group.children){
    const {seams,flatUV}=audit(T,mesh.geometry);
    assert.equal(seams+flatUV,0,badge+'/'+mesh.material.name);
    count+=mesh.geometry.index.count/3;
  }
  assert(group.visible&&count>0&&count<500);
  console.log(badge,count,'triangles, closed geometry');
}

// Corrupt only isolated geometry or temporary test state.
function fixture(change){
  const g=new T.BoxGeometry();
  change(g);
  const stats=audit(T,g);
  assert(!stats.seams,'open edges');
  assert(!stats.flatUV,'collapsed UV');
}
fixture(()=>{});
for(const [defect,error] of [
  [g=>g.attributes.position.setX(0,NaN),/position/],
  [g=>g.attributes.position.setY(1,Infinity),/position/],
  [g=>g.attributes.normal.setXYZ(0,0,0,0),/normal/],
  [g=>g.index.array[1]=g.index.array[0],/area/],
  [g=>g.index.array.copyWithin(3,0,3),/duplicate/],
  [g=>g.index.array.subarray(0,3).reverse(),/winding/],
  [g=>g.setIndex([...g.index.array.slice(3)]),/open edges/],
  [g=>g.attributes.uv.array.fill(0),/collapsed UV/],
  [g=>g.attributes.position.count=2000000,/budget/],
  [g=>g.index.array[0]=500,/index/]
])assert.throws(()=>fixture(defect),error);
choose('Kestrel');
const initial=pack();
for(const name of ['unknown','toString','__proto__'])assert.throws(()=>choose(name),/family/);
for(const k of ['stock','front','optic','swatches']){
  const before=state[k];state[k]='constructor';
  assert.throws(()=>pack(),RangeError);state[k]=before;
}
assert.deepEqual(pack(),initial);
state.swatches='Kintsugi';
const skin=app.liveries.get(state.swatches);
for(const [obj,k,value] of [[skin,'png',null],[skin.map.image,'width',1],[skin.map.image,'height',256],[skin.map.image,'data',null]]){
  const orig=obj[k];obj[k]=value;
  assert.throws(()=>pack(),/texture/);obj[k]=orig;
}
assert.throws(()=>app.surface({name:'rubber',alphaMode:'BLEND',pbrMetallicRoughness:{roughnessFactor:.5,metallicFactor:0}}),/opaque/);
assert.throws(()=>app.surface({}),/material/);
for(const [w,s] of [[NaN,41],[101,41],[1,-1],[50,65536]]){
  app.treatment(w,s);assert.throws(()=>pack(),/surface/);
}
let seed=0x524001;
const pick=list=>list[(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%list.length];
let disposals=0;
for(let i=0;i<1000;i++){
  let allocated=0;
  const disposed=()=>disposals++;
  for(const m of app.materials){allocated++;m.addEventListener('dispose',disposed);}
  app.root.traverse(o=>{if(o.geometry){allocated++;o.geometry.addEventListener('dispose',disposed);}});
  const previous=disposals;
  const name=pick(Object.keys(catalogue)),spec=catalogue[name];
  choose(name);
  assert.equal(disposals,previous+allocated);
  for(const [k,options] of Object.entries(spec.choices))state[k]=pick(Object.keys(options));
  state.swatches=pick([...Object.keys(spec.finishes),...app.liveries.keys()]);
  app.treatment(i%3===0?65:0,seed&65535);
  setModel();
  const camera=app.camera(pick(['Hip','ADS','Orbit','Side','Spin']),pick([.52,1.78,2.39]));
  assert(camera.projectionMatrix.elements.every(Number.isFinite));
  const j=parse(pack());
  assert.equal(j.nodes.length,spec.base.length+Object.keys(spec.choices).length);
  assert.equal(j.images?.length??0,Number(app.liveries.has(state.swatches)));
}
console.log('1000 seeded transitions,',disposals,'Three.js disposal events. Defect fixtures rejected.');
