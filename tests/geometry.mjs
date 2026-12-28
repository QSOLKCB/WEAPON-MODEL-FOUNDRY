// Geometric topology, independent of glTF's normal and UV vertex splits.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {load} from './load.mjs';

export function audit(T,g){
  const {position:p,normal:n,uv}=g.attributes,ids=g.index.array;
  assert(p.count<=150000 && ids.length<=3*23000 && ids.length%3===0,'budget');
  const names=[],faces=new Set(),edges=new Map(),triangles=[];
  let flatUV=0;
  const v=i=>new T.Vector3().fromBufferAttribute(p,i);
  const normal=i=>new T.Vector3().fromBufferAttribute(n,i);
  for(let i=0;i<p.count;i++){
    const pos=v(i);
    assert(pos.toArray().every(Number.isFinite),'position');
    assert(Math.abs(normal(i).length()-1)<1e-5,'normal');
    names.push(pos.toArray().join(','));
  }
  for(let i=0;i<ids.length;i+=3){
    const a=ids[i],b=ids[i+1],c=ids[i+2];
    assert(Math.max(a,b,c)<p.count,'index');
    const cross=v(b).sub(v(a)).cross(v(c).sub(v(a)));
    assert(cross.length()>=2e-14,'area');
    const points=[names[a],names[b],names[c]];
    const face=[...points].sort().join('/');
    assert(!faces.has(face),'duplicate');faces.add(face);
    assert([a,b,c].every(j=>cross.dot(normal(j))>0),'winding');
    for(let j=0;j<3;j++){
      const u=points[j],v=points[(j+1)%3],key=u<v?u+'/'+v:v+'/'+u;
      const entry=edges.get(key)??{count:0,balance:0};
      entry.count++;entry.balance+=u<v?1:-1;edges.set(key,entry);
    }
    const first=points.indexOf([...points].sort()[0]);
    triangles.push([...points.slice(first),...points.slice(0,first)].join('/'));
    if(uv){
      const u=j=>uv.getX(j)-uv.getX(a),w=j=>uv.getY(j)-uv.getY(a);
      const det=u(b)*w(c)-u(c)*w(b);
      assert(Number.isFinite(det),'uv');
      if(!det)flatUV++;
    }
  }
  const seams=[...edges.values()].filter(e=>e.count!==2||e.balance!==0).length;
  return {flatUV,seams,digest:createHash('sha256').update(triangles.sort().join(';')).digest('hex')};
}

const source=fs.readFileSync(process.argv[2]||'index.html','utf8').split('<script type="module">')[1].split('// UI')[0];
const app=await load(source+'\nexport {T,catalogue,choose,root,setModel,state,pack,panels,materials,filename,camera};');
const {T,catalogue,choose,state,setModel,pack,panels}=app;
const inventory={};
for(const [family,spec] of Object.entries(catalogue)){
  choose(family);
  const groups={};
  for(const group of app.root.children){
    const roles={};
    for(const mesh of group.children){
      const name=group.name+'/'+mesh.material.name;
      try{
        const g=mesh.geometry,stats=audit(T,g);
        if(stats.seams||stats.flatUV)console.log(family,name,stats.seams,'edges',stats.flatUV,'flat UVs');
        roles[mesh.material.name]={...stats,count:g.index.count/3};
      }catch(e){console.error(family,name);throw e;}
    }
    groups[group.name]=roles;
  }
  inventory[family]=groups;
}
fs.writeFileSync('build/geometry.json',JSON.stringify(inventory,null,2)+'\n');
