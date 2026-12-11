/* Cerebral Dojo app. Plain JavaScript, no build step.
   Content banks live in content.js. Progress is saved only on this device (localStorage). */
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dayKey=(o=0)=>new Date(Date.now()-o*864e5).toLocaleDateString('en-CA');
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const APP_VERSION='0.1.0';
let run=0;

/* ---------- state ----------
   Two records: "me" (profile and settings, kept on reset) and "st" (progress). */
const KEY_ME='cerebral-dojo:me',KEY_PROGRESS='cerebral-dojo:progress';
const GOALS=[['brain','Keep my mind sharp','Brain games and a daily check'],['lang','Learn Spanish or French','Beginner lessons, step by step'],['en','Polish my English','Advanced words, reading and clear writing'],['talk','Speak with more confidence','Small talk, stories and listening drills']];
const LEVEL_NAMES={A1:'Beginner',A2:'Elementary',B1:'Intermediate',B2:'Upper-intermediate'};
const blankMe=()=>({onboarded:false,firstDone:false,installDismissed:false,
  profile:{name:'',goals:GOALS.map(g=>g[0]),langs:['es'],work:'other',remind:'09:00',minutes:20},
  settings:{text:'m',theme:'auto'}});
const blank=()=>({xp:0,streak:0,last:'',days:{},log:[],box:{es:{},en:{},fr:{}},esLevel:'',frLevel:'',lang:'es',units:{es:0,fr:0},best:{},adj:{span:4,speed:500},habits:{},review:null,tests:{},games:{},wk:null});
function load(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}}
let me=blankMe(),st=blank(),storageOK=true;
{const m=load(KEY_ME);if(m){const b=blankMe();me=Object.assign(b,m,{profile:Object.assign(b.profile,m.profile),settings:Object.assign(b.settings,m.settings)})}
 const v=load(KEY_PROGRESS);if(v)st=Object.assign(blank(),v)}
const norm=()=>{st.games=st.games||{};st.box.fr=st.box.fr||{};st.units=Object.assign({es:0,fr:0},st.units);st.tests=st.tests||{}};norm();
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
  save();showStreak();toast('Saved on this phone');
  if(!me.firstDone){me.firstDone=true;saveMe()}
}
function showStreak(){const n=streakNow();$('#sStreak').textContent=n}
let toastT=0;
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('show'),2200)}
function applySettings(){const r=document.documentElement,s=me.settings;
  if(s.text==='m')delete r.dataset.text;else r.dataset.text=s.text;
  if(s.theme==='auto')delete r.dataset.theme;else r.dataset.theme=s.theme}

/* Read-aloud returns in Sprint 2 (MG-10) through the phone's own voice; until then no button shows. */
function speakBtn(){return ''}

/* ---------- brain games ---------- */
const AREAS=[['speed','Speed','var(--g-speed)'],['memory','Memory','var(--g-memory)'],['attention','Attention','var(--g-attention)'],['flex','Flexibility','var(--g-flex)'],['problem','Problem solving','var(--g-problem)'],['language','Language','var(--g-language)']];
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
  for(const lg of myLangs())UNITS[lg].slice(0,st.units[lg]+1).forEach(u=>u.w.forEach(w=>b.push([w.w,w.m,LG[lg].name])));return b}
const GAMES=[
{id:'snap',t:'Snap Match',area:'speed',icon:'◆',secs:45,d:'Does this shape match the one before? Answer as fast as you can.',how:'A shape appears. For each new shape, answer: is it the same as the previous one? From level 6 it’s the shape two back. On a keyboard use ← No and → Yes.',
 trial(el,lvl,S,done){const sh=['●','▲','■','◆','★','✚','♥','♣'].slice(0,Math.min(8,2+lvl)),back=lvl>=6?2:1;S.h=S.h||[];
  let x;if(S.h.length>=back&&Math.random()<.45)x=S.h[S.h.length-back];else{do{x=sh[rnd(0,sh.length-1)]}while(S.h.length>=back&&x===S.h[S.h.length-back])}
  if(S.h.length<back){S.h.push(x);el.innerHTML=`<div class="sym">${x}</div><p class="gq">Remember this one</p>`;setTimeout(()=>done(null),900);return}
  const truth=x===S.h[S.h.length-back];S.h.push(x);yn(el,`<div class="sym pop">${x}</div>`,truth,done,back===1?'Same as the previous shape?':'Same as the shape two back?')}},
{id:'tiles',t:'Tile Recall',area:'memory',icon:'▦',secs:75,d:'Tiles light up for a moment. Tap them all back. The board grows as you succeed.',how:'Watch which tiles light up, then tap the same tiles. Get them all and the next board has one more tile; miss and it has one fewer.',
 trial(el,lvl,S,done){S.k=S.k||Math.min(12,2+lvl);const k=S.k,g=k<=4?3:k<=7?4:k<=11?5:6,cells=shuffle([...Array(g*g).keys()]).slice(0,k);
  el.innerHTML=`<p class="gq">Remember ${k} tiles</p><div class="tgrid" style="grid-template-columns:repeat(${g},minmax(0,1fr))">${Array.from({length:g*g},(_,i)=>`<button data-i="${i}" class="${cells.includes(i)?'lit':''}" disabled aria-label="Tile ${i+1}"></button>`).join('')}</div>`;
  setTimeout(()=>{if(!el.isConnected)return;el.querySelector('.gq').textContent='Tap the tiles';const bs=el.querySelectorAll('[data-i]');bs.forEach(b=>{b.classList.remove('lit');b.disabled=false});let got=0;
   bs.forEach(b=>b.onclick=()=>{const i=+b.dataset.i;b.disabled=true;
    if(cells.includes(i)){b.classList.add('lit');if(++got===k){S.k=Math.min(16,k+1);setTimeout(()=>done(true,k*5),250)}}
    else{b.classList.add('miss');bs.forEach(x=>{x.disabled=true;if(cells.includes(+x.dataset.i))x.classList.add('lit')});S.k=Math.max(2,k-1);setTimeout(()=>done(false),800)}})},900+k*120)}},
{id:'crowd',t:'Odd One Out',area:'attention',icon:'◎',secs:45,d:'Find the one character that’s different in a crowd of look-alikes.',how:'A grid of near-identical characters appears. Tap the one that is different. Grids get bigger as you level up.',
 trial(el,lvl,S,done){const g=Math.min(7,3+Math.ceil(lvl/2)),p=shuffle(PAIRS[rnd(0,PAIRS.length-1)]),odd=rnd(0,g*g-1);
  el.innerHTML=`<p class="gq">Tap the odd one</p><div class="tgrid crowd" style="grid-template-columns:repeat(${g},minmax(0,1fr))">${Array.from({length:g*g},(_,i)=>`<button data-i="${i}">${i===odd?p[1]:p[0]}</button>`).join('')}</div>`;
  el.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const r=+b.dataset.i===odd;if(!r){b.classList.add('miss');el.querySelector(`[data-i="${odd}"]`).classList.add('lit')}el.querySelectorAll('[data-i]').forEach(x=>x.disabled=true);setTimeout(()=>done(r,10+g),r?0:500)})}},
{id:'flip',t:'Rule Flip',area:'flex',icon:'⇅',secs:45,d:'Top half: is the number even? Bottom half: is the letter a vowel?',how:'A number-letter pair lands in the top or bottom half. Top: is the number even? Bottom: is the letter a vowel? The rule depends on where it lands.',
 trial(el,lvl,S,done){const top=Math.random()<.5,n=rnd(1,9),v=Math.random()<.5,l=v?'AEIOU'[rnd(0,4)]:'BGKMPRST'[rnd(0,7)],card=lvl>=4&&Math.random()<.5?l+n:n+l;
  yn(el,`<div class="halves"><div class="${top?'on':''}"><small>Number even?</small><b>${top?card:''}</b></div><div class="${top?'':'on'}"><small>Letter a vowel?</small><b>${top?'':card}</b></div></div>`,top?n%2===0:v,done,top?'Is the number even?':'Is the letter a vowel?')}},
{id:'sums',t:'Quick Sums',area:'problem',icon:'±',secs:45,d:'True or false: check each equation at speed. Harder maths as you level up.',how:'An equation appears. Is it correct? Levels move from addition to subtraction, times tables and order of operations.',
 trial(el,lvl,S,done){const q=mkSum(lvl),tr=Math.random()<.5;let sh=q.c;if(!tr){const d=[-10,-2,-1,1,2,10][rnd(0,5)];sh=q.c+d<0?q.c+Math.abs(d):q.c+d}
  yn(el,`<div class="sym" style="font-size:clamp(1.7rem,9vw,2.6rem)">${q.t} = ${sh}</div>`,sh===q.c,done,'Is it correct?')}},
{id:'turn',t:'Turn Around',area:'problem',icon:'↻',secs:45,d:'Is the right letter the same one rotated, or a mirror image?',how:'Compare the two characters. If the right one is the left one just rotated, answer Yes. If it is flipped like a mirror image, answer No.',
 trial(el,lvl,S,done){const gl='FRGJPL47QKe2'[rnd(0,11)],step=lvl<=2?90:lvl<=5?45:30,ang=rnd(1,360/step-1)*step,mir=Math.random()<.5;
  yn(el,`<div class="turn"><span>${gl}</span><span style="transform:rotate(${ang}deg) scaleX(${mir?-1:1})">${gl}</span></div>`,!mir,done,'Same character, just rotated?')}},
{id:'words',t:'Word Pairs',area:'language',icon:'Aa',secs:45,d:'Does the word match the meaning? Mixes advanced English with words from your language lessons.',how:'A word and a meaning appear. Answer Yes if they match. English words are advanced vocabulary; language words come from the units you have unlocked.',
 trial(el,lvl,S,done){const b=wordBank(),it=b[rnd(0,b.length-1)],tr=Math.random()<.5,same=b.filter(x=>x[2]===it[2]&&x[1]!==it[1]),m=tr||!same.length?it[1]:same[rnd(0,same.length-1)][1];
  yn(el,`<div class="wpair"><small>${esc(it[2])}</small><b>${esc(it[0])}</b><span>${esc(m)}</span></div>`,m===it[1],done,'Does it mean this?')}}];
