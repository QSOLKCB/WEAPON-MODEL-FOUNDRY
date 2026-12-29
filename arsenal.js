// WMF-R009. The nine original records come only from the installed masters.
// Keep personal metadata separate so an imported catalogue cannot replace credits.
const credits=/* ART RECORDS */;
const shelfKey='qsol.wmf.arsenal/1',shelfLimit=1024*1024,maxVariants=32;
const emptyShelf=()=>({variants:[],favourites:[],tags:{}});
const originalId=name=>name+'-'+catalogue[name].series;
function originals(){
  return Object.entries(catalogue).map(([family,spec])=>{
    const {swatches,...parts}=spec.defaults;
    if(spec.badges)parts.badge='None';
    const design={format:'wmf-preset',version:1,family,parts,finish:swatches,accent:'Factory',wear:0,seed:41};
    return {id:originalId(family),name:family+' '+spec.series,detail:'Close',design};
  });
}
function records(shelf){
  return [...originals(),...shelf.variants].map(item=>{
    const {family}=item.design,spec=catalogue[family],credit=credits[family];
    const silhouettes=Object.values(spec.choices).reduce((n,options)=>n*Object.keys(options).length,1);
    const tags=[...new Set([...credit.tags,...(shelf.tags[item.id]||[])])];
    return {...item,variant:item.id!==originalId(family),category:spec.category.split(' / ')[1],
      favourite:shelf.favourites.includes(item.id),tags,credit,silhouettes,
      configurations:silhouettes*(Object.keys(spec.finishes).length+liveries.size)};
  });
}
function checkLabel(text,limit,field){
  if(typeof text!=='string'||!text||text!==text.trim()||text.length>limit||/[\x00-\x1f\x7f]/.test(text))
    throw RangeError('Use 1–'+limit+' characters for '+field);
}
function checkShelf(shelf){
  requireFields(shelf,['variants','favourites','tags'],'collection');
  if(!Array.isArray(shelf.variants)||shelf.variants.length>maxVariants)
    throw RangeError('Keep up to '+maxVariants+' variants');
  const ids=new Set(originals().map(o=>o.id));
  for(const row of shelf.variants){
    requireFields(row,['id','name','design','detail'],'variant');
    if(typeof row.id!=='string'||!/^V[0-9]{4}$/.test(row.id)||ids.has(row.id)||!levels.includes(row.detail))
      throw RangeError('Invalid variant ID or level');
    checkLabel(row.name,40,'the name');
    readPreset(JSON.stringify(row.design));
    ids.add(row.id);
  }
  const f=shelf.favourites;
  if(!Array.isArray(f)||new Set(f).size!==f.length||!f.every(id=>ids.has(id)))
    throw RangeError('Invalid favourites');
  if(!shelf.tags||typeof shelf.tags!=='object'||Array.isArray(shelf.tags))throw RangeError('Invalid tag list');
  for(const [id,tags] of Object.entries(shelf.tags)){
    if(!ids.has(id)||!Array.isArray(tags)||tags.length>8||new Set(tags).size!==tags.length)
      throw RangeError('Keep up to eight distinct personal tags per entry');
    for(const tag of tags)checkLabel(tag,24,'a tag');
  }
  return shelf;
}
function saveVariant(shelf,name,design,level){
  checkLabel(name,40,'the name');
  if(!levels.includes(level))throw RangeError('Invalid asset detail');
  if(shelf.variants.length>=maxVariants)throw RangeError('Remove a saved variant first');
  const used=new Set(shelf.variants.map(v=>v.id));
  let n=1;
  while(used.has('V'+String(n).padStart(4,'0')))n++;
  const id='V'+String(n).padStart(4,'0');
  shelf.variants.push({id,name,detail:level,design:structuredClone(checkDesign(design))});
  return id;
}
function removeVariant(shelf,id){
  if(!shelf.variants.some(v=>v.id===id))throw RangeError('Only saved variants can be removed');
  shelf.variants=shelf.variants.filter(v=>v.id!==id);
  shelf.favourites=shelf.favourites.filter(k=>k!==id);
  delete shelf.tags[id];
}
function tagItems(shelf,ids,tag,remove){
  checkLabel(tag,24,'a tag');
  for(const id of ids){
    const other=(shelf.tags[id]||[]).filter(v=>v!==tag);
    if(!remove)other.push(tag);
    if(other.length)shelf.tags[id]=other;
    else delete shelf.tags[id];
  }
}
function filterRecords(items,query,filter,tag,selected){
  const words=query.toLowerCase().trim().split(/\s+/);
  return items.filter(item=>{
    if(filter==='Favourites'&&!item.favourite||filter==='Selected'&&!selected.has(item.id)||
       filter==='Variants'&&!item.variant||filter==='Originals'&&item.variant||tag&&!item.tags.includes(tag))return false;
    const {design:d,credit:c}=item;
    const parts=Object.entries(d.parts).flatMap(([k,id])=>[id,catalogue[d.family].choices[k]?.[id]]);
    const haystack=[item.id,item.name,item.category,item.detail,...item.tags,c.author,c.license,'WMF-'+c.handoff,
      d.family,catalogue[d.family].series,...parts,d.finish,d.accent,d.texture?.material,d.texture?.pattern]
      .join(' ').toLowerCase();
    return words.every(word=>haystack.includes(word));
  });
}
function catalogueTotals(){
  const designs=records(emptyShelf());
  return {designs:designs.length,
    silhouettes:designs.reduce((n,e)=>n+e.silhouettes,0),
    configurations:designs.reduce((n,e)=>n+e.configurations,0)};
}
function catalogueJSON(shelf){
  const entries=records(checkShelf(shelf));
  return JSON.stringify({format:'wmf-catalogue/1',...catalogueTotals(),entries,collection:shelf})+'\n';
}
function readCatalogue(text){
  const data=readFileData(text,shelfLimit);
  if(data?.format!=='wmf-catalogue/1')throw RangeError('Choose a Foundry catalogue JSON');
  return checkShelf(data.collection);
}

