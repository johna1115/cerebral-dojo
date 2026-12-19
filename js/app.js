/* Cerebral Dojo app. Plain JavaScript, no build step.
   Content banks live in content.js. Progress is saved only on this device (localStorage). */
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dayKey=(o=0)=>new Date(Date.now()-o*864e5).toLocaleDateString('en-CA');
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const APP_VERSION='0.9.8';
/* One place for values that change at launch. */
const CONFIG={
  officialAddress:'cerebral-dojo.cerebraldojo.workers.dev',   /* the one official web address */
  feedbackEmail:'cerebraldojo.feedback@gmail.com' /* the ONE place the feedback address lives (MG-17) */
};
let run=0;

/* ---------- state ----------
   Two records: "me" (profile and settings, kept on reset) and "st" (progress). */
const KEY_ME='cerebral-dojo:me',KEY_PROGRESS='cerebral-dojo:progress';
const GOALS=[['brain','Keep my mind active','Brain games and a daily warm-up'],['lang','Learn a new language','Spanish, French, Tagalog or Korean, step by step'],['en','Polish my English','Advanced words, reading and clear writing']];
const LEVEL_NAMES={A1:'Beginner',A2:'Elementary',B1:'Intermediate',B2:'Upper-intermediate'};
const SCHEMA=1;
const LANGS=['es','fr','tl','ko'];
const blankMe=()=>({onboarded:false,firstDone:false,installDismissed:false,lastBackup:'',firstUse:'',nudgeHide:'',fb:{n:0,off:false},
  profile:{name:'',goals:[],langs:[],work:'other',remind:'09:00',remindAt:'',minutes:10},
  settings:{text:'m',theme:'auto',sound:false,buzz:false},soundHint:false,timeV:2,timeNote:false});
const blank=()=>({xp:0,streak:0,last:'',days:{},log:[],box:{es:{},en:{},fr:{},tl:{},ko:{}},esLevel:'',frLevel:'',lang:'es',units:{es:0,fr:0,tl:0,ko:0},best:{},adj:{span:4,speed:500},habits:{},review:null,tests:{},games:{},wk:null,base:null,checks:[],part:null});
function load(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}}
let me=blankMe(),st=blank(),storageOK=true;

/* ---------- clean any saved or restored data before use ---------- */
/* Daily time: 5, 10 or 20 minutes (2, 4 or 8 games). normMinutes cleans a value that is already in the new meaning.
   Saved data without timeV comes from 0.3.x, where 10/20/30 meant a 3-game workout of about 6/12/18 minutes.
   legacyMinutes maps those once: 10 -> 10, 20 -> 10, 30 -> 20 (5 stays 5, anything else 10). */
const normMinutes=v=>{v=+v;return v===5?5:v===20||v===30?20:10};
const legacyMinutes=v=>{v=+v;return v===5?5:v===30?20:10};
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
const WK_GAMES={5:2,10:4,20:8},wkCount=()=>WK_GAMES[normMinutes(P().minutes)];
const DATE_RE=/^\d{4}-\d{2}-\d{2}$/;
function cleanMe(m,b){
  const out=Object.assign(b,{});m=m&&typeof m==='object'?m:{};
  const p=m.profile&&typeof m.profile==='object'?m.profile:{},bp=b.profile;
  const ids=GOALS.map(g=>g[0]);
  out.profile={name:typeof p.name==='string'?p.name.slice(0,40):bp.name,
    goals:Array.isArray(p.goals)?p.goals.filter(x=>ids.includes(x)):bp.goals,
    langs:Array.isArray(p.langs)?p.langs.filter((x,i,a)=>LANGS.includes(x)&&a.indexOf(x)===i):bp.langs,
    work:WORK_TYPES.some(w=>w[0]===p.work)?p.work:bp.work,
    remind:/^([01]\d|2[0-3]):[0-5]\d$/.test(p.remind)?p.remind:bp.remind,
    remindAt:typeof p.remindAt==='string'&&DATE_RE.test(p.remindAt)?p.remindAt:'',
    minutes:m.timeV===2?normMinutes(p.minutes):legacyMinutes(p.minutes)};
  out.timeV=2;out.timeNote=m.timeV===2?m.timeNote===true:m.onboarded===true;
  const se=m.settings&&typeof m.settings==='object'?m.settings:{};
  out.settings={text:['l','xl'].includes(se.text)?'l':'m',theme:['auto','light','dark'].includes(se.theme)?se.theme:'auto',sound:se.sound===true,buzz:se.buzz===true};
  const f=m.fb&&typeof m.fb==='object'?m.fb:{};out.fb={n:[0,1,2].includes(f.n)?f.n:0,off:f.off===true};
  ['onboarded','firstDone','installDismissed','soundHint'].forEach(k=>out[k]=!!m[k]);
  ['lastBackup','firstUse','nudgeHide'].forEach(k=>out[k]=typeof m[k]==='string'&&DATE_RE.test(m[k])?m[k]:'');
  return out}
function cleanProgress(q,b){
  q=q&&typeof q==='object'?q:{};const out=Object.assign(b,{});
  const num=(v,d)=>Number.isFinite(+v)?+v:d;
  out.xp=num(q.xp,0);out.streak=num(q.streak,0);out.last=typeof q.last==='string'&&DATE_RE.test(q.last)?q.last:'';
  out.days={};if(q.days&&typeof q.days==='object')Object.keys(q.days).filter(k=>DATE_RE.test(k)).forEach(k=>{const v=q.days[k];if(v&&typeof v==='object'){out.days[k]={};Object.keys(v).forEach(m=>{if(/^[a-z]{2,8}$/.test(m))out.days[k][m]=num(v[m],0)})}});
  out.log=Array.isArray(q.log)?q.log.filter(l=>l&&typeof l.d==='string'&&typeof l.mod==='string'&&typeof l.act==='string').slice(0,500).map(l=>({d:l.d,mod:l.mod,act:l.act,score:l.score==null?null:num(l.score,null),xp:num(l.xp,0)})):[];
  out.games={};if(q.games&&typeof q.games==='object')Object.keys(q.games).filter(k=>/^[a-z0-9]{2,12}$/.test(k)).forEach(k=>{const g=q.games[k];if(g&&typeof g==='object')out.games[k]=Object.assign({},g)});
  out.tests={};if(q.tests&&typeof q.tests==='object')Object.keys(q.tests).filter(k=>DATE_RE.test(k)).forEach(k=>{out.tests[k]={done:1}});
  const sk=v=>{const o={};if(v&&typeof v==='object')AREAS.forEach(a=>{const n=+v[a[0]];o[a[0]]=Number.isFinite(n)?Math.max(0,Math.min(100,n)):0});return o};
  out.base=q.base&&typeof q.base==='object'&&typeof q.base.d==='string'&&DATE_RE.test(q.base.d)?{d:q.base.d,skills:sk(q.base.skills)}:null;
  const skp=v=>{const o={};if(v&&typeof v==='object')AREAS.forEach(a=>{const n=+v[a[0]];if(v[a[0]]!=null&&Number.isFinite(n))o[a[0]]=Math.max(0,Math.min(100,n))});return o};
  out.part=q.part&&typeof q.part==='object'&&(q.part.kind==='base'||q.part.kind==='month')&&typeof q.part.d==='string'&&DATE_RE.test(q.part.d)?{kind:q.part.kind,d:q.part.d,skills:skp(q.part.skills)}:null;
  out.checks=Array.isArray(q.checks)?q.checks.filter(c=>c&&typeof c.d==='string'&&DATE_RE.test(c.d)).slice(-24).map(c=>({d:c.d,skills:sk(c.skills)})):[];
  const isO=v=>v&&typeof v==='object'&&!Array.isArray(v),str=(v,n)=>typeof v==='string'?v.slice(0,n):'',idOK=v=>typeof v==='string'&&/^[a-z0-9]{2,12}$/.test(v);
  out.habits={};if(isO(q.habits))Object.keys(q.habits).filter(k=>DATE_RE.test(k)).slice(-60).forEach(k=>{if(Array.isArray(q.habits[k]))out.habits[k]=q.habits[k].filter(idOK).slice(0,12)});
  const numMap=(v,max)=>{const o={};if(isO(v))Object.keys(v).filter(k=>k.length<=80&&k!=='__proto__').forEach(k=>{const n=+v[k];if(v[k]!==null&&v[k]!==''&&Number.isFinite(n))o[k]=Math.max(-1e6,Math.min(max,n))});return o};
  out.box={es:{},en:{},fr:{},tl:{},ko:{}};if(isO(q.box))['es','en','fr','tl','ko'].forEach(l=>{out.box[l]=numMap(q.box[l],99)});
  out.best=numMap(q.best,1e7);out.adj=Object.assign({},b.adj,numMap(q.adj,1e4));out.units=Object.assign({},b.units,numMap(q.units,50));const un={};LANGS.forEach(l=>{const n=UNITS[l].length-1;un[l]=Math.max(0,Math.min(n,Math.floor(+out.units[l]||0)))});out.units=un;
  out.lang=LANGS.includes(q.lang)?q.lang:'es';out.esLevel=typeof q.esLevel==='string'?q.esLevel.slice(0,2):'';out.frLevel=typeof q.frLevel==='string'?q.frLevel.slice(0,2):'';
  out.review=null;if(isO(q.review)){const r=q.review,plan={};if(isO(r.plan))['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].forEach(d=>{if(Array.isArray(r.plan[d]))plan[d]=r.plan[d].filter(idOK).slice(0,12)});
    out.review={summary:str(r.summary,400),focus:str(r.focus,400),habits:str(r.habits,400),at:typeof r.at==='string'&&DATE_RE.test(r.at)?r.at:'',auto:!!r.auto,plan}}
  out.wk=null;if(isO(q.wk)&&typeof q.wk.d==='string'&&DATE_RE.test(q.wk.d)&&Array.isArray(q.wk.ids)&&Array.isArray(q.wk.done)){const ok=GAMES.filter(g=>!g.hide).map(g=>g.id).concat('speed','trail'),ids=q.wk.ids.filter(x=>ok.includes(x)).filter((x,i,a)=>a.indexOf(x)===i).slice(0,8);
    if(ids.length&&(ids.length===wkCount()||ids.length===3))out.wk={d:q.wk.d,ids,done:q.wk.done.filter(x=>ids.includes(x)),rec:q.wk.rec?1:0}}
  out.readIdx=Number.isInteger(q.readIdx)?q.readIdx:undefined;
  return out}
const norm=()=>{st.games=st.games||{};Object.keys(st.games).forEach(k=>{const g=st.games[k];if(!g||typeof g!=='object'){delete st.games[k];return}g.hist=Array.isArray(g.hist)?g.hist.filter(h=>h&&typeof h.d==='string'&&typeof h.acc==='number'):[];g.lvl=Math.max(0,Math.min(10,+g.lvl||1));g.best=+g.best||0});LANGS.forEach(l=>{st.box[l]=st.box[l]||{}});st.units=Object.assign({es:0,fr:0,tl:0,ko:0},st.units);st.tests=st.tests||{};st.checks=st.checks||[]};norm();
function save(){try{localStorage.setItem(KEY_PROGRESS,JSON.stringify(st))}catch(e){storageOK=false}}
function saveMe(){try{localStorage.setItem(KEY_ME,JSON.stringify(me))}catch(e){storageOK=false}}
const P=()=>me.profile;
const hasGoal=g=>P().goals.includes(g);
const myLangs=()=>P().langs.filter(l=>LANGS.includes(l));
function streakNow(){return(st.last===dayKey()||st.last===dayKey(1))?st.streak:0}
function record(mod,act,score,xp){
  const d=dayKey();
  if(st.last!==d){st.streak=st.last===dayKey(1)?st.streak+1:1;st.last=d}
  (st.days[d]=st.days[d]||{})[mod]=(st.days[d][mod]||0)+1;
  st.xp+=xp;st.log.unshift({d,mod,act,score});st.log=st.log.slice(0,150);
  if(typeof score==='number')st.best[act]=act==='speed'?Math.min(st.best[act]||9999,score):Math.max(st.best[act]||0,score);
  save();showStreak();
  if(!me.firstDone){me.firstDone=true;me.firstUse=dayKey();saveMe()}
}
function showStreak(){const n=streakNow();$('#sStreak').textContent=n}
let toastT=0;
function toast(t,ms){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('show'),ms||2200)}
/* ---------- optional sounds and buzz (off by default, never the only signal) ---------- */
let quietNow=false;
const SFX=(()=>{let ctx=null;
  const on=()=>me.settings.sound&&!quietNow;
  const ac=()=>{if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;try{ctx=new C()}catch(e){return null}}if(ctx.state==='suspended')ctx.resume().catch(()=>{});return ctx};
  function tone(f,at,dur,vol,f2){const c=ac();if(!c)return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+at;o.type='sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.linearRampToValueAtTime(f2,t+dur);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+dur+.03)}
  return{tick(){if(on())tone(660,0,.05,.04)},right(){if(on()){tone(523,.06,.1,.06);tone(659,.15,.12,.06)}},wrong(){if(on())tone(240,.06,.22,.05,200)},chime(){if(on())tone(880,0,.18,.035)},test(){tone(660,0,.05,.04)}}})();
const canBuzz=()=>typeof navigator.vibrate==='function';
const buzz=()=>{if(me.settings.buzz&&canBuzz()){try{navigator.vibrate(30)}catch(e){}}};
const cue=ok=>{if(ok)SFX.right();else SFX.wrong();if(!quietNow)buzz()};
const ICON_SND_ON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
const ICON_SND_OFF='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
function muteUI(){const b=$('#mute');if(!b)return;b.hidden=!document.body.classList.contains('ingame');const on=me.settings.sound;
  b.innerHTML=on?ICON_SND_ON:ICON_SND_OFF;b.setAttribute('aria-label',on?'Game sounds are on. Tap to turn them off.':'Game sounds are off. Tap to turn them on.')}
function setIngame(v){document.body.classList.toggle('ingame',!!v);if(!v){$('#app').classList.remove('acting');document.body.classList.remove('bare','trailing')}muteUI()}
function say(t){const l=$('#live');if(l){l.textContent='';setTimeout(()=>{l.textContent=t},30)}}
/* Mark + words, shown the moment an answer is tapped (well inside 0.1 s). Right stays about 0.6 s, wrong about 1.5 s with the answer. */
const FB_RIGHT=600,FB_WRONG=1500;
/* When space is tight the right answer is already marked on its button (✓), so the line under it need not repeat "it was ...". Screen readers still hear it (say). */
const fbText=(ok,msg)=>ok?'✓ Right':'✗ Not quite'+(msg&&!(["2","3"].includes(document.documentElement.dataset.compact)&&/^(it was|the answer was) /.test(msg))?': '+msg:'');
function showFb(host,ok,msg,nextTxt){let l=host.querySelector(':scope>.fbline');if(!l){l=document.createElement('p');l.className='fbline';host.appendChild(l)}
  l.className='fbline '+(ok?'okl':'badl');l.textContent=fbText(ok,msg);cue(ok);say((ok?'Right. ':'Not quite. '+(msg?msg+'. ':''))+(nextTxt||''))}
function fadeIn(el){el.classList.remove('fadein');void el.offsetWidth;el.classList.add('fadein');SFX.chime()}
/* The phone's own text size or zoom shrinks the room we have, measured in our own rem. fitUI turns that into data-compact (1 = tight, 2 = very tight, 3 = extremely tight)
   so CSS can hide secondary text and tighten spacing. It runs again whenever the window or visual viewport changes. */
function fitUI(){const r=document.documentElement,fs=parseFloat(getComputedStyle(r).fontSize)||18,vv=window.visualViewport,
  px=vv&&vv.height||innerHeight,wp=vv&&vv.width||innerWidth;
  /* Phone browsers grow and shrink their toolbars while you scroll, which changes the height by about 10 to 15 percent. Ignore changes that small so the layout does not flip between tight and roomy as you scroll. */
  if(!fitUI.hs||fitUI.ws!==wp||Math.abs(px-fitUI.hs)>fitUI.hs*.2||fitUI.fs!==fs){fitUI.hs=px;fitUI.ws=wp;fitUI.fs=fs}else fitUI.hs=Math.min(fitUI.hs,px);
  /* On iPhone and iPad the toolbars can come and go while you scroll, and some pages first load with them hidden. Size the layout for the case where they are showing, from the fixed screen size, so it never flips. */
  let eff=fitUI.hs;if(/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)){const sc=Math.max(screen.width,screen.height),sw=Math.min(screen.width,screen.height),sh=wp>=px?sw:sc;eff=Math.min(eff,sh*.78)}
  const w=wp/fs,h=eff/fs,c=(h<=24||w<=10.5)?'3':(h<=27||w<=14)?'2':(h<=40||w<=19)?'1':'';
  if(c)r.dataset.compact=c;else delete r.dataset.compact;
  const f=document.getElementById('obf');if(f)f.classList.toggle('compact',!!c||f.dataset.step==='time'||f.dataset.step==='remind')}
/* Long sums and number patterns shrink to fit the line instead of scrolling the page sideways (large zoom). */
function fitSyms(){document.querySelectorAll('.sym.eq,.sym.wd').forEach(el=>{el.style.fontSize='';let fs=parseFloat(getComputedStyle(el).fontSize);while(el.scrollWidth>el.clientWidth+1&&fs>11){fs-=1;el.style.fontSize=fs+'px'}})}
let symRaf=0;const symQ=()=>{if(!symRaf)symRaf=requestAnimationFrame(()=>{symRaf=0;fitSyms()})};
new MutationObserver(symQ).observe(document.getElementById('app'),{childList:true,subtree:true});window.addEventListener('resize',symQ);
window.addEventListener('resize',fitUI);window.addEventListener('orientationchange',fitUI);
if(window.visualViewport){visualViewport.addEventListener('resize',fitUI)}
function applySettings(){const r=document.documentElement,s=me.settings;
  if(s.text==='l')r.dataset.text='l';else delete r.dataset.text;fitUI();
  if(s.theme==='auto')delete r.dataset.theme;else r.dataset.theme=s.theme}

