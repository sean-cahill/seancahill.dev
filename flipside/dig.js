/* Today's dig: three pairs a day. Every route you find digs a tunnel through the Earth.
   The flipside is 12,742 km down, and past the centre down becomes up. */
const FAR=12742,MID=FAR/2,DAY0=20814; // DAY0 is dig 1, 27 December 2026
const VAL=[50,200,450,750,200],KIND=['Clay','Flint','Fossil','Gem','Flint'];
const num=n=>Math.round(n).toLocaleString('en-GB'),kind=w=>TIER.get(w)??0,mid=r=>r.slice(1,-1);
/* fewest moves is worth most by far, and unusual words add to it. The server does the same sum (flip.km in setup.sql). */
const km=(par,r,h=0)=>clamp(Math.min(3600,Math.round(3000*par**3/(r.length-1)**3))+mid(r).reduce((s,w)=>s+VAL[kind(w)],0)-250*h,100,9000);
const PAIRS=DIGS.map(d=>d.split(',').map(p=>p.split(' '))),pairsOn=d=>PAIRS[((d-DAY0)%60+60)%60];
const digs=()=>store.get('digs',{}),got=d=>digs()[d]||[],sum=a=>Math.min(FAR,a.reduce((s,x)=>s+x.k,0));
const LAYERS=[[0,'The crust'],[35,'The upper mantle'],[660,'The lower mantle'],[2891,'The outer core'],[5150,'The inner core'],[7592,'The outer core, far side'],[9851,'The lower mantle, far side'],[12082,'The upper mantle, far side'],[12707,'The far crust']];
const layer=y=>y>=FAR-1?'The other side':LAYERS.findLast(l=>y>=l[0])[1];

/* ---------- finds ---------- */
const GEM=['M12 3l7 5v8l-7 5-7-5V8z','M4 13l5-8 8 1 3 8-6 5-8-1z','M12 4a8 8 0 018 8c0 5-4 8-8 8a6 6 0 01-6-6 4.500 4.500 0 014.500-4.500 3 3 0 013 3 1.500 1.500 0 01-1.500 1.500','M12 3l8 7-8 11L4 10z'];
const HUE=['#b98a63','#9fb0b8','#f0d9a8',''];
const gemHue=w=>`hsl(${hash(w)%360} 85% 72%)`;
const glyph=(t,w='')=>{t=t===4?1:t;const c=t===3?gemHue(w):HUE[t];return`<svg class="gl" viewBox="0 0 24 24" aria-hidden="true"><path d="${GEM[t]}" ${t===2?`fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"`:`fill="${c}"`}/>${t===3?'<path d="M4 10h16M12 3l-3.500 7L12 21l3.500-11z" fill="none" stroke="#0006" stroke-width="1.300"/>':''}</svg>`};
function found(w){const t=kind(w);if(t<2||t===4)return false;const f=store.get('finds',[]);if(f.includes(w))return false;store.set('finds',[...f,w]);return true}
const totals=()=>{totals.v??=[0,0,0,0].map((_,t)=>[...TIER.values()].filter(x=>x===t).length);return totals.v};
function finds(){token++;view='sheet';G=null;closeSheet();const f=store.get('finds',[]).slice().reverse(),g=f.filter(w=>kind(w)===3),o=f.filter(w=>kind(w)===2),T=totals();
 const block=(t,l,n)=>`<h3>${t} <small>${num(l.length)} of ${num(n)}</small></h3>${l.length?`<ul class="finds">${l.slice(0,240).map(w=>`<li>${glyph(kind(w),w)}<b>${w}</b><span>${esc(meaning(w))}</span></li>`).join('')}</ul>`:`<p class="wait">None yet.</p>`}`;
 app.innerHTML=`<div class="digv solid"><header class="bar">${back()}<span class="grow">Your finds</span>${snd()}</header><main class="scroll"><div class="col"><p class="lead">Play a rare word anywhere in the game and it’s yours to keep.</p>${block('Gems',g,T[3])}${block('Fossils',o,T[2])}</div></main></div>`}

/* ---------- playing ---------- */
const left=()=>{const n=new Date,m=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1)-n;return`${Math.floor(m/36e5)}h ${Math.floor(m/6e4)%60}m`};
function dig(day=today()){const D=got(day);if(D.length>=3){digEnd(day);return}
 const s=D.length,[a,b]=pairsOn(day)[s],c=store.get('cur');start(a,b,'dig',{day,slot:s});
 if(c&&c.day===day&&c.slot===s&&c.a[0]===a&&c.b[0]===b){G.path={a:c.a,b:c.b};G.side=c.side;G.hints=c.h;G.before=c.t;show(word());tint(1);refresh();if(c.a.length+c.b.length>2)say('Picking up where you left off.')}
 if(s===0&&!store.get('dug')&&moves()===0)say(`Turn ${up(a)} into ${up(b)}. Fewer moves dig deeper, and so do unusual words.`)}
