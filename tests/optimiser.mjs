// Measure the shipped renderer and the actual binary exports, not estimates
// derived from input polygon counts. Exercise all optional badges as well.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {load} from './load.mjs';

const source=fs.readFileSync(process.argv[2]||'index.html','utf8').split('<script type="module">')[1].split('// UI')[0];
const app=await load(source+`export {T,choose,pack,filename,geometryStats,design,applyDesign,selectDetail,detail,distance,
  levels,distances,root,sources,catalogue,panels,camera,state,setModel,studioShot,checkShot,readPreset,pinDesign};`);
const {T,choose,pack,selectDetail,geometryStats,design,applyDesign}=app;
const folder=process.argv[2]?'build/rebuilt-lod':'build/lod';
fs.mkdirSync(folder,{recursive:true});

const budgets={
  Close:  {triangles:23000,calls:47,geometry:770000,file:850000,ratio:[1,1,1]},
  World:  {triangles:11000,calls:47,geometry:470000,file:550000,ratio:[.68,.68,.75]},
  Distant:{triangles:8000,calls:47,geometry:380000,file:460000,ratio:[.37,.52,.56]}
};
function budget(level,stats,base){
  const {triangles,calls,geometry,file,ratio}=budgets[level];
  assert(stats.triangles<=triangles&&stats.calls<=calls&&stats.bytes<=geometry&&stats.file<=file,'absolute budget');
  assert.equal(stats.calls,base.calls);
  for(const [i,key] of ['triangles','bytes','file'].entries())
    assert(stats[key]<=base[key]*ratio[i],level+' '+key+' budget');
}

function inspect(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),length=view.getUint32(12,true);
  const doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+length)));
  const bin=bytes.subarray(28+length);
  assert.equal(view.getUint32(8,true),bytes.length);
  assert.deepEqual(doc.buffers,[{byteLength:bin.length}]);
  const block=i=>{
    const b=doc.bufferViews[i];
    assert(b.byteOffset%4===0&&b.byteOffset+b.byteLength<=bin.length);
    return bin.subarray(b.byteOffset,b.byteOffset+b.byteLength);
  };
  return {doc,block,images:doc.images?.map(m=>block(m.bufferView))};
}
function verifyGeometry({doc,block},stats){
  let triangles=0,vertices=0,calls=0;
  for(const node of doc.nodes){
    if(node.mesh===undefined)continue;
    const group=app.root.getObjectByName(node.name);
    assert(group.visible);
    for(const p of doc.meshes[node.mesh].primitives){
      const role=doc.materials[p.material].name;
      const g=group.children.find(m=>m.material.name===role).geometry;
      const attributes={POSITION:g.attributes.position,NORMAL:g.attributes.normal,
        COLOR_0:g.attributes.color,TEXCOORD_0:g.attributes.uv};
      for(const [name,i] of [...Object.entries(p.attributes),['index',p.indices]]){
        const a=doc.accessors[i],attr=name==='index'?g.index:attributes[name];
        assert.equal(a.count,attr.count);
        assert.equal(a.componentType,attr.array instanceof Float32Array?5126:5123);
        const data=attr.array;
        assert.deepEqual(block(a.bufferView),new Uint8Array(data.buffer,data.byteOffset,data.byteLength));
      }
      const bounds=new T.Box3().setFromBufferAttribute(attributes.POSITION);
      const pos=doc.accessors[p.attributes.POSITION];
      assert(bounds.min.distanceTo(new T.Vector3(...pos.min))<1e-6);
      assert(bounds.max.distanceTo(new T.Vector3(...pos.max))<1e-6);
      calls++;vertices+=pos.count;triangles+=doc.accessors[p.indices].count/3;
    }
  }
  assert.equal(vertices,stats.vertices);
  assert.equal(calls,stats.calls);
  assert.equal(triangles,stats.triangles);
}
function compatible(a,b){
  assert.deepEqual(a.doc.nodes,b.doc.nodes);
  assert.deepEqual(a.doc.materials,b.doc.materials);
  assert.deepEqual(a.images,b.images);
  const roles=d=>d.meshes.map(m=>[m.name,m.primitives.map(p=>[p.material,Object.keys(p.attributes)])]);
  assert.deepEqual(roles(a.doc),roles(b.doc));
  for(const [i,clip] of (a.doc.animations||[]).entries()){
    const tracks=(d,c)=>c.samplers.flatMap(s=>[s.input,s.output].map(k=>d.block(d.doc.accessors[k].bufferView)));
    const other=b.doc.animations[i];
    assert.deepEqual([clip.name,clip.channels],[other.name,other.channels]);
    assert.deepEqual(tracks(a,clip),tracks(b,other));
  }
}
const table={};
let cases=0,motion=0;
for(const [family,spec] of Object.entries(app.catalogue)){
  choose(family);
  const initial=design();
  const variants=Object.entries(spec.choices).reduce((rows,[k,items])=>
    rows.flatMap(row=>Object.keys(items).map(id=>({...row,[k]:id}))),[initial.parts]);
  for(const parts of variants)for(const badge of [null,...spec.badges??[]]){
    for(const finish of [...Object.keys(spec.finishes),...app.panels.map(p=>p.name)]){
      const choice={...initial,finish,parts:badge?{...parts,badge}:parts};
      applyDesign(choice);
      let master,base,previous,animated;
      for(const [i,level] of app.levels.entries()){
        selectDetail(level,app.distances[i]);
        const bytes=pack(),result=inspect(bytes),stats={...geometryStats(),file:bytes.length};
        assert.equal(result.doc.asset.extras?.detail,i?level:undefined);
        assert.equal(app.filename().endsWith('-'+level+'.glb'),i!==0);
        if(i){
          compatible(master,result);
          assert(stats.triangles<previous.triangles&&stats.file<previous.file);
        }else{master=result;base=stats;}
        budget(level,stats,base);
        previous=stats;
        if(finish===initial.finish||finish==='Kintsugi'){
          verifyGeometry(result,stats);
          if(finish===initial.finish){
            const ray=new T.Raycaster();
            ray.setFromCamera(new T.Vector2(),app.camera('ADS',16/9));
            const visible=app.root.children.filter(g=>g.visible);
            if(family!=='Kestrel'||parts.optic==='Reflex')assert.equal(ray.intersectObjects(visible,true).length,0);
            const cam=app.camera('Side',.5);
            for(const group of visible)for(const m of group.children){
              const p=m.geometry.attributes.position,v=new T.Vector3();
              for(let j=0;j<p.count;j++){
                v.fromBufferAttribute(p,j).project(cam);
                assert(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<1);
              }
            }
          }
        }
        if(family==='Tern'){
          const clip=inspect(pack(true));
          if(i)compatible(animated,clip);
          else animated=clip;
          motion++;
        }
        if(JSON.stringify(choice)===JSON.stringify(initial)){
          fs.writeFileSync(folder+'/'+app.filename(),bytes);
          (table[family]??={})[level]=stats;
        }
        assert.deepEqual(design(),choice);
      }
      cases++;
    }
  }
}
assert.equal(cases,840);assert.equal(motion,180);
assert.throws(()=>budget('World',{...table.Puffin.World,triangles:3800},table.Puffin.Close),/budget/);
assert.throws(()=>budget('Distant',{...table.Puffin.Distant,file:460001},table.Puffin.Close),/budget/);
fs.writeFileSync(folder+'/catalogue.json',JSON.stringify(table,null,2)+'\n');
console.log(cases,'designs × 3 levels,',motion,'animated exports, fixed part IDs, camera and budgets passed');