/* Read-aloud returns in Sprint 2 (MG-10) through the phone's own voice; until then no button shows. */
/* ---------- hear it (MG-10): the phone's own voice, hidden when none ---------- */
/* Tagalog voices are often missing on phones; Android and iPhone call it Filipino (fil-PH). No voice means no button. */
const VOICE_LANG={es:['es'],fr:['fr'],tl:['tl','fil'],ko:['ko']};
function voiceFor(lg){if(!('speechSynthesis' in window))return null;const cs=VOICE_LANG[lg]||[lg],vs=speechSynthesis.getVoices();return vs.find(v=>{const l=v.lang&&v.lang.toLowerCase().replace('_','-');return l&&cs.some(c=>l===c||l.startsWith(c+'-'))})||null}
function speakBtn(text,lg){if(!text||!('speechSynthesis' in window))return'';return`<button type="button" class="hear" hidden data-say="${esc(text)}" data-lang="${esc(lg||'es')}" aria-label="Hear it: ${esc(text)}">🔊 Hear it</button>`}
function refreshHear(){document.querySelectorAll('button.hear[hidden]').forEach(b=>{if(voiceFor(b.dataset.lang))b.hidden=false})}
if('speechSynthesis' in window){try{speechSynthesis.addEventListener('voiceschanged',refreshHear)}catch(e){}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button.hear');if(!b)return;const v=voiceFor(b.dataset.lang);if(!v)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(b.dataset.say);u.voice=v;u.lang=v.lang;u.rate=.85;speechSynthesis.speak(u)});
new MutationObserver(refreshHear).observe(document.getElementById('app'),{childList:true,subtree:true});
/* Game clock that stands still while the Leave dialog is open (N4). */
let clockPausedAt=0,clockLost=0;
const gnow=()=>performance.now()-clockLost;
const pauseClock=()=>{if(!clockPausedAt)clockPausedAt=performance.now()};
const resumeClock=()=>{if(clockPausedAt){clockLost+=performance.now()-clockPausedAt;clockPausedAt=0}};
const secs=ms=>(Math.round(ms/100)/10).toFixed(1);
const niceDate=k=>new Date(k+'T12:00:00').toLocaleDateString(undefined,{day:'numeric',month:'short'});
/* Short, modest notes on why each area is worth doing (copywriter, checked against the research wording rules). */
const WHY={
 mind:'Games that adjust to you give steady practice, and a mix of games practises a mix of skills. You can expect to get better at the games themselves. We do not promise more than that.',
 check:'A few quick activities to get you going. Sleep, stress and time of day change any one day, so look at the pattern, not one result.',
 es:'Learning a language uses listening, memory and quick thinking together. It is a good way to keep your mind busy, and it is fun to learn.',
 en:'Looking for the exact word and reading closely give your vocabulary regular use. Cards that come back over several days are one way many people find words stick.',
 coach:'Saying your thoughts out loud, in order, is practice for real conversations.',
 speed:'Quick look practises how fast you notice things. Short, regular practice usually helps with the game you practise. Whether it changes daily life is less clear.',
 habits:'Research links regular movement, meals rich in vegetables, beans, fish and nuts, good sleep and time with other people with better thinking in later life, though research cannot say they will protect any one person. These are everyday habits, not a treatment or a promise. This is general information, not medical advice. Ask your doctor about your own health.'};
const why=k=>`<details class="why"><summary>About this game</summary><p>${WHY[k]} <a href="#science">About the science</a></p></details>`;

/* ---------- brain games ---------- */
const AREAS=[['speed','Speed of seeing','var(--g-speed)'],['memory','Everyday memory','var(--g-memory)'],['shortmem','Short-term memory','var(--g-memory)'],['reasoning','Reasoning','var(--g-problem)'],['spatial','Spatial thinking','var(--g-flex)'],['attention','Attention and focus','var(--g-attention)'],['wordfind','Word finding','var(--g-language)'],['maths','Mental maths','var(--g-problem)']];
const AREAC=Object.fromEntries(AREAS.map(a=>[a[0],a[2]])),AREAN=Object.fromEntries(AREAS.map(a=>[a[0],a[1]]));
function yn(el,html,truth,done,q){el.innerHTML=`${html}<p class="gq">${q}</p><div class="yn"><button data-y="0">No</button><button data-y="1">Yes</button></div>`;
  el.querySelectorAll('[data-y]').forEach(b=>b.onclick=()=>{el.querySelectorAll('[data-y]').forEach(x=>x.disabled=true);const ok=(b.dataset.y==='1')===truth;
    el.querySelector(`[data-y="${truth?1:0}"]`).classList.add('right');if(!ok)b.classList.add('wrong');done(ok,undefined,'the answer was '+(truth?'Yes':'No'))})}
document.addEventListener('keydown',e=>{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;const b=document.querySelector(`.yn [data-y="${e.key==='ArrowRight'?1:0}"]:not(:disabled)`);if(b){e.preventDefault();b.click()}});
const PAIRS=[['O','Q'],['E','F'],['b','d'],['p','q'],['M','N'],['6','9'],['C','G'],['8','B'],['V','Y'],['m','n'],['3','8'],['R','P']];
function mkSum(l){let a,b,x,t,c;
  if(l<=1){a=rnd(2,15);b=rnd(2,15);t=`${a} + ${b}`;c=a+b}
  else if(l<=2){a=rnd(10,60);b=rnd(2,40);if(Math.random()<.5){t=`${a} + ${b}`;c=a+b}else{if(b>a)[a,b]=[b,a];t=`${a} − ${b}`;c=a-b}}
  else if(l<=4){a=rnd(2,12);b=rnd(2,12);t=`${a} × ${b}`;c=a*b}
  else if(l<=6){a=rnd(2,20);b=rnd(2,9);x=rnd(2,9);t=`${a} + ${b} × ${x}`;c=a+b*x}
  else{a=rnd(12,40);b=rnd(3,12);t=`${a} × ${b}`;c=a*b}
  return{t,c}}
function wordBank(){const b=ENV.map(x=>[x.w,x.m,'English']);
  for(const lg of myLangs())UNITS[lg].slice(0,st.units[lg]+1).filter(u=>!u.rd).forEach(u=>u.w.forEach(w=>b.push([w.w,w.m,LG[lg].name,lg])));return b}
const FIND=[[
['a place where books are kept','library'],['you use it to cut paper','scissors'],['it hangs on a wall and tells you the time','clock'],['you sleep in it','bed'],['it keeps food cold','fridge'],['you wear it on your head','hat'],['water that falls from the sky as drops','rain'],['you cross a river on it','bridge'],['a person who treats sick animals','vet'],['the meal you eat in the morning','breakfast']],[
['a person who fixes water pipes','plumber'],['a book of maps','atlas'],['a shop that sells medicine','pharmacy'],['a long seat for several people','bench'],['a cloth you dry dishes with','towel'],['a person who cuts hair','barber'],['a room under a house','cellar'],['a thin, crunchy slice of potato sold in a bag','crisp'],['it measures how heavy you are','scales'],['a small boat with oars','rowboat']],[
['a person who writes a book','author'],['a feeling of great happiness','delight'],['to move slowly and quietly','creep'],['a large, unfriendly crowd','mob'],['a short, funny story','anecdote'],['someone who gives money to a good cause','donor'],['a quarrel that goes on for years','feud'],['tidy and well organised','orderly'],['a promise to do something','pledge'],['to make something clear','clarify']]];
const GAMES=[
{id:'snap',t:'Snap Match',area:'shortmem',icon:'◆',secs:45,d:'Is this shape the same as the last one?',how:'Is this shape the same as the last one? Tap Yes or No.',more:l=>l>=6?'Now compare with two shapes ago.':'',
 trial(el,lvl,S,done){const sh=['●','▲','■','◆','★','✚','♥','♣'].slice(0,Math.min(8,2+lvl)),back=lvl>=6?2:1;S.h=S.h||[];
  let x;if(S.h.length>=back&&Math.random()<.45)x=S.h[S.h.length-back];else{do{x=sh[rnd(0,sh.length-1)]}while(S.h.length>=back&&x===S.h[S.h.length-back])}
  if(S.h.length<back){S.h.push(x);el.innerHTML=`<div class="sym">${x}</div><p class="gq">Remember this one</p>`;setTimeout(()=>done(null),900);return}
  const truth=x===S.h[S.h.length-back];S.h.push(x);yn(el,`<div class="sym pop">${x}</div>`,truth,done,back===1?'Same as the last one?':'Same as two back?')}},
{id:'tiles',t:'Tile Recall',area:'shortmem',icon:'▦',secs:75,d:'Some tiles light up. Tap the same tiles.',how:'Some tiles light up. Then tap the same tiles from memory.',
 trial(el,lvl,S,done){S.k=S.k||Math.min(12,2+lvl);const k=S.k,g=k<=4?3:k<=7?4:k<=11?5:6,cells=shuffle([...Array(g*g).keys()]).slice(0,k);
  el.innerHTML=`<p class="gq">Remember ${k} tiles</p><div class="tgrid" style="grid-template-columns:repeat(${g},minmax(0,1fr))">${Array.from({length:g*g},(_,i)=>`<button data-i="${i}" class="${cells.includes(i)?'lit':''}" disabled aria-label="Tile ${i+1}"></button>`).join('')}</div>`;
  setTimeout(()=>{if(!el.isConnected)return;el.querySelector('.gq').textContent='Tap the tiles';const bs=el.querySelectorAll('[data-i]');bs.forEach(b=>{b.classList.remove('lit');b.disabled=false});let got=0;
   bs.forEach(b=>b.onclick=()=>{const i=+b.dataset.i;b.disabled=true;
    if(cells.includes(i)){b.classList.add('lit');if(++got===k){S.k=Math.min(16,k+1);done(true,k*5)}}
    else{b.classList.add('miss');bs.forEach(x=>{x.disabled=true;if(cells.includes(+x.dataset.i))x.classList.add('lit')});S.k=Math.max(2,k-1);done(false,undefined,'see the lit tiles')}})},900+k*120)}},
{id:'crowd',t:'Odd One Out',area:'attention',icon:'◎',secs:45,d:'Find the one that is different.',how:'One character is different from the rest. Tap it.',
 trial(el,lvl,S,done){const g=Math.min(6,3+Math.ceil(lvl/2)),p=shuffle(PAIRS[rnd(0,PAIRS.length-1)]),odd=rnd(0,g*g-1);
  el.innerHTML=`<p class="gq">Tap the odd one</p><div class="tgrid crowd" style="grid-template-columns:repeat(${g},minmax(0,1fr))">${Array.from({length:g*g},(_,i)=>`<button data-i="${i}">${i===odd?p[1]:p[0]}</button>`).join('')}</div>`;
  el.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const r=+b.dataset.i===odd;if(!r){b.classList.add('miss');el.querySelector(`[data-i="${odd}"]`).classList.add('hit')}else b.classList.add('hit');el.querySelectorAll('[data-i]').forEach(x=>x.disabled=true);done(r,10+g,'it is marked ✓')})}},
{id:'flip',t:'Rule Flip',area:'attention',icon:'⇅',secs:45,d:'Even number, or vowel letter?',how:'Top half: is the number even?<br>Bottom half: is the letter a vowel (A, E, I, O, U)?',
 trial(el,lvl,S,done){const top=Math.random()<.5,n=rnd(1,9),v=Math.random()<.5,l=v?'AEIOU'[rnd(0,4)]:'BGKMPRST'[rnd(0,7)],card=lvl>=4&&Math.random()<.5?l+n:n+l;
  yn(el,`<div class="halves"><div class="${top?'on':''}"><small>Number even?</small><b>${top?card:''}</b></div><div class="${top?'':'on'}"><small>Letter a vowel?</small><b>${top?'':card}</b></div></div>`,top?n%2===0:v,done,top?'Is the number even?':'Is the letter a vowel?')}},
{id:'sums',t:'Quick Sums',area:'maths',icon:'±',secs:45,d:'Is the answer to the sum right?',how:'Is the answer to each sum right? Tap Yes or No.',
 trial(el,lvl,S,done){const q=mkSum(lvl),tr=Math.random()<.5;let sh=q.c;if(!tr){const d=[-10,-2,-1,1,2,10][rnd(0,5)];sh=q.c+d<0?q.c+Math.abs(d):q.c+d}
  yn(el,`<div class="sym eq">${q.t} = ${sh}</div>`,sh===q.c,done,'Is the answer right?')}},
{id:'turn',t:'Turn Around',area:'spatial',icon:'↻',secs:45,d:'Turned round, or a mirror image?',how:'Is the right-hand one just turned round? Tap Yes.<br>If it is a mirror image, tap No.',
 trial(el,lvl,S,done){const gl='FRGJPL47Qe2'[rnd(0,10)],step=lvl<=2?90:lvl<=5?45:30,ang=rnd(1,360/step-1)*step,mir=Math.random()<.5;
  yn(el,`<div class="turn"><span>${gl}</span><span style="transform:rotate(${ang}deg) scaleX(${mir?-1:1})">${gl}</span></div>`,!mir,done,'Same one, just turned round?')}},
{id:'words',hide:1,t:'Word Match',area:'wordfind',icon:'Aa',secs:60,d:'Meanings, synonyms and opposites.',how:'Read the question. Tap the word that matches: the meaning, a word that means the same, or a word that means the opposite.',
 trial(el,lvl,S,done){const tiers=lvl<=3?[1]:lvl<=7?[1,2,2]:[2,3,3],T=tiers[rnd(0,tiers.length-1)],pool=VOCAB.filter(x=>x.t===T),it=pool[rnd(0,pool.length-1)],
  kind=lvl<=2?'m':['m','s','a'][rnd(0,2)];
  const bad=x=>x.w===it.w||x.s===it.s||x.w===it.s||x.w===it.a||x.s===it.w||x.a===it.w||x.a===it.a;
  const ok=VOCAB.filter(x=>!bad(x)&&x.t>=T-1&&x.t<=T);
  let ans,q,extra=null,note;
  if(kind==='m'){ans=it.w;q=`<p class="gq clue">${esc(it.d)}</p><p class="gmeta">Which word means this?</p>`;note=`it was “${it.w}”`}
  else if(kind==='s'){ans=it.s;q=`<p class="gq clue">Which word means almost the same as <b>${esc(it.w)}</b>?</p>`;if(lvl>=4)extra=it.a;note=`“${it.w}” means about the same as “${it.s}”`}
  else{ans=it.a;q=`<p class="gq clue">Which word means the opposite of <b>${esc(it.w)}</b>?</p>`;if(lvl>=4)extra=it.s;note=`the opposite of “${it.w}” is “${it.a}”`}
  const used=new Set([ans,it.w]);const ds=[];if(extra&&extra!==ans)ds.push(extra);
  for(const x of shuffle(ok.map(y=>kind==='m'?y.w:(rnd(0,1)?y.s:y.a)))){if(ds.length>=3)break;if(!used.has(x)&&!ds.includes(x)&&x!==it.w&&x!==it.s&&x!==it.a&&!VCLUST.some(g=>g.includes(x)&&(g.includes(it.w)||g.includes(ans))))ds.push(x)}
  const o=shuffle([ans,...ds.slice(0,3)]);
  el.innerHTML=`${q}<div class="opts ans2">${o.map(w=>`<button data-w="${esc(w)}">${esc(w)}</button>`).join('')}</div>`;
  el.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{const r=b.dataset.w===ans;el.querySelectorAll('[data-w]').forEach(x=>{x.disabled=true;if(x.dataset.w===ans)x.classList.add('right')});if(!r)b.classList.add('wrong');done(r,12+T,note)})}},
{id:'order',t:'Word Order Recall',area:'shortmem',icon:'1·2·3',secs:90,minN:2,d:'Remember the order of the words.',how:'Words appear one at a time. Then a quick question keeps you busy. Last, tap the words in the order you saw them.',
 trial(el,lvl,S,done){const pool=['river','lamp','cherry','ladder','window','pencil','garden','button','pillow','candle','basket','bridge','mirror','spoon','ticket','anchor','carpet','violin','kettle','meadow','ribbon','saddle','teapot','wallet','jacket','tulip','feather','magnet','harbour','lantern'];
  const k=Math.min(6,3+Math.floor((lvl+1)/3)),L=shuffle(pool).slice(0,k),show=Math.max(1100,1500-lvl*40),gap=lvl<=7?Math.min(8,3+Math.round(lvl*.7)):Math.min(12,8+(lvl-7));
  
    const alive=()=>el.isConnected;let i=0;const wait=(ms,fn)=>{let left=ms;const h=setInterval(()=>{if(!alive()){clearInterval(h);return}if(clockPausedAt)return;left-=100;if(left<=0){clearInterval(h);fn()}},100)};
  el.innerHTML='<p class="gq">Remember the order</p><div class="sym wd" id="wo" aria-live="polite">&nbsp;</div>';
  const step=()=>{if(!alive())return;if(i>=k){pause();return}const w=$('#wo');if(!w)return;w.textContent=L[i];i++;wait(show,()=>{const w2=$('#wo');if(w2)w2.innerHTML='&nbsp;';wait(250,step)})};
  const LONG=['telephone','umbrella','calendar','elephant','mountain','chocolate','notebook','birthday','potatoes','hospital','dinosaur','strawberry','newspaper','butterfly','orchestra','computer','algorithm','vegetable','lighthouse','envelope','alphabet'];
  const quiz=()=>{const t=lvl===1?2:rnd(3,4);let q,ans,opts;
    const spread=v=>{const s=new Set([v]);for(const d of shuffle([1,2,3,-1,-2,-3,10]))if(s.size<4&&v+d>0)s.add(v+d);return shuffle([...s].map(String))};
    if(t===2){const a1=rnd(2,9),b1=rnd(2,9),c1=rnd(2,9);q=`${a1} + ${b1} + ${c1} = ?`;ans=String(a1+b1+c1);opts=spread(a1+b1+c1)}
    else if(t===3){let v;if(lvl>=6){const a1=rnd(2,9),b1=rnd(2,9),c1=rnd(2,9),d1=rnd(2,9);v=a1*b1+c1*d1;q=`${a1} × ${b1} + ${c1} × ${d1} = ?`}
      else{const a1=rnd(2,9),b1=rnd(2,9),c1=rnd(3,15),sub=Math.random()<.4&&a1*b1>c1;v=sub?a1*b1-c1:a1*b1+c1;q=`${a1} × ${b1} ${sub?'−':'+'} ${c1} = ?`}
      ans=String(v);opts=spread(v)}
    else{const w=LONG[rnd(0,LONG.length-1)],L3=w[2];q=`What is the 3rd letter of “${w}”?`;ans=L3.toUpperCase();const o=new Set([ans]);for(const c of shuffle('AEIOUBCDLMNPRST'.split('')))if(o.size<4)o.add(c);opts=shuffle([...o])}
    return{q,ans,opts}};
  const pause=()=>{let over=false,busy=false;wait(gap*1000,()=>{over=true;if(!busy)ask2()});
    const ask=()=>{if(!alive()||over)return;const z=quiz();busy=true;
      el.innerHTML=`<p class="gq">Keep busy for a moment <span class="dnc">(this question does not count)</span></p><p class="gq clue">${z.q}</p><div class="opts ans2">${z.opts.map(o=>`<button data-q="${o}">${o}</button>`).join('')}</div><p class="gmeta" role="status" aria-live="polite" id="qf">&nbsp;</p>`;
      el.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{el.querySelectorAll('[data-q]').forEach(x=>x.disabled=true);busy=false;const r=b.dataset.q===z.ans;$('#qf').textContent=r?'✓ Right':'✗ It was '+z.ans;wait(700,over?ask2:ask)})};
    ask()};
  const ask2=()=>{if(!alive())return;const o=shuffle(L);let got=[],bad=false;
    const draw=()=>{el.innerHTML=`<p class="gq">Tap the words in the order you saw them</p><div class="seq" aria-live="polite">${L.map((_,x)=>`<span class="slot${got[x]?' on':''}">${got[x]?esc(got[x]):(x+1)}</span>`).join('')}</div><div class="opts ans2">${o.map(w=>`<button data-w="${w}"${got.includes(w)?' disabled class="tapped"':''}>${w}</button>`).join('')}</div>`;
      el.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{const w=b.dataset.w;if(w!==L[got.length])bad=true;got.push(w);
        if(got.length<k){draw();return}
        el.querySelectorAll('[data-w]').forEach(x=>x.disabled=true);
        el.innerHTML=`<p class="gq">${bad?'Not quite':'Right'}</p><div class="seq">${L.map((w,x)=>`<span class="slot on ${got[x]===w?'ok':'no'}">${got[x]===w?'✓ ':'✗ '}${esc(got[x])}</span>`).join('')}</div>`;
        done(!bad,10+k,`the order was: ${L.join(', ')}`)})};
    draw()};
  step()}},
{id:'shop',t:'Shopping List',area:'memory',icon:'🛒',secs:120,d:'Which items were on the list?',how:'Remember the list. After a quick question, tap every item that was on it.',
 trial(el,lvl,S,done){const SETS=[['bread','milk','eggs','apples','butter','cheese','tea','coffee','rice','pasta','honey','jam','flour','soup','carrots','onions'],
  ['hammer','nails','screws','tape','paint','brush','ladder','torch','glue','sandpaper','pliers','saw','drill','bucket','gloves','rope'],
  ['spade','seeds','compost','hose','gloves','pots','rake','shears','bulbs','twine','trowel','fence','shed','mower','soil','canes'],
  ['towels','soap','shampoo','toothpaste','razor','sponge','mirror','comb','tissues','mat','flannel','cotton','lotion','brush','plug','bath'],
  ['pencil','stapler','paper','envelopes','stamps','folder','ruler','scissors','notebook','tape','clips','pens','labels','diary','eraser','glue'],
  ['scarf','socks','jumper','gloves','shirt','belt','hat','coat','shoes','boots','tie','slippers','dress','trousers','vest','cap'],
  ['sandwiches','flask','blanket','napkins','apples','crisps','cake','cups','plates','juice','basket','sunhat','cheese','biscuits','grapes','rug'],
  ['plasters','aspirin','bandage','thermometer','cream','tablets','tissues','drops','syrup','gauze','tweezers','sunscreen','lozenges','spray','pads','gel']];
  let ti=rnd(0,SETS.length-1);if(ti===S.lastSet)ti=(ti+1)%SETS.length;S.lastSet=ti;const pool=SETS[ti];
  const k=Math.min(10,3+lvl),L=shuffle(pool).slice(0,Math.min(k,pool.length)),rest=pool.filter(x=>!L.includes(x));
  const NEAR={apples:'pears',butter:'margarine',milk:'cream',tea:'coffee',coffee:'cocoa',rice:'pasta',pasta:'noodles',honey:'syrup',jam:'marmalade',flour:'sugar',carrots:'parsnips',onions:'leeks',cheese:'yoghurt',eggs:'ham',bread:'rolls',soup:'stew',hammer:'mallet',nails:'screws',screws:'bolts',tape:'string',paint:'varnish',brush:'roller',ladder:'steps',torch:'lamp',glue:'putty',saw:'hacksaw',drill:'screwdriver',bucket:'bowl',gloves:'mittens',rope:'cord',spade:'fork',seeds:'bulbs',hose:'sprinkler',pots:'trays',rake:'hoe',shears:'secateurs',soil:'sand',canes:'sticks',towels:'flannels',soap:'shampoo',shampoo:'conditioner',toothpaste:'mouthwash',razor:'shaver',sponge:'cloth',mirror:'glass',comb:'brush',tissues:'napkins',pencil:'pen',pens:'markers',paper:'card',envelopes:'stamps',stapler:'punch',folder:'binder',ruler:'tape',scissors:'knife',notebook:'diary',scarf:'shawl',socks:'tights',jumper:'cardigan',shirt:'blouse',hat:'cap',coat:'jacket',shoes:'boots',slippers:'sandals',dress:'skirt',trousers:'shorts',sandwiches:'rolls',flask:'bottle',blanket:'rug',napkins:'serviettes',crisps:'nuts',cake:'pie',cups:'mugs',plates:'bowls',juice:'squash',basket:'hamper',plasters:'dressings',aspirin:'paracetamol',bandage:'plaster',cream:'ointment',tablets:'capsules',syrup:'linctus',gauze:'lint'};
  const near=L.map(x=>NEAR[x]).filter(x=>x&&!L.includes(x));
  const other=shuffle(SETS.flat().filter((x,ix,ar)=>ar.indexOf(x)===ix&&!L.includes(x)&&!pool.includes(x)));
  const inits=new Set(L.map(x=>x[0])),allItems=[...new Set(SETS.flat())].filter(x=>!L.includes(x)),
    same=shuffle(allItems.filter(x=>inits.has(x[0])&&!near.includes(x)));
  const decoys=[...new Set([...shuffle(near).slice(0,Math.ceil(L.length/3)),...same.slice(0,Math.ceil(L.length/2)),...shuffle(rest),...other])].filter(x=>!L.includes(x)).slice(0,L.length);
  const choices=shuffle([...L,...decoys]);
  const CONT=[['Tanzania','Africa'],['Peru','South America'],['Japan','Asia'],['Norway','Europe'],['Canada','North America'],['Kenya','Africa'],['Brazil','South America'],['India','Asia'],['Poland','Europe'],['Mexico','North America'],['Egypt','Africa'],['Vietnam','Asia'],['Argentina','South America'],['Portugal','Europe'],['the Philippines','Asia'],['Ghana','Africa'],['Chile','South America'],['Australia','Oceania'],['New Zealand','Oceania'],['Cuba','North America']];
  const CAPS=[['France','Paris'],['Italy','Rome'],['Spain','Madrid'],['Japan','Tokyo'],['Kenya','Nairobi'],['Canada','Ottawa'],['Australia','Canberra'],['Egypt','Cairo'],['Germany','Berlin'],['Greece','Athens'],['Peru','Lima'],['the Philippines','Manila'],['South Korea','Seoul'],['Turkey','Ankara'],['Portugal','Lisbon'],['Norway','Oslo'],['Ireland','Dublin'],['Austria','Vienna']];
  const sq=()=>{const t=rnd(0,2);
    if(t===0){const b1=rnd(3,9),c1=rnd(4,12+lvl),a1=b1*c1;return{q:`${a1} ÷ ${b1} = ?`,ans:String(c1),o:(()=>{const s=new Set([c1]);for(const d of shuffle([1,2,3,-1,-2,-3]))if(s.size<4&&c1+d>0)s.add(c1+d);return shuffle([...s].map(String))})()}}
    if(t===1){const [c,ct]=CONT[rnd(0,CONT.length-1)];return{q:`Which continent is ${c} in?`,ans:ct,o:shuffle(['Africa','Asia','Europe','South America','North America','Oceania'].filter(x=>x!==ct)).slice(0,3).concat(ct).sort(()=>Math.random()-.5)}}
    const [c,cp]=CAPS[rnd(0,CAPS.length-1)];return{q:`What is the capital of ${c}?`,ans:cp,o:shuffle(CAPS.map(x=>x[1]).filter(x=>x!==cp)).slice(0,3).concat(cp).sort(()=>Math.random()-.5)}};
  el.innerHTML=`<p class="gq">Remember this list</p><ul class="shop">${L.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
  setTimeout(()=>{const z=sq();el.innerHTML=`<p class="gq">Keep busy for a moment <span class="dnc">(this question does not count)</span></p><p class="gq clue">${z.q}</p><div class="opts ans2">${z.o.map(o=>`<button data-q="${o}">${o}</button>`).join('')}</div><p class="gmeta" role="status" aria-live="polite" id="qf">&nbsp;</p>`;
    el.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{el.querySelectorAll('[data-q]').forEach(x=>x.disabled=true);$('#qf').textContent=b.dataset.q===z.ans?'✓ Right':'✗ It was '+z.ans;
      setTimeout(()=>{if(!el.isConnected)return;const sel=new Set();
        const draw=()=>{el.innerHTML=`<p class="gq">Tap every item that was on the list</p><div class="opts pick${choices.length>=16?' many':''}" role="group" aria-label="Items">${choices.map(c=>`<button type="button" data-p="${esc(c)}" aria-pressed="${sel.has(c)}" class="${sel.has(c)?'sel':''}"><span class="tk" aria-hidden="true">${sel.has(c)?'✓':''}</span>${esc(c)}</button>`).join('')}</div><div class="acts"><button type="button" class="gbtn solid" id="pd">Done (${sel.size} picked of ${L.length})</button></div>`;
          el.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const c=b.dataset.p;sel.has(c)?sel.delete(c):sel.add(c);draw()});
          $('#pd').onclick=()=>{const miss=L.filter(x=>!sel.has(x)),wrong=[...sel].filter(x=>!L.includes(x)),err=miss.length+wrong.length,tol=L.length>=7?1:0;
            el.innerHTML=`<p class="gq">${err===0?'Perfect':err<=tol?'Very close':'Not quite'}</p><div class="opts pick${choices.length>=16?' many':''}">${choices.map(c=>{const on=L.includes(c),pk=sel.has(c);return`<span class="res ${on?(pk?'ok':'no'):(pk?'no':'')}">${on?(pk?'✓ ':'✗ missed '):(pk?'✗ not on list ':'')}${esc(c)}</span>`}).join('')}</div>`;
            done(err<=tol,Math.max(4,10+L.length-err*2),err?`${miss.length} missed, ${wrong.length} not on the list`:'all of them')}};
        draw()},700)})},Math.max(3500,L.length*Math.max(1000,1400-lvl*40)))}},
{id:'next',t:'What Comes Next',area:'reasoning',icon:'…?',secs:60,d:'Find the pattern.',how:'Find the pattern. Tap the number that comes next.',
 trial(el,lvl,S,done){let a=rnd(1,9),seq=[],ans;const step=rnd(2,4+Math.floor(lvl/2));
  if(lvl<=2){seq=[0,1,2,3].map(i=>a+i*step);ans=a+4*step}
  else if(lvl<=4){const r=rnd(2,3);seq=[0,1,2,3].map(i=>a*Math.pow(r,i));ans=a*Math.pow(r,4)}
  else if(lvl<=6){const s2=rnd(2,4);seq=[0,1,2,3,4].map(i=>a+i*s2+(i%2?3:0)*0).map((v,i)=>i%2?v-0:v);seq=[a,a+step,a+step*2+1,a+step*3+1,a+step*4+2];ans=a+step*5+2}
  else if(lvl<=8){let x=a,d=step;for(let i=0;i<5;i++){seq.push(x);x+=d;d+=1}ans=x}
  else{const b=rnd(2,5);seq=[a,b,a+step,b+step,a+step*2];ans=b+step*2}
  const opts=new Set([ans]);while(opts.size<4){const d=[-3,-2,-1,1,2,3,4][rnd(0,6)]*Math.max(1,Math.floor(step/2));const v=ans+d;if(v>0&&v!==ans)opts.add(v)}
  const o=shuffle([...opts]);
  el.innerHTML=`<div class="sym eq">${seq.join(', ')}, ?</div><p class="gq">What comes next?</p><div class="opts ans2">${o.map(v=>`<button data-v="${v}">${v}</button>`).join('')}</div>`;
  el.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{const ok=+b.dataset.v===ans;el.querySelectorAll('[data-v]').forEach(x=>{x.disabled=true;if(+x.dataset.v===ans)x.classList.add('right')});if(!ok)b.classList.add('wrong');done(ok,12,'the answer was '+ans)})}}
];
function playGame(o,G){
  const hint=!me.soundHint;if(hint){me.soundHint=true;saveMe()}
  const gs=st.games[G.id]=st.games[G.id]||{lvl:1,best:0,hist:[]};const wasAway=awayAdjust(gs,dayKey());if(wasAway)save();
  /* Intro: the game name is shown once (in the panel heading above), then a short how-to and Play, all in the first view. */
  o.el.innerHTML=`<div class="arena" style="--gc:${AREAC[G.area]}"><div class="intro slim"><p>${G.how}${G.more&&G.more(gs.lvl)?' '+G.more(gs.lvl):''}</p><p class="gmeta lv">Level ${gs.lvl}${gs.best?' · Best '+gs.best:''} · ${G.secs} seconds</p>${wasAway?'<p class="gmeta">Welcome back. We started a bit easier.</p>':''}<button class="gbtn" id="pl">Play</button>${hint?'<p class="gmeta sec">Soft sounds: tap the speaker button, top right.</p>':''}</div></div>`;
  
  $('#pl').onclick=async()=>{const ar=o.el.querySelector('.arena');$('#toast').classList.remove('show');
    ar.classList.add('playing');startPlay({m:'mind',id:G.id});ar.scrollIntoView({block:'start'});for(const c of[3,2,1]){if(!alive(o))return;ar.innerHTML=`<div class="intro"><div class="count" role="status">${c}</div></div>`;await sleep(650)}
    if(!alive(o))return;
    ar.innerHTML=`<div class="hud"><span>Score <b id="gsc">0</b></span><span class="mult" id="gm">Bonus ×1</span><span><span class="sr">Seconds left </span><span id="gt">${G.secs}</span></span></div><div class="tbar"><i id="gtb"></i></div><div class="gfb" id="gfb" aria-live="polite">Question 1</div><div class="play" id="pa"></div>`;ar.scrollIntoView({block:'start'});
    let score=0,streak=0,mult=1,n=0,right=0,over=false;const S={},t0=gnow(),T=G.secs*1000,pa=$('#pa');
    const iv=setInterval(()=>{if(!alive(o)){clearInterval(iv);over=true;return}if(clockPausedAt)return;const left=T-(gnow()-t0);$('#gtb').style.width=Math.max(0,left/T*100)+'%';$('#gt').textContent=Math.max(0,Math.ceil(left/1000));if(left<=0){clearInterval(iv);end()}},100);
    const next=()=>{if(over||!alive(o))return;$('#gfb').textContent='Question '+(n+1);fadeIn(pa);G.trial(pa,gs.lvl,S,(ok,pts,msg)=>{if(over)return;if(ok==null){next();return}
      n++;if(ok){right++;streak++;mult=Math.min(5,1+Math.floor(streak/3));score+=Math.round((pts||10)*mult*(1+(gs.lvl-1)*.1))}else{streak=0;mult=1}
      $('#gsc').textContent=score;$('#gm').textContent='Bonus ×'+mult;pa.classList.remove('fok','fbad');void pa.offsetWidth;pa.classList.add(ok?'fok':'fbad');
      $('#gfb').textContent=fbText(ok,msg);cue(ok);setTimeout(next,ok?FB_RIGHT:FB_WRONG)})};
    const end=()=>{if(over)return;over=true;if(!alive(o))return;endPlay();ar.classList.remove('playing');const acc=n?right/n:0,nb=score>gs.best,old=gs.lvl;if(nb)gs.best=score;
      const dl=applyLevel(gs,acc,G.minN&&n>=G.minN?Math.max(n,5):n,dayKey());
      gs.hist.push({d:dayKey(),score,acc:+acc.toFixed(2),lvl:old});gs.hist=gs.hist.slice(-20);const stars=acc>=.9?3:acc>=.75?2:acc>=.5?1:0;
      ar.innerHTML=`<div class="intro res"><div class="rrow"><div class="stars" role="img" aria-label="${stars} of 3 stars">${'★'.repeat(stars)}${'☆'.repeat(3-stars)}</div><div class="count"><span class="sr">Score </span>${score}</div></div><p><b>✓ Finished. ${nb?'New best! ':''}${right} of ${n} right.</b></p><p class="gmeta sec">${levelNote(gs,dl)}</p></div>`;
      finish(o,score,10+Math.round(acc*15),'')};
    next()}}
/* ---------- level rule (MG-09, approved Dec 11) ---------- */
const dayDiff=(a,b)=>Math.round((new Date(b+'T00:00')-new Date(a+'T00:00'))/864e5);
{const m=load(KEY_ME);if(m){me=cleanMe(m,blankMe())}
 const v=load(KEY_PROGRESS);if(v)st=cleanProgress(v,blank())}
function awayAdjust(gs,today){
  gs.hi=gs.hi||0;gs.lo=gs.lo||0;
  let last=gs.hist.length?gs.hist[gs.hist.length-1].d:'';if(gs.adjD&&gs.adjD>last)last=gs.adjD;
  if(last&&dayDiff(last,today)>=7){if(gs.lvl>1){gs.lvl--;gs.hi=0;gs.lo=0;gs.since=today;gs.adjD=today;return true}gs.adjD=today}
  return false}
function applyLevel(gs,acc,n,today){
  gs.hi=gs.hi||0;gs.lo=gs.lo||0;gs.since=gs.since||today;
  const old=gs.lvl;
  if(n>=5){
    if(acc<.6){gs.lvl=Math.max(1,gs.lvl-1);gs.hi=0;gs.lo=0}
    else if(acc<.7){gs.hi=0;gs.lo++;if(gs.lo>=2){gs.lvl=Math.max(1,gs.lvl-1);gs.lo=0}}
    else if(acc>=.85){gs.lo=0;gs.hi++;if(gs.hi>=2){gs.lvl=Math.min(10,gs.lvl+1);gs.hi=0}}
    else{gs.hi=0;gs.lo=0}}
  if(gs.lvl!==old)gs.since=today;
  if(dayDiff(gs.since,today)>=14)gs.pers=Math.max(gs.pers||1,gs.lvl);
  return gs.lvl-old}
function levelNote(gs,d,streak){
  if(d>0)return 'Moving up to level '+gs.lvl+'. Well done.';
  if(d<0)return 'We moved you to level '+gs.lvl+' so it feels about right.';
  return gs.hi===1?'Level '+gs.lvl+'. One more good session and you move up.':'Staying at level '+gs.lvl+'. Steady practice counts.'}

function gIndex(id){if(id==='speed'){const h=st.log.find(l=>l.act==='speed');return h?cl((600-(st.adj.speed||500))/5.4):null}
  const g=st.games[id];if(!g||!g.hist.length)return null;return cl((g.lvl-1)*11+avg(g.hist.slice(-5).map(h=>h.acc))*45)}
function areaIdx(a){const v=MODS.mind.acts.filter(x=>x.area===a).map(x=>gIndex(x.id)).filter(x=>x!=null);return v.length?Math.round(avg(v)):null}
function lastPlayed(id){const l=st.log.find(x=>x.act===id);return l?l.d:''}
function workoutIds(){const d=dayKey();if(st.wk&&st.wk.d===d)return st.wk.ids;
  const ids=[],q=lastPlayed('speed');if(!q||q<dayKey(2))ids.push('speed');
  const order=AREAS.map(a=>a[0]).filter(a=>!(a==='speed'&&ids.length)).sort((a,b)=>(areaIdx(a)??-1)-(areaIdx(b)??-1)||Math.random()-.5);
  const n=wkCount();
  for(const a of order){if(ids.length>=n)break;const g=MODS.mind.acts.filter(x=>x.area===a&&!ids.includes(x.id)).sort((x,y)=>lastPlayed(x.id).localeCompare(lastPlayed(y.id))||Math.random()-.5)[0];if(g)ids.push(g.id)}
  st.wk={d,ids,done:[]};save();return ids}
const wkText=n=>plural(n,'game');
const wkState=()=>{const w=st.wk&&st.wk.d===dayKey()?st.wk:null,N=w?w.ids.length:wkCount(),dn=w?w.done.length:0;return{N,dn,all:!!w&&dn>=N}};
const deskDone=(m,a)=>a.id==='workout'?wkState().all:!!(st.days[dayKey()]||{})[m];
let wkRun=false,wkAuto='';
function workout(o){wkRun=false;const ids=workoutIds(),wk=st.wk,N=ids.length,nx=ids.find(id=>!wk.done.includes(id)),nm=id=>esc(MODS.mind.acts.find(x=>x.id===id).t);
  const hd=$('#acth');if(hd)hd.textContent='Daily workout';
  if(!nx){if(!wk.rec){wk.rec=1;record('mind','workout',null,20)}
    o.el.innerHTML=`<div class="tip"><b>Workout complete. See you tomorrow.</b></div><p>You played all ${N} games today.</p><div class="acts"><a class="btn pri" href="#me">See my progress</a><a class="btn" href="#today">Back to today</a></div>`;return}
  const k=wk.done.length,after=ids[ids.indexOf(nx)+1];
  o.el.innerHTML=`<p class="wprog"><b>Game ${k+1} of ${N}</b></p><div class="wbar" aria-hidden="true">${ids.map(id=>`<i${wk.done.includes(id)?' class="on"':''}></i>`).join('')}</div>
   <button class="gbtn solid" id="wn">${k?'Next':'Start'}: ${esc(actName('mind',nx))}</button>${after?`<p class="note wafter">After that: ${nm(after)}</p>`:'<p class="note wafter">This is the last game.</p>'}`;
  const go=id=>{const a=MODS.mind.acts.find(x=>x.id===id);if(hd)hd.textContent=a.t;wkRun=true;a.run({el:o.el,m:'mind',id,tok:o.tok,onDone:()=>{if(!wk.done.includes(id))wk.done.push(id);save();workout(o)}})};
  $('#wn').onclick=()=>go(nx);
  if(wkAuto){const id=wkAuto;wkAuto='';if(ids.includes(id)&&!wk.done.includes(id))go(id)}}
function arcadeHTML(){const ids=workoutIds(),wk=st.wk,dn=wk.done.length,N=ids.length;
  return`<div id="list"><div class="wkc"><div class="k">Daily workout · ${wkText(N)}</div><h2>${dn>=N?'Done for today':dn?dn+' of '+N+' games played':'Today’s '+wkText(N)}</h2>
   <button class="gbtn" data-a="workout">${dn>=N?'Review workout':dn?'Continue workout':'Start workout'}</button>
   <div class="chips">${ids.map(id=>{const a=MODS.mind.acts.find(x=>x.id===id);return`<span class="chip" style="background:${AREAC[a.area]}">${wk.done.includes(id)?'✓ ':''}${esc(a.t)}</span>`}).join('')}</div></div>
  <p class="linkrow"><button type="button" class="link" id="jumpg">Pick a game</button> · <a href="#check">Daily warm-up</a> · <a href="#checkup">${startLabel()}</a></p>
  <section style="margin-top:1.2rem"><h2 id="allg" tabindex="-1">All games</h2><div class="plan" style="margin-top:.6rem">${MODS.mind.acts.filter(a=>a.area).map(a=>{return`<div class="row"><span class="ico" style="background:${AREAC[a.area]}" aria-hidden="true">${a.icon}</span><div><div class="k">${AREAN[a.area]}</div><div class="t">${a.t}</div></div><button class="pri" data-a="${a.id}" aria-label="Play ${esc(a.t)}">Play</button></div>`}).join('')}</div></section>
  <p class="note" style="margin-top:1.2rem">Your skills profile is on <a href="#me">Me</a>.</p>${why('mind')}</div>`}

/* ---------- modules ---------- */
const coachVisible=c=>c[5]==='all'||c[5]===P().work;
const MODS={
mind:{n:'Brain games',s:'Quick games that adapt to you: speed, memory, attention, flexibility, problem solving and language.',c:'c1',i:'Bg',acts:[
 {id:'workout',t:'Daily workout',d:'A few games, one after another. How many depends on your daily time.',run:workout},
 {id:'trail',t:'Word Trail',area:'wordfind',icon:'W',d:'Guess the word. Symbols show which letters are right.',run:o=>wordTrail(o,false)},
 {id:'speed',t:'Quick look',area:'speed',icon:'✦',d:'A shape and a star flash by.',run:speedDrill},
 ...GAMES.filter(G=>!G.hide).map(G=>({id:G.id,t:G.t,area:G.area,icon:G.icon,d:G.d,run:o=>playGame(o,G)}))]},
es:{n:'Languages',s:'Learn a few words at a time, put them into short phrases, then read real sentences.',c:'c2',i:'Lg',acts:[
 {id:'words',t:'Word builder',d:'Learn this unit’s eight core words, then practise them as cards.',run:o=>wordBuilder(o)},
 {id:'phrases',t:'Phrase builder',d:'Build short phrases from word tiles. Get 3 of 4 right to open the next unit.',run:o=>phraseBuilder(o)},
 {id:'esvocab',t:'More vocabulary',d:'Everyday words, with cards that bring back the ones you miss.',run:o=>flash(o,st.lang)},
 {id:'eslevel',t:'Level check',d:'Already know some? Eight sentences, from easy to harder, show where to start. Beginners can skip this.',show:()=>!!L().lvl,run:esLevel},
 {id:'essent',t:'Understand sentences',d:'Pick the right meaning of real-world sentences.',run:esSent}]},
en:{n:'Advanced English',s:'Richer vocabulary, reading, and the precise word for what you mean.',c:'c3',i:'En',acts:[
 {id:'precise',t:'The precise word',d:'Choose the word that says exactly what you mean.',run:precise},
 {id:'envocab',t:'Advanced vocabulary',d:'Cards with everyday examples that bring back the ones you miss.',run:o=>flash(o,'en')},
 {id:'read',t:'Reading',d:'A short passage and three questions.',run:reading},
 {id:'sharpen',t:'Sharpen a sentence',d:'Rewrite a vague sentence into clear English.',run:sharpen}]},
coach:{n:'Speaking practice',s:'Small talk, storytelling, clear explanations and listening. Say your answer out loud (nobody hears it but you), then check yourself.',c:'c4',i:'Sp',acts:[
 ...COACH.map((c,k)=>({id:'coach'+k,work:c[5]!=='all',t:c[1],d:c[0]+' · '+c[4]+' seconds',show:()=>coachVisible(c),run:o=>coachDrill(o,c)})),
 ...LISTEN.map((l,k)=>({id:'listen'+k,t:'Listening: '+l[2],d:'Show '+l[3]+' you’ve understood what they said.',run:o=>listenDrill(o,l)}))]}};
const ORDER=['mind','es','en'];
const GOAL_OF={mind:'brain',es:'lang',en:'en'};
const myDesks=()=>{const d=ORDER.filter(m=>hasGoal(GOAL_OF[m])&&(m!=='es'||myLangs().length));return d.length?d:ORDER.filter(m=>m!=='es'||myLangs().length)};
const shown=a=>!a.show||a.show();
function esTitle(){const l=myLangs();return l.length===1?LG[l[0]].name:l.length===2?LG[l[0]].name+' & '+LG[l[1]].name:'Languages'}

/* ---------- navigation ---------- */
const ICONS={
 today:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 15l2.5 2.5L16 13"/></svg>',
 brain:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/></svg>',
 learn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6.5C5.5 5 8.5 5 12 7c3.5-2 6.5-2 9-.5V19c-2.5-1.5-5.5-1.5-9 .5-3.5-2-6.5-2-9-.5z"/><path d="M12 7v12.5"/></svg>',
 me:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>'};
const MOD_ICON={mind:ICONS.brain,es:ICONS.learn,en:ICONS.learn,coach:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>'};
const TABS=[['today','Today'],['brain','Brain'],['learn','Learn'],['me','Me']];
const TAB_OF={today:'today',check:'brain',checkup:'brain',mind:'brain',brain:'brain',learn:'learn',es:'learn',en:'learn',coach:'learn',me:'me',settings:'me','settings-text':'me','settings-remind':'me',about:'me',privacy:'me',science:'me',feedback:'me',install:'me',backup:'me'};
const TITLES={today:'Today',check:'Daily warm-up',checkup:'Starting point and check-ins',mind:'Brain games',brain:'Brain games',learn:'Learn',es:'Languages',en:'Advanced English',coach:'Speaking practice',me:'Me',settings:'Settings','settings-text':'Settings','settings-remind':'Settings',about:'About',privacy:'Privacy and safety',science:'About the science',feedback:'Send feedback',backup:'Keep my progress safe',install:'Install on your phone',welcome:'Welcome'};
function nav(tab){$('#tabs').innerHTML=TABS.map(([k,t])=>`<li><a href="#${k}"${tab===k?' aria-current="page"':''}>${ICONS[k]}<span>${t}</span></a></li>`).join('')}
function route(){run++;wkRun=false;quietNow=false;$('#toast').classList.remove('show');setIngame(false);$('#app').classList.remove('acting');if(booted&&isPlaying())endPlay();const v0=(location.hash||'#today').slice(1),v=v0==='coach'?'learn':v0;
  if(!me.onboarded&&v!=='install'){document.body.classList.add('no-tabs');onboarding();return}
  document.body.classList.remove('no-tabs');
  const tab=TAB_OF[v]||'today';nav(tab);
  if(v==='mind'||v==='brain')modView('mind');else if(MODS[v])modView(v);else if(v==='check')checkView();else if(v==='checkup')checkupView();
  else if(v==='learn')learnView();else if(v==='me')meView();else if(v==='settings'||v==='settings-text'||v==='settings-remind')settingsView(v);else if(v==='about')aboutView();else if(v==='privacy')privacyView();else if(v==='science')scienceView();else if(v==='feedback')feedbackView();else if(v==='backup')backupView();else if(v==='install')installView();else home();
  document.title=(TITLES[v]||'Today')+' · Cerebral Dojo';
  window.scrollTo(0,0);focusHeading()}
function focusHeading(){if(!booted)return;const h=$('#app h1');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}}
let booted=false;
function findAct(id){for(const m of ORDER){const a=MODS[m].acts.find(x=>x.id===id);if(a)return{m,a}}return null}
const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
function suggest(m){
  const p=st.review&&st.review.plan&&st.review.plan[WD[new Date().getDay()]];
  if(p){const hit=p.map(findAct).find(x=>x&&x.m===m&&shown(x.a));if(hit)return hit.a}
  if(m==='mind')return MODS.mind.acts[0];
  if(m==='es'){const lg=st.lang;if(!st.units[lg]&&!st.best.phrases){const didWords=st.log.some(l=>l.act==='words');return MODS.es.acts.find(x=>x.id===(didWords?'phrases':'words'))}}
  const a=MODS[m].acts.filter(shown);const n=Math.floor(Date.now()/864e5);return a[n%a.length]}
function weekCount(k){let n=0;for(let i=0;i<7;i++){const h=st.habits[dayKey(i)];if(h&&h.includes(k))n++}return n}
/* Weekly habit summary: for each of the last 7 days, how many of the habits were ticked. Text only, so it does not rely on colour. */
const HABIDS=()=>HAB.map(h=>h[0]);
function habWeek(){
  const ids=HABIDS(),days=Array.from({length:7},(_,k)=>{const dk=dayKey(6-k);return{dk,n:((st.habits[dk]||[]).filter(x=>ids.includes(x))).length}});
  const act=days.filter(x=>x.n).length;
  return`<p id="habsum"><b>${act} of 7 days</b> with at least one habit ticked.</p><ul class="habdays">${days.map(x=>{const wd=new Date(x.dk+'T12:00:00').toLocaleDateString(undefined,{weekday:'short'});return`<li class="${x.n?'on':''}"><span>${esc(wd)}</span><b>${x.n}</b><span class="sr"> of ${ids.length} habits on ${esc(wd)}</span></li>`}).join('')}</ul>`}
const fmtTime=t=>{const [h,m]=String(t||'09:00').split(':').map(Number);return new Date(2000,0,1,h||0,m||0).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})};
const remindLine=()=>{const p=P();return`<p class="note" id="remindln">Daily reminder time: <b>${esc(fmtTime(p.remind))}</b>. ${p.remindAt?'You added it to your phone on '+niceDate(p.remindAt)+'.':'Your phone sends it once you add it.'} <a href="#settings-remind">${p.remindAt?'Change time or see the steps':'Add a phone reminder'}</a></p>`};
function ruleReview(){
  const desks=myDesks(),w=st.log.filter(l=>l.d>=dayKey(6)),cnt=Object.fromEntries(desks.map(m=>[m,w.filter(l=>l.mod===m).length]));
  const low=desks.slice().sort((a,b)=>cnt[a]-cnt[b])[0];
  const plan={};WD.forEach((d,k)=>{plan[d]=desks.map(m=>{const a=MODS[m].acts.filter(shown);return(m==='mind'&&k%2?a[0]:a[(k+desks.indexOf(m))%a.length]).id})});
  return{summary:`${w.length} session${w.length===1?'':'s'} in the last 7 days. ${m2n(low)} had the least practice, so it comes first more often this week. A little of everything is the aim.`,focus:'A short session each day, a bit of every area, and Quick look every other day.',plan,habits:`Moved for 10 minutes or more on ${weekCount('aer')} of 7 days this week.`,at:dayKey(),auto:true}}
const m2n=m=>m==='es'?esTitle():MODS[m].n;
/* A starting point or check-in that was stopped part-way keeps its finished sections (st.part). */
function partCount(){const p=st.part;if(!p||dayDiff(p.d,dayKey())>7)return 0;const k=checkupState().kind;if(k==='wait'||p.kind!==k)return 0;return Object.keys(p.skills).length}
const startLabel=()=>{const k=checkupState().kind;return partCount()?'Continue your starting point':k==='base'?'Take your starting point (about 10 minutes)':k==='month'?'Your monthly check-in is ready':'Starting point and check-ins'};
function home(){
  const d=dayKey(),td=st.days[d]||{},desks=myDesks(),withCheck=hasGoal('brain')||!P().goals.length,nm=P().name.trim();
  const items=[];
  const short=P().minutes===5;
  const warm={label:short?'Daily warm-up (optional)':'Daily warm-up · 5 minutes',t:st.tests[d]?'Done for today. Nice work':short?'Six quick activities, if you have time':'Six quick activities to get going',done:!!st.tests[d],href:'#check',ico:'c0',icon:ICONS.today,opt:short};
  if(withCheck&&!short)items.push(warm);
  desks.forEach(m=>{const a=suggest(m);let t=a.t;if(a.id==='workout'){const s=wkState();t=s.all?'Daily workout: all '+wkText(s.N)+' played':s.dn?'Daily workout: '+s.dn+' of '+s.N+' games played':'Daily workout: '+wkText(s.N)}
    items.push({label:m2n(m),t,done:deskDone(m,a),go:m+'|'+a.id,ico:MODS[m].c,icon:MOD_ICON[m]})});
  if(withCheck&&short)items.push(warm);
  const req=items.filter(x=>!x.opt),total=req.length,nDone=req.filter(x=>x.done).length,todo=req.filter(x=>!x.done),optTodo=items.filter(x=>x.opt&&!x.done);
  const showInstall=me.firstDone&&!me.installDismissed&&!isStandalone();
  const active=Array.from({length:28},(_,k)=>{const x=st.days[dayKey(27-k)];return x?Object.values(x).reduce((a,b)=>a+b,0):0});
  const r=getResume(),pc=partCount(),ck=checkupState().kind;
  const act=x=>x.href?`<a class="btn gbtn" href="${x.href}" aria-label="Start ${esc(x.label)}">Start</a>`:`<button class="gbtn" data-go="${x.go}" aria-label="Start ${esc(x.t)}">Start</button>`;
  let main,rest=[...todo,...optTodo];
  if(pc&&!isPlaying())main=`<div class="maincard" id="partb"><div class="k">${ck==='base'?'Your starting point':'Your monthly check-in'}</div><div class="t">${pc} of 8 sections done and saved</div><button class="gbtn" id="partc">Continue where I was</button></div>`;
  else if(r&&!isPlaying()&&!(r.checkup&&pc))main=`<div class="maincard" id="resume"><div class="k">Pick up where you left off?</div><div class="t">You were in the middle of ${r.checkup?'your starting point':r.check?'the daily warm-up':(r.wk&&wkResumable(r)?'the daily workout: ':'')+esc((findAct(r.id)||{a:{t:'a game'}}).a.t)}.</div><p>It will start again from the beginning.</p><div class="acts"><button class="gbtn" id="rsc">Continue</button><button class="gbtn" id="rsf">Start fresh</button></div></div>`;
  else if(todo.length){const x=todo[0];rest=[...todo.slice(1),...optTodo];main=`<div class="maincard"><div class="k">${esc(x.label)}</div><div class="t">${esc(x.t)}</div>${act(x)}</div>`}
  else main=`<div class="maincard"><div class="t">All done for today</div><p>Nice work. See you tomorrow.</p><a class="btn gbtn" href="#brain">Play a brain game</a></div>`;
  const row=x=>`<div class="row"><span class="ico ${x.ico}" aria-hidden="true">${x.icon}</span><div><div class="k">${esc(x.label)}</div><div class="t">${esc(x.t)}</div></div>${x.done?`<span class="done">✓ Done</span>`:x.href?`<a class="btn cta" href="${x.href}" aria-label="Start ${esc(x.label)}">Start</a>`:`<button class="pri" data-go="${x.go}" aria-label="Start ${esc(x.t)}">Start</button>`}</div>`;
  const nSm=2,small=rest.slice(0,nSm),later=rest.slice(nSm),doneItems=items.filter(x=>x.done);
  $('#app').innerHTML=`<h1>${nm?'Hello, '+esc(nm):'Today'}</h1>
  <p class="sub">What to do now: start with the first card.</p>
  ${me.timeNote?`<div class="banner" id="timenote" role="status"><p><b>Your daily time is now ${normMinutes(P().minutes)} minutes: ${wkCount()} games a day.</b> Change it on <a href="#me">Me</a>.</p><div class="acts"><button id="timeok">OK</button></div></div>`:''}
  ${main}
  ${fbDue()?`<div class="banner" id="fbp" style="margin-top:1rem"><h2>How is it going?</h2><p>Three quick questions help us.</p><div class="acts"><a class="btn cta" href="#feedback" id="fbgo">Give feedback</a><button id="fbnot">Not now</button><button id="fboff">Don’t ask again</button></div></div>`:''}
  ${(ck==='base'||ck==='month'||pc)&&me.firstDone?`<p class="linkrow"><a href="#checkup">${startLabel()}</a></p>`:''}
  ${needBackup()?`<p class="linkrow"><a href="#backup">Back up your progress</a> <span class="note">${me.lastBackup?daysAgo(me.lastBackup)+' since your last backup':'No backup yet'}</span></p>`:''}
  ${small.length?`<div class="plan" style="margin-top:.8rem">${small.map(row).join('')}</div>`:''}
  <details class="fold" id="more"><summary>More: week plan, habits and reminders</summary>
  <p class="note">${new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})} · ${nDone} of ${total} done today. Your daily time is ${normMinutes(P().minutes)} minutes. <a href="#me">Change it on Me</a>.</p>
  ${later.length||doneItems.length?`<div class="plan">${[...later,...doneItems].map(row).join('')}</div>`:''}
  ${(()=>{const n=nudgeFor();return n?`<div class="banner" id="nudge" style="margin-top:1rem"><h2>This week, try something new: ${esc(n.it[0])}</h2><p>${esc(n.it[1])} Trying something new is a good way to keep your mind busy.</p><div class="acts"><a class="btn cta" href="${n.it[2]}">Try it</a><button id="nudgex">Not now</button></div></div>`:''})()}
  ${showInstall?`<div class="banner" id="instb" style="margin-top:1rem"><h2>Put Cerebral Dojo on your home screen</h2><p>Open it with one tap, like any app. On iPhones it also helps keep your progress safe. About 30 seconds.</p><div class="acts"><a class="btn cta" href="#install">Show me how</a><button id="instx">Not now</button></div></div>`:''}
  <section class="stage"><div class="hd"><h2>This week’s plan</h2><span class="note">${st.review?'Made '+esc(st.review.at):'Not made yet'}</span></div>
   ${st.review?`<p id="rvS"></p><div class="tip"><b>This week:</b> <span id="rvF"></span></div><p class="note" id="rvH"></p>`:'<p>After a few sessions, tap below for a weekly plan. It looks at what you’ve practised and gives every area a turn.</p>'}
   <div class="acts"><button class="cta" id="rvB">${st.review?'Update my plan':'Make my plan'}</button></div></section>
  ${remindLine()}
  <section class="habcard" id="habcard" aria-labelledby="habh"><h2 id="habh">Weekly habit card</h2><p class="note" style="margin:.1rem 0 .3rem">Tick what you did today. Last 7 days, ending today.</p>${why('habits')}
   <div class="opts">${HAB.map(h=>{const on=(st.habits[d]||[]).includes(h[0]);return`<button class="hab" data-h="${h[0]}" aria-pressed="${on}">${h[1]}<br><span class="note">${weekCount(h[0])} of 7 days</span></button>`}).join('')}</div>
   <div id="habwk">${habWeek()}</div>
   <p class="note">Optional: hearing, eyesight and blood pressure checks are worth keeping up to date. If it has been a while, you could book them with your doctor, optician or pharmacy.</p></section>
  <section><div class="hd"><h2>Last four weeks</h2><span class="note">Days in a row: ${streakNow()}</span></div>
   <div class="heat" role="img" aria-label="Active on ${active.filter(Boolean).length} of the last 28 days">${active.map((n,k)=>`<i class="${n?'on':''}" title="${dayKey(27-k)}: ${n}"></i>`).join('')}</div></section></details>`;
  $('#app').querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const[m,id]=b.dataset.go.split('|');goAct(m,id,'today')});
  if(st.review){const r=st.review;$('#rvS').textContent=r.summary||'';$('#rvF').textContent=r.focus||'';$('#rvH').textContent=r.habits||''}
  $('#rvB').onclick=()=>{st.review=ruleReview();save();home();$('#more').open=true;toast('Plan updated');$('#rvB').focus()};
  const pcb=$('#partc');if(pcb)pcb.onclick=()=>{location.hash='#checkup';setTimeout(()=>{const b=$('#cu');if(b)b.click()},60)};
  const rc=$('#rsc');if(rc){rc.onclick=()=>{if(r.checkup)location.hash='#checkup';else if(r.check)location.hash='#check';else if(r.wk&&wkResumable(r)){wkAuto=r.id;goAct('mind','workout','list')}else goAct('mind',r.id,'list')};$('#rsf').onclick=()=>{try{localStorage.removeItem(RESUME_KEY)}catch(e){}home()}}
  const tk=$('#timeok');if(tk)tk.onclick=()=>{me.timeNote=false;saveMe();$('#timenote').remove();focusHeading()};
  const nx=$('#nudgex');if(nx)nx.onclick=()=>{const d=new Date();d.setDate(d.getDate()+7);me.nudgeHide=d.toLocaleDateString('en-CA');saveMe();$('#nudge').remove()};
  {const fb=fbDue();const a=$('#fbgo'),b=$('#fbnot'),c=$('#fboff');if(a)a.onclick=()=>{me.fb.n=fb;saveMe()};if(b)b.onclick=()=>{me.fb.n=fb;saveMe();$('#fbp').remove();focusHeading()};if(c)c.onclick=()=>{me.fb.off=true;me.fb.n=fb;saveMe();$('#fbp').remove();focusHeading()}}
  const ix=$('#instx');if(ix)ix.onclick=()=>{me.installDismissed=true;saveMe();$('#instb').remove()};
  $('#app').querySelectorAll('.hab').forEach(b=>b.onclick=()=>{const h=st.habits[d]=st.habits[d]||[],k=b.dataset.h;const i=h.indexOf(k);i<0?h.push(k):h.splice(i,1);
    const ds=Object.keys(st.habits).sort();if(ds.length>60)delete st.habits[ds[0]];save();
    b.setAttribute('aria-pressed',String(i<0));b.querySelector('.note').textContent=weekCount(k)+' of 7 days';$('#habwk').innerHTML=habWeek()});
}
const LEGACY={span:'Digit span',stroop:'Colour clash',seq:'Number patterns',switch:'Rule switch'};
function actName(m,id){if(id==='check')return'Daily warm-up';if(id==='find')return'Word Finding (retired)';if(LEGACY[id])return LEGACY[id];const a=MODS[m]&&MODS[m].acts.find(x=>x.id===id);return a?a.t:id}
function modView(m){
  setIngame(false);$('#app').classList.remove('acting');
  const M=MODS[m],title=m==='es'?esTitle():M.n;
  if(m==='es'&&!myLangs().includes(st.lang))st.lang=myLangs()[0]||'es';
  const crumb=m==='mind'?'':`<a class="crumb" href="#learn">‹ Learn</a>`;
  if(m==='mind')$('#app').innerHTML=`<h1>${M.n}</h1><p class="sub">Choose a brain game or the daily warm-up.</p><div id="stage"></div>`+arcadeHTML();
  else if(m==='es'&&!myLangs().length)$('#app').innerHTML=`${crumb}<h1>Languages</h1><p class="sub">You haven’t picked a language yet.</p><a class="btn cta" href="#settings">Choose a language</a><div id="stage"></div><div id="list"></div>`;
  else $('#app').innerHTML=`${crumb}<h1>${title}</h1><p class="sub">${M.s}</p>${why(m)}<div id="stage"></div>
  ${m==='coach'?`<p class="note">Work drills picked for: <b>${esc((WORK_TYPES.find(w=>w[0]===P().work)||WORK_TYPES[5])[1])}</b>. <a href="#settings">Change</a></p>`:''}
  <div class="grid" id="list">${M.acts.filter(shown).sort((x,y)=>(y.work?1:0)-(x.work?1:0)).map(a=>`<div class="card"><h3>${a.t}</h3>${a.work?'<span class="note"><b>For your work</b></span>':''}<p>${a.d}</p>
   ${st.best[a.id]!=null?`<span class="note">Best: ${esc(st.best[a.id])}</span>`:''}
   <button class="go pri" data-a="${a.id}" aria-label="Start ${esc(a.t)}">Start</button></div>`).join('')}</div>`;
  $('#list').querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>openAct(m,b.dataset.a));
  const jg=$('#jumpg');if(jg)jg.onclick=()=>{const h=$('#allg');h.scrollIntoView({block:'start'});h.focus({preventScroll:true})};
  if(m==='es'&&myLangs().length){const ls=myLangs(),lv=st[L().lvl];
    $('#stage').insertAdjacentHTML('beforebegin',`<div class="acts" style="margin:-.4rem 0 1rem">${ls.length>1?ls.map(k=>`<button class="lsw ${st.lang===k?'pri':''}" data-l="${k}" aria-pressed="${st.lang===k}" lang="${k}">${LG[k].native}</button>`).join(''):''}<span class="note">${L().name}: unit ${st.units[st.lang]+1} of ${UNITS[st.lang].length} · ${lv?LEVEL_NAMES[lv]+' level':'beginner path'}</span></div>${L().native2?`<p class="note" style="margin:-.5rem 0 .8rem">${NATIVE_NOTE}</p>`:''}`);
    $('#app').querySelectorAll('.lsw').forEach(b=>b.onclick=()=>{st.lang=b.dataset.l;save();modView('es');$('.lsw[aria-pressed="true"]')?.focus()})}
}
const wkResumable=r=>{const w=st.wk;return !!(w&&w.d===dayKey()&&w.ids.includes(r.id)&&!w.done.includes(r.id))};
const isGameAct=id=>GAMES.some(g=>g.id===id);
function openAct(m,id,from){
  const a=MODS[m].acts.find(x=>x.id===id);if(!a||!$('#stage'))return;run++;wkRun=false;
  $('#list').style.display='none';$('#app').classList.add('acting');setIngame(true);document.body.classList.toggle('bare',isGameAct(id)||id==='trail'||id==='speed'||id==='workout');
  const s=$('#stage');s.className=id==='workout'?'stage wkst':'stage';s.innerHTML=`<div class="acthd"><button class="back" aria-label="Back to ${m==='mind'?'all games':(m==='es'?esTitle():MODS[m].n)}">‹ Back</button><h2 tabindex="-1" id="acth">${a.t}</h2></div>${isGameAct(id)||id==='trail'||id==='speed'?'':`<p class="note actnote" style="margin:0 0 .7rem">${a.d}</p>`}<div id="body"></div>`;
  s.querySelector('.back').onclick=()=>guardLeave(()=>{run++;endPlay();modView(m);focusHeading()});
  a.run({el:$('#body'),m,id,tok:run,from:from||'list'});window.scrollTo(0,0);$('#acth').focus({preventScroll:true});
}
function goAct(m,id,from){const t=m==='mind'?'#brain':'#'+m;
  if(location.hash===t||(m==='mind'&&location.hash==='#mind'))openAct(m,id,from);
  else{location.hash=t;setTimeout(()=>openAct(m,id,from),0)}}
const alive=o=>o.tok===run&&document.body.contains(o.el);
/* One landing rule after any activity: Next / Go again / Back to Brain (Brain activities always go back to Brain). */
function nextStep(o){
  const d=dayKey();
  if(o.from==='today'){const td=st.days[d]||{},withCheck=hasGoal('brain')||!P().goals.length;
    if(withCheck&&!st.tests[d]&&P().minutes!==5)return{label:'Next: Daily warm-up',href:'#check'};
    for(const m of myDesks()){const a=suggest(m);if(deskDone(m,a)||m===o.m)continue;return{label:'Next: '+a.t,m,id:a.id}}
    return{none:'All done today. Nice work.'}}
  const list=MODS[o.m].acts.filter(x=>shown(x)&&x.id!=='workout'&&(o.m!=='mind'||x.area)),i=list.findIndex(x=>x.id===o.id);
  if(i>=0&&i<list.length-1)return{label:'Next: '+list[i+1].t,m:o.m,id:list[i+1].id};
  return{none:o.m==='mind'?'That was the last game in the list.':'That was the last one in this list.'}}
function finish(o,score,xp,msg){if(!alive(o))return;quietNow=false;record(o.m,o.id,score,xp);
  if(o.onDone){o.el.insertAdjacentHTML('beforeend',`<div class="acts"><button class="gbtn solid cont">Continue workout</button></div>`);o.el.querySelector('.cont').onclick=o.onDone;return}
  const nx=nextStep(o),brain=o.m==='mind';
  o.el.insertAdjacentHTML('beforeend',`<p class="note savednote" role="status">${msg?`<b${o.msgLang?` lang="${o.msgLang}"`:''}>${esc(msg)}</b> `:''}<span class="sec">✓ Saved on this phone.</span></p><div class="acts fin">${nx.label?(nx.href?`<a class="btn cta nextb" href="${nx.href}">${esc(nx.label)}</a>`:`<button class="cta nextb">${esc(nx.label)}</button>`):`<span class="note">${esc(nx.none)}</span>`}<button class="again">Go again</button><a class="btn" href="${brain?'#brain':'#learn'}">${brain?'Back to Brain':'Back to Learn'}</a></div>`);
  o.el.querySelector('.again').onclick=()=>openAct(o.m,o.id,o.from);
  const nb=o.el.querySelector('button.nextb');if(nb)nb.onclick=()=>goAct(nx.m,nx.id,o.from);
  (o.el.firstElementChild||o.el).scrollIntoView({block:'start'})}

/* ---------- daily check ---------- */
const DOM=[['rt','Reaction'],['speed','Speed of seeing'],['mem','Short-term memory'],['att','Focus'],['flex','Switching'],['lang','Words']];
const cl=x=>Math.max(0,Math.min(100,Math.round(x)));
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
function checkView(){
  setIngame(false);
  const d=dayKey(),ks=Object.keys(st.tests).sort(),today=st.tests[d];
  $('#app').innerHTML=`<a class="crumb" href="#brain">‹ Brain</a><h1>Daily warm-up</h1><p class="sub keep">Six quick activities to get going. About 5 minutes. There is no score to beat.</p>
  <div id="stage"></div>
  <div id="cv"><div class="stage" style="margin-top:0">${today?`<h2>Warm-up done for today</h2><p class="note">Nice work. Do it again for practice if you like. Only the first one each day counts.</p><div class="acts"><button id="go">Practise again</button></div>`:`<h2>Today’s warm-up is ready</h2><p class="note${ks.length?'':' keep'}">${ks.length?ks.length+' warm-up'+(ks.length>1?'s':'')+' so far.':'Take your time. Nothing here can be failed.'}</p><div class="acts"><button class="cta" id="go">Start the warm‑up</button></div>`}</div>
  <p class="note" style="margin-top:1rem">You will do: reaction, quick look, number memory, arrow focus, rule switch and words. For your progress, use your starting point and monthly check-ins.</p>${why('check')}
  <p class="note">This is practice, not a medical test. If you are ever worried about your memory, talk to your doctor.</p>
  <p><a class="btn" href="#checkup">Starting point and monthly check-ins</a></p></div>`;
  $('#go').onclick=runCheck;
}
/* Built-in 3x4 number pad, used wherever digits are typed. Shown at once; the phone's own keyboard is kept away
   (readonly + inputmode none) and a physical keyboard still works (digits, Backspace, Enter). */
function numPad(host,o){return new Promise(res=>{
  host.innerHTML=`<form class="padf" autocomplete="off"><label for="npans">${esc(o.label||'Type the number')}</label><input id="npans" class="padans" readonly inputmode="none" autocomplete="off" aria-live="polite"><div class="pad" role="group" aria-label="Number pad">${[1,2,3,4,5,6,7,8,9].map(k=>`<button type="button" data-n="${k}">${k}</button>`).join('')}<button type="button" class="kw" data-del aria-label="Delete the last digit">Delete</button><button type="button" data-n="0">0</button><button type="submit" class="cta kw">Check</button></div></form>`;
  const f=host.querySelector('form'),inp=f.querySelector('input'),add=d=>{if(inp.value.length<(o.max||12))inp.value+=d},del=()=>{inp.value=inp.value.slice(0,-1)};
  f.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>add(b.dataset.n));f.querySelector('[data-del]').onclick=del;
  f.addEventListener('keydown',e=>{if(/^\d$/.test(e.key)){e.preventDefault();add(e.key)}else if(e.key==='Backspace'||e.key==='Delete'){e.preventDefault();del()}});
  f.onsubmit=e=>{e.preventDefault();res(inp.value.replace(/\D/g,''))};
  inp.focus({preventScroll:true})})}
async function runCheck(){
  const tok=++run;$('#cv').style.display='none';const s=$('#stage');s.className='stage playing';startPlay({check:true});$('#app').classList.add('acting');quietNow=true;s.scrollIntoView({block:'start'});
  s.innerHTML='<div class="acthd"><button class="back">← Cancel</button></div><div id="body"></div>';s.querySelector('.back').onclick=()=>guardLeave(()=>{run++;endPlay();checkView()});
  const el=$('#body'),ok=()=>tok===run,R={};
  const head=(n,t)=>`<div class="prog"><span>Warm-up ${n} of 6</span><span>${t}</span></div>`;
  const intro=(n,title,txt)=>new Promise(r=>{el.innerHTML=`<div class="prog"><span>Warm-up ${n} of 6</span></div><h2>${title}</h2><p>${txt}</p><div class="acts"><button class="cta" id="rdy">I’m ready</button></div>`;$('#rdy').onclick=()=>r();$('#rdy').focus()});
  const pick=(q,opts,two)=>new Promise(r=>{el.innerHTML=q+`<div class="opts${two?' two':''}">${opts.map((o,k)=>`<button data-k="${k}">${o}</button>`).join('')}</div><p class="fbline"></p>`;el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>r(+b.dataset.k))});
  await intro(1,'Reaction','Wait until the box says <b>Tap!</b> Then tap it fast. You do this 5 times.');if(!ok())return;
  // 1 reaction
  const rts=[];
  for(let i=0;i<5;i++){if(!ok())return;
    el.innerHTML=head(1,'Reaction '+(i+1)+' / 5')+`<p class="note pr">Tap when it says <b>Tap!</b></p><button class="rx" id="rx">Wait…</button>`;
    const v=await new Promise(res=>{let go=false,t0=0;const b=$('#rx');const tm=setTimeout(()=>{go=true;b.classList.add('go');b.textContent='Tap!';t0=performance.now()},rnd(1200,3200));
      b.onclick=()=>{if(!go){clearTimeout(tm);b.textContent='A little early. Wait for Tap!';b.onclick=null;setTimeout(()=>res(null),1000);return}b.onclick=null;res(performance.now()-t0)}});
    if(v==null)i--;else rts.push(v)}
  rts.sort((a,b)=>a-b);R.rtMs=Math.round(rts[2]);R.rt=cl((600-R.rtMs)/3.5);
  await intro(2,'Quick look','A shape and a star flash. Pick the shape, then tap where the star was.');if(!ok())return;
  // 2 speed
  let ms=500;const POS=[0,1,2,3,5,6,7,8];
  for(let i=0;i<8;i++){if(!ok())return;const sh=Math.random()<.5?'●':'◆',star=POS[rnd(0,7)];
    el.innerHTML=head(2,'Quick look '+(i+1)+' / 8')+`<p class="gq pr">Look at the middle.</p><div class="gzone"><div class="sg">${Array.from({length:9},(_,k)=>`<div>${k===4?'+':''}</div>`).join('')}</div></div>`;
    await sleep(600);if(!ok())return;el.querySelector('.sg').innerHTML=Array.from({length:9},(_,k)=>`<div>${k===4?sh:k===star?'★':''}</div>`).join('');
    await sleep(ms);if(!ok())return;el.querySelector('.sg').innerHTML=Array.from({length:9},()=>'<div class="mask"></div>').join('');await sleep(250);if(!ok())return;
    el.innerHTML=head(2,'Quick look '+(i+1)+' / 8')+`<p class="gq pr">Which shape was it?</p><div class="gzone"><div class="opts two"><button data-k="0">● Circle</button><button data-k="1">◆ Diamond</button></div></div>`;const c=await new Promise(r=>el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>r(+b.dataset.k)));if(!ok())return;
    el.innerHTML=head(2,'Quick look '+(i+1)+' / 8')+`<p class="gq pr">Where was the star?</p><div class="gzone"><div class="sg">${Array.from({length:9},(_,k)=>k===4?'<div></div>':`<button data-p="${k}" aria-label="Position ${k+1}"></button>`).join('')}</div></div>`;
    const p=await new Promise(r=>el.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>r(+b.dataset.p)));
    ms=(['●','◆'][c]===sh&&p===star)?Math.max(40,ms*.8):Math.min(1000,ms*1.2)}
  R.speedMs=Math.round(ms);R.speed=cl((600-ms)/5.4);
  quietNow=false;
  await intro(3,'Number memory','Watch the numbers, one at a time. Then type them in the same order.');if(!ok())return;
  // 3 memory
  let len=3,best=2,miss=0;
  while(miss<2&&len<=10){if(!ok())return;const ds=Array.from({length:len},()=>rnd(0,9));
    el.innerHTML=head(3,len+' digits')+'<div class="big" id="dig">Ready</div>';await sleep(700);
    for(const x of ds){if(!ok())return;$('#dig').textContent=x;await sleep(750);$('#dig').textContent='';await sleep(200)}
    if(!ok())return;
    el.innerHTML=head(3,len+' digits')+'<div id="np"></div>';
    const a=await numPad($('#np'),{label:'Type the numbers in order',max:12});if(!ok())return;
    if(a===ds.join('')){best=len;len++;miss=0}else miss++}
  R.span=best;R.mem=cl((best-3)/6*100);
  await intro(4,'Arrow focus','Look only at the <b>middle</b> arrow. Tap Left or Right to match it.');if(!ok())return;
  // 4 attention, 5 flexibility
  let hit=0,tm=[];
  const respond=async(k,right,msg,nextTxt)=>{el.querySelectorAll('[data-k]').forEach(b=>{b.disabled=true;if(+b.dataset.k===right)b.classList.add('right')});
    const good=k===right;if(!good)el.querySelector(`[data-k="${k}"]`).classList.add('wrong');showFb(el,good,msg,nextTxt);await sleep(good?FB_RIGHT:FB_WRONG);return good};
  for(let i=0;i<12;i++){if(!ok())return;const left=Math.random()<.5,dir=left?'←':'→',fl=Math.random()<.5?dir:(left?'→':'←');
    fadeIn(el);el.innerHTML=head(4,'Arrow '+(i+1)+' / 12')+`<p class="note pr" style="text-align:center">Which way is the <b>middle</b> arrow?</p><div class="flank">${fl}${fl}${dir}${fl}${fl}</div><div class="opts two"><button data-k="0">← Left</button><button data-k="1">Right →</button></div><p class="fbline"></p>`;
    const t0=performance.now();const k=await new Promise(r=>el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>r(+b.dataset.k)));tm.push(performance.now()-t0);if(await respond(k,left?0:1,'it was '+(left?'Left ←':'Right →'),i<11?'Next: question '+(i+2)+' of 12':'Next: warm-up 5 of 6'))hit++;if(!ok())return}
  R.attMs=Math.round(avg(tm));R.att=cl(hit/12*100*Math.min(1,Math.max(0,(1600-R.attMs)/1000)));
  await intro(5,'Rule switch','Answer the question above the number.</p><p>Low is 1 to 4. High is 6 to 9.');if(!ok())return;
  hit=0;tm=[];
  for(let i=0;i<12;i++){if(!ok())return;const par=Math.random()<.5,n=[1,2,3,4,6,7,8,9][rnd(0,7)],L=par?['Odd','Even']:['Low','High'],right=par?(n%2?0:1):(n<5?0:1);
    fadeIn(el);el.innerHTML=head(5,'Rule switch '+(i+1)+' / 12')+`<p class="pr pr2" style="text-align:center;font-weight:700;color:${par?'var(--c1)':'var(--c2)'};margin:8px 0 0">${par?'Odd or even?':'Low (1–4) or high (6–9)?'}</p><div class="big">${n}</div><div class="opts two">${L.map((t,k)=>`<button data-k="${k}">${t}</button>`).join('')}</div><p class="fbline"></p>`;
    const t0=performance.now();const k=await new Promise(r=>el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>r(+b.dataset.k)));tm.push(performance.now()-t0);if(await respond(k,right,'it was '+L[right],i<11?'Next: question '+(i+2)+' of 12':'Next: warm-up 6 of 6'))hit++;if(!ok())return}
  R.flexMs=Math.round(avg(tm));R.flex=cl(hit/12*100*Math.min(1,Math.max(0,(2200-R.flexMs)/1300)));
  await intro(6,'Words','Four short questions about words. Pick the answer you think is right. A good guess is fine.');if(!ok())return;
  // 6 language
  const lq=lg=>{const ps=UNITS[lg].slice(0,st.units[lg]+1).flatMap(u=>u.p),all=UNITS[lg].flatMap(u=>u.p),p=ps[rnd(0,ps.length-1)];const q=mkq(`${LG[lg].name}: what does “${p[1]}” mean?`,p[0],shuffle(all.filter(x=>x[0]!==p[0])).slice(0,2).map(x=>x[0]));q.html=`${LG[lg].name}: what does “<span lang="${lg}">${esc(p[1])}</span>”${p[2]?` (${esc(p[2])})`:''} mean?`;return q};
  const wl=shuffle(myLangs()).slice(0,2);
  const qs=[...wl.map(lq),...shuffle(PRECISE).slice(0,4-wl.length).map(p=>mkq(p[0],p[1][p[2]],p[1].filter((_,k)=>k!==p[2])))];
  hit=0;for(const[i,q]of qs.entries()){if(!ok())return;const k=await pick(head(6,'Words '+(i+1)+' / 4')+`<p class="qbox">${q.html||esc(q.q)}</p>`,q.o.map(esc));if(!ok())return;if(await respond(k,q.a,'it was '+q.o[q.a],i<3?'Next: question '+(i+2)+' of 4':'Your results are next'))hit++}
  R.lang=cl(hit/4*100);
  if(!ok())return;
  R.total=cl(avg(DOM.map(([k])=>R[k])));
  endPlay();quietNow=false;const first=!st.tests[dayKey()];if(first)st.tests[dayKey()]={done:1};
  const ks=Object.keys(st.tests).sort();if(ks.length>365)delete st.tests[ks[0]];
  if(first)record('mind','check',R.total,25);else save();
  checkView();window.scrollTo(0,0);
}

/* ---------- starting point and monthly check-in (MG-19) ---------- */
const CHECK_GAME={memory:'shop',shortmem:'snap',reasoning:'next',spatial:'turn',attention:'crowd',wordfind:'words',maths:'sums'};
const SPEED_TRIAL={trial(el,lvl,S,done){const sh=['●','▲','■','◆'],t=rnd(0,3);el.innerHTML='<div class="sym">+</div>';
  setTimeout(()=>{el.innerHTML=`<div class="sym">${sh[t]}</div>`;setTimeout(()=>{el.innerHTML='<div class="sym">…</div>';setTimeout(()=>{
    el.innerHTML=`<p class="gq">Which shape did you see?</p><div class="opts ans2">${sh.map((x,i)=>`<button data-i="${i}" aria-label="${['circle','triangle','square','diamond'][i]}">${x}</button>`).join('')}</div>`;
    el.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const ok=+b.dataset.i===t;el.querySelectorAll('[data-i]').forEach(x=>{x.disabled=true;if(+x.dataset.i===t)x.classList.add('right')});if(!ok)b.classList.add('wrong');done(ok,undefined,'it was the '+['circle','triangle','square','diamond'][t])})},250)},130)},700)}};
const CHECK_LVL=3,BAND=20;
const sameDays=()=>{const l=st.checks.length?st.checks[st.checks.length-1].d:st.base?st.base.d:'';return l};
function checkupState(){
  if(!st.base)return{kind:'base'};
  const last=sameDays(),since=dayDiff(last,dayKey());
  return since>=28?{kind:'month'}:{kind:'wait',days:28-since,last}}
const CB=8,CM=5;
function pooled(sk,n){return Object.keys(sk).reduce((a,k)=>a+Math.round(sk[k]/100*n),0)}
function checkZ(c,base){const nb=Object.keys(base.skills).length*CB,nc=Object.keys(c.skills).length*CM,xb=pooled(base.skills,CB),xc=pooled(c.skills,CM),pb=xb/nb,pc=xc/nc,pp=(xb+xc)/(nb+nc),se=Math.sqrt(Math.max(pp*(1-pp),.01)*(1/nb+1/nc));return(pc-pb)/se}
function overallLabel(c,base){const z=checkZ(c,base);return z>=1.64?'A little higher':z<=-1.64?'A little lower':'Steady'}
function lowerCheck(c,base){return checkZ(c,base)<=-1.64}
const baseWord=pct=>pct>=75?'Strong':pct>=50?'Good':'Building';
const lvlHTML=w=>`<span class="lvl"><span class="mk" aria-hidden="true">${w==='Strong'?'●●●':w==='Good'?'●●○':'●○○'}</span>${w}</span>`;
const nextCheckText=()=>{const l=sameDays()||dayKey(),d=new Date(l+'T12:00');d.setDate(d.getDate()+28);return d.toLocaleDateString(undefined,{day:'numeric',month:'long'})};
function skillRows(sk,isB){return AREAS.map(([k,n])=>{const v=sk[k]||0;return`<div class="skill"><div class="prog"><span style="color:var(--ink);font-weight:700">${n}</span><span>${isB?lvlHTML(baseWord(v)):`<b>${Math.round(v/20)} of 5</b>`}</span></div><div class="bar" role="img" aria-label="${n}: ${isB?baseWord(v):Math.round(v/20)+' of 5'}"><i style="width:${Math.max(4,v)}%"></i></div></div>`}).join('')}
function checkupView(){
  setIngame(false);
  const S=checkupState(),done=st.base,pc=partCount(),name=S.kind==='base'?'starting point':'check-in';
  let h=`<a class="crumb" href="#brain">‹ Brain</a><h1>Starting point and check-ins</h1><div id="stage"></div><div id="cv">`;
  if(S.kind==='base'||S.kind==='month'){
    h+=`<div class="stage" style="margin-top:0"><h2>${S.kind==='base'?'Your starting point':'Your monthly check-in is ready'}</h2>`;
    if(pc)h+=`<p><b>✓ ${pc} of 8 sections ${pc===1?'is':'are'} done and saved.</b></p><div class="acts"><button class="cta" id="cu">Continue where I was</button><button id="cs">Start again</button></div>`;
    else h+=`<p>${S.kind==='base'?'About 10 minutes. No pass or fail.':'About 5 minutes, with fresh questions.'}</p><div class="acts"><button class="cta" id="cu">${S.kind==='base'?'Start':'Start the check-in'}</button></div>`;
    h+=`<p class="note">${S.kind==='base'?'First a short practice, then 8 short sections. ':''}You can stop any time. Finished sections are saved.</p></div>`}
  else h+=`<div class="stage" style="margin-top:0"><h2>All up to date</h2><p>Your next check-in opens on ${nextCheckText()} (in ${S.days} day${S.days===1?'':'s'}). There is no need to do more.</p></div>`;
  h+=`<p class="sub">Your starting point shows where you are today. Once a month, a short check-in compares you only with yourself. It is not a medical test.</p>`;
  if(done){const all=[{d:done.d,skills:done.skills,b:1},...st.checks];
    h+=`<section><h2>Your results so far</h2>${all.slice().reverse().map(c=>{const isB=!!c.b;return`<div class="stage" style="margin-top:.6rem"><b>${isB?'Starting point':'Check-in'} · ${niceDate(c.d)}</b>${skillRows(c.skills,isB)}${isB?'':`<p><b>All together, compared with your starting point: ${overallLabel(c,done)}</b></p>`}</div>`}).join('')}
    <p class="note">One answer either way is normal. “Steady” means within the normal ups and downs of any day. Results change with sleep, mood and health, and a short check can vary a lot. This is not a medical test. If you are ever worried about your memory, talk to your doctor.</p></section>`;
    const n=st.checks.length;if(n>=2&&lowerCheck(st.checks[n-1],done)&&lowerCheck(st.checks[n-2],done))h+=`<div class="banner"><h2>A gentle note</h2><p>Scores go up and down with sleep, mood and health. If you are ever worried about your memory, it is a good idea to talk to your doctor.</p></div>`}
  h+='</div>';$('#app').innerHTML=h;const b=$('#cu');if(b)b.onclick=()=>runCheckup(S.kind,false);const c2=$('#cs');if(c2)c2.onclick=()=>askDlg('Start again?',(pc===1?'Your finished section is saved on this phone. If you start again, it will be removed.':'Your '+pc+' finished sections are saved on this phone. If you start again, they will be removed.'),'Start again','Keep what I have',()=>runCheckup(S.kind,true))}
const SECTION_LINE={speed:'A shape flashes in the middle. Pick the shape you saw.',memory:'Remember a shopping list. Then tap every item that was on it.',shortmem:'Shapes appear one at a time. Is each the same as the last?',reasoning:'Numbers follow a pattern. Pick the one that comes next.',spatial:'Is the right-hand one just turned round? Or is it a mirror image?',attention:'One character is different. Tap it.',wordfind:'Read the question. Tap the word that matches: the meaning, a word that means the same, or a word that means the opposite.',maths:'Is the answer to each sum right? Tap Yes or No.'};
/* One question box: the question area on top and a feedback line that always keeps its place. */
const mkHolder=()=>{const h=document.createElement('div');h.innerHTML='<div class="trialhost"></div><p class="fbline"></p>';return h};
const fbDone=(holder,res,nextTxt)=>(v,pts,msg)=>{if(v==null){res(null);return}showFb(holder,v,msg,nextTxt);setTimeout(()=>res(v),v?FB_RIGHT:FB_WRONG)};
async function runCheckup(kind,fresh){
  const tok=++run;$('#cv').style.display='none';const s=$('#stage');s.className='stage playing';startPlay({checkup:true});$('#app').classList.add('acting');s.scrollIntoView({block:'start'});
  s.innerHTML='<div class="acthd"><button class="back">← Stop for now</button></div><div id="body"></div>';
  s.querySelector('.back').onclick=()=>guardLeave(()=>{run++;endPlay();checkupView();if(partCount())toast('Your finished sections are saved.')});
  const el=$('#body'),ok=()=>tok===run,N=kind==='base'?8:5;
  if(fresh||!partCount()||st.part.kind!==kind){st.part={kind,d:dayKey(),skills:{}};save()}
  const skills=Object.assign({},st.part.skills);
  const cont=(h,label)=>new Promise(r=>{el.innerHTML=h+`<div class="acts"><button class="cta" id="cc">${label||'Continue'}</button></div>`;fadeIn(el);$('#cc').onclick=r;$('#cc').focus({preventScroll:true})});
  if(kind==='base'&&!Object.keys(skills).length){
    await cont('<h2>First, a short practice</h2><p>These three questions do not count. They just show you how it works.</p>');if(!ok())return;
    for(let i=0;i<3;i++){const G=GAMES.find(g=>g.id==='sums'),h=mkHolder();el.innerHTML='<div class="prog"><span>Practice</span><span>'+(i+1)+' of 3</span></div>';el.appendChild(h);fadeIn(h);await new Promise(res=>G.trial(h.firstChild,1,{},fbDone(h,res,i<2?'Next practice question':'Now the first section')));if(!ok())return}
  }
  let idx=0;
  for(const [k,name] of AREAS){idx++;if(k in skills)continue;
    quietNow=k==='speed';
    await cont(`<div class="prog"><span>Part ${idx} of 8</span><span>${name}</span></div><h2>${name}</h2><p>${SECTION_LINE[k]}</p><p class="note">${N} short questions. Take your time.</p>`,'I’m ready');if(!ok())return;
    const G=k==='speed'?SPEED_TRIAL:GAMES.find(g=>g.id===CHECK_GAME[k]),S={};let right=0,n=0;
    while(n<N){if(!ok())return;const holder=mkHolder();el.innerHTML=`<div class="prog"><span>${name}</span><span>${n+1} of ${N}</span></div>`;el.appendChild(holder);fadeIn(holder);
      const r=await new Promise(res=>G.trial(holder.firstChild,CHECK_LVL,S,fbDone(holder,res,n+1<N?`Next: question ${n+2} of ${N}`:'Section done')));if(!ok())return;
      if(r==null)continue;n++;if(r)right++}
    skills[k]=Math.round(right/N*100);st.part.skills=Object.assign({},skills);save()}
  endPlay();
  if(kind==='base')st.base={d:dayKey(),skills};else{st.checks.push({d:dayKey(),skills});st.checks=st.checks.slice(-24)}
  st.part=null;record('mind','checkup',null,30);save();checkupFinish(kind,skills)}
/* Finish screen: results at the top, words with a mark and a bar, then the next check-in date. */
function checkupFinish(kind,skills){
  setIngame(false);const base=kind==='base';
  $('#app').innerHTML=`<a class="crumb" href="#brain">‹ Brain</a><div class="fin"><h1>${base?'Well done. That is your starting point.':'Well done. Your check-in is saved.'}</h1>
  <p class="sub">✓ Saved on this phone. ${base?'It is only ever compared with you.':'One answer either way is normal.'}</p>
  <div class="acts"><a class="btn cta" href="#brain">Back to Brain</a><a class="btn" href="#me">See my skills profile</a></div>
  ${skillRows(skills,base)}
  ${base?'':`<p><b>All together, compared with your starting point: ${overallLabel(st.checks[st.checks.length-1],st.base)}</b></p>`}
  <p><b>Your next check-in opens on ${nextCheckText()}.</b> There is no need to do more before then.</p>
  <div class="acts"><a class="btn cta" href="#brain">Back to Brain</a><a class="btn" href="#me">See my skills profile</a></div></div>`;
  document.title='Your results · Cerebral Dojo';window.scrollTo(0,0);focusHeading()}

/* ---------- Word Trail (MG-22): an original daily word game ---------- */
const TRAIL=[
[['bake','to cook bread or cakes in an oven'],['bell','it rings to get your attention'],['bird','it has feathers and wings'],['boat','a small craft with oars or a sail'],['book','pages bound together that you read'],['cake','a sweet treat for a birthday'],['coat','a warm outer garment you wear when it is cold'],['door','you open it to enter a room'],['farm','where crops grow and animals live'],['fish','it has fins and gills and swims'],['gate','a door in a fence or wall outside'],['hill','a small mountain'],['lamp','it gives light on a table'],['moon','it shines in the night sky'],['nest','where a bird lays eggs'],['rain','water falling from clouds'],['road','cars drive along it'],['ship','a large boat'],['soup','a warm meal in a bowl'],['tree','it has a trunk and leaves']],
[['apple','a crunchy fruit that grows on trees and is baked in pies'],['bread','you slice it for toast'],['brush','you use it to tidy your hair'],['chair','you sit on it'],['clock','it ticks on a wall and tells you the time'],['cloud','it floats in the sky and brings rain'],['dance','move to music'],['dream','what you see while asleep'],['earth','the planet we live on'],['field','a large open area of grass'],['fruit','an orange is one'],['glass','you drink from it'],['grape','small, round and grows in bunches'],['heart','it pumps blood'],['house','a place to live'],['lemon','a sour yellow fruit'],['mouse','a small animal that likes cheese'],['music','songs and tunes you listen to'],['plate','a flat dish you eat dinner from'],['river','water flowing to the sea'],['smile','it shows you are happy'],['table','a flat top on legs, where you sit to eat'],['uncle','your parent’s brother'],['water','the clear liquid that comes from a tap']],
[['bridge','you cross a river on it'],['butter','you spread it on bread'],['candle','it gives light and melts as it burns'],['carpet','it covers a floor'],['garden','where flowers and vegetables grow'],['ginger','a spicy root used in cooking'],['island','land with water all around it'],['jacket','a short coat'],['kitten','a baby cat'],['ladder','you climb it to reach high places'],['market','where people buy fruit and vegetables'],['orange','a fruit with the same name as a colour'],['pencil','you write with it, and can rub it out'],['pillow','you rest your head on it in bed'],['pocket','a small bag sewn into clothes'],['rabbit','it has long ears and hops'],['spring','the season after winter'],['summer','the warmest season'],['teapot','you pour tea from it'],['window','you look through it and it lets in light']]];
function trailWord(lvl,practice){
  const T=TRAIL[lvl<=3?0:lvl<=7?1:2];
  if(!practice){const n=Math.floor(new Date(dayKey()+'T12:00').getTime()/864e5);return T[n%T.length]}
  return T[rnd(0,T.length-1)]}
function trailFeedback(word,g){
  const res=Array(g.length).fill('x'),left={};
  for(let i=0;i<g.length;i++){if(g[i]===word[i])res[i]='r';else left[word[i]]=(left[word[i]]||0)+1}
  for(let i=0;i<g.length;i++){if(res[i]==='x'&&left[g[i]]>0){res[i]='e';left[g[i]]--}}
  return res}
function wordTrail(o,practice){
  const gs=st.games.trail=st.games.trail||{lvl:1,best:0,hist:[]};const away=awayAdjust(gs,dayKey());if(away)save();
  const today=dayKey(),playedToday=gs.hist.some(h=>h.d===today);
  const [word,clue]=trailWord(gs.lvl,practice||playedToday),W=word.length,MAX=6;
  let guesses=[],cur='',over=false,note='';startPlay({m:'mind',id:'trail'});document.body.classList.add('trailing');
  const cells=(g,r)=>[...g].map((c,i)=>`<span class="tc t${r[i]}"><b>${c.toUpperCase()}</b><i aria-hidden="true">${r[i]==='r'?'✓':r[i]==='e'?'○':'✗'}</i><span class="sr">${c.toUpperCase()}: ${r[i]==='r'?'right place':r[i]==='e'?'in the word, wrong place':'not in the word'}. </span></span>`).join('');
  const LEG=document.documentElement.dataset.compact?'✓ right place · ○ wrong place · ✗ not in the word':`Guess the word. You have ${MAX} tries. ✓ right place · ○ wrong place · ✗ not in the word`;
  /* The six rows are always on screen, so the board and the typing box never move. */
  const draw=()=>{
    const rows=Array.from({length:MAX},(_,ri)=>{const g=guesses[ri];
      return g?`<div class="tl">${cells(g,trailFeedback(word,g))}</div>`:`<div class="tl" aria-hidden="true">${Array.from({length:W},(_,ci)=>`<span class="tc tn${ri===guesses.length?' cur':''}${ri===guesses.length&&cur[ci]?' typed':''}">${ri===guesses.length&&cur[ci]?'<b>'+cur[ci].toUpperCase()+'</b>':''}</span>`).join('')}</div>`}).join('');
    const lg=guesses.length?trailFeedback(word,guesses[guesses.length-1]):null,a=lg?lg.filter(x=>x==='r').length:0,e=lg?lg.filter(x=>x==='e').length:0;
    o.el.innerHTML=`${away?'<p class="note">Welcome back. We started a bit easier.</p>':''}<div class="prog"><span>Try ${Math.min(guesses.length+1,MAX)} of ${MAX}<span class="sec"> · ${W} letters</span></span></div><p class="gq clue tr trc" role="status">${guesses.length>=3?`<b>${practice||playedToday?'Practice clue':'Clue'}:</b> ${esc(clue)}`:`<b>No clue yet.</b> Find the ${W}-letter word from the marks. A clue appears after your third try.`}</p><div class="trail" role="group" aria-label="Your guesses">${rows}</div><span class="sr" role="status">${lg?`Last guess: ${a} in the right place, ${e} in the word but in the wrong place.`:''}</span>
    <div class="kb" role="group" aria-label="Letter keys">${['qwertyuiop','asdfghjkl'].map(r=>`<div class="kr">${[...r].map(c=>`<button type="button" data-k="${c}">${c.toUpperCase()}</button>`).join('')}</div>`).join('')}<div class="kr"><button type="button" class="kw" data-k="enter"${cur.length===W?'':' disabled'}>Guess</button>${[...'zxcvbnm'].map(c=>`<button type="button" data-k="${c}">${c.toUpperCase()}</button>`).join('')}<button type="button" class="kw" data-k="del" aria-label="Delete last letter">⌫</button></div></div><p class="note" id="tm" role="status">${note||LEG}</p>`;
    note='';
    o.el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>press(b.dataset.k))};
  const press=k=>{if(over||!o.el.isConnected)return;
    if(k==='del'){cur=cur.slice(0,-1);draw();return}
    if(k==='enter'){if(cur.length!==W)return;const g=cur;cur='';guesses.push(g);const win=g===word;
      if(win||guesses.length>=MAX)return fin(win);draw();return}
    if(/^[a-z]$/.test(k)&&cur.length<W){cur+=k;draw()}};
  const onKey=e=>{if(over||!o.el.isConnected){document.removeEventListener('keydown',onKey);return}if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key==='Backspace'?'del':e.key==='Enter'?'enter':e.key.toLowerCase();if(k==='del'||k==='enter'||/^[a-z]$/.test(k)){e.preventDefault();press(k)}};
  document.addEventListener('keydown',onKey);
  const fin=win=>{if(over)return;over=true;document.removeEventListener('keydown',onKey);endPlay();
    const n=guesses.length,acc=win?Math.max(.65,1-(n-1)*.07):.4,dl=applyLevel(gs,acc,10,dayKey());
    gs.hist.push({d:dayKey(),score:win?(MAX+1-n)*10:0,acc:+acc.toFixed(2),lvl:gs.lvl-dl});gs.hist=gs.hist.slice(-20);gs.best=Math.max(gs.best||0,win?(MAX+1-n)*10:0);
    /* Result: the finished word (right letters marked), a short line, then the buttons. */
    const prev=guesses.map(g=>`<div class="tl">${cells(g,trailFeedback(word,g))}</div>`).join('');
    o.el.innerHTML=`<div class="trail" role="group" aria-label="Your guesses">${prev}${win?'':`<div class="tl">${cells(word,Array(W).fill('r'))}</div>`}</div><div class="tip" role="status"><b>${win?'You found it in '+n+' '+(n===1?'try':'tries')+'. Well done.':'The word was '+word.toUpperCase()+'. Nicely tried.'}</b><span class="sec"><br>${levelNote(gs,dl)}</span></div>`;
    finish(o,win?(MAX+1-n)*10:0,10+Math.round(acc*15),win?'Word found.':'Good effort.');
    const ag=o.el.querySelector('.again');if(ag){ag.textContent='One more word';ag.onclick=()=>{wordTrail(o,true)}}};
  draw()}

/* ---------- skills profile (MG-20) ---------- */
function skillHist(k){return MODS.mind.acts.filter(g=>g.area===k).flatMap(g=>((st.games[g.id]||{}).hist||[])).sort((a,b)=>a.d.localeCompare(b.d))}
function sparkline(k){
  const h=skillHist(k).slice(-12),W=240,H=56,P=6,bs=st.base?st.base.skills[k]/100:null;
  if(h.length<2&&bs==null)return'';
  const x=i=>P+(h.length<2?0:i*(W-2*P)/(h.length-1)),y=v=>H-P-v*(H-2*P);
  return`<svg viewBox="0 0 ${W} ${H}" class="spark" role="img" aria-label="Your recent sessions${bs!=null?', with your starting point as a dotted line':''}">${bs!=null?`<line x1="${P}" x2="${W-P}" y1="${y(bs)}" y2="${y(bs)}" stroke="currentColor" stroke-dasharray="4 4" opacity=".6"/>`:''}${h.length>1?`<polyline fill="none" stroke="var(--accent)" stroke-width="3" points="${h.map((v,i)=>x(i)+','+y(v.acc)).join(' ')}"/>${h.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v.acc)}" r="3" fill="var(--accent)"/>`).join('')}`:''}</svg>`}
