// WMF-R007 · QSOL-IMC · Apache-2.0
// Reusable with a dedicated, unparented Three.js PerspectiveCamera. The rig
// lives in the GLB's rest frame (Y up, -Z forward). Angles are vertical degrees.
export function applyViewCamera(camera,rig,aspect,travel,phase=0){
  if(!Number.isFinite(aspect)||aspect<=0||!Number.isFinite(travel)||travel<0||travel>1||
     !Number.isFinite(phase))throw RangeError('Invalid presentation sample');
  const t=travel*travel*(3-2*travel),hip=1-t;
  // Interpolate the image plane, keeping horizontal room on narrow screens.
  const slope=(angle,width)=>Math.tan(angle*Math.PI/360)*Math.max(1,width/aspect);
  // Reserve room for the sight after shifting the projection. hipFloor
  // bounds the sight's downward slope at the original Hip position.
  const width=rig.hipWidth/(1-Math.abs(rig.offset)/50);
  const floor=rig.hipFloor/(1-rig.drop/50);
  const radius=hip*Math.max(slope(rig.hipFov,width),floor)+t*slope(rig.adsFov,rig.adsWidth);
  camera.fov=Math.atan(radius)*360/Math.PI;
  camera.near=.002;camera.far=12;camera.aspect=aspect;camera.zoom=1;
  camera.position.fromArray(rig.hipEye);
  camera.lookAt(...rig.hipTarget);
  if(t){
    camera.position.lerp(camera.position.clone().fromArray(rig.adsEye),t);
    camera.quaternion.slerp(camera.quaternion.clone().identity(),t);
  }
  // Closed four-second loop. Camera-local displacement fades out at ADS.
  const wave=phase*Math.PI*2;
  if(hip&&phase){
    camera.translateX(.0024*Math.sin(wave)*hip);
    camera.translateY(.0016*Math.sin(wave*2)*hip);
    camera.rotateZ(.005*Math.sin(wave)*hip);
  }
  // Off-axis framing keeps perspective intact. Never shift the sight line.
  const shift=hip*rig.offset/100,drop=hip*rig.drop/100;
  if(shift||drop)camera.setViewOffset(aspect,1,-shift*aspect,-drop,aspect,1);
  else camera.clearViewOffset();
  camera.updateMatrixWorld();
  return camera;
}

// One reversible playhead. Changing direction during a blend retraces the
// same curve without restarting at the other endpoint.
export function advanceView(travel,target,elapsed,duration){
  if(!duration)return target;
  const step=elapsed/duration;
  return target>travel?Math.min(target,travel+step):Math.max(target,travel-step);
}
