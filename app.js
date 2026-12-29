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
let family,spec,doc,bin,data,root,materials,finishes,geometry,wear=0,seed=41;
const worn=m=>wear>0&&(m.name==='Graphite'||m.name==='ink'||m.name===spec.roles[1]);
function validate(){
  for(const [slot,options] of Object.entries(spec.choices))
    if(!Object.hasOwn(options,state[slot]))throw RangeError('Unknown '+slot);
  if(!Object.hasOwn(finishes,state.swatches)){
    const skin=liveries.get(state.swatches);
    if(!skin)throw RangeError('Unknown finish');
    const image=skin.map?.image;
    if(!skin.png?.length||image?.width!==256||image.height!==128||image.data?.length!==131072)
      throw RangeError('Invalid finish texture');
  }
  if(!Number.isInteger(wear)||wear<0||wear>100||!Number.isInteger(seed)||seed<0||seed>65535)
    throw RangeError('Invalid surface settings');
}
const selected=()=>Object.keys(spec.choices).map(k=>state[k]);
const active=name=>spec.base.includes(name)||selected().includes(name);
const modelName=()=>family+'-'+spec.series;
const filename=()=>[modelName(),...selected(),state.swatches].join('-')+(wear?'-Wear'+wear+'-'+seed:'')+'.glb';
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
  if(!m.name||!m.pbrMetallicRoughness)throw RangeError('Invalid material');
  const pbr={...m.pbrMetallicRoughness,baseColorFactor:[...pigment(m),1]};
  if(worn(m)){
    pbr.baseColorFactor=[1,1,1,1]; // The tinted substrate moves into COLOR_0.
    pbr.roughnessFactor=Math.max(.2,pbr.roughnessFactor-.08*wear/100);
  }
  if(skin)Object.assign(pbr,{roughnessFactor:skin.roughness,metallicFactor:skin.metalness,baseColorTexture:{index:0}});
  if(![...pbr.baseColorFactor,pbr.metallicFactor,pbr.roughnessFactor].every(x=>x>=0&&x<=1)||
      m.alphaMode&&m.alphaMode!=='OPAQUE')throw RangeError('Invalid opaque material');
  return pbr;
}
function pack(animated=false){
  setModel();
  const skin=liveries.get(state.swatches);
  const j={asset:{version:'2.0',generator:'QSOL-IMC / WMF-R001 · '+modelName()},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[]};
  const blocks=[],used=new Map();let length=0;
  function append(bytes,props={}){
    blocks.push([length,bytes]);
    const index=j.bufferViews.push({...props,buffer:0,byteOffset:length,byteLength:bytes.length})-1;
    length=(length+bytes.length+3)&~3;
    return index;
  }
  if(wear)j.asset.extras={wear,seed};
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
      const {uv,color}=geometry.get(p).attributes;
      if(skin&&uv){
        const bufferView=append(new Uint8Array(uv.array.buffer),{target:34962});
        attributes.TEXCOORD_0=j.accessors.push({bufferView,componentType:5126,type:'VEC2',count:uv.count})-1;
      }
      if(color&&worn(doc.materials[p.material])){
        const bufferView=append(new Uint8Array(color.array.buffer),{target:34962});
        attributes.COLOR_0=j.accessors.push({bufferView,componentType:5123,type:'VEC4',normalized:true,count:color.count})-1;
      }
      return {attributes,indices:add(p.indices),material:used.get(p.material)};
    });
    j.scenes[0].nodes.push(j.nodes.length);
    j.nodes.push({name:n.name,mesh:j.meshes.push({name:mesh.name,primitives})-1});
  }
  if(animated)appendMotion(j,append);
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
  player=family==='Tern'?newPlayer():null;
  if(player&&root)poseModel(player.pose);
  wear=0;seed=41;
  for(const key of Object.keys(state))delete state[key];
  Object.assign(state,spec.defaults,{modes:'Orbit'});
}
function choose(name){
  if(!Object.hasOwn(catalogue,name))throw RangeError('Unknown family');
  if(root){
    scene.remove(root);
    root.traverse(obj=>obj.geometry?.dispose());
    for(const m of materials)m.dispose();
  }
  family=name;
  spec=catalogue[name];
  finishes=spec.finishes;
  root=null;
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
  geometry=new Map();
  for (const node of doc.nodes){
    const group=new T.Group();root.add(group);group.name=node.name;
    for (const p of doc.meshes[node.mesh].primitives){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',attr(p.attributes.POSITION));geo.setAttribute('normal',attr(p.attributes.NORMAL));geo.setIndex(attr(p.indices));
      if(doc.materials[p.material].name===spec.roles[0]){
        const uv=projectCoat(geo.attributes.position,minZ,length,spec.pivot);
        geo.setAttribute('uv',uv);
      }
      geometry.set(p,geo);
      const obj=new T.Mesh(geo,materials[p.material]);obj.castShadow=obj.receiveShadow=true;group.add(obj);
    }
    group.userData.restBox=new T.Box3().setFromObject(group);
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
const rim=light(.9,.8,-.4,0xc6e7ff,4.1),fill=light(-.4,.32,1,0xfff8f3,1.36);
// Sky, ground, key, rim and camera fill in sRGB. Original is the archived rig.
const rigs={
  Original:[0xf4faff,0xc4c9da,0xfff1da,0xc6e7ff,0xfff8f3],
  Neutral:[0xffffff,0xd1d1d1,0xffffff,0xffffff,0xffffff],
  Warm:[0xffe2bd,0xc4a692,0xffbc76,0xffd8a6,0xdceaff],
  Cool:[0xd1e7ff,0x939dc1,0x9acfff,0xc4eaff,0xffdfca]
};
// One linear studio panorama for the lifetime of the renderer. Three filters
// this into a roughness-dependent reflection map on first use.
let studio=null;
function softboxes(){
  const data=new Uint8Array(256*128*4);
  for(let y=0;y<128;y++)for(let x=0;x<256;x++){
    const height=Math.sin(Math.PI*((y+.5)/128-.5));
    const overhead=height>.84;
    const strip=height>-.12&&height<.68&&((x>9&&x<27)||(x>97&&x<119)||(x>175&&x<207));
    const level=overhead?210:strip?255:height<0?9:24;
    data.set([level,level,level,255],4*(256*y+x));
  }
  const map=new T.DataTexture(data,256,128);
  map.mapping=T.EquirectangularReflectionMapping;
  map.needsUpdate=true;
  return map;
}
function illuminate(name,angle,reflect){
  const [top,bottom,k,r,f]=rigs[name];
  scene.environment=name!=='Original'&&reflect?studio:null;
  scene.environmentIntensity=.62;
  sky.color.set(top);sky.groundColor.set(bottom);
  key.color.set(k);rim.color.set(r);fill.color.set(f);
  const a=angle*Math.PI/180;
  key.position.set(-Math.cos(a),.91,Math.sin(a));
  key.shadow.needsUpdate=true;
}
let yaw=-.38,elevation=.229,zoom=1,eco=false,preview='Hip',drag=null;
let centre=0,span=0;
function camera(mode,a){
  const c=new T.PerspectiveCamera(32,a,.002,12);
  if(mode==='Hip'||mode==='ADS'){
    const ads=mode==='ADS';
    // Tern needs room for the full turn even at portrait aspect ratios.
    const half=(ads?40:58)*Math.PI/360;
    const aperture=player?(ads?1.65:1.42):(ads?.65:1.05);
    c.fov=Math.atan(Math.tan(half)*Math.max(1,aperture/a))*360/Math.PI;
    if(ads){c.position.set(0,spec.ads[state.optic],spec.eye);}
    else {c.position.set(...spec.hip[0]);c.lookAt(...spec.hip[1]);}
  }else{
    const side=mode==='Side',t=side?0:yaw,h=side?0:elevation;
    const r=(Math.max(span*(player?1.38:1.21)/a,spec.fit)/(2*Math.tan(c.fov*Math.PI/360))+.055)/zoom;
    c.position.set(-r*Math.cos(t)*Math.cos(h),spec.pivot+r*Math.sin(h),centre+r*Math.sin(t)*Math.cos(h));
    c.lookAt(0,spec.pivot,centre);
  }
  c.updateProjectionMatrix();c.updateMatrixWorld();return c;
}
function setModel(){
  validate();
  let count=0;
  for(const g of root.children){
    const show=active(g.name);
    if(g.visible!==show)key.shadow.needsUpdate=true;
    g.visible=show;
    if(g.visible)for(const m of g.children)count+=m.geometry.index.count/3;
  }
  const box=new T.Box3();
  for(const group of root.children)if(group.visible)box.union(group.userData.restBox);
  const start=box.min.z,end=box.max.z;
  centre=(start+end)/2;span=end-start;
  for(const [primitive,g] of geometry){
    const m=doc.materials[primitive.material],enabled=worn(m);
    const id=enabled?[state.swatches,wear,seed].join('/'):'';
    if(g.userData.treatment!==id){
      if(enabled)burnish(g,pigment(m),wear,seed);
      // Retain allocated attributes until geometry.dispose releases the GPU buffers.
      g.userData.treatment=id;
    }
  }
  materials.forEach((m,i)=>{
    const pbr=surface(doc.materials[i]);
    m.color.fromArray(pbr.baseColorFactor);
    m.metalness=pbr.metallicFactor??1;
    m.roughness=pbr.roughnessFactor??1;
    const map=pbr.baseColorTexture?liveries.get(state.swatches).map:null;
    const colors=worn(m);
    if(Boolean(map)!==Boolean(m.map)||m.vertexColors!==colors)m.needsUpdate=true;
    m.vertexColors=colors;
    m.map=map;
  });
  return count;
}
// UI
let gl;
try{
  gl=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  if(gl.extensions?.has('EXT_color_buffer_float'))studio=softboxes();
  gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
  // Camera-only moves can reuse the shadow. Every new pose invalidates it.
  key.shadow.autoUpdate=false;
  gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.21;
}catch(err){$('status').textContent='WebGL 2 unavailable · GLB export still works';}
gl?.domElement?.addEventListener('webglcontextlost',()=>{
  $('status').textContent='WebGL context lost · GLB export still works';
});
gl?.domElement?.addEventListener('webglcontextrestored',()=>{
  key.shadow.needsUpdate=true;update();
});
const surfaces=['stage','preview'].map(id=>$(id));
function draw(canvas,mode){
  if(!gl||gl.getContext?.().isContextLost())return;
  const factor=Math.min(devicePixelRatio,1.75)*(eco?.65:1);
  const w=Math.max(1,Math.round(canvas.clientWidth*factor)),h=Math.max(1,Math.round(canvas.clientHeight*factor));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  gl.setSize(w,h,false);gl.render(scene,camera(mode,w/h));
  // Complete the shared WebGL buffer before the 2D copy and next resize.
  // ANGLE/GL otherwise intermittently drops late material draws.
  gl.getContext?.().finish();
  const ctx=canvas.getContext('2d');ctx.clearRect(0,0,w,h);ctx.drawImage(gl.domElement,0,0);
}
let token=0,prev=0,refresh=true;
function update(both=true){
  refresh=refresh||both;
  if(!token)token=requestAnimationFrame(paint);
}
function paint(now){
  token=0;
  if(player?.playing){
    advanceMotion(now);
    showTime();
    refresh=true;
    if(player.playing)update();
  }
  if(state.modes==='Spin'){yaw+=Math.min(.08,(now-prev)/1000)*.48;update(false);}
  prev=now;
  if(refresh){draw(surfaces[1],preview);refresh=false;}
  draw(surfaces[0],state.modes);
  if(gl&&!gl.getContext?.().isContextLost())$('status').textContent='Offline  /  WebGL 2  /  '+surfaces[0].width+' × '+surfaces[0].height;
}
function sync(){
  const count=setModel();
  for(const k of Object.keys(state)){
    for(const b of $(k).querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.id===state[k]);
  }
  for(const b of $('patterns').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.id===state.swatches);
  $('variant').textContent=Object.entries(spec.choices).map(([k,map])=>map[state[k]]).join('  /  ');
  $('finish').textContent=state.swatches;
  $('wear').value=wear;$('amount').textContent=wear+'%';
  $('seed').value=seed;
  $('seed').disabled=!wear;
  $('memory').textContent=liveries.has(state.swatches)?'256 × 128 · 128 KiB RGBA':'No finish texture';
  $('eco').setAttribute('aria-pressed',eco);
  $('stats').textContent=count.toLocaleString('en-AU')+' triangles · '+(spec.base.length+selected().length)+' meshes';
  $('swap').textContent=preview==='Hip'?'HIP → ADS':'ADS → HIP';
  $('dot').hidden=!['Hip','ADS'].includes(state.modes);
  $('hint').textContent=({Hip:'First person   /   Hip',ADS:'First person   /   Sight picture',Spin:'Drag to stop',Side:'Side profile   ·   Scroll to zoom'})[state.modes]||'Drag to orbit   ·   Scroll to zoom';
  update();
}
function showTime(){
  const {name,time,playing,clips}=player,duration=clips[name].duration;
  $('clock').textContent=player.blend?'Blending…':time.toFixed(2)+' / '+duration.toFixed(2)+' s';
  $('timeline').max=duration;
  $('timeline').value=time;
  $('play').textContent=playing?'Pause':'Play';
}
const angles=['pitch','turn','roll','hinge'];
function showAngles(){
  const row=player.keys[player.name][Number($('poseKey').value)];
  angles.forEach((id,i)=>{
    $(id).value=row[4+i];
    $(id+'Value').textContent=row[4+i]+'°';
  });
}
function markEdits(){
  for(const b of $('clips').querySelectorAll('button')){
    const id=b.dataset.id;
    const changed=JSON.stringify(player.keys[id])!==JSON.stringify(motionSource.clips[id]);
    b.classList.toggle('edited',changed);
    if(id===player.name)$('undoClip').disabled=!changed;
  }
}
function showClip(){
  $('animator').hidden=!player;
  $('save').textContent=player?'Static GLB ↓':'Export GLB ↓';
  if(!player)return;
  const {name,keys,clips}=player;
  for(const b of $('clips').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.id===name);
  markEdits();
  $('poseKey').replaceChildren();
  $('ticks').replaceChildren();
  keys[name].forEach(([time],i)=>{
    const tick=document.createElement('i');
    tick.style.left=100*time/clips[name].duration+'%';
    $('ticks').appendChild(tick);
    // Protect the rest keys and loop seam.
    if((!i&&name!=='Equip')||i===keys[name].length-1)return;
    const option=document.createElement('option');
    option.value=i;
    option.textContent='Key '+(i+1)+' · '+time.toFixed(2)+' s';
    $('poseKey').appendChild(option);
  });
  $('poseKey').value=Math.floor(keys[name].length/2);
  showAngles();
  showTime();
}
for(const b of $('clips').querySelectorAll('button')){
  b.onclick=()=>{
    selectMotion(b.dataset.id);
    showClip();update();
  };
}
$('play').onclick=()=>{
  if(player.time>=player.clips[player.name].duration)seekMotion(player.name,0);
  player.playing=!player.playing;
  player.previous=null;
  showTime();update();
};
function scrub(time){
  seekMotion(player.name,time);
  showTime();update();
}
$('timeline').oninput=()=>scrub(Number($('timeline').value));
$('rest').onclick=()=>scrub(player.name==='Equip'?player.clips.Equip.duration:0);
$('poseKey').onchange=()=>{showAngles();scrub(player.keys[player.name][Number($('poseKey').value)][0]);};
$('editor').ontoggle=()=>{if(player&&$('editor').open)$('poseKey').onchange();};
angles.forEach((id,i)=>{
  $(id).oninput=()=>{
    const {name,keys,clips}=player;
    const row=keys[name][Number($('poseKey').value)];
    row[4+i]=Number($(id).value);
    clips[name]=bakeMotion(keys[name]);
    markEdits();showAngles();scrub(row[0]);
  };
});
$('undoClip').onclick=()=>{
  const {name,keys,clips}=player;
  keys[name]=structuredClone(motionSource.clips[name]);
  clips[name]=bakeMotion(keys[name]);
  markEdits();$('poseKey').onchange();
};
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
      resetView();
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
$('reflect').onchange=()=>$('lighting').onchange();
$('lighting').onchange=$('sun').oninput=()=>{
  $('reflect').disabled=!studio||$('lighting').value==='Original';
  illuminate($('lighting').value,Number($('sun').value),$('reflect').checked);update();
};
$('wear').oninput=()=>{wear=Number($('wear').value);sync();};
$('seed').onchange=()=>{
  const value=$('seed').valueAsNumber;
  if(Number.isInteger(value)&&value>=0&&value<=65535)seed=value;
  sync();
};
$('clean').onclick=()=>{wear=0;seed=41;sync();};
$('eco').onclick=()=>{eco=!eco;sync();};
$('swap').onclick=()=>{preview=preview==='Hip'?'ADS':'Hip';sync();};
function resetView(){
  $('editor').open=false;showClip();
  drag=null;zoom=1;yaw=-.38;elevation=.229;eco=false;preview='Hip';
  $('reflect').checked=false;$('lighting').value='Neutral';$('sun').value=-36;$('sun').oninput();sync();
}
$('reset').onclick=()=>{restore();resetView();};
function download(animated){
  const url=URL.createObjectURL(new Blob([pack(animated)],{type:'model/gltf-binary'}));
  const a=document.createElement('a');a.href=url;a.download=animated?filename().replace('.glb','-Animated.glb'):filename();
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('save').onclick=()=>download(false);
$('animate').onclick=()=>download(true);
const stage=surfaces[0];
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select,textarea'))return;
  const mode=$('modes').querySelectorAll('button')[Number(e.key)-1];
  if(mode)mode.click();
});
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
resetView();
