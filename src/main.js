import '@fontsource/press-start-2p';
import '@fontsource/vt323';
import './style.css';
import { SPECIES, STARTERS, MOVES, TYPE_MOVES, ITEMS, ORB_BONUS, TEMPLES, DIALOG_INTRO, typeMult, speciesByName, speciesIndex } from './data.js';
import { genWorld, TOWNS, TEMPLE_SITES, TRAINERS, T, BIOMES } from './world.js';
import { monsterCanvas, monsterURL, playerCanvas, npcCanvas, drawTree, drawBerryTree, drawRock, hashStr } from './sprites.js';
import { sfx, startMusic, stopMusic, setAudioEnabled, unlockAudio } from './audio.js';

const $ = id => document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const randi=(a,b)=>Math.floor(rand(a,b+1));
const choice=arr=>arr[Math.floor(Math.random()*arr.length)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const SAVE_KEY='sinosters_save_v1';
const TYPE_COLORS={Wrath:'#ff8c69',Envy:'#7fe0d4',Sloth:'#9be15d',Pride:'#ffd23e',Greed:'#e8c46b',Lust:'#f7a8d8',Gluttony:'#ff9f43',Pure:'#e6e6ff'};
const BIOME_PAL={ meadow:['#58a84e','#4c9a45'], forest:['#2e6e34','#28622e'], ash:['#9a7a5a','#8a6a4e'], highlands:['#7a8a4e','#6e7d46'], flower:['#6db35a','#5fa84e'], lake:['#4aa3c8','#3f96bd'], river:['#4aa3c8','#3f96bd'], marsh:['#6e8a5a','#5f7a4e'], gold:['#c8a85e','#bb9c52'], grove:['#275e2e','#215228'], mirror:['#b8b0d8','#a89fd0'], town:['#b8a06a','#ab925e'] };

// ---------------- world & state ----------------
const WLD = genWorld();
let S = null;                 // save state
let mode = 'title';           // title | partner | world | capture | battle
let menuOpen=false, dialogOpen=false, choiceOpen=false, modalOpen=false, shopOpen=false;
let dirty=false;
const keys=new Set();
let joyVec={x:0,y:0};
let player={x:18,y:97,dir:'down',frame:0,animT:0,moving:false};
let cam={x:18,y:97,tilePx:32};
let wilds=[];                 // {sp,lvl,x,y,tx,ty,timer,frame,shiny,special}
let npcs=[];
let partnerTrail=[];
let lastTownId='luma';
let trainerCooldown={};
let capture=null, battle=null;
let playStarted=false;

function defaultState(){
  return { v:1, started:false, money:500, playtime:0,
    player:{x:18,y:97,dir:'down'}, party:[], box:[], bag:{orb:10,berry:5,tonic:2,elixir:0,vorb:0,gorb:0,morb:0,gberry:0,shard:0},
    dex:{seen:{},caught:{}}, candy:{}, flags:{intro:false,temples:{},finalDone:false,shattered:false,towns:{luma:true},quests:{},trainers:{},partnerUid:null,savedAt:0},
    settings:{music:true} };
}
let uidCounter=1;
function createInst(sp,lvl=5){
  const inst={uid:'m'+(uidCounter++)+'_'+Date.now().toString(36), sp, lvl, xp:lvl**3, hp:1, boost:{hp:0,atk:0,def:0,spd:0}, shiny:Math.random()<1/120};
  inst.hp=maxHp(inst); return inst;
}
function maxHp(inst){ const s=SPECIES[inst.sp]; const base=s.bs[0]+(inst.boost?.hp||0); return Math.floor((2*base+31)*inst.lvl/100)+inst.lvl+10; }
function statOf(inst,k){ const s=SPECIES[inst.sp]; const idx={atk:1,def:2,spd:3}[k]; const base=s.bs[idx]+(inst.boost?.[k]||0); return Math.floor((2*base+31)*inst.lvl/100)+5; }
function movesFor(inst){
  const s=SPECIES[inst.sp]; const pool=[];
  const add=(id,lv)=>{ if(!pool.find(m=>m.id===id)) pool.push({id,...MOVES[id],learn:lv}); };
  const types=[s.ty,s.ty2].filter(Boolean);
  const gates=[1,7,16,28,40];
  types.forEach(ty=>{ (TYPE_MOVES[ty]||[]).forEach((id,i)=>add(id,gates[i]||1)); });
  add('QuickJab',1); add('Tackle',3);
  const known=pool.filter(m=>m.learn<=inst.lvl).sort((a,b)=>b.learn-a.learn||b.pow-a.pow);
  const out=[]; for(const m of known){ if(!out.find(x=>x.id===m.id)) out.push(m); if(out.length>=4) break; }
  return out.length?out:[{id:'Tackle',...MOVES.Tackle,learn:1}];
}
function markDirty(){ dirty=true; }
function saveGame(manual=false){
  if(!S||!S.started) return;
  try{ S.flags.savedAt=Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); dirty=false;
    const tag=$('saveTag'); tag.classList.remove('hidden'); tag.style.opacity=1;
    clearTimeout(saveGame._t); saveGame._t=setTimeout(()=>{ tag.style.opacity=0; setTimeout(()=>tag.classList.add('hidden'),400); },1600);
    if(manual) sfx('save');
  }catch(e){ console.warn('save failed',e); }
}
function loadSaveData(){ try{ const raw=localStorage.getItem(SAVE_KEY); if(!raw) return null; const d=JSON.parse(raw); if(!d||d.v!==1||!Array.isArray(d.party)) return null; return d; }catch(e){ return null; } }
setInterval(()=>{ if(playStarted&&(mode==='world'||mode==='capture')) saveGame(false); },8000);
window.addEventListener('beforeunload',()=>{ if(playStarted) saveGame(false); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&playStarted) saveGame(false); });

// ---------------- UI helpers ----------------
function toast(msg,ms=3200){
  const t=document.createElement('div'); t.className='toast'; t.textContent=msg; $('toasts').appendChild(t);
  setTimeout(()=>{ t.style.opacity=0; setTimeout(()=>t.remove(),350); },ms);
}
async function fade(on=true){ const f=$('fadeOut'); f.classList.toggle('on',on); await sleep(on?480:480); }
function typeBadge(ty){ return ty?`<span class="badgeType" style="background:${TYPE_COLORS[ty]||'#ccc'}">${ty}</span>`:''; }
function modal(title,bodyHTML,buttons=[{label:'OK',value:true}]){
  return new Promise(resolve=>{
    modalOpen=true; $('modalTitle').textContent=title; $('modalBody').innerHTML=bodyHTML;
    const wrap=$('modalBtns'); wrap.innerHTML='';
    buttons.forEach(b=>{ const btn=document.createElement('button'); btn.textContent=b.label; btn.onclick=()=>{ sfx('select'); $('modal').classList.add('hidden'); modalOpen=false; resolve(b.value); }; wrap.appendChild(btn); });
    $('modal').classList.remove('hidden');
    const first=wrap.querySelector('button'); if(first) first.focus();
  });
}
// dialog: say([['Name','text'],...]) resolves at end
let dialogQueue=[], dialogTyping=null, dialogFullText='', dialogDoneCb=null, typeTimer=null;
function say(lines){
  return new Promise(resolve=>{
    dialogQueue=lines.map(l=>Array.isArray(l)?{who:l[0],text:l[1]}:{who:l.who||'',text:l.text});
    dialogDoneCb=resolve; dialogOpen=true; $('dialogBox').classList.remove('hidden'); showNextDialogLine();
  });
}
function showNextDialogLine(){
  clearInterval(typeTimer); const line=dialogQueue[0]; if(!line){ endDialog(); return; }
  $('dialogSpeaker').textContent=line.who||''; $('dialogSpeaker').style.display=line.who?'block':'none';
  dialogFullText=line.text; let i=0; $('dialogText').textContent='';
  typeTimer=setInterval(()=>{ i+=2; $('dialogText').textContent=dialogFullText.slice(0,i); if(i>=dialogFullText.length){ clearInterval(typeTimer); typeTimer=null; } },12);
}
function advanceDialog(){
  if(!dialogOpen) return false;
  if(typeTimer){ clearInterval(typeTimer); typeTimer=null; $('dialogText').textContent=dialogFullText; return true; }
  dialogQueue.shift(); sfx('blip');
  if(dialogQueue.length) showNextDialogLine(); else endDialog();
  return true;
}
function endDialog(){ dialogOpen=false; $('dialogBox').classList.add('hidden'); const cb=dialogDoneCb; dialogDoneCb=null; if(cb) cb(); }
let choiceResolve=null, choiceSel=0;
function showChoices(options){ // [{label,sub,value}]
  return new Promise(resolve=>{
    choiceOpen=true; choiceSel=0; choiceResolve=resolve;
    const box=$('choiceBox'); box.innerHTML=''; box.classList.remove('hidden');
    options.forEach((o,i)=>{ const b=document.createElement('button'); b.textContent=o.label; if(i===0)b.classList.add('sel');
      b.onclick=()=>pickChoice(i); box.appendChild(b); });
  });
}
function pickChoice(i){
  const box=$('choiceBox'); const btns=[...box.children]; const o=btns[i]; box.classList.add('hidden'); choiceOpen=false;
  const r=choiceResolve; choiceResolve=null; sfx('select'); if(r) r(i);
}
function refreshChoiceSel(){
  const btns=[...$('choiceBox').children]; btns.forEach((b,i)=>b.classList.toggle('sel',i===choiceSel));
}

// ---------------- NPCs ----------------
const ELDERS={ luma:['Elder Mira','I planted the confession garden the year the Mirror broke. Still watering it.'], bramble:['Keeper Rowan','Grandfather Moss is not lazy, child. He is tired of being looked away from.'], cinder:['Keeper Asha','We do not fear Wrath here. We fear pretending we have none.'], gild:['Banker-Mother Vale','Every coin in Gildhaven is a promise somebody broke. We keep them gently now.'], mirror:['Keeper Lumen','The lake shows you what you envy. Be polite to it.'], silk:['Keeper Petal','Beauty is not the enemy of purity. Hiding is.'], belly:['Keeper Marrow','Full bellies, honest hearts — that is the whole recipe.'], regalia:['High Warden Corin','The capital apologises, at last, in writing. Read the temple door.'] };
const FLAVOR=[
 ['The weather here is carried by a Sloth Sinoster somewhere, I swear it.','I feed every wild Sinoster I meet. My bag is 40% berries.','Wardens used to just… take what they needed. Integra taught us better.'],
 ['My partner follows me everywhere. I wouldn’t have it any other way.','Caught my first Sinoster in the tall grass. It looked at me first. I cried.','They say a perfect throw is about attention, not strength. True.'],
 ['Sweetberries! Wild ones come running. Handy and slightly embarrassing.','Temple Guardians look scary. Mostly they look tired.','The road teaches you more than the town sign does.'],
];
function townAt(x,y){ return TOWNS.find(t=>Math.abs(x-t.x)<=t.rx&&Math.abs(y-t.y)<=t.ry); }
function isWalkTile(x,y){ return !WLD.isSolid(x,y); }
function freeNear(x,y){ if(isWalkTile(x,y)) return [x,y]; for(let r=1;r<5;r++) for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){ if(isWalkTile(x+dx,y+dy)) return [x+dx,y+dy]; } return [x,y]; }
function buildNPCs(){
  npcs=[];
  let v=0;
  const push=(npc)=>{ const [x,y]=freeNear(npc.x,npc.y); npcs.push({...npc,x,y,wander:!!npc.wander,homeX:npc.x,homeY:npc.y,variant:(v++)%8,dir:npc.dir||'down',frame:0}); };
  for(const t of TOWNS){
    if(t.id==='sanctum') continue;
    const [ename,eline]=ELDERS[t.id]||['Elder',''];
    push({x:t.x,y:t.y-3,name:ename,role:'elder',town:t.id,line:eline});
    // shopkeeper by shop building
    const shop=WLD.buildings.find(b=>b.town===t.id&&b.kind==='shop');
    if(shop) push({x:shop.x+1,y:shop.y+shop.h,name:'Shopkeeper Wex',role:'shop',town:t.id});
    push({x:t.x+2,y:t.y-1,name:'Shrine Keeper',role:'healer',town:t.id});
    push({x:t.x-3,y:t.y+2,name:choice(['Toma','Bibi','Old Fen']),role:'flavor',town:t.id,line:choice(FLAVOR[(t.x)%3])});
    push({x:t.x+3,y:t.y+3,name:choice(['Juno','Sef','Marla']),role:'flavor',town:t.id,line:choice(FLAVOR[(t.x+1)%3]),wander:true});
  }
  // Mira, the heart of Luma
  const mira=npcs.find(n=>n.town==='luma'&&n.role==='elder'); if(mira){ mira.name='Elder Mira'; mira.role='mira'; mira.x=21; mira.y=95; }
  // quest givers
  const q=(town,xo,yo,name,role)=>{ const t=TOWNS.find(z=>z.id===town); push({x:t.x+xo,y:t.y+yo,name,role,town}); };
  q('bramble',-2,0,'Berry Bram','q_berry');
  q('belly',-3,-1,'Little Fen','q_lost');
  q('mirror',2,2,'Painter Sia','q_painter');
  q('cinder',-2,-1,'Nurse Asha','q_nurse');
  q('regalia',3,-2,'Cook Marisol','q_cook');
  q('gild',-2,2,'Little Pippa','q_candy');
  // guardians
  for(const tp of TEMPLES){
    const site=TEMPLE_SITES[tp.id];
    push({x:site.x,y:site.y+3,name:tp.battleName,role:'guardian',temple:tp,wander:false});
  }
  // Cassian at the Sanctum
  push({x:86,y:7,name:'Cassian, the First Sinner',role:'cassian'});
  // route trainers
  TRAINERS.forEach((tr,i)=>push({x:tr.x,y:tr.y,name:tr.name,role:'trainer',trainer:tr,tid:'tr'+i}));
}
function npcAt(x,y){ return npcs.find(n=>Math.round(n.x)===x&&Math.round(n.y)===y); }
function nearestNPC(){ let best=null,bd=1.6; for(const n of npcs){ const d=Math.hypot(n.x-player.x,n.y-player.y); if(d<bd){ bd=d; best=n; } } return best; }

// signs become interactables
function nearestSign(){ let best=null,bd=1.4; for(const s of WLD.signs){ const d=Math.hypot(s.x-player.x,s.y-player.y); if(d<bd){bd=d;best=s;} } return best; }