const keepCur=()=>{if(G?.mode==='dig'&&!G.busy)store.set('cur',{day:G.extra.day,slot:G.extra.slot,a:G.path.a,b:G.path.b,side:G.side,h:G.hints,t:secs()})};
const secs=()=>Math.round((G.before||0)+(G.t0?(performance.now()-G.t0)/1000:0));
/* a word's worth floats up from the tile that changed */
function strike(v,x,y,fresh){const t=kind(v),d=G.mode==='dig';if(!d&&!fresh)return;const e=document.createElement('div');e.className='strike t'+t;e.innerHTML=`${glyph(t,v)}${d?`+${VAL[t]} km`:KIND[t]}`;e.style.left=clamp(x,70,innerWidth-70)+'px';e.style.top=y+'px';app.append(e);setTimeout(()=>e.remove(),1300);
 if(t===3){[12,14,17,19].forEach((n,i)=>note(n,{at:.05+i*.06,len:.9,vol:.22}));burst(x,y,26,.7);$$('.stage .word:not(.goal) .tile').forEach((q,i)=>{q.style.setProperty('--gh',gemHue(v));q.classList.remove('gem');void q.offsetWidth;q.style.setProperty('--gd',i*70+'ms');q.classList.add('gem')})}else if(t===2)note(12,{at:.06,len:.6,vol:.25})}
function digWon(g){const{day,slot}=g.extra,D=got(day);store.set('cur',null);store.set('dug',1);let from=sum(D);
 if(D.length===slot){const x={r:g.path.a,h:g.hints,t:Math.max(1,secs()),k:km(g.S.par,g.path.a,g.hints),p:g.S.par};store.set('digs',{...digs(),[day]:[...D,x]});
  if(day===today()){if(slot===2)streakUp();queue(day,slot,x)}}
 digFall(day,slot,from)}
/* one missed day a week is forgiven */
function streakUp(){const D=store.get('daily',{}),t=today();if(D.day===t)return;const gap=t-(D.day||0),rest=gap===2&&(D.rest||0)<t-6;store.set('daily',{day:t,streak:gap===1||rest?(D.streak||0)+1:1,rest:rest?t:D.rest||0})}
const streakNow=()=>{const D=store.get('daily',{}),g=today()-(D.day||0);return g<=1||g===2&&(D.rest||0)<today()-6?D.streak||0:0};

