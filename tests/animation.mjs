// Exercise production playback and compare the unchanged static packer with
// bc433f51cb2e948f9c9af945d02ae47f99d3cd87 (filename + bytes, catalogue order).
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {load} from './load.mjs';

const dir='build/animation';
fs.mkdirSync(dir,{recursive:true});
const src=fs.readFileSync(process.argv[2]||'index.html','utf8').split('<script type="module">')[1].split('// UI')[0];
const app=await load(src+`export {choose,catalogue,state,pack,filename,liveries,root,T,setModel,camera,
  player,seekMotion,advanceMotion,selectMotion,bakeMotion,restore};`);
const {choose,catalogue,state,pack,filename,T,seekMotion,advanceMotion,selectMotion}=app;
function glb(bytes){
  const size=new DataView(bytes.buffer).getUint32(12,true);
  const j=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+size)));
  function floats(index){
    const a=j.accessors[index],v=j.bufferViews[a.bufferView];
    assert.equal(a.componentType,5126);
    assert.equal(v.byteOffset%4,0);
    assert.equal(v.byteLength,4*a.count*{SCALAR:1,VEC3:3,VEC4:4}[a.type]);
    const f=new Float32Array(bytes.buffer,28+size+v.byteOffset,v.byteLength/4);
    assert(f.every(Number.isFinite));
    return f;
  }
  return {j,floats,bin:bytes.subarray(28+size)};
}
const digest=createHash('sha256');
let count=0,animated=0;
for(const [family,spec] of Object.entries(catalogue)){
  choose(family);
  if(family!=='Tern')assert.throws(()=>pack(true),RangeError);
  function visit(entries){
    if(entries.length){
      const [[slot,values],...rest]=entries;
      for(const value of Object.keys(values)){state[slot]=value;visit(rest);}
      return;
    }
    for(const finish of [...Object.keys(spec.finishes),...app.liveries.keys()]){
      state.swatches=finish;
      if(app.player)seekMotion('Inspect',1.6);
      const bytes=pack();
      digest.update(filename()).update(bytes);
      count++;
      if(!app.player)continue;
      const original=glb(bytes),{j,bin,floats}=glb(pack(true));
      assert(!original.j.animations);
      assert.deepEqual(j.meshes,original.j.meshes);
      assert.deepEqual(j.materials,original.j.materials);
      assert.deepEqual(bin.subarray(0,original.bin.length),original.bin);
      assert.deepEqual(j.scenes,[{nodes:[5]}]);
      assert.equal(j.nodes[5].name,'Tern_Wrist');
      assert.equal(j.nodes[6].name,'Tern_Hinge');
      assert.equal(j.nodes[j.nodes[6].children[0]].name,state.front);
      assert.deepEqual(j.animations.map(a=>a.name),['Inspect','Idle','Equip','Reload']);
      for(const clip of j.animations){
        assert.equal(clip.channels.length,3);
        for(const {sampler,target} of clip.channels){
          const {input,output,interpolation}=clip.samplers[sampler];
          const times=floats(input),values=floats(output);
          assert.equal(interpolation,'LINEAR');
          assert.equal(times[0],0);
          assert(times.every((t,i)=>!i||t>times[i-1]));
          assert.equal(times.at(-1),Math.fround(app.player.clips[clip.name].duration));
          assert.equal(j.accessors[output].count,times.length);
          if(target.path==='rotation')for(let i=0;i<values.length;i+=4)
            assert(Math.abs(Math.hypot(...values.subarray(i,i+4))-1)<1e-6);
        }
      }
      seekMotion('Reload',.78);
      assert.deepEqual(pack(),bytes);
      animated++;
    }
  }
  visit(Object.entries(spec.choices));
}
assert.equal(count,600);
assert.equal(animated,60);
assert.equal(digest.digest('hex'),'50d6d9d4c557f359cbdf1435cee0e715cc93196d4dd21d4a8966f3064e39dcae');
console.log('600 static exports byte-matched WMF-R001, 60 animated payloads checked');

