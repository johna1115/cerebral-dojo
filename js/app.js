/* Cerebral Dojo app. Plain JavaScript, no build step.
   Content banks live in content.js. Progress is saved only on this device (localStorage). */
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dayKey=(o=0)=>new Date(Date.now()-o*864e5).toLocaleDateString('en-CA');
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const APP_VERSION='0.2.2';
/* One place for values that change at launch. */
const CONFIG={
  officialAddress:'',                       /* set at launch (Sprint 3), e.g. 'cerebraldojo.example' */
  feedbackEmail:'cerebraldojo.feedback@gmail.com' /* used by the feedback prompt (MG-17, Sprint 3) */
};
let run=0;

/* ---------- state ----------
   Two records: "me" (profile and settings, kept on reset) and "st" (progress). */
const KEY_ME='cerebral-dojo:me',KEY_PROGRESS='cerebral-dojo:progress';
const GOALS=[['brain','Keep my mind active','Brain games and a daily warm-up'],['lang','Learn Spanish or French','Beginner lessons, step by step'],['en','Polish my English','Advanced words, reading and clear writing'],['talk','Speak with more confidence','Small talk, telling stories and listening well']];
const LEVEL_NAMES={A1:'Beginner',A2:'Elementary',B1:'Intermediate',B2:'Upper-intermediate'};
const SCHEMA=1;
const blankMe=()=>({onboarded:false,firstDone:false,installDismissed:false,lastBackup:'',firstUse:'',nudgeHide:'',
  profile:{name:'',goals:[],langs:[],work:'other',remind:'09:00',minutes:20},
  settings:{text:'m',theme:'auto'}});
const blank=()=>({xp:0,streak:0,last:'',days:{},log:[],box:{es:{},en:{},fr:{}},esLevel:'',frLevel:'',lang:'es',units:{es:0,fr:0},best:{},adj:{span:4,speed:500},habits:{},review:null,tests:{},games:{},wk:null,base:null,checks:[]});
function load(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}}
let me=blankMe(),st=blank(),storageOK=true;

/* ---------- clean any saved or restored data before use ---------- */
const DATE_RE=/^\d{4}-\d{2}-\d{2}$/;
function cleanMe(m,b){
  const out=Object.assign(b,{});m=m&&typeof m==='object'?m:{};
  const p=m.profile&&typeof m.profile==='object'?m.profile:{},bp=b.profile;
  const ids=GOALS.map(g=>g[0]);
  out.profile={name:typeof p.name==='string'?p.name.slice(0,40):bp.name,
    goals:Array.isArray(p.goals)?p.goals.filter(x=>ids.includes(x)):bp.goals,
    langs:Array.isArray(p.langs)?p.langs.filter(x=>x==='es'||x==='fr'):bp.langs,
    work:WORK_TYPES.some(w=>w[0]===p.work)?p.work:bp.work,
    remind:/^\d{2}:\d{2}$/.test(p.remind)?p.remind:bp.remind,
    minutes:[10,20,30].includes(+p.minutes)?+p.minutes:bp.minutes};
  const se=m.settings&&typeof m.settings==='object'?m.settings:{};
  out.settings={text:['m','l','xl'].includes(se.text)?se.text:'m',theme:['auto','light','dark'].includes(se.theme)?se.theme:'auto'};
  ['onboarded','firstDone','installDismissed'].forEach(k=>out[k]=!!m[k]);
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
  out.checks=Array.isArray(q.checks)?q.checks.filter(c=>c&&typeof c.d==='string'&&DATE_RE.test(c.d)).slice(-24).map(c=>({d:c.d,skills:sk(c.skills)})):[];
  out.habits=q.habits&&typeof q.habits==='object'?q.habits:b.habits;
  ['box','best','adj','units'].forEach(k=>{if(q[k]&&typeof q[k]==='object')out[k]=Object.assign({},b[k],q[k])});
  out.lang=q.lang==='fr'?'fr':'es';out.esLevel=typeof q.esLevel==='string'?q.esLevel.slice(0,2):'';out.frLevel=typeof q.frLevel==='string'?q.frLevel.slice(0,2):'';
  out.review=q.review&&typeof q.review==='object'?q.review:null;out.wk=q.wk&&typeof q.wk==='object'?q.wk:null;
  out.readIdx=Number.isInteger(q.readIdx)?q.readIdx:undefined;
  return out}
const norm=()=>{st.games=st.games||{};Object.keys(st.games).forEach(k=>{const g=st.games[k];if(!g||typeof g!=='object'){delete st.games[k];return}g.hist=Array.isArray(g.hist)?g.hist.filter(h=>h&&typeof h.d==='string'&&typeof h.acc==='number'):[];g.lvl=Math.max(0,Math.min(10,+g.lvl||1));g.best=+g.best||0});st.box.fr=st.box.fr||{};st.units=Object.assign({es:0,fr:0},st.units);st.tests=st.tests||{};st.checks=st.checks||[]};norm();
function save(){try{localStorage.setItem(KEY_PROGRESS,JSON.stringify(st))}catch(e){storageOK=false}}
function saveMe(){try{localStorage.setItem(KEY_ME,JSON.stringify(me))}catch(e){storageOK=false}}
const P=()=>me.profile;
const hasGoal=g=>P().goals.includes(g);
const myLangs=()=>P().langs.filter(l=>l==='es'||l==='fr');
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
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('show'),2200)}
function applySettings(){const r=document.documentElement,s=me.settings;
  if(s.text==='m')delete r.dataset.text;else r.dataset.text=s.text;
  if(s.theme==='auto')delete r.dataset.theme;else r.dataset.theme=s.theme}

/* Read-aloud returns in Sprint 2 (MG-10) through the phone's own voice; until then no button shows. */
/* ---------- hear it (MG-10): the phone's own voice, hidden when none ---------- */
const VOICE_LANG={es:'es',fr:'fr'};
function voiceFor(lg){if(!('speechSynthesis' in window))return null;const c=VOICE_LANG[lg]||lg,vs=speechSynthesis.getVoices();return vs.find(v=>v.lang&&v.lang.toLowerCase().startsWith(c))||null}
function speakBtn(text,lg){if(!text||!('speechSynthesis' in window))return'';return`<button type="button" class="hear" hidden data-say="${esc(text)}" data-lang="${esc(lg||'es')}" aria-label="Hear it: ${esc(text)}">🔊 Hear it</button>`}
function refreshHear(){document.querySelectorAll('button.hear[hidden]').forEach(b=>{if(voiceFor(b.dataset.lang))b.hidden=false})}
if('speechSynthesis' in window){try{speechSynthesis.addEventListener('voiceschanged',refreshHear)}catch(e){}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button.hear');if(!b)return;const v=voiceFor(b.dataset.lang);if(!v)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(b.dataset.say);u.voice=v;u.lang=v.lang;u.rate=.85;speechSynthesis.speak(u)});
new MutationObserver(refreshHear).observe(document.getElementById('app'),{childList:true,subtree:true});
const secs=ms=>(Math.round(ms/100)/10).toFixed(1);
const niceDate=k=>new Date(k+'T12:00:00').toLocaleDateString(undefined,{day:'numeric',month:'short'});
/* Short, modest notes on why each area is worth doing (copywriter, checked against the research wording rules). */
const WHY={
 mind:'Games that get a little harder as you improve keep you working just past what feels easy, which is how skills grow. Research suggests the gains are clearest in the skills you practise, so a mix of games gives you the widest workout.',
 check:'Taking a few short tests each day gets your mind going. For following your progress, use your starting point and monthly check-ins, compared only with yourself. Sleep, stress and time of day affect any single result, so look at the pattern, not one day.',
 es:'A new language asks you to listen, remember and switch between words all at once, a good all-round workout. Learning something new and challenging is good mental exercise at any age, even if you never become fluent. Research on later-life learners is still young, so think of it as one part of a varied mix.',
 en:'Finding the exact word and reading closely keep your vocabulary active and your thinking clear. The cards bring words back over several days, and spacing practice like this is one of the best-supported ways to remember.',
 coach:'Saying your thoughts out loud in a clear order uses memory, planning and language together. Practising in private can make real conversations, at work or at the doctor’s, feel easier. Listening closely and saying back what you heard also helps people feel heard.',
 habits:'Movement, good sleep, meals with plenty of vegetables, and time with other people are all linked with better thinking in later life. Looking after hearing, eyesight and blood pressure matters too, because they affect how well we think.'};
const why=k=>`<details class="why"><summary>Why this helps</summary><p>${WHY[k]}</p></details>`;

/* ---------- brain games ---------- */
const AREAS=[['speed','Speed of seeing','var(--g-speed)'],['memory','Everyday memory','var(--g-memory)'],['shortmem','Short-term memory','var(--g-memory)'],['reasoning','Reasoning','var(--g-problem)'],['spatial','Spatial thinking','var(--g-flex)'],['attention','Attention and focus','var(--g-attention)'],['wordfind','Word finding','var(--g-language)'],['maths','Mental maths','var(--g-problem)']];
const AREAC=Object.fromEntries(AREAS.map(a=>[a[0],a[2]])),AREAN=Object.fromEntries(AREAS.map(a=>[a[0],a[1]]));
function yn(el,html,truth,done,q){el.innerHTML=`${html}<p class="gq">${q}</p><div class="yn"><button data-y="0">No</button><button data-y="1">Yes</button></div>`;
  el.querySelectorAll('[data-y]').forEach(b=>b.onclick=()=>{el.querySelectorAll('[data-y]').forEach(x=>x.disabled=true);done((b.dataset.y==='1')===truth)})}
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
  for(const lg of myLangs())UNITS[lg].slice(0,st.units[lg]+1).forEach(u=>u.w.forEach(w=>b.push([w.w,w.m,LG[lg].name,lg])));return b}
