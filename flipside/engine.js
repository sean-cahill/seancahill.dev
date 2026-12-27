const $=(q,e=document)=>e.querySelector(q), $$=(q,e=document)=>[...e.querySelectorAll(q)];
const root=document.documentElement, app=$('#app'), sheet=$('#sheet');
const calmMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- storage (falls back to memory when the page is sandboxed) ---------- */
const store=(()=>{let m={};try{m=JSON.parse(localStorage.getItem('flipside')||'{}')||{}}catch{}
 return{get:(k,d)=>m[k]??d,set(k,v){m[k]=v;try{localStorage.setItem('flipside',JSON.stringify(m))}catch{}}}})();

/* ---------- lexicon and shortest paths ---------- */
const COMMON=new Set,ALL=new Set,QUIET=new Set,TIER=new Map; // everyday words, every accepted word, words we never suggest
for(const n in WORDS){WORDS[n].forEach((str,k)=>{for(let i=0;i<str.length;i+=+n){const w=str.slice(i,i+ +n);ALL.add(w);TIER.set(w,k);if(k<2)COMMON.add(w);if(k===4)QUIET.add(w)}})}
const AZ='abcdefghijklmnopqrstuvwxyz';
/* words grouped by "everything but one letter", so neighbours are a lookup rather than a search */
const PAT={};
function pat(n){if(PAT[n])return PAT[n];const m=new Map;for(const str of WORDS[n]||[])for(let i=0;i<str.length;i+=n){const w=str.slice(i,i+n);for(let j=0;j<n;j++){const k=w.slice(0,j)+'_'+w.slice(j+1),v=m.get(k);v?v.push(w):m.set(k,[w])}}return PAT[n]=m}
const near=(w,ok)=>{const m=pat(w.length),o=[];for(let i=0;i<w.length;i++)for(const v of m.get(w.slice(0,i)+'_'+w.slice(i+1))||[])if(v!==w&&ok(v))o.push(v);return o};
function flood(from,ok){const d=new Map([[from,0]]),q=[from];for(let i=0;i<q.length;i++){const n=d.get(q[i])+1;for(const v of near(q[i],ok))if(!d.has(v)){d.set(v,n);q.push(v)}}return d}
const loud=w=>!QUIET.has(w);
/* par = fewest moves on everyday words. rare = fewest with the whole dictionary. */
function solve(a,b){
 if(!ALL.has(a)||!ALL.has(b)||a.length!==b.length||a===b)return null;
 const okC=w=>COMMON.has(w)||w===a||w===b, okA=w=>loud(w)||w===a||w===b;
 const memo=new Map, to=t=>{if(!memo.has(t)){const f=flood(t,okA),e=flood(t,okC);memo.set(t,{e,f})}return memo.get(t)};
 const T=to(b); if(!T.f.has(a))return null;
 const every=T.e.has(a),ok=every?okC:okA,ev=every?T.e:T.f,far=T.f;
 return{a,b,par:ev.get(a),rare:far.get(a),
  /* moves from w to t. Falls back to the big dictionary when w isn't an everyday word */
  left(w,t=b){const{e,f}=to(t),d=(every&&ok(w)?e.get(w):undefined)??f.get(w);if(d!==undefined)return d;const n=near(w,v=>f.has(v)).map(v=>f.get(v));return n.length?1+Math.min(...n):99},
  step(w,t=b){const d=this.left(w,t),c=near(w,v=>loud(v)||v===t),g=c.filter(v=>this.left(v,t)<d).sort((x,y)=>this.left(x,t)-this.left(y,t));return g.find(v=>COMMON.has(v))||g[0]||c.sort((x,y)=>this.left(x,t)-this.left(y,t))[0]},
  rareRoute(){const p=[a];while(p.at(-1)!==b)p.push(near(p.at(-1),okA).find(v=>far.get(v)===far.get(p.at(-1))-1));return p},
  layers(){const L=[[a]];for(let i=1;i<=this.par;i++)L.push([...new Set(L[i-1].flatMap(w=>near(w,ok).filter(v=>ev.get(v)===this.par-i)))]);return L}}}

/* ---------- meanings, loaded once the game is up ---------- */
const MEAN=new Map;
function learn(t){for(const l of t.split('\n')){const i=l.indexOf(' ');if(i>0)MEAN.set(l.slice(0,i),l.slice(i+1))}}
function meaning(w){const m=MEAN.get(w);if(!m)return'';if(m[0]!=='=')return m;const r=m.slice(1),g=MEAN.get(r);return g&&g[0]!=='='?`${r}: ${g}`:''}
if(typeof MEANINGS==='string')learn(MEANINGS);else setTimeout(()=>fetch('meanings.txt?v=865b2944ac').then(r=>r.ok?r.text():'').then(learn).catch(()=>{}),600);

