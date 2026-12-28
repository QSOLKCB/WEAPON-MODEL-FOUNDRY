// WMF-003A · A single synchronous raster feeds WebGL, swatches and binary glTF.
// The indexed PNG has at most 102 entries (six inks × seventeen grain levels).
function raster({inks,rows,grain}){
  const palette=[],stride=2*grain+1;
  for(const ink of inks){
    const rgb=ink.slice(1).match(/../g).map(s=>parseInt(s,16));
    for(let d=-grain;d<=grain;d++)
      for(const c of rgb)palette.push(Math.max(0,Math.min(255,c+d)));
  }
  const rgba=new Uint8Array(256*128*4),scan=new Uint8Array(257*128);
  for(let v=0;v<128;v++)for(let u=0;u<256;u++){
    const noise=((u*31337+v*8191+u*v*277)^(u*73+v*631))%stride;
    const ink=Number(rows[v][u])*stride+noise,i=4*(v*256+u);
    scan[v*257+1+u]=ink; // Every scanline starts with PNG filter zero.
    for(let c=0;c<3;c++)rgba[i+c]=palette[3*ink+c];
    rgba[i+3]=255;
  }
  return {rgba,png:indexedPNG(scan,palette)};
}

// One stored DEFLATE block fits the entire 256×128 panel. No canvas codec,
// asynchronous image decoding or browser-specific compression in exports.
function indexedPNG(scan,palette){
  const word=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255];
  const png=[137,80,78,71,13,10,26,10];
  function chunk(type,body){
    png.push(...word(body.length));
    let crc=-1;
    for(const b of [...new TextEncoder().encode(type),...body]){
      png.push(b);crc^=b;
      for(let i=0;i<8;i++)crc=crc>>>1^((crc&1)?0xedb88320:0);
    }
    png.push(...word(~crc));
  }
  let a=1,b=0;
  for(const n of scan){a=(a+n)%65521;b=(b+a)%65521;}
  const size=scan.length;
  chunk('IHDR',[...word(256),...word(128),8,3,0,0,0]);
  chunk('PLTE',palette);
  chunk('IDAT',[0x78,1,1,size&255,size>>>8,~size&255,(~size>>>8)&255,...scan,...word(b*65536+a)]);
  chunk('IEND',[]);
  return Uint8Array.from(png);
}

const liveries=new Map(panels.map(panel=>{
  const {rgba,png}=raster(panel);
  const map=new T.DataTexture(rgba,256,128);
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return [panel.name,{map,png,trim:panel.trim,roughness:panel.roughness/100,metalness:panel.metalness/100}];
}));

// Oblique U covers transverse end caps. Signed V avoids folding across X=0.
// Keep one projection for all variants. Store unclamped UVs and clamp at
// sampling time so triangles crossing the image boundary interpolate correctly.
function projectCoat(position,minZ,length,pivot){
  const uv=new Float32Array(position.count*2);
  for(let i=0;i<position.count;i++){
    uv[i*2]=(position.getZ(i)-minZ+.48*position.getX(i))/length;
    uv[i*2+1]=.5-2*(position.getY(i)-pivot)/length-.70*position.getX(i)/length;
  }
  return new T.BufferAttribute(uv,2);
}
