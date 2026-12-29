// Keep the exact previewed bytes until the artist changes an option or closes
// the panel. A pending digest from an older preview cannot publish its result.
const packagePanel=$('packagePanel');
let packageRevision=0;
function clearPackage(){
  packageRevision++;
  $('savePackage').disabled=true;
  $('savePackage').onclick=null;
  $('packageFiles').replaceChildren();
}
async function previewPackage(){
  clearPackage();
  const revision=packageRevision,cost=$('packageCost');
  cost.dataset.error='false';
  cost.textContent='Computing SHA-256…';
  try{
    const snapshot=exchangeSnapshot({all:$('allLevels').checked,
      animated:$('withMotion').checked,shot:$('withShot').checked});
    const {models,wmf,selected}=snapshot;
    const maps=wmf.maps.length===2?'Paint + response':wmf.maps.length?'Pattern':'Classic';
    const pose=wmf.source.pose;
    $('packageSummary').textContent=state.swatches+' · '+maps+' · '+wmf.detail+
      (pose?' · '+pose.clip+' '+pose.time.toFixed(2)+' s':'')+(wmf.camera?' · Camera JSON':'');
    models.forEach(({level,motion,bytes},i)=>{
      const row=document.createElement('div');
      row.className=i===selected?'row selected':'row';
      const title=document.createElement('b'),tri=document.createElement('span'),size=document.createElement('span');
      title.textContent='0'+(i+1)+'  '+level+(motion?' + clips':'');
      tri.textContent=wmf.levels[level].triangles.toLocaleString('en-AU')+' tri';
      size.textContent=Math.ceil(bytes.length/1024)+' KiB';
      row.append(title,tri,size);
      $('packageFiles').appendChild(row);
    });
    const zip=await packageProject(snapshot);
    if(revision!==packageRevision||!packagePanel.open)return;
    cost.textContent=zip.size.toLocaleString('en-AU')+' bytes · 3DLab opens 0'+(selected+1)+'.glb';
    $('savePackage').disabled=false;
    $('savePackage').onclick=()=>{saveBlob(zip,snapshot.name);packagePanel.close();};
  }catch(e){
    if(revision!==packageRevision)return;
    cost.dataset.error='true';
    cost.textContent=e.message;
  }
}
$('exchange').onclick=()=>{
  $('packageTitle').textContent=family+' '+spec.series;
  $('allLevels').checked=true;
  $('motionOption').hidden=!player;
  $('withMotion').checked=Boolean(player);
  $('withShot').checked=false;
  packagePanel.showModal();
  previewPackage();
};
for(const id of ['allLevels','withMotion','withShot'])$(id).onchange=previewPackage;
$('closePackage').onclick=()=>packagePanel.close();
packagePanel.onclose=()=>{if(!packagePanel.open)clearPackage();};
$('loadPackage').onclick=()=>{packagePanel.close();$('presetFile').click();};
