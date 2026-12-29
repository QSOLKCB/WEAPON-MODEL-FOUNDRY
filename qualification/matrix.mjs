// Exercise the entire configured export surface, including optional badges
// and both animation states. Keep the small summary and the replayable hashes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {run} from '../workbench/sdk.mjs';

const request=(command,fields={})=>run(JSON.stringify({format:'wmf-workbench/1',command,...fields})).result;
const {catalogue,workshopSHA256}=request('catalogue');
const {levels,liveries}=catalogue;
const rows=[],geometry=new Map(),maps=new Map();
const counts={classic:0,patterned:0,badged:0,animated:0};
const maxima=Object.fromEntries(levels.map(level=>[level,{triangles:0,primitives:0,vertices:0,bytes:0}]));
for(const {family,parts,finishes,preset} of catalogue.families){
  const variants=Object.entries(parts).reduce((list,[slot,ids])=>
    list.flatMap(p=>ids.map(id=>({...p,[slot]:id}))),[{}]);
  for(const selected of variants){
    const items=[...finishes,...liveries].map((finish,i)=>({
      id:'finish-'+i,family,parts:selected,finish,levels,animated:family==='Tern'
    }));
    for(const entry of request('batch',{items}).items){
      const {finish,parts}=entry.preset;
      assert.deepEqual(parts,{...preset.parts,...selected});
      const patterned=liveries.includes(finish);
      const category=parts.badge&&parts.badge!=='None'?'badged':patterned?'patterned':'classic';
      const shape=[family,...Object.values(parts)].join('-');
      let previous=Infinity;
      for(const {detail,models} of entry.levels){
        assert.equal(models.length,family==='Tern'?2:1);
        assert(models[0].triangles<previous);
        previous=models[0].triangles;
        for(const [index,m] of models.entries()){
          assert.equal(m.clips.length,index?4:0);
          assert.equal(m.images.length,patterned?1:0);
          if(patterned){
            if(!maps.has(finish))maps.set(finish,m.images[0].sha256);
            assert.equal(m.images[0].sha256,maps.get(finish));
          }
          const key=shape+'-'+detail;
          if(!geometry.has(key))geometry.set(key,m.geometrySHA256);
          assert.equal(m.geometrySHA256,geometry.get(key),'Shape drift at '+key+' '+finish);
          counts[index?'animated':category]++;
          for(const metric of Object.keys(maxima[detail]))
            maxima[detail][metric]=Math.max(maxima[detail][metric],m[metric]);
          rows.push([shape,finish,detail,index?'animated':'static',m.bytes,m.triangles,m.sha256,m.geometrySHA256]);
        }
      }
    }
  }
  console.log(family,rows.length,'configured GLBs checked so far');
}
assert.deepEqual(counts,{classic:600,patterned:1200,badged:720,animated:180});
assert.equal(new Set(rows.map(row=>row.slice(0,4).join('/'))).size,2700);
assert.equal(geometry.size,168);
assert.equal(new Set(maps.values()).size,10);
const results=JSON.stringify({columns:['parts','finish','level','variant','bytes','triangles','sha256','geometrySHA256'],rows})+'\n';
const summary={format:'wmf-matrix/1',workshopSHA256,counts,maxima,exports:rows.length,
  matrixSHA256:createHash('sha256').update(results).digest('hex')};
const out='build/qualification/';
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(out+'exports.json',results);
fs.writeFileSync(out+'matrix.json',JSON.stringify(summary,null,2)+'\n');
console.log(summary);
