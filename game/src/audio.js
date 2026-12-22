// Synthesized WebAudio SFX — no audio files, no network.
let ctx = null, muted = false;
export function setMuted(m){ muted = m; }
export function isMuted(){ return muted; }
function ac(){ if(!ctx){ try{ ctx = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} } if(ctx && ctx.state==='suspended') ctx.resume(); return ctx; }
function tone(freq, dur, type='sine', vol=0.12, slideTo=null, delay=0){
  if(muted) return; const c = ac(); if(!c) return;
  const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if(slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30,slideTo), t+dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t+dur+0.02);
}
function noise(dur, vol=0.1, freq=1200, delay=0){
  if(muted) return; const c = ac(); if(!c) return;
  const t = c.currentTime + delay, len = Math.floor(c.sampleRate*dur);
  const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  for(let i=0;i<len;i++) d[i] = (Math.random()*2-1)*(1-i/len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type='bandpass'; f.frequency.value=freq;
  const g = c.createGain(); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  src.connect(f).connect(g).connect(c.destination); src.start(t);
}
export const sfx = {
  click:()=>tone(660,0.07,'triangle',0.08),
  count:()=>tone(440,0.16,'square',0.07),
  go:()=>{ tone(880,0.4,'square',0.09); tone(1320,0.4,'triangle',0.07,null,0.02); },
  pickup:()=>{ tone(990,0.09,'triangle',0.1); tone(1480,0.14,'triangle',0.1,null,0.07); },
  fish:()=>tone(1560,0.1,'sine',0.09,2100),
  boost:()=>noise(0.5,0.14,700),
  drift:()=>noise(0.25,0.05,2400),
  hit:()=>{ noise(0.25,0.16,500); tone(160,0.25,'sawtooth',0.1,60); },
  shield:()=>tone(520,0.3,'sine',0.1,1040),
  rocket:()=>noise(0.6,0.12,1600),
  lap:()=>{ tone(784,0.12,'triangle',0.1); tone(1046,0.2,'triangle',0.1,null,0.1); },
  fanfare:()=>{ [523,659,784,1046].forEach((f,i)=>tone(f,0.32,'triangle',0.12,null,i*0.14)); },
  buy:()=>{ tone(880,0.1,'triangle',0.1); tone(1174,0.16,'triangle',0.1,null,0.08); },
  denied:()=>tone(196,0.2,'square',0.07,147),
};
