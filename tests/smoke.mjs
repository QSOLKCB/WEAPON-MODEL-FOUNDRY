// Exercise the standalone app and Three.js scene with a stub DOM and renderer.
// Does not test GPU rendering.
import fs from 'node:fs';
import {load} from './load.mjs';
import assert from 'node:assert/strict';
const html=fs.readFileSync('index.html','utf8');
const src=html.split('<script type="module">')[1].split('</script>')[0];
const els={};
function element(){
  return {clientWidth:990,clientHeight:748,style:{setProperty(){}},buttons:[],dataset:{},appendChild(b){this.buttons.push(b)},querySelectorAll(){return this.buttons},setAttribute(k,v){this[k]=v},getContext(){return {clearRect(){},drawImage(){}}},addEventListener(){},setPointerCapture(){},hasPointerCapture(){return true},remove(){},click(){this.onclick?.()}};
}
for(const m of html.matchAll(/ id="(\w+)"/g))els[m[1]]=element();
for(const k of ['stock','optic','front','modes']){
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
