// WMF-R003. History and portable files share a canonical design snapshot.
// No camera, playback clock, binary resources or DOM state is serialised.
const presetLimit=16384;
function design(){
  const parts=Object.fromEntries(Object.keys(spec.choices).map(slot=>[slot,state[slot]]));
  if(spec.badges)parts.badge=badge;
  const value={format:'wmf-preset',version:1,family,parts,finish:state.swatches,accent,wear,seed};
  if(coat){
    value.version=2;
    value.texture=structuredClone(coat);
  }
  if(player&&JSON.stringify(player.keys)!==JSON.stringify(motionSource.clips)){
    value.motion=Object.fromEntries(Object.entries(player.keys).map(([clip,rows])=>
      [clip,rows.map(row=>row.slice(4))]));
  }
  return value;
}
function requireFields(obj,names,where){
  if(!obj||typeof obj!=='object'||Array.isArray(obj))throw RangeError('Expected '+where+' object');
  for(const k of names)if(!Object.hasOwn(obj,k))throw RangeError('Missing '+where+' field “'+k+'”');
  for(const k of Object.keys(obj))if(!names.includes(k))throw RangeError('Unknown '+where+' field “'+k.slice(0,48)+'”');
}
function checkMotion(motion){
  requireFields(motion,Object.keys(motionSource.clips),'motion');
  const limits=[[-20,20],[-60,60],[-45,45],[-60,0]];
  for(const [name,keys] of Object.entries(motionSource.clips)){
    const rows=motion[name];
    if(!Array.isArray(rows)||rows.length!==keys.length)throw RangeError('Wrong key count for '+name);
    rows.forEach((row,i)=>{
      const locked=i===keys.length-1||(!i&&name!=='Equip');
      if(!Array.isArray(row)||row.length!==4||row.some((v,k)=>{
        if(!Number.isFinite(v))return true;
        const [lo,hi]=limits[k],units=v*(k===3?10:100);
        return v<lo||v>hi||(locked&&v!==0)||Math.abs(units-Math.round(units))>1e-8;
      }))throw RangeError('Invalid '+name+' pose at key '+(i+1));
    });
  }
}
function readFileData(text,limit=presetLimit){
  if(new TextEncoder().encode(text).length>limit)throw RangeError('Preset exceeds '+limit/1024+' KiB');
  let d;
  try{d=JSON.parse(text);}catch{throw RangeError('Invalid JSON. Choose a Foundry preset or shot.');}
  // JSON.parse keeps only the last duplicate. Reject ambiguous designs,
  // including keys that differ only in their JSON escape spelling.
  const fields=[];
  for(const [token] of text.matchAll(/[{}]|"(?:\\.|[^"\\])*"\s*:?/g)){
    if(token==='{')fields.push(new Set());
    else if(token==='}')fields.pop();
    else if(token.endsWith(':')){
      const id=JSON.parse(token.slice(0,-1));
      if(fields.at(-1).has(id))throw RangeError('Duplicate field “'+id.slice(0,48)+'”');
      fields.at(-1).add(id);
    }
  }
  return d;
}
function readPreset(text){
  return checkDesign(readFileData(text));
}
function checkDesign(d){
  if(d?.format!=='wmf-preset')throw RangeError('Expected a wmf-preset JSON file');
  if(d.version!==1&&d.version!==2)throw RangeError('Unsupported preset version. This workshop reads versions 1 and 2.');
  if(d.version===2&&!Object.hasOwn(d,'texture'))throw RangeError('Missing texture for preset version 2');
  const motion=Object.hasOwn(d,'motion');
  requireFields(d,['format','version','family','parts','finish','accent','wear','seed',
    ...(d.version===2?['texture']:[]),...(motion?['motion']:[])],'preset');
  if(d.version===2)checkCoat(d.texture);
  if(typeof d.family!=='string'||!Object.hasOwn(catalogue,d.family))throw RangeError('Unknown model family');
  const model=catalogue[d.family],slots=Object.keys(model.choices);
  if(model.badges)slots.push('badge');
  requireFields(d.parts,slots,d.family+' parts');
  for(const slot of slots){
    const id=d.parts[slot];
    const allowed=slot==='badge'?['None',...model.badges]:Object.keys(model.choices[slot]);
    if(!allowed.includes(id))throw RangeError(d.family+' '+slot+' “'+(typeof id==='string'?id.slice(0,48):'?')+
      '” is incompatible. Choose '+allowed.join(' or ')+'.');
  }
  const available=master(d.family).nodes.map(n=>n.name);
  for(const id of Object.values(d.parts))if(id!=='None'&&!available.includes(id))
    throw RangeError('This build has no '+id+' part');
  validateFinish(model.finishes,d.finish);
  if(typeof d.accent!=='string'||!Object.hasOwn(accents,d.accent))throw RangeError('Unknown signal colour');
  if(!Number.isInteger(d.wear)||d.wear<0||d.wear>100)throw RangeError('Wear must be an integer from 0 to 100');
  if(!Number.isInteger(d.seed)||d.seed<0||d.seed>65535)throw RangeError('Seed must be an integer from 0 to 65535');
  if(motion){
    if(d.family!=='Tern')throw RangeError('Only Tern supports motion keys');
    checkMotion(d.motion);
  }
  return d;
}
function presetPlayer(d){
  const next=newPlayer();
  if(d.motion)for(const [name,keys] of Object.entries(next.keys)){
    keys.forEach((row,i)=>row.splice(4,4,...d.motion[name][i]));
    next.clips[name]=bakeMotion(keys);
  }
  return next;
}
// Only called with a validated file or an internal snapshot. Stage edited
// tracks before replacing a live family. Bindings never come from the file.
function applyDesign(d,restart=false){
  const changed=d.family!==family;
  const rebuild=d.family==='Tern'&&(changed||restart||
    JSON.stringify(d.motion)!==JSON.stringify(design().motion));
  const next=rebuild?presetPlayer(d):null;
  if(changed)choose(d.family);
  for(const slot of Object.keys(spec.choices))state[slot]=d.parts[slot];
  state.swatches=d.finish;
  badge=d.parts.badge??'None';
  ({wear,seed,accent}=d);
  coat=d.texture?structuredClone(d.texture):null;
  if(next){
    const {name,time}=player;
    player=next;
    seekMotion(restart?'Inspect':name,restart?0:time);
  }
  setModel();
}
function designHistory(limit=64){
  const entries=[];
  let cursor=-1,gesture=null,revision=0;
  return {
    entries,
    get cursor(){return cursor;},
    get revision(){return revision;},
    end(){gesture=null;},
    record(value,label,control=null){
      const json=JSON.stringify(value);
      if(entries[cursor]?.json===json)return false;
      const replace=control&&control===gesture;
      gesture=control;
      entries.length=cursor+(replace?0:1);
      if(entries.at(-1)?.json!==json)entries.push({json,label});
      else gesture=null;
      if(entries.length>limit)entries.shift();
      cursor=entries.length-1;
      revision++;
      return true;
    },
    go(index){
      if(!Number.isInteger(index)||index===cursor||!entries[index])return null;
      gesture=null;
      cursor=index;
      revision++;
      return JSON.parse(entries[index].json);
    }
  };
}

