import {app} from './engine.mjs';

export const format='wmf-workbench/1';
export const limits=Object.freeze({requestBytes:256*1024,items:32,outputBytes:64*1024*1024});
const defaults=new Map(app.originals().map(o=>[o.design.family,o.design]));

export function catalogue(){
  return {...app.catalogueTotals(),limits,levels:app.levels,accents:Object.keys(app.accents),
    liveries:[...app.liveries.keys()],texture:{defaults:app.freshCoat(),patterns:app.motifs,
      materials:Object.keys(app.treatments),brushes:app.brushes},
    families:[...defaults].map(([family,preset])=>{
      const spec=app.catalogue[family];
      const parts=Object.fromEntries(Object.entries(spec.choices).map(([k,v])=>[k,Object.keys(v)]));
      if(spec.badges)parts.badge=['None',...spec.badges];
      return {family,series:spec.series,parts,finishes:Object.keys(spec.finishes),
        clips:family==='Tern'?Object.keys(app.motionSource.clips):[],preset,credit:app.credits[family]};
    })};
}

function fields(obj,keys){
  if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error('Expected an object');
  for(const key of Object.keys(obj))
    if(!keys.includes(key))throw Error('Unknown field '+key.slice(0,48));
}
function design(item){
  if('preset' in item){
    fields(item,['id','levels','animated','preset']);
    return item.preset;
  }
  fields(item,['id','levels','animated','family','parts','finish','accent','wear','seed','texture']);
  const base=defaults.get(item.family);
  if(!base)throw Error('Unknown family');
  const d=structuredClone(base);
  if('parts' in item){
    fields(item.parts,Object.keys(d.parts));
    Object.assign(d.parts,item.parts);
  }
  for(const key of ['finish','accent','wear','seed'])if(key in item)d[key]=item[key];
  if('texture' in item){
    const coat=app.freshCoat();
    fields(item.texture,Object.keys(coat));
    d.version=2;
    d.texture={...coat,seed:d.seed,...item.texture};
  }
  return d;
}

function plan(item,ids){
  const {id,levels=['Close'],animated=false}=item;
  if(typeof id!=='string'||!/^[a-z][a-z0-9-]{0,31}$/.test(id)||ids.has(id))throw Error('Invalid or duplicate item ID');
  ids.add(id);
  if(!Array.isArray(levels)||!levels.length||new Set(levels).size!==levels.length||
    !levels.every(level=>app.levels.includes(level)))throw Error('Expected distinct detail levels');
  // Validate the exact file the artist will reopen, including its size.
  const preset=app.readPreset(JSON.stringify(design(item))+'\n');
  if(typeof animated!=='boolean'||(animated&&preset.family!=='Tern'))throw Error('Animation requires Tern');
  return {id,levels,animated,preset};
}

export function parseRequest(text){
  if(typeof text!=='string')throw Error('Supply JSON text');
  const request=app.readFileData(text,limits.requestBytes);
  if(request?.format!==format)throw Error('Expected '+format);
  const {command}=request;
  if(!['catalogue','validate','generate','batch','build','inspect'].includes(command))throw Error('Unknown command');
  const single=command==='generate',read=command==='catalogue'||command==='inspect';
  fields(request,['format','command',...(read?[]:[single?'item':'items'])]);
  if(read)return {command};
  const items=single?[request.item]:request.items;
  if(!Array.isArray(items)||items.length<1||items.length>limits.items)throw Error('Expected 1 to 32 items');
  const ids=new Set();
  return {command,items:items.map((item,i)=>{
    try{return plan(item,ids);}
    catch(error){throw Error((single?'item':'items['+i+']')+' · '+error.message);}
  })};
}