function skillsProfile(){
  const b=st.base,last=st.checks.length?st.checks[st.checks.length-1]:null,nb=Object.keys(b?b.skills:{}).length;
  return`<section id="profile"><h2>Your skills profile</h2>
  <div class="legend"><p style="margin:0"><b>Where you began</b> is your starting point (8 questions per skill). <b>Now</b> is your latest check-in (5 questions per skill). One answer either way is normal, so look at the pattern over time. You are only ever compared with yourself.</p></div>
  ${b?'':`<p>Your profile fills in when you take your starting point. <a href="#checkup">${startLabel()}</a></p>`}
  ${AREAS.map(([k,n])=>{const bv=b?b.skills[k]:null,nv=last?last.skills[k]:null;return`<div class="skill"><div class="prog"><span style="color:var(--ink);font-weight:700">${n}</span></div>
   <dl class="pf"><dt>Where you began</dt><dd>${bv==null?'Not taken yet':lvlHTML(baseWord(bv))+' · '+Math.round(bv/12.5)+' of 8'}</dd><dt>Now</dt><dd>${nv==null?'Not yet. Your first check-in opens '+(b?'on '+nextCheckText():'after your starting point'):Math.round(nv/20)+' of 5'}</dd></dl>${sparkline(k)}</div>`}).join('')}
  ${b&&last?`<div class="skill"><div class="prog"><span style="color:var(--ink);font-weight:700">All together</span><span><b>${overallLabel(last,b)}</b></span></div><p class="note" style="margin:.2rem 0 0">Your latest check-in compared with your starting point.</p></div>`:''}
  <p class="note">Solid line: your recent game sessions. Dotted line: your starting point. <a href="#checkup">Starting point and check-ins</a></p></section>`}

