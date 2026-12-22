// Gugu Ice Kart Grand Prix — 8 named racers, 3 icy tracks, drift-boost tiers,
// 4 items, Grand Prix cup points, golden-fish garage, medals, time-trial ghost.
// Plain canvas, ES modules, no network, no libraries.
import { RACERS, TRACKS, ITEMS, CUP_POINTS, UPGRADES, MEDALS, LAPS } from './data.js';
import { sfx, setMuted, isMuted } from './audio.js';

const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const W = 1280, H = 720, WORLD = { w: 2600, h: 1800 };
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const TAU = Math.PI*2;
function angDiff(a,b){ let d=(a-b)%TAU; if(d>Math.PI)d-=TAU; if(d<-Math.PI)d+=TAU; return d; }
function fmtTime(t){ if(t==null||!isFinite(t)) return '--:--.-'; const m=Math.floor(t/60), s=t-m*60; return m+':'+(s<10?'0':'')+s.toFixed(1); }
function rr(x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
let seed = 1234567; function rnd(){ seed=(seed*1103515245+12345)&0x7fffffff; return seed/0x7fffffff; }

// ---------- save ----------
const SAVE_KEY='gugu-ice-kart-v1';
let save = { fish:24, upgrades:{engine:0,grip:0,boost:0}, medals:[], racer:0, ghost:{}, bestLap:{} };
try{ const s=JSON.parse(localStorage.getItem(SAVE_KEY)); if(s) save={...save,...s,upgrades:{...save.upgrades,...(s.upgrades||{})}}; }catch(e){}
function persist(){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }catch(e){} }
function awardMedal(id){ if(!save.medals.includes(id)){ save.medals.push(id); persist(); if(race) race.newMedals.push(id); toast('🎖️ MEDAL: '+MEDALS.find(m=>m.id===id).name); sfx.fanfare(); return true; } return false; }
if(save.fish>=60) awardMedalSilent('fish');
function awardMedalSilent(id){ if(!save.medals.includes(id)){ save.medals.push(id); persist(); } }

// ---------- track geometry ----------
function sampleTrack(track){
  const pts=track.points, n=pts.length, per=24, out=[];
  for(let i=0;i<n;i++){
    const p0=pts[(i-1+n)%n], p1=pts[i], p2=pts[(i+1)%n], p3=pts[(i+2)%n];
    for(let j=0;j<per;j++){ const t=j/per, t2=t*t, t3=t2*t;
      out.push({ x:0.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
                 y:0.5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3) });
    }
  }
  out.forEach((p,i)=>{ const q=out[(i+1)%out.length]; p.ang=Math.atan2(q.y-p.y,q.x-p.x); p.nx=-Math.sin(p.ang); p.ny=Math.cos(p.ang); });
  return out;
}
const trackSamples = TRACKS.map(sampleTrack);
function distToSeg(px,py,a,b){ const dx=b[0]-a[0], dy=b[1]-a[1], L=dx*dx+dy*dy||1; let t=((px-a[0])*dx+(py-a[1])*dy)/L; t=clamp(t,0,1); const x=a[0]+dx*t, y=a[1]+dy*t; return Math.hypot(px-x,py-y); }

// ---------- state ----------
let screen='title';           // title|racers|tracks|garage|race|podium|help
let helpReturn='title';
let mode='cup';               // cup|single|trial
let selTrack=0;
let cup={ raceIdx:0, points:{}, results:[] };
let race=null, buttons=[], mouse={x:0,y:0}, keys={}, toastMsg='', toastT=0, bannerMsg='', bannerT=0;
let freeze=false, renderT=0;
function toast(m){ toastMsg=m; toastT=2.6; }
function banner(m){ bannerMsg=m; bannerT=2.2; }

function newRacerState(def, isPlayer, gridPos, samples){
  const N=samples.length, row=Math.floor(gridPos/2), col=gridPos%2;
  const back=8+row*5, idx=((N-back)%N+N)%N, p=samples[idx], lat=(col?62:-62);
  return { def, isPlayer, x:p.x+p.nx*lat, y:p.y+p.ny*lat, angle:p.ang, vx:0, vy:0,
    idx, s:-back, lap:1, item:null, itemDelay:0, shield:0, stun:0, boost:0, boostKind:'',
    drifting:false, driftCharge:0, driftDir:0, finished:false, finishTime:null,
    offset:(rnd()*2-1)*55, skill:0.90+rnd()*0.07, gates:0, stunnedEver:false,
    lapStart:0, bestLap:null, lastLap:null, padCd:0, spin:0, fishLap:0, driftBoosts:0 };
}

function startRace(trackIdx, raceMode){
  selTrack=trackIdx; mode=raceMode||mode;
  const track=TRACKS[trackIdx], samples=trackSamples[trackIdx], N=samples.length;
  if(mode==='cup' && cup.raceIdx===0 && trackIdx===0 && !cup.started){ cup={raceIdx:0,points:{},results:[],started:true}; RACERS.forEach(r=>cup.points[r.id]=0); }
  const order=[...RACERS]; const playerDef=RACERS[save.racer];
  const grid=[playerDef, ...order.filter(r=>r.id!==playerDef.id)];
  // player starts 4th on the grid in a full field
  const gridOrder = mode==='trial' ? [playerDef] : [grid[1],grid[2],grid[3],grid[0],grid[4],grid[5],grid[6],grid[7]];
  const racers=gridOrder.map((d,i)=>newRacerState(d, d.id===playerDef.id, i, samples));
  const boxes=[], fishes=[], pads=[], ice=[];
  [0.10,0.30,0.52,0.72,0.90].forEach((f,k)=>{ [-70,0,70].forEach(lat=>{ const i=Math.floor(f*N), p=samples[i]; boxes.push({x:p.x+p.nx*lat,y:p.y+p.ny*lat,active:true,timer:0,phase:k+lat}); }); });
  [0.16,0.40,0.62,0.84].forEach(f=>{ for(let k=0;k<5;k++){ const i=Math.floor(f*N)+k*2, p=samples[i%N], lat=Math.sin(k*1.2)*55; fishes.push({x:p.x+p.nx*lat,y:p.y+p.ny*lat,active:true,timer:0,phase:k}); } });
  [0.22,0.58,0.80].forEach(f=>{ const i=Math.floor(f*N), p=samples[i]; pads.push({x:p.x,y:p.y,ang:p.ang}); });
  [0.35,0.68].forEach((f,k)=>{ const i=Math.floor(f*N), p=samples[i], lat=k?50:-50; ice.push({x:p.x+p.nx*lat,y:p.y+p.ny*lat,r:120}); });
  if(track.lake) [0.12,0.48,0.88].forEach(f=>{ const i=Math.floor(f*N), p=samples[i]; ice.push({x:p.x,y:p.y,r:150}); });
  const gates=[]; if(track.gates) for(let g=0;g<track.gates;g++) gates.push(Math.floor((g+0.5)/track.gates*N));
  race={ track, trackIdx, samples, N, racers, player:racers.find(r=>r.isPlayer),
    countdown:3.2, time:0, over:false, overTimer:0, paused:false, boxes, fishes, pads, ice, gates,
    projectiles:[], particles:[], newMedals:[], results:null, pointsAwarded:false,
    camX:0, camY:0, ghostRec:[], ghostTimer:0, lapGhost:save.ghost[track.id]||null, itemsUsed:0, itemsFired:0 };
  race.camX=race.player.x; race.camY=race.player.y;
  freeze=false; screen='race';
  return race;
}

function standings(){
  if(!race) return [];
  return [...race.racers].sort((a,b)=>{
    if(a.finished&&b.finished) return a.finishTime-b.finishTime;
    if(a.finished) return -1; if(b.finished) return 1;
    return b.s-a.s;
  });
}
function playerPos(){ return standings().indexOf(race.player)+1; }

// ---------- physics ----------
function surfaceAt(r){
  const p=race.samples[r.idx], d=Math.hypot(r.x-p.x,r.y-p.y);
  let surf = d<=race.track.width/2 ? 'ice-road' : 'snow';
  if(race.track.shortcut && distToSeg(r.x,r.y,race.track.shortcut.a,race.track.shortcut.b)<78) surf='shortcut';
  let onIce=false; for(const c of race.ice) if(Math.hypot(r.x-c.x,r.y-c.y)<c.r) onIce=true;
  return { surf, onIce, dist:d };
}
function giveItemTo(r){
  const pos=standings().indexOf(r)+1, pool = pos<=2?['snowball','shield','aurora','snowball'] : pos>=6?['rocket','aurora','rocket','shield'] : ['snowball','rocket','shield','aurora'];
  r.item=pool[Math.floor(rnd()*pool.length)]; r.itemDelay=1+rnd()*2.5;
  if(r.isPlayer){ toast(ITEMS[r.item].icon+' '+ITEMS[r.item].name+' — press E'); sfx.pickup(); }
}
function useItem(r){
  if(!r.item || r.stun>0 || race.countdown>0) return false;
  const item=r.item; r.item=null; if(r.isPlayer) race.itemsUsed++;
  const fx=Math.cos(r.angle), fy=Math.sin(r.angle);
  if(item==='aurora'){ r.boost=Math.max(r.boost,2.2); r.boostKind='aurora'; if(r.isPlayer)sfx.boost(); }
  else if(item==='shield'){ r.shield=8; if(r.isPlayer)sfx.shield(); }
  else{
    const order=standings(), ahead=order[order.indexOf(r)-1]||null;
    race.projectiles.push({ x:r.x+fx*44, y:r.y+fy*44, vx:fx*(item==='rocket'?620:820)+r.vx*0.4, vy:fy*(item==='rocket'?620:820)+r.vy*0.4,
      type:item, owner:r, target:item==='rocket'?ahead:null, life:3.2 });
    race.itemsFired++; if(r.isPlayer) sfx.rocket();
  }
  return true;
}
function hitRacer(r, by){
  if(r.shield>0){ r.shield=0; spawnParticles(r.x,r.y,16,'#9fe8ff',160); if(r.isPlayer)toast('🫧 SHIELD BLOCKED IT!'); sfx.shield(); return 'blocked'; }
  r.stun=1.7; r.spin=0; r.stunnedEver=true; r.drifting=false; r.driftCharge=0;
  spawnParticles(r.x,r.y,22,'#ffffff',220); sfx.hit();
  if(r.isPlayer) toast('💥 STUNNED!');
  return 'stunned';
}
function spawnParticles(x,y,n,color,speed,life=0.6,size=5){
  for(let i=0;i<n;i++){ const a=rnd()*TAU, v=speed*(0.3+rnd()*0.7);
    race.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:life*(0.5+rnd()),max:life,color,size:size*(0.6+rnd())}); }
}