/* ---------- colour ---------- */
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const lin=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4, gam=c=>c<=.0031308?c*12.92:1.055*c**(1/2.4)-.055;
function lab(rgb){const[r,g,b]=rgb.map(lin),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
 return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]}
function rgb([L,A,B]){const l=(L+.3963377774*A+.2158037573*B)**3,m=(L-.1055613458*A-.0638541728*B)**3,s=(L-.0894841775*A-1.291485548*B)**3;
 return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(c=>clamp(gam(clamp(c,0,1)),0,1))}
const lum=c=>{const[r,g,b]=c.map(lin);return .2126*r+.7152*g+.0722*b};
const con=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const css=c=>`rgb(${c.map(x=>Math.round(x*255)).join(' ')})`;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
/* keep the ink readable on both background tones, whatever the blend */
function readable(ink,b1,b2){const ok=c=>Math.min(con(c,b1),con(c,b2))>=4.6;if(ok(ink))return ink;
 const wh=[1,1,1],bl=[0,0,0],to=Math.min(con(wh,b1),con(wh,b2))>Math.min(con(bl,b1),con(bl,b2))?wh:bl;
 const I=lab(ink),T=lab(to);for(let t=.05;t<1;t+=.05){const c=rgb(mix(I,T,t));if(ok(c))return c}return to}

/* ---------- worlds ---------- */
const KEYS=['r','w','d','o','s','sh','f','v','tw','th'];
const hash=s=>[...s].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
/* a world for any word at all: its own if it has one, otherwise one grown from its letters.
   The partner word is passed in so the two always land on opposite sides of the colour wheel. */
const known=new Map;
function world(w,other){
 if(W_[w]){if(!known.has(w)){const[a,b,i,o]=W_[w];known.set(w,{c:[a,b,i].map(h=>lab(hex(h))),o:{...BASE,...o}})}return known.get(w)}
 const lead=other&&(W_[other]||other<w)?other:w,H=hash(lead+'side'),flip=lead!==w,R=W_[lead]&&world(lead).c[0];
 let hue=R?Math.atan2(R[2],R[1]):H%628/100,dark=R?R[0]<.62:H>>>10&1;if(flip){hue+=2.6+(H>>>5&7)/8;dark=!dark}
 const lch=(l,c,h)=>lab(rgb([l,c*Math.cos(h),c*Math.sin(h)])),q=hash(w+'form'),pick=(k,...a)=>a[(q>>>k)%a.length];
 const c=dark?[lch(.33,.11,hue),lch(.39,.12,hue+.25),lch(.9,.1,hue+1.4)]:[lch(.82,.12,hue),lch(.87,.1,hue+.25),lch(.33,.12,hue-.5)];
 const r=pick(0,0,.06,.3,.5);return{c,o:{...BASE,r,w:pick(3,320,520,760,1000),d:pick(6,82,100,118),o:r>.2?90:0,s:pick(9,0,0,-8),sh:pick(12,0,.5,1),f:pick(15,.8,1.6,3),v:pick(18,.4,1,2),tw:r>.4?.98:.9,th:r>.4?1:1.08}}}
function blend(a,b,t){const A=world(a,b),B=world(b,a),c=A.c.map((x,i)=>mix(x,B.c[i],t)),o=KEYS.map(k=>A.o[k]+(B.o[k]-A.o[k])*t);
 const b1=rgb(c[0]),b2=rgb(c[1]);return[...lab(b1),...lab(b2),...lab(readable(rgb(c[2]),b1,b2)),...o]}
let cur=blend('hard','soft',0),tgt=cur.slice(),settled=false,ease=5;
function paint(){const g=i=>cur[9+KEYS.indexOf(i)],s=root.style;
 const i=readable(rgb(cur.slice(6,9)),rgb(cur.slice(0,3)),rgb(cur.slice(3,6)));
 s.setProperty('--bg',css(rgb(cur.slice(0,3))));s.setProperty('--bg2',css(rgb(cur.slice(3,6))));s.setProperty('--ink',css(i));
 s.setProperty('--r',g('r').toFixed(3));s.setProperty('--fw',g('w').toFixed(0));s.setProperty('--fd',g('d').toFixed(1));s.setProperty('--fo',g('o').toFixed(0));s.setProperty('--fs',g('s').toFixed(1));s.setProperty('--tw',g('tw').toFixed(3));s.setProperty('--th',g('th').toFixed(3))}
