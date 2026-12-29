// The collection is optional. Session-only edits and JSON backups still work
// when the browser denies file-origin storage or its quota is exhausted.
const arsenal=$('arsenal'),grid=$('catalogueGrid'),shelfEdit=$('shelfEdit');
const batch=new Set(),tiles=new Map();
let shelf,storedShelf,sessionOnly=false,collectionFilter='All',results=[],drawing=0,batchJob=null;
function hint(message,error=false){
  $('storageHint').textContent=message;
  $('storageHint').dataset.error=String(error);
}
function storageStatus(){
  hint(sessionOnly?'Session only · Download Catalogue to keep edits':'Favourites and variants saved in this browser',sessionOnly);
}
function loadShelf(){
  if(sessionOnly)return;
  try{
    const value=localStorage.getItem(shelfKey);
    const next=value===null?emptyShelf():checkShelf(readFileData(value,shelfLimit));
    // An ID from another tab may now refer to a different saved design.
    if(value!==storedShelf){batch.clear();discardTiles();}
    storedShelf=value;shelf=next;
  }catch{
    shelf??=emptyShelf();
    sessionOnly=true;
  }
}
function commitShelf(next){
  checkShelf(next);
  if(!sessionOnly){
    try{
      if(localStorage.getItem(shelfKey)!==storedShelf)sessionOnly=true;
      else{
        const text=JSON.stringify(next);
        localStorage.setItem(shelfKey,text);
        storedShelf=text;
      }
    }catch{sessionOnly=true;}
  }
  shelf=next;
  storageStatus();
  syncShelf();
}
function editShelf({group,title,info,field,value,limit,action,submit,extra,alternate}){
  $('editGroup').textContent=group;
  $('editTitle').textContent=title;
  $('editInfo').textContent=info;
  $('editError').textContent='';
  const input=$('editName');
  input.hidden=input.disabled=!field;
  input.value=value||'';
  input.maxLength=limit||40;
  input.setAttribute('aria-label',field||'Name');
  $('editSubmit').textContent=action;
  $('editExtra').hidden=!extra;
  $('editExtra').textContent=extra||'';
  function run(handler){
    try{
      if(handler(input.value.trim())!==false)shelfEdit.close();
    }catch(e){$('editError').textContent=e.message;}
  }
  $('editExtra').onclick=()=>run(alternate);
  $('shelfForm').onsubmit=e=>{e.preventDefault();run(submit);};
  shelfEdit.showModal();
  if(field){input.focus();input.select();}
}
$('editCancel').onclick=()=>shelfEdit.close();
function openItem(item){
  arsenal.close();
  restoreDesign(item.design,'Arsenal · '+item.name);
  selectDetail(item.detail);sync();
}
function discardTiles(){
  cancelAnimationFrame(drawing);
  for(const tile of tiles.values())if(tile.url)URL.revokeObjectURL(tile.url);
  tiles.clear();
}
function describeItem(item){
  const {design:d,credit:c}=item;
  const spec=catalogue[d.family];
  const parts=Object.entries(d.parts).map(([k,v])=>spec.choices[k]?.[v]??v).filter(v=>v!=='None');
  const info=[d.family+' '+spec.series+' · '+item.category,parts.join(' / '),
    [d.finish,d.texture?.pattern,d.accent,d.wear?d.wear+'% wear':'',item.detail].filter(Boolean).join(' · '),
    item.silhouettes+' silhouettes · '+item.configurations+' base configurations in this family',
    item.tags.join(' · '),'',c.author+' · '+c.license+' · WMF-'+c.handoff,c.source,'Source SHA-256 · '+c.sourceSHA256];
  editShelf({group:item.variant?'Saved variant':'Original artwork',title:item.name,info:info.join('\n'),
    action:'Open design',submit:()=>openItem(item),extra:item.variant?'Remove…':'',alternate:()=>{
      // A second explicit action protects saved work.
      shelfEdit.close();
      editShelf({group:'Saved variant',title:'Remove '+item.name+'?',info:'This removes the saved variant and its personal tags.',
        action:'Remove variant',submit:()=>{
          const next=structuredClone(shelf);
          removeVariant(next,item.id);
          batch.delete(item.id);
          discardTiles();commitShelf(next);
        }});
      return false;
    }});
}
function makeTile(item){
  const node=$('shelfTile').content.firstElementChild.cloneNode(true);
  const at=s=>node.querySelector(s);
  node.dataset.asset=item.id;
  at('.tileOpen').title='Open '+item.name+' in the workshop';
  at('.tileOpen').onclick=()=>openItem(item);
  at('.tileText strong').textContent=item.name;
  at('.tileCategory').textContent=item.variant?item.design.family+' · '+item.detail:item.category;
  at('.tilePick span').textContent=item.variant?item.id:catalogue[item.design.family].category.split(' ')[0];
  const pick=at('input'),star=at('.tileStar');
  pick.setAttribute('aria-label','Select '+item.name);
  pick.onchange=()=>{
    if(pick.checked)batch.add(item.id);
    else batch.delete(item.id);
    if(collectionFilter==='Selected')showItems();
    else selectionStatus();
  };
  star.setAttribute('aria-label','Favourite '+item.name);
  star.onclick=()=>{
    const next=structuredClone(shelf);
    if(next.favourites.includes(item.id))next.favourites=next.favourites.filter(id=>id!==item.id);
    else next.favourites.push(item.id);
    commitShelf(next);
    if(star.isConnected)star.focus({preventScroll:true});
  };
  at('.tileFoot button').setAttribute('aria-label','Details for '+item.name);
  return {node,pick,star,image:at('img'),info:at('.tileFoot button'),stats:at('.tileFoot span')};
}
function selectionStatus(){
  const hidden=batch.size-results.filter(e=>batch.has(e.id)).length;
  $('batchCount').textContent=batch.size+' selected'+(hidden?' · '+hidden+' hidden':'');
  $('selectResults').disabled=!results.some(item=>!batch.has(item.id));
  for(const id of ['clearBatch','tagBatch','exportBatch'])$(id).disabled=!batch.size;
  $('packClips').hidden=!records(shelf).some(item=>batch.has(item.id)&&item.design.family==='Tern');
}
function drawNext(){
  if(!arsenal.open||batchJob)return;
  const item=results.find(row=>!tiles.get(row.id).done);
  if(!item)return;
  const tile=tiles.get(item.id);
  tile.done=true;
  try{
    withAsset(item,(model,triangles)=>{
      const image=new Blob([thumbnail(model)],{type:'image/png'});
      tile.url=URL.createObjectURL(image);
      tile.image.src=tile.url;
      const d=item.design;
      tile.stats.textContent=(d.texture?.pattern??d.finish)+' · '+triangles.toLocaleString('en-AU')+' tri';
    });
  }catch(e){tile.stats.textContent='Preview unavailable';hint(e.message,true);}
  drawing=requestAnimationFrame(drawNext);
}
function showItems(){
  const rows=records(shelf);
  results=filterRecords(rows,$('findAsset').value,collectionFilter,$('assetTag').value,batch);
  const order=$('assetSort').value;
  if(order==='name')results.sort((a,b)=>a.name.localeCompare(b.name,'en'));
  if(order==='recent')results.sort((a,b)=>Number(b.variant)-Number(a.variant));
  const cards=results.map(item=>{
    if(!tiles.has(item.id))tiles.set(item.id,makeTile(item));
    const tile=tiles.get(item.id);
    tile.pick.checked=batch.has(item.id);
    tile.star.textContent=item.favourite?'★':'☆';
    tile.star.setAttribute('aria-pressed',item.favourite);
    tile.info.onclick=()=>describeItem(item);
    return tile.node;
  });
  grid.replaceChildren(...cards);
  if(!cards.length){
    const empty=document.createElement('div');
    empty.className='emptyShelf';empty.textContent='No matches. Try a different name, part or tag.';
    grid.appendChild(empty);
  }
  $('resultCount').textContent=cards.length+' of '+rows.length+' entries · '+shelf.variants.length+' saved variants';
  for(const button of $('assetFilters').querySelectorAll('button'))
    button.setAttribute('aria-pressed',button.textContent===collectionFilter);
  selectionStatus();
  cancelAnimationFrame(drawing);
  drawing=requestAnimationFrame(drawNext);
}
function syncShelf(){
  const rows=records(shelf),select=$('assetTag'),tag=select.value;
  const tags=[...new Set(rows.flatMap(e=>e.tags))].sort();
  select.replaceChildren(new Option('All tags',''),...tags.map(t=>new Option(t,t)));
  if(tags.includes(tag))select.value=tag;
  for(const id of batch)if(!rows.some(item=>item.id===id))batch.delete(id);
  showItems();
}
function resetFilters(){
  $('findAsset').value=$('assetTag').value='';
  $('assetSort').value='number';
  collectionFilter='All';
}
$('openArsenal').onclick=()=>{
  loadShelf();storageStatus();
  const {designs,silhouettes,configurations}=catalogueTotals();
  $('totalDesigns').textContent=designs+' originals · '+silhouettes+' silhouettes · '+configurations+' configurations';
  arsenal.showModal();
  resetFilters();syncShelf();grid.scrollTop=0;
  $('findAsset').focus();
};
$('closeArsenal').onclick=()=>arsenal.close();
arsenal.onclose=()=>{
  if(arsenal.open)return;
  stopBatch();
  discardTiles();grid.replaceChildren();
};
$('findAsset').oninput=$('assetTag').onchange=$('assetSort').onchange=()=>{showItems();grid.scrollTop=0;};
for(const button of $('assetFilters').querySelectorAll('button'))button.onclick=()=>{
  collectionFilter=button.textContent;showItems();grid.scrollTop=0;
};
$('selectResults').onclick=()=>{for(const item of results)batch.add(item.id);showItems();};
$('clearBatch').onclick=()=>{batch.clear();showItems();};
$('tagBatch').onclick=()=>{
  const change=(tag,remove)=>{
    const next=structuredClone(shelf);
    tagItems(next,batch,tag,remove);commitShelf(next);
  };
  editShelf({group:'Personal tags',title:batch.size+' selected',field:'Tag',limit:24,
    info:'Add or remove one personal tag on every selected entry, including hidden results. Original tags stay in place.',
    action:'Add tag',submit:tag=>change(tag,false),extra:'Remove tag',alternate:tag=>change(tag,true)});
};
$('keepVariant').onclick=()=>{
  const d=design(),level=detail;
  editShelf({group:'Save workshop design',title:family+' '+spec.series,field:'Variant name',
    value:family+' · '+(coat?.pattern??d.finish),info:[d.finish,level,'Parts, finish and clip edits'].join(' · '),
    action:'Save variant',submit:name=>{
      const next=structuredClone(shelf);
      const id=saveVariant(next,name,d,level);
      resetFilters();collectionFilter='Variants';commitShelf(next);
      tiles.get(id).node.scrollIntoView({block:'nearest'});
    }});
};
$('saveCatalogue').onclick=()=>saveBlob(new Blob([catalogueJSON(shelf)],{type:'application/json'}),'Arsenal.catalogue.json');
$('loadCatalogue').onclick=()=>$('catalogueFile').click();
$('catalogueFile').onchange=async()=>{
  const file=$('catalogueFile').files[0];
  if(!file)return;
  $('catalogueFile').value='';
  const current=shelf;
  try{
    if(file.size>shelfLimit)throw RangeError('Catalogue exceeds 1 MiB');
    const next=readCatalogue(await file.text());
    if(!arsenal.open||shelfEdit.open||current!==shelf||batchJob)return;
    editShelf({group:'Restore catalogue',title:'Replace your collection?',
      info:'Replace saved variants, tags and favourites with '+next.variants.length+' variants and '+
        next.favourites.length+' favourites from '+file.name+'? Built-in artwork is unchanged.',
      action:'Replace collection',submit:()=>{
        discardTiles();batch.clear();resetFilters();commitShelf(next);
      }});
  }catch(e){hint('Catalogue not loaded · '+e.message,true);}
};
function stopBatch(){
  batchJob=null;$('batchProgress').hidden=true;$('arsenalBody').inert=false;
  if(arsenal.open){$('exportBatch').focus();drawing=requestAnimationFrame(drawNext);}
}
$('stopBatch').onclick=stopBatch;
arsenal.oncancel=e=>{if(batchJob){e.preventDefault();stopBatch();}};
$('exportBatch').onclick=async()=>{
  if(batchJob||!batch.size)return;
  const job=batchJob=Symbol();
  const selected=records(shelf).filter(item=>batch.has(item.id));
  cancelAnimationFrame(drawing);
  $('arsenalBody').inert=true;$('batchProgress').hidden=false;$('stopBatch').focus();
  $('batchMeter').max=selected.length;
  try{
    const zip=await arsenalPack(selected,$('addClips').checked,async(i,item)=>{
      if(job!==batchJob)throw Error('Cancelled');
      $('batchMessage').textContent=(i+1)+' / '+selected.length+' · '+item.name;
      $('batchMeter').value=i;
      await new Promise(resolve=>requestAnimationFrame(resolve));
      if(job!==batchJob)throw Error('Cancelled');
    });
    if(job!==batchJob||!arsenal.open)return;
    saveBlob(zip,'Arsenal-'+selected.length+'.zip');
    hint(selected.length+' assets · '+zip.size.toLocaleString('en-AU')+' bytes · Includes licence and checksums');
  }catch(e){if(job===batchJob)hint(e.message,true);}
  finally{if(job===batchJob)stopBatch();}
};