const FIND=[[
['a place where books are kept','library'],['you use it to cut paper','scissors'],['it hangs on a wall and tells you the time','clock'],['you sleep in it','bed'],['it keeps food cold','fridge'],['you wear it on your head','hat'],['water that falls from the sky as drops','rain'],['you cross a river on it','bridge'],['a person who treats sick animals','vet'],['the meal you eat in the morning','breakfast']],[
['a person who fixes water pipes','plumber'],['a book of maps','atlas'],['a shop that sells medicine','pharmacy'],['a long seat for several people','bench'],['a cloth you dry dishes with','towel'],['a person who cuts hair','barber'],['a room under a house','cellar'],['a thin, crunchy slice of potato sold in a bag','crisp'],['it measures how heavy you are','scales'],['a small boat with oars','rowboat']],[
['a person who writes a book','author'],['a feeling of great happiness','delight'],['to move slowly and quietly','creep'],['a large, unfriendly crowd','mob'],['a short, funny story','anecdote'],['someone who gives money to a good cause','donor'],['a quarrel that goes on for years','feud'],['tidy and well organised','orderly'],['a promise to do something','pledge'],['to make something clear','clarify']]];
const GAMES=[
{id:'snap',t:'Snap Match',area:'shortmem',icon:'◆',secs:45,d:'Does this shape match the one before? Answer as fast as you can.',how:'A shape appears. For each new shape, answer: is it the same as the previous one? From level 6, compare with the shape two before it. On a keyboard use ← No and → Yes.',
 trial(el,lvl,S,done){const sh=['●','▲','■','◆','★','✚','♥','♣'].slice(0,Math.min(8,2+lvl)),back=lvl>=6?2:1;S.h=S.h||[];
  let x;if(S.h.length>=back&&Math.random()<.45)x=S.h[S.h.length-back];else{do{x=sh[rnd(0,sh.length-1)]}while(S.h.length>=back&&x===S.h[S.h.length-back])}
  if(S.h.length<back){S.h.push(x);el.innerHTML=`<div class="sym">${x}</div><p class="gq">Remember this one</p>`;setTimeout(()=>done(null),900);return}
  const truth=x===S.h[S.h.length-back];S.h.push(x);yn(el,`<div class="sym pop">${x}</div>`,truth,done,back===1?'Same as the previous shape?':'Same as the shape two before?')}},
{id:'tiles',t:'Tile Recall',area:'shortmem',icon:'▦',secs:75,d:'Tiles light up for a moment. Tap them all back. The board grows as you succeed.',how:'Watch which tiles light up, then tap the same tiles. Get them all and the next board has one more tile; miss and it has one fewer.',
 trial(el,lvl,S,done){S.k=S.k||Math.min(12,2+lvl);const k=S.k,g=k<=4?3:k<=7?4:k<=11?5:6,cells=shuffle([...Array(g*g).keys()]).slice(0,k);
  el.innerHTML=`<p class="gq">Remember ${k} tiles</p><div class="tgrid" style="grid-template-columns:repeat(${g},minmax(0,1fr))">${Array.from({length:g*g},(_,i)=>`<button data-i="${i}" class="${cells.includes(i)?'lit':''}" disabled aria-label="Tile ${i+1}"></button>`).join('')}</div>`;
  setTimeout(()=>{if(!el.isConnected)return;el.querySelector('.gq').textContent='Tap the tiles';const bs=el.querySelectorAll('[data-i]');bs.forEach(b=>{b.classList.remove('lit');b.disabled=false});let got=0;
   bs.forEach(b=>b.onclick=()=>{const i=+b.dataset.i;b.disabled=true;
    if(cells.includes(i)){b.classList.add('lit');if(++got===k){S.k=Math.min(16,k+1);setTimeout(()=>done(true,k*5),250)}}
    else{b.classList.add('miss');bs.forEach(x=>{x.disabled=true;if(cells.includes(+x.dataset.i))x.classList.add('lit')});S.k=Math.max(2,k-1);setTimeout(()=>done(false),800)}})},900+k*120)}},
{id:'crowd',t:'Odd One Out',area:'attention',icon:'◎',secs:45,d:'Find the one character that’s different in a crowd of look-alikes.',how:'A grid of near-identical characters appears. Tap the one that is different. Grids get bigger as you improve.',
 trial(el,lvl,S,done){const g=Math.min(6,3+Math.ceil(lvl/2)),p=shuffle(PAIRS[rnd(0,PAIRS.length-1)]),odd=rnd(0,g*g-1);
  el.innerHTML=`<p class="gq">Tap the odd one</p><div class="tgrid crowd" style="grid-template-columns:repeat(${g},minmax(0,1fr))">${Array.from({length:g*g},(_,i)=>`<button data-i="${i}">${i===odd?p[1]:p[0]}</button>`).join('')}</div>`;
  el.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const r=+b.dataset.i===odd;if(!r){b.classList.add('miss');el.querySelector(`[data-i="${odd}"]`).classList.add('lit')}else b.classList.add('hit');el.querySelectorAll('[data-i]').forEach(x=>x.disabled=true);setTimeout(()=>done(r,10+g),r?0:500)})}},
{id:'flip',t:'Rule Flip',area:'attention',icon:'⇅',secs:45,d:'Top half: is the number even? Bottom half: is the letter a vowel?',how:'A number-letter pair lands in the top or bottom half. Top: is the number even? Bottom: is the letter a vowel? The rule depends on where it lands.',
 trial(el,lvl,S,done){const top=Math.random()<.5,n=rnd(1,9),v=Math.random()<.5,l=v?'AEIOU'[rnd(0,4)]:'BGKMPRST'[rnd(0,7)],card=lvl>=4&&Math.random()<.5?l+n:n+l;
  yn(el,`<div class="halves"><div class="${top?'on':''}"><small>Number even?</small><b>${top?card:''}</b></div><div class="${top?'':'on'}"><small>Letter a vowel?</small><b>${top?'':card}</b></div></div>`,top?n%2===0:v,done,top?'Is the number even?':'Is the letter a vowel?')}},
{id:'sums',t:'Quick Sums',area:'maths',icon:'±',secs:45,d:'Is the answer to each sum right? Answer quickly. The sums get harder as you improve.',how:'A sum appears with an answer. Is the answer right? Sums move from adding and taking away to times tables, then mixed sums like 4 + 3 × 2.',
 trial(el,lvl,S,done){const q=mkSum(lvl),tr=Math.random()<.5;let sh=q.c;if(!tr){const d=[-10,-2,-1,1,2,10][rnd(0,5)];sh=q.c+d<0?q.c+Math.abs(d):q.c+d}
  yn(el,`<div class="sym" style="font-size:clamp(1.7rem,9vw,2.6rem)">${q.t} = ${sh}</div>`,sh===q.c,done,'Is the answer right?')}},
{id:'turn',t:'Turn Around',area:'spatial',icon:'↻',secs:45,d:'Is the right-hand letter or number the same one turned round, or a mirror image?',how:'Compare the two. If the right one is the left one just turned round, answer Yes. If it is flipped like a mirror image, answer No.',
 trial(el,lvl,S,done){const gl='FRGJPL47Qe2'[rnd(0,10)],step=lvl<=2?90:lvl<=5?45:30,ang=rnd(1,360/step-1)*step,mir=Math.random()<.5;
  yn(el,`<div class="turn"><span>${gl}</span><span style="transform:rotate(${ang}deg) scaleX(${mir?-1:1})">${gl}</span></div>`,!mir,done,'Same one, just turned round?')}},
{id:'words',t:'Word Match',area:'wordfind',icon:'Aa',secs:45,d:'Does the word match the meaning? Mixes advanced English with words from your language lessons.',how:'A word and a meaning appear. Answer Yes if they match. English words are advanced vocabulary; language words come from the units you have unlocked.',
 trial(el,lvl,S,done){const b=wordBank(),it=b[rnd(0,b.length-1)],tr=Math.random()<.5,same=b.filter(x=>x[2]===it[2]&&x[1]!==it[1]),m=tr||!same.length?it[1]:same[rnd(0,same.length-1)][1];
  yn(el,`<div class="wpair"><small>${esc(it[2])}</small><b${it[3]?` lang="${it[3]}"`:''}>${esc(it[0])}</b><span>${esc(m)}</span></div>`,m===it[1],done,'Does it mean this?')}},
{id:'shop',t:'Shopping List',area:'memory',icon:'🛒',secs:75,d:'Remember a short list, then say whether an item was on it.',how:'A short shopping list appears for a few seconds, then disappears. After a short pause you are asked about one item: was it on the list? Lists get longer as you improve.',
 trial(el,lvl,S,done){const pool=['bread','milk','eggs','apples','soap','tea','rice','butter','stamps','batteries','candles','soup','cheese','coffee','carrots','towels','honey','flour','onions','pasta','fish','jam','oranges','salt'];
  const k=Math.min(8,2+Math.ceil(lvl*.7)),L=shuffle(pool).slice(0,k),rest=pool.filter(x=>!L.includes(x)),truth=Math.random()<.5,q=truth?L[rnd(0,k-1)]:rest[rnd(0,rest.length-1)];
  el.innerHTML=`<p class="gq">Remember this list</p><ul class="shop">${L.map(x=>`<li>${x}</li>`).join('')}</ul>`;
  setTimeout(()=>{el.innerHTML='<p class="gq">Wait a moment…</p>';setTimeout(()=>{yn(el,`<div class="sym" style="font-size:clamp(2rem,10vw,3rem)">${q}</div>`,truth,done,'Was it on the list?')},1500)},Math.max(2200,k*750))}},
{id:'next',t:'What Comes Next',area:'reasoning',icon:'…?',secs:60,d:'Find the pattern and pick the number that comes next.',how:'A row of numbers follows a pattern. Pick the number that comes next. Patterns get trickier as you improve.',
 trial(el,lvl,S,done){let a=rnd(1,9),seq=[],ans;const step=rnd(2,4+Math.floor(lvl/2));
  if(lvl<=2){seq=[0,1,2,3].map(i=>a+i*step);ans=a+4*step}
  else if(lvl<=4){const r=rnd(2,3);seq=[0,1,2,3].map(i=>a*Math.pow(r,i));ans=a*Math.pow(r,4)}
  else if(lvl<=6){const s2=rnd(2,4);seq=[0,1,2,3,4].map(i=>a+i*s2+(i%2?3:0)*0).map((v,i)=>i%2?v-0:v);seq=[a,a+step,a+step*2+1,a+step*3+1,a+step*4+2];ans=a+step*5+2}
  else if(lvl<=8){let x=a,d=step;for(let i=0;i<5;i++){seq.push(x);x+=d;d+=1}ans=x}
  else{const b=rnd(2,5);seq=[a,b,a+step,b+step,a+step*2];ans=b+step*2}
  const opts=new Set([ans]);while(opts.size<4){const d=[-3,-2,-1,1,2,3,4][rnd(0,6)]*Math.max(1,Math.floor(step/2));const v=ans+d;if(v>0&&v!==ans)opts.add(v)}
  const o=shuffle([...opts]);
  el.innerHTML=`<div class="sym" style="font-size:clamp(1.6rem,8vw,2.4rem)">${seq.join(', ')}, ?</div><p class="gq">What comes next?</p><div class="opts" style="width:100%;max-width:24rem">${o.map(v=>`<button data-v="${v}">${v}</button>`).join('')}</div>`;
  el.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{const ok=+b.dataset.v===ans;el.querySelectorAll('[data-v]').forEach(x=>{x.disabled=true;if(+x.dataset.v===ans)x.classList.add('right')});if(!ok)b.classList.add('wrong');done(ok,12)})}},
{id:'find',t:'Word Finding',area:'wordfind',icon:'W?',secs:60,d:'Read a description and pick the word it describes.',how:'A short description appears, such as “a place where books are kept”. Pick the word it describes. Later levels use less common words.',
 trial(el,lvl,S,done){const T=lvl<=3?FIND[0]:lvl<=7?FIND[1]:FIND[2],it=T[rnd(0,T.length-1)],pool=[...FIND[0],...FIND[1],...FIND[2]].map(x=>x[1]).filter(w=>w!==it[1]);
  const o=shuffle([it[1],...shuffle(pool).slice(0,3)]);
  el.innerHTML=`<p class="gq" style="max-width:22rem">${esc(it[0])}</p><div class="opts" style="width:100%;max-width:24rem">${o.map(w=>`<button data-w="${esc(w)}">${esc(w)}</button>`).join('')}</div>`;
  el.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{const ok=b.dataset.w===it[1];el.querySelectorAll('[data-w]').forEach(x=>{x.disabled=true;if(x.dataset.w===it[1])x.classList.add('right')});if(!ok)b.classList.add('wrong');done(ok,12)})}}];
