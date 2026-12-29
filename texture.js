// WMF-R004 · Coat painting uses the existing glTF UVs in rest space.
// One mutable pair per live design. A pinned comparison owns a frozen copy.
const panelWidth=512,panelHeight=256,panelSize=panelWidth*panelHeight;
const treatments={Satin:[144,38],Enamel:[75,15],Alloy:[96,190]};
const motifs=['Plain','Slipstream','Faultline','Isobar'];
const brushes=['Ink','Strip','Erase','Wing','Bars'];
const freshCoat=()=>({pattern:'Plain',material:'Satin',ink:'#ff7236',scale:100,
  angle:30,grain:28,chips:35,seed:41,strokes:[]});
let coat=null,painted=null;

function checkCoat(value){
  requireFields(value,Object.keys(freshCoat()),'texture');
  const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
  const colour=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/.test(s);
  if(!motifs.includes(value.pattern)||typeof value.material!=='string'||!Object.hasOwn(treatments,value.material)||
     !colour(value.ink)||!integer(value.scale,50,200)||!integer(value.angle,0,359)||
     !integer(value.grain,0,100)||!integer(value.chips,0,100)||!integer(value.seed,0,65535))
    throw RangeError('Invalid texture settings');
  const strokes=value.strokes;
  if(!Array.isArray(strokes)||strokes.length>80)throw RangeError('Maximum 80 paint strokes');
  let points=0,distance=0;
  for(const stroke of strokes){
    if(!Array.isArray(stroke)||stroke.length<5||stroke.length%2!==1||
       !brushes.includes(stroke[0])||!colour(stroke[1])||!integer(stroke[2],1,24)||
       (['Wing','Bars'].includes(stroke[0])&&stroke.length!==5))throw RangeError('Invalid brush stroke');
    for(let i=3;i<stroke.length;i+=2){
      if(!integer(stroke[i],0,panelWidth-1)||!integer(stroke[i+1],0,panelHeight-1))
        throw RangeError('Paint outside the panel');
      if(i>3)distance+=Math.abs(stroke[i]-stroke[i-2])+Math.abs(stroke[i+1]-stroke[i-1]);
      points++;
    }
  }
  if(points>900||distance>8192)throw RangeError('Paint limit reached. Undo or clear some strokes.');
}

function coatMap(data,colour){
  const map=new T.DataTexture(data,panelWidth,panelHeight);
  if(colour)map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}
function disposePaint(layer){
  layer?.map.dispose();
  layer?.mr.dispose();
}
function releaseCoat(){
  disposePaint(painted);
  painted=null;
}