/* ---------- speed booster ---------- */
function speedDrill(o){
  let ms=st.adj.speed||500,i=0,ok=0,last='',lastOk=true;const N=16,POS=[0,1,2,3,5,6,7,8];
  const grid=f=>`<div class="sg">${Array.from({length:9},(_,k)=>f(k)).join('')}</div>`;
  /* Every screen of a round has the same parts in the same places: counter, prompt, grid area, result of the last round. */
  const frame=(r,prompt,body)=>`<div class="prog"><span>Round ${i+1} of ${N}</span><span>${r}</span></div><p class="gq pr">${prompt}</p><div class="gzone">${body}</div><p class="fbline ${last?lastOk?'okl':'badl':''}">${last}</p>`;
  const next=async()=>{if(!alive(o))return;
    if(i>=N){endPlay();st.adj.speed=Math.round(ms);{const gq=st.games.speed=st.games.speed||{lvl:0,best:0,hist:[]};gq.hist.push({d:dayKey(),score:0,acc:+(ok/N).toFixed(2),lvl:0});gq.hist=gq.hist.slice(-20)}save();o.el.innerHTML=`<div class="big sm">${secs(ms)} s</div><p style="text-align:center">${ok} of ${N} fully right. Your flash time is now ${secs(ms)} seconds. Shorter means faster.</p>`;finish(o,Math.round(ms),12+ok,'Quick look done.');return}
    const sh=Math.random()<.5?'●':'◆',star=POS[rnd(0,7)],fl=`Flash: ${secs(ms)} s`;
    o.el.innerHTML=frame(fl,'Look at the middle.',grid(k=>`<div>${k===4?'+':''}</div>`));
    await sleep(700);if(!alive(o))return;
    o.el.querySelector('.sg').innerHTML=Array.from({length:9},(_,k)=>`<div>${k===4?sh:k===star?'★':''}</div>`).join('');
    await sleep(ms);if(!alive(o))return;
    o.el.querySelector('.sg').innerHTML=Array.from({length:9},()=>'<div class="mask"></div>').join('');
    await sleep(250);if(!alive(o))return;
    o.el.innerHTML=frame('Step 1 of 2','Which shape?','<div class="opts two"><button data-s="●">● Circle</button><button data-s="◆">◆ Diamond</button></div>');
    const c=await new Promise(r=>o.el.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>r(b.dataset.s)));if(!alive(o))return;
    o.el.innerHTML=frame('Step 2 of 2','Where was the star?',grid(k=>k===4?'<div></div>':`<button data-p="${k}" aria-label="Position ${k+1}"></button>`));
    const p=await new Promise(r=>o.el.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>r(+b.dataset.p)));if(!alive(o))return;
    const right=c===sh&&p===star;if(right){ok++;ms=Math.max(40,ms*.85)}else ms=Math.min(1000,ms*1.15);
    last=right?'✓ Both right':'✗ Not quite: '+(c!==sh&&p!==star?'shape and star':c!==sh?'check the shape':'check the star');lastOk=right;say(last);
    i++;next()};
  o.el.innerHTML=`<div class="intro plain"><p>A shape and a star flash for a moment. Pick the shape, then tap where the star was.</p><p class="note">${N} rounds, about 2 minutes.</p><div class="acts"><button class="cta" id="b">Begin</button></div>${why('speed')}</div>`;
  quietNow=true;$('#b').onclick=()=>{startPlay({m:'mind',id:'speed'});next()};
}