function go(a,b,t,now){tgt=blend(a,b,t);settled=false;if(now||calmMotion){cur=tgt.slice();paint()}}
paint();

/* ---------- background shader ---------- */
const cv=$('#gl');let gl=null,U={},phase=20,rip=[.5,.5,9],scale=1;
try{gl=cv.getContext('webgl',{antialias:false,alpha:false})}catch{}
if(gl){
 const mk=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);return x},P=gl.createProgram();
 gl.attachShader(P,mk(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
 gl.attachShader(P,mk(gl.FRAGMENT_SHADER,`precision highp float;uniform vec2 R;uniform vec3 A,B;uniform float T,H,F;uniform vec3 K;
 vec2 h(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return -1.+2.*fract(sin(p)*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(dot(h(i),f),dot(h(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(h(i+vec2(0,1)),f-vec2(0,1)),dot(h(i+1.),f-1.),u.x),u.y);}
 void main(){vec2 q=gl_FragCoord.xy/R.y;vec2 k=vec2(K.x*R.x/R.y,K.y);float d=distance(q,k);
  float w=K.z*2.2;float ring=smoothstep(.34,0.,abs(d-w))*exp(-K.z*1.7);
  q+=normalize(q-k+1e-4)*ring*-.09;
  vec2 p=q*F;p+=.55*vec2(n(p*.7+T*.11),n(p*.7+9.-T*.09));
  float v=n(p+vec2(T*.05,-T*.03))*.9+.5;
  float x=v*7.,s=floor(x)+smoothstep(.5-fwidth0,.5+fwidth0,fract(x));
  v=mix(v,s/7.,H);
  vec3 c=mix(A,B,clamp(v*1.5-.25,0.,1.));
  c+=ring*.07;gl_FragColor=vec4(c,1.);}`.replaceAll('fwidth0','.03')));
 gl.linkProgram(P);
 if(!gl.getProgramParameter(P,gl.LINK_STATUS)){gl=null}else{gl.useProgram(P);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.bindAttribLocation(P,0,'p');gl.vertexAttribPointer(gl.getAttribLocation(P,'p'),2,gl.FLOAT,false,0,0);
 for(const u of'RABTHFK')U[u]=gl.getUniformLocation(P,u)}
}
if(!gl)cv.hidden=true;
const ripple=(x=.5,y=.5)=>rip=[x,1-y,0];

/* ---------- burst ---------- */
const fx=$('#fx'),f2=fx.getContext('2d');let bits=[];
function burst(x,y,n,pow=1){if(calmMotion)return;const g=k=>cur[9+KEYS.indexOf(k)],i=getComputedStyle(root).getPropertyValue('--ink'),b=css(rgb(cur.slice(3,6)));
 for(let k=0;k<n;k++){const a=Math.random()*6.28,v=(220+Math.random()*760)*pow;bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-260*pow,s:(6+Math.random()*20)*Math.sqrt(pow),a,va:(Math.random()-.5)*12,t:0,l:.7+Math.random()*.9,r:g('r'),c:Math.random()<.7?i:b})}}
function size(){const d=Math.min(devicePixelRatio||1,1.5);cv.width=innerWidth*d*scale;cv.height=innerHeight*d*scale;fx.width=innerWidth*d;fx.height=innerHeight*d;f2.setTransform(d,0,0,d,0,0)}
addEventListener('resize',()=>{size();fit()});visualViewport?.addEventListener('resize',()=>fit());size();

