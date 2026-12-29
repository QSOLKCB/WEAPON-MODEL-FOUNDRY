// The composited view shares one cached background between both canvases.
// Its timing, optics and guides stay outside the design and GLB.
let destination=null,sway=false,viewTime=null,backplate=null,plateKey='';
const lensNames=Object.keys(lensLimits);
function drawGameView(canvas,view,model){
  const v=presentation,{w,h,aspect}=viewDimensions(v,eco);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const id=[v.background,v.worldFov,w,h].join('/');
  if(v.background==='Clear'){
    // Skip the draw entirely. A resized blank canvas can retain the previous
    // accelerated source image until the next paint in Chrome.
    backplate=null;plateKey='';
  }else if(id!==plateKey){
    backplate??=document.createElement('canvas');
    backplate.width=w;backplate.height=h;
    drawBackplate(backplate.getContext('2d',{willReadFrequently:true}),v.background,v.worldFov,aspect);
    plateKey=id;
  }
  const cam=viewCamera(view,v);
  renderPhoto(canvas.getContext('2d'),0,0,w,h,cam,model,state.modes,backplate);
  if(canvas===surfaces[0]){
    const readout=w+' × '+h+'  /  '+(eco?'65':'100')+'%  ·  '+cam.fov.toFixed(1)+'° vertical';
    if($('gameReadout').textContent!==readout)$('gameReadout').textContent=readout;
  }
}
function motionReadout(){
  const v=presentation;
  $('travel').value=Math.round(1000*v.travel);
  $('travelOut').textContent=Math.round(100*v.travel)+'%';
  $('phase').value=Math.round(1000*v.phase);
  $('phaseOut').textContent=(4*v.phase).toFixed(2)+'s';
  $('sway').setAttribute('aria-pressed',sway);
  $('sway').textContent=sway?'Pause sway':'Play sway';
}
function advancePreview(now){
  if(destination===null&&!sway)return;
  const dt=viewTime===null?0:now-viewTime;
  viewTime=now;
  if(dt>=0&&dt<1000){
    const v=presentation;
    if(destination!==null){
      v.travel=advanceView(v.travel,destination,dt,v.duration);
      if(v.travel===destination)destination=null;
    }
    if(sway)v.phase=(v.phase+dt/4000)%1;
  }
  motionReadout();
  if((sway||destination!==null)&&gl&&!gl.getContext?.().isContextLost())update(false);
  else viewTime=null;
}
function travelTo(mode){
  // A scrubbed pause must not count towards a newly requested move.
  if(destination===null&&!sway)viewTime=null;
  state.modes=mode;
  destination=Number(mode==='ADS');
  if(!presentation.duration||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
    presentation.travel=destination;destination=null;
  }
  motionReadout();sync();
}
function showPreview(){
  const v=presentation,frame=$('canvasRow');
  frame.dataset.game='true';
  frame.dataset.guides=String(v.guides);
  frame.dataset.marker=String(v.marker);
  frame.style.setProperty('--ratio',viewDimensions(v,false).aspect);
  $('viewport').value=v.size;
  $('viewScene').value=v.background;
  $('worldFov').disabled=v.background==='Clear';
  $('guides').checked=v.guides;
  $('marker').checked=v.marker;
  for(const k of lensNames){
    $(k).value=v[k];
    $(k+'Out').textContent=v[k]+(k==='duration'?'ms':(k==='offset'||k==='drop')?'%':'°');
  }
  motionReadout();update();
}
function openPreview(v){
  presentation=v;
  drag=null;destination=null;viewTime=null;sway=false;
  $('gamePanel').hidden=false;
  $('gameOpen').setAttribute('aria-expanded',true);
  $('gameName').textContent=family+' '+spec.series;
  showPreview();
}
function closePreview(){
  if(!presentation)return;
  presentation=backplate=destination=viewTime=null;
  plateKey='';sway=false;
  $('gamePanel').hidden=true;
  $('canvasRow').dataset.game='false';
  $('gameOpen').setAttribute('aria-expanded',false);
}
$('gameOpen').onclick=()=>{
  if(!Object.hasOwn(profiles,family))return;
  const v=defaultView();
  if(state.modes==='ADS')v.travel=1;
  else state.modes='Hip';
  openPreview(v);sync();$('gameBack').focus();
};
$('gameBack').onclick=()=>{closePreview();sync();$('gameOpen').focus();};
$('gameReset').onclick=()=>{
  state.modes='Hip';eco=false;
  openPreview(defaultView());sync();
};
$('viewport').onchange=()=>{presentation.size=$('viewport').value;showPreview();};
$('viewScene').onchange=()=>{presentation.background=$('viewScene').value;showPreview();};
for(const k of ['marker','guides'])$(k).onchange=()=>{presentation[k]=$(k).checked;showPreview();};
for(const k of lensNames){
  const [min,max]=lensLimits[k];
  $(k).min=min;$(k).max=max;
  $(k).oninput=()=>{presentation[k]=Number($(k).value);showPreview();};
}
$('travel').oninput=()=>{
  presentation.travel=Number($('travel').value)/1000;
  destination=null;
  state.modes=presentation.travel<.5?'Hip':'ADS';
  motionReadout();sync();
};
$('sway').onclick=()=>{sway=!sway;viewTime=null;motionReadout();update();};
$('phase').oninput=()=>{
  sway=false;
  presentation.phase=Number($('phase').value)/1000;
  motionReadout();update();
};
function pauseView(){
  freezeShot();
  sway=false;destination=viewTime=null;motionReadout();
}
$('gameShot').onclick=()=>{
  try{pauseView();$('saveShot').click();}
  catch(e){note(e.message,true);}
};
$('gameCamera').onclick=()=>{
  try{
    pauseView();
    saveBlob(new Blob([JSON.stringify(cameraFile(),null,2)+'\n'],{type:'application/json'}),
      designName()+detailSuffix()+'.camera.json');
  }catch(e){note(e.message,true);}
};
$('gamePNG').onclick=()=>{
  try{
    if(!gl||gl.getContext().isContextLost())throw Error('WebGL 2 required');
    pauseView();
    const canvas=surfaces[0],name=designName()+detailSuffix()+'-Preview.png';
    drawGameView(canvas,viewFrame(),root);
    if(gl.getContext().drawingBufferWidth!==canvas.width||gl.getContext().drawingBufferHeight!==canvas.height)
      throw Error('Frame size unavailable');
    canvas.toBlob(blob=>{
      if(blob)saveBlob(blob,name);
      else note('PNG encoding failed',true);
    },'image/png');
  }catch(e){note(e.message,true);}
};
