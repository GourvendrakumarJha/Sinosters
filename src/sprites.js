// SINOSTERS procedural 16-bit sprites. Monsters are drawn on a 24×24 pixel grid,
// one canvas per species, then scaled with image-rendering: pixelated.
function shade(hex,amt){
  const n=parseInt(hex.slice(1),16); let r=(n>>16)&255,g=(n>>8)&255,b=n&255;
  r=Math.max(0,Math.min(255,r+amt)); g=Math.max(0,Math.min(255,g+amt)); b=Math.max(0,Math.min(255,b+amt));
  return '#'+((r<<16)|(g<<8)|b).toString(16).padStart(6,'0');
}
export function hashStr(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619);} return (h>>>0); }
function ctxGrid(w=24,h=24){ const c=document.createElement('canvas'); c.width=w;c.height=h; return [c,c.getContext('2d')]; }
function ellipse(g,cx,cy,rx,ry,col){ g.fillStyle=col; for(let y=Math.floor(cy-ry);y<=Math.ceil(cy+ry);y++){ const dy=(y-cy)/ry; if(Math.abs(dy)>1)continue; const dx=rx*Math.sqrt(1-dy*dy); g.fillRect(Math.floor(cx-dx),y,Math.ceil(dx*2),1);} }
function rect(g,x,y,w,h,col){ g.fillStyle=col; g.fillRect(x,y,w,h); }
function px(g,x,y,col){ rect(g,x,y,1,1,col); }
function line(g,x0,y0,x1,y1,col){ const steps=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1); for(let i=0;i<=steps;i++) px(g,Math.round(x0+(x1-x0)*i/steps),Math.round(y0+(y1-y0)*i/steps),col); }
function eyePair(g,cx,cy,dx=3,evil=false){ for(const s of [-1,1]){ rect(g,cx+s*dx-1,cy,2,3,'#20202e'); px(g,cx+s*dx-1,cy,'#ffffff'); if(evil) px(g,cx+s*dx,cy+2,'#ffdf6b'); } }
function markings(g,seed,col){ const rnd=((s)=>()=>{ s=Math.imul(s^s>>>15,2246822519); s=Math.imul(s^s>>>13,3266489917); return ((s^=s>>>16)>>>0)/4294967296; })(seed||7);
  for(let i=0;i<3;i++){ const x=4+Math.floor(rnd()*16),y=3+Math.floor(rnd()*8); px(g,x,y,col); px(g,x+1,y,col);} }
