import assert from 'node:assert/strict';
import fs from 'node:fs';
import {load} from './load.mjs';
const src=fs.readFileSync(process.argv[2]||'index.html','utf8').split('<script type="module">')[1].split('</script>')[0];
let out=src.split('// UI')[0]+String.raw`
export {setModel,pack,state,camera,root,finishes,T,materials};
`;
const {setModel,pack,state,camera,root,finishes,T,materials}=await load(out);
const dir="build/check";fs.mkdirSync(dir,{recursive:true});
let tested=0,min=Infinity,max=0;
for(const stock of ['Field','PDW'])for(const optic of ['Reflex','Irons'])for(const front of ['Short','Sleeve'])for(const swatches of Object.keys(finishes)){
  Object.assign(state,{stock,optic,front,swatches});
  const count=setModel(),bytes=pack(),v=new DataView(bytes.buffer);
  assert.equal(v.getUint32(8,true),bytes.length);
  const len=v.getUint32(12,true);
  const d=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+len)));
  assert.equal(d.nodes.length,8);
  assert.deepEqual(d.nodes.map(n=>n.name).sort(),['Body','Grip','Magazine','Fore','Bridge',stock,optic,front].sort());
  assert.deepEqual(d.materials.map(m=>m.name).sort(),['Cerakote','Trim','Graphite','Elastomer','Recess','Titanium','Signal','Stencil'].sort());
  assert(count>0 && count<=23000);
  if(stock==='Field' && optic==='Reflex' && front==='Short')assert.equal(count,21624);
  for(const p of d.meshes.flatMap(m=>m.primitives)){
    for(const i of [p.indices,p.attributes.NORMAL,p.attributes.POSITION]){
      const a=d.accessors[i], b=d.bufferViews[a.bufferView];
      assert((b.byteOffset||0)+b.byteLength<=d.buffers[0].byteLength);
    }
    assert.equal(d.accessors[p.indices].count%3,0);
  }
  assert.equal(d.buffers[0].byteLength+28+len,bytes.length);
  assert.equal(d.meshes.flatMap(m=>m.primitives).reduce((a,p)=>a+d.accessors[p.indices].count/3,0),count);
  for(const name of [stock,optic,front])assert(d.nodes.some(n=>n.name===name));
  for(const a of d.accessors)assert(d.bufferViews[a.bufferView].byteOffset%4===0);
  for(const m of d.materials)if(m.name==='Cerakote')assert.equal(new T.Color(...m.pbrMetallicRoughness.baseColorFactor).getHexString(),finishes[swatches][0].slice(1));
  if(swatches==='Oxide'&&stock==='PDW'&&optic==='Irons'&&front==='Sleeve')
    fs.writeFileSync('build/expected.glb',bytes);
  if(swatches==='Dune'){
    for(const [mode,a] of [['Orbit',1.42],['Side',1.65],['Hip',1.77],['ADS',1.77]]){
      const cam=camera(mode,a);let x=0,y=0;
      for (const g of root.children.filter(g=>g.visible))for(const m of g.children){
        const pos=m.geometry.attributes.position;
        for(let i=0;i<pos.count;i++){
          const p=new T.Vector3().fromBufferAttribute(pos,i).project(cam);
          assert(Number.isFinite(p.x+p.y+p.z));x=Math.max(Math.abs(p.x),x);y=Math.max(Math.abs(p.y),y);
        }
      }
      if(mode==='Orbit'||mode==='Side')assert(x<1&&y<1,mode+' '+[x,y]);
      if(mode==='ADS'&&optic==='Reflex'){
        const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(),cam);
        assert.equal(ray.intersectObjects(root.children.filter(g=>g.visible),true).length,0);
      }
    }
    fs.writeFileSync(dir+'/'+stock+optic+front+'.glb',bytes);
  }
  tested++;min=Math.min(min,count);max=Math.max(max,count);
}
console.log({tested,min,max});