// ---------------- wild Sinosters ----------------
function zoneLevelBias(x,y){
  const dL=Math.hypot(x-18,y-97), dC=Math.hypot(x-21,y-21);
  return clamp(3+Math.max(0,dL-14)/8 + Math.max(0,24-Math.abs(y-60))/30,3,58);
}
function pickWildSpecies(biome,x,y){
  let pool=SPECIES.map((s,i)=>({s,i})).filter(o=>o.s.zones.includes(biome)||(biome==='lake'&&o.s.zones.includes('river'))||o.s.zones.includes('meadow')&&biome==='meadow');
  pool=pool.filter(o=>o.s.rar<4);
  if(!pool.length) pool=SPECIES.map((s,i)=>({s,i})).filter(o=>o.i<57);
  const weights=pool.map(o=>{ const stage=o.s.evo?0:(speciesIndex(o.s.evo)!==-1?1:1); const stg=stage; let w=(o.s.rar===0?10:o.s.rar===1?4:o.s.rar===2?1.3:0.35); w*= stg===0?5:(o.s.evo?2:2.2); return w; });
  let sum=weights.reduce((a,b)=>a+b,0), r=Math.random()*sum;
  for(let i=0;i<pool.length;i++){ r-=weights[i]; if(r<=0) return pool[i]; }
  return pool[0];
}
function spawnWildNear(){
  const px=Math.round(player.x), py=Math.round(player.y);
  // guarantee Reflectra after the ending
  if(S?.flags?.finalDone && !wilds.find(w=>w.special==='reflectra') && Math.hypot(px-86,py-5)<30){
    wilds.push({sp:speciesIndex('Reflectra'),lvl:70,x:80,y:7,tx:80,ty:7,timer:2,frame:0,dir:'down',special:'reflectra',shiny:false});
  }
  if(S?.flags?.shattered && !wilds.find(w=>w.special==='cassivane') && Math.random()<0.002 && Math.hypot(px-86,py-5)<24){
    wilds.push({sp:speciesIndex('Cassivane'),lvl:66,x:84,y:7,tx:84,ty:7,timer:2,frame:0,dir:'down',special:'cassivane',shiny:false});
  }
  let tries=0;
  while(wilds.length<8&&tries<24){
    tries++;
    const ang=rand(0,Math.PI*2), dist=rand(7,17);
    const x=Math.round(px+Math.cos(ang)*dist), y=Math.round(py+Math.sin(ang)*dist);
    if(x<1||y<1||x>=WLD.W-1||y>=WLD.H-1) continue;
    const tile=WLD.tileAt(x,y);
    if(WLD.isSolid(x,y)||townAt(x,y)) continue;
    const isTall=tile===T.TALL;
    if(!isTall&&Math.random()<0.75) continue; // prefer grass fields, some roamers elsewhere
    if(wilds.some(w=>Math.hypot(w.x-x,w.y-y)<2)) continue;
    const biome=biomeAtTile(x,y);
    const picked=pickWildSpecies(biome,x,y);
    const lvl=clamp(Math.round(zoneLevelBias(x,y)+rand(-2,3)),2,66);
    wilds.push({sp:picked.i,lvl,x,y,tx:x,ty:y,timer:rand(1,4),frame:0,dir:choice(['up','down','left','right']),shiny:Math.random()<1/120,special:false});
  }
  wilds=wilds.filter(w=>Math.hypot(w.x-player.x,w.y-player.y)<30||w.special);
}
function biomeAtTile(x,y){
  // reuse world biome by importing logic through a tiny mirror of zones:
  // WLD spawns are keyed by biome; infer from tile + region roughly like world.js
  const t=WLD.tileAt(x,y);
  if(y<11&&x>=72&&x<=100) return 'mirror';
  if(x>=132&&y>=44&&y<=84) return 'lake';
  if(x<46&&y<46) return 'ash';
  if(y<34&&x>=52&&x<118) return 'highlands';
  if(x>=118&&y<44) return 'flower';
  if((x>=128&&x<=145&&y>=88&&y<=104)||(x>=8&&x<=26&&y>=66&&y<=78)||(x>=140&&x<=158&&y>=46&&y<=58)) return 'marsh';
  if(x>=108&&y>=82) return 'marsh';
  if(x>=24&&x<=52&&y>=48&&y<=80) return 'forest';
  if(x>=44&&x<=72&&y>=44&&y<=72) return 'forest';
  if(x>=80&&x<=114&&y>=50&&y<=82) return 'gold';
  if(x>=54&&x<=70&&y>=8&&y<=26) return 'highlands';
  return 'meadow';
}
function nearestWild(maxD=2.5){ let best=null,bd=maxD; for(const w of wilds){ const d=Math.hypot(w.x-player.x,w.y-player.y); if(d<bd){bd=d;best=w;} } return best; }

// ---------------- rendering ----------------
const canvas=$('game'), ctx=canvas.getContext('2d');
let cssW=960, cssH=540;
function resize(){
  cssW=window.innerWidth; cssH=window.innerHeight;
  const dpr=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(cssW*dpr); canvas.height=Math.round(cssH*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0); ctx.imageSmoothingEnabled=false;
}
window.addEventListener('resize',resize);
function tileHash(x,y){ let h=(x*374761393+y*668265263)^0x5bf03635; h=(h^(h>>13))*1274126177; return ((h^(h>>16))>>>0)/4294967295; }
function biomeGroundColor(biome,x,y){
  const p=BIOME_PAL[biome]||BIOME_PAL.meadow; return ((x+y)%2===0)?p[0]:p[1];
}
function drawGroundTile(sx,sy,size,x,y,tile){
  const biome=biomeAtTile(x,y); const h=tileHash(x,y);
  let col=biomeGroundColor(biome,x,y);
  if(tile===T.TOWN) col=biome==='gold'?'#cbb98a':biomeGroundColor('town',x,y);
  if(tile===T.PATH) col=((x+y)%2)?'#c8a06a':'#bd9660';
  if(tile===T.TEMPLE) col=((x+y)%2)?'#cfc4d8':'#c2b6cc';
  if(tile===T.SAND) col='#dcc078';
  if(tile===T.ASH) col=((x+y)%2)?'#9a7a5e':'#8f6f54';
  if(tile===T.MARSH) col=((x+y)%2)?'#6e8a5a':'#637d50';
  if(tile===T.BRIDGE) col='#8a5f36';
  if(tile===T.WATER){
    const t=performance.now()/700;
    ctx.fillStyle=((x+y)%2)?'#3f96bd':'#45a3cb'; ctx.fillRect(sx,sy,size,size);
    ctx.fillStyle='rgba(255,255,255,0.55)';
    const off=Math.sin(t+x*1.3+y)*size*0.12;
    ctx.fillRect(sx+size*0.2+off,sy+size*0.38,size*0.3,2);
    ctx.fillRect(sx+size*0.55-off,sy+size*0.68,size*0.25,2);
    return;
  }
  ctx.fillStyle=col; ctx.fillRect(sx,sy,size,size);
  // texture details
  ctx.fillStyle='rgba(0,0,0,0.10)';
  if(h>0.72) ctx.fillRect(sx+size*(0.2+h*0.5),sy+size*0.6,3,2);
  if(tile===T.PATH||tile===T.TOWN){ ctx.fillStyle='rgba(120,85,45,0.35)'; if(h>0.4)ctx.fillRect(sx+size*0.3,sy+size*0.5,size*0.22,3); if(h>0.65)ctx.fillRect(sx+size*0.6,sy+size*0.25,size*0.18,3); }
  if(tile===T.TEMPLE){ ctx.fillStyle='rgba(90,75,120,0.35)'; ctx.fillRect(sx,sy+size-2,size,2); ctx.fillRect(sx+size-2,sy,2,size); }
  if(tile===T.BRIDGE){ ctx.fillStyle='#6e4a26'; ctx.fillRect(sx,sy+size*0.45,size,2); ctx.fillRect(sx,sy+size*0.72,size,2); }
  if(tile===T.TALL){
    ctx.fillStyle='#2e7d32'; const blades=5;
    for(let i=0;i<blades;i++){ const bx=sx+(i/(blades-1))*size*0.8+size*0.1; const bh=size*(0.45+ ((h*97+i*13)%10)/22); ctx.fillRect(bx,sy+size-bh,3,bh); }
    ctx.fillStyle='#43a047'; for(let i=0;i<3;i++){ const bx=sx+size*(0.25+i*0.25); ctx.fillRect(bx,sy+size*0.3,2,size*0.5); }
    if(h>0.86){ ctx.fillStyle='#ffd23e'; ctx.fillRect(sx+size*0.45,sy+size*0.35,3,3); }
  } else if(tile===T.FLOWER||(biome==='flower'&&h>0.62)){
    const cols=['#ff7fa5','#ffd23e','#ffffff','#c49aff'];
    for(let i=0;i<3;i++){ ctx.fillStyle=cols[Math.floor(tileHash(x*3+i,y*7)*4)%4]; ctx.fillRect(sx+size*(0.2+i*0.3),sy+size*(0.25+((i*37)%10)/22),3,3); }
  } else if(biome==='meadow'||biome==='forest'||biome==='grove'){
    if(h>0.8){ ctx.fillStyle='rgba(20,60,20,0.5)'; ctx.fillRect(sx+size*0.3,sy+size*0.55,2,5); ctx.fillRect(sx+size*0.55,sy+size*0.45,2,6); }
  }
  if(tile===T.ROCK||tile===T.TREE||tile===T.BERRY){ /* base ground already drawn */ }
}
function drawBuilding(b,size){
  const x=b.x*size-cam.px0, y=b.y*size-cam.py0;
  const wpx=b.w*size, hpx=b.h*size;
  const isTemple=b.kind==='temple'||b.kind==='sanctum';
  const wall=isTemple?'#e8e0cc':(b.kind==='lab'?'#cfe4ff':(b.kind==='mira'?'#ffe9c4':'#f2e4c8'));
  const roofs=['#b83a2e','#7a4fd0','#2e7ad6','#2e8a4a'];
  const roof=isTemple?'#5a4a8a':roofs[(b.style||0)%4];
  ctx.fillStyle='rgba(0,0,0,0.22)'; ctx.fillRect(x+size*0.2,y+hpx,size*0.1,wpx*0.9);
  ctx.fillStyle=wall; ctx.fillRect(x+size*0.3,y+hpx*0.42,wpx-size*0.6,hpx*0.58);
  ctx.fillStyle=shadeHex(wall,-18); ctx.fillRect(x+size*0.3,y+hpx*0.92,wpx-size*0.6,size*0.08);
  // roof steps
  ctx.fillStyle=roof;
  const rh=isTemple?hpx*0.52:hpx*0.5;
  for(let i=0;i<Math.max(4,Math.floor(rh/3));i++){ const inset=(i)*size*0.14; ctx.fillRect(x+size*0.1+inset,y+i*3,wpx-size*0.2-inset*2,3); }
  ctx.fillStyle=shadeHex(roof,-35); ctx.fillRect(x+wpx/2-size*0.08,y-size*0.12,size*0.16,size*0.3);
  if(isTemple){ ctx.fillStyle='#ffd23e'; ctx.fillRect(x+wpx/2-2,y-size*0.28,4,size*0.3); ctx.fillRect(x+wpx/2-size*0.18,y-size*0.16,size*0.36,4);
    ctx.fillStyle='#57409e'; ctx.fillRect(x+size*0.5,y+hpx*0.45,size*0.22,hpx*0.55); ctx.fillRect(x+wpx-size*0.72,y+hpx*0.45,size*0.22,hpx*0.55); }
  // door + windows
  ctx.fillStyle='#6e4a26'; ctx.fillRect(x+wpx/2-size*0.22,y+hpx*0.62,size*0.44,hpx*0.38);
  ctx.fillStyle='#ffd23e'; ctx.fillRect(x+wpx/2+size*0.1,y+hpx*0.8,3,3);
  ctx.fillStyle='#bfeaff'; ctx.fillRect(x+size*0.55,y+hpx*0.55,size*0.4,size*0.38); ctx.fillRect(x+wpx-size*0.95,y+hpx*0.55,size*0.4,size*0.38);
  if(b.kind==='shop'){ ctx.fillStyle='#ffd23e'; ctx.fillRect(x+size*0.3,y+hpx*0.3,wpx-size*0.6,size*0.3); ctx.fillStyle='#7a3d16'; ctx.font=`bold ${Math.max(8,size*0.28)}px monospace`; ctx.textAlign='center'; ctx.fillText('SHOP',x+wpx/2,y+hpx*0.3+size*0.24); }
  if(b.kind==='lab'){ ctx.fillStyle='#fff'; ctx.font=`bold ${Math.max(8,size*0.24)}px monospace`; ctx.textAlign='center'; ctx.fillText('MIRA’S LAB',x+wpx/2,y+hpx*0.3+size*0.22); }
}
function shadeHex(hex,amt){ const n=parseInt(hex.slice(1),16); const r=clamp((n>>16)+amt,0,255),g=clamp(((n>>8)&255)+amt,0,255),b=clamp((n&255)+amt,0,255); return `rgb(${r},${g},${b})`; }
let view={cx:0,cy:0,tilePx:32};
function worldToScreen(wx,wy){ return [ (wx-view.cx)*view.tilePx+cssW/2, (wy-view.cy)*view.tilePx+cssH/2 ]; }
function renderWorld(dt){
  const isCap=mode==='capture';
  const focus=isCap&&capture?capture.target:{x:player.x,y:player.y};
  const visibleTilesX = cssW<640?15.5:26;
  let size=cssW/visibleTilesX;
  if(isCap) size*=2.05;
  size=clamp(size,18,64);
  view={cx:focus.x,cy:focus.y,tilePx:size};
  const camX=focus.x-size/ (2*size); // not used simplistically below
  cam.px0=focus.x*size-cssW/2; cam.py0=focus.y*size-cssH/2; cam.tilePx=size;
  ctx.fillStyle='#22552a'; ctx.fillRect(0,0,cssW,cssH);
  const x0=Math.max(0,Math.floor(cam.px0/size)-1), x1=Math.min(WLD.W-1,Math.ceil((cam.px0+cssW)/size)+1);
  const y0=Math.max(0,Math.floor(cam.py0/size)-1), y1=Math.min(WLD.H-1,Math.ceil((cam.py0+cssH)/size)+1);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){ drawGroundTile(x*size-cam.px0,y*size-cam.py0,size,x,y,WLD.tileAt(x,y)); }
  // day tint subtle
  if(S?.flags?.shattered){ ctx.fillStyle='rgba(90,40,140,0.10)'; ctx.fillRect(0,0,cssW,cssH); }
  // drawable objects sorted by ground-y
  const draws=[];
  for(const b of WLD.buildings){ if(b.x+b.w<x0-1||b.x>x1+1||b.y+b.h<y0-1||b.y>y1+1) continue; draws.push({y:(b.y+b.h),fn:()=>drawBuilding(b,size)}); }
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const t=WLD.tileAt(x,y); const sx=x*size-cam.px0, sy=y*size-cam.py0;
    if(t===T.TREE) draws.push({y:y+1,fn:()=>{ ctx.fillStyle='rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(sx+size/2,sy+size*0.92,size*0.4,size*0.14,0,0,7); ctx.fill(); drawTree(ctx,sx-size*0.12,sy-size*0.62,size/16,Math.floor(tileHash(x,y)*997)); }});
    else if(t===T.BERRY) draws.push({y:y+1,fn:()=>drawBerryTree(ctx,sx-size*0.12,sy-size*0.62,size/16)});
    else if(t===T.ROCK) draws.push({y:y+0.9,fn:()=>drawRock(ctx,sx,sy-size*0.15,size/16)});
  }
  for(const s of WLD.signs){ if(s.x<x0-1||s.x>x1+1||s.y<y0-1||s.y>y1+1) continue;
    draws.push({y:s.y+0.9,fn:()=>{ const sx=s.x*size-cam.px0, sy=s.y*size-cam.py0; ctx.fillStyle='#6e4a26'; ctx.fillRect(sx+size*0.45,sy+size*0.5,size*0.1,size*0.5); ctx.fillStyle='#c8a06a'; ctx.fillRect(sx+size*0.12,sy+size*0.12,size*0.76,size*0.42); ctx.strokeStyle='#6e4a26'; ctx.strokeRect(sx+size*0.12,sy+size*0.12,size*0.76,size*0.42); ctx.fillStyle='#6e4a26'; ctx.fillRect(sx+size*0.25,sy+size*0.28,size*0.5,3); ctx.fillRect(sx+size*0.25,sy+size*0.4,size*0.35,3); }}); }
  const tNow=performance.now()/1000;
  for(const w of wilds){ if(w.x<x0-2||w.x>x1+2||w.y<y0-2||w.y>y1+2) continue;
    draws.push({y:w.y+0.75,fn:()=>{
      const bob=Math.abs(Math.sin(tNow*5+(w.x*13+w.y*7)))*size*0.16;
      const [sx,sy]=worldToScreen(w.x,w.y);
      ctx.fillStyle='rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(sx,sy+size*0.38,size*0.3,size*0.11,0,0,7); ctx.fill();
      const msize=size*(w.special?1.7:1.05);
      const c=monsterCanvas(SPECIES[w.sp]);
      ctx.drawImage(c,sx-msize/2,sy-msize/2-bob+size*0.18,msize,msize);
      if(w.shiny){ ctx.fillStyle='#fff176'; ctx.font=`bold ${size*0.35}px serif`; ctx.fillText('✦',sx+msize*0.3,sy-msize*0.4-bob); }
      if(!isCap&&Math.hypot(w.x-player.x,w.y-player.y)<2.3){ const yy=sy-msize*0.62-bob+Math.sin(tNow*6)*2; ctx.fillStyle='#ffd23e'; ctx.font=`bold ${size*0.42}px 'Press Start 2P',monospace`; ctx.textAlign='center'; ctx.fillText('!',sx,yy); }
    }}); }
  for(const n of npcs){ if(n.x<x0-1||n.x>x1+1||n.y<y0-1||n.y>y1+1) continue;
    draws.push({y:n.y+0.8,fn:()=>{
      const [sx,sy]=worldToScreen(n.x,n.y);
      ctx.fillStyle='rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(sx,sy+size*0.42,size*0.28,size*0.1,0,0,7); ctx.fill();
      const c=npcCanvas(n.variant,n.frame||0,n.dir||'down');
      ctx.drawImage(c,sx-size*0.32,sy-size*0.72,size*0.64,size*0.8);
      if(n.role==='guardian'&&!(S?.flags?.temples?.[n.temple.id])){ ctx.fillStyle='#ffd23e'; ctx.font=`bold ${size*0.3}px serif`; ctx.textAlign='center'; ctx.fillText('★',sx,sy-size*0.82+Math.sin(tNow*3)*2); }
    }}); }
  // partner trailing
  const partnerInst=S?.party?.find(m=>m.uid===S.flags.partnerUid)||S?.party?.[0];
  let pPos=null;
  if(partnerInst){
    if(partnerTrail.length>10) pPos=partnerTrail[Math.max(0,partnerTrail.length-26)];
    else pPos={x:player.x-Math.sin((player.dir==='left'?-1:player.dir==='right'?1:0))*0.9,y:player.y+(player.dir==='up'?0.9:player.dir==='down'?-0.2:0.7)};
    if(mode!=='capture'){
      draws.push({y:pPos.y+0.7,fn:()=>{
        const bob=Math.abs(Math.sin(tNow*6))*size*0.12;
        const [sx,sy]=worldToScreen(pPos.x,pPos.y);
        ctx.fillStyle='rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(sx,sy+size*0.4,size*0.26,size*0.1,0,0,7); ctx.fill();
        const c=monsterCanvas(SPECIES[partnerInst.sp]); const ms=size*0.85;
        ctx.drawImage(c,sx-ms/2,sy-ms/2-bob+size*0.12,ms,ms);
      }});
    }
  }
  // player
  if(mode!=='capture'){
    draws.push({y:player.y+0.8,fn:()=>{
      const [sx,sy]=worldToScreen(player.x,player.y);
      ctx.fillStyle='rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(sx,sy+size*0.44,size*0.3,size*0.11,0,0,7); ctx.fill();
      const c=playerCanvas(player.moving?player.frame:0,player.dir);
      ctx.drawImage(c,sx-size*0.34,sy-size*0.78,size*0.68,size*0.85);
    }});
  }
  draws.sort((a,b)=>a.y-b.y).forEach(d=>d.fn());
  // capture rings & projectiles
  if(isCap&&capture){
    const [mx,my]=worldToScreen(capture.target.x,capture.target.y);
    const msize=size*(capture.target.special?1.7:1.05);
    ctx.save();
    if(capture.screenShake>0){ ctx.translate(rand(-4,4),rand(-4,4)); }
    const r=capture.ringR, pr=capture.perfectR;
    ctx.lineWidth=Math.max(3,size*0.09);
    ctx.strokeStyle='rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(mx,my,r,0,7); ctx.stroke();
    const good=Math.abs(r-pr)<pr*0.35;
    ctx.strokeStyle=good?'#ffd23e':'rgba(255,210,62,0.55)'; ctx.beginPath(); ctx.arc(mx,my,pr,0,7); ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.arc(mx,my,pr,0,7); ctx.fill();
    // projectile orb/berry
    if(capture.proj){
      const p=capture.proj; const px2=(1-p)*p; // ease
      const ix=capture.projFrom.x, iy=capture.projFrom.y;
      const bx=ix+(mx-ix)*p, by=iy+(my-iy)*p - Math.sin(p*Math.PI)*size*2.2;
      if(p<1){ ctx.font=`${size*0.7}px serif`; ctx.textAlign='center'; ctx.fillText(capture.projEmoji,bx,by); }
    }
    ctx.restore();
    // vignette
    const grad=ctx.createRadialGradient(cssW/2,cssH/2,Math.min(cssW,cssH)*0.32,cssW/2,cssH/2,Math.max(cssW,cssH)*0.75);
    grad.addColorStop(0,'rgba(0,0,0,0)'); grad.addColorStop(1,'rgba(10,4,28,0.42)');
    ctx.fillStyle=grad; ctx.fillRect(0,0,cssW,cssH);
  }
  // context prompt position
  updateContextPrompt();
}
function updateContextPrompt(){
  const el=$('contextPrompt');
  if(mode!=='world'||dialogOpen||choiceOpen||menuOpen||shopOpen||modalOpen){ el.classList.add('hidden'); return; }
  let label='',tx=null,ty=null;
  const n=nearestNPC(); const s=nearestSign(); const w=nearestWild(2.4);
  // trainer auto? just prompt
  if(w&&(!n||Math.hypot(w.x-player.x,w.y-player.y)<Math.hypot(n.x-player.x,n.y-player.y))){ label='◉'; tx=w.x; ty=w.y-1.1; }
  else if(n){ label='E'; tx=n.x; ty=n.y-1.15; }
  else if(s){ label='E'; tx=s.x; ty=s.y-1.1; }
  // berry trees nearby prompt
  if(!label){ const fx=Math.round(player.x),fy=Math.round(player.y); for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){ if(WLD.tileAt(fx+dx,fy+dy)===T.BERRY){ label='E'; tx=fx+dx; ty=fy+dy-1.1; } } }
  if(!label){ el.classList.add('hidden'); return; }
  const [sx,sy]=worldToScreen(tx,ty); el.textContent=label; el.classList.remove('hidden'); el.style.left=(sx-12)+'px'; el.style.top=(sy-14)+'px';
}