function playGame(o,G){
  const gs=st.games[G.id]=st.games[G.id]||{lvl:1,best:0,hist:[]};const wasAway=awayAdjust(gs,dayKey());if(wasAway)save();
  o.el.innerHTML=`<div class="arena" style="--gc:${AREAC[G.area]}"><div class="intro"><div class="gicon" aria-hidden="true">${G.icon}</div><h2>${G.t}</h2><p>${G.how}</p><p class="gmeta">${AREAN[G.area]} · Level ${gs.lvl}${gs.best?' · Best '+gs.best:''} · ${G.secs} seconds</p>${wasAway?'<p class="gmeta">Welcome back. We started a bit easier.</p>':''}<button class="gbtn" id="pl">Play</button></div></div>`;
  $('#pl').onclick=async()=>{const ar=o.el.querySelector('.arena');
    ar.classList.add('playing');startPlay({m:'mind',id:G.id});ar.scrollIntoView({block:'start'});for(const c of[3,2,1]){if(!alive(o))return;ar.innerHTML=`<div class="intro"><div class="count">${c}</div></div>`;await sleep(650)}
    if(!alive(o))return;
    ar.innerHTML=`<div class="hud"><span>Score <b id="gsc">0</b></span><span class="mult" id="gm">Bonus ×1</span><span><span class="sr">Seconds left </span><span id="gt">${G.secs}</span></span></div><div class="tbar"><i id="gtb"></i></div><div class="gfb" id="gfb" aria-live="polite"></div><div class="play" id="pa"></div>`;ar.scrollIntoView({block:'start'});
    let score=0,streak=0,mult=1,n=0,right=0,over=false;const S={},t0=performance.now(),T=G.secs*1000,pa=$('#pa');
    const iv=setInterval(()=>{if(!alive(o)){clearInterval(iv);over=true;return}const left=T-(performance.now()-t0);$('#gtb').style.width=Math.max(0,left/T*100)+'%';$('#gt').textContent=Math.max(0,Math.ceil(left/1000));if(left<=0){clearInterval(iv);end()}},100);
    const next=()=>{if(over||!alive(o))return;G.trial(pa,gs.lvl,S,(ok,pts)=>{if(over)return;if(ok==null){next();return}
      n++;if(ok){right++;streak++;mult=Math.min(5,1+Math.floor(streak/3));score+=Math.round((pts||10)*mult*(1+(gs.lvl-1)*.1))}else{streak=0;mult=1}
      $('#gsc').textContent=score;$('#gm').textContent='Bonus ×'+mult;pa.classList.remove('fok','fbad');void pa.offsetWidth;pa.classList.add(ok?'fok':'fbad');$('#gfb').textContent=ok?'✓ Right':'✗ Not quite';setTimeout(next,ok?120:450)})};
    const end=()=>{if(over)return;over=true;if(!alive(o))return;endPlay();const acc=n?right/n:0,nb=score>gs.best,old=gs.lvl;if(nb)gs.best=score;
      const dl=applyLevel(gs,acc,n,dayKey());
      gs.hist.push({d:dayKey(),score,acc:+acc.toFixed(2),lvl:old});gs.hist=gs.hist.slice(-20);const stars=acc>=.9?3:acc>=.75?2:acc>=.5?1:0;
      ar.innerHTML=`<div class="intro"><div class="stars" aria-label="${stars} of 3 stars">${'★'.repeat(stars)}${'☆'.repeat(3-stars)}</div><div class="count">${score}</div><p>${nb?'New personal best. ':''}${right} of ${n} right.</p><p class="gmeta">${levelNote(gs,dl)}</p></div>`;
      finish(o,score,10+Math.round(acc*15),nb?'New best score.':'Game complete.')};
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
  if(d<0)return 'We moved you to level '+gs.lvl+' so it feels about right. It will rise again as you go.';
  return gs.hi===1?'Level '+gs.lvl+'. One more good session at this level and you move up.':'Staying at level '+gs.lvl+'. Steady practice is what counts.'}

function gIndex(id){if(id==='speed'){const h=st.log.find(l=>l.act==='speed');return h?cl((600-(st.adj.speed||500))/5.4):null}
  const g=st.games[id];if(!g||!g.hist.length)return null;return cl((g.lvl-1)*11+avg(g.hist.slice(-5).map(h=>h.acc))*45)}
function areaIdx(a){const v=MODS.mind.acts.filter(x=>x.area===a).map(x=>gIndex(x.id)).filter(x=>x!=null);return v.length?Math.round(avg(v)):null}
function lastPlayed(id){const l=st.log.find(x=>x.act===id);return l?l.d:''}
function workoutIds(){const d=dayKey();if(st.wk&&st.wk.d===d)return st.wk.ids;
  const ids=[],q=lastPlayed('speed');if(!q||q<dayKey(2))ids.push('speed');
  const order=AREAS.map(a=>a[0]).filter(a=>!(a==='speed'&&ids.length)).sort((a,b)=>(areaIdx(a)??-1)-(areaIdx(b)??-1)||Math.random()-.5);
  for(const a of order){if(ids.length>=3)break;const g=MODS.mind.acts.filter(x=>x.area===a&&!ids.includes(x.id)).sort((x,y)=>lastPlayed(x.id).localeCompare(lastPlayed(y.id)))[0];if(g)ids.push(g.id)}
  st.wk={d,ids,done:[]};save();return ids}
function workout(o){const ids=workoutIds(),wk=st.wk,nx=ids.find(id=>!wk.done.includes(id));
  o.el.innerHTML=`<p>Chosen to give the areas you’ve practised least a turn. Quick look joins every few days. About two minutes each.</p><ol class="wl">${ids.map(id=>{const a=MODS.mind.acts.find(x=>x.id===id);return`<li><span class="dot" style="background:${AREAC[a.area]}"></span>${esc(a.t)} <span class="note">${AREAN[a.area]}</span>${wk.done.includes(id)?' <b class="done">✓</b>':''}</li>`}).join('')}</ol>`;
  if(!nx){if(!wk.rec){wk.rec=1;record('mind','workout',null,20)}
    o.el.insertAdjacentHTML('beforeend',`<div class="tip"><b>Workout complete. See you tomorrow.</b></div><div class="acts"><a class="btn pri" href="#brain">See my progress</a><a class="btn" href="#today">Back to today</a></div>`);return}
  o.el.insertAdjacentHTML('beforeend',`<button class="gbtn solid" id="wn">${wk.done.length?'Next':'Start'}: ${esc(actName('mind',nx))}</button>`);
  $('#wn').onclick=()=>{const a=MODS.mind.acts.find(x=>x.id===nx);a.run({el:o.el,m:'mind',id:nx,tok:o.tok,onDone:()=>{if(!wk.done.includes(nx))wk.done.push(nx);save();workout(o)}})}}
function arcadeHTML(){const ids=workoutIds(),wk=st.wk,dn=wk.done.length,ai=AREAS.map(a=>areaIdx(a[0])),pl=ai.filter(x=>x!=null),ov=pl.length?Math.round(avg(pl)):null;
  return`<div id="list"><div class="wkc"><div class="k">Daily workout · about 6 minutes</div><h2>${dn>=3?'Done for today':dn?dn+' of 3 games played':'Today’s 3 games'}</h2>
   <div class="chips">${ids.map(id=>{const a=MODS.mind.acts.find(x=>x.id===id);return`<span class="chip" style="background:${AREAC[a.area]}">${wk.done.includes(id)?'✓ ':''}${esc(a.t)}</span>`}).join('')}</div>
   <button class="gbtn" data-a="workout">${dn>=3?'Review workout':dn?'Continue workout':'Start workout'}</button></div>
  <div class="banner" style="margin-top:1rem"><h2>${!st.base?'Take your starting point':checkupState().kind==='month'?'Your monthly check-in is ready':'Your starting point and check-ins'}</h2><p>${!st.base?'About 10 minutes. It shows where you begin, so you can follow your own progress.':checkupState().kind==='month'?'About 5 minutes.':'See how you are doing compared with your own starting point.'}</p><div class="acts"><a class="btn cta" href="#checkup">${!st.base?'Start':checkupState().kind==='month'?'Start the check-in':'See my results'}</a></div></div>
  <div class="acts" style="margin-top:1rem"><a class="btn" href="#check">Daily warm-up</a><span class="note">Six short tests to get your mind going. Not scored against anything.</span></div>
  <section><div class="hd"><h2>Skills profile</h2><span class="note">Overall ${ov??'–'} (compared with you, not others)</span></div>
   ${AREAS.map(([k,n,c],i)=>`<div style="margin:.7rem 0"><div class="prog"><span style="color:var(--ink);font-weight:700">${n}</span><span>${ai[i]??'Not played yet'}</span></div><div class="meter" role="img" aria-label="${n}: ${ai[i]??'not played yet'}"><i style="width:${ai[i]||0}%;background:${c}"></i></div></div>`).join('')}
   <p class="note">Each bar shows how you’re doing in that area, from your game level and recent answers. It only ever compares you with yourself.</p></section>
  <section><h2>All games</h2><div class="grid">${MODS.mind.acts.filter(a=>a.area).map(a=>{const g=st.games[a.id];return`<div class="gcard"><div class="top" style="background:${AREAC[a.area]}" aria-hidden="true">${a.icon}</div><div class="body"><span class="note">${AREAN[a.area]}${g?' · Level '+g.lvl:''}</span><h3>${a.t}</h3><p>${a.d}</p>${g&&g.best?`<span class="note">Best ${g.best}</span>`:a.id==='speed'&&st.best.speed?`<span class="note">Fastest flash ${secs(st.best.speed)} seconds</span>`:''}<button class="go pri" data-a="${a.id}" aria-label="Play ${esc(a.t)}">Play</button></div></div>`}).join('')}</div></section></div>`}

/* ---------- modules ---------- */
const coachVisible=c=>c[5]==='all'||c[5]===P().work;
const MODS={
mind:{n:'Brain games',s:'Quick games that adapt to you: speed, memory, attention, flexibility, problem solving and language.',c:'c1',i:'Bg',acts:[
 {id:'workout',t:'Daily workout',d:'Three games for you today.',run:workout},
 {id:'trail',t:'Word Trail',area:'wordfind',icon:'W',d:'A daily word to find: a clue and six guesses. Each guess tells you which letters are right.',run:o=>wordTrail(o,false)},
 {id:'speed',t:'Quick look',area:'speed',icon:'✦',d:'See a shape in the middle and a star at the edge, in a flash. Practises seeing speed.',run:speedDrill},
 ...GAMES.map(G=>({id:G.id,t:G.t,area:G.area,icon:G.icon,d:G.d,run:o=>playGame(o,G)}))]},
es:{n:'Spanish & French',s:'Learn a few words at a time, put them into short phrases, then read real sentences.',c:'c2',i:'Lg',acts:[
 {id:'words',t:'Word builder',d:'Learn this unit’s eight core words, then practise them as cards.',run:o=>wordBuilder(o)},
 {id:'phrases',t:'Phrase builder',d:'Build short phrases from word tiles. Get 3 of 4 right to open the next unit.',run:o=>phraseBuilder(o)},
 {id:'esvocab',t:'More vocabulary',d:'Everyday words, with cards that bring back the ones you miss.',run:o=>flash(o,st.lang)},
 {id:'eslevel',t:'Level check',d:'Already know some? Eight sentences, from easy to harder, show where to start. Beginners can skip this.',run:esLevel},
 {id:'essent',t:'Understand sentences',d:'Pick the right meaning of real-world sentences.',run:esSent}]},
en:{n:'Advanced English',s:'Richer vocabulary, reading, and the precise word for what you mean.',c:'c3',i:'En',acts:[
 {id:'precise',t:'The precise word',d:'Choose the word that says exactly what you mean.',run:precise},
 {id:'envocab',t:'Advanced vocabulary',d:'Cards with everyday examples that bring back the ones you miss.',run:o=>flash(o,'en')},
 {id:'read',t:'Reading',d:'A short passage and three questions.',run:reading},
 {id:'sharpen',t:'Sharpen a sentence',d:'Rewrite a vague sentence into clear English.',run:sharpen}]},
coach:{n:'Speaking practice',s:'Small talk, storytelling, clear explanations and listening. Say your answer out loud (nobody hears it but you), then check yourself.',c:'c4',i:'Sp',acts:[
 ...COACH.map((c,k)=>({id:'coach'+k,work:c[5]!=='all',t:c[1],d:c[0]+' · '+c[4]+' seconds',show:()=>coachVisible(c),run:o=>coachDrill(o,c)})),
 ...LISTEN.map((l,k)=>({id:'listen'+k,t:'Listening: '+l[2],d:'Show '+l[3]+' you’ve understood what they said.',run:o=>listenDrill(o,l)}))]}};
const ORDER=['mind','es','en','coach'];
const GOAL_OF={mind:'brain',es:'lang',en:'en',coach:'talk'};
const myDesks=()=>{const d=ORDER.filter(m=>hasGoal(GOAL_OF[m])&&(m!=='es'||myLangs().length));return d.length?d:ORDER.filter(m=>m!=='es'||myLangs().length)};
const shown=a=>!a.show||a.show();
function esTitle(){const l=myLangs();return l.length===1?LG[l[0]].name:'Spanish & French'}

/* ---------- navigation ---------- */
const ICONS={
 today:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 15l2.5 2.5L16 13"/></svg>',
 brain:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/></svg>',
 learn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6.5C5.5 5 8.5 5 12 7c3.5-2 6.5-2 9-.5V19c-2.5-1.5-5.5-1.5-9 .5-3.5-2-6.5-2-9-.5z"/><path d="M12 7v12.5"/></svg>',
 me:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>'};
const MOD_ICON={mind:ICONS.brain,es:ICONS.learn,en:ICONS.learn,coach:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>'};
const TABS=[['today','Today'],['brain','Brain'],['learn','Learn'],['me','Me']];
const TAB_OF={today:'today',check:'brain',checkup:'brain',mind:'brain',brain:'brain',learn:'learn',es:'learn',en:'learn',coach:'learn',me:'me',settings:'me',install:'me',backup:'me'};
const TITLES={today:'Today',check:'Daily warm-up',checkup:'Starting point and check-ins',mind:'Brain games',brain:'Brain games',learn:'Learn',es:'Languages',en:'Advanced English',coach:'Speaking practice',me:'Me',settings:'Settings',backup:'Keep my progress safe',install:'Install on your phone',welcome:'Welcome'};
function nav(tab){$('#tabs').innerHTML=TABS.map(([k,t])=>`<li><a href="#${k}"${tab===k?' aria-current="page"':''}>${ICONS[k]}<span>${t}</span></a></li>`).join('')}
function route(){run++;$('#toast').classList.remove('show');if(booted&&isPlaying())endPlay();const v=(location.hash||'#today').slice(1);
  if(!me.onboarded&&v!=='install'){document.body.classList.add('no-tabs');onboarding();return}
  document.body.classList.remove('no-tabs');
  const tab=TAB_OF[v]||'today';nav(tab);
  if(v==='mind'||v==='brain')modView('mind');else if(MODS[v])modView(v);else if(v==='check')checkView();else if(v==='checkup')checkupView();
  else if(v==='learn')learnView();else if(v==='me')meView();else if(v==='settings')settingsView();else if(v==='backup')backupView();else if(v==='install')installView();else home();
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
function ruleReview(){
  const desks=myDesks(),w=st.log.filter(l=>l.d>=dayKey(6)),cnt=Object.fromEntries(desks.map(m=>[m,w.filter(l=>l.mod===m).length]));
  const low=desks.slice().sort((a,b)=>cnt[a]-cnt[b])[0];
  const plan={};WD.forEach((d,k)=>{plan[d]=desks.map(m=>{const a=MODS[m].acts.filter(shown);return(m==='mind'&&k%2?a[0]:a[(k+desks.indexOf(m))%a.length]).id})});
  return{summary:`${w.length} session${w.length===1?'':'s'} in the last 7 days. ${m2n(low)} had the least practice, so it comes first more often this week. A little of everything is the aim.`,focus:'A short session each day, a bit of every area, and Quick look every other day.',plan,habits:`Brisk activity ${weekCount('aer')} of 4 days and strength ${weekCount('str')} of 2 this week.`,at:dayKey(),auto:true}}
const m2n=m=>m==='es'?esTitle():MODS[m].n;
function home(){
  const d=dayKey(),td=st.days[d]||{},desks=myDesks(),withCheck=hasGoal('brain')||!P().goals.length,total=desks.length+(withCheck?1:0),done=desks.filter(m=>td[m]).length+(withCheck&&st.tests[d]?1:0),nm=P().name.trim();
  const showInstall=me.firstDone&&!me.installDismissed&&!isStandalone();
  const active=Array.from({length:28},(_,k)=>{const x=st.days[dayKey(27-k)];return x?Object.values(x).reduce((a,b)=>a+b,0):0});
  $('#app').innerHTML=`<h1>${nm?'Hello, '+esc(nm):'Today'}</h1>
  <p class="sub">${new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})} · ${done} of ${total} done today. One activity from each area takes about ${P().minutes} minutes.</p>
  ${(()=>{const r=getResume();return r&&!isPlaying()?`<div class="banner" id="resume"><h2>Pick up where you left off?</h2><p>You were in the middle of ${r.checkup?'your starting point':r.check?'the daily warm-up':esc((findAct(r.id)||{a:{t:'a game'}}).a.t)}. It will start again from the beginning.</p><div class="acts"><button class="pri" id="rsc">Continue</button><button id="rsf">Start fresh</button></div></div>`:''})()}
  ${(()=>{const n=nudgeFor();return n?`<div class="banner" id="nudge"><h2>This week, try something new: ${esc(n.it[0])}</h2><p>${esc(n.it[1])} Learning new things keeps your mind adapting at any age.</p><div class="acts"><a class="btn cta" href="${n.it[2]}">Try it</a><button id="nudgex">Not now</button></div></div>`:''})()}
  ${(()=>{const k=checkupState().kind;if(!me.firstDone||k==='wait')return'';return`<div class="banner"><h2>${k==='base'?'Take your starting point':'Your monthly check-in is ready'}</h2><p>${k==='base'?'About 10 minutes. It shows where you begin, so you can follow your own progress.':'About 5 minutes, with fresh questions.'}</p><div class="acts"><a class="btn cta" href="#checkup">${k==='base'?'Start':'Start the check-in'}</a></div></div>`})()}
  ${needBackup()?`<div class="banner"><h2>Back up your progress</h2><p>${me.lastBackup?'It has been '+daysAgo(me.lastBackup)+' since your last backup.':'You have not made a backup yet.'} It takes a few seconds and keeps your progress safe if you change phone.</p><div class="acts"><a class="btn cta" href="#backup">Back up now</a></div></div>`:''}
  ${showInstall?`<div class="banner" id="instb"><h2>Put Cerebral Dojo on your home screen</h2><p>Open it with one tap, like any app. On iPhones it also helps keep your progress safe. About 30 seconds.</p><div class="acts"><a class="btn cta" href="#install">Show me how</a><button id="instx">Not now</button></div></div>`:''}
  <h2 style="margin:1.2rem 0 .5rem">Today’s plan</h2>
  <div class="plan">${withCheck?`<div class="row"><span class="ico c0" aria-hidden="true">${ICONS.today}</span><div><div class="k">Daily warm-up · 5 minutes</div><div class="t">${st.tests[d]?'Done for today. Nice work':'Six quick tests to get going'}</div></div>
   ${st.tests[d]?`<span class="done">✓ Done</span>`:`<a class="btn cta" href="#check">Start</a>`}</div>`:''}${desks.map(m=>{const a=suggest(m);return`<div class="row"><span class="ico ${MODS[m].c}" aria-hidden="true">${MOD_ICON[m]}</span>
   <div><div class="k">${m2n(m)}</div><div class="t">${a.t}</div></div>
   ${td[m]?`<span class="done">✓ Done</span>`:`<button class="pri" data-go="${m}|${a.id}" aria-label="Start ${esc(a.t)}">Start</button>`}</div>`}).join('')}</div>
  <section class="stage"><div class="hd"><h2>This week’s plan</h2><span class="note">${st.review?'Made '+esc(st.review.at):'Not made yet'}</span></div>
   ${st.review?`<p id="rvS"></p><div class="tip"><b>This week:</b> <span id="rvF"></span></div><p class="note" id="rvH"></p>`:'<p>After a few sessions, tap below for a weekly plan. It looks at what you’ve practised and gives every area a turn.</p>'}
   <div class="acts"><button class="cta" id="rvB">${st.review?'Update my plan':'Make my plan'}</button></div></section>
  <details class="fold"><summary>Healthy habits: tick what you did today</summary>${why('habits')}
   <div class="opts">${HAB.map(h=>{const on=(st.habits[d]||[]).includes(h[0]);return`<button class="hab" data-h="${h[0]}" aria-pressed="${on}">${h[1]}<br><span class="note">${weekCount(h[0])} of ${h[2]} this week</span></button>`}).join('')}</div>
   <p class="note">A good week: brisk activity on 4 days and strength exercises twice. It also helps to keep hearing, eyesight, blood pressure and cholesterol checks up to date with your doctor.</p></details>
  <section><div class="hd"><h2>Last four weeks</h2><span class="note">Days in a row: ${streakNow()}</span></div>
   <div class="heat" role="img" aria-label="Active on ${active.filter(Boolean).length} of the last 28 days">${active.map((n,k)=>`<i class="${n?'on':''}" title="${dayKey(27-k)}: ${n}"></i>`).join('')}</div></section>`;
  $('#app').querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const[m,id]=b.dataset.go.split('|');location.hash=m;setTimeout(()=>openAct(m,id),0)});
  if(st.review){const r=st.review;$('#rvS').textContent=r.summary||'';$('#rvF').textContent=r.focus||'';$('#rvH').textContent=r.habits||''}
  $('#rvB').onclick=()=>{st.review=ruleReview();save();home();toast('Plan updated');$('#rvB').focus()};
  const rc=$('#rsc');if(rc){const r=getResume();rc.onclick=()=>{if(r.checkup)location.hash='#checkup';else if(r.check)location.hash='#check';else{location.hash='#brain';setTimeout(()=>openAct('mind',r.id),60)}};$('#rsf').onclick=()=>{try{localStorage.removeItem(RESUME_KEY)}catch(e){}$('#resume').remove()}}
  const nx=$('#nudgex');if(nx)nx.onclick=()=>{const d=new Date();d.setDate(d.getDate()+7);me.nudgeHide=d.toLocaleDateString('en-CA');saveMe();$('#nudge').remove()};
  const ix=$('#instx');if(ix)ix.onclick=()=>{me.installDismissed=true;saveMe();$('#instb').remove()};
  $('#app').querySelectorAll('.hab').forEach(b=>b.onclick=()=>{const h=st.habits[d]=st.habits[d]||[],k=b.dataset.h;const i=h.indexOf(k);i<0?h.push(k):h.splice(i,1);
    const ds=Object.keys(st.habits).sort();if(ds.length>60)delete st.habits[ds[0]];save();
    b.setAttribute('aria-pressed',String(i<0));b.querySelector('.note').textContent=weekCount(k)+' of '+HAB.find(x=>x[0]===k)[2]+' this week'});
}
const LEGACY={span:'Digit span',stroop:'Colour clash',seq:'Number patterns',switch:'Rule switch'};
function actName(m,id){if(id==='check')return'Daily warm-up';if(LEGACY[id])return LEGACY[id];const a=MODS[m]&&MODS[m].acts.find(x=>x.id===id);return a?a.t:id}
function modView(m){
  const M=MODS[m],title=m==='es'?esTitle():M.n;
  if(m==='es'&&!myLangs().includes(st.lang))st.lang=myLangs()[0]||'es';
  const crumb=m==='mind'?'':`<a class="crumb" href="#learn">‹ Learn</a>`;
  if(m==='mind')$('#app').innerHTML=`<h1>${M.n}</h1><p class="sub">${M.s}</p>${why('mind')}<div id="stage"></div>`+arcadeHTML();
  else if(m==='es'&&!myLangs().length)$('#app').innerHTML=`${crumb}<h1>Languages</h1><p class="sub">You haven’t picked a language yet.</p><a class="btn cta" href="#settings">Choose Spanish or French</a><div id="stage"></div><div id="list"></div>`;
  else $('#app').innerHTML=`${crumb}<h1>${title}</h1><p class="sub">${M.s}</p>${why(m)}<div id="stage"></div>
  ${m==='coach'?`<p class="note">Work drills picked for: <b>${esc((WORK_TYPES.find(w=>w[0]===P().work)||WORK_TYPES[5])[1])}</b>. <a href="#settings">Change</a></p>`:''}
  <div class="grid" id="list">${M.acts.filter(shown).sort((x,y)=>(y.work?1:0)-(x.work?1:0)).map(a=>`<div class="card"><h3>${a.t}</h3>${a.work?'<span class="note"><b>For your work</b></span>':''}<p>${a.d}</p>
   ${st.best[a.id]!=null?`<span class="note">Best: ${st.best[a.id]}</span>`:''}
   <button class="go pri" data-a="${a.id}" aria-label="Start ${esc(a.t)}">Start</button></div>`).join('')}</div>`;
  $('#list').querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>openAct(m,b.dataset.a));
  if(m==='es'&&myLangs().length){const ls=myLangs(),lv=st[L().lvl];
    $('#stage').insertAdjacentHTML('beforebegin',`<div class="acts" style="margin:-.4rem 0 1rem">${ls.length>1?ls.map(k=>`<button class="lsw ${st.lang===k?'pri':''}" data-l="${k}" aria-pressed="${st.lang===k}" lang="${k}">${LG[k].native}</button>`).join(''):''}<span class="note">${L().name}: unit ${st.units[st.lang]+1} of 6 · ${lv?LEVEL_NAMES[lv]+' level':'beginner path'}</span></div>`);
    $('#app').querySelectorAll('.lsw').forEach(b=>b.onclick=()=>{st.lang=b.dataset.l;save();modView('es');$('.lsw[aria-pressed="true"]')?.focus()})}
}
function openAct(m,id){
  const a=MODS[m].acts.find(x=>x.id===id);if(!a||!$('#stage'))return;run++;
  $('#list').style.display='none';
  const s=$('#stage');s.className='stage';s.innerHTML=`<button class="back">‹ Back to ${m==='mind'?'all games':(m==='es'?esTitle():MODS[m].n)}</button><h2 style="margin:.4rem 0 .2rem" tabindex="-1" id="acth">${a.t}</h2><p class="note" style="margin:0 0 .7rem">${a.d}</p><div id="body"></div>`;
  s.querySelector('.back').onclick=()=>guardLeave(()=>{run++;endPlay();modView(m);focusHeading()});
  a.run({el:$('#body'),m,id,tok:run});window.scrollTo(0,0);$('#acth').focus({preventScroll:true});
}
const alive=o=>o.tok===run&&document.body.contains(o.el);
function finish(o,score,xp,msg){if(!alive(o))return;record(o.m,o.id,score,xp);
  if(o.onDone){o.el.insertAdjacentHTML('beforeend',`<div class="acts"><button class="gbtn solid cont">Continue workout</button></div>`);o.el.querySelector('.cont').onclick=o.onDone;return}
  const nextP=o.m==='es'&&o.id==='words';
  o.el.insertAdjacentHTML('beforeend',`<div class="tip" role="status"><b${o.msgLang?` lang="${o.msgLang}"`:''}>${esc(msg)}</b> <span class="note">Saved on this phone.</span></div><div class="acts">${nextP?'<button class="cta nextp">Next: Phrase builder</button>':''}<button class="${nextP?'':'pri '}again">Go again</button><a class="btn" href="#today">Back to today</a></div>`);
  o.el.querySelector('.again').onclick=()=>openAct(o.m,o.id);if(nextP)o.el.querySelector('.nextp').onclick=()=>openAct('es','phrases');
  o.el.scrollIntoView({block:'start'})}

/* ---------- daily check ---------- */
const DOM=[['rt','Reaction'],['speed','Speed of seeing'],['mem','Short-term memory'],['att','Focus'],['flex','Switching'],['lang','Words']];
const cl=x=>Math.max(0,Math.min(100,Math.round(x)));
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
function checkView(){
  const d=dayKey(),ks=Object.keys(st.tests).sort(),today=st.tests[d];
  $('#app').innerHTML=`<a class="crumb" href="#brain">‹ Brain</a><h1>Daily warm-up</h1>${why('check')}<p class="sub">Six short tests to get your mind going: reaction, speed of seeing, memory, focus, switching and words. About 5 minutes. There is no score to beat, and it is not compared with other days. Your starting point and monthly check-ins are the way to follow your progress.</p>
  <div id="stage"></div>
  <div id="cv"><div class="stage" style="margin-top:0">${today?`<h2>Warm-up done for today</h2><p class="note">Nice work. You can do it again for practice; only the first one each day is kept.</p><div class="acts"><button id="go">Practise again</button></div>`:`<h2>Today’s warm-up is ready</h2><p class="note">${ks.length?ks.length+' warm-up'+(ks.length>1?'s':'')+' so far.':'Take your time. Nothing here is a test you can fail.'}</p><div class="acts"><button class="cta" id="go">Start the warm-up</button></div>`}</div>
  <p class="note" style="margin-top:1.2rem">Sleep, coffee, stress and time of day change how you feel on any one day. This is a practice activity, not a medical test. If you are ever worried about your memory, talk to your doctor.</p>
  <p><a class="btn" href="#checkup">Starting point and monthly check-ins</a></p></div>`;
  $('#go').onclick=runCheck;
}
async function runCheck(){
  const tok=++run;$('#cv').style.display='none';const s=$('#stage');s.className='stage playing';startPlay({check:true});s.scrollIntoView({block:'start'});
  s.innerHTML='<button class="back">← Cancel</button><div id="body"></div>';s.querySelector('.back').onclick=()=>guardLeave(()=>{run++;endPlay();checkView()});
  const el=$('#body'),ok=()=>tok===run,R={};
  const head=(n,t)=>`<div class="prog"><span>Test ${n} of 6</span><span>${t}</span></div>`;
  const pick=(q,opts)=>new Promise(r=>{el.innerHTML=q+`<div class="opts">${opts.map((o,k)=>`<button data-k="${k}">${o}</button>`).join('')}</div>`;el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>r(+b.dataset.k))});
  // 1 reaction
  const rts=[];
  for(let i=0;i<5;i++){if(!ok())return;
    el.innerHTML=head(1,'Reaction '+(i+1)+' / 5')+`<p class="note">Tap as soon as the box says <b>Tap!</b></p><button class="rx" id="rx">Wait…</button>`;
    const v=await new Promise(res=>{let go=false,t0=0;const b=$('#rx');const tm=setTimeout(()=>{go=true;b.classList.add('go');b.textContent='Tap!';t0=performance.now()},rnd(1200,3200));
      b.onclick=()=>{if(!go){clearTimeout(tm);b.textContent='A little early. Wait for the word Tap.';b.onclick=null;setTimeout(()=>res(null),1000);return}b.onclick=null;res(performance.now()-t0)}});
    if(v==null)i--;else rts.push(v)}
  rts.sort((a,b)=>a-b);R.rtMs=Math.round(rts[2]);R.rt=cl((600-R.rtMs)/3.5);
  // 2 speed
  let ms=500;const POS=[0,1,2,3,5,6,7,8];
  for(let i=0;i<8;i++){if(!ok())return;const sh=Math.random()<.5?'●':'◆',star=POS[rnd(0,7)];
    el.innerHTML=head(2,'Quick look '+(i+1)+' / 8')+`<div class="sg">${Array.from({length:9},(_,k)=>`<div>${k===4?'+':''}</div>`).join('')}</div>`;
    await sleep(600);if(!ok())return;el.querySelector('.sg').innerHTML=Array.from({length:9},(_,k)=>`<div>${k===4?sh:k===star?'★':''}</div>`).join('');
    await sleep(ms);if(!ok())return;el.querySelector('.sg').innerHTML=Array.from({length:9},()=>'<div class="mask"></div>').join('');await sleep(250);if(!ok())return;
    const c=await pick(head(2,'Centre shape?'),['● Circle','◆ Diamond']);if(!ok())return;
    el.innerHTML=head(2,'Where was the star?')+`<div class="sg">${Array.from({length:9},(_,k)=>k===4?'<div></div>':`<button data-p="${k}" aria-label="Position ${k+1}"></button>`).join('')}</div>`;
    const p=await new Promise(r=>el.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>r(+b.dataset.p)));
    ms=(['●','◆'][c]===sh&&p===star)?Math.max(40,ms*.8):Math.min(1000,ms*1.2)}
  R.speedMs=Math.round(ms);R.speed=cl((600-ms)/5.4);
  // 3 memory
  let len=3,best=2,miss=0;
  while(miss<2&&len<=10){if(!ok())return;const ds=Array.from({length:len},()=>rnd(0,9));
    el.innerHTML=head(3,len+' digits')+'<div class="big" id="dig">Ready</div>';await sleep(700);
    for(const x of ds){if(!ok())return;$('#dig').textContent=x;await sleep(750);$('#dig').textContent='';await sleep(200)}
    if(!ok())return;
    el.innerHTML=head(3,len+' digits')+`<form id="f"><label for="ans">Type the digits in order</label><input id="ans" inputmode="numeric" autocomplete="off"><div class="acts"><button class="pri">Check</button></div></form>`;$('#ans').focus();
    const a=await new Promise(r=>$('#f').onsubmit=e=>{e.preventDefault();r($('#ans').value.replace(/\D/g,''))});
    if(a===ds.join('')){best=len;len++;miss=0}else miss++}
  R.span=best;R.mem=cl((best-3)/6*100);
  // 4 attention, 5 flexibility
  let hit=0,tm=[];
  for(let i=0;i<12;i++){if(!ok())return;const left=Math.random()<.5,dir=left?'←':'→',fl=Math.random()<.5?dir:(left?'→':'←');
    el.innerHTML=head(4,'Arrow focus '+(i+1)+' / 12')+`<p class="note" style="text-align:center">Which way does the <b>middle</b> arrow point?</p><div class="flank">${fl}${fl}${dir}${fl}${fl}</div><div class="opts"><button data-k="0">← Left</button><button data-k="1">Right →</button></div>`;
    const t0=performance.now();const k=await new Promise(r=>el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>r(+b.dataset.k)));tm.push(performance.now()-t0);if((k===0)===left)hit++}
  R.attMs=Math.round(avg(tm));R.att=cl(hit/12*100*Math.min(1,Math.max(0,(1600-R.attMs)/1000)));
  hit=0;tm=[];
  for(let i=0;i<12;i++){if(!ok())return;const par=Math.random()<.5,n=[1,2,3,4,6,7,8,9][rnd(0,7)],L=par?['Odd','Even']:['Low (1–4)','High (6–9)'],right=par?(n%2?0:1):(n<5?0:1);
    el.innerHTML=head(5,'Rule switch '+(i+1)+' / 12')+`<p style="text-align:center;font-weight:600;color:${par?'var(--c1)':'var(--c2)'};margin:8px 0 0">${par?'Odd or even?':'Low or high?'}</p><div class="big">${n}</div><div class="opts">${L.map((t,k)=>`<button data-k="${k}">${t}</button>`).join('')}</div>`;
    const t0=performance.now();const k=await new Promise(r=>el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>r(+b.dataset.k)));tm.push(performance.now()-t0);if(k===right)hit++}
  R.flexMs=Math.round(avg(tm));R.flex=cl(hit/12*100*Math.min(1,Math.max(0,(2200-R.flexMs)/1300)));
  // 6 language
  const lq=lg=>{const ps=UNITS[lg].slice(0,st.units[lg]+1).flatMap(u=>u.p),all=UNITS[lg].flatMap(u=>u.p),p=ps[rnd(0,ps.length-1)];const q=mkq(`${LG[lg].name}: what does “${p[1]}” mean?`,p[0],shuffle(all.filter(x=>x[0]!==p[0])).slice(0,2).map(x=>x[0]));q.html=`${LG[lg].name}: what does “<span lang="${lg}">${esc(p[1])}</span>” mean?`;return q};
  const qs=[...myLangs().map(lq),...shuffle(PRECISE).slice(0,4-myLangs().length).map(p=>mkq(p[0],p[1][p[2]],p[1].filter((_,k)=>k!==p[2])))];
  hit=0;for(const[i,q]of qs.entries()){if(!ok())return;const k=await pick(head(6,'Language '+(i+1)+' / 4')+`<p style="font-size:1.1rem;font-weight:700">${q.html||esc(q.q)}</p>`,q.o.map(esc));if(k===q.a)hit++}
  R.lang=cl(hit/4*100);
  if(!ok())return;
  R.total=cl(avg(DOM.map(([k])=>R[k])));
  endPlay();const first=!st.tests[dayKey()];if(first)st.tests[dayKey()]={done:1};
  const ks=Object.keys(st.tests).sort();if(ks.length>365)delete st.tests[ks[0]];
  if(first)record('mind','check',R.total,25);else save();
  checkView();window.scrollTo(0,0);
}

