// One owner per canvas. Stage CPU data before allocating any GPU resources.
// A later selection, release or context loss supersedes a pending decode.
import {readAsset,decodeMaps} from './asset.js';

export function session(renderer,profiles){
  let revision=0,active=null,closed=false;
  function release(item){
    if(!item)return;
    item.instance.dispose();
    for(const image of item.images)image.close();
  }
  function clear(){
    revision++;release(active);active=null;
  }
  return {
    get asset(){return active?.asset;},
    async open(source){
      if(closed)throw Error('Client closed');
      const ticket=++revision;
      let images;
      try{
        const bytes=await source;
        if(ticket!==revision)return false;
        const asset=readAsset(bytes,profiles);
        images=await decodeMaps(asset);
        if(ticket!==revision)return false;
        const instance=renderer.prepare(asset,images);
        release(active);
        active={asset,images,instance};
        images=null;
        return true;
      }catch(e){
        if(ticket!==revision)return false;
        throw e;
      }finally{for(const image of images??[])image.close();}
    },
    render(aspect,travel,clipName,seconds){
      if(!active)return;
      const {asset,instance}=active;
      const clip=asset.clips.find(c=>c.name===clipName);
      let bench;
      if(travel===null){
        const {lo,hi}=asset;
        const target=lo.map((x,k)=>(x+hi[k])/2);
        const distance=Math.max((hi[2]-lo[2])/aspect,hi[1]-lo[1])*2.58;
        const eye=target.map((x,k)=>x+[-1,.24,-.41][k]*distance);
        bench={eye,target,fov:27};
      }
      return instance.draw({aspect,rig:asset.rig,travel,bench,clip,seconds});
    },
    clear,
    dispose(){if(!closed){closed=true;clear();renderer.dispose();}}
  };
}