// ---------------- movement / update ----------------
function solidAt(tx,ty){ return WLD.isSolid(Math.floor(tx),Math.floor(ty)); }
function canStand(x,y){
  const r=0.30;
  return !solidAt(x-r,y-r*0.6)&&!solidAt(x+r,y-r*0.6)&&!solidAt(x-r,y+r*0.55)&&!solidAt(x+r,y+r*0.55);
}
function tryMove(dx,dy,dt,speed){
  let moved=false;
  if(dx!==0&&canStand(player.x+dx*speed*dt,player.y)){ player.x+=dx*speed*dt; moved=true; }
  if(dy!==0&&canStand(player.x,player.y+dy*speed*dt)){ player.y+=dy*speed*dt; moved=true; }
  return moved;
}
let spawnTimer=0;
function update(dt){
  if(!playStarted||!S) return;
  S.playtime+=dt;
  if(mode==='world'&&!dialogOpen&&!choiceOpen&&!menuOpen&&!shopOpen&&!modalOpen){
    let dx=0,dy=0;
    if(keys.has('arrowleft')||keys.has('a')) dx-=1;
    if(keys.has('arrowright')||keys.has('d')) dx+=1;
    if(keys.has('arrowup')||keys.has('w')) dy-=1;
    if(keys.has('arrowdown')||keys.has('s')) dy+=1;
    if(Math.abs(joyVec.x)>0.18||Math.abs(joyVec.y)>0.18){ dx=joyVec.x; dy=joyVec.y; }
    const run=keys.has('shift')||keys.has('b');
    let speed=run?5.4:3.5;
    if(dx||dy){
      const len=Math.hypot(dx,dy); dx/=len; dy/=len;
      if(Math.abs(dx)>Math.abs(dy)) player.dir=dx<0?'left':'right'; else player.dir=dy<0?'up':'down';
      const before={x:player.x,y:player.y};
      player.moving=tryMove(dx,dy,dt,speed);
      if(player.moving){
        player.animT+=dt*(run?10:7);
        if(player.animT>0.22){ player.animT=0; player.frame=player.frame===0?1:player.frame===1?2:1; if(player.frame===2)player.frame=1; player.frame=player.frame===1?2:1; }
        partnerTrail.push({x:player.x,y:player.y});
        if(partnerTrail.length>120) partnerTrail.shift();
      } else player.moving=false;
      S.player.x=player.x; S.player.y=player.y; S.player.dir=player.dir; markDirty();
    } else { player.moving=false; player.frame=0; }
    // town detection
    const t=townAt(Math.round(player.x),Math.round(player.y));
    if(t&&t.id!==lastTownId){
      lastTownId=t.id; $('locName').textContent=t.name;
      if(!S.flags.towns[t.id]){ S.flags.towns[t.id]=true; toast(`📍 Arrived in ${t.name}`); sfx('level'); markDirty(); saveGame(false); }
      else toast(t.name);
    } else if(t){ $('locName').textContent=t.name; }
    // lost Sinoster quest trigger zone (marsh east of Bellybrook)
    if(S.flags.quests.q_lost==='find'&&player.x>=146&&player.x<=158&&player.y>=100&&player.y<=110){
      S.flags.quests.q_lost='return'; markDirty(); saveGame(false);
      (async()=>{ sfx('catch'); await say([['','You hear a tiny squeak in the reeds… a Mudskip! It was hiding from the loud festival drums.'],['Little Fen','You found it?! Mudskip, don’t scare me like that again!']]); toast('Quest updated: Return Mudskip to Little Fen in Bellybrook'); updateObjective(); })();
    }
    // trainer auto-challenge
    checkTrainerChallenge();
  }
  // NPC wander
  for(const n of npcs){
    if(n.wander&&Math.random()<dt*0.25){ const dirs=[[1,0],[-1,0],[0,1],[0,-1]]; const d=choice(dirs); const nx=n.x+d[0],ny=n.y+d[1];
      if(Math.abs(nx-n.homeX)<=3&&Math.abs(ny-n.homeY)<=3&&isWalkTile(Math.round(nx),Math.round(ny))){ n.x=nx;n.y=ny;n.dir=d[0]<0?'left':d[0]>0?'right':d[1]<0?'up':'down'; n.frame=n.frame===1?2:1; } }
  }
  // wild wander
  spawnTimer-=dt;
  if((mode==='world')&&spawnTimer<=0){ spawnTimer=1.2; spawnWildNear(); }
  for(const w of wilds){
    w.timer-=dt;
    const distP=Math.hypot(w.x-player.x,w.y-player.y);
    if(w.timer<=0){
      w.timer=rand(1.5,4);
      let tx=w.x,ty=w.y;
      const sp=SPECIES[w.sp];
      if(distP<3.5&&(sp.ty==='Wrath'||sp.ty==='Lust')&&Math.random()<0.6){ tx=player.x+rand(-1,1); ty=player.y+rand(-1,1); }
      else { tx=w.x+randi(-2,2); ty=w.y+randi(-2,2); }
      tx=clamp(tx,1,WLD.W-2); ty=clamp(ty,1,WLD.H-2);
      if(!WLD.isSolid(Math.floor(tx),Math.floor(ty))&&!townAt(Math.round(tx),Math.round(ty))){ w.tx=tx; w.ty=ty; }
    }
    const d=Math.hypot(w.tx-w.x,w.ty-w.y);
    if(d>0.05){ const sp=0.9; w.x+=(w.tx-w.x)/d*sp*dt; w.y+=(w.ty-w.y)/d*sp*dt; }
    w.frame++;
  }
}
function checkTrainerChallenge(){
  if(mode!=='world'||dialogOpen) return;
  for(const n of npcs){
    if(n.role!=='trainer') continue;
    const cd=trainerCooldown[n.tid]||0; if(performance.now()<cd) continue;
    if(Math.hypot(n.x-player.x,n.y-player.y)<=1.65){ trainerCooldown[n.tid]=performance.now()+8000; talkTrainer(n); break; }
  }
}

