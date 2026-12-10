(()=>{
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const stage=$('#stage'), charEl=$('#char'), curEl=$('#cursor'), ringEl=$('#ring'), light=$('#light');
const DWELL=900;
const CFG=window.SE_CONFIG||{};
const LS={get(k,d){try{const v=localStorage.getItem('se.'+k);return v===null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem('se.'+k,JSON.stringify(v));}catch(e){}}};
/* [AUDIO] three simple volume levels for the kiosk (applied to the music and to Kabir's voice) */
const VOL_LEVELS=[.35,.7,1],VOL_ICON=['🔈','🔉','🔊'];
let volIdx=clamp(+LS.get('vol',2)||0,0,2);
const FIXED=new URLSearchParams(location.search).get('instrument');

/* ---------- fit stage ---------- */
function fit(){
  const s=Math.min(innerWidth/1600,innerHeight/1000);
  stage.style.transform=`translate(${(innerWidth-1600*s)/2}px,${(innerHeight-1000*s)/2}px) scale(${s})`;
}
addEventListener('resize',fit);fit();

/* ---------- content ---------- */
const SVG={
tabla:`<svg viewBox="0 0 260 200"><ellipse cx="130" cy="190" rx="112" ry="8" fill="rgba(0,0,0,.3)"/><path d="M22 78 Q20 172 82 184 Q144 172 142 78Z" fill="#b8693a"/><path d="M150 66 L158 172 Q190 184 222 172 L230 66Z" fill="#8a5a34"/><g stroke="#ecd08a" stroke-width="3" opacity=".8" fill="none"><path d="M40 92 L58 172 M70 98 L80 180 M100 98 L104 180 M124 92 L112 172"/><path d="M162 80 L170 172 M190 80 L190 178 M218 80 L210 172"/></g><ellipse cx="82" cy="78" rx="62" ry="22" fill="#e6d8b8" stroke="#3b2a1d" stroke-width="5"/><ellipse cx="96" cy="78" rx="22" ry="8" fill="#241912"/><ellipse cx="190" cy="66" rx="42" ry="15" fill="#e6d8b8" stroke="#3b2a1d" stroke-width="5"/><ellipse cx="190" cy="66" rx="19" ry="7" fill="#241912"/></svg>`,
sitar:`<svg viewBox="0 0 260 200"><g transform="rotate(-28 130 110)"><rect x="96" y="97" width="150" height="18" rx="6" fill="#6b3f22"/><g stroke="#e9d9b0" stroke-width="2.5"><path d="M115 96v20M135 96v20M153 96v20M170 96v20M186 96v20M200 96v20M213 96v20"/></g><g stroke="#f4ecd8" stroke-width="1.4"><path d="M70 101H246M70 106H246M70 111H246"/></g><circle cx="70" cy="106" r="48" fill="#c07a3a"/><ellipse cx="70" cy="106" rx="34" ry="30" fill="#e0a45e"/><rect x="62" y="96" width="14" height="20" rx="3" fill="#5a3418"/><circle cx="238" cy="92" r="5" fill="#e9c97a"/><circle cx="224" cy="92" r="5" fill="#e9c97a"/><circle cx="210" cy="92" r="5" fill="#e9c97a"/></g></svg>`,
bansuri:`<svg viewBox="0 0 260 200"><g transform="rotate(-20 130 100)"><rect x="14" y="86" width="232" height="26" rx="13" fill="#d9b266"/><g fill="#8a5a24"><rect x="62" y="86" width="6" height="26"/><rect x="132" y="86" width="6" height="26"/><rect x="202" y="86" width="6" height="26"/></g><g fill="#3a2410"><ellipse cx="42" cy="99" rx="7" ry="5"/><circle cx="105" cy="99" r="5"/><circle cx="125" cy="99" r="5"/><circle cx="148" cy="99" r="5"/><circle cx="170" cy="99" r="5"/><circle cx="192" cy="99" r="5"/><circle cx="214" cy="99" r="5"/></g></g></svg>`
};
const INST={
 tabla:{name:'Tabla',tag:'The drums of India',
  lines:["Hello, I am Kabir! This is the tabla. It is a pair of drums, and people in India have played it for hundreds of years.",
   "There are two drums. The small one is the dayan, and it makes high, ringing sounds. The big one is the bayan, and it makes deep, bouncy sounds.",
   "The player does not use sticks. He plays with fingers and palms! Even a tiny tap makes a different sound."],
  look:"Now look at the real tabla. Can you spot the small drum and the big drum?",
  q:{t:"Which drum makes the deep, bouncy sound?",a:["The big one, the bayan","The small one, the dayan"],c:0,yes:"Yes! The big bayan is the deep one, and the small dayan is the high one."}},
 sitar:{name:'Sitar',tag:'The shimmering strings',
  lines:["Hello, I am Kabir! This is the sitar, a long-necked instrument with a twangy, shimmering sound.",
   "A sitar can have eighteen to twenty-one strings! Some are played, and others hum along quietly all by themselves.",
   "The player plucks with a little wire pick called a mizrab, and slides the strings sideways to bend the notes."],
  look:"Now look at the real sitar. Can you find the big round gourd at the bottom, and the long neck?",
  q:{t:"What does a sitar player use to pluck the strings?",a:["A bow, like a violin","A tiny wire pick"],c:1,yes:"Right! It is a little wire pick called a mizrab."}},
 bansuri:{name:'Bansuri',tag:'The bamboo flute',
  lines:["Hello, I am Kabir! This is the bansuri. It is a flute, and you play it just by blowing air across a hole.",
   "It has six finger holes. Covering and uncovering them changes the note. It feels like magic!",
   "Its sound is soft and airy, like wind in a forest. Many people use it for calm, peaceful music."],
  look:"Now look at the real bansuri. Can you count the finger holes along its body?",
  q:{t:"What is a bansuri made from?",a:["Bamboo","Metal"],c:0,yes:"Yes! A simple piece of bamboo."}}
};
const MOODS={
 happy:{name:'Happy',d:'Bright and bouncy',c:'#f4c04e',bpm:112,sa:261.63,scale:[0,2,4,7,9],names:['Sa','Re','Ga','Pa','Dha'],steps:[0,1,2,3,4,5,6,7],amp:.9},
 calm:{name:'Calm',d:'Slow and soft',c:'#5fb7c4',bpm:68,sa:220,scale:[0,3,5,8,10],names:['Sa','Ga','Ma','Dha','Ni'],steps:[0,4],amp:.6},
 excited:{name:'Excited',d:'Fast and fiery',c:'#f0705a',bpm:140,sa:293.66,scale:[0,2,4,7,9],names:['Sa','Re','Ga','Pa','Dha'],steps:[0,1,2,3,4,5,6,7],amp:1.1},
 dreamy:{name:'Dreamy',d:'Floating and glowy',c:'#b9a6e0',bpm:76,sa:246.94,scale:[0,2,4,6,7],names:['Sa','Re','Ga','Ma','Pa'],steps:[0,3,6],amp:.55}
};
const SECT=['WELCOME','MEET THE INSTRUMENT','THE STORY','PICK A MOOD','PLAY','LEARN'];
const PAT=['dha','ge','na','ti','na','ka','dhi','na'];

$('#instCards').innerHTML=Object.entries(INST).map(([k,I])=>`<div class="g card icard" data-act="inst" data-k="${k}"><div>${SVG[k]}</div><div class="cn">${I.name}</div><div class="ct">${I.tag}</div></div>`).join('');
$('#moodCards').innerHTML=Object.entries(MOODS).map(([k,M])=>`<div class="g card mcard" data-act="mood" data-m="${k}" style="--c:${M.c}"><div class="orb" style="background:radial-gradient(circle at 35% 30%,#fff8,${M.c} 55%,${M.c}88)"></div><div class="mn">${M.name}</div><div class="md">${M.d}</div></div>`).join('');
$('#beats').innerHTML=PAT.map(()=>'<i></i>').join('');
$('#pbBars').innerHTML=Array.from({length:28},(_,i)=>`<span style="animation-delay:${(i%7)*0.07}s"></span>`).join('');

/* ---------- state & attention tracking ---------- */
const state={screen:1,inst:null,steps:[],idx:0,tok:0,solved:false,mood:null,notes:0,quizDone:false,heard:{}};
let booted=false,camMode=false,lastHand=0,lastActive=performance.now();
let isLooking=false,lastLooked=performance.now(),faceBox=null;
let attnStage=0,guideGone=false,pausedStoryText=null;

/* ---------- speech ---------- */
let voice=null,speakTok=0;
function pickVoice(){
  // prefer voices installed on the device (localService): they keep working when the kiosk is offline
  const all=speechSynthesis.getVoices(),loc=all.filter(x=>x.localService),pickFrom=v=>v.find(x=>/en[-_]IN/i.test(x.lang))||v.find(x=>/en[-_]GB/i.test(x.lang))||v.find(x=>/^en/i.test(x.lang))||null;
  voice=pickFrom(loc)||pickFrom(all);
}
if('speechSynthesis' in window){pickVoice();speechSynthesis.onvoiceschanged=pickVoice;}
function talk(on){charEl.classList.toggle('talking',on);}
function say(text,opt={}){
  window.__guideSaid=String(text).toLowerCase();window.__guideSaidAt=performance.now();
  const tok=++speakTok; try{speechSynthesis.cancel();}catch(e){}
  if(opt.bubble!==false){
    const b=$('#bubble');b.textContent=text;
    b.classList.toggle('show-alert',!!opt.alert);
  }
  let done=false,ft;
  const fin=()=>{if(done||tok!==speakTok)return;done=true;clearTimeout(ft);talk(false);opt.onend&&opt.onend();};
  talk(true);
  ft=setTimeout(fin,text.length*80+1800);
  if('speechSynthesis' in window){try{const u=new SpeechSynthesisUtterance(text);u.rate=.96;u.pitch=1.22;u.volume=VOL_LEVELS[volIdx];if(voice)u.voice=voice;u.onend=fin;u.onerror=fin;speechSynthesis.speak(u);}catch(e){}}
}
let nudgeT=null;
function armNudge(text,ms=24000){clearTimeout(nudgeT);nudgeT=setTimeout(()=>{if(!camMode&&!guideGone)say(text);armNudge(text,ms);},ms);}
function clearNudge(){clearTimeout(nudgeT);}

/* ---------- webcam visitor-attention estimation (approximate – NOT eye-tracking, NO identity recognition) ----------
   MediaPipe Face Landmarker gives, per video frame, temporary face landmarks, a head-pose matrix and eye-look
   blendshapes. From these we estimate head yaw/pitch and an approximate gaze offset. Nothing is stored:
   no images, no face descriptors, no identities – only a few numbers for the current moment.
   States: attending · looking-away (timer running, quiet) · not-attending (character reacts)
           · none (no visitor – wait quietly) · unavailable (camera/tracking problem – never treated as distraction) */
const ATTN_CFG={
  notAttendingMs:9000,   // looking away this long → "Hey! Are you listening?"
  secondPromptMs:20000,  // still away this long after the first prompt → one alternative prompt
  leaveMs:45000,         // still away → the guide quietly steps aside (existing departure animation)
  graceMs:1200,          // brief glances / head movements shorter than this are ignored
  returnMs:900,          // must look back steadily this long to count as "returned"
  noFaceMs:2000,         // no face this long → "no visitor"
  staleMs:4000,          // no successful tracking this long → "tracking unavailable"
  detectEveryMs:100,     // ~10 attention estimates per second (independent of hand tracking)
  smooth:.3,             // exponential smoothing of pose / gaze
  yawOut:28,yawIn:20,    // degrees: hysteresis band for head turn
  pitchOut:24,pitchIn:16,// degrees from the visitor's own "looking at the screen" pitch
  gazeOut:.6,gazeIn:.4   // eye-look blendshape offset (0..1)
};
const attn={state:'unavailable',lm:null,loading:false,lastRun:0,lastOk:0,lastFace:0,faceFrames:0,errors:0,
  yaw:0,pitch:0,gaze:0,blink:0,pBias:0,gyBias:0,rawAway:false,awaySince:0,attendSince:0,promptedAt:0};
// [OFFLINE] local copy first (assets/vision – see scripts/fetch-vision-models.sh), then the public CDNs
const LOCAL_VISION=/^https?:$/.test(location.protocol)?new URL('assets/vision',location.href).href:null;
const TV_CDNS=[LOCAL_VISION,'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14','https://unpkg.com/@mediapipe/tasks-vision@0.10.14'].filter(Boolean);
const _modelCache={};
async function modelPath(file,remote){
  if(_modelCache[file])return _modelCache[file];
  let p=remote;
  if(LOCAL_VISION){try{const r=await fetch('assets/vision/models/'+file,{method:'HEAD',cache:'no-store'});if(r.ok)p='assets/vision/models/'+file;}catch(e){}}
  return _modelCache[file]=p;
}
const HAND_MODEL='https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
let visionP=null;
// run a tasks-vision step with the legacy Hands "Module" global hidden (its loader would reuse and then erase it)
async function hideModule(fn){const m=window.Module;try{window.Module=undefined;return await fn();}finally{window.Module=m;}}
function getVision(){
  if(visionP)return visionP;
  visionP=(async()=>{
    for(const base of TV_CDNS){
      try{const vision=await hideModule(()=>import(base+'/vision_bundle.mjs'));const files=await vision.FilesetResolver.forVisionTasks(base+'/wasm');return {vision,files,base};}
      catch(e){console.warn('MediaPipe vision tasks could not load from',base,e);}
    }
    visionP=null;throw new Error('MediaPipe vision tasks unavailable');
  })();
  return visionP;
}
const FACE_MODEL='https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
async function loadFaceLandmarker(){
  if(attn.lm||attn.loading)return !!attn.lm;
  attn.loading=true;
  // The legacy hand-tracking runtime keeps its WebAssembly module in the global "Module". The Face Landmarker loader
  // would reuse (and then erase) that global, breaking both trackers – so hide it while loading and restore it after.
  {
    try{
      const {vision,files,base}=await getVision();
      const faceModel=await modelPath('face_landmarker.task',FACE_MODEL);
      const opts=d=>({baseOptions:{modelAssetPath:faceModel,delegate:d},runningMode:'VIDEO',numFaces:1,
        minFaceDetectionConfidence:.5,minFacePresenceConfidence:.5,minTrackingConfidence:.5,
        outputFaceBlendshapes:true,outputFacialTransformationMatrixes:true});
      const lm=await hideModule(()=>vision.FaceLandmarker.createFromOptions(files,opts('CPU')));   // CPU: leaves the GPU to hand tracking
      attn.lm=lm;attn.loading=false;attn.lastOk=performance.now();attn.state='none';updateAttnTag();
      console.info('Attention tracking ready (Face Landmarker from '+base+')');
      return true;
    }catch(e){console.warn('Face Landmarker could not load',e);}
  }
  attn.loading=false;updateAttnTag();
  toast('Camera is on, but attention tracking could not load (it needs an internet connection the first time). The guide will not ask “are you listening?” until it works.');
  return false;
}
// one attention estimate (called from the existing camera loop – no second camera stream or loop)
function runAttention(video,now){
  if(!attn.lm||video.readyState<2||now-attn.lastRun<(state.screen===5?ATTN_CFG.detectEveryMs*2.5:ATTN_CFG.detectEveryMs))return;
  attn.lastRun=now;
  let r;
  try{r=attn.lm.detectForVideo(video,now);}catch(e){attn.errors++;if(attn.errors<4)console.warn('attention frame skipped',e);return;}
  attn.lastOk=now;
  const f=r&&r.faceLandmarks&&r.faceLandmarks[0];
  if(!f){faceBox=null;attn.faceFrames=0;return;}
  attn.lastFace=now;attn.faceFrames++;
  let x0=1,y0=1,x1=0,y1=0;for(let i=0;i<f.length;i+=4){const p=f[i];if(p.x<x0)x0=p.x;if(p.x>x1)x1=p.x;if(p.y<y0)y0=p.y;if(p.y>y1)y1=p.y;}
  faceBox={x:x0,y:y0,w:x1-x0,h:y1-y0};
  // head pose: the face's forward axis from the transformation matrix (falls back to landmark geometry)
  let yaw,pitch;const M=r.facialTransformationMatrixes&&r.facialTransformationMatrixes[0];const m=M&&(M.data||M);
  if(m&&m.length>=16){yaw=Math.atan2(m[8],m[10])*57.2958;pitch=Math.atan2(-m[9],Math.hypot(m[8],m[10]))*57.2958;}
  else{const n=f[1],l=f[234],rr=f[454],t=f[10],b=f[152];yaw=((n.x-l.x)/((rr.x-l.x)||1)-.5)*110;pitch=((n.y-t.y)/((b.y-t.y)||1)-.5)*110;}
  // approximate gaze + blink from eye-look blendshapes
  let gx=null,gy=0,blink=0;const bs=r.faceBlendshapes&&r.faceBlendshapes[0]&&r.faceBlendshapes[0].categories;
  if(bs){const B={};bs.forEach(c=>{B[c.categoryName]=c.score;});
    blink=((B.eyeBlinkLeft||0)+(B.eyeBlinkRight||0))/2;
    gx=((B.eyeLookOutLeft||0)+(B.eyeLookInRight||0))/2-((B.eyeLookInLeft||0)+(B.eyeLookOutRight||0))/2;
    gy=((B.eyeLookUpLeft||0)+(B.eyeLookUpRight||0))/2-((B.eyeLookDownLeft||0)+(B.eyeLookDownRight||0))/2;}
  const a=ATTN_CFG.smooth,first=attn.faceFrames<=1;
  attn.yaw=first?yaw:attn.yaw+(yaw-attn.yaw)*a;attn.pitch=first?pitch:attn.pitch+(pitch-attn.pitch)*a;attn.blink=blink;
  const blinking=blink>.5;
  if(gx!==null&&!blinking){const g=Math.max(Math.abs(gx),Math.abs(gy-attn.gyBias)*.75);attn.gaze=first?g:attn.gaze+(g-attn.gaze)*a;}
  // the webcam usually sits above/below the screen: learn this visitor's "looking at the screen" pitch & vertical gaze
  if(!attn.rawAway&&Math.abs(attn.yaw)<14){const k=attn.faceFrames<25?.12:.01;attn.pBias+=(attn.pitch-attn.pBias)*k;if(gx!==null&&!blinking)attn.gyBias+=(gy-attn.gyBias)*k;}
  attn.pBias=clamp(attn.pBias,-25,25);attn.gyBias=clamp(attn.gyBias,-.5,.5);
  const ay=Math.abs(attn.yaw),dp=Math.abs(attn.pitch-attn.pBias),C=ATTN_CFG;
  if(attn.rawAway){if(ay<C.yawIn&&dp<C.pitchIn&&attn.gaze<C.gazeIn)attn.rawAway=false;}         // hysteresis: must clearly look back
  else if(!blinking&&(ay>C.yawOut||dp>C.pitchOut||attn.gaze>C.gazeOut))attn.rawAway=true;      // blinking never counts as looking away
}
function setAttnState(s){if(attn.state===s)return;attn.state=s;isLooking=(s==='attending');updateAttnTag();}
function updateAttnTag(){
  const tag=$('#attnTag');if(!tag)return;const s=attn.state;
  const away=attn.awaySince?Math.floor((performance.now()-attn.awaySince)/1000):0;
  tag.textContent=s==='attending'?'ATTENDING 👀':s==='looking-away'?'LOOKING AWAY · '+away+'s':s==='not-attending'?'NOT ATTENDING':s==='none'?'NO VISITOR – WAITING':attn.loading?'STARTING ATTENTION…':'ATTENTION TRACKING OFF';
  tag.classList.toggle('away',s==='looking-away'||s==='not-attending');
}
function markAttentive(){lastLooked=performance.now();} // kept for compatibility (hand tracking calls it); no longer drives dialogue
function pauseForAttention(){
  clearNudge();
  if(state.screen===6&&typeof hush==='function')hush();
  if(state.screen===3&&state.steps[state.idx]&&pausedStoryText===null){const S=state.steps[state.idx];pausedStoryText=S.t||(S.q&&S.q.t)||'';}
}
function attnPrompt(text){
  pauseForAttention();
  charEl.classList.remove('gone');setArm('wave');          // turn to the visitor and wave
  attn.promptedAt=performance.now();
  say(text,{alert:true});
}
function resumeExplanation(){
  const hadStory=pausedStoryText!==null;pausedStoryText=null;
  if(state.screen===3&&hadStory)renderStep();               // continue the story step that was interrupted
  else if(state.screen===6&&typeof learnResume==='function')learnResume(); // continue the learning page
  else if(state.screen===1)setArm('wave');
  else setArm(null);
}
// visitor looked back: welcome them and continue from where we stopped
function bringGuideBack(quiet){
  const wasPrompted=attnStage>0||guideGone;
  attnStage=0;guideGone=false;
  charEl.classList.remove('gone','wave');
  if(!wasPrompted||!booted){$('#bubble').classList.remove('show-alert');return;}
  if(quiet){$('#bubble').classList.remove('show-alert');resumeExplanation();return;}
  cheer();
  say("Great! You're back. Let's continue exploring music!",{alert:true,onend:()=>{$('#bubble').classList.remove('show-alert');resumeExplanation();}});
}
function attnTick(){
  const now=performance.now();
  // STATE 6 – camera off / tracking not loaded / tracking stalled: never treated as "not listening"
  if(!camMode||!attn.lm||now-attn.lastOk>ATTN_CFG.staleMs){
    setAttnState('unavailable');attn.awaySince=0;attn.attendSince=0;attn.rawAway=false;
    if(attnStage>0||guideGone)bringGuideBack(true);
    return;
  }
  if(!booted||$('.overlay.open')){attn.awaySince=0;return;}
  // STATE 5 – no visitor in view: wait quietly (no prompts); monitoring starts again when someone appears
  if(now-attn.lastFace>ATTN_CFG.noFaceMs){setAttnState('none');attn.awaySince=0;attn.attendSince=0;attn.rawAway=false;return;}
  if(attn.rawAway){
    attn.attendSince=0;
    if(!attn.awaySince)attn.awaySince=now;
    const away=now-attn.awaySince;
    if(away<ATTN_CFG.graceMs){setAttnState('attending');return;}            // grace period for quick glances
    setAttnState(attnStage>0?'not-attending':'looking-away');updateAttnTag();  // STATE 2 – quiet timer
    if(attnStage===0&&away>=ATTN_CFG.notAttendingMs){attnStage=1;attnPrompt("Hey! Are you listening?");}          // STATE 3
    else if(attnStage===1&&now-attn.promptedAt>=ATTN_CFG.secondPromptMs){attnStage=2;attnPrompt("Where are you? Are you still with me?");}
    else if(attnStage===2&&away>=ATTN_CFG.leaveMs){attnStage=3;
      say("Okay, I will wait for you here. Look at the screen when you are ready!",{alert:true,onend:()=>{if(attnStage===3&&attn.rawAway){guideGone=true;charEl.classList.add('gone');setArm(null);$('#bubble').classList.remove('show-alert');}}});}
  }else{
    // STATE 1 / STATE 4 – attending (after a steady look back, welcome the visitor and continue)
    if(!attn.attendSince)attn.attendSince=now;
    if(now-attn.attendSince>=ATTN_CFG.returnMs){attn.awaySince=0;if(attnStage>0||guideGone)bringGuideBack(false);}
    setAttnState('attending');
  }
}
setInterval(attnTick,250);

/* ---------- UI helpers ---------- */
/* [NAV] short instruction; in Touch & Mouse mode the 👍 and 👎 in it can be tapped (there is no camera to see the hand) */
function navTxt(){return camMode?'Show 👍 to go Next or 👎 to go Back':'Tap 👍 to go Next or 👎 to go Back';}
function navIcons(el){
  if(!/👍|👎/.test(el.textContent))return;
  const sty='style="display:inline-block;font-size:1.45em;line-height:1;padding:0 .18em;cursor:pointer;vertical-align:-.12em"';
  el.innerHTML=el.textContent.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))
    .replace(/👍/g,`<span data-act="nav-next" ${sty}>👍</span>`).replace(/👎/g,`<span data-act="nav-back" ${sty}>👎</span>`);
}
function setPrompt(icon,title,sub){$('#pIcon').textContent=icon;$('#pTitle').textContent=title;$('#pSub').textContent=sub;navIcons($('#pSub'));const p=$('#prompt');p.classList.remove('pulse');void p.offsetWidth;p.classList.add('pulse');}
function setLight(s){light.dataset.s=s;}
function setArm(c){charEl.classList.remove('wave','point');if(c)charEl.classList.add(c);}
function burst(){const x=charEl.offsetLeft+charEl.offsetWidth/2,y=charEl.offsetTop+120;for(let i=0;i<16;i++){const s=document.createElement('div');s.className='spark';const a=Math.random()*6.28,d=90+Math.random()*130;s.style.left=x+'px';s.style.top=y+'px';s.style.setProperty('--dx',Math.cos(a)*d+'px');s.style.setProperty('--dy',Math.sin(a)*d+'px');stage.appendChild(s);setTimeout(()=>s.remove(),1200);}}
function cheer(){charEl.classList.add('cheer');burst();setLight('ok');setTimeout(()=>{charEl.classList.remove('cheer');setLight('idle');},1500);}
let toastT;function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>t.style.display='none',5000);}
let stKey='';
function setStatus(k){if(k===stKey)return;stKey=k;const el=$('#status');el.className='foot-r '+(k==='hand'?'hand':k==='search'?'search':'');const T={ready:'LISTENING ATTENTIVELY 👀',hand:'HAND DETECTED ✋',search:'LOOKING AWAY…',waiting:'WAITING FOR A VISITOR',notrack:'CAMERA ON · ATTENTION OFF',mouse:'TOUCH & MOUSE MODE'};el.querySelector('span').textContent=T[k]||T.ready;}