/* ---------- the Earth ---------- */
const E={y:0,z:1,rot:0,cx:0,cy:0,words:[],pals:[],run:0,whole:0,shake:0};
const RINGS=[[MID,'#3f8f5a'],[MID-35,'#6b2233'],[5711,'#a8322c'],[3480,'#ee6a24'],[1221,'#ffc531'],[420,'#fff1bd']];
const BITS=Array.from({length:420},(_,i)=>{const h=hash('bit'+i),q=hash('b2'+i);return{x:(h%2000-1000)*1.1,y:q%FAR,s:16+h%60,r:(h>>>9)%2?.5:.12,d:(q>>>7)%2}}).filter(b=>Math.abs(b.x)>150);
const STARS=Array.from({length:90},(_,i)=>[hash('sx'+i)%1000/1000,hash('sy'+i)%1000/1000,1+hash('ss'+i)%3]);
function earth(){const c=$('#hole');if(!c)return;const x=c.getContext('2d'),d=Math.min(devicePixelRatio||1,2),W=innerWidth,H=innerHeight;if(c.width!==Math.round(W*d)||c.height!==Math.round(H*d)){c.width=Math.round(W*d);c.height=Math.round(H*d)}
 x.setTransform(d,0,0,d,0,0);x.fillStyle='#12162e';x.fillRect(0,0,W,H);x.fillStyle='#fff3dc';for(const[a,b,s]of STARS){x.globalAlpha=.18+s*.14;x.fillRect(a*W,b*H,s,s)}x.globalAlpha=1;
 const co=Math.cos(E.rot),si=Math.sin(E.rot),j=E.shake*(Math.random()-.5)*7,P=(px,py)=>{const dy=py-E.y;return[E.cx+(px*co-dy*si)*E.z+j,E.cy+(px*si+dy*co)*E.z]};
 const[ox,oy]=P(0,MID);for(const[r,f]of RINGS){x.fillStyle=f;x.beginPath();x.arc(ox,oy,Math.max(.5,(r===MID-35?r-75*E.whole:r)*E.z),0,7);x.fill()}
 const near_=1-E.whole;
 if(near_>.02){for(const b of BITS){const[u,v]=P(b.x,b.y);if(u<-60||v<-60||u>W+60||v>H+60)continue;x.globalAlpha=near_*.16;x.fillStyle=b.d?'#fff':'#000';const s=b.s*E.z*1.4;x.beginPath();x.roundRect(u-s/2,v-s/2,s,s,s*b.r);x.fill()}x.globalAlpha=1}
 // the tunnel, from the top to the tip
 const w=Math.max(5,150*E.z),[ax,ay]=P(0,-60),[bx,by]=P(0,E.y);x.lineCap='round';x.lineWidth=w;x.strokeStyle='#12162e';x.beginPath();x.moveTo(ax,ay);x.lineTo(bx,by);x.stroke();
 if(E.whole>.02&&E.y<FAR-1){const[ex,ey]=P(0,FAR);x.globalAlpha=E.whole*.4;x.lineWidth=2;x.setLineDash([2,7]);x.strokeStyle='#12162e';x.beginPath();x.moveTo(bx,by);x.lineTo(ex,ey);x.stroke();x.setLineDash([]);x.globalAlpha=1}
 x.textBaseline='middle';
 // the words that dug it
 const fs=clamp(W*.055,19,34);for(const q of E.words){const on=clamp((E.y-q.y)/260+.5,0,1),a=near_*(.5+.5*on);if(near_<.02)continue;const[u,v]=P(0,q.y);if(v<-90||v>H+90)continue;const s=.82+.18*on;x.globalAlpha=a;
  x.font=`800 ${fs*s}px Flex,sans-serif`;const t=up(q.w),tw=x.measureText(t).width+fs*1.1,h=fs*1.75,left_=q.i%2,X=left_?u-w/2-18-tw:u+w/2+18;x.fillStyle=q.t===3?gemHue(q.w):q.t===2?'#f0d9a8':'#12162e';x.beginPath();x.roundRect(X,v-h/2,tw,h,q.t===3?h/2:8);x.fill();x.fillStyle=q.t===2||q.t===3?'#12162e':'#fff3dc';x.textAlign='center';x.fillText(t,X+tw/2,v+1);
  x.font=`700 ${fs*.62}px Flex,sans-serif`;x.fillStyle='#fff3dc';x.fillText(`+${VAL[q.t]}`,X+tw/2,v+h*.88)}
 x.globalAlpha=1;
 // whole planet: where you started, where it comes out, and where everyone else got to
 if(E.whole>.4){x.globalAlpha=(E.whole-.4)/.6;x.fillStyle='#fff3dc';x.textAlign='center';x.font='700 13px Flex,sans-serif';const[tx,ty]=P(0,0),[qx,qy]=P(0,FAR);x.fillText('Ireland',tx,ty-15);x.fillText('South of New Zealand',qx,qy+17);
  /* names sit beside their depth, nudged apart so they never overlap or run past the planet */
  const ys=E.pals.map(p=>P(0,p.k)[1]);for(let i=1;i<ys.length;i++)ys[i]=Math.max(ys[i],ys[i-1]+20);for(let i=ys.length-1,lim=qy-14;i>=0;i--){ys[i]=Math.min(ys[i],lim);lim=ys[i]-20}
  for(const[i,p]of E.pals.entries()){const[u,v0]=P(0,p.k),v=ys[i];x.fillStyle='#fff3dc';x.beginPath();x.arc(u,v0,2.5,0,7);x.fill();x.lineWidth=1.5;x.strokeStyle='#12162e';x.beginPath();x.moveTo(u+3,v0);x.lineTo(u+24,v);x.stroke();x.textAlign='left';x.font='700 13px Flex,sans-serif';const m=x.measureText(p.name).width;x.fillStyle='#12162e';x.beginPath();x.roundRect(u+23,v-9,m+14,18,9);x.fill();x.fillStyle='#fff3dc';x.fillText(p.name,u+30,v+1)}x.globalAlpha=1}
 // the tip
 const pr=Math.max(7,w*.34),pu=1+.14*Math.sin(performance.now()/260);x.fillStyle='#fff3dc';x.beginPath();x.arc(bx,by,pr*pu,0,7);x.fill();x.globalAlpha=.25;x.beginPath();x.arc(bx,by,pr*pu*1.7,0,7);x.fill();x.globalAlpha=1;
 const n=$('#depth');if(n&&!E.hold){n.textContent=num(Math.min(FAR,E.y));$('#lay').textContent=layer(E.y)}}
