// WMF-R008. A 3dlab.portable/1 project with a hash-bound Foundry source.
// The standard studio settings come from 3DLab's project('studio',initialMap,{}).
const labStudio=/* STUDIO DEFAULTS */;
const exchangeLicense=/* LICENCE */;
const metaLimit=256*1024,modelLimit=2*1024*1024;
const exchangePaths=[['manifest.json',metaLimit],['project.json',metaLimit],
  ...Array.from({length:6},(_,i)=>['models/0'+(i+1)+'.glb',modelLimit])];
const packageLimit=2*metaLimit+6*modelLimit+4096;
async function sha256(bytes){
  if(!globalThis.crypto?.subtle)throw Error('ZIP checksums need the offline HTML, localhost or HTTPS.');
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
function projectJSON(value){
  const bytes=encode.encode(JSON.stringify(value)+'\n');
  if(bytes.length>metaLimit)throw RangeError('Project metadata exceeds 256 KiB');
  return bytes;
}
function inventory(){
  const {vertices,triangles,calls}=geometryStats();
  const parts={};
  for(const group of root.children)if(group.visible){
    const box=new T.Box3();
    for(const m of group.children)box.union(new T.Box3().setFromBufferAttribute(m.geometry.attributes.position));
    parts[group.name]={min:box.min.toArray(),max:box.max.toArray(),roles:group.children.map(m=>m.material.name)};
  }
  return {vertices,triangles,primitives:calls,parts};
}
// Do all work touching live meshes synchronously. Once hashing starts the
// workshop is free to switch family, dispose textures or scrub another clip.
function exchangeSnapshot({all=false,animated=false,shot=false}={}){
  if(animated&&!player)throw RangeError('Only Tern has animation clips');
  if(shot&&player?.blend)throw RangeError('Scrub to a pose or wait for the transition.');
  const source=shot?checkShot(studioShot()):checkDesign(design());
  const wmf={format:'wmf-interchange/1',detail,source,
    axes:{unit:'metre',up:'+Y',forward:'-Z',handedness:'right'},
    maps:coat?['baseColor sRGB','linear G roughness B metallic']:
      liveries.has(state.swatches)?['baseColor sRGB']:[],
    levels:{},author:'QSOL-IMC',license:'Apache-2.0'};
  if(shot&&presentation)wmf.camera=cameraFile();
  if(animated){
    wmf.pivots=motionSource.pivots;
    wmf.clips=Object.fromEntries(Object.entries(player.clips).map(([name,c])=>[name,c.duration]));
  }
  const models=[];
  // The rest-space coat is identical across LODs and rigs. Encode each PNG
  // once per snapshot without keeping stale pixels across edits.
  const images={};
  const sharedPaint=channel=>images[channel]??=coatPNG(channel);
  try{
    for(const level of all?levels:[detail]){
      selectDetail(level);
      for(const motion of animated?[false,true]:[false]){
        const asset=designName()+detailSuffix()+(motion?'-Animated':'')+'.glb';
        // Put the distinguishing fields first in the narrow 3DLab file menu.
        const name=level+(motion?'-Animated':'')+'-'+modelName()+'-'+(coat?.pattern??state.swatches);
        const bytes=pack(motion,sharedPaint);
        if(bytes.length>modelLimit||name.length>128)throw RangeError('Model exceeds the exchange profile');
        if(!motion)wmf.levels[level]=inventory();
        const pose=motion&&source.pose?{clip:Object.keys(wmf.clips).indexOf(source.pose.clip),
          time:source.pose.time,rate:1,weights:[]}:null;
        models.push({name,asset,level,motion,pose,bytes});
      }
    }
  }finally{
    selectDetail(wmf.detail);
    setModel();
  }
  const selected=models.findIndex(m=>m.level===detail&&m.motion===animated);
  const project=projectJSON({...labStudio,wmf,
    notice:'Weapon Model Foundry and 3D Lab · QSOL-IMC. Copyright 2026 Trent Slade and contributors. '+
      '3D Lab studio settings and Signal Rush map. WMF adds the editable source and model measurements.',
    license:exchangeLicense});
  return {name:designName()+'.wmf.zip',selected,project,models,wmf};
}
async function packageProject(snapshot){
  const {models,project,selected}=snapshot;
  const entries=models.map((m,i)=>[exchangePaths[i+2][0],m.bytes]);
  const manifest={format:'3dlab.portable/1',projectSHA256:await sha256(project),selected,showModel:true,
    models:await Promise.all(entries.map(async([path,bytes],i)=>{
      const {name,asset,level,motion,pose}=models[i];
      return {path,name,asset,level,motion,pose,size:bytes.length,sha256:await sha256(bytes)};
    }))};
  return writeArchive([['manifest.json',projectJSON(manifest)],['project.json',project],...entries]);
}
// Integrity checks detect transfer damage. Rebuild solely from a validated
// preset against the installed masters. No GLB decoder or external paths.
async function readPackage(file){
  if(file.size>packageLimit)throw RangeError('Package too large');
  const [manifest,project,...files]=readArchive(new Uint8Array(await file.arrayBuffer()),exchangePaths);
  const decode=new TextDecoder('utf-8',{fatal:true});
  const m=readFileData(decode.decode(manifest),metaLimit);
  if(m?.format!=='3dlab.portable/1'||!Array.isArray(m.models)||!files.length||
    m.models.length!==files.length||!Number.isInteger(m.selected)||!files[m.selected]||
    m.showModel!==true||m.projectSHA256!==await sha256(project))throw Error('Invalid project or checksum');
  for(const [i,data] of files.entries()){
    const entry=m.models[i];
    if(entry?.path!==exchangePaths[i+2][0]||entry.size!==data.length||entry.sha256!==await sha256(data))
      throw Error('Model '+(i+1)+' failed its integrity check');
  }
  const settings=readFileData(decode.decode(project),metaLimit);
  const w=settings?.wmf;
  if(settings?.format!=='3dlab.project/1'||w?.format!=='wmf-interchange/1'||!levels.includes(w.detail))
    throw Error('Choose an original Foundry ZIP with editable source');
  if(m.models[m.selected].level!==w.detail)throw Error('Selected level differs from the package');
  const source=readFileData(JSON.stringify(w.source));
  const shot=source?.format==='wmf-shot';
  if(shot){
    checkShot(source);
    if((source.detail??'Close')!==w.detail)throw Error('Shot and package levels differ');
  }else checkDesign(source);
  if(!Object.hasOwn(profiles,shot?source.design.family:source.family))throw Error('Missing detail profile');
  return {source,detail:w.detail};
}