/* ---------- flashcards ---------- */
const NATIVE_NOTE='Lessons are written by Cerebral Dojo and have not yet been checked by a native speaker.';
const LG={es:{name:'Spanish',native:'Español',S:ESS,V:ESV,lvl:'esLevel',bravo:'¡Bien hecho!'},fr:{name:'French',native:'Français',S:FRS,V:FRV,lvl:'frLevel',bravo:'Bravo !'},
 tl:{name:'Tagalog',native:'Tagalog',S:TLS,V:TLV,lvl:'',bravo:'Magaling!',native2:1,mix:1},ko:{name:'Korean',native:'한국어',S:KOS,V:KOV,lvl:'',bravo:'잘했어요!',native2:1,mix:1}};
const L=()=>LG[LG[st.lang]?st.lang:'es'];
function unitPicker(o,cb){const lg=st.lang,u=st.units[lg];
  o.el.innerHTML=`<p>${L().name}: choose a unit. Get 3 of 4 phrases right in a unit to open the next one.</p><div class="opts">${UNITS[lg].map((x,k)=>`<button data-u="${k}" ${k>u?'disabled':''}>${k+1}. ${x.n}${k<u?' ✓ passed':k===u?' (current)':' (locked)'}</button>`).join('')}</div>`;
  o.el.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>cb(+b.dataset.u))}
