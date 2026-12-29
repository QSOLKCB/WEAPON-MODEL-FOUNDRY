// Build a real Three.js hierarchy and let AnimationMixer evaluate GLB keys.
// The common reader only extracts Foundry data. No Three add-ons needed.
import * as T from 'three';
import {applyViewCamera} from '../../presentation.js';

export function client(canvas,host){
  const renderer=host??new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  const camera=new T.PerspectiveCamera(),scene=new T.Scene();
  const key=new T.DirectionalLight(0xfff2dc,3.5),rim=new T.DirectionalLight(0xa7ddff,2.4);
  key.position.set(-.58,.73,.36);rim.position.set(.67,.43,-.6);
  scene.add(key,rim,new T.HemisphereLight(0xe4f4ff,0x8a8588,1.75));
  return {
    prepare(asset,images){
      const root=new T.Group(),nodes=[],geometry=[];
      const maps=images.map((image,i)=>{
        const map=new T.Texture(image);
        map.flipY=false;map.colorSpace=i===0?T.SRGBColorSpace:T.NoColorSpace;
        map.needsUpdate=true;
        return map;
      });
      const materials=asset.surfaces.map((m,i)=>new T.MeshStandardMaterial({
        name:m.name,color:new T.Color(...m.base.slice(0,3)),roughness:m.rough,metalness:m.metal,
        vertexColors:asset.parts.some(p=>p.material===i&&p.tint),
        map:maps[m.colour]??null,roughnessMap:maps[m.packed]??null,metalnessMap:maps[m.packed]??null
      }));
      for(const {i,parent,name,translation} of asset.order){
        const group=nodes[i]=new T.Group();
        group.name=name;group.position.fromArray(translation);
        (nodes[parent]??root).add(group);
      }
      for(const p of asset.parts){
        const g=new T.BufferGeometry();
        g.setIndex(new T.BufferAttribute(p.elements,1));
        g.setAttribute('position',new T.BufferAttribute(p.position,3));
        g.setAttribute('normal',new T.BufferAttribute(p.normal,3));
        if(p.uv)g.setAttribute('uv',new T.BufferAttribute(p.uv,2));
        if(p.tint)g.setAttribute('color',new T.BufferAttribute(p.tint,4,true));
        geometry.push(g);
        nodes[p.node].add(new T.Mesh(g,materials[p.material]));
      }
      const mixer=new T.AnimationMixer(root);
      const actions=asset.clips.map(clip=>{
        const tracks=clip.tracks.map(track=>{
          const q=track.path==='rotation',name=nodes[track.node].name+(q?'.quaternion':'.position');
          const Track=q?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack;
          return new Track(name,track.times,track.values);
        });
        const action=mixer.clipAction(new T.AnimationClip(clip.name,clip.duration,tracks));
        action.clampWhenFinished=true;
        return action.setLoop(T.LoopOnce,1);
      });
      let current;
      return {
        draw({aspect,rig,bench,travel,clip,seconds}){
          const action=actions[asset.clips.indexOf(clip)];
          if(action!==current){current?.stop();action?.reset().play();current=action;}
          if(action){action.time=seconds;mixer.update(0);}
          if(bench){
            camera.clearViewOffset();
            Object.assign(camera,{aspect,near:.002,far:12,fov:bench.fov});
            camera.position.fromArray(bench.eye);camera.lookAt(...bench.target);camera.updateProjectionMatrix();
          }else applyViewCamera(camera,rig,aspect,travel);
          if(root.parent!==scene)scene.add(root);
          // PhaseOne-style second pass. Keep the host's colour buffer,
          // viewport and renderer ownership when drawing over a world.
          const auto=renderer.autoClear;
          try{
            renderer.autoClear=false;
            if(host)renderer.clearDepth();
            else{
              renderer.setViewport(0,0,canvas.width,canvas.height);
              renderer.clear();
            }
            renderer.render(scene,camera);
          }finally{renderer.autoClear=auto;}
          const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
          return {vp:vp.elements,world:nodes.map(node=>node.matrixWorld.elements)};
        },
        dispose(){
          mixer.stopAllAction();mixer.uncacheRoot(root);
          scene.remove(root);
          for(const resource of [...geometry,...materials,...maps])resource.dispose();
          if(!host)renderer.renderLists.dispose();
        }
      };
    },
    dispose(){if(!host)renderer.dispose();}
  };
}
