// Test-only closure, appended to a temporary copy of the installed workshop.
window.capture=async ({name,stock,mode,scale,samples})=>{
  choose(name);
  resetView();
  if(stock)state.stock=stock;
  setModel();
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
  const device=gl.getContext(),canvas=document.createElement('canvas');
  const w=canvas.width=1280*scale/100,h=canvas.height=720*scale/100;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const view=viewFrame();
  if(name==='Kestrel')Object.assign(view,{centre:0,span:.82});
  const cam=camera(mode,w/h,view,{yaw:-.38,elevation:.229,zoom:1,distance:1});
  const pixel=new Uint8Array(4);
  function frame(){
    renderPhoto(ctx,0,0,w,h,cam,root,mode);
    device.readPixels(0,0,1,1,device.RGBA,device.UNSIGNED_BYTE,pixel);
  }
  frame();frame();
  const times=[];
  for(let i=0;i<samples;i++){
    const start=performance.now();
    frame();
    times.push(performance.now()-start);
  }
  const {calls,triangles}=gl.info.render;
  // Hip and ADS may cull complete primitives outside the viewing frustum.
  if(device.getError()||!triangles||(['Orbit','Side'].includes(mode)&&triangles!==geometryStats().triangles))
    throw Error('Incomplete draw '+[name,mode,triangles,geometryStats().triangles]);
  const rgba=ctx.getImageData(0,0,w,h).data;
  let area=0;
  for(let k=3;k<rgba.length;k+=4)area+=rgba[k]>=128;
  if(area<1000)throw Error('Missing foreground');
  const centreAlpha=rgba[(h/2*w+w/2)*4+3];
  if(mode==='ADS'&&centreAlpha!==0)throw Error('Sight centre covered at '+name+' '+scale);
  const bg=ctx.createRadialGradient(w*.5,h*.47,1,w*.5,h*.47,w*.54);
  bg.addColorStop(0,'#485c67');bg.addColorStop(1,'#17232c');
  ctx.globalCompositeOperation='destination-over';
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  times.sort((a,b)=>a-b);
  const bytes=pack();
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return {id:modelName(),preset:design(),stats:geometryStats(),glbBytes:bytes.length,
    glbSHA256:[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join(''),
    lighting:lamps,exposure:gl.toneMappingExposure,
    camera:{eye:cam.position.toArray(),rotation:cam.quaternion.toArray(),fov:cam.fov,w,h},
    area,centreAlpha,calls,triangles,ms:samples?{samples,median:(times[14]+times[15])/2,p95:times[28],max:times.at(-1)}:null,
    renderer:device.getParameter(device.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
    image:canvas.toDataURL('image/jpeg',.94)};
};
