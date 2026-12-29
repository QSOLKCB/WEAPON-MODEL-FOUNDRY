// Only load the installed, checksum-verified workshop. The embedded module
// has no DOM or GPU operations before its UI boundary. No generated files,
// request content or user-supplied module locations enter this import.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

export const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
export const root=new URL('../',import.meta.url);
const html=readFileSync(new URL('index.html',root));
export const workshopSHA256=digest(html);
if(!readFileSync(new URL('SHA256SUMS',root),'utf8').split('\n').includes(workshopSHA256+'  index.html'))
  throw Error('Workshop checksum mismatch');
const source=html.toString().split('<script type="module">')[1].split('// UI')[0]+
  '\nexport {T,models,master,catalogue,catalogueTotals,originals,credits,accents,liveries,levels,'+
  'freshCoat,treatments,motifs,brushes,motionSource,readFileData,readPreset,viewRig,defaultView,'+
  'withAsset,thumbnail,packModel,coatPNG,panelPNG,exchangeLicense};';
export const app=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
