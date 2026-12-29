// Every interpolated string is a validated slug, generated path or catalogue
// constant. No scripts, external assets, remote fonts or request text.
export function sheet({items,blender,workshopSHA256}){
  const cards=items.flatMap(({id,preset,recipe,levels},i)=>levels.map(({detail,preview,models})=>{
    const [model,animated]=models;
    const parts=Object.values(preset.parts).filter(x=>x!=='None');
    const finish=[preset.finish,preset.texture?.pattern,preset.texture?.material].filter(Boolean);
    return `<article>
<div class="strip"><span>${String(i+1).padStart(2,'0')} &nbsp; / &nbsp; ${id}</span><b>${detail}</b></div>
<a class="proof" href="${preview.path}"><img src="${preview.path}" width="480" height="240" alt="${model.id} at rest"></a>
<section>
<h2>${model.id.replace('-',' ')} <span>${finish.join(' · ')}</span></h2>
<p>${parts.join(' / ')} &nbsp; · &nbsp; ${preset.wear}% wear</p>
<div class="stats"><strong>${model.triangles.toLocaleString('en-US')} <small>TRI</small></strong>
<strong>${model.materials.length} <small>ROLES</small></strong>
<strong>${(model.bytes/1024).toFixed(1)} <small>KiB</small></strong></div>
<nav><a href="${model.path}" download>Static GLB</a>${animated?'<a href="'+animated.path+'" download>Animated GLB</a>':''}<a href="${recipe.path}" download>Preset</a></nav>
</section></article>`;
  }));
  const count=items.flatMap(item=>item.levels).reduce((n,level)=>n+level.models.length,0);
  const masters=blender?.masters.map(({family,blend,glb})=>
    '<nav><b>'+family+'</b><a href="'+blend.path+'" download>Blender</a><a href="'+glb.path+'" download>Master GLB</a></nav>').join('')??'';
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' file:; style-src 'unsafe-inline'">
<title>Agent Workbench · Weapon Model Foundry</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;max-width:1560px;padding:32px 4vw;background:#0d141a;color:#eef2f2;font:16px Arial,sans-serif}
header,.strip,.stats,footer,h2,nav{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
header{border-bottom:1px solid #38505b;padding-bottom:25px}header strong{font-size:18px}
i{display:inline-block;width:27px;height:21px;margin:0 12px 0 4px;vertical-align:bottom;transform:skew(-19deg);background:repeating-linear-gradient(90deg,#ff9368 0 6px,transparent 6px 10px)}
nav{justify-content:flex-start;gap:8px}a{color:#e8eeef;font:bold 14px Arial;text-decoration:none;border:1px solid #41525c;padding:10px 13px;border-radius:6px}
a:hover,a:focus-visible{border-color:#ff956c}h1{letter-spacing:-1px;font-size:clamp(29px,3.4vw,48px);margin:30px 0 9px}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:20px;margin:26px 0}
article{background:#18232c;border:1px solid #34434e;border-radius:10px;overflow:hidden;break-inside:avoid}
.strip,footer,small,.run{font:700 12px monospace;letter-spacing:1px;text-transform:uppercase;color:#9fb2bd}
.strip{padding:14px 18px;background:#1d2a33;overflow-wrap:anywhere}.strip b,.run b{color:#ffab7f}
.proof{padding:0;border:0}img{width:100%;height:auto;display:block}section{padding:19px}
h2{font-size:23px;letter-spacing:-.5px;margin:0}h2 span{font-size:15px;letter-spacing:0;color:#98d7d2}
p{margin:8px 0;color:#b8c9d2;font-size:14px}.stats{border-block:1px solid #35454f;margin:19px 0;padding:14px 0;font:17px monospace}
section nav a:first-child{background:#ff996d;color:#22150e;border-color:transparent}footer{margin:32px 0 6px;border-top:1px solid #35454f;padding-top:20px}
aside nav{margin:8px 0}aside b{min-width:96px}footer a{border:0;padding:0;color:#98d7d2}
@media print{body{print-color-adjust:exact;padding:0}main{grid-template-columns:repeat(2,1fr)}}
</style>
<header><strong><i></i>Weapon Model Foundry</strong><nav><a href="manifest.json">Manifest</a><a href="SHA256SUMS">Checksums</a></nav></header>
<h1>Agent Workbench</h1>
<div class="run"><b>${blender?'Blender '+blender.version:'Workshop'}</b> &nbsp; / &nbsp; ${items.length} designs &nbsp; / &nbsp; ${count} GLBs &nbsp; / &nbsp; Rest pose</div>
<main>${cards.join('\n')}</main>
${masters?'<aside><h2>Source masters</h2>'+masters+'</aside>':''}
<footer>QSOL-IMC · WMF-R011 · ${workshopSHA256.slice(0,12)}<a href="LICENSE">Apache-2.0</a></footer></html>\n`;
}