/* ---------- starting point and monthly check-in (MG-19) ---------- */
const CHECK_GAME={memory:'shop',shortmem:'snap',reasoning:'next',spatial:'turn',attention:'crowd',wordfind:'find',maths:'sums'};
const SPEED_TRIAL={trial(el,lvl,S,done){const sh=['●','▲','■','◆'],t=rnd(0,3);el.innerHTML='<div class="sym">+</div>';
  setTimeout(()=>{el.innerHTML=`<div class="sym">${sh[t]}</div>`;setTimeout(()=>{el.innerHTML='<div class="sym">…</div>';setTimeout(()=>{
    el.innerHTML=`<p class="gq">Which shape did you see?</p><div class="opts" style="width:100%;max-width:24rem">${sh.map((x,i)=>`<button data-i="${i}" aria-label="${['circle','triangle','square','diamond'][i]}">${x}</button>`).join('')}</div>`;
    el.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const ok=+b.dataset.i===t;el.querySelectorAll('[data-i]').forEach(x=>{x.disabled=true;if(+x.dataset.i===t)x.classList.add('right')});if(!ok)b.classList.add('wrong');done(ok)})},250)},130)},700)}};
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
function checkupView(){
  const S=checkupState(),done=st.base;
  let h=`<a class="crumb" href="#brain">‹ Brain</a><h1>Starting point and check-ins</h1><p class="sub">A starting point is how you do today, across all 8 thinking skills. Once a month, a short check-in shows how you are doing compared with your own starting point. It is never compared with anyone else, and it is not a medical test.</p><div id="stage"></div><div id="cv">`;
  if(S.kind==='base')h+=`<div class="stage" style="margin-top:0"><h2>Your starting point</h2><p>About 10 minutes. First a short practice that doesn’t count, then 8 short sections, one for each skill. There is no pass or fail. You can stop at any time and start again later.</p><div class="acts"><button class="cta" id="cu">Start</button></div></div>`;
  else if(S.kind==='month')h+=`<div class="stage" style="margin-top:0"><h2>Your monthly check-in is ready</h2><p>About 5 minutes, with fresh questions each time.</p><div class="acts"><button class="cta" id="cu">Start the check-in</button></div></div>`;
  else h+=`<div class="stage" style="margin-top:0"><h2>All up to date</h2><p>Your next check-in opens in ${S.days} day${S.days===1?'':'s'}. There is no need to do more.</p></div>`;
  if(done){const all=[{d:done.d,skills:done.skills,b:1},...st.checks];
    h+=`<section><h2>Your results so far</h2>${all.slice().reverse().map((c,i)=>{const isB=!!c.b,cmp=!isB;return`<div class="stage" style="margin-top:.6rem"><b>${isB?'Starting point':'Check-in'} · ${niceDate(c.d)}</b><ul class="log">${AREAS.map(([k,n])=>`<li><span>${n}</span><span>${isB?Math.round(c.skills[k]/12.5)+' of 8 right':Math.round(c.skills[k]/20)+' of 5 right'}</span></li>`).join('')}</ul>${cmp?`<p><b>Overall, compared with your starting point: ${overallLabel(c,done)}</b></p>`:''}</div>`}).join('')}
    <p class="note">“Steady” means within the normal ups and downs of any day. Results change with sleep, mood and health, and a short check can vary a lot. This is not a medical test. If you are ever worried about your memory, talk to your doctor.</p></section>`;
    const n=st.checks.length;if(n>=2&&lowerCheck(st.checks[n-1],done)&&lowerCheck(st.checks[n-2],done))h+=`<div class="banner"><h2>A gentle note</h2><p>Scores go up and down with sleep, mood and health. If you are ever worried about your memory, it is a good idea to talk to your doctor.</p></div>`}
  h+='</div>';$('#app').innerHTML=h;const b=$('#cu');if(b)b.onclick=()=>runCheckup(S.kind)}
