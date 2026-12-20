const view = new DataView(data.buffer), jsonLen = view.getUint32(12,true);
const doc = JSON.parse(new TextDecoder().decode(data.subarray(20,20+jsonLen)));
const bin = 28+jsonLen;
const finishes = {
  'Dune':['#b79e78','#7c684c'],'Basalt':['#50585e','#313941'],
  'Lichen':['#818464','#54593d'],'Frost':['#d0d2cb','#8d9597'],'Oxide':['#b65232','#743527']
};
const defaults={stock:'Field',optic:'Reflex',front:'Short',swatches:'Dune',modes:'Orbit'};
const state={...defaults};
const options=['Field','PDW','Reflex','Irons','Short','Sleeve'];
const active=name=>!options.includes(name)||[state.stock,state.optic,state.front].includes(name);
const $=id=>document.getElementById(id);
function pigment(m){
  const i=['Cerakote','Trim'].indexOf(m.name);
  return i<0?m.pbrMetallicRoughness.baseColorFactor.slice(0,3):new T.Color(finishes[state.swatches][i]).toArray();
}
// Compact each chosen Blender mesh, with fresh indices and four-byte aligned views.
function pack(){
  const j={asset:{version:'2.0',generator:'QSOL-IMC / WMF-001A · Kestrel C9'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[]};
  const blocks=[],used=new Map();let length=0;
  function add(i){
    const a=doc.accessors[i], b=doc.bufferViews[a.bufferView];
    const offset=bin+(b.byteOffset||0);
    blocks.push([length,data.subarray(offset,offset+b.byteLength)]);
    j.bufferViews.push({...b,byteOffset:length});length=(length+b.byteLength+3)&~3;
    return j.accessors.push({...a,bufferView:j.bufferViews.length-1})-1;
  }
  for(const n of doc.nodes.filter(n=>active(n.name))){
    const mesh=doc.meshes[n.mesh];
    const primitives=mesh.primitives.map(p=>{
      if(!used.has(p.material)){
        const m=doc.materials[p.material];
        used.set(p.material,j.materials.push({...m,pbrMetallicRoughness:{...m.pbrMetallicRoughness,baseColorFactor:[...pigment(m),1]}})-1);
      }
      return {attributes:{POSITION:add(p.attributes.POSITION),NORMAL:add(p.attributes.NORMAL)},indices:add(p.indices),material:used.get(p.material)};
    });
    j.scenes[0].nodes.push(j.nodes.length);
    j.nodes.push({name:n.name,mesh:j.meshes.push({name:mesh.name,primitives})-1});
  }
  j.buffers.push({byteLength:length});
  const bytes=new TextEncoder().encode(JSON.stringify(j)),size=(bytes.length+3)&~3;
  const out=new Uint8Array(28+size+length), v=new DataView(out.buffer);
  [0x46546c67,2,out.length,size,0x4e4f534a].forEach((x,i)=>v.setUint32(i*4,x,true));
  out.fill(32,20,20+size);out.set(bytes,20);
  v.setUint32(20+size,length,true);v.setUint32(24+size,0x004e4942,true);
  for (const [p,buf] of blocks)out.set(buf,28+size+p);
  return out;
}
const scene=new T.Scene(), root=new T.Group();scene.add(root);
const materials=doc.materials.map(m=>new T.MeshStandardMaterial({name:m.name,color:new T.Color(...pigment(m)),metalness:m.pbrMetallicRoughness.metallicFactor,roughness:m.pbrMetallicRoughness.roughnessFactor}));
function attr(i){
  const a=doc.accessors[i],b=doc.bufferViews[a.bufferView],n=a.type==='VEC3'?3:1;
  const Type={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array}[a.componentType];
  return new T.BufferAttribute(new Type(data.buffer,bin+(b.byteOffset||0)+(a.byteOffset||0),a.count*n),n);
}
for (const node of doc.nodes){
  const group=new T.Group();root.add(group);group.name=node.name;
  for (const p of doc.meshes[node.mesh].primitives){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',attr(p.attributes.POSITION));geo.setAttribute('normal',attr(p.attributes.NORMAL));geo.setIndex(attr(p.indices));
    const obj=new T.Mesh(geo,materials[p.material]);obj.castShadow=obj.receiveShadow=true;group.add(obj);
  }
}
const sky=new T.HemisphereLight(0xf4faff,0xc4c9da,1.35);scene.add(sky);
function light(x,y,z,c,k){
  const l=new T.DirectionalLight(c,k);l.position.set(x,y,z);scene.add(l);return l;
}
const key=light(-1,1,0,0xfff1da,3.3);
key.castShadow=true;key.shadow.mapSize.set(1536,1536);
Object.assign(key.shadow.camera,{near:.05,far:5,left:-.56,right:.56,top:.56,bottom:-.56});key.shadow.camera.updateProjectionMatrix();
key.shadow.normalBias=.00032;key.shadow.bias=-.0001;
light(.9,.8,-.4,0xc6e7ff,4.1);light(-.4,.32,1,0xfff8f3,1.36);
let yaw=-.38,elevation=.229,zoom=1,eco=false,preview='Hip',drag=null;
let centre=0,span=0;
function camera(mode,a){
  const c=new T.PerspectiveCamera(32,a,.002,12);
  if(mode==='Hip'||mode==='ADS'){
    const ads=mode==='ADS';
    c.fov=ads?40:58;
    if(ads){c.position.set(0,state.optic==='Reflex'?.0945:.0877,.294);}
    else {c.position.set(-.103,.142,.287);c.lookAt(-.039,.105,-.408);}
  }else{
    const side=mode==='Side',t=side?0:yaw,h=side?0:elevation;
    const r=(Math.max(span*1.21/a,.485)/(2*Math.tan(c.fov*Math.PI/360))+.055)/zoom;
    c.position.set(-r*Math.cos(t)*Math.cos(h),-.028+r*Math.sin(h),centre+r*Math.sin(t)*Math.cos(h));
    c.lookAt(0,-.028,centre);
  }
  c.updateProjectionMatrix();c.updateMatrixWorld();return c;
}
function setModel(){
  let count=0;
  for(const g of root.children){
    g.visible=active(g.name);
    if(g.visible)for(const m of g.children)count+=m.geometry.index.count/3;
  }
  const box=new T.Box3();
  for(const group of root.children)if(group.visible)box.expandByObject(group);
  const start=box.min.z,end=box.max.z;
  centre=(start+end)/2;span=end-start;
  materials.forEach((m,i)=>m.color.fromArray(pigment(doc.materials[i])));
  return count;
}
// UI
let gl;
try{
  gl=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
  gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.21;
}catch(err){$('status').textContent='WebGL 2 unavailable · GLB export still works';}
const surfaces=['stage','preview'].map(id=>$(id));
function draw(canvas,mode){
  if(!gl)return;
  const factor=Math.min(devicePixelRatio,1.75)*(eco?.65:1);
  const w=Math.max(1,Math.round(canvas.clientWidth*factor)),h=Math.max(1,Math.round(canvas.clientHeight*factor));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  gl.setSize(w,h,false);gl.render(scene,camera(mode,w/h));
  const ctx=canvas.getContext('2d');ctx.clearRect(0,0,w,h);ctx.drawImage(gl.domElement,0,0);
}
let token=0,prev=0,refresh=true;
function update(both=true){
  refresh=refresh||both;
  if(!token)token=requestAnimationFrame(paint);
}
function paint(now){
  token=0;
  if(state.modes==='Spin'){yaw+=Math.min(.08,(now-prev)/1000)*.48;update(false);}
  prev=now;
  if(refresh){draw(surfaces[1],preview);refresh=false;}
  draw(surfaces[0],state.modes);
  if(gl)$('status').textContent='Offline  /  WebGL 2  /  '+surfaces[0].width+' × '+surfaces[0].height;
}
function sync(){
  const count=setModel();
  for(const k of Object.keys(defaults)){
    for(const b of $(k).querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.id===state[k]);
  }
  $('variant').textContent=[state.stock==='PDW'?'Compact':'Field',state.optic==='Irons'?'Open':'Reflex',state.front==='Sleeve'?'Sleeved':'Short'].join('  /  ');
  $('finish').textContent=state.swatches;
  $('eco').setAttribute('aria-pressed',eco);
  $('stats').textContent=count.toLocaleString('en-AU')+' triangles · 8 meshes';
  $('swap').textContent=preview==='Hip'?'HIP → ADS':'ADS → HIP';
  $('dot').hidden=!['Hip','ADS'].includes(state.modes);
  $('hint').textContent=({Hip:'First person   /   Hip',ADS:'First person   /   Sight picture',Spin:'Drag to stop',Side:'Side profile   ·   Scroll to zoom'})[state.modes]||'Drag to orbit   ·   Scroll to zoom';
  update();
}
for(const [name,[sw]] of Object.entries(finishes)){
  const b=document.createElement('button');b.style.setProperty('--sw',sw);b.title=name;b.setAttribute('aria-label',name);b.dataset.id=name;$('swatches').appendChild(b);
}
for(const k of Object.keys(defaults))for(const b of $(k).querySelectorAll('button')){
  b.onclick=()=>{state[k]=b.dataset.id;if(k==='modes')zoom=1;sync();};
}
$('sun').oninput=()=>{
  const a=Number($('sun').value)*Math.PI/180;key.position.set(-Math.cos(a),.91,Math.sin(a));update();
};
$('eco').onclick=()=>{eco=!eco;sync();};
$('swap').onclick=()=>{preview=preview==='Hip'?'ADS':'Hip';sync();};
$('reset').onclick=()=>{
  Object.assign(state,defaults);zoom=1;yaw=-.38;elevation=.229;eco=false;preview='Hip';
  $('sun').value=-36;$('sun').oninput();sync();
};
$('save').onclick=()=>{
  const url=URL.createObjectURL(new Blob([pack()],{type:'model/gltf-binary'}));
  const a=document.createElement('a');a.href=url;a.download=['Kestrel-C9',state.stock,state.optic,state.front,state.swatches].join('-')+'.glb';
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
};
const stage=surfaces[0];
stage.onpointerdown=e=>{
  if(['Hip','ADS'].includes(state.modes))return;
  stage.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];
  if(state.modes==='Side')yaw=elevation=0;
  state.modes='Orbit';sync();
};
stage.onpointermove=e=>{
  if(!drag||!stage.hasPointerCapture(e.pointerId))return;
  yaw-=(e.clientX-drag[0])*.009;elevation=Math.max(-1.48,Math.min(1.48,elevation+(e.clientY-drag[1])*.009));
  drag=[e.clientX,e.clientY];update(false);
};
stage.onlostpointercapture=()=>drag=null;
stage.addEventListener('wheel',e=>{
  if(['Hip','ADS'].includes(state.modes))return;
  e.preventDefault();zoom=Math.max(.74,Math.min(2.3,zoom*Math.exp(-e.deltaY*.001)));update(false);
},{passive:false});
window.addEventListener('resize',()=>update());
$('reset').onclick();
