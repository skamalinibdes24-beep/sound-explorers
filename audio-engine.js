/* Sound Explorers – shared audio engine
   Used by the kiosk (index.html) and the phone sharing page (share.html), so a shared composition
   sounds exactly the same on a phone as it did on the kiosk. Everything is synthesised with the
   Web Audio API: no audio files, no network – it works fully offline. */
(function(global){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/* ---------- instrument voices (physically-inspired synthesis, works live and in the offline WAV render) ----------
   Tabla  : modal drum synthesis – the dayan's harmonic ring (from the syahi) and the bayan's sliding bass, per stroke (bol)
   Sitar  : Karplus–Strong plucked string + jawari buzz + sympathetic (taraf) strings; meend = pitch pull
   Bansuri: breathy flute – soft attack, breath noise, delayed vibrato; stronger breath = brighter / overblown */
const _nbuf=new WeakMap();
function nBuf(ctx){let b=_nbuf.get(ctx);if(!b){b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;_nbuf.set(ctx,b);}return b;}
function nHit(ctx,t,dest,gain,freq,q,dur,type){const s=ctx.createBufferSource();s.buffer=nBuf(ctx);s.loop=true;const f=ctx.createBiquadFilter();f.type=type||'bandpass';f.frequency.value=freq;f.Q.value=q;const g=ctx.createGain();g.gain.setValueAtTime(Math.max(gain,.0002),t);g.gain.exponentialRampToValueAtTime(.0002,t+dur);s.connect(f);f.connect(g);g.connect(dest);s.start(t);s.stop(t+dur+.03);}
function partial(ctx,t,dest,f,gain,dec,glideTo,glideT){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(f,t);if(glideTo)o.frequency.exponentialRampToValueAtTime(glideTo,t+(glideT||.3));g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(Math.max(gain,.0002),t+.003);g.gain.exponentialRampToValueAtTime(.0002,t+dec);o.connect(g);g.connect(dest);o.start(t);o.stop(t+dec+.05);}
// dayan (small, right-hand drum): harmonic modes 1,2,3,4,5 thanks to the syahi
function dayan(ctx,t,dest,f,v,kind){
  const K={na:{a:[1,.55,.38,.24,.14],d:[1.15,.75,.5,.36,.26],hit:[.32,3600,1.4,.03]},
           tin:{a:[1,.3,.12],d:[.9,.42,.25],hit:[.16,2200,1,.03]},
           tun:{a:[1,.22,.08],d:[1.6,.5,.3],hit:[.08,1500,1,.03]},
           ta:{a:[.8,.35,.2],d:[.14,.1,.08],hit:[.34,3000,1.2,.025]}}[kind||'na'];
  K.a.forEach((a,i)=>partial(ctx,t,dest,f*(i+1),a*.4*v,K.d[i],i===0?f*.995:0,.2));
  nHit(ctx,t,dest,K.hit[0]*v,K.hit[1],K.hit[2],K.hit[3]);
}
// bayan (big, left-hand drum): deep boom whose pitch slides up as the wrist presses the skin
function bayan(ctx,t,dest,f,v,kind){
  if(kind==='ke'){nHit(ctx,t,dest,.5*v,420,.8,.09,'lowpass');partial(ctx,t,dest,f*1.1,.35*v,.08);return;}
  partial(ctx,t,dest,f*.92,.62*v,1.05,f*1.16,.38);partial(ctx,t,dest,f*1.84,.14*v,.4,f*2.3,.38);
  nHit(ctx,t,dest,.35*v,260,.7,.07,'lowpass');
}
const DAYAN_HZ=330;
// one tabla stroke ("bol"); p scales the tuning of the dayan
function tablaBol(bol,t,v,dest,ctx,p){
  const D=DAYAN_HZ*(p||1),B=95;v=v||.85;
  switch(bol){
    case 'na':dayan(ctx,t,dest,D,v,'na');break;
    case 'tin':case 'ti':dayan(ctx,t,dest,D,v,'tin');break;
    case 'tun':dayan(ctx,t,dest,D,v,'tun');break;
    case 'ta':case 'te':dayan(ctx,t,dest,D,v,'ta');break;
    case 'ge':bayan(ctx,t,dest,B,v);break;
    case 'ke':case 'ka':bayan(ctx,t,dest,B,v,'ke');break;
    case 'dha':dayan(ctx,t,dest,D,v*.85,'na');bayan(ctx,t,dest,B,v*.9);break;
    case 'dhin':case 'dhi':dayan(ctx,t,dest,D,v*.85,'tin');bayan(ctx,t,dest,B,v*.9);break;
    default:dayan(ctx,t,dest,D,v,'na');
  }
}
// melodic use (music studio / pitch lessons): low notes go to the bass drum, middle and high notes ring on the dayan
function vTabla(f,t,v,dest,ctx,o={}){
  if(o.bol)return tablaBol(o.bol,t,v,dest,ctx,o.p);
  if(f<240){const bf=Math.max(66,Math.min(132,70+(f-60)/180*60));bayan(ctx,t,dest,bf,v*1.05);}
  else dayan(ctx,t,dest,f,v,f>=480?'na':'tin');
}
// ---- sitar: Karplus–Strong strings rendered once per pitch and cached
const _ksCache=new Map();
function ksString(out,sr,freq,amp,start,t60,bright){
  const P=Math.max(2,Math.round(sr/freq)),buf=new Float32Array(P);
  let lp=0;for(let i=0;i<P;i++){const x=Math.random()*2-1;lp+=bright*(x-lp);buf[i]=lp;}
  let m=0;for(let i=0;i<P;i++)m+=buf[i];m/=P;for(let i=0;i<P;i++)buf[i]-=m;
  const dec=Math.pow(.001,1/(t60*freq));let idx=0;
  for(let n=start;n<out.length;n++){const a=buf[idx],b=buf[(idx+1)%P];out[n]+=amp*a;buf[idx]=dec*.5*(a+b);idx=(idx+1)%P;}
}
function sitarBuf(ctx,f){
  const sr=ctx.sampleRate,key=sr+':'+Math.round(f*4);let b=_ksCache.get(key);if(b)return b;
  const len=Math.floor(sr*2.6),out=new Float32Array(len);
  ksString(out,sr,f,1,0,2.4,.85);                                    // the plucked main string
  ksString(out,sr,f*2,.16,Math.floor(sr*.004),1.8,.6);               // octave colour
  [SA_HZ*2,SA_HZ*3,SA_HZ*4,SA_HZ*5/2].forEach((sf,i)=>ksString(out,sr,sf,.05,Math.floor(sr*(.03+i*.012)),2.2,.5));   // taraf: sympathetic shimmer
  let pk=0;for(let n=0;n<len;n++){const y=out[n];const z=Math.tanh(2.2*y)*.55+y*.45;out[n]=z;pk=Math.max(pk,Math.abs(z));}   // jawari buzz
  for(let n=0;n<len;n++)out[n]/=pk||1;
  b=ctx.createBuffer(1,len,sr);b.getChannelData(0).set(out);_ksCache.set(key,b);return b;
}
const SA_HZ=261.63;
function vSitar(f,t,v,dest,ctx,o={}){
  const s=ctx.createBufferSource();s.buffer=sitarBuf(ctx,f);
  if(o.glide){s.playbackRate.setValueAtTime(1,t+(o.glideAt||.18));s.playbackRate.exponentialRampToValueAtTime(o.glide,t+(o.glideAt||.18)+(o.glideT||.45));}
  const pk=ctx.createBiquadFilter();pk.type='peaking';pk.frequency.value=2600;pk.Q.value=1.1;pk.gain.value=5;
  const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=90;
  const g=ctx.createGain();g.gain.setValueAtTime(.55*v,t);g.gain.setValueAtTime(.55*v,t+2.1);g.gain.linearRampToValueAtTime(0,t+2.55);
  s.connect(pk);pk.connect(hp);hp.connect(g);g.connect(dest);s.start(t);s.stop(t+2.6);
  nHit(ctx,t,dest,.05*v,4200,1.5,.015);   // the mizrab touching the wire
}
// ---- bansuri
function vBansuri(f,t,v,dest,ctx,o={}){
  const dur=o.dur||1.15,br=o.breath||1,end=t+dur;
  const g=ctx.createGain(),tone=ctx.createGain();
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.34*v,t+.07+.05/br);g.gain.setValueAtTime(.34*v,end-.05);g.gain.exponentialRampToValueAtTime(.001,end+.32);
  const o1=ctx.createOscillator(),o2=ctx.createOscillator(),o3=ctx.createOscillator(),g2=ctx.createGain(),g3=ctx.createGain();
  o1.type='sine';o1.frequency.value=f;o2.type='sine';o2.frequency.value=f*2;o3.type='sine';o3.frequency.value=f*3;
  g2.gain.value=.1*br;g3.gain.value=.035*br;
  const lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=5.3;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(Math.min(1,dur/1.2)*9,t+.45);
  lfo.connect(lg);[o1,o2,o3].forEach(x=>lg.connect(x.detune));
  o1.connect(tone);o2.connect(g2);g2.connect(tone);o3.connect(g3);g3.connect(tone);tone.connect(g);
  // breath: steady airy noise around the note + a little "chiff" when the note starts
  const ns=ctx.createBufferSource();ns.buffer=nBuf(ctx);ns.loop=true;const nf=ctx.createBiquadFilter(),ng=ctx.createGain();
  nf.type='bandpass';nf.frequency.value=Math.min(9000,f*2.2);nf.Q.value=1.6;ng.gain.value=.05*br;ns.connect(nf);nf.connect(ng);ng.connect(g);
  nHit(ctx,t,g,.12*br,Math.min(8000,f*3),1.2,.06);
  g.connect(dest);
  [o1,o2,o3,lfo,ns].forEach(x=>{x.start(t);x.stop(end+.36);});
}

const VOICES={tabla:vTabla,sitar:vSitar,bansuri:vBansuri};
// play one note of a composition: inst = tabla | sitar | bansuri, f = Hz, t = AudioContext time
function play(inst,f,t,v,dest,ctx,opts){(VOICES[inst]||vTabla)(f,t,v,dest,ctx,opts||{});}

// Render a list of recorded note events [{dt(ms), inst, f}] to a 16-bit mono WAV Blob (the real composition).
async function renderWav(events,{sampleRate=22050,maxSeconds=300}={}){
  if(!events||!events.length)throw new Error('No notes to render');
  const OAC=global.OfflineAudioContext||global.webkitOfflineAudioContext;
  if(!OAC)throw new Error('This browser cannot create audio files');
  const last=Math.max(...events.map(e=>+e.dt||0));
  const dur=Math.min(maxSeconds,Math.max(2.5,last/1000+2.8));   // + the longest note tail (sitar ≈ 2.6 s)
  const sr=sampleRate,off=new OAC(1,Math.ceil(sr*dur),sr);
  const g=off.createGain();g.gain.value=.85;g.connect(off.destination);
  events.forEach(ev=>{if((+ev.dt||0)/1000<dur)play(ev.inst,ev.f,(ev.dt/1000)+.05,.9,g,off);});
  const buf=await off.startRendering(),samples=buf.getChannelData(0);
  const wav=new ArrayBuffer(44+samples.length*2),v=new DataView(wav);
  const ws=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};
  ws(0,'RIFF');v.setUint32(4,36+samples.length*2,true);ws(8,'WAVE');ws(12,'fmt ');
  v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);
  v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);ws(36,'data');v.setUint32(40,samples.length*2,true);
  for(let i=0;i<samples.length;i++){const s=clamp(samples[i],-1,1);v.setInt16(44+i*2,s<0?s*0x8000:s*0x7FFF,true);}
  return new Blob([wav],{type:'audio/wav'});
}

global.SEAudio={tablaBol,vTabla,vSitar,vBansuri,play,renderWav,VOICES};
})(window);