// One pinned pose only. Own all mutable mesh buffers and materials, but
// leave the shared, immutable livery textures in the workshop's cache.
function viewFrame(){
  return {spec,centre,span,optic:state.optic};
}
function pinDesign(){
  const model=root.clone(false),copies=new Map();
  const maps=[];
  for(const group of root.children.filter(g=>g.visible)){
    const clone=group.clone();
    for(const mesh of clone.children){
      mesh.geometry=mesh.geometry.clone();
      if(!copies.has(mesh.material)){
        const copy=mesh.material.clone();
        if(painted&&copy.map===painted.map){
          copy.map=coatMap(painted.map.image.data.slice(),true);
          copy.roughnessMap=copy.metalnessMap=coatMap(painted.mr.image.data.slice(),false);
          maps.push(copy.map,copy.roughnessMap);
        }
        copies.set(mesh.material,copy);
      }
      mesh.material=copies.get(mesh.material);
    }
    model.add(clone);
  }
  return {model,design:design(),detail,frame:viewFrame(),dispose(){
    model.traverse(o=>o.geometry?.dispose());
    for(const m of copies.values())m.dispose();
    for(const map of maps)map.dispose();
  }};
}
function comparisonFrame(a,b){
  if(a.spec!==b.spec)return a;
  const start=Math.min(a.centre-a.span/2,b.centre-b.span/2);
  const end=Math.max(a.centre+a.span/2,b.centre+b.span/2);
  return {...a,centre:(start+end)/2,span:end-start};
}
