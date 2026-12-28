// Injected only into a disposable copy. Pin spin at a known angle and read
// the transparent viewport before the CSS crosshair and workshop overlays.
let imported;
const context=gl.getContext();
window.review={
  renderer:context.getParameter(context.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
  select(finish,worn){
    $('reset').click();
    document.querySelector('[data-id="'+finish+'"]').click();
    if(worn){$('wear').value='80';$('wear').oninput();}
    let vertices=0,geometryBytes=0;
    const parts={};
    for(const g of root.children.filter(g=>g.visible)){
      parts[g.name]=0;
      for(const {geometry:m} of g.children){
        vertices+=m.attributes.position.count;
        parts[g.name]+=m.index.count/3;
        for(const a of [m.index,...Object.values(m.attributes)])geometryBytes+=a.array.byteLength;
      }
    }
    return {parts,vertices,geometryBytes,triangles:setModel(),materials:materials.length};
  },
  async reopen(){
    const {GLTFLoader}=await import('loader');
    imported=(await new GLTFLoader().parseAsync(pack().buffer,'')).scene;
    imported.traverse(o=>{if(o.isMesh)o.receiveShadow=o.castShadow=true;});
  },
  view(mode,scale,light){
    if($('lighting')){$('lighting').value=light;$('lighting').onchange();}
    yaw=mode==='Spin'?.76:-.38;
    const w=1280*scale/100,h=720*scale/100,c=camera(mode,w/h);
    gl.setSize(w,h,false);
    gl.render(scene,c);
    const info={w,h,eye:c.position.toArray(),rotation:c.quaternion.toArray(),fov:c.fov,
      lights:scene.children.filter(l=>l.isLight).map(l=>[l.color.getHexString(),l.groundColor?.getHexString(),l.intensity,...l.position.toArray()]),
      exposure:gl.toneMappingExposure,calls:gl.info.render.calls,live:gl.domElement.toDataURL()};
    if(imported){
      const pixels=()=>{const data=new Uint8Array(w*h*4);context.readPixels(0,0,w,h,context.RGBA,context.UNSIGNED_BYTE,data);return data;};
      const before=pixels();
      scene.remove(root);scene.add(imported);
      gl.render(scene,c);
      const after=pixels();
      let sum=0,max=0,changed=0;
      for(let i=0;i<after.length;i++){
        const d=Math.abs(before[i]-after[i]);
        sum+=d;max=Math.max(max,d);if(d)changed++;
      }
      Object.assign(info,{changed,max,mean:sum/after.length,imported:gl.domElement.toDataURL()});
      scene.remove(imported);scene.add(root);
    }
    return info;
  },
  benchmark(){
    $('reset').click();
    const samples=(job,n)=>{
      const times=[];
      for(let i=-4;i<n;i++){
        const t=performance.now();job(i);
        if(i>=0)times.push(performance.now()-t);
      }
      times.sort((a,b)=>a-b);
      return [times[Math.ceil(n/2)-1],times[Math.ceil(.95*n)-1],times.at(-1)];
    };
    const results={};
    results.family=samples(i=>{choose(i%2?'Tern':'Kestrel');setModel();},40);
    choose('Kestrel');
    results.finish=samples(i=>{state.swatches=i%2?'Kintsugi':'Dune';setModel();},100);
    results.pack=samples(()=>pack(),50);
    for(const scale of [100,65]){
      gl.setSize(1280*scale/100,720*scale/100,false);
      const pixel=new Uint8Array(4);
      results[scale]=samples(()=>{
        yaw+=.012;gl.render(scene,camera('Spin',16/9));
        context.readPixels(0,0,1,1,context.RGBA,context.UNSIGNED_BYTE,pixel);
      },30);
    }
    return results;
  }
};
