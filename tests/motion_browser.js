// Test hook in a disposable copy only. Read preview transforms, then play the
// downloaded bytes with the stock Three loader and its own AnimationMixer.
window.motionCheck={
  async open(bytes){
    const {GLTFLoader}=await import('loader');
    const {scene:model,animations}=await new GLTFLoader().parseAsync(
      Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)).buffer,'');
    this.mixer=new T.AnimationMixer(model);
    this.model=model;
    this.clips=animations;
    model.traverse(o=>{if(o.isMesh)o.receiveShadow=o.castShadow=true;});
    return animations.map(clip=>clip.name);
  },
  async compare(mode){
    await new Promise(done=>requestAnimationFrame(done));
    const w=960,h=540,cam=camera(mode,w/h),ctx=gl.getContext();
    gl.setSize(w,h,false);
    const render=async()=>{
      key.shadow.needsUpdate=true;gl.render(scene,cam);ctx.finish();
      await new Promise(done=>requestAnimationFrame(done));
      const rgba=new Uint8Array(w*h*4);
      ctx.readPixels(0,0,w,h,ctx.RGBA,ctx.UNSIGNED_BYTE,rgba);
      let bright=0;
      for(let i=0;i<rgba.length;i+=4)if(rgba[i]>165&&rgba[i+1]>165&&rgba[i+2]>140)bright++;
      if(bright<100)throw Error('Incomplete coat in '+player.name+' '+mode+' '+player.time);
      return {rgba,image:gl.domElement.toDataURL()};
    };
    const a=await render(),info={live:a.image};
    if(this.model){
      this.mixer.stopAllAction();
      const clip=this.clips.find(c=>c.name===player.name);
      const action=this.mixer.clipAction(clip);
      action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;
      action.reset().play();
      this.mixer.update(Math.fround(player.time));
      scene.remove(root);scene.add(this.model);
      const b=await render();
      let error=0,sum=0;
      for(const group of root.children.filter(g=>g.visible)){
        const other=this.model.getObjectByName(group.name);
        group.matrixWorld.elements.forEach((v,i)=>{error=Math.max(error,Math.abs(v-other.matrixWorld.elements[i]));});
      }
      for(let i=0;i<a.rgba.length;i++)sum+=Math.abs(a.rgba[i]-b.rgba[i]);
      Object.assign(info,{reopened:b.image,error,mean:sum/a.rgba.length});
      scene.remove(this.model);scene.add(root);key.shadow.needsUpdate=true;
    }
    return info;
  }
};
