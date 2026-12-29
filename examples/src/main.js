import {client} from 'adapter';
import {session} from './session.js';
import {maxBytes} from './asset.js';
import {advanceView} from '../../presentation.js';
import {drawBackplate} from '../../backplate.js';

const $=id=>document.getElementById(id);
const {profiles,samples}=wmfSamples;
const canvas=$('prop'),world=$('world'),model=$('model');
const query=new URLSearchParams(location.search);
const views=Array.from($('views').children);
let view=views.some(b=>b.textContent===query.get('view'))?query.get('view'):'Hip';
let api,active,eco=query.get('scale')==='65',travel=view==='ADS'?1:0;
let seconds=0,playing=false,last=0,token,background='',lost=false;
function message(text=''){
  $('message').hidden=!text;$('message').textContent=text;
}
function links(){
  // Only built-in samples travel via ordinary links. Local files remain private.
  const params=new URLSearchParams({view,scale:eco?65:100});
  if(active?.key)params.set('model',active.key);
  for(const a of document.querySelectorAll('nav a'))a.search=params;
}
function render(now){
  cancelAnimationFrame(token);
  const dt=last?Math.max(0,Math.min(100,now-last)):0;
  last=now;
  const rect=$('stage').getBoundingClientRect();
  const w=Math.max(1,Math.round(rect.width)),h=Math.max(1,Math.round(rect.height)-2),aspect=w/h;
  const scale=eco?.65:1,width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale));
  const target=view==='ADS'?1:0;
  travel=view==='Studio'||matchMedia('(prefers-reduced-motion: reduce)').matches?target:advanceView(travel,target,dt,260);
  for(const b of views)b.setAttribute('aria-pressed',b.textContent===view);
  $('scale').textContent=eco?'65%':'100%';$('scale').setAttribute('aria-pressed',eco);
  $('size').textContent=width+' × '+height;
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  const asset=api?.asset;
  canvas.hidden=!asset;world.hidden=!asset||view==='Studio';$('marker').hidden=world.hidden;
  if(!asset)return;
  const stamp=[w,h,width,height].join('/');
  if(!world.hidden&&stamp!==background){
    world.width=width;world.height=height;
    drawBackplate(world.getContext('2d'),'Quay',68,aspect);
    background=stamp;
  }
  const clip=asset.clips.find(c=>c.name===$('clip').value);
  if(clip){
    if(playing)seconds=(seconds+dt/1000)%clip.duration;
    $('seek').value=seconds;
    $('clock').value=seconds.toFixed(2)+' / '+clip.duration.toFixed(2)+' s';
  }
  api.render(aspect,view==='Studio'?null:travel,clip?.name,seconds);
  if(playing||travel!==target)token=requestAnimationFrame(render);
}
function redraw(){render(performance.now());}
function controls(){
  playing=false;seconds=0;
  const asset=api?.asset;
  const clips=asset?.clips??[];
  $('motion').hidden=!clips.length;
  $('clip').replaceChildren(new Option('Rest',''),...clips.map(c=>new Option(c.name,c.name)));
  $('seek').disabled=true;$('seek').value=0;$('play').textContent='Play';$('clock').value='Rest';
  $('eyebrow').textContent=asset?'WMF   /   '+asset.detail+'   ·   '+(clips.length?clips.length+' clips':'Static'):'WMF   /   010';
  $('title').textContent=asset?asset.id.replace('-',' '):'No model loaded';
  $('summary').textContent=asset?(active.key?active.label.split(' · ')[1]+' · '+
    new Set(asset.parts.map(p=>p.node)).size+' parts':active.label):'Choose a sample or open a Foundry GLB';
  $('length').textContent=asset?(asset.hi[2]-asset.lo[2]).toFixed(3)+' m':'—';
  $('triangles').textContent=asset?asset.triangles.toLocaleString('en-AU'):'—';
  $('roles').textContent=asset?.surfaces.length??'—';
  $('roles').title=asset?.surfaces.map(s=>s.name).join(', ')??'';
  model.value=active?.key??'';
  links();redraw();
}
async function open(entry){
  if(lost||!api)return;
  message('Loading '+entry.label+'…');
  try{
    if(await api.open(entry.bytes)){
      active=entry;
      message();controls();
    }
  }catch(e){
    model.value=active?.key??'';
    message('Could not open model · '+e.message);
  }
}
function sample(key){
  const {label,glb}=samples[key];
  return open({key,label,bytes:Uint8Array.from(atob(glb),c=>c.charCodeAt(0))});
}
model.add(new Option('Choose sample…',''));model.options[0].disabled=true;
for(const [key,item] of Object.entries(samples))model.add(new Option(item.label,key));
model.onchange=()=>sample(model.value);
$('open').onclick=()=>$('file').click();
$('file').onchange=()=>{
  const file=$('file').files[0];$('file').value='';
  if(!file)return;
  if(file.size>maxBytes){message('Choose a Foundry GLB up to 4 MiB');return;}
  open({label:file.name,bytes:file.arrayBuffer().then(b=>new Uint8Array(b))});
};
$('release').onclick=()=>{
  active=null;api?.clear();message();controls();
};
for(const b of views)b.onclick=()=>{
  view=b.textContent;links();redraw();
};
$('scale').onclick=()=>{eco=!eco;links();redraw();};
$('clip').onchange=()=>{
  const clip=api.asset.clips.find(c=>c.name===$('clip').value);
  playing=false;seconds=0;$('play').textContent='Play';
  $('seek').disabled=!clip;$('seek').max=clip?.duration??1;$('seek').value=0;
  $('clock').value='Rest';redraw();
};
$('play').onclick=()=>{
  if(!$('clip').value){$('clip').selectedIndex=1;$('clip').onchange();}
  playing=!playing;last=performance.now();
  $('play').textContent=playing?'Pause':'Play';redraw();
};
$('seek').oninput=()=>{playing=false;$('play').textContent='Play';seconds=Number($('seek').value);redraw();};
function start(){
  try{
    api=session(client(canvas),profiles);
    message();controls();
    if(active)open(active);
  }catch(e){$('title').textContent='Client unavailable';message(e.message);}
}
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();lost=true;cancelAnimationFrame(token);
  api?.dispose();api=null;
  $('motion').hidden=true;message('Graphics context lost · waiting for restoration');
});
canvas.addEventListener('webglcontextrestored',()=>{lost=false;start();});
window.addEventListener('pagehide',e=>{if(!e.persisted){cancelAnimationFrame(token);api?.dispose();}});
new ResizeObserver(redraw).observe($('stage'));
start();
sample(Object.hasOwn(samples,query.get('model'))?query.get('model'):'Kestrel');
