// Sample the embedded camera and cross-check the independent consumer module.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {load} from './load.mjs';
import {applyViewCamera,advanceView} from '../presentation.js';

const src=fs.readFileSync(process.argv[2]||'index.html','utf8').split('<script type="module">')[1].split('// UI')[0];
const app=await load(src+`
  export {T,catalogue,choose,state,setModel,root,selectDetail,levels,viewports,defaultView,viewCamera,viewFrame,
    cameraFile,viewDimensions,camera,pack,checkShot,studioShot,player,seekMotion,design};
  export function setPreview(v,scale=false){
    presentation=v;eco=scale;state.modes=v?.travel===1?'ADS':'Hip';
  }`);
const {T,catalogue,choose,state,setModel,viewCamera,viewFrame,defaultView}=app;
const ray=new T.Raycaster(),centre=new T.Vector2(),p=new T.Vector3();
const same=(a,b)=>assert(a.elements.every((x,i)=>Math.abs(x-b.elements[i])<1e-10));
let cases=0,views=0,maxSight=0,minDepth=Infinity;
for(const [family,spec] of Object.entries(catalogue)){
  choose(family);
  const options=Object.entries(spec.choices).reduce((rows,[slot,list])=>
    rows.flatMap(row=>Object.keys(list).map(k=>({...row,[slot]:k}))),[{}]);
  for(const parts of options)for(const level of app.levels){
    Object.assign(state,parts);
    app.selectDetail(level);setModel();
    const original=app.pack(),design=app.design(),frame=viewFrame();
    const visible=app.root.children.filter(m=>m.visible);
    const sight=visible.find(m=>m.name===parts.optic);
    app.root.updateMatrixWorld(true);
    const v=defaultView();
    for(const [mode,t] of [['Hip',0],['ADS',1]]){
      const cam=viewCamera(frame,{...v,travel:t});
      const old=app.camera(mode,16/9);
      same(cam.matrixWorld,old.matrixWorld);
      same(cam.projectionMatrix,old.projectionMatrix);
    }
    for(const size of Object.keys(app.viewports)){
      v.size=size;
      const dims=app.viewDimensions(v,false);
      assert.equal(app.viewDimensions(v,true).aspect,dims.aspect);
      const ads=viewCamera(frame,{...v,travel:1});
      ray.setFromCamera(centre,ads);
      const hit=ray.intersectObjects(visible,true)[0];
      if(family==='Kestrel'&&parts.optic==='Irons')assert.equal(hit.object.parent.name,'Irons');
      else assert.equal(hit,undefined);
      for(const offset of [-8,0,8])for(let i=0;i<=10;i++){
        Object.assign(v,{offset,drop:offset?24:0,travel:i/10,phase:(i%4+.5)/4});
        const c=viewCamera(frame,v);
        if(i===10){
          same(c.matrixWorld,ads.matrixWorld);
          same(c.projectionMatrix,ads.projectionMatrix);
        }
        // Check every sight vertex, including overhanging decorative trim.
        for(const m of sight.children){
          const pos=m.geometry.attributes.position;
          for(let j=0;j<pos.count;j++){
            p.fromBufferAttribute(pos,j).applyMatrix4(m.matrixWorld).applyMatrix4(c.matrixWorldInverse);
            minDepth=Math.min(minDepth,-p.z);
            p.applyMatrix4(c.projectionMatrix);
            maxSight=Math.max(maxSight,Math.abs(p.x),Math.abs(p.y));
            if(!(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<1))
              assert.fail([family,parts.optic,level,size,offset,i,p.toArray()].join(' '));
          }
        }
        views++;
      }
    }
    app.setPreview(v,true);
    const file=app.cameraFile(),consumer=new T.PerspectiveCamera();
    for(const t of [0,.2,.5,.75,1]){
      const actual=applyViewCamera(consumer,file.rig,file.viewport[0]/file.viewport[1],t,file.phase);
      const expected=viewCamera(frame,{...v,travel:t});
      same(actual.projectionMatrix,expected.projectionMatrix);same(actual.matrixWorld,expected.matrixWorld);
    }
    assert.deepEqual(app.pack(),original);
    assert.deepEqual(app.design(),design);
    const shot=app.studioShot();
    assert.equal(shot.version,3);
    assert.deepEqual(app.checkShot(JSON.parse(JSON.stringify(shot))),shot);
    app.setPreview(null);
    cases++;
  }
}
assert.equal(cases,120);assert.equal(views,23760);
console.log(cases,'silhouettes × levels,',views,'camera samples, maximum sight NDC',maxSight,'minimum depth',minDepth);