/* ---------- navigation ---------- */
let lockUntil=0;
/* [FLOW] one navigation at a time: a double click, a voice command and a gesture arriving together move only one step */
let navLockUntil=0,sessionId=0;
function navGate(ms){const t=performance.now();if(t<navLockUntil)return false;navLockUntil=t+(ms||700);return true;}
/* [FLOW] start a fresh journey for a new instrument (keeps the camera, gestures and voice running) */
function resetJourney(){
  state.inst=null;state.learnedFor=null;state.mood=null;state.steps=[];state.idx=0;state.solved=false;state.quizDone=false;state.storyDone=false;state.heard={};state.lpResume=undefined;
  L.p=0;L.done={};L.heard={};L.q=null;L.run=null;L.pair=null;L.rq=null;L.fq=null;L.forInst=null;
  stopReplay();clearRecording();const h=$('#hist');if(h)h.innerHTML='';
  stage.style.removeProperty('--mc');
}
function newInstrument(){resetJourney();goto(2);}
/* [TIMERS] full reset for the next visitor (Welcome screen) */
function freshSession(){
  sessionId++;state.tok++;
  if(typeof stopDemo==='function'){LT++;stopDemo();}
  stopBacking();resetJourney();
  stopDoneCountdown();hideIdleWarn();closeDone();closeShare();
  clearNudge();clearTimeout(toastT);$('#toast').style.display='none';
  // gesture / attention / voice bookkeeping (the camera, hand tracking and microphone stay on for the next child)
  trk.length=0;thumbSince=0;gestLock=0;thumbDir=0;thumbSeen=0;thumbRelease=false;pinchOn=false;handStrike=false;handCell=null;pendCell=null;
  attnStage=0;guideGone=false;pausedStoryText=null;attn.awaySince=0;attn.attendSince=0;attn.promptedAt=0;
  voice2.lock=0;navLockUntil=0;state.picking=false;lastActive=performance.now();
}
function goto(n){
  if(n===1)freshSession();
  // [FLOW] no screen can be skipped: story+quiz → learning journey → mood → music studio
  if(n>=3&&!state.inst){n=2;}
  else if(n===6&&!state.storyDone){n=3;}   // [QUIZ] the learning journey opens after the story
  else if((n===4||n===5)&&state.learnedFor!==state.inst){n=6;}
  else if(n===5&&!MOODS[state.mood]){n=4;}
  if(typeof stopDemo==='function'){LT++;stopDemo();}
  state.screen=n;stage.dataset.screen=n;
  $$('.screen').forEach(s=>s.classList.toggle('active',s.id==='s'+n));
  $('#cnum').textContent='0'+({1:1,2:2,3:3,6:4,4:5,5:5}[n]);$('#sect').textContent=SECT[n-1];
  lockUntil=performance.now()+250;
  attnStage=0;guideGone=false;pausedStoryText=null;attn.awaySince=0;
  charEl.classList.remove('gone');$('#bubble').classList.remove('show-alert');
  clearNudge();closeDone();closeShare();setLight('idle');setArm(null);
  if(n!==5)stopBacking();
  stopReplay();
  try{speechSynthesis.cancel();}catch(e){}
  ({1:enter1,2:enter2,3:enter3,4:enter4,5:enter5,6:enter6})[n]();
}
function reset(){try{speechSynthesis.cancel();}catch(e){}goto(1);}   // [TIMERS] goto(1) performs the full fresh-session reset
function enter1(){setArm('wave');
  if(camMode){setPrompt('👋','WAVE YOUR HAND TO START','Stand in front of the screen');say("Hello, explorer! Wave your hand to start.");armNudge("Wave your hand, like this! Hello!");}
  else{setPrompt('👆','TAP HERE TO START','Or tap 👍');say("Hello, explorer! Tap the screen to start.");armNudge("Tap the screen to start your music adventure!");}}
function enter2(){const s=$('#s2 .sub2');
  if(camMode){s.textContent='Point your finger at a card and hold still.';setPrompt('☝️','POINT AND HOLD','Pick the instrument you are standing near');say("Which instrument is in front of you? Point your finger at it, and hold still.");armNudge("Point your finger at a picture, and hold still for a moment.");}
  else{s.textContent='Tap the instrument you are standing near.';setPrompt('👆','TAP AN INSTRUMENT','Pick the one you are standing near');say("Which instrument is in front of you? Tap its picture.");armNudge("Tap a picture to choose your instrument.");}}
function onWave(){if(state.screen!==1)return;burst();if(FIXED&&INST[FIXED])pick(FIXED);else goto(2);}
function pick(k){
  if(state.screen!==2&&!(state.screen===1&&k===FIXED))return;
  if(state.picking)return;                                   // [FLOW] no double transition while the card animates
  if(k!==state.inst)resetJourney();                          // [FLOW] same instrument again keeps quiz/learning progress
  state.inst=k;state.picking=true;cheer();const sid=sessionId;
  setTimeout(()=>{state.picking=false;if(sid===sessionId)goto(3);},250);
}

/* ---------- story ---------- */
function enter3(){const I=INST[state.inst];state.steps=[...I.lines.map(t=>({k:'say',t})),{k:'look',t:I.look}];/* [QUIZ] the story question moved to the final quiz */state.idx=0;$('#dots').innerHTML=state.steps.map(()=>'<i></i>').join('');renderStep();}
function reveal(el,text,ms){el.innerHTML=text.split(' ').map(w=>`<span class="w">${w}</span>`).join(' ');const ws=[...el.children],per=ms/ws.length;ws.forEach((w,i)=>setTimeout(()=>w.classList.add('on'),i*per));return()=>ws.forEach(w=>w.classList.add('on'));}
function renderStep(){
  clearNudge();if(typeof stopDemo==='function'){LT++;stopDemo();}
  const I=INST[state.inst],S=state.steps[state.idx],tok=++state.tok,n=I.lines.length;
  $$('#panel .view').forEach(v=>v.classList.remove('show'));
  $$('#dots i').forEach((d,i)=>{d.className=i===state.idx?'on':i<state.idx?'done':'';});
  if(S.k==='say'){
    $('#chap').textContent=`THE ${I.name.toUpperCase()} · ${state.idx+1} / ${n}`;
    $('#vSay').classList.add('show');$('#storyArt').innerHTML=SVG[state.inst];
    const all=reveal($('#storyText'),S.t,S.t.length*60);
    setArm(null);setLight('listen');setPrompt('👂',`LISTEN TO THE ${I.name.toUpperCase()}`,navTxt());
    const si=state.idx;   // [NAV] listen to the whole slide first
    say(S.t,{bubble:false,onend:()=>{if(tok!==state.tok)return;state.heard[si]=true;all();setLight('idle');setPrompt('👍','GREAT LISTENING!',navTxt());}});
  }else if(S.k==='look'){
    $('#chap').textContent='LOOK AROUND';$('#vLook').classList.add('show');
    $('#lookT').textContent=`Look at the real ${I.name}!`;$('#lookS').textContent=S.t;
    setArm('point');setLight('look');const si=state.idx;
    setPrompt('👀',`LOOK AT THE REAL ${I.name.toUpperCase()}`,'The lights are guiding you');
    say(S.t,{bubble:false,onend:()=>{if(tok!==state.tok)return;state.heard[si]=true;setPrompt('👀','FOUND IT?',navTxt());}});
    armNudge("Take your time! When you are ready, show me a thumbs up, or say next.");
  }else{
    $('#chap').textContent='QUICK QUESTION';$('#vQuiz').classList.add('show');state.solved=false;
    $('#qT').textContent=S.q.t;$('#fb').textContent='';
    $('#ans').innerHTML=S.q.a.map((a,i)=>`<div class="g card" data-act="ans" data-i="${i}">${a}</div>`).join('');
    if(state.quizDone){   // [FLOW] coming back: the correct answer is kept
      state.solved=true;const c=$$('#ans .card')[S.q.c];c&&c.classList.add('right');$('#fb').textContent=S.q.yes;
      speakTok++;try{speechSynthesis.cancel();}catch(e){}talk(false);
      setArm(null);setPrompt('👍','WELL DONE!',navTxt());return;
    }
    setArm(null);setPrompt(camMode?'☝️':'👆',camMode?'POINT TO YOUR ANSWER':'TAP YOUR ANSWER',camMode?'Hold your finger on a card':'Tap a card');
    say(S.q.t,{bubble:false});armNudge("Point your finger at one answer, and hold still.");
  }
}
function answer(i,el){
  const S=state.steps[state.idx];if(S.k!=='quiz'||state.solved)return;
  if(i===S.q.c){state.solved=true;state.quizDone=true;el.classList.add('right');$('#fb').textContent=S.q.yes;cheer();clearNudge();
    say(S.q.yes,{bubble:false,onend:()=>setPrompt('👍','WELL DONE!',navTxt())});}
  else{el.classList.add('wrong');setTimeout(()=>el.classList.remove('wrong'),500);$('#fb').textContent='Almost! Try another one.';say("Hmm, almost! Try the other one.",{bubble:false});}
}
function next(){
  const S=state.steps[state.idx];
  if(S.k==='quiz'&&!state.solved){$('#fb').textContent='Pick an answer first!';return;}
  if(state.idx>=state.steps.length-1){state.storyDone=true;goto(6);return;}   // story → learning journey
  state.idx++;renderStep();
}
function back(){
  if(state.idx>0){state.idx--;renderStep();}
  else if(FIXED&&INST[FIXED]){const f=$('#fb');if(f)f.textContent='This is the start of your '+INST[state.inst].name+' journey.';}   // kiosk locked to one instrument
  else goto(2);   // [FLOW] back from the first story page = instrument selection (progress is kept if the same instrument is picked)
}

/* ---------- mood ---------- */
function enter4(){$('#s4 .sub2').textContent=camMode?'Point at a mood and hold still.':'Tap a mood.';
  setPrompt(camMode?'☝️':'👆','CHOOSE A MOOD',`${camMode?'Point and hold':'Tap a colour'} · ${camMode?'show':'tap'} 👎 to go back`);
  say(camMode?"Great listening! Now, how should your song feel? Point at a mood.":"Great listening! Now, how should your song feel? Tap a mood.");armNudge(camMode?"Point at the colour that feels right, and hold still.":"Tap the colour that feels right.");}
function pickMood(k){if(state.screen!==4||!MOODS[k]||state.picking)return;state.mood=k;stage.style.setProperty('--mc',MOODS[k].c);cheer();state.picking=true;const sid=sessionId;setTimeout(()=>{state.picking=false;if(sid===sessionId)goto(5);},250);}

/* ---------- audio & recording ---------- */
let AC,master,melodyBus,drumBus,noiseBuf,back_=null;
let recEvents=[],recStart=0,replayTimers=[],replayActive=false,studioArmUntil=0;

function clearRecording(){
  recEvents=[];recStart=0;state.notes=0;
  const rs=$('#recStat');if(rs)rs.textContent='REC · 0 NOTES';
}
function stopReplay(){
  replayTimers.forEach(t=>clearTimeout(t));replayTimers=[];replayActive=false;
  const bars=$('#pbBars');if(bars)bars.classList.remove('playing');
  const fill=$('#pbFill');if(fill)fill.style.width='0%';
}

let audioFailed=false;
function initAudio(){
  if(AC){if(AC.state!=='running')AC.resume().catch(()=>{});return true;}
  if(audioFailed)return false;
  const Ctx=window.AudioContext||window.webkitAudioContext;
  if(!Ctx){audioFailed=true;toast('Sound is not supported in this browser. Please use Chrome, Edge or Safari.');return false;}
  try{AC=new Ctx();}catch(e){audioFailed=true;console.warn('AudioContext failed',e);toast('Sound could not start ('+(e.name||e.message)+'). Tap the screen to try again.');setTimeout(()=>{audioFailed=false;},3000);return false;}
  const comp=AC.createDynamicsCompressor();master=AC.createGain();master.gain.value=.9*VOL_LEVELS[volIdx];master.connect(comp);comp.connect(AC.destination);
  const delay=AC.createDelay(1),fb=AC.createGain(),wet=AC.createGain();delay.delayTime.value=.34;fb.gain.value=.35;wet.gain.value=.22;delay.connect(fb);fb.connect(delay);delay.connect(wet);wet.connect(master);
  melodyBus=AC.createGain();melodyBus.gain.value=.9;melodyBus.connect(master);melodyBus.connect(delay);
  drumBus=AC.createGain();drumBus.gain.value=.5;drumBus.connect(master);
  noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  return true;
}
function setVolume(i){
  volIdx=clamp(i,0,2);LS.set('vol',volIdx);
  if(master&&AC){try{master.gain.setTargetAtTime(.9*VOL_LEVELS[volIdx],AC.currentTime,.05);}catch(e){master.gain.value=.9*VOL_LEVELS[volIdx];}}
  const b=$('#volBtn');if(b){b.textContent=VOL_ICON[volIdx];b.dataset.level=String(volIdx+1);b.title='Volume '+(volIdx+1)+' of 3';}
}
setVolume(volIdx);
// browsers start audio suspended until the first tap: resume it on every touch so sound never silently fails
addEventListener('pointerdown',()=>{if(AC&&AC.state!=='running')AC.resume().catch(()=>{});},true);
function noiseSrc(){const s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=true;return s;}
function click(t,gain,freq,dur=.06,dest){const s=noiseSrc(),f=AC.createBiquadFilter(),g=AC.createGain();f.type='bandpass';f.frequency.value=freq;f.Q.value=1.2;g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(dest||melodyBus);s.start(t);s.stop(t+dur+.02);}
/* instrument voices live in audio-engine.js (shared with share.html) */
const {tablaBol,vTabla,vSitar,vBansuri}=window.SEAudio;

