import assert from 'node:assert/strict';
import fs from 'node:fs';
import {load} from './load.mjs';
const src=fs.readFileSync(process.argv[2]||'index.html','utf8').split('<script type="module">')[1].split('</script>')[0];
let out=src.split('// UI')[0]+String.raw`
export {choose,filename,scene,setModel,pack,state,camera,root,finishes,T,materials,catalogue,panels,selectDetail,levels};
`;
const app=await load(out);
const {choose,filename,setModel,pack,state,camera,root,finishes,T}=app;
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
  if(stock==='Field' && optic==='Reflex' && front==='Short')assert.equal(count,21796);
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

Object.assign(state,{stock:'PDW',optic:'Irons',front:'Sleeve',swatches:'Oxide'});
setModel();
const kestrel=pack();
function rescue(family,defaults,base,optics,profiles,counts){
  const previous=app.root;
  choose(family);
  assert(!('stock' in state));
  assert.equal(filename(),defaults);
  assert(!app.scene.children.includes(previous));
  assert.equal(Object.keys(app.finishes).length,5);
  for(const optic of optics)for(const front of profiles)for(const swatches of Object.keys(app.finishes)){
    Object.assign(state,{optic,front,swatches});
    const count=setModel(),bytes=pack(),v=new DataView(bytes.buffer);
    const size=v.getUint32(12,true);
    const doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+size)));
    assert.equal(count,counts[optic+front]);
    assert.equal(v.getUint32(8,true),bytes.length);
    assert.equal(doc.buffers[0].byteLength+28+size,bytes.length);
    assert.equal(doc.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+doc.accessors[p.indices].count/3,0),count);
    assert.deepEqual(doc.nodes.map(n=>n.name).sort(),[...base,optic,front].sort());
    assert.deepEqual(doc.materials.map(m=>m.name).sort(),['coat','dark','edge','ink','rubber','signal','steel','white']);
    for(const b of doc.bufferViews){
      assert.equal(b.byteOffset%4,0);
      assert(b.byteOffset+b.byteLength<=doc.buffers[0].byteLength);
    }
    for(const [i,role] of ['coat','edge'].entries()){
      const rgb=doc.materials.find(m=>m.name===role).pbrMetallicRoughness.baseColorFactor.slice(0,3);
      assert.deepEqual(app.materials.find(m=>m.name===role).color.toArray(),rgb);
      if(swatches!=='Porcelain')assert.equal(new T.Color(...rgb).getHexString(),app.finishes[swatches][i].slice(1));
    }
    if(swatches==='Porcelain')for(const level of app.levels){
      if(level==='Close')fs.writeFileSync(dir+'/'+optic+front+'.glb',bytes);
      app.selectDetail(level);setModel();
      const visible=app.root.children.filter(g=>g.visible);
      for(const aspect of [.7,1.42,1.81]){
        for(const mode of ['Orbit','Side']){
          const cam=camera(mode,aspect);
          for(const g of visible)for(const m of g.children){
            const pos=m.geometry.attributes.position;
            for(let i=0;i<pos.count;i++){
              const p=new T.Vector3().fromBufferAttribute(pos,i).project(cam);
              assert(Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1,mode+' '+aspect);
            }
          }
        }
        const ray=new T.Raycaster();
        ray.setFromCamera(new T.Vector2(),camera('ADS',aspect));
        assert.equal(ray.intersectObjects(visible,true).length,0,optic+' sight picture');
        if(family==='Peregrine'){
          ray.setFromCamera(new T.Vector2(),camera('Hip',aspect));
          assert.equal(ray.intersectObjects(visible,true).length,0,'Peregrine Hip centre');
          const eye=camera('ADS',aspect).position;
          const mark=optic==='Meridian'?[0,.0685,.0645]:[0,.0545,.044];
          ray.set(eye,new T.Vector3(...mark).sub(eye).normalize());
          const index=ray.intersectObjects(visible,true)[0]?.object;
          assert.equal(index?.parent.name,optic);
          assert.equal(index.material.name,'white',optic+' lower index');
          // The optic must surround an open centre even after the bevel pass.
          for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
            let edge;
            for(let i=0;i<=40;i++){
              ray.set(eye,new T.Vector3(i*.002*dx,i*.002*dy,-1).normalize());
              if(ray.intersectObjects(visible,true)[0]?.object.parent.name===optic){
                edge=i;break;
              }
            }
            assert(edge>=12,optic+' window clipped or unframed');
          }
          for(const sign of [-1,1]){
            const side=(y,z)=>{
              ray.set(new T.Vector3(sign,y,z),new T.Vector3(-sign,0,0));
              return ray.intersectObjects(visible,true)[0]?.object;
            };
            assert.equal(side(0,-.305)?.material.name,'signal');
            for(const y of [-.012,-.009,-.006])for(const z of [.125,.139,.152])
              assert.equal(side(y,z)?.parent.name,front==='Truss'?undefined:'Glacier');
          }
        }
        if(family==='Ibis'){
          ray.setFromCamera(new T.Vector2(),camera('Hip',aspect));
          assert.equal(ray.intersectObjects(visible,true).length,0,'Hip centre');
          const eye=camera('ADS',aspect).position;
          ray.set(eye,new T.Vector3(0,.0835,-.113).sub(eye).normalize());
          const index=ray.intersectObjects(visible,true)[0]?.object;
          assert.equal(index?.parent.name,'Vanes');
          assert.equal(index.material.name,'white',optic+' index');
          // Probe both sides of each staggered cap and the two open channels after bevels.
          for(const sign of [-1,1]){
            const side=(y,z)=>{
              ray.set(new T.Vector3(sign,y,z),new T.Vector3(-sign,0,0));
              return ray.intersectObjects(visible,true)[0]?.object;
            };
            for(const [y,z] of [[.034,-.283],[.051,-.216],[.068,-.154]])
              assert.equal(side(y,z)?.material.name,'signal','Ibis cap');
            for(const y of [-.009,0,.008])for(const z of [-.259,-.254,-.25,-.205,-.2,-.195])
              assert.equal(side(y,z),undefined,'Open vane slots');
            assert.equal(side(0,.11)?.parent.name,front==='Kite'?undefined:'Keel');
          }
        }
        if(family==='Kingfisher'){
          ray.setFromCamera(new T.Vector2(),camera('Hip',aspect));
          assert.equal(ray.intersectObjects(visible,true).length,0,'Hip centre');
          const eye=camera('ADS',aspect).position;
          ray.set(eye,new T.Vector3(0,.0835,-.157).sub(eye).normalize());
          const index=ray.intersectObjects(visible,true)[0]?.object;
          assert.equal(index?.parent.name,'Fork');
          assert.equal(index.material.name,'white',optic+' index');
          for(const sign of [-1,1]){
            const side=(y,z)=>{
              ray.set(new T.Vector3(sign,y,z),new T.Vector3(-sign,0,0));
              return ray.intersectObjects(visible,true)[0]?.object;
            };
            for(const y of [-.042,.042])assert.equal(side(y,-.27)?.material.name,'signal');
            for(const y of [-.012,0,.012])for(let z=-.3;z<-.204;z+=.005)
              assert.equal(side(y,z),undefined,'Open echo fork');
            assert.equal(side(0,.115)?.parent.name,front==='Stirrup'?undefined:'Pod');
          }
        }
        if(family==='Puffin'){
          const eye=camera('ADS',aspect).position;
          ray.set(eye,new T.Vector3(0,.0835,-.159).sub(eye).normalize());
          const index=ray.intersectObjects(visible,true)[0]?.object;
          assert.equal(index?.parent.name,'Lamp');
          assert.equal(index.material.name,'white',optic+' lamp index');
          // Sample the inset, ring, crescent and rear cutout in profile.
          const side=(y,z)=>{
            ray.set(new T.Vector3(-1,y,z),new T.Vector3(1,0,0));
            return ray.intersectObjects(visible,true)[0]?.object;
          };
          assert.equal(side(.005,-.194)?.material.name,'dark');
          assert.equal(side(.036,-.194)?.material.name,'signal');
          assert.equal(side(0,-.105),undefined);
          assert.equal(side(0,.115)?.parent.name,front==='Bail'?undefined:'Float');
        }
        if(family==='Osprey'){
          // The white index on the bow must be visible through both frames.
          const eye=camera('ADS',aspect).position;
          ray.set(eye,new T.Vector3(0,.081,-.221).sub(eye).normalize());
          const hit=ray.intersectObjects(visible,true)[0]?.object;
          assert.equal(hit?.parent.name,'Bow');
          assert.equal(hit.material.name,'white',optic+' index must be visible');
          // Keep the open bridge and the difference between rear silhouettes.
          const sideHit=(y,z)=>{
            ray.set(new T.Vector3(-1,y,z),new T.Vector3(1,0,0));
            return ray.intersectObjects(visible,true)[0]?.object.parent.name;
          };
          assert.equal(sideHit(-.025,-.19),undefined);
          assert.equal(sideHit(0,.15),front==='Arc'?undefined:'Mantle');
        }
        if(family==='Heron'){
          // The submitted orange accent was entirely inside its dark housing.
          // Look from the actual camera to the marker in the cowl channel.
          const eye=camera('ADS',aspect).position;
          ray.set(eye,new T.Vector3(0,.078,-.2634).sub(eye).normalize());
          const hit=ray.intersectObjects(visible,true)[0]?.object;
          assert.equal(hit?.parent.name,'Cowl');
          assert.equal(hit.material.name,'signal',optic+' marker must be visible');
        }
      }
    }
    app.selectDetail('Close');
    if(optic===optics[0]&&front===profiles[0]&&swatches==='Lichen')
      fs.writeFileSync('build/expected-'+family.toLowerCase()+'.glb',bytes);
    tested++;
  }
}
rescue('Tern','Tern-P4-Halo-Sweep-Porcelain.glb',['Frame','Grip','Shell'],['Low','Halo'],['Stub','Sweep'],
  {LowStub:4152,LowSweep:4632,HaloStub:4420,HaloSweep:4900});
