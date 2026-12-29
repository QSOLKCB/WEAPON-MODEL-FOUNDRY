// Exercise the packaged camera, shot validator and studio using Three.js without a DOM.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {load} from './load.mjs';

const source=fs.readFileSync(process.argv[2]||'index.html','utf8').split('<script type="module">')[1].split('// UI')[0];
const app=await load(source+`
  export {T,catalogue,choose,design,applyDesign,readFileData,checkShot,studioShot,lightingPreset,illuminate,
    scene,root,pack,seekMotion,key,panoramas,panorama,advanceTurn,turntable,rigs};
  export function direction(value){rate=value;}
`);
const {T,design,choose,applyDesign,lightingPreset,studioShot,checkShot,readFileData,pack}=app;
const read=value=>checkShot(readFileData(JSON.stringify(value)));
const fixture=id=>JSON.parse(fs.readFileSync('docs/r004/'+id+'.wmf.json'));
const render={shadowMap:{}};
for(const name of Object.keys(app.rigs)){
  const settings=lightingPreset(name);
  app.illuminate(settings,render);
  assert.equal(Boolean(app.scene.environment),settings.reflect);
  assert.equal(render.toneMappingExposure,1.21);
  if(['Neutral','Original','Warm','Cool'].includes(name)){
    assert.equal(app.key.intensity,3.3);
    assert.equal(app.key.position.y,.91);
    assert.equal(app.key.shadow.camera.right,.56);
    assert.equal(render.shadowMap.type,T.PCFSoftShadowMap);
  }
}
for(const name of ['Softboxes','Windows','Strips']){
  const fresh=app.panorama(name);
  app.illuminate({...lightingPreset(),reflect:true,environment:name},render);
  const first=app.scene.environment;
  assert.deepEqual(first.image.data,fresh.image.data);
  assert.equal(first.image.data.byteLength,name==='Softboxes'?131072:1048576);
  if(name!=='Softboxes')assert(first.image.data.some(v=>T.DataUtils.fromHalfFloat(v)>1));
  for(let i=0;i<100;i++){
    app.illuminate({...lightingPreset('Loft'),environment:name,rotation:i},render);
    assert.equal(first,app.scene.environment);
  }
}
assert.equal(app.panoramas.size,3);
app.illuminate(lightingPreset(),render);
assert.equal(app.scene.environment,null);
for(const speed of [-6,-4,-2,2,4,6]){
  let angle=1.77;
  for(let i=0;i<600;i++)angle=app.advanceTurn(angle,.1,speed);
  assert(Math.abs(angle-1.77)<1e-10);
}
const v=new T.Vector3();
let views=0;
function verifyFrames(start,tilt,rate){
  app.direction(rate);
  const cameras=app.turntable(start,tilt);
  assert.equal(cameras.length,8);
  const direction=new T.Vector3(),previous=new T.Vector3();
  for(const [i,c] of cameras.entries()){
    c.getWorldDirection(direction);
    direction.y=0;
    direction.normalize();
    if(i){
      assert(Math.abs(direction.dot(previous)-Math.SQRT1_2)<1e-6);
      assert.equal(Math.sign(previous.clone().cross(direction).y),Math.sign(rate));
    }
    previous.copy(direction);
    const projection=new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
    for(const group of app.root.children)if(group.visible)for(const mesh of group.children){
      const m=projection.clone().multiply(mesh.matrixWorld),pos=mesh.geometry.attributes.position;
      for(let j=0;j<pos.count;j++){
        v.fromBufferAttribute(pos,j).applyMatrix4(m);
        assert(Math.abs(v.x)<=.90001&&Math.abs(v.y)<=.90001&&Math.abs(v.z)<1);
      }
    }
    views++;
  }
}
let count=0;
for(const [family,spec] of Object.entries(app.catalogue)){
  choose(family);
  const original=design();
  const variants=Object.entries(spec.choices).reduce((a,[slot,choices])=>
    a.flatMap(p=>Object.keys(choices).map(id=>({...p,[slot]:id}))),[original.parts]);
  for(const parts of variants){
    applyDesign({...original,parts});
    const before=pack(),shot=studioShot();
    assert.deepEqual(read(shot),shot);
    verifyFrames(-.38,.229,4);
    verifyFrames(1.93,count%2?-1.48:1.48,-2);
    app.illuminate(lightingPreset('Polar'),render);
    assert.deepEqual(pack(),before);
    assert.deepEqual(design(),shot.design);
    count++;
  }
}
assert.equal(count,40);
applyDesign(fixture('Tern'),true);
app.seekMotion('Inspect',1.25);
const tern=studioShot(),animated=pack(true);
assert.deepEqual(read(tern),tern);
verifyFrames(-.52,.34,6);
assert.deepEqual(pack(true),animated);
applyDesign(fixture('Vector'),true);
const vector=studioShot();
assert.deepEqual(read(vector),vector);
const wrong=(shot,overrides)=>assert.throws(()=>checkShot({...shot,...overrides}),RangeError);
for(const bad of [{pose:null},{pose:{clip:'constructor',time:0}},{pose:{clip:'Idle',time:999}},
                  {pose:{clip:'Reload',time:NaN}}])wrong(tern,bad);
for(const bad of [{version:2},{extra:0},{design:{...vector.design,finish:'Missing'}},{pass:'Depth'},
  {photoSize:'constructor'},{pose:tern.pose},{rate:0},{rate:'4'},{view:null}])wrong(vector,bad);
for(const bad of [{sun:161},{strength:-1},{power:.5},{ev:21},{height:0},{rim:201},{rotation:Infinity},
  {rig:'toString'},{backdrop:'constructor'},{reflect:true,rig:'Original'},{floor:1},
  {environment:'https://invalid'},{shadow:'VSM'}])wrong(vector,{lighting:{...vector.lighting,...bad}});
for(const bad of [{yaw:4},{mode:'Spin'},{elevation:2},{zoom:0},{zoom:NaN}])wrong(vector,{view:{...vector.view,...bad}});
assert.throws(()=>readFileData(JSON.stringify(vector).replace('"ev":0','"ev":0,"e\\u0076":0')),/Duplicate/);
assert.throws(()=>readFileData(' '.repeat(16385)),/16 KiB/);
assert.deepEqual(studioShot(),vector);
console.log(count,'silhouettes,',views,'turntable views, unchanged GLBs, bounded environments and strict shot validation passed');
