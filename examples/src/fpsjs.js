// FPSJS Proving Ground's flat XYZ/RGB path. Give the viewmodel a private
// renderer so clearing its atlas can never release the host's world buffers.
import {MeshAtlas,MeshPainter} from '../vendor/fpsjs/modules/proving-ground/mesh.js';
import {Renderer} from '../vendor/fpsjs/vendor/vanillajs/modules/render-webgl/index.js';
import {multiplyMatrices} from '../vendor/fpsjs/vendor/vanillajs/modules/math/index.js';
import {lens,pose} from './pose.js';

function pixels(image){
  const c=document.createElement('canvas');
  const {width,height}=image;c.width=width;c.height=height;
  const context=c.getContext('2d');
  context.drawImage(image,0,0);
  return {width,height,data:context.getImageData(0,0,width,height).data};
}
const linear=v=>v<.04045?v/12.92:((v+.055)/1.055)**2.4;
const srgb=v=>v<.0031308?12.92*v:1.055*v**(1/2.4)-.055;

function bake(out,part,surface,map){
  const {position,normal,elements,uv,tint}=part;
  // Sample each corner before expanding the indexed mesh. This path trades
  // per-fragment detail and moving highlights for one immutable vertex atlas.
  const colour=new Float32Array(position.length);
  for(let i=0;i<position.length/3;i++){
    const x=normal[i*3],y=normal[i*3+1],z=normal[i*3+2];
    const key=Math.max(0,-.58*x+.73*y+.36*z),rim=Math.max(0,.67*x+.43*y-.6*z);
    const light=.36+.14*y+.94*key+.42*rim;
    const coord=(v,n)=>Math.max(0,Math.min(n-1,Math.floor(v*n)));
    const at=map?4*(coord(uv[2*i],map.width)+map.width*coord(uv[2*i+1],map.height)):0;
    for(let c=0;c<3;c++){
      const base=surface.base[c]*(tint?tint[4*i+c]/65535:1)*(map?linear(map.data[at+c]/255):1);
      colour[3*i+c]=srgb(Math.min(1,light*base+.06*key**8+.04*rim**5));
    }
  }
  for(const i of elements){
    const j=i*3;
    out.push(position[j],position[j+1],position[j+2],colour[j],colour[j+1],colour[j+2]);
  }
}
export function client(canvas){
  // Acquire a transparent drawing buffer before Renderer takes this context.
  if(!canvas.getContext('webgl',{alpha:true,antialias:true}))throw Error('WebGL unavailable');
  const renderer=new Renderer(canvas),{gl}=renderer;
  gl.clearColor(0,0,0,0);gl.enable(gl.CULL_FACE);
  return {
    prepare(asset,images){
      const atlas=new MeshAtlas(),map=images[0]&&pixels(images[0]);
      const ranges=asset.parts.map(part=>{
        const m=asset.surfaces[part.material];
        return atlas.part(out=>bake(out,part,m,m.colour===0?map:null),false,m.name);
      });
      const mesh=renderer.mesh(atlas.vertices);
      const painter=new MeshPainter(renderer,mesh.buffer);
      return {
        draw(frame){
          gl.viewport(0,0,canvas.width,canvas.height);
          gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
          gl.useProgram(renderer.program);gl.uniform1f(renderer.fog,0);
          painter.bind();
          const {vp}=lens(frame),world=pose(asset,frame.clip,frame.seconds);
          for(const [i,p] of asset.parts.entries()){
            painter.camera(multiplyMatrices(vp,world[p.node]));
            painter.draw(ranges[i]);
          }
          return {vp,world};
        },
        dispose(){
          if(renderer.meshes.delete(mesh))gl.deleteBuffer(mesh.buffer);
        }
      };
    },
    dispose(){renderer.dispose();}
  };
}