function drum(type,t,m,amp){
  if(window.__soundLog)window.__soundLog.push({inst:'tabla-drum',scr:state.screen});
  tablaBol({ka:'ke',ti:'ti'}[type]||type,t,.75*amp,drumBus,AC,m.sa/261.63);   // real tabla bols for the studio's backing theka
}
function startBacking(){
  stopBacking();if(!initAudio())return;
  const m=MOODS[state.mood],now=AC.currentTime;
  const g=AC.createGain();g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.07,now+1.2);g.connect(master);
  const os=[[m.sa/2,'sine',1],[m.sa*.75,'triangle',.6],[m.sa,'sine',.4]].map(([f,ty,gn])=>{const o=AC.createOscillator(),og=AC.createGain();o.type=ty;o.frequency.value=f;og.gain.value=gn;o.connect(og);og.connect(g);o.start();return o;});
  back_={m,step:0,next:now+.25,g,os,timer:setInterval(sched,25)};
}
function sched(){
  if(!back_)return;const b=back_,spb=60/b.m.bpm/2;
  while(b.next<AC.currentTime+.12){
    const s=b.step%8,t=b.next;
    if(b.m.steps.includes(s)){
      if((state.inst||'tabla')==='tabla')drum(PAT[s],t,b.m,b.m.amp);
      else if(s===0||s===4)click(t,.07*b.m.amp,s===0?1500:2200,.035,drumBus);   // soft neutral pulse (no drum sounds) for Sitar / Bansuri
    }
    setTimeout(()=>beatUI(s),Math.max(0,(t-AC.currentTime)*1000));
    b.step++;b.next+=spb;
  }
}
function stopBacking(){
  if(!back_)return;const b=back_;back_=null;clearInterval(b.timer);
  try{b.g.gain.cancelScheduledValues(AC.currentTime);b.g.gain.setValueAtTime(b.g.gain.value,AC.currentTime);b.g.gain.linearRampToValueAtTime(0,AC.currentTime+.4);b.os.forEach(o=>o.stop(AC.currentTime+.5));}catch(e){}
}
function beatUI(s){
  if(state.screen!==5)return;
  $$('#beats i').forEach((d,i)=>d.classList.toggle('on',i===s));
  light.classList.add('beat');setTimeout(()=>light.classList.remove('beat'),110);
}

/* ---------- play screen ---------- */
const playEl=$('#play');let lastKey=null,lastNoteT=0,pDown=false;
function buildLanes(){
  const m=MOODS[state.mood];stage.style.setProperty('--mc',m.c);
  playEl.innerHTML=m.names.map((n,i)=>`<div class="lane" data-i="${i}">${i===0?'<span class="zl" style="top:12px">HIGH ▲</span><span class="zl" style="top:36.5%">MIDDLE</span><span class="zl" style="top:69.5%">LOW ▼</span>':''}<div class="sw">${n}</div></div>`).join('');
  $('#moodLbl').textContent=INST[state.inst||'tabla'].name.toUpperCase()+' · '+m.name.toUpperCase()+' MOOD';$('#noteNow').textContent='Move your hand to play';
}
function enter5(){
  clearRecording();$('#hist').innerHTML='';
  studioArmUntil=performance.now()+1200;   // [NO-MUSIC] the hand that just chose the mood does not play a note by accident
  buildLanes();initAudio();startBacking();
  if(camMode)setPrompt('🖐','MOVE YOUR HAND TO PLAY','Left–right: notes · Up–down: high or low · Pinch: play again');
  else setPrompt('👆','TAP THE LANES TO PLAY','Top: high · Middle · Bottom: low · tap 👍 when you are done');
  const nm=INST[state.inst||'tabla'].name;
  say(camMode?`${MOODS[state.mood].name} it is! Now play your own ${nm} music. Hold up your hand and move it left and right to choose a note. Raise your hand for high notes, keep it in the middle for middle notes, and lower it for low notes. To play the same note again, pinch your thumb and finger, or move away and come back. You can also tap the lanes. I am recording your music!`
             :`${MOODS[state.mood].name} it is! Now play your own ${nm} music. Tap the lanes: top for high notes, middle for middle notes, bottom for low notes. I am recording your music!`);
  armNudge(`Hold up your hand and move it across the lanes to play the ${nm}. Up high for high notes, down low for low notes.`);
}
function triggerVoice(inst,freq,when,vel,dest=melodyBus,ctx=AC,opts){
  if(window.__soundLog)window.__soundLog.push({inst:inst||'tabla',scr:state.screen,page:state.screen===6&&L.pages[L.p]?L.pages[L.p].id:''});   // test hook (inactive unless a test sets __soundLog)
  ({tabla:vTabla,sitar:vSitar,bansuri:vBansuri})[inst||'tabla'](freq,when,vel,dest,ctx||AC,opts||{});
}
function playNote(i,oct,fx,fy){
  if(!initAudio())return;
  const m=MOODS[state.mood],mult=oct===0?2:oct===2?.5:1,f=m.sa*Math.pow(2,m.scale[i]/12)*mult,t=AC.currentTime+.005;
  const inst=state.inst||'tabla';
  triggerVoice(inst,f,t,.85);
  const now=performance.now();
  if(recEvents.length===0)recStart=now;
  recEvents.push({dt:now-recStart,i,oct,f,inst,mood:state.mood,name:m.names[i]});
  state.notes=recEvents.length;
  lastActive=now;
  $('#recStat').textContent=`REC · ${state.notes} NOTE${state.notes===1?'':'S'}`;

  const lane=playEl.children[i];if(!lane)return;
  lane.classList.add('hit');setTimeout(()=>lane.classList.remove('hit'),220);
  const r=document.createElement('div');r.className='rip';r.style.left=(fx*5-i)*100+'%';r.style.top=fy*100+'%';lane.appendChild(r);setTimeout(()=>r.remove(),900);
  const nf=document.createElement('div');nf.className='nf';nf.style.top=(fy*100)+'%';nf.textContent=m.names[i];lane.appendChild(nf);setTimeout(()=>nf.remove(),1100);
  const label=m.names[i]+(oct===0?' ↑':oct===2?' ↓':'');
  $('#noteNow').textContent=label;
  const h=$('#hist'),sp=document.createElement('span');sp.textContent=m.names[i];h.appendChild(sp);while(h.children.length>8)h.removeChild(h.firstChild);
}
function trigger(fx,fy,force){
  const i=clamp(Math.floor(fx*5),0,4),oct=fy<.333?0:fy<.666?1:2,key=i+'-'+oct,now=performance.now();
  if(!force){if(key===lastKey)return;if(now-lastNoteT<115)return;}   // dragging: only a new lane/height plays
  lastKey=key;lastNoteT=now;playNote(i,oct,fx,fy);
}
function ptr(e,force){const r=playEl.getBoundingClientRect(),fx=(e.clientX-r.left)/r.width,fy=(e.clientY-r.top)/r.height;if(fx<0||fx>1||fy<0||fy>1)return;trigger(fx,fy,force);}
playEl.addEventListener('pointerdown',e=>{pDown=true;ptr(e,true);});
playEl.addEventListener('pointermove',e=>{if(pDown)ptr(e,false);});
addEventListener('pointerup',()=>{pDown=false;});
let handCell=null,pendCell=null,pendSince=0,handStrike=false,pinchOn=false;
const CELL_SETTLE=70,NOTE_GAP=140;
function handPlay(){
  const r=playEl.getBoundingClientRect(),fx=(cur.x-r.left)/r.width,fy=(cur.y-r.top)/r.height,inside=fx>=0&&fx<=1&&fy>=0&&fy<=1;
  const li=inside?clamp(Math.floor(fx*5),0,4):-1;
  [...playEl.children].forEach((l,i)=>l.classList.toggle('hot',i===li));
  const now=performance.now();
  if(!inside){handCell=null;pendCell=null;handStrike=false;return;}
  const key=li+'-'+(fy<.333?0:fy<.666?1:2);
  if(now<studioArmUntil){handCell=key;pendCell=null;handStrike=false;return;}   // [NO-MUSIC] only deliberate hand moves play
  if(key!==handCell){
    if(pendCell!==key){pendCell=key;pendSince=now;}
    // the hand must settle in the new cell briefly: sweeping fast across lanes does not spray notes
    if(now-pendSince>=CELL_SETTLE&&now-lastNoteT>=NOTE_GAP){handCell=key;pendCell=null;handStrike=false;trigger(fx,fy,true);}
  }else{pendCell=null;if(handStrike&&now-lastNoteT>=220){handStrike=false;trigger(fx,fy,true);}}
}

/* ---------- playback & phone sharing ---------- */
function getDemoMelody(){
  const m=MOODS[state.mood],inst=state.inst||'tabla';
  return [0,2,4,2,3,1,0].map((idx,step)=>({
    dt:step*420,i:idx,oct:1,f:m.sa*Math.pow(2,m.scale[idx]/12),inst,mood:state.mood,name:m.names[idx]
  }));
}
function playRecording(){
  stopReplay();
  if(!recEvents.length)return;   // [NO-MUSIC] never play a sample/fake melody
  if(!initAudio())return;replayActive=true;
  const seq=recEvents.slice();
  const totalMs=Math.max(1200,(seq[seq.length-1].dt||0)+1200);
  $('#pbBars').classList.add('playing');
  $('#pbTitle').textContent=`Playing Your ${INST[state.inst||'tabla'].name} Melody…`;
  $('#pbTime').textContent=(totalMs/1000).toFixed(1)+'s';
  const startT=performance.now();
  seq.forEach(ev=>{
    const id=setTimeout(()=>{
      triggerVoice(ev.inst,ev.f,AC.currentTime+.01,.9);
      $('#pbTitle').textContent=`♪ ${ev.name}${ev.oct===0?' ↑':ev.oct===2?' ↓':''}`;
    },ev.dt);
    replayTimers.push(id);
  });
  const progId=setInterval(()=>{
    const p=clamp((performance.now()-startT)/totalMs,0,1);
    $('#pbFill').style.width=(p*100)+'%';
    if(p>=1){
      clearInterval(progId);replayActive=false;
      $('#pbBars').classList.remove('playing');
      $('#pbTitle').textContent='Ready to Replay or Share';
    }
  },50);
  replayTimers.push(progId);
}

/* ---------- [SHARE] real QR sharing ----------
   1. the composition (the notes the child actually played) is saved to Supabase through the save_composition RPC
   2. Supabase returns a random ID
   3. the QR code encodes SHARE_BASE_URL + share.html?id=<ID>, which share.html plays back on the phone
   Nothing is shown as "saved" unless the server confirmed it. Without configuration / internet the kiosk says so
   and offers the .WAV download instead. */
const share={tok:0,busy:false,id:null,sig:'',url:''};
function shareConfigured(){return !!(CFG.SUPABASE_URL&&CFG.SUPABASE_ANON_KEY&&CFG.SHARE_BASE_URL);}
function compositionNotes(){return recEvents.map(e=>({dt:Math.round(e.dt),f:Math.round(e.f*1000)/1000,inst:e.inst,i:e.i,oct:e.oct,name:e.name}));}
async function saveComposition(){
  const body={p_instrument:state.inst||'tabla',p_mood:state.mood,p_notes:compositionNotes()};
  const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),CFG.SAVE_TIMEOUT_MS||12000);
  try{
    const res=await fetch(CFG.SUPABASE_URL.replace(/\/+$/,'')+'/rest/v1/rpc/save_composition',{method:'POST',signal:ctl.signal,
      headers:{'Content-Type':'application/json',apikey:CFG.SUPABASE_ANON_KEY,Authorization:'Bearer '+CFG.SUPABASE_ANON_KEY},body:JSON.stringify(body)});
    if(!res.ok){let m='';try{m=(await res.json()).message||'';}catch(e){}throw new Error('Server error '+res.status+(m?': '+m:''));}
    const id=await res.json();
    if(typeof id!=='string'||!/^[A-Za-z0-9]{8,32}$/.test(id))throw new Error('Unexpected answer from the server');
    return id;
  }catch(e){if(e.name==='AbortError')throw new Error('The server took too long to answer');throw e;}
  finally{clearTimeout(to);}
}
function shareUrlFor(id){return new URL('share.html?id='+encodeURIComponent(id),CFG.SHARE_BASE_URL).href;}
function renderQR(text){
  const q=qrcode(0,'M');q.addData(text);q.make();
  $('#qrBox').className='qr-box';$('#qrBox').innerHTML=q.createSvgTag({cellSize:8,margin:2,scalable:true,alt:'QR code for your music'});
}
function shareView(kind,title,text,{url='',retry=false}={}){
  const box=$('#qrBox');$('#shareTitle').textContent=title;$('#shareTitle').classList.toggle('err',kind==='error'||kind==='off');
  $('#shareText').textContent=text;$('#shareUrl').textContent=url;$('#shareRetry').style.display=retry?'':'none';
  if(kind==='saving'){box.className='qr-box';box.innerHTML='<div class="qr-spin"></div>';}
  else if(kind!=='ok'){box.className='qr-box empty';box.innerHTML=`<div class="qr-msg">${kind==='off'?'📵':'⚠️'}</div>`;}
  $('#shareModal').dataset.state=kind;
}
async function startShareSave(){
  const sig=JSON.stringify([state.inst,state.mood,compositionNotes()]);
  if(share.id&&share.sig===sig){   // this exact composition is already saved: show the same QR again
    share.url=shareUrlFor(share.id);renderQR(share.url);
    shareView('ok','Scan with Your Phone Camera','Point your phone camera at the code to listen to your music at home.',{url:share.url});return;}
  if(!shareConfigured()){
    shareView('off','Phone sharing is not set up yet','Ask a museum guide. You can still save your music as an audio file.');
    say("Phone sharing is not ready yet, but you can save your music as an audio file!",{bubble:false});return;}
  if(!navigator.onLine){
    shareView('error','No internet right now',"Your music can't be sent to a phone at the moment. You can try again, or save it as an audio file.",{retry:true});
    say("The internet is not working right now. You can try again in a moment.",{bubble:false});return;}
  const tok=++share.tok;share.busy=true;
  shareView('saving','Saving your music…','Please wait a moment.');
  try{
    const id=await saveComposition();
    if(tok!==share.tok||!$('#shareModal').classList.contains('open'))return;
    share.id=id;share.sig=sig;share.url=shareUrlFor(id);renderQR(share.url);
    shareView('ok','Scan with Your Phone Camera','Point your phone camera at the code to listen to your music at home.',{url:share.url});
    say("Your music is saved! Scan the code with a phone camera to take it home.",{bubble:false});
  }catch(e){
    if(tok!==share.tok)return;console.warn('share save failed',e);
    shareView('error',"We couldn't save your music",(e.message||'Something went wrong')+'. Please try again, or save it as an audio file.',{retry:true});
    say("Oh no, I couldn't save your music. Let's try again!",{bubble:false});
  }finally{if(tok===share.tok)share.busy=false;}
}
function openShare(){
  if(!recEvents.length)return;   // [NO-MUSIC] nothing to share
  stopReplay();
  const seq=recEvents,notesStr=seq.slice(0,16).map(e=>e.name).join('-')+(seq.length>16?'…':'');
  $('#shareMeta').textContent=`${INST[state.inst||'tabla'].name} · ${MOODS[state.mood].name} Mood · ${seq.length} note${seq.length===1?'':'s'} (${notesStr})`;
  $('#shareModal').classList.add('open');
  lockUntil=performance.now()+350;
  startShareSave();
}
function closeShare(){share.tok++;share.busy=false;$('#shareModal').classList.remove('open');}

async function downloadWav(){
  if(!recEvents.length)return;   // [NO-MUSIC] no fake audio
  try{
    const blob=await window.SEAudio.renderWav(recEvents);
    const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;
    a.download=`sound-explorers-${state.inst||'tabla'}-${state.mood}.wav`;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(u),60000);
    toast('Saved your music as a .WAV audio file!');
  }catch(e){console.warn('WAV export failed',e);toast('Sorry – the audio file could not be made ('+(e.message||e.name)+').');}
}

function finish(){
  if(state.screen!==5||$('#done').classList.contains('open'))return;
  stopBacking();setLight('ok');stopReplay();
  const count=recEvents.length,made=count>0;   // [NO-MUSIC] only notes the child played – never a default count
  const show=(el,on)=>{if(el)el.style.display=on?'':'none';};
  show($('#done .playback-box'),made);show($('#bReplay'),made);show($('#done [data-act="share"]'),made);
  $('#pbTitle').textContent='Your Recorded Performance';$('#pbTime').textContent='0.0s';$('#pbFill').style.width='0%';
  if(made){
    $('#doneP').textContent=`You played ${count} note${count===1?'':'s'} on the ${INST[state.inst||'tabla'].name} in a ${MOODS[state.mood].name.toLowerCase()} mood. Listen to your recording below!`;
  }else{
    $('#doneP').textContent="You didn't create any music this time. That's okay, Explorer! Try making your own music next time!";
  }
  $('#done').classList.add('open');
  lockUntil=performance.now()+350;
  startDoneCountdown();
  if(made){cheer();say(`Wonderful! Listen to the music you just made!`,{bubble:false,onend:()=>{if($('#done').classList.contains('open')&&recEvents.length)playRecording();}});}
  else say("You didn't create any music this time. That's okay, Explorer! Try making your own music next time!",{bubble:false});
}
function closeDone(){stopReplay();stopDoneCountdown();$('#done').classList.remove('open');}

/* ---------- actions ---------- */
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el||el.classList.contains('off'))return;lastActive=performance.now();if(e.isTrusted&&typeof hov!=='undefined'){if(hov)needLeave=hov;noDwellUntil=performance.now()+1200;}   /* [FIX] a real click never also triggers point-and-hold */act(el.dataset.act,el);});
const NAV_ACTS={inst:1,back:1,next:1,mood:1,'mood-change':1,finish:1,more:1,another:1};
function act(a,el){
  // [FLOW] screen-changing actions pass through one shared lock (double clicks / dwell + voice / gesture)
  if(NAV_ACTS[a]&&!navGate())return;
  if(a==='L'&&/^(next|back|create)$/.test(el.dataset.x||'')&&!navGate())return;
  switch(a){
  case 'boot-cam':boot(true);break;
  case 'boot-mouse':boot(false);break;
  case 'wave':if(state.screen===1&&booted){if(navGate())onWave();}else if(booted)goNext('tap');break;
  case 'nav-next':if(booted){navFeedback('👍 Next');goNext('tap');}break;   // [NAV] tapped 👍
  case 'story-again':if(state.screen===3)renderStep();break;
  case 'share-retry':startShareSave();break;
  case 'volume':initAudio();setVolume((volIdx+1)%3);say(['Quiet.','Medium.','Loud!'][volIdx],{bubble:false});break;
  case 'fullscreen':toggleFullscreen();break;
  case 'mic':toggleVoice();break;
  case 'nav-back':if(booted){navFeedback('👎 Back');goBack();}break;        // [NAV] tapped 👎
  case 'inst':if(state.screen===2)pick(el.dataset.k);break;
  case 'back':back();break;
  case 'next':next();break;
  case 'ans':answer(+el.dataset.i,el);break;
  case 'mood':pickMood(el.dataset.m);break;
  case 'rerec':clearRecording();$('#hist').innerHTML='';$('#noteNow').textContent='Recording cleared – play!';toast('Recording reset! Start playing.');break;
  case 'mood-change':if(state.screen===5)goto(4);break;
  case 'finish':finish();break;
  case 'replay':playRecording();break;
  case 'share':openShare();break;
  case 'close-share':closeShare();lockUntil=performance.now()+300;break;
  case 'dl-wav':downloadWav();break;
  case 'more':closeDone();setLight('idle');studioArmUntil=performance.now()+1200;startBacking();say('Keep playing!');break;
  case 'another':newInstrument();break;   // [FLOW] New Instrument = fresh instrument journey
  case 'L':learnAct(el);break;
}}

