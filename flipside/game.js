const SITE='https://seancahill.xyz/flipside/';
const IC={flip:'<path d="M8 20V5M3.5 9.5L8 5l4.5 4.5M16 4v15M11.5 14.5L16 19l4.5-4.5"/>',back:'<path d="M15 5l-7 7 7 7"/>',on:'<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path d="M16 9a4.5 4.5 0 010 6M18.6 6.4a8 8 0 010 11.2"/>',off:'<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>',tick:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',grid:'<path d="M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z"/>'};
const svg=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const snd=()=>`<button class="ib" data-a="mute" aria-label="${mute?'Turn sound on':'Turn sound off'}">${svg(mute?'off':'on')}</button>`;
const back=()=>`<button class="ib" data-a="home" aria-label="Back to start">${svg('back')}</button>`;
const LEVELS=CHAPTERS.flatMap(([c,s])=>s.split(',').map(p=>p.split(' ')));
const best=()=>store.get('best',{}), key=(a,b)=>a+'-'+b, up=s=>s.toUpperCase();
const rnd=a=>a[Math.random()*a.length|0];
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
let G=null,view='home',token=0,duel=null,rush=null;

/* ---------- drawing the word ---------- */
const tilesHTML=(w,tag='button')=>[...w].map((c,i)=>`<${tag} class="tile" data-i="${i}" ${tag==='button'?`aria-label="Letter ${i+1}: ${up(c)}"`:''}><span class="win"><span class="l">${c}</span></span></${tag}>`).join('');
function fit(){const w=$('.word');if(!w)return;const n=w.children.length,hero=view==='home';
 let mt=.88,mh=1.06;const pair=G&&!hero?[G.a,G.b]:DEMOS.flat();for(const p of pair){const o=world(p,pair.find(q=>q!==p)).o;mt=Math.max(mt,o.tw);mh=Math.max(mh,o.th)}
 const vw=(Math.min(innerWidth,1200)-34)/(n*(mt+.07)),vh=hero?innerHeight*.3:(innerHeight-(innerHeight<=640?392:506))/(mh+.52);
 root.style.setProperty('--s',clamp(Math.min(vw,vh,hero?200:210),44,210)+'px')}
function setLetter(tile,c,dir=1){const win=$('.win',tile),old=$$('.l',win).at(-1);if(old.textContent===c)return;const n=document.createElement('span');n.className='l';n.textContent=c;
 win.replaceChildren(old,n);if(tile.tagName==='BUTTON')tile.setAttribute('aria-label',`Letter ${+tile.dataset.i+1}: ${up(c)}`);
 const o={duration:calmMotion?1:300,easing:'cubic-bezier(.3,1.35,.5,1)',fill:'forwards'};
 old.animate([{translate:'0 0'},{translate:`0 ${-110*dir}%`}],o).onfinish=()=>old.remove();n.animate([{translate:`0 ${110*dir}%`},{translate:'0 0'}],o)}
function show(w,box=$('.word')){$$('.tile',box).forEach((t,i)=>setLetter(t,w[i]))}

/* ---------- home ---------- */
const nextLevel=()=>{const b=best();const i=LEVELS.findIndex(([x,y])=>!b[key(x,y)]);return i<0?0:i};
const today=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
const cleanURL=()=>{try{history.replaceState(null,'',location.pathname+location.search)}catch{}};
async function home(){const me=++token;view='home';G=null;duel=null;rush=null;closeSheet();if(location.hash)cleanURL();
 const solved=LEVELS.filter(([a,b])=>best()[key(a,b)]).length,ds=streakNow(),D=got(today()),rb=store.get('rush',0),gems=store.get('finds',[]).filter(w=>kind(w)===3).length;
 let d=0;go(...DEMOS[0],0);
 const facts=[D.length===3&&`Next dig in ${left()}`,ds>1&&`${ds} days in a row`,gems&&plural(gems,'gem')+' found',solved&&`${solved} of ${LEVELS.length} puzzles`,rb&&`Rush best ${rb}`].filter(Boolean).slice(0,3);
 const cta=D.length===3?`Today’s dig: ${num(sum(D))} km`:D.length?`Keep digging, ${D.length} of 3 done`:'Start today’s dig';
 app.innerHTML=`<header class="bar"><span class="logo">Fl<i>i</i>pside</span><span class="grow"></span>${snd()}${online()&&acct()?`<button class="ib" data-a="account" aria-label="Your account">${badge(acct().name)}</button>`:''}</header>
 <main class="home"><div class="s"><div class="word hero" aria-hidden="true">${tilesHTML(DEMOS[0][0],'span')}</div></div>
 <h1>Turn a word into its opposite, one letter at a time</h1>
 <nav class="menu"><button class="btn pri" data-a="dig">${cta}</button>${online()?'<button class="btn" data-a="board">Leaderboard</button>':''}<button class="btn" data-a="levels">Puzzles</button><button class="btn" data-a="rushset">Rush</button><button class="btn" data-a="duelset">Two players</button><button class="btn" data-a="finds">Your finds</button></nav>
 <p class="stat">${facts.length?facts.join(' · '):'Three puzzles a day. The better your route, the deeper you dig.'}<small>Idea by John. Made by Seán.</small></p></main>`;
 fit();
 while(me===token){const[a,b]=DEMOS[d%DEMOS.length],S=solve(a,b);let w=a;show(a);go(a,b,0);await sleep(1900);
  while(w!==b&&me===token){w=S.step(w);show(w);go(a,b,1-S.left(w)/S.par);if(w===b)ripple(.5,.36);await sleep(w===b?2600:950)}
  d++}}

/* ---------- a puzzle ----------
   You can work from either end. path.a grows from the first word, path.b from the last,
   and the puzzle is solved when the two meet. */
const DOT='<span class="dot"></span>';
const goalHTML=w=>[...w].map(c=>`<span class="g"><b>${c}</b></span>`).join('');
function start(a,b,mode='solo',extra={}){const S=solve(a,b);if(!S){home();return}token++;view='play';closeSheet();
 G={a,b,S,mode,path:{a:[a],b:[b]},side:'a',sel:0,undo:0,hints:0,miss:0,nudge:null,t0:0,busy:false,extra};
 go(a,b,0);
 const title={solo:extra.n!=null?`Puzzle ${extra.n+1}`:'',dig:`${extra.slot+1} of 3 · ${num(sum(got(extra.day)))} km`,own:'Your puzzle',challenge:extra.beat?`Beat ${plural(extra.beat,'move')}`:'Challenge',rush:'<span id="rt"></span>',duel:duel?`${esc(duel.names[duel.turn])}, round ${duel.round+1} of 3`:''}[mode];
 const third={duel:['giveup','Give up'],rush:['skip','Skip']}[mode]||['hint','Hint'];
 app.innerHTML=`<header class="bar">${back()}<span class="grow">${title}</span>${snd()}</header>${mode==='rush'?'<div class="timer"><i></i></div>':''}
 <div class="trail" aria-label="Your route"></div>
 <main class="stage"><div class="word" role="group" aria-label="Current word">${tilesHTML(a)}</div>
 <div class="word goal" role="img" aria-label="Goal word: ${up(b)}">${goalHTML(b)}</div>
 <button class="btn flip" data-a="flip">${svg('flip')}Flip</button></main>
 <div class="say" aria-live="polite"><p></p><small></small></div>
 <div class="keys">${['qwertyuiop','asdfghjkl','zxcvbnm'].map((r,i)=>`<div class="kr">${i===2?'<button class="k act" data-a="undo">Undo</button>':''}${[...r].map(c=>`<button class="k" data-k="${c}">${c}</button>`).join('')}${i===2?`<button class="k act" data-a="${third[0]}">${third[1]}</button>`:''}</div>`).join('')}</div>`;
 bindTiles();fit();refresh();
 const seen=store.get('seen',0);
 say(!seen?`Tap a letter, then type a new one. Turn ${up(a)} into ${up(b)}.`:!store.get('flipped')&&S.par>3?`Stuck? Flip lets you work backwards from ${up(b)} and meet in the middle.`:`Reach ${up(b)}. The minimum is ${plural(S.par,'move')}.`)}
const say=(s,def='')=>{const e=$('.say');if(e){e.firstChild.textContent=s;e.lastChild.textContent=def}};
const other=()=>G.side==='a'?'b':'a', mine=()=>G.path[G.side], theirs=()=>G.path[other()];
const word=()=>mine().at(-1), target=()=>theirs().at(-1), moves=()=>G.path.a.length+G.path.b.length-2;
/* where a word sits between the two worlds: 0 at the first word, 1 at the last */
const place=w=>clamp(G.side==='a'?1-G.S.left(w,G.b)/G.S.par:G.S.left(w,G.a)/G.S.par,0,1);
const tint=(now)=>go(G.a,G.b,place(word()),now);
function refresh(){const w=word(),goal=target(),done=w===goal;$$('.stage .tile').forEach((e,i)=>e.classList.toggle('sel',i===G.sel&&!G.busy));
 const gs=$('.goal');if($$('b',gs).map(e=>e.textContent).join('')!==goal){gs.innerHTML=goalHTML(goal);gs.setAttribute('aria-label',`Goal word: ${up(goal)}`)}
 $$('b',gs).forEach((e,i)=>e.classList.toggle('hit',w[i]===goal[i]));
 $$('.k.lit').forEach(e=>e.classList.remove('lit'));
 const dots=Math.max(0,G.S.par-moves()-1),chip=(p,i,s,L)=>{const end=i===L.length-1,on=s===G.side;return`<button class="chip ${end?(on?'now':'end'):''}" data-a="rewind" data-s="${s}" data-n="${i}" aria-label="${end?(on?`Current word, ${up(p)}`:`Flip and work from ${up(p)}`):`Go back to ${up(p)}`}">${kind(p)>1&&kind(p)<4&&p!==G.a&&p!==G.b?glyph(kind(p),p):''}${p}</button>`};
 const A=G.path.a.map((p,i,L)=>chip(p,i,'a',L)),B=G.path.b.map((p,i,L)=>chip(p,i,'b',L)).reverse();
 const tr=$('.trail');tr.innerHTML=A.join('')+(done?'':(dots>8?`${DOT.repeat(3)}<b class="more">${dots-6} more</b>${DOT.repeat(3)}`:DOT.repeat(dots))+B.join(''));
 const n=$('.now',tr);if(n)tr.scrollTo({left:n.offsetLeft-tr.clientWidth/2+n.offsetWidth/2,behavior:'smooth'});keepCur()}
function select(i){if(!G||G.busy)return;const n=(i+G.a.length)%G.a.length;if(n===G.sel)return;G.sel=n;$$('.stage .tile').forEach((e,j)=>e.classList.toggle('sel',j===n));$$('.k.lit').forEach(e=>e.classList.remove('lit'));tick()}
function put(c,dir=1){if(!G||G.busy)return;const w=word(),i=G.sel;if(w[i]===c)return;
 const v=w.slice(0,i)+c+w.slice(i+1);
 if(!ALL.has(v)){thud();buzz([18,40,18]);G.miss++;const b=$('.stage .word');b.classList.remove('no');void b.offsetWidth;b.classList.add('no');show(w);say(`${up(v)} isn’t in the dictionary.${G.miss>2&&!['duel','rush'].includes(G.mode)?' Hint can show you which letters work.':' Try another letter.'}`);return}
 G.miss=0;if(!G.t0)G.t0=performance.now();
 const k=mine().indexOf(v);if(k>=0){rewind(k);return}
 const was=G.S.left(w,target()),met=theirs().indexOf(v);if(met>=0)theirs().length=met+1;
 mine().push(v);G.nudge=null;setLetter($$('.stage .tile')[i],c,dir);land(was,v,i)}
function land(was,v,i){const l=G.S.left(v,target()),p=place(v);tint();buzz(9);note(Math.round(p*10)+(l>was?-1:0),{len:.7});
 const t=$$('.stage .tile')[i].getBoundingClientRect(),x=t.x+t.width/2,y=t.y+t.height/2;burst(x,y,9,.45);ripple(x/innerWidth,y/innerHeight);
 if(v===target()){win();return}
 const fresh=found(v),t_=kind(v);strike(v,x,y-t.height*.6,fresh);
 refresh();
 const m=moves(),seen=store.get('seen',0),g=meaning(v),def=g?`${up(v)}: ${g}`:'';
 if(!seen&&m===1)say('Good. Every step has to be a real word.',def);
 else if(!seen&&m===2)say('Watch the colour. It turns as you get closer.',def);
 else if(l>=was)say(l>was?'That drifted further away.':'No closer yet.',def);
 else if(t_===3)say(`${up(v)} is a gem.${fresh?' It’s in your finds now.':''}`,def);
 else if(t_===2)say(`${up(v)} is a fossil.${fresh?' It’s in your finds now.':''}`,def);
 else say(l===1?'One move left.':`Closer. ${plural(m,'move')} made, the minimum is ${G.S.par}.`,def)}
/* turn the board over and carry on from the other end */
function flip(){if(!G||G.busy)return;G.side=other();G.nudge=null;store.set('flipped',1);const w=word(),fwd=G.side==='b';whoosh(fwd);buzz(14);
 const ts=$$('.stage .tile');if(calmMotion)show(w);else ts.forEach((t,i)=>{const id=G,o={duration:150,delay:i*38,easing:'ease-in',fill:'both'},z=fwd?1:-1;
  t.animate([{transform:'rotateX(0)'},{transform:`rotateX(${90*z}deg)`}],o).onfinish=e=>{if(G!==id)return;const c=word()[i];$('.win',t).innerHTML=`<span class="l">${c}</span>`;t.setAttribute('aria-label',`Letter ${i+1}: ${up(c)}`);t.animate([{transform:`rotateX(${-90*z}deg)`},{transform:'rotateX(0)'}],{duration:260,easing:'cubic-bezier(.2,1.5,.4,1)'});e.target.cancel()}});
 tint();ripple(.5,.45);refresh();const n=G.S.left(w,target());say(`Working ${fwd?'back':'forward'} from ${up(w)}. ${up(target())} is at least ${plural(n,'move')} away.`)}
function rewind(k){if(!G||G.busy||k>=mine().length-1||k<0)return;mine().length=k+1;G.undo++;G.nudge=null;show(word());tint();note(0,{len:.25,vol:.3});say(`Back to ${up(word())}.`);refresh()}
/* first the tile, then the letters that make a word there, then the move itself */
function hint(){if(!G||G.busy)return;const w=word();
 if(!G.nudge){const v=G.S.step(w,target()),i=[...v].findIndex((c,j)=>c!==w[j]);G.nudge={v,i,n:1};G.hints++;G.sel=i;refresh();const t=$$('.stage .tile')[i];t.classList.remove('nudge');void t.offsetWidth;t.classList.add('nudge');say(`Change this letter. Press Hint again to see which letters work.${G.mode==='dig'?' That cost 250 km.':''}`)}
 else if(G.nudge.n===1){G.nudge.n=2;const i=G.sel=G.nudge.i;refresh();let n=0;for(const c of AZ){const v=w.slice(0,i)+c+w.slice(i+1);if(c!==w[i]&&(v===target()||ALL.has(v)&&loud(v))){$(`[data-k=${c}]`).classList.add('lit');n++}}say(n===1?'Only one letter works here.':`These ${n} letters make a word. One more Hint plays the best one.`)}
 else{G.sel=G.nudge.i;put(G.nudge.v[G.nudge.i])}}

/* drag a letter up or down like a combination lock */
function bindTiles(){$$('.stage .word:not(.goal) .tile').forEach(t=>{let y0,base,k,live=false;const i=+t.dataset.i;
 t.addEventListener('pointerdown',e=>{if(G.busy)return;try{t.setPointerCapture(e.pointerId)}catch{}y0=e.clientY;base=AZ.indexOf(word()[i]);k=0;live=true;select(i)});
 t.addEventListener('pointermove',e=>{if(!live||G.busy)return;const H=t.offsetHeight*.62,dy=e.clientY-y0;if(!t.classList.contains('dial')&&Math.abs(dy)<9)return;t.classList.add('dial');
  const n=Math.round(-dy/H*1.7);if(n!==k){k=n;tick()}
  const f=-dy/H*1.7-n;$('.win',t).innerHTML=[-1,0,1].map(o=>`<span class="l" style="translate:0 ${(o-f)*92}%">${AZ[((base+n+o)%26+26)%26]}</span>`).join('')});
 const end=e=>{if(!live)return;live=false;if(!t.classList.contains('dial'))return;t.classList.remove('dial');const c=AZ[((base+k)%26+26)%26],cur_=word()[i];
  $('.win',t).innerHTML=`<span class="l">${e.type==='pointerup'?c:cur_}</span>`;if(e.type==='pointerup'&&c!==cur_)put(c)};
 t.addEventListener('pointerup',end);t.addEventListener('pointercancel',end);
 t.addEventListener('click',e=>{if(e.detail===0)select(i)})})}

/* ---------- arriving ---------- */
async function win(){const me=token,g=G,meet=g.path.b.length>1;g.busy=true;g.time=performance.now()-g.t0;store.set('seen',1);buzz([14,50,14,50,40]);
 // join the two halves into one route
 const full=g.path.a.concat(g.path.b.slice(0,-1).reverse());g.path={a:full,b:[g.b]};g.side='a';refresh();
 const m=moves();
 if(g.mode==='rush'){rushWon(g);return}
 for(const w of mid(full))found(w);
 say(g.mode==='duel'?'':meet?'They meet. You made it.':'You made it.');
 await sleep(650);if(me!==token)return;
 if(g.mode!=='duel'){ // replay the route as a tune
  const gap=clamp(2600/full.length,130,330);ease=9;for(const w of full){if(me!==token){ease=5;return}const p=place(w);show(w);go(g.a,g.b,p);note(Math.round(p*10),{len:.45});await sleep(gap)}ease=5;
  if(me!==token)return}
 for(const[n,at]of[[5,0],[7,.05],[10,.1],[12,.16]])note(n,{at,len:1.5,vol:.32});
 const r=$('.stage .word').getBoundingClientRect();burst(innerWidth/2,r.y+r.height/2,m<=g.S.par?110:45,1.15);ripple(.5,(r.y+r.height/2)/innerHeight);
 if(!calmMotion)$$('.stage .word:not(.goal) .tile').forEach((t,i)=>t.animate([{translate:'0 0'},{translate:'0 -34%'},{translate:'0 0'}],{duration:480,delay:i*60,easing:'cubic-bezier(.3,1.5,.5,1)'}));
 await sleep(1150);if(me!==token)return;
 if(g.mode==='duel')duelDone(m,g.time);else if(g.mode==='dig')digWon(g);else result()}

function result(){const g=G,m=moves(),{par,rare}=g.S,perfect=m<=par,clean=perfect&&!g.undo&&!g.hints,secret=m<par;
 if(!g.saved){g.saved=true;const b={...best()},k=key(g.a,g.b),o=b[k]||{};b[k]={m:Math.min(m,o.m??99),p:!!(o.p||perfect),c:!!(o.c||clean)};store.set('best',b);store.set('streak',perfect?store.get('streak',0)+1:0)}
 const L=g.S.layers(),W=routes(L),n=g.extra.n,next=n!=null&&n+1<LEVELS.length,mk=(on,t,i)=>`<div class="mk ${on?'on':''}" aria-label="${t}: ${on?'yes':'not yet'}"><i style="animation-delay:${.35+i*.16}s">${svg('tick')}</i>${t}</div>`;
 const head=secret?'Under the minimum!':clean?'Flawless':perfect?'Perfect route':'You got there';
 const beat=g.extra.beat,vs=beat?(m<beat?` They took ${beat}. You win.`:m===beat?' Exactly the same as them.':` They did it in ${beat}.`):'';
 const line=(secret?`${plural(m,'move')}, using a rarer word to beat the everyday minimum of ${par}.`:perfect?`${plural(m,'move')}. It can’t be done in fewer${rare<par?' with everyday words':''}.`:`${plural(m,'move')}. It can be done in ${par}.`)+vs;
 openSheet(`<div class="in"><h2>${head}</h2><p>${line}</p>
 <div class="marks">${mk(1,'Solved',0)}${mk(perfect,'Fewest moves',1)}${mk(clean,'No undo or hint',2)}</div>
 <div class="menu">${perfect?'':`<button class="btn pri" data-a="again">Try for ${par}</button>`}<button class="btn ${perfect?'pri':''}" data-a="${next||n==null?'play':'levels'}" data-n="${next?n+1:nextLevel()}">${next?`Next: ${up(LEVELS[n+1][0])} to ${up(LEVELS[n+1][1])}`:n==null?`Play ${LEVELS[nextLevel()].map(up).join(' to ')}`:'All puzzles'}</button>${perfect?'<button class="btn" data-a="again">Play again</button>':''}<button class="btn" data-a="share">Challenge someone</button><button class="btn" data-a="home">Home</button></div>
 <div id="mp" style="width:100%">${perfect?mapBlock(L,W):`<button class="btn" data-a="map">Show me the shortest routes</button>`}</div>
 ${perfect&&rare<par&&m>rare?`<div id="rr"><button class="btn" data-a="rare">Rarer words do it in ${rare}. Reveal it</button></div>`:''}</div>`)}

/* every shortest route, drawn as one map */
function routes(L){const c=new Map([[L[0][0],1]]);for(let i=1;i<L.length;i++)for(const w of L[i])c.set(w,L[i-1].reduce((s,v)=>s+(diff(v,w)===1?c.get(v):0),0));return c.get(L.at(-1)[0])}
const diff=(a,b)=>[...a].filter((c,i)=>c!==b[i]).length;
function mapBlock(L,n){const own=G.path.a,mine=own.length===L.length&&own.every((w,i)=>L[i].includes(w));
 let hi=own;if(!mine){hi=[L[0][0]];for(let i=1;i<L.length;i++)hi.push(L[i].find(w=>diff(w,hi[i-1])===1))}
 return`<p style="margin:0 auto 10px;font-weight:650">${n===1?'There is only one shortest route.':`There are ${n} shortest routes.`} ${mine?(n===1?'You found it.':'Yours is the bold one.'):n===1?'Here it is.':'Here is one in bold.'}</p>${map(L,hi)}`}
function map(L,hi){for(let k=0;k<4;k++)for(let i=1;i<L.length;i++){const pos=w=>{const x=L[i-1].map((v,j)=>[v,j-(L[i-1].length-1)/2]).filter(([v])=>diff(v,w)===1).map(x=>x[1]);const y=(L[i+1]||[]).map((v,j)=>[v,j-(L[i+1].length-1)/2]).filter(([v])=>diff(v,w)===1).map(x=>x[1]);const a=[...x,...y];return a.reduce((s,q)=>s+q,0)/a.length};L[i]=L[i].map(w=>[w,pos(w)]).sort((a,b)=>a[1]-b[1]).map(x=>x[0])}
 const rows=Math.max(...L.map(x=>x.length)),cw=Math.max(L[0][0].length*11+34,Math.min(130,(Math.min(innerWidth,980)-50)/L.length)),rh=34,W=cw*L.length,H=Math.max(58,rows*rh+12),bw=L[0][0].length*11+18;
 const P=new Map;L.forEach((x,i)=>x.forEach((w,j)=>P.set(w,[cw*(i+.5),H/2+(j-(x.length-1)/2)*rh])));
 let e='',t='';for(let i=1;i<L.length;i++)for(const w of L[i])for(const v of L[i-1])if(diff(v,w)===1){const[a,b]=P.get(v),[c,d]=P.get(w),me=hi[i]===w&&hi[i-1]===v,p=`<path ${me?`class="me" pathLength="1" style="animation-delay:${.6+i*.2}s"`:''} d="M${a} ${b}C${(a+c)/2} ${b} ${(a+c)/2} ${d} ${c} ${d}"/>`;me?t+=p:e+=p}
 const nodes=[...P].map(([w,[x,y]])=>`<g class="${hi.includes(w)?'me':''}"><rect x="${x-bw/2}" y="${y-13}" width="${bw}" height="26" rx="${4+cur[9]*18}"/><text x="${x}" y="${y+.5}">${w}</text></g>`).join('');
 return`<div class="map"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Shortest routes. ${hi.map(up).join(', ')}">${e}${t}${nodes}</svg></div>`}

function openSheet(h){sheet.hidden=true;void sheet.offsetWidth;sheet.innerHTML=h;sheet.hidden=false;sheet.scrollTop=0;app.inert=true;$('.pri',sheet)?.focus({preventScroll:true,focusVisible:false})}
function closeSheet(){sheet.hidden=true;sheet.innerHTML='';app.inert=false}
/* links open straight on a puzzle: #hard-soft, or #hard-soft-5 to say what there is to beat */
const link=(a,b,n)=>`${SITE}#${a}-${b}${n?'-'+n:''}`;
async function send(text,url){
 if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({text,url});return}catch(e){if(e.name==='AbortError')return}}
 const t=text+'\n'+url;let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch{const x=document.createElement('textarea');x.value=t;(sheet.hidden?app:sheet).append(x);x.select();try{ok=document.execCommand('copy')}catch{}x.remove()}
 toast(ok?'Copied, link included. Paste it anywhere.':'Copying is blocked here. Open the game in its own tab.',2600)}