let last=performance.now(),slow=0,odd=false,asleep=false; // asleep while the Earth covers the background
function frame(t){
 if(settled&&!bits.length&&rip[2]>1.6&&(odd=!odd)){requestAnimationFrame(frame);return} // half rate while only the background drifts
 const raw=t-last,dt=Math.min(.12,raw/1000);last=t;
 if(raw>42&&raw<400)slow++;else if(slow>0)slow-=.5; if(slow>18&&scale>.3){scale*=.65;slow=0;size()}
 if(!settled){let m=0;const k=1-Math.exp(-dt*ease);cur=cur.map((x,i)=>{const d=tgt[i]-x;m=Math.max(m,Math.abs(d)/(i<9?.002:Math.max(.004,Math.abs(tgt[i])*.004)));return x+d*k});if(m<1){cur=tgt.slice();settled=true}paint()}
 const g=k=>cur[9+KEYS.indexOf(k)];phase+=dt*g('v')*(calmMotion?0:1.5);rip[2]+=dt;
 if(gl&&!asleep){gl.viewport(0,0,cv.width,cv.height);gl.uniform2f(U.R,cv.width,cv.height);gl.uniform3fv(U.A,rgb(cur.slice(0,3)));gl.uniform3fv(U.B,rgb(cur.slice(3,6)));gl.uniform1f(U.T,phase);gl.uniform1f(U.H,g('sh'));gl.uniform1f(U.F,g('f'));gl.uniform3f(U.K,...(calmMotion?[.5,.5,9]:rip));gl.drawArrays(gl.TRIANGLES,0,3)}
 if(bits.length){f2.clearRect(0,0,innerWidth,innerHeight);bits=bits.filter(b=>(b.t+=dt)<b.l);for(const b of bits){b.vy+=900*dt;b.vx*=.985;b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=b.va*dt;const s=b.s*(1-(b.t/b.l)**3);f2.save();f2.translate(b.x,b.y);f2.rotate(b.a);f2.fillStyle=b.c;f2.beginPath();f2.roundRect(-s/2,-s/2,s,s,s*b.r);f2.fill();f2.restore()}if(!bits.length)f2.clearRect(0,0,innerWidth,innerHeight)}
 requestAnimationFrame(frame)}
requestAnimationFrame(frame);

/* ---------- sound: every route is a tune ---------- */
let ac=null,out=null,mute=store.get('mute',false);
function wake(){if(ac){if(ac.state==='suspended')ac.resume();return}try{ac=new(window.AudioContext||webkitAudioContext)();out=ac.createGain();out.gain.value=.3;const c=ac.createDynamicsCompressor(),d=ac.createDelay(),fb=ac.createGain();d.delayTime.value=.19;fb.gain.value=.26;out.connect(c);out.connect(d);d.connect(fb);fb.connect(d);fb.connect(c);c.connect(ac.destination)}catch{ac=null}}
addEventListener('pointerdown',wake,true);addEventListener('keydown',wake,true);
const PENTA=[0,2,4,7,9];
const pitch=n=>196*2**((PENTA[((n%5)+5)%5]+12*Math.floor(n/5))/12);
function note(n,{at=0,len=.5,vol=.5}={}){if(!ac||mute)return;const t=ac.currentTime+at,sh=cur[9+KEYS.indexOf('sh')],fr=pitch(n),g=ac.createGain(),lp=ac.createBiquadFilter();
 lp.type='lowpass';lp.frequency.setValueAtTime(900+sh*3800,t);lp.frequency.exponentialRampToValueAtTime(380+sh*500,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+len);
 for(const[ty,m,v]of[['triangle',1,.7],[sh>.5?'square':'sine',2,sh>.5?.12:.3]]){const o=ac.createOscillator(),k=ac.createGain();o.type=ty;o.frequency.value=fr*m;k.gain.value=v;o.connect(k).connect(lp);o.start(t);o.stop(t+len+.05)}
 lp.connect(g).connect(out)}
function tick(){if(!ac||mute)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(1300,t);o.frequency.exponentialRampToValueAtTime(500,t+.025);g.gain.setValueAtTime(.13,t);g.gain.exponentialRampToValueAtTime(.001,t+.04);o.connect(g).connect(out);o.start(t);o.stop(t+.05)}
function thud(){if(!ac||mute)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(58,t+.16);g.gain.setValueAtTime(.7,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(g).connect(out);o.start(t);o.stop(t+.25)}
/* the drill: noise that drops in pitch as it goes */
function rumble(len,depth=0){if(!ac||mute)return;const t=ac.currentTime,n=ac.sampleRate*2,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let v=0;for(let i=0;i<n;i++)d[i]=v=(v+(Math.random()*2-1)*.06)*.985;
 const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),up_=depth>6371;s.buffer=b;s.loop=true;f.type='bandpass';f.Q.value=1.4;f.frequency.setValueAtTime(up_?120:420,t);f.frequency.exponentialRampToValueAtTime(up_?520:110,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1.1,t+len*.3);g.gain.linearRampToValueAtTime(0,t+len);s.connect(f).connect(g).connect(out);s.start(t);s.stop(t+len)}
const buzz=p=>{if(!mute)try{navigator.userActivation?.hasBeenActive!==false&&navigator.vibrate?.(p)}catch{}};
function whoosh(up){if(!ac||mute)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(up?180:520,t);o.frequency.exponentialRampToValueAtTime(up?520:180,t+.22);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.3,t+.05);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g).connect(out);o.start(t);o.stop(t+.32)}
let tt;function toast(s,ms=1700){const e=$('#toast');e.textContent=s;e.classList.toggle('inv',!sheet.hidden);e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),ms)}
