import {maxBytes,readAsset} from '../examples/src/asset.js';
import {profilesFor} from '../examples/profiles.mjs';
import {app,digest} from './engine.mjs';
import {audit} from './topology.mjs';

const profiles=profilesFor(app);

// The Foundry writes just two PNG layouts with single, stored IDATs.
// Round-trip the bounded scanlines to check chunk layout, palette and CRCs.
function imageInfo(png,i){
  const v=new DataView(png.buffer,png.byteOffset,png.length);
  const width=v.getUint32(16),height=v.getUint32(20),indexed=png[25]===3;
  let offset=33,palette=null;
  if(indexed){
    const n=v.getUint32(offset);
    if(!n||n%3||n>768)throw Error('Invalid palette');
    palette=png.subarray(offset+8,offset+8+n);
    offset+=12+n;
  }
  const stride=1+width*(indexed?1:3);
  const data=png.subarray(offset+8,offset+8+v.getUint32(offset));
  // panelPNG writes a two-byte zlib header followed by stored blocks.
  // Only copy known-size rows. Re-encoding also verifies the block headers,
  // Adler checksum and chunk CRCs without inflating untrusted streams.
  const rows=new Uint8Array(height*stride);
  let at=2;
  for(let j=0;j<rows.length;j+=65535){
    const n=Math.min(65535,rows.length-j);
    rows.set(data.subarray(at+5,at+5+n),j);
    at+=5+n;
  }
  if(at+4!==data.length||!rows.every((x,j)=>j%stride?(!indexed||x<palette.length/3):x===0)||
     !Buffer.from(png).equals(app.panelPNG(rows,palette,width,height)))throw Error('Invalid Foundry PNG');
  return {width,height,channel:i?'linear G roughness B metallic':'sRGB base colour',bytes:png.length,sha256:digest(png)};
}

// The renderer consumes a subset of glTF. Check declarations which another
// loader might honour even when the Foundry reader only needs the payload.
function checkMetadata(doc,asset){
  function bounds(a,data,width){
    for(const [field,op,start] of [['min',Math.min,Infinity],['max',Math.max,-Infinity]]){
      const values=Array(width).fill(start);
      for(let i=0;i<data.length;i++)values[i%width]=op(values[i%width],data[i]);
      if(!Array.isArray(a[field])||a[field].length!==width||
        values.some((x,k)=>typeof a[field][k]!=='number'||Math.fround(a[field][k])!==x))
        throw Error('Stale accessor '+field);
    }
  }
  for(const a of doc.accessors){
    if(a.normalized!==undefined&&a.normalized!==(a.componentType===5123&&a.type==='VEC4'))
      throw Error('Invalid normalisation');
  }
  for(const node of doc.nodes)if('skin' in node||'weights' in node)throw Error('Expected rigid nodes');
  if(asset.pngs.length){
    const s=doc.samplers?.[0];
    if(!s||doc.samplers.length!==1||s.magFilter!==9729||s.minFilter!==9987||
      s.wrapS!==33071||s.wrapT!==33071||doc.textures.some(t=>t.sampler!==0))
      throw Error('Expected the Foundry clamp sampler');
  }
  for(const m of doc.materials){
    if(m.doubleSided!==false)throw Error('Expected single-sided material');
    const p=m.pbrMetallicRoughness;
    for(const map of [p.baseColorTexture,p.metallicRoughnessTexture]){
      if(map!==undefined&&(!Number.isInteger(map.index)||('texCoord' in map&&map.texCoord!==0)))
        throw Error('Expected TEXCOORD_0');
    }
  }
  let part=0;
  for(const {i,name,parent,translation} of asset.order){
    const node=doc.nodes[i];
    if(node.mesh!==undefined){
      for(const p of doc.meshes[node.mesh].primitives)
        bounds(doc.accessors[p.attributes.POSITION],asset.parts[part++].position,3);
    }else{
      const pivots=app.motionSource.pivots;
      const origin=parent===-1?[0,0,0]:pivots[doc.nodes[parent].name];
      if(!origin||translation.some((x,k)=>Math.abs(x+origin[k]-pivots[name][k])>1e-7))
        throw Error('Unexpected rest pivot '+name);
    }
  }
  for(const [i,clip] of asset.clips.entries()){
    const {channels,samplers}=doc.animations[i];
    for(const [k,track] of clip.tracks.entries())
      bounds(doc.accessors[samplers[channels[k].sampler].input],track.times,1);
  }
}