/* ---------- input: cursor & dwell hit-testing ---------- */
const cur={x:-100,y:-100,tx:-100,ty:-100,src:null,seen:0};
let hov=null,hovT=0,needLeave=null;
function setCursor(x,y,src){cur.tx=x;cur.ty=y;cur.src=src;cur.seen=performance.now();lastActive=cur.seen;}
/* [FIX] point-and-hold (dwell) is for the camera hand cursor and a real mouse only. Touchscreens also send mouse
   events: without this, the button that appears under a finger after a tap was auto-selected 0.9 s later. */
let lastTouchT=0,lastTx=-1,lastTy=-1;
['pointerdown','pointermove'].forEach(t=>addEventListener(t,e=>{if(e.pointerType==='touch'||e.pointerType==='pen'){lastTouchT=performance.now();if(cur.src==='mouse')cur.seen=0;}},true));
addEventListener('mousemove',e=>{if(performance.now()-lastTouchT<1500)return;if(performance.now()-lastHand>700){if(cur.seen===0||cur.src!=='mouse'){cur.x=e.clientX;cur.y=e.clientY;}setCursor(e.clientX,e.clientY,'mouse');}});
addEventListener('touchstart',()=>{lastActive=lastTouchT=performance.now();},{passive:true});

function getActiveScope(){
  if($('#shareModal').classList.contains('open'))return $('#shareModal');
  if($('#done').classList.contains('open'))return $('#done');
  if($('#boot').classList.contains('open'))return $('#boot');
  return $('.screen.active');
}

function frame(now){
  const vis=now-cur.seen<1600;
  cur.x+=(cur.tx-cur.x)*.42;cur.y+=(cur.ty-cur.y)*.42;
  curEl.style.transform=`translate(${cur.x}px,${cur.y}px)`;
  curEl.style.opacity=vis&&cur.src==='hand'?1:(vis?.85:0);
  let hit=null;
  if(vis){
    const scope=getActiveScope();
    // sticky target: a wobbling hand near the edge of the button it is holding does not restart the dwell
    if(hov&&cur.src==='hand'&&hov.isConnected&&!hov.classList.contains('off')&&scope&&scope.contains(hov)){const r=hov.getBoundingClientRect(),m=28;if(r.width&&cur.x>=r.left-m&&cur.x<=r.right+m&&cur.y>=r.top-m&&cur.y<=r.bottom+m)hit=hov;}
    if(scope&&!hit)for(const el of $$('.g',scope)){
      if(el.classList.contains('off'))continue;
      const r=el.getBoundingClientRect();
      if(r.width&&cur.x>=r.left&&cur.x<=r.right&&cur.y>=r.top&&cur.y<=r.bottom){hit=el;break;}
    }
  }
  if(hit&&now<noDwellUntil)needLeave=hit;   // [NAV] just after a hand signal: move off and back on to choose
  const moved=Math.abs(cur.tx-lastTx)>1||Math.abs(cur.ty-lastTy)>1;lastTx=cur.tx;lastTy=cur.ty;
  if(hit&&hit!==hov&&cur.src==='mouse'&&!moved)needLeave=hit;   // [FIX] a button that appeared under a still mouse is not chosen
  if(hit!==hov){hov&&hov.classList.remove('hover');hov=hit;hovT=now;if(hov&&hov!==needLeave)hov.classList.add('hover');}
  if(!hit)needLeave=null;
  let p=0;
  if(now<lockUntil)hovT=now;
  if(hov&&hov!==needLeave&&now>=lockUntil){
    p=(now-hovT)/(state.screen===5&&cur.src==='hand'?DWELL*1.8:DWELL);
    if(p>=1){const el=hov;needLeave=el;lockUntil=now+600;el.classList.remove('hover');p=0;el.click();}
  }
  ringEl.style.strokeDashoffset=String(163.4*(1-clamp(p,0,1)));
  if(booted&&state.screen===5&&vis&&cur.src==='hand'&&!$('.overlay.open')&&!pDown)handPlay();
  if(booted){
    if(camMode){
      if(now-lastHand<600)setStatus('hand');
      else if(attn.state==='attending')setStatus('ready');
      else if(attn.state==='none')setStatus('waiting');
      else if(attn.state==='unavailable')setStatus('notrack');
      else setStatus('search');
    }else{
      setStatus('mouse');
    }
    playEl.classList.toggle('lost',camMode&&state.screen===5&&now-lastHand>2600&&!$('.overlay.open'));
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ---------- hand gestures + facial attention ---------- */
const trk=[];let gestLock=0,lastHandLm=null,thumbSince=0,lastTrkT=0,thumbDir=0,thumbSeen=0,thumbRelease=false;
/* [NAV] 👎 thumbs-down = back – the mirror image of the thumbs-up test below (fist, thumb pointing down) */
function isThumbsDown(lm){
  const d=(a,b)=>Math.hypot(lm[a].x-lm[b].x,lm[a].y-lm[b].y);
  const hs=d(0,9)||.1;
  const curled=[[8,6],[12,10],[16,14],[20,18]].every(([tip,pip])=>d(tip,0)<d(pip,0)*1.08);
  const down=lm[4].y>lm[3].y&&lm[3].y>lm[2].y&&lm[4].y>lm[5].y+.45*hs&&lm[4].y>lm[8].y+.3*hs;
  return curled&&down;
}
function isThumbsUp(lm){
  const d=(a,b)=>Math.hypot(lm[a].x-lm[b].x,lm[a].y-lm[b].y);
  const hs=d(0,9)||.1;
  const curled=[[8,6],[12,10],[16,14],[20,18]].every(([tip,pip])=>d(tip,0)<d(pip,0)*1.08);
  const up=lm[4].y<lm[3].y&&lm[3].y<lm[2].y&&lm[4].y<lm[5].y-.45*hs&&lm[4].y<lm[8].y-.3*hs;
  return curled&&up;
}
function reversals(pts,th){
  let rev=0,dir=0,anchor=pts[0].x;
  for(const p of pts){const dx=p.x-anchor;
    if(dx>th&&dir!==1){if(dir===-1)rev++;dir=1;anchor=p.x;}
    else if(dx<-th&&dir!==-1){if(dir===1)rev++;dir=-1;anchor=p.x;}
    else if((dir===1&&p.x>anchor)||(dir===-1&&p.x<anchor))anchor=p.x;}
  return rev;
}
function detect(t){
  if(t<gestLock||!booted||$('#boot').classList.contains('open'))return;
  if($('.overlay.open'))return;
  if(state.screen===1){
    const pts=trk.filter(p=>t-p.t<1300);
    if(pts.length>7&&reversals(pts,.032)>=2){gestLock=t+1400;trk.length=0;if(navGate())onWave();return;}
  }
  // [NAV] next / back use the 👍 / 👎 hand signals (see onHands) – sideways hand movements do not change the screen
}
let noDwellUntil=0;   // after a hand signal, where the hand rests is not a "point and hold"
// camera area (0–1, mirrored) that maps onto the screen; chosen so the fingertip never has to reach the image edge
const HANDMAP={x0:.12,xw:.76,y0:.08,yh:.64, sx0:.2,sxw:.6,sy0:.12,syh:.56};
function onHands(res){
  handsAlive=performance.now();handsResults++;
  const lm=res.multiHandLandmarks&&res.multiHandLandmarks[0];
  lastHandLm=lm||null;
  if(!lm)return;
  const now=performance.now();lastHand=now;
  markAttentive();
  const tip=lm[8],palm=lm[9],mx=1-(tip.x*.7+palm.x*.3),my=(tip.y*.7+palm.y*.3);
  if(state.screen===5&&!$('.overlay.open')){
    // music studio: left→right across the camera = the 5 note lanes, top→bottom = playbar buttons, high, middle, low
    // measured from the real layout, so it stays right at any kiosk screen size
    const pr=playEl.getBoundingClientRect(),br=$('#s5 .playbar').getBoundingClientRect(),top=br.width?br.top+br.height*.25:pr.top;
    setCursor(pr.left+clamp((mx-HANDMAP.sx0)/HANDMAP.sxw,0,1)*pr.width, top+clamp((my-HANDMAP.sy0)/HANDMAP.syh,0,1)*(pr.bottom-top),'hand');
  }else{
    const nx=clamp((mx-HANDMAP.x0)/HANDMAP.xw,0,1),ny=clamp((my-HANDMAP.y0)/HANDMAP.yh,0,1);
    setCursor(nx*innerWidth,ny*innerHeight,'hand');
  }
  // pinch (thumb tip meets index tip) = strike the current note again
  {const hs=Math.hypot(lm[0].x-lm[9].x,lm[0].y-lm[9].y)||.1,pd=Math.hypot(lm[4].x-lm[8].x,lm[4].y-lm[8].y)/hs;
   if(!pinchOn&&pd<.28){pinchOn=true;if(state.screen===5)handStrike=true;}else if(pinchOn&&pd>.45)pinchOn=false;}
  if(now-lastTrkT>350)trk.length=0;lastTrkT=now;                        // [GESTURE] hand re-appeared: start a fresh track
  {const px=1-(palm.x+lm[0].x)/2,py=(palm.y+lm[0].y)/2;               // palm centre (steadier than one landmark)
   const pv=trk[trk.length-1];if(pv&&now-pv.t<100&&Math.hypot(px-pv.x,py-pv.y)>.3)trk.length=0;   // tracking glitch
   trk.push({t:now,x:px,y:py});}
  while(trk.length&&now-trk[0].t>1500)trk.shift();
  // [NAV] hand signals, on every screen: 👍 held ~0.6 s = next, 👎 held ~0.6 s = back (1.3 s on the music screen,
  // where the hand is also playing). A one-frame tracking flicker does not restart the hold, and the child has to lower
  // the hand (or change the signal) before the same signal can act again – holding a thumb up never skips two screens.
  {const sig=isThumbsUp(lm)?1:isThumbsDown(lm)?-1:0;
   if(sig){
     if(sig!==thumbDir||now-thumbSeen>300){thumbDir=sig;thumbSince=now;thumbRelease=false;}   // new signal (or hand was lowered)
     thumbSeen=now;
     if(!thumbRelease&&now-thumbSince>(state.screen===5?1300:600)&&now>gestLock&&booted&&!$('#boot').classList.contains('open')){
       gestLock=now+1200;thumbRelease=true;trk.length=0;noDwellUntil=now+1500;
       if(sig>0){navFeedback('👍 Thumbs-up → next');goNext('gesture');}else{navFeedback('👎 Thumbs-down → back');goBack();}
       return;
     }
   }else if(now-thumbSeen>300){thumbSince=0;thumbDir=0;thumbRelease=false;}}
  detect(now);
}

const CONN=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
const pip=$('#pip'),pctx=pip.getContext('2d');
function renderPip(){
  pctx.clearRect(0,0,pip.width,pip.height);
  if(faceBox){
    pctx.strokeStyle=isLooking?'#6fd49a':'#ff8a7a';
    pctx.lineWidth=2.5;
    pctx.strokeRect(faceBox.x*pip.width,faceBox.y*pip.height,faceBox.w*pip.width,faceBox.h*pip.height);
  }
  const lm=lastHandLm;
  if(!lm)return;
  pctx.strokeStyle='#d8b45c';pctx.lineWidth=2;
  CONN.forEach(([a,b])=>{pctx.beginPath();pctx.moveTo(lm[a].x*pip.width,lm[a].y*pip.height);pctx.lineTo(lm[b].x*pip.width,lm[b].y*pip.height);pctx.stroke();});
  pctx.fillStyle='#fff';lm.forEach(p=>{pctx.beginPath();pctx.arc(p.x*pip.width,p.y*pip.height,3,0,7);pctx.fill();});
}


/* ---------- camera + MediaPipe ---------- */
// Camera start-up is done in separate steps so one failure no longer switches the whole kiosk to mouse mode:
// 1) open the webcam (with a relaxed retry), 2) start facial-attention + preview, 3) load hand tracking
// (two CDNs). Each failure now shows the real reason and offers a retry.
const HANDS_CDNS=['https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/','https://unpkg.com/@mediapipe/hands@0.4.1675469240/'];
let HANDS_URL=HANDS_CDNS[0];
function loadScript(src){
  if(window.Hands)return Promise.resolve();
  return new Promise((res,rej)=>{
    const s=document.createElement('script');s.src=src;s.crossOrigin='anonymous';
    const t=setTimeout(()=>{s.remove();rej(new Error('script load timeout'));},15000);
    s.onload=()=>{clearTimeout(t);res();};s.onerror=()=>{clearTimeout(t);s.remove();rej(new Error('script load failed'));};
    document.head.appendChild(s);
  });
}
async function loadHandsLib(){
  for(const base of HANDS_CDNS){
    try{await loadScript(base+'hands.js');if(window.Hands){HANDS_URL=base;return true;}}catch(e){console.warn('Hands load failed from',base,e);}
  }
  return false;
}
addEventListener('error',e=>{if(e.message&&e.message.includes('File exists'))e.preventDefault();});

async function openCameraStream(){
  if(!window.isSecureContext&&location.protocol!=='file:'){const e=new Error('insecure');e.name='InsecureContext';throw e;}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){const e=new Error('no mediaDevices');e.name='NoMediaDevices';throw e;}
  try{
    try{
      // one combined "use camera and microphone" prompt – the microphone is needed for the voice commands
      const s=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},facingMode:'user'},audio:true});
      micStream=s;voice2.micOk=true;return s;
    }catch(e){ if(e.name==='NotAllowedError'||e.name==='NotFoundError'||e.name==='NotReadableError'){ voice2.micErr=e.name; } else throw e; }
    return await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},facingMode:'user'},audio:false});
  }catch(e){
    // some webcams reject the size/facing hints, or are briefly busy – retry with the plainest request
    if(['OverconstrainedError','ConstraintNotSatisfiedError','NotReadableError','AbortError','TypeError'].includes(e.name)){
      await new Promise(r=>setTimeout(r,400));
      return await navigator.mediaDevices.getUserMedia({video:true,audio:false});
    }
    throw e;
  }
}
function cameraErrorText(e){
  switch(e&&e.name){
    case 'NotAllowedError':case 'PermissionDeniedError':case 'SecurityError':
      return 'Camera permission is blocked for this page. Click the camera icon in the address bar (Chrome) or Safari ▸ Settings for This Website ▸ Camera ▸ Allow, then press START WITH CAMERA again. On a Mac also check System Settings ▸ Privacy & Security ▸ Camera.';
    case 'NotFoundError':case 'DevicesNotFoundError':case 'OverconstrainedError':
      return 'No camera was found. Connect or enable a webcam, then press START WITH CAMERA again.';
    case 'NotReadableError':case 'TrackStartError':case 'AbortError':
      return 'The camera is being used by another app (Zoom, Teams, FaceTime, another browser tab). Close it, then press START WITH CAMERA again.';
    case 'NoMediaDevices':case 'InsecureContext':case 'NotSupportedError':
      return 'This window cannot use the camera. Open the HTML file directly in Chrome or Safari (double-click it, not inside a preview window), or serve it from https:// or localhost.';
    default:
      return 'The camera could not start ('+((e&&(e.name||e.message))||'unknown error')+'). Press START WITH CAMERA to try again.';
  }
}
function showCameraProblem(msg){
  let p=document.getElementById('bootMsg');
  if(!p){p=document.createElement('p');p.id='bootMsg';p.style.cssText='font-size:18px;color:#ffd6a0;max-width:760px;line-height:1.45;padding:14px 18px;border:1px solid rgba(216,180,92,.6);border-radius:16px;background:rgba(216,180,92,.12)';
    const row=document.querySelector('#boot .row');row.parentNode.insertBefore(p,row);}
  p.textContent='📷 '+msg;
  $('#boot').classList.add('open');
}
let handTask=null,handDelegate='GPU',handErrs=0,handsResults=0,lastHandRun=0,lastVT=-1;
async function createHandTask(){
  const {vision,files}=await getVision();
  const handModel=await modelPath('hand_landmarker.task',HAND_MODEL);
  const o=d=>({baseOptions:{modelAssetPath:handModel,delegate:d},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.5,minHandPresenceConfidence:.5,minTrackingConfidence:.45});
  let t;
  try{t=await hideModule(()=>vision.HandLandmarker.createFromOptions(files,o(handDelegate)));}
  catch(e){if(handDelegate==='CPU')throw e;console.warn('Hand Landmarker GPU failed – using CPU',e);handDelegate='CPU';t=await hideModule(()=>vision.HandLandmarker.createFromOptions(files,o('CPU')));}
  handTask=t;handErrs=0;handsInitAt=handsAlive=performance.now();
  console.info('Hand tracking ready (MediaPipe Hand Landmarker, '+handDelegate+')');
  return t;
}
let camLoopStarted=false,micStream=null,camStream=null,handsAlive=0,handsInitAt=0,handsRestarts=0,handsRestarting=false,camRecovering=false;
// (re)create the MediaPipe Hands instance – used at start and by the watchdog if results ever stop arriving
async function initHands(){
  if(!window.Hands)return null;
  const h=new window.Hands({locateFile:f=>HANDS_URL+f});
  h.setOptions({maxNumHands:1,modelComplexity:0,minDetectionConfidence:.5,minTrackingConfidence:.45});
  h.onResults(onHands);
  if(h.initialize)await h.initialize();
  window.__mpHands=h;handsInitAt=performance.now();handsAlive=handsInitAt;
  return h;
}
async function restartHands(reason){
  if(handsRestarting)return;
  if(handTask){   // Hand Landmarker: rebuild it (after repeated GPU errors, on the CPU)
    handsRestarting=true;handsRestarts++;console.warn('Hand tracking stalled ('+reason+') – restarting it (#'+handsRestarts+')');
    const old=handTask;handTask=null;try{old.close();}catch(e){}
    if(handErrs>=5)handDelegate='CPU';
    try{await createHandTask();}catch(e){console.warn('Hand tracking restart failed',e);}
    handsRestarting=false;return;
  }
  if(!window.Hands)return;handsRestarting=true;handsRestarts++;
  console.warn('Hand tracking stalled ('+reason+') – restarting it (#'+handsRestarts+')');
  const old=window.__mpHands;window.__mpHands=null;
  try{old&&old.close&&await old.close();}catch(e){}
  try{await initHands();}catch(e){console.warn('Hand tracking restart failed',e);}
  handsRestarting=false;
}
// if the webcam track ends (unplugged, taken by another app, OS sleep) reopen it once – never two streams
async function recoverCamera(){
  if(camRecovering)return;camRecovering=true;
  try{
    if(camStream)camStream.getVideoTracks().forEach(t=>t.stop());   // video only – the microphone keeps running for voice commands
    const s=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},facingMode:'user'},audio:false});
    attachCamera(s);toast('Camera reconnected.');
  }catch(e){console.warn('Camera could not be reconnected',e);camMode=false;toast('Camera disconnected – '+cameraErrorText(e));}
  camRecovering=false;
}
function attachCamera(stream){
  const video=$('#video');
  if(camStream&&camStream!==stream)camStream.getVideoTracks().forEach(t=>{if(!stream.getVideoTracks().includes(t))t.stop();});
  camStream=stream;
  video.srcObject=new MediaStream(stream.getVideoTracks());
  stream.getVideoTracks().forEach(t=>{t.onended=()=>{if(camMode)recoverCamera();};});
  video.play().catch(()=>{});
}
async function startCamera(){
  // already running (e.g. START WITH CAMERA pressed again): keep the existing stream – no duplicates
  if(camMode&&camStream&&camStream.getVideoTracks().some(t=>t.readyState==='live')){$('#cam').classList.add('on');return true;}
  let stream;
  try{
    toast('Starting camera & attention tracking…');
    stream=await openCameraStream();
  }catch(e){
    console.warn('Camera error',e);camMode=false;
    const msg=cameraErrorText(e);
    toast('Camera unavailable – '+msg);
    showCameraProblem(msg);
    return false;
  }
  const video=$('#video');video.muted=true;video.setAttribute('playsinline','');
  attachCamera(stream);
  try{await video.play();}catch(e){console.warn('video.play',e);}
  $('#cam').classList.add('on');camMode=true;
  const bm=document.getElementById('bootMsg');if(bm)bm.remove();
  // hand tracking (needs internet for the MediaPipe library the first time)
  let hands=null;
  try{hands=handTask||await createHandTask();}catch(e){console.warn('Hand Landmarker unavailable – trying the older hand-tracking library',e);}
  if(!hands&&await loadHandsLib()){
    try{hands=window.__mpHands||await initHands();}catch(e){console.warn('Hands init failed',e);hands=null;}
  }
  if(hands)$('#toast').style.display='none';
  if(!hands)toast('Camera is on and checking attention, but hand tracking could not load (needs an internet connection). You can still tap or click to choose.');
  // attention tracking is loaded only after hand tracking has finished initialising: the two MediaPipe
  // WebAssembly runtimes clash if they start at the same moment (tested), so they are loaded one after the other
  loadFaceLandmarker();
  if(camLoopStarted)return true;camLoopStarted=true;
  let busy=false,busySince=0,frameCount=0;
  (function loop(){
    const now=performance.now();
    if(busy&&now-busySince>2200)busy=false;
    runAttention(video,now);   // attention runs on its own timing, independent of hand tracking
    if(video.paused&&video.srcObject)video.play().catch(()=>{});
    if(handTask){
      // one hand estimate per new camera frame (max ~30/s) – synchronous, on every screen
      if(video.readyState>=2&&!handsRestarting&&now-lastHandRun>=30&&video.currentTime!==lastVT){
        lastHandRun=now;lastVT=video.currentTime;frameCount++;renderPip();
        let r=null;
        try{r=handTask.detectForVideo(video,now);handErrs=0;}
        catch(e){handErrs++;if(handErrs<4)console.warn('hand frame skipped',e);if(handErrs===5&&handsRestarts<5)restartHands('repeated errors');}
        if(r)onHands({multiHandLandmarks:r.landmarks||[]});
      }
    }else if(video.readyState>=2&&!busy){
      busy=true;busySince=now;frameCount++;
      renderPip();
      const hp=window.__mpHands;
      if(hp)hp.send({image:video}).catch(e=>{if(handsRestarts<3&&!handsRestarting)console.warn('hands.send failed',e);}).finally(()=>{busy=false;});else busy=false;
    }
    // watchdog: hand tracking must keep delivering results on every screen (incl. the music studio)
    if((handTask||window.__mpHands)&&camMode&&!handsRestarting&&video.readyState>=2&&now-handsInitAt>8000&&now-handsAlive>5000&&handsRestarts<5)restartHands('no results for 5 s');
    requestAnimationFrame(loop);
  })();
  return true;
}
async function boot(useCam){
  $('#boot').classList.remove('open');initAudio();
  if(useCam&&!(await startCamera())){return;} // stay on the start screen with the reason + retry
  if(!useCam){const bm=document.getElementById('bootMsg');if(bm)bm.remove();}
  const first=!booted;booted=true;
  if(!voice2.micOk)await requestMic();   // mouse/touch mode, or camera granted without a mic
  startVoice();
  lastActive=performance.now();lastLooked=lastActive;
  if(first||state.screen!==1)goto(1);
}

