// WMF-R006. Rebuild closed solids from the same profiles used by Blender.
// The archive and the renderer share the master until a lower level is selected.
const profiles=/* OUTLINES */;
const levels=['Close','World','Distant'];
const distances=[1,3,8];
let detail='Close',distance=1;
const sources=new Map();
function selectDetail(level,range=distance){
  if(!levels.includes(level)||!distances.includes(range))throw RangeError('Invalid level or preview distance');
  detail=level;distance=range;
}
function detailSuffix(){
  return detail==='Close'?'':'-'+detail;
}
function reducedGeometry(solids){
  const positions=[],normals=[],indices=[];
  for(const [axis,lo,hi,...coords] of solids){
    const points=[];
    for(let i=0;i<coords.length;i+=2)points.push(new T.Vector2(coords[i]/1e6,coords[i+1]/1e6));
    const n=points.length,cap=T.ShapeUtils.triangulateShape(points,[]);
    if(cap.length!==n-2||hi<=lo)throw RangeError('Invalid solid');
    // The authored profiles extrude along X or Z. Keep cap and side normals
    // independent, sharing the two triangles of each quad and all cap indices.
    function emit(array,d,u,v){
      if(axis===0)array.push(d,u,v);
      else if(axis===2)array.push(u,v,d);
      else throw RangeError('Unsupported profile axis');
    }
    const start=positions.length/3;
    for(const d of [lo,hi])for(const p of points){
      emit(positions,d/1e6,p.x,p.y);
      emit(normals,d===lo?-1:1,0,0);
    }
    for(const [a,b,c] of cap)indices.push(start+c,start+b,start+a,start+n+a,start+n+b,start+n+c);
    for(let i=0;i<n;i++){
      const p=points[i],q=points[(i+1)%n],length=p.distanceTo(q);
      const j=positions.length/3;
      for(const d of [lo,hi])for(const v of [p,q]){
        emit(positions,d/1e6,v.x,v.y);
        emit(normals,0,(q.y-p.y)/length,(p.x-q.x)/length);
      }
      indices.push(j,j+1,j+2,j+2,j+1,j+3);
    }
  }
  const g=new T.BufferGeometry();
  g.userData.reduced=true;
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.setIndex(indices);
  return g;
}
function useDetail(mesh,{sources,detail,spec,state,family,geometry,shadow}){
  const entry=sources.get(mesh);
  const {master,primitive,project}=entry;
  const name=mesh.parent.name,role=mesh.material.name;
  // Preserve enamel plates at every distance. Keep the complete sight, broad
  // painted highlights, signal bars and white indices on the world version.
  const full=detail==='Close'||spec.badges?.includes(name)||
    (detail==='World'&&(name===state.optic||role===spec.roles[0]||
      ['white','Stencil','signal','Signal'].includes(role)));
  if(!full&&!entry.reduced){
    const g=reducedGeometry(profiles[family][name][role]);
    if(master.attributes.uv)g.setAttribute('uv',project(g.attributes.position));
    entry.reduced=g;
  }
  const next=full?master:entry.reduced;
  if(mesh.geometry!==next){
    mesh.geometry=next;
    geometry.set(primitive,next);
    shadow.needsUpdate=true;
  }
}
function releaseLevels(pool=sources){
  for(const {master,reduced} of pool.values()){
    master.dispose();
    reduced?.dispose();
  }
  pool.clear();
}
function geometryStats(){
  let calls=0,vertices=0,bytes=0,triangles=0,original=0;
  for(const group of root.children)if(group.visible)for(const m of group.children){
    const g=m.geometry;
    calls++;vertices+=g.attributes.position.count;
    for(const attr of [g.index,...Object.values(g.attributes)])bytes+=attr.array.byteLength;
    triangles+=g.index.count/3;
    original+=sources.get(m).master.index.count/3;
  }
  return {calls,vertices,bytes,triangles,original};
}