function playGame(o,G){
  const gs=st.games[G.id]=st.games[G.id]||{lvl:1,best:0,hist:[]};
  o.el.innerHTML=`<div class="arena" style="--gc:${AREAC[G.area]}"><div class="intro"><div class="gicon" aria-hidden="true">${G.icon}</div><h2>${G.t}</h2><p>${G.how}</p><p class="gmeta">${AREAN[G.area]} · Level ${gs.lvl} · Best ${gs.best} · ${G.secs} seconds</p><button class="gbtn" id="pl">Play</button></div></div>`;
  $('#pl').onclick=async()=>{const ar=o.el.querySelector('.arena');
    for(const c of[3,2,1]){if(!alive(o))return;ar.innerHTML=`<div class="intro"><div class="count">${c}</div></div>`;await sleep(650)}
    if(!alive(o))return;
    ar.innerHTML=`<div class="hud"><span>Score <b id="gsc">0</b></span><span class="mult" id="gm">×1</span><span><span class="sr">Seconds left </span><span id="gt">${G.secs}</span></span></div><div class="tbar"><i id="gtb"></i></div><div class="play" id="pa"></div><div class="gfb" id="gfb" aria-live="polite"></div>`;
    let score=0,streak=0,mult=1,n=0,right=0,over=false;const S={},t0=performance.now(),T=G.secs*1000,pa=$('#pa');
    const iv=setInterval(()=>{if(!alive(o)){clearInterval(iv);over=true;return}const left=T-(performance.now()-t0);$('#gtb').style.width=Math.max(0,left/T*100)+'%';$('#gt').textContent=Math.max(0,Math.ceil(left/1000));if(left<=0){clearInterval(iv);end()}},100);
    const next=()=>{if(over||!alive(o))return;G.trial(pa,gs.lvl,S,(ok,pts)=>{if(over)return;if(ok==null){next();return}
      n++;if(ok){right++;streak++;mult=Math.min(5,1+Math.floor(streak/3));score+=Math.round((pts||10)*mult*(1+(gs.lvl-1)*.1))}else{streak=0;mult=1}
      $('#gsc').textContent=score;$('#gm').textContent='×'+mult;pa.classList.remove('fok','fbad');void pa.offsetWidth;pa.classList.add(ok?'fok':'fbad');$('#gfb').textContent=ok?'✓ Right':'✗ Not quite';setTimeout(next,ok?120:450)})};
    const end=()=>{if(over)return;over=true;if(!alive(o))return;const acc=n?right/n:0,nb=score>gs.best,old=gs.lvl;if(nb)gs.best=score;
      if(n>=5&&acc>=.85)gs.lvl=Math.min(10,gs.lvl+1);else if(n>=5&&acc<.6)gs.lvl=Math.max(1,gs.lvl-1);
      gs.hist.push({d:dayKey(),score,acc:+acc.toFixed(2),lvl:old});gs.hist=gs.hist.slice(-20);const stars=acc>=.9?3:acc>=.75?2:acc>=.5?1:0;
      ar.innerHTML=`<div class="intro"><div class="stars" aria-label="${stars} of 3 stars">${'★'.repeat(stars)}<span>${'★'.repeat(3-stars)}</span></div><div class="count">${score}</div><p>${nb?'New personal best. ':''}Accuracy ${Math.round(acc*100)}%, ${right} of ${n} right.</p><p class="gmeta">${gs.lvl>old?'Level up: now level '+gs.lvl+'.':gs.lvl<old?'Eased to level '+gs.lvl+' to keep you in the zone.':'Staying at level '+gs.lvl+'. Hit 85% accuracy to level up.'}</p></div>`;
      finish(o,score,10+Math.round(acc*15),nb?'New best score.':'Game complete.')};
    next()}}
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
  o.el.innerHTML=`<p>Three games picked for today: your least-practised or lowest areas, plus the Quick look speed booster when it’s due. About two minutes each.</p><ol class="wl">${ids.map(id=>{const a=MODS.mind.acts.find(x=>x.id===id);return`<li><span class="dot" style="background:${AREAC[a.area]}"></span>${esc(a.t)} <span class="note">${AREAN[a.area]}</span>${wk.done.includes(id)?' <b class="done">✓</b>':''}</li>`}).join('')}</ol>`;
  if(!nx){if(!wk.rec){wk.rec=1;record('mind','workout',null,20)}
    o.el.insertAdjacentHTML('beforeend',`<div class="tip"><b>Workout complete. See you tomorrow.</b></div><div class="acts"><a href="#brain"><button class="pri">Brain profile</button></a><a href="#today"><button>Back to today</button></a></div>`);return}
  o.el.insertAdjacentHTML('beforeend',`<button class="gbtn solid" id="wn">${wk.done.length?'Next':'Start'}: ${esc(actName('mind',nx))}</button>`);
  $('#wn').onclick=()=>{const a=MODS.mind.acts.find(x=>x.id===nx);a.run({el:o.el,m:'mind',id:nx,tok:o.tok,onDone:()=>{if(!wk.done.includes(nx))wk.done.push(nx);save();workout(o)}})}}
function arcadeHTML(){const ids=workoutIds(),wk=st.wk,dn=wk.done.length,ai=AREAS.map(a=>areaIdx(a[0])),pl=ai.filter(x=>x!=null),ov=pl.length?Math.round(avg(pl)):null;
  return`<div id="list"><div class="wkc"><div class="k">Daily workout · about 6 minutes</div><h2>${dn>=3?'Done for today':dn?dn+' of 3 games played':'Today’s 3 games'}</h2>
   <div class="chips">${ids.map(id=>{const a=MODS.mind.acts.find(x=>x.id===id);return`<span class="chip" style="background:${AREAC[a.area]}">${wk.done.includes(id)?'✓ ':''}${esc(a.t)}</span>`}).join('')}</div>
   <button class="gbtn" data-a="workout">${dn>=3?'Review workout':dn?'Continue workout':'Start workout'}</button></div>
  <div class="acts" style="margin-top:1rem"><a href="#check"><button>Daily check</button></a><span class="note">Six quick tests that track how you are doing</span></div>
  <section><div class="hd"><h2>Brain profile</h2><span class="note">Overall score ${ov??'–'}</span></div>
   ${AREAS.map(([k,n,c],i)=>`<div style="margin:.7rem 0"><div class="prog"><span style="color:var(--ink);font-weight:700">${n}</span><span>${ai[i]??'Not played yet'}</span></div><div class="meter" role="img" aria-label="${n}: ${ai[i]??'not played yet'}"><i style="width:${ai[i]||0}%;background:${c}"></i></div></div>`).join('')}
   <p class="note">Each score (0 to 100) blends your current game level and recent accuracy. It compares you with yourself, never with other people.</p></section>
  <section><h2>All games</h2><div class="grid">${MODS.mind.acts.filter(a=>a.area).map(a=>{const g=st.games[a.id];return`<div class="gcard"><div class="top" style="background:${AREAC[a.area]}" aria-hidden="true">${a.icon}</div><div class="body"><span class="note">${AREAN[a.area]}${g?' · Level '+g.lvl:''}</span><h3>${a.t}</h3><p>${a.d}</p>${g&&g.best?`<span class="note">Best ${g.best}</span>`:a.id==='speed'&&st.best.speed?`<span class="note">Best ${st.best.speed} ms</span>`:''}<button class="go pri" data-a="${a.id}" aria-label="Play ${esc(a.t)}">Play</button></div></div>`}).join('')}</div></section></div>`}