function spin(){const r=++E.run,f=()=>{if(r!==E.run||!$('#hole')){asleep=false;return}earth();requestAnimationFrame(f)};asleep=true;f()}
const tween=(ms,f,ez=t=>t<.5?4*t**3:1-(2-2*t)**3/2)=>new Promise(res=>{const t0=performance.now(),me=token,st=()=>{if(me!==token){res(false);return}const t=clamp((performance.now()-t0)/(calmMotion?1:ms),0,1);f(ez(t));t<1?requestAnimationFrame(st):res(true)};st()});
const wideE=()=>innerWidth>=900;
const nearCam=()=>{E.cx=innerWidth/2;E.cy=innerHeight*.52;E.z=innerHeight/1500;E.whole=0};
const wholeCam=()=>wideE()?{cx:innerWidth*.27,cy:innerHeight*.52,z:Math.min(innerWidth*.42,innerHeight*.74)/FAR}:{cx:innerWidth/2,cy:68+Math.min(innerWidth*.8,innerHeight*.36)/2+26,z:Math.min(innerWidth*.8,innerHeight*.36)/FAR};
const turn=y=>{const t=clamp((y-MID+300)/600,0,1);return Math.PI*t*t*(3-2*t)};
const digShell=(title,body='')=>`<div class="digv"><canvas id="hole" aria-hidden="true"></canvas><header class="bar">${back()}<span class="grow">${title}</span>${snd()}</header>${body}</div>`;
const title=d=>d===today()?'Today’s dig':`Dig ${d-DAY0+1}`;

async function digFall(day,slot,from){const me=++token;view='dig';G=null;closeSheet();const D=got(day),x=D[slot],to=sum(D.slice(0,slot+1)),ws=mid(x.r);
 app.innerHTML=digShell(`${title(day)}, ${slot+1} of 3`,`<div class="count" role="status"><b><span id="depth">${num(from)}</span> km</b><small id="lay">${layer(from)}</small></div><div class="after" hidden></div>`);
 nearCam();E.y=from;E.rot=turn(from);E.pals=[];E.hold=false;E.words=ws.map((w,i)=>({w,i,t:kind(w)%4||(kind(w)===4?1:0),y:from+(to-from)*(i+1)/(ws.length+1)}));spin();
 rumble(clamp(ws.length*620,2600,6200)/1000,from);await sleep(350);if(me!==token)return;
 let k=0,mid_=from>MID;const ok=await tween(clamp(ws.length*620,2600,6200),t=>{E.y=from+(to-from)*t;E.rot=turn(E.y);E.shake=calmMotion?0:Math.sin(Math.PI*t);while(k<E.words.length&&E.y>=E.words[k].y){const q=E.words[k++];note(3+k*2,{len:.6,vol:.4});if(q.t===3)[12,15,19].forEach((n,i)=>note(n,{at:i*.05,len:.8,vol:.2}));buzz(q.t>1?[10,30,18]:8)}
  if(!mid_&&E.y>MID){mid_=true;whoosh(true);buzz([20,40,60]);toast('That’s the centre. Down is up now.',2200)}});
 if(!ok)return;E.shake=0;thud();buzz(30);const out=to>=FAR-1;if(out){[5,7,9,10,12,14,17].forEach((n,i)=>note(n,{at:i*.09,len:1.3}));burst(innerWidth/2,innerHeight*.5,160,1.3)}
 await sleep(out?900:450);if(me!==token)return;
 if(slot===2){digEnd(day,true);return}
 const[a,b]=pairsOn(day)[slot+1],m=x.r.length-1;const p=$('.after');p.hidden=false;p.innerHTML=`<p>${m<x.p?`Under the minimum of ${x.p}. That’s rare.`:m===x.p?'Fewest moves.':`${plural(m,'move')}. It can be done in ${x.p}.`} That dug ${num(x.k)} km.</p><button class="btn pri" data-a="dignext" data-d="${day}">Keep digging: ${up(a)} to ${up(b)}</button>`;$('.pri',p).focus({preventScroll:true,focusVisible:false})}

