// Browser harness served from a temporary directory by hosts.py.
import * as T from 'three';
import {GLTFLoader} from './PhaseOne/src/web/vendor/loaders/GLTFLoader.js';
import {inductor} from './PhaseOne/src/web/inductor.js';
import {LitRenderer} from './VANILLAJS/modules/render-lit/index.js';
import {forge} from './RailShooterLab/site/src/foundry.js';
import {mesh} from './RailShooterLab/site/src/mesh.js';
import {weapons} from './RailShooterLab/site/src/arsenal.js';
import {client} from './examples/src/three.js';
import {session} from './examples/src/session.js';
import {readAsset} from './examples/src/asset.js';

const {samples,profiles}=wmfSamples;
const rail=new Map();
const check=(value,message)=>{if(!value)throw Error(message);};
window.preload=async()=>{
  for(const prop of [...weapons.pier,...weapons.star]){
    const file=await fetch('rail/'+prop.name.split(' ')[0]+'.glb');
    rail.set(prop,readAsset(new Uint8Array(await file.arrayBuffer()),profiles));
  }
};
function mounts(){
  const lengths={};
  for(const [prop,asset] of rail){
    const names=asset.order.map(n=>n.name);
    const parts=asset.parts.filter(p=>prop.rounds||!['Grip','Kite','Arc','Stirrup','Bail'].includes(names[p.node]));
    const points=parts.flatMap(p=>Array.from(p.position).filter((_,i)=>i%3===2));
    const lo=Math.min(...points),hi=Math.max(...points),span=hi-lo;
    const m=mesh();
    forge(m,prop,span);
    const zs=m.vertices.map(p=>p[2]);
    check(Math.abs(Math.max(...zs)-span/2)<.001&&Math.abs(Math.min(...zs)+span/2)<.001,prop.name+' mount length');
    // The host bevels selected caps and adds its own signal strips. Check
    // every shared outline in YZ after rotating about X and centring depth.
    const outline=new Set();
    for(const {position:p} of parts)for(let i=0;i<p.length;i+=3){
      const y=-p[i+1],z=(hi+lo)/2-p[i+2];
      check(m.vertices.some(v=>Math.abs(v[1]-y)<2e-6&&Math.abs(v[2]-z)<2e-6),prop.name+' YZ outline');
      outline.add(y+'/'+z);
    }
    lengths[prop.name]={metres:Number(span.toFixed(4)),points:outline.size};
  }
  check(rail.size===8,'RailShooterLab count');
  return lengths;
}

function lit(asset){
  const canvas=document.createElement('canvas');
  canvas.width=480;canvas.height=270;document.body.append(canvas);
  const r=new LitRenderer(canvas);
  const meshes=asset.parts.map(p=>{
    const rows=new Float32Array(p.elements.length*11);
    for(const [k,i] of p.elements.entries()){
      rows.set(p.position.subarray(i*3,i*3+3),11*k);
      rows.set(p.normal.subarray(i*3,i*3+3),11*k+3);
      rows.set([1,1,1],11*k+6);
      if(p.uv)rows.set(p.uv.subarray(2*i,2*i+2),11*k+9);
    }
    return r.mesh(rows);
  });
  r.begin(asset.rig.adsEye,[0,0,0,1],{fov:asset.rig.adsFov*Math.PI/180,near:.01,far:12});
  for(const [i,handle] of meshes.entries()){
    const m=asset.surfaces[asset.parts[i].material];
    r.draw(handle,{material:{color:m.base.slice(0,3),roughness:m.rough,metalness:m.metal}});
  }
  const {vertices,frameDraws}=r.stats();
  check(vertices===asset.triangles*3&&frameDraws===meshes.length&&r.gl.getError()===0,'VANILLAJS draw');
  meshes.forEach(handle=>r.deleteMesh(handle));
  check(r.stats().bytes===0&&r.stats().meshes===0,'VANILLAJS release');
  r.dispose();canvas.remove();
  return frameDraws;
}

window.verify=async()=>{
  const lengths=mounts(),report={};
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setSize(640,360);
  const overlay=session(client(renderer.domElement,renderer),profiles);
  const original=inductor();
  const gl=renderer.getContext();
  const pixels=new Uint8Array(640*360*4);
  function read(){
    gl.readPixels(0,0,640,360,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    return pixels.reduce((sum,v,i)=>sum+Number(i%4===0&&v!==0),0);
  }
  for(const [name,sample] of Object.entries(samples)){
    const bytes=Uint8Array.from(atob(sample.glb),c=>c.charCodeAt(0));
    await overlay.open(bytes);
    const a=overlay.asset;
    const gltf=await new GLTFLoader().parseAsync(bytes.buffer,'');
    const box=new T.Box3().setFromObject(gltf.scene,true);
    for(const k of ['min','max'])check(box[k].distanceTo(new T.Vector3(...(k==='min'?a.lo:a.hi)))<1e-6,name+' bounds');
    check(gltf.animations.length===a.clips.length,'PhaseOne loader clips');
    renderer.setClearColor(0x000066);renderer.clear();
    overlay.render(16/9,0,'Inspect',1.25);
    const coverage=read();
    check(pixels[2]===102&&coverage>1000&&renderer.autoClear,'Viewmodel pass');
    const draws=lit(a);
    report[name]={coverage,draws,clips:gltf.animations.length};
    gltf.scene.traverse(o=>{
      if(!o.isMesh)return;
      o.geometry.dispose();
      for(const map of [o.material.map,o.material.roughnessMap]){map?.image.close();map?.dispose();}
      o.material.dispose();
    });
  }
  overlay.dispose();
  renderer.clear();
  original(renderer,16/9,{shots:0,tick:0},false,0);
  check(read()>1000&&gl.getError()===0,'PhaseOne original after release');
  renderer.dispose();
  return {lengths,report};
};
