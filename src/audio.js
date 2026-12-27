// SINOSTERS chiptune engine — square/triangle WebAudio, no assets.
let ac=null, master=null, musicTimer=null, step=0, mode='off', enabled=true;
function ensure(){ if(ac) return; const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return; ac=new AC(); master=ac.createGain(); master.gain.value=0.5; master.connect(ac.destination); }
export function setAudioEnabled(v){ enabled=v; if(master) master.gain.value=v?0.5:0; if(v&&ac&&ac.state==='suspended') ac.resume(); if(!v) stopMusic(); }
export function unlockAudio(){ ensure(); if(ac&&ac.state==='suspended') ac.resume(); }
function tone(freq,t0,dur,type='square',vol=0.12,slide=null){
  if(!ac) return; const o=ac.createOscillator(), g=ac.createGain();
  o.type=type; o.frequency.setValueAtTime(freq,t0);
  if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(20,slide),t0+dur);
  g.gain.setValueAtTime(vol,t0); g.gain.exponentialRampToValueAtTime(0.001,t0+dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0+dur+0.02);
}
export function sfx(kind){
  if(!enabled) return; ensure(); if(!ac) return; const t=ac.currentTime;
  if(kind==='blip'){ tone(660,t,0.08,'square',0.08); }
  else if(kind==='select'){ tone(880,t,0.06,'square',0.08); tone(1320,t+0.06,0.08,'square',0.08); }
  else if(kind==='hit'){ tone(180,t,0.18,'sawtooth',0.14,60); }
  else if(kind==='super'){ tone(340,t,0.1,'sawtooth',0.14); tone(680,t+0.08,0.16,'sawtooth',0.14,140); }
  else if(kind==='hurt'){ tone(240,t,0.16,'square',0.13,90); }
  else if(kind==='heal'){ [523,659,784,1046].forEach((f,i)=>tone(f,t+i*0.08,0.14,'triangle',0.14)); }
  else if(kind==='throw'){ tone(300,t,0.25,'sine',0.16,1400); }
  else if(kind==='shake'){ tone(200,t,0.08,'square',0.1,150); tone(200,t+0.12,0.08,'square',0.1,150); }
  else if(kind==='catch'){ [523,659,784,1046,1318].forEach((f,i)=>tone(f,t+i*0.09,0.18,'square',0.12)); }
  else if(kind==='flee'){ tone(900,t,0.3,'sine',0.12,300); }
  else if(kind==='level'){ [392,523,659,784].forEach((f,i)=>tone(f,t+i*0.09,0.2,'square',0.12)); }
  else if(kind==='save'){ tone(1046,t,0.1,'triangle',0.12); tone(784,t+0.09,0.14,'triangle',0.12); }
  else if(kind==='coin'){ tone(1320,t,0.07,'square',0.1); tone(1760,t+0.07,0.12,'square',0.1); }
  else if(kind==='evolve'){ [262,392,523,659,784,1046].forEach((f,i)=>tone(f,t+i*0.1,0.22,'square',0.12)); }
}
// overworld: gentle pentatonic loop. battle: faster drive.
const SCALE=[0,2,4,7,9,12,14,16,19,21,24];
const ROOT=261.63;
function note(n){ return ROOT*Math.pow(2,n/12); }
const OVER_MELODY=[12,-1,14,-1,16,-1,14,12,9,-1,12,-1,14,-1,12,-1, 7,-1,9,-1,12,-1,9,7, 4,-1,7,-1,9,-1,7,4];
const BATTLE_MELODY=[12,12,15,12,19,12,15,17, 12,12,15,12,22,19,17,15, 12,12,15,12,19,12,24,22, 19,17,15,12,14,15,17,-1];
const BASS=[0,-1,-1,0,-1,-1,7,-1, 5,-1,-1,5,-1,-1,9,-1, 0,-1,-1,0,-1,-1,7,-1, 5,-1,7,-1,9,-1,7,-1];
export function startMusic(which){
  if(!enabled||mode===which) return; ensure(); if(!ac) return; stopMusic(); mode=which; step=0;
  const tempo = which==='battle'?150:210; // ms per 8th-ish step
  musicTimer=setInterval(()=>{
    if(!enabled||!ac) return; const t=ac.currentTime+0.02;
    const mel = which==='battle'?BATTLE_MELODY:OVER_MELODY;
    const m=mel[step%mel.length];
    if(m>=0) tone(note(m),t,tempo/1000*0.9, which==='battle'?'square':'triangle', which==='battle'?0.07:0.10);
    if(step%2===0){ const b=BASS[(step>>1)%BASS.length]; if(b>=0) tone(note(b-12),t,tempo/1000*0.8,'triangle',0.11); }
    if(which==='battle'&&step%2===1) tone(6000,t,0.03,'square',0.015);
    step++;
  },tempo);
}
export function stopMusic(){ if(musicTimer){ clearInterval(musicTimer); musicTimer=null; } mode='off'; }
export function currentMusic(){ return mode; }