// ---------------- interactions ----------------
async function doInteract(){
  if(mode==='capture'){ throwOrbAction(); return; }
  if(mode!=='world'||menuOpen||shopOpen||modalOpen) return;
  if(choiceOpen){ pickChoice(choiceSel); return; }
  if(dialogOpen){ advanceDialog(); return; }
  const n=nearestNPC(); const w=nearestWild(2.4); const s=nearestSign();
  const distN=n?Math.hypot(n.x-player.x,n.y-player.y):99, distW=w?Math.hypot(w.x-player.x,w.y-player.y):99, distS=s?Math.hypot(s.x-player.x,s.y-player.y):99;
  // prefer wild if closest and clearly near
  if(w&&distW<=2.4&&distW<distN){ startCapture(w); return; }
  if(n&&distN<=1.7){ faceNPC(n); await talkNPC(n); return; }
  if(s&&distS<=1.5){ await say([['Sign',s.text]]); return; }
  // berry tree?
  const fx=Math.round(player.x),fy=Math.round(player.y);
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    if(WLD.tileAt(fx+dx,fy+dy)===T.BERRY){
      if((S.bag.berry||0)>=0){ sfx('coin'); const got=randi(1,3); S.bag.berry=(S.bag.berry||0)+got; markDirty(); saveGame(false);
        await say([['','You shook a berry tree! The wild Sinosters nearby already love you.'],['','Got '+got+' Sweetberr'+(got>1?'ies':'y')+'!']]); toast(`🫐 +${got} Sweetberries`); }
      return;
    }
  }
  if(w){ startCapture(w); }
}
function faceNPC(n){ if(Math.abs(n.x-player.x)>Math.abs(n.y-player.y)) n.dir=n.x>player.x?'right':'left'; else n.dir=n.y>player.y?'down':'up'; }
async function talkNPC(n){
  sfx('blip');
  switch(n.role){
    case 'mira': {
      const cleared=Object.keys(S.flags.temples).filter(k=>S.flags.temples[k]).length;
      if(cleared>=7&&!S.flags.finalDone) await say([['Elder Mira','Seven confessions carried home. Now go north, to the boy who broke it. Cassian is waiting for an apology — or another breaking.'],['Elder Mira','Whatever you choose there, choose it kindly. That is the whole lesson.']]);
      else if(S.flags.finalDone) await say([['Elder Mira','You did it, Warden. The Sinosters stayed. Look out there — neighbours, not monsters. I can rest my watering can.']]);
      else await say([['Elder Mira','Your partner is looking at the northern road. So am I, in my way.'],['Elder Mira', cleared===0?'Start at Brambleford — the Sloth temple, through the forest. Listen before you throw.':'Good. Keep listening. Keep feeding them. The Guardians are just waiting to be heard.']]);
      break; }
    case 'elder': {
      const next=TEMPLES.find(t=>!S.flags.temples[t.id]);
      if(next&&n.town) await say([[n.name,n.line],['Elder',`The next confession: ${next.sin} at ${next.town} — Temple of ${next.virtue}. ${next.conf}`]]);
      else await say([[n.name,n.line]]);
      break; }
    case 'shop': openShop(n.town); break;
    case 'healer': {
      const c=await showChoices([{label:'Yes, heal my party (free)'},{label:'Not right now'}]);
      if(c===0){ healParty(true); await say([['Shrine Keeper','There. Sun-warmed, berry-scented, and entirely forgiven. Go gently.']]); }
      break; }
    case 'flavor': await say([[n.name,n.line]]); break;
    case 'guardian': await talkGuardian(n.temple,true); break;
    case 'cassian': await talkCassian(); break;
    case 'trainer': await talkTrainer(n); break;
    case 'q_berry': await questBerry(n); break;
    case 'q_lost': await questLost(n); break;
    case 'q_painter': await questPainter(n); break;
    case 'q_nurse': await questNurse(n); break;
    case 'q_cook': await questCook(n); break;
    case 'q_candy': await questCandyKid(n); break;
    default: await say([[n.name,'Safe travels, Warden.']]);
  }
  updateObjective();
}
function healParty(fx=false){
  for(const m of S.party) m.hp=maxHp(m);
  if(fx) sfx('heal'); markDirty(); saveGame(false);
}
async function talkTrainer(n){
  if(dialogOpen||mode!=='world') return;
  const tr=n.trainer; faceNPC(n);
  const defeated=S.flags.trainers[n.tid];
  if(defeated){
    const c=await showChoices([{label:'Rematch! (stronger now)'},{label:'Just visiting'}]);
    if(c===0){ startBattle({name:n.name,party:tr.party.map(([nm,l])=>({sp:speciesIndex(nm),lvl:l+8})),trainer:true,tid:n.tid,quote:tr.quote+'. Again! I’ve been training!'}); }
    return;
  }
  await say([[n.name,tr.quote]]);
  const c=await showChoices([{label:'Battle!'},{label:'Not now'}]);
  if(c===0) startBattle({name:n.name,party:tr.party.map(([nm,l])=>({sp:speciesIndex(nm),lvl:l})),trainer:true,tid:n.tid});
  else trainerCooldown[n.tid]=performance.now()+6000;
}
// quests
async function questBerry(n){
  const st=S.flags.quests.q_berry;
  if(st==='done'){ await say([[n.name,'Your berries made the whole orchard proud.']]); return; }
  if(st==='giveback'){
    if((S.bag.berry||0)>=3){ S.bag.berry-=3; S.bag.tonic=(S.bag.tonic||0)+2; S.money+=300; S.flags.quests.q_berry='done'; markDirty(); saveGame(false); sfx('coin');
      await say([[n.name,'Three Sweetberries! The orchard festival is saved, Warden. Take these tonics — and 300 Shards from the jam stall.'],['','Quest complete: A Berry Basket']]); toast('🎁 Quest reward: 2 Sun Tonics + ◆300'); }
    else await say([[n.name,`You need 3 Sweetberries in your bag (you have ${S.bag.berry||0}). Berry trees near Brambleford. Shake often!`]]);
    return;
  }
  S.flags.quests.q_berry='giveback'; markDirty(); saveGame(false);
  await say([[n.name,'Oh! A Warden! The Brambleford festival jam needs 3 Sweetberries and my basket is tragic.'],['Berry Bram','Bring me 3 from your bag — press E on a berry tree with pink berries. I’ll pay in tonics!'],['','New quest: A Berry Basket — collect 3 Sweetberries, then return.']]);
}
async function questLost(n){
  const st=S.flags.quests.q_lost;
  if(st==='done'){ await say([[n.name,'Mudskip supervises my homework now. Best supervisor. (He eats it, but still.)']]); return; }
  if(st==='return'){ S.flags.quests.q_lost='done'; S.bag.gorb=(S.bag.gorb||0)+1; markDirty(); saveGame(false); sfx('catch');
    await say([[n.name,'MUDSKIP! You found him in the marsh reeds? Thank you!!'],['Little Fen','Take this Golden Orb — Dad says a real Warden should have it.'],['','Quest complete: The Lost Sinoster']]); toast('🎁 +1 Golden Orb'); return; }
  S.flags.quests.q_lost='find'; markDirty(); saveGame(false);
  await say([[n.name,'My Mudskip got scared by the festival drums and hid in the marsh east of town!'],['Little Fen','Look in the tall grass by the boardwalk — around the reeds far east. He squeaks when someone kind is near. (That’s you!)'],['','New quest: The Lost Sinoster — search the marsh east of Bellybrook.']]);
}
async function questPainter(n){
  const st=S.flags.quests.q_painter;
  if(st==='done'){ await say([[n.name,'The Bubblet portrait now watches over the harbour. Best model.']]); return; }
  const idx=speciesIndex('Bubblet');
  if(S.dex.caught[idx]){ S.flags.quests.q_painter='done'; S.bag.vorb=(S.bag.vorb||0)+1; S.money+=400; markDirty(); saveGame(false); sfx('coin');
    await say([[n.name,'You’ve bound a Bubblet! Let me sketch it from your Sinodex notes — look at those bubble thoughts!'],['Painter Sia','Here: a Verdant Orb and 400 Shards for the sitting fee.'],['','Quest complete: Model Citizen']]); toast('🎁 +1 Verdant Orb, ◆400'); return; }
  S.flags.quests.q_painter='show'; markDirty(); saveGame(false);
  await say([[n.name,'I’m painting “Thoughts of the Lake” but my model keeps not existing.'],['Painter Sia','Bind a Bubblet from Mirrorlake (Envy fish, lakeside grass) and show me your Sinodex — metaphorically. Then I’ll pay!'],['','New quest: Model Citizen — bind a Bubblet.']]);
}
async function questNurse(n){
  const st=S.flags.quests.q_nurse;
  if(st==='done'){ await say([[n.name,'The ash-fever clinic is fully stocked, thanks to you.']]); return; }
  if((S.bag.tonic||0)>=2){ S.bag.tonic-=2; S.bag.elixir=(S.bag.elixir||0)+1; S.flags.quests.q_nurse='done'; markDirty(); saveGame(false); sfx('heal');
    await say([[n.name,'Two Sun Tonics for the clinic — you’re a lifesaver, properly. Take a Dawn Elixir, Warden-grade.'],['','Quest complete: Ashfall Remedy']]); toast('🎁 +1 Dawn Elixir'); return; }
  S.flags.quests.q_nurse='show'; markDirty(); saveGame(false);
  await say([[n.name,'Ash fever season again, and my tonic shelf is bare.'],['Nurse Asha','If you can spare 2 Sun Tonics, the clinic (and my gratitude) will carry them far.'],['','New quest: Ashfall Remedy — bring 2 Sun Tonics.']]);
}
async function questCook(n){
  const st=S.flags.quests.q_cook;
  if(st==='done'){ await say([[n.name,'The Capital Stew won. There is a berry in every bowl and a smile in every spoonful.']]); return; }
  if((S.bag.gberry||0)>=1){ S.bag.gberry-=1; S.bag.morb=(S.bag.morb||0)+1; S.flags.quests.q_cook='done'; markDirty(); saveGame(false); sfx('coin');
    await say([[n.name,'A GOLDEN Sweetberry! For the Capital Stew! Director, we’re saved!'],['Cook Marisol','Take this Mirror Orb MK-II from the royal stores. Catch something worthy.'],['','Quest complete: The Golden Stew']]); toast('🎁 +1 Mirror Orb MK-II'); return; }
  S.flags.quests.q_cook='show'; markDirty(); saveGame(false);
  await say([[n.name,'The Capital Stew needs ONE Golden Sweetberry and the royal tree is being dramatic (not fruiting).'],['Cook Marisol','They drop, rarely, from berry trees in the far groves — or the Gildhaven market stocks them when it can. Bring me one!'],['','New quest: The Golden Stew — bring a Golden Sweetberry.']]);
}
async function questCandyKid(n){
  const st=S.flags.quests.q_candy;
  const total=Object.values(S.candy).reduce((a,b)=>a+b,0);
  if(st==='done'){ await say([[n.name,'I traded your treats to a Harecopper... I mean, a merchant. I’m rich in snacks now.']]); return; }
  if(total>=3){
    // consume 3 from any species
    let need=3; for(const k of Object.keys(S.candy)){ const take=Math.min(need,S.candy[k]); S.candy[k]-=take; need-=take; if(!need)break; }
    S.bag.gorb=(S.bag.gorb||0)+1; S.flags.quests.q_candy='done'; markDirty(); saveGame(false); sfx('coin');
    await say([[n.name,'You have Treats?! REAL Sinoster treats?!'],['Little Pippa','I’ll trade you my Golden Orb — it’s been in my drawer since forever and it jingles!'],['','Quest complete: Snack Economics']]); toast('🎁 +1 Golden Orb'); return;
  }
  S.flags.quests.q_candy='show'; markDirty(); saveGame(false);
  await say([[n.name,'Are those Sinoster Treats in your pocket? Pippa needs THREE for a very important trade.'],['Little Pippa','Every Sinoster you bind drops a Treat for its kind. Bind a few — then come back!'],['','New quest: Snack Economics — collect 3 Treats (bind wild Sinosters).']]);
}

// ---------------- guardians / final ----------------
async function talkGuardian(tp,isFirst=true){
  const cleared=S.flags.temples[tp.id];
  if(cleared){
    const c=await showChoices([{label:'Rematch the Guardian (Lv +5)'},{label:'Listen quietly'}]);
    if(c===0) startBattle({name:tp.battleName,party:[{sp:speciesIndex(tp.guardian),lvl:tp.lvl+5}],guardian:tp,rematch:true});
    else await say([[tp.battleName,`“${tp.virtue}, carried openly. That is the whole trick, little Warden.”`]]);
    return;
  }
  faceNPC(npcs.find(n=>n.role==='guardian'&&n.temple===tp)||{x:player.x,y:player.y});
  await say([
    [tp.battleName,`You smell like berries and apologies, Warden. Rare. This temple is ${tp.virtue}'s — and I am what ${tp.sin} became, waiting.`],
    [tp.battleName,tp.conf],
    [tp.battleName,'A shadow cannot be beaten. It can only be carried. So carry this: show me a party that does not flinch.'],
  ]);
  const c=await showChoices([{label:`Face ${tp.battleName}`},{label:'Prepare first (heal & level up)'}]);
  if(c===0){
    // adaptive level within band so any order is fair but bosses stay bossy
    const alive=S.party.filter(m=>m.hp>0); const avg=alive.length?alive.reduce((a,m)=>a+m.lvl,0)/alive.length:5;
    const lvl=clamp(Math.round(avg+3),tp.lvl-3,tp.lvl+6);
    startBattle({name:tp.battleName,party:[{sp:speciesIndex(tp.guardian),lvl}],guardian:tp});
  }
}
async function talkCassian(){
  const cleared=Object.keys(TEMPLES).filter(t=>S.flags.temples[t.id]).length;
  if(S.flags.finalDone){ await say([['Cassian','The Mirror is mended and I am… only a man, now. It is a relief I cannot describe.'],['Cassian','Walk the far north shore, Warden. Something kind is waiting to be met properly.']]); return; }
  if(cleared<7){ await say([['Cassian','Seven confession shards, child. You carry… '+(cleared)+' I carry all mine, in the crown.'],['Cassian','Earn the seven Virtues at their temples. Then come and finish my sentence.']]); return; }
  await say([
    ['Cassian','213 years I sat here being young, powerful, and entirely wrong.'],
    ['Cassian','I wished the Virtues would obey me. They obeyed — by becoming their shadows. And every shadow in Avelia is partly my fault.'],
    ['Cassian','The Hollow King is all of it in one body: Pride over Gluttony over Envy over… me. If you must fight it, fight kindly.'],
  ]);
  const c=await showChoices([{label:'✦ Absolve him — face the Hollow King with mercy'},{label:'◈ Shatter the Mirror again — face it with power'}]);
  const modeChoice=c===0?'absolve':'shatter';
  startBattle({name:'The Hollow King',party:[{sp:speciesIndex('Hollowking'),lvl:68}],final:modeChoice});
}
async function afterGuardianWin(tp){
  S.flags.temples[tp.id]=true; markDirty();
  await say([
    [tp.battleName,`“${tp.sin}… heard. At last.”`],
    [tp.battleName,`Take the Confession Shard of ${tp.virtue}. Carry ${tp.sin} openly now — feed it, name it, or it grows back teeth.`],
    ['','You received the '+tp.reward+'! ('+Object.values(S.flags.temples).filter(Boolean).length+'/7)'],
    ['Shrine Keeper','The temple light mends your party too. Rest a moment, Warden.'],
  ]);
  healParty(true); sfx('heal'); saveGame(false); updateObjective();
}
async function afterFinalWin(how){
  S.flags.finalDone=true; if(how==='shatter') S.flags.shattered=true;
  S.bag.morb=(S.bag.morb||0)+3; S.money+=5000; markDirty();
  if(how==='absolve'){
    await say([
      ['Cassian','…Absolution. You would offer that to ME?'],
      ['','The Hollow King kneels. Its crown becomes seven small lights and settles, gently, onto the shoulders of everything you have ever bound.'],
      ['Cassian','The Mirror knits. The Sinosters stay — animals, neighbours, partners. Feelings carried openly. Thank you. Thank you.'],
    ]);
  } else {
    await say([
      ['Cassian','Again?! You broke it AGAIN? …Then listen, Warden: a second Avelia opens beyond the glass, and the shadows there are bolder.'],
      ['','The Mirror splits sideways. Dark water, bright monsters. The world continues — in two directions at once.'],
      ['Cassian','Free play, Warden. Both worlds. Catch kindly in both.'],
    ]);
  }
  // Cassivane joins as a bound partner gift on Absolve; on Shatter it roams the Sanctum
  if(how==='absolve'){
    const inst=createInst(speciesIndex('Cassivane'),60); addCaught(inst,true);
    await say([['','Cassian’s shadow separates from him — small, crowned, and trembling. It chooses to ride on YOUR shoulder instead.'],['','Cassivane was bound to your party!']]);
  }
  await modal(S.flags.shattered?'★ THE MIRROR SPLIT — FREE PLAY ★':'★ THE MIRROR IS MENDED — FREE PLAY ★',
    `<p>You finished the story of Sinosters!</p><p>🎁 +3 Mirror Orb MK-II · ◆ 5,000 Shards</p><p>Postgame open: secret Sinosters roam Avelia. <b>Reflectra</b>, Mother of Mirrors, waits at the Sanctum for Wardens with all 7 Virtues. Complete the Sinodex (72) to become a true Mirror Warden.</p>`,[{label:'Keep Wandering ✦',value:true}]);
  wilds=wilds.filter(w=>!w.special); spawnTimer=0; saveGame(false); updateObjective();
}

