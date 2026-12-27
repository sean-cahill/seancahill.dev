/* Accounts, scoreboards and leagues. An account is a name plus a secret kept in this browser:
   no email or password. The sign-in link carries both to another device. */
if(typeof TESTSERVER!=='undefined')Object.assign(SERVER,TESTSERVER);
const online=()=>!!SERVER.url;
const acct=()=>store.get('acct',null);
async function rpc(fn,args={},signed=true){const a=acct();if(signed&&!a)throw Error('signed out');
 const c=new AbortController,t=setTimeout(()=>c.abort(),12000);
 try{const r=await fetch(`${SERVER.url}/rest/v1/rpc/flip_${fn}`,{method:'POST',signal:c.signal,headers:{'Content-Type':'application/json',apikey:SERVER.key},body:JSON.stringify(signed?{p_id:a.id,p_secret:a.secret,...args}:args)}),x=await r.text(),d=x?JSON.parse(x):null;
  if(!r.ok){const e=Error(d?.code==='P0001'?d.message:'Something went wrong. Try again.');e.told=d?.code==='P0001';throw e}return d}
 catch(e){if(e.told)throw e;throw Error(e.name==='AbortError'||e instanceof TypeError?'Can’t reach the scoreboard. Your score is safe here and will be sent later.':e.message)}
 finally{clearTimeout(t)}}

/* a player's badge is their first letter, in the world their name would have */
function badge(n){const l=n.toLowerCase().normalize('NFD').replace(/[^a-z]/g,'')||'a',o=world(l),bg=rgb(o.c[0]),i=readable(rgb(o.c[2]),bg,bg);return`<i class="bdg" style="background:${css(bg)};color:${css(i)};border-radius:${Math.round(o.o.r*100)}%">${esc([...n][0].toUpperCase())}</i>`}

/* ---------- keeping progress in step ---------- */
const KEEP=['best','daily','digs','finds','rush','streak'];
const merge={
 best:(a={},b={})=>{const o={...a};for(const k in b)o[k]=o[k]?{m:Math.min(o[k].m,b[k].m),p:o[k].p||b[k].p,c:o[k].c||b[k].c}:b[k];return o},
 digs:(a={},b={})=>{const o={...b};for(const d in a)o[d]=(b[d]||[]).length>a[d].length?b[d]:a[d];return o},
 finds:(a=[],b=[])=>[...new Set([...b,...a])],
 daily:(a={},b={})=>(b.day||0)>(a.day||0)?b:a.day===b.day&&(b.streak||0)>(a.streak||0)?b:a,
 rush:(a=0,b=0)=>Math.max(a,b),streak:(a=0,b=0)=>Math.max(a,b)};
async function sync(){if(!online()||!acct())return;
 try{const me=await rpc('me');for(const k in merge){const v=merge[k](store.get(k),me.data?.[k]??undefined);if(v!==undefined)store.set(k,v)}
  store.set('acct',{...acct(),name:me.name});store.set('leagues',me.leagues);await flush();await backup()}
 catch(e){if(e.message==='signed out')store.set('acct',null)}}
const backup=()=>rpc('save',{p_data:Object.fromEntries(KEEP.map(k=>[k,store.get(k)]).filter(x=>x[1]!==undefined))});
/* scores wait here until the server has them */
let flushing=null;
function flush(){return flushing??=(async()=>{for(const q of store.get('outbox',[])){let gone=true;try{await rpc('dig',q)}catch(e){if(!e.told||e.message==='signed out')gone=false}
  if(gone)store.set('outbox',store.get('outbox',[]).filter(x=>!(x.p_day===q.p_day&&x.p_slot===q.p_slot)));else break}})().finally(()=>flushing=null)}
function queue(day,slot,x){store.set('outbox',[...store.get('outbox',[]).filter(q=>q.p_day>=day-1),{p_day:day,p_slot:slot,p_route:x.r,p_hints:x.h,p_secs:x.t}]);if(online()&&acct())flush().then(backup).catch(()=>{})}

