// Quay 07 · original procedural backdrop, painted once per size and lens.
// The illustration uses a 720-unit sketch plane and a central vanishing point.
// Changing the world lens scales about that point, independently of the prop.
function drawBackplate(c,scene,fov,aspect){
  const {width:w,height:h}=c.canvas;
  const scale=Math.tan(34*Math.PI/180)/Math.tan(fov*Math.PI/360);
  c.translate(w/2,h/2);c.scale(w/720/aspect*scale,h/720*scale);
  function box(x,y,w,h,colour){c.fillStyle=colour;c.fillRect(x,y,w,h);}
  function stroke(colour,size,...p){
    c.beginPath();c.lineWidth=size;c.strokeStyle=colour;
    for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.stroke();
  }
  function shape(colour,...p){
    c.beginPath();c.fillStyle=colour;
    for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.closePath();c.fill();
  }
  function gradient(a,b,...colours){
    const g=c.createLinearGradient(0,a,0,b);
    colours.forEach((v,i)=>g.addColorStop(i/(colours.length-1),v));
    return g;
  }
  if(scene==='Grid'){
    box(-1800,-600,3600,1200,'#19282f');
    for(let i=-32;i<=32;i++){
      const color=i%4?'#2a4149':'#50717c';
      box(60*i,-600,1,1200,color);box(-1800,60*i,3600,1,color);
    }
    for(let r=1;r<=5;r++){
      c.beginPath();c.arc(0,0,60*r,0,2*Math.PI);c.strokeStyle='#92b8bc87';c.stroke();
    }
    box(-1800,0,3600,1,'#e19668');box(0,-600,1,1200,'#e19668');
    return;
  }
  let seed=711;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function halo(x,y,r,colour){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,colour);g.addColorStop(1,colour.slice(0,7)+'00');
    box(x-r,y-r,r*2,r*2,g);
  }
  box(-1800,-600,3600,640,gradient(-500,0,'#17334c','#4a7d98','#96b9bd','#f4be8b','#ffdfac'));
  for(let i=0;i<150;i++){
    const x=rand()*3000-1500,y=-rand()*420,r=16+rand()*155;
    shape('#fff2c31c',x,y,x+r*.32,y-r*.024,x+r*.5,y-r*.018,x+r*.6,y-r*.05,x+r,y);
  }
  halo(116,-97,230,'#ffbe78ed');
  c.beginPath();c.arc(116,-97,37,0,Math.PI*2);c.fillStyle='#fff9d4';c.fill();
  for(let i=0;i<4;i++){
    const y=i*16-44;
    for(let x=-1600;x<1600;x+=75){
      const top=y-rand()*36;
      shape(['#af9e91','#a1968e','#838b8b','#617580'][i],
        x-110,30,x-52,top+18,x,top,x+47,top+14,x+110,30);
    }
  }
  function crane(x,y,k,colour){
    c.save();c.translate(x,y);c.scale(k,k);
    for(const i of [-1,1]){
      stroke(colour,10,i*36,0,i*15,-110,i*9,-157);
      stroke(colour,3,i*20,-82,-i*12,-141);
    }
    box(-23,-155,46,13,colour);box(-14,-181,26,30,colour);
    stroke(colour,4,-5,-170,1,-235,9,-173);
    for(const u of [-67,75,161])stroke(colour,1.7,0,-232,u,-164);
    box(-75,-175,242,5,colour);box(-75,-164,242,4,colour);
    box(-72,-164,33,19,colour);
    for(let i=-71;i<161;i+=12)stroke(colour,2,i,-174,i+6,-163,i+12,-174);
    for(const u of [126,131])box(u,-161,1,76,colour);
    box(124,-85,10,6,colour);box(-1,-238,4,4,'#ff8054');
    c.restore();
  }
  crane(225,10,.55,'#9c8e80');
  crane(-168,10,.63,'#797d7e');
  for(let i=0;i<140;i++){
    const x=rand()*1400-700,r=rand()*30+5;
    box(x,9-r,rand()*32+4,r,'#627783');
    if(i%4===0)box(x,7-r-17,2,20,'#627783');
  }
  box(-1800,8,3600,77,gradient(8,85,'#c1bc9d','#537985','#335260'));
  for(let i=0;i<260;i++)box(rand()*1000-500,9+rand()*66,rand()*36,1,rand()>.7?'#ffdfad80':'#1c50643b');
  halo(118,-30,174,'#ffd49894');
  crane(-315,26,1.21,'#3a4b54');
  // Deck joints, lane paint and service covers converge on the same horizon.
  box(-1800,59,3600,600,gradient(59,490,'#77828a','#415564','#1b2e3a'));
  for(let i=-24;i<=24;i++)stroke('#1c334380',1.6,i*32,59,i*322,595);
  for(let i=1;i<=14;i++){
    const z=55+i*i*3;
    box(-1800,z,3600,1+i*.16,'#17293666');box(-1800,z+2,3600,1,'#b4c4c240');
  }
  for(let i=0;i<600;i++)box(rand()*2400-1200,rand()*480+64,rand()*30,.75,'#e3deb921');
  function lamp(x,y){
    box(x-11,y-2,22,4,'#fff4c9');halo(x,y,28,'#ffba5966');
  }
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape('#e3a269',102,59,108,59,1080,590,1020,590);
    for(let i=0;i<9;i++){
      const y=70+i*i*7;
      shape('#cbd2bb',y*1.35,y,y*1.46,y,(y+7)*1.46,y+7,(y+7)*1.35,y+7);
    }
    box(24,52,410,9,'#233843');
    for(let i=0;i<13;i++)box(25+i*34,26,3,30,'#2d434d');
    for(const y of [26,38])box(24,y,410,2.4,'#384d54');
    // Stacked cargo and recessed ribs.
    for(const [x,y,d,l] of [[155,16,110,48],[219,-26,110,42],[285,3,138,77],[340,-58,126,61]]){
      const fill=side<0?'#994f35':'#32566a';
      box(x,y,d,l,fill);box(x,y,d,3,'#f3b67b');box(x,y+l-3,d,3,'#182934');
      for(let i=x+5;i<x+d-3;i+=8){box(i,y+4,3,l-9,'#101d2a55');box(i+3,y+4,1,l-9,'#ffecd62d');}
      box(x+5,y+8,16,6,'#e3d9b5');box(x+5,y+16,10,2,'#e3d9b5');
    }
    const x=side===1?364:430;
    // A warehouse façade in the foreground, with a receding service wall.
    shape('#182d3b',x,-165,x+135,-265,1800,-265,1800,420,x,96);
    shape('#263f4f',x,-132,x+135,-216,x+135,135,x,96);
    shape('#d97945',x,-155,x+136,-246,x+136,-223,x,-139);
    box(x+135,-245,1450,22,'#a64f32');
    for(let i=0;i<11;i++){
      const a=x+i*12;
      box(a,-125-i*7,3,220+i*10,'#172b39');
      box(a+3,-125-i*7,1,220+i*10,'#536673');
    }
    for(let i=0;i<40;i++)box(x+150+i*42,-204,3,338,'#32485a');
    box(x+139,-88,1450,16,'#304958');
    box(x+139,-59,1450,118,'#101f2a');
    for(let i=0;i<13;i++)lamp(x+188+i*95,-71);
    box(x+8,-97,63,94,'#19313e');
    box(x+8,-97,63,6,'#ea7845');
    if(side===1){
      c.font='bold 42px monospace';c.fillStyle='#e2ddc9';c.fillText('07',x+14,-42);
      box(x+15,-30,43,3,'#e2ddc9');
    }else for(let i=0;i<3;i++)box(x+14+i*17,-77,10,53,'#f78a4e');
    stroke('#2c3e46',4,x-31,63,x-31,-109,x-47,-124,x-63,-124);
    lamp(x-56,-123);
    for(let i=0;i<4;i++){
      const a=245+i*84,y=83+i*23;
      box(a,y-39,14,45,'#182b36');box(a,y-34,14,9,'#ef9a57');box(a,y-21,14,4,'#ef9a57');
    }
    c.restore();
  }
  // Overhead utility lines and position beacons.
  for(const sag of [8,33]){
    c.beginPath();c.moveTo(-600,-353);c.quadraticCurveTo(-85,-60+sag,515,-282);
    c.lineWidth=2;c.strokeStyle='#283746c9';c.stroke();
  }
  for(const x of [-32,32]){box(x,23,5,37,'#223442');box(x,21,5,6,'#ffd27a');halo(x,23,14,'#ff9b4b99');}
  const shade=c.createRadialGradient(0,-30,140,0,0,810);
  shade.addColorStop(0,'#08142400');shade.addColorStop(1,'#0814249e');
  box(-1800,-600,3600,1200,shade);
}