function share(){const m=moves(),{a,b,S}=G;
 return send(`I turned ${up(a)} into ${up(b)} in ${plural(m,'move')}, one letter at a time. ${m<=S.par?'Can you match it?':'Can you beat it?'}`,link(a,b,m))}
function challenge(){const h=location.hash.slice(1).toLowerCase();if(!h)return false;
 if(h==='rush'){rushSetup();return true}if(h==='today'||h==='dig'){dig();return true}
 if(online()){const l=h.match(/^league-([a-z0-9]{7})$/),s=h.match(/^in-([0-9a-f-]{36})\.([0-9a-f]{64})$/);if(l||s)cleanURL();if(l){leagueJoin(l[1].toUpperCase());return true}if(s){home();signin(s[1],s[2]);return true}}
 const q=h.match(/^([a-z]{3,6})-([a-z]{3,6})(?:-(\d{1,2}))?$/),S=q&&solve(q[1],q[2]);if(!S){cleanURL();return false}
 const[,a,b]=q,beat=+q[3]||0;token++;view='challenge';G=null;go(a,b,0);G=null;challenge.cur=[a,b,'challenge',{beat}];
 openSheet(`<div class="in"><p style="font-weight:650">You’ve been challenged</p><h2 class="${a.length>4?'m':''}">${up(a)} to ${up(b)}</h2><p>Change one letter at a time. Every step has to be a real word.${beat?` They did it in ${plural(beat,'move')}. ${beat>S.par?'It can be done in fewer.':'Nobody can do it in fewer, but you can match it.'}`:` It can be done in ${S.par}.`}</p><div class="menu"><button class="btn pri" data-a="accept">Take it on</button><button class="btn" data-a="home">Home</button></div></div>`);return true}