// Project the actual visible coat triangles, including sloping bevels.
// UV overlap uses the greatest exposure, independent of triangle order.
function coatExposure({root,sources}){
  const mask=new Uint8Array(panelSize),w=panelWidth,h=panelHeight;
  for(const part of root.children)if(part.visible)for(const mesh of part.children){
    // Bake against the bevelled master even when opening a distant shot first.
    const {attributes:{uv,normal},index}=sources.get(mesh).master;
    if(!uv)continue;
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
      const ax=uv.getX(a)*w,ay=uv.getY(a)*h,bx=uv.getX(b)*w,by=uv.getY(b)*h,cx=uv.getX(c)*w,cy=uv.getY(c)*h;
      const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
      if(!area)continue;
      const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(w,Math.ceil(Math.max(ax,bx,cx)));
      const y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(h,Math.ceil(Math.max(ay,by,cy)));
      const nx=Math.abs(normal.getX(a)),ny=normal.getY(a),nz=Math.abs(normal.getZ(a));
      const slope=Math.min(1,4*(1-Math.max(nx,Math.abs(ny),nz)));
      const exposure=32+Math.round(150*slope+50*Math.max(ny,0));
      for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
        const dx=x+.5-ax,dy=y+.5-ay;
        const u=(dx*(cy-ay)-dy*(cx-ax))/area,v=((bx-ax)*dy-(by-ay)*dx)/area;
        if(u>=0&&v>=0&&u+v<=1)mask[y*w+x]=Math.max(mask[y*w+x],exposure);
      }
    }
  }
  // A narrow perimeter catches more chips than the middle of a panel.
  for(let i=0;i<mask.length;i++)if(mask[i]&&(i%w<2||i%w>=w-2||
    !mask[i-2]||!mask[i+2]||!mask[i-2*w]||!mask[i+2*w]))mask[i]=255;
  return mask;
}
function fleck(x,y,seed){
  let n=Math.imul(x,0x1f1f1f1f)^Math.imul(y,0x45d9f3b)^Math.imul(seed,7919);
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296;
}
const rgbBytes=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16));
const carbon=[24,35,46],ivory=[246,239,202],metal=[177,175,165];
function stencil(pattern,u,v,ink,seed){
  if(pattern==='Slipstream'){
    // Paired racing bands, a registration line and staggered checkers.
    const s=v-104*Math.floor(v/104);
    if(s<4||s>=31&&s<34)return ivory;
    if(s<9||s>=26&&s<31)return carbon;
    if(s<26)return ink;
    if(s>=39&&s<51)return (Math.floor(u/6)+Math.floor((s-39)/6))&1?ink:carbon;
  }else if(pattern==='Faultline'){
    // Offset steps cut into larger islands of colour.
    const a=Math.floor(u/7),b=Math.floor(v/6);
    const m=fleck(Math.floor(a/4),Math.floor(b/3),seed)*.64+fleck(a,b,seed+17)*.36;
    if(m<.22)return carbon;
    if(m>.82)return ivory;
    if(m>.55)return ink;
  }else if(pattern==='Isobar'){
    // Warped contours with a heavier index line every fourth band.
    const y=v+16*Math.sin(u/25+seed)+8*Math.sin(v/19+u/16)+4*Math.cos(u/9-v/18);
    const band=y-48*Math.floor(y/48);
    if(band<3)return ivory;
    if(band%12<2)return ink;
    if(band%12<4)return carbon;
  }
  return null;
}
function substrate(target,settings,model){
  const {doc,spec,state}=model;
  const {pattern,grain,chips,seed,scale,angle}=settings;
  const ink=rgbBytes(settings.ink),[rough,metallic]=treatments[settings.material];
  const original=liveries.get(state.swatches)?.map.image.data;
  const role=doc.materials.find(m=>m.name===spec.roles[0]);
  const base=rgbBytes('#'+new T.Color(...pigment(role,model)).getHexString());
  const a=angle*Math.PI/180,cs=100*Math.cos(a)/scale,sn=100*Math.sin(a)/scale;
  const {colour,response,mask}=target;
  for(let y=0;y<panelHeight;y++)for(let x=0;x<panelWidth;x++){
    const index=y*panelWidth+x,i=index*4;
    const u=(x-256)*cs-(y-128)*sn,v=(y-128)*cs+(x-256)*sn+14;
    const print=stencil(pattern,u,v,ink,seed);
    const fine=fleck(x,y,seed),patch=fleck(x>>3,y>>3,seed+7);
    const grainLevel=grain*.42*(fine-.5)*(.28+.72*patch);
    const scratch=fleck(x>>4,y,seed+31);
    const damage=chips*.01*mask[index]/255;
    const chip=damage>0&&(fine+.58*patch>1.59-.87*damage||scratch>1-.20*damage);
    const src=chip?metal:print||original||base;
    const offset=src===original?4*((y>>1)*256+(x>>1)):0;
    for(let k=0;k<3;k++)colour[i+k]=src[offset+k]+grainLevel+(chip?24*(fine-.5):0);
    colour[i+3]=255;
    // R carries the exposed-metal mask for artists. glTF reads G and B only.
    response[i]=chip?255:0;
    response[i+1]=(chip?78:print?rough*.82:rough)+grainLevel*2+grain*.3*(patch-.5);
    response[i+2]=chip?219:print?28:metallic;
    response[i+3]=255;
  }
}