function wordBuilder(o){unitPicker(o,k=>{const lg=st.lang,U=UNITS[lg][k],G=LG[lg];
  o.el.innerHTML=`<h3>Unit ${k+1}: ${U.n}</h3><p class="note">${G.mix?`Look at each ${U.rd?'letter':'word'} and say it out loud. Then practise them as cards.`:`First, see all ${U.w.length===8?'eight':U.w.length} words. Then practise them as cards.`}</p>${U.tip?`<p class="note">${esc(U.tip)}</p>`:''}<table class="wtab" style="width:100%;border-collapse:collapse;margin:10px 0">${U.w.map(w=>`<tr style="border-bottom:1px solid var(--line)"><td style="font-weight:700"><span lang="${lg}">${esc(w.w)}</span>${w.r?` <small class="rom">${esc(w.r)}</small>`:''}</td><td>${esc(w.m)}</td><td align="right">${speakBtn(w.w,lg)}</td></tr>`).join('')}</table><div class="acts"><button class="pri" id="pr">Practise these words</button></div>`;
  $('#pr').onclick=()=>{let deck=U.w;
    if(G.mix&&k>0){const bx=st.box[lg],prior=UNITS[lg].slice(0,k).filter(u=>!u.rd).flatMap(u=>u.w).map(w=>[w,bx[w.w]||0,Math.random()]).sort((a,b)=>a[1]-b[1]||a[2]-b[2]).slice(0,3).map(x=>x[0]);deck=[...U.w,...prior]}
    flash(o,lg,deck,()=>'Next: build phrases with these words.')}})}
function phraseBuilder(o){unitPicker(o,k=>{const lg=st.lang,U=UNITS[lg][k];let i=0,ok=0;const items=shuffle(U.p);
  const toks=s=>(s||'').split(/\s+/).map(t=>t.replace(/[¿?¡!,.]/g,'')).filter(Boolean),G=LG[lg],rm={};
  if(!U.rd)U.p.forEach(p=>{const a=toks(p[1]),b=toks(p[2]);if(b.length===a.length)a.forEach((t,j)=>{rm[t]=b[j]})});
  const next=()=>{if(!alive(o))return;
    if(i>=items.length){const pass=ok>=3;if(pass&&k===st.units[lg]&&k<UNITS[lg].length-1)st.units[lg]=k+1;
      o.el.innerHTML=`<div class="big">${ok}/${items.length}</div><p style="text-align:center">${pass?(k<UNITS[lg].length-1?'Unit passed. Unit '+(k+2)+' is unlocked.':'All '+UNITS[lg].length+' units done. Well done. Try Understand sentences and More vocabulary next.'):'Get 3 of 4 to pass. Review the words and try again.'}</p>`;o.msgLang=pass?lg:'';finish(o,ok,10+ok*3,pass?L().bravo:'Nearly there.');return}
    const [en,tg,rom]=items[i],want=toks(tg),pool=shuffle([...want,...shuffle([...new Set(U.p.filter(p=>p[1]!==tg).flatMap(p=>toks(p[1])).filter(w=>!want.includes(w)))]).slice(0,3)]);let built=[];
    const draw=()=>{o.el.innerHTML=`<div class="prog"><span>Unit ${k+1} · ${i+1} / ${items.length}</span><span>Correct ${ok}</span></div><p class="note phs">${U.rd?'Find the Hangul for:':'Say in '+G.name+':'}</p><p class="phq">${U.rd?esc(rom)+' · ':''}${esc(en)}</p>
      <div class="ans" lang="${lg}">${built.map((b,j)=>`<button class="tile on" data-r="${j}">${esc(pool[b])}${rm[pool[b]]?`<small class="rm">${esc(rm[pool[b]])}</small>`:''}</button>`).join('')||'<span class="note">Tap words below</span>'}</div>
      <div class="tiles" lang="${lg}">${pool.map((w,j)=>`<button class="tile" data-t="${j}" ${built.includes(j)?'disabled':''}>${esc(w)}${rm[w]?`<small class="rm">${esc(rm[w])}</small>`:''}</button>`).join('')}</div>
      <details class="note" style="margin-top:.6rem"><summary>Unit words</summary>${U.w.map(w=>`<span lang="${lg}">${esc(w.w)}</span> = ${esc(w.m)}`).join(' · ')}</details>
      <div class="acts"><button class="pri" id="ck" ${built.length?'':'disabled'}>Check</button></div><div class="fb" id="fb"></div>`;
      o.el.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{built.push(+b.dataset.t);draw()});
      o.el.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{built.splice(+b.dataset.r,1);draw()});
      $('#ck').onclick=()=>{const r=built.map(b=>pool[b]).join(' ').toLowerCase()===want.join(' ').toLowerCase();if(r)ok++;
        o.el.querySelectorAll('.tile').forEach(t=>t.disabled=true);$('#fb').innerHTML=(r?'✓ Correct: ':'✗ The answer: ')+`<span lang="${lg}">${esc(tg)}</span>${rom&&!U.rd?` (${esc(rom)})`:''}${G.mix?' Now say it out loud.':''}`;$('#fb').setAttribute('role','status');$('#fb').scrollIntoView({block:'nearest'});
        $('#ck').outerHTML=`${speakBtn(tg,lg)}<button class="pri" id="nx">Next</button>`;$('#nx').onclick=()=>{i++;next()};$('#nx').focus()}};
    draw()};
  next()})}
function flash(o,lang,custom,after){
  const bank=custom||(lang==='en'?ENV:LG[lang].V),box=st.box[lang];
  const deck=shuffle(bank).sort((a,b)=>(box[a.w]||0)-(box[b.w]||0)).slice(0,Math.max(10,custom?custom.length:10));let i=0,known=0;
  const show=()=>{if(!alive(o))return;if(i>=deck.length){const m=bank.filter(c=>(box[c.w]||0)>=3).length;o.el.innerHTML=`<div class="big">${known}/${deck.length}</div><p style="text-align:center">You know ${m} of ${bank.length} words well (right 3 times in a row).</p>`;finish(o,known,10+known,after?after():'Missed cards come back first next time.');return}
    const c=deck[i];
    o.el.innerHTML=`<div class="prog"><span>${i+1} / ${deck.length}</span><span>${box[c.w]?'Known '+box[c.w]+' in a row':'New card'}</span></div><div class="flash" id="fc" tabindex="0" role="button"><div class="w" lang="${lang}">${esc(c.w)}</div><div class="note">Tap to reveal</div></div><div class="acts" id="ac">${speakBtn(c.w,lang)}</div>`;
    const flip=()=>{$('#fc').innerHTML=`<div class="w" lang="${lang}">${esc(c.w)}</div>${c.r?`<div class="rom">${esc(c.r)}</div>`:''}<div style="font-size:1.1rem">${esc(c.m)}</div>${c.x?`<div class="note">${esc(c.x)}</div>`:''}`;
      $('#ac').innerHTML=`<button id="ag">Again</button><button class="pri" id="kn">I knew it</button>${speakBtn(c.x||c.w,lang)}`;
      $('#ag').onclick=()=>{box[c.w]=0;i++;save();show()};$('#kn').onclick=()=>{box[c.w]=Math.min(5,(box[c.w]||0)+1);known++;i++;save();show()}};
    $('#fc').onclick=flip;$('#fc').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();flip()}}};
  show();
}

/* ---------- multiple choice runner ---------- */
function mc(o,items,done){let i=0,ok=0;
  const next=()=>{if(!alive(o))return;if(i>=items.length){done(ok);return}const q=items[i];
    o.el.innerHTML=`<div class="prog"><span>${i+1} / ${items.length}</span><span>Correct ${ok}</span></div><p class="mcq"${q.lang?` lang="${q.lang}"`:''}>${esc(q.q)}</p>${q.extra||''}<div class="opts">${q.o.map((t,k)=>`<button data-k="${k}">${esc(t)}</button>`).join('')}</div><div class="fb" id="fb"></div><div class="acts" id="nx"></div>`;
    o.el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=+b.dataset.k;o.el.querySelectorAll('[data-k]').forEach(x=>{x.disabled=true;if(+x.dataset.k===q.a)x.classList.add('right')});
      if(k===q.a)ok++;else b.classList.add('wrong');$('#fb').textContent=(k===q.a?'✓ Right. ':'✗ Not quite. ')+(q.why||'');
      $('#nx').innerHTML='<button class="pri">Next</button>';$('#nx').firstChild.onclick=()=>{i++;next()};$('#nx').firstChild.focus({preventScroll:true});$('#nx').scrollIntoView({block:'nearest'})})};
  next()}
const mkq=(q,right,wrongs,why,extra,lang)=>{const o=shuffle([right,...wrongs]);return{q,o,a:o.indexOf(right),why,extra,lang}};
function esLevel(o){const G=L(),pick=['A1','A2','B1','B2'].flatMap(l=>shuffle(G.S.filter(s=>s[0]===l)).slice(0,2));
  mc(o,pick.map(s=>mkq(s[1],s[2],[s[3],s[4]],'','',st.lang)),ok=>{const lv=ok<=2?'A1':ok<=4?'A2':ok<=6?'B1':'B2';st[G.lvl]=lv;
    o.el.innerHTML=`<div class="big" style="font-size:clamp(1.8rem,8vw,3rem)">${LEVEL_NAMES[lv]}</div><p style="text-align:center">${ok} of 8 correct. Your ${G.name} level is saved.</p>`;finish(o,ok,15,'Level saved.')})}
function esSent(o){mc(o,shuffle(L().S).slice(0,8).map(s=>mkq(s[1],s[2],[s[3],s[4]],'Level: '+LEVEL_NAMES[s[0]],L().mix?`<div class="acts">${s[5]?`<span class="note rom">${esc(s[5])}</span>`:''}${speakBtn(s[1],st.lang)}</div>`:'',st.lang)),ok=>{o.el.innerHTML=`<div class="big">${ok}/8</div>`;finish(o,ok,10+ok,'Read them aloud once more. Saying words out loud can help them stick.')})}
function precise(o){mc(o,shuffle(PRECISE).slice(0,8).map(p=>mkq(p[0],p[1][p[2]],p[1].filter((_,k)=>k!==p[2]),p[3])),ok=>{o.el.innerHTML=`<div class="big">${ok}/8</div>`;finish(o,ok,10+ok,'Precision is a habit: notice one vague word in your next message.')})}
function reading(o){const k=((st.readIdx==null?-1:st.readIdx)+1)%READS.length;st.readIdx=k;save();const R=READS[k];
  o.el.innerHTML=`<h3 id="rt"></h3><p id="rx" style="max-width:65ch"></p><div class="acts"><button class="pri" id="go">I’ve read it</button></div>`;
  $('#rt').textContent=R.title;$('#rx').textContent=R.text;
  $('#go').onclick=()=>{const keep=`<details style="margin-bottom:.7rem"><summary>Passage</summary><p>${esc(R.text)}</p></details>`;
    const qs=R.qs.map(q=>{const ix=shuffle(q[1].map((_,i)=>i));return[q[0],ix.map(i=>q[1][i]),ix.indexOf(q[2])]});
    mc(o,qs.map(q=>({q:q[0],o:q[1],a:q[2],extra:keep})),ok=>{o.el.innerHTML=`<div class="big">${ok}/${qs.length}</div>`;finish(o,ok,10+ok*3,'Reading complete.')})}}
function sharpen(o){const p=SHARPEN[rnd(0,SHARPEN.length-1)];
  o.el.innerHTML=`<p>Rewrite this so it’s short, clear and specific. Make up any details you need.</p><blockquote class="tip" id="orig"></blockquote><label for="ta">Your version</label><textarea id="ta"></textarea><div class="acts"><button class="pri" id="ck">Compare</button></div><div class="fb" id="fb" role="status"></div>`;
  $('#orig').textContent=p[0];
  $('#ck').onclick=()=>{const a=$('#ta').value.trim();if(!a){$('#ta').focus();return}$('#ck').disabled=true;
    $('#fb').textContent='One strong version:\n'+p[1]+'\n\nCheck yours: does it say who, what and when? Did you cut every filler word?';finish(o,null,10,'Done.')}}

/* ---------- communication coach ---------- */
function timerUI(o,secs){let left=secs,iv=0;const el=o.el.querySelector('.timer');const b=o.el.querySelector('.tm');
  b.onclick=()=>{if(iv){clearInterval(iv);iv=0;b.textContent='Start timer';return}b.textContent='Stop';iv=setInterval(()=>{if(!alive(o)){clearInterval(iv);return}left--;el.textContent=(left<0?'+':'')+Math.floor(Math.abs(left)/60)+':'+String(Math.abs(left)%60).padStart(2,'0');el.style.color=left<0?'var(--bad)':''},1000)};return()=>{if(iv){clearInterval(iv);iv=0;b.textContent='Start timer'}}}
function coachForm(o,lead,label,secs,offline){
  o.el.innerHTML=lead+`<div class="acts"><span class="timer" role="timer" aria-label="Time">${Math.floor(secs/60)}:${String(secs%60).padStart(2,'0')}</span><button class="tm">Start timer</button></div>
   <div class="sec"><p class="note">Say it out loud first. Then, if you like, type the main points.</p><label for="ta">${label} (optional)</label><textarea id="ta"></textarea></div>
   <div class="acts"><button class="pri" id="ck">Check myself</button></div><div class="fb" id="fb" role="status"></div>`;
  const stopT=timerUI(o,secs);
  $('#ck').onclick=()=>{stopT();$('#ck').disabled=true;$('#fb').textContent=offline;finish(o,null,10,'Well done. Saying it out loud is the hard part.')}}
function coachDrill(o,c){
  coachForm(o,`<p class="cp">${esc(c[2])}</p><div class="tip"><b>A simple shape to follow:</b> ${esc(c[3])}</div>`,'Your answer',c[4],
    'Self-check:\n- Did your first sentence carry the point?\n- Did you follow the steps in order?\n- Could you cut a fifth of the words?\n- Did you end with a clear question, request or next step?')}
function listenDrill(o,l){
  coachForm(o,`<p class="note">${esc(l[0])} says:</p><blockquote class="tip cp">${esc(l[1])}</blockquote>
   <div class="tip"><b>A simple shape to follow:</b> say back what you heard in your own words, name the feeling, check you’ve got it right, then ask one open question. Don’t try to fix it yet.</div>`,'Your response',60,
    'Self-check:\n- Did you restate their main point in your own words?\n- Did you name the feeling (worn out, worried)?\n- Did you ask an open question instead of fixing it?')}

/* ---------- Learn tab ---------- */
function learnView(){
  const ls=myLangs(),n=m=>st.log.filter(l=>l.mod===m).length;
  const card=(m,title,desc,extra)=>`<a class="cardlink" href="#${m}"><div class="card"><h2 style="font-size:var(--fs-h3)">${title}</h2><p>${desc}</p><span class="note">${extra||n(m)+' session'+(n(m)===1?'':'s')}</span></div></a>`;
  $('#app').innerHTML=`<h1>Learn</h1><p class="sub">Languages and advanced English.</p>
  <div class="grid">${ls.length?card('es',esTitle(),'Core words, short phrases, then real sentences.',ls.map(l=>LG[l].name+': unit '+(st.units[l]+1)+' of '+UNITS[l].length).join(' · ')):card('es','Languages','You haven’t picked a language yet.','Choose one in Settings')}
  ${card('en','Advanced English','Precise words, richer vocabulary and reading.')}</div>`}