function aiInput(r, dt){
  const N=race.N, speed=Math.hypot(r.vx,r.vy);
  const look=Math.floor(7+speed*0.045);
  const tp=race.samples[(r.idx+look)%N];
  const wob=Math.sin(race.time*0.35+r.offset)*30;
  const tx=tp.x+tp.nx*(r.offset+wob), ty=tp.y+tp.ny*(r.offset+wob);
  const want=Math.atan2(ty-r.y,tx-r.x), diff=angDiff(want,r.angle);
  // curvature ahead decides braking / drifting
  const a1=race.samples[(r.idx+6)%N].ang, a2=race.samples[(r.idx+26)%N].ang;
  const curve=Math.abs(angDiff(a2,a1));
  const input={ up:true, down:false, left:diff<-0.06, right:diff>0.06, drift:false };
  if(curve>0.85 && speed>430) input.up=false;
  if(curve>1.05 && speed>360 && Math.abs(diff)>0.25) input.drift=true;
  if(r.item && r.itemDelay<=0 && race.countdown<=0) useItem(r);
  return input;
}

function stepRacer(r, input, dt){
  const def=r.def, upg=r.isPlayer?save.upgrades:{engine:0,grip:0,boost:0};
  const fx=Math.cos(r.angle), fy=Math.sin(r.angle);
  let vf=r.vx*fx+r.vy*fy, vl=-r.vx*fy+r.vy*fx;
  const {surf,onIce}=surfaceAt(r);
  r.surf=surf; r.onIce=onIce;
  if(r.stun>0){ r.stun-=dt; r.spin+=dt*9; vf*=Math.exp(-2.2*dt); vl*=Math.exp(-2.2*dt); }
  else if(race.countdown>0){ vf*=Math.exp(-3*dt); vl*=Math.exp(-3*dt); if(input.up&&rnd()<0.3)spawnParticles(r.x-fx*30,r.y-fy*30,1,'#cfeaff',60,0.4,4); }
  else{
    const steer=(input.left?-1:0)+(input.right?1:0);
    const gripStat=def.grip+upg.grip*1.2;
    // drift state
    const wantDrift=input.drift&&steer!==0&&vf>210;
    if(wantDrift&&!r.drifting){ r.drifting=true; r.driftDir=steer; r.driftCharge=0; }
    if(r.drifting){
      if(!input.drift||vf<130){ // release -> boost by tier
        const tier=r.driftCharge>=1.6?2:r.driftCharge>=0.7?1:0;
        if(tier>0){ r.boost=Math.max(r.boost,(tier===2?1.5:0.8)*(1+upg.boost*0.18)); r.boostKind=tier===2?'orange':'blue'; r.driftBoosts++;
          if(r.isPlayer){ if(tier===2)awardMedal('drift'); sfx.boost(); } }
        r.drifting=false; r.driftCharge=0;
      } else r.driftCharge+=dt;
    }
    const turnBase=2.05*(0.82+gripStat*0.035)*(r.drifting?1.6:1);
    const speedFactor=clamp(Math.abs(vf)/180,0,1)*(vf<0?-1:1);
    r.angle+=steer*turnBase*speedFactor*dt*(onIce?0.78:1);
    // engine
    let maxSpeed=400+def.speed*16+upg.engine*24;
    if(!r.isPlayer){ // rubber-banding keeps the pack honest but beatable
      const gap=race.player.s-r.s; maxSpeed*=r.skill*clamp(1+gap*0.00045,0.92,1.05);
    }
    if(r.boost>0) maxSpeed+=250+def.boost*10+upg.boost*26;
    if(surf==='snow') maxSpeed=Math.min(maxSpeed,205);
    const accel=(300+def.speed*22+upg.engine*36)*(r.boost>0?2.1:1);
    if(input.up) vf+=accel*dt*(vf<maxSpeed?1:0);
    if(input.down) vf-= (vf>10?620:300)*dt;
    vf=clamp(vf,-170,maxSpeed+ (r.boost>0?60:0));
    // grip: kill lateral velocity
    let gripRate=6.5+gripStat*0.55;
    if(onIce) gripRate*=0.34;
    if(r.drifting) gripRate*=0.30;
    if(surf==='snow') gripRate*=0.8;
    vl*=Math.exp(-gripRate*dt);
    vf*=Math.exp(-(surf==='snow'?0.85:0.16)*dt);
    if(r.drifting&&rnd()<0.75) spawnParticles(r.x-fx*26,r.y-fy*26,1, r.driftCharge>=1.6?'#ffb03a':r.driftCharge>=0.7?'#5fc8ff':'#eaf6ff',70,0.45,6);
    if(r.boost>0){ r.boost-=dt; spawnParticles(r.x-fx*34,r.y-fy*34,2, r.boostKind==='aurora'?'#7dffb0':r.boostKind==='orange'?'#ff8a2a':'#5fc8ff',90,0.35,8); }
  }
  if(r.shield>0)r.shield-=dt;
  if(r.itemDelay>0)r.itemDelay-=dt;
  if(r.padCd>0)r.padCd-=dt;
  const nfx=Math.cos(r.angle), nfy=Math.sin(r.angle);
  r.vx=nfx*vf-nfy*vl; r.vy=nfy*vf+nfx*vl;
  r.x=clamp(r.x+r.vx*dt,40,WORLD.w-40); r.y=clamp(r.y+r.vy*dt,40,WORLD.h-40);
  r.speed=vf;
  updateProgress(r);
  // boost pads / shortcut
  for(const p of race.pads) if(r.padCd<=0&&Math.hypot(r.x-p.x,r.y-p.y)<62){ r.boost=Math.max(r.boost,0.95); r.boostKind='blue'; r.padCd=1.2; if(r.isPlayer){toast('⚡ BOOST PAD!');sfx.boost();} }
  if(surf==='shortcut'&&r.padCd<=0){ r.boost=Math.max(r.boost,0.8); r.boostKind='aurora'; r.padCd=1.5; if(r.isPlayer)toast('🔷 CRYSTAL SHORTCUT!'); }
}
function updateProgress(r){
  const N=race.N; let best=r.idx, bd=1e18;
  for(let k=-42;k<=42;k++){ const i=((r.idx+k)%N+N)%N, p=race.samples[i], d=(r.x-p.x)**2+(r.y-p.y)**2; if(d<bd){bd=d;best=i;} }
  let d=best-r.idx; if(d>N/2)d-=N; if(d<-N/2)d+=N;
  const prevLap=r.lap; r.s+=d; r.idx=best;
  r.lap=clamp(Math.floor(r.s/N)+1,1,LAPS);
  // slalom gates in order
  if(race.gates.length && !r.finished){
    const gIdx=race.gates[r.gates%race.gates.length], gp=race.samples[gIdx];
    if(Math.hypot(r.x-gp.x,r.y-gp.y)<race.track.width*0.66){ r.gates++; if(r.isPlayer)toast('🌌 GATE '+(r.gates%8||8)+'/8'); sfx.pickup(); }
  }
  if(r.lap>prevLap && race.countdown<=0){
    const lt=race.time-r.lapStart; r.lastLap=lt; r.lapStart=race.time;
    if(!r.bestLap||lt<r.bestLap)r.bestLap=lt;
    if(r.isPlayer){
      banner(r.lap>=LAPS?'🏁 FINAL LAP!':'LAP '+r.lap+' / '+LAPS); sfx.lap();
      if(mode==='trial') finishTrialLap(lt);
      race.fishes.forEach(f=>{f.active=true;});
    }
  }
  if(!r.finished && r.s>=LAPS*N && race.countdown<=0){
    r.finished=true; r.finishTime=race.time;
    if(r.isPlayer){ banner('🏁 FINISH!'); sfx.fanfare(); if(!r.stunnedEver)awardMedal('clean'); }
  }
}
function finishTrialLap(lt){
  const prev=save.ghost[race.track.id];
  if(prev && lt<prev.time) awardMedal('ghost');
  if(!prev || lt<prev.time){ save.ghost[race.track.id]={time:lt,frames:race.ghostRec}; save.bestLap[race.track.id]=lt; persist(); toast('👻 NEW GHOST LAP '+fmtTime(lt)); }
  race.ghostRec=[]; race.lapGhost=save.ghost[race.track.id]||null;
}

