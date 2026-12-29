// Loaded only in disposable copies. Read back actual GL pixels synchronously
// before the compositor discards the drawing buffer.
const gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
window.probe=async refs=>{
  let peak=0;
  const compare=(a,b)=>{
    for(let i=0;i<16;i++)peak=Math.max(peak,Math.abs(a[i]-b[i]));
  };
  for(const [key,ref] of Object.entries(refs)){
    await sample(key);
    if(api.asset.triangles!==ref.triangles)throw Error('Lost geometry');
    for(const [i,t] of [0,.5,1].entries())compare(api.render(16/9,t).vp,ref.cameras[i]);
    for(const {name,seconds,transforms} of ref.poses){
      const {world}=api.render(16/9,0,name,seconds);
      for(const [name,matrix] of Object.entries(transforms))
        compare(world[api.asset.order.find(n=>n.name===name).i],matrix);
    }
  }
  if(!(peak<2e-5))throw Error('Unexpected transform delta '+peak);
  return {peak,renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)};
};
window.capture=async ({key,travel,clip=null,time=0,width=832,height=468})=>{
  await sample(key);
  canvas.width=width;canvas.height=height;
  api.render(width/height,travel,clip,time);
  const pixels=new Uint8Array(width*height*4);
  gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  if(gl.getError())throw Error('Readback failed');
  const output=document.createElement('canvas');
  output.width=width;output.height=height;
  const c=output.getContext('2d'),layer=c.createImageData(width,height);
  const mask=new Uint8Array(Math.ceil(width*height/8));
  let gold=0,blue=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const k=(height-y-1)*width+x,i=y*width+x;
    if(pixels[k*4+3]>=128)mask[i>>3]|=1<<(i%8);
    // Inside Kingfisher's upper fork, away from the enamel and trim.
    if(key==='Kingfisher'&&x>=278&&x<334&&y>=159&&y<198){
      const [r,g,b]=pixels.subarray(4*k,4*k+3);
      if(r>140&&g>90&&r>b+60)gold++;
      if(b>r+40)blue++;
    }
    for(let j=0;j<4;j++)layer.data[4*i+j]=pixels[k*4+j];
  }
  c.putImageData(layer,0,0);
  c.globalCompositeOperation='destination-over';
  if(travel===null){
    const gradient=c.createRadialGradient(width/2,height/2,10,width/2,height/2,width*.56);
    gradient.addColorStop(0,'#465760');gradient.addColorStop(1,'#152128');
    c.fillStyle=gradient;c.fillRect(0,0,width,height);
  }else{
    const plate=document.createElement('canvas');
    plate.width=width;plate.height=height;
    drawBackplate(plate.getContext('2d'),'Quay',68,width/height);
    c.drawImage(plate,0,0);
  }
  return {mask:btoa(String.fromCharCode(...mask)),image:output.toDataURL('image/jpeg',.95),gold,blue};
};
window.churn=async count=>{
  // Drive the same owner used by the page at a smaller drawing size. Only
  // the shared client context and its built-in default objects should remain.
  const data=Object.fromEntries(Object.entries(samples).map(([k,r])=>[k,Uint8Array.from(atob(r.glb),c=>c.charCodeAt(0))]));
  const keys=Object.keys(data),live={},times=[];
  canvas.width=320;canvas.height=180;
  const stats=()=>JSON.stringify(window.inventory());
  async function draw(key){
    await api.open(data[key]);
    api.render(16/9,0,'Inspect',1.25);
    if(gl.getError())throw Error('Draw failed');
  }
  for(const key of keys)await draw(key);
  api.clear();
  const empty=stats();
  let seed=10;
  for(let i=0;i<count;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const key=keys[seed%keys.length],start=performance.now();
    await draw(key);
    times.push(performance.now()-start);
    const n=stats();
    live[key]??=n;
    if(live[key]!==n)throw Error(key+' changed from '+live[key]+' to '+n+' at '+i);
    if(i%9===8||i===count-1){
      api.clear();
      if(stats()!==empty)throw Error('After release '+stats()+' expected '+empty);
    }
  }
  // Race two decodes, then cancel one during image creation.
  const slow=api.open(data.Tern);
  await Promise.resolve();
  await api.open(data.Kestrel);
  if(await slow||api.asset.id!=='Kestrel-C9')throw Error('A superseded decode won');
  const closing=api.open(data.Tern);
  await Promise.resolve();
  api.clear();
  if(await closing||stats()!==empty)throw Error('Cancelled decode retained resources');
  times.sort((a,b)=>a-b);
  return {count,empty:JSON.parse(empty),live:Object.fromEntries(Object.entries(live).map(([k,n])=>[k,JSON.parse(n)])),
    median:times[Math.floor(count/2)],p95:times[Math.ceil(count*.95)-1],max:times.at(-1)};
};
window.recover=()=>{
  const ext=gl.getExtension('WEBGL_lose_context');
  canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),150),{once:true});
  ext.loseContext();
};