rescue('Swift','Swift-S6-Arch-Loop-Porcelain.glb',['Hull','Grip','Spine'],['Blade','Arch'],['Loop','Fin'],
  {BladeLoop:4428,BladeFin:4436,ArchLoop:4472,ArchFin:4480});
rescue('Heron','Heron-H8-Beacon-Sled-Porcelain.glb',['Keel','Grip','Cowl'],['Fork','Beacon'],['Sled','Shield'],
  {ForkSled:4436,ForkShield:4500,BeaconSled:4600,BeaconShield:4664});
rescue('Osprey','Osprey-R7-Crown-Arc-Porcelain.glb',['Spine','Grip','Bow'],['Notch','Crown'],['Arc','Mantle'],
  {NotchArc:3092,NotchMantle:3100,CrownArc:3256,CrownMantle:3264});
rescue('Puffin','Puffin-P6-Lantern-Bail-Porcelain.glb',['Body','Grip','Lamp'],['Reed','Lantern'],['Bail','Float'],
  {ReedBail:3668,ReedFloat:3548,LanternBail:3884,LanternFloat:3764});
rescue('Kingfisher','Kingfisher-K7-Vault-Stirrup-Porcelain.glb',['Chassis','Grip','Fork'],['Skim','Vault'],['Stirrup','Pod'],
  {SkimStirrup:3512,SkimPod:3400,VaultStirrup:3728,VaultPod:3616});