/* ---------- modules ---------- */
const coachVisible=c=>c[5]==='all'||c[5]===P().work;
const MODS={
mind:{n:'Brain games',s:'Quick games that adapt to you: speed, memory, attention, flexibility, problem solving and language.',c:'c1',i:'Bg',acts:[
 {id:'workout',t:'Daily workout',d:'Three games picked for you today.',run:workout},
 {id:'speed',t:'Quick look',area:'speed',icon:'✦',d:'Spot the centre shape and the edge star in a flash. A speed booster.',run:speedDrill},
 ...GAMES.map(G=>({id:G.id,t:G.t,area:G.area,icon:G.icon,d:G.d,run:o=>playGame(o,G)}))]},
es:{n:'Spanish & French',s:'Start with core words, build short phrases, then understand real sentences.',c:'c2',i:'Lg',acts:[
 {id:'words',t:'Word builder',d:'Learn this unit’s eight core words, then practise them as cards.',run:o=>wordBuilder(o)},
 {id:'phrases',t:'Phrase builder',d:'Build short phrases from word tiles. Pass a unit to unlock the next.',run:o=>phraseBuilder(o)},
 {id:'esvocab',t:'More vocabulary',d:'Everyday words, with cards that bring back the ones you miss.',run:o=>flash(o,st.lang)},
 {id:'eslevel',t:'Level check',d:'Eight sentences, Beginner to Upper-intermediate, to find your level.',run:esLevel},
 {id:'essent',t:'Understand sentences',d:'Pick the right meaning of real-world sentences.',run:esSent}]},
en:{n:'Advanced English',s:'Richer vocabulary, reading, and the precise word for what you mean.',c:'c3',i:'En',acts:[
 {id:'precise',t:'The precise word',d:'Choose the word that says exactly what you mean.',run:precise},
 {id:'envocab',t:'Advanced vocabulary',d:'Cards with everyday examples that bring back the ones you miss.',run:o=>flash(o,'en')},
 {id:'read',t:'Reading',d:'A short passage and three questions.',run:reading},
 {id:'sharpen',t:'Sharpen a sentence',d:'Rewrite a vague sentence into clear English.',run:sharpen}]},
coach:{n:'Speaking practice',s:'Small talk, storytelling, clear explanations and listening. Say it out loud, then check yourself.',c:'c4',i:'Sp',acts:[
 ...COACH.map((c,k)=>({id:'coach'+k,t:c[1],d:c[0]+' · '+c[4]+' seconds',show:()=>coachVisible(c),run:o=>coachDrill(o,c)})),
 ...LISTEN.map((l,k)=>({id:'listen'+k,t:'Active listening '+(k+1),d:'Reflect back what you heard from '+l[0].toLowerCase()+'.',run:o=>listenDrill(o,l)}))]}};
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
const TABS=[['today','Today'],['brain','Brain'],['learn','Learn'],['me','Me']];
const TAB_OF={today:'today',check:'brain',mind:'brain',brain:'brain',learn:'learn',es:'learn',en:'learn',coach:'learn',me:'me',settings:'me',install:'me'};
const TITLES={today:'Today',check:'Daily check',mind:'Brain games',brain:'Brain games',learn:'Learn',es:'Languages',en:'Advanced English',coach:'Speaking practice',me:'Me',settings:'Settings',install:'Install on your phone',welcome:'Welcome'};
function nav(tab){$('#tabs').innerHTML=TABS.map(([k,t])=>`<li><a href="#${k}"${tab===k?' aria-current="page"':''}>${ICONS[k]}<span>${t}</span></a></li>`).join('')}
function route(){run++;const v=(location.hash||'#today').slice(1);
  if(!me.onboarded&&v!=='install'){document.body.classList.add('no-tabs');onboarding();return}
  document.body.classList.remove('no-tabs');
  const tab=TAB_OF[v]||'today';nav(tab);
  if(v==='mind'||v==='brain')modView('mind');else if(MODS[v])modView(v);else if(v==='check')checkView();
  else if(v==='learn')learnView();else if(v==='me')meView();else if(v==='settings')settingsView();else if(v==='install')installView();else home();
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
  const a=MODS[m].acts.filter(shown);const n=Math.floor(Date.now()/864e5);return a[n%a.length]}
function weekCount(k){let n=0;for(let i=0;i<7;i++){const h=st.habits[dayKey(i)];if(h&&h.includes(k))n++}return n}
function ruleReview(){
  const desks=myDesks(),w=st.log.filter(l=>l.d>=dayKey(6)),cnt=Object.fromEntries(desks.map(m=>[m,w.filter(l=>l.mod===m).length]));
  const low=desks.slice().sort((a,b)=>cnt[a]-cnt[b])[0];
  const plan={};WD.forEach((d,k)=>{plan[d]=desks.map(m=>{const a=MODS[m].acts.filter(shown);return(m==='mind'&&k%2?a[0]:a[(k+desks.indexOf(m))%a.length]).id})});
  return{summary:`${w.length} session${w.length===1?'':'s'} in the last 7 days. ${m2n(low)} had the least practice, so it leads more days this week.`,focus:'Short daily sessions across your areas, with Quick look every other day as a booster.',plan,habits:`Aerobic exercise ${weekCount('aer')} of 4 and strength ${weekCount('str')} of 2 this week.`,at:dayKey(),auto:true}}