/* ---------- screens ---------- */
let after=null; // what to do once there's an account
function signup(next,why){token++;view='sheet';G=null;after=next;openSheet(`<div class="in"><h2 class="m">What should we call you?</h2><p>${why||'That’s the whole sign-up. No email, no password.'}</p>
 <form id="su"><div class="fld"><label>Name<input id="sn" maxlength="16" autocomplete="nickname" spellcheck="false" enterkeyhint="go"></label></div><p class="msg" role="status" id="sm"></p><div class="menu"><button class="btn pri">Join</button><button class="btn" type="button" data-a="home">Not now</button></div></form>
 <p class="fine">Your name and scores show on the leaderboard. Already playing on another device? Open Account there and use its sign-in link here.</p></div>`);
 const i=$('#sn');i.focus();$('#su').addEventListener('submit',async e=>{e.preventDefault();const b=$('#su .pri');b.disabled=true;$('#sm').textContent='';
  try{const a=await rpc('join',{p_name:i.value},false);store.set('acct',a);[5,7,10].forEach((n,k)=>note(n,{at:k*.08,len:.8}));await flush();await backup().catch(()=>{});(after||board)()}
  catch(x){$('#sm').textContent=x.message;b.disabled=false;thud()}})}

const span={now:'day',lg:null};
async function board(){if(!acct()){signup(board);return}const me=++token;view='sheet';G=null;const L=store.get('leagues',[]);if(span.lg&&!L.some(l=>l.code===span.lg))span.lg=null;const lg=L.find(l=>l.code===span.lg);
 app.innerHTML=`<div class="digv solid"><header class="bar">${back()}<span class="grow">Leaderboard</span><button class="ib" data-a="account" aria-label="Your account">${badge(acct().name)}</button></header>
 <main class="scroll"><div class="col"><div class="tabs" role="group" aria-label="Who">${[{code:'',name:'Everyone'},...L].map(l=>`<button class="tab ${(span.lg||'')===l.code?'on':''}" data-a="lg" data-c="${l.code}" aria-pressed="${(span.lg||'')===l.code}">${esc(l.name)}</button>`).join('')}<button class="tab add" data-a="lgnew">New league</button></div>
 <div class="tabs" role="group" aria-label="When">${[['day','Today'],['week','This week'],['all','All time']].map(([k,t])=>`<button class="tab sm ${span.now===k?'on':''}" data-a="span" data-c="${k}" aria-pressed="${span.now===k}">${t}</button>`).join('')}</div>
 <div id="rows" aria-live="polite"><p class="wait">Loading</p></div>
 ${lg?`<div class="menu"><button class="btn pri" data-a="lginvite" data-c="${lg.code}">Invite people</button><button class="btn" data-a="lgleave" data-c="${lg.code}">Leave league</button></div>`:''}</div></main></div>`;closeSheet();
 try{await flush();const d=await rpc('board',{p_day:today(),p_span:span.now,p_league:span.lg});if(me!==token)return;$('#rows').innerHTML=rowsHTML(d,span.now==='day'?FAR:Math.max(1,d.rows[0]?.k||1),span.now==='day')}
 catch(e){if(me!==token)return;if(e.message==='signed out'){store.set('acct',null);signup(board);return}$('#rows').innerHTML=`<p class="wait">${esc(e.message)}</p>`}}
const rowsHTML=(d,max,day)=>!d.rows.length?`<p class="wait">Nobody has dug yet. ${day?'Be the first down.':''}</p>`:`<ol class="rows">${d.rows.map(r=>`<li class="${r.me?'me':''}" style="--p:${clamp(r.k/max,.02,1)}"><b>${r.n}</b>${badge(r.name)}<span>${esc(r.name)}${day&&r.c<3?` <small>${r.c} of 3</small>`:''}</span><em>${num(r.k)} km</em></li>`).join('')}</ol>${d.total>d.rows.length?`<p class="wait">${num(d.total)} players</p>`:''}`;
function leagueNew(){if(!acct()){signup(leagueNew);return}token++;view='sheet';openSheet(`<div class="in"><h2 class="m">Name your league</h2><p>You get a link to send. Anyone who opens it joins you.</p><form id="su"><div class="fld"><label>League name<input id="sn" maxlength="24" autocomplete="off"></label></div><p class="msg" role="status" id="sm"></p><div class="menu"><button class="btn pri">Create it</button><button class="btn" type="button" data-a="board">Cancel</button></div></form></div>`);
 $('#sn').focus();$('#su').addEventListener('submit',async e=>{e.preventDefault();const b=$('#su .pri');b.disabled=true;try{const l=await rpc('league_new',{p_name:$('#sn').value});store.set('leagues',[...store.get('leagues',[]),l]);span.lg=l.code;invite(l)}catch(x){$('#sm').textContent=x.message;b.disabled=false;thud()}})}
