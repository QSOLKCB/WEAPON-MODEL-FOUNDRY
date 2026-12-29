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
  return {rgba,png:panelPNG(scan,palette,256,128)};
}

// Stored DEFLATE blocks keep the legacy indexed panels byte-identical and
// allow larger RGB maps without a canvas codec or browser-specific encoder.
function panelPNG(scan,palette,width,height){
  const word=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255];
  const png=[137,80,78,71,13,10,26,10];
  function chunk(type,body){
    png.push(...word(body.length));
    let crc=-1;
    function byte(b){
      png.push(b);crc^=b;
      for(let i=0;i<8;i++)crc=crc>>>1^((crc&1)?0xedb88320:0);
    }
    for(const b of new TextEncoder().encode(type))byte(b);
    for(const b of body)byte(b);
    png.push(...word(~crc));
  }
  let a=1,b=0;
  for(const n of scan){a=(a+n)%65521;b=(b+a)%65521;}
  const stream=new Uint8Array(6+5*Math.ceil(scan.length/65535)+scan.length);
  stream.set([0x78,1]);
  let at=2;
  for(let i=0;i<scan.length;i+=65535){
    const size=Math.min(65535,scan.length-i);
    stream.set([Number(i+size===scan.length),size&255,size>>>8,~size&255,(~size>>>8)&255],at);
    stream.set(scan.subarray(i,i+size),at+5);
    at+=5+size;
  }
  stream.set(word(b*65536+a),at);
  chunk('IHDR',[...word(width),...word(height),8,palette?3:2,0,0,0]);
  if(palette)chunk('PLTE',palette);
  chunk('IDAT',stream);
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

// Burnishing follows the sloping bevels on exposed trim and graphite.
// Cache the mask on this geometry only. Sample in object space so swapping
// variants, rotating the camera or reordering triangles cannot move a mark.
function burnish(g,rgb,amount,seed){
  const {position:p,normal:n}=g.attributes;
  if(g.userData.seed!==seed){
    const mask=new Float32Array(p.count);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const nx=Math.abs(n.getX(i)),ny=n.getY(i),nz=Math.abs(n.getZ(i));
      const slope=Math.min(1,4*(1-Math.max(nx,Math.abs(ny),nz)));
      const exposed=Math.min(1,Math.max(0,.28+ny*.56+nx*.25+y*2));
      // Stable patches instead of independent random values for split vertices.
      let h=seed^Math.imul(Math.round(x*80),73856093)^Math.imul(Math.round(y*80),19349663)
        ^Math.imul(Math.round(z*80),83492791);
      h=Math.imul(h^(h>>>16),0x45d9f3b);
      mask[i]=slope*exposed*Math.max(0,(h>>>0)/2147483648-.72);
    }
    Object.assign(g.userData,{seed,mask});
  }
  // Linear 16-bit RGBA keeps dark tones and four-byte vertex alignment.
  let color=g.attributes.color;
  if(!color){
    color=new T.BufferAttribute(new Uint16Array(4*p.count),4,true);
    g.setAttribute('color',color);
  }
  for(let i=0;i<p.count;i++){
    const w=Math.min(.85,g.userData.mask[i]*amount/100);
    color.setXYZW(i,rgb[0]*(1-w)+.65*w,rgb[1]*(1-w)+.62*w,rgb[2]*(1-w)+.55*w,1);
  }
  color.needsUpdate=true;
}
