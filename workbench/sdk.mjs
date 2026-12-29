// Synchronous, local SDK. A request produces a detached result and a map
// of relative paths to bytes. Only the CLI publishes to the filesystem.
import {app,digest,workshopSHA256} from './engine.mjs';
import {catalogue,limits,parseRequest} from './request.mjs';
import {inspect} from './inspect.mjs';
import {rebuild} from './blender.mjs';
import {sheet} from './sheet.mjs';

import {resultFormat,WorkbenchError} from './errors.mjs';
export {limits,resultFormat,WorkbenchError};
function stage(code,operation){
  try{return operation();}
  catch(e){throw new WorkbenchError(code,e.message.slice(0,800));}
}

function exportItem(item,index,masters,add){
  const {id,preset,animated}=item,{family}=preset;
  const prefix='assets/'+String(index+1).padStart(2,'0')+'-'+id+'/';
  const installed=app.models[family];
  // No await or caller callbacks during this swap. The isolated model uses
  // the fresh Blender master even if Blender produced different GLB bytes.
  if(masters)app.models[family]=masters.get(family).bytes;
  try{
    const recipe=add(prefix+'design.wmf.json',JSON.stringify(preset)+'\n');
    const levels=item.levels.map(detail=>app.withAsset({design:preset,detail},(model,triangles)=>{
      const images={};
      const encode=key=>images[key]??=app.coatPNG(key,model.painted);
      const preview=add(prefix+detail+'.png',app.thumbnail(model));
      const models=(animated?[false,true]:[false]).map(motion=>{
        const bytes=app.packModel(model,motion,encode);
        const path=prefix+detail+(motion?'-Animated':'')+'.glb';
        const info=inspect(bytes);
        if(info.triangles!==triangles||info.detail!==detail||Boolean(info.clips.length)!==motion)
          throw Error('Generated asset disagrees with model');
        add(path,bytes);
        return {path,...info};
      });
      return {detail,preview,models};
    }));
    return {id,preset,recipe,levels,credit:app.credits[family],masterSHA256:digest(app.models[family])};
  }finally{app.models[family]=installed;}
}

export function run(text,{asset,bpy=false,output}={}){
  const {command,items}=stage('REQUEST',()=>parseRequest(text));
  if(output!==undefined&&output!==['generate','batch','build'].includes(command))
    throw new WorkbenchError('USAGE','Use --out only for generate, batch and build');
  if((command==='inspect')!==(asset!==undefined)||bpy&&command!=='build')
    throw new WorkbenchError('INPUT','Supply asset bytes only for inspect and bpy only for build');
  const result={format:resultFormat,ok:true,command,workshopSHA256};
  const files=new Map();
  let total=0;
  function add(path,value){
    const bytes=typeof value==='string'?new TextEncoder().encode(value):value;
    total+=bytes.length;
    if(total>limits.outputBytes)throw Error('Output exceeds 64 MiB. Split the batch.');
    if(files.has(path))throw Error('Duplicate output '+path);
    files.set(path,bytes);
    return {path,bytes:bytes.length,sha256:digest(bytes)};
  }
  if(command==='catalogue')result.catalogue=catalogue();
  else if(command==='validate')result.items=items;
  else if(command==='inspect')result.asset=stage('ASSET',()=>inspect(asset));
  else{
    const fresh=command==='build'?stage('BLENDER',()=>rebuild(items,bpy,add)):null;
    if(fresh)result.blender=fresh.info;
    stage('EXPORT',()=>{
      result.items=items.map((item,i)=>exportItem(item,i,fresh?.masters,add));
      result.license=add('LICENSE',app.exchangeLicense);
      result.sheet=add('index.html',sheet(result));
      add('manifest.json',JSON.stringify(result,null,2)+'\n');
      add('SHA256SUMS',[...files].map(([path,bytes])=>digest(bytes)+'  '+path+'\n').join(''));
    });
  }
  // Match the wire representation exactly, including optional material slots.
  return {result:JSON.parse(JSON.stringify(result)),files};
}
