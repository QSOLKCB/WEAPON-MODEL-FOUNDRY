// Use the exact inlined assets and code distributed to artists.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {load} from './load.mjs';
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
const app=await load(html.split('<script type="module">')[1].split('// UI')[0]+`
export {catalogue,liveries,choose,applyDesign,design,root,player,seekMotion,selectDetail,detail,pack,sha256,
  records,filterRecords,emptyShelf,checkShelf,saveVariant,tagItems,removeVariant,readCatalogue,
  catalogueJSON,catalogueTotals,withAsset,catalogueAsset,arsenalPack};
`);
const {records,emptyShelf,checkShelf,saveVariant,tagItems,removeVariant,readCatalogue,
  catalogueJSON,withAsset,catalogueAsset,arsenalPack,sha256}=app;
const folder=process.argv[2]?'build/rebuilt-arsenal':'build/arsenal';
fs.mkdirSync(folder,{recursive:true});
const bytes=async blob=>new Uint8Array(await blob.arrayBuffer());
const input=name=>JSON.parse(fs.readFileSync('docs/r007/'+name+'.studio.json','utf8')).design;
const shelf=emptyShelf(),originals=records(shelf);
assert.deepEqual(app.catalogueTotals(),{designs:9,silhouettes:40,configurations:600});
assert.equal(new Set(originals.map(e=>e.id)).size,9);
const hashes=fs.readFileSync('docs/r006/GLB-SHA256SUMS','utf8');
const rescue=items=>app.filterRecords(items,' ReScUe  ','Originals','',new Set());
assert.deepEqual(rescue(originals).map(e=>e.id),['Tern-P4','Swift-S6','Heron-H8']);
const previews=new Set();
for(const row of originals){
  const {author,license,source,sourceSHA256,handoff}=row.credit;
  assert.equal(author,'QSOL-IMC');
  assert.equal(license,'Apache-2.0');
  assert.equal(sourceSHA256,await sha256(fs.readFileSync(source)));
  assert.ok(fs.existsSync('handoff/'+handoff+'/START.md'));
  app.choose(row.design.family);
  assert.deepEqual(row.design,app.design());
  const {glb,preview,motion}=catalogueAsset(row,false);
  assert.deepEqual(glb,app.pack());
  assert.ok(!motion);
  if(!process.argv[2])assert.ok(hashes.includes(await sha256(glb)+'  '+row.id+'-'));
  previews.add(await sha256(preview));
}
assert.equal(previews.size,9);
const d=input('Vector'),first=saveVariant(shelf,'Quay <&> " onload="oops',d,'World');
d.wear=0;
assert.equal(shelf.variants[0].design.wear,72);
const second=saveVariant(shelf,'Inspect',input('Tern'),'Distant');
shelf.favourites.push(first,'Ibis-I8');
tagItems(shelf,[first,second],'Night shift',false);
tagItems(shelf,[first],'Night shift',false);
const rows=records(shelf);
const search=(q='',mode='All',tag='')=>app.filterRecords(rows,q,mode,tag,new Set([second])).map(e=>e.id);
assert.deepEqual(search('GLACIER PDW  Slipstream','Favourites','Night shift'),[first]);
assert.deepEqual(search('','Variants'),[first,second]);
assert.deepEqual(search('WMF-002A','Selected'),[second]);
assert.deepEqual(search('qsol-imc apache-2.0 vane'),['Ibis-I8']);
assert.deepEqual(search('','Originals','Night shift'),[]);
assert.deepEqual(search('watership'),[]);
const json=catalogueJSON(shelf);
assert.deepEqual(readCatalogue(json),shelf);
assert.deepEqual(JSON.parse(json).entries,rows);
assert.equal(catalogueJSON(readCatalogue(json.replaceAll('QSOL-IMC','Imposter'))),json);
fs.writeFileSync(folder+'/Arsenal.catalogue.json',json);
for(const edit of [
  s=>s.variants.push(s.variants[0]),s=>s.variants[0].name='bad\nname',
  s=>s.variants[0].detail='missing',s=>s.variants[0].design.parts.stock='Unknown',
  s=>s.variants[0].id='../evil',s=>s.tags[first]=['x','x'],s=>s.tags['Unknown']=['x'],
  s=>s.tags[first]=Array.from({length:9},(_,i)=>String(i)),s=>s.variants[0].credit='Fake',
  s=>s.favourites.push(first),s=>s.favourites.push('Unknown')
]){
  const next=structuredClone(shelf);
  edit(next);
  assert.throws(()=>readCatalogue(JSON.stringify({format:'wmf-catalogue/1',collection:next})));
}
for(const bad of ['{}',json+' '.repeat(1024*1024),json.replace('"tags":','"tags":[],"tags":')])
  assert.throws(()=>readCatalogue(bad));