/* ---------- puzzle list ---------- */
function levels(){token++;view='levels';G=null;duel=null;rush=null;closeSheet();const b=best();let n=0;
 const inkOn=w=>{const c=world(w).c,bg=rgb(c[0]);return css(readable(rgb(c[2]),bg,bg))};
 const face=(w,c)=>{const o=world(w).o,bg=css(rgb(world(w).c[0])),i=inkOn(w);return`<span class="${c}" style="background:${bg};color:${i};font-variation-settings:'wght' ${o.w},'wdth' ${Math.min(o.d,122)},'ROND' ${o.o},'slnt' ${o.s}">${w}</span>`};
 app.innerHTML=`<header class="bar">${back()}<span class="grow">All puzzles</span>${snd()}</header><main style="overflow:auto;flex:1"><div class="lv"><button class="btn" data-a="invent">Make your own</button>${CHAPTERS.map(([t,s])=>`<h3>${t} <small>${s.split(',').filter(p=>b[p.replace(' ','-')]).length} of ${s.split(',').length}</small></h3><div class="grid">${s.split(',').map(p=>{const[x,y]=p.split(' '),r=b[key(x,y)],i=n++,par=PAR[key(x,y)],ci=inkOn;return`<button class="card" data-a="play" data-n="${i}" aria-label="${up(x)} to ${up(y)}, minimum ${par}${r?r.c?', flawless':r.p?', fewest moves':', solved':''}">${face(x,'a')}${face(y,'b')}<em style="color:${ci(y)}">${r?'':par}</em>${r?`<em style="color:${ci(y)};display:flex;gap:4px"><u style="position:static">${[1,r.p,r.c].map(q=>`<i class="${q?'on':''}"></i>`).join('')}</u></em>`:''}</button>`}).join('')}</div>`).join('')}</div></main>`}