/* the deepest route there was: most valuable words without going over the minimum */
function deepest(a,b){const S=solve(a,b),to=flood(b,w=>loud(w));let best=null;const N=S.par;let F=new Map([[a,[0,[a]]]]);
 for(let i=1;i<=N;i++){const X=new Map;for(const[w,[v,p]]of F)for(const q of near(w,loud)){const l=to.get(q);if(l===undefined||l>N-i||p.includes(q)||q===b&&i<N&&0)continue;const s=v+(q===b?0:VAL[kind(q)]),o=X.get(q);if(q===b){const r=[...p,q],k=km(S.par,r);if(!best||k>best.k)best={k,r}}else if(!o||s>o[0])X.set(q,[s,[...p,q]])}F=X}return best}
const wordChips=(x,u)=>mid(x.r).map(w=>`<span class="wc">${glyph(kind(w),w)}${w}${u?.w?.[w]&&u.n>4?`<small>${Math.max(1,Math.round(u.w[w]/u.n*100))}%</small>`:''}</span>`).join('');
async function digEnd(day,arriving=false){if(!arriving)token++;const me=token;view='dig';G=null;closeSheet();const D=got(day),T=sum(D),out=T>=FAR-1,live=day===today(),P=pairsOn(day),st=streakNow();
 const best=Math.max(0,...Object.entries(digs()).filter(([d,x])=>+d!==day&&x.length===3).map(([,x])=>sum(x)));
 const line=out?'You came out the other side, in the sea south of New Zealand. Hardly anyone will.':T>MID?`Past the centre and climbing. ${num(FAR-T)} km short of the other side.`:`${num(MID-T)} km short of the centre, where down becomes up.`;
 const body=`<main class="res"><div class="col"><h2>${num(T)} km</h2><p class="lead">${layer(T)}. ${line}${best&&T>best?' Your deepest yet.':''}</p>
 <div class="menu"><button class="btn pri" data-a="digshare" data-d="${day}">Share it</button>${online()?`<button class="btn" data-a="board">${acct()?'Leaderboard':'Join the leaderboard'}</button>`:''}<button class="btn" data-a="finds">Your finds</button></div>
 <div id="rk"></div>
 ${D.map((x,i)=>`<section class="rt"><h3>${up(P[i][0])} to ${up(P[i][1])}<em>${num(x.k)} km</em></h3><p>${plural(x.r.length-1,'move')}, minimum ${x.p}${x.h?`. ${plural(x.h,'hint')}, ${num(250*x.h)} km lost`:''}</p><div class="wcs" id="wc${i}">${wordChips(x)}</div><button class="txt" data-a="deep" data-n="${i}" data-d="${day}">What was the deepest route?</button></section>`).join('')}
 <p class="fine">${live?`${st>1?`${st} days in a row. `:''}Next dig in ${left()}.`:'Past digs are just for fun and don’t count on the leaderboard.'} <button class="txt" data-a="past">Past digs</button></p></div></main>`;
 if(arriving){const d=$('.digv');d.classList.add('end');$('.grow',d).textContent=title(day);$('.count',d)?.remove();$('.after',d)?.remove();d.insertAdjacentHTML('beforeend',body)}else{app.innerHTML=digShell(title(day),body);$('.digv').classList.add('end')}
 E.pals=[];E.hold=true;const c=wholeCam();
 if(arriving){const s={cx:E.cx,cy:E.cy,z:E.z,rot:E.rot};whoosh(false);tween(1900,t=>{E.z=s.z*(c.z/s.z)**t;E.cx=s.cx+(c.cx-s.cx)*t;E.cy=s.cy+(c.cy-s.cy)*t;E.rot=s.rot*(1-t);E.whole=t;/* swing from the tip to the planet's centre */E.cy+=(E.y-MID)*c.z*t})}
 else{E.words=[];E.shake=0;E.y=T;Object.assign(E,c,{rot:0,whole:1});E.cy+=(T-MID)*c.z;spin()}
 if(!online()||!acct()||!live)return;
 try{await flush();const[b,u]=await Promise.all([rpc('board',{p_day:day,p_span:'day',p_league:span.lg}),rpc('used',{p_day:day})]);if(me!==token)return;
  const lg=store.get('leagues',[]).find(l=>l.code===span.lg);E.pals=b.rows.filter(r=>!r.me).slice(0,5).sort((p,q)=>p.k-q.k);
  if(b.me)$('#rk').innerHTML=`<p class="lead"><b>${nth(b.me.n)} of ${num(b.total)}</b> ${lg?`in ${esc(lg.name)}`:'today'}</p>${rowsHTML({rows:b.rows.filter((r,i)=>i<4||r.me||i===4&&b.me.n<6),total:0},FAR,true)}`;
  D.forEach((x,i)=>$('#wc'+i).innerHTML=wordChips(x,u[i]))}catch(e){if(me===token)$('#rk').innerHTML=`<p class="wait">${esc(e.message)}</p>`}}
