// Instrument WebGL ownership independently of client-maintained counters.
(()=>{
  const resources={};
  for(const proto of [WebGLRenderingContext.prototype,WebGL2RenderingContext.prototype]){
    for(const type of ['Buffer','Texture','Program','VertexArray','Framebuffer','Renderbuffer']){
      const make=proto['create'+type],drop=proto['delete'+type];
      if(!make)continue;
      const set=resources[type]??=new Set();
      proto['create'+type]=function(...args){
        const r=make.apply(this,args);
        if(r)set.add(r);
        return r;
      };
      proto['delete'+type]=function(r){set.delete(r);return drop.call(this,r);};
    }
  }
  const decode=window.createImageBitmap,close=ImageBitmap.prototype.close;
  const images=resources.Bitmap=new Set();
  window.createImageBitmap=async(...args)=>{
    const image=await decode(...args);
    images.add(image);return image;
  };
  ImageBitmap.prototype.close=function(){images.delete(this);return close.call(this);};
  window.inventory=()=>Object.fromEntries(Object.entries(resources).map(([k,s])=>[k,s.size]));
})();