/* ---------- rush: opposites against the clock ---------- */
function rushSetup(){token++;view='rush';G=null;rush=null;go('rush','calm',0);const b=store.get('rush',0);
 openSheet(`<div class="in"><h2>Rush</h2><p>Sixty seconds of quick pairs. Every one you solve wins you more time, and they get longer as you go.${b?` Your best is ${b}.`:''}</p><div class="menu"><button class="btn pri" data-a="rushgo">Start the clock</button><button class="btn" data-a="home">Home</button></div></div>`)}
function rushGo(){const R=rush={left:60,score:0,used:new Set,last:performance.now()};rushNext();
 const run=()=>{if(rush!==R)return;const t=performance.now();if(!document.hidden)R.left-=Math.min(.5,(t-R.last)/1000);R.last=t;rushDraw();if(R.left<=0){rushOver();return}setTimeout(run,100)};run()}
function rushDraw(){const e=$('#rt');if(!e||!rush)return;const s=Math.max(0,Math.ceil(rush.left));e.textContent=`${s}s · ${rush.score} solved`;$('.timer i').style.transform=`scaleX(${clamp(rush.left/60,0,1)})`;$('.timer').classList.toggle('low',rush.left<10);if(s<=5&&s!==rush.beep&&s>0){rush.beep=s;tick()}}
function rushNext(){const R=rush,t=Math.min(3,R.score/4|0);let p;for(let k=0;k<40;k++){p=rnd(RUSH[t]);if(!R.used.has(p))break}R.used.add(p);start(...p,'rush');rushDraw();say(`${up(p[0])} to ${up(p[1])} in ${G.S.par}.`)}
function rushWon(g){const R=rush,me=token,bonus=4+g.S.par*2+(moves()<=g.S.par?2:0);R.score++;R.left+=bonus;say(`+${bonus} seconds`);for(const[n,at]of[[5,0],[8,.06],[10,.12]])note(n,{at,len:.6,vol:.35});burst(innerWidth/2,innerHeight*.4,40,.9);setTimeout(()=>{if(rush===R&&me===token)rushNext()},520)}
function rushOver(){const s=rush.score,g=G,b=store.get('rush',0),top=s>b;rush=null;token++;if(top)store.set('rush',s);thud();
 const p=[g.a];while(p.at(-1)!==g.b&&p.length<30)p.push(g.S.step(p.at(-1)));
 openSheet(`<div class="in"><h2>${s} solved</h2><p>${top&&s?(b?`That beats your old best of ${b}.`:'That’s your first score to beat.'):`Your best is ${b}.`} The last one was ${p.map(up).join(', ')}.</p><div class="menu"><button class="btn pri" data-a="rushgo">Go again</button><button class="btn" data-a="rushshare" data-n="${s}">Challenge someone</button><button class="btn" data-a="home">Home</button></div></div>`);
 if(top&&s){burst(innerWidth/2,innerHeight*.35,90,1.1);[5,7,9,10,12].forEach((n,i)=>note(n,{at:i*.09,len:1}))}}

