// Each family owns its visible parts, paint roles, defaults and framing.
const shared={
  Basalt:['#50585e','#313941'],Lichen:['#818464','#54593d'],
  Frost:['#d0d2cb','#8d9597'],Oxide:['#b65232','#743527']
};
const catalogue={
  Kestrel:{
    badges:['Vector','Horizon'],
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
const accents={Factory:null,Glacier:'#42d9ff',Citrine:'#e4fc45',Flare:'#ff4276',Amber:'#ffb732'};
let badge='None',accent='Factory',addGroup;
const state={},scene=new T.Scene();
let family,spec,doc,bin,data,root,materials,finishes,geometry,wear=0,seed=41;
// A batch item owns its geometry, materials and paint independently of the UI.
function liveModel(){
  return {family,spec,state,accent,badge,wear,seed,coat,painted,root,doc,materials,geometry,
    sources,data,bin,detail,player,addGroup,shadow:key.shadow};
}
const worn=(m,{wear,spec})=>wear>0&&(m.name==='Graphite'||m.name==='ink'||m.name===spec.roles[1]);
function validateFinish(options,id){
  if(typeof id!=='string')throw RangeError('Unknown finish');
  if(Object.hasOwn(options,id))return;
  const skin=liveries.get(id);
  if(!skin)throw RangeError('Unknown finish');
  const image=skin.map?.image;
  if(!skin.png?.length||image?.width!==256||image.height!==128||image.data?.length!==131072)
    throw RangeError('Invalid finish texture');
}
function validate(){
  if(!Object.hasOwn(accents,accent))throw RangeError('Unknown accent');
  if(badge!=='None'&&(!spec.badges?.includes(badge)||!doc.nodes.some(n=>n.name===badge)))
    throw RangeError('Incompatible badge');
  for(const [slot,options] of Object.entries(spec.choices))
    if(!Object.hasOwn(options,state[slot]))throw RangeError('Unknown '+slot);
  validateFinish(finishes,state.swatches);
  if(!Number.isInteger(wear)||wear<0||wear>100||!Number.isInteger(seed)||seed<0||seed>65535)
    throw RangeError('Invalid surface settings');
}
const selected=({spec,state}=liveModel())=>Object.keys(spec.choices).map(k=>state[k]);
const active=(name,model)=>name===model.badge||model.spec.base.includes(name)||selected(model).includes(name);
const modelName=()=>family+'-'+spec.series;
const designName=()=>[modelName(),...selected(),state.swatches,badge==='None'?'':badge,
  accent==='Factory'?'':accent,coat?'Paint-'+coat.pattern+'-'+coat.seed:''].filter(Boolean).join('-')+(wear?'-Wear'+wear+'-'+seed:'');
const filename=()=>designName()+detailSuffix()+'.glb';
/* OPTIMISER */
/* VIEW CAMERA */
/* FRAMING */
const $=id=>document.getElementById(id);
function pigment(m,{spec,state,accent}){
  if(accent!=='Factory'&&m.name.toLowerCase()==='signal')return new T.Color(accents[accent]).toArray();
  const i=spec.roles.indexOf(m.name);
  const skin=liveries.get(state.swatches);
  if(skin&&i>=0)return i===0?[1,1,1]:new T.Color(skin.trim).toArray();
  return i<0||state.swatches==='Porcelain'?(m.pbrMetallicRoughness.baseColorFactor??[1,1,1,1]).slice(0,3):new T.Color(spec.finishes[state.swatches][i]).toArray();
}
// Compact each chosen Blender mesh, with fresh indices and four-byte aligned views.
function surface(m,model=liveModel()){
  const {spec,state,wear,coat}=model;
  const skin=m.name===spec.roles[0]&&liveries.get(state.swatches);
  if(!m.name||!m.pbrMetallicRoughness)throw RangeError('Invalid material');
  const pbr={...m.pbrMetallicRoughness,baseColorFactor:[...pigment(m,model),1]};
  if(worn(m,model)){
    pbr.baseColorFactor=[1,1,1,1]; // The tinted substrate moves into COLOR_0.
    pbr.roughnessFactor=Math.max(.2,pbr.roughnessFactor-.08*wear/100);
  }
  if(skin)Object.assign(pbr,{roughnessFactor:skin.roughness,metallicFactor:skin.metalness,baseColorTexture:{index:0}});
  if(coat&&m.name===spec.roles[0])Object.assign(pbr,{baseColorFactor:[1,1,1,1],roughnessFactor:1,metallicFactor:1,
    baseColorTexture:{index:0},metallicRoughnessTexture:{index:1}});
  if(![...pbr.baseColorFactor,pbr.metallicFactor,pbr.roughnessFactor].every(x=>x>=0&&x<=1)||
      m.alphaMode&&m.alphaMode!=='OPAQUE')throw RangeError('Invalid opaque material');
  return pbr;
}
function pack(animated=false,encodePaint=coatPNG){
  setModel();
  return packModel(liveModel(),animated,encodePaint);
}
function packModel(model,animated,encodePaint){
  const {family,spec,state,doc,bin,data,geometry,coat,wear,seed,detail}=model;
  const name=family+'-'+spec.series;
  const skin=liveries.get(state.swatches);
  const j={asset:{version:'2.0',generator:'QSOL-IMC / WMF-R001 · '+name},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[]};
  const blocks=[],used=new Map();let length=0;
  function append(bytes,props={}){
    blocks.push([length,bytes]);
    const index=j.bufferViews.push({...props,buffer:0,byteOffset:length,byteLength:bytes.length})-1;
    length=(length+bytes.length+3)&~3;
    return index;
  }
  if(wear)j.asset.extras={wear,seed};
  if(skin||coat){
    if(coat)j.asset.generator='QSOL-IMC / WMF-R004 · '+name;
    j.images=coat?['Colour','Packed'].map(channel=>({name:coat.pattern+'-'+channel,mimeType:'image/png',
      bufferView:append(encodePaint(channel))})):
      [{name:state.swatches,mimeType:'image/png',bufferView:append(skin.png)}];
    j.samplers=[{magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071}];
    j.textures=j.images.map((_,source)=>({source,sampler:0}));
  }
  function add(i){
    const a=doc.accessors[i], b=doc.bufferViews[a.bufferView];
    const offset=bin+(b.byteOffset||0);
    const bufferView=append(data.subarray(offset,offset+b.byteLength),b);
    return j.accessors.push({...a,bufferView})-1;
  }
  function compact(attr,semantic){
    const index=semantic==='indices';
    const array=attr.array,bytes=new Uint8Array(array.buffer,array.byteOffset,array.byteLength);
    const accessor={bufferView:append(bytes,{target:index?34963:34962}),
      componentType:index?(array instanceof Uint32Array?5125:5123):5126,
      count:attr.count,type:index?'SCALAR':'VEC3'};
    if(semantic==='POSITION'){
      const box=new T.Box3().setFromBufferAttribute(attr);
      accessor.min=box.min.toArray();accessor.max=box.max.toArray();
    }
    return j.accessors.push(accessor)-1;
  }
  for(const n of doc.nodes.filter(n=>active(n.name,model))){
    const mesh=doc.meshes[n.mesh];
    const primitives=mesh.primitives.map(p=>{
      if(!used.has(p.material)){
        const m=doc.materials[p.material];
        used.set(p.material,j.materials.push({...m,doubleSided:false,pbrMetallicRoughness:surface(m,model)})-1);
      }
      const g=geometry.get(p),{position,normal,uv,color}=g.attributes;
      const reduced=g.userData.reduced;
      const attributes=reduced?{POSITION:compact(position,'POSITION'),NORMAL:compact(normal,'NORMAL')}:
        {POSITION:add(p.attributes.POSITION),NORMAL:add(p.attributes.NORMAL)};
      if((skin||coat)&&uv){
        const bufferView=append(new Uint8Array(uv.array.buffer),{target:34962});
        attributes.TEXCOORD_0=j.accessors.push({bufferView,componentType:5126,type:'VEC2',count:uv.count})-1;
      }
      if(color&&worn(doc.materials[p.material],model)){
        const bufferView=append(new Uint8Array(color.array.buffer),{target:34962});
        attributes.COLOR_0=j.accessors.push({bufferView,componentType:5123,type:'VEC4',normalized:true,count:color.count})-1;
      }
      return {attributes,indices:reduced?compact(g.index,'indices'):add(p.indices),material:used.get(p.material)};
    });
    j.scenes[0].nodes.push(j.nodes.length);
    j.nodes.push({name:n.name,mesh:j.meshes.push({name:mesh.name,primitives})-1});
  }
  if(animated)appendMotion(j,append,model);
  if(detail!=='Close')j.asset.extras={...j.asset.extras,detail};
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
  selectDetail('Close',1);
  releaseCoat();
  coat=null;
  player=family==='Tern'?newPlayer():null;
  if(player&&root)poseModel(player.pose);
  wear=0;seed=41;badge='None';accent='Factory';
  for(const key of Object.keys(state))delete state[key];
  Object.assign(state,spec.defaults,{modes:'Orbit'});
}
function master(name){
  const bytes=models[name],len=new DataView(bytes.buffer).getUint32(12,true);
  return JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+len)));
}
function choose(name){
  if(!Object.hasOwn(catalogue,name))throw RangeError('Unknown family');
  if(root){
    scene.remove(root);
    releaseLevels();
    for(const m of materials)m.dispose();
  }
  family=name;
  spec=catalogue[name];
  finishes=spec.finishes;
  root=null;
  restore();
  ({data,doc,bin,root,materials,geometry,addGroup}=assembleModel(name,state,accent,sources));
  scene.add(root);
}
function assembleModel(family,state,accent,sources){
  const spec=catalogue[family],data=models[family],doc=master(family);
  const bin=28+new DataView(data.buffer).getUint32(12,true);
  const root=new T.Group();
  const materials=doc.materials.map(m=>new T.MeshStandardMaterial({name:m.name,
    color:new T.Color(...pigment(m,{spec,state,accent})),metalness:m.pbrMetallicRoughness.metallicFactor,
    roughness:m.pbrMetallicRoughness.roughnessFactor}));
  function attr(i){
    const a=doc.accessors[i],b=doc.bufferViews[a.bufferView],n=a.type==='VEC3'?3:1;
    const Type={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array}[a.componentType];
    return new T.BufferAttribute(new Type(data.buffer,bin+(b.byteOffset||0)+(a.byteOffset||0),a.count*n),n);
  }
  const bounds=doc.meshes.flatMap(mesh=>mesh.primitives.map(p=>doc.accessors[p.attributes.POSITION]));
  const minZ=Math.min(...bounds.map(a=>a.min[2])),length=Math.max(...bounds.map(a=>a.max[2]))-minZ;
  const geometry=new Map();
  const project=p=>projectCoat(p,minZ,length,spec.pivot);
  const addGroup=node=>{
    const group=new T.Group();root.add(group);group.name=node.name;
    for (const p of doc.meshes[node.mesh].primitives){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',attr(p.attributes.POSITION));geo.setAttribute('normal',attr(p.attributes.NORMAL));geo.setIndex(attr(p.indices));
      if(doc.materials[p.material].name===spec.roles[0]){
        const uv=project(geo.attributes.position);
        geo.setAttribute('uv',uv);
      }
      geometry.set(p,geo);
      const obj=new T.Mesh(geo,materials[p.material]);obj.castShadow=obj.receiveShadow=true;group.add(obj);
      sources.set(obj,{master:geo,primitive:p,project});
    }
    group.userData.restBox=new T.Box3().setFromObject(group);
  };
  // Allocate optional badges only when first selected.
  for(const node of doc.nodes)if(!spec.badges?.includes(node.name))addGroup(node);
  return {family,spec,state,accent,sources,data,doc,bin,root,materials,geometry,addGroup};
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
/* LIGHTING */
let yaw=-.38,elevation=.229,zoom=1,eco=false,preview='Hip',drag=null;
let centre=0,span=0;
function camera(mode,a,view=viewFrame(),pose={yaw,elevation,zoom}){
  const {spec,centre,span,optic}=view;
  const tern=spec===catalogue.Tern;
  const c=new T.PerspectiveCamera(32,a,.002,12);
  if(mode==='Hip'||mode==='ADS'){
    const ads=mode==='ADS';
    // Tern needs room for the full turn even at portrait aspect ratios.
    const half=(ads?40:58)*Math.PI/360;
    const aperture=tern?(ads?1.65:1.42):(ads?.65:1.05);
    c.fov=Math.atan(Math.tan(half)*Math.max(1,aperture/a))*360/Math.PI;
    if(ads){c.position.set(0,spec.ads[optic],spec.eye);}
    else {c.position.set(...spec.hip[0]);c.lookAt(...spec.hip[1]);}
  }else{
    const side=mode==='Side',t=side?0:pose.yaw,h=side?0:pose.elevation;
    const r=(Math.max(span*(tern?1.38:1.21)/a,spec.fit)/(2*Math.tan(c.fov*Math.PI/360))+.055)/pose.zoom*(pose.distance??distance);
    if((pose.distance??distance)>1)c.far=Math.max(c.far,r+2);
    c.position.set(-r*Math.cos(t)*Math.cos(h),spec.pivot+r*Math.sin(h),centre+r*Math.sin(t)*Math.cos(h));
    c.lookAt(0,spec.pivot,centre);
  }
  c.updateProjectionMatrix();c.updateMatrixWorld();return c;
}
function setModel(){
  validate();
  const model=liveModel();
  const count=prepareModel(model);
  painted=model.painted;
  const box=new T.Box3();
  for(const group of root.children)if(group.visible)box.union(group.userData.restBox);
  centre=(box.min.z+box.max.z)/2;span=box.max.z-box.min.z;
  return count;
}
function prepareModel(model){
  const {root,badge,doc,addGroup,shadow,geometry,wear,state,seed,materials}=model;
  if(badge!=='None'&&!root.getObjectByName(badge)){
    addGroup(doc.nodes.find(node=>node.name===badge));
    shadow.needsUpdate=true;
  }
  let count=0;
  for(const g of root.children){
    const show=active(g.name,model);
    if(g.visible!==show)shadow.needsUpdate=true;
    g.visible=show;
    if(g.visible)for(const m of g.children){
      useDetail(m,model);
      count+=m.geometry.index.count/3;
    }
  }
  const painted=model.painted=bakeSelection(model);
  for(const [primitive,g] of geometry){
    const m=doc.materials[primitive.material],enabled=worn(m,model);
    const id=enabled?[state.swatches,wear,seed].join('/'):'';
    if(g.userData.treatment!==id){
      if(enabled){
        burnish(g,pigment(m,model),wear,seed);
        // r169 can reuse the last shadow pass's attribute upload for the
        // next view. Refresh before binding a newly enabled colour stream.
        shadow.needsUpdate=true;
      }
      // Retain allocated attributes until geometry.dispose releases the GPU buffers.
      g.userData.treatment=id;
    }
  }
  materials.forEach((m,i)=>{
    const pbr=surface(doc.materials[i],model);
    m.color.fromArray(pbr.baseColorFactor);
    m.metalness=pbr.metallicFactor??1;
    m.roughness=pbr.roughnessFactor??1;
    const map=pbr.baseColorTexture?(painted||liveries.get(state.swatches)).map:null;
    const mr=pbr.metallicRoughnessTexture?painted.mr:null;
    const colors=worn(m,model);
    if(Boolean(map)!==Boolean(m.map)||Boolean(mr)!==Boolean(m.roughnessMap)||m.vertexColors!==colors)m.needsUpdate=true;
    m.vertexColors=colors;
    m.map=map;
    m.roughnessMap=m.metalnessMap=mr;
  });
  return count;
}
/* ARCHIVE */
/* INTERCHANGE */
/* ARSENAL */
/* THUMBNAILS */
// UI
let gl,reflectReady=false;
try{
  gl=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  reflectReady=Boolean(gl.extensions?.has('EXT_color_buffer_float'));
  gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
  // Camera-only moves can reuse the shadow. Every new pose invalidates it.
  key.shadow.autoUpdate=false;
  gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.21;
}catch(err){$('status').textContent='WebGL 2 unavailable · GLB export still works';}
gl?.domElement?.addEventListener('webglcontextlost',()=>{
  // Detach r169's disposal listeners while the old context is lost.
  // Otherwise a later family change deletes buffers through stale handles.
  // The CPU data and the live/pinned designs survive for the next upload.
  const resources=new Set([inspection,...materials,...panoramas.values()]);
  for(const {master,reduced} of sources.values()){
    resources.add(master);
    if(reduced)resources.add(reduced);
  }
  for(const livery of liveries.values())resources.add(livery.map);
  for(const group of [root,pinned?.model,floorPlane])group?.traverse(mesh=>{
    if(!mesh.isMesh)return;
    resources.add(mesh.geometry).add(mesh.material);
    if(mesh.material.map)resources.add(mesh.material.map);
    if(mesh.material.roughnessMap)resources.add(mesh.material.roughnessMap);
  });
  for(const resource of resources)resource.dispose();
  key.shadow.dispose();key.shadow.map=null;
  $('status').textContent='WebGL context lost · GLB export still works';
});
gl?.domElement?.addEventListener('webglcontextrestored',()=>{
  applyLights();
});
const surfaces=['stage','preview'].map(id=>$(id));
function draw(canvas,mode,view,model=root){
  if(!gl||gl.getContext?.().isContextLost())return;
  if(presentation)return drawGameView(canvas,view||viewFrame(),model);
  const factor=Math.min(devicePixelRatio,1.75)*(eco?.65:1);
  const w=Math.max(1,Math.round(canvas.clientWidth*factor)),h=Math.max(1,Math.round(canvas.clientHeight*factor));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  renderPhoto(canvas.getContext('2d'),0,0,w,h,camera(mode,w/h,view),model,mode);
}
let token=0,prev=null,refresh=true;
function update(both=true){
  refresh=refresh||both;
  if(!token)token=requestAnimationFrame(paint);
}
function paint(now){
  token=0;
  if(presentation)advancePreview(now);
  if(player?.playing){
    advanceMotion(now);
    showTime();
    refresh=true;
    if(player.playing)update();
  }
  if(state.modes==='Spin'){
    // Use elapsed time at low frame rates, but ignore long gaps in a hidden tab.
    if(prev!==null&&now-prev<1000)yaw=advanceTurn(yaw,(now-prev)/1000,rate);
    showTurn();update(false);
  }
  prev=state.modes==='Spin'?now:null;
  if(refresh){
    if(!presentation&&$('textureEditor').hidden&&$('studioPanel').hidden)draw(surfaces[1],preview);
    refresh=false;
  }
  if(pinned){
    const current=viewFrame();
    root.visible=false;
    scene.add(pinned.model);
    key.shadow.needsUpdate=true;
    try{
      draw($('reference'),state.modes,comparisonFrame(pinned.frame,current),pinned.model);
    }finally{
      scene.remove(pinned.model);
      root.visible=true;
      key.shadow.needsUpdate=true;
    }
    draw(surfaces[0],state.modes,comparisonFrame(current,pinned.frame));
  }else draw(surfaces[0],state.modes);
  if(gl&&!gl.getContext?.().isContextLost())$('status').textContent='Offline  /  WebGL 2  /  '+surfaces[0].width+' × '+surfaces[0].height;
}
function sync(label,control){
  const count=setModel();
  for(const k of Object.keys(state)){
    for(const b of $(k).querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.id===state[k]);
  }
  for(const b of $('patterns').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.id===state.swatches);
  for(const b of $('tints').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.id===accent);
  for(const b of $('badges').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.id===badge);
  $('tintName').textContent=accent;
  if(pinned)caption('live',design());
  $('variant').textContent=Object.entries(spec.choices).map(([k,map])=>map[state[k]]).join('  /  ');
  if(badge!=='None')$('variant').textContent+='  /  '+badge;
  $('finish').textContent=state.swatches;
  $('wear').value=wear;$('amount').textContent=wear+'%';
  $('seed').value=seed;
  $('seed').disabled=!wear;
  $('memory').textContent=painted?'2 × 512 × 256 · 1 MiB RGBA':liveries.has(state.swatches)?'256 × 128 · 128 KiB RGBA':'No finish texture';
  textureControls();
  $('eco').setAttribute('aria-pressed',eco);
  $('stats').textContent=count.toLocaleString('en-AU')+' triangles · '+(spec.base.length+selected().length+Number(badge!=='None'))+' meshes';
  showDetail();
  $('swap').textContent=preview==='Hip'?'HIP → ADS':'ADS → HIP';
  $('referenceDot').hidden=$('dot').hidden=!['Hip','ADS'].includes(state.modes);
  paintHint();
  showTurn();
  remember(label,control);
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
    remember(name+' · '+id,id);
  };
});
$('undoClip').onclick=()=>{
  const {name,keys,clips}=player;
  keys[name]=structuredClone(motionSource.clips[name]);
  clips[name]=bakeMotion(keys[name]);
  markEdits();$('poseKey').onchange();remember('Reset '+name);
};
function configure(){
  $('category').textContent=spec.category;
  $('family').textContent=family.toUpperCase();
  $('series').textContent=spec.series;
  $('profileLabel').textContent=spec.profile||'Front profile';
  $('stockRow').hidden=!spec.choices.stock;
  $('badgeRow').hidden=!spec.badges?.every(id=>doc.nodes.some(n=>n.name===id));
  $('badges').replaceChildren();
  if(!$('badgeRow').hidden)for(const id of ['None',...spec.badges]){
    const b=document.createElement('button');
    b.textContent=b.dataset.id=id;
    b.onclick=()=>{badge=id;sync('Badge · '+id);};
    $('badges').appendChild(b);
  }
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
      b.onclick=()=>{state[k]=id;sync(paint?id:label);};
      $(k).appendChild(b);
    }
  }
}
for(const [id,colour] of Object.entries(accents)){
  const b=document.createElement('button');
  b.dataset.id=id;b.title=id;b.setAttribute('aria-label',id);
  if(colour)b.style.setProperty('--sw',colour);
  else b.textContent=id;
  b.onclick=()=>{accent=id;sync('Signal · '+id);};
  $('tints').appendChild(b);
}
for(const [name,skin] of liveries){
  const button=document.createElement('button');
  button.dataset.id=name;
  button.title=name;
  button.setAttribute('aria-label',name);
  button.style.backgroundImage='url(data:image/png;base64,'+btoa(String.fromCharCode(...skin.png))+')';
  button.onclick=()=>{state.swatches=name;sync(name);};
  $('patterns').appendChild(button);
}
for(const b of $('modes').querySelectorAll('button')){
  b.onclick=()=>{
    const mode=b.dataset.id;
    if(presentation){
      if(mode==='Hip'||mode==='ADS')return travelTo(mode);
      closePreview();
    }
    state.modes=mode;zoom=1;sync();
  };
}
$('wear').oninput=()=>{wear=Number($('wear').value);sync('Wear '+wear+'%','wear');};
$('seed').onchange=()=>{
  const value=$('seed').valueAsNumber;
  if(Number.isInteger(value)&&value>=0&&value<=65535)seed=value;
  sync('Seed '+seed);
};
$('clean').onclick=()=>{wear=0;seed=41;sync("Clean");};
$('eco').onclick=()=>{eco=!eco;sync();};
$('swap').onclick=()=>{preview=preview==='Hip'?'ADS':'Hip';sync();};
function showDetail(){
  const {triangles,vertices,calls,bytes,original}=geometryStats();
  $('exchange').hidden=$('gameOpen').hidden=$('optimiser').hidden=!Object.hasOwn(profiles,family);
  $('openArsenal').hidden=!Object.hasOwn(profiles,'Kestrel');
  const fmt=n=>n.toLocaleString('en-AU');
  for(const level of levels)$('lod'+level).setAttribute('aria-pressed',detail===level);
  $('viewDistance').value=distance;
  $('levelTag').textContent=(detail==='Close'?'Close-up':detail)+' · '+fmt(triangles);
  $('detailBar').style.width=triangles/original*100+'%';
  $('detailCost').textContent=fmt(triangles)+' triangles · '+(detail==='Close'?'reference':
    Math.round((1-triangles/original)*100)+'% saved')+'\n'+fmt(vertices)+' vertices · '+calls+' primitives\n'+
    fmt(bytes)+' B geometry';
  $('save').textContent=(detail==='Close'?(player?'Static':'Export'):detail)+' GLB ↓';
}
for(const level of levels)$('lod'+level).onclick=()=>{
  selectDetail(level);sync();
};
function previewDistance(value){
  selectDetail(detail,value);
  if(['Hip','ADS'].includes(state.modes))state.modes='Side';
  zoom=1;sync();
}
$('viewDistance').onchange=()=>previewDistance(Number($('viewDistance').value));
$('matchDistance').onclick=()=>{
  state.modes='Side';
  previewDistance(distances[levels.indexOf(detail)]);
};
function resetView(label){
  closePreview();
  selectDetail('Close',1);
  endBrush();
  modelPaint(false);
  $('textureEditor').hidden=true;
  state.modes='Orbit';
  $('editor').open=false;showClip();
  drag=null;zoom=1;yaw=-.38;elevation=.229;eco=false;preview='Hip';
  resetStudio();sync(label);
}
$('reset').onclick=()=>{restore();resetView('Reset');};
function saveBlob(blob,name){
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download=name;
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function download(animated){
  saveBlob(new Blob([pack(animated)],{type:'model/gltf-binary'}),
    animated?designName()+detailSuffix()+'-Animated.glb':filename());
}
$('save').onclick=()=>download(false);
$('animate').onclick=()=>download(true);
const journal=designHistory();
let pinned=null,loadTicket=0;
function note(text,error=false){
  $('notice').textContent=text;
  $('notice').dataset.error=String(error);
  $('notice').hidden=!text;
}
function historyControls(){
  $('undo').disabled=journal.cursor===0;
  $('redo').disabled=journal.cursor===journal.entries.length-1;
  const list=$('history');
  list.replaceChildren();
  for(let i=journal.entries.length-1;i>=0;i--){
    const entry=journal.entries[i],option=document.createElement('option');
    option.value=i;
    option.textContent=(i===journal.cursor?'● ':'')+(i+1)+' · '+entry.label;
    list.appendChild(option);
  }
  list.value=journal.cursor;
}
function remember(label,control){
  if(journal.record(design(),family+' / '+(label||'Original'),control)){
    historyControls();
    note('');
  }
}
function restoreDesign(value,label){
  endBrush();
  const changed=value.family!==family;
  const poseIndex=$('poseKey').value;
  applyDesign(value,Boolean(label));
  if(changed)configure();
  if(changed||label)resetView(label);
  else{
    showClip();
    if(player&&poseIndex!==''){
      $('poseKey').value=poseIndex;
      showAngles();
    }
    sync();
  }
}
function goTo(index){
  const value=journal.go(index);
  if(!value)return;
  note('');
  restoreDesign(value);
  historyControls();
}
$('undo').onclick=()=>goTo(journal.cursor-1);
$('redo').onclick=()=>goTo(journal.cursor+1);
$('history').onchange=()=>goTo(Number($('history').value));
for(const id of ['wear',...angles])$(id).onchange=()=>journal.end();

function caption(prefix,d){
  const model=catalogue[d.family];
  $(prefix+'Name').textContent=d.family+' '+model.series+'  /  '+d.finish;
  const parts=Object.keys(model.choices).map(k=>model.choices[k][d.parts[k]]);
  if(d.parts.badge&&d.parts.badge!=='None')parts.push(d.parts.badge);
  if(d.accent!=='Factory')parts.push(d.accent);
  if(d.wear)parts.push(d.wear+'% · '+d.seed);
  if(d.texture)parts.push(d.texture.pattern+' · '+d.texture.material);
  parts.push(prefix==='reference'?pinned.detail:detail);
  $(prefix+'Details').textContent=parts.join(' / ');
}
$('compare').onclick=()=>{
  if(pinned){
    pinned.dispose();
    pinned=null;
    $('reference').width=1;
    $('reference').height=1;
  }else{
    pinned=pinDesign();
    caption('reference',pinned.design);
  }
  $('canvasRow').className=pinned?'paired':'';
  $('referencePane').hidden=$('liveCaption').hidden=$('useA').hidden=!pinned;
  $('title').hidden=Boolean(pinned);
  $('compare').textContent=pinned?'Exit compare':'Compare';
  $('compare').setAttribute('aria-pressed',Boolean(pinned));
  key.shadow.needsUpdate=true;
  sync();
};
$('useA').onclick=()=>{
  restoreDesign(pinned.design,'Use A');
  selectDetail(pinned.detail);sync();
};

$('savePreset').onclick=()=>{
  const text=JSON.stringify(design(),null,coat?0:2)+'\n';
  saveBlob(new Blob([text],{type:'application/json'}),designName()+'.wmf.json');
};
$('loadPreset').onclick=()=>$('presetFile').click();
$('presetFile').onchange=async()=>{
  const file=$('presetFile').files[0];
  if(!file)return;
  $('presetFile').value='';
  const ticket=++loadTicket,revision=journal.revision;
  try{
    const zip=/\.zip$/i.test(file.name);
    if(!zip&&file.size>presetLimit)throw RangeError('Preset exceeds 16 KiB');
    const bundle=zip?await readPackage(file):null;
    const value=zip?bundle.source:readFileData(await file.text());
    if(ticket!==loadTicket)return;
    if(revision!==journal.revision)throw RangeError('Design changed while reading. Load the file again to replace it.');
    const shot=value?.format==='wmf-shot';
    if(shot)restoreShot(checkShot(value));
    else{
      restoreDesign(checkDesign(value),zip?'Load package':'Load preset');
      if(zip){selectDetail(bundle.detail);sync();}
    }
    note((zip?'Restored ZIP source · ':shot?'Restored shot · ':'Loaded ')+modelName()+' / '+state.swatches);
  }catch(error){
    if(ticket===loadTicket)note('Preset not loaded · '+error.message,true);
  }
};
window.addEventListener('keydown',e=>{
  if($('packagePanel').open||$('arsenal').open)return;
  if(e.key==='Escape'&&modelBrush){endBrush();modelPaint(false);return;}
  if(e.altKey||e.target.matches('input,select,textarea'))return;
  if(e.key.toLowerCase()==='a'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!$('openArsenal').hidden){
    $('openArsenal').click();return;
  }
  if(e.ctrlKey||e.metaKey){
    const k=e.key.toLowerCase();
    if(k==='z'||k==='y'){
      e.preventDefault();
      goTo(journal.cursor+(k==='y'||e.shiftKey?1:-1));
    }
    return;
  }
  if(e.key==='Escape'&&presentation)return $('gameBack').click();
  if(e.key.toLowerCase()==='p'&&!e.repeat){
    if(presentation)$('gameBack').click();
    else if($('textureEditor').hidden&&$('studioPanel').hidden)$('gameOpen').click();
    return;
  }
  const mode=$('modes').querySelectorAll('button')[Number(e.key)-1];
  if(mode)mode.click();
});
/* PACKAGE PANEL */
/* ARSENAL PANEL */
/* PAINT */
/* PHOTOGRAPHY */
/* BACKPLATE */
/* GAME VIEW */
for(const stage of [surfaces[0],$('reference')]){
  stage.onpointerdown=e=>{
    if(modelBrush&&stage===$('stage'))return beginBrush(e);
    if(['Hip','ADS'].includes(state.modes))return;
    stage.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];
    if(state.modes==='Side')yaw=elevation=0;
    state.modes='Orbit';sync();
  };
  stage.onpointermove=e=>{
    if(strokeDrag)return brushMove(e);
    if(modelBrush&&stage===$('stage'))return brushCursor(e);
    if(!drag||!stage.hasPointerCapture(e.pointerId))return;
    yaw=wrapAngle(yaw-(e.clientX-drag[0])*.009);elevation=Math.max(-1.48,Math.min(1.48,elevation+(e.clientY-drag[1])*.009));
    drag=[e.clientX,e.clientY];showTurn();update(false);
  };
  stage.onlostpointercapture=()=>{drag=null;if(strokeDrag?.target===stage)endBrush();};
  stage.addEventListener('wheel',e=>{
    if(['Hip','ADS'].includes(state.modes))return;
    e.preventDefault();zoom=Math.max(.74,Math.min(2.3,zoom*Math.exp(-e.deltaY*.001)));update(false);
  },{passive:false});
}
window.addEventListener('resize',()=>update());
configure();
resetView();