// ---------------- capture ----------------
function startCapture(w){
  if(mode!=='world'||dialogOpen||menuOpen) return;
  mode='capture'; unlockAudio();
  capture={target:w, attempts:0, fed:0, busy:false, ringT:rand(0,6), time:0, screenShake:0,
    perfectR:0, ringR:0, proj:0, projEmoji:'🔮', projFrom:{x:cssW/2,y:cssH-40}};
  $('captureUI').classList.remove('hidden'); $('touchControls').classList.add('hidden');
  const sp=SPECIES[w.sp];
  $('capName').textContent=`Wild ${sp.n} · Lv ${w.lvl}${w.shiny?' ✦ SHINY':''}`;
  updateCaptureBtns(); sfx('blip');
  startMusic('over');
}
function endCapture(){
  capture=null; mode='world'; $('captureUI').classList.add('hidden');
  if(isTouchDevice()) $('touchControls').classList.remove('hidden'); else $('touchControls').classList.add('hidden');
  updateObjective();
}
function bestOrb(){
  for(const o of ['morb','gorb','vorb','orb']) if((S.bag[o]||0)>0) return o;
  return null;
}
function updateCaptureBtns(){
  if(!capture) return;
  $('berryCount').textContent=`×${S.bag.berry||0} (G:${S.bag.gberry||0})`;
  const orb=bestOrb();
  $('btnThrow').textContent=orb?`◉ THROW ${ITEMS[orb].n.toUpperCase()} (×${S.bag[orb]})`:'◉ NO ORBS!';
  $('capHint').textContent = orb?`Feed a berry (🫐), time the throw for the gold ring! Orb: ${ITEMS[orb].n}`:'You have no Mirror Orbs! Buy more in any town shop.';
}
async function feedBerry(golden=false){
  if(!capture||capture.busy) return;
  const key=golden?'gberry':'berry';
  if((S.bag[key]||0)<=0){ toast(golden?'No Golden Sweetberries!':'No Sweetberries! Shake pink berry trees.'); sfx('hurt'); return; }
  capture.busy=true; S.bag[key]--; capture.fed+=golden?1.6:1; capture.ringSlowUntil=performance.now()+5000;
  sfx('throw'); capture.projEmoji=golden?'✨':'🫐'; capture.proj=0.01;
  capture.projFrom={x:cssW*0.18,y:cssH*0.82};
  const iv=setInterval(()=>{ if(!capture){clearInterval(iv);return;} capture.proj+=0.06; if(capture.proj>=1){ clearInterval(iv); capture.proj=0; capture.busy=false; sfx('heal'); updateCaptureBtns(); } },30);
  markDirty();
}
async function throwOrbAction(){
  if(!capture||capture.busy) return;
  const orb=bestOrb();
  if(!orb){ toast('No Mirror Orbs! Visit a shop.'); sfx('hurt'); return; }
  capture.busy=true; capture.attempts++; S.bag[orb]--; updateCaptureBtns(); markDirty();
  sfx('throw'); capture.projEmoji='🔮'; capture.proj=0.01; capture.projFrom={x:cssW*0.5,y:cssH*0.9};
  await new Promise(res=>{ const iv=setInterval(()=>{ if(!capture){clearInterval(iv);res();return;} capture.proj+=0.07; if(capture.proj>=1){clearInterval(iv);res();} },28); });
  if(!capture) return; capture.proj=0;
  const w=capture.target, sp=SPECIES[w.sp];
  const stage=sp.evo?0:(SPECIES.some(s=>s.evo===sp.n)?1:2);
  let base=clamp(230-sp.rar*42-stage*34-(w.lvl>50?18:0),42,225)/255;
  const ratio=capture.ringR/Math.max(1,capture.perfectR);
  let ringMult=ratio<=1.08?2.3:ratio<=1.25?1.7:ratio<=1.5?1.25:0.7;
  let rating=ratio<=1.08?'EXCELLENT!':ratio<=1.25?'Great':ratio<=1.5?'Nice':'…';
  const chance=clamp(base*ringMult*(1+capture.fed*0.38)*ORB_BONUS[orb]*(w.special?0.45:1),0.02,0.97);
  const success=Math.random()<chance;
  // shake animation
  for(let i=0;i<3;i++){ sfx('shake'); capture.screenShake=1; await sleep(420); capture.screenShake=0;
    if(!success&&i===2) break; await sleep(160); if(!capture) return; }
  if(success){
    sfx('catch'); const tgt=w;
    endCaptureSilentKeepTarget();
    await onCaught(tgt,rating);
  } else {
    sfx('flee'); showCaptureInfoBig(`Broke free! (${rating})`);
    capture.screenShake=1; setTimeout(()=>{ if(capture) capture.screenShake=0; },350);
    capture.busy=false;
    // flee chance for rare/jumpy after several attempts
    const sp2=SPECIES[capture.target.sp];
    if(capture.attempts>=5&&sp2.rar>=2&&Math.random()<0.35){
      const nm=sp2.n; const fleeing=capture.target;
      endCapture(); wilds=wilds.filter(x=>x!==fleeing);
      toast(`${nm} bolted into Avelia… it may return.`);
      await say([['',`${nm} escaped the attention of your throw and vanished. Rare Sinosters get away — feed more berries next time.`]]);
    }
    updateCaptureBtns();
    saveGame(false);
  }
}
function showCaptureInfoBig(txt){ $('capName').textContent=txt; }
function endCaptureSilentKeepTarget(){ const w=capture.target; capture=null; mode='world'; $('captureUI').classList.add('hidden'); if(isTouchDevice()) $('touchControls').classList.remove('hidden'); return w; }
async function onCaught(w,rating){
  const sp=SPECIES[w.sp];
  S.dex.seen[w.sp]=true; S.dex.caught[w.sp]=true;
  S.candy[w.sp]=(S.candy[w.sp]||0)+(sp.rar>=3?3:sp.rar===2?2:1);
  const inst=createInst(w.sp,w.lvl); inst.shiny=w.shiny;
  const firstCaught=!S._caughtBefore?.[w.sp]; S._caughtBefore=S._caughtBefore||{}; const wasFirst=!Object.values(S.dex.caught).filter(Boolean).length||true;
  addCaught(inst,false);
  wilds=wilds.filter(x=>x!==w);
  sfx('catch'); saveGame(false);
  const xpGain=Math.round(w.lvl*24+sp.bs[0]*1.2);
  await say([
    ['','✦ Gotcha! '+sp.n+' was bound!'+(rating==='EXCELLENT!'?' EXCELLENT throw!':'')],
    ['',sp.dex],
    ['',`Bound to your party. +${xpGain} XP to every Sinoster. +${sp.rar>=3?3:sp.rar===2?2:1} ${sp.n} Treat(s) 🍬`],
  ]);
  await grantXP(xpGain,true);
  await checkEvolutions();
  updateObjective(); saveGame(false);
}
function addCaught(inst,silent=false){
  if(S.party.length<6) S.party.push(inst); else { S.box.push(inst); if(!silent) setTimeout(()=>toast(`${SPECIES[inst.sp].n} went to the Harmony Box (party full)`),50); }
  if(!S.flags.partnerUid&&S.party.length===1) S.flags.partnerUid=inst.uid;
  markDirty();
}
// ---------------- xp / evolution ----------------
function xpNext(lvl){ return (lvl+1)**3; }
async function grantXP(amount,fromCatch=false){
  const events=[];
  for(const m of S.party){
    if(m.hp<=0) continue;
    m.xp+=amount;
    while(m.lvl<100&&m.xp>=xpNext(m.lvl)){
      const oldMax=maxHp(m); m.lvl++; const nm=maxHp(m); m.hp+=nm-oldMax;
      events.push(`${SPECIES[m.sp].n} grew to Lv ${m.lvl}!`);
    }
  }
  if(events.length){ sfx('level'); for(const e of events) toast('⬆ '+e,3600); await sleep(500); }
  markDirty();
}
async function checkEvolutions(){
  for(const m of [...S.party]){
    const sp=SPECIES[m.sp];
    if(sp.evo&&m.lvl>=sp.el){
      const ni=speciesIndex(sp.evo); const nsp=SPECIES[ni]; const ratio=m.hp/maxHp(m);
      m.sp=ni; m.hp=Math.max(1,Math.round(maxHp(m)*clamp(ratio,0.15,1)));
      sfx('evolve'); markDirty(); saveGame(false);
      await modal('✦ EVOLUTION!',`<img src="${monsterURL(nsp)}" style="width:140px;image-rendering:pixelated" alt="${nsp.n}"><p><b>${sp.n}</b> evolved into <b>${nsp.n}</b>!</p><p>${nsp.dex}</p>`,[{label:'Brilliant! ★',value:true}]);
      S.dex.seen[ni]=true;
    }
  }
}