function stepRace(dt){
  if(!race||race.paused) return;
  if(race.countdown>0){ const before=Math.ceil(race.countdown); race.countdown-=dt; const after=Math.ceil(race.countdown);
    if(after!==before&&after>0)sfx.count(); if(race.countdown<=0){ race.countdown=0; race.racers.forEach(r=>r.lapStart=0); banner('GO!'); sfx.go(); } }
  else race.time+=dt;
  const p=race.player;
  const pInput = race.autopilot ? aiInput(p,dt) : {
    up:keys.ArrowUp||keys.KeyW, down:keys.ArrowDown||keys.KeyS,
    left:keys.ArrowLeft||keys.KeyA, right:keys.ArrowRight||keys.KeyD,
    drift:keys.Space||keys.ShiftLeft||keys.ShiftRight };
  for(const r of race.racers){
    if(r.finished){ // victory cruise
      r.vx*=Math.exp(-0.7*dt); r.vy*=Math.exp(-0.7*dt); r.x+=r.vx*dt; r.y+=r.vy*dt; continue; }
    stepRacer(r, r.isPlayer?pInput:aiInput(r,dt), dt);
  }
  // kart-kart soft collisions
  for(let i=0;i<race.racers.length;i++)for(let j=i+1;j<race.racers.length;j++){
    const a=race.racers[i],b=race.racers[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
    if(d>0&&d<52){ const push=(52-d)/2,ux=dx/d,uy=dy/d; a.x-=ux*push;a.y-=uy*push;b.x+=ux*push;b.y+=uy*push; }
  }
  // item boxes + fish
  for(const box of race.boxes){ if(!box.active){ box.timer-=dt; if(box.timer<=0)box.active=true; continue; }
    for(const r of race.racers) if(!r.item&&Math.hypot(r.x-box.x,r.y-box.y)<46){ box.active=false; box.timer=6; giveItemTo(r); break; } }
  for(const f of race.fishes){ if(!f.active){ f.timer-=dt; if(f.timer<=0)f.active=true; continue; }
    if(Math.hypot(p.x-f.x,p.y-f.y)<44){ f.active=false; f.timer=25; save.fish++; p.fishLap++; persist(); sfx.fish(); spawnParticles(f.x,f.y,8,'#ffd23f',120,0.5,5);
      if(save.fish>=60)awardMedal('fish'); } }
  // projectiles
  for(const pr of race.projectiles){
    pr.life-=dt;
    if(pr.type==='rocket'&&pr.target&&!pr.target.finished){
      const want=Math.atan2(pr.target.y-pr.y,pr.target.x-pr.x), cur=Math.atan2(pr.vy,pr.vx);
      const na=cur+clamp(angDiff(want,cur),-3.4*dt,3.4*dt), sp=Math.min(900,Math.hypot(pr.vx,pr.vy)+500*dt);
      pr.vx=Math.cos(na)*sp; pr.vy=Math.sin(na)*sp;
    }
    pr.x+=pr.vx*dt; pr.y+=pr.vy*dt;
    if(rnd()<0.8)spawnParticles(pr.x,pr.y,1,pr.type==='rocket'?'#ffd23f':'#dff3ff',40,0.35,5);
    for(const r of race.racers){ if(r!==pr.owner&&!r.finished&&Math.hypot(r.x-pr.x,r.y-pr.y)<40){ hitRacer(r,pr.owner); pr.life=0; break; } }
  }
  race.projectiles=race.projectiles.filter(pr=>pr.life>0);
  for(const pt of race.particles){ pt.life-=dt; pt.x+=pt.vx*dt; pt.y+=pt.vy*dt; pt.vx*=0.94; pt.vy*=0.94; }
  race.particles=race.particles.filter(pt=>pt.life>0);
  // ghost recording (trial)
  if(mode==='trial'&&race.countdown<=0&&!p.finished){ race.ghostTimer+=dt;
    if(race.ghostTimer>=0.1){ race.ghostTimer=0; race.ghostRec.push([Math.round(p.x),Math.round(p.y),+p.angle.toFixed(2)]); } }
  // camera
  race.camX=lerp(race.camX,p.x+Math.cos(p.angle)*70,1-Math.exp(-4*dt));
  race.camY=lerp(race.camY,p.y+Math.sin(p.angle)*70,1-Math.exp(-4*dt));
  // race end
  const allDone=race.racers.every(r=>r.finished);
  if((p.finished||allDone)&&!race.over){ race.overTimer+=dt; if(race.overTimer>1.4||allDone) finishRace(); }
}
function finishRace(){
  race.over=true;
  const order=standings();
  race.results=order.map((r,i)=>({ id:r.def.id, name:r.def.name, color:r.def.color, pos:i+1,
    time:r.finishTime, points:mode==='trial'?0:CUP_POINTS[i], isPlayer:r.isPlayer }));
  if(mode==='cup'&&!race.pointsAwarded){ race.pointsAwarded=true;
    race.results.forEach(res=>{ cup.points[res.id]=(cup.points[res.id]||0)+res.points; });
    cup.results.push({track:race.track.name,results:race.results}); }
  const pr=race.results.find(r=>r.isPlayer);
  // photo finish: any rival within 1s of player finish
  if(pr&&pr.time!=null) for(const r of race.racers) if(!r.isPlayer&&r.finishTime!=null&&Math.abs(r.finishTime-pr.time)<1) awardMedal('photo');
  if(mode==='cup'&&cup.raceIdx>=2){ const champ=[...RACERS].sort((a,b)=>(cup.points[b.id]||0)-(cup.points[a.id]||0))[0];
    if(champ.id===race.player.def.id) awardMedal('cup'); }
  screen='podium'; sfx.fanfare();
}

// ---------- art helpers ----------
function panel(x,y,w,h,fill='rgba(8,26,54,0.88)',stroke='rgba(127,212,255,0.55)'){
  ctx.fillStyle=fill; rr(x,y,w,h,16); ctx.fill(); ctx.strokeStyle=stroke; ctx.lineWidth=2; ctx.stroke();
}
function text(str,x,y,size=20,color='#eaf6ff',align='left',weight=800){
  ctx.font=weight+' '+size+'px system-ui, sans-serif'; ctx.textAlign=align; ctx.textBaseline='middle';
  ctx.fillStyle='rgba(2,10,26,0.55)'; ctx.fillText(str,x+2,y+2);
  ctx.fillStyle=color; ctx.fillText(str,x,y);
}
function auroraSky(topH=210,alpha=1){
  const g=ctx.createLinearGradient(0,0,0,H); g.addColorStop(0,'#061638'); g.addColorStop(0.45,'#0a2a5e'); g.addColorStop(1,'#123a6e');
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  seed=999; ctx.fillStyle='#ffffff';
  for(let i=0;i<130;i++){ const x=rnd()*W,y=rnd()*topH*1.6; ctx.globalAlpha=0.25+rnd()*0.75; ctx.fillRect(x,y,2,2); }
  ctx.globalAlpha=1;
  const bands=[['rgba(64,255,170,0.34)',0],['rgba(64,200,255,0.28)',42],['rgba(190,110,255,0.24)',84]];
  for(const [col,off] of bands){ ctx.beginPath();
    for(let x=0;x<=W;x+=32){ const y=38+off+Math.sin(x*0.006+renderT*0.35+off)*26+Math.sin(x*0.017-renderT*0.2)*10; x===0?ctx.moveTo(x,y):ctx.lineTo(x,y); }
    for(let x=W;x>=0;x-=32){ const y=118+off+Math.sin(x*0.006+renderT*0.35+off)*26; ctx.lineTo(x,y); }
    ctx.closePath(); ctx.fillStyle=col; ctx.globalAlpha=alpha; ctx.fill(); ctx.globalAlpha=1; }
  // moon
  ctx.fillStyle='#f4f9ff'; ctx.beginPath(); ctx.arc(1180,74,30,0,TAU); ctx.fill();
  ctx.fillStyle='#dbe9f7'; ctx.beginPath(); ctx.arc(1168,64,7,0,TAU); ctx.arc(1192,86,5,0,TAU); ctx.fill();
}
function drawCastle(x,y,s=1){
  ctx.save(); ctx.translate(x,y); ctx.scale(s,s);
  ctx.fillStyle='rgba(20,50,100,0.25)'; ctx.beginPath(); ctx.ellipse(0,118,190,30,0,0,TAU); ctx.fill();
  const tower=(tx,tw,th)=>{ const g=ctx.createLinearGradient(tx-tw/2,0,tx+tw/2,0); g.addColorStop(0,'#bfe2fb'); g.addColorStop(0.5,'#eaf6ff'); g.addColorStop(1,'#8fc4ee');
    ctx.fillStyle=g; rr(tx-tw/2,110-th,tw,th,8); ctx.fill(); ctx.strokeStyle='#5d94c8'; ctx.lineWidth=3; ctx.stroke();
    ctx.fillStyle='#2f6fb8'; ctx.beginPath(); ctx.moveTo(tx-tw/2-10,112-th); ctx.lineTo(tx,58-th); ctx.lineTo(tx+tw/2+10,112-th); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#ffd23f'; ctx.beginPath(); ctx.arc(tx,54-th,7,0,TAU); ctx.fill();
    ctx.fillStyle='#ffe9a3'; rr(tx-11,140-th,22,30,10); ctx.fill(); ctx.strokeStyle='#c79a12'; ctx.lineWidth=2; ctx.stroke(); };
  tower(-130,86,190); tower(130,86,190); tower(0,130,290);
  ctx.fillStyle='#dcefff'; rr(-185,30,370,86,12); ctx.fill(); ctx.strokeStyle='#5d94c8'; ctx.lineWidth=3; ctx.stroke();
  ctx.fillStyle='#123a6e'; rr(-34,48,68,68,30); ctx.fill();
  ctx.fillStyle='#7fd4ff'; ctx.beginPath(); ctx.moveTo(0,-268); ctx.lineTo(26,-208); ctx.lineTo(0,-182); ctx.lineTo(-26,-208); ctx.closePath(); ctx.fill();
  ctx.strokeStyle='#dff3ff'; ctx.lineWidth=2; ctx.stroke();
  // banner
  ctx.fillStyle='#2f9df4'; rr(-70,-96,140,34,8); ctx.fill(); text('❄ GUGU ❄',0,-78,21,'#ffffff','center');
  ctx.restore();
}
function drawPine(x,y,s=1){
  ctx.save(); ctx.translate(x,y); ctx.scale(s,s);
  ctx.fillStyle='rgba(20,50,100,0.22)'; ctx.beginPath(); ctx.ellipse(4,26,30,8,0,0,TAU); ctx.fill();
  ctx.fillStyle='#6b4632'; ctx.fillRect(-5,8,10,20);
  for(let i=0;i<3;i++){ const w=64-i*15, yy=16-i*26; ctx.fillStyle=i%2?'#1d6e52':'#23825f';
    ctx.beginPath(); ctx.moveTo(-w/2,yy); ctx.lineTo(0,yy-44); ctx.lineTo(w/2,yy); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.moveTo(-w/4,yy-22); ctx.lineTo(0,yy-44); ctx.lineTo(w/4,yy-22); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
function drawFish(x,y,s=1,glow=true){
  ctx.save(); ctx.translate(x,y); ctx.scale(s,s);
  if(glow){ const g=ctx.createRadialGradient(0,0,2,0,0,30); g.addColorStop(0,'rgba(255,210,63,0.55)'); g.addColorStop(1,'rgba(255,210,63,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,30,0,TAU); ctx.fill(); }
  ctx.fillStyle='#ffd23f'; ctx.strokeStyle='#c79a12'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.ellipse(0,0,17,10,0,0,TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-15,0); ctx.lineTo(-27,-10); ctx.lineTo(-27,10); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle='#123a6e'; ctx.beginPath(); ctx.arc(8,-2,3,0,TAU); ctx.fill();
  ctx.strokeStyle='#c79a12'; ctx.beginPath(); ctx.arc(2,0,8,-1.1,1.1); ctx.stroke();
  ctx.restore();
}
function drawKart(r, opts={}){
  const def=r.def, ghost=opts.ghost;
  ctx.save(); ctx.translate(r.x,r.y);
  if(ghost)ctx.globalAlpha=0.42;
  ctx.fillStyle='rgba(10,30,70,0.32)'; ctx.beginPath(); ctx.ellipse(4,16,42,17,0,0,TAU); ctx.fill();
  let ang=r.angle+(r.drifting?r.driftDir*0.5:0)+(r.stun>0?r.spin:0);
  ctx.rotate(ang);
  // boost flames
  if(r.boost>0&&!ghost){ const fl=54+Math.sin(renderT*40+r.x)*12;
    const cols=r.boostKind==='aurora'?['#7dffb0','#37d6c8']:r.boostKind==='orange'?['#ff8a2a','#ffd23f']:['#5fc8ff','#bfeaff'];
    for(const oy of[-13,13]){ const g=ctx.createLinearGradient(-34,0,-34-fl-26,0); g.addColorStop(0,cols[1]); g.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle=g; ctx.beginPath(); ctx.moveTo(-32,oy-8); ctx.lineTo(-34-fl-26,oy); ctx.lineTo(-32,oy+8); ctx.closePath(); ctx.fill(); } }
  // wheels
  ctx.fillStyle='#16202e';
  for(const [wx,wy] of [[24,-26],[24,26],[-24,-27],[-24,27]]){ rr(wx-11,wy-8,22,16,6); ctx.fill(); ctx.fillStyle='#3d5a78'; ctx.beginPath(); ctx.arc(wx,wy,5,0,TAU); ctx.fill(); ctx.fillStyle='#16202e'; }
  // body
  const g=ctx.createLinearGradient(0,-28,0,28); g.addColorStop(0,def.color); g.addColorStop(1,def.dark);
  ctx.fillStyle=g; rr(-36,-27,74,54,20); ctx.fill(); ctx.strokeStyle='rgba(6,24,52,0.7)'; ctx.lineWidth=3; ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,0.85)'; rr(8,-9,28,18,9); ctx.fill();           // nose stripe
  ctx.fillStyle=def.dark; rr(-40,-30,12,60,5); ctx.fill();                          // spoiler
  ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.arc(-16,0,12,0,TAU); ctx.fill();
  text(String(RACERS.indexOf(def)+1),-16,1,15,def.dark,'center');
  // penguin driver
  ctx.fillStyle='#1b2735'; ctx.beginPath(); ctx.arc(2,0,17,0,TAU); ctx.fill();
  ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.ellipse(7,0,11,12,0,0,TAU); ctx.fill();
  ctx.fillStyle='#1b2735'; ctx.beginPath(); ctx.arc(10,-5,2.6,0,TAU); ctx.arc(10,5,2.6,0,TAU); ctx.fill();
  ctx.fillStyle='#ff9d2e'; ctx.beginPath(); ctx.moveTo(15,-4); ctx.lineTo(24,0); ctx.lineTo(15,4); ctx.closePath(); ctx.fill();
  // scarf flowing back
  ctx.strokeStyle=def.scarf; ctx.lineWidth=7; ctx.lineCap='round'; ctx.beginPath();
  ctx.moveTo(-8,0); ctx.quadraticCurveTo(-26,Math.sin(renderT*9+r.y)*6,-42,Math.sin(renderT*9+r.y+1)*9); ctx.stroke();
  if(def.id==='gugu'){ ctx.fillStyle='#ffd23f'; ctx.beginPath();
    ctx.moveTo(-6,-13); ctx.lineTo(-2,-24); ctx.lineTo(3,-14); ctx.lineTo(8,-25); ctx.lineTo(12,-13); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='#c79a12'; ctx.lineWidth=1.5; ctx.stroke(); }
  ctx.restore();
  if(r.shield>0&&!ghost){ ctx.strokeStyle='rgba(140,230,255,0.9)'; ctx.lineWidth=3; ctx.fillStyle='rgba(140,230,255,0.16)';
    ctx.beginPath(); ctx.arc(r.x,r.y,52+Math.sin(renderT*6)*3,0,TAU); ctx.fill(); ctx.stroke(); }
  if(r.stun>0&&!ghost){ for(let i=0;i<3;i++){ const a=renderT*7+i*TAU/3; text('⭐',r.x+Math.cos(a)*34,r.y-38+Math.sin(a)*9,17,'#ffd23f','center'); } }
  if(opts.label&&!ghost){ text(def.name,r.x,r.isPlayer?r.y+58:r.y-52,16,r.isPlayer?'#b97e06':'#ffffff','center'); }
  if(r.isPlayer&&!ghost){ const bob=Math.sin(renderT*5)*4; ctx.fillStyle='#ffd23f';
    ctx.beginPath(); ctx.moveTo(r.x-11,r.y-78+bob); ctx.lineTo(r.x+11,r.y-78+bob); ctx.lineTo(r.x,r.y-62+bob); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='#c79a12'; ctx.lineWidth=2; ctx.stroke(); }
}

// prerendered track backdrop
const trackCanvasCache={};
function trackCanvas(trackIdx){
  if(trackCanvasCache[trackIdx])return trackCanvasCache[trackIdx];
  const track=TRACKS[trackIdx], samples=trackSamples[trackIdx], N=samples.length;
  const c=document.createElement('canvas'); c.width=WORLD.w; c.height=WORLD.h;
  const g=c.getContext('2d'), saveCtx=ctx;
  // draw with local helpers by temporarily swapping global ctx via closure trick:
  const snow=g.createLinearGradient(0,0,0,WORLD.h); snow.addColorStop(0,'#eaf4ff'); snow.addColorStop(1,'#c9e2f8');
  g.fillStyle=snow; g.fillRect(0,0,WORLD.w,WORLD.h);
  seed=4242+trackIdx*777;
  for(let i=0;i<900;i++){ g.fillStyle=rnd()<0.5?'rgba(255,255,255,0.8)':'rgba(150,195,235,0.5)';
    g.beginPath(); g.arc(rnd()*WORLD.w,rnd()*WORLD.h,1.5+rnd()*3,0,TAU); g.fill(); }
  if(track.lake){ g.fillStyle='rgba(110,200,230,0.5)'; g.beginPath(); g.ellipse(1300,960,760,470,0.1,0,TAU); g.fill();
    g.strokeStyle='rgba(255,255,255,0.65)'; g.lineWidth=3;
    for(let i=0;i<14;i++){ const x=700+rnd()*1200,y=620+rnd()*680; g.beginPath(); g.moveTo(x,y); g.lineTo(x+60+rnd()*90,y+(rnd()-0.5)*40); g.lineTo(x+130+rnd()*90,y+(rnd()-0.5)*60); g.stroke(); } }
  const path=(w,col,dash)=>{ g.beginPath(); samples.forEach((p,i)=>i===0?g.moveTo(p.x,p.y):g.lineTo(p.x,p.y)); g.closePath();
    g.strokeStyle=col; g.lineWidth=w; g.lineJoin='round'; g.lineCap='round'; g.setLineDash(dash||[]); g.stroke(); g.setLineDash([]); };
  // shortcut strip under ribbon edges
  if(track.shortcut){ g.strokeStyle='rgba(160,225,255,0.95)'; g.lineWidth=130; g.lineCap='round';
    g.beginPath(); g.moveTo(track.shortcut.a[0],track.shortcut.a[1]); g.lineTo(track.shortcut.b[0],track.shortcut.b[1]); g.stroke();
    g.strokeStyle='rgba(64,200,255,0.8)'; g.lineWidth=6; g.setLineDash([18,16]);
    g.beginPath(); g.moveTo(track.shortcut.a[0],track.shortcut.a[1]); g.lineTo(track.shortcut.b[0],track.shortcut.b[1]); g.stroke(); g.setLineDash([]); }
  path(track.width+44,'#ffffff');                       // snowbank edge
  path(track.width+18,'#e8483f');                       // red kerb hint (thin ring via overpaint)
  path(track.width,track.theme.ribbon);                 // ice ribbon
  path(track.width-64,track.theme.ice);                 // polished centre
  path(5,'rgba(255,255,255,0.75)',[26,30]);             // centre dashes
  // start line checkers
  const s0=samples[0]; g.save(); g.translate(s0.x,s0.y); g.rotate(s0.ang);
  for(let rI=0;rI<2;rI++)for(let cI=0;cI<10;cI++){ g.fillStyle=(rI+cI)%2?'#16202e':'#ffffff';
    g.fillRect(rI*22-22,-track.width/2+cI*(track.width/10),22,track.width/10); }
  g.restore();
  // boost pads + ice patches baked
  [0.22,0.58,0.80].forEach(f=>{ const p=samples[Math.floor(f*N)]; g.save(); g.translate(p.x,p.y); g.rotate(p.ang);
    g.fillStyle='rgba(20,90,160,0.85)'; rr2(g,-16,-58,72,116,12); g.fill();
    g.fillStyle='#ffd23f'; for(let k=0;k<3;k++){ g.beginPath(); g.moveTo(k*22-8,-34); g.lineTo(k*22+14,0); g.lineTo(k*22-8,34); g.lineTo(k*22+2,0); g.closePath(); g.fill(); }
    g.restore(); });
  const iceList=[]; [0.35,0.68].forEach((f,k)=>{ const p=samples[Math.floor(f*N)],lat=k?50:-50; iceList.push({x:p.x+p.nx*lat,y:p.y+p.ny*lat,r:120}); });
  if(track.lake)[0.12,0.48,0.88].forEach(f=>{ const p=samples[Math.floor(f*N)]; iceList.push({x:p.x,y:p.y,r:150}); });
  for(const cI of iceList){ g.fillStyle='rgba(235,250,255,0.88)'; g.beginPath(); g.ellipse(cI.x,cI.y,cI.r,cI.r*0.72,0.4,0,TAU); g.fill();
    g.strokeStyle='rgba(120,190,230,0.9)'; g.lineWidth=3; g.stroke();
    g.strokeStyle='rgba(140,200,240,0.8)'; g.lineWidth=2;
    for(let i=0;i<5;i++){ g.beginPath(); g.moveTo(cI.x-cI.r*0.6+i*22,cI.y-20+i*9); g.lineTo(cI.x+cI.r*0.4,cI.y+26-i*11); g.stroke(); } }
  // pines away from ribbon
  seed=31337+trackIdx*101; let placed=0,tries=0;
  while(placed<110&&tries<900){ tries++; const x=70+rnd()*(WORLD.w-140), y=70+rnd()*(WORLD.h-140);
    let ok=true; for(let i=0;i<N;i+=6){ const p=samples[i]; if((x-p.x)**2+(y-p.y)**2<(track.width/2+85)**2){ok=false;break;} }
    if(track.castle&&Math.hypot(x-track.castle[0],y-track.castle[1])<300)ok=false;
    if(!ok)continue;
    // draw pine on g
    g.save(); g.translate(x,y); const s=0.8+rnd()*0.9; g.scale(s,s);
    g.fillStyle='rgba(20,50,100,0.22)'; g.beginPath(); g.ellipse(4,26,30,8,0,0,TAU); g.fill();
    g.fillStyle='#6b4632'; g.fillRect(-5,8,10,20);
    for(let i=0;i<3;i++){ const w=64-i*15, yy=16-i*26; g.fillStyle=i%2?'#1d6e52':'#23825f';
      g.beginPath(); g.moveTo(-w/2,yy); g.lineTo(0,yy-44); g.lineTo(w/2,yy); g.closePath(); g.fill();
      g.fillStyle='rgba(255,255,255,0.85)'; g.beginPath(); g.moveTo(-w/4,yy-22); g.lineTo(0,yy-44); g.lineTo(w/4,yy-22); g.closePath(); g.fill(); }
    g.restore(); placed++; }
  trackCanvasCache[trackIdx]=c; return c;
}
function rr2(g,x,y,w,h,r){ g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); }

// ---------- buttons ----------
function button(id,x,y,w,h,label,action,opts={}){
  buttons.push({id,x,y,w,h,label,action});
  const hover=mouse.x>=x&&mouse.x<=x+w&&mouse.y>=y&&mouse.y<=y+h;
  const fill=opts.fill||(hover?'#2f9df4':'#17548f');
  ctx.fillStyle='rgba(4,16,38,0.45)'; rr(x+3,y+5,w,h,14); ctx.fill();
  const g=ctx.createLinearGradient(0,y,0,y+h); g.addColorStop(0,opts.fill2||fill); g.addColorStop(1,fill);
  ctx.fillStyle=opts.disabled?'#3d5a78':g; rr(x,y,w,h,14); ctx.fill();
  ctx.strokeStyle=opts.stroke||'rgba(190,235,255,0.9)'; ctx.lineWidth=2.5; ctx.stroke();
  text(label,x+w/2,y+h/2+1,opts.size||22,opts.disabled?'#9db8d2':'#ffffff','center');
}
function statBar(x,y,w,label,val,color){
  text(label,x,y,15,'#bfe3ff','left',700);
  ctx.fillStyle='rgba(10,30,64,0.85)'; rr(x+74,y-8,w,16,8); ctx.fill();
  ctx.fillStyle=color; rr(x+74,y-8,w*clamp(val/12,0,1),16,8); ctx.fill();
  text(String(val),x+82+w,y,15,'#ffffff','left');
}
function fishBadge(x,y){ panel(x,y,150,44); drawFish(x+30,y+22,0.95); text(String(save.fish),x+58,y+23,24,'#ffd23f','left'); }

// ---------- screens ----------
function drawTitle(){
  auroraSky(300);
  // snow ground
  ctx.fillStyle='#dceeff'; ctx.beginPath(); ctx.moveTo(0,560);
  for(let x=0;x<=W;x+=80)ctx.lineTo(x,545+Math.sin(x*0.01)*16);
  ctx.lineTo(W,H); ctx.lineTo(0,H); ctx.closePath(); ctx.fill();
  drawCastle(640,300,0.92);
  drawPine(90,520,1.5); drawPine(180,560,1.1); drawPine(1180,520,1.5); drawPine(1080,565,1.05);
  text('GUGU ICE KART',640,86,76,'#ffffff','center',900);
  text('🏆 GRAND PRIX 🏆',640,142,40,'#ffd23f','center',900);
  panel(212,162,856,40,'rgba(8,26,54,0.82)');
  text('8 named racers · 3 icy tracks · 3 laps · drift-boost tiers · 4 items · cup points · garage · medals · ghost',640,183,20,'#bfe3ff','center',700);
  // kart lineup
  RACERS.forEach((d,i)=>{ const fake={def:d,x:250+i*112,y:636,angle:-0.12,drifting:false,boost:i%3===0?1:0,boostKind:'blue',shield:0,stun:0,isPlayer:false};
    drawKart(fake,{}); text(d.name,250+i*112,690,14,'#123a6e','center'); });
  button('race',470,392,340,64,'🏁  RACE!',()=>{screen='racers';sfx.click();},{size:30,fill:'#1d9e57',fill2:'#37d67a'});
  button('garage',470,468,164,52,'🔧 GARAGE',()=>{screen='garage';sfx.click();},{size:20});
  button('help',646,468,164,52,'❓ HOW TO PLAY',()=>{helpReturn='title';screen='help';sfx.click();},{size:19});
  fishBadge(1086,18);
  panel(24,18,300,44); text('🎖️ Medals '+save.medals.length+'/6',42,41,20,'#ffffff','left');
  button('sound',24,640,150,46,isMuted()?'🔇 SOUND OFF':'🔊 SOUND ON',()=>{setMuted(!isMuted());sfx.click();},{size:17});
}
function drawRacers(){
  auroraSky(190);
  text('CHOOSE YOUR RACER',640,58,44,'#ffffff','center',900);
  text('8 penguins · distinct speed / grip / boost — your garage upgrades apply on top',640,96,19,'#bfe3ff','center',700);
  RACERS.forEach((d,i)=>{
    const x=70+(i%4)*292, y=128+Math.floor(i/4)*252, w=272, h=232, sel=save.racer===i;
    panel(x,y,w,h,sel?'rgba(24,80,50,0.92)':'rgba(8,26,54,0.88)',sel?'#37d67a':'rgba(127,212,255,0.55)');
    buttons.push({id:'racer-'+d.id,x,y,w,h,label:d.name,action:()=>{save.racer=i;persist();sfx.click();}});
    const fake={def:d,x:x+w/2,y:y+66,angle:0,drifting:false,boost:0,shield:0,stun:0,isPlayer:sel};
    ctx.save(); ctx.translate(x+w/2,y+66); ctx.scale(1.25,1.25); ctx.translate(-(x+w/2),-(y+66)); drawKart(fake,{}); ctx.restore();
    text(d.name,x+w/2,y+122,26,sel?'#7dffb0':'#ffffff','center',900);
    text(d.title,x+w/2,y+146,16,'#bfe3ff','center',700);
    statBar(x+26,y+172,120,'SPEED',d.speed,'#ff8a2a');
    statBar(x+26,y+196,120,'GRIP',d.grip,'#37d6c8');
    statBar(x+26,y+220,120,'BOOST',d.boost,'#b18cff');
    if(sel)text('✔ SELECTED',x+w-14,y+24,16,'#7dffb0','right');
  });
  button('back',70,648,150,50,'← BACK',()=>{screen='title';sfx.click();});
  button('to-tracks',900,648,310,54,'TRACKS & CUP →',()=>{screen='tracks';sfx.click();},{fill:'#1d9e57',fill2:'#37d67a',size:24});
  fishBadge(1086,18);
}
function drawTracks(){
  auroraSky(180);
  text(mode==='cup'?'🏆 GRAND PRIX CUP':mode==='trial'?'👻 TIME TRIAL':'🏁 SINGLE RACE',640,52,42,'#ffffff','center',900);
  // mode tabs
  [['cup','🏆 GRAND PRIX CUP'],['single','🏁 SINGLE RACE'],['trial','👻 TIME TRIAL']].forEach(([m,label],i)=>{
    button('mode-'+m,290+i*240,84,228,46,label,()=>{mode=m;if(m==='cup'){cup={raceIdx:0,points:{},results:[]};}sfx.click();},
      {size:17,fill:mode===m?'#1d9e57':'#17548f',fill2:mode===m?'#37d67a':'#2f9df4'});
  });
  TRACKS.forEach((t,i)=>{
    const x=60+i*400,y=152,w=380,h=330,sel=selTrack===i;
    panel(x,y,w,h,sel?'rgba(24,80,50,0.92)':'rgba(8,26,54,0.88)',sel?'#37d67a':'rgba(127,212,255,0.55)');
    buttons.push({id:'track-'+t.id,x,y,w,h:250,label:t.name,action:()=>{selTrack=i;sfx.click();}});
    // mini map
    const samples=trackSamples[i];
    ctx.save(); ctx.translate(x+30,y+18); ctx.scale(320/WORLD.w,190/WORLD.h);
    ctx.fillStyle='#dceeff'; rr(0,0,WORLD.w,WORLD.h,120); ctx.fill();
    ctx.beginPath(); samples.forEach((p,k)=>k===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y)); ctx.closePath();
    ctx.strokeStyle='#ffffff'; ctx.lineWidth=210; ctx.lineJoin='round'; ctx.stroke();
    ctx.strokeStyle=t.theme.ribbon; ctx.lineWidth=150; ctx.stroke();
    ctx.fillStyle='#e8483f'; ctx.beginPath(); ctx.arc(samples[0].x,samples[0].y,80,0,TAU); ctx.fill();
    ctx.restore();
    text((i+1)+'. '+t.name,x+w/2,y+238,25,sel?'#7dffb0':'#ffffff','center',900);
    text(t.sub,x+w/2,y+268,16,'#bfe3ff','center',700);
    text('3 laps'+(t.gates?' · 8 gates/lap':'')+(t.shortcut?' · crystal shortcut':'')+(t.lake?' · black ice':'')+' · best '+(save.bestLap[t.id]?fmtTime(save.bestLap[t.id]):'--:--.-'),x+w/2,y+296,16,'#ffd23f','center',700);
    if(mode==='cup')text('Cup race '+(i+1)+' of 3',x+w/2,y+318,15,'#9fd8ff','center',700);
  });
  // cup points table
  panel(60,500,760,128);
  text('🏆 CUP POINTS',84,526,20,'#ffd23f','left',900);
  CUP_POINTS.forEach((p,i)=>{ const x=84+i*92; text(['1st','2nd','3rd','4th','5th','6th','7th','8th'][i],x,558,16,'#bfe3ff','left',700);
    text(p+' pts',x,588,21,'#ffffff','left',900); });
  text('Drift blue→orange for boost · item boxes every lap · golden fish buy garage upgrades',84,614,16,'#9fd8ff','left',700);
  const startLabel=mode==='cup'?'🏁 START CUP — CASTLE CIRCUIT':mode==='trial'?'👻 START TIME TRIAL':'🏁 START RACE';
  button('start-race',848,500,372,72,startLabel,()=>{ if(mode==='cup'){cup={raceIdx:0,points:{},results:[]};startRace(0,'cup');} else startRace(selTrack,mode); sfx.go(); },
    {size:21,fill:'#1d9e57',fill2:'#37d67a'});
  button('back',848,588,180,46,'← RACERS',()=>{screen='racers';sfx.click();},{size:18});
  button('garage2',1040,588,180,46,'🔧 GARAGE',()=>{screen='garage';sfx.click();},{size:18});
  fishBadge(1086,18);
}
function drawGarage(){
  auroraSky(180);
  text('🔧 ICE GARAGE',640,54,44,'#ffffff','center',900);
  const d=RACERS[save.racer];
  text('Upgrades for '+d.name+' · bought with golden fish collected on track · saved automatically',640,94,19,'#bfe3ff','center',700);
  fishBadge(1086,18);
  // racer card
  panel(60,130,400,330);
  const fake={def:d,x:260,y:226,angle:0,drifting:false,boost:1,boostKind:'orange',shield:0,stun:0,isPlayer:false};
  ctx.save(); ctx.translate(260,226); ctx.scale(1.7,1.7); ctx.translate(-260,-226); drawKart(fake,{}); ctx.restore();
  text(d.name+' — '+d.title,260,308,25,'#ffffff','center',900);
  statBar(96,344,190,'SPEED',d.speed+save.upgrades.engine,'#ff8a2a');
  statBar(96,374,190,'GRIP',d.grip+save.upgrades.grip,'#37d6c8');
  statBar(96,404,190,'BOOST',d.boost+save.upgrades.boost,'#b18cff');
  text('(base + garage levels)',260,436,15,'#9fd8ff','center',700);
  // upgrades
  UPGRADES.forEach((u,i)=>{
    const x=492,y=130+i*112,w=728,h=100,lvl=save.upgrades[u.id],maxed=lvl>=3,cost=maxed?null:u.costs[lvl];
    panel(x,y,w,h);
    text(u.icon+' '+u.name,x+24,y+32,25,'#ffffff','left',900);
    text(u.desc,x+24,y+64,17,'#bfe3ff','left',700);
    for(let k=0;k<3;k++){ ctx.fillStyle=k<lvl?'#37d67a':'rgba(120,160,200,0.35)'; rr(x+330+k*52,y+30,44,20,8); ctx.fill();
      text('Lv'+(k+1),x+352+k*52,y+66,14,k<lvl?'#7dffb0':'#9db8d2','center',700); }
    if(maxed) text('MAX ✔',x+w-90,y+50,24,'#7dffb0','center',900);
    else button('buy-'+u.id,x+w-196,y+24,172,52,'BUY · 🐟 '+cost,()=>buyUpgrade(u.id),
      {size:20,fill:save.fish>=cost?'#1d9e57':'#5a4a2a',fill2:save.fish>=cost?'#37d67a':'#8a743a'});
  });
  // medals row
  panel(60,486,1160,118);
  text('🎖️ MEDALS '+save.medals.length+'/6',84,514,20,'#ffd23f','left',900);
  MEDALS.forEach((m,i)=>{ const x=84+i*192, got=save.medals.includes(m.id);
    ctx.globalAlpha=got?1:0.38; text(m.icon,x+16,552,30,'#ffffff','left'); ctx.globalAlpha=1;
    text(m.name,x+52,544,15,got?'#7dffb0':'#9db8d2','left',900);
    text(m.desc,x+52,568,12.5,'#bfe3ff','left',600); });
  button('back',60,632,170,52,'← BACK',()=>{screen='title';sfx.click();});
  button('race-from-garage',880,632,340,56,'🏁 TO THE TRACKS →',()=>{screen='tracks';sfx.click();},{fill:'#1d9e57',fill2:'#37d67a',size:22});
}
function buyUpgrade(id){
  const u=UPGRADES.find(x=>x.id===id), lvl=save.upgrades[id];
  if(lvl>=3) return false;
  const cost=u.costs[lvl];
  if(save.fish<cost){ toast('🐟 Need '+cost+' golden fish — race to collect more!'); sfx.denied(); return false; }
  save.fish-=cost; save.upgrades[id]++; persist(); sfx.buy();
  toast(u.icon+' '+u.name+' → Lv'+save.upgrades[id]); return true;
}
function drawHelp(){
  auroraSky(180);
  panel(190,60,900,600);
  text('❓ HOW TO PLAY',640,104,38,'#ffffff','center',900);
  const lines=[
    ['🏎️ DRIVE','Arrows / WASD — steer, accelerate, brake & reverse'],
    ['🔥 DRIFT','Hold SPACE / SHIFT while steering: blue flames, then ORANGE. Release = boost!'],
    ['🎁 ITEMS','Drive through item boxes. E / CTRL uses: ❄️ snowball · 🐟 fish rocket · 🫧 shield · 🌌 aurora boost'],
    ['⚡ TRACK','Boost pads launch you · pale ice patches kill grip · snow banks slow you · 🔷 crystal gate = shortcut'],
    ['🐟 FISH','Golden fish lines are currency — spend them in the garage (engine / tyres / aurora tank)'],
    ['🏆 CUP','Grand Prix = 3 tracks, points 15·12·10·8·6·4·2·1. Most points lifts the cup'],
    ['🌌 SLALOM','Aurora Slalom: thread the 8 glowing gates in order, every lap'],
    ['👻 GHOST','Time Trial records your best lap and races its ghost kart'],
    ['⏸️ PAUSE','P / Esc pauses · R restarts the race'],
  ];
  lines.forEach(([a,b],i)=>{ text(a,240,156+i*52,20,'#ffd23f','left',900); text(b,430,156+i*52,18,'#eaf6ff','left',600); });
  button('help-back',490,596,300,52,'← BACK',()=>{screen=helpReturn;sfx.click();},{size:22});
}

function drawRace(){
  const p=race.player, zoom=0.92;
  const camX=clamp(race.camX,W/2/zoom,WORLD.w-W/2/zoom), camY=clamp(race.camY,H/2/zoom,WORLD.h-H/2/zoom);
  ctx.fillStyle='#0a2a5e'; ctx.fillRect(0,0,W,H);
  ctx.save(); ctx.translate(W/2,H/2); ctx.scale(zoom,zoom); ctx.translate(-camX,-camY);
  ctx.drawImage(trackCanvas(race.trackIdx),0,0);
  if(race.track.castle) drawCastle(race.track.castle[0],race.track.castle[1],1.05);
  // crystal shortcut gate
  if(race.track.shortcut){ const [gx,gy]=race.track.shortcut.a;
    ctx.strokeStyle='#7fd4ff'; ctx.lineWidth=10; ctx.beginPath(); ctx.moveTo(gx-64,gy+44); ctx.lineTo(gx,gy-86); ctx.lineTo(gx+64,gy+44); ctx.stroke();
    ctx.fillStyle='#bfeaff'; ctx.beginPath(); ctx.moveTo(gx,gy-118); ctx.lineTo(gx+24,gy-66); ctx.lineTo(gx,gy-42); ctx.lineTo(gx-24,gy-66); ctx.closePath(); ctx.fill();
    text('🔷 SHORTCUT',gx,gy-140,24,'#dff3ff','center',900); }
  // slalom gates (next gate glows)
  if(race.gates.length){ race.gates.forEach((gi,k)=>{ const gp=race.samples[gi], isNext=(p.gates%8)===k;
      const hw=race.track.width/2-14, x1=gp.x+gp.nx*hw,y1=gp.y+gp.ny*hw,x2=gp.x-gp.nx*hw,y2=gp.y-gp.ny*hw;
      ctx.strokeStyle=isNext?'rgba(125,255,176,0.95)':'rgba(160,180,255,0.45)'; ctx.lineWidth=isNext?9:5;
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
      for(const [px,py] of [[x1,y1],[x2,y2]]){ ctx.fillStyle=isNext?'#37d67a':'#7b8fd3'; ctx.beginPath(); ctx.arc(px,py,isNext?17:12,0,TAU); ctx.fill();
        text(String(k+1),px,py+1,isNext?19:14,'#ffffff','center',900); }
      if(isNext)text('🌌 GATE '+(k+1),gp.x,gp.y-race.track.width/2-34,24,'#7dffb0','center',900); }); }
  // fish + boxes
  for(const f of race.fishes) if(f.active) drawFish(f.x,f.y+Math.sin(renderT*4+f.phase)*5,1.05);
  for(const box of race.boxes){ if(!box.active)continue; const bob=Math.sin(renderT*3.4+box.phase)*6;
    ctx.save(); ctx.translate(box.x,box.y+bob); ctx.rotate(Math.sin(renderT*2+box.phase)*0.16);
    const g=ctx.createLinearGradient(0,-30,0,30); g.addColorStop(0,'#ffe27a'); g.addColorStop(1,'#ff9d2e');
    ctx.fillStyle=g; rr(-29,-29,58,58,13); ctx.fill(); ctx.strokeStyle='#a85e08'; ctx.lineWidth=3.5; ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,0.9)'; ctx.lineWidth=4; rr(-19,-19,38,38,9); ctx.stroke();
    text('?',0,2,36,'#7a3c00','center',900); ctx.restore(); }
  // ghost
  if(mode==='trial'&&race.lapGhost&&race.countdown<=0){
    const frames=race.lapGhost.frames, lt=race.time-p.lapStart, fi=Math.floor(lt/0.1);
    if(frames&&fi<frames.length){ const f=frames[fi];
      drawKart({def:p.def,x:f[0],y:f[1],angle:f[2],drifting:false,boost:0,shield:0,stun:0,isPlayer:false},{ghost:true});
      text('👻 GHOST',f[0],f[1]-52,16,'#cfeaff','center'); } }
  // projectiles
  for(const pr of race.projectiles){ ctx.save(); ctx.translate(pr.x,pr.y); ctx.rotate(Math.atan2(pr.vy,pr.vx));
    if(pr.type==='rocket'){ ctx.fillStyle='#ffd23f'; ctx.beginPath(); ctx.ellipse(0,0,24,12,0,0,TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-20,0); ctx.lineTo(-38,-13); ctx.lineTo(-38,13); ctx.closePath(); ctx.fillStyle='#ff8a2a'; ctx.fill();
      ctx.fillStyle='#123a6e'; ctx.beginPath(); ctx.arc(11,-3,4,0,TAU); ctx.fill(); }
    else{ ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.arc(0,0,17,0,TAU); ctx.fill(); ctx.strokeStyle='#9fd8ff'; ctx.lineWidth=3; ctx.stroke();
      text('❄',0,1,20,'#2f9df4','center'); }
    ctx.restore(); }
  // karts by y
  [...race.racers].sort((a,b)=>a.y-b.y).forEach(r=>drawKart(r,{label:true}));
  for(const pt of race.particles){ ctx.globalAlpha=clamp(pt.life/pt.max,0,1); ctx.fillStyle=pt.color;
    ctx.beginPath(); ctx.arc(pt.x,pt.y,pt.size,0,TAU); ctx.fill(); }
  ctx.globalAlpha=1;
  ctx.restore();
  // aurora ribbons across the top of the frame
  ctx.save(); ctx.globalAlpha=0.85;
  const bands=[['rgba(40,230,160,0.42)',0],['rgba(170,90,255,0.34)',30]];
  for(const [col,off] of bands){ ctx.beginPath();
    for(let x=0;x<=W;x+=32){ const y=6+off+Math.sin(x*0.006+renderT*0.4+off)*13; x===0?ctx.moveTo(x,y):ctx.lineTo(x,y); }
    for(let x=W;x>=0;x-=32){ const y=44+off+Math.sin(x*0.006+renderT*0.4+off)*13; ctx.lineTo(x,y); }
    ctx.closePath(); ctx.fillStyle=col; ctx.fill(); }
  ctx.restore();
  drawHUD();
  if(race.countdown>0){ const n=Math.ceil(race.countdown);
    ctx.fillStyle='rgba(4,16,38,0.35)'; ctx.fillRect(0,0,W,H);
    text(String(n),640,330,150,'#ffd23f','center',900);
    text(race.track.name+' · 3 LAPS · 8 RACERS',640,440,30,'#ffffff','center',900);
    text('SPACE drift blue→orange · E item · golden fish = garage money',640,482,21,'#bfe3ff','center',700); }
  if(bannerT>0&&race.countdown<=0) text(bannerMsg,640,150,54,'#ffd23f','center',900);
  if(race.paused){ ctx.fillStyle='rgba(4,16,38,0.62)'; ctx.fillRect(0,0,W,H);
    panel(440,190,400,340); text('⏸️ PAUSED',640,248,40,'#ffffff','center',900);
    button('resume',520,292,240,54,'▶ RESUME',()=>{race.paused=false;sfx.click();},{fill:'#1d9e57',fill2:'#37d67a'});
    button('restart',520,358,240,54,'↻ RESTART RACE',()=>{startRace(race.trackIdx,mode);sfx.click();});
    button('quit-race',520,424,240,54,'🏁 TRACKS',()=>{screen='tracks';sfx.click();}); }
}
function ordinal(n){ return n+(['st','nd','rd'][n-1]||'th'); }
function drawHUD(){
  const p=race.player, order=standings(), pos=order.indexOf(p)+1;
  // top-left lap/time
  panel(16,14,252,104);
  text('LAP '+p.lap+' / '+LAPS,34,42,32,'#ffffff','left',900);
  text('⏱ '+fmtTime(race.time)+(p.bestLap?'   best '+fmtTime(p.bestLap):''),34,78,18,'#bfe3ff','left',700);
  if(race.gates.length)text('🌌 Gates '+(p.gates%8)+'/8 this lap',34,102,16,'#7dffb0','left',700);
  else if(mode==='cup')text('🏆 Cup race '+(cup.raceIdx+1)+'/3 · '+race.track.name,34,102,15,'#ffd23f','left',700);
  else text(race.track.name,34,102,16,'#ffd23f','left',700);
  // top-center position
  panel(516,14,248,92);
  text(ordinal(pos),640,52,52,pos===1?'#ffd23f':'#ffffff','center',900);
  text('of '+race.racers.length+' racers',640,90,16,'#bfe3ff','center',700);
  // minimap top-right
  panel(1010,14,254,176);
  text('🗺️ '+race.track.name,1137,36,15,'#bfe3ff','center',800);
  ctx.save(); ctx.translate(1026,48); ctx.scale(222/WORLD.w,128/WORLD.h);
  ctx.beginPath(); race.samples.forEach((s,k)=>k===0?ctx.moveTo(s.x,s.y):ctx.lineTo(s.x,s.y)); ctx.closePath();
  ctx.strokeStyle='rgba(255,255,255,0.9)'; ctx.lineWidth=170; ctx.lineJoin='round'; ctx.stroke();
  ctx.strokeStyle=race.track.theme.ribbon; ctx.lineWidth=110; ctx.stroke();
  ctx.restore();
  for(const r of race.racers){ const mx=1026+r.x*(222/WORLD.w), my=48+r.y*(128/WORLD.h);
    ctx.fillStyle=r.def.color; ctx.beginPath(); ctx.arc(mx,my,r.isPlayer?8:6,0,TAU); ctx.fill();
    ctx.strokeStyle=r.isPlayer?'#ffd23f':'#ffffff'; ctx.lineWidth=r.isPlayer?3.5:2; ctx.stroke(); }
  // standings tower right
  panel(1010,200,254,race.racers.length*34+44);
  text(mode==='cup'?'🏆 LIVE STANDINGS':'🏁 LIVE STANDINGS',1137,224,16,'#ffd23f','center',900);
  order.forEach((r,i)=>{ const y=254+i*34;
    if(r.isPlayer){ ctx.fillStyle='rgba(255,210,63,0.22)'; rr(1018,y-15,238,30,8); ctx.fill(); }
    text(String(i+1),1034,y,18,'#ffffff','left',900);
    ctx.fillStyle=r.def.color; rr(1058,y-10,20,20,6); ctx.fill(); ctx.strokeStyle='#fff'; ctx.lineWidth=1.5; ctx.stroke();
    text(r.def.name+(r.finished?' 🏁':''),1088,y,17,r.isPlayer?'#ffd23f':'#eaf6ff','left',800);
    const gap=r.finished?fmtTime(r.finishTime):(i===0?'—':'+'+Math.max(0,Math.round((order[0].s-r.s)*2))+'m');
    text(gap,1248,y,15,'#9fd8ff','right',700); });
  // item slot bottom-left
  panel(16,596,252,108);
  text('ITEM  [E]',34,620,16,'#bfe3ff','left',800);
  if(p.item){ text(ITEMS[p.item].icon,72,662,46,'#ffffff','center');
    text(ITEMS[p.item].name,112,650,19,'#ffd23f','left',900);
    text(ITEMS[p.item].desc,112,676,13.5,'#bfe3ff','left',600); }
  else text('— drive through a ? box —',142,660,16,'#7d9cbd','center',700);
  if(p.shield>0)text('🫧 shield '+p.shield.toFixed(0)+'s',34,694,14,'#9fe8ff','left',700);
  // speed + drift bottom-center
  panel(466,612,348,92);
  const kmh=Math.round(Math.abs(p.speed||0)*0.36);
  text(kmh+' km/h',640,640,32,p.boost>0?'#7dffb0':'#ffffff','center',900);
  ctx.fillStyle='rgba(10,30,64,0.9)'; rr(496,662,288,17,8); ctx.fill();
  const tier=p.driftCharge>=1.6?2:p.driftCharge>=0.7?1:0;
  ctx.fillStyle=tier===2?'#ff8a2a':tier===1?'#5fc8ff':'#7d9cbd';
  rr(496,662,288*clamp(p.driftCharge/1.6,0,1),17,8); ctx.fill();
  text(p.drifting?(tier===2?'🔥 ORANGE — RELEASE FOR BIG BOOST!':tier===1?'💙 BLUE — release or keep drifting':'DRIFT CHARGING…'):'hold SPACE + steer to drift',640,694,14.5,tier===2?'#ffb03a':'#bfe3ff','center',800);
  // fish bottom-right
  panel(1010,612,254,92);
  drawFish(1052,648,1.15); text(String(save.fish)+' golden fish',1088,648,21,'#ffd23f','left',900);
  text('P pause · R restart',1137,684,15,'#9fd8ff','center',700);
  if(toastT>0){ panel(390,116,500,46,'rgba(8,26,54,0.92)','rgba(255,210,63,0.8)');
    text(toastMsg,640,140,20,'#ffe9a3','center',800); }
}
function drawPodium(){
  auroraSky(260);
  ctx.fillStyle='#dceeff'; ctx.beginPath(); ctx.moveTo(0,600);
  for(let x=0;x<=W;x+=80)ctx.lineTo(x,588+Math.sin(x*0.01)*13);
  ctx.lineTo(W,H); ctx.lineTo(0,H); ctx.closePath(); ctx.fill();
  drawPine(90,540,1.4); drawPine(180,575,1.0); drawPine(1190,545,1.3);
  const cupFinal=mode==='cup'&&cup.raceIdx>=2;
  const champ=cupFinal?[...RACERS].sort((a,b)=>(cup.points[b.id]||0)-(cup.points[a.id]||0))[0]:null;
  text(cupFinal?'🏆 GRAND PRIX CHAMPION':'🏁 RACE RESULTS',640,62,46,'#ffffff','center',900);
  text(cupFinal?champ.name+' lifts the Aurora Cup!':race.track.name+' · '+LAPS+' laps'+(mode==='cup'?' · cup race '+(cup.raceIdx+1)+' of 3':''),640,104,22,'#ffd23f','center',800);
  // podium blocks top-3 of this race (or cup)
  const table=cupFinal?[...RACERS].sort((a,b)=>(cup.points[b.id]||0)-(cup.points[a.id]||0)).map(d=>({id:d.id,name:d.name,color:d.color,points:cup.points[d.id]||0,isPlayer:d.id===race.player.def.id}))
                      :race.results;
  const heights=[150,104,76], orderIdx=[1,0,2], xs=[505,705,905];
  orderIdx.forEach((ti,k)=>{ const res=table[ti]; if(!res)return; const x=xs[k],hgt=heights[ti],y=470-hgt;
    const def=RACERS.find(r=>r.id===res.id);
    ctx.fillStyle=['#ffd23f','#cfd8e6','#e8a06a'][ti]; rr(x-95,470-hgt+86,190,hgt,12); ctx.fill();
    ctx.strokeStyle='rgba(90,60,10,0.6)'; ctx.lineWidth=3; ctx.stroke();
    text(String(ti+1),x,470-hgt+86+hgt/2,54,'#5a3c08','center',900);
    const fake={def,x,y:y+44,angle:0,drifting:false,boost:ti===0?1:0,boostKind:'aurora',shield:0,stun:0,isPlayer:res.isPlayer};
    ctx.save(); ctx.translate(x,y+44); ctx.scale(1.3,1.3); ctx.translate(-x,-(y+44)); drawKart(fake,{}); ctx.restore();
    text((ti===0?'👑 ':'')+res.name,x,y-16,24,res.isPlayer?'#ffd23f':'#ffffff','center',900);
    if(ti===0)text('🏆',x,y-58,44,'#ffd23f','center'); });
  // full table left
  panel(48,150,340,400);
  text(cupFinal?'🏆 FINAL CUP STANDINGS':'🏁 FINISH ORDER + POINTS',218,178,17,'#ffd23f','center',900);
  table.forEach((res,i)=>{ const y=214+i*40;
    if(res.isPlayer){ ctx.fillStyle='rgba(255,210,63,0.22)'; rr(58,y-17,320,34,8); ctx.fill(); }
    text(String(i+1),76,y,19,'#ffffff','left',900);
    ctx.fillStyle=res.color; rr(102,y-11,22,22,6); ctx.fill(); ctx.strokeStyle='#fff'; ctx.stroke();
    text(res.name,134,y,18,res.isPlayer?'#ffd23f':'#eaf6ff','left',800);
    const rr2=race.results.find(r=>r.id===res.id);
    text(cupFinal?res.points+' pts':(rr2&&rr2.time!=null?fmtTime(rr2.time):'DNF')+'  +'+res.points,372,y,16,'#bfe3ff','right',700); });
  if(mode==='cup'&&!cupFinal){ const sorted=[...RACERS].sort((a,b)=>(cup.points[b.id]||0)-(cup.points[a.id]||0));
    text('Cup: '+sorted.slice(0,3).map(d=>d.name+' '+(cup.points[d.id]||0)).join(' · '),218,532,15,'#9fd8ff','center',700); }
  // medals earned
  if(race.newMedals.length){ panel(892,150,340,64+race.newMedals.length*36,'rgba(24,80,50,0.92)','#37d67a');
    text('🎖️ NEW MEDALS!',1062,178,20,'#7dffb0','center',900);
    race.newMedals.forEach((id,i)=>{ const m=MEDALS.find(x=>x.id===id); text(m.icon+' '+m.name,1062,212+i*36,19,'#ffffff','center',800); }); }
  fishBadge(1086,18);
  if(mode==='cup'&&!cupFinal) button('next-race',440,586,400,62,'🏁 NEXT CUP RACE: '+TRACKS[cup.raceIdx+1].name+' →',
    ()=>{cup.raceIdx++;startRace(cup.raceIdx,'cup');sfx.go();},{size:20,fill:'#1d9e57',fill2:'#37d67a'});
  else button('again',440,586,400,62,mode==='cup'?'🏆 NEW GRAND PRIX':'↻ RACE AGAIN',
    ()=>{ if(mode==='cup'){cup={raceIdx:0,points:{},results:[]};startRace(0,'cup');} else startRace(race.trackIdx,mode); sfx.go(); },
    {size:22,fill:'#1d9e57',fill2:'#37d67a'});
  button('podium-tracks',60,596,170,52,'🏁 TRACKS',()=>{screen='tracks';sfx.click();});
  button('podium-garage',1050,596,170,52,'🔧 GARAGE',()=>{screen='garage';sfx.click();});
}

// ---------- input ----------
cv.addEventListener('pointermove',e=>{ const r=cv.getBoundingClientRect(); mouse.x=(e.clientX-r.left)*W/r.width; mouse.y=(e.clientY-r.top)*H/r.height; });
cv.addEventListener('pointerdown',e=>{ const r=cv.getBoundingClientRect(); const x=(e.clientX-r.left)*W/r.width, y=(e.clientY-r.top)*H/r.height;
  for(let i=buttons.length-1;i>=0;i--){ const b=buttons[i]; if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){ b.action(); return; } } });