async function runCheckup(kind){
  const tok=++run;$('#cv').style.display='none';const s=$('#stage');s.className='stage playing';startPlay({checkup:true});s.scrollIntoView({block:'start'});
  s.innerHTML='<button class="back">← Stop for now</button><div id="body"></div>';s.querySelector('.back').onclick=()=>guardLeave(()=>{run++;endPlay();checkupView()});
  const el=$('#body'),ok=()=>tok===run,N=kind==='base'?8:5,skills={};
  const cont=(h)=>new Promise(r=>{el.innerHTML=h+'<div class="acts"><button class="cta" id="cc">Continue</button></div>';$('#cc').onclick=r;$('#cc').focus({preventScroll:true})});
  if(kind==='base'){
    await cont('<h2>First, a short practice</h2><p>These next few questions don’t count. They just show you how it works.</p>');if(!ok())return;
    const play=document.createElement('div');el.innerHTML='';el.appendChild(play);
    for(let i=0;i<3;i++){const G=GAMES.find(g=>g.id==='sums');await new Promise(res=>G.trial(play,1,{},()=>setTimeout(res,500)));if(!ok())return}
  }
  let idx=0;
  for(const [k,name] of AREAS){idx++;
    await cont(`<div class="prog"><span>Part ${idx} of 8</span><span>${name}</span></div><h2>${name}</h2><p>${N} short questions. Take your time and do your best.</p>`);if(!ok())return;
    const G=k==='speed'?SPEED_TRIAL:GAMES.find(g=>g.id===CHECK_GAME[k]),S={};let right=0,n=0;
    while(n<N){if(!ok())return;const holder=document.createElement('div');el.innerHTML=`<div class="prog"><span>${name}</span><span>${n+1} of ${N}</span></div>`;el.appendChild(holder);
      const r=await new Promise(res=>G.trial(holder,CHECK_LVL,S,v=>setTimeout(()=>res(v),350)));if(!ok())return;
      if(r==null)continue;n++;if(r)right++}
    skills[k]=Math.round(right/N*100)}
  endPlay();
  if(kind==='base')st.base={d:dayKey(),skills};else{st.checks.push({d:dayKey(),skills});st.checks=st.checks.slice(-24)}
  record('mind','checkup',null,30);save();checkupView();window.scrollTo(0,0);toast(kind==='base'?'Your starting point is saved.':'Check-in saved.')}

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
  let guesses=[],hinted=false,over=false;
  const draw=()=>{
    const rows=guesses.map(g=>{const r=trailFeedback(word,g),a=r.filter(x=>x==='r').length,e=r.filter(x=>x==='e').length;
      return`<div class="trow"><div class="tl">${[...g].map((c,i)=>`<span class="tc t${r[i]}"><b>${c.toUpperCase()}</b><i aria-hidden="true">${r[i]==='r'?'✓':r[i]==='e'?'○':'✗'}</i><span class="sr">${r[i]==='r'?'right place':r[i]==='e'?'in the word, wrong place':'not in the word'}</span></span>`).join('')}</div><p class="note">${a} letter${a===1?'':'s'} in the right place${e?', '+e+' in the word but in the wrong place':''}.</p></div>`}).join('');
    o.el.innerHTML=`${away?'<p class="note">Welcome back. We started a bit easier.</p>':''}<p class="note">Level ${gs.lvl} · ${practice||playedToday?'Practice word':'Today’s word'} · ${W} letters · guess ${Math.min(guesses.length+1,MAX)} of ${MAX}</p><p class="gq" style="text-align:left"><b>Clue:</b> ${esc(clue)}</p>${hinted?`<p class="note">Hint: it starts with <b>${word[0].toUpperCase()}</b>.</p>`:''}<div class="trail">${rows}</div>
    <form id="tf" autocomplete="off"><label for="tg">Type a ${W}-letter word</label><input id="tg" maxlength="${W}" autocapitalize="none" spellcheck="false" inputmode="text" style="text-transform:uppercase"><div class="acts"><button class="pri">Guess</button>${hinted?'':'<button type="button" id="th">Show the first letter</button>'}</div><p class="note" id="tm" role="status"></p></form>
    <p class="note">✓ right letter in the right place · ○ right letter, wrong place · ✗ not in the word</p>`;
    const f=$('#tf');$('#tg').focus({preventScroll:true});
    const th=$('#th');if(th)th.onclick=()=>{hinted=true;draw()};
    f.onsubmit=e=>{e.preventDefault();const g=$('#tg').value.trim().toLowerCase();
      if(g.length!==W||!/^[a-z]+$/.test(g)){$('#tm').textContent=`Please type ${W} letters, a to z.`;return}
      guesses.push(g);const win=g===word;
      if(win||guesses.length>=MAX)return fin(win);draw()}};
  const fin=win=>{if(over)return;over=true;draw();$('#tf').remove();
    const n=guesses.length,acc=win?Math.max(.65,1-(n-1)*.07):.4,dl=applyLevel(gs,acc,10,dayKey());
    gs.hist.push({d:dayKey(),score:win?(MAX+1-n)*10:0,acc:+acc.toFixed(2),lvl:gs.lvl-dl});gs.hist=gs.hist.slice(-20);gs.best=Math.max(gs.best||0,win?(MAX+1-n)*10:0);
    o.el.insertAdjacentHTML('beforeend',`<div class="tip" role="status"><b>${win?'You found it in '+n+' '+(n===1?'guess':'guesses')+'. Well done.':'The word was '+word.toUpperCase()+'. Nicely tried.'}</b><br>${levelNote(gs,dl)}</div>`);
    finish(o,win?(MAX+1-n)*10:0,10+Math.round(acc*15),win?'Word found.':'Good effort.');
    const ag=o.el.querySelector('.again');if(ag){ag.textContent='One more word';ag.onclick=()=>{wordTrail(o,true)}}};
  draw()}

