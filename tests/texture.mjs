// Texture Foundry. Check the standalone module, including every pixel of
// both embedded maps, independently of the PNG writer and the UI.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {load} from './load.mjs';

const source=fs.readFileSync(process.argv[2]||'index.html','utf8').split('<script type="module">')[1].split('// UI')[0];
const app=await load(source+'export {catalogue,choose,design,readPreset,applyDesign,pack,pinDesign,root,T,materials,coat,painted,coatPNG,coatPixels,freshCoat,checkCoat,brushes,motifs};');
const {choose,design,readPreset,applyDesign,pack,coatPixels,coatPNG,freshCoat,T}=app;
const out=process.argv[2]?'build/rebuilt-textures':'build/textures';
fs.mkdirSync(out,{recursive:true});
const read=d=>readPreset(JSON.stringify(d));
const preset=name=>readPreset(fs.readFileSync('docs/r003/'+name+'.wmf.json','utf8'));
function png(raw){
  const input=Buffer.from(raw);
  assert.equal(input.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  const chunks={};
  for(let i=8;i<input.length;){
    const length=input.readUInt32BE(i);
    chunks[input.toString('ascii',i+4,i+8)]=input.subarray(i+8,i+8+length);
    i+=12+length;
  }
  const {IHDR,PLTE,IDAT}=chunks;
  assert.equal(IHDR.readUInt32BE(),512);
  assert.equal(IHDR.readUInt32BE(4),256);
  assert.equal(IHDR[8],8);
  assert.equal(IHDR[9],PLTE?3:2);
  const rows=inflateSync(IDAT),stride=1+512*(PLTE?1:3);
  const pixels=new Uint8Array(512*256*4);
  assert.equal(rows.length,stride*256);
  for(let y=0;y<256;y++){
    assert.equal(rows[y*stride],0);
    for(let x=0;x<512;x++){
      const offset=y*stride+1,src=PLTE||rows;
      const pos=PLTE?3*rows[offset+x]:offset+3*x;
      const i=4*(y*512+x);
      assert(pos+2<src.length);
      pixels[i]=src[pos];pixels[i+1]=src[pos+1];pixels[i+2]=src[pos+2];pixels[i+3]=255;
    }
  }
  return pixels;
}
const encodings=new Set();
function verify(bytes){
  const size=Buffer.from(bytes).readUInt32LE(12);
  const doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+size)));
  const role=app.catalogue[design().family].roles[0];
  const coatIndex=doc.materials.findIndex(m=>m.name===role);
  const pbr=doc.materials[coatIndex].pbrMetallicRoughness;
  assert.deepEqual(pbr.baseColorFactor,[1,1,1,1]);
  assert.equal(pbr.metallicFactor,1);
  assert.equal(pbr.roughnessFactor,1);
  assert.equal(pbr.baseColorTexture.index,0);
  assert.equal(pbr.metallicRoughnessTexture.index,1);
  const live=app.materials.find(m=>m.name===role);
  assert.equal(live.map.colorSpace,T.SRGBColorSpace);
  assert.equal(live.metalnessMap.colorSpace,T.NoColorSpace);
  assert.equal(live.metalnessMap,live.roughnessMap);
  for(const mesh of doc.meshes)for(const p of mesh.primitives){
    assert.equal(p.material===coatIndex,'TEXCOORD_0' in p.attributes);
  }
  assert.deepEqual(doc.textures,[{source:0,sampler:0},{source:1,sampler:0}]);
  assert.equal(doc.images.length,2);
  for(const [i,image] of doc.images.entries()){
    assert.equal(image.mimeType,'image/png');
    assert(!('uri' in image));
    const view=doc.bufferViews[image.bufferView],start=28+size+view.byteOffset;
    assert.equal(start%4,0);
    const raw=bytes.subarray(start,start+view.byteLength);
    encodings.add(raw[25]);
    assert.deepEqual(png(raw),(i?live.metalnessMap:live.map).image.data);
  }
  return doc;
}
let count=0;
for(const [family,spec] of Object.entries(app.catalogue)){
  choose(family);
  const original=design();
  const groups=Object.entries(spec.choices).reduce((a,[slot,items])=>
    a.flatMap(p=>Object.keys(items).map(id=>({...p,[slot]:id}))),[original.parts]);
  for(const parts of groups){
    const base={...original,parts,finish:count%2?'Kintsugi':original.finish};
    applyDesign(base);
    const clean=pack();
    const value={...base,version:2,texture:{...freshCoat(),pattern:app.motifs[count%4],
      material:['Satin','Enamel','Alloy'][count%3],grain:count%2?100:35,chips:90,seed:count*99}};
    applyDesign(read(value));
    assert.deepEqual(design(),value);
    const bytes=pack();
    verify(bytes);
    const mask=coatPixels('Chips');
    let chips=0;
    for(let i=0;i<mask.length;i+=4)if(mask[i]){
      chips++;
      assert(app.painted.mask[i/4]>0);
    }
    assert(chips>0,family);
    choose(family==='Tern'?'Puffin':'Tern');
    assert(!app.coat&&!app.painted);
    applyDesign(read(value),true);
    assert.deepEqual(pack(),bytes);
    applyDesign(base);
    assert.equal(app.painted,null);
    assert.deepEqual(pack(),clean);
    count++;
  }
}
assert.equal(count,40);
assert.deepEqual([...encodings].sort(),[2,3]);
console.log(count,'silhouettes with matched RGB and indexed PNG data, deterministic wear and exact removal');

