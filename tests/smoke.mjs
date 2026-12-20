// Exercise the standalone app and Three.js scene with a stub DOM and renderer.
// Does not test GPU rendering.
import fs from 'node:fs';
import {load} from './load.mjs';
import assert from 'node:assert/strict';
const html=fs.readFileSync('index.html','utf8');
const src=html.split('<script type="module">')[1].split('</script>')[0];
const els={};
function element(){
  return {clientWidth:990,clientHeight:748,style:{setProperty(){}},buttons:[],replaceChildren(){this.buttons=[]},dataset:{},appendChild(b){this.buttons.push(b)},querySelectorAll(){return this.buttons},setAttribute(k,v){this[k]=v},getContext(){return {clearRect(){},drawImage(){}}},addEventListener(){},setPointerCapture(){},hasPointerCapture(){return true},remove(){},click(){this.onclick?.()}};
}
for(const m of html.matchAll(/ id="(\w+)"/g))els[m[1]]=element();
for(const k of ['families','modes']){
  for(const m of html.split('id="'+k+'"')[1].split(k==='modes'?'</nav>':'</div>')[0].matchAll(/data-id="(\w+)"/g)){
    const e=element();e.dataset.id=m[1];els[k].buttons.push(e);
  }
}
let next,rendered=0;
globalThis.window={addEventListener(){}};
globalThis.devicePixelRatio=1;
globalThis.document={getElementById:k=>els[k],createElement:element};
globalThis.requestAnimationFrame=f=>{next=f;return 1};
globalThis.fakeGL={shadowMap:{},setSize(){},render(scene,c){scene.updateMatrixWorld();assert(c.isCamera);rendered++}};
const s=src.replace(/new T.WebGLRenderer\(\{.*?\}\)/,'globalThis.fakeGL');
await load(s);
next(120);
for(const k of ['stock','optic','front','swatches','modes'])for(const b of els[k].buttons){b.click();next(140);assert.equal(b['aria-pressed'],true);}
els.stage.onpointerdown({clientX:0,clientY:1});els.stage.onpointermove({clientX:55,clientY:125});next(170);
els.swap.click();els.eco.click();next(200);assert.equal(els.stage.width,644);
els.reset.click();next(240);assert.equal(els.stage.width,990);
assert(els.stats.textContent.includes('21,624'));assert(rendered>=30);
console.log('UI logic passed with stub DOM and renderer',rendered);
for(let i=0;i<3;i++){
  els.families.buttons[1].click();next(250);
  assert.equal(els.variant.textContent,'Halo  /  Sweep');
  assert.equal(els.finish.textContent,'Porcelain');
  assert.equal(els.stockRow.hidden,true);
  assert.equal(els.stock.buttons.length,0);
  assert.equal(els.swatches.buttons.length,5);
  els.optic.buttons[0].click();els.front.buttons[0].click();
  els.swatches.buttons[4].click();next(260);
  assert.equal(els.variant.textContent,'Low  /  Stub');
  assert.equal(els.finish.textContent,'Oxide');
  els.reset.click();next(270);
  assert.equal(els.family.textContent,'TERN');
  assert.equal(els.finish.textContent,'Porcelain');
  assert(els.stats.textContent.includes('4,900 triangles · 5 meshes'));
  els.families.buttons[2].click();next(271);
  assert.equal(els.variant.textContent,'Arch  /  Loop');
  assert.equal(els.profileLabel.textContent,'Rear brace');
  assert.equal(els.stockRow.hidden,true);
  els.optic.buttons[0].click();els.front.buttons[1].click();next(272);
  assert.equal(els.variant.textContent,'Blade  /  Fin');
  assert(els.stats.textContent.includes('4,436 triangles · 5 meshes'));
  els.reset.click();next(275);
  assert.equal(els.family.textContent,'SWIFT');
  assert(els.stats.textContent.includes('4,472 triangles · 5 meshes'));
  els.families.buttons[3].click();next(276);
  assert.equal(els.variant.textContent,'Beacon  /  Sled');
  assert.equal(els.profileLabel.textContent,'Rear brace');
  assert.equal(els.stockRow.hidden,true);
  els.optic.buttons[0].click();els.front.buttons[1].click();els.swatches.buttons[1].click();next(277);
  assert.equal(els.variant.textContent,'Fork  /  Shield');
  assert(els.stats.textContent.includes('4,500 triangles · 5 meshes'));
  els.reset.click();next(278);
  assert.equal(els.family.textContent,'HERON');
  assert.equal(els.finish.textContent,'Porcelain');
  assert.equal(els.variant.textContent,'Beacon  /  Sled');
  assert(els.stats.textContent.includes('4,600 triangles · 5 meshes'));
  els.families.buttons[4].click();next(279);
  assert.equal(els.variant.textContent,'Crown  /  Arc');
  assert.equal(els.profileLabel.textContent,'Rear brace');
  assert.equal(els.stockRow.hidden,true);
  els.optic.buttons[0].click();els.front.buttons[1].click();els.swatches.buttons[1].click();next(280);
  assert.equal(els.variant.textContent,'Notch  /  Mantle');
  assert(els.stats.textContent.includes('3,100 triangles · 5 meshes'));
  els.reset.click();next(281);
  assert.equal(els.family.textContent,'OSPREY');
  assert.equal(els.variant.textContent,'Crown  /  Arc');
  assert.equal(els.finish.textContent,'Porcelain');
  assert(els.stats.textContent.includes('3,256 triangles · 5 meshes'));
  els.families.buttons[5].click();next(282);
  assert.equal(els.variant.textContent,'Lantern  /  Bail');
  assert.equal(els.stockRow.hidden,true);
  els.optic.buttons[0].click();els.front.buttons[1].click();els.swatches.buttons[1].click();next(283);
  assert.equal(els.variant.textContent,'Reed  /  Float');
  assert(els.stats.textContent.includes('3,548 triangles · 5 meshes'));
  els.reset.click();next(284);
  assert.equal(els.family.textContent,'PUFFIN');
  assert.equal(els.variant.textContent,'Lantern  /  Bail');
  assert.equal(els.finish.textContent,'Porcelain');
  assert(els.stats.textContent.includes('3,884 triangles · 5 meshes'));
  els.families.buttons[6].click();next(285);
  assert.equal(els.variant.textContent,'Vault  /  Stirrup');
  assert.equal(els.stockRow.hidden,true);
  els.optic.buttons[0].click();els.front.buttons[1].click();els.swatches.buttons[1].click();next(286);
  assert.equal(els.variant.textContent,'Skim  /  Pod');
  assert(els.stats.textContent.includes('3,400 triangles · 5 meshes'));
  els.reset.click();next(287);
  assert.equal(els.family.textContent,'KINGFISHER');
  assert.equal(els.variant.textContent,'Vault  /  Stirrup');
  assert.equal(els.finish.textContent,'Porcelain');
  assert(els.stats.textContent.includes('3,728 triangles · 5 meshes'));
  els.families.buttons[0].click();next(288);
  assert.equal(els.profileLabel.textContent,'Front profile');
  assert.equal(els.stockRow.hidden,false);
  assert.equal(els.variant.textContent,'Field  /  Reflex  /  Short');
  assert.equal(els.finish.textContent,'Dune');
  assert.equal(els.swatches.buttons.length,5);
}
console.log('Repeated family swaps, variants and resets passed');