/* ---------- skills profile (MG-20) ---------- */
function skillHist(k){return MODS.mind.acts.filter(g=>g.area===k).flatMap(g=>((st.games[g.id]||{}).hist||[])).sort((a,b)=>a.d.localeCompare(b.d))}
function skillStatus(k){
  const h=skillHist(k);
  if(st.checks.length&&st.base){const l=overallLabel(st.checks[st.checks.length-1],st.base);return l==='A little higher'?'Going well':l==='A little lower'?'Keep practising':'Holding steady'}
  if(h.length<4)return'Just getting started';
  const a=h[0].lvl,b=h[h.length-1].lvl;
  return b>a?'Going well':b<a?'Keep practising':'Holding steady'}
function sparkline(k){
  const h=skillHist(k).slice(-12),W=240,H=56,P=6,bs=st.base?st.base.skills[k]/100:null;
  if(h.length<2&&bs==null)return'';
  const x=i=>P+(h.length<2?0:i*(W-2*P)/(h.length-1)),y=v=>H-P-v*(H-2*P);
  return`<svg viewBox="0 0 ${W} ${H}" class="spark" role="img" aria-label="Your recent sessions${bs!=null?', with your starting point as a dotted line':''}">${bs!=null?`<line x1="${P}" x2="${W-P}" y1="${y(bs)}" y2="${y(bs)}" stroke="currentColor" stroke-dasharray="4 4" opacity=".6"/>`:''}${h.length>1?`<polyline fill="none" stroke="var(--accent)" stroke-width="3" points="${h.map((v,i)=>x(i)+','+y(v.acc)).join(' ')}"/>${h.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v.acc)}" r="3" fill="var(--accent)"/>`).join('')}`:''}</svg>`}
function skillsProfile(){
  return`<section><h2>Your skills profile</h2><p class="note">Your results are only ever compared with your own starting point, never with other people.</p>${AREAS.map(([k,n])=>{const st2=skillStatus(k);return`<div class="skill"><div class="prog"><span style="color:var(--ink);font-weight:700">${n}</span><span><b>${st2}</b></span></div>${sparkline(k)}</div>`}).join('')}
  <p class="note">Solid line: your recent game sessions. Dotted line: your starting point. <a href="#checkup">Starting point and check-ins</a></p></section>`}

/* ---------- speed booster ---------- */
function speedDrill(o){
  let ms=st.adj.speed||500,i=0,ok=0;const N=16,POS=[0,1,2,3,5,6,7,8];
  const grid=f=>`<div class="sg">${Array.from({length:9},(_,k)=>f(k)).join('')}</div>`;
  const next=async()=>{if(!alive(o))return;
    if(i>=N){st.adj.speed=Math.round(ms);{const gq=st.games.speed=st.games.speed||{lvl:0,best:0,hist:[]};gq.hist.push({d:dayKey(),score:0,acc:+(ok/N).toFixed(2),lvl:0});gq.hist=gq.hist.slice(-20)}save();o.el.innerHTML=`<div class="big">${secs(ms)} s</div><p style="text-align:center">${ok} of ${N} fully right. Your flash time is now ${secs(ms)} seconds; shorter means you’re seeing faster. Next time starts here.</p>`;finish(o,Math.round(ms),12+ok,'Quick look done.');return}
    const sh=Math.random()<.5?'●':'◆',star=POS[rnd(0,7)];
    o.el.innerHTML=`<div class="prog"><span>${i+1} / ${N}</span><span>Flash: ${secs(ms)} seconds</span></div>`+grid(k=>`<div>${k===4?'+':''}</div>`);
    await sleep(700);if(!alive(o))return;
    o.el.querySelector('.sg').innerHTML=Array.from({length:9},(_,k)=>`<div>${k===4?sh:k===star?'★':''}</div>`).join('');
    await sleep(ms);if(!alive(o))return;
    o.el.querySelector('.sg').innerHTML=Array.from({length:9},()=>'<div class="mask"></div>').join('');
    await sleep(250);if(!alive(o))return;
    o.el.innerHTML=`<div class="prog"><span>${i+1} / ${N}</span><span>Step 1 of 2</span></div><p style="text-align:center;font-weight:600">Which shape was in the centre?</p><div class="opts"><button data-s="●">● Circle</button><button data-s="◆">◆ Diamond</button></div>`;
    const c=await new Promise(r=>o.el.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>r(b.dataset.s)));if(!alive(o))return;
    o.el.innerHTML=`<div class="prog"><span>${i+1} / ${N}</span><span>Step 2 of 2</span></div><p style="text-align:center;font-weight:600">Where was the star?</p>`+grid(k=>k===4?'<div></div>':`<button data-p="${k}" aria-label="Position ${k+1}"></button>`);
    const p=await new Promise(r=>o.el.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>r(+b.dataset.p)));if(!alive(o))return;
    const right=c===sh&&p===star;if(right){ok++;ms=Math.max(40,ms*.85)}else ms=Math.min(1000,ms*1.15);
    toast(right?'✓ Both right':'✗ Not quite: '+(c!==sh&&p!==star?'shape and star':c!==sh?'check the shape':'check the star'));i++;next()};
  o.el.innerHTML=`<p>A shape flashes in the centre and a star flashes at the edge, then both are hidden. Report the shape, then tap where the star was. Get both right and the next flash is shorter; miss and it slows down. 16 rounds, about 4 minutes.</p><div class="tip">Why this one: speed-of-seeing practice has been studied in older adults, including in a large ten-year trial, with mixed but encouraging results. We suggest a few short sessions a week.</div><button class="pri" id="b">Begin</button>`;
  $('#b').onclick=next;
}

/* ---------- flashcards ---------- */
const LG={es:{name:'Spanish',native:'Español',S:ESS,V:ESV,lvl:'esLevel',bravo:'¡Bien hecho!'},fr:{name:'French',native:'Français',S:FRS,V:FRV,lvl:'frLevel',bravo:'Bravo !'}};
const L=()=>LG[st.lang==='fr'?'fr':'es'];
function unitPicker(o,cb){const lg=st.lang,u=st.units[lg];
  o.el.innerHTML=`<p>${L().name}: choose a unit. Get 3 of 4 phrases right in a unit to open the next one.</p><div class="opts">${UNITS[lg].map((x,k)=>`<button data-u="${k}" ${k>u?'disabled':''}>${k+1}. ${x.n}${k<u?' ✓ passed':k===u?' (current)':' (locked)'}</button>`).join('')}</div>`;
  o.el.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>cb(+b.dataset.u))}
function wordBuilder(o){unitPicker(o,k=>{const U=UNITS[st.lang][k];
  o.el.innerHTML=`<h3>Unit ${k+1}: ${U.n}</h3><p class="note">First, see all eight words. Then practise them as cards.</p><table style="width:100%;border-collapse:collapse;margin:10px 0">${U.w.map(w=>`<tr style="border-bottom:1px solid var(--line)"><td style="font-weight:700" lang="${st.lang}">${esc(w.w)}</td><td>${esc(w.m)}</td><td align="right">${speakBtn(w.w,st.lang)}</td></tr>`).join('')}</table><div class="acts"><button class="pri" id="pr">Practise these words</button></div>`;
  $('#pr').onclick=()=>flash(o,st.lang,U.w,()=>'Next: build phrases with these words.')})}
function phraseBuilder(o){unitPicker(o,k=>{const lg=st.lang,U=UNITS[lg][k];let i=0,ok=0;const items=shuffle(U.p);
  const toks=s=>s.split(/\s+/).map(t=>t.replace(/[¿?¡!,.]/g,'')).filter(Boolean);
  const next=()=>{if(!alive(o))return;
    if(i>=items.length){const pass=ok>=3;if(pass&&k===st.units[lg]&&k<UNITS[lg].length-1)st.units[lg]=k+1;
      o.el.innerHTML=`<div class="big">${ok}/${items.length}</div><p style="text-align:center">${pass?(k<UNITS[lg].length-1?'Unit passed. Unit '+(k+2)+' is unlocked.':'All six units done. Well done. Try Understand sentences and More vocabulary next.'):'Get 3 of 4 to pass. Review the words and try again.'}</p>`;o.msgLang=pass?lg:'';finish(o,ok,10+ok*3,pass?L().bravo:'Nearly there.');return}
    const [en,tg]=items[i],want=toks(tg),pool=shuffle([...want,...shuffle(U.p.filter(p=>p[1]!==tg).flatMap(p=>toks(p[1])).filter(w=>!want.includes(w))).slice(0,3)]);let built=[];
    const draw=()=>{o.el.innerHTML=`<div class="prog"><span>Unit ${k+1} · ${i+1} / ${items.length}</span><span>Correct ${ok}</span></div><p class="note" style="margin:10px 0 0">Say in ${L().name}:</p><p style="font-size:1.2rem;font-weight:700;margin:.2rem 0 .7rem">${esc(en)}</p>
      <div class="ans" lang="${lg}">${built.map((b,j)=>`<button class="tile on" data-r="${j}">${esc(pool[b])}</button>`).join('')||'<span class="note">Tap words below</span>'}</div>
      <div class="tiles" lang="${lg}">${pool.map((w,j)=>`<button class="tile" data-t="${j}" ${built.includes(j)?'disabled':''}>${esc(w)}</button>`).join('')}</div>
      <details class="note" style="margin-top:.6rem"><summary>Unit words</summary>${U.w.map(w=>`<span lang="${lg}">${esc(w.w)}</span> = ${esc(w.m)}`).join(' · ')}</details>
      <div class="acts"><button class="pri" id="ck" ${built.length?'':'disabled'}>Check</button></div><div class="fb" id="fb"></div>`;
      o.el.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{built.push(+b.dataset.t);draw()});
      o.el.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{built.splice(+b.dataset.r,1);draw()});
      $('#ck').onclick=()=>{const r=built.map(b=>pool[b]).join(' ').toLowerCase()===want.join(' ').toLowerCase();if(r)ok++;
        o.el.querySelectorAll('.tile').forEach(t=>t.disabled=true);$('#fb').innerHTML=(r?'✓ Correct: ':'✗ The answer: ')+`<span lang="${lg}">${esc(tg)}</span>`;$('#fb').setAttribute('role','status');$('#fb').scrollIntoView({block:'nearest'});
        $('#ck').outerHTML=`${speakBtn(tg,lg)}<button class="pri" id="nx">Next</button>`;$('#nx').onclick=()=>{i++;next()};$('#nx').focus()}};
    draw()};
  next()})}