/* ---------- move on by hand gesture or voice ---------- */
function navFeedback(msg){const el=$('#navHint');if(!el)return;$('#navHintT').innerHTML=msg;el.classList.add('on','heard');clearTimeout(navFeedback.t);navFeedback.t=setTimeout(()=>{el.classList.remove('heard');updateNavHint();},1800);}
function hoveredKey(attr){return hov&&hov.dataset&&hov.dataset[attr]?hov.dataset[attr]:null;}
function goNext(src){
  lastActive=performance.now();
  if(!navGate())return;   // [FLOW] one transition per gesture / voice command / tap
  if($('#shareModal').classList.contains('open')){closeShare();lockUntil=performance.now()+300;return;}
  if($('#done').classList.contains('open')){newInstrument();return;}
  switch(state.screen){
    case 1:onWave();break;
    case 2:{const k=hoveredKey('k')||(FIXED&&INST[FIXED]?FIXED:null)||state.inst;
      if(k)pick(k);else say(camMode?"Which one is in front of you? Point at a card and hold still.":"Which one is in front of you? Tap its picture.");break;}
    case 3:next();break;
    case 4:{const m=hoveredKey('m')||state.mood;if(m)pickMood(m);else say(camMode?"Which mood? Point at one and hold still.":"Which mood? Tap a colour.");break;}
    case 5:finish();break;
    case 6:learnNext();break;
  }
}
function goBack(){
  lastActive=performance.now();
  if(!navGate())return;   // [FLOW] one transition per gesture / voice command / tap
  if($('#shareModal').classList.contains('open')){closeShare();return;}
  if($('#done').classList.contains('open')){closeDone();setLight('idle');studioArmUntil=performance.now()+1200;startBacking();return;}
  switch(state.screen){case 2:goto(1);break;case 3:back();break;case 4:state.lpResume=L.pages.length-1;goto(6);break;case 5:goto(4);break;case 6:learnBack();break;}
}
function updateNavHint(){
  const el=$('#navHint');if(!el||el.classList.contains('heard'))return;
  if(!booted){el.classList.remove('on');return;}
  const v=voice2.on, g=camMode;
  let t='';
  switch(state.screen){
    case 1:t=g?'Wave 👋 to start':'';break;
    case 2:t=g?'Point at an instrument &amp; hold':'';break;
    case 3:{const S=state.steps[state.idx];
      if(S&&S.k==='quiz'&&!state.solved)t='Point at your answer';
      else{
        t=(g?'👍 next · 👎 back':'');
        if(v)t=(t?t+' · ':'')+'say <b>“next”</b> or <b>“back”</b>';
        else t=(voice2.msg||'🎤 Voice is off – <b>tap here</b> to turn it on')+(t?' · '+t:'');
      }
      break;}
    case 4:t=g?'Point at a mood &amp; hold':'';break;
    case 5:t=g?'👍 when finished':'';break;
    case 6:{const P=L.pages[L.p];
      if(P&&P.gate&&!L.done[P.id])t='Point at your answer &amp; hold';
      else{t=(g?'👍 next · 👎 back':'');if(v)t=(t?t+' · ':'')+'say <b>“next”</b> or <b>“back”</b>';else t=(voice2.msg||'🎤 Voice is off – <b>tap here</b> to turn it on')+(t?' · '+t:'');}
      break;}
  }
  if(!t){el.classList.remove('on');return;}
  $('#navHintT').innerHTML=t;el.classList.add('on');el.classList.toggle('off',(state.screen===3||state.screen===6)&&!v);
}
setInterval(updateNavHint,700);

