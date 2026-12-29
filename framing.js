const viewports={
  HD:[1280,720],FullHD:[1920,1080],QHD:[2560,1440],Wide:[3440,1440],
  Landscape:[844,390],Portrait:[390,844]
};
const lensLimits={worldFov:[45,95],hipFov:[58,80],adsFov:[40,58],offset:[-8,8],drop:[0,24],duration:[0,600]};
let presentation=null;
function defaultView(){
  return {size:'HD',background:'Quay',worldFov:68,hipFov:58,adsFov:40,offset:0,drop:0,
    duration:260,travel:0,phase:0,guides:false,marker:true};
}
function checkPresentation(v){
  requireFields(v,Object.keys(defaultView()),'presentation');
  if(typeof v.size!=='string'||!Object.hasOwn(viewports,v.size)||
     !['Quay','Grid','Clear'].includes(v.background)||
     typeof v.marker!=='boolean'||typeof v.guides!=='boolean')throw RangeError('Invalid viewport');
  for(const [k,[min,max]] of Object.entries(lensLimits)){
    if(!Number.isInteger(v[k])||v[k]<min||v[k]>max)throw RangeError('Invalid '+k);
  }
  for(const k of ['travel','phase']){
    if(!Number.isFinite(v[k])||v[k]<0||v[k]>1)throw RangeError('Invalid '+k);
  }
}
function viewRig({spec,optic},v){
  const tern=spec===catalogue.Tern;
  return {hipEye:[...spec.hip[0]],hipTarget:[...spec.hip[1]],adsEye:[0,spec.ads[optic],spec.eye],
    hipWidth:tern?1.42:spec===catalogue.Kestrel?1.15:1.05,adsWidth:tern?1.65:.65,
    hipFloor:spec===catalogue.Kestrel?.45:.326,hipFov:v.hipFov,adsFov:v.adsFov,offset:v.offset,drop:v.drop};
}
function viewDimensions(v,eco){
  const [w,h]=viewports[v.size],factor=eco?.65:1;
  return {w:Math.round(w*factor),h:Math.round(h*factor),aspect:w/h};
}
function viewCamera(view,v){
  const {aspect}=viewDimensions(v,false);
  return applyViewCamera(new T.PerspectiveCamera(),viewRig(view,v),aspect,v.travel,v.phase);
}
function cameraFile(){
  return {format:'wmf-camera',version:1,asset:filename(),rig:viewRig(viewFrame(),presentation),
    viewport:viewports[presentation.size],scale:eco?.65:1,worldFov:presentation.worldFov,
    durationMs:presentation.duration,travel:presentation.travel,phase:presentation.phase};
}
