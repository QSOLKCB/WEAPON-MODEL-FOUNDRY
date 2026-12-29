// WMF-R002 · Tern rigid animation. Offsets in metres, angles in degrees.
// Shape-preserving Hermite tangents ease into holds without overshooting them.
function bakeMotion(rows){
  if(rows.length<2||rows.length>128||rows[0][0]!==0||rows.at(-1).slice(1).some(Boolean))
    throw RangeError('Expected timed poses ending at rest');
  for(const [i,row] of rows.entries()){
    if(row.length!==8||!row.every(Number.isFinite)||row[0]>60||
        (i&&row[0]-rows[i-1][0]<.001)||row.slice(1,4).some(x=>Math.abs(x)>1)||
        row.slice(4).some(x=>Math.abs(x)>180))throw RangeError('Invalid motion key');
  }
  const slopes=rows.map((row,i)=>row.map((x,k)=>{
    if(!i||i===rows.length-1)return 0;
    const a=rows[i-1],b=rows[i+1];
    const left=(x-a[k])/(row[0]-a[0]),right=(b[k]-x)/(b[0]-row[0]);
    return left*right>0?2*left*right/(left+right):0;
  }));
  const times=[],positions=[],rotations=[],hinges=[];
  const rad=Math.PI/180;
  function sample([t,x,y,z,pitch,yaw,roll,hinge]){
    times.push(t);
    positions.push(x,y,z);
    const q=new T.Quaternion().setFromEuler(new T.Euler(pitch*rad,yaw*rad,roll*rad,'YXZ'));
    rotations.push(...q.toArray());
    hinges.push(Math.sin(hinge*rad/2),0,0,Math.cos(hinge*rad/2));
  }
  // Keep each authored time exactly once. Both viewers use these float32 keys.
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i],dt=b[0]-a[0],steps=Math.ceil(dt*24);
    for(let j=0;j<steps;j++){
      const u=j/steps,v=1-u;
      sample(a.map((x,k)=>k===0?x+dt*u:
        x+(b[k]-x)*u*u*(3-2*u)+dt*u*v*(v*slopes[i-1][k]-u*slopes[i][k])));
    }
  }
  sample(rows.at(-1));
  const tracks=[
    new T.VectorKeyframeTrack('Tern_Wrist.position',times,positions),
    new T.QuaternionKeyframeTrack('Tern_Wrist.quaternion',times,rotations),
    new T.QuaternionKeyframeTrack('Tern_Hinge.quaternion',times,hinges)
  ];
  const [offset,wrist,hinge]=tracks.map(track=>track.createInterpolant());
  return {tracks,duration:rows.at(-1)[0],at(t){
    t=Math.fround(t);
    return {
      offset:new T.Vector3().fromArray(offset.evaluate(t)),
      wrist:new T.Quaternion().fromArray(wrist.evaluate(t)).normalize(),
      hinge:new T.Quaternion().fromArray(hinge.evaluate(t)).normalize()
    };
  }};
}
const wristPivot=new T.Vector3(...motionSource.pivots.Tern_Wrist);
const hingePivot=new T.Vector3(...motionSource.pivots.Tern_Hinge);
function newPlayer(){
  const keys=structuredClone(motionSource.clips);
  const clips=Object.fromEntries(Object.entries(keys).map(([name,rows])=>[name,bakeMotion(rows)]));
  return {keys,clips,name:'Inspect',time:0,playing:false,previous:null,blend:null,pose:clips.Inspect.at(0)};
}
let player=null;
function poseModel(pose){
  player.pose=pose;
  // Fold the two pivot nodes into the existing workshop groups. The static
  // mesh data, paint projection and camera target all stay in bind space.
  function turn(group,pivot,q){
    group.quaternion.copy(q);
    group.position.copy(pivot).applyQuaternion(q).negate().add(pivot);
  }
  turn(root,wristPivot,pose.wrist);
  root.position.add(pose.offset);
  for(const g of root.children)if(Object.hasOwn(spec.choices.front,g.name))turn(g,hingePivot,pose.hinge);
  key.shadow.needsUpdate=true;
}
function seekMotion(name,seconds,playing=false){
  if(!player||!Object.hasOwn(player.clips,name)||!Number.isFinite(seconds))throw RangeError('Invalid clip or time');
  const clip=player.clips[name],time=T.MathUtils.clamp(seconds,0,clip.duration);
  Object.assign(player,{name,time,playing,previous:null,blend:null});
  poseModel(clip.at(time));
}
function selectMotion(name){
  const {playing,pose}=player;
  seekMotion(name,0,playing);
  if(playing){
    player.blend={from:pose,elapsed:0};
    poseModel(pose);
  }
}
function advanceMotion(now){
  const p=player,clip=p.clips[p.name];
  let dt=Math.max(0,(now-(p.previous??now))/1000);
  p.previous=now;
  if(p.blend){
    const {from}=p.blend;
    p.blend.elapsed+=dt;
    const u=T.MathUtils.smoothstep(p.blend.elapsed,0,.18);
    const pose=clip.at(0);
    pose.offset.lerp(from.offset,1-u);
    pose.wrist.slerp(from.wrist,1-u);
    pose.hinge.slerp(from.hinge,1-u);
    poseModel(pose);
    if(p.blend.elapsed<.18)return;
    dt=p.blend.elapsed-.18;
    p.blend=null;
  }
  p.time+=dt;
  if(p.name==='Idle')p.time%=clip.duration;
  else if(p.time>=clip.duration){
    p.playing=false;
    p.time=clip.duration;
  }
  poseModel(clip.at(p.time));
}

// Core glTF TRS only. Pivots are editable empties on import in Blender.
function appendMotion(j,append,{player,state,family,spec}){
  if(!player)throw RangeError('No rig for this family');
  const parts=j.scenes[0].nodes,front=parts.find(i=>j.nodes[i].name===state.front);
  const wrist=j.nodes.length,hinge=wrist+1;
  for(const i of parts)j.nodes[i].translation=(i===front?hingePivot:wristPivot).clone().negate().toArray();
  j.nodes.push({name:'Tern_Wrist',translation:wristPivot.toArray(),children:[...parts.filter(i=>i!==front),hinge]},
    {name:'Tern_Hinge',translation:hingePivot.clone().sub(wristPivot).toArray(),children:[front]});
  j.scenes[0].nodes=[wrist];
  j.asset.generator='QSOL-IMC / WMF-R002 · '+family+'-'+spec.series;
  function floats(array,type,width){
    const bufferView=append(new Uint8Array(array.buffer,array.byteOffset,array.byteLength));
    const a={bufferView,type,componentType:5126,count:array.length/width};
    if(type==='SCALAR')Object.assign(a,{min:[array[0]],max:[array.at(-1)]});
    return j.accessors.push(a)-1;
  }
  j.animations=Object.entries(player.clips).map(([name,{tracks}])=>{
    const input=floats(tracks[0].times,'SCALAR',1);
    const samplers=tracks.map(({values},i)=>{
      const output=i?floats(values,'VEC4',4):
        floats(values.map((v,k)=>v+wristPivot.getComponent(k%3)),'VEC3',3);
      return {input,output,interpolation:'LINEAR'};
    });
    const channels=[wrist,wrist,hinge].map((node,sampler)=>({
      sampler,target:{node,path:sampler?'rotation':'translation'}
    }));
    return {name,samplers,channels};
  });
}