/* ---------- make your own ---------- */
function invent(){token++;view='invent';G=null;
 openSheet(`<div class="in"><h2 class="m">Pick any two words</h2><p>Same length, three to six letters. The game works out the fewest moves.</p>
 <div class="fld up" id="iv"><label>From<input id="ia" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><label>To<input id="ib" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false"></label></div>
 <p class="msg" role="status" id="im"></p><div class="menu"><button class="btn pri" data-a="own" disabled >Play it</button><button class="btn" data-a="ownsend" disabled>Send as a challenge</button><button class="btn" data-a="home">Home</button></div></div>`);
 const chk=()=>{const[a,b]=['#ia','#ib'].map(q=>$(q).value.toLowerCase().replace(/[^a-z]/g,''));let m='',ok=false;
  if(a.length>2&&!ALL.has(a))m=`${up(a)} isn’t in the dictionary.`;else if(b.length>2&&!ALL.has(b))m=`${up(b)} isn’t in the dictionary.`;
  else if(a.length>2&&b.length>2){if(a.length!==b.length)m='Both words need the same number of letters.';else if(a===b)m='Those are the same word.';else{const S=solve(a,b);if(!S)m=`There’s no route from ${up(a)} to ${up(b)}. Try another pair.`;else{ok=true;m=`It can be done. The minimum is ${plural(S.par,'move')}.`;go(a,b,.0)}}}
  $('#im').textContent=m;$$('[data-a=own],[data-a=ownsend]').forEach(p=>p.disabled=!ok);return ok&&[a,b]};
 $('#iv').addEventListener('input',chk);$('#iv').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const p=chk();if(p)start(...p,'own')}});invent.get=chk;$('#ia').focus()}

