// Sky, ground, key, rim and camera fill in sRGB. Original is the archived rig.
const rigs={
  Original:[0xf4faff,0xc4c9da,0xfff1da,0xc6e7ff,0xfff8f3],
  Neutral:[0xffffff,0xd1d1d1,0xffffff,0xffffff,0xffffff],
  Warm:[0xffe2bd,0xc4a692,0xffbc76,0xffd8a6,0xdceaff],
  Cool:[0xd1e7ff,0x939dc1,0x9acfff,0xc4eaff,0xffdfca],
  Loft:[0xf4f8ff,0xc5cedb,0xfff7ec,0xc8edff,0xdcecff],
  Ember:[0xffddbb,0x82607b,0xffad63,0xff8040,0x80caff],
  Polar:[0xbcd9ff,0x787fa1,0x7edcff,0xa1edff,0xffbc97]
};
// Keep the original neutral panorama for legacy reflection comparisons.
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

// Generated linear radiance above 1.0 gives rough and polished surfaces
// different highlights. Three r169 prefilters each environment on first use.
const panoramas=new Map();
function panorama(name){
  if(name==='Softboxes')return softboxes();
  const w=512,h=256,data=new Uint16Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const lat=((y+.5)/h-.5)*Math.PI,lon=((x+.5)/w-.5)*Math.PI*2;
    const u=Math.cos(lat)*Math.cos(lon),v=Math.sin(lat),z=Math.cos(lat)*Math.sin(lon);
    let r=.025,g=.03,b=.045;
    if(name==='Windows'){
      // A skylight with narrow mullions, a white bounce card and a dark floor.
      const day=.14+.23*v;
      if(v>0){r=day;g=day*1.1;b=day*1.3;}
      if(v>.58&&Math.abs(u)<.62&&Math.abs(z)<.8&&Math.abs(z)>.025&&Math.abs(u)>.02){
        r=2.8;g=3.1;b=3.5;
      }
      if(u<-.63&&v>-.28&&v<.59&&Math.abs(z)<.56&&Math.abs(z)>.035){
        r=4.4;g=4.2;b=3.9;
      }
      if(u>.82&&Math.abs(v)<.32){r=1.4;g=1.26;b=1.16;}
    }else{
      // Opposed strip banks and a thin ceiling panel for grazing highlights.
      if(Math.abs(z)>.48&&Math.abs(v)<.65&&(Math.abs(u+.52)<.054||Math.abs(u+.32)<.033)){
        r=z>0?6.8:1.5;g=z>0?3.5:4.8;b=z>0?1.4:7;
      }
      if(v>.65&&Math.abs(u)<.16){r=3;g=3.5;b=4;}
      if(u>.89&&Math.abs(v)<.06){r=4;g=4;b=4;}
    }
    const i=4*(y*w+x);
    data[i]=T.DataUtils.toHalfFloat(r);
    data[i+1]=T.DataUtils.toHalfFloat(g);
    data[i+2]=T.DataUtils.toHalfFloat(b);
    data[i+3]=15360; // float16 1.0
  }
  const map=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType);
  map.mapping=T.EquirectangularReflectionMapping;
  map.needsUpdate=true;
  return map;
}
const shadowTypes={Off:T.PCFSoftShadowMap,Crisp:T.BasicShadowMap,Standard:T.PCFSoftShadowMap,Soft:T.PCFShadowMap};
const studioStyles={
  Loft:{reflect:true,environment:'Windows',strength:56,sun:-42,height:138,power:85,rim:80,shadow:'Soft',floor:true,backdrop:'Paper'},
  Ember:{reflect:true,environment:'Strips',strength:85,rotation:42,sun:46,height:53,power:125,rim:175,shadow:'Soft',floor:true,backdrop:'Copper'},
  Polar:{reflect:true,environment:'Strips',strength:114,rotation:-65,sun:-72,height:62,power:84,rim:160,shadow:'Crisp',floor:true,backdrop:'Night'}
};
const backdrops={Paper:['#f9f7ef','#a8b3bf'],Copper:['#815442','#190f17'],Night:['#25516b','#0c101d'],Slate:['#52636c','#141b20']};
const passes=['Lit','Base','Roughness','Metallic','Normals'];
const photoSizes={HD:[1280,720],FullHD:[1920,1080],Square:[2048,2048]};
const ranges={sun:[-160,160],height:[35,210],power:[0,180],rim:[0,200],ev:[-20,20],rotation:[-180,180],strength:[0,200]};
function lightingPreset(rig='Neutral'){
  return {rig,sun:-36,height:91,power:100,rim:100,ev:0,shadow:'Standard',floor:false,
    reflect:false,environment:'Softboxes',rotation:0,strength:62,backdrop:'Clear',...studioStyles[rig]};
}
let lamps=lightingPreset(),pass='Lit',photoSize='HD',rate=4;
const radians=Math.PI/180;
function wrapAngle(a){
  if(Math.abs(a)<=Math.PI)return a;
  return T.MathUtils.euclideanModulo(a+Math.PI,Math.PI*2)-Math.PI;
}
function advanceTurn(angle,seconds,rpm){
  return wrapAngle(angle+seconds*rpm*Math.PI/30);
}
function sheetPoses(start,tilt){
  // A full revolution, clockwise or anticlockwise, without duplicating frame 0.
  return Array.from({length:8},(_,i)=>({yaw:wrapAngle(start+i*Math.PI/4*Math.sign(rate)),elevation:tilt,zoom:1,distance:1}));
}
function illuminate(settings,renderer){
  const {rig,sun,height,power,rim:edge,ev,shadow,reflect,environment,rotation,strength}=settings;
  const [top,bottom,k,r,f]=rigs[rig];
  if(reflect&&!panoramas.has(environment))panoramas.set(environment,panorama(environment));
  scene.environment=reflect?panoramas.get(environment):null;
  scene.environmentRotation.y=rotation*radians;
  scene.environmentIntensity=strength/100;
  sky.color.set(top);sky.groundColor.set(bottom);
  key.color.set(k);rim.color.set(r);fill.color.set(f);
  const side=rig==='Ember'||rig==='Polar';
  sky.intensity=side?.65:1.35;
  fill.intensity=side?1.04:1.36;
  key.intensity=3.3*power/100;
  rim.intensity=4.1*edge/100;
  const a=sun*Math.PI/180;
  key.position.set(-Math.cos(a),height/100,Math.sin(a));
  key.castShadow=shadow!=='Off';
  key.shadow.radius=shadow==='Soft'?3.5:1;
  // Fixed light-space bounds keep the shadow texels still during a turn.
  const limit=settings.floor?.81:.56;
  Object.assign(key.shadow.camera,{left:-limit,right:limit,top:limit,bottom:-limit});
  key.shadow.camera.updateProjectionMatrix();
  if(renderer){
    renderer.toneMappingExposure=1.21*2**(ev/10);
    renderer.shadowMap.type=shadowTypes[shadow];
  }
  key.shadow.needsUpdate=true;
}