// The travel amounts are elapsed fractions. Sampling at different rates and
// reversing a partial move must return to the same place without overshoot.
for(const count of [1,2,11,60,120,144]){
  let t=0;
  for(let i=0;i<count;i++)t=advanceView(t,1,130/count,260);
  assert(Math.abs(t-.5)<1e-12);
  for(let i=0;i<count;i++)t=advanceView(t,0,130/count,260);
  assert(Math.abs(t)<1e-12);
}
assert.equal(advanceView(.4,1,0,0),1);
assert.equal(advanceView(.4,0,900,150),0);
choose('Kestrel');setModel();
const v=defaultView();
app.setPreview(v);
const shot=app.studioShot();
for(const patch of [{size:'constructor'},{worldFov:NaN},{hipFov:57},{adsFov:59},{duration:-1},{extra:0},
  {offset:9},{drop:25},{travel:1.01},{phase:Infinity},{marker:0},{guides:null},{background:'__proto__'}])
  assert.throws(()=>app.checkShot({...shot,presentation:{...v,...patch}}),RangeError);
for(const patch of [{view:{...shot.view,mode:'Spin'}},{eco:0},{version:2},{distance:0},{presentation:null}])
  assert.throws(()=>app.checkShot({...shot,...patch}),RangeError);
for(const aspect of [0,Infinity,-1,NaN])
  assert.throws(()=>applyViewCamera(new T.PerspectiveCamera(),app.cameraFile().rig,aspect,0),RangeError);
app.setPreview(null);

// Use real animated vertices. At very narrow aspects and through the blend
// the grip can leave through the bottom, as in the original inspection views.
choose('Tern');
let samples=0;
for(const optic of ['Low','Halo'])for(const front of ['Stub','Sweep']){
  Object.assign(state,{optic,front});
  for(const level of app.levels){
    app.selectDetail(level);setModel();
    const animated=app.pack(true);
    const visible=app.root.children.filter(m=>m.visible);
    for(const [name,clip] of Object.entries(app.player.clips))for(let i=0;i<=20;i++){
      app.seekMotion(name,i*clip.duration/20);
      app.root.updateMatrixWorld(true);
      for(const size of ['HD','Portrait'])for(const travel of [0,.5,1]){
        const v={...defaultView(),size,travel,drop:24,offset:i%2?8:-8,phase:i/20};
        app.setPreview(v);
        const cam=viewCamera(viewFrame(),v);
        const vp=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
        for(const group of visible){
          const world=vp.clone().multiply(group.matrixWorld);
          for(const m of group.children){
            const attr=m.geometry.attributes.position;
            for(let j=0;j<attr.count;j++){
              p.fromBufferAttribute(attr,j).applyMatrix4(world);
              if(!(Math.abs(p.x)<1&&p.y<1&&Math.abs(p.z)<1))
                assert.fail([optic,front,level,name,i,size,travel,p.toArray()].join(' '));
            }
          }
        }
        if(travel===1&&name==='Idle'){
          ray.setFromCamera(centre,cam);
          assert.equal(ray.intersectObjects(visible,true).length,0);
        }
        samples++;
      }
    }
    assert.deepEqual(app.pack(true),animated);
  }
}
console.log(samples,'Tern pose / camera samples, sight clearance, unchanged animated exports and rejection passed');
