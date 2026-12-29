// Only load the installed, checksum-verified workshop. The embedded module
// has no DOM or GPU operations before its UI boundary. No request content
// or user-supplied module locations enter this import.
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';

export const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const root=new URL('../',import.meta.url);
const html=readFileSync(new URL('index.html',root));
export const workshopSHA256=digest(html);
if(!readFileSync(new URL('SHA256SUMS',root),'utf8').split('\n').includes(workshopSHA256+'  index.html'))
  throw Error('Workshop checksum mismatch');
const source=html.toString().split('<script type="module">')[1].split('// UI')[0]+
  '\nexport {T,models,master,catalogue,catalogueTotals,originals,credits,accents,liveries,levels,'+
  'freshCoat,treatments,motifs,brushes,motionSource,readFileData,readPreset,viewRig,defaultView,'+
  'withAsset,thumbnail,packModel,coatPNG,panelPNG,exchangeLicense};';
// Bun 1.3 cannot resolve multi-megabyte data URLs. Keep the modules
// private per process so parallel jobs never share a writable cache.
async function load(){
  const folder=mkdtempSync(join(tmpdir(),'wmf-engine-'));
  try{
    const code=source.replace(/'data:text\/javascript;base64,([^']+)'/,(_,bytes)=>{
      writeFileSync(join(folder,'three.mjs'),Buffer.from(bytes,'base64'));
      return "'./three.mjs'";
    });
    const file=join(folder,'engine.mjs');
    writeFileSync(file,code);
    return await import(pathToFileURL(file).href);
  }finally{rmSync(folder,{recursive:true,force:true});}
}
export const app=await load();
