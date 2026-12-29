import {openSync,readSync,fstatSync,closeSync,mkdirSync,writeFileSync,unlinkSync,rmdirSync,lstatSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {maxBytes} from '../examples/src/asset.js';
import {resultFormat,WorkbenchError} from './errors.mjs';

const usage='bun workbench/cli.mjs [request.json | -] [--asset file.glb] [--out NEW_DIR] [--bpy]';
function options(args){
  const opts={};
  while(args.length){
    const arg=args.shift();
    if(arg==='--bpy'&&!opts.bpy)opts.bpy=true;
    else if(['--asset','--out'].includes(arg)&&!opts[arg]&&args[0]&&!args[0].startsWith('-'))opts[arg]=args.shift();
    else if(!opts.request&&(arg==='-'||!arg.startsWith('-')))opts.request=arg;
    else throw new WorkbenchError('USAGE',usage);
  }
  return opts;
}
function read(path,limit){
  if(!lstatSync(path).isFile())throw new WorkbenchError('INPUT','Expected a regular file');
  const fd=openSync(path,'r');
  try{
    const {size}=fstatSync(fd);
    if(size>limit)throw new WorkbenchError('INPUT','File exceeds '+limit+' bytes');
    const bytes=new Uint8Array(size);
    for(let at=0;at<size;){
      const n=readSync(fd,bytes,at,size-at,null);
      if(!n)throw new WorkbenchError('INPUT','File changed during read');
      at+=n;
    }
    return bytes;
  }finally{closeSync(fd);}
}
async function stdin(limit){
  const chunks=[];
  let total=0;
  for await(const chunk of process.stdin){
    total+=chunk.length;
    if(total>limit)throw new WorkbenchError('INPUT','Request exceeds 256 KiB');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

// Publish only after all items succeed. Reserve a NEW directory exclusively.
// A failed write removes only entries created by this process. SHA256SUMS is last.
function publish(out,files){
  const target=resolve(out);
  mkdirSync(dirname(target),{recursive:true});
  mkdirSync(target,{mode:0o700});
  const dirs=new Set([target]),created=[];
  try{
    for(const [name,bytes] of files){
      const file=join(target,name),folder=dirname(file);
      if(!dirs.has(folder)){
        const parent=dirname(folder);
        if(!dirs.has(parent)){mkdirSync(parent);dirs.add(parent);}
        mkdirSync(folder);dirs.add(folder);
      }
      const fd=openSync(file,'wx');
      created.push(file);
      try{writeFileSync(fd,bytes);}finally{closeSync(fd);}
    }
  }catch(e){
    for(const file of created)try{unlinkSync(file);}catch{}
    for(const dir of [...dirs].reverse())try{rmdirSync(dir);}catch{}
    throw e;
  }
}

async function main(){
  const opts=options(process.argv.slice(2));
  const {run,limits}=await import('./sdk.mjs');
  const input=opts.request&&opts.request!=='-'?read(opts.request,limits.requestBytes):await stdin(limits.requestBytes);
  const text=new TextDecoder('utf-8',{fatal:true}).decode(input);
  const out=opts['--out'];
  if(out&&lstatSync(out,{throwIfNoEntry:false}))throw new WorkbenchError('IO','Output path already exists');
  const asset=opts['--asset']?read(opts['--asset'],maxBytes):undefined;
  const {result,files}=run(text,{asset,bpy:opts.bpy,output:Boolean(out)});
  if(files.size)publish(out,files);
  return result;
}

try{
  console.log(JSON.stringify(await main()));
}catch(e){
  const code=e instanceof WorkbenchError?e.code:'IO';
  console.log(JSON.stringify({format:resultFormat,ok:false,error:{code,message:e.message.slice(0,800)}}));
  process.exitCode=1;
}