function invite(l){openSheet(`<div class="in"><h2 class="m">${esc(l.name)} is ready</h2><p>Send this to the people you want to beat.</p><p class="lnk">${SITE}#league-${l.code}</p><div class="menu"><button class="btn pri" data-a="lginvite" data-c="${l.code}">Send the link</button><button class="btn" data-a="board">See the table</button></div></div>`)}
async function leagueJoin(code){token++;view='sheet';G=null;go('rival','buddy',0);openSheet('<div class="in"><p>Finding the league</p></div>');
 try{const l=await rpc('league_peek',{p_code:code},false);if(!l)throw Error('That league link doesn’t work.');
  const inn=async()=>{const j=await rpc('league_join',{p_code:code});store.set('leagues',[...store.get('leagues',[]).filter(x=>x.code!==j.code),j]);span.lg=j.code;span.now='day';board()};
  if(acct()){await inn();toast(`You’re in ${l.name}`)}else signup(()=>inn().catch(e=>{home();toast(e.message,2600)}),`You’re invited to ${esc(l.name)}, with ${plural(l.n,'player')} so far. Pick a name to join. No email, no password.`)}
 catch(e){openSheet(`<div class="in"><h2 class="m">No luck</h2><p>${esc(e.message)}</p><button class="btn pri" data-a="home">Home</button></div>`)}}
function account(){const a=acct();if(!a){signup(account);return}token++;view='sheet';openSheet(`<div class="in"><div class="bigb">${badge(a.name)}</div><h2 class="m">${esc(a.name)}</h2><p>To play on another phone or computer, open your sign-in link there. Anyone with the link can play as you, so keep it to yourself.</p>
 <div class="menu"><button class="btn pri" data-a="signlink">Get sign-in link</button><button class="btn" data-a="rename">Change name</button><button class="btn" data-a="board">Leaderboard</button><button class="btn" data-a="home">Home</button></div>
 <p class="fine">We keep your name, your routes and scores, your leagues, and a copy of your progress. Nothing else. <button class="txt" data-a="forget">Delete my account</button></p></div>`)}
function rename(){token++;openSheet(`<div class="in"><h2 class="m">Change your name</h2><form id="su"><div class="fld"><label>Name<input id="sn" maxlength="16" value="${esc(acct().name)}"></label></div><p class="msg" role="status" id="sm"></p><div class="menu"><button class="btn pri">Save</button><button class="btn" type="button" data-a="account">Cancel</button></div></form></div>`);$('#sn').select();
 $('#su').addEventListener('submit',async e=>{e.preventDefault();try{store.set('acct',{...acct(),name:await rpc('rename',{p_name:$('#sn').value})});account()}catch(x){$('#sm').textContent=x.message;thud()}})}
async function signin(id,secret){const old=acct();if(old&&old.id===id){home();return}
 if(old){openSheet(`<div class="in"><h2 class="m">Switch account?</h2><p>You’re playing as ${esc(old.name)} here. Opening this link swaps to the other account. Get a sign-in link for ${esc(old.name)} first if you want to come back.</p><div class="menu"><button class="btn pri" id="sw">Switch</button><button class="btn" data-a="home">Stay as ${esc(old.name)}</button></div></div>`);$('#sw').onclick=()=>{store.set('acct',null);signin(id,secret)};return}
 store.set('acct',{id,secret,name:'You'});store.set('outbox',[]);await sync();home();toast(acct()?`Signed in as ${acct().name}`:'That sign-in link doesn’t work.',2400)}
const NETACT={board,account,rename,lgnew:leagueNew,span:e=>{span.now=e.dataset.c;board()},lg:e=>{span.lg=e.dataset.c||null;board()},
 lginvite:e=>{const l=store.get('leagues',[]).find(x=>x.code===e.dataset.c);send(`Join ${l.name} on Flipside. Three word puzzles a day, and we see who digs furthest.`,`${SITE}#league-${l.code}`)},
 lgleave:async e=>{if(!e.dataset.sure){e.dataset.sure=1;e.textContent='Tap again to leave';return}try{await rpc('league_leave',{p_code:e.dataset.c});store.set('leagues',store.get('leagues',[]).filter(l=>l.code!==e.dataset.c));span.lg=null;board()}catch(x){toast(x.message)}},
 signlink:()=>send('My Flipside sign-in link',`${SITE}#in-${acct().id}.${acct().secret}`),
 forget:async e=>{if(!e.dataset.sure){e.dataset.sure=1;e.textContent='Tap again to delete it for good';return}try{await rpc('forget');store.set('acct',null);store.set('leagues',[]);store.set('outbox',[]);home();toast('Account and scores deleted',2400)}catch(x){toast(x.message)}}};