const m2n=m=>m==='es'?esTitle():MODS[m].n;
function home(){
  const d=dayKey(),td=st.days[d]||{},desks=myDesks(),done=desks.filter(m=>td[m]).length,nm=P().name.trim();
  const showInstall=me.firstDone&&!me.installDismissed&&!isStandalone();
  const active=Array.from({length:28},(_,k)=>{const x=st.days[dayKey(27-k)];return x?Object.values(x).reduce((a,b)=>a+b,0):0});
  $('#app').innerHTML=`<h1>${nm?'Hello, '+esc(nm):'Today'}</h1>
  <p class="sub">${new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})} · ${done} of ${desks.length} done. One activity from each area takes about ${P().minutes} minutes.</p>
  ${showInstall?`<div class="banner" id="instb"><h2>Put Cerebral Dojo on your home screen</h2><p>Open it with one tap, like any app. It takes about 30 seconds.</p><div class="acts"><a href="#install"><button class="cta">Show me how</button></a><button id="instx">Not now</button></div></div>`:''}
  <h2 class="sr">Today’s plan</h2>
  <div class="plan">${hasGoal('brain')?`<div class="row"><span class="ico c0" aria-hidden="true">Dc</span><div><div class="k">Daily check · 5 minutes</div><div class="t">${st.tests[d]?'Today’s score: '+st.tests[d].total+' out of 100':'Six quick tests, the same every day'}</div></div>
   ${st.tests[d]?`<a href="#check"><button>See trend</button></a>`:`<a href="#check"><button class="cta">Take it</button></a>`}</div>`:''}${desks.map(m=>{const a=suggest(m);return`<div class="row"><span class="ico ${MODS[m].c}" aria-hidden="true">${MODS[m].i}</span>
   <div><div class="k">${m2n(m)}</div><div class="t">${a.t}</div></div>
   ${td[m]?`<span class="done">✓ Done</span>`:`<button class="pri" data-go="${m}|${a.id}" aria-label="Start ${esc(a.t)}">Start</button>`}</div>`}).join('')}</div>
  <section class="stage"><div class="hd"><h2>This week’s plan</h2><span class="note">${st.review?'Made '+esc(st.review.at):'Not made yet'}</span></div>
   ${st.review?`<p id="rvS"></p><div class="tip"><b>This week:</b> <span id="rvF"></span></div><p class="note" id="rvH"></p>`:'<p>After a few sessions, make a plan. It looks at what you have practised and balances your week.</p>'}
   <div class="acts"><button class="cta" id="rvB">${st.review?'Update my plan':'Make my plan'}</button></div></section>
  <details class="fold"><summary>Healthy habits: tick what you did today</summary>
   <div class="opts">${HAB.map(h=>{const on=(st.habits[d]||[]).includes(h[0]);return`<button class="hab" data-h="${h[0]}" aria-pressed="${on}">${h[1]}<br><span class="note">${weekCount(h[0])} of ${h[2]} this week</span></button>`}).join('')}</div>
   <p class="note">Weekly targets: aerobic exercise 4 times, strength twice. Keep hearing, vision, blood pressure and cholesterol checks up to date with your doctor.</p></details>
  <section><div class="hd"><h2>Last four weeks</h2><span class="note">Days in a row: ${streakNow()}</span></div>
   <div class="heat" role="img" aria-label="Active on ${active.filter(Boolean).length} of the last 28 days">${active.map((n,k)=>`<i class="${n?'on':''}" title="${dayKey(27-k)}: ${n}"></i>`).join('')}</div></section>`;
  $('#app').querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const[m,id]=b.dataset.go.split('|');location.hash=m;setTimeout(()=>openAct(m,id),0)});
  if(st.review){const r=st.review;$('#rvS').textContent=r.summary||'';$('#rvF').textContent=r.focus||'';$('#rvH').textContent=r.habits||''}
  $('#rvB').onclick=()=>{st.review=ruleReview();save();home();toast('Plan updated');$('#rvB').focus()};
  const ix=$('#instx');if(ix)ix.onclick=()=>{me.installDismissed=true;saveMe();$('#instb').remove()};
  $('#app').querySelectorAll('.hab').forEach(b=>b.onclick=()=>{const h=st.habits[d]=st.habits[d]||[],k=b.dataset.h;const i=h.indexOf(k);i<0?h.push(k):h.splice(i,1);
    const ds=Object.keys(st.habits).sort();if(ds.length>60)delete st.habits[ds[0]];save();
    b.setAttribute('aria-pressed',String(i<0));b.querySelector('.note').textContent=weekCount(k)+' of '+HAB.find(x=>x[0]===k)[2]+' this week'});
}
const LEGACY={span:'Digit span',stroop:'Colour clash',seq:'Number patterns',switch:'Rule switch'};
function actName(m,id){if(id==='check')return'Daily check';if(LEGACY[id])return LEGACY[id];const a=MODS[m]&&MODS[m].acts.find(x=>x.id===id);return a?a.t:id}
function modView(m){
  const M=MODS[m],title=m==='es'?esTitle():M.n;
  if(m==='es'&&!myLangs().includes(st.lang))st.lang=myLangs()[0]||'es';
  const crumb=m==='mind'?'':`<a class="crumb" href="#learn">‹ Learn</a>`;
  if(m==='mind')$('#app').innerHTML=`<h1>${M.n}</h1><p class="sub">${M.s}</p><div id="stage"></div>`+arcadeHTML();
  else if(m==='es'&&!myLangs().length)$('#app').innerHTML=`${crumb}<h1>Languages</h1><p class="sub">You haven’t picked a language yet.</p><a href="#settings"><button class="cta">Choose Spanish or French</button></a><div id="stage"></div><div id="list"></div>`;
  else $('#app').innerHTML=`${crumb}<h1>${title}</h1><p class="sub">${M.s}</p><div id="stage"></div>
  ${m==='coach'?`<p class="note">Work drills picked for: <b>${esc((WORK_TYPES.find(w=>w[0]===P().work)||WORK_TYPES[5])[1])}</b>. <a href="#settings">Change</a></p>`:''}
  <div class="grid" id="list">${M.acts.filter(shown).map(a=>`<div class="card"><h3>${a.t}</h3><p>${a.d}</p>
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
  const s=$('#stage');s.className='stage';s.innerHTML=`<button class="back">‹ ${m==='mind'?'All games':'All '+(m==='es'?esTitle():MODS[m].n).toLowerCase()}</button><h2 style="margin:.4rem 0 .2rem" tabindex="-1" id="acth">${a.t}</h2><p class="note" style="margin:0 0 .7rem">${a.d}</p><div id="body"></div>`;
  s.querySelector('.back').onclick=()=>{run++;modView(m);focusHeading()};
  a.run({el:$('#body'),m,id,tok:run});window.scrollTo(0,0);$('#acth').focus({preventScroll:true});
}
const alive=o=>o.tok===run&&document.body.contains(o.el);
function finish(o,score,xp,msg){if(!alive(o))return;record(o.m,o.id,score,xp);
  if(o.onDone){o.el.insertAdjacentHTML('beforeend',`<div class="acts"><button class="gbtn solid cont">Continue workout</button></div>`);o.el.querySelector('.cont').onclick=o.onDone;return}
  o.el.insertAdjacentHTML('beforeend',`<div class="tip" role="status"><b>${esc(msg)}</b></div><div class="acts"><button class="pri again">Go again</button><a href="#today"><button>Back to today</button></a></div>`);
  o.el.querySelector('.again').onclick=()=>openAct(o.m,o.id)}

