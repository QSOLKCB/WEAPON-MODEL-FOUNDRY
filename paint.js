// Texture Foundry controls. The panel and the live canvas write the same
// projected coordinates. Brush settings are tools, only marks enter history.
let modelBrush=false,strokeDrag=null;
const coatSliders=['scale','angle','grain','chips'];
function paintHint(){
  $('hint').textContent=modelBrush?'Paint coat   /   Esc to orbit':
    ({Hip:'First person   /   Hip',ADS:'First person   /   Sight picture',Spin:'Drag to stop',Side:'Side profile   ·   Scroll to zoom'})[state.modes]||'Drag to orbit   ·   Scroll to zoom';
}
function modelPaint(enabled){
  modelBrush=enabled;
  $('brushCursor').hidden=true;
  paintHint();
  $('stage').className=enabled?'painting':'';
  $('paintToggle').setAttribute('aria-pressed',enabled);
  $('paintToggle').textContent=enabled?'Stop painting':'Paint model';
  $('brushHint').textContent=enabled?'Paint the coat on the live model. Stop painting to orbit.':
    'Paint on the map or enable Paint model. Dim areas lie outside the projected coat.';
}
function refreshPanel(){
  if(!painted||$('textureEditor').hidden)return;
  const channel=$('channel').value,ctx=$('coatPanel').getContext('2d');
  const pixels=ctx.createImageData(panelWidth,panelHeight);
  pixels.data.set(coatPixels(channel));
  for(let i=0;i<panelSize;i++)if(!painted.mask[i])pixels.data[i*4+3]=65;
  ctx.putImageData(pixels,0,0);
  $('paintCount').textContent=coat.strokes.length+' / 80 strokes';
  $('clearPaint').disabled=!coat.strokes.length;
}
function textureControls(){
  $('coatTag').textContent=coat?coat.pattern+' · Edit':'+ Add layer';
  if(!coat){
    modelPaint(false);
    $('textureEditor').hidden=true;
    return;
  }
  if($('textureEditor').hidden)return;
  $('motif').value=coat.pattern;
  $('coatMaterial').value=coat.material;
  $('pigment').value=coat.ink;
  $('coatSeed').value=coat.seed;
  for(const id of coatSliders){
    $(id).value=coat[id];
    $(id+'Value').textContent=coat[id]+(id==='angle'?'°':'%');
    $(id).disabled=coat.pattern==='Plain'&&(id==='scale'||id==='angle');
  }
  refreshPanel();
}
$('textureOpen').onclick=()=>{
  if(!coat)coat=freshCoat();
  $('textureEditor').hidden=false;
  $('channel').value='Colour';
  modelPaint(false);
  sync('Add coating');
  $('textureBack').focus({preventScroll:true});
};
$('textureBack').onclick=()=>{
  endBrush();
  modelPaint(false);
  $('textureEditor').hidden=true;
  $('textureOpen').focus({preventScroll:true});
  update();
};
$('coatOff').onclick=()=>{coat=null;sync('Remove coating');};
$('motif').onchange=()=>{coat.pattern=$('motif').value;sync(coat.pattern);};
$('coatMaterial').onchange=()=>{coat.material=$('coatMaterial').value;sync(coat.material);};
$('coatSeed').onchange=()=>{
  const value=$('coatSeed').valueAsNumber;
  if(Number.isInteger(value)&&value>=0&&value<=65535)coat.seed=value;
  sync('Texture seed '+coat.seed);
};
$('pigment').oninput=()=>{coat.ink=$('pigment').value;sync('Ink '+coat.ink,'pigment');};
$('pigment').onchange=()=>journal.end();
for(const id of coatSliders){
  $(id).oninput=()=>{coat[id]=Number($(id).value);sync(id+' '+coat[id],id);};
  $(id).onchange=()=>journal.end();
}
$('channel').onchange=refreshPanel;
$('stampSize').oninput=()=>{$('sizeValue').textContent=$('stampSize').value;};
$('saveMap').onclick=()=>{
  const channel=$('channel').value;
  saveBlob(new Blob([coatPNG(channel)],{type:'image/png'}),designName()+'-'+channel+'.png');
};
$('clearPaint').onclick=()=>{coat.strokes=[];sync('Clear paint');};
$('paintToggle').onclick=()=>modelPaint(!modelBrush);

