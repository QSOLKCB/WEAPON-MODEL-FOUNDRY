import fs from 'node:fs';
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';

function unpack(bytes){
  const view=new DataView(bytes.buffer),n=view.getUint32(12,true);
  const doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+n)));
  const buffer=bytes.subarray(28+n);
  assert.equal(view.getUint32(8,true),bytes.length);
  assert.equal(doc.buffers[0].byteLength,buffer.length);
  function slice(i){
    const b=doc.bufferViews[i];
    assert.equal(b.byteOffset%4,0);
    assert(b.byteOffset+b.byteLength<=buffer.length);
    return buffer.subarray(b.byteOffset,b.byteOffset+b.byteLength);
  }
  return {doc,slice,floats(i){
    const a=doc.accessors[i],data=slice(a.bufferView);
    return new Float32Array(data.buffer,data.byteOffset+(a.byteOffset||0),a.count*(a.type==='VEC2'?2:3));
  }};
}

function verifyPixels(raw,map,skin){
  const png=Buffer.from(raw),chunks={};
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  for(let i=8;i<png.length;){
    const size=png.readUInt32BE(i);
    chunks[png.toString('ascii',i+4,i+8)]=png.subarray(i+8,i+8+size);
    i+=12+size;
  }
  assert.equal(chunks.IHDR.readUInt32BE(0),256);
  assert.equal(chunks.IHDR.readUInt32BE(4),128);
  const pixels=inflateSync(chunks.IDAT),palette=skin.inks.map(c=>Buffer.from(c.slice(1),'hex'));
  assert.equal(pixels.length,257*128);
  for(let y=0;y<128;y++){
    assert.equal(pixels[y*257],0);
    for(let x=0;x<256;x++){
      const base=palette[skin.rows[y][x]],index=pixels[y*257+1+x];
      const grain=((31337*x+8191*y+277*x*y)^(73*x+631*y))%(2*skin.grain+1)-skin.grain;
      for(let c=0;c<3;c++){
        const value=Math.min(255,Math.max(0,base[c]+grain));
        assert.equal(value,chunks.PLTE[index*3+c]);
        assert.equal(value,map.image.data[(y*256+x)*4+c]);
      }
    }
  }
}

export function checkSkins(app){
  const {choose,state,pack,setModel,filename,T,catalogue,panels}=app;
  assert.deepEqual(panels,JSON.parse(fs.readFileSync('art/skins.json')).skins);
  const images=new Map();
  let count=0,small=Infinity,large=0;
  for(const [family,spec] of Object.entries(catalogue)){
    choose(family);
    const box=new T.Box3().setFromObject(app.root),length=box.max.z-box.min.z;
    const [coat,trim]=spec.roles;
    let first=true;
    const variants=Object.entries(spec.choices).reduce((list,[key,items])=>
      list.flatMap(v=>Object.keys(items).map(id=>({...v,[key]:id}))),[{}]);
    for(const variant of variants){
      Object.assign(state,spec.defaults,variant);
      const triangles=setModel(),plain=pack(),reference=unpack(plain).doc;
      assert.equal(reference.images,undefined);
      for(const skin of panels){
        state.swatches=skin.name;
        assert.equal(setModel(),triangles);
        const bytes=pack(),{doc,slice,floats}=unpack(bytes);
        count++;
        small=Math.min(small,bytes.length-plain.length);
        large=Math.max(large,bytes.length-plain.length);
        assert.deepEqual(doc.nodes,reference.nodes);
        assert(filename().endsWith('-'+skin.name+'.glb'));
        assert.equal(doc.images.length,1);
        assert.equal(doc.images[0].mimeType,'image/png');
        assert.equal(doc.images[0].uri,undefined);
        assert.deepEqual(doc.textures,[{source:0,sampler:0}]);
        assert.equal(doc.samplers[0].wrapT,33071);
        const png=slice(doc.images[0].bufferView);
        for(const [i,m] of doc.materials.entries()){
          const live=app.materials.find(mat=>mat.name===m.name),p=m.pbrMetallicRoughness;
          if(m.name===coat){
            assert.equal(p.baseColorTexture.index,0);
            assert.deepEqual(p.baseColorFactor,[1,1,1,1]);
            assert.equal(p.roughnessFactor,skin.roughness/100);
            assert.equal(p.metallicFactor,skin.metalness/100);
            assert.equal(live.roughness,p.roughnessFactor);
            assert.equal(live.metalness,p.metallicFactor);
            assert.equal(live.map.colorSpace,T.SRGBColorSpace);
            assert.equal(live.map.flipY,false);
            if(!images.has(skin.name)){
              verifyPixels(png,live.map,skin);
              images.set(skin.name,png.slice());
            }else assert.deepEqual(png,images.get(skin.name));
          }else{
            assert.equal(live.map,null);
            if(m.name===trim){
              assert.equal(live.color.getHexString(),skin.trim.slice(1).toLowerCase());
              assert.deepEqual(p.baseColorFactor,[...live.color.toArray(),1]);
            }else assert.deepEqual(m,reference.materials[i]);
          }
        }
        let painted=0;
        for(const primitive of doc.meshes.flatMap(m=>m.primitives)){
          const {POSITION,TEXCOORD_0}=primitive.attributes;
          if(doc.materials[primitive.material].name!==coat){
            assert.equal(TEXCOORD_0,undefined);
            continue;
          }
          const uv=floats(TEXCOORD_0),xyz=floats(POSITION);
          assert.equal(uv.length*3,xyz.length*2);
          painted+=uv.length;
          for(let j=0;j<xyz.length;j+=3){
            assert.equal(uv[j/3*2],Math.fround((xyz[j+2]-box.min.z+.48*xyz[j])/length));
            assert.equal(uv[j/3*2+1],Math.fround(.5-2*(xyz[j+1]-spec.pivot)/length-.7*xyz[j]/length));
          }
        }
        assert(painted>0);
        if(first&&skin.name==='Breakwater')fs.writeFileSync('build/check/'+family+'-Breakwater.glb',bytes);
        if(filename()==='Kestrel-C9-Field-Reflex-Short-Kintsugi.glb')fs.writeFileSync('build/expected-skin.glb',bytes);
      }
      first=false;
      state.swatches=spec.defaults.swatches;
      setModel();
      assert(app.materials.every(m=>!m.map));
      assert.deepEqual(pack(),plain);
    }
  }
  assert.equal(count,400);
  assert.equal(images.size,10);
  console.log('Livery Lab passed',count,'exports, added bytes',small,large);
}
