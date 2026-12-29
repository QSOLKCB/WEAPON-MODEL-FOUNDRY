// Portable rigid transforms for the two low-level clients. Three.js uses
// its own camera and AnimationMixer instead.
import {mix,normalize,quatMultiply,rotate,subtract,perspective,viewMatrix,multiplyMatrices}
  from '../vendor/fpsjs/vendor/vanillajs/modules/math/index.js';

const identity=[0,0,0,1];
function slerp(a,b,t){
  let dot=a.reduce((sum,x,i)=>sum+x*b[i],0);
  if(dot<0){dot=-dot;b=b.map(x=>-x);}
  if(dot>.9995)return normalize(mix(a,b,t));
  const angle=Math.acos(dot),s=Math.sin(angle);
  return a.map((x,k)=>(x*Math.sin((1-t)*angle)+b[k]*Math.sin(t*angle))/s);
}
function sample({times,values,width},seconds){
  let end=1;
  while(end<times.length-1&&times[end]<seconds)end++;
  const key=i=>Array.from(values.subarray(i*width,(i+1)*width));
  const t=Math.min(1,Math.max(0,(seconds-times[end-1])/(times[end]-times[end-1])));
  return (width===4?slerp:mix)(key(end-1),key(end),t);
}
export function pose(asset,clip,seconds){
  const local=[],world=[];
  for(const {i,translation} of asset.order)local[i]={translation,rotation:identity};
  for(const track of clip?.tracks??[])local[track.node][track.path]=sample(track,seconds);
  for(const {i,parent} of asset.order){
    const {translation:p,rotation:q}=local[i];
    const m=new Float32Array([...rotate(q,[1,0,0]),0,...rotate(q,[0,1,0]),0,...rotate(q,[0,0,1]),0,...p,1]);
    world[i]=parent===-1?m:multiplyMatrices(world[parent],m);
  }
  return world;
}
export function lens({rig,aspect,travel,bench}){
  const target=bench?.target??rig.hipTarget,eye=bench?.eye??rig.hipEye;
  const [x,y,z]=normalize(subtract(eye,target));
  const yaw=Math.atan2(x,z)/2,pitch=-Math.asin(y)/2;
  const start=quatMultiply([0,Math.sin(yaw),0,Math.cos(yaw)],[Math.sin(pitch),0,0,Math.cos(pitch)]);
  const t=bench?0:travel*travel*(3-2*travel);
  const position=mix(eye,rig.adsEye,t);
  const slope=(degrees,width)=>Math.tan(degrees*Math.PI/360)*Math.max(1,width/aspect);
  const hip=Math.max(slope(rig.hipFov,rig.hipWidth),rig.hipFloor);
  const fov=bench?bench.fov*Math.PI/180:2*Math.atan((1-t)*hip+t*slope(rig.adsFov,rig.adsWidth));
  const vp=multiplyMatrices(perspective(fov,aspect,.002,12),viewMatrix(position,slerp(start,identity,t)));
  return {vp,position};
}