assert.throws(()=>removeVariant(shelf,'Ibis-I8'));
const next=structuredClone(shelf);
tagItems(next,[second],'Night shift',true);
removeVariant(next,first);
assert.deepEqual(next.tags,{});
assert.deepEqual(next.favourites,['Ibis-I8']);
while(next.variants.length<32)saveVariant(next,'Test',d,'World');
assert.throws(()=>saveVariant(next,'Extra',d,'Close'));
checkShelf(next);

// Compare isolated builds with individual workshop exports including edited clips.
for(const row of rows.filter(e=>e.variant)){
  app.applyDesign(row.design,true);
  app.selectDetail(row.detail);
  const {glb,motion,preview}=catalogueAsset(row,true);
  assert.equal(motion,row.id===second);
  assert.deepEqual(glb,app.pack(motion));
  assert.ok(!previews.has(await sha256(preview)));
}
app.seekMotion('Inspect',1.25);
const before=app.pack(true),root=app.root,source=app.design();
let disposed=0;
assert.throws(()=>withAsset(rows.at(-1),model=>{
  for(const m of model.materials)m.addEventListener('dispose',()=>disposed++);
  for(const g of model.geometry.values())g.addEventListener('dispose',()=>disposed++);
  throw Error('Stop');
}),/Stop/);
assert.ok(disposed>1);
await assert.rejects(arsenalPack([]));
await assert.rejects(arsenalPack([rows[0],rows[0]]));
await assert.rejects(arsenalPack([{...rows[0],id:'../outside'}]));
await assert.rejects(arsenalPack(rows,true,index=>{if(index===1)throw Error('Cancelled');}),/Cancelled/);
for(const [label,items] of [['Selection',rescue(originals)],['All',rows]]){
  const order=[];
  const zip=await bytes(await arsenalPack(items,true,(_,item)=>{order.push(item.id);}));
  assert.deepEqual(order,items.map(e=>e.id));
  assert.equal(await sha256(zip),await sha256(await bytes(await arsenalPack(items,true))));
  fs.writeFileSync(folder+'/'+label+'.zip',zip);
  console.log(label,zip.length,await sha256(zip));
}
assert.equal(app.root,root);
assert.equal(app.detail,'Distant');
assert.equal(app.player.time,1.25);
assert.deepEqual(app.design(),source);
assert.deepEqual(app.pack(true),before);
if(process.env.WMF_BENCH){
  const times=[];
  for(let i=0;i<12;i++){
    const start=performance.now();
    await arsenalPack(rows,true);
    if(i>0)times.push(Math.round(performance.now()-start));
  }
  console.log('All pack ms (11 warm runs)',times.sort((a,b)=>a-b).join(', '));
}
console.log('Arsenal · nine original GLBs, two edited variants, metadata, filters, limits, cancellation and isolated batches passed');

// Optional larger fixtures. Keep these out of the default CI artifact.
if(process.env.WMF_MATRIX){
  const all=originals.flatMap(({design})=>{
    let group=[design];
    for(const [slot,choices] of Object.entries(app.catalogue[design.family].choices))
      group=group.flatMap(row=>Object.keys(choices).map(id=>({...row,parts:{...row.parts,[slot]:id}})));
    return group;
  });
  assert.equal(all.length,40);
  async function fixture(name,items,clips=false){
    const zip=await arsenalPack(items,clips);
    fs.writeFileSync(folder+'/check-'+name+'.zip',await bytes(zip));
    console.log(name,items.length,zip.size);
  }
  for(const level of ['Close','World','Distant'])for(const section of [0,1]){
    const group=emptyShelf();
    for(const [i,design] of all.slice(section*20,(section+1)*20).entries()){
      const finish=i%2?[...app.liveries.keys()][i>>1]:design.finish;
      saveVariant(group,design.family+' '+(i+1),{...design,finish,wear:i*5},level);
    }
    await fixture(level+section,records(group).filter(e=>e.variant));
  }
  const full=emptyShelf();
  for(let seed=0;seed<32;seed++)saveVariant(full,'Full '+seed,{...input('Vector'),seed},'Close');
  await fixture('full',records(full),true);
}