choose('Tern');
const {player,root}=app;
assert.throws(()=>seekMotion('unknown',0),RangeError);
assert.throws(()=>seekMotion('Idle',NaN),RangeError);
for(const [i,k,value] of [[1,0,0],[3,0,-1],[3,2,NaN],[2,5,Infinity],[1,7,210],[-1,4,1]]){
  const rows=structuredClone(player.keys.Inspect);
  rows.at(i)[k]=value;
  assert.throws(()=>app.bakeMotion(rows),RangeError);
}
function matrices(){
  app.root.updateMatrixWorld(true);
  return Object.fromEntries(app.root.children.filter(g=>g.visible).map(g=>[g.name,g.matrixWorld.toArray()]));
}
function atRest(){
  for(const matrix of Object.values(matrices()))assert.deepEqual(matrix,new T.Matrix4().toArray());
}
let samples=0,blends=0;
for(const optic of ['Halo','Low'])for(const front of ['Sweep','Stub']){
  Object.assign(state,{optic,front,swatches:'Porcelain'});
  app.setModel();
  const visible=root.children.filter(g=>g.visible);
  const ray=new T.Raycaster();
  const views=['Orbit','Side','Hip','ADS'].flatMap(mode=>[.7,16/9].map(a=>[mode,app.camera(mode,a)]));
  ray.setFromCamera(new T.Vector2(),app.camera('ADS',16/9));
  function checkFrame(label){
    // The first-person grip can exit through the bottom of the frame.
    for(const [mode,cam] of views){
      const vp=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
      for(const group of visible){
        const m=vp.clone().multiply(group.matrixWorld);
        const point=new T.Vector3();
        for(const mesh of group.children){
          const pos=mesh.geometry.attributes.position;
          for(let i=0;i<pos.count;i++){
            const p=point.fromBufferAttribute(pos,i).applyMatrix4(m);
            if(!(Math.abs(p.x)<1&&p.y<1&&Math.abs(p.z)<1&&(p.y>-1||mode==='Hip'||mode==='ADS')))
              assert.fail([optic,front,label,mode,p.x,p.y,p.z].join(' '));
          }
        }
      }
    }
  }
  const poses={};
  const animatedBytes=pack(true);
  for(const [name,clip] of Object.entries(player.clips)){
    poses[name]=[];
    for(let frame=0;frame<=100;frame++){
      const seconds=clip.duration*frame/100;
      seekMotion(name,seconds);
      const parts=matrices();
      if(frame%25===0)poses[name].push({seconds,parts});
      if(name==='Idle'||frame===100)assert.equal(ray.intersectObjects(visible,true).length,0);
      checkFrame(name+' '+frame);
      samples++;
    }
    atRest();
    for(const {seconds,parts} of poses[name].slice().reverse()){
      seekMotion(name,seconds);
      assert.deepEqual(matrices(),parts);
    }
    for(const next of Object.keys(player.clips)){
      seekMotion(name,clip.duration/2,true);
      const from=matrices();
      selectMotion(next);
      advanceMotion(100);
      assert.deepEqual(matrices(),from);
      for(const now of [145,190,235]){
        advanceMotion(now);
        assert(player.blend);
        root.updateMatrixWorld(true);
        checkFrame(name+' to '+next);
      }
      advanceMotion(280);
      assert.equal(player.blend,null);
      const end=matrices();
      seekMotion(next,0,true);
      assert.deepEqual(matrices(),end);
      advanceMotion(280);
      if(next==='Idle'){
        advanceMotion(4280);
        atRest();
      }
      blends++;
    }
  }
  assert.deepEqual(pack(true),animatedBytes);
  fs.writeFileSync(dir+'/'+optic+front+'.glb',animatedBytes);
  fs.writeFileSync(dir+'/'+optic+front+'.json',JSON.stringify(poses));
}
seekMotion('Inspect',1.6,true);
choose('Swift');
assert.equal(app.player,null);
choose('Tern');
atRest();
seekMotion('Reload',.8,true);
app.restore();
atRest();
assert(!app.player.playing);
console.log(samples,'poses and',blends,'transitions across four Tern silhouettes passed framing, idle clearance and replay');