const base=preset('Vector'),texture={...freshCoat(),pattern:'Slipstream',grain:48,chips:57,
  angle:42,scale:130,seed:905,material:'Enamel',strokes:[
    ['Wing','#ff7236',12,121,112],['Bars','#ff7236',9,337,96],
    ['Strip','#ff7236',1,178,107,187,102,194,101],
    ['Ink','#89ece4',2,242,90,250,90,256,90]
  ]};
const fixture={...base,version:2,texture};
const tern={...preset('Tern'),version:2,texture:{...freshCoat(),pattern:'Isobar',material:'Alloy',
  grain:87,chips:69,angle:0,scale:85,seed:158,ink:'#1e909e',strokes:[['Bars','#e84426',9,248,116]]}};
for(const [name,value] of [['Vector',fixture],['Tern',tern]]){
  applyDesign(read(value),true);
  const bytes=pack(name==='Tern'),doc=verify(bytes);
  assert.equal(doc.animations?.length??0,name==='Tern'?4:0);
  const json=JSON.stringify(design())+'\n';
  assert.deepEqual(readPreset(json),value);
  assert.equal(json,fs.readFileSync('docs/r004/'+name+'.wmf.json','utf8'));
  fs.writeFileSync(out+'/'+name+'.wmf.json',json);
  fs.writeFileSync(out+'/'+name+'.glb',bytes);
  for(const channel of ['Colour','Packed','Chips','Metallic','Roughness']){
    const image=coatPNG(channel);
    assert.deepEqual(png(image),coatPixels(channel));
    fs.writeFileSync(out+'/'+name+'-'+channel+'.png',image);
  }
  console.log(name,'preset and GLB bytes',json.length,bytes.length);
}

applyDesign(fixture);
const reference=pack(),old=app.root;
const bad=changes=>assert.throws(()=>read({...fixture,texture:{...texture,...changes}}),RangeError);
for(const changes of [{seed:-1},{seed:65536},{ink:'#ffe'},{material:'constructor'},{angle:360},
  {angle:null},{scale:49},{chips:101},{grain:.5},{pattern:'Breakwater'},{foo:1},{strokes:null}])bad(changes);
for(const stroke of [[],null,['Ink','#ffee99',1,4],['Strip','#ffee99',0,1,1],['Wing','#ffee99',9,4,5,6,7],
  ['Erase','#ffee99',3,0,256],['Ink','#ffee99',24,-1,0],['Alien','#ffee99',3,1,1],
  ['Ink','#ffee99',1,...Array(901).fill([0,0]).flat()],['Ink','#ffee99',4,...Array(16).fill([0,0,511,255]).flat()]]){
  bad({strokes:[stroke]});
}
bad({strokes:Array(81).fill(texture.strokes[0])});
assert.throws(()=>read({...fixture,version:1}),/texture/);
assert.throws(()=>read({...fixture,version:3}),/version/);
assert.throws(()=>read({...fixture,texture:null}),/texture/);
assert.equal(app.root,old);
assert.deepEqual(pack(),reference);
for(const map of [app.painted.map,app.painted.mr]){
  const width=map.image.width;
  map.image.width=0;
  assert.throws(()=>pack(),/texture/);
  map.image.width=width;
}
for(let i=0;i<16;i++){
  const pin=app.pinDesign(),maps=new Set();
  pin.model.traverse(o=>{if(o.material?.map){maps.add(o.material.map);maps.add(o.material.roughnessMap);}});
  assert.equal(maps.size,2);
  const held=[...maps].map(m=>m.image.data.slice());
  let released=0;
  for(const m of [...maps,app.painted.map,app.painted.mr])m.addEventListener('dispose',()=>released++);
  applyDesign({...fixture,texture:{...texture,seed:i}});
  assert.notDeepEqual(coatPixels('Colour'),held[0]);
  assert.notDeepEqual(coatPixels('Packed'),held[1]);
  choose('Heron');
  assert.deepEqual([...maps].map(m=>m.image.data),held);
  pin.dispose();
  assert.equal(released,4);
  applyDesign(pin.design);
  assert.deepEqual(pack(),reference);
}
const plain={...fixture,texture:{...freshCoat(),chips:0,grain:0}};
applyDesign(plain);
const untouched=pack();
for(const tool of ['Ink','Strip','Wing','Bars']){
  const marks=[[tool,'#1e2938',8,100,100]];
  applyDesign({...fixture,texture:{...plain.texture,strokes:marks}});
  assert.notDeepEqual(pack(),untouched);
  applyDesign({...fixture,texture:{...plain.texture,strokes:[...marks,['Erase','#ffaa77',18,100,100]]}});
  assert.deepEqual(pack(),untouched);
}
console.log('Corrupt recipes, bounds, map disposal, pin isolation, brush and eraser tests passed');