function features(g,spec,P){
  const [body,light,accent,dark]=P; const f=spec.feat||'';
  const topDark=shade(dark,-10);
  if(f==='horns'||spec.fam==='imp'){ for(const s of [-1,1]){ line(g,12+s*5,4,12+s*7,1,accent); px(g,12+s*7,0,light);} }
  if(f==='ears'||spec.fam==='mouse'){ for(const s of [-1,1]){ ellipse(g,12+s*6,3,3,3,body); ellipse(g,12+s*6,3,2,2,accent);} }
  if(f==='mane'){ for(let i=0;i<9;i++){ const a=(i/8)*Math.PI*2; const x=12+Math.cos(a)*7,y=9+Math.sin(a)*6; px(g,Math.round(x),Math.round(y),accent); px(g,Math.round(x),Math.round(y)+1,i%2?body:accent);} }
  if(f==='plume'){ for(let i=-2;i<=2;i++){ line(g,12,3,12+i*2,0,i%2?accent:light);} px(g,12,0,'#ff7fa5'); }
  if(f==='flame'){ for(const s of [-1,0,1]){ px(g,12+s*2,1,'#ff9f43'); px(g,12+s*2,0,s?'#ffd23e':'#ff6432'); px(g,12+s*3,2,'#ffd23e'); } }
  if(f==='sprout'){ line(g,12,3,12,1,'#7ac74f'); px(g,11,1,'#7ac74f'); px(g,12,1,'#7ac74f'); ellipse(g,10,1,2,1,'#9be15d'); ellipse(g,14,1,2,1,'#9be15d'); px(g,12,0,'#f7a8d8'); }
  if(f==='flower'){ for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; ellipse(g,Math.round(12+Math.cos(a)*6),Math.round(4+Math.sin(a)*2),1,1,'#f7a8d8'); } px(g,12,4,'#ffd23e'); }
  if(f==='mirror'){ px(g,11,2,'#d8faff'); px(g,12,2,'#7fe0d4'); px(g,13,2,'#d8faff'); px(g,12,1,'#ffffff'); }
  if(f==='coins'){ px(g,10,2,'#ffd23e'); px(g,13,1,'#ffd23e'); px(g,15,3,'#ffe066'); }
  if(f==='shiny'){ px(g,12,1,'#ffffff'); px(g,11,2,'#ffd23e'); px(g,13,2,'#ffd23e'); }
  if(f==='tusk'){ px(g,8,13,'#fff4dc'); px(g,15,13,'#fff4dc'); px(g,8,14,'#fff4dc'); px(g,15,14,'#fff4dc'); }
  if(f==='tuft'){ line(g,11,4,10,1,accent); line(g,13,4,14,1,accent); }
  if(f==='leafwing'){ ellipse(g,4,7,3,2,accent); ellipse(g,20,7,3,2,accent); }
  if(f==='bubbles'){ px(g,7,2,'#d8f4ff'); px(g,16,1,'#d8f4ff'); px(g,18,4,'#bfeaff'); }
  if(f==='rock'){ px(g,9,2,shade(body,25)); px(g,14,1,shade(body,20)); }
}
export function drawMonsterOn(g,spec,opts={}){
  const P=spec.pal||['#999999','#dddddd','#ffcc00','#333333'];
  const [body,light,accent,dark]=P; const fam=spec.fam||'cub'; const seed=hashStr(spec.n||'x');
  const bd=shade(body,-28), bl=shade(body,22);
  g.clearRect(0,0,24,24);
  if(fam==='serpent'){
    ellipse(g,12,20,6,3,bd); ellipse(g,12,17,5,4,body); ellipse(g,12,13,4,5,body); ellipse(g,12,9,4,5,bl);
    ellipse(g,12,5,5,4,body); ellipse(g,12,7,3,2,light); ellipse(g,12,4,3,2,bl);
    eyePair(g,12,4,2); px(g,12,7,dark); px(g,12,8,accent); line(g,10,10,14,10,accent); line(g,14,14,10,14,accent);
    features(g,spec,P); if(spec.feat==='flame'){ line(g,12,2,14,0,'#ffd23e'); }
    return;
  }
  if(fam==='bird'){
    ellipse(g,4,10,3,5,accent); ellipse(g,20,10,3,5,accent); ellipse(g,5,12,2,3,bl); ellipse(g,19,12,2,3,bl);
    ellipse(g,12,15,6,6,body); ellipse(g,12,17,4,4,light); ellipse(g,12,8,5,5,body); ellipse(g,12,6,3,2,bl);
    eyePair(g,12,7,2); // beak
    rect(g,11,10,2,1,accent); rect(g,11,11,2,1,shade(accent,-30)); px(g,12,12,shade(accent,-40));
    rect(g,9,22,2,1,dark); rect(g,13,22,2,1,dark);
    features(g,spec,P); markings(g,seed,accent); return;
  }
  if(fam==='turtle'||fam==='snail'){
    ellipse(g,12,13,8,7,shade(body,-14)); // shell
    ellipse(g,12,12,6,5,bl); ellipse(g,12,12,3,3,accent); px(g,12,12,light); px(g,11,11,shade(accent,25));
    ellipse(g,12,6,4,3,body); ellipse(g,12,8,2,1,light); eyePair(g,12,5,2);
    rect(g,5,20,3,2,dark); rect(g,16,20,3,2,dark);
    if(fam==='snail'){ line(g,9,4,8,1,dark); line(g,15,4,16,1,dark); px(g,8,1,accent); px(g,16,1,accent); }
    features(g,spec,P); markings(g,seed+3,shade(accent,-20)); return;
  }
  if(fam==='crab'){
    ellipse(g,12,13,8,5,body); ellipse(g,12,11,6,3,bl);
    ellipse(g,4,8,3,4,accent); ellipse(g,20,8,3,4,accent); ellipse(g,4,6,2,2,light); ellipse(g,20,6,2,2,light); // claws
    for(const s of [-1,1]){ line(g,12+s*3,8,12+s*3,5,dark); px(g,12+s*3,4,'#20202e'); px(g,12+s*3,4,'#ffffff'); }
    for(let i=0;i<3;i++){ line(g,5+i*2,17,3+i*2,21,dark); line(g,19-i*2,17,21-i*2,21,dark); }
    px(g,11,14,dark); px(g,12,14,dark); px(g,13,14,dark);
    features(g,spec,P); return;
  }
  if(fam==='fish'){
    ellipse(g,11,12,7,5,body); ellipse(g,12,13,5,3,light);
    // tail
    rect(g,17,9,2,6,accent); rect(g,18,8,2,8,accent); rect(g,19,9,1,6,bl);
    ellipse(g,11,7,3,2,accent); ellipse(g,13,17,3,2,accent);
    px(g,8,11,'#20202e'); px(g,8,11,'#20202e'); rect(g,7,11,1,2,'#20202e'); px(g,7,11,'#ffffff');
    px(g,5,13,shade(accent,-25)); features(g,spec,P); markings(g,seed,light); return;
  }
  if(fam==='moth'){
    ellipse(g,4,10,4,6,accent); ellipse(g,20,10,4,6,accent); ellipse(g,4,8,3,4,light); ellipse(g,20,8,3,4,light);
    ellipse(g,12,13,4,6,body); ellipse(g,12,15,3,4,light);
    ellipse(g,12,6,4,4,body); eyePair(g,12,6,2);
    line(g,11,3,8,0,dark); line(g,13,3,16,0,dark); px(g,8,0,'#f7a8d8'); px(g,16,0,'#f7a8d8');
    features(g,spec,P); return;
  }
  if(fam==='imp'){
    ellipse(g,5,12,2,5,accent); ellipse(g,19,12,2,5,accent); // arms/ears-side
    ellipse(g,12,17,5,5,body); ellipse(g,12,18,3,3,light);
    ellipse(g,12,8,6,5,body); ellipse(g,12,7,4,3,bl); ellipse(g,12,11,3,2,light);
    eyePair(g,12,8,2); px(g,11,11,dark); px(g,12,11,dark); px(g,13,11,dark);
    rect(g,9,22,2,1,dark); rect(g,13,22,2,1,dark);
    features(g,spec,P); markings(g,seed,accent); return;
  }
  // quadrupeds: cub / bear / mouse / boar-ish (differentiated by features & bulk)
  const bulk = fam==='bear'?1.35:(fam==='mouse'?0.85:1);
  ellipse(g,12,16,Math.round(6*bulk),5,body); ellipse(g,12,18,Math.round(4*bulk),3,light);
  for(const s of [-1,1]){ ellipse(g,12+s*4,21,2,2,dark); rect(g,12+s*4-1,19,2,2,body); } // legs/feet
  // tail
  if(fam==='cub'||fam==='mouse'){ line(g,18,14,21,11,body); px(g,21,10,accent); }
  if(fam==='bear'){ line(g,18,15,20,13,body); px(g,20,12,accent); }
  ellipse(g,12,9,6,5,body); ellipse(g,12,7,4,2,bl); ellipse(g,12,12,3,2,light); // head+muzzle
  eyePair(g,12,8,3); rect(g,11,11,2,1,dark); px(g,12,12,dark);
  if(fam==='mouse'){ line(g,6,12,2,11,light); line(g,6,13,2,14,light); line(g,18,12,22,11,light); line(g,18,13,22,14,light); }
  features(g,spec,P); markings(g,seed,accent);
  if(spec.feat==='mane'){ /* drawn in features */ }
}
const spriteCache=new Map();
export function monsterCanvas(spec){
  const key=spec.n; if(spriteCache.has(key)) return spriteCache.get(key);
  const [c,g]=ctxGrid(24,24); drawMonsterOn(g,spec); spriteCache.set(key,c); return c;
}
export function monsterURL(spec){ const c=monsterCanvas(spec); return spec._url||(spec._url=c.toDataURL()); }
export function playerCanvas(frame=0,dir='down'){
  const [c,g]=ctxGrid(16,20);
  const skin='#f2c49b', hair='#3a2a1c';
  const legOff = frame%2?1:0;
  if(dir==='up'){ rect(g,4,2,8,5,hair); }
  else { rect(g,4,2,8,2,'#d63a2e'); rect(g,3,4,10,1,'#d63a2e'); rect(g,3,3,1,2,'#d63a2e'); rect(g,12,3,1,2,'#d63a2e'); if(dir==='down') rect(g,4,4,8,1,'#a8261d'); }
  rect(g,5,4,6,3,skin); // face
  if(dir!=='up'){ px(g,6,6,'#20202e'); px(g,9,6,'#20202e'); }
  rect(g,4,7,8,5,'#2ea8a0'); // shirt
  rect(g,4,8,2,3,'#2ea8a0'); rect(g,10,8,2,3,'#2ea8a0'); px(g,5,11,skin); px(g,10,11,skin);
  if(dir==='up'||dir==='down') rect(g,7,8,2,4,'#ffd23e'); // backpack front hint / centre
  rect(g,5,12,3,4,'#3a4a8a'); rect(g,8,12,3,4,'#3a4a8a');
  const lo = frame===1?1:0, ro = frame===2?1:0;
  rect(g,5,16-lo,3,3,'#2c3a6e'); rect(g,8,16-ro,3,3,'#2c3a6e');
  rect(g,5,19-lo,3,1,'#6e3a1f'); rect(g,8,19-ro,3,1,'#6e3a1f');
  if(dir==='left'){ px(g,7,6,'#20202e'); } if(dir==='right'){ px(g,8,6,'#20202e'); }
  return c;
}
const npcPalettes=[['#d63a2e','#f2c49b','#3a2a1c'],['#7a4fd0','#c98a5a','#1c1c28'],['#2e7ad6','#8a5a3a','#101018'],['#3aa655','#f2d8b8','#5c3a1a'],['#e08a1e','#f2c49b','#6e2a10'],['#d65fa8','#a87a52','#2c1c10'],['#5a5a68','#e8e8f0','#20202e'],['#2ea8a0','#6e4a2c','#0f1410']];
export function npcCanvas(variant=0,frame=0,dir='down'){
  const [c,g]=ctxGrid(16,20); const [shirt,skin,hair]=npcPalettes[variant%npcPalettes.length];
  if(dir==='up') rect(g,4,2,8,5,hair); else { rect(g,4,2,8,2,hair); }
  rect(g,5,4,6,3,skin); if(dir!=='up'){ px(g,6,6,'#20202e'); px(g,9,6,'#20202e'); }
  rect(g,4,7,8,6,shirt); rect(g,4,8,2,4,shirt); rect(g,10,8,2,4,shirt);
  rect(g,5,13,6,4,'#4a3a2c'); const lo=frame===1?1:0,ro=frame===2?1:0;
  rect(g,5,17-lo,3,2,'#33281e'); rect(g,9,17-ro,3,2,'#33281e');
  return c;
}
export function drawTree(g,x,y,s=1,seed=1){
  // x,y = top-left of 16x24 sprite area in canvas pixels
  g.fillStyle='#6e4a2a'; g.fillRect(x+7*s,y+16*s,2*s,5*s);
  const cols=['#2e7d32','#388e3c','#43a047','#1b5e20'];
  const c1=cols[seed%4],c2=cols[(seed+1)%4];
  for(let r=0;r<4;r++){ const w=(10-r*2)*s, yy=y+(2+r*3)*s; g.fillStyle=r%2?c2:c1; g.fillRect(x+((16-w)/2),yy,w,3*s); }
  g.fillStyle=shade('#43a047',30); g.fillRect(x+4*s,y+3*s,3*s,2*s); g.fillRect(x+10*s,y+5*s,2*s,2*s);
  if(seed%5===0){ g.fillStyle='#e0653a'; g.fillRect(x+5*s,y+10*s,s,s); g.fillRect(x+11*s,y+12*s,s,s); }
}
export function drawBerryTree(g,x,y,s=1){
  drawTree(g,x,y,s,2); g.fillStyle='#ff5f8f';
  [[4,9],[11,7],[7,13],[12,14],[5,15]].forEach(([a,b])=>g.fillRect(x+a*s,y+b*s,s,s));
}
export function drawRock(g,x,y,s=1){
  g.fillStyle='#8a8f9a'; g.fillRect(x+2*s,y+8*s,12*s,6*s); g.fillRect(x+4*s,y+5*s,8*s,3*s);
  g.fillStyle='#aab0bc'; g.fillRect(x+4*s,y+5*s,4*s,2*s);
  g.fillStyle='#5f646e'; g.fillRect(x+2*s,y+13*s,12*s,1*s);
}
export function drawHouse(g,b){
  const w=b.w*16*2, h=28, x=b.x*16*2, y=b.y*16*2; // world prerender is at 2x (32px tiles)
  const roofCols=['#b83a2e','#7a4fd0','#2e7ad6','#2e8a4a']; const roof=roofCols[b.style%4];
  const wall = b.kind==='temple'?'#e8e0cc':(b.kind==='lab'?'#cfe8ff':(b.kind==='mira'?'#ffe9c4':'#f2e4c8'));
  g.fillStyle='rgba(0,0,0,0.18)'; g.fillRect(x+4,y+h+6,w-4,h*0.4);
  g.fillStyle=wall; g.fillRect(x+4,y+14,w-8,h);
  g.fillStyle=roof; const rh=18;
  for(let i=0;i<rh;i++){ const inset=i*1.2; g.fillRect(x+inset,y+i,w-inset*2,1); }
  g.fillStyle=shade(roof,-35); g.fillRect(x+w/2-2,y,4,6);
  g.fillStyle='#6e4a2a'; g.fillRect(x+w/2-6,y+26,12,16); g.fillStyle='#ffd23e'; g.fillRect(x+w/2+2,y+33,2,2);
  g.fillStyle='#bfeaff'; g.fillRect(x+8,y+22,10,9); g.fillRect(x+w-18,y+22,10,9);
  g.fillStyle='#7a5a2a'; g.fillRect(x+8,y+22,10,1); g.fillRect(x+w-18,y+22,10,1);
  if(b.kind==='shop'){ g.fillStyle='#ffd23e'; g.fillRect(x+4,y+12,w-8,4); g.fillStyle='#7a3d16'; g.font='bold 7px monospace'; g.fillText('SHOP',x+w/2-12,y+15); }
  if(b.kind==='temple'||b.kind==='sanctum'){ g.fillStyle='#ffd23e'; g.fillRect(x+w/2-1,y-2,2,5); g.fillRect(x+w/2-3,y,6,2); }
}
