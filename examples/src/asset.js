// Read the narrowly defined WMF export profile. No URI resolution, scene
// scripts, optional extensions, arbitrary external buffers or image URLs.
export const maxBytes=4*1024*1024;
function check(ok,what){
  if(!ok)throw RangeError('Expected a Foundry GLB · '+what);
}
const index=(list,i)=>Number.isInteger(i)&&i>=0&&i<list.length;
const unit=v=>Number.isFinite(v)&&v>=0&&v<=1;

export function readAsset(bytes,profiles){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const u32=i=>view.getUint32(i,true);
  check(bytes.length>=28&&bytes.length<=maxBytes&&u32(0)===0x46546c67&&u32(4)===2&&u32(8)===bytes.length,'header');
  const start=28+u32(12);
  check(start<=bytes.length&&start%4===0&&u32(16)===0x4e4f534a&&
    u32(start-4)===0x004e4942&&u32(start-8)===bytes.length-start,'chunks');
  const doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,start-8)));
  const {nodes,meshes,materials,bufferViews,accessors,buffers,images=[],textures=[],animations=[]}=doc;
  const id=doc.asset.generator.split(' · ').at(-1);
  check(Object.hasOwn(profiles,id)&&doc.asset.version==='2.0'&&!doc.extensionsRequired&&
    [nodes,meshes,materials,bufferViews,accessors,buffers,images,textures,animations].every(Array.isArray),'model');
  const profile=profiles[id],detail=doc.asset.extras?.detail??'Close';
  check(['Close','World','Distant'].includes(detail)&&nodes.length<=16&&meshes.length<=12&&materials.length<=16&&
    animations.length<=4&&images.length<=2&&textures.length===images.length&&accessors.length<=512,'inventory');
  check(buffers.length===1&&!('uri' in buffers[0])&&buffers[0].byteLength===bytes.length-start,'embedded buffer');
  function block(i){
    check(index(bufferViews,i),'buffer view');
    const {buffer,byteOffset=0,byteLength,byteStride}=bufferViews[i];
    check(buffer===0&&!byteStride&&Number.isInteger(byteOffset)&&byteOffset>=0&&Number.isInteger(byteLength)&&
      byteLength>0&&byteOffset+byteLength<=bytes.length-start,'contiguous data');
    return bytes.subarray(start+byteOffset,start+byteOffset+byteLength);
  }
  function stream(i,type,components=[5126]){
    check(index(accessors,i),'accessor');
    const a=accessors[i],w=type==='SCALAR'?1:Number(type.at(-1));
    check(a.type===type&&components.includes(a.componentType)&&!a.sparse&&!a.byteOffset&&
      Number.isInteger(a.count)&&a.count>0&&a.count<=150000,'stream format');
    const ArrayType={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
    const b=block(a.bufferView);
    check(a.count*w*ArrayType.BYTES_PER_ELEMENT===b.length&&b.byteOffset%ArrayType.BYTES_PER_ELEMENT===0,'stream length');
    const values=new ArrayType(b.buffer,b.byteOffset,w*a.count);
    if(ArrayType===Float32Array)check(values.every(Number.isFinite),'finite values');
    return values;
  }
  const pngs=images.map((im,i)=>{
    const b=block(im.bufferView),v=new DataView(b.buffer,b.byteOffset,b.length);
    check(!('uri' in im)&&im.mimeType==='image/png'&&textures[i].source===i&&b.length>32&&
      v.getUint32(0)===0x89504e47&&v.getUint32(4)===0x0d0a1a0a&&v.getUint32(12)===0x49484452&&
      v.getUint32(16)===images.length*256&&v.getUint32(20)===images.length*128,'embedded PNG');
    return b;
  });
  const surfaces=materials.map(m=>{
    const p=m.pbrMetallicRoughness,{baseColorFactor:base,metallicFactor:metal,roughnessFactor:rough}=p;
    check(typeof m.name==='string'&&base.length===4&&base[3]===1&&base.every(unit)&&unit(metal)&&unit(rough)&&
      (!m.alphaMode||m.alphaMode==='OPAQUE'),'opaque material');
    const colour=p.baseColorTexture?.index,packed=p.metallicRoughnessTexture?.index;
    check((colour===undefined||colour===0&&images.length)&&
      (packed===undefined||packed===1&&colour===0&&images.length===2),'map');
    return {name:m.name,base,metal,rough,colour,packed};
  });
  const names=nodes.map(n=>n.name),parts=[],order=[],seen=new Set();
  check(names.every(n=>typeof n==='string')&&new Set(names).size===nodes.length,'distinct parts');
  for(const options of profile.slots)check(options.filter(k=>names.includes(k)).length===1,'part selection');
  const optic=names.find(name=>Object.hasOwn(profile.rigs,name));
  const rig=profile.rigs[optic];
  const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
  const drawable=new Set();
  let triangles=0,vertices=0;
  // WMF rest pivots undo the local part translations. Retain the hierarchy
  // for animation and use the untransformed POSITION data for rest bounds.
  function visit(i,parent=-1,origin=[0,0,0]){
    check(index(nodes,i)&&!seen.has(i),'node tree');
    seen.add(i);
    const {name,mesh,children=[],translation=[0,0,0],rotation,scale,matrix}=nodes[i];
    check(!rotation&&!scale&&!matrix&&Array.isArray(children)&&Array.isArray(translation)&&
      translation.length===3&&translation.every(x=>Number.isFinite(x)&&Math.abs(x)<2),'rest transform');
    const world=origin.map((v,k)=>v+translation[k]);
    order.push({i,parent,name,translation});
    if(mesh===undefined){
      check(animations.length&&['Tern_Wrist','Tern_Hinge'].includes(name),'pivot');
    }else{
      check(index(meshes,mesh)&&meshes[mesh].primitives.length>0&&!drawable.has(mesh)&&
        world.every(v=>Math.abs(v)<1e-6)&&profile.parts.includes(name),'mesh pivot');
      drawable.add(mesh);
      for(const {attributes:a,material,indices,mode=4} of meshes[mesh].primitives){
        check(mode===4&&index(surfaces,material)&&parts.length<96,'triangles');
        const position=stream(a.POSITION,'VEC3'),normal=stream(a.NORMAL,'VEC3');
        const elements=stream(indices,'SCALAR',[5121,5123,5125]);
        const count=position.length/3;
        triangles+=elements.length/3;vertices+=count;
        check(triangles<=50000&&vertices<=100000&&elements.length%3===0&&
          elements.every(n=>n<count)&&normal.length===position.length,'index range');
        const uv=a.TEXCOORD_0===undefined?null:stream(a.TEXCOORD_0,'VEC2');
        const tint=a.COLOR_0===undefined?null:stream(a.COLOR_0,'VEC4',[5123]);
        check((!uv||uv.length===count*2)&&(!tint||tint.length===count*4&&accessors[a.COLOR_0].normalized)&&
          (surfaces[material].colour===undefined||uv),'surface data');
        for(let j=0;j<normal.length;j+=3){
          const norm=normal[j]**2+normal[j+1]**2+normal[j+2]**2;
          check(Math.abs(norm-1)<.01,'unit normals');
        }
        for(let j=0;j<position.length;j++){
          const k=j%3,x=position[j];
          check(Math.abs(x)<2,'metre scale');
          lo[k]=Math.min(lo[k],x);hi[k]=Math.max(hi[k],x);
        }
        parts.push({node:i,position,normal,elements,uv,tint,material});
      }
    }
    for(const child of children)visit(child,i,world);
  }
  for(const i of doc.scenes[doc.scene].nodes)visit(i);
  check(rig&&parts.length&&nodes.length===order.length&&drawable.size===meshes.length&&hi[2]>lo[2],'complete scene');
  if(animations.length)check(animations.length===4&&new Set(animations.map(a=>a.name)).size===4&&
    names.includes('Tern_Wrist')&&names.includes('Tern_Hinge'),'Tern tracks');
  const clips=animations.map(({name,samplers,channels})=>{
    check(id==='Tern-P4'&&['Inspect','Idle','Equip','Reload'].includes(name)&&channels.length===3,'Tern clip');
    const tracks=channels.map(({target:{node,path},sampler})=>{
      const {input,output,interpolation}=samplers[sampler];
      const width=path==='rotation'?4:3;
      check((path==='translation'||path==='rotation')&&index(nodes,node)&&
        ['Tern_Wrist','Tern_Hinge'].includes(names[node])&&interpolation==='LINEAR','rigid animation');
      const times=stream(input,'SCALAR'),values=stream(output,'VEC'+width);
      check(times.length>1&&times.length<=4096&&times[0]===0&&times.at(-1)<=60&&
        times.every((t,k)=>!k||t>times[k-1])&&values.length===times.length*width,'key times');
      if(width===4){
        for(let i=0;i<values.length;i+=4)
          check(Math.abs(Math.hypot(...values.subarray(i,i+4))-1)<.001,'unit rotation');
      }else check(values.every(x=>Math.abs(x)<2),'pivot translation');
      return {node,path,width,times,values};
    });
    const targets=tracks.map(t=>names[t.node]+'.'+t.path);
    check(['Tern_Wrist.translation','Tern_Wrist.rotation','Tern_Hinge.rotation'].every(s=>targets.includes(s)),'clip bindings');
    return {name,tracks,duration:Math.max(...tracks.map(t=>t.times.at(-1)))};
  });
  return {id,detail,parts,surfaces,order,clips,rig,pngs,triangles,vertices,lo,hi};
}

// The caller owns every successfully decoded bitmap, including during a swap.
export async function decodeMaps(asset){
  const maps=[];
  try{
    for(const png of asset.pngs)maps.push(await createImageBitmap(new Blob([png],{type:'image/png'}),
      {colorSpaceConversion:'none',premultiplyAlpha:'none'}));
    return maps;
  }catch(error){
    for(const image of maps)image.close();
    throw error;
  }
}