// Voice commands (Web Speech API: Chrome and Safari). Runs alongside the camera; nothing is recorded or stored.
const voice2={rec:null,on:false,want:false,msg:'',lock:0,blocked:false,lang:'en-IN',fails:0,micOk:false,micErr:''};
// Speech recognition must be started directly from a tap/click (Safari requires it), so it is started
// on the start-screen buttons and retried on the next tap if the browser refused it.
function voiceErrorText(err){
  const safari=/^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);
  if(err==='not-allowed')return safari
    ?'🎤 Microphone is blocked – Safari ▸ Settings for This Website ▸ Microphone ▸ Allow, then <b>tap here</b>'
    :'🎤 Microphone is blocked – click the 🎤 icon in the address bar ▸ Allow, then <b>tap here</b>';
  if(err==='service-not-allowed')return safari
    ?'🎤 Voice is off on this Mac – turn on System Settings ▸ Keyboard ▸ Dictation, then <b>tap here</b>'
    :'🎤 Voice service is not allowed here – open the file directly in Chrome or Safari, then <b>tap here</b>';
  if(err==='audio-capture')return '🎤 No microphone found – connect one, then <b>tap here</b>';
  if(err==='network')return '🎤 Voice needs an internet connection – <b>tap here</b> to retry';
  return '🎤 Voice stopped – <b>tap here</b> to turn it on';
}
async function requestMic(){
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return false;
  try{const s=await navigator.mediaDevices.getUserMedia({audio:true});micStream=micStream||s;voice2.micOk=true;voice2.micErr='';return true;}
  catch(e){voice2.micErr=e.name;voice2.blocked=true;voice2.msg=voiceErrorText(e.name==='NotFoundError'?'audio-capture':'not-allowed');updateNavHint();return false;}
}
function startVoice(){
  if(voice2.userOff)return;
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){voice2.msg='🎤 voice commands need Chrome or Safari';voice2.blocked=true;updateNavHint();return;}
  voice2.want=true;voice2.blocked=false;voice2.msg='';voice2.tried=performance.now();
  if(voice2.rec){if(!voice2.on){try{voice2.rec.start();}catch(e){}}return;}
  const r=new SR();voice2.rec=r;
  r.lang=voice2.lang;r.continuous=true;r.interimResults=false;r.maxAlternatives=3;
  r.onstart=()=>{voice2.on=true;voice2.fails=0;voice2.msg='';updateNavHint();};
  r.onresult=(e)=>{
    for(let i=e.resultIndex;i<e.results.length;i++){
      if(!e.results[i].isFinal)continue;
      const alts=[...e.results[i]].map(a=>a.transcript.toLowerCase().trim()).filter(Boolean);
      for(const t of alts){if(handleVoice(t))break;}
    }
  };
  r.onerror=(e)=>{
    console.warn('voice error',e.error);
    if(e.error==='no-speech'||e.error==='aborted')return;          // normal pauses – keep listening
    if(e.error==='language-not-supported'&&voice2.lang!=='en-US'){voice2.lang='en-US';r.lang='en-US';return;}
    if(['not-allowed','service-not-allowed','audio-capture'].includes(e.error)){voice2.want=false;voice2.blocked=true;}
    voice2.on=false;voice2.msg=voiceErrorText(e.error);updateNavHint();
  };
  r.onend=()=>{
    voice2.on=false;updateNavHint();
    if(voice2.want&&!voice2.blocked){
      voice2.fails++;
      if(voice2.fails>6){voice2.want=false;voice2.msg=voiceErrorText('stopped');updateNavHint();return;}
      setTimeout(()=>{try{r.start();}catch(e){}},voice2.fails>2?1500:300);
    }
  };
  try{r.start();}catch(e){voice2.msg=voiceErrorText('stopped');updateNavHint();}
}
// any tap re-enables voice if the browser refused it earlier (a tap counts as permission to try again)
document.addEventListener('pointerdown',()=>{if(booted&&!voice2.on&&!voice2.userOff&&(voice2.blocked||!voice2.want||performance.now()-(voice2.tried||0)>3000)){if(!voice2.micOk)requestMic().then(ok=>{if(ok)startVoice();});else startVoice();}},true);
function isOwnVoice(t){
  // ignore what the guide itself is saying (the microphone hears the speakers)
  const said=window.__guideSaid||'';const recent=performance.now()-(window.__guideSaidAt||0)<20000;
  const speaking=('speechSynthesis' in window)&&speechSynthesis.speaking;
  if(!said||!(speaking||recent))return false;
  const words=t.split(/\s+/).filter(w=>w.length>2);
  return words.length>2&&words.filter(w=>said.includes(w)).length/words.length>.7;
}
function handleVoice(raw){
  // Voice commands: next · back · repeat · start · stop (every screen). Touch and gestures always keep working.
  const now=performance.now();if(now<voice2.lock||!booted||$('#boot').classList.contains('open'))return false;
  const t=' '+raw.replace(/[^a-z' ]/g,' ').replace(/\s+/g,' ').trim()+' ';
  if(isOwnVoice(t.trim()))return false;
  const has=(...ws)=>ws.some(w=>t.includes(' '+w+' '));
  const hit=(label,fn)=>{voice2.lock=now+1200;lastActive=now;navFeedback('🎤 “'+raw+'” ✓');fn();return true;};
  const STOP=['stop','stop it','stop music','stop the music','stop sound','be quiet','quiet','pause'];
  const REPEAT=['repeat','again','say again','say it again','play again','one more time','repeat that'];
  const START=['start','begin','let s go','lets go',"let's go",'start music'];
  const NEXT=['next','next page','go next','go to next page','go to the next page','move to the next page','move to next page','move next','continue','move on','forward','neckst','necks'];
  const BACK=['back','go back','previous','previous page','go to previous page','go to the previous page','move back'];
  if(has(...STOP))return hit('stop',stopAllSound);
  if(has(...REPEAT))return hit('repeat',repeatCurrent);
  if(has(...BACK))return hit('back',goBack);
  if(has(...START)&&!has(...NEXT))return hit('start',voiceStart);
  if(has(...NEXT)){
    const S=state.steps[state.idx];
    if(state.screen===3&&S&&S.k==='quiz'&&!state.solved){navFeedback('🎤 Pick an answer first!');$('#fb').textContent='Pick an answer first!';return true;}
    return hit('next',goNext);
  }
  return false;
}
/* [VOICE] "stop": silence Kabir, demonstrations, the backing beat and any replay */
function stopAllSound(){
  speakTok++;try{speechSynthesis.cancel();}catch(e){}talk(false);clearNudge();
  if(typeof hush==='function'){LT++;stopDemo();}
  stopReplay();stopBacking();
  const c=$('#Lcap');c&&c.classList.remove('talk');
  toast('Sound stopped. Say “start” or “repeat” to hear it again.');
}
/* [VOICE] "repeat" / HEAR AGAIN: replay what belongs to the current screen */
function repeatCurrent(){
  if($('#shareModal').classList.contains('open')){say($('#shareTitle').textContent+'. '+$('#shareText').textContent,{bubble:false});return;}
  if($('#done').classList.contains('open')){if(recEvents.length)playRecording();else say($('#doneP').textContent,{bubble:false});return;}
  switch(state.screen){
    case 1:enter1();break;
    case 2:enter2();break;
    case 3:renderStep();break;
    case 4:enter4();break;
    case 5:if(!back_)startBacking();say(camMode?'Move your hand across the lanes to play. Up high for high notes, down low for low notes.':'Tap the lanes to play. Top for high notes, bottom for low notes.',{bubble:true});break;
    case 6:learnRender();break;
  }
}
/* [VOICE] "start": begin the journey, restart the beat, or start creating music */
function voiceStart(){
  if($('#done').classList.contains('open')){if(recEvents.length)playRecording();return;}
  if(state.screen===1){if(navGate())onWave();return;}
  if(state.screen===5){if(!back_)startBacking();return;}
  if(state.screen===6&&L.pages[L.p]&&L.pages[L.p].final){if(navGate())createMusic();return;}
  repeatCurrent();
}
function stopVoice(){voice2.want=false;voice2.userOff=true;try{voice2.rec&&voice2.rec.stop();}catch(e){}voice2.on=false;updateMicPill();}
function toggleVoice(){
  if(voice2.on||voice2.want){stopVoice();toast('Voice commands are off. Tap 🎤 to turn them on again.');return;}
  voice2.userOff=false;
  if(!voice2.micOk)requestMic().then(ok=>{if(ok)startVoice();updateMicPill();});else startVoice();
}
function updateMicPill(){
  const p=$('#micPill');if(!p)return;
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  const st=!SR?'n/a':voice2.on?'on':voice2.blocked?'blocked':'off';
  p.className='kpill '+(st==='on'?'on':st==='blocked'?'blocked':'');
  p.querySelector('span').textContent=st==='on'?'🎤 LISTENING':st==='blocked'?'🎤 BLOCKED':st==='n/a'?'🎤 N/A':'🎤 OFF';
  p.title=st==='n/a'?'Voice commands are not supported in this browser (use Chrome, Edge or Safari). Touch always works.':st==='blocked'?'Microphone blocked – tap for help':'Tap to turn voice commands '+(st==='on'?'off':'on');
}
setInterval(updateMicPill,500);

/* ---------- [KIOSK] full screen (a web page may only enter full screen after a tap; kiosk browsers can start in full screen) ---------- */
function fsElement(){return document.fullscreenElement||document.webkitFullscreenElement||null;}
function toggleFullscreen(){
  const d=document.documentElement;
  try{
    if(fsElement()){(document.exitFullscreen||document.webkitExitFullscreen).call(document);return;}
    const req=d.requestFullscreen||d.webkitRequestFullscreen;
    if(!req){toast('Full screen is not available in this browser. Use the kiosk browser setting instead (see README).');return;}
    const r=req.call(d,{navigationUI:'hide'});
    if(r&&r.catch)r.catch(e=>toast('The browser did not allow full screen ('+(e.message||e.name)+'). Tap ⛶ again, or start the browser in kiosk mode.'));
  }catch(e){toast('Full screen is not available here. Start the browser in kiosk mode instead (see README).');}
}
function updateFsBtn(){const b=$('#fsBtn');if(b){b.title=fsElement()?'Exit full screen':'Full screen';b.style.borderColor=fsElement()?'var(--gold)':'';}setTimeout(fit,60);}
document.addEventListener('fullscreenchange',updateFsBtn);document.addEventListener('webkitfullscreenchange',updateFsBtn);

/* ---------- [OFFLINE] online / offline indicator ---------- */
function updateNet(){const p=$('#netPill');if(!p)return;const on=navigator.onLine;p.className='kpill '+(on?'on':'off');p.querySelector('span').textContent=on?'ONLINE':'OFFLINE';
  p.title=on?'Connected – phone sharing can work':'Offline – learning and music still work; phone sharing needs the internet';}
addEventListener('online',()=>{updateNet();});addEventListener('offline',()=>{updateNet();toast('Offline – the learning journey and music keep working. Phone sharing needs the internet.');});
updateNet();
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){
  addEventListener('load',()=>navigator.serviceWorker.register('service-worker.js').catch(e=>console.warn('Offline support could not start',e)));
}

/* ---------- [NAV] large 👍 NEXT / 👎 BACK touch buttons ---------- */
function updateNavButtons(){
  const nb=$('#navNext'),bb=$('#navBack');if(!nb||!bb)return;
  const ov=!booted||!!$('.overlay.open');
  let showN=!ov,showB=!ov&&state.screen!==1,ready=false,waitN=false;
  switch(state.screen){
    case 1:ready=true;break;
    case 2:waitN=!(FIXED&&INST[FIXED])&&!state.inst;break;
    case 3:{const S=state.steps[state.idx];ready=!!state.heard[state.idx];break;}
    case 4:waitN=!state.mood;break;
    case 5:ready=recEvents.length>0;break;
    case 6:{const P=L.pages[L.p];if(P){waitN=!!(P.gate&&!L.done[P.id]&&!(L.q&&L.q.solved));ready=P.final||(P.gate?!!L.done[P.id]:!!L.heard[P.id]);}break;}
  }
  nb.classList.toggle('show',showN);bb.classList.toggle('show',showB);
  nb.classList.toggle('ready',showN&&ready&&!waitN);nb.classList.toggle('wait',waitN);
  nb.querySelector('small').textContent=state.screen===5?"I'M DONE":state.screen===1?'START':'NEXT';
}
setInterval(updateNavButtons,250);

/* =====================================================================
   INTERACTIVE INSTRUMENT LEARNING JOURNEY  (screen 6)
   Story (screen 3)  →  Learning journey (screen 6)  →  Music creation (screen 5)
   Uses the existing say() voice, triggerVoice() instrument synths, dwell/hand
   cursor (.g elements), gestures (goNext/goBack) and attention system.
   ===================================================================== */
const LSTEP=['INTRO','LEARN','QUIZ','READY!'];   // [SIMPLE] no Level 1/2/3 or Challenge sections
const LVLNAME=['MEET THE INSTRUMENTS','LEARNING TOPICS','FINAL QUIZ','LEARNING COMPLETE'];
const SA=261.63;
const PITCH={high:{f:SA*2,n:'High',d:'tiny, fast waves',cy:10,lvl:100},medium:{f:SA,n:'Middle',d:'middle-sized waves',cy:5,lvl:62},low:{f:SA/2,n:'Low',d:'big, slow waves',cy:2.3,lvl:28}};
const RHY={slow:{gap:1.0,n:8,d:'calm, like walking'},medium:{gap:.55,n:8,d:'steady, like marching'},fast:{gap:.28,n:12,d:'quick, like running'}};
const FAMILY={
 tabla:{fam:'PERCUSSION',tech:'strike',what:'A pair of hand drums from India.',how:'When you strike the drum skin, it shakes – it vibrates – and that makes the sound.',play:'You tap it with your fingers and palms. No sticks needed!',uniq:'The black circle on top, the syahi, makes the drum ring and sing.',
   parts:[{n:'Bayan',d:'The big drum – deep, low sounds',x:72,y:150,s:'bayan'},{n:'Dayan',d:'The small drum – high, ringing sounds',x:200,y:150,s:'dayan'},{n:'Syahi',d:'The black circle that makes it sing',x:96,y:78,s:'syahi'},{n:'Drum skin',d:'The tight skin you strike and tap',x:150,y:62,s:'skin'}]},
 sitar:{fam:'STRING',tech:'pluck',what:'A long-necked string instrument from India.',how:'When you pluck a string, it vibrates, and the round gourd makes the sound bigger.',play:'You pluck the strings with a little wire pick and press them on the frets.',uniq:'Extra strings hum along all by themselves – that gives the shimmering sound.',
   parts:[{n:'Strings',d:'Pluck them to make the notes',rx:150,ry:106,s:'string'},{n:'Frets',d:'Curved bars that change the note',rx:186,ry:96,s:'frets'},{n:'Gourd',d:'The round body that makes it louder',rx:70,ry:106,s:'gourd'},{n:'Humming strings',d:'They ring along by themselves',rx:224,ry:92,s:'symp'}]},
 bansuri:{fam:'WIND',tech:'blow',what:'A bamboo flute from India.',how:'When you blow across a hole, the air inside the bamboo vibrates and makes the sound.',play:'You blow gently and cover the six finger holes to change the notes.',uniq:'Its sound is soft, airy and breathy – like wind in a forest.',
   parts:[{n:'Blowing hole',d:'Blow gently across this hole',rx:42,ry:99,s:'blow'},{n:'Finger holes',d:'Six holes – cover them to change notes',rx:148,ry:99,s:'holes'},{n:'Bamboo body',d:'The air vibrates inside it',rx:100,ry:86,s:'body'},{n:'Open end',d:'Where the sound comes out',rx:240,ry:99,s:'end'}]}
};
const TECH={strike:{ic:'👊',n:'Strike or tap',d:'Hit the skin – short and bouncy',ex:'tabla'},pluck:{ic:'🤏',n:'Pluck',d:'Pull a string – it twangs and rings',ex:'sitar'},blow:{ic:'🌬️',n:'Blow',d:'Blow air – smooth and airy',ex:'bansuri'}};
const PRAISE=['Brilliant!','Yes, exactly right!','Super listening!','You got it!','Wonderful ears!','Fantastic!'];
const TRYMSG=['Almost! Listen once more and try again.','Good try! Have another listen.','Not quite – you can do it! Try again.'];
let lastPraise=-1,lastTry=-1;
function praise(){let i;do{i=Math.floor(Math.random()*PRAISE.length);}while(i===lastPraise&&PRAISE.length>1);lastPraise=i;return PRAISE[i];}
function tryMsg(){let i;do{i=Math.floor(Math.random()*TRYMSG.length);}while(i===lastTry&&TRYMSG.length>1);lastTry=i;return TRYMSG[i];}
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const rnd=a=>a[Math.floor(Math.random()*a.length)];

/* ---------- audio: one demo at a time, through a scope analyser ---------- */
let demo=null,scopeAn=null,LT=0;
function demoBus(){
  initAudio();stopDemo();
  if(!scopeAn){scopeAn=AC.createAnalyser();scopeAn.fftSize=2048;}
  const g=AC.createGain();g.gain.value=1;g.connect(master);g.connect(scopeAn);
  demo={g,timers:[]};return g;
}
function stopDemo(){
  demoBadge(false);
  $$('.Lplaying').forEach(e=>e.classList.remove('Lplaying'));$$('.Lbeats i.on,.Lpat i.on,.Ltune i.on').forEach(e=>e.classList.remove('on'));
  if(!demo)return;const d=demo;demo=null;d.timers.forEach(clearTimeout);
  try{const t=AC.currentTime;d.g.gain.cancelScheduledValues(t);d.g.gain.setValueAtTime(d.g.gain.value,t);d.g.gain.linearRampToValueAtTime(0,t+.08);setTimeout(()=>{try{d.g.disconnect();}catch(e){}},250);}catch(e){}
}
function dAt(ms,fn){if(demo)demo.timers.push(setTimeout(fn,ms));}
const TAIL={tabla:.7,sitar:1.5,bansuri:1.3};
/* the guide demonstrates: the selected instrument appears in Kabir's hands and moves with every note he plays */
function demoBadge(on){
  let d=$('#Ldemo');
  if(!d){if(!on)return;d=document.createElement('div');d.id='Ldemo';d.className='Ldemo';stage.appendChild(d);}
  if(on&&state.screen===6){const k=state.inst||'tabla';if(d.dataset.k!==k){d.innerHTML=SVG[k];d.dataset.k=k;}
    d.style.left=(charEl.offsetLeft+charEl.offsetWidth*.5)+'px';d.style.top=(charEl.offsetTop+charEl.offsetHeight*.5)+'px';
    d.classList.add('on','k-'+k);}
  else d.classList.remove('on');
}
function charNote(n){
  if(state.screen!==6)return;
  charEl.classList.remove('playnote');void charEl.offsetWidth;charEl.classList.add('playnote');
  const d=$('#Ldemo');if(!d)return;d.classList.remove('hit');void d.offsetWidth;d.classList.add('hit');
  const f=document.createElement('div');f.className='Lnfly';f.textContent=n.o&&n.o.bol?n.o.bol[0].toUpperCase()+n.o.bol.slice(1):'♪';
  f.style.left=(d.offsetLeft+60+Math.random()*60)+'px';f.style.top=(d.offsetTop-10)+'px';stage.appendChild(f);setTimeout(()=>f.remove(),1200);
}
// list: [{t:sec, f:Hz, inst, v}]  → plays them, returns duration in ms
function playSeq(list,{el,onNote}={}){
  if(!initAudio())return 0;
  const g=demoBus(),d=demo,t0=AC.currentTime+.06;let end=0;
  list.forEach((n,i)=>{let dst=g;const tt=t0+n.t;
    if(n.cut){const ng=AC.createGain();ng.connect(g);ng.gain.setValueAtTime(1,tt);ng.gain.setValueAtTime(1,tt+n.cut*.7);ng.gain.linearRampToValueAtTime(0,tt+n.cut);dst=ng;}
    triggerVoice(n.inst,n.f,tt,n.v||.85,dst,AC,n.o);end=Math.max(end,n.t+(n.cut?n.cut+.05:(n.dur||TAIL[n.inst]||1)));dAt((n.t+.06)*1000,()=>{charNote(n);onNote&&onNote(i,n);});});
  demoBadge(true);dAt(end*1000,()=>demoBadge(false));
  if(el){el.classList.add('Lplaying');dAt(end*1000,()=>el.classList.remove('Lplaying'));}
  // the example is finished: release it so taps / new sounds are allowed again
  dAt(end*1000+120,()=>{demoBadge(false);if(demo===d){demo=null;setTimeout(()=>{try{d.g.disconnect();}catch(e){}},600);}});
  return Math.round(end*1000);
}
const PHRASE={
  tabla:[[0,'dha'],[.4,'dhin'],[.8,'dhin'],[1.2,'dha'],[1.6,'dha'],[2,'dhin'],[2.4,'dhin'],[2.8,'dha']],
  sitar:[[0,1],[.38,9/8],[.76,5/4],[1.14,3/2],[1.7,1]],
  bansuri:[[0,1],[.55,5/4],[1.1,3/2],[1.75,5/4]]
};
function sndInst(k,el){return playSeq(PHRASE[k].map(([t,x])=>k==='tabla'?{t,inst:k,f:330,o:{bol:x}}:{t,inst:k,f:SA*x}),{el});}
// pitch on each instrument: tabla low = the big bayan, middle/high = the dayan; bansuri's lowest note is its bottom Pa
function pitchHz(p,inst){return inst==='bansuri'&&p==='low'?SA*3/4:PITCH[p].f;}
function sndPitch(p,k,el){const inst=k||state.inst||'tabla',f=pitchHz(p,inst);return playSeq([{t:0,inst,f,v:.9},{t:inst==='tabla'?.6:1.0,inst,f,v:.9}],{el});}
function sndPitchAll(el){const inst=state.inst||'tabla',g=inst==='tabla'?.7:1.1;return playSeq(['high','medium','low'].map((p,i)=>({t:i*g,inst,f:pitchHz(p,inst),v:.9})),{el,onNote:i=>lit('#Lpc-'+['high','medium','low'][i])});}
function sndRhythm(sp,el,row){
  const R=RHY[sp],dots=row?$$('.Lbeats i',row):[];
  const list=Array.from({length:R.n},(_,i)=>beatNote(i*R.gap,i%4===0,R.gap));
  return playSeq(list,{el,onNote:(i)=>{dots.forEach((d,j)=>d.classList.toggle('on',j===i%dots.length));}});
}
// one rhythmic note on the visitor's own instrument (tabla: bass on the downbeat; sitar/bansuri: short notes)
function beatNote(t,accent,gap){
  const inst=state.inst||'tabla';
  if(inst==='tabla')return {t,inst,f:330,v:.9,o:{bol:accent?'dha':'na'}};
  const cut=Math.max(.16,Math.min(inst==='bansuri'?.75:1.1,(gap||.6)*(inst==='bansuri'?.78:.95)));
  return {t,inst,f:accent?SA:SA*3/2,v:accent?.95:.8,cut};
}
const INSTICON={tabla:'🥁',sitar:'🪕',bansuri:'🎶'};
const PITCHWHO={tabla:{high:'The bright ring of the small dayan',medium:'A softer tap in the middle of the dayan',low:'The deep boom of the big bayan'},
  sitar:{high:'A short string, pressed on a high fret',medium:'The home note, Sa',low:'A thick, low string – deep and long'},
  bansuri:{high:'Holes open, a stronger breath',medium:'The home note, Sa',low:'All holes closed, a soft breath'}};
function sndPart(k,s,el){
  const T=(t,bol,v)=>({t,inst:'tabla',f:330,v,o:{bol}}),S=(t,x,v,o)=>({t,inst:'sitar',f:SA*x,v,o}),B=(t,x,v,o)=>({t,inst:'bansuri',f:SA*x,v,o,dur:o&&o.dur?o.dur+.35:1.5});
  const M={dha:[T(0,'dha'),T(.6,'dha'),T(1.2,'dha')],bayan:[T(0,'ge'),T(.7,'ge'),T(1.4,'ge')],dayan:[T(0,'na'),T(.35,'na'),T(.7,'na')],syahi:[T(0,'tun',1),T(1,'tun',1)],skin:[T(0,'ta'),T(.18,'ta'),T(.36,'ta'),T(.6,'ge')],
    na:[T(0,'na'),T(.45,'na'),T(.9,'na')],tin:[T(0,'tin'),T(.45,'tin'),T(.9,'tin')],ge:[T(0,'ge'),T(.8,'ge')],ke:[T(0,'ke'),T(.35,'ke'),T(.7,'ke')],
    bass:[T(0,'ge'),T(.6,'ge'),T(1.3,'na'),T(1.7,'na')],
    string:[S(0,1),S(.9,1)],pluck:[S(0,1),S(.6,1),S(1.2,1)],frets:[S(0,1),S(.3,9/8),S(.6,5/4),S(.9,4/3),S(1.2,3/2)],gourd:[S(0,.5,1),S(1,.5,1)],
    symp:[S(0,2,.35),S(.15,5/2,.35),S(.3,3,.35),S(.45,4,.3)],meend:[S(0,1,.9,{glide:9/8,glideAt:.25,glideT:.4}),S(1.3,5/4,.9,{glide:3/2/(5/4),glideAt:.25,glideT:.5})],
    blow:[B(0,1,.9,{dur:1.4,breath:.8})],holes:[B(0,1,.85,{dur:.3}),B(.34,9/8,.85,{dur:.3}),B(.68,5/4,.85,{dur:.3}),B(1.02,4/3,.85,{dur:.3}),B(1.36,3/2,.85,{dur:.3}),B(1.7,5/3,.85,{dur:.5})],
    body:[B(0,.75,.9,{dur:1.3})],end:[B(0,2,.9,{dur:1})],lowhigh:[B(0,.75,.9,{dur:.9}),B(1.3,2,.9,{dur:.9})],
    breath:[B(0,1,.6,{dur:1,breath:.6}),B(1.4,2,.95,{dur:1,breath:1.8})]};
  return playSeq(M[s]||M.string,{el});
}
// how to play the SELECTED instrument (each technique demonstrated with that instrument's own sound)
const HOWPLAY={
 tabla:[{ic:'☝️',n:'“Na” – edge tap',d:'Index finger taps the edge of the small dayan – a bright ring',s:'na'},{ic:'🖐️',n:'“Tin” – inner tap',d:'Finger taps inside the ring – a softer, rounder ring',s:'tin'},{ic:'✋',n:'“Ge” – the bass',d:'Fingers strike the big bayan; the wrist slides – a deep, bending boom',s:'ge'},{ic:'👋',n:'“Ke” – flat slap',d:'A flat hand on the bayan – a short, dry knock',s:'ke'},{ic:'🙌',n:'“Dha” – both drums',d:'Na and Ge together – the most important stroke',s:'dha'}],
 sitar:[{ic:'🤏',n:'Pluck with the mizrab',d:'A wire pick on your finger plucks the main string',s:'pluck'},{ic:'🎼',n:'Press the frets',d:'Press the string on different frets to play different notes',s:'frets'},{ic:'↗️',n:'Meend – pull the string',d:'Pull the string sideways and the note slides higher',s:'meend'},{ic:'✨',n:'Humming strings',d:'Extra strings underneath ring along by themselves',s:'symp'}],
 bansuri:[{ic:'🌬️',n:'Blow gently',d:'Blow softly across the blowing hole – not into it',s:'blow'},{ic:'🖐️',n:'Finger holes',d:'Lift fingers one by one – each hole gives a new note',s:'holes'},{ic:'⬇️',n:'Low and high notes',d:'All holes closed = a low note; open holes = higher notes',s:'lowhigh'},{ic:'💨',n:'Breath control',d:'Soft breath = low and gentle; stronger breath = the note jumps higher',s:'breath'}]};
function sndTech(i,el){const t=HOWPLAY[state.inst||'tabla'][i];return sndPart(state.inst,t.s,el);}
const NOTE5=[{n:'Sa',x:1},{n:'Re',x:9/8},{n:'Ga',x:5/4},{n:'Pa',x:3/2},{n:'Dha',x:5/3}];
const BOL5=[{n:'Dha',b:'dha'},{n:'Dhin',b:'dhin'},{n:'Na',b:'na'},{n:'Tin',b:'tin'},{n:'Ge',b:'ge'}];
function N5(){return (state.inst||'tabla')==='tabla'?BOL5:NOTE5;}
function noteEv(i,t){const inst=state.inst||'tabla';return inst==='tabla'?{t,inst,f:330,o:{bol:BOL5[i].b}}:{t,inst,f:SA*NOTE5[i].x,o:inst==='bansuri'?{dur:.42}:undefined};}
function sndNote(i,el){return playSeq([noteEv(i,0)],{el});}
function sndMelody(idx,onNote){const inst=state.inst||'tabla',gap=inst==='bansuri'?.55:inst==='tabla'?.4:.42;return playSeq(idx.map((i,k)=>noteEv(i,k*gap)),{onNote});}
/* rhythm patterns (tabla) and simple melodies (sitar, bansuri) */
const SW={Sa:1,Re:9/8,Ga:5/4,Ma:4/3,Pa:3/2,Dha:5/3,"Sa'":2};
const PATTERNS={
 tabla:[{n:'Teentaal',d:'The most famous tabla rhythm begins like this',w:['Dha','Dhin','Dhin','Dha','Dha','Dhin','Dhin','Dha'],g:.42},
        {n:'Kaherwa',d:'A bouncy, dancing 8-beat pattern',w:['Dha','Ge','Na','Tin','Na','Ke','Dhin','Na'],g:.3},
        {n:'Small drum only',d:'Just the dayan – light and ringing',w:['Na','Tin','Na','Tin','Na','Na','Tin','Na'],g:.28}],
 sitar:[{n:'Climbing up',d:'One pluck for each note, going higher',w:['Sa','Re','Ga','Ma','Pa'],g:.5},
        {n:'Walking down',d:'The same notes, coming back home',w:['Pa','Ma','Ga','Re','Sa'],g:.5},
        {n:'A little tune',d:'Ends with a meend – the note slides up',w:['Sa','Ga','Pa','Ga','Re','Sa'],g:.48,meend:true}],
 bansuri:[{n:'Three soft breaths',d:'Sa, Re, Ga – going up gently',w:['Sa','Re','Ga'],g:.8},
        {n:'Coming down',d:'Ga, Re, Sa – back to the home note',w:['Ga','Re','Sa'],g:.8},
        {n:'Forest lullaby',d:'A slow, calm melody',w:['Sa','Ga','Pa','Ga','Re','Sa'],g:.7}]};
function sndPattern(i,el){
  const inst=state.inst||'tabla',P=PATTERNS[inst][i],chips=$$('#Lpat-'+i+' .Lsyl');
  const list=P.w.map((w,k)=>{const t=k*P.g;
    if(inst==='tabla')return {t,inst,f:330,o:{bol:w.toLowerCase()}};
    if(inst==='bansuri')return {t,inst,f:SA*SW[w],o:{dur:P.g*.92}};
    const last=P.meend&&k===P.w.length-1;return {t,inst,f:SA*SW[w],o:last?{glide:9/8,glideAt:.2,glideT:.45}:undefined,cut:last?undefined:Math.max(.35,P.g*1.15)};});
  return playSeq(list,{el,onNote:k=>chips.forEach((c,j)=>c.classList.toggle('on',j===k))});
}

/* ---------- narration runner (speech + sound in order, cancellable) ---------- */
function setCap(t){const c=$('#LcapT');if(!c)return;c.textContent=t;c.style.animation='none';void c.offsetWidth;c.style.animation='';}
function sayP(text){return new Promise(res=>{setCap(text);$('#Lcap').classList.add('talk');say(text,{bubble:false,onend:()=>{$('#Lcap').classList.remove('talk');res();}});});}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function run(steps){
  const tok=++LT;
  L.run={steps,idx:0,page:L.p};                       // remembered so narration can resume after an attention pause
  for(let i=0;i<steps.length;i++){
    const s=steps[i];
    if(tok!==LT||state.screen!==6)return false;
    L.run.idx=i;
    if(typeof s==='string')await sayP(s);
    else if(typeof s==='function'){const r=s();if(typeof r==='number')await wait(r+200);else if(r&&r.then)await r;}
  }
  if(tok===LT)L.run.idx=steps.length;
  return tok===LT&&state.screen===6;
}
// continue the current page's narration from the sentence that was interrupted (not from the start of the journey)
function learnResume(){
  if(state.screen!==6)return;
  const R=L.run;
  if(R&&R.page===L.p&&R.idx<R.steps.length){
    let i=R.idx;while(i>0&&typeof R.steps[i]!=='string')i--;
    // re-apply the highlight that belongs to this sentence
    if(i>0&&typeof R.steps[i-1]==='function'&&/lit\(|classList/.test(String(R.steps[i-1])))i--;
    const rest=R.steps.slice(i);
    run(rest).then(narrDone);
  }else updateCtrl();
}
// called when a page's narration has played to the end
function narrDone(ok){
  if(!ok||state.screen!==6)return;
  const P=L.pages[L.p];if(!P)return;
  if(P.gate){if(!L.done[P.id])armNudge("Take your time! Point at your answer and hold still.",26000);return;}
  if(P.final)return;
  L.heard[P.id]=true;updateCtrl();
  const nx=L.pages[L.p+1];
  if(nx&&nx.id==='fq'&&!L.done.fq){   // last topic learned → straight into the final quiz
    const pg=L.p,m="Well done! You have learned every topic. Now it's time for your final quiz!";setCap(m);
    say(m,{bubble:false,onend:()=>{if(state.screen===6&&L.p===pg&&!$('.overlay.open'))learnNext();}});
  }
}
function hush(){LT++;stopDemo();try{speechSynthesis.cancel();}catch(e){}talk(false);$('#Lcap')&&$('#Lcap').classList.remove('talk');}
function lit(sel){$$('#Lbody .lit').forEach(e=>e.classList.remove('lit'));if(sel){const e=typeof sel==='string'?$(sel):sel;e&&e.classList.add('lit');}}

/* ---------- page model ---------- */
const L={p:0,done:{},heard:{},lvlDone:{},pages:[]};
function art(k){return `<div class="Lart">${SVG[k]}</div>`;}
function btn(x,label,extra='',cls='btn small'){return `<div class="g ${cls}" data-act="L" data-x="${x}" ${extra}>${label}</div>`;}
function choiceHTML(items){return `<div class="Lchoices">${items.map((c,i)=>`<div class="g card Lcard Lchoice" data-act="L" data-x="ans" data-i="${i}">${c.ic?`<span class="ci">${c.ic}</span>`:''}${c.art?`<span class="ca">${SVG[c.art]}</span>`:''}<span>${c.t}</span></div>`).join('')}</div>`;}
function I(){return INST[state.inst||'tabla'];}
function F(){return FAMILY[state.inst||'tabla'];}
function rot(x,y,deg,cx,cy){const a=deg*Math.PI/180,dx=x-cx,dy=y-cy;return[cx+dx*Math.cos(a)-dy*Math.sin(a),cy+dx*Math.sin(a)+dy*Math.cos(a)];}

/* generic quiz helper: items=[{t,ic,art}], correct index, on success callback */
function quiz(host,q,items,correct,{onRight,onWrongSay,again}={}){
  L.q={items,correct,onRight,onWrongSay,again,solved:false};
  host.innerHTML=`<div class="Lq"><div class="qq">${q}</div>${choiceHTML(items)}<div class="Lfb" id="Lfb"></div></div>`;
}
function answerL(i,el){
  const Q=L.q;if(!Q||Q.solved)return;hush();
  if(i===Q.correct){
    Q.solved=true;el.classList.add('right');cheer();const fb=$('#Lfb');
    Q.onRight&&Q.onRight(el,fb);
  }else{
    el.classList.add('wrong');setTimeout(()=>el.classList.remove('wrong'),500);
    const m=tryMsg();const fb=$('#Lfb');if(fb){fb.className='Lfb no';fb.textContent=m;}
    say(m+(Q.onWrongSay?' '+Q.onWrongSay:''),{bubble:false});
  }
}
function markDone(id,lvlMsg){
  L.done[id]=true;updateCtrl();
  if(lvlMsg){const fb=$('#Lfb');if(fb){fb.className='Lfb ok';fb.innerHTML=`<span class="Lbadge">⭐ ${lvlMsg} COMPLETE</span>`;}}
}

const PAGES=[
 /* [SIMPLE] Learning topics are presented as information only: Kabir explains and demonstrates, the child listens and moves on.
    No PLAY buttons, point-and-hold tasks, mini-quizzes or sound challenges between topics. */
 /* ---------------- TOPIC 1 · Meet the instrument ---------------- */
 {id:'yours',lvl:0,title:()=>`Meet the ${I().name}`,
  build(b){const f=F();b.innerHTML=`<div class="Lfacts">${art(state.inst)}<ul>
    <li id="Lr0"><i>🎵</i><div><b>WHAT IT IS</b>${f.what}</div></li>
    <li id="Lr1"><i>👪</i><div><b>FAMILY</b>${f.fam[0]+f.fam.slice(1).toLowerCase()} instrument</div></li>
    <li id="Lr2"><i>〰️</i><div><b>HOW IT MAKES SOUND</b>${f.how}</div></li>
    <li id="Lr3"><i>✋</i><div><b>HOW IT IS PLAYED</b>${f.play}</div></li>
    <li id="Lr4"><i>✨</i><div><b>WHAT MAKES IT UNIQUE</b>${f.uniq}</div></li></ul></div>`;},
  narr:()=>{const f=F(),n=I().name;return[`Welcome to your ${n} lessons! I will teach you all about the ${n}, step by step.`,
    ()=>lit('#Lr0'),`The ${n} is ${f.what.charAt(0).toLowerCase()+f.what.slice(1)}`,
    ()=>lit('#Lr1'),`It belongs to the ${f.fam.toLowerCase()} family.`,
    ()=>lit('#Lr2'),f.how,()=>lit('#Lr3'),f.play,()=>lit('#Lr4'),f.uniq,
    ()=>lit(null),`Listen to the ${n}!`,()=>sndInst(state.inst)];}},
 /* ---------------- TOPIC 2 · The parts ---------------- */
 {id:'parts',lvl:1,title:'Learn your instrument: the parts',
  build(b){const k=state.inst,f=F();
    const mk=f.parts.map((p,i)=>{let x=p.x,y=p.y;if(p.rx!==undefined){[x,y]=k==='sitar'?rot(p.rx,p.ry,-28,130,110):rot(p.rx,p.ry,-20,130,100);}return `<g class="Lmk" id="Lm${i}"><circle cx="${x}" cy="${y}" r="10"/><text x="${x}" y="${y}">${i+1}</text></g>`;}).join('');
    b.innerHTML=`<div class="Lparts"><div class="Lpart-art">${SVG[k].replace('</svg>',mk+'</svg>')}</div><div class="Lplist">${f.parts.map((p,i)=>`<div class="card Lcard Lchip" id="Lp${i}"><span class="n">${i+1}</span><div><b>${p.n}</b><span>${p.d}</span></div></div>`).join('')}</div></div>`;},
  narr:()=>{const f=F();const s=[`Let's learn the parts of the ${I().name}.`];
    f.parts.forEach((p,i)=>{s.push(()=>{lit('#Lp'+i);$$('.Lmk').forEach((m,j)=>m.classList.toggle('lit',j===i));});s.push(`${p.n}. ${p.d}.`);s.push(()=>sndPart(state.inst,p.s,$('#Lp'+i)));});
    s.push(()=>{lit(null);$$('.Lmk').forEach(m=>m.classList.remove('lit'));});return s;}},
 /* ---------------- TOPIC 3 · How to play ---------------- */
 {id:'tech',lvl:1,title:()=>`How to play the ${I().name}`,
  build(b){const H=HOWPLAY[state.inst||'tabla'];b.innerHTML=`<div class="Ltechs n${H.length}">${H.map((t,i)=>`<div class="Lcard Lt" id="Lt-${i}"><div class="Lic">${t.ic}</div><div class="Ltn">${t.n}</div><div class="Ltd">${t.d}</div></div>`).join('')}</div>`;},
  narr:()=>{const H=HOWPLAY[state.inst||'tabla'],n=I().name;const intro={tabla:`The ${n} is played with your fingers and palms – no sticks! Each stroke has a name, called a bol. Watch and listen.`,sitar:`The ${n} is played by plucking its strings. Watch and listen to each way of playing.`,bansuri:`The ${n} is played with your breath and your fingers. Watch and listen.`}[state.inst||'tabla'];
    const s=[intro];H.forEach((t,i)=>{s.push(()=>lit('#Lt-'+i));s.push(`${t.n.replace(/[“”]/g,'')}. ${t.d}. Listen!`);s.push(()=>sndTech(i,$('#Lt-'+i)));});
    s.push(()=>lit(null));s.push('Did you hear how each one sounds different?');return s;}},
 /* ---------------- TOPIC 4 · Pitch ---------------- */
 {id:'pitch',lvl:1,title:'Explore the sounds: pitch',
  build(b){b.innerHTML=`<div class="Lpitches">${['high','medium','low'].map(p=>`<div class="Lcard Lpc" id="Lpc-${p}"><div class="pl">${PITCH[p].n.toUpperCase()} PITCH</div><canvas class="Lwave" data-cy="${PITCH[p].cy}" width="500" height="220"></canvas><div class="bar"><i style="width:${PITCH[p].lvl}%"></i></div><div class="pd">${PITCHWHO[state.inst||'tabla'][p]}</div></div>`).join('')}</div>`;},
  narr:()=>{const n=I().name,W=PITCHWHO[state.inst||'tabla'];return [`Pitch means how high or how low a sound is.`,
    ()=>lit('#Lpc-high'),`Let's understand high pitch. Listen carefully!`,()=>sndPitch('high',null,$('#Lpc-high')),
    `Did you hear that? That was a high-pitched sound on the ${n} – ${W.high.toLowerCase()}.`,
    ()=>lit('#Lpc-low'),`Now let's listen to a low-pitched sound.`,()=>sndPitch('low',null,$('#Lpc-low')),
    `That was a low-pitched sound – ${W.low.toLowerCase()}.`,
    ()=>lit('#Lpc-medium'),`And this one is in the middle.`,()=>sndPitch('medium',null,$('#Lpc-medium')),
    `That is a middle pitch. Can you hear the difference? Listen to all three – high, middle, low.`,()=>sndPitchAll(),
    ()=>lit(null),"See the waves? High sounds have tiny, fast waves. Low sounds have big, slow waves."];}},
 /* ---------------- TOPIC 5 · Rhythm ---------------- */
 {id:'rhythm',lvl:1,title:'Explore the sounds: rhythm',
  build(b){b.innerHTML=`<div class="Lrows">${['slow','medium','fast'].map(s=>`<div class="Lcard Lrow" id="Lrh-${s}"><div class="Lmeter">${INSTICON[state.inst||'tabla']}</div><div class="rn"><b>${s[0].toUpperCase()+s.slice(1)}</b><span>${RHY[s].d}</span></div><div class="Lbeats">${'<i></i>'.repeat(8)}</div></div>`).join('')}</div>`;},
  narr:()=>[`Rhythm is the pattern of beats in music. Let's hear it on the ${I().name}. Beats can be slow, medium or fast.`,
    ()=>lit('#Lrh-slow'),"This is a slow beat.",()=>sndRhythm('slow',$('#Lrh-slow'),$('#Lrh-slow')),
    ()=>lit('#Lrh-medium'),"This is a medium beat.",()=>sndRhythm('medium',$('#Lrh-medium'),$('#Lrh-medium')),
    ()=>lit('#Lrh-fast'),"And this is a fast beat!",()=>sndRhythm('fast',$('#Lrh-fast'),$('#Lrh-fast')),
    ()=>lit(null),"Slow beats feel calm. Fast beats feel exciting!"]},
 /* ---------------- TOPIC 6 · Rhythm patterns (tabla) / simple melodies (sitar, bansuri) ---------------- */
 {id:'patterns',lvl:1,title:()=>(state.inst||'tabla')==='tabla'?'Tabla rhythm patterns':`Simple ${I().name} melodies`,
  build(b){const P=PATTERNS[state.inst||'tabla'];b.innerHTML=`<div class="Lrows">${P.map((x,i)=>`<div class="Lcard Lrow Lpatrow" id="Lpat-${i}"><div class="rn"><b>${x.n}</b><span>${x.d}</span></div><div class="Lsyls">${x.w.map(w=>`<span class="Lsyl">${w}</span>`).join('')}</div></div>`).join('')}</div>`;},
  narr:()=>{const tab=(state.inst||'tabla')==='tabla',P=PATTERNS[state.inst||'tabla'];const s=[tab?"Tabla players join strokes into patterns. They even speak the patterns aloud: Dha, Dhin, Dhin, Dha!":`When we play notes one after another on the ${I().name}, we get a melody. Listen to these simple melodies.`];
    P.forEach((x,i)=>{s.push(()=>lit('#Lpat-'+i));s.push(`${x.n}. ${x.d}.`);s.push(()=>sndPattern(i,$('#Lpat-'+i)));});
    s.push(()=>lit(null));s.push(tab?'Say the bols along with me: Dha, Dhin, Dhin, Dha!':'You can hum along with these melodies!');return s;}},
 /* ---------------- TOPIC 7 · Joining notes together ---------------- */
 {id:'comb',lvl:1,title:'Joining notes together',
  build(b){b.innerHTML=`<div class="Lcomb"><div class="Lnotes">${N5().map((n,i)=>`<div class="card Lcard Lnote" id="Ln${i}">${n.n}</div>`).join('')}</div></div>`;},
  narr:()=>(state.inst||'tabla')==='tabla'?["Tabla strokes can be joined together. Here are five strokes.",
    ()=>sndMelody([0,1,2,3,4],(i)=>{lit('#Ln'+i);}),
    ()=>lit(null),"Dha, Dhin, Na, Tin, Ge. Join them together and you get a rhythm pattern!",()=>sndMelody([0,1,1,0,0,1,1,0])]
   :["Music is made by joining notes together. Here are five notes.",
    ()=>sndMelody([0,1,2,3,4],(i)=>{lit('#Ln'+i);}),
    ()=>lit(null),"Sa, Re, Ga, Pa, Dha. When we play notes one after another, they make a melody!",()=>sndMelody([0,2,4,3,2,0])]},
 /* ---------------- FINAL QUIZ: one question from every learning topic ---------------- */
 {id:'fq',lvl:2,gate:true,title:()=>{const Z=fqState(),N=Z.qs.length;return Z.i<N?`Final quiz · Question ${Z.i+1} of ${N}`:'Final quiz · Your score';},
  build(b){fqBuild(b);},
  narr:()=>fqNarr()},
 /* ---------------- COMPLETION (quiz success) ---------------- */
 {id:'done',lvl:3,final:true,title:'',
  build(b){b.innerHTML='';const p=$('#Lpanel');const d=document.createElement('div');d.className='Ldone';d.id='Ldone';
    d.innerHTML=`<div class="Lbadge">🎓 LEARNING JOURNEY COMPLETE</div><h3>Wow! Amazing!</h3>
     <p>You've learned about musical instruments, explored different pitches and discovered rhythms. Now you know how music works!</p>
     <div class="ask">Are you ready to make your own music with the ${I().name}?</div>
     ${btn('create',"🎵 LET'S CREATE MUSIC!",'id="Lcreate"','btn gold Lcreate')}
     <div class="hint">Use your hand movements to create your own ${I().name} composition.</div>`;
    p.appendChild(d);confetti();},
  narr:()=>[()=>{cheer();setArm('wave');},"Wow! Amazing! You've learned about musical instruments, explored different pitches and discovered rhythms. Now you know how music works!",()=>{cheer();confetti();},`Are you ready to make your own music with the ${I().name}?`]}
];
L.pages=PAGES;

/* ---------- [QUIZ] final quiz – one question per learning topic, from what Kabir has just taught ----------
   Story → the story question · 1 Meet the instrument → its family · 2 Parts → which part matches the description
   3 How to play → the technique · 4 Pitch → what pitch means · 5 Rhythm → what rhythm is
   6 Patterns / melodies → which pattern or melody fits the description · 7 Joining notes → what joined notes make */
function fqState(){
  if(!L.fq)L.fq={qs:buildFinalQuiz(),i:0,res:[],tries:0,solvedAt:-1};
  return L.fq;
}
function buildFinalQuiz(){
  const k=state.inst||'tabla',n=I().name,f=F(),SQ=INST[k].q,tab=k==='tabla',qs=[];
  // the instrument story (the original story question)
  qs.push({topic:`the ${n} story`,q:SQ.t,items:SQ.a.map(t=>({t})),correct:SQ.c,yes:SQ.yes});
  // 1 · Meet the instrument
  const FAM=[['PERCUSSION','🥁','Percussion family'],['STRING','🪕','String family'],['WIND','🌬️','Wind family']];
  qs.push({topic:`meeting the ${n}`,q:`Which family does the ${n} belong to?`,items:FAM.map(x=>({ic:x[1],t:x[2]})),
    correct:FAM.findIndex(x=>x[0]===f.fam),yes:`The ${n} belongs to the ${f.fam.toLowerCase()} family.`});
  // 2 · The parts
  const pi=Math.floor(Math.random()*f.parts.length),po=shuffle([pi,...shuffle(f.parts.map((_,i)=>i).filter(i=>i!==pi)).slice(0,2)]);
  qs.push({topic:`the parts of the ${n}`,q:`Which part is this? “${f.parts[pi].d}”`,items:po.map(i=>({t:f.parts[i].n})),
    correct:po.indexOf(pi),yes:`${f.parts[pi].n}: ${f.parts[pi].d.charAt(0).toLowerCase()+f.parts[pi].d.slice(1)}.`});
  // 3 · How to play (the original technique question)
  qs.push({topic:`how to play the ${n}`,q:`Which technique do we use to play the ${n}?`,items:Object.values(TECH).map(t=>({ic:t.ic,t:t.n})),
    correct:Object.keys(TECH).indexOf(f.tech),yes:`We ${f.tech==='strike'?'strike and tap':f.tech} the ${n}.`});
  // 4 · Pitch
  qs.push({topic:'pitch',q:'What does pitch mean?',items:[{ic:'↕️',t:'How high or low a sound is'},{ic:'🐇',t:'How fast the beats are'},{ic:'🔢',t:'How many notes we play'}],
    correct:0,yes:'Pitch means how high or how low a sound is. High sounds have tiny, fast waves; low sounds have big, slow waves.'});
  // 5 · Rhythm
  qs.push({topic:'rhythm',q:'What is rhythm?',items:[{ic:'🥁',t:'The pattern of beats in music'},{ic:'⬆️',t:'How high a sound is'},{ic:'🎻',t:'A part of the instrument'}],
    correct:0,yes:'Rhythm is the pattern of beats in music. Slow beats feel calm, fast beats feel exciting!'});
  // 6 · Rhythm patterns / simple melodies (answer = the pattern whose description was taught)
  const PT=PATTERNS[k],pIdx=tab?0:2;
  qs.push({topic:tab?'tabla rhythm patterns':`${n} melodies`,
    q:tab?'Which is the most famous tabla rhythm?':k==='sitar'?'Which sitar melody ends with a meend – a note that slides up?':'Which bansuri melody is slow and calm?',
    items:PT.map(x=>({t:x.n})),correct:pIdx,yes:`${PT[pIdx].n}: ${PT[pIdx].d.charAt(0).toLowerCase()+PT[pIdx].d.slice(1)}.`});
  // 7 · Joining notes together
  qs.push({topic:'joining notes together',q:tab?'When we join tabla strokes together, what do we get?':'When we play notes one after another, what do we get?',
    items:tab?[{ic:'🥁',t:'A rhythm pattern'},{ic:'☝️',t:'Just one sound'},{ic:'🤫',t:'Silence'}]:[{ic:'🎶',t:'A melody'},{ic:'☝️',t:'Just one note'},{ic:'🤫',t:'Silence'}],
    correct:0,yes:tab?'Strokes joined together make a rhythm pattern!':'Notes joined together make a melody!'});
  return qs;
}
function fqBuild(b){
  const Z=fqState(),N=Z.qs.length;Z.solvedAt=-1;
  if(Z.i>=N){   // final result
    const sc=Z.res.filter(Boolean).length;
    b.innerHTML=`<div class="Lmyst"><div class="Lstars">${Z.res.map(r=>r?'⭐':'☆').join('')}</div><div class="qq" style="font-size:34px;font-weight:700">You answered all ${N} questions!</div><div class="Lfb ok" id="Lfb">Your score: ${sc} of ${N} right on the first try. ${sc>=Math.ceil(N*.7)?'Amazing ears!':'Great effort – practice makes perfect!'}</div></div>`;
    return;
  }
  const Q=Z.qs[Z.i];if(Q.pair)L.pair=Q.pair;if(Q.sp)L.rq=Q.sp;
  const play=Q.pair?`<div class="Lrowbtns">${btn('pa','▶ SOUND A','data-i="0" id="LsA"','btn')}${btn('pa','▶ SOUND B','data-i="1" id="LsB"','btn')}</div>`
    :Q.sp?btn('rq','▶ PLAY THE BEAT','id="Lrq"','btn Lbig'):Q.snd?btn('fqplay',Q.btn,'id="Lfqp"','btn Lbig'):'';
  b.innerHTML=`<div class="Lmyst"><div class="Lrounds">${Z.qs.map((_,i)=>`<span class="${i<Z.i?'done':''}">${i<Z.i?(Z.res[i]?'⭐':'✔️'):'⭐'}</span>`).join('')}</div>${play}<div id="Lqh" style="width:100%"></div></div>`;
  quiz($('#Lqh'),Q.q,Q.items,Q.correct,{onWrongSay:Q.wrong||'Think about what you learned, and try again.',onRight:(el,fb)=>{
    Z.res[Z.i]=Z.tries===0;Z.solvedAt=Z.i;const m=`${praise()} ${Q.yes}`;fb.className='Lfb ok';fb.textContent=m;updateCtrl();
    const last=Z.i===N-1;
    say(m+(last?' That was the last question!':' Next question!'),{bubble:false,onend:()=>fqAdvance(Z)});
  }});
}
function fqAdvance(Z){
  Z=Z||L.fq;
  if(!Z||Z!==L.fq||state.screen!==6||!L.pages[L.p]||L.pages[L.p].id!=='fq'||Z.solvedAt!==Z.i)return false;   // only once per answered question
  Z.solvedAt=-1;Z.i++;Z.tries=0;
  if(Z.i>=Z.qs.length)markDone('fq');
  learnRender();return true;
}
function fqNarr(){
  const Z=fqState(),N=Z.qs.length;
  if(Z.i>=N){const sc=Z.res.filter(Boolean).length;return [()=>{cheer();},`You finished the final quiz! You got ${sc} out of ${N} right on the first try. ${sc>=Math.ceil(N*.7)?'Amazing ears!':'Great effort!'} Show me a thumbs up, or say next, to continue.`];}
  const Q=Z.qs[Z.i],s=[(Z.i===0?`Time for your final quiz! There is a question about every topic you learned. You can try again if you miss. `:'')+`Question ${Z.i+1} of ${N}, about ${Q.topic}.`];
  if(Q.pair)s.push("Here is sound A.",()=>sndPitch(Q.pair[0],null,$('#LsA')),"And here is sound B.",()=>sndPitch(Q.pair[1],null,$('#LsB')));
  else if(Q.sp)s.push("Listen to this beat.",()=>sndRhythm(Q.sp,$('#Lrq')));
  else if(Q.snd)s.push("Listen carefully!",()=>Q.snd($('#Lfqp')));
  s.push(Q.q);return s;
}

/* ---------- confetti of musical notes ---------- */
function confetti(){
  const p=$('#Lpanel');if(!p)return;const sym=['♪','♫','♬','🎵','🎶','⭐'],col=['#f4c04e','#5fb7c4','#f0705a','#b9a6e0','#6fd49a'];
  for(let i=0;i<26;i++){const s=document.createElement('div');s.className='Lconf';s.textContent=rnd(sym);s.style.left=(Math.random()*96)+'%';s.style.color=rnd(col);s.style.animationDuration=(2.6+Math.random()*2.4)+'s';s.style.animationDelay=(Math.random()*1.2)+'s';s.style.fontSize=(26+Math.random()*28)+'px';p.appendChild(s);setTimeout(()=>s.remove(),6500);}
}

/* ---------- render / navigation ---------- */
function updateCtrl(){
  const P=L.pages[L.p];if(!P)return;
  $('#Lsteps').innerHTML=LSTEP.map((s,i)=>{const lvlPages=L.pages.filter(q=>q.lvl===i);const fin=i<P.lvl||lvlPages.every(q=>!q.gate||L.done[q.id])&&i<P.lvl;return `<span class="${i===P.lvl?'on':i<P.lvl?'done':''}">${i<P.lvl?'✓ ':''}${s}</span>`;}).join('');
  const open=P.gate&&!L.done[P.id],ready=P.gate?!!L.done[P.id]:!!L.heard[P.id];   // [NAV]
  const pr=P.final?['🎵',"LET'S CREATE MUSIC!",navTxt()]
    :open?(camMode?['☝️','YOUR TURN – POINT AND HOLD','Pick an answer · show 👎 to go back']:['👆','YOUR TURN – TAP AN ANSWER','Pick an answer · tap 👎 to go back'])
    :ready?['👍','GREAT LISTENING!',navTxt()]
    :['👂','LISTEN & LEARN',navTxt()];
  setPrompt(...pr);
}
function learnRender(keepTalk){
  if(state.screen!==6)return;
  if(!keepTalk)hush();else{LT++;stopDemo();}
  L.q=null;
  const P=L.pages[L.p],pn=$('#Lpanel');
  pn.classList.toggle('final',!!P.final);const od=$('#Ldone');od&&od.remove();
  const TP=L.pages.filter(q=>q.lvl<=1),ti=TP.indexOf(P);   // [SIMPLE] topic progress: TOPIC 3 OF 7
  $('#Lchap').textContent=ti>=0?`LEARNING TOPIC ${ti+1} OF ${TP.length}`:LVLNAME[P.lvl];$('#sect').textContent=LSTEP[P.lvl]==='INTRO'?'MEET THE INSTRUMENTS':LVLNAME[P.lvl].split(' · ').pop();
  $('#Ltitle').textContent=typeof P.title==='function'?P.title():P.title;
  setCap('');
  const b=$('#Lbody');b.innerHTML='';P.build(b);
  setArm(P.gate?null:'point');
  updateCtrl();
  if(!keepTalk)run(P.narr()).then(narrDone);
}
function enter6(){
  // [FLOW] progress is reset only for a new instrument journey – going back to the story and forward again keeps it
  if(L.forInst!==state.inst){L.p=0;L.done={};L.heard={};L.fq=null;L.forInst=state.inst;}
  if(state.lpResume!==undefined){L.p=state.lpResume;state.lpResume=undefined;}
  initAudio();learnRender();
}
function learnNext(){
  const P=L.pages[L.p];if(!P)return;lastActive=performance.now();
  if(P.final){createMusic();return;}
  if(P.id==='fq'&&!L.done.fq&&L.q&&L.q.solved){fqAdvance();return;}   // [QUIZ] next question
  if(P.gate&&!L.done[P.id]){navFeedback('☝️ Answer the question first!');const fb=$('#Lfb');if(fb&&!/ok/.test(fb.className)){fb.className='Lfb no';fb.textContent='Answer the question to continue!';}return;}
  if(L.p<L.pages.length-1){L.p++;learnRender();}
}
function learnBack(){
  lastActive=performance.now();
  if(L.p>0){L.p--;learnRender();return;}
  hush();goto(3);if(state.steps.length){state.idx=state.steps.length-1;renderStep();}   // back to the last story page
}
function createMusic(){
  if(state.screen!==6||!L.pages[L.p]||!L.pages[L.p].final)return;
  if(!L.pages.every(P=>!P.gate||L.done[P.id])){say("Finish all the activities first!",{bubble:false});return;}   // [FLOW] all mandatory activities
  if(state.picking)return;
  hush();state.learnedFor=state.inst;
  cheer();state.picking=true;const sid=sessionId;
  setTimeout(()=>{state.picking=false;if(sid===sessionId)goto(4);},300);   // [FLOW] learning completion → mood selection
}
function learnAct(el){
  const x=el.dataset.x;lastActive=performance.now();
  switch(x){
    case 'next':learnNext();break;
    case 'back':learnBack();break;
    case 'again':learnRender();break;
    case 'create':createMusic();break;
    case 'ans':answerL(+el.dataset.i,el);if(L.q&&!L.q.solved&&L.pages[L.p].id==='fq'&&L.fq)L.fq.tries++;break;
    case 'pa':hush();sndPitch(L.pair[+el.dataset.i],null,el);break;
    case 'rq':hush();sndRhythm(L.rq,el);break;
    case 'fqplay':{hush();const Q=L.fq&&L.fq.qs[L.fq.i];if(Q&&Q.snd)Q.snd(el);break;}
  }
}

/* ---------- live visuals: oscilloscope, pitch waves, hand-on-drum ---------- */
const scopeBuf=new Uint8Array(1024);let wavePh=0;
function learnLoop(now){
  requestAnimationFrame(learnLoop);
  if(state.screen!==6)return;
  const sc=$('#Lscope');
  if(sc){const g=sc.getContext('2d'),w=sc.width,h=sc.height;g.clearRect(0,0,w,h);g.strokeStyle='rgba(255,255,255,.12)';g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke();
    if(scopeAn&&demo){scopeAn.getByteTimeDomainData(scopeBuf);g.strokeStyle='#d8b45c';g.lineWidth=2.4;g.beginPath();for(let i=0;i<w;i++){const v=scopeBuf[Math.floor(i/w*scopeBuf.length)]/128-1;const y=h/2+v*h*1.4;i?g.lineTo(i,y):g.moveTo(i,y);}g.stroke();}}
  wavePh+=.06;
  $$('#Lbody canvas.Lwave').forEach(c=>{const g=c.getContext('2d'),w=c.width,h=c.height,cy=+c.dataset.cy,on=c.closest('.Lplaying');
    g.clearRect(0,0,w,h);g.lineWidth=5;g.strokeStyle=on?'#4aa7a3':'rgba(216,180,92,.85)';g.beginPath();
    const amp=h*(on?.38:.26);for(let x=0;x<=w;x+=3){const y=h/2+Math.sin((x/w)*cy*Math.PI*2-(on?wavePh*cy*.6:wavePh*.3))*amp;x?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();});
}
requestAnimationFrame(learnLoop);

window.__kioskNav={handleVoice,goNext,goBack,voice:voice2,learn:L,learnNext,learnBack,attn,ATTN_CFG,onHands,state,get attnStage(){return attnStage;},get rec(){return recEvents;},goto,share,shareConfigured,repeatCurrent,stopAllSound,get volume(){return volIdx;},get hand(){return lastHandLm;},HANDMAP,get cam(){return {stream:camStream,handsAlive,handsRestarts,handsResults,engine:handTask?'HandLandmarker-'+handDelegate:(window.__mpHands?'legacy-Hands':'none')};}};
/* ---------- [TIMERS] inactivity (90 s, warning in the last 15 s) + completion countdown (10 s) ---------- */
// Activity = anything that updates lastActive: hand movement & gestures (setCursor), voice commands, touch, mouse,
// keyboard, clicks and notes played. One interval drives both timers, so they can never be duplicated.
const IDLE_MS=CFG.IDLE_RESET_MS||90000,IDLE_WARN_MS=15000,DONE_MS=CFG.COMPLETION_COUNTDOWN_MS||10000;
let lastBusy=0;   // the guide talking, a demonstration, a replay or an upload in progress is not "inactivity"
function systemBusy(){return charEl.classList.contains('talking')||!!demo||replayActive||share.busy;}
const doneT={active:false,deadline:0,remain:DONE_MS,paused:false,seen:0};
function doneCountEl(){
  let p=$('#doneCount');
  if(!p){p=document.createElement('p');p.id='doneCount';$('#done').appendChild(p);}
  return p;
}
function startDoneCountdown(){doneT.active=true;doneT.paused=false;doneT.seen=lastActive;doneT.deadline=performance.now()+DONE_MS;doneCountEl().textContent=`Back to the start in ${Math.round(DONE_MS/1000)}…`;}
function stopDoneCountdown(){doneT.active=false;doneT.paused=false;}
function idleWarnEl(){
  let w=$('#idleWarn');
  if(!w){w=document.createElement('div');w.id='idleWarn';
    w.style.cssText='position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:rgba(0,0,0,.85);padding:16px 26px;border-radius:16px;font-size:20px;z-index:250;display:none;text-align:center;border:1px solid rgba(216,180,92,.6);color:#fff';
    document.body.appendChild(w);}
  return w;
}
function hideIdleWarn(){const w=$('#idleWarn');if(w)w.style.display='none';}
function timerTick(){
  if(!booted){hideIdleWarn();return;}
  const now=performance.now(),doneOpen=$('#done').classList.contains('open'),shareOpen=$('#shareModal').classList.contains('open');
  // B. completion screen countdown
  if(doneT.active&&!doneOpen)stopDoneCountdown();
  if(doneT.active){
    if(shareOpen){if(!doneT.paused){doneT.paused=true;doneT.remain=Math.max(1000,doneT.deadline-now);}}   // paused while the QR is open
    else{
      if(doneT.paused){doneT.paused=false;doneT.deadline=now+doneT.remain;}                               // resume after closing the QR
      if(lastActive!==doneT.seen||replayActive){doneT.seen=lastActive;doneT.deadline=now+DONE_MS;}       // interaction (or the song still replaying) restarts it
      const left=Math.ceil((doneT.deadline-now)/1000);
      if(left<=0){stopDoneCountdown();goto(1);return;}
      doneCountEl().textContent=`Back to the start in ${left}…`;
      hideIdleWarn();return;                                                                               // the completion countdown is in charge here
    }
  }
  // A. general inactivity timer (camera/gesture mode and touch-only mode)
  if(state.screen===1&&!doneOpen&&!shareOpen){hideIdleWarn();return;}
  if(systemBusy())lastBusy=now;
  const idle=now-Math.max(lastActive,lastBusy);
  if(idle>=IDLE_MS){hideIdleWarn();goto(1);return;}
  if(idle>=IDLE_MS-IDLE_WARN_MS){const w=idleWarnEl();w.textContent=`Are you still there, Explorer? Starting over in ${Math.ceil((IDLE_MS-idle)/1000)}s · touch, wave or say “next” to keep exploring`;w.style.display='block';}
  else hideIdleWarn();
}
setInterval(timerTick,250);
addEventListener('pointerdown',()=>{lastActive=performance.now();},true);
const swipeScreen=()=>booted&&(state.screen===3||state.screen===6)&&!$('.overlay.open');
// stop the browser's own swipe-to-go-back (touchscreens, laptop trackpads) so a swipe never leaves the kiosk page
document.documentElement.style.overscrollBehavior='none';document.body.style.overscrollBehavior='none';
addEventListener('touchmove',e=>{if((booted||e.touches.length>1)&&e.cancelable)e.preventDefault();},{passive:false});   // no page scrolling, pinch-zoom or swipe-back
addEventListener('wheel',e=>{if((e.ctrlKey||e.metaKey||(booted&&Math.abs(e.deltaX)>Math.abs(e.deltaY)))&&e.cancelable)e.preventDefault();},{passive:false});
['gesturestart','gesturechange','gestureend'].forEach(t=>document.addEventListener(t,e=>e.preventDefault(),{passive:false}));   // Safari pinch
document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
document.addEventListener('contextmenu',e=>{if(booted)e.preventDefault();});
document.addEventListener('selectstart',e=>e.preventDefault());
addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&['+','-','=','0'].includes(e.key)){e.preventDefault();return;}   // no browser zoom on the kiosk
  if(!booted){if(e.key==='Enter')boot(false);return;}
  lastActive=performance.now();
  const k=e.key.toLowerCase();
  if(k==='escape'){stopAllSound();return;}
  if(k==='r'&&state.screen!==5){repeatCurrent();return;}
  const nav=(fn)=>{if(navGate())fn();};   // [FLOW] keyboard navigation uses the same lock
  if(k==='w'&&state.screen===1)nav(onWave);
  else if(state.screen===3){if(e.key==='ArrowRight')nav(next);if(e.key==='ArrowLeft')nav(back);}
  else if(state.screen===2&&'123'.includes(k)&&k)nav(()=>pick(Object.keys(INST)[+k-1]));
  else if(state.screen===4&&'1234'.includes(k)&&k)nav(()=>pickMood(Object.keys(MOODS)[+k-1]));
  else if(state.screen===5){const i='asdfg'.indexOf(k);if(i>=0&&!$('.overlay.open'))playNote(i,1,(i+.5)/5,.5);}
  else if(state.screen===6){
    if(e.key==='ArrowRight')nav(learnNext);else if(e.key==='ArrowLeft')nav(learnBack);
    else if('12345'.includes(k)&&k){const c=$$('#Lbody .Lchoice,#Lbody .Lnote')[+k-1];if(c)c.click();}
    else if(e.key==='Enter'&&L.pages[L.p]&&L.pages[L.p].final)nav(createMusic);
  }
});
})();