// ---------------- battle ----------------
function makeEnemyInst(def){ const inst=createInst(def.sp,def.lvl); inst.hp=maxHp(inst); return inst; }
function enemyAIChoose(moves){ let best=null,bs=-1; for(const mv of moves){ const sc=mv.pow+Math.random()*28; if(sc>bs){bs=sc;best=mv;} } return best||moves[0]; }
async function startBattle(cfg){
  if(mode==='battle') return;
  unlockAudio();
  const isFinal=!!cfg.final, isGuard=!!cfg.guardian;
  battle={ cfg, enemyParty:cfg.party.map(p=>makeEnemyInst(p)), eIndex:0, busy:true, over:false, secondWind:false };
  // if final boss, give it a second wind phase using Cassivane after Hollowking at 50% story flavor? Keep single epic boss + heals.
  setBattleBackground(isFinal?'night':(biomeAtTile(Math.round(player.x),Math.round(player.y))==='ash'?'ash':''));
  battle.enemy=battle.enemyParty[0];
  battle.activeIdx=S.party.findIndex(m=>m.hp>0);
  if(battle.activeIdx<0){ healParty(true); battle.activeIdx=0; }
  mode='battle';
  $('hud').classList.add('hidden'); $('objectiveBar').classList.add('hidden'); $('touchControls').classList.add('hidden');
  $('battleScreen').classList.remove('hidden');
  $('captureUI').classList.add('hidden');
  renderBattleAll();
  sfx('hit'); startMusic('battle');
  await battleMsg(cfg.trainer?`${cfg.name} wants to battle!`:`${cfg.name} — a Guardian of ${cfg.guardian?cfg.guardian.sin:'the Mirror'}!`);
  battle.busy=false; battlePrompt();
}
function setBattleBackground(kind){ const b=$('battleScreen'); b.classList.toggle('ash',kind==='ash'); b.classList.toggle('night',kind==='night'); }
function renderBattleAll(){
  const e=battle.enemy, p=S.party[battle.activeIdx];
  $('bgSprite').src=monsterURL(SPECIES[e.sp]); $('playerSpriteImg').src=monsterURL(SPECIES[p.sp]);
  $('bgNamePlate').textContent=`${SPECIES[e.sp].n} ${SPECIES[e.sp].ty==='Pure'?'✦':''}`;
  $('pgNamePlate').textContent=`${SPECIES[p.sp].n} Lv ${p.lvl}`;
  $('bgHpTag').textContent=`Lv ${e.lvl}`; $('pgHpTag').textContent=`Lv ${p.lvl}`;
  updateHpBars(); showBattleMenu('main');
}
function updateHpBars(){
  if(!battle) return; const e=battle.enemy,p=S.party[battle.activeIdx];
  const ep=e.hp/maxHp(e)*100, pp=p.hp/maxHp(p)*100;
  const ef=$('bgHpFill'), pf=$('pgHpFill');
  ef.style.width=clamp(ep,0,100)+'%'; pf.style.width=clamp(pp,0,100)+'%';
  ef.className='hpFill'+(ep<25?' low':ep<55?' mid':''); pf.className='hpFill'+(pp<25?' low':pp<55?' mid':'');
  $('bgHpText').textContent=''; $('pgHpText').textContent=`HP ${Math.max(0,Math.ceil(p.hp))}/${maxHp(p)}`;
}
function battleSay(txt){ $('battleText').textContent=txt; }
async function battleMsg(txt){ const el=$('battleMsg'); el.textContent=txt; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); await sleep(1050); }
function showBattleMenu(which){
  $('battleMenu').classList.toggle('stacked',which!=='main');
  $('battleBtns').classList.toggle('hidden',which!=='main');
  $('moveBtns').classList.toggle('hidden',which!=='moves');
  $('battlePartyList').classList.toggle('hidden',which!=='party');
  $('battleBagList').classList.toggle('hidden',which!=='bag');
  if(which==='main'){ battleSay(`What should ${SPECIES[S.party[battle.activeIdx].sp].n} do?`); }
  if(which==='moves') renderMoves();
  if(which==='party') renderBattleParty();
  if(which==='bag') renderBattleBag();
}
function renderMoves(){
  const p=S.party[battle.activeIdx]; const wrap=$('moveBtns'); wrap.innerHTML='';
  for(const mv of movesFor(p)){
    const b=document.createElement('button'); b.className='moveBtn'; b.style.background=TYPE_COLORS[mv.ty]||'#fff';
    b.innerHTML=`${mv.n}<small>${mv.ty} · Pow ${mv.pow||'—'} · PP ${mv.pp} · ${mv.d}</small>`;
    b.onclick=()=>playerMove(mv); wrap.appendChild(b);
  }
  const back=document.createElement('button'); back.className='moveBtn'; back.textContent='← Back'; back.style.background='#fff7e0';
  back.onclick=()=>{ sfx('blip'); showBattleMenu('main'); }; wrap.appendChild(back);
  battleSay(`Choose a move for ${SPECIES[p.sp].n}!`);
}
function renderBattleParty(){
  const wrap=$('battlePartyList'); wrap.innerHTML='';
  S.party.forEach((m,i)=>{
    const s=SPECIES[m.sp]; const b=document.createElement('button'); b.className='monRow'+(m.hp<=0?' dim':'');
    b.innerHTML=`<img src="${monsterURL(s)}" alt="${s.n}"><span><b>${s.n}</b> Lv ${m.lvl} ${typeBadge(s.ty)} ${s.ty2?typeBadge(s.ty2):''}<br>HP ${Math.max(0,Math.ceil(m.hp))}/${maxHp(m)}</span>`;
    b.onclick=async()=>{ if(!battle||battle.busy&&!battle.awaitingSwitch) return; if(m.hp<=0){ toast('Fainted Sinosters need a shrine or Tonic.'); return; } if(i===battle.activeIdx){ if(!battle.awaitingSwitch) showBattleMenu('main'); return; }
      const wasForced=!!battle.awaitingSwitch; battle.awaitingSwitch=false; battle.busy=true;
      battleSay(`Go, ${s.n}!`); sfx('select'); await sleep(650);
      battle.activeIdx=i; renderBattleAll();
      if(wasForced){ battle.busy=false; battleSay(`What should ${s.n} do?`); showBattleMenu('main'); return; }
      battle.busy=true; await enemyTurn(); await afterActionChecks(); };
    wrap.appendChild(b);
  });
  if(!battle.awaitingSwitch){ const back=document.createElement('button'); back.className='moveBtn'; back.textContent='← Back'; back.onclick=()=>showBattleMenu('main'); wrap.appendChild(back); }
}
function renderBattleBag(){
  const wrap=$('battleBagList'); wrap.innerHTML='';
  const opts=[['tonic','Sun Tonic (+80 HP)'],['elixir','Dawn Elixir (full)']];
  for(const [k,label] of opts){
    const b=document.createElement('button'); b.className='moveBtn'; b.textContent=`${label} ×${S.bag[k]||0}`;
    b.onclick=async()=>{ if((S.bag[k]||0)<=0){ toast('None left! Buy more in town.'); return; }
      S.bag[k]--; const p=S.party[battle.activeIdx]; p.hp=clamp(p.hp+(k==='elixir'?9999:80),0,maxHp(p)); sfx('heal'); markDirty(); updateHpBars();
      battle.busy=true; showBattleMenu('main'); battleSay(`${SPECIES[p.sp].n} was healed!`); await sleep(800); await enemyTurn(); };
    wrap.appendChild(b);
  }
  const back=document.createElement('button'); back.className='moveBtn'; back.textContent='← Back'; back.onclick=()=>showBattleMenu('main'); wrap.appendChild(back);
}
function battlePrompt(){ if(!battle||battle.over) return; battle.busy=false; showBattleMenu('main'); }
function damageCalc(move,attInst,defInst){
  const isStab=SPECIES[attInst.sp].ty===move.ty||SPECIES[attInst.sp].ty2===move.ty;
  const atk=statOf(attInst,'atk'), df=statOf(defInst,'def');
  let mult=typeMult(move.ty,SPECIES[defInst.sp].ty);
  if(SPECIES[defInst.sp].ty2) mult*=typeMult(move.ty,SPECIES[defInst.sp].ty2);
  if(mult>2.2) mult=2.2;
  let dmg=(((2*attInst.lvl/5+2)*move.pow*Math.max(1,atk)/Math.max(1,df))/50+2)*(isStab?1.25:1)*mult*rand(0.88,1.12);
  if(Math.random()<0.06) dmg*=1.5;
  return {dmg:Math.max(1,Math.round(dmg)),mult};
}
async function useMove(attInst,defInst,move,attIsPlayer){
  const attName=SPECIES[attInst.sp].n, defName=SPECIES[defInst.sp].n;
  const spriteEl=$(attIsPlayer?'playerSpriteImg':'bgSprite');
  spriteEl.classList.remove('lunge'); void spriteEl.offsetWidth; spriteEl.classList.add('lunge');
  if(Math.random()*100>move.acc){ battleSay(`${attName} used ${move.n}… but missed!`); sfx('hurt'); await sleep(800); return; }
  if(move.kind==='heal'){
    const amt=Math.round(maxHp(attInst)*0.35); attInst.hp=clamp(attInst.hp+amt,0,maxHp(attInst)); sfx('heal');
    battleSay(`${attName} used ${move.n}! Recovered ${amt} HP.`); updateHpBars(); await sleep(850); return;
  }
  const {dmg,mult}=damageCalc(move,attInst,defInst);
  defInst.hp=Math.max(0,defInst.hp-dmg);
  if(move.kind==='drain'){ attInst.hp=clamp(attInst.hp+Math.round(dmg*0.5),0,maxHp(attInst)); }
  const defEl=$(attIsPlayer?'bgSprite':'playerSpriteImg'); defEl.classList.remove('hit'); void defEl.offsetWidth; defEl.classList.add('hit');
  sfx(mult>1.25?'super':mult<0.85?'hurt':'hit');
  updateHpBars();
  let extra='';
  if(mult>=1.6) extra=' It was super effective!';
  else if(mult<=0.65) extra=' It wasn’t very effective…';
  else if(mult>1.2) extra=' Effective!';
  battleSay(`${attName} used ${move.n}! ${dmg} damage.${extra}`);
  if(mult>=1.6) await battleMsg('SUPER EFFECTIVE!');
  await sleep(950);
}
async function playerMove(mv){
  if(!battle||battle.busy||battle.over) return;
  battle.busy=true; $('moveBtns').classList.add('hidden'); $('battleBtns').classList.add('hidden');
  const p=S.party[battle.activeIdx], e=battle.enemy;
  // speed order (Let's Go-ish snappy turns)
  const pSpd=statOf(p,'spd'), eSpd=statOf(e,'spd');
  if(pSpd>=eSpd){
    await useMove(p,e,mv,true);
    if(e.hp>0){ await enemyTurn(); }
  } else {
    await enemyTurn(true);
    if(e.hp>0&&p.hp>0){ await useMove(p,e,mv,true); if(p.hp<=0){ await handlePlayerFaint(); return; } }
  }
  await afterActionChecks();
}
async function enemyTurn(fromSpeed=false){
  if(!battle||battle.over||battle.awaitingSwitch) return;
  const e=battle.enemy, p=S.party[battle.activeIdx];
  if(e.hp<=0||p.hp<=0) return;
  const mv=enemyAIChoose(movesFor(e));
  await useMove(e,p,mv,false);
  if(p.hp<=0){ await handlePlayerFaint(); }
}
async function handlePlayerFaint(){
  const p=S.party[battle.activeIdx];
  await battleMsg(`${SPECIES[p.sp].n} fainted!`);
  const alive=S.party.findIndex(m=>m.hp>0);
  if(alive<0){ await endBattle(false); return; }
  battle.awaitingSwitch=true; battle.busy=false;
  battleSay('Choose your next Sinoster!');
  showBattleMenu('party');
  // The party-list click handler performs the forced switch and resumes play.
}
async function afterActionChecks(){
  if(!battle||battle.over||battle.awaitingSwitch) return;
  const e=battle.enemy, p=S.party[battle.activeIdx];
  if(e.hp<=0){ await handleEnemyFaint(); return; }
  if(p.hp<=0){ await handlePlayerFaint(); return; }
  battle.busy=false; showBattleMenu('main');
}
async function handleEnemyFaint(){
  battle.over=true; const e=battle.enemy;
  await battleMsg(`${SPECIES[e.sp].n} fainted!`);
  const xpGain=Math.round(e.lvl*30+SPECIES[e.sp].bs[0]*1.8);
  const totalLv=S.party.reduce((a,m)=>a+m.lvl,0);
  let money=0;
  if(battle.cfg.trainer){ money=randi(180,420)+battle.cfg.party.length*120; S.flags.trainers[battle.cfg.tid]=true; }
  if(battle.cfg.guardian&&!battle.cfg.rematch) money=3000;
  if(battle.cfg.final) money=5000;
  S.money+=money;
  // candies
  const cGain=SPECIES[e.sp].rar>=3?4:SPECIES[e.sp].rar===2?3:2;
  S.candy[e.sp]=(S.candy[e.sp]||0)+cGain;
  // trash loot chance
  if(Math.random()<0.35){ S.bag.shard=(S.bag.shard||0)+1; }
  const cfg=battle.cfg;
  await endBattle(true,{xpGain,money,cGain,cfg});
}
async function endBattle(won,rewards=null){
  const cfg=battle?.cfg; const softExit=!!battle?.softExit;
  battle=null; $('battleMenu').classList.add('hidden');
  $('battleScreen').classList.add('hidden');
  mode='world'; battle=null;
  $('hud').classList.remove('hidden'); $('objectiveBar').classList.remove('hidden');
  if(isTouchDevice()&&playStarted) $('touchControls').classList.remove('hidden');
  startMusic('over');
  if(won&&rewards){
    const lines=[];
    if(rewards.money) lines.push(`Won ◆${rewards.money} Shards!`);
    lines.push(`+${rewards.xpGain} XP to every Sinoster. +${rewards.cGain} Treat(s) for the defeated kind.`);
    // grant xp before modal text popups
    await grantXP(rewards.xpGain);
    if(cfg?.trainer){ S.flags.trainers[cfg.tid]=true; }
    markDirty(); saveGame(false);
    await modal(won?'★ VICTORY! ★':'', lines.join('<br>')+(Math.random()<0?'':'<br><span style="opacity:.75;font-size:20px">Every party member shares XP — the Let’s-Go Warden way.</span>'),[{label:'Onward! ▶',value:true}]);
    await checkEvolutions();
    if(cfg?.guardian&&!cfg.rematch){ await afterGuardianWin(cfg.guardian); }
    else if(cfg?.final){ await afterFinalWin(cfg.final); }
    else if(cfg?.trainer){ const tname=cfg.name; setTimeout(()=>toast(`${tname} will want a rematch later — they’re training!`),300); }
    // post-battle heal check: if whole party fainted handled below
  }
  if(!won&&softExit){ toast('Got away safely.'); }
  else if(!won){
    // whiteout: wake at nearest town shrine, healed, small kindness (no harsh penalty)
    await fade(true);
    const t=nearestTown(player.x,player.y); player.x=t.x; player.y=t.y+1; player.dir='down';
    partnerTrail=[];
    healParty(true);
    await fade(false);
    await say([['','You blacked out… and woke at the '+t.name+' shrine, party healed and promises made. Rest a little. The road will wait.']]);
    lastTownId=t.id; $('locName').textContent=t.name;
  }
  saveGame(false); updateObjective();
  // re-show only if still in world
  $('battleScreen').classList.add('hidden');
}
function nearestTown(x,y){ let best=TOWNS[0],bd=1e9; for(const t of TOWNS){ const d=Math.hypot(t.x-x,t.y-y); if(d<bd){bd=d;best=t;} } return best; }
document.querySelectorAll('[data-bact]').forEach(b=>b.addEventListener('click',async()=>{
  if(!battle||battle.busy) return; sfx('blip'); const a=b.dataset.bact;
  if(a==='fight') showBattleMenu('moves');
  else if(a==='party') showBattleMenu('party');
  else if(a==='bag') showBattleMenu('bag');
  else if(a==='run'){
    if(battle.cfg.trainer||battle.cfg.guardian||battle.cfg.final){ battleSay(battle.cfg.final?'There is no running from the Mirror.':'Your opponent won’t let you run!'); sfx('hurt'); return; }
    battle.busy=true; battleSay('Got away safely!'); await sleep(700); battle.softExit=true; await endBattle(false);
  }
}));
// Run is prevented vs trainers/guardians/final (classic rule); softExit path kept for any future wild enemy battles.

