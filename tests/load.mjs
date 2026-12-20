// Exercise the embedded runtime in Bun or Node, including its exact Three.js bytes.
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
export async function load(source){
  fs.mkdirSync('build',{recursive:true});
  const module=source.replace(/'data:text\/javascript;base64,([^']+)'/,(_,encoded)=>{
    const three=Buffer.from(encoded,'base64');
    if(!three.equals(fs.readFileSync('vendor/three.module.min.js')))throw Error('Three.js mismatch');
    fs.writeFileSync('build/three.mjs',three);
    return "'./three.mjs'";
  });
  const path='build/'+(source.includes('globalThis.fakeGL')?'smoke':'scene')+'.mjs';
  fs.writeFileSync(path,module);
  return import(pathToFileURL(path).href);
}