function flash(o,lang,custom,after){
  const bank=custom||(lang==='en'?ENV:LG[lang].V),box=st.box[lang];
  const deck=shuffle(bank).sort((a,b)=>(box[a.w]||0)-(box[b.w]||0)).slice(0,10);let i=0,known=0;
  const show=()=>{if(!alive(o))return;if(i>=deck.length){const m=bank.filter(c=>(box[c.w]||0)>=3).length;o.el.innerHTML=`<div class="big">${known}/${deck.length}</div><p style="text-align:center">You know ${m} of ${bank.length} words well (right 3 times in a row).</p>`;finish(o,known,10+known,after?after():'Missed cards come back first next time.');return}
    const c=deck[i];
    o.el.innerHTML=`<div class="prog"><span>${i+1} / ${deck.length}</span><span>${box[c.w]?'Known '+box[c.w]+' in a row':'New card'}</span></div><div class="flash" id="fc" tabindex="0" role="button"><div class="w" lang="${lang}">${esc(c.w)}</div><div class="note">Tap to reveal</div></div><div class="acts" id="ac">${speakBtn(c.w,lang)}</div>`;
    const flip=()=>{$('#fc').innerHTML=`<div class="w" lang="${lang}">${esc(c.w)}</div><div style="font-size:1.1rem">${esc(c.m)}</div>${c.x?`<div class="note">${esc(c.x)}</div>`:''}`;
      $('#ac').innerHTML=`<button id="ag">Again</button><button class="pri" id="kn">I knew it</button>${speakBtn(c.x||c.w,lang)}`;
      $('#ag').onclick=()=>{box[c.w]=0;i++;save();show()};$('#kn').onclick=()=>{box[c.w]=Math.min(5,(box[c.w]||0)+1);known++;i++;save();show()}};
    $('#fc').onclick=flip;$('#fc').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();flip()}}};
  show();
}

/* ---------- multiple choice runner ---------- */
function mc(o,items,done){let i=0,ok=0;
  const next=()=>{if(!alive(o))return;if(i>=items.length){done(ok);return}const q=items[i];
    o.el.innerHTML=`<div class="prog"><span>${i+1} / ${items.length}</span><span>Correct ${ok}</span></div><p style="font-size:1.1rem;font-weight:700;margin:.6rem 0"${q.lang?` lang="${q.lang}"`:''}>${esc(q.q)}</p>${q.extra||''}<div class="opts">${q.o.map((t,k)=>`<button data-k="${k}">${esc(t)}</button>`).join('')}</div><div class="fb" id="fb"></div><div class="acts" id="nx"></div>`;
    o.el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=+b.dataset.k;o.el.querySelectorAll('[data-k]').forEach(x=>{x.disabled=true;if(+x.dataset.k===q.a)x.classList.add('right')});
      if(k===q.a)ok++;else b.classList.add('wrong');$('#fb').textContent=(k===q.a?'✓ Right. ':'✗ Not quite. ')+(q.why||'');
      $('#nx').innerHTML='<button class="pri">Next</button>';$('#nx').firstChild.onclick=()=>{i++;next()};$('#nx').firstChild.focus({preventScroll:true});$('#nx').scrollIntoView({block:'nearest'})})};
  next()}
const mkq=(q,right,wrongs,why,extra,lang)=>{const o=shuffle([right,...wrongs]);return{q,o,a:o.indexOf(right),why,extra,lang}};
function esLevel(o){const G=L(),pick=['A1','A2','B1','B2'].flatMap(l=>shuffle(G.S.filter(s=>s[0]===l)).slice(0,2));
  mc(o,pick.map(s=>mkq(s[1],s[2],[s[3],s[4]],'','',st.lang)),ok=>{const lv=ok<=2?'A1':ok<=4?'A2':ok<=6?'B1':'B2';st[G.lvl]=lv;
    o.el.innerHTML=`<div class="big" style="font-size:clamp(1.8rem,8vw,3rem)">${LEVEL_NAMES[lv]}</div><p style="text-align:center">${ok} of 8 correct. Your ${G.name} level is saved.</p>`;finish(o,ok,15,'Level saved.')})}
function esSent(o){mc(o,shuffle(L().S).slice(0,8).map(s=>mkq(s[1],s[2],[s[3],s[4]],'Level: '+LEVEL_NAMES[s[0]],'',st.lang)),ok=>{o.el.innerHTML=`<div class="big">${ok}/8</div>`;finish(o,ok,10+ok,'Read them aloud once more. Saying words out loud can help them stick.')})}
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
   <p class="note">Say it out loud first. Then, if you like, type the main points.</p><label for="ta">${label} (optional)</label><textarea id="ta"></textarea>
   <div class="acts"><button class="pri" id="ck">Check myself</button></div><div class="fb" id="fb" role="status"></div>`;
  const stopT=timerUI(o,secs);
  $('#ck').onclick=()=>{stopT();$('#ck').disabled=true;$('#fb').textContent=offline;finish(o,null,10,'Well done. Saying it out loud is the hard part.')}}
function coachDrill(o,c){
  coachForm(o,`<p style="font-size:1.05rem">${esc(c[2])}</p><div class="tip"><b>A simple shape to follow:</b> ${esc(c[3])}</div>`,'Your answer',c[4],
    'Self-check:\n- Did your first sentence carry the point?\n- Did you follow the steps in order?\n- Could you cut a fifth of the words?\n- Did you end with a clear question, request or next step?')}
function listenDrill(o,l){
  coachForm(o,`<p class="note">${esc(l[0])} says:</p><blockquote class="tip" style="font-size:1.05rem">${esc(l[1])}</blockquote>
   <div class="tip"><b>A simple shape to follow:</b> say back what you heard in your own words, name the feeling, check you’ve got it right, then ask one open question. Don’t try to fix it yet.</div>`,'Your response',60,
    'Self-check:\n- Did you restate their main point in your own words?\n- Did you name the feeling (worn out, worried)?\n- Did you ask an open question instead of fixing it?')}

/* ---------- Learn tab ---------- */
function learnView(){
  const ls=myLangs(),n=m=>st.log.filter(l=>l.mod===m).length;
  const card=(m,title,desc,extra)=>`<a class="cardlink" href="#${m}"><div class="card"><h2 style="font-size:var(--fs-h3)">${title}</h2><p>${desc}</p><span class="note">${extra||n(m)+' session'+(n(m)===1?'':'s')}</span></div></a>`;
  $('#app').innerHTML=`<h1>Learn</h1><p class="sub">Languages, English and speaking practice. It all works without the internet, too.</p>
  <div class="grid">${ls.length?card('es',esTitle(),'Core words, short phrases, then real sentences.',ls.map(l=>LG[l].name+': unit '+(st.units[l]+1)+' of 6').join(' · ')):card('es','Spanish or French','You haven’t picked a language yet.','Choose one in Settings')}
  ${card('en','Advanced English','Precise words, richer vocabulary and reading.')}
  ${card('coach','Speaking practice','Small talk, stories, clear explanations and listening.')}</div>`}

/* ---------- Me tab ---------- */
function meView(){
  const nm=P().name.trim(),sessions=st.log.length,checks=Object.keys(st.tests).length;
  $('#app').innerHTML=`<h1>${nm?esc(nm):'Me'}</h1>
  <div class="kpis"><div class="kpi"><b>${streakNow()}</b>Days in a row</div><div class="kpi"><b>${sessions}</b>Activities done</div><div class="kpi"><b>${checks}</b>Warm-ups</div></div>
  ${skillsProfile()}
  <ul class="list" style="margin-top:1.5rem"><li><a href="#settings">Settings: text size, reminders, goals</a></li><li><a href="#install">${isStandalone()?'Installed on this phone ✓':'Install on your phone'}</a></li><li><a href="#check">Daily warm-up</a></li></ul>
  <section><h2>Your progress stays on this phone</h2><p>Cerebral Dojo has no account and no server. Your scores are kept in this browser on this device only. Nobody else can see them, including us.</p><p><a class="btn" href="#backup">Keep my progress safe</a></p><p class="note">${me.lastBackup?'Last backup: '+daysAgo(me.lastBackup):'You have not made a backup yet.'}</p></section>
  <section><h2>Recent</h2>${st.log.length?`<ul class="log">${st.log.slice(0,8).map(l=>`<li><span>${esc(actName(l.mod,l.act))}</span><span>${l.score==null||l.act==='check'?'':esc(l.score)}</span><span>${niceDate(l.d)}</span></li>`).join('')}</ul>`:'<p class="note">Nothing yet. Start any activity and your progress saves by itself.</p>'}</section>
  <p class="note" style="margin-top:2rem">Cerebral Dojo version ${APP_VERSION}. Free, no ads, works offline.</p>`}

/* ---------- forms shared by setup and settings ---------- */
function textSizeField(){const t=me.settings.text;return`<fieldset><legend>Text size</legend>${[['m','Standard'],['l','Large'],['xl','Extra large']].map(([k,x])=>choice('radio','text',k,x,t===k)).join('')}<div class="preview" aria-hidden="true">Sample text: this is how words will look in Cerebral Dojo.</div></fieldset>`}
const choice=(type,name,val,label,checked,hint)=>`<label class="choice"><input type="${type}" name="${name}" value="${val}"${checked?' checked':''}><span>${label}${hint?`<small>${hint}</small>`:''}</span></label>`;
function goalsField(p){return`<fieldset><legend>What would you like to practise?</legend><p class="note" style="margin-top:0">We suggest trying them all, because a mix of new things gives your mind the most variety. Untick anything you don’t want.</p>${GOALS.map(g=>g[0]==='brain'?`<label class="choice"><input type="checkbox" checked disabled><input type="hidden" name="goals" value="brain"><span>${g[1]}<small>Quick games for 8 thinking skills. This is the heart of the app, so it is always on.</small></span></label>`:choice('checkbox','goals',g[0],g[1],p.goals.includes(g[0]),g[2])).join('')}<p class="note">Trying something new is a good workout for your mind. You can change this any time in Settings.</p></fieldset>`}
function langField(p){const v=p.langs.length===2?'both':p.langs[0]||'none';
  return`<fieldset><legend>Which language would you like to learn?</legend>${[['es','Spanish'],['fr','French'],['both','Both'],['none','Not now']].map(([k,t])=>choice('radio','langs',k,t,v===k)).join('')}</fieldset>`}
function workField(p){return`<fieldset><legend>Which best describes your day?</legend><p class="note" style="margin-top:0">We’ll add a few speaking exercises that suit it. Everyone also gets the everyday ones.</p>${WORK_TYPES.map(([k,t])=>choice('radio','work',k,t,p.work===k)).join('')}</fieldset>`}
function timeFields(p){return`<fieldset><legend>About how long a day?</legend>${[[10,'10 minutes'],[20,'20 minutes'],[30,'30 minutes']].map(([k,t])=>choice('radio','minutes',k,t,p.minutes===k)).join('')}</fieldset>
  <div class="field"><label for="remind">Daily reminder time</label><span class="hint" id="remindh">Your calendar reminds you; the app itself can’t send alerts.</span><input type="time" id="remind" name="remind" value="${esc(p.remind)}" aria-describedby="remindh"></div>
  <div class="acts"><button type="button" class="ics">Add a daily reminder to my calendar</button></div>`}
function readForm(f,p){const fd=new FormData(f);
  if(f.querySelector('[name=goals]')){p.goals=fd.getAll('goals');if(!p.goals.includes('brain'))p.goals.unshift('brain')}
  if(f.querySelector('[name=langs]')){const v=fd.get('langs');p.langs=v==='both'?['es','fr']:v==='none'||!v?[]:[v]}
  if(f.querySelector('[name=work]'))p.work=fd.get('work')||'other';
  if(f.querySelector('[name=minutes]'))p.minutes=+fd.get('minutes')||20;
  if(f.querySelector('[name=remind]'))p.remind=fd.get('remind')||'09:00';
  if(f.querySelector('[name=name]'))p.name=(fd.get('name')||'').trim().slice(0,40)}

/* Daily calendar event (.ics), floating local time, repeats daily. */

/* ---------- weekly "try something new" nudge (MG-12) ---------- */
const NUDGE_ITEMS={es:['Spanish words','A few Spanish words take about two minutes.','#es'],fr:['French words','A few French words take about two minutes.','#es'],en:['Advanced English','One short English exercise takes about two minutes.','#en'],coach:['Speaking practice','One short speaking exercise takes about two minutes.','#coach']};
function nudgeFor(){
  const t=dayKey();if(me.nudgeHide&&me.nudgeHide>t)return null;
  if(!me.firstUse||Math.round((new Date(t+'T00:00')-new Date(me.firstUse+'T00:00'))/864e5)<7)return null;
  const used=m=>[0,1,2,3,4,5,6].some(i=>(st.days[dayKey(i)]||{})[m]);
  const order=['es','en','coach'];
  for(const m of order){if(used(m))continue;
    if(m==='es'){if(myLangs().length)return{key:'es',it:NUDGE_ITEMS[myLangs()[0]]};if(hasGoal('lang'))continue;return{key:'es',it:NUDGE_ITEMS.es}}
    return{key:m,it:NUDGE_ITEMS[m]}}
  return null}

/* ---------- leaving mid-game: warn, never trap; resume after refresh ---------- */
const RESUME_KEY='cerebral-dojo:resume';
const isPlaying=()=>document.body.classList.contains('playing');
function startPlay(info){document.body.classList.add('playing');try{localStorage.setItem(RESUME_KEY,JSON.stringify(Object.assign({at:Date.now()},info)))}catch(e){}}
function endPlay(){document.body.classList.remove('playing');try{localStorage.removeItem(RESUME_KEY)}catch(e){}}
function getResume(){const r=load(RESUME_KEY);if(!r||Date.now()-r.at>864e5){try{localStorage.removeItem(RESUME_KEY)}catch(e){}return null}return r}
function confirmLeave(onLeave){
  const old=document.getElementById('leaveDlg');if(old)old.remove();
  const d=document.createElement('dialog');d.id='leaveDlg';d.setAttribute('aria-labelledby','leaveH');
  d.innerHTML='<h2 id="leaveH" style="margin-top:0">Leave this one?</h2><p>What you’ve done so far in this one won’t count.</p><div class="acts"><button class="pri" id="keep">Keep playing</button><button id="lv">Leave</button></div>';
  document.body.appendChild(d);d.showModal();
  d.querySelector('#keep').onclick=()=>{d.close();d.remove()};
  d.querySelector('#lv').onclick=()=>{d.close();d.remove();onLeave()};
  d.addEventListener('cancel',()=>{d.remove()})}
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
  return`${days} day${days===1?'':'s'} of practice, ${q.log.length} ${q.log.length===1?'activity':'activities'}${top?', highest game level '+top:''}. Saved ${o.exportedAt?niceDate(o.exportedAt.slice(0,10)):''}.`}
async function doBackup(){
  const name=`cerebral-dojo-backup-${dayKey()}.json`,text=JSON.stringify(makeBackup(),null,1);
  const file=new File([text],name,{type:'application/json'});let shared=false;
  if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:'Cerebral Dojo backup'});shared=true}catch(e){if(e&&e.name==='AbortError')return}}
  if(!shared){const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
  me.lastBackup=dayKey();saveMe();backupView();toast('Backup saved. Keep the file somewhere safe.')}
function applyRestore(o){
  try{localStorage.setItem(UNDO_KEY,JSON.stringify({at:new Date().toISOString(),me,progress:st}))}catch(e){}
  o=migrate(o);
  me=cleanMe(o.me,blankMe());me.onboarded=true;
  st=cleanProgress(o.progress,blank());norm();saveMe();save();applySettings();showStreak()}
function backupView(){
  const undo=load(UNDO_KEY);
  $('#app').innerHTML=`<a class="crumb" href="#me">‹ Me</a><h1>Keep my progress safe</h1>
  <p class="sub">Your progress lives on this phone only. A backup is a small file you can keep, or send to yourself, so you can get everything back if you change phone or clear your browser’s data.</p>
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
  const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Cerebral Dojo//EN','BEGIN:VEVENT','UID:daily-'+now.getTime()+'@cerebral-dojo','DTSTAMP:'+stamp,'DTSTART:'+loc(d),'DURATION:PT'+(p.minutes||20)+'M','RRULE:FREQ=DAILY','SUMMARY:Cerebral Dojo training','DESCRIPTION:Time for today’s training. Open Cerebral Dojo: '+location.origin+location.pathname,'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0M','DESCRIPTION:Time to train','END:VALARM','END:VEVENT','END:VCALENDAR'].map(l=>{let o='';while(new TextEncoder().encode(l).length>73){let n=73;while(new TextEncoder().encode(l.slice(0,n)).length>73)n--;o+=l.slice(0,n)+'\r\n ';l=l.slice(n)}return o+l}).join('\r\n');
  const url=URL.createObjectURL(new Blob([ics],{type:'text/calendar'})),a=document.createElement('a');
  a.href=url;a.download='cerebral-dojo-reminder.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
  toast('Calendar file ready: open it to add the reminder')}