/* ---------- daily check ---------- */
const DOM=[['rt','Reaction'],['speed','Processing speed'],['mem','Working memory'],['att','Attention'],['flex','Flexibility'],['lang','Language']];
const cl=x=>Math.max(0,Math.min(100,Math.round(x)));
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
function checkView(){
  const d=dayKey(),t=st.tests,ks=Object.keys(t).sort(),today=t[d];
  const prev=ks.filter(k=>k<d).slice(-7).map(k=>t[k].total),pa=avg(prev);
  const rec=ks.slice(-14).map(k=>t[k]);
  $('#app').innerHTML=`<a class="crumb" href="#brain">‹ Brain</a><h1>Daily check</h1><p class="sub">Six short tests, the same every day, so your score shows how you are doing: reaction, processing speed, working memory, attention, flexibility and language. About 5 minutes. Take it at the same time of day for the fairest comparison.</p>
  <div id="stage"></div>
  <div id="cv"><div class="stage" style="margin-top:0">${today?`<div class="hd"><h2>Today: ${today.total} / 100</h2><span class="note">${pa!=null?(today.total-pa>=0?'+':'')+Math.round(today.total-pa)+' vs your 7-check average':'First score: your baseline'}</span></div>
   <div class="acts"><button id="go">Retake today</button></div>`:`<h2>Today’s check is ready</h2><p class="note">${ks.length?ks.length+' check'+(ks.length>1?'s':'')+' so far.':'Your first one sets your baseline.'}</p><div class="acts"><button class="cta" id="go">Start the check</button></div>`}</div>
  ${ks.length>1?`<section><h2>Trend</h2><p class="note">Daily score with a 7-check average. Watch the average, not single days.</p><div class="trend" id="tr"><svg role="img" aria-label="Daily scores with a 7-check average"></svg></div></section>`:''}
  ${ks.length?`<section><h2>By area</h2><p class="note">Latest score, with the bar marker at your 14-check average.</p>${DOM.map(([k,n])=>{const l=t[ks.at(-1)][k],a=avg(rec.map(r=>r[k]).filter(x=>x!=null));return`<div style="margin:12px 0"><div class="prog"><span style="color:var(--ink);font-weight:600">${n}</span><span>${l}</span></div><div class="meter" style="position:relative;height:.7rem;overflow:visible"><i style="width:${l}%;background:var(--c1)"></i>${a!=null?`<b style="position:absolute;top:-3px;left:calc(${a}% - 1px);width:3px;height:18px;background:var(--ink)"></b>`:''}</div></div>`}).join('')}</section>
  <section><h2>History</h2><table class="stack" style="width:100%;border-collapse:collapse"><thead><tr><th align="left">Date</th><th align="right">Score</th><th align="right">Sleep</th><th align="right">Energy</th></tr></thead><tbody>${ks.slice(-10).reverse().map(k=>`<tr style="border-bottom:1px solid var(--line)"><td>${k}</td><td align="right">${t[k].total}</td><td align="right">${t[k].sleep||'–'}/5</td><td align="right">${t[k].energy||'–'}/5</td></tr>`).join('')}</tbody></table></section>`:''}
  <p class="note" style="margin-top:28px">Scores rise in the first couple of weeks partly from getting familiar with the tests. Sleep, caffeine, stress and time of day move single scores a lot. This is a training gauge, not a medical test; if you notice a lasting change in memory or thinking, talk to your doctor.</p></div>`;
  $('#go').onclick=runCheck;
  const s=$('#tr svg');if(s){const ro=new ResizeObserver(()=>{const W=s.parentElement.clientWidth,H=s.parentElement.clientHeight,P=28,v=ks.slice(-30),n=v.length;
    const x=i=>P+(n<2?0:i*(W-P*2)/(n-1)),y=s0=>H-P-(s0/100)*(H-P*2);
    const pts=v.map((k,i)=>[x(i),y(t[k].total)]),ra=v.map((k,i)=>{const w=v.slice(Math.max(0,i-6),i+1).map(z=>t[z].total);return[x(i),y(avg(w))]});
    s.innerHTML=[0,50,100].map(g=>`<line x1="${P}" x2="${W-P}" y1="${y(g)}" y2="${y(g)}" stroke="currentColor" opacity=".15"/><text x="${P-6}" y="${y(g)+4}" font-size="12" text-anchor="end" fill="currentColor" opacity=".6">${g}</text>`).join('')+
      `<polyline points="${ra.map(p=>p.join(',')).join(' ')}" fill="none" stroke="var(--accent)" stroke-width="3"/>`+pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="var(--c2)"/>`).join('')+
      (W>420?`<text x="${P}" y="${H-6}" font-size="12" fill="currentColor" opacity=".6">${v[0].slice(5)}</text><text x="${W-P}" y="${H-6}" font-size="12" text-anchor="end" fill="currentColor" opacity=".6">${v.at(-1).slice(5)}</text>`:'')});ro.observe(s)}
}
async function runCheck(){
  const tok=++run;$('#cv').style.display='none';const s=$('#stage');s.className='stage';
  s.innerHTML='<button class="back">← Cancel</button><div id="body"></div>';s.querySelector('.back').onclick=()=>{run++;checkView()};
  const el=$('#body'),ok=()=>tok===run,R={};
  const head=(n,t)=>`<div class="prog"><span>Test ${n} of 6</span><span>${t}</span></div>`;
  const pick=(q,opts)=>new Promise(r=>{el.innerHTML=q+`<div class="opts">${opts.map((o,k)=>`<button data-k="${k}">${o}</button>`).join('')}</div>`;el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>r(+b.dataset.k))});
  R.sleep=1+await pick('<h3>Before you start</h3><p>How well did you sleep last night?</p>',['1 Poor','2','3','4','5 Great']);if(!ok())return;
  R.energy=1+await pick('<p>How alert do you feel right now?</p>',['1 Low','2','3','4','5 Sharp']);if(!ok())return;
  // 1 reaction
  const rts=[];
  for(let i=0;i<5;i++){if(!ok())return;
    el.innerHTML=head(1,'Reaction '+(i+1)+' / 5')+`<p class="note">Tap the moment the box turns red.</p><button class="rx" id="rx">Wait for red…</button>`;
    const v=await new Promise(res=>{let go=false,t0=0;const b=$('#rx');const tm=setTimeout(()=>{go=true;b.classList.add('go');b.textContent='Tap!';t0=performance.now()},rnd(1200,3200));
      b.onclick=()=>{if(!go){clearTimeout(tm);b.textContent='Too soon. Wait for red.';b.onclick=null;setTimeout(()=>res(null),1000);return}b.onclick=null;res(performance.now()-t0)}});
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
    el.innerHTML=head(5,'Rule switch '+(i+1)+' / 12')+`<p style="text-align:center;font-weight:600;color:${par?'var(--c1)':'var(--c2)'};margin:8px 0 0">${par?'ODD or EVEN?':'LOW or HIGH?'}</p><div class="big">${n}</div><div class="opts">${L.map((t,k)=>`<button data-k="${k}">${t}</button>`).join('')}</div>`;
    const t0=performance.now();const k=await new Promise(r=>el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>r(+b.dataset.k)));tm.push(performance.now()-t0);if(k===right)hit++}
  R.flexMs=Math.round(avg(tm));R.flex=cl(hit/12*100*Math.min(1,Math.max(0,(2200-R.flexMs)/1300)));
  // 6 language
  const lq=lg=>{const ps=UNITS[lg].slice(0,st.units[lg]+1).flatMap(u=>u.p),all=UNITS[lg].flatMap(u=>u.p),p=ps[rnd(0,ps.length-1)];return mkq(`${LG[lg].name}: what does “${p[1]}” mean?`,p[0],shuffle(all.filter(x=>x[0]!==p[0])).slice(0,2).map(x=>x[0]))};
  const qs=[...myLangs().map(lq),...shuffle(PRECISE).slice(0,4-myLangs().length).map(p=>mkq(p[0],p[1][p[2]],p[1].filter((_,k)=>k!==p[2])))];
  hit=0;for(const[i,q]of qs.entries()){if(!ok())return;const k=await pick(head(6,'Language '+(i+1)+' / 4')+`<p style="font-size:1.1rem;font-weight:700">${esc(q.q)}</p>`,q.o.map(esc));if(k===q.a)hit++}
  R.lang=cl(hit/4*100);
  if(!ok())return;
  R.total=cl(avg(DOM.map(([k])=>R[k])));
  const first=!st.tests[dayKey()];st.tests[dayKey()]=R;
  const ks=Object.keys(st.tests).sort();if(ks.length>365)delete st.tests[ks[0]];
  if(first)record('mind','check',R.total,25);else save();
  checkView();window.scrollTo(0,0);
}

/* ---------- speed booster ---------- */
function speedDrill(o){
  let ms=st.adj.speed||500,i=0,ok=0;const N=16,POS=[0,1,2,3,5,6,7,8];
  const grid=f=>`<div class="sg">${Array.from({length:9},(_,k)=>f(k)).join('')}</div>`;
  const next=async()=>{if(!alive(o))return;
    if(i>=N){st.adj.speed=Math.round(ms);save();o.el.innerHTML=`<div class="big">${Math.round(ms)} ms</div><p style="text-align:center">${ok} of ${N} fully correct. Your next session starts at this speed. Lower is faster.</p>`;finish(o,Math.round(ms),12+ok,'Speed booster done.');return}
    const sh=Math.random()<.5?'●':'◆',star=POS[rnd(0,7)];
    o.el.innerHTML=`<div class="prog"><span>${i+1} / ${N}</span><span>Display ${Math.round(ms)} ms</span></div>`+grid(k=>`<div>${k===4?'+':''}</div>`);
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
    toast(right?'Both right':'Missed: '+(c!==sh?'shape ':'')+(p!==star?'position':''));i++;next()};
  o.el.innerHTML=`<p>A shape flashes in the centre and a star flashes at the edge, then both are hidden. Report the shape, then tap where the star was. Get both right and the next flash is shorter; miss and it slows down. 16 rounds, about 4 minutes.</p><div class="tip">Why this one: speed training with regular boosters has the strongest research support of any brain game. Aim for 3 sessions a week.</div><button class="pri" id="b">Begin at ${Math.round(ms)} ms</button>`;
  $('#b').onclick=next;
}

/* ---------- flashcards ---------- */
const LG={es:{name:'Spanish',native:'Español',tutor:'Lucía',from:'Madrid',corr:'Corrección',S:ESS,V:ESV,lvl:'esLevel',bravo:'¡Bien hecho!'},fr:{name:'French',native:'Français',tutor:'Camille',from:'Montréal',corr:'Correction',S:FRS,V:FRV,lvl:'frLevel',bravo:'Bravo !'}};
const L=()=>LG[st.lang==='fr'?'fr':'es'];
function unitPicker(o,cb){const lg=st.lang,u=st.units[lg];
  o.el.innerHTML=`<p>${L().name}: choose a unit. Pass the phrase builder for a unit to unlock the next one.</p><div class="opts">${UNITS[lg].map((x,k)=>`<button data-u="${k}" ${k>u?'disabled':''}>${k+1}. ${x.n}${k<u?' ✓ passed':k===u?' (current)':' (locked)'}</button>`).join('')}</div>`;
  o.el.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>cb(+b.dataset.u))}
function wordBuilder(o){unitPicker(o,k=>{const U=UNITS[st.lang][k];
  o.el.innerHTML=`<h3>Unit ${k+1}: ${U.n}</h3><p class="note">First, see all eight words. Then practise them as cards.</p><table style="width:100%;border-collapse:collapse;margin:10px 0">${U.w.map(w=>`<tr style="border-bottom:1px solid var(--line)"><td style="font-weight:700" lang="${st.lang}">${esc(w.w)}</td><td>${esc(w.m)}</td><td align="right">${speakBtn(w.w,st.lang)}</td></tr>`).join('')}</table><div class="acts"><button class="pri" id="pr">Practise these words</button></div>`;
  $('#pr').onclick=()=>flash(o,st.lang,U.w,()=>`Next: build phrases with Unit ${k+1}’s words.`)})}
function phraseBuilder(o){unitPicker(o,k=>{const lg=st.lang,U=UNITS[lg][k];let i=0,ok=0;const items=shuffle(U.p);
  const toks=s=>s.split(/\s+/).map(t=>t.replace(/[¿?¡!,.]/g,'')).filter(Boolean);
  const next=()=>{if(!alive(o))return;
    if(i>=items.length){const pass=ok>=3;if(pass&&k===st.units[lg]&&k<UNITS[lg].length-1)st.units[lg]=k+1;
      o.el.innerHTML=`<div class="big">${ok}/${items.length}</div><p style="text-align:center">${pass?(k<UNITS[lg].length-1?'Unit passed. Unit '+(k+2)+' is unlocked.':'All six units done. Move on to sentences and conversation.'):'Get 3 of 4 to pass. Review the words and try again.'}</p>`;finish(o,ok,10+ok*3,pass?L().bravo:'Nearly there.');return}
    const [en,tg]=items[i],want=toks(tg),pool=shuffle([...want,...shuffle(U.p.filter(p=>p[1]!==tg).flatMap(p=>toks(p[1])).filter(w=>!want.includes(w))).slice(0,3)]);let built=[];
    const draw=()=>{o.el.innerHTML=`<div class="prog"><span>Unit ${k+1} · ${i+1} / ${items.length}</span><span>Correct ${ok}</span></div><p class="note" style="margin:10px 0 0">Say in ${L().name}:</p><p style="font-size:1.2rem;font-weight:700;margin:.2rem 0 .7rem">${esc(en)}</p>
      <div class="ans" lang="${lg}">${built.map((b,j)=>`<button class="tile on" data-r="${j}">${esc(pool[b])}</button>`).join('')||'<span class="note">Tap words below</span>'}</div>
      <div class="tiles" lang="${lg}">${pool.map((w,j)=>`<button class="tile" data-t="${j}" ${built.includes(j)?'disabled':''}>${esc(w)}</button>`).join('')}</div>
      <details class="note" style="margin-top:10px"><summary>Unit words</summary>${U.w.map(w=>esc(w.w+' = '+w.m)).join(' · ')}</details>
      <div class="acts"><button class="pri" id="ck" ${built.length?'':'disabled'}>Check</button></div><div class="fb" id="fb"></div>`;
      o.el.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{built.push(+b.dataset.t);draw()});
      o.el.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{built.splice(+b.dataset.r,1);draw()});
      $('#ck').onclick=()=>{const r=built.map(b=>pool[b]).join(' ').toLowerCase()===want.join(' ').toLowerCase();if(r)ok++;
        o.el.querySelectorAll('.tile').forEach(t=>t.disabled=true);$('#fb').textContent=(r?'✓ Correct: ':'✗ The answer: ')+tg;$('#fb').setAttribute('role','status');
        $('#ck').outerHTML=`${speakBtn(tg,lg)}<button class="pri" id="nx">Next</button>`;$('#nx').onclick=()=>{i++;next()};$('#nx').focus()}};
    draw()};
  next()})}
function flash(o,lang,custom,after){
  const bank=custom||(lang==='en'?ENV:LG[lang].V),box=st.box[lang];
  const deck=shuffle(bank).sort((a,b)=>(box[a.w]||0)-(box[b.w]||0)).slice(0,10);let i=0,known=0;
  const show=()=>{if(!alive(o))return;if(i>=deck.length){const m=bank.filter(c=>(box[c.w]||0)>=3).length;o.el.innerHTML=`<div class="big">${known}/${deck.length}</div><p style="text-align:center">${m} of ${bank.length} words mastered (seen correctly 3+ times in a row).</p>`;finish(o,known,10+known,after?after():'Missed cards come back first next time.');return}
    const c=deck[i];
    o.el.innerHTML=`<div class="prog"><span>${i+1} / ${deck.length}</span><span>Box ${(box[c.w]||0)}</span></div><div class="flash" id="fc" tabindex="0" role="button"><div class="w" lang="${lang}">${esc(c.w)}</div><div class="note">Tap to reveal</div></div><div class="acts" id="ac">${speakBtn(c.w,lang)}</div>`;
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
      $('#nx').innerHTML='<button class="pri">Next</button>';$('#nx').firstChild.onclick=()=>{i++;next()};$('#nx').firstChild.focus()})};
  next()}
const mkq=(q,right,wrongs,why,extra,lang)=>{const o=shuffle([right,...wrongs]);return{q,o,a:o.indexOf(right),why,extra,lang}};
function esLevel(o){const G=L(),pick=['A1','A2','B1','B2'].flatMap(l=>shuffle(G.S.filter(s=>s[0]===l)).slice(0,2));
  mc(o,pick.map(s=>mkq(s[1],s[2],[s[3],s[4]],'','',st.lang)),ok=>{const lv=ok<=2?'A1':ok<=4?'A2':ok<=6?'B1':'B2';st[G.lvl]=lv;
    o.el.innerHTML=`<div class="big" style="font-size:clamp(1.8rem,8vw,3rem)">${LEVEL_NAMES[lv]}</div><p style="text-align:center">${ok} of 8 correct. Your ${G.name} level is saved.</p>`;finish(o,ok,15,'Level saved.')})}
function esSent(o){mc(o,shuffle(L().S).slice(0,8).map(s=>mkq(s[1],s[2],[s[3],s[4]],'Level: '+LEVEL_NAMES[s[0]],'',st.lang)),ok=>{o.el.innerHTML=`<div class="big">${ok}/8</div>`;finish(o,ok,10+ok,'Read them aloud once more to lock them in.')})}
function precise(o){mc(o,shuffle(PRECISE).slice(0,8).map(p=>mkq(p[0],p[1][p[2]],p[1].filter((_,k)=>k!==p[2]),p[3])),ok=>{o.el.innerHTML=`<div class="big">${ok}/8</div>`;finish(o,ok,10+ok,'Precision is a habit: notice one vague word in your next message.')})}
function reading(o){const R=READ;
  o.el.innerHTML=`<h3 id="rt"></h3><p id="rx" style="max-width:65ch"></p><div class="acts"><button class="pri" id="go">I’ve read it</button></div>`;
  $('#rt').textContent=R.title;$('#rx').textContent=R.text;
  $('#go').onclick=()=>{const keep=`<details style="margin-bottom:.7rem"><summary>Passage</summary><p>${esc(R.text)}</p></details>`;
    mc(o,R.qs.map(q=>({q:q[0],o:q[1],a:q[2],extra:keep})),ok=>{o.el.innerHTML=`<div class="big">${ok}/${R.qs.length}</div>`;finish(o,ok,10+ok*3,'Reading complete.')})}}
function sharpen(o){const p=SHARPEN[rnd(0,SHARPEN.length-1)];
  o.el.innerHTML=`<p>Rewrite this so it is specific, short and clear. Invent plausible details if you need them.</p><blockquote class="tip" id="orig"></blockquote><label for="ta">Your version</label><textarea id="ta"></textarea><div class="acts"><button class="pri" id="ck">Compare</button></div><div class="fb" id="fb" role="status"></div>`;
  $('#orig').textContent=p[0];
  $('#ck').onclick=()=>{const a=$('#ta').value.trim();if(!a){$('#ta').focus();return}$('#ck').disabled=true;
    $('#fb').textContent='One strong version:\n'+p[1]+'\n\nCheck yours: does it say who, what and when? Did you cut every filler word?';finish(o,null,10,'Done.')}}

/* ---------- communication coach ---------- */
function timerUI(o,secs){let left=secs,iv=0;const el=o.el.querySelector('.timer');const b=o.el.querySelector('.tm');
  b.onclick=()=>{if(iv){clearInterval(iv);iv=0;b.textContent='Start timer';return}b.textContent='Stop';iv=setInterval(()=>{if(!alive(o)){clearInterval(iv);return}left--;el.textContent=(left<0?'+':'')+Math.floor(Math.abs(left)/60)+':'+String(Math.abs(left)%60).padStart(2,'0');el.style.color=left<0?'var(--bad)':''},1000)}}
function coachForm(o,lead,label,secs,offline){
  o.el.innerHTML=lead+`<div class="acts"><span class="timer" role="timer" aria-label="Time">${Math.floor(secs/60)}:${String(secs%60).padStart(2,'0')}</span><button class="tm">Start timer</button></div>
   <p class="note">Say it out loud first. Then, if you like, type the main points.</p><label for="ta">${label} (optional)</label><textarea id="ta"></textarea>
   <div class="acts"><button class="pri" id="ck">Check myself</button></div><div class="fb" id="fb" role="status"></div>`;
  timerUI(o,secs);
  $('#ck').onclick=()=>{$('#ck').disabled=true;$('#fb').textContent=offline;finish(o,null,10,'Drill complete.')}}
function coachDrill(o,c){
  coachForm(o,`<p style="font-size:1.05rem">${esc(c[2])}</p><div class="tip"><b>Framework.</b> ${esc(c[3])}</div>`,'Your answer',c[4],
    'Self-check:\n- Did your first sentence carry the point?\n- Did you follow the framework steps in order?\n- Could you cut a fifth of the words?\n- Did you end with a clear question, request or next step?')}
function listenDrill(o,l){
  coachForm(o,`<p class="note">${esc(l[0])} says:</p><blockquote class="tip" style="font-size:1.05rem">${esc(l[1])}</blockquote>
   <div class="tip"><b>Framework.</b> Reflect what they said, name the feeling, check you understood, then ask one open question. Don’t solve it yet.</div>`,'Your response',60,
    'Self-check:\n- Did you restate their main point in your own words?\n- Did you name the feeling (worn out, worried)?\n- Did you ask an open question instead of fixing it?')}

/* ---------- Learn tab ---------- */
function learnView(){
  const ls=myLangs(),n=m=>st.log.filter(l=>l.mod===m).length;
  const card=(m,title,desc,extra)=>`<a class="cardlink" href="#${m}"><div class="card"><h2 style="font-size:var(--fs-h3)">${title}</h2><p>${desc}</p><span class="note">${extra||n(m)+' session'+(n(m)===1?'':'s')}</span></div></a>`;
  $('#app').innerHTML=`<h1>Learn</h1><p class="sub">Languages, English and speaking practice. Everything works without a connection.</p>
  <div class="grid">${ls.length?card('es',esTitle(),'Core words, short phrases, then real sentences.',ls.map(l=>LG[l].name+': unit '+(st.units[l]+1)+' of 6').join(' · ')):card('es','Spanish or French','You haven’t picked a language yet.','Choose one in Settings')}
  ${card('en','Advanced English','Precise words, richer vocabulary and reading.')}
  ${card('coach','Speaking practice','Small talk, stories, clear explanations and listening.')}</div>`}

/* ---------- Me tab ---------- */
function meView(){
  const nm=P().name.trim(),sessions=st.log.length,checks=Object.keys(st.tests).length;
  $('#app').innerHTML=`<h1>${nm?esc(nm):'Me'}</h1>
  <div class="kpis"><div class="kpi"><b>${streakNow()}</b>Days in a row</div><div class="kpi"><b>${sessions}</b>Activities done</div><div class="kpi"><b>${checks}</b>Daily checks</div></div>
  <ul class="list" style="margin-top:1.5rem"><li><a href="#settings">Settings</a></li><li><a href="#install">${isStandalone()?'Installed on this phone ✓':'Install on your phone'}</a></li><li><a href="#check">Daily check and trend</a></li></ul>
  <section><h2>Your progress stays on this phone</h2><p>Cerebral Dojo has no account and no server. Your scores are kept in this browser on this device only. Nobody else can see them, including us.</p><p class="note">Backup and restore, to move your progress to a new phone, arrives in the next update.</p></section>
  <section><h2>Recent</h2>${st.log.length?`<ul class="log">${st.log.slice(0,8).map(l=>`<li><span>${esc(actName(l.mod,l.act))}</span><span>${l.score==null?'':esc(l.score)}</span><span>${l.d.slice(5)}</span></li>`).join('')}</ul>`:'<p class="note">Nothing yet. Start any activity; your progress saves automatically.</p>'}</section>
  <p class="note" style="margin-top:2rem">Cerebral Dojo version ${APP_VERSION}. Free, no ads, works offline.</p>`}

/* ---------- forms shared by setup and settings ---------- */
const choice=(type,name,val,label,checked,hint)=>`<label class="choice"><input type="${type}" name="${name}" value="${val}"${checked?' checked':''}><span>${label}${hint?`<small>${hint}</small>`:''}</span></label>`;
function goalsField(p){return`<fieldset><legend>What would you like to work on?</legend><p class="note" style="margin-top:0">Pick any. You can change this later.</p>${GOALS.map(g=>choice('checkbox','goals',g[0],g[1],p.goals.includes(g[0]),g[2])).join('')}</fieldset>`}
function langField(p){const v=p.langs.length===2?'both':p.langs[0]||'none';
  return`<fieldset><legend>Which language would you like to learn?</legend>${[['es','Spanish'],['fr','French'],['both','Both'],['none','Not now']].map(([k,t])=>choice('radio','langs',k,t,v===k)).join('')}</fieldset>`}
function workField(p){return`<fieldset><legend>Which fits you best?</legend><p class="note" style="margin-top:0">We pick speaking drills that suit your day.</p>${WORK_TYPES.map(([k,t])=>choice('radio','work',k,t,p.work===k)).join('')}</fieldset>`}
function timeFields(p){return`<fieldset><legend>About how long a day?</legend>${[[10,'10 minutes'],[20,'20 minutes'],[30,'30 minutes']].map(([k,t])=>choice('radio','minutes',k,t,p.minutes===k)).join('')}</fieldset>
  <div class="field"><label for="remind">Daily reminder time</label><span class="hint" id="remindh">Your calendar reminds you; the app itself can’t send alerts.</span><input type="time" id="remind" name="remind" value="${esc(p.remind)}" aria-describedby="remindh"></div>
  <div class="acts"><button type="button" class="ics">Add a daily reminder to my calendar</button></div>`}
function readForm(f,p){const fd=new FormData(f);
  if(f.querySelector('[name=goals]'))p.goals=fd.getAll('goals');
  if(f.querySelector('[name=langs]')){const v=fd.get('langs');p.langs=v==='both'?['es','fr']:v==='none'||!v?[]:[v]}
  if(f.querySelector('[name=work]'))p.work=fd.get('work')||'other';
  if(f.querySelector('[name=minutes]'))p.minutes=+fd.get('minutes')||20;
  if(f.querySelector('[name=remind]'))p.remind=fd.get('remind')||'09:00';
  if(f.querySelector('[name=name]'))p.name=(fd.get('name')||'').trim().slice(0,40)}

/* Daily calendar event (.ics), floating local time, repeats daily. */
function downloadIcs(p){
  const [h,m]=(p.remind||'09:00').split(':').map(Number),d=new Date();d.setHours(h,m,0,0);if(d<new Date())d.setDate(d.getDate()+1);
  const z=n=>String(n).padStart(2,'0'),loc=x=>`${x.getFullYear()}${z(x.getMonth()+1)}${z(x.getDate())}T${z(x.getHours())}${z(x.getMinutes())}00`;
  const now=new Date(),stamp=`${now.getUTCFullYear()}${z(now.getUTCMonth()+1)}${z(now.getUTCDate())}T${z(now.getUTCHours())}${z(now.getUTCMinutes())}00Z`;
  const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Cerebral Dojo//EN','BEGIN:VEVENT','UID:daily-'+now.getTime()+'@cerebral-dojo','DTSTAMP:'+stamp,'DTSTART:'+loc(d),'DURATION:PT'+(p.minutes||20)+'M','RRULE:FREQ=DAILY','SUMMARY:Cerebral Dojo training','DESCRIPTION:Time for today’s training. Open Cerebral Dojo: '+location.origin+location.pathname,'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0M','DESCRIPTION:Time to train','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
  const url=URL.createObjectURL(new Blob([ics],{type:'text/calendar'})),a=document.createElement('a');
  a.href=url;a.download='cerebral-dojo-reminder.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
  toast('Calendar file ready: open it to add the reminder')}

/* ---------- onboarding (MG-02) ---------- */
let ob=null;
function obSteps(d){const s=['name','goals'];if(d.goals.includes('lang')||d.goals.includes('talk'))s.push('about');s.push('time','tour');return s}
function onboarding(){
  if(!ob)ob={i:0,d:JSON.parse(JSON.stringify(me.profile))};
  const steps=obSteps(ob.d),k=steps[Math.min(ob.i,steps.length-1)],n=steps.indexOf(k)+1,last=k==='tour';
  document.title='Welcome · Cerebral Dojo';$('#tabs').innerHTML='';
  let body='';
  if(k==='name')body=`<img class="logo" src="icons/icon-192.png" alt=""><h1>Welcome to Cerebral Dojo</h1><p>Short daily training for your mind: brain games, Spanish or French, advanced English and speaking practice.</p><p class="note">Free. No account. Your progress stays on this phone.</p>
    <div class="field"><label for="name">What should we call you?</label><span class="hint" id="nameh">Optional. Only shown to you.</span><input id="name" name="name" autocomplete="given-name" maxlength="40" value="${esc(ob.d.name)}" aria-describedby="nameh"></div>`;
  if(k==='goals')body=`<h1>Your goals</h1>${goalsField(ob.d)}`;
  if(k==='about')body=`<h1>A little about you</h1>${ob.d.goals.includes('lang')?langField(ob.d):''}${ob.d.goals.includes('talk')?workField(ob.d):''}`;
  if(k==='time')body=`<h1>Your daily time</h1>${timeFields(ob.d)}`;
  if(k==='tour')body=`<h1>Find your way around</h1><p>Four buttons at the bottom of the screen take you anywhere in one tap.</p><ul class="tour">
    <li>${ICONS.today}<div><b>Today</b><br>Your plan for today, the daily check and healthy habits.</div></li>
    <li>${ICONS.brain}<div><b>Brain</b><br>Quick games that adapt to you, and your brain profile.</div></li>
    <li>${ICONS.learn}<div><b>Learn</b><br>Spanish and French lessons, advanced English and speaking practice.</div></li>
    <li>${ICONS.me}<div><b>Me</b><br>Your progress, settings, text size and the install guide.</div></li></ul>`;
  $('#app').innerHTML=`<form class="ob" id="obf" novalidate><p class="stepno">Step ${n} of ${steps.length}</p>${body}
    <div class="nav"><button type="submit" class="cta">${last?'Start training':'Next'}</button>${n>1?'<button type="button" id="obback">Back</button>':''}</div>
    ${last?'':'<p><button type="button" class="link" id="obskip">Skip setup and start</button></p>'}</form>`;
  const f=$('#obf');
  f.onsubmit=e=>{e.preventDefault();readForm(f,ob.d);if(last){finishOnboarding();return}ob.i=obSteps(ob.d).indexOf(k)+1;onboarding()};
  f.addEventListener('change',()=>readForm(f,ob.d));
  const bk=$('#obback');if(bk)bk.onclick=()=>{readForm(f,ob.d);ob.i=Math.max(0,obSteps(ob.d).indexOf(k)-1);onboarding()};
  const sk=$('#obskip');if(sk)sk.onclick=()=>{readForm(f,ob.d);finishOnboarding()};
  const ic=f.querySelector('.ics');if(ic)ic.onclick=()=>{readForm(f,ob.d);downloadIcs(ob.d)};
  window.scrollTo(0,0);if(booted){const h=$('#app h1');h.tabIndex=-1;h.focus({preventScroll:true})}}
function finishOnboarding(){me.profile=ob.d;me.onboarded=true;ob=null;saveMe();
  if(myLangs().length&&!myLangs().includes(st.lang)){st.lang=myLangs()[0];save()}
  if(location.hash==='#today')route();else location.hash='today';toast('All set. Welcome!')}

/* ---------- settings (MG-07) ---------- */
function settingsView(){
  const p=P(),s=me.settings;
  $('#app').innerHTML=`<a class="crumb" href="#me">‹ Me</a><h1>Settings</h1><p class="sub">Changes save as soon as you make them.</p>
  <form id="setf" novalidate>
   <div class="field"><label for="name">Your name</label><input id="name" name="name" autocomplete="given-name" maxlength="40" value="${esc(p.name)}"></div>
   <fieldset><legend>Text size</legend>${[['m','Standard'],['l','Large'],['xl','Extra large']].map(([k,t])=>choice('radio','text',k,t,s.text===k)).join('')}
    <div class="preview" aria-hidden="true">Sample text: a short daily workout keeps you sharp.</div></fieldset>
   <fieldset><legend>Appearance</legend>${[['auto','Match my phone'],['light','Light'],['dark','Dark']].map(([k,t])=>choice('radio','theme',k,t,s.theme===k)).join('')}</fieldset>
   ${goalsField(p)}${langField(p)}${workField(p)}${timeFields(p)}
  </form>
  <section><h2>Setup</h2><p>Go through the welcome steps again. Your progress is kept.</p><button id="rerun">Run setup again</button></section>
  <section class="danger"><h2>Reset progress</h2><p>Deletes your scores, levels, daily checks and history on this phone. Your name and settings stay.</p><button class="warn" id="reset">Reset my progress…</button></section>
  <dialog id="dlg" aria-labelledby="dlgh" aria-describedby="dlgp"><h2 id="dlgh">Reset all progress?</h2><p id="dlgp">This deletes every score, level, daily check and habit on this phone. It can’t be undone.</p>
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
  $('#rerun').onclick=()=>{me.onboarded=false;saveMe();ob=null;location.hash='welcome'};
  const dlg=$('#dlg');
  $('#reset').onclick=()=>{if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','')};
  $('#dno').onclick=()=>{dlg.close();$('#reset').focus()};
  $('#dyes').onclick=()=>{st=blank();save();showStreak();dlg.close();toast('Progress reset');$('#reset').focus()};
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
  const back=me.onboarded?'<a class="crumb" href="#me">‹ Me</a>':'<a class="crumb" href="#welcome">‹ Back to setup</a>';
  $('#app').innerHTML=`${back}<h1>Install on your phone</h1>
  <section class="safe" aria-labelledby="safeh" style="margin-top:1rem"><h2 id="safeh">Is it safe?</h2><ul>
   <li><b>Nothing to download.</b> It isn’t an app store download; your phone simply saves this web page to your home screen.</li>
   <li><b>Secure link.</b> The address starts with <b>https://</b>, so what you see comes straight from us and can’t be read on the way.</li>
   <li><b>No phone permissions.</b> It can’t see your contacts, photos, messages, location, microphone or camera.</li>
   <li><b>Your data stays on this phone.</b> No account, no ads, no tracking.</li>
   <li><b>Check the address.</b> The official address is <span class="addr">${esc(location.host||'this page')}</span>. If a link shows a different address, don’t use it; ask the person who sent it.</li></ul></section>
  ${isStandalone()?'<p class="okbadge" role="status" style="margin-top:1.2rem">✓ You’re using the installed app. Nothing more to do.</p>':''}
  ${deferredPrompt&&!isStandalone()?'<div class="banner" style="margin-top:1.2rem"><h2>Your phone can install it in one tap</h2><div class="acts"><button class="cta" id="instnow">Install now</button></div></div>':''}
  <h2 style="margin-top:1.6rem">Step by step</h2>
  <div class="seg" role="group" aria-label="Choose your phone"><button data-g="ios" aria-pressed="${guideFor==='ios'}">iPhone or iPad</button><button data-g="android" aria-pressed="${guideFor==='android'}">Android</button></div>
  <ol class="steps">${steps.map(([k,t],i)=>`<li><p style="margin:0"><span class="n" aria-hidden="true">${i+1}</span>${t}</p>${pic(k)}</li>`).join('')}</ol>
  <p class="note" style="margin-top:1rem">${guideFor==='ios'?'On older iPhones this only works in Safari. If you don’t see Add to Home Screen, scroll the Share menu down.':'On a computer, look for the install icon at the right end of the address bar.'}</p>`;
  $('#app').querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{guideFor=b.dataset.g;installView();$(`[data-g="${guideFor}"]`).focus()});
  const n=$('#instnow');if(n)n.onclick=async()=>{const p=deferredPrompt;deferredPrompt=null;p.prompt();try{await p.userChoice}catch(e){}installView()};
}

/* ---------- offline (MG-06) and updates ---------- */
let waitingSW=null;
function showUpdate(sw){waitingSW=sw;$('#update').hidden=false}
if('serviceWorker' in navigator&&(location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname))){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('sw.js').then(reg=>{
      if(reg.waiting&&navigator.serviceWorker.controller)showUpdate(reg.waiting);
      reg.addEventListener('updatefound',()=>{const nw=reg.installing;nw&&nw.addEventListener('statechange',()=>{if(nw.state==='installed'&&navigator.serviceWorker.controller)showUpdate(nw)})});
    }).catch(()=>{});
    let reloaded=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloaded)return;reloaded=true;location.reload()});
  });
}

/* ---------- boot ---------- */
if('scrollRestoration' in history)history.scrollRestoration='manual';
applySettings();
$('#updnow').onclick=()=>{if(waitingSW)waitingSW.postMessage('skipWaiting')};
window.addEventListener('hashchange',route);showStreak();route();booted=true;
if(!storageOK)toast('This browser is not saving progress. Try leaving private browsing.');