window.addEventListener('keydown',e=>{
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  if(e.repeat)return; keys[e.code]=true;
  if(screen==='race'&&race){
    if(e.code==='KeyE'||e.code==='ControlLeft'||e.code==='ControlRight')useItem(race.player);
    if(e.code==='KeyP'||e.code==='Escape')race.paused=!race.paused;
    if(e.code==='KeyR')startRace(race.trackIdx,mode);
  } else if(e.code==='Escape'){ if(screen==='help')screen=helpReturn; else if(screen!=='title')screen='title'; }
  else if(e.code==='Enter'){ const b=buttons.find(b=>['race','to-tracks','start-race','next-race','again'].includes(b.id)); if(b)b.action(); }
});
window.addEventListener('keyup',e=>{ keys[e.code]=false; });

// ---------- main loop ----------
let lastT=performance.now();
function frame(now){
  requestAnimationFrame(frame);
  let dt=Math.min(0.05,(now-lastT)/1000); lastT=now; renderT+=dt;
  if(toastT>0)toastT-=dt; if(bannerT>0)bannerT-=dt;
  if(screen==='race'&&race&&!freeze){ let remain=dt; while(remain>0){ const step=Math.min(remain,1/60); stepRace(step); remain-=step; } }
  buttons=[];
  if(screen==='title')drawTitle();
  else if(screen==='racers')drawRacers();
  else if(screen==='tracks')drawTracks();
  else if(screen==='garage')drawGarage();
  else if(screen==='help')drawHelp();
  else if(screen==='race'&&race)drawRace();
  else if(screen==='podium'&&race)drawPodium();
}
requestAnimationFrame(frame);