/* ---------- two players: same pair, opposite directions ---------- */
function duelSetup(){token++;view='duel';const n=store.get('names',['John','Seán']);
 openSheet(`<div class="in"><h2 class="m">Same words, opposite directions</h2><p>One of you goes from COLD to WARM, the other from WARM to COLD. The fewest moves wins the round, and the clock settles a tie. Best of three.</p>
 <div class="fld">${n.map((x,i)=>`<label>Player ${i+1}<input class="pn" maxlength="12" value="${esc(x)}" autocomplete="off" spellcheck="false"></label>`).join('')}</div>
 <div class="menu"><button class="btn pri" data-a="duelgo">Start round 1</button><button class="btn" data-a="home">Home</button></div></div>`)}
function duelGo(){const n=$$('.pn').map((x,i)=>x.value.trim()||`Player ${i+1}`);store.set('names',n);duel={names:n,score:[0,0],round:0,turn:0,pairs:DUEL.slice().sort(()=>Math.random()-.5).slice(0,3),res:[]};ready()}
function ready(){const d=duel,p=d.pairs[d.round],who=d.turn,first=d.res.length===0,[a,b]=who===(d.round%2)?p:[p[1],p[0]];d.cur=[a,b];view='duel';go(a,b,0);
 openSheet(`<div class="in"><p style="font-weight:650">Round ${d.round+1} of 3</p><h2>${esc(d.names[who])}</h2><p>${first?'':`Pass it over. `}You’re taking ${up(a)} to ${up(b)}. Your clock starts with your first move.</p><button class="btn pri" data-a="duelplay">I’m ready</button></div>`)}