export function inspect(bytes){
  if(!(bytes instanceof Uint8Array)||bytes.length<28||bytes.length>maxBytes)throw Error('Expected a Foundry GLB up to 4 MiB');
  if(bytes.byteOffset%4)bytes=new Uint8Array(bytes);
  // Reject duplicate fields and invalid UTF-8 before consuming glTF JSON.
  const size=new DataView(bytes.buffer,bytes.byteOffset).getUint32(12,true);
  const doc=app.readFileData(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(20,20+size)),256*1024);
  const asset=readAsset(bytes,profiles);
  checkMetadata(doc,asset);
  const {id,detail,vertices,triangles,parts,surfaces,order,lo,hi,clips}=asset;
  const family=id.split('-')[0],spec=app.catalogue[family],master=app.master(family);
  const names=doc.nodes.map(n=>n.name);
  const meshes=order.filter(n=>doc.nodes[n.i].mesh!==undefined);
  const selected=meshes.map(n=>n.name);
  const profile=profiles[id];
  if(profile.slots.some(slot=>slot.filter(x=>selected.includes(x)).length!==1)||
     selected.filter(x=>spec.badges?.includes(x)).length>1)throw Error('Incompatible parts');
  const roles=new Map(master.nodes.map(n=>[n.name,master.meshes[n.mesh].primitives.map(p=>master.materials[p.material].name)]));
  for(const {i,name,parent} of order){
    const front=Object.hasOwn(spec.choices.front,name);
    const joint=clips.length&&name!=='Tern_Wrist'?(front?'Tern_Hinge':'Tern_Wrist'):undefined;
    if(names[parent]!==joint)throw Error('Unexpected parent for '+name);
    if(roles.has(name)){
      const actual=parts.filter(p=>p.node===i).map(p=>surfaces[p.material].name);
      if(JSON.stringify(actual.sort())!==JSON.stringify(roles.get(name).sort()))throw Error('Invalid roles for '+name);
    }
  }
  if(new Set(parts.map(p=>p.material)).size!==surfaces.length||
     new Set(surfaces.map(m=>m.name)).size!==surfaces.length)throw Error('Invalid material inventory');
  const images=asset.pngs.map(imageInfo);
  const groups=parts.map(p=>{
    const material=surfaces[p.material],part=names[p.node];
    const coat=material.name===spec.roles[0];
    if((material.colour!==undefined)!==(coat&&images.length>0)||
       (material.packed!==undefined)!==(coat&&images.length===2))throw Error('Invalid texture binding');
    const attr=(values,n)=>new app.T.BufferAttribute(values,n);
    const stats=audit(app.T,{index:attr(p.elements,1),attributes:{
      position:attr(p.position,3),normal:attr(p.normal,3),uv:p.uv&&attr(p.uv,2)}});
    if(stats.seams||stats.flatUV)throw Error('Open edges or collapsed UVs on '+part);
    return {part,role:material.name,triangles:p.elements.length/3,digest:stats.digest};
  });
  const geometrySHA256=digest(JSON.stringify(groups.sort((a,b)=>a.digest<b.digest?-1:a.digest>b.digest?1:0)));
  return {id,detail,sha256:digest(bytes),bytes:bytes.length,vertices,triangles,primitives:parts.length,
    meshes:selected,geometrySHA256,bounds:{min:lo,max:hi},materials:surfaces,images,
    clips:clips.map(({name,duration})=>({name,duration}))};
}