function panelPoint(e,canvas){
  const r=canvas.getBoundingClientRect();
  let u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height;
  if(u<0||v<0||u>=1||v>=1)return null;
  if(canvas===$('stage')){
    const current=viewFrame(),frame=pinned?comparisonFrame(current,pinned.frame):current;
    const ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2(u*2-1,1-v*2),camera(state.modes,canvas.width/canvas.height,frame));
    root.updateMatrixWorld(true);
    const hit=ray.intersectObjects(root.children.filter(group=>group.visible),true)[0];
    if(!hit?.uv)return null;
    u=hit.uv.x;v=hit.uv.y;
  }
  return [Math.min(panelWidth-1,Math.max(0,Math.floor(panelWidth*u))),
          Math.min(panelHeight-1,Math.max(0,Math.floor(panelHeight*v)))];
}
function brushCursor(e){
  const point=panelPoint(e,e.currentTarget),cursor=$('brushCursor');
  cursor.hidden=!point;
  if(point){
    cursor.style.left=(point[0]+.5)*100/panelWidth+'%';
    cursor.style.top=(point[1]+.5)*100/panelHeight+'%';
    cursor.style.width=(2*Number($('stampSize').value)+1)*100/panelWidth+'%';
    cursor.className=['Wing','Bars'].includes($('brush').value)?'stamp':'';
  }
  return point;
}
function brushMove(e){
  const drag=strokeDrag;
  if(!drag||drag.target!==e.currentTarget||drag.pointer!==e.pointerId||drag.coat!==coat)return;
  if(drag.mark&&drag.stroke)return;
  const point=brushCursor(e);
  if(!point){
    drag.stroke=null;
    $('brushHint').textContent='Choose a painted panel. Trim, badges and gaps are protected.';
    return;
  }
  const [x,y]=point,previous=drag.stroke;
  if(previous){
    const step=Math.hypot(previous.at(-2)-x,previous.at(-1)-y);
    if(step<1)return;
    // Avoid connecting unrelated islands when a drag crosses hidden space.
    if(drag.target===$('stage')&&step>42)drag.stroke=null;
  }
  const start=!drag.stroke;
  if(start){
    drag.stroke=[drag.tool,coat.ink,Number($('stampSize').value)];
    coat.strokes.push(drag.stroke);
  }
  drag.stroke.push(x,y);
  try{checkCoat(coat);}catch(err){
    drag.stroke.length-=2;
    if(start)coat.strokes.pop();
    $('brushHint').textContent=err.message;
    endBrush();
    return;
  }
  bakeCoat();
  refreshPanel();
  remember(drag.tool+' · '+coat.strokes.length,'brush');
  update();
}
function endBrush(){
  strokeDrag=null;
  journal.end();
}
function beginBrush(e){
  if(!coat||!e.isPrimary||e.button!==0||strokeDrag)return;
  if(e.currentTarget===$('stage')){
    if(state.modes==='Spin'){state.modes='Orbit';sync();}
    if(player?.playing)scrub(player.time);
  }
  e.currentTarget.setPointerCapture(e.pointerId);
  const tool=$('brush').value;
  strokeDrag={target:e.currentTarget,coat,tool,pointer:e.pointerId,mark:tool==='Wing'||tool==='Bars'};
  modelPaint(modelBrush);
  brushMove(e);
}
$('coatPanel').onpointerdown=beginBrush;
$('coatPanel').onpointermove=e=>strokeDrag?brushMove(e):brushCursor(e);
$('stage').onpointerleave=$('coatPanel').onpointerleave=()=>{$('brushCursor').hidden=true;};
$('coatPanel').onlostpointercapture=endBrush;