function duelDone(m,t){const d=duel;d.res.push({who:d.turn,m,t});if(d.res.length<2){d.turn=1-d.turn;ready();return}
 const[x,y]=[0,1].map(i=>d.res.find(r=>r.who===i)),w=x.m!==y.m?(x.m<y.m?0:1):x.m===99?-1:x.t<=y.t?0:1;if(w>=0)d.score[w]++;
 const over=d.round===2||Math.max(...d.score)===2,s=r=>r.m===99?'Gave up':`${plural(r.m,'move')}, ${(r.t/1000).toFixed(1)}s`;
 const lead=d.score[0]===d.score[1]?-1:d.score[0]>d.score[1]?0:1;
 openSheet(`<div class="in"><h2 class="${over?'':'m'}">${over?(lead<0?'A draw':`${esc(d.names[lead])} wins`):w<0?'Nobody made it':`${esc(d.names[w])} takes the round`}</h2>
 <div class="score">${[x,y].map((r,i)=>`<div>${esc(d.names[i])}<b>${d.score[i]}</b>${s(r)}</div>`).join('')}</div><p>${up(d.pairs[d.round][0])} and ${up(d.pairs[d.round][1])} can be done in ${solve(...d.pairs[d.round]).par} everyday moves.</p>
 <div class="menu">${over?'<button class="btn pri" data-a="duelset">Rematch</button>':`<button class="btn pri" data-a="duelnext">Round ${d.round+2}</button>`}<button class="btn" data-a="home">Home</button></div></div>`);
 if(over&&lead>=0){burst(innerWidth/2,innerHeight*.35,120,1.2);[5,7,9,10,12].forEach((n,i)=>note(n,{at:i*.09,len:1}))}}

