// Each family owns its visible parts, paint roles, defaults and framing.
const shared={
  Basalt:['#50585e','#313941'],Lichen:['#818464','#54593d'],
  Frost:['#d0d2cb','#8d9597'],Oxide:['#b65232','#743527']
};
const catalogue={
  Kestrel:{
    series:'C9',category:'01 / Compact carbine',base:['Body','Grip','Magazine','Fore','Bridge'],
    choices:{stock:{Field:'Field',PDW:'Compact'},optic:{Reflex:'Reflex',Irons:'Open'},front:{Short:'Short',Sleeve:'Sleeved'}},
    finishes:{Dune:['#b79e78','#7c684c'],...shared},roles:['Cerakote','Trim'],
    defaults:{stock:'Field',optic:'Reflex',front:'Short',swatches:'Dune'},
    hip:[[-.103,.142,.287],[-.039,.105,-.408]],ads:{Reflex:.0945,Irons:.0877},eye:.294,
    pivot:-.028,fit:.485
  },
  Tern:{
    series:'P4',category:'02 / Rescue sidearm',base:['Frame','Grip','Shell'],
    choices:{optic:{Low:'Low',Halo:'Halo'},front:{Stub:'Stub',Sweep:'Sweep'}},
    finishes:{Porcelain:['#e3dfcc','#84959b'],...shared},roles:['coat','edge'],
    defaults:{optic:'Halo',front:'Sweep',swatches:'Porcelain'},
    hip:[[-.105,.164,.385],[-.043,.115,-.24]],ads:{Halo:.116,Low:.096},eye:.386,
    pivot:-.022,fit:.55
  },
  Swift:{
    series:'S6',category:'03 / Flood rescue',profile:'Rear brace',base:['Hull','Grip','Spine'],
    choices:{optic:{Blade:'Blade',Arch:'Arch'},front:{Loop:'Loop',Fin:'Fin'}},
    finishes:{Porcelain:['#e3dfcc','#84959b'],...shared},roles:['coat','edge'],
    defaults:{optic:'Arch',front:'Loop',swatches:'Porcelain'},
    hip:[[-.116,.176,.401],[-.044,.126,-.25]],ads:{Arch:.120,Blade:.101},eye:.402,
    pivot:-.023,fit:.56
  },
  Heron:{
    series:'H8',category:'04 / Rescue foam',profile:'Rear brace',base:['Keel','Grip','Cowl'],
    choices:{optic:{Fork:'Fork',Beacon:'Beacon'},front:{Sled:'Sled',Shield:'Shield'}},
    finishes:{Porcelain:['#e3dfcc','#84959b'],...shared},roles:['coat','edge'],
    defaults:{optic:'Beacon',front:'Sled',swatches:'Porcelain'},
    hip:[[-.124,.181,.424],[-.046,.126,-.27]],ads:{Beacon:.114,Fork:.099},eye:.415,
    pivot:-.023,fit:.56
  },
  Osprey:{
    series:'R7',category:'05 / Signal survey',profile:'Rear brace',base:['Spine','Grip','Bow'],
    choices:{optic:{Notch:'Notch',Crown:'Crown'},front:{Arc:'Arc',Mantle:'Mantle'}},
    finishes:{Porcelain:['#e3dfcc','#84959b'],...shared},roles:['coat','edge'],
    defaults:{optic:'Crown',front:'Arc',swatches:'Porcelain'},
    hip:[[-.12,.177,.42],[-.048,.122,-.26]],ads:{Crown:.114,Notch:.098},eye:.413,
    pivot:-.023,fit:.55
  },
  Puffin:{
    series:'P6',category:'06 / Tide lantern',profile:'Rear brace',base:['Body','Grip','Lamp'],
    choices:{optic:{Reed:'Reed',Lantern:'Lantern'},front:{Bail:'Bail',Float:'Float'}},
    finishes:{Porcelain:['#e3dfcc','#84959b'],...shared},roles:['coat','edge'],
    defaults:{optic:'Lantern',front:'Bail',swatches:'Porcelain'},
    hip:[[-.122,.18,.415],[-.044,.118,-.26]],ads:{Lantern:.114,Reed:.098},eye:.410,
    pivot:-.021,fit:.56
  },
  Kingfisher:{
    series:'K7',category:'07 / Echo scanner',profile:'Rear brace',base:['Chassis','Grip','Fork'],
    choices:{optic:{Skim:'Skim',Vault:'Vault'},front:{Stirrup:'Stirrup',Pod:'Pod'}},
    finishes:{Porcelain:['#e3dfcc','#84959b'],...shared},roles:['coat','edge'],
    defaults:{optic:'Vault',front:'Stirrup',swatches:'Porcelain'},
    hip:[[-.124,.18,.420],[-.046,.117,-.26]],ads:{Vault:.114,Skim:.098},eye:.410,
    pivot:-.021,fit:.56
  },
  Ibis:{
    series:'I8',category:'08 / Wind reader',profile:'Rear brace',base:['Shell','Grip','Vanes'],
    choices:{optic:{Sill:'Sill',Canopy:'Canopy'},front:{Kite:'Kite',Keel:'Keel'}},
    finishes:{Porcelain:['#e3dfcc','#84959b'],...shared},roles:['coat','edge'],
    defaults:{optic:'Canopy',front:'Kite',swatches:'Porcelain'},
    hip:[[-.124,.18,.420],[-.046,.117,-.26]],ads:{Canopy:.114,Sill:.098},eye:.410,
    pivot:-.024,fit:.56
  },
  Peregrine:{
    series:'S9',category:'09 / Alpine sniper rifle',profile:'Stock',base:['Chassis','Grip','Shroud'],
    choices:{optic:{Prism:'Prism',Meridian:'Meridian'},front:{Truss:'Truss',Glacier:'Glacier'}},
    finishes:{Porcelain:['#e3dfcc','#84959b'],...shared},roles:['coat','edge'],
    defaults:{optic:'Meridian',front:'Truss',swatches:'Porcelain'},
    hip:[[-.124,.18,.420],[-.046,.117,-.26]],ads:{Meridian:.085,Prism:.070},eye:.410,
    pivot:.005,fit:.49
  }
};
const state={},scene=new T.Scene();
let family,spec,doc,bin,data,root,materials,finishes,coatUV;
const selected=()=>Object.keys(spec.choices).map(k=>state[k]);
const active=name=>spec.base.includes(name)||selected().includes(name);
const modelName=()=>family+'-'+spec.series;
const filename=()=>[modelName(),...selected(),state.swatches].join('-')+'.glb';
const $=id=>document.getElementById(id);
function pigment(m){
  const i=spec.roles.indexOf(m.name);
  const skin=liveries.get(state.swatches);
  if(skin&&i>=0)return i===0?[1,1,1]:new T.Color(skin.trim).toArray();
  return i<0||state.swatches==='Porcelain'?(m.pbrMetallicRoughness.baseColorFactor??[1,1,1,1]).slice(0,3):new T.Color(finishes[state.swatches][i]).toArray();
}
// Compact each chosen Blender mesh, with fresh indices and four-byte aligned views.
function surface(m){
  const skin=m.name===spec.roles[0]&&liveries.get(state.swatches);
  const pbr={...m.pbrMetallicRoughness,baseColorFactor:[...pigment(m),1]};
  if(skin)Object.assign(pbr,{roughnessFactor:skin.roughness,metallicFactor:skin.metalness,baseColorTexture:{index:0}});
  return pbr;
}
function pack(){
  const skin=liveries.get(state.swatches);
  const j={asset:{version:'2.0',generator:'QSOL-IMC / '+(skin?'WMF-003A':'WMF-002H')+' · '+modelName()},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[]};
  const blocks=[],used=new Map();let length=0;
  function append(bytes,props={}){
    blocks.push([length,bytes]);
    const index=j.bufferViews.push({...props,buffer:0,byteOffset:length,byteLength:bytes.length})-1;
    length=(length+bytes.length+3)&~3;
    return index;
  }
  if(skin){
    j.images=[{name:state.swatches,mimeType:'image/png',bufferView:append(skin.png)}];
    j.samplers=[{magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071}];
    j.textures=[{source:0,sampler:0}];
  }
  function add(i){
    const a=doc.accessors[i], b=doc.bufferViews[a.bufferView];
    const offset=bin+(b.byteOffset||0);
    const bufferView=append(data.subarray(offset,offset+b.byteLength),b);
    return j.accessors.push({...a,bufferView})-1;
  }
  for(const n of doc.nodes.filter(n=>active(n.name))){
    const mesh=doc.meshes[n.mesh];
    const primitives=mesh.primitives.map(p=>{
      if(!used.has(p.material)){
        const m=doc.materials[p.material];
        used.set(p.material,j.materials.push({...m,doubleSided:false,pbrMetallicRoughness:surface(m)})-1);
      }
      const attributes={POSITION:add(p.attributes.POSITION),NORMAL:add(p.attributes.NORMAL)};
      if(skin&&coatUV.has(p)){
        const uv=coatUV.get(p);
        const bufferView=append(new Uint8Array(uv.array.buffer),{target:34962});
        attributes.TEXCOORD_0=j.accessors.push({bufferView,componentType:5126,type:'VEC2',count:uv.count})-1;
      }
      return {attributes,indices:add(p.indices),material:used.get(p.material)};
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
function restore(){
  for(const key of Object.keys(state))delete state[key];
  Object.assign(state,spec.defaults,{modes:'Orbit'});
}
function choose(name){
  if(root){
    scene.remove(root);
    root.traverse(obj=>obj.geometry?.dispose());
    for(const m of materials)m.dispose();
  }
  family=name;
  spec=catalogue[name];
  finishes=spec.finishes;
  restore();
  data=models[name];
  const len=new DataView(data.buffer).getUint32(12,true);
  doc=JSON.parse(new TextDecoder().decode(data.subarray(20,20+len)));
  bin=28+len;
  root=new T.Group();
  scene.add(root);
  materials=doc.materials.map(m=>new T.MeshStandardMaterial({name:m.name,color:new T.Color(...pigment(m)),metalness:m.pbrMetallicRoughness.metallicFactor,roughness:m.pbrMetallicRoughness.roughnessFactor}));
  function attr(i){
    const a=doc.accessors[i],b=doc.bufferViews[a.bufferView],n=a.type==='VEC3'?3:1;
    const Type={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array}[a.componentType];
    return new T.BufferAttribute(new Type(data.buffer,bin+(b.byteOffset||0)+(a.byteOffset||0),a.count*n),n);
  }
  const bounds=doc.meshes.flatMap(mesh=>mesh.primitives.map(p=>doc.accessors[p.attributes.POSITION]));
  const minZ=Math.min(...bounds.map(a=>a.min[2])),length=Math.max(...bounds.map(a=>a.max[2]))-minZ;
  coatUV=new Map();
  for (const node of doc.nodes){
    const group=new T.Group();root.add(group);group.name=node.name;
    for (const p of doc.meshes[node.mesh].primitives){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',attr(p.attributes.POSITION));geo.setAttribute('normal',attr(p.attributes.NORMAL));geo.setIndex(attr(p.indices));
      if(doc.materials[p.material].name===spec.roles[0]){
        const uv=projectCoat(geo.attributes.position,minZ,length,spec.pivot);
        coatUV.set(p,uv);
        geo.setAttribute('uv',uv);
      }
      const obj=new T.Mesh(geo,materials[p.material]);obj.castShadow=obj.receiveShadow=true;group.add(obj);
    }
  }
}
choose('Kestrel');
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
    if(ads){c.position.set(0,spec.ads[state.optic],spec.eye);}
    else {c.position.set(...spec.hip[0]);c.lookAt(...spec.hip[1]);}
  }else{
    const side=mode==='Side',t=side?0:yaw,h=side?0:elevation;
    const r=(Math.max(span*1.21/a,spec.fit)/(2*Math.tan(c.fov*Math.PI/360))+.055)/zoom;
    c.position.set(-r*Math.cos(t)*Math.cos(h),spec.pivot+r*Math.sin(h),centre+r*Math.sin(t)*Math.cos(h));
    c.lookAt(0,spec.pivot,centre);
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
  materials.forEach((m,i)=>{
    const pbr=surface(doc.materials[i]);
    m.color.fromArray(pbr.baseColorFactor);
    m.metalness=pbr.metallicFactor??1;
    m.roughness=pbr.roughnessFactor??1;
    const map=pbr.baseColorTexture?liveries.get(state.swatches).map:null;
    if(Boolean(map)!==Boolean(m.map))m.needsUpdate=true;
    m.map=map;
  });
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
  for(const k of Object.keys(state)){
    for(const b of $(k).querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.id===state[k]);
  }
  for(const b of $('patterns').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.id===state.swatches);
  $('variant').textContent=Object.entries(spec.choices).map(([k,map])=>map[state[k]]).join('  /  ');
  $('finish').textContent=state.swatches;
  $('eco').setAttribute('aria-pressed',eco);
  $('stats').textContent=count.toLocaleString('en-AU')+' triangles · '+(spec.base.length+selected().length)+' meshes';
  $('swap').textContent=preview==='Hip'?'HIP → ADS':'ADS → HIP';
  $('dot').hidden=!['Hip','ADS'].includes(state.modes);
  $('hint').textContent=({Hip:'First person   /   Hip',ADS:'First person   /   Sight picture',Spin:'Drag to stop',Side:'Side profile   ·   Scroll to zoom'})[state.modes]||'Drag to orbit   ·   Scroll to zoom';
  update();
}
function configure(){
  $('category').textContent=spec.category;
  $('family').textContent=family.toUpperCase();
  $('series').textContent=spec.series;
  $('profileLabel').textContent=spec.profile||'Front profile';
  $('stockRow').hidden=!spec.choices.stock;
  for(const b of $('families').querySelectorAll('button')){
    b.setAttribute('aria-pressed',b.dataset.id===family);
    b.onclick=()=>{
      if(b.dataset.id===family)return;
      choose(b.dataset.id);
      configure();
      $('reset').onclick();
    };
  }
  for(const k of ['stock','optic','front','swatches']){
    $(k).replaceChildren();
    const paint=k==='swatches';
    for(const [id,label] of Object.entries(paint?finishes:spec.choices[k]||{})){
      const b=document.createElement('button');
      b.dataset.id=id;
      if(paint){
        b.style.setProperty('--sw',label[0]);b.title=id;b.setAttribute('aria-label',id);
      }else b.textContent=label;
      b.onclick=()=>{state[k]=id;sync();};
      $(k).appendChild(b);
    }
  }
}
for(const [name,skin] of liveries){
  const button=document.createElement('button');
  button.dataset.id=name;
  button.title=name;
  button.setAttribute('aria-label',name);
  button.style.backgroundImage='url(data:image/png;base64,'+btoa(String.fromCharCode(...skin.png))+')';
  button.onclick=()=>{state.swatches=name;sync();};
  $('patterns').appendChild(button);
}
for(const b of $('modes').querySelectorAll('button')){
  b.onclick=()=>{state.modes=b.dataset.id;zoom=1;sync();};
}
$('sun').oninput=()=>{
  const a=Number($('sun').value)*Math.PI/180;key.position.set(-Math.cos(a),.91,Math.sin(a));update();
};
$('eco').onclick=()=>{eco=!eco;sync();};
$('swap').onclick=()=>{preview=preview==='Hip'?'ADS':'Hip';sync();};
$('reset').onclick=()=>{
  restore();drag=null;zoom=1;yaw=-.38;elevation=.229;eco=false;preview='Hip';
  $('sun').value=-36;$('sun').oninput();sync();
};
$('save').onclick=()=>{
  const url=URL.createObjectURL(new Blob([pack()],{type:'model/gltf-binary'}));
  const a=document.createElement('a');a.href=url;a.download=filename();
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
configure();
$('reset').onclick();