// Strokes are integer panel coordinates. Rasterise the swept circle rather
// than saving browser-dependent antialiased canvas pixels in the preset.
function paintStroke(target,stroke){
  const [tool,hex,r]=stroke,ink=rgbBytes(hex);
  const colour=target.map.image.data,mr=target.mr.image.data;
  const mark=tool==='Wing'||tool==='Bars';
  for(let k=stroke.length===5?3:5;k<stroke.length;k+=2){
    const x=stroke[k],y=stroke[k+1],a=k===3?x:stroke[k-2],b=k===3?y:stroke[k-1];
    const dx=x-a,dy=y-b,len=dx*dx+dy*dy||1;
    const left=Math.max(0,Math.min(a,x)-r),right=Math.min(panelWidth-1,Math.max(a,x)+r);
    const top=Math.max(0,Math.min(b,y)-r),bottom=Math.min(panelHeight-1,Math.max(b,y)+r);
    for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
      const t=Math.max(0,Math.min(1,((i-a)*dx+(j-b)*dy)/len));
      const u=(i-a-t*dx)/r,v=(j-b-t*dy)/r;
      let pixel=tool==='Strip'?metal:ink;
      if(mark){
        if(tool==='Wing'){
          const line=v-.45*Math.abs(u);
          if(line<-.73||line>.45||Math.abs(u)>.98)continue;
          pixel=line<-.60||line>.32||Math.abs(u)>.88?carbon:line<-.25?ink:line<-.06?carbon:ivory;
        }else{
          if(Math.abs(v)>.52)continue;
          pixel=Math.abs(v)>.41||Math.abs(u)>.93?ivory:Math.floor((u+v*.5)*3)&1?ink:carbon;
        }
      }else if(u*u+v*v>1)continue;
      const p=(j*panelWidth+i)*4;
      if(tool==='Erase'){
        for(let c=0;c<3;c++){colour[p+c]=target.colour[p+c];mr[p+c]=target.response[p+c];}
      }else{
        for(let c=0;c<3;c++)colour[p+c]=pixel[c];
        const strip=tool==='Strip';
        mr[p]=strip?255:0;mr[p+1]=strip?70:96;mr[p+2]=strip?225:19;
      }
    }
  }
}
function bakeCoat(){
  painted=bakeSelection(liveModel());
}
function bakeSelection(model){
  const {coat,state}=model;
  let {painted}=model;
  if(!coat){disposePaint(painted);return null;}
  checkCoat(coat);
  const shape=selected(model).join('/');
  if(!painted||painted.shape!==shape){
    disposePaint(painted);
    painted={shape,mask:coatExposure(model),colour:new Uint8ClampedArray(panelSize*4),response:new Uint8ClampedArray(panelSize*4),
      map:coatMap(new Uint8Array(panelSize*4),true),mr:coatMap(new Uint8Array(panelSize*4),false)};
  }
  const {strokes,...layers}=coat;
  const base=JSON.stringify([state.swatches,layers]),path=JSON.stringify(strokes);
  if(painted.base===base&&painted.path===path)return painted;
  if(painted.base!==base)substrate(painted,coat,model);
  painted.map.image.data.set(painted.colour);
  painted.mr.image.data.set(painted.response);
  for(const stroke of strokes)paintStroke(painted,stroke);
  painted.map.needsUpdate=painted.mr.needsUpdate=true;
  return Object.assign(painted,{base,path});
}
function coatPixels(channel,layer=painted){
  const image=(channel==='Colour'?layer.map:layer.mr).image;
  if(image.width!==panelWidth||image.height!==panelHeight||image.data?.length!==panelSize*4)
    throw RangeError('Invalid painted texture');
  if(channel==='Colour'||channel==='Packed')return image.data;
  const data=image.data.slice(),c={Chips:0,Roughness:1,Metallic:2}[channel];
  if(c===undefined)throw RangeError('Unknown texture channel');
  for(let i=0;i<data.length;i+=4)data[i]=data[i+1]=data[i+2]=data[i+c];
  return data;
}
function coatPNG(channel,layer=painted){
  const pixels=coatPixels(channel,layer);
  // Pack repeated response values losslessly. Never quantise a 257th colour.
  const palette=[],indices=new Map(),indexed=new Uint8Array(panelSize+panelHeight);
  for(let p=0;p<panelSize;p++){
    const i=p*4,id=(pixels[i]<<16)|(pixels[i+1]<<8)|pixels[i+2];
    if(!indices.has(id)){
      if(indices.size===256)break;
      indices.set(id,indices.size);
      palette.push(pixels[i],pixels[i+1],pixels[i+2]);
    }
    indexed[p+1+Math.floor(p/panelWidth)]=indices.get(id);
    if(p===panelSize-1)return panelPNG(indexed,palette,panelWidth,panelHeight);
  }
  const stride=panelWidth*3+1;
  const scan=new Uint8Array(panelHeight*stride);
  for(let y=0;y<panelHeight;y++)for(let x=0;x<panelWidth;x++){
    const i=(y*panelWidth+x)*4,j=y*stride+1+3*x;
    scan[j]=pixels[i];scan[j+1]=pixels[i+1];scan[j+2]=pixels[i+2];
  }
  return panelPNG(scan,null,panelWidth,panelHeight);
}
