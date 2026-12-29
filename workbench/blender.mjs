import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {app,digest} from './engine.mjs';

// No shell, command strings, user paths or user scripts. Each family has
// already passed the workshop validator. CI can use its pinned bpy wheel.
export function rebuild(items,bpy,add){
  const families=[...new Set(items.map(x=>x.preset.family))];
  const script=fileURLToPath(new URL('rebuild.py',import.meta.url));
  const cwd=mkdtempSync(join(tmpdir(),'wmf-'));
  try{
    const args=bpy?[]:['-b','-t','4','--factory-startup','--disable-autoexec','--python-exit-code','1','-P'];
    const env={...process.env,BLENDER_USER_CONFIG:join(cwd,'config'),BLENDER_USER_EXTENSIONS:join(cwd,'extensions')};
    const proc=spawnSync(bpy?'python':'blender',[...args,script,'--',...families],{
      cwd,env,timeout:180000,maxBuffer:8*1024*1024,encoding:'utf8'});
    if(proc.error)throw proc.error;
    if(proc.status!==0)throw Error('Blender failed · '+(proc.stdout+proc.stderr).trim().slice(-600));
    const get=f=>readFileSync(join(cwd,'build',f));
    const info=JSON.parse(get('sources.json'));
    const masters=new Map();
    for(const family of families){
      const {source,sourceSHA256}=app.credits[family];
      if(info.sources[source]!==sourceSHA256)throw Error('Rebuild the workshop for the current '+family+' source');
      const name=family==='Kestrel'?'kestrel-workshop':family.toLowerCase();
      const bytes=new Uint8Array(get(name+'.glb'));
      const path='masters/'+family;
      const glb=add(path+'.glb',bytes),blend=add(path+'.blend',get(family+'.blend'));
      masters.set(family,{bytes,record:{family,glb,blend,installedSHA256:digest(app.models[family])}});
    }
    return {masters,info:{...info,masters:[...masters.values()].map(m=>m.record)}};
  }finally{rmSync(cwd,{recursive:true,force:true});}
}
