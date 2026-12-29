// Test hook only. Compare decoded meshes with the live workshop, including
// texture coordinates, vertex paint, interpolated poses and rendered pixels.
const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
sheet.width=1468;sheet.height=1416;
ctx.fillStyle='#10171b';ctx.fillRect(0,0,sheet.width,sheet.height);
function line(text,x,y,font,colour='#f2f4ec'){
  ctx.fillStyle=colour;ctx.font=font;ctx.fillText(text,x,y);
}
line('WMF–R008    /    THE INTERCHANGE',34,44,'bold 18px monospace','#ff9568');
line('Foundry',34,91,'bold 32px Arial');
line('Reopened GLB   /   Three.js r169',744,91,'bold 32px Arial');
function comparePair(asset,liveCam,reopenCam,w,h,row,title){
  const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace});
  function draw(cam,x){
    key.shadow.needsUpdate=true;
    gl.setRenderTarget(target);
    gl.render(scene,cam);
    gl.setRenderTarget(null);
    const pixels=new Uint8Array(w*h*4);
    gl.readRenderTargetPixels(target,0,0,w,h,pixels);
    if(!pixels.some(v=>v))throw Error('Empty render target');
    if(row!==undefined){
      const tile=document.createElement('canvas');
      tile.width=w;tile.height=h;
      const frame=new ImageData(w,h);
      for(let j=0;j<h;j++)frame.data.set(pixels.subarray(4*w*j,4*w*(j+1)),4*w*(h-j-1));
      tile.getContext('2d').putImageData(frame,0,0);
      const top=145+row*419;
      const wash=ctx.createRadialGradient(x+w/2,top+h/2,8,x+w/2,top+h/2,w*.64);
      wash.addColorStop(0,'#536671');wash.addColorStop(1,'#202d33');
      ctx.fillStyle=wash;ctx.fillRect(x,top,w,h);
      ctx.drawImage(tile,x,top);
    }
    return pixels;
  }
  const before=draw(liveCam,34);
  scene.remove(root);scene.add(asset.scene);
  const after=draw(reopenCam,744);
  scene.remove(asset.scene);scene.add(root);target.dispose();
  let peak=0,sum=0;
  for(let i=0;i<before.length;i++){
    const delta=Math.abs(after[i]-before[i]);peak=Math.max(peak,delta);sum+=delta;
  }
  if(row!==undefined){
    line(title,34,132+row*419,'bold 17px monospace','#b3d7d4');
    line('Mean absolute RGBA difference   '+(sum/before.length).toFixed(5)+' / 255',
      744,132+row*419,'16px monospace','#adc1c6');
  }
  return {w,h,peak,mean:sum/before.length};
}
window.proofPackage=async({wmf,item,bytes,poses,row,title})=>{
  cancelAnimationFrame(token);
  const source=wmf.source;
  applyDesign(source.design??source,true);
  selectDetail(item.level);
  setModel();
  illuminate(lightingPreset(),gl);
  const {GLTFLoader}=await import('loader');
  const asset=await new GLTFLoader().parseAsync(Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)).buffer,'');
  const resources=new Set(),parts=wmf.levels[item.level].parts;
  let count=0;
  for(const name of Object.keys(parts)){
    const original=root.getObjectByName(name);
    asset.scene.getObjectByName(name).traverse(m=>{
      if(!m.isMesh)return;
      m.castShadow=m.receiveShadow=true;
      const mat=m.material;
      const live=original.children.find(o=>o.material.name===mat.name);
      for(const k of ['roughness','metalness','vertexColors'])if(mat[k]!==live.material[k])throw Error(name+' '+k);
      if(!mat.color.equals(live.material.color))throw Error(name+' base colour');
      for(const k of ['map','roughnessMap','metalnessMap'])if(mat[k]){
        if(!live.material[k]||mat[k].colorSpace!==live.material[k].colorSpace||mat[k].flipY)throw Error(k);
        resources.add(mat[k]);
      }else if(live.material[k])throw Error('Missing '+k);
      const g=live.geometry,other=m.geometry;
      for(const key of ['index','position','normal',...(mat.map?['uv']:[]),...(mat.vertexColors?['color']:[])]){
        const a=key==='index'?g.index:g.attributes[key];
        const b=key==='index'?other.index:other.attributes[key];
        if(a.normalized!==b.normalized||a.array.length!==b.array.length||
          a.array.some((v,i)=>v!==b.array[i]))throw Error(name+' '+key);
      }
      count+=other.index.count/3;
      resources.add(other);resources.add(mat);
    });
  }
  if(count!==wmf.levels[item.level].triangles)throw Error('Wrong triangle count');
  const mixer=new T.AnimationMixer(asset.scene);
  let peak=0,matrices=0;
  function seek(clip,time){
    mixer.stopAllAction();
    const action=mixer.clipAction(asset.animations.find(a=>a.name===clip));
    action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
    mixer.setTime(time);
    asset.scene.updateMatrixWorld(true);
  }
  if(asset.animations.length!==(item.motion?4:0))throw Error('Clip count');
  if(item.motion)for(const [clip,samples] of Object.entries(poses))for(const {seconds,parts} of samples){
    seek(clip,seconds);
    for(const [part,columns] of Object.entries(parts)){
      const actual=asset.scene.getObjectByName(part).matrixWorld.elements;
      columns.forEach((v,i)=>peak=Math.max(peak,Math.abs(actual[i]-v)));
      matrices++;
    }
  }
  const renders={};
  if(row!==undefined){
    if(item.motion){
      seek(source.pose.clip,source.pose.time);
      seekMotion(source.pose.clip,source.pose.time);
    }
    const cam=camera('Orbit',700/370,viewFrame(),{yaw:-.38,elevation:.229,zoom:1.06,distance:1});
    renders.orbit=comparePair(asset,cam,cam,700,370,row,title);
    if(wmf.camera){
      const recipe=wmf.camera,[width,height]=recipe.viewport;
      const imported=applyViewCamera(new T.PerspectiveCamera(),recipe.rig,width/height,recipe.travel,recipe.phase);
      renders.camera=comparePair(asset,viewCamera(viewFrame(),source.presentation),imported,
        Math.round(width*recipe.scale),Math.round(height*recipe.scale));
    }
  }
  mixer.stopAllAction();mixer.uncacheRoot(asset.scene);
  for(const resource of resources)resource.dispose();
  return {peak,matrices,renders};
};
window.sheetURL=()=>sheet.toDataURL('image/jpeg',.95);