addEventListener('resize',()=>{if(!$('#hole'))return;if($('.digv.end')){Object.assign(E,wholeCam());E.cy+=(E.y-MID)*E.z}else nearCam()});
const nth=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
function past(){token++;view='sheet';G=null;closeSheet();const t=today(),A=[];for(let d=t-1;d>=Math.max(DAY0,t-30);d--)A.push(d);
 app.innerHTML=`<div class="digv solid"><header class="bar">${back()}<span class="grow">Past digs</span>${snd()}</header><main class="scroll"><div class="col">${A.length?`<ol class="rows">${A.map(d=>{const D=got(d);return`<li style="--p:${D.length?clamp(sum(D)/FAR,.02,1):0}"><b>${d-DAY0+1}</b><span>${pairsOn(d).map(([a,b])=>`${up(a)} ${up(b)}`).join(', ')}</span><button class="btn" data-a="digday" data-d="${d}">${D.length===3?num(sum(D))+' km':D.length?'Carry on':'Dig'}</button></li>`}).join('')}</ol>`:'<p class="wait">Dig 1 is today. Come back tomorrow and it’ll be here.</p>'}</div></main></div>`}
function digShare(day){const D=got(day),T=sum(D),S=['🟫','⬜','🟨','💎','⬜'];
 send(`Flipside dig ${day-DAY0+1}: ${num(T)} km down\n${D.map(x=>mid(x.r).map(w=>S[kind(w)]).join('')+(x.r.length-1<=x.p?' ✅':'')+(x.h?' 💡':'')).join('\n')}\n${T>=FAR-1?'Out the other side.':T>MID?'Past the centre of the Earth.':layer(T)+'.'} How far can you dig?`,SITE+'#dig')}
const DIGACT={dig:()=>dig(),dignext:e=>dig(+e.dataset.d),digday:e=>dig(+e.dataset.d),digshare:e=>digShare(+e.dataset.d),finds,past,
 deep:e=>{const[a,b]=pairsOn(+e.dataset.d)[+e.dataset.n],r=deepest(a,b),mine=got(+e.dataset.d)[+e.dataset.n];e.outerHTML=mine.k>=r.k?'<p>Yours. Nothing at the minimum digs deeper.</p>':`<p>${r.r.map(up).join(', ')}. That digs ${num(r.k)} km.</p>`}};