/* ---------- input ---------- */
const ACT={...NETACT,...DIGACT,home,levels,invent,hint,share,
 play:e=>{const n=+e.dataset.n;start(...LEVELS[n],'solo',{n})},
 mute:()=>{mute=!mute;store.set('mute',mute);$$('[data-a=mute]').forEach(b=>b.outerHTML=snd());if(!mute)note(5)},
 undo:()=>{if(!G)return;if(mine().length>1)rewind(mine().length-2);else if(!G.busy)say(theirs().length>1?'Nothing to undo on this side. Flip to undo the other.':'Nothing to undo yet.')},
 rewind:e=>{if(!G||G.busy)return;const s=e.dataset.s,n=+e.dataset.n;if(s!==G.side)flip();rewind(n)},flip,
 accept:()=>start(...challenge.cur),rushset:rushSetup,rushgo:rushGo,rushshare:e=>send(`I solved ${e.dataset.n} pairs in Flipside Rush. Can you beat it?`,SITE+'#rush'),
 skip:()=>{if(!rush||G.busy)return;rush.left-=5;rushNext();say('Skipped. Five seconds gone.')},
 ownsend:()=>{const p=invent.get();if(p)send(`Turn ${up(p[0])} into ${up(p[1])}, one letter at a time. Every step has to be a real word.`,link(...p))},
 again:()=>start(G.a,G.b,G.mode,G.extra),
 map:()=>{const L=G.S.layers();$('#mp').innerHTML=mapBlock(L,routes(L))},
 rare:()=>{$('#rr').innerHTML=`<p style="font-weight:750;letter-spacing:.03em">${G.S.rareRoute().map(up).join(' → ')}</p>`},
 own:()=>{const p=invent.get();if(p)start(...p,'own')},
 duelset:duelSetup,duelgo:duelGo,duelplay:()=>start(...duel.cur,'duel'),duelnext:()=>{duel.round++;duel.turn=duel.round%2;duel.res=[];ready()},
 giveup:()=>{if(!G.busy){G.busy=true;duelDone(99,0)}}};
document.addEventListener('click',e=>{const k=e.target.closest('[data-k]');if(k){put(k.dataset.k);return}const b=e.target.closest('[data-a]');if(b&&!b.disabled)ACT[b.dataset.a](b)});
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Escape'&&view!=='home'){home();return}
 if(e.target.matches('input')||view!=='play'||!sheet.hidden||!G)return;const k=e.key.toLowerCase();
 if(k.length===1&&AZ.includes(k)){const b=$(`[data-k=${k}]`);b.classList.add('hit');setTimeout(()=>b.classList.remove('hit'),120);put(k)}
 else if(k==='arrowleft'){select(G.sel-1);e.preventDefault()}else if(k==='arrowright'){select(G.sel+1);e.preventDefault()}
 else if(k==='backspace'){ACT.undo();e.preventDefault()}
 else if(k===' '&&(e.target===document.body||e.target.matches('.tile,.k:not(.act),.flip'))){flip();e.preventDefault()}});
addEventListener('hashchange',()=>challenge());
if(!challenge())home();
sync();
addEventListener('online',()=>{if(online()&&acct())flush().catch(()=>{})});