// Presentation settings stay outside the design history and the asset.
function studioShot(){
  const lod=presentation?{version:3,detail,distance,presentation:{...presentation},eco}:
    detail==='Close'&&distance===1?{version:1}:{version:2,detail,distance};
  return {format:'wmf-shot',...lod,design:design(),lighting:{...lamps},pass,photoSize,rate,
    view:{mode:state.modes==='Spin'?'Orbit':state.modes,yaw:wrapAngle(yaw),elevation,zoom},
    pose:player?{clip:player.name,time:player.time}:null};
}
function checkShot(value){
  const first=value?.version===3,lod=first||value?.version===2;
  requireFields(value,['format','version','design','lighting','pass','photoSize','rate','view','pose',
    ...(lod?['detail','distance']:[]),...(first?['presentation','eco']:[])],'shot');
  if(value.format!=='wmf-shot'||(!lod&&value.version!==1))throw RangeError('Unsupported studio shot version');
  if(lod&&(!levels.includes(value.detail)||!distances.includes(value.distance)))throw RangeError('Invalid shot detail');
  checkDesign(value.design);
  if(lod&&!Object.hasOwn(profiles,value.design.family))throw RangeError('No detail profiles for this master');
  const {lighting:s,view,pose}=value;
  requireFields(s,Object.keys(lightingPreset()),'lighting');
  requireFields(view,['mode','yaw','elevation','zoom'],'camera');
  for(const [k,[lo,hi]] of Object.entries(ranges)){
    if(!Number.isInteger(s[k])||s[k]<lo||s[k]>hi)throw RangeError('Invalid light control “'+k+'”');
  }
  const known=(list,v)=>typeof v==='string'&&Object.hasOwn(list,v);
  if(!known(rigs,s.rig)||!known(shadowTypes,s.shadow)||!(s.backdrop==='Clear'||known(backdrops,s.backdrop))||
     !['Softboxes','Windows','Strips'].includes(s.environment)||typeof s.reflect!=='boolean'||
     typeof s.floor!=='boolean'||(s.rig==='Original'&&s.reflect))throw RangeError('Invalid studio lighting');
  if(!passes.includes(value.pass)||!known(photoSizes,value.photoSize)||![-6,-4,-2,2,4,6].includes(value.rate))
    throw RangeError('Invalid studio capture settings');
  if(!['Orbit','Side','Hip','ADS'].includes(view.mode)||!Number.isFinite(view.yaw)||Math.abs(view.yaw)>Math.PI||
     !Number.isFinite(view.elevation)||Math.abs(view.elevation)>1.48||
     !Number.isFinite(view.zoom)||view.zoom<.74||view.zoom>2.3)throw RangeError('Invalid studio camera');
  if(first){
    if(!['Hip','ADS'].includes(view.mode)||typeof value.eco!=='boolean')throw RangeError('Invalid presentation view');
    checkPresentation(value.presentation);
  }
  if(value.design.family==='Tern'){
    requireFields(pose,['clip','time'],'pose');
    if(!known(motionSource.clips,pose.clip)||!Number.isFinite(pose.time)||pose.time<0||
       pose.time>motionSource.clips[pose.clip].at(-1)[0])throw RangeError('Invalid shot pose');
  }else if(pose!==null)throw RangeError('Only Tern supports a shot pose');
  return value;
}

// Fit every frame to the same subject radius, including an edited Tern pose.
// A fixed distance prevents the model pumping in and out between frames.
function turntable(start,tilt){
  const poses=sheetPoses(start,tilt);
  const cameras=poses.map(pose=>camera('Orbit',16/9,viewFrame(),pose));
  const point=new T.Vector3(),slope=Math.tan(cameras[0].fov*radians/2)*.9;
  let extra=0;
  root.updateMatrixWorld(true);
  for(const group of root.children)if(group.visible)for(const mesh of group.children){
    const pos=mesh.geometry.attributes.position;
    for(const c of cameras){
      const matrix=new T.Matrix4().multiplyMatrices(c.matrixWorldInverse,mesh.matrixWorld);
      for(let i=0;i<pos.count;i++){
        point.fromBufferAttribute(pos,i).applyMatrix4(matrix);
        extra=Math.max(extra,point.z+Math.max(Math.abs(point.x)/c.aspect,Math.abs(point.y))/slope);
      }
    }
  }
  for(const c of cameras){
    c.translateZ(extra);
    c.updateMatrixWorld();
  }
  return cameras;
}