// ---------------- menu / shop ----------------
let menuTab='party';
function openMenu(tab='party'){ if(mode==='battle'||mode==='capture'||mode==='partner'||mode==='shop')return; menuOpen=true; menuTab=tab; $('menuScreen').classList.remove('hidden'); renderMenu(); sfx('blip'); }
function closeMenu(){ menuOpen=false; $('menuScreen').classList.add('hidden'); }
function renderMenu(){
  document.querySelectorAll('.mtab').forEach(b=>b.classList.toggle('active',b.dataset.tab===menuTab));
  const c=$('menuContent');
  if(menuTab==='party') renderPartyTab(c);
  else if(menuTab==='dex') renderDexTab(c);
  else if(menuTab==='bag') renderBagTab(c);
  else if(menuTab==='map') renderMapTab(c);
  else if(menuTab==='quests') renderQuestsTab(c);
  else if(menuTab==='save') renderSaveTab(c);
}
function monRowHTML(m,i,opts={}){
  const s=SPECIES[m.sp];
  return `<button class="monRow ${m.hp<=0?'dim':''}" data-mon="${i}"><img src="${monsterURL(s)}" alt="${s.n}"><span style="flex:1"><b>${s.n}</b> Lv ${m.lvl} ${typeBadge(s.ty)}${s.ty2?' '+typeBadge(s.ty2):''} ${m.shiny?'✦':''}<br><span style="opacity:.85">HP ${Math.max(0,Math.ceil(m.hp))}/${maxHp(m)} · ATK ${statOf(m,'atk')} · DEF ${statOf(m,'def')} · SPD ${statOf(m,'spd')}</span><br><span class="miniHp" style="display:block"><span class="miniHpFill" style="display:block;width:${clamp(m.hp/maxHp(m)*100,0,100)}%;height:100%"></span></span></span><span>${i===0?'★ LEAD':''}</span></button>`;
}
function renderPartyTab(c){
  let html=`<p style="margin-top:0">Party shares XP together — every healthy Sinoster levels from every win &amp; catch. ★ Lead follows you.</p>`;
  html+=S.party.map((m,i)=>monRowHTML(m,i)).join('')||'<p>No Sinosters yet.</p>';
  if(S.box.length) html+=`<h3 style="font-family:'Press Start 2P';font-size:12px;color:#ffd23e">HARMONY BOX (${S.box.length})</h3>`+S.box.map((m,i)=>`<button class="monRow" data-box="${i}"><img src="${monsterURL(SPECIES[m.sp])}"><span><b>${SPECIES[m.sp].n}</b> Lv ${m.lvl}</span><span>Tap: swap into party</span></button>`).join('');
  c.innerHTML=html;
  c.querySelectorAll('[data-mon]').forEach(b=>b.onclick=()=>partyDetail(+b.dataset.mon));
  c.querySelectorAll('[data-box]').forEach(b=>b.onclick=async()=>{
    const idx=+b.dataset.box;
    if(S.party.length>=6){ const ch=await showChoices([{label:'Party is full (6). Swap out lead? no — open party member first by tapping it above.'},{label:'OK'}]); return; }
    S.party.push(S.box.splice(idx,1)[0]); markDirty(); saveGame(false); renderMenu(); toast('Moved to party');
  });
}
async function partyDetail(i){
  const m=S.party[i]; if(!m) return; const s=SPECIES[m.sp];
  const treats=S.candy[m.sp]||0;
  const mv=movesFor(m).map(x=>`${x.n} (${x.ty} ${x.pow||'—'})`).join(' · ');
  const choiceList=[
    {label:`♥ Heal with Sun Tonic (×${S.bag.tonic||0})`,value:'tonic'},
    {label:`✨ Heal fully — Dawn Elixir (×${S.bag.elixir||0})`,value:'elixir'},
    {label:`🍬 Give a ${s.n} Treat (×${treats}) — permanent stat +1`,value:'treat'},
    {label: i===0?'★ Already your follower':'★ Make follower (rides along)',value:'lead'},
    {label:`📖 Sinodex entry`,value:'dex'},
  ];
  if(S.party.length>1) choiceList.push({label:'Release to the wild (bye-bye)',value:'release'});
  choiceList.push({label:'Close',value:'close'});
  // use modal for richer info
  const pick=await modal(`${s.n} · Lv ${m.lvl}`,
    `<img src="${monsterURL(s)}" style="width:130px;image-rendering:pixelated"><br>${typeBadge(s.ty)} ${s.ty2?typeBadge(s.ty2):''} ${m.shiny?'<b>✦ SHINY</b>':''}<p>HP ${Math.max(0,Math.ceil(m.hp))}/${maxHp(m)} · XP ${m.xp}/${xpNext(m.lvl)}</p><p style="font-size:20px">${s.dex}</p><p style="font-size:20px"><b>Moves:</b> ${mv}</p><p style="font-size:20px">Treat boosts: HP+${m.boost.hp} ATK+${m.boost.atk} DEF+${m.boost.def} SPD+${m.boost.spd}</p>`,
    choiceList.map(x=>({label:x.label,value:x.value})));
  if(pick==='close') return;
  if(pick==='tonic'){ if((S.bag.tonic||0)<=0){ toast('No Sun Tonics — buy in town'); return; } S.bag.tonic--; m.hp=clamp(m.hp+80,0,maxHp(m)); sfx('heal'); }
  if(pick==='elixir'){ if((S.bag.elixir||0)<=0){ toast('No Dawn Elixirs'); return; } S.bag.elixir--; m.hp=maxHp(m); sfx('heal'); }
  if(pick==='treat'){
    if(treats<=0){ toast(`No ${s.n} Treats yet — bind wild ${s.n} to earn them.`); return; }
    const stat=await modal('Give a Treat 🍬','Choose a stat to raise permanently (+1, cap +60 each):',[{label:'♥ HP',value:'hp'},{label:'⚔ ATK',value:'atk'},{label:'🛡 DEF',value:'def'},{label:'💨 SPD',value:'spd'},{label:'Cancel',value:null}]);
    if(!stat) return;
    if((m.boost[stat]||0)>=60){ toast('That stat is maxed with Treats already!'); return; }
    S.candy[m.sp]--; m.boost[stat]++; if(stat==='hp') m.hp+=2; sfx('level'); toast(`${s.n} ${stat.toUpperCase()} +1 🍬`);
  }
  if(pick==='lead'){ S.party.splice(0,0,S.party.splice(i,1)[0]); S.flags.partnerUid=S.party[0].uid; toast(`${SPECIES[S.party[0].sp].n} now follows you ★`); }
  if(pick==='dex'){ await modal(`Sinodex #${String(m.sp+1).padStart(3,'0')}`,`<img src="${monsterURL(s)}" style="width:120px;image-rendering:pixelated"><p>${s.n} — ${s.ty}${s.ty2?'/'+s.ty2:''}</p><p>${s.dex}</p><p style="font-size:20px">Base HP${s.bs[0]} ATK${s.bs[1]} DEF${s.bs[2]} SPD${s.bs[3]}${s.evo?`<br>Evolves to <b>${s.evo}</b> at Lv ${s.el}`:'<br>Final form'}</p>`,[{label:'Close',value:true}]); }
  if(pick==='release'){
    const conf=await modal('Release '+s.n+'?','It will return to the wilds of Avelia. This cannot be undone.',[{label:'Release',value:'yes'},{label:'Keep them!',value:'no'}]);
    if(conf==='yes'){ S.party.splice(i,1); toast(`${s.n} returned to the wild. Bye-bye…`); sfx('flee'); }
  }
  markDirty(); saveGame(false); renderMenu();
}
function renderDexTab(c){
  const caught=Object.values(S.dex.caught).filter(Boolean).length, seen=Object.values(S.dex.seen).filter(Boolean).length;
  let html=`<p style="margin-top:0">Sinodex: <b>${caught}/72 bound</b> · ${seen} seen. Bind them all — kindly — to meet Reflectra.</p><div class="dexGrid">`;
  SPECIES.forEach((s,i)=>{
    const isCaught=S.dex.caught[i], isSeen=S.dex.seen[i];
    html+=`<div class="dexCard" data-dex="${i}">${isSeen?`<img src="${monsterURL(s)}" alt="${s.n}">`:`<div class="unknown">?</div>`}<div style="font-family:'Press Start 2P';font-size:10px;margin-top:6px">#${String(i+1).padStart(3,'0')} ${isSeen?s.n:'???'}</div><p>${isCaught?s.dex:isSeen?'Seen — bind it with berries & attention!':'Not yet encountered.'}</p></div>`;
  });
  html+='</div>'; c.innerHTML=html;
  c.querySelectorAll('[data-dex]').forEach(el=>el.onclick=async()=>{
    const i=+el.dataset.dex; if(!S.dex.seen[i]){ toast('Undiscovered. Explore Avelia’s grass, shores and groves.'); return; }
    const s=SPECIES[i];
    await modal(s.n,`<img src="${monsterURL(s)}" style="width:130px;image-rendering:pixelated"><br>${typeBadge(s.ty)} ${s.ty2?typeBadge(s.ty2):''}<p>${s.dex}</p><p style="font-size:20px">Zones: ${s.zones.join(', ')} · Rarity ${'★'.repeat(s.rar+1)}<br>Base HP${s.bs[0]} ATK${s.bs[1]} DEF${s.bs[2]} SPD${s.bs[3]}${s.evo?`<br>Evolves → ${s.evo} (Lv ${s.el})`:''}<br>Treats held: 🍬 ×${S.candy[i]||0}</p>`,[{label:'Close',value:true}]);
  });
}
function renderBagTab(c){
  let html=`<p style="margin-top:0">◆ ${S.money} Shards · 🍬 Treats are per-Species (in Party → Give a Treat).</p>`;
  for(const k of Object.keys(ITEMS)){
    const it=ITEMS[k]; const n=S.bag[k]||0; if(!n&&k!=='berry') continue;
    html+=`<div class="bagRow"><span style="font-size:28px">${it.icon}</span><span style="flex:1"><b>${it.n}</b> ×${n}<br><span style="opacity:.85;font-size:19px">${it.desc}</span></span>${k==='tonic'||k==='elixir'?`<button data-use="${k}">Use</button>`:''}${k==='shard'?`<button data-sell="shard">Sell ◆${ITEMS.shard.price}</button>`:''}</div>`;
  }
  c.innerHTML=html||'<p>Bag is empty.</p>';
  c.querySelectorAll('[data-use]').forEach(b=>b.onclick=async()=>{ closeMenu(); const living=S.party.findIndex(m=>m.hp<maxHp(m)); if(living<0){ toast('Everyone is already healthy!'); openMenu('bag'); return; } await partyDetail(living); });
  c.querySelectorAll('[data-sell]').forEach(b=>b.onclick=()=>{ const n=S.bag.shard||0; if(!n)return; S.money+=n*ITEMS.shard.price; S.bag.shard=0; sfx('coin'); markDirty(); saveGame(false); renderMenu(); toast(`Sold shards +◆${n*ITEMS.shard.price}`); });
}
function renderMapTab(c){
  c.innerHTML=`<div class="mapWrap"><canvas id="regionMap" class="regionMap" width="672" height="488"></canvas><p style="font-size:20px;margin:8px 0 0">◆ gold = temple town · ★ purple diamond = Sin Temple · <span style="color:#ff5f4a">●</span> you · Water, forests &amp; roads as travelled. The Sanctum is the far-north island.</p></div>`;
  const cv=$('regionMap'), g=cv.getContext('2d'); const sc=4;
  for(let y=0;y<WLD.H;y+=2)for(let x=0;x<WLD.W;x+=2){
    const t=WLD.tileAt(x,y); let col='#58a84e';
    if(t===T.WATER) col='#3f96bd'; else if(t===T.TREE) col='#2e6e34'; else if(t===T.PATH||t===T.BRIDGE) col='#c8a06a';
    else if(t===T.TALL) col='#7ac74f'; else if(t===T.TEMPLE) col='#cfc4d8';
    else col=biomeGroundColor(biomeAtTile(x,y),x,y);
    g.fillStyle=col; g.fillRect(x*sc,y*sc,sc*2,sc*2);
  }
  g.font='bold 11px monospace'; g.textAlign='center';
  for(const t of TOWNS){ const visited=S.flags.towns[t.id]; g.fillStyle=visited?'#ffd23e':'rgba(255,255,255,0.65)';
    g.beginPath(); g.arc(t.x*sc,t.y*sc,5,0,7); g.fill(); g.strokeStyle='#14101f'; g.stroke();
    g.fillStyle='#fff'; g.fillText(t.name.split(' ')[0],t.x*sc,t.y*sc-9); }
  for(const k in TEMPLE_SITES){ const s=TEMPLE_SITES[k]; g.fillStyle='#c49aff'; g.save(); g.translate(s.x*sc,s.y*sc); g.rotate(Math.PI/4); g.fillRect(-4,-4,8,8); g.restore(); }
  g.fillStyle='#ff3a2e'; g.beginPath(); g.arc(player.x*sc,player.y*sc,5,0,7); g.fill(); g.strokeStyle='#fff'; g.lineWidth=2; g.stroke();
  g.fillStyle='#fff'; g.fillText('YOU',player.x*sc,player.y*sc-10);
}
function renderQuestsTab(c){
  const cleared=Object.keys(S.flags.temples).filter(k=>S.flags.temples[k]);
  let html=`<h3 style="font-family:'Press Start 2P';font-size:12px;color:#ffd23e">THE STORY SO FAR</h3><p style="margin-top:4px">King Cassian broke the Mirror of Souls 213 years ago and wished the Seven Virtues would obey only him. They curdled into the seven Sins — and every Sin took a monster body. Those are the Sinosters. You are a Warden: bind them by <b>attention</b> (berry + perfect throw), hear the seven Guardians, and carry their feelings home.</p>`;
  html+=`<h3 style="font-family:'Press Start 2P';font-size:12px;color:#ffd23e">CONFESSION SHARDS (${cleared.length}/7)</h3>`;
  for(const t of TEMPLES){ const done=S.flags.temples[t.id]; html+=`<div class="questCard ${done?'done':''}"><h4>${done?'★':'○'} ${t.sin} — ${t.town} · Temple of ${t.virtue}</h4><div>${done?t.conf:'Guardian: '+t.battleName+' (Lv ~'+t.lvl+'). '+t.conf}</div></div>`; }
  if(S.flags.finalDone) html+=`<div class="questCard done"><h4>★ The Mirror ${S.flags.shattered?'Split':'Mended'}</h4><div>Free play across Avelia${S.flags.shattered?' (mirror-dark waters, Cassivane roams the Sanctum)':''}. Postgame: Reflectra at the Mirror Sanctum.</div></div>`;
  const qdefs=[
    ['q_berry','A Berry Basket','Berry Bram, Brambleford — bring 3 Sweetberries.'],
    ['q_lost','The Lost Sinoster','Little Fen, Bellybrook — search the marsh reeds east of town.'],
    ['q_painter','Model Citizen','Painter Sia, Mirrorlake — bind a Bubblet.'],
    ['q_nurse','Ashfall Remedy','Nurse Asha, Cinderwatch — bring 2 Sun Tonics.'],
    ['q_cook','The Golden Stew','Cook Marisol, Regalia — bring a Golden Sweetberry.'],
    ['q_candy','Snack Economics','Little Pippa, Gildhaven — collect 3 Treats by binding.'],
  ];
  html+=`<h3 style="font-family:'Press Start 2P';font-size:12px;color:#ffd23e">SIDE QUESTS</h3>`;
  for(const [id,name,desc] of qdefs){ const st=S.flags.quests[id]; html+=`<div class="questCard ${st==='done'?'done':''}"><h4>${st==='done'?'★':st?'◉':'○'} ${name}</h4><div>${desc} ${st==='done'?'<b>Complete!</b>':st?'In progress — see objective tracker.':''}</div></div>`; }
  html+=`<p style="font-size:19px;opacity:.9">Controls: WASD/Arrows move · Shift run · E interact · Space throw (capture) · M map · Esc menu. Touch: joystick + A/B/CATCH buttons.</p>`;
  c.innerHTML=html;
}
function renderSaveTab(c){
  const caught=Object.values(S.dex.caught).filter(Boolean).length;
  const mins=Math.floor((S.playtime||0)/60);
  c.innerHTML=`<p style="margin-top:0">Autosave runs every few seconds and at every catch, battle, heal and temple. Your story is safe even if you close the app mid-step.</p>
  <div class="questCard"><h4>📖 Warden Record</h4><div>Playtime ${mins} min · Sinodex ${caught}/72 · Shards ◆${S.money} · Temples ${Object.values(S.flags.temples).filter(Boolean).length}/7${S.flags.finalDone?' · Mirror '+(S.flags.shattered?'Shattered (free play)':'Mended (free play)'):''}</div></div>
  <button class="bigMenuBtn" id="svNow">💾 Save now</button>
  <button class="bigMenuBtn" id="svExport">⬇ Export save file (move between phone / Windows / web)</button>
  <button class="bigMenuBtn" id="svImport">⬆ Import save file</button>
  <button class="bigMenuBtn" id="svMusic">${S.settings.music?'♪ Music: ON':'♪ Music: OFF'} — toggle</button>
  <button class="bigMenuBtn" id="svReset" style="background:#7a1f16">↺ Start a brand-new game (erase this save)</button>`;
  $('svNow').onclick=()=>{ saveGame(true); toast('Saved ✓'); };
  $('svMusic').onclick=()=>{ S.settings.music=!S.settings.music; setAudioEnabled(S.settings.music); if(S.settings.music) startMusic(mode==='battle'?'battle':'over'); else stopMusic(); markDirty(); saveGame(false); renderMenu(); };
  $('svExport').onclick=()=>{
    const blob=new Blob([JSON.stringify(S,null,2)],{type:'application/json'}); const a=document.createElement('a');
    a.href=URL.createObjectURL(blob); a.download='sinosters-save.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); toast('Save exported ⬇');
  };
  $('svImport').onclick=()=>{
    const inp=document.createElement('input'); inp.type='file'; inp.accept='.json,application/json';
    inp.onchange=async()=>{ const f=inp.files[0]; if(!f)return; try{ const data=JSON.parse(await f.text()); if(data.v!==1||!Array.isArray(data.party)) throw 0;
      S=data; uidCounter=10000+Math.floor(Math.random()*9999); applyLoadedState(); saveGame(false); closeMenu(); toast('Save imported ✓ Welcome back, Warden'); }catch(e){ toast('That file isn’t a Sinosters save.'); } };
    inp.click();
  };
  $('svReset').onclick=async()=>{ const ok=await modal('Erase this save?','Your whole Avelia journey will be gone. Export first if you want a backup.',[{label:'Yes, erase & restart',value:true},{label:'Keep my journey',value:false}]);
    if(ok){ localStorage.removeItem(SAVE_KEY); location.reload(); } };
}
function openShop(townId){
  shopOpen=true; mode='shop'; const t=TOWNS.find(z=>z.id===townId);
  $('shopTitle').textContent=(t?t.name+' Market':'Shop')+' — Wex Trading';
  $('shopScreen').classList.remove('hidden'); renderShop(townId);
}
function shopStock(townId){
  const base=['orb','berry','tonic','elixir','vorb'];
  if(townId==='gild'||townId==='regalia') base.push('gorb','gberry');
  if(townId==='gild') base.push('morb');
  if(townId==='silk') base.push('gberry');
  return base;
}
function renderShop(townId){
  $('shopMoney').textContent='◆ '+S.money;
  const list=$('shopList'); let html='';
  for(const k of shopStock(townId)){ const it=ITEMS[k];
    html+=`<div class="shopRow"><span style="font-size:28px">${it.icon}</span><span style="flex:1"><b>${it.n}</b> — ◆${it.price}<br><span style="opacity:.85;font-size:19px">${it.desc} · You own ×${S.bag[k]||0}</span></span><button data-buy="${k}" ${S.money<it.price?'disabled':''}>BUY</button></div>`;
  }
  if((S.bag.shard||0)>0) html+=`<div class="shopRow"><span style="font-size:28px">◆</span><span style="flex:1"><b>Sell Blank Shards</b><br><span style="opacity:.85;font-size:19px">You have ×${S.bag.shard} · ◆${ITEMS.shard.price} each</span></span><button data-sellshard="1">SELL ALL</button></div>`;
  html+=`<p style="font-size:19px;opacity:.9">Golden Orbs &amp; Mirror Orb MK-II: best stock is Gildhaven (and Regalia for Golden). Berry trees (pink dots) drop Sweetberries free.</p>`;
  list.innerHTML=html;
  list.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{ const k=b.dataset.buy; const price=ITEMS[k].price; if(S.money<price)return; S.money-=price; S.bag[k]=(S.bag[k]||0)+1; sfx('coin'); markDirty(); saveGame(false); renderShop(townId); });
  const sell=list.querySelector('[data-sellshard]'); if(sell) sell.onclick=()=>{ const n=S.bag.shard||0; S.money+=n*ITEMS.shard.price; S.bag.shard=0; sfx('coin'); markDirty(); saveGame(false); renderShop(townId); };
}
$('btnCloseShop').onclick=()=>{ shopOpen=false; $('shopScreen').classList.add('hidden'); if(mode==='shop') mode='world'; sfx('blip'); saveGame(false); };
$('btnCloseMenu').onclick=()=>{ closeMenu(); sfx('blip'); };
document.querySelectorAll('.mtab').forEach(b=>b.onclick=()=>{ menuTab=b.dataset.tab; sfx('blip'); renderMenu(); });
$('btnMenuHud').onclick=()=>{ unlockAudio(); if(menuOpen) closeMenu(); else openMenu('party'); };
$('btnMapHud').onclick=()=>{ unlockAudio(); openMenu('map'); };
$('btnSaveHud').onclick=()=>{ saveGame(true); toast('Saved ✓'); };
$('btnMusic').onclick=()=>{ if(!S) return; S.settings.music=!S.settings.music; setAudioEnabled(S.settings.music); if(S.settings.music) startMusic('over'); else stopMusic(); $('btnMusic').style.opacity=S.settings.music?1:0.45; markDirty(); saveGame(false); };