// Each job has its own CPU resources. Share only the immutable source buffers,
// profiles and pattern library with the viewport, even while a clip is playing.
function withAsset(item,visit){
  const d=checkDesign(item.design);
  if(!levels.includes(item.detail))throw RangeError('Invalid asset detail');
  const {badge='None',...parts}=d.parts;
  const model=assembleModel(d.family,{...parts,swatches:d.finish},d.accent,new Map());
  Object.assign(model,{badge,wear:d.wear,seed:d.seed,coat:d.texture,painted:null,
    detail:item.detail,shadow:{},player:d.family==='Tern'?presetPlayer(d):null});
  try{
    const triangles=prepareModel(model);
    return visit(model,triangles);
  }finally{
    releaseLevels(model.sources);
    disposePaint(model.painted);
    for(const material of model.materials)material.dispose();
  }
}
function catalogueAsset(item,clips){
  return withAsset(item,(model,triangles)=>{
    const motion=Boolean(clips&&model.player);
    const glb=packModel(model,motion,k=>coatPNG(k,model.painted));
    const preview=thumbnail(model);
    return {triangles,glb,preview,motion};
  });
}

function packPage(entries){
  // User labels and tags are text. Paths only use fixed, validated entry IDs.
  const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const cards=entries.map(e=>`<article>
<img width="480" height="240" src="${e.preview.path}" alt="${escape(e.name)}">
<h2>${escape(e.name)}</h2>
<p>${escape(e.category)} · ${escape(e.design.finish)} · ${e.detail} · ${e.triangles} triangles</p>
<p>${escape(e.tags.join(' / '))}</p>
<p><a href="${e.model.path}" download>${e.motion?'Animated':'Static'} GLB</a> · <a href="${e.preset.path}" download>Preset</a> · ${e.credit.author} · ${e.credit.license}</p>
</article>`).join('\n');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>The Arsenal · QSOL-IMC</title><style>
body{font:15px system-ui;margin:4vw;background:#11171b;color:#f2f3ed}
a{color:#ffac88}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:18px}
article{background:#1c272d;border:1px solid #354349;break-inside:avoid}img{width:100%;height:auto}h2,p{margin:12px 16px;overflow-wrap:anywhere}
@media print{body,article,a{background:white;color:black}}
</style><h1>The Arsenal · ${entries.length} assets</h1>
<a href="catalogue.json">Catalogue</a> · <a href="LICENSE">Licence</a> · <a href="SHA256SUMS">SHA-256</a>
<p>Use Load preset in Weapon Model Foundry to edit each design. Previews show the rest pose.</p><main>${cards}</main></html>\n`;
}

async function arsenalPack(items,clips=false,progress=()=>{}){
  const files=[],entries=[],sums=[],ids=new Set();
  if(!items.length)throw RangeError('Select at least one entry');
  let total=0;
  async function add(path,bytes){
    total+=bytes.length;
    if(total>64*1024*1024)throw RangeError('Pack exceeds 64 MiB. Select fewer entries.');
    const hash=await sha256(bytes);
    files.push([path,bytes]);
    sums.push(hash+'  '+path+'\n');
    return {path,bytes:bytes.length,sha256:hash};
  }
  const license=await add('LICENSE',encode.encode(exchangeLicense));
  for(const item of items){
    const {id,design}=item;
    if(typeof id!=='string'||ids.has(id)||!Object.hasOwn(credits,design.family)||
       (id!==originalId(design.family)&&!/^V[0-9]{4}$/.test(id)))throw RangeError('Invalid pack entry');
    ids.add(id);
    await progress(entries.length,item);
    const {triangles,glb,preview,motion}=catalogueAsset(item,clips);
    const model=await add('models/'+id+'.glb',glb);
    const image=await add('previews/'+id+'.png',preview);
    const preset=await add('presets/'+id+'.wmf.json',encode.encode(JSON.stringify(design)+'\n'));
    entries.push({...item,triangles,motion,model,preset,
      preview:{...image,width:thumbW,height:thumbH,modelSHA256:model.sha256}});
  }
  const manifest={format:'wmf-arsenal/1',license,entries};
  await add('catalogue.json',encode.encode(JSON.stringify(manifest,null,2)+'\n'));
  await add('index.html',encode.encode(packPage(entries)));
  files.push(['SHA256SUMS',encode.encode(sums.join(''))]);
  return writeArchive(files);
}
