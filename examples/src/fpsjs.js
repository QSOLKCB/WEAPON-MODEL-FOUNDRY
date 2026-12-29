// Use the Proving Ground's immutable XYZ/RGB atlas, MeshPainter and shader
// hook. A parallel normal/UV stream preserves paint between sparse vertices.
import {MeshAtlas,MeshPainter} from '../vendor/fpsjs/modules/proving-ground/mesh.js';
import {link} from '../vendor/fpsjs/modules/materials/program.js';
import {Renderer} from '../vendor/fpsjs/vendor/vanillajs/modules/render-webgl/index.js';
import {multiplyMatrices} from '../vendor/fpsjs/vendor/vanillajs/modules/math/index.js';
import {lens,pose} from './pose.js';

const vertex=`
attribute vec3 position,color,normal;
attribute vec2 uv;
uniform mat4 vp,model;
uniform vec3 eye;
varying vec3 tint,n,v;
varying vec2 st;
void main(){
  gl_Position=vp*vec4(position,1.);
  n=mat3(model)*normal;
  v=eye-(model*vec4(position,1.)).xyz;
  tint=color;st=uv;
}`;
const fragment=`
precision highp float;
varying vec3 tint,n,v;
varying vec2 st;
uniform vec2 factors;
uniform bool painted,mapped;
uniform sampler2D albedo,response;
vec3 light(vec3 L,vec3 power,vec3 N,vec3 V,vec3 pigment,vec2 mr){
  float nl=max(dot(N,L),0.);
  float gloss=mix(120.,4.,mr.x*mr.x);
  float spec=pow(max(0.,dot(normalize(V+L),N)),gloss)*(gloss+2.)*.125;
  vec3 shine=mix(vec3(.04),pigment,mr.y);
  return power*nl*(pigment*(1.-mr.y)+shine*spec);
}
void main(){
  vec3 N=normalize(n),V=normalize(v),pigment=tint;
  if(painted){
    vec3 c=texture2D(albedo,st).rgb;
    pigment*=mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));
  }
  vec2 mr=factors;
  if(mapped)mr*=texture2D(response,st).gb;
  vec3 rgb=pigment*(1.-mr.y)*(.34+.15*N.y);
  rgb+=light(normalize(vec3(-.58,.73,.36)),vec3(1.12,1.,.8),N,V,pigment,mr);
  rgb+=light(normalize(vec3(.67,.43,-.6)),vec3(.29,.55,.76),N,V,pigment,mr);
  gl_FragColor=vec4(mix(rgb*12.92,1.055*pow(rgb,vec3(1./2.4))-.055,step(.0031308,rgb)),1.);
}`;

export function client(canvas){
  // Acquire a transparent drawing buffer before Renderer takes this context.
  if(!canvas.getContext('webgl',{alpha:true,antialias:true}))throw Error('WebGL unavailable');
  const renderer=new Renderer(canvas),{gl}=renderer;
  gl.clearColor(0,0,0,0);gl.enable(gl.CULL_FACE);
  const program=link(renderer,vertex,fragment),u={};
  for(const name of ['vp','model','eye','albedo','response','painted','mapped','factors'])
    u[name]=gl.getUniformLocation(program,name);
  const n=gl.getAttribLocation(program,'normal'),uv=gl.getAttribLocation(program,'uv');
  gl.useProgram(program);gl.uniform1i(u.albedo,0);gl.uniform1i(u.response,1);
  return {
    prepare(asset,images){
      const atlas=new MeshAtlas(),surface=new Float32Array(asset.triangles*3*5);
      const ranges=asset.parts.map(part=>{
        const m=asset.surfaces[part.material];
        return atlas.part(out=>{
          for(const i of part.elements){
            const j=i*3,k=out.length/6*5;
            out.push(part.position[j],part.position[j+1],part.position[j+2]);
            for(let c=0;c<3;c++){
              out.push(m.base[c]*(part.tint?part.tint[4*i+c]/65535:1));
              surface[k+c]=part.normal[j+c];
            }
            if(part.uv){surface[k+3]=part.uv[2*i];surface[k+4]=part.uv[2*i+1];}
          }
        },false,m.name);
      });
      const mesh=renderer.mesh(atlas.vertices);
      const painter=new MeshPainter(renderer,mesh.buffer);
      const buffer=gl.createBuffer(),maps=[];
      function dispose(){
        if(renderer.meshes.delete(mesh))gl.deleteBuffer(mesh.buffer);
        gl.deleteBuffer(buffer);
        maps.forEach(map=>gl.deleteTexture(map));
      }
      try{
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        gl.bufferData(gl.ARRAY_BUFFER,surface,gl.STATIC_DRAW);
        for(const image of images){
          const map=gl.createTexture();maps.push(map);
          gl.bindTexture(gl.TEXTURE_2D,map);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
          for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
            gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
          gl.generateMipmap(gl.TEXTURE_2D);
        }
        if(gl.getError()!==gl.NO_ERROR)throw Error('FPSJS upload failed');
      }catch(e){dispose();throw e;}
      return {
        draw(frame){
          gl.viewport(0,0,canvas.width,canvas.height);
          gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
          gl.useProgram(program);
          painter.bind(u.vp);
          gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
          gl.enableVertexAttribArray(n);gl.vertexAttribPointer(n,3,gl.FLOAT,false,20,0);
          gl.enableVertexAttribArray(uv);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,20,12);
          for(const i of [0,1]){
            gl.activeTexture(gl.TEXTURE0+i);
            gl.bindTexture(gl.TEXTURE_2D,maps[i]??null);
          }
          const {vp,position}=lens(frame),world=pose(asset,frame.clip,frame.seconds);
          gl.uniform3fv(u.eye,position);
          for(const [i,p] of asset.parts.entries()){
            const m=asset.surfaces[p.material];
            gl.uniform1i(u.painted,m.colour!==undefined);gl.uniform1i(u.mapped,m.packed!==undefined);
            gl.uniform2f(u.factors,m.rough,m.metal);gl.uniformMatrix4fv(u.model,false,world[p.node]);
            painter.camera(multiplyMatrices(vp,world[p.node]));
            painter.draw(ranges[i]);
          }
          return {vp,world};
        },
        dispose
      };
    },
    dispose(){gl.useProgram(null);gl.deleteProgram(program);renderer.dispose();}
  };
}