/* ---------- Me tab ---------- */
function meView(){
  const nm=P().name.trim(),sessions=st.log.filter(l=>l.act!=='workout').length,checks=Object.keys(st.tests).length,se=me.settings;
  $('#app').innerHTML=`<h1>${nm?esc(nm):'Me'}</h1><p class="sub">Your skills profile, settings and backup.</p>
  <p class="sumline"><b>${streakNow()}</b> ${streakNow()===1?'day':'days'} in a row · <b>${sessions}</b> ${sessions===1?'activity':'activities'} · <b>${checks}</b> ${checks===1?'warm-up':'warm-ups'}</p>
  <ul class="biglist"><li><a class="biglink" href="#settings-text">Text size</a></li><li><a class="biglink" href="#settings">Name and appearance</a></li><li><a class="biglink" href="#backup">Keep my progress safe</a></li><li><a class="biglink" href="#settings-remind">Reminders and goals</a></li><li><a class="biglink" href="#privacy">Privacy and safety</a></li><li><a class="biglink" href="#science">About the science</a></li><li><a class="biglink" href="#feedback">Send feedback</a></li><li><a class="biglink" href="#about">About Cerebral Dojo</a></li></ul>
  <section><h2>Game sounds and buzz</h2><p class="note" style="margin:.2rem 0 .4rem">Both are off until you switch them on. They only add to the mark and words, never replace them. You can also mute with the speaker button on any game screen.</p>
   <div class="setrow">${choice('checkbox','sound','1','Soft game sounds',se.sound)}</div>
   <div class="setrow">${canBuzz()?choice('checkbox','buzz','1','Buzz on answers (Android phones only)',se.buzz):`<label class="choice"><input type="checkbox" name="buzz" disabled><span>Buzz on answers (Android phones only)<small>Not available on this phone</small></span></label>`}</div></section>
  <section id="myremind"><h2>Daily reminder</h2><form id="remf" novalidate>${remindFields(P())}</form></section>
  <section id="dtime"><h2>Daily time</h2><fieldset><legend class="sr">Daily time</legend>${timeChoices(P())}</fieldset><p class="note" id="dtn" role="status">${dtNow()}</p></section>
  ${skillsProfile()}
  <ul class="list" style="margin-top:1.5rem"><li><a href="#install">${isStandalone()?'Installed on this phone ✓':'Install on your phone'}</a></li><li><a href="#check">Daily warm-up</a></li></ul>
  <section><h2>Your progress stays on this phone</h2><p>Cerebral Dojo has no account and no server. Your scores are kept in this browser on this device only. Nobody else can see them, including us.</p><p class="note">${me.lastBackup?'Last backup: '+daysAgo(me.lastBackup):'You have not made a backup yet.'}</p></section>
  <section><h2>Recent</h2>${st.log.length?`<ul class="log">${st.log.slice(0,8).map(l=>`<li><span>${esc(actName(l.mod,l.act))}</span><span>${l.score==null||l.act==='check'?'':esc(l.score)}</span><span>${niceDate(l.d)}</span></li>`).join('')}</ul>`:'<p class="note">Nothing yet. Start any activity and your progress saves by itself.</p>'}</section>`;
  const rf=$('#remf');rf.onsubmit=e=>e.preventDefault();
  rf.addEventListener('change',()=>{readForm(rf,P());saveMe();$('#remindst').textContent=remindState(P());refreshSteps(rf,P());toast('Saved')});
  rf.querySelector('.ics').onclick=()=>{readForm(rf,P());downloadIcs(P());saveMe();$('#remindst').textContent=remindState(P())};
  $('#app').querySelectorAll('input[name=minutes]').forEach(i=>i.onchange=()=>{if(!i.checked)return;P().minutes=normMinutes(i.value);saveMe();const r=syncWorkout();$('#dtn').textContent=dtNow(r);toast('Saved')});
  $('#app').querySelectorAll('input[name=sound],input[name=buzz]').forEach(i=>i.onchange=()=>{me.settings[i.name]=i.checked;saveMe();toast(i.checked?'On':'Off');if(i.name==='sound'&&i.checked)SFX.test();if(i.name==='buzz'&&i.checked)buzz()})}
/* Changing the daily time: if no game of today's workout has been played yet, rebuild it at the new length; otherwise leave it until tomorrow. */
const dtNow=r=>(r==null?'Now: ':'Saved. Now: ')+wkText(wkCount())+' a day.'+(r==null?' If you have already started today’s workout, it keeps its games until tomorrow.':r?' Today’s workout has been updated.':' Today’s workout keeps its games until tomorrow.');
function syncWorkout(){const w=st.wk;if(w&&w.d===dayKey()&&!w.done.length&&w.ids.length!==wkCount()){st.wk=null;save();return true}return false}
function aboutView(){
  $('#app').innerHTML=`<a class="crumb" href="#me">‹ Me</a><h1>About Cerebral Dojo</h1><p class="sub">Short daily training for your mind. Free, no ads, works offline.</p>
  <p>Cerebral Dojo has no account and no server. Everything stays on this phone, and only you can see it.</p>
  <p>The games and check-ins are for practice and for following your own progress over time. They are not a medical test and not medical advice, and no doctor or medical expert has reviewed the app. If you are ever worried about your memory, talk to your doctor.</p>
  <ul class="list"><li><a href="#privacy">Privacy and safety</a></li><li><a href="#science">About the science</a></li><li><a href="#feedback">Send feedback</a></li></ul>
  <p class="note">Version ${APP_VERSION}.</p>
  <p><button type="button" class="link" id="getlatest">Get the latest version</button></p><p class="note" id="glmsg" role="status">Your progress stays on this phone.</p>`;
  const gl=$('#getlatest');if(gl)gl.onclick=async()=>{const m=$('#glmsg');m.textContent='Checking…';try{if('serviceWorker' in navigator){const rs=await navigator.serviceWorker.getRegistrations();await Promise.all(rs.map(r=>r.unregister()))}if(window.caches){const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)))}m.textContent='Done. Reloading…';setTimeout(()=>location.reload(),600)}catch(e){m.textContent='Could not do that here. Close the page and open it again.'}}}

/* ---------- Privacy and safety (MG-15) ---------- */
function privacyView(){
  const addr=CONFIG.officialAddress,on=location.host===addr;
  $('#app').innerHTML=`<a class="crumb" href="#me">‹ Me</a><h1>Privacy and safety</h1><p class="sub">In plain words.</p>
  <section class="safe" aria-labelledby="pv1"><h2 id="pv1">Your information</h2><ul>
   <li><b>It stays on this phone.</b> Your scores, name and settings are saved in this browser, on this device only.</li>
   <li><b>No account.</b> No sign-up and no password.</li>
   <li><b>No server.</b> We have nowhere to keep your information, so we never see it.</li>
   <li><b>No tracking.</b> No ads and no counting of what you do.</li></ul></section>
  <section class="safe" aria-labelledby="pv2" style="margin-top:1rem"><h2 id="pv2">How the app is kept safe</h2><ul>
   <li><b>Secure link.</b> ${location.protocol==='https:'?'The address starts with <b>https://</b>, so the page can’t be changed on its way to you.':'The official address starts with <b>https://</b>, so the page can’t be changed on its way to you. This copy is not using it.'}</li>
   <li><b>A safe box.</b> The app runs inside your browser’s safe box. It can’t reach your other apps or files.</li>
   <li><b>No phone permissions.</b> It never asks to use your contacts, photos, messages, location, microphone or camera.</li>
   <li><b>Only the owner can update it.</b> New versions come only from the official address. You choose when to update.</li>
   <li><b>A backup you control.</b> You can save a backup file yourself, and no one else gets it. <a href="#backup">Keep my progress safe</a></li></ul></section>
  <section aria-labelledby="pv3" style="margin-top:1rem"><h2 id="pv3">Check you have the real one</h2>
   <p>The official address is <span class="addr">${esc(addr)}</span>.</p>
   <p>${on?'✓ You are on it now.':'This page is on a different address. If someone sent you here, check with them before you use or install it.'}</p></section>
  <section aria-labelledby="pv4"><h2 id="pv4">Good to know</h2>
   <p>If you lose your phone or clear your browser data, your progress goes too, unless you made a backup. Anyone who can open your phone can open the app.</p>
   <p>If you send us feedback, it goes through your own email app, and only when you press send there.</p></section>
  <ul class="list"><li><a href="privacy.html">Full privacy policy</a></li><li><a href="#science">About the science</a></li><li><a href="#feedback">Send feedback</a></li></ul>`}

/* ---------- About the science (MG-21) ---------- */
const SRC={
 active:['ACTIVE trial, 10-year results (Rebok and others, 2014)','https://pmc.ncbi.nlm.nih.gov/articles/PMC4055506'],
 simons:['Do “brain-training” programs work? (Simons and others, 2016)','https://www.psychologicalscience.org/publications/brain-training.html'],
 lampit:['Computer training in healthy older adults (Lampit and others, 2014)','https://pmc.ncbi.nlm.nih.gov/articles/PMC4236015'],
 uttal:['Training spatial skills (Uttal and others, 2013)','https://pubmed.ncbi.nlm.nih.gov/22663761/'],
 lancet:['Lancet Commission on dementia, 2024 (news release)','https://www.eurekalert.org/news-releases/1052982']};
const SCIENCE=[
 ['speed','Quick look is practice at noticing things fast. In a large trial of older adults, speed practice improved speed tasks, and that was still true 10 years later. That is about the trained tasks, so we do not claim it changes daily life.',['active','lampit']],
 ['memory','Shopping List is practice at remembering everyday things. A review found small memory gains soon after computer training. In the large ACTIVE trial, the memory training gains had faded by 10 years. So play it for practice, not as a promise.',['lampit','active']],
 ['shortmem','Snap Match, Tile Recall and Word Order Recall practise holding a few things in mind for a moment. A review found small gains on working memory tests. Gains on the practised games may not carry over to everyday life. You do get better at the games you practise.',['lampit','simons']],
 ['reasoning','What Comes Next is practice at spotting patterns and working out the next step. In the ACTIVE trial, reasoning practice improved reasoning tasks, and that lasted 10 years. It is about those tasks, not a promise for daily life.',['active']],
 ['spatial','Turn Around practises picturing shapes from another side. Studies on spatial training found people improved on spatial tasks, including ones they had not practised. They do not show a change in daily life.',['uttal']],
 ['attention','Odd One Out and Rule Flip practise staying focused and switching rules. The evidence is mixed: one review found no clear effect on attention, though people do improve at the practised games.',['lampit','simons']],
 ['wordfind','Word Trail practises word knowledge and spelling. We did not find strong research on word games like these. We claim only that they are practice, and fun.',['simons']],
 ['maths','Quick Sums practises working out sums in your head. We did not find strong research on this either. People get better at what they practise, and that is all we claim.',['simons']]];
const srcLinks=ks=>ks.map(k=>`<a href="${SRC[k][1]}" target="_blank" rel="noopener noreferrer">${esc(SRC[k][0])}</a>`).join('; ');
function scienceView(){
  $('#app').innerHTML=`<a class="crumb" href="#me">‹ Me</a><h1>About the science</h1><p class="sub">What we know, and what we do not.</p>
  <section class="safe" aria-labelledby="sc1"><h2 id="sc1">What brain games can and cannot do</h2><ul>
   <li>Practice usually makes you better at the game you practise. Whether it helps daily life is less clear.</li>
   <li>We do not claim that the app prevents, delays or cures any illness, including dementia.</li>
   <li>There is no “brain age” here. We compare you only with your own starting point.</li>
   <li>Results change from day to day with sleep, mood and health.</li>
   <li>This is not a medical test. If you are worried about your memory, talk to your doctor.</li>
   <li><b>No doctor or medical expert has reviewed this app.</b> The notes below come from published research that we read, and we may have got something wrong.</li></ul></section>
  <section aria-labelledby="sc2"><h2 id="sc2">Habits that matter</h2><p>A big 2024 review of dementia risk lists 14 things that can be changed, such as hearing, vision, cholesterol, being active and seeing people. Brain games are not on that list, and this app does not claim to lower anyone’s risk. Please talk to your doctor about your health checks.</p><p class="note">${srcLinks(['lancet'])}</p></section>
  <section aria-labelledby="sc3"><h2 id="sc3">The 8 skills</h2>
  ${SCIENCE.map(([k,t,src])=>`<div style="border-top:1px solid var(--line);padding:.5rem 0"><h3 style="margin:.2rem 0">${esc(AREAN[k])}</h3><p style="margin:.2rem 0">${esc(t)}</p><p class="note" style="margin:.2rem 0">Sources: ${srcLinks(src)}</p></div>`).join('')}</section>
  <p class="note">The source links open in your browser and need an internet connection.</p>`}

/* ---------- Beta feedback (MG-17) ---------- */
const FB_QS=[['What did you enjoy?','enjoy'],['What was hard?','hard'],['What is one thing you would change?','change']];
function fbDue(){
  if(!me.onboarded||!me.firstDone||!me.firstUse||me.fb.off||isPlaying())return 0;
  const days=Math.round((new Date(dayKey()+'T00:00')-new Date(me.firstUse+'T00:00'))/864e5);
  const played=Object.keys(st.days).filter(k=>Object.values(st.days[k]).some(n=>n>0)).length;
  const due=played>=5&&days>=21?2:played>=5&&days>=7?1:0;
  return due>me.fb.n?due:0}
function feedbackMailto(vals){
  const body=FB_QS.map((q,i)=>q[0]+'\r\n'+(vals[i]||'').slice(0,600)).join('\r\n\r\n')+'\r\n\r\nApp version: '+APP_VERSION+'\r\n(Please do not add personal details.)';
  return'mailto:'+CONFIG.feedbackEmail+'?subject='+encodeURIComponent('Cerebral Dojo feedback (version '+APP_VERSION+')')+'&body='+encodeURIComponent(body)}
function feedbackView(){
  $('#app').innerHTML=`<a class="crumb" href="#me">‹ Me</a><h1>Send feedback</h1><p class="sub">Three quick questions. All optional.</p>
  <form id="fbf" novalidate>${FB_QS.map(([q,id])=>`<div class="field"><label for="fb-${id}">${q}</label><textarea id="fb-${id}" maxlength="600" rows="2" style="min-height:4rem"></textarea></div>`).join('')}</form>
  <div class="acts"><a class="btn cta" id="fbsend" href="${feedbackMailto([])}">Open my email app</a></div>
  <p class="note">This opens a ready-made email in your own email app. Nothing is sent until you press send there. We only add the app version. Please do not write personal details. If nothing opens, write to <span class="addr">${esc(CONFIG.feedbackEmail)}</span>.</p>`;
  const f=$('#fbf'),a=$('#fbsend');
  const vals=()=>FB_QS.map(q=>$('#fb-'+q[1]).value);
  f.addEventListener('input',()=>{a.href=feedbackMailto(vals())});
  a.addEventListener('click',()=>{a.href=feedbackMailto(vals());const d=fbDue();if(d){me.fb.n=d;saveMe()}})}

/* ---------- forms shared by setup and settings ---------- */
const choice=(type,name,val,label,checked,hint)=>`<label class="choice"><input type="${type}" name="${name}" value="${val}"${checked?' checked':''}><span>${label}${hint?`<small>${hint}</small>`:''}</span></label>`;
function goalsField(p,ob){return`<fieldset><legend>What would you like to practise?</legend><p class="note" style="margin-top:0">We suggest trying them all, because a mix of new things gives your mind the most variety. Untick anything you don’t want.</p>${GOALS.map(g=>g[0]==='brain'?`<label class="choice"><input type="checkbox" checked disabled><input type="hidden" name="goals" value="brain"><span>${g[1]}<small>Quick games for 8 thinking skills. This is the heart of the app, so it is always on.</small></span></label>`:choice('checkbox','goals',g[0],g[1],p.goals.includes(g[0]),g[2])).join('')}${ob?'':'<p class="note">Trying something new is a good workout for your mind. You can change this any time in Settings.</p>'}</fieldset>`}
function langField(p){return`<fieldset><legend>Which languages would you like to learn?</legend><p class="note" style="margin-top:0">Pick any, or none for now.</p>${LANGS.map(k=>choice('checkbox','langs',k,LG[k].name,p.langs.includes(k))).join('')}<p class="note">Tagalog and Korean lessons are written by Cerebral Dojo and have not yet been checked by a native speaker.</p></fieldset>`}
function workField(p){return`<fieldset><legend>Which best describes your day?</legend><p class="note" style="margin-top:0">We’ll add a few speaking exercises that suit it. Everyone also gets the everyday ones.</p>${WORK_TYPES.map(([k,t])=>choice('radio','work',k,t,p.work===k)).join('')}</fieldset>`}
const TIMES=[[5,'5 minutes','2 games'],[10,'10 minutes','4 games'],[20,'20 minutes','8 games']];
const timeChoices=(p,ob)=>TIMES.map(([k,t,h])=>ob?`<label class="choice tight"><input type="radio" name="minutes" value="${k}"${normMinutes(p.minutes)===k?' checked':''}><span>${t} <span class="hintin">· ${h}</span></span></label>`:choice('radio','minutes',k,t,normMinutes(p.minutes)===k,h)).join('');
function timeFields(p,ob){return`<fieldset><legend${ob?' class="sr"':''}>About how long each day?</legend>${ob?'':'<p class="note" style="margin-top:0">This sets how many brain games are in your daily workout.</p>'}${timeChoices(p,ob)}</fieldset>
  ${ob?'':`<p class="note" id="dtn" role="status">${dtNow()}</p>`}`}
const remindState=p=>'Reminder time: '+fmtTime(p.remind)+'. '+(p.remindAt?'Calendar file saved on '+niceDate(p.remindAt)+'. Open it to finish adding it.':'Not on your phone yet. Use the steps below.');
function remindSteps(p){const t=esc(fmtTime(p.remind));return`<details class="why remsteps"><summary>Add it to my phone: step by step</summary><div class="remtxt">
  <p><b>Quickest:</b> tap Add to my calendar, open the file your phone saves, then tap Add or Add All. Your calendar then repeats it every day.</p>
  <h3>iPhone alarm</h3><ol><li>Open the Clock app and tap Alarm.</li><li>Tap the plus (+) at the top.</li><li>Set the time to ${t}.</li><li>Tap Label and type Cerebral Dojo. Tap Repeat and choose every day.</li><li>Tap Save.</li></ol>
  <h3>iPhone Reminders</h3><ol><li>Open Reminders and tap New Reminder.</li><li>Type Cerebral Dojo training, then tap the small (i).</li><li>Switch on Date and Time, and set ${t}.</li><li>Tap Repeat and choose Daily.</li></ol>
  <h3>Android alarm</h3><ol><li>Open the Clock app and tap Alarm.</li><li>Tap the plus (+) or Add alarm.</li><li>Set the time to ${t}.</li><li>Choose every day, add the label Cerebral Dojo, then tap Save.</li></ol>
  <p class="note">The app never sends notifications or asks for any permission. Your phone does the reminding.</p></div></details>`}
function refreshSteps(root,p){const d=root.querySelector('details.remsteps');if(d){const o=d.open;d.outerHTML=remindSteps(p);root.querySelector('details.remsteps').open=o}}
function remindFields(p){return`<div class="field"><label for="remind">Daily reminder time</label><span class="hint" id="remindh">Your phone sends the reminder. The app can’t.</span><input type="time" id="remind" name="remind" value="${esc(p.remind)}" aria-describedby="remindh"></div>
  <p class="note" id="remindst" role="status">${esc(remindState(p))}</p>
  <div class="acts"><button type="button" class="ics">Add to my calendar</button></div>${remindSteps(p)}`}
function readForm(f,p){const fd=new FormData(f);
  if(f.querySelector('[name=goals]')){p.goals=fd.getAll('goals');if(!p.goals.includes('brain'))p.goals.unshift('brain')}
  if(f.querySelector('[name=langs]')){p.langs=fd.getAll('langs').filter(l=>LANGS.includes(l))}
  if(f.querySelector('[name=work]'))p.work=fd.get('work')||'other';
  if(f.querySelector('[name=minutes]'))p.minutes=normMinutes(fd.get('minutes'));
  if(f.querySelector('[name=remind]')){const r=fd.get('remind');const nr=/^([01]\d|2[0-3]):[0-5]\d$/.test(r)?r:(p.remind||'09:00');if(nr!==p.remind)p.remindAt='';p.remind=nr}
  if(f.querySelector('[name=name]'))p.name=(fd.get('name')||'').trim().slice(0,40)}

/* Daily calendar event (.ics), floating local time, repeats daily. */

/* ---------- weekly "try something new" nudge (MG-12) ---------- */
const NUDGE_ITEMS={es:['Spanish words','A few Spanish words take about two minutes.','#es'],fr:['French words','A few French words take about two minutes.','#es'],tl:['Tagalog words','A few Tagalog words take about two minutes.','#es'],ko:['Korean words','A few Korean words take about two minutes.','#es'],en:['Advanced English','One short English exercise takes about two minutes.','#en'],coach:['Speaking practice','One short speaking exercise takes about two minutes.','#coach']};
function nudgeFor(){
  const t=dayKey();if(me.nudgeHide&&me.nudgeHide>t)return null;
  if(!me.firstUse||Math.round((new Date(t+'T00:00')-new Date(me.firstUse+'T00:00'))/864e5)<7)return null;
  const used=m=>[0,1,2,3,4,5,6].some(i=>(st.days[dayKey(i)]||{})[m]);
  const order=['es','en'];
  for(const m of order){if(used(m))continue;
    if(m==='es'){if(myLangs().length)return{key:'es',it:NUDGE_ITEMS[myLangs()[0]]};if(hasGoal('lang'))continue;return{key:'es',it:NUDGE_ITEMS.es}}
    return{key:m,it:NUDGE_ITEMS[m]}}
  return null}

/* ---------- leaving mid-game: warn, never trap; resume after refresh ---------- */
const RESUME_KEY='cerebral-dojo:resume';
const isPlaying=()=>document.body.classList.contains('playing');
let playMode='';
function startPlay(info){playMode=info.checkup?'checkup':'';setIngame(true);document.body.classList.add('playing');try{localStorage.setItem(RESUME_KEY,JSON.stringify(Object.assign({at:Date.now()},info,wkRun&&info.m==='mind'&&info.id?{wk:1}:{})))}catch(e){}}
function endPlay(){quietNow=false;document.body.classList.remove('playing');try{localStorage.removeItem(RESUME_KEY)}catch(e){}}
function getResume(){const r=load(RESUME_KEY);if(!r||Date.now()-r.at>864e5){try{localStorage.removeItem(RESUME_KEY)}catch(e){}return null}return r}
function confirmLeave(onLeave){
  const old=document.getElementById('leaveDlg');if(old)old.remove();pauseClock();
  const d=document.createElement('dialog');d.id='leaveDlg';d.setAttribute('aria-labelledby','leaveH');
  const cu=playMode==='checkup';
  d.innerHTML=cu?'<h2 id="leaveH" style="margin-top:0">Stop for now?</h2><p>Your finished sections are saved. The section you are in will start again when you come back.</p><div class="acts"><button class="pri" id="keep">Keep going</button><button id="lv">Stop for now</button></div>':'<h2 id="leaveH" style="margin-top:0">Leave this one?</h2><p>What you’ve done so far in this one won’t count.</p><div class="acts"><button class="pri" id="keep">Keep playing</button><button id="lv">Leave</button></div>';
  document.body.appendChild(d);d.showModal();
  d.querySelector('#keep').onclick=()=>{d.close();d.remove();resumeClock()};
  d.querySelector('#lv').onclick=()=>{d.close();d.remove();resumeClock();onLeave()};
  d.addEventListener('cancel',()=>{d.remove();resumeClock()})}
function askDlg(title,text,yes,no,onYes){
  const d=document.createElement('dialog');d.setAttribute('aria-labelledby','askH');
  d.innerHTML=`<h2 id="askH" style="margin-top:0">${esc(title)}</h2><p>${esc(text)}</p><div class="acts"><button class="pri" id="askno">${esc(no)}</button><button id="askyes">${esc(yes)}</button></div>`;
  document.body.appendChild(d);d.showModal();
  d.querySelector('#askno').onclick=()=>{d.close();d.remove()};
  d.querySelector('#askyes').onclick=()=>{d.close();d.remove();onYes()};
  d.addEventListener('cancel',()=>d.remove())}
const guardLeave=fn=>{if(isPlaying())confirmLeave(fn);else fn()};
window.addEventListener('beforeunload',e=>{if(isPlaying()){e.preventDefault();e.returnValue=''}});
let curHash=location.hash||'#today',leaving=false;

/* ---------- backup and restore (MG-08) ---------- */
const UNDO_KEY='cerebral-dojo:undo';
function daysAgo(k){const n=Math.round((new Date(dayKey()+'T00:00')-new Date(k+'T00:00'))/864e5);return n<=0?'today':n===1?'yesterday':n+' days ago'}
function needBackup(){if(!me.firstDone||!st.log.length)return false;const ref=me.lastBackup||me.firstUse;if(!ref)return false;return Math.round((new Date(dayKey()+'T00:00')-new Date(ref+'T00:00'))/864e5)>=14}
function makeBackup(){return{app:'cerebral-dojo',schema:SCHEMA,appVersion:APP_VERSION,exportedAt:new Date().toISOString(),me,progress:st}}
function checkBackup(o){
  if(!o||typeof o!=='object'||o.app!=='cerebral-dojo')return'That file doesn’t look like a Cerebral Dojo backup. Nothing was changed.';
  if(typeof o.schema!=='number')return'That backup file is damaged or incomplete. Nothing was changed.';
  if(o.schema>SCHEMA)return'This backup is from a newer version of Cerebral Dojo. Update the app and try again. Nothing was changed.';
  const m=o.me,q=o.progress;
  if(!m||typeof m!=='object'||!m.profile||typeof m.profile!=='object'||!q||typeof q!=='object'||typeof q.days!=='object'||!Array.isArray(q.log)||(q.games&&typeof q.games!=='object'))return'That backup file is damaged or incomplete. Nothing was changed.';
  return''}