for(const id of ['Vector','Tern']){
  const d=app.readPreset(fs.readFileSync('docs/r004/'+id+'.wmf.json','utf8'));
  choose(d.family);
  applyDesign(d,true);
  const original=pack(id==='Tern'),ref=inspect(original);
  for(const level of ['World','Distant']){
    selectDetail(level,8);
    const bytes=pack(id==='Tern');
    const result=inspect(bytes);
    verifyGeometry(result,geometryStats());compatible(ref,result);
    const shot=app.studioShot();
    assert.equal(shot.version,2);
    assert.deepEqual(app.checkShot(shot),shot);
    assert.throws(()=>app.checkShot({...shot,distance:7}),RangeError);
    assert.throws(()=>app.checkShot({...shot,detail:'constructor'}),RangeError);
    fs.writeFileSync(folder+'/'+id+'-'+level+'.glb',bytes);
    const pin=app.pinDesign();
    choose(d.family);selectDetail(level,8);applyDesign(d,true);
    assert.deepEqual(pack(id==='Tern'),bytes);
    assert.equal(pin.detail,level);
    pin.dispose();
    selectDetail('Close',1);
    assert.deepEqual(pack(id==='Tern'),original);
  }
}
assert.throws(()=>selectDetail('constructor'),RangeError);
assert.throws(()=>selectDetail('World',Infinity),RangeError);
assert.equal(app.detail,'Close');
assert.equal(app.distance,1);
choose('Puffin');
const seen=new Set(),disposed=new Set();
for(let i=0;i<1000;i++){
  selectDetail(app.levels[i%3]);
  app.setModel();
  app.root.traverseVisible(m=>{if(m.isMesh)seen.add(m.geometry);});
}
assert.equal(seen.size,2*geometryStats().calls);
for(const g of seen)g.addEventListener('dispose',()=>disposed.add(g));
choose('Kingfisher');
assert.equal(disposed.size,seen.size);
console.log('Painted bytes, pivots, shot validation, pins and 1,000 level changes passed');
