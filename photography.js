// WMF-R005. One shadow catcher and one inspection program per workshop.
// Neither belongs to the asset hierarchy, the history or the GLB packer.
const floorPlane=new T.Mesh(new T.PlaneGeometry(5,5),new T.ShadowMaterial({opacity:.35,depthWrite:false}));
floorPlane.rotation.x=-Math.PI/2;
floorPlane.receiveShadow=true;
floorPlane.visible=false;
scene.add(floorPlane);
const inspection=new T.ShaderMaterial({
  toneMapped:false,
  uniforms:{
    layer:{value:0},tint:{value:null},wearColor:{value:false},
    paintedBase:{value:false},base:{value:null},hasMR:{value:false},mr:{value:null},
    rough:{value:0},metal:{value:0}
  },
  vertexShader:`
    attribute vec3 color;
    varying vec3 dye, n;
    varying vec2 tex;
    void main(){
      dye=color;
      n=normalMatrix*normal;
      tex=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec3 dye, n;
    varying vec2 tex;
    uniform int layer;
    uniform vec3 tint;
    uniform bool wearColor, paintedBase, hasMR;
    uniform sampler2D base, mr;
    uniform float rough, metal;
    void main(){
      if(layer==1){
        vec3 rgb=tint;
        if(wearColor)rgb*=dye;
        if(paintedBase)rgb*=texture2D(base,tex).rgb;
        gl_FragColor=linearToOutputTexel(vec4(rgb,1.));
      }else if(layer==4){
        gl_FragColor=vec4(normalize(n)*.5+.5,1.);
      }else{
        vec2 factors=vec2(rough,metal);
        if(hasMR)factors*=texture2D(mr,tex).gb;
        gl_FragColor=vec4(vec3(layer==2?factors.x:factors.y),1.);
      }
    }`
});
inspection.onBeforeRender=(renderer,world,cam,geometry,object)=>{
  const m=object.material,u=inspection.uniforms;
  u.layer.value=passes.indexOf(pass);
  u.tint.value=m.color;
  u.wearColor.value=m.vertexColors;
  u.paintedBase.value=Boolean(m.map);u.base.value=m.map;
  u.rough.value=m.roughness;u.metal.value=m.metalness;
  u.hasMR.value=Boolean(m.roughnessMap);u.mr.value=m.roughnessMap;
  inspection.uniformsNeedUpdate=true;
};
function renderPhoto(ctx,x,y,w,h,cam,model,mode,plate){
  const previous=scene.overrideMaterial;
  try{
    if(plate===undefined&&pass!=='Lit')scene.overrideMaterial=inspection;
    else if(lamps.floor&&key.castShadow&&(mode==='Orbit'||mode==='Spin')){
      const bounds=new T.Box3();
      model.updateMatrixWorld(true);
      for(const group of model.children)if(group.visible)bounds.expandByObject(group,true);
      floorPlane.position.y=bounds.min.y-.0005;
      floorPlane.visible=cam.position.y>floorPlane.position.y;
    }
    gl.setSize(w,h,false);
    gl.render(scene,cam);
    // ANGLE/GL can drop late material draws if we resize before the copy.
    gl.getContext?.().finish();
    ctx.clearRect(x,y,w,h);
    if(plate)ctx.drawImage(plate,x,y);
    else if(plate===undefined&&lamps.backdrop!=='Clear'){
      const colors=backdrops[lamps.backdrop];
      const grad=ctx.createRadialGradient(x+w*.48,y+h*.42,0,x+w*.48,y+h*.42,Math.hypot(w,h)*.56);
      grad.addColorStop(0,colors[0]);grad.addColorStop(1,colors[1]);
      ctx.fillStyle=grad;ctx.fillRect(x,y,w,h);
    }
    ctx.drawImage(gl.domElement,x,y);
  }finally{
    floorPlane.visible=false;scene.overrideMaterial=previous;
    // Release references to the last model's maps, including a discarded A.
    const u=inspection.uniforms;
    u.tint.value=u.base.value=u.mr.value=null;
  }
}