rescue('Ibis','Ibis-I8-Canopy-Kite-Porcelain.glb',['Shell','Grip','Vanes'],['Sill','Canopy'],['Kite','Keel'],
  {SillKite:3016,SillKeel:2940,CanopyKite:3272,CanopyKeel:3196});
rescue('Peregrine','Peregrine-S9-Meridian-Truss-Porcelain.glb',['Chassis','Grip','Shroud'],['Prism','Meridian'],['Truss','Glacier'],
  {PrismTruss:2680,PrismGlacier:2632,MeridianTruss:2944,MeridianGlacier:2896});
const peregrine=app.root;
choose('Kestrel');
assert(!app.scene.children.includes(peregrine));
assert.equal(filename(),'Kestrel-C9-Field-Reflex-Short-Dune.glb');
Object.assign(state,{stock:'PDW',optic:'Irons',front:'Sleeve',swatches:'Oxide'});
setModel();
assert.deepEqual(pack(),kestrel);
assert.equal(tested,200);
console.log('200 configurations, nine families, clear Tern, Swift, Heron, Osprey, Puffin, Kingfisher, Ibis and Peregrine reticles and exact Kestrel round trip');

// Verify every skin on every silhouette, then switch back to the clean export.
const {checkSkins}=await import('./skins.mjs');
checkSkins(app);
