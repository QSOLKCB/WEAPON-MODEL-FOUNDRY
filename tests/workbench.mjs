// Exercise the published runtime, CLI from outside the checkout and SDK.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {run,WorkbenchError,resultFormat} from '../workbench/sdk.mjs';

const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const request=(command,fields={})=>JSON.stringify({format:'wmf-workbench/1',command,...fields});
const read=file=>fs.readFileSync(file,'utf8');
const example=read('workbench/requests/batch.json');
const {catalogue}=run(request('catalogue')).result;
const inspect=asset=>run(request('inspect'),{asset}).result.asset;
const output='build/workbench';
const originals=catalogue.families.map(({family})=>({id:family.toLowerCase(),family,levels:catalogue.levels,
  animated:family==='Tern'}));

function unpack({result,files},folder){
  assert.deepEqual(JSON.parse(Buffer.from(files.get('manifest.json'))),result);
  const sums=Buffer.from(files.get('SHA256SUMS')).toString().trim().split('\n');
  assert.equal(sums.length,files.size-1);
  for(const line of sums){
    const [digest,path]=line.split('  ');
    assert.equal(hash(files.get(path)),digest);
  }
  for(const [path,bytes] of files){
    const file=join(output,folder,path);
    fs.mkdirSync(dirname(file),{recursive:true});
    fs.writeFileSync(file,bytes);
  }
}

function rebuild(){
  const items=[...originals,...JSON.parse(read('workbench/requests/build.json')).items];
  const build=run(request('build',{items}),{bpy:process.argv.includes('--bpy')});
  const {blender}=build.result;
  assert.equal(blender.masters.length,9);
  const exact=blender.masters.filter(m=>m.glb.sha256===m.installedSHA256).length;
  const published=run(request('batch',{items})).result;
  let compared=0,identical=0;
  for(const [i,entry] of build.result.items.entries()){
    const master=blender.masters.find(m=>m.family===entry.preset.family);
    assert.equal(master.glb.sha256,entry.masterSHA256);
    for(const [l,level] of entry.levels.entries())for(const [k,m] of level.models.entries()){
      const ref=published.items[i].levels[l].models[k];
      assert.equal(m.triangles,ref.triangles);
      assert.deepEqual(m.meshes.toSorted(),ref.meshes.toSorted());
      if(m.sha256===ref.sha256)identical++;
      if(master.glb.sha256===master.installedSHA256)assert.deepEqual(m,ref);
      compared++;
    }
  }
  if(blender.version==='4.3.2')assert.equal(exact,9);
  unpack(build,'source');
  console.log('Blender',blender.version,exact,'of 9 identical master GLBs,',identical,'of',compared,'identical exports');
}

function matrix(){
  assert.deepEqual([catalogue.designs,catalogue.silhouettes,catalogue.configurations],[9,40,600]);
  const refs=new Set(read('docs/r006/GLB-SHA256SUMS').trim().split('\n').map(line=>line.split(' ')[0]));
  const items=[...originals,...['Vector','Tern'].map(id=>({
    id:id.toLowerCase()+'-paint',preset:JSON.parse(read('docs/r004/'+id+'.wmf.json')),
    animated:id==='Tern',levels:['World','Distant']
  }))];
  const job=run(request('batch',{items}));
  for(const entry of job.result.items)for(const level of entry.levels){
    for(const model of level.models){
      assert.deepEqual({path:model.path,...inspect(job.files.get(model.path))},model);
      refs.delete(model.sha256);
    }
  }
  assert.equal(refs.size,0);
  let cases=0;
  for(const {family,parts,finishes} of catalogue.families){
    const variants=Object.entries(parts).reduce((rows,[slot,ids])=>slot==='badge'?rows:
      rows.flatMap(p=>ids.map(id=>({...p,[slot]:id}))),[{}]);
    for(const choices of variants){
      const items=[...finishes,...catalogue.liveries].map((finish,i)=>({id:'m'+i,family,parts:choices,finish}));
      const command=process.env.WMF_MATRIX?'batch':'validate';
      const {result}=run(request(command,{items}));
      for(const [i,entry] of result.items.entries()){
        assert.equal(entry.preset.finish,items[i].finish);
        if(command==='batch')assert.equal(entry.levels[0].models[0].images.length,Number(i>=5));
        cases++;
      }
    }
  }
  assert.equal(cases,600);
  console.log('31 reference hashes matched,',cases,process.env.WMF_MATRIX?'exports inspected':'recipes validated');
}

