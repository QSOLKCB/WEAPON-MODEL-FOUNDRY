// Native WebGL 2. One VAO per indexed primitive, shared embedded maps,
// compact metallic/roughness lighting and no scene graph dependency.
import {lens,pose} from './pose.js';

const vertex=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in vec4 colour;
uniform mat4 vp, model;
out vec3 point, n, tint;
out vec2 st;
void main(){
  vec4 p=model*vec4(position,1.);
  gl_Position=vp*p;
  point=p.xyz; n=mat3(model)*normal; st=uv; tint=colour.rgb;
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 point, n, tint;
in vec2 st;
uniform vec3 base, eye;
uniform vec2 response;
uniform bool painted, mapped;
uniform sampler2D albedo, materialMap;
out vec4 outputColour;
const float PI=3.14159265;
vec3 light(vec3 L, vec3 power, vec3 N, vec3 V, vec3 diffuse, vec3 f0, float rough){
  vec3 H=normalize(L+V);
  float nl=max(dot(N,L),0.),nv=max(dot(N,V),0.),nh=max(dot(N,H),0.);
  float a=rough*rough, a2=a*a;
  float d=nh*nh*(a2-1.)+1.;
  float D=a2/(PI*d*d);
  float G=.5/max(.00001,nl*sqrt(a2+(1.-a2)*nv*nv)+nv*sqrt(a2+(1.-a2)*nl*nl));
  vec3 F=f0+(1.-f0)*pow(1.-clamp(dot(V,H),0.,1.),5.);
  return power*nl*(diffuse/PI+F*D*G);
}
void main(){
  vec3 N=normalize(n), V=normalize(eye-point);
  vec3 pigment=base*tint;
  if(painted)pigment*=texture(albedo,st).rgb;
  vec2 mr=response;
  if(mapped)mr*=texture(materialMap,st).gb;
  vec3 diffuse=pigment*(1.-mr.y), f0=mix(vec3(.04),pigment,mr.y);
  float r=max(.05,mr.x);
  vec3 rgb=diffuse*mix(vec3(.254,.235,.246),vec3(.776,.905,1.),N.y*.5+.5)*1.75/PI;
  rgb+=light(normalize(vec3(-.58,.73,.36)),vec3(1.,.888,.716)*3.5,N,V,diffuse,f0,r);
  rgb+=light(normalize(vec3(.67,.43,-.6)),vec3(.386,.723,1.)*2.4,N,V,diffuse,f0,r);
  outputColour=vec4(mix(rgb*12.92,1.055*pow(rgb,vec3(1./2.4))-.055,greaterThan(rgb,vec3(.0031308))),1.);
}`;

function pipeline(gl){
  const program=gl.createProgram();
  try{
    for(const [kind,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,text);gl.compileShader(shader);
      gl.attachShader(program,shader);gl.deleteShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    return program;
  }catch(e){gl.deleteProgram(program);throw e;}
}
export function client(canvas){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if(!gl)throw Error('WebGL 2 unavailable');
  const program=pipeline(gl);
  const u={};
  for(const name of ['vp','model','base','eye','response','painted','mapped','albedo','materialMap'])
    u[name]=gl.getUniformLocation(program,name);
  gl.useProgram(program);gl.uniform1i(u.albedo,0);gl.uniform1i(u.materialMap,1);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
  gl.vertexAttrib4f(3,1,1,1,1);
  return {
    prepare(asset,images){
      const buffers=[],arrays=[],maps=[];
      function dispose(){
        arrays.forEach(a=>gl.deleteVertexArray(a));
        buffers.forEach(b=>gl.deleteBuffer(b));
        maps.forEach(t=>gl.deleteTexture(t));
      }
      function buffer(target,data){
        const b=gl.createBuffer();
        buffers.push(b);gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);
      }
      function attribute(loc,data,width){
        if(!data)return;
        buffer(gl.ARRAY_BUFFER,data);
        gl.enableVertexAttribArray(loc);
        const tint=loc===3;
        gl.vertexAttribPointer(loc,width,tint?gl.UNSIGNED_SHORT:gl.FLOAT,tint,0,0);
      }
      try{
        for(const [i,image] of images.entries()){
          const map=gl.createTexture();
          maps.push(map);gl.bindTexture(gl.TEXTURE_2D,map);
          gl.texImage2D(gl.TEXTURE_2D,0,i?gl.RGBA8:gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,image);
          for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
            gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
          gl.generateMipmap(gl.TEXTURE_2D);
        }
        for(const p of asset.parts){
          const vao=gl.createVertexArray();arrays.push(vao);gl.bindVertexArray(vao);
          attribute(0,p.position,3);attribute(1,p.normal,3);attribute(2,p.uv,2);attribute(3,p.tint,4);
          buffer(gl.ELEMENT_ARRAY_BUFFER,p.elements);
        }
        gl.bindVertexArray(null);
        if(gl.getError()!==gl.NO_ERROR)throw Error('GLB upload failed');
      }catch(e){dispose();throw e;}
      return {
        draw(frame){
          const {vp,position}=lens(frame),world=pose(asset,frame.clip,frame.seconds);
          gl.viewport(0,0,canvas.width,canvas.height);
          gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
          gl.uniformMatrix4fv(u.vp,false,vp);gl.uniform3fv(u.eye,position);
          for(const i of [0,1]){
            gl.activeTexture(gl.TEXTURE0+i);
            gl.bindTexture(gl.TEXTURE_2D,maps[i]??null);
          }
          for(const [i,p] of asset.parts.entries()){
            const m=asset.surfaces[p.material];
            gl.bindVertexArray(arrays[i]);
            gl.uniformMatrix4fv(u.model,false,world[p.node]);
            gl.uniform3f(u.base,...m.base.slice(0,3));gl.uniform2f(u.response,m.rough,m.metal);
            gl.uniform1i(u.painted,m.colour!==undefined);gl.uniform1i(u.mapped,m.packed!==undefined);
            const type=[null,gl.UNSIGNED_BYTE,gl.UNSIGNED_SHORT,null,gl.UNSIGNED_INT][p.elements.BYTES_PER_ELEMENT];
            gl.drawElements(gl.TRIANGLES,p.elements.length,type,0);
          }
          gl.bindVertexArray(null);
          return {vp,world};
        },
        dispose
      };
    },
    dispose(){gl.useProgram(null);gl.deleteProgram(program);}
  };
}