// ---------------- objective ----------------
function updateObjective(){
  if(!S||!S.started) return;
  let txt='';
  const cleared=Object.keys(S.flags.temples).filter(k=>S.flags.temples[k]).length;
  if(!S.flags.finalDone){
    if(cleared>=7) txt='All 7 Virtues carried! Cross to the Mirror Sanctum (bridge north of Regalia) and meet Cassian.';
    else { const next=TEMPLES.find(t=>!S.flags.temples[t.id]); txt=`Next: the ${next.sin} Guardian at ${next.town} — Temple of ${next.virtue}.`; }
  } else {
    const caught=Object.values(S.dex.caught).filter(Boolean).length;
    if(S.dex.caught[speciesIndex('Reflectra')]) txt=`Mirror Warden! Reflectra bound (${caught}/72). Free roam — rematch Guardians, complete the Sinodex!`;
    else txt=`Free play! Reflectra waits at the Mirror Sanctum (all Virtues ✓). Sinodex ${caught}/72.`;
  }
  // active side quest hints append softly
  $('objectiveText').textContent=txt;
  $('badgeRow').textContent=`◆ ${cleared}/7`;
  $('moneyHud').textContent='◆ '+S.money;
  $('locName').textContent=(townAt(Math.round(player.x),Math.round(player.y))||TOWNS.find(t=>t.id===lastTownId)||TOWNS[0]).name;
}

// ---------------- input ----------------
function isTouchDevice(){ return ('ontouchstart' in window)||navigator.maxTouchPoints>0; }
window.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase(); unlockAudio();
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
  if(dialogOpen&&(k==='e'||k==='enter'||k===' ')){ advanceDialog(); return; }
  if(choiceOpen){
    if(k==='arrowdown'||k==='s'){ choiceSel=Math.min(choiceSel+1,$('choiceBox').children.length-1); refreshChoiceSel(); return; }
    if(k==='arrowup'||k==='w'){ choiceSel=Math.max(choiceSel-1,0); refreshChoiceSel(); return; }
    if(k==='enter'||k===' '||k==='e'){ pickChoice(choiceSel); return; }
  }
  if(k==='escape'){
    if(menuOpen){ closeMenu(); return; }
    if(shopOpen){ $('btnCloseShop').click(); return; }
    if(mode==='capture'){ endCapture(); toast('Backed away quietly.'); return; }
    if(mode==='world'&&playStarted){ openMenu('party'); return; }
  }
  if(k==='m'&&playStarted&&mode==='world'){ menuOpen?closeMenu():openMenu('map'); return; }
  if(mode==='capture'){
    if(k===' '||k==='enter'){ throwOrbAction(); return; }
    if(k==='f'||k==='b'){ feedBerry(e.shiftKey); return; }
    return;
  }
  if(mode==='world'){
    keys.add(k===' '?'space':k);
    if(k==='e') doInteract();
    if(k==='f') { const w=nearestWild(2.6); if(w) startCapture(w); }
  }
});
window.addEventListener('keyup',e=>{ const k=e.key.toLowerCase(); keys.delete(k===' '?'space':k); if(k==='shift') keys.delete('shift'); });
// normalize shift key name
window.addEventListener('keydown',e=>{ if(e.key==='Shift') keys.add('shift'); });
window.addEventListener('keyup',e=>{ if(e.key==='Shift') keys.delete('shift'); });
canvas.addEventListener('pointerdown',()=>{ unlockAudio(); if(dialogOpen) advanceDialog(); });
$('dialogBox').addEventListener('pointerdown',()=>{ advanceDialog(); });
$('btnBerry').onclick=e=>{ unlockAudio(); const golden=e.shiftKey||((S.bag.berry||0)<=0&&(S.bag.gberry||0)>0); feedBerry(golden); };
$('btnThrow').onclick=()=>{ unlockAudio(); throwOrbAction(); };
$('btnCapRun').onclick=()=>{ if(capture&&!capture.busy){ endCapture(); toast('Backed away quietly.'); } };
// touch joystick
(()=>{ const joy=$('joystick'), stick=$('stick'); let pid=null;
  function setFromEvent(e){ const r=joy.getBoundingClientRect(); const cx=r.left+r.width/2, cy=r.top+r.height/2;
    let dx=(e.clientX-cx)/(r.width/2), dy=(e.clientY-cy)/(r.height/2); const len=Math.hypot(dx,dy); if(len>1){dx/=len;dy/=len;}
    joyVec={x:dx,y:dy}; stick.style.transform=`translate(calc(-50% + ${dx*34}px), calc(-50% + ${dy*34}px))`; }
  joy.addEventListener('pointerdown',e=>{ pid=e.pointerId; joy.setPointerCapture(pid); setFromEvent(e); unlockAudio(); });
  joy.addEventListener('pointermove',e=>{ if(e.pointerId===pid) setFromEvent(e); });
  const end=e=>{ if(e.pointerId===pid){ pid=null; joyVec={x:0,y:0}; stick.style.transform='translate(-50%,-50%)'; } };
  joy.addEventListener('pointerup',end); joy.addEventListener('pointercancel',end);
})();
function bindHold(id,down,up){ const el=$(id); el.addEventListener('pointerdown',e=>{ e.preventDefault(); down(); }); el.addEventListener('pointerup',()=>up&&up()); el.addEventListener('pointerleave',()=>up&&up()); el.addEventListener('pointercancel',()=>up&&up()); }
bindHold('btnATouch',()=>{ unlockAudio(); if(dialogOpen) advanceDialog(); else if(choiceOpen) pickChoice(choiceSel); else if(mode==='capture') throwOrbAction(); else if(mode==='world') doInteract(); });
bindHold('btnBTouch',()=>keys.add('b'),()=>keys.delete('b'));
bindHold('btnCapTouch',()=>{ unlockAudio(); if(mode==='capture') throwOrbAction(); else { const w=nearestWild(2.8); if(w) startCapture(w); else toast('Move closer to a wild Sinoster, then tap CATCH!'); } });

// ---------------- new / continue ----------------
function applyLoadedState(){
  player.x=S.player.x; player.y=S.player.y; player.dir=S.player.dir||'down';
  lastTownId=(townAt(Math.round(player.x),Math.round(player.y))||TOWNS[0]).id;
  partnerTrail=[]; wilds=[]; buildNPCs();
  setAudioEnabled(!!S.settings.music);
  $('btnMusic').style.opacity=S.settings.music?1:0.45;
  updateObjective();
}
async function startContinue(){
  unlockAudio();
  const data=loadSaveData(); if(!data) return;
  S=data; uidCounter=1000+Math.floor(Math.random()*8999);
  await fade(true);
  $('titleScreen').classList.add('hidden'); $('partnerScreen').classList.add('hidden');
  $('hud').classList.remove('hidden'); $('objectiveBar').classList.remove('hidden');
  if(isTouchDevice()) $('touchControls').classList.remove('hidden');
  playStarted=true; mode='world'; applyLoadedState();
  await fade(false);
  if(S.settings.music) startMusic('over');
  toast('Welcome back, Warden ✦ Autosave on');
  updateObjective();
}
async function startNewGame(){
  unlockAudio();
  const existing=loadSaveData();
  if(existing&&existing.started){
    const ok=await modal('Start over?','This will erase your saved Avelia journey. Export it from the Save tab first if you want a backup.',[{label:'Yes, new game ★',value:true},{label:'Keep my journey',value:false}]);
    if(!ok) return;
  }
  await fade(true);
  S=defaultState(); S.started=true; uidCounter=1;
  player={x:18,y:97,dir:'down',frame:0,animT:0,moving:false};
  S.player={x:18,y:97,dir:'down'}; wilds=[]; partnerTrail=[]; buildNPCs();
  $('titleScreen').classList.add('hidden');
  $('hud').classList.remove('hidden'); $('objectiveBar').classList.remove('hidden');
  if(isTouchDevice()) $('touchControls').classList.remove('hidden');
  playStarted=true; mode='partner';
  // partner select UI
  const introEl=$('partnerIntro');
  introEl.innerHTML='Elder Mira: “Two hundred and thirteen years ago, a king broke the Mirror of Souls. The Virtues curdled into Sins — and the Sins took monster bodies. <b>Those are the Sinosters.</b> These three eggs hatched in soil that was cried on and apologised to. Choose one.”';
  const cards=$('partnerCards'); cards.innerHTML='';
  const partnerInfo=[
    {sp:0,desc:'Ember cub of Wrath. Fire that would rather warm a hearth than start one. Bold, fast, kind.'},
    {sp:3,desc:'Mirror sprite of Envy. A face that wants to be given, not stolen. Quick and clever.'},
    {sp:6,desc:'Sprout tortoise of Sloth. Rest that heals instead of hides. Unshakeable.'},
  ];
  for(const pi of partnerInfo){
    const s=SPECIES[pi.sp];
    const b=document.createElement('button'); b.className='pcard';
    b.innerHTML=`<img src="${monsterURL(s)}" alt="${s.n}"><div class="pname">${s.n}</div><div>${typeBadge(s.ty)}</div><div class="pdesc">${pi.desc}</div>`;
    b.onclick=async()=>{ sfx('catch'); mode='world';
      const inst=createInst(pi.sp,5); S.party=[inst]; S.flags.partnerUid=inst.uid; S.flags.intro=true;
      S.dex.seen[pi.sp]=true; S.dex.caught[pi.sp]=true;
      saveGame(false);
      $('partnerScreen').classList.add('hidden');
      await fade(false);
      await say([
        ['Elder Mira',`${s.n}! It’s looking at you like you’re home. It will ride — well, follow — everywhere you go.`],
        ['Elder Mira','Take Mirror Orbs and Sweetberries. Wild Sinosters roam the tall grass: feed one a berry, watch for the gold ring, throw true.'],
        ['Elder Mira','Then Brambleford, north-east through the forest. The Sloth Guardian has been waiting 213 years to be heard. Go gently, Warden.'],
        ['','Follow the ✦ objective (top-left). Autosave keeps your journey safe. Good luck!'],
      ]);
      updateObjective(); saveGame(false);
      if(!S.settings.music===false) {}
      if(S.settings.music) startMusic('over');
    };
    cards.appendChild(b);
  }
  $('partnerScreen').classList.remove('hidden');
  await fade(false);
}
$('btnNew').onclick=startNewGame;
$('btnContinue').onclick=startContinue;

// ---------------- main loop ----------------
let lastT=performance.now();
function loop(now){
  requestAnimationFrame(loop);
  const dt=clamp((now-lastT)/1000,0,0.05); lastT=now;
  if(mode==='capture'&&capture){
    capture.time+=dt;
    // ring oscillation
    const w=capture.target, sp=SPECIES[w.sp];
    const ideal=view.tilePx*0.78*(w.special?1.5:1);
    capture.perfectR=ideal;
    const slowed=performance.now()<(capture.ringSlowUntil||0);
    const speed=(0.9+sp.bs[3]/90+sp.rar*0.25)*(slowed?0.55:1);
    capture.ringT+=dt*speed;
    capture.ringR=ideal*(1.55+0.62*Math.sin(capture.ringT*2.1));
    // monster hopping around a little spot (Let's Go lunge) — position wobble via target movement
    if(Math.random()<dt*0.5&&!capture.busy){ capture.target.tx=clamp(capture.target.x+rand(-0.8,0.8),1,WLD.W-2); capture.target.ty=clamp(capture.target.y+rand(-0.5,0.5),1,WLD.H-2); }
    const d=Math.hypot(capture.target.tx-capture.target.x,capture.target.ty-capture.target.y);
    if(d>0.05){ capture.target.x+=(capture.target.tx-capture.target.x)/d*dt*1.1; capture.target.y+=(capture.target.ty-capture.target.y)/d*dt*1.1; }
  }
  if(playStarted&&(mode==='world'||mode==='capture')) update(dt);
  if(playStarted) renderWorld(dt);
  else { // title backdrop: slow pan over Luma
    view.cx=18+Math.sin(now/9000)*3; view.cy=97+Math.cos(now/11000)*2;
    // render a minimal backdrop using world renderer with temp S
    if(!S){ const keepMode=mode; const savedBytes=null; // draw ground only via renderWorld requires S guards — it is guarded
      renderWorld(dt); }
  }
}
function refreshTitleContinue(){
  const d=loadSaveData();
  if(d&&d.started&&d.party&&d.party.length){
    $('btnContinue').classList.remove('hidden');
    const cleared=Object.values(d.flags?.temples||{}).filter(Boolean).length;
    const caught=Object.values(d.dex?.caught||{}).filter(Boolean).length;
    const mins=Math.max(1,Math.round((d.playtime||0)/60));
    $('continueInfo').textContent=`${caught}/72 bound · ◆ ${cleared}/7 temples · ${mins} min played`;
  } else $('btnContinue').classList.add('hidden');
}
// boot
resize(); buildNPCs(); refreshTitleContinue();
requestAnimationFrame(loop);
// title screen gentle idle: ensure a world backdrop behind art overlay (renderWorld in loop handles)
