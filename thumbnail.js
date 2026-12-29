// WMF-R009. Depth-tested orthographic proofs, following handoff/002G.
// Rasterise the selected Three.js buffers at rest, without touching the GL
// renderer. Four samples per pixel, linear shading, sRGB output.
const thumbW=480,thumbH=240;
const fromSRGB=Float32Array.from({length:256},(_,v)=>new T.Color(v/255,0,0).convertSRGBToLinear().r);
const toSRGB=Uint8Array.from({length:4096},(_,i)=>Math.round(255*(i/4095<=.0031308?
  12.92*i/4095:1.055*(i/4095)**(1/2.4)-.055)));
function thumbnail(model){
  const width=thumbW*2,height=thumbH*2;
  const depth=new Float32Array(width*height).fill(-Infinity);
  const rgb=new Uint8Array(depth.length*3);
  const eye=new T.Vector3(-1,.26,-.44).normalize();
  const right=new T.Vector3(0,1,0).cross(eye).normalize();
  const up=eye.clone().cross(right);
  const bounds=new T.Box3(),point=new T.Vector3(),draws=[];
  // Project once. Fit the true outline rather than the eight AABB corners.
  for(const group of model.root.children)if(group.visible)for(const mesh of group.children){
    const {geometry:g,material:m}=mesh;
    const {position:p,normal:n,color}=g.attributes;
    const xy=new Float64Array(p.count*3),light=new Float32Array(p.count*4);
    for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i);
      const x=point.dot(right),y=-point.dot(up),z=point.dot(eye);
      bounds.expandByPoint(point.set(x,y,z));point.toArray(xy,i*3);
      point.fromBufferAttribute(n,i);
      // Broad upper key, cooler back edge and a narrow strip highlight.
      const facing=Math.max(0,point.dot(eye));
      const key=Math.max(0,-.61*point.x+.68*point.y-.4*point.z);
      const edge=Math.max(0,.7*point.x+.58*point.y+.42*point.z);
      const diffuse=.28+.87*key+.16*point.y+.67*edge;
      const shine=Math.max(0,1-Math.abs(point.y-.53)*3)**3;
      light[4*i]=diffuse*(m.vertexColors?color.getX(i):m.color.r);
      light[4*i+1]=diffuse*(m.vertexColors?color.getY(i):m.color.g);
      light[4*i+2]=diffuse*(m.vertexColors?color.getZ(i):m.color.b);
      light[4*i+3]=.44*shine+.26*edge+.055*(1-facing)**3;
    }
    draws.push({g,m,xy,light});
  }
  const mid=bounds.getCenter(point);
  const scale=Math.min(width*.91/(bounds.max.x-bounds.min.x),height*.78/(bounds.max.y-bounds.min.y));
  for(const {g,m,xy,light} of draws){
    for(let i=0;i<xy.length;i+=3){
      xy[i]=(width-1)/2+(xy[i]-mid.x)*scale;
      xy[i+1]=(height-1)/2+(xy[i+1]-mid.y)*scale;
    }
    const uv=g.attributes.uv,texture=m.map?.image,response=m.roughnessMap?.image.data;
    const index=g.index.array;
    for(let t=0;t<index.length;t+=3){
      const a=index[t],b=index[t+1],c=index[t+2];
      const x=xy[3*a],y=xy[3*a+1],z=xy[3*a+2];
      const bx=xy[3*b]-x,by=xy[3*b+1]-y,cx=xy[3*c]-x,cy=xy[3*c+1]-y;
      const det=bx*cy-by*cx;
      if(det>=-1e-10)continue;
      const x0=Math.ceil(x+Math.min(0,bx,cx)),x1=Math.floor(x+Math.max(0,bx,cx));
      const y0=Math.ceil(y+Math.min(0,by,cy)),y1=Math.floor(y+Math.max(0,by,cy));
      for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
        const v=((i-x)*cy-(j-y)*cx)/det,w=((j-y)*bx-(i-x)*by)/det,u=1-v-w;
        if(u<0||v<0||w<0)continue;
        const k=j*width+i,d=z*u+xy[3*b+2]*v+xy[3*c+2]*w;
        if(depth[k]>=d)continue;
        depth[k]=d;
        let texel=0;
        if(texture){
          const s=uv.getX(a)*u+uv.getX(b)*v+uv.getX(c)*w;
          const r=uv.getY(a)*u+uv.getY(b)*v+uv.getY(c)*w;
          texel=4*(T.MathUtils.clamp(Math.floor(r*texture.height),0,texture.height-1)*texture.width+
            T.MathUtils.clamp(Math.floor(s*texture.width),0,texture.width-1));
        }
        const rough=response?response[texel+1]/255:m.roughness;
        const metal=response?response[texel+2]/255:m.metalness;
        const gloss=(1-.85*rough)*(.66+.7*metal)*(light[4*a+3]*u+light[4*b+3]*v+light[4*c+3]*w);
        for(let h=0;h<3;h++){
          const base=light[4*a+h]*u+light[4*b+h]*v+light[4*c+h]*w;
          const lit=base*(texture?fromSRGB[texture.data[texel+h]]:1)+gloss;
          const mapped=lit<.68?lit:.68+.32*(lit-.68)/(lit-.36);
          rgb[3*k+h]=toSRGB[Math.round(mapped*4095)];
        }
      }
    }
  }
  // Darken small depth steps where nearby raised details overlap the coat.
  // Samples beyond the silhouette remain clear, including the optic openings.
  const taps=[-6,-2,3,8,-7*width,-3*width,3*width,6*width,-4*width-4,4*width+4];
  for(let k=0;k<depth.length;k++){
    if(depth[k]===-Infinity)continue;
    let occlusion=0;
    for(const tap of taps){
      const dz=(depth[k+tap]-depth[k])*scale;
      if(dz>1&&dz<70)occlusion+=1-dz/70;
    }
    const ao=1-occlusion*.055;
    for(let i=0;i<3;i++)rgb[3*k+i]*=ao;
  }
  const offsets=[0,1,width,width+1],tint=[0,15,23];
  const rows=new Uint8Array((3*thumbW+1)*thumbH);
  for(let y=0;y<thumbH;y++)for(let x=0;x<thumbW;x++){
    const k=2*(y*width+x),out=y*(3*thumbW+1)+1+x*3;
    const glow=Math.max(0,1-((x/thumbW-.47)**2+(.48-y/thumbH)**2*.53)*2.7);
    const shade=24+Math.round(42*glow)+(x%24===0&&y%24===0?14:0);
    for(let h=0;h<3;h++){
      const bg=shade+tint[h];
      let sum=0;
      for(const offset of offsets)sum+=depth[k+offset]===-Infinity?bg:rgb[(k+offset)*3+h];
      rows[out+h]=Math.round(sum/4);
    }
  }
  return panelPNG(rows,null,thumbW,thumbH);
}