function defects(job){
  const bad=(text,code='REQUEST',opts)=>assert.throws(()=>run(text,opts),e=>e instanceof WorkbenchError&&e.code===code);
  const valid={id:'a',family:'Tern'};
  for(const item of [null,{...valid,id:'../../x'},{...valid,id:'A'},{...valid,animated:1},
    {...valid,family:'__proto__'},{...valid,parts:{front:'Fin'}},{...valid,levels:[]},{...valid,levels:['World','World']},
    {...valid,parts:{badge:'Vector'}},{...valid,seed:65536},{...valid,texture:{chips:-1}},
    {...valid,texture:{strokes:[['Bars','#ff0000',1,0,256]]}},{...valid,texture:null},
    {...valid,finish:'nope'},{...valid,preset:catalogue.families[1].preset},{...valid,parts:'Blade'},
    {...valid,family:'Ibis',animated:true},{...valid,script:'x'},{id:'x',preset:{format:'wmf-preset',version:99}}])
    bad(request('generate',{item}));
  for(const items of [[],[valid,valid],Array(33).fill(valid)])bad(request('batch',{items}));
  bad(request('catalogue',{file:'x'}));
  bad(request('missing'));
  bad(request('inspect').replace('/1','/2'));
  bad('{"command":"catalogue","format":"wmf-workbench/1","comm\\u0061nd":"catalogue"}');
  bad('{');
  bad(' '.repeat(262145));
  bad(request('inspect'),'INPUT');
  const tern=job.result.items[1].levels[0].models[1];
  const bytes=job.files.get(tern.path);
  const prefix=new Uint8Array(bytes.length+1);
  prefix.set(bytes,1);
  assert.equal(inspect(prefix.subarray(1)).sha256,tern.sha256);
  const jsonSize=new DataView(bytes.buffer).getUint32(12,true);
  const doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jsonSize)));
  const offset=i=>28+jsonSize+doc.bufferViews[i].byteOffset;
  const prim=doc.meshes[0].primitives[0];
  for(const mutate of [
    b=>b[0]=0,
    b=>b[offset(doc.images[0].bufferView)+50]^=64,
    b=>b[offset(doc.images[1].bufferView)+16]^=1,
    b=>b.fill(0,offset(doc.accessors[prim.indices].bufferView),offset(doc.accessors[prim.indices].bufferView)+6),
    b=>new DataView(b.buffer).setFloat32(offset(doc.accessors[prim.attributes.POSITION].bufferView),NaN,true)
  ]){
    const asset=bytes.slice();mutate(asset);
    bad(request('inspect'),'ASSET',{asset});
  }
  const moved=bytes.slice(),at=offset(doc.accessors[prim.indices].bufferView);
  const indices=new Uint16Array(moved.buffer,at,6);
  indices.set([...indices.slice(3),...indices.slice(0,3)]);
  assert.notEqual(tern.sha256,hash(moved));
  assert.equal(inspect(moved).geometrySHA256,tern.geometrySHA256);
}

function cli(job){
  const cwd=fs.mkdtempSync(join(tmpdir(),'wmf test ')),script=resolve('workbench/cli.mjs');
  function invoke(input,options=[],ok=false){
    const p=spawnSync(process.execPath,[script,...options],{cwd,input,encoding:'utf8'});
    assert.equal(p.status,ok?0:1,p.stderr.slice(0,400));
    assert.equal(p.stderr,'');
    const result=JSON.parse(p.stdout);
    assert.equal(result.format,resultFormat);assert.equal(result.ok,ok);
    return result;
  }
  try{
    const out=['--out','review'],item={family:'Tern',id:'run',animated:true};
    invoke(request('batch',{items:[item,{...item,id:'oops',finish:'missing'}]}),out);
    assert.deepEqual(fs.readdirSync(cwd),[]);
    invoke(request('build',{items:[item]}));
    invoke(request('catalogue'),out);
    invoke('{');
    invoke(Buffer.from([0xff]));
    invoke(request('inspect'));
    invoke(' '.repeat(262145));
    assert.deepEqual(invoke('',[resolve('workbench/requests/batch.json'),...out],true),job.result);
    invoke(example,out);
    for(const [path,bytes] of job.files)assert.equal(hash(fs.readFileSync(join(cwd,'review',path))),hash(bytes));
    const model=job.result.items[1].levels[0].models[1];
    const {path,...metadata}=model;
    assert.deepEqual(invoke(request('inspect'),['-','--asset',join('review',path)],true).asset,metadata);
    const result=invoke(request('generate',{item}),['--out','single'],true);
    assert.equal(result.items[0].levels[0].models.length,2);
  }finally{fs.rmSync(cwd,{recursive:true,force:true});}
}
if(process.argv.includes('--build'))rebuild();
else{
  const job=run(example);
  assert.equal(Buffer.from(job.files.get('SHA256SUMS')).toString(),read('docs/r011/BATCH-SHA256SUMS'));
  unpack(job,'review');
  defects(job);
  matrix();
  assert.deepEqual(run(example).result,job.result);
  cli(job);
  console.log('Workbench SDK, CLI, batch replay, preflight, malformed GLBs and no-clobber checks passed');
}