function applyLights(){
  const changed=key.castShadow!==(lamps.shadow!=='Off')||gl?.shadowMap.type!==shadowTypes[lamps.shadow];
  illuminate(lamps,gl);
  if(changed){
    for(const group of [root,pinned?.model,floorPlane])group?.traverse(o=>{
      if(o.material)o.material.needsUpdate=true;
    });
  }
  $('lighting').value=lamps.rig;
  $('reflect').disabled=!reflectReady||lamps.rig==='Original';
  $('reflect').checked=lamps.reflect;
  $('floor').checked=lamps.floor;
  $('floor').disabled=!key.castShadow;
  $('unavailable').hidden=reflectReady;
  for(const id of ['environment','shadow','backdrop'])$(id).value=lamps[id];
  for(const id of ['environment','rotation','strength'])$(id).disabled=!lamps.reflect;
  for(const id of Object.keys(ranges)){
    const v=lamps[id];
    $(id).value=v;
    $(id+'Out').textContent=id==='ev'?(v/10).toFixed(1):v+(['sun','rotation'].includes(id)?'°':'%');
  }
  $('canvasRow').dataset.paper=lamps.backdrop==='Paper';
  $('pass').value=pass;
  $('layerLabel').hidden=pass==='Lit';
  $('layerLabel').textContent=$('pass').selectedOptions?.[0].textContent;
  $('photoSize').value=photoSize;
  $('rate').value=rate;
  update();
}
function openStudio(open){
  $('studioPanel').hidden=$('studioTitle').hidden=!open;
  $('studioOpen').setAttribute('aria-expanded',open);
  showTurn();update();
}
function resetStudio(){
  lamps=lightingPreset();pass='Lit';photoSize='HD';rate=4;
  openStudio(false);applyLights();
}
$('studioOpen').onclick=()=>{openStudio(true);$('studioBack').focus();};
$('studioBack').onclick=()=>{openStudio(false);$('studioOpen').focus();};
$('studioReset').onclick=()=>{
  state.modes='Orbit';yaw=-.38;elevation=.229;zoom=1;
  selectDetail(detail,1);
  resetStudio();openStudio(true);sync();
};
$('lighting').onchange=()=>{
  const rig=$('lighting').value;
  // Preserve the custom key angle when comparing the four original lamp colours.
  if(!studioStyles[rig]&&!studioStyles[lamps.rig]){
    lamps.rig=rig;
    if(rig==='Original')lamps.reflect=false;
  }else lamps=lightingPreset(rig);
  if(!reflectReady)lamps.reflect=false;
  applyLights();
};
for(const id of Object.keys(ranges))$(id).oninput=()=>{
  lamps[id]=Number($(id).value);applyLights();
};
for(const id of ['shadow','backdrop','environment','reflect','floor'])$(id).onchange=()=>{
  lamps[id]=typeof lamps[id]==='boolean'?$(id).checked:$(id).value;
  applyLights();
};
$('pass').onchange=()=>{pass=$('pass').value;applyLights();};
$('photoSize').onchange=()=>{photoSize=$('photoSize').value;};
$('rate').onchange=()=>{rate=Number($('rate').value);};
function showTurn(){
  if($('studioPanel').hidden)return;
  const side=state.modes==='Side';
  for(const [id,v] of [['azimuth',yaw],['tilt',elevation]]){
    const angle=side?0:Math.round(v/radians);
    $(id).value=angle;$(id+'Out').textContent=angle+'°';
  }
  $('rotate').textContent=state.modes==='Spin'?'Pause':'Spin';
}
function moveOrbit(id,step=0){
  const value=Number($(id).value)*radians;
  if(state.modes==='Side')yaw=elevation=0;
  if(step)yaw=wrapAngle(yaw+step*Math.PI/4);
  else if(id==='azimuth')yaw=value;
  else elevation=value;
  state.modes='Orbit';sync();
}
for(const id of ['azimuth','tilt'])$(id).oninput=()=>moveOrbit(id);
$('previousView').onclick=()=>moveOrbit('azimuth',-1);
$('nextView').onclick=()=>moveOrbit('azimuth',1);
$('rotate').onclick=()=>{
  if(state.modes==='Side')yaw=elevation=0;
  state.modes=state.modes==='Spin'?'Orbit':'Spin';sync();
};

function freezeShot(){
  if(player?.blend)throw RangeError('Wait for the transition or scrub to a pose first.');
  if(player?.playing)scrub(player.time);
  if(state.modes==='Spin'){state.modes='Orbit';sync();}
}
function restoreShot(value){
  if(value.lighting.reflect&&!reflectReady)throw RangeError('Reflections unavailable on this device.');
  restoreDesign(value.design,'Load shot');
  if(value.version>=2)selectDetail(value.detail,value.distance);
  if(value.pose){seekMotion(value.pose.clip,value.pose.time);showClip();}
  lamps={...value.lighting};pass=value.pass;rate=value.rate;photoSize=value.photoSize;
  state.modes=value.view.mode;
  ({yaw,elevation,zoom}=value.view);
  if(value.version===3){
    eco=value.eco;
    openPreview({...value.presentation});
  }else openStudio(true);
  applyLights();sync();
}
$('saveShot').onclick=()=>{
  try{
    freezeShot();
    const data=JSON.stringify(checkShot(studioShot()))+'\n';
    saveBlob(new Blob([data],{type:'application/json'}),designName()+'.studio.json');
  }catch(e){note(e.message,true);}
};
$('loadShot').onclick=()=>$('presetFile').click();
function photograph(sheet){
  if(!gl||gl.getContext().isContextLost())return note('Photo unavailable · WebGL 2 required',true);
  const {width,height}=gl.domElement;
  try{
    freezeShot();
    const [w,h]=sheet?[640,360]:photoSizes[photoSize];
    const canvas=document.createElement('canvas');
    canvas.width=sheet?4*w:w;canvas.height=sheet?2*h:h;
    const ctx=canvas.getContext('2d'),mode=state.modes;
    if(!ctx)throw Error('Canvas unavailable');
    const views=sheet?turntable(mode==='Side'?0:yaw,mode==='Side'?0:elevation):[camera(mode,w/h)];
    views.forEach((cam,i)=>{
      renderPhoto(ctx,i%4*w,Math.floor(i/4)*h,w,h,cam,root,sheet?'Orbit':mode);
      const gpu=gl.getContext();
      if(gpu.isContextLost())throw Error('WebGL context lost');
      if(gpu.drawingBufferWidth!==w||gpu.drawingBufferHeight!==h)throw Error('Photo size unavailable');
    });
    const name=[designName()+detailSuffix(),lamps.rig,pass,sheet?'Turntable':mode].join('-')+'.png';
    canvas.toBlob(blob=>{
      if(blob)saveBlob(blob,name);
      else note('PNG encoding failed',true);
    },'image/png');
  }catch(e){note('Cannot capture · '+e.message,true);}
  finally{gl.setSize(width,height,false);update();}
}
$('photo').onclick=()=>photograph(false);
$('sheet').onclick=()=>photograph(true);