function migrate(o){return o}
function backupSummary(o){const q=o.progress,days=Object.keys(q.days||{}).length,g=Object.values(q.games||{});const top=g.reduce((a,x)=>Math.max(a,x&&x.lvl||0),0);
  return`${days} day${days===1?'':'s'} of practice, ${q.log.filter(l=>l&&l.act!=='workout').length} ${q.log.filter(l=>l&&l.act!=='workout').length===1?'activity':'activities'}${top?', highest game level '+top:''}. ${typeof o.exportedAt==='string'&&DATE_RE.test(o.exportedAt.slice(0,10))?'Saved '+niceDate(o.exportedAt.slice(0,10))+'.':''}`}
async function doBackup(){
  const name=`cerebral-dojo-backup-${dayKey()}.json`,text=JSON.stringify(makeBackup(),null,1);
  const file=new File([text],name,{type:'application/json'});let shared=false;
  if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:'Cerebral Dojo backup'});shared=true}catch(e){if(e&&e.name==='AbortError')return}}
  if(!shared){const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
  me.lastBackup=dayKey();saveMe();backupView();toast('Backup saved. Keep the file somewhere safe.')}
function applyRestore(o){
  try{localStorage.setItem(UNDO_KEY,JSON.stringify({at:new Date().toISOString(),me,progress:st}))}catch(e){}
  o=migrate(o);
  const m0=Object.assign({},o.me);if(o.appVersion==='0.4.0'&&m0.timeV!==2)m0.timeV=2;
  me=cleanMe(m0,blankMe());me.onboarded=true;if(m0.timeV!==2)me.timeNote=true;
  st=cleanProgress(o.progress,blank());norm();saveMe();save();applySettings();showStreak()}
function backupView(){
  const undo=load(UNDO_KEY);
  $('#app').innerHTML=`<a class="crumb" href="#me">‹ Me</a><h1>Keep my progress safe</h1>
  <p class="sub">Your progress lives on this phone only. A backup is a small file you can keep, or send to yourself, so you can get everything back if you change phone or clear your browser’s data.</p>
  <p class="note"><b>Keep it private.</b> A backup file is not locked. Anyone who has it can read your name and scores. Keep it somewhere only you can open, and don’t share it.</p>
  <p class="note" id="lastb">${me.lastBackup?'Last backup: '+daysAgo(me.lastBackup)+'.':'You have not made a backup yet.'}</p>
  <div class="acts"><button class="pri" id="bk">Back up now</button><button id="rs">Restore from a backup</button></div>
  <input type="file" id="rf" accept="application/json,.json" hidden>
  <div id="rmsg" role="status" aria-live="polite"></div>
  ${undo?`<section><h2>Changed your mind?</h2><p>You restored a backup earlier. Your earlier progress is still kept.</p><button id="undo">Go back to my earlier progress</button></section>`:''}
  <p class="note" style="margin-top:2rem">Backups hold your name, settings and scores. They are not locked, so keep the file private.</p>`;
  $('#bk').onclick=doBackup;$('#rs').onclick=()=>$('#rf').click();
  const u=$('#undo');if(u)u.onclick=()=>{const x=load(UNDO_KEY);if(!x)return;try{localStorage.removeItem(UNDO_KEY)}catch(e){}me=cleanMe(x.me,blankMe());st=cleanProgress(x.progress,blank());norm();saveMe();save();applySettings();showStreak();backupView();toast('Your earlier progress is back.')};
  $('#rf').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const box=$('#rmsg');
    if(f.size>1e6){box.innerHTML='<p class="tip"><b>That file is too large to be a Cerebral Dojo backup.</b> Nothing was changed.</p>';return}
    let o;try{o=JSON.parse(await f.text())}catch(err){o=null}
    const bad=checkBackup(o);if(bad){box.innerHTML=`<p class="tip" role="alert"><b>${esc(bad)}</b></p>`;return}
    box.innerHTML=`<div class="banner"><h2>Replace what is on this phone?</h2><p>This backup has ${esc(backupSummary(o))}</p><p>Your current progress will be replaced. You can go back afterwards.</p><div class="acts"><button class="pri" id="yes">Replace</button><button id="no">Cancel</button></div></div>`;
    box.scrollIntoView({block:'center'});$('#yes').focus({preventScroll:true});$('#yes').onclick=()=>{applyRestore(o);backupView();toast('Backup restored.')};$('#no').onclick=()=>{box.innerHTML=''}}}

function downloadIcs(p){
  const [h,m]=(p.remind||'09:00').split(':').map(Number),d=new Date();d.setHours(h,m,0,0);if(d<new Date())d.setDate(d.getDate()+1);
  const z=n=>String(n).padStart(2,'0'),loc=x=>`${x.getFullYear()}${z(x.getMonth()+1)}${z(x.getDate())}T${z(x.getHours())}${z(x.getMinutes())}00`;
  const now=new Date(),stamp=`${now.getUTCFullYear()}${z(now.getUTCMonth()+1)}${z(now.getUTCDate())}T${z(now.getUTCHours())}${z(now.getUTCMinutes())}00Z`;
  const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Cerebral Dojo//EN','BEGIN:VEVENT','UID:daily-'+now.getTime()+'@cerebral-dojo','DTSTAMP:'+stamp,'DTSTART:'+loc(d),'DURATION:PT'+normMinutes(p.minutes)+'M','RRULE:FREQ=DAILY','SUMMARY:Cerebral Dojo training','DESCRIPTION:Time for today’s training. Open Cerebral Dojo: '+location.origin+location.pathname,'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0M','DESCRIPTION:Time to train','END:VALARM','END:VEVENT','END:VCALENDAR'].map(l=>{let o='';while(new TextEncoder().encode(l).length>73){let n=73;while(new TextEncoder().encode(l.slice(0,n)).length>73)n--;o+=l.slice(0,n)+'\r\n ';l=l.slice(n)}return o+l}).join('\r\n');
  const url=URL.createObjectURL(new Blob([ics],{type:'text/calendar'})),a=document.createElement('a');
  p.remindAt=dayKey();a.href=url;a.download='cerebral-dojo-reminder.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
  toast('Calendar file ready: open it to add the reminder')}

/* ---------- onboarding (MG-02) ---------- */
let ob=null;
function obSteps(d){const s=['name','goals'];if(d.goals.includes('lang'))s.push('lang');s.push('time','remind','tour');return s}
function onboarding(){
  if(!ob){try{ob=JSON.parse(sessionStorage.getItem('cd-setup')||'null')}catch(e){}}
  if(!ob)ob={i:0,d:JSON.parse(JSON.stringify(me.profile))};if(!ob.d||typeof ob.d!=='object')ob={i:0,d:JSON.parse(JSON.stringify(me.profile))};ob.d.minutes=normMinutes(ob.d.minutes);
  try{sessionStorage.setItem('cd-setup',JSON.stringify(ob))}catch(e){}
  const steps=obSteps(ob.d),k=steps[Math.min(ob.i,steps.length-1)],n=steps.indexOf(k)+1,last=k==='tour';
  document.title='Welcome · Cerebral Dojo';$('#tabs').innerHTML='';
  let body='';
  if(k==='name')body=`<img class="logo" src="icons/icon-192.png" alt=""><h1>Welcome to Cerebral Dojo</h1><p class="sec">A few minutes a day of games, languages and reading, to keep your mind busy and curious.</p><p class="note">Free. No account. Your progress stays on this phone.</p>
    <div class="field"><label for="name">What should we call you?</label><span class="hint" id="nameh">Optional. Only shown to you.</span><input id="name" name="name" autocomplete="given-name" maxlength="40" value="${esc(ob.d.name)}" aria-describedby="nameh"></div>`;
  if(k==='goals')body=`<h1>Your goals</h1>${goalsField(ob.d,1)}`;
  if(k==='lang')body=`<h1>Your languages</h1>${langField(ob.d)}`;
  if(k==='work')body=`<h1>Your day</h1>${workField(ob.d)}`;
  if(k==='time')body=`<h1>Your daily time</h1>${timeFields(ob.d,1)}`;
  if(k==='remind')body=`<h1>A daily reminder</h1>${remindFields(ob.d)}`;
  if(k==='tour')body=`<h1>Find your way around</h1><p class="sec">Four buttons at the bottom of the screen take you anywhere in one tap.</p><ul class="tour">
    <li>${ICONS.today}<div><b>Today</b><span class="sec"><br>Your plan for today, the daily warm-up and healthy habits.</span></div></li>
    <li>${ICONS.brain}<div><b>Brain</b><span class="sec"><br>Quick games that get easier or harder to suit you, and a picture of your progress.</span></div></li>
    <li>${ICONS.learn}<div><b>Learn</b><span class="sec"><br>Language lessons and advanced English.</span></div></li>
    <li>${ICONS.me}<div><b>Me</b><span class="sec"><br>Your progress, settings and the install guide.</span></div></li></ul>`;
  $('#app').innerHTML=`<form class="ob${k==='time'||k==='remind'||document.documentElement.dataset.compact?' compact':''}" id="obf" data-step="${k}" novalidate><p class="stepno">Step ${n} of ${steps.length}</p>${body}
    <div class="nav"><button type="submit" class="cta">${last?'Start training':'Next'}</button>${n>1?'<button type="button" id="obback">Back</button>':''}</div>
    ${last?'':'<p><button type="button" class="link" id="obskip">Skip setup and start</button></p>'}</form>`;
  const f=$('#obf');
  f.onsubmit=e=>{e.preventDefault();readForm(f,ob.d);if(last){finishOnboarding();return}ob.i=obSteps(ob.d).indexOf(k)+1;onboarding()};
  f.addEventListener('change',e=>{if(!ob)return;readForm(f,ob.d);try{sessionStorage.setItem('cd-setup',JSON.stringify(ob))}catch(e){}});
  const bk=$('#obback');if(bk)bk.onclick=()=>{readForm(f,ob.d);ob.i=Math.max(0,obSteps(ob.d).indexOf(k)-1);onboarding()};
  const sk=$('#obskip');if(sk)sk.onclick=()=>{readForm(f,ob.d);finishOnboarding()};
  const ic=f.querySelector('.ics');if(ic)ic.onclick=()=>{readForm(f,ob.d);downloadIcs(ob.d);try{sessionStorage.setItem('cd-setup',JSON.stringify(ob))}catch(e){}$('#remindst').textContent=remindState(ob.d)};
  window.scrollTo(0,0);if(booted){const h=$('#app h1');h.tabIndex=-1;h.focus({preventScroll:true})}}
function finishOnboarding(){me.profile=ob.d;me.onboarded=true;ob=null;try{sessionStorage.removeItem('cd-setup')}catch(e){}saveMe();
  if(myLangs().length&&!myLangs().includes(st.lang)){st.lang=myLangs()[0];save()}
  if(location.hash==='#today')route();else location.hash='today';toast('All set. Welcome!')}

/* ---------- settings (MG-07) ---------- */
function settingsView(v){
  const p=P(),s=me.settings;
  $('#app').innerHTML=`<a class="crumb" href="#me">‹ Me</a><h1>Settings</h1><p class="sub">Changes save as soon as you make them.</p>
  <form id="setf" novalidate>
   <div class="field"><label for="name">Your name</label><input id="name" name="name" autocomplete="given-name" maxlength="40" value="${esc(p.name)}"></div>
   <fieldset id="textsize"><legend>Text size</legend>${[['m','Match my phone'],['l','Larger']].map(([k,t])=>choice('radio','text',k,t,s.text===k)).join('')}<p class="note">Match my phone follows the size set on your phone. Choose Larger if text is still small.</p></fieldset>
   <fieldset><legend>Appearance</legend>${[['auto','Match my phone'],['light','Light'],['dark','Dark']].map(([k,t])=>choice('radio','theme',k,t,s.theme===k)).join('')}</fieldset>
   ${goalsField(p)}${langField(p)}${timeFields(p)}${remindFields(p)}
  </form>
  <section><h2>Setup</h2><p>Go through the welcome steps again. Your progress is kept.</p><button id="rerun">Run setup again</button></section>
  <section class="danger"><h2>Reset progress</h2><p>Deletes your scores, levels, check-ins and history on this phone. Your name and settings stay.</p><button class="warn" id="reset">Reset my progress…</button></section>
  <dialog id="dlg" aria-labelledby="dlgh" aria-describedby="dlgp"><h2 id="dlgh">Reset all progress?</h2><p id="dlgp">This deletes every score, level, check-in and habit on this phone. It can’t be undone.</p>
   <div class="acts"><button id="dno" class="pri" autofocus>Cancel</button><button id="dyes" class="warn">Yes, reset progress</button></div></dialog>`;
  const f=$('#setf');
  f.addEventListener('change',e=>{const t=e.target;
    if(t.name==='text'){s.text=t.value==='l'?'l':'m';applySettings()}
    else if(t.name==='theme'){s.theme=t.value;applySettings()}
    else{readForm(f,p);if(t.name==='remind'){$('#remindst').textContent=remindState(p);refreshSteps(f,p)}if(t.name==='minutes'){const r=syncWorkout(),n=$('#dtn');if(n)n.textContent=dtNow(r)}}
    if(myLangs().length&&!myLangs().includes(st.lang)){st.lang=myLangs()[0];save()}
    saveMe();toast('Saved')});
  f.onsubmit=e=>e.preventDefault();
  f.querySelector('.ics').onclick=()=>{readForm(f,p);downloadIcs(p);saveMe();$('#remindst').textContent=remindState(p)};
  $('#rerun').onclick=()=>{me.onboarded=false;saveMe();ob=null;try{sessionStorage.removeItem('cd-setup')}catch(e){}location.hash='welcome'};
  const dlg=$('#dlg');
  $('#reset').onclick=()=>{if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','')};
  $('#dno').onclick=()=>{dlg.close();$('#reset').focus()};
  $('#dyes').onclick=()=>{try{localStorage.removeItem(UNDO_KEY)}catch(e){}st=blank();save();showStreak();dlg.close();toast('Progress reset');$('#reset').focus()};
  const tgt=v==='settings-remind'?$('#remind'):v==='settings-text'?$('#textsize'):null;if(tgt)setTimeout(()=>tgt.scrollIntoView({block:'start'}),0);
}

/* ---------- install guide (MG-05) ---------- */
let deferredPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;if(location.hash==='#install')installView()});
window.addEventListener('appinstalled',()=>{deferredPrompt=null;toast('Installed. Look for Cerebral Dojo on your home screen.')});
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let guideFor=null;
/* Simple phone pictures for the install steps (drawn, not photos). */
function pic(kind){
  const ph=(inner,label)=>`<svg viewBox="0 0 120 200" role="img" aria-label="${label}"><rect x="4" y="4" width="112" height="192" rx="16" fill="var(--bg)" stroke="var(--ink)" stroke-width="3"/>${inner}</svg>`;
  const ring=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="var(--accent)" stroke-width="4"/>`;
  const lines=`<rect x="16" y="40" width="88" height="8" rx="3" fill="var(--line)"/><rect x="16" y="56" width="70" height="8" rx="3" fill="var(--line)"/><rect x="16" y="72" width="80" height="8" rx="3" fill="var(--line)"/>`;
  switch(kind){
   case 'ios1':return ph(`${lines}<rect x="8" y="164" width="104" height="26" fill="var(--panel)"/><path d="M60 170v12M54 176l6-6 6 6" stroke="var(--ink)" stroke-width="2.5" fill="none"/><rect x="53" y="176" width="14" height="10" fill="none" stroke="var(--ink)" stroke-width="2.5"/>${ring(60,178,13)}`,'Safari toolbar with the Share button circled');
   case 'ios2':return ph(`<rect x="12" y="70" width="96" height="110" rx="8" fill="var(--panel)"/><rect x="20" y="82" width="70" height="7" rx="3" fill="var(--line)"/><rect x="20" y="100" width="60" height="7" rx="3" fill="var(--line)"/><rect x="16" y="114" width="88" height="22" rx="5" fill="var(--bg)" stroke="var(--accent)" stroke-width="3"/><text x="22" y="129" font-size="10" font-weight="700" fill="var(--ink)">Add to Home Screen</text><rect x="20" y="150" width="64" height="7" rx="3" fill="var(--line)"/>`,'Share menu with Add to Home Screen highlighted');
   case 'ios3':return ph(`<rect x="8" y="14" width="104" height="26" fill="var(--panel)"/><text x="14" y="31" font-size="10" fill="var(--ink)">Cancel</text><text x="88" y="31" font-size="11" font-weight="700" fill="var(--accent)">Add</text>${ring(96,27,14)}<rect x="40" y="62" width="40" height="40" rx="9" fill="#1f3a5f"/><circle cx="60" cy="82" r="12" fill="none" stroke="#f2b544" stroke-width="4"/><text x="60" y="122" font-size="9" text-anchor="middle" fill="var(--ink)">Cerebral Dojo</text>`,'Add to Home Screen screen with the Add button circled');
   case 'and1':return ph(`<rect x="8" y="14" width="104" height="26" fill="var(--panel)"/><circle cx="100" cy="21" r="2.2" fill="var(--ink)"/><circle cx="100" cy="27" r="2.2" fill="var(--ink)"/><circle cx="100" cy="33" r="2.2" fill="var(--ink)"/>${ring(100,27,11)}${lines.replace(/y="(\d+)"/g,(m,y)=>`y="${+y+20}"`)}`,'Chrome top bar with the three-dot menu circled');
   case 'and2':return ph(`<rect x="30" y="18" width="82" height="120" rx="6" fill="var(--panel)" stroke="var(--line)"/><rect x="38" y="30" width="56" height="7" rx="3" fill="var(--line)"/><rect x="38" y="48" width="50" height="7" rx="3" fill="var(--line)"/><rect x="34" y="62" width="74" height="22" rx="5" fill="var(--bg)" stroke="var(--accent)" stroke-width="3"/><text x="40" y="77" font-size="10" font-weight="700" fill="var(--ink)">Install app</text><rect x="38" y="96" width="60" height="7" rx="3" fill="var(--line)"/>`,'Chrome menu with Install app highlighted');
   case 'and3':return ph(`<rect x="14" y="66" width="92" height="76" rx="10" fill="var(--panel)" stroke="var(--line)"/><text x="22" y="86" font-size="10" font-weight="700" fill="var(--ink)">Install app?</text><text x="22" y="102" font-size="9" fill="var(--ink)">Cerebral Dojo</text><text x="62" y="130" font-size="10" fill="var(--ink)">Cancel</text><text x="90" y="130" font-size="10" font-weight="700" fill="var(--accent)" text-anchor="middle">Install</text>${ring(90,126,13)}`,'Install prompt with the Install button circled');
  }}
function installView(){
  if(!guideFor)guideFor=isIOS()?'ios':'android';
  const steps=guideFor==='ios'?[['ios1','Open this page in <b>Safari</b> and tap the <b>Share</b> button (a square with an arrow) at the bottom of the screen.'],['ios2','Scroll down the list and tap <b>Add to Home Screen</b>.'],['ios3','Tap <b>Add</b> in the top corner. The Cerebral Dojo icon appears on your home screen.']]
   :[['and1','Open this page in <b>Chrome</b> and tap the <b>three dots</b> in the top corner.'],['and2','Tap <b>Install app</b> (on some phones it says <b>Add to Home screen</b>).'],['and3','Tap <b>Install</b>. The Cerebral Dojo icon appears on your home screen.']];
  const back='<button class="back crumb" id="instback">‹ Back</button>';
  $('#app').innerHTML=`${back}<h1>Install on your phone</h1>
  <section class="safe" aria-labelledby="safeh" style="margin-top:1rem"><h2 id="safeh">Is it safe?</h2><ul>
   <li><b>Nothing to download.</b> It isn’t an app store download; your phone simply saves this web page to your home screen.</li>
   ${location.protocol==='https:'?'<li><b>Secure link.</b> The address starts with <b>https://</b>, so the page can’t be changed or read on its way to you.</li>':'<li><b>Not a secure link.</b> This copy isn’t using https://. Only install Cerebral Dojo from its official address.</li>'}
   <li><b>No phone permissions.</b> It can’t see your contacts, photos, messages, location, microphone or camera.</li>
   <li><b>Your data stays on this phone.</b> No account, no ads, no tracking.</li>
   <li><b>Check the address.</b> ${CONFIG.officialAddress?`The official address is <span class="addr">${esc(CONFIG.officialAddress)}</span>. ${location.host===CONFIG.officialAddress?'✓ You’re on it now.':'<b>This page is on a different address</b>, so don’t install it; ask the person who sent you the link.'}`:'Only use the link sent to you by the person who invited you. If in doubt, ask them before installing.'}</li></ul></section>
  ${isStandalone()?'<p class="okbadge" role="status" style="margin-top:1.2rem">✓ You’re using the installed app. Nothing more to do.</p>':''}
  ${deferredPrompt&&!isStandalone()?'<div class="banner" style="margin-top:1.2rem"><h2>Your phone can install it in one tap</h2><div class="acts"><button class="cta" id="instnow">Install now</button></div></div>':''}
  <h2 style="margin-top:1.6rem">Step by step</h2>
  <div class="seg" role="group" aria-label="Choose your phone"><button data-g="ios" aria-pressed="${guideFor==='ios'}">iPhone or iPad</button><button data-g="android" aria-pressed="${guideFor==='android'}">Android</button></div>
  <ol class="steps">${steps.map(([k,t],i)=>`<li><p style="margin:0"><span class="n" aria-hidden="true">${i+1}</span>${t}</p>${pic(k)}</li>`).join('')}</ol>
  <p class="note" style="margin-top:1rem">${guideFor==='ios'?'On older iPhones this only works in Safari. If you don’t see Add to Home Screen, scroll the Share menu down.':'On a computer, look for the install icon at the right end of the address bar.'}</p>`;
  $('#instback').onclick=()=>{if(history.length>1)history.back();else location.hash=me.onboarded?'me':'welcome'};
  $('#app').querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{guideFor=b.dataset.g;installView();$(`[data-g="${guideFor}"]`).focus()});
  const n=$('#instnow');if(n)n.onclick=async()=>{const p=deferredPrompt;deferredPrompt=null;p.prompt();try{await p.userChoice}catch(e){}installView()};
}

/* ---------- offline (MG-06) and updates ---------- */
let waitingSW=null,updateRequested=false;
function showUpdate(sw){waitingSW=sw;$('#update').hidden=false}
if('serviceWorker' in navigator&&(location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname))){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('sw.js').then(reg=>{
      if(reg.waiting&&navigator.serviceWorker.controller)showUpdate(reg.waiting);
      reg.addEventListener('updatefound',()=>{const nw=reg.installing;nw&&nw.addEventListener('statechange',()=>{if(nw.state==='installed'&&navigator.serviceWorker.controller)showUpdate(nw)})});
    }).catch(()=>{});
    let reloaded=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloaded||!updateRequested)return;reloaded=true;location.reload()});
  });
}

/* ---------- boot ---------- */
if('scrollRestoration' in history)history.scrollRestoration='manual';
applySettings();
$('#mute').onclick=()=>{me.settings.sound=!me.settings.sound;saveMe();muteUI();if(me.settings.sound)SFX.test();toast(me.settings.sound?'Game sounds on':'Game sounds off')};
document.addEventListener('click',e=>{if(!document.body.classList.contains('ingame')||quietNow)return;const b=e.target.closest&&e.target.closest('#app button');if(b&&!b.classList.contains('back')&&!b.classList.contains('hear'))SFX.tick()},true);
$('#updnow').onclick=()=>{if(waitingSW){updateRequested=true;waitingSW.postMessage('skipWaiting')}};
if(getResume()&&me.onboarded&&location.hash&&location.hash!=='#today'){history.replaceState(null,'','#today');curHash='#today'}
window.addEventListener('hashchange',()=>{if(isPlaying()&&!leaving){const t=location.hash;history.pushState(null,'',curHash);confirmLeave(()=>{leaving=true;location.hash=t});return}leaving=false;curHash=location.hash||'#today';route()});
/* In-page links to the screen you are already on (hash unchanged, so no hashchange): re-route by hand (N1). */
$('#app').addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey)return;
  const h=a.getAttribute('href');if(h.length>1&&h===location.hash&&h!=='#app'){e.preventDefault();guardLeave(route)}});
$('#tabs').addEventListener('click',e=>{const a=e.target.closest('a');if(a&&a.getAttribute('href')===location.hash){e.preventDefault();guardLeave(route)}});showStreak();route();booted=true;
if(!storageOK)toast('Your progress isn’t being saved in this browser. If you’re using a private window, open Cerebral Dojo in a normal one.');