/* ---------- onboarding (MG-02) ---------- */
let ob=null;
function obSteps(d){const s=['name','goals'];if(d.goals.includes('lang')||d.goals.includes('talk'))s.push('about');s.push('time','tour');return s}
function onboarding(){
  if(!ob){try{ob=JSON.parse(sessionStorage.getItem('cd-setup')||'null')}catch(e){}}
  if(!ob)ob={i:0,d:JSON.parse(JSON.stringify(me.profile))};
  try{sessionStorage.setItem('cd-setup',JSON.stringify(ob))}catch(e){}
  const steps=obSteps(ob.d),k=steps[Math.min(ob.i,steps.length-1)],n=steps.indexOf(k)+1,last=k==='tour';
  document.title='Welcome · Cerebral Dojo';$('#tabs').innerHTML='';
  let body='';
  if(k==='name')body=`<img class="logo" src="icons/icon-192.png" alt=""><h1>Welcome to Cerebral Dojo</h1><p>A few minutes a day of games, languages, reading and conversation practice, to keep your mind busy and curious.</p><p class="note">Free. No account. Your progress stays on this phone.</p>
    <div class="field"><label for="name">What should we call you?</label><span class="hint" id="nameh">Optional. Only shown to you.</span><input id="name" name="name" autocomplete="given-name" maxlength="40" value="${esc(ob.d.name)}" aria-describedby="nameh"></div>${textSizeField()}`;
  if(k==='goals')body=`<h1>Your goals</h1>${goalsField(ob.d)}`;
  if(k==='about')body=`<h1>A little about you</h1>${ob.d.goals.includes('lang')?langField(ob.d):''}${ob.d.goals.includes('talk')?workField(ob.d):''}`;
  if(k==='time')body=`<h1>Your daily time</h1>${timeFields(ob.d)}`;
  if(k==='tour')body=`<h1>Find your way around</h1><p>Four buttons at the bottom of the screen take you anywhere in one tap.</p><ul class="tour">
    <li>${ICONS.today}<div><b>Today</b><br>Your plan for today, the daily warm-up and healthy habits.</div></li>
    <li>${ICONS.brain}<div><b>Brain</b><br>Quick games that get easier or harder to suit you, and a picture of your progress.</div></li>
    <li>${ICONS.learn}<div><b>Learn</b><br>Spanish and French lessons, advanced English and speaking practice.</div></li>
    <li>${ICONS.me}<div><b>Me</b><br>Your progress, settings, text size and the install guide.</div></li></ul>`;
  $('#app').innerHTML=`<form class="ob" id="obf" novalidate><p class="stepno">Step ${n} of ${steps.length}</p>${body}
    <div class="nav"><button type="submit" class="cta">${last?'Start training':'Next'}</button>${n>1?'<button type="button" id="obback">Back</button>':''}</div>
    ${last?'':'<p><button type="button" class="link" id="obskip">Skip setup and start</button></p>'}</form>`;
  const f=$('#obf');
  f.onsubmit=e=>{e.preventDefault();readForm(f,ob.d);if(last){finishOnboarding();return}ob.i=obSteps(ob.d).indexOf(k)+1;onboarding()};
  f.addEventListener('change',e=>{if(!ob)return;if(e.target.name==='text'){me.settings.text=e.target.value;applySettings();saveMe();return}readForm(f,ob.d);try{sessionStorage.setItem('cd-setup',JSON.stringify(ob))}catch(e){}});
  const bk=$('#obback');if(bk)bk.onclick=()=>{readForm(f,ob.d);ob.i=Math.max(0,obSteps(ob.d).indexOf(k)-1);onboarding()};
  const sk=$('#obskip');if(sk)sk.onclick=()=>{readForm(f,ob.d);finishOnboarding()};
  const ic=f.querySelector('.ics');if(ic)ic.onclick=()=>{readForm(f,ob.d);downloadIcs(ob.d)};
  window.scrollTo(0,0);if(booted){const h=$('#app h1');h.tabIndex=-1;h.focus({preventScroll:true})}}
function finishOnboarding(){me.profile=ob.d;me.onboarded=true;ob=null;try{sessionStorage.removeItem('cd-setup')}catch(e){}saveMe();
  if(myLangs().length&&!myLangs().includes(st.lang)){st.lang=myLangs()[0];save()}
  if(location.hash==='#today')route();else location.hash='today';toast('All set. Welcome!')}

/* ---------- settings (MG-07) ---------- */
function settingsView(){
  const p=P(),s=me.settings;
  $('#app').innerHTML=`<a class="crumb" href="#me">‹ Me</a><h1>Settings</h1><p class="sub">Changes save as soon as you make them.</p>
  <form id="setf" novalidate>
   <div class="field"><label for="name">Your name</label><input id="name" name="name" autocomplete="given-name" maxlength="40" value="${esc(p.name)}"></div>
   ${textSizeField()}
   <fieldset><legend>Appearance</legend>${[['auto','Match my phone'],['light','Light'],['dark','Dark']].map(([k,t])=>choice('radio','theme',k,t,s.theme===k)).join('')}</fieldset>
   ${goalsField(p)}${langField(p)}${workField(p)}${timeFields(p)}
  </form>
  <section><h2>Setup</h2><p>Go through the welcome steps again. Your progress is kept.</p><button id="rerun">Run setup again</button></section>
  <section class="danger"><h2>Reset progress</h2><p>Deletes your scores, levels, check-ins and history on this phone. Your name and settings stay.</p><button class="warn" id="reset">Reset my progress…</button></section>
  <dialog id="dlg" aria-labelledby="dlgh" aria-describedby="dlgp"><h2 id="dlgh">Reset all progress?</h2><p id="dlgp">This deletes every score, level, check-in and habit on this phone. It can’t be undone.</p>
   <div class="acts"><button id="dno" class="pri" autofocus>Cancel</button><button id="dyes" class="warn">Yes, reset progress</button></div></dialog>`;
  const f=$('#setf');
  f.addEventListener('change',e=>{const t=e.target;
    if(t.name==='text'){s.text=t.value;applySettings()}
    else if(t.name==='theme'){s.theme=t.value;applySettings()}
    else readForm(f,p);
    if(myLangs().length&&!myLangs().includes(st.lang)){st.lang=myLangs()[0];save()}
    saveMe();toast('Saved')});
  f.onsubmit=e=>e.preventDefault();
  f.querySelector('.ics').onclick=()=>{readForm(f,p);saveMe();downloadIcs(p)};
  $('#rerun').onclick=()=>{me.onboarded=false;saveMe();ob=null;try{sessionStorage.removeItem('cd-setup')}catch(e){}location.hash='welcome'};
  const dlg=$('#dlg');
  $('#reset').onclick=()=>{if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','')};
  $('#dno').onclick=()=>{dlg.close();$('#reset').focus()};
  $('#dyes').onclick=()=>{try{localStorage.removeItem(UNDO_KEY)}catch(e){}st=blank();save();showStreak();dlg.close();toast('Progress reset');$('#reset').focus()};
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
$('#updnow').onclick=()=>{if(waitingSW){updateRequested=true;waitingSW.postMessage('skipWaiting')}};
if(getResume()&&me.onboarded&&location.hash&&location.hash!=='#today'){history.replaceState(null,'','#today');curHash='#today'}
window.addEventListener('hashchange',()=>{if(isPlaying()&&!leaving){const t=location.hash;history.pushState(null,'',curHash);confirmLeave(()=>{leaving=true;location.hash=t});return}leaving=false;curHash=location.hash||'#today';route()});
$('#tabs').addEventListener('click',e=>{const a=e.target.closest('a');if(a&&a.getAttribute('href')===location.hash){e.preventDefault();guardLeave(route)}});showStreak();route();booted=true;
if(!storageOK)toast('Your progress isn’t being saved in this browser. If you’re using a private window, open Cerebral Dojo in a normal one.');