// ---------- test / screenshot hooks ----------
function placeAt(r, frac, lat=0, speed=520){
  const i=Math.floor(frac*race.N)%race.N, p=race.samples[i];
  r.x=p.x+p.nx*lat; r.y=p.y+p.ny*lat; r.angle=p.ang; r.idx=i;
  r.s=Math.floor(r.s/race.N)*race.N+i; if(r.s<0)r.s=i;
  r.vx=Math.cos(p.ang)*speed; r.vy=Math.sin(p.ang)*speed; r.speed=speed;
}
function snapshot(){
  const p=race?race.player:null, order=race?standings():[];
  return { screen, mode, track:race?race.track.name:TRACKS[selTrack].name,
    racer:RACERS[save.racer].name, fish:save.fish, upgrades:{...save.upgrades}, medals:[...save.medals],
    cupRace:cup.raceIdx+1, cupPoints:{...cup.points},
    lap:p?p.lap:null, position:p?order.indexOf(p)+1:null, racers:race?race.racers.length:0,
    speed:p?Math.round(Math.abs(p.speed||0)):null, item:p?p.item:null, shield:p?+(p.shield||0).toFixed(1):null,
    drifting:p?!!p.drifting:false, driftTier:p?(p.driftCharge>=1.6?2:p.driftCharge>=0.7?1:0):0,
    boost:p?+(p.boost||0).toFixed(2):null, time:race?+race.time.toFixed(2):null,
    countdown:race?+race.countdown.toFixed(2):null, paused:race?race.paused:false,
    gates:p?p.gates:null, finished:race?race.racers.filter(r=>r.finished).length:0,
    playerFinished:p?p.finished:false, itemsUsed:race?race.itemsUsed:0, itemsFired:race?race.itemsFired:0,
    projectiles:race?race.projectiles.length:0, results:race?race.results:null,
    standings:order.map(r=>r.def.name), ghost:save.ghost[TRACKS[selTrack].id]?{time:save.ghost[TRACKS[selTrack].id].time,frames:save.ghost[TRACKS[selTrack].id].frames.length}:null,
    bestLap:p?p.bestLap:null, surf:p?p.surf:null, onIce:p?!!p.onIce:false, angle:p?+p.angle.toFixed(3):null, x:p?Math.round(p.x):null, y:p?Math.round(p.y):null };
}
window.__gugu={
  snapshot,
  buttons:()=>buttons.map(b=>({id:b.id,x:Math.round(b.x+b.w/2),y:Math.round(b.y+b.h/2)})),
  startRace:(trackIdx=0,m='single')=>{ if(m==='cup')cup={raceIdx:0,points:{},results:[]}; startRace(trackIdx,m); return snapshot(); },
  skipCountdown:()=>{ if(race){race.countdown=0;race.racers.forEach(r=>r.lapStart=0);} return snapshot(); },
  giveItem:(type)=>{ if(race)race.player.item=type||'rocket'; return snapshot(); },
  useItem:()=>{ if(race)useItem(race.player); return snapshot(); },
  setFish:(n)=>{ save.fish=n; persist(); if(n>=60)awardMedal('fish'); return snapshot(); },
  buyUpgrade:(id)=>{ const ok=buyUpgrade(id); return {ok,...snapshot()}; },
  selectRacer:(i)=>{ save.racer=i; persist(); return snapshot(); },
  goto:(s)=>{ screen=s; return snapshot(); },
  setMode:(m)=>{ mode=m; if(m==='cup')cup={raceIdx:0,points:{},results:[]}; return snapshot(); },
  teleport:(frac,lat=0)=>{ if(race)placeAt(race.player,frac,lat,420); return snapshot(); },
  placeXY:(x,y,angle=0)=>{ if(race){const p=race.player;p.x=x;p.y=y;p.angle=angle;p.vx=Math.cos(angle)*420;p.vy=Math.sin(angle)*420;} return snapshot(); },
  fastForward:(seconds,autopilot=true)=>{ if(!race)return snapshot(); race.autopilot=autopilot;
    const steps=Math.min(Math.floor(seconds*60),60*400);
    for(let i=0;i<steps;i++){ stepRace(1/60); if(screen==='podium')break; }
    race.autopilot=false; return snapshot(); },
  setupShot:(name)=>{
    freeze=false;
    if(name==='cover'){
      cup={raceIdx:0,points:{},results:[],started:true}; RACERS.forEach(r=>cup.points[r.id]=0);
      save.racer=0; startRace(0,'cup'); race.countdown=0; race.time=74.3;
      const p=race.player; p.lap=2; p.s=race.N+Math.floor(0.30*race.N);
      placeAt(p,0.30,-30,640); p.s=race.N+Math.floor(0.30*race.N); p.lap=2;
      p.drifting=true; p.driftDir=1; p.driftCharge=1.9; p.boost=1.2; p.boostKind='orange'; p.item='rocket'; p.shield=0;
      const rivals=race.racers.filter(r=>!r.isPlayer);
      const spots=[[0.345,55],[0.335,-75],[0.272,70],[0.262,-60],[0.238,20],[0.215,-80],[0.19,60]];
      rivals.forEach((r,i)=>{ placeAt(r,spots[i][0],spots[i][1],560); r.s=race.N+Math.floor(spots[i][0]*race.N); r.lap=2;
        if(i===0){r.shield=6;} if(i===2){r.item='snowball';} if(i===3){r.boost=1;r.boostKind='blue';} });
      // item box + fish right by the player
      race.boxes[0].x=p.x+190; race.boxes[0].y=p.y-120; race.boxes[0].active=true;
      race.fishes.slice(0,5).forEach((f,i)=>{ f.x=p.x+120+i*54; f.y=p.y+150-Math.sin(i*1.1)*36; f.active=true; });
      spawnParticles(p.x-40,p.y+20,26,'#ffb03a',150,0.7,8);
      spawnParticles(p.x-60,p.y+34,18,'#eaf6ff',110,0.8,7);
      race.camX=p.x; race.camY=p.y; freeze=true;
    } else if(name==='tracks'){ mode='cup'; selTrack=0; screen='tracks'; }
    else if(name==='garage'){ save.fish=87; save.upgrades={engine:2,grip:1,boost:2};
      ['drift','fish','clean'].forEach(id=>awardMedalSilent(id)); save.racer=0; screen='garage'; }
    else if(name==='podium'){
      cup={raceIdx:2,points:{},results:[],started:true};
      const pts={gugu:42,pippa:35,baron:31,frost:26,waddles:20,momo:14,luna:9,kodiak:5};
      RACERS.forEach(r=>cup.points[r.id]=pts[r.id]||0);
      startRace(2,'cup'); race.countdown=0;
      const orderIds=['gugu','pippa','baron','frost','waddles','momo','luna','kodiak'];
      race.racers.forEach(r=>{ const k=orderIds.indexOf(r.def.id); r.finished=true; r.finishTime=118.4+k*2.7; r.s=3*race.N-k*10; });
      race.newMedals=['cup','drift']; awardMedalSilent('cup'); awardMedalSilent('drift'); race.pointsAwarded=true;
      finishRace(); race.newMedals=['cup','drift'];
    }
    return snapshot();
  },
};
