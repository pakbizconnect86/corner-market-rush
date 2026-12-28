(async()=>{
const $=i=>document.getElementById(i),ov=$('ov'),card=$('card'),R=Math.random;
let sdk=null;
try{const s=window.CrazyGames.SDK;await s.init();if(s.environment!=='disabled')sdk=s}catch(e){}
const call=f=>{try{if(sdk)f(sdk)}catch(e){}};
if(!window.THREE){card.innerHTML='<p>The 3D engine did not load. Check your connection and reload.</p>';return}
call(s=>s.game.loadingStart());

// name, emoji, sell price, restock cost, unlock price, colour
const P=[['Apples','🍎',4,1,0,0xe8432e],['Bread','🍞',6,2,0,0xd99a4e],['Milk','🥛',8,3,60,0xf4f8ff],['Eggs','🥚',10,4,120,0xf2dfb3],['Cereal','🥣',14,6,220,0xff8a1f],['Juice','🧃',17,7,320,0x9bd13a],['Cheese','🧀',22,9,450,0xffd21f],['Chocolate','🍫',28,11,600,0x6b3a24]];
const fresh=()=>({level:1,coins:40,owned:[0,1],stock:[6,6,0,0,0,0,0,0],cap:0,big:0,cashier:0,tut:0,music:.4,sfx:.7});
const store={get:k=>{try{return (sdk?sdk.data:localStorage).getItem(k)}catch(e){return null}},set:(k,v)=>{try{(sdk?sdk.data:localStorage).setItem(k,v)}catch(e){}}};
let S=fresh();try{Object.assign(S,JSON.parse(store.get('cmr')||'{}'))}catch(e){}
const save=()=>store.set('cmr',JSON.stringify(S));
const capacity=()=>6+S.cap*3;

// audio (all synthesised)
let ac,mg,sg,beat=0,muted=!!(sdk&&sdk.game.settings&&sdk.game.settings.muteAudio),adOn=false;
function vol(){if(ac){const m=muted||adOn?0:1;mg.gain.value=S.music*.25*m;sg.gain.value=S.sfx*.5*m}}
function tone(f,d,out,type='triangle',at=0){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.4,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d)}
const sfx=(...n)=>n.forEach((f,i)=>tone(f,.14,sg,'square',i*.07));
function audio(){if(ac)return ac.resume();const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A;mg=ac.createGain();sg=ac.createGain();mg.connect(ac.destination);sg.connect(ac.destination);vol();
setInterval(()=>{if(ac.state!=='running')return;const n=[0,4,7,12,9,7,4,7,5,9,12,17,7,11,14,11][beat%16];tone(262*2**(n/12),.3,mg);if(beat%4===0)tone([131,131,175,196][(beat/4|0)%4],.8,mg,'sine');beat++},260)}
call(s=>s.game.addSettingsChangeListener(x=>{muted=x.muteAudio;vol()}));

// scene
const ren=new THREE.WebGLRenderer({antialias:devicePixelRatio<2,powerPreference:'high-performance'});
ren.setPixelRatio(Math.min(devicePixelRatio,1.5));document.body.prepend(ren.domElement);
const scene=new THREE.Scene;scene.background=new THREE.Color(0xb5dfe9);
const cam=new THREE.PerspectiveCamera(70,1,.1,80);cam.rotation.order='YXZ';
scene.add(new THREE.HemisphereLight(0xfff7e8,0x5c756a,1.05));const sun=new THREE.DirectionalLight(0xffe2b0,.7);sun.position.set(4,9,6);scene.add(sun);
const mats={},mat=c=>mats[c]||(mats[c]=new THREE.MeshLambertMaterial({color:c}));
const geo=new THREE.BoxGeometry(1,1,1),ball=new THREE.SphereGeometry(.5,10,8);
function box(w,h,d,c,x,y,z,par=scene,g=geo){const m=new THREE.Mesh(g,mat(c));m.scale.set(w,h,d);m.position.set(x,y,z);par.add(m);return m}
function sign(text,w,x,y,z,par=scene){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.fillStyle='#174b3e';g.fillRect(0,0,512,128);g.fillStyle='#f4bd4c';g.fillRect(0,0,512,9);g.fillStyle='#fffdf2';g.font='900 58px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,68,480);const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w/4),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.set(x,y,z);par.add(m);return m}
function shelfTag(p,par){const c=document.createElement('canvas');c.width=512;c.height=192;const g=c.getContext('2d');g.fillStyle='#fffaf0';g.fillRect(0,0,512,192);g.fillStyle='#174b3e';g.fillRect(0,0,512,18);g.fillStyle='#e6eee4';g.fillRect(0,142,512,50);g.fillStyle='#24483b';g.font='900 43px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(p[0],256,83,470);g.fillStyle='#d95b3f';g.font='900 38px system-ui';g.fillText('
for(let x=-9;x<9;x+=1.5)for(let z=-10.5;z<9;z+=1.5)box(1.48,.1,1.48,(Math.round((x+z)/1.5)&1)?0xf6efd9:0xd8e6d7,x+.75,-.05,z+.75);
[[18,4,.3,0,-10.6],[.3,4,20,-9.1,-.7],[.3,4,20,9.1,-.7],[7,4,.3,-5.5,9.2],[7,4,.3,5.5,9.2]].forEach(a=>box(a[0],a[1],a[2],0x6caa91,a[3],2,a[4]));
for(let x=-6;x<=6;x+=4)for(let z=-7;z<=5;z+=4)box(1.6,.08,.35,0xffffff,x,3.9,z).material=new THREE.MeshBasicMaterial({color:0xffffff});
// storefront detailing: warm trim, entrance frame and bright display windows
box(18,.16,.22,0xf2b84b,0,3.92,-10.38);
box(2.8,2.15,.08,0x6ec8d5,-6.1,1.85,-10.38);
box(2.8,2.15,.08,0x6ec8d5,6.1,1.85,-10.38);
box(.12,2.3,.16,0xf5d58a,-4.55,1.85,-10.25);
box(.12,2.3,.16,0xf5d58a,4.55,1.85,-10.25);
sign('CORNER MARKET',7.5,0,3.25,-10.2);
// welcoming customer entrance at the rear wall: open double doors and glass side panels
box(3.2,.16,.22,0xf2b84b,0,3.15,9.08);
box(.16,2.8,.22,0xf2b84b,-1.55,1.55,9.08);box(.16,2.8,.22,0xf2b84b,1.55,1.55,9.08);
box(1.18,2.45,.055,0x79cbd2,-2.35,1.55,9.08);box(1.18,2.45,.055,0x79cbd2,2.35,1.55,9.08);
box(.1,2.45,.12,0xf5d58a,-.62,1.55,9.08);box(.1,2.45,.12,0xf5d58a,.62,1.55,9.08);
box(.92,2.35,.07,0x8ccfd0,-.55,1.55,9.12);box(.92,2.35,.07,0x8ccfd0,.55,1.55,9.12);
sign('WELCOME',2.6,0,2.9,9.02);
const barrier=box(17.8,.9,.2,0xe8432e,0,.6,-3.6),closed=sign('EXPAND STORE IN UPGRADES',5,0,1.5,-3.45);
// upgraded checkout counter
box(2.7,1.05,1,0x123f38,6,.52,4.2);box(2.78,.13,1.08,0xf4b942,6,1.1,4.2);
box(2.45,.07,.9,0x197765,6,1.19,4.2);box(.62,.4,.12,0x172b35,6.55,1.48,4.48);
box(.5,.27,.035,0x73d9e8,6.55,1.49,4.55);box(.24,.08,.18,0x222831,5.55,1.28,4.5);
box(.35,.06,.3,0xd9e6e3,5.55,1.34,4.5);sign('CHECKOUT',2.4,6,2.65,4.2);
box(.18,.18,.18,0xffd166,4.65,1.22,4.45);
const clerk=person(0x3366cc);clerk.position.set(6,0,5.2);clerk.rotation.y=Math.PI;

const shelves=P.map((p,i)=>{const g=new THREE.Group,x=-6+(i%4)*4,z=i<4?-1.8:-6.8;g.position.set(x,0,z);scene.add(g);
box(2.6,2,.15,0x70452f,0,1,-.4,g);[.35,1,1.65].forEach(y=>box(2.6,.08,.85,0xd9a66b,0,y,0,g));
const items=[];for(let n=0;n<15;n++){const round=i===0||i===3;items.push(box(.3,round?.3:.42,.3,p[5],-1+(n%5)*.5,.58+(2-(n/5|0))*.65-(round?.06:0),.1,g,round?ball:geo))}
const label=shelfTag(p,g);return{g,x,z,items,label}});

function person(c){
const g=new THREE.Group;scene.add(g);
const skin=[0xf2c6a0,0xc9875b,0x9b6548,0xe0a77d][R()*4|0];
const hair=[0x30231e,0x17191e,0x6a4027,0x4b3026][R()*4|0];
const sphere=(r,sc,x,y,z,col)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),mat(col));m.scale.set(sc[0],sc[1],sc[2]);m.position.set(x,y,z);g.add(m);return m};
const cyl=(rt,rb,h,x,y,z,col)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,12),mat(col));m.position.set(x,y,z);g.add(m);return m};
// legs, socks and chunky trainers
g.legs=[-.17,.17].map((x,i)=>{
 const l=box(.2,.55,.23,0x26364d,x,.39,0,g);
 box(.22,.12,.24,0xe8e8e8,x,.13,.01,g);
 const shoe=box(.27,.14,.4,0x252b35,x,.075,.09,g);shoe.rotation.x=-.06;
 box(.2,.025,.18,0xffffff,x,.145,.2,g);
 return l
});
// shaped torso, neck and layered clothing
const body=box(.62,.69,.37,c,0,1.02,0,g);body.rotation.z=.015;
cyl(.115,.12,.16,0,1.42,0,skin);
box(.63,.12,.39,0xf5f2e9,0,1.31,.005,g);
const jacket=box(.12,.48,.025,0xf0c45a,0,1.02,.2,g);
for(let y=1.12;y>.82;y-=.13)sphere(.025,[1,1,1],0,y,.22,0x25313b);
// shoulders, sleeves, arms and hands
g.arms=[-.39,.39].map((x,i)=>{
 const a=box(.19,.48,.22,c,x,1.03,0,g);a.rotation.z=i?-.1:.1;
 sphere(.115,[.9,1.05,.9],x*1.08,.75,.015,skin);
 return a
});
// head and ears
sphere(.31,[.88,1.08,.83],0,1.72,0,skin);
sphere(.075,[1,.95,.8],-.285,1.73,0,skin);
sphere(.075,[1,.95,.8],.285,1.73,0,skin);
// hair cap, side locks and fringe
sphere(.305,[.98,.55,.91],0,1.91,-.015,hair);
sphere(.105,[1,1.4,1],-.25,1.78,-.01,hair);
sphere(.105,[1,1.4,1],.25,1.78,-.01,hair);
sphere(.23,[1.2,.38,.5],0,1.91,.205,hair);
// expressive eyes, brows, nose and smile
[-.105,.105].forEach(x=>{
 sphere(.052,[1,.9,.45],x,1.75,.258,0xffffff);
 sphere(.027,[1,1,.5],x,1.75,.282,0x27313b);
 sphere(.055,[1,.35,.45],x,1.83,.255,hair);
});
sphere(.045,[.8,1.3,.8],0,1.67,.29,skin);
const smile=new THREE.Mesh(new THREE.TorusGeometry(.065,.012,6,12,Math.PI),mat(0x7b3c35));
smile.position.set(0,1.61,.27);smile.rotation.z=Math.PI;g.add(smile);
// little shirt badge gives shoppers a finished uniform-like detail
box(.13,.12,.025,0xf7e7b1,-.18,1.17,.2,g);
sphere(.025,[1,1,1],-.18,1.17,.22,0xe65b45);
return g
}

function refresh(){shelves.forEach((s,i)=>{s.g.visible=S.owned.includes(i);s.items.forEach((m,n)=>m.visible=n<S.stock[i])});barrier.visible=closed.visible=!S.big}

// game state
let state='menu',cust=[],served=0,earned=0,hearts=5,spawn=2,scan=0,auto=0,yaw=0,pitch=-.12,clock=0;
const pos=new THREE.Vector3(0,1.65,5),keys={},joy={x:0,y:0};
const goal=()=>({n:4+S.level*2,e:30+S.level*S.level*8+S.level*30});
function start(){cust.forEach(c=>scene.remove(c.m));cust=[];served=earned=scan=0;hearts=5;spawn=1;pos.set(0,1.65,4);yaw=pitch=0;
S.owned.forEach(i=>S.stock[i]=Math.max(S.stock[i],3));refresh();play()}
function play(){state='play';ov.style.display='none';$('hud').style.display='flex';audio();call(s=>s.game.gameplayStart());hud()}
function stop(st){state=st;call(s=>s.game.gameplayStop());$('act').style.display=$('tip').style.display=$('joy').style.display='none';for(const k in keys)keys[k]=0;joy.x=joy.y=0;save()}

function addCustomer(){const list=[],n=1+(R()*Math.min(3,1+S.level/3)|0);for(let k=0;k<n;k++)list.push(S.owned[R()*S.owned.length|0]);
const c={m:person([0xe8432e,0x8e5bd9,0xff8a1f,0x2a9d8f,0xe85d9a][R()*5|0]),list,cart:[],path:[],phase:'go',wait:0,pat:Math.max(18,34-S.level)};c.m.position.set(R()-.5,0,10.6);cust.push(c);next(c)}
function route(c,x,z){const a=c.m.position,path=[],lane=v=>Math.max(-8,Math.min(8,Math.round(v/4)*4));
if(z>9){path.push([0,7.7],[0,10.8]);c.path=path;return}
if(a.z>8.5){path.push([0,7.7],[0,2.4])}
else if(a.z<-3){path.push([a.x,-5.4],[lane(a.x),-5.4],[lane(a.x),-.3])}else if(a.z<0)path.push([a.x,-.3]);
if(z<-3)path.push([lane(x),-.3],[lane(x),-5.4]);else if(z<0)path.push([x,-.3]);else path.push([a.x,2.4]);
path.push([x,z]);c.path=path}
function next(c){if(c.list.length){const s=shelves[c.list[0]];c.phase='go';route(c,s.x+R()-.5,s.z+1.3)}else if(c.cart.length){c.phase='queue';route(c,4.4,3.3)}else leave(c,false)}
function leave(c,happy){c.phase='out';route(c,0,10.8);if(!happy){hearts--;sfx(220,160);toast('A shopper left unhappy');if(hearts<=0)over()}hud()}
function walk(c,dt){const t=c.path[0];if(!t)return true;const p=c.m.position,dx=t[0]-p.x,dz=t[1]-p.z,d=Math.hypot(dx,dz),v=2.4*dt;
if(d<=v){p.x=t[0];p.z=t[1];c.path.shift()}else{p.x+=dx/d*v;p.z+=dz/d*v;c.m.rotation.y=Math.atan2(dx,dz)}
c.m.legs.forEach((l,i)=>l.rotation.x=Math.sin(clock*10+i*Math.PI)*.5);return !c.path.length}

function update(dt){clock+=dt;spawn-=dt;
if(spawn<0&&cust.length<Math.min(8,3+S.level)){addCustomer();spawn=Math.max(2.5,7-S.level*.4)}
let q=0;
for(const c of [...cust]){const done=walk(c,dt);
if(c.phase==='queue'){const x=4.4-q*.9;q++;if(done&&Math.abs(c.m.position.x-x)>.05)c.path=[[x,3.3]];if(done&&q===1){c.ready=true;c.m.rotation.y=Math.PI/2}c.pat-=dt*(q===1?.6:.3);if(c.pat<0)leave(c,false)}
else if(done){c.m.legs.forEach(l=>l.rotation.x=0);
 if(c.phase==='out'){scene.remove(c.m);cust.splice(cust.indexOf(c),1)}
 else{const i=c.list[0];c.wait+=dt;c.m.rotation.y=Math.PI;
  if(S.stock[i]>0&&c.wait>1){S.stock[i]--;c.cart.push(i);c.list.shift();c.wait=0;refresh();next(c)}
  else if(c.wait>12){c.list.shift();c.wait=0;next(c)}}}
if(state!=='play')return}
if(S.cashier&&first()){auto+=dt;if(auto>1.6-S.cashier*.4){auto=0;checkout()}}}
const first=()=>cust.find(c=>c.phase==='queue'&&c.ready&&!c.path.length);
function checkout(){const c=first();if(!c)return;if(scan<c.cart.length){scan++;sfx(1200);return}
const total=c.cart.reduce((a,i)=>a+P[i][2],0);S.coins+=total;earned+=total;served++;scan=0;sfx(660,880,1320);toast('+$'+total);leave(c,true);
const g=goal();if(served>=g.n&&earned>=g.e)win();else save()}

function near(){if(Math.hypot(pos.x-6,pos.z-5)<1.8){const c=first();return c?{t:scan<c.cart.length?`Scan ${P[c.cart[scan]][1]} (${scan+1}/${c.cart.length})`:'Take payment $'+c.cart.reduce((a,i)=>a+P[i][2],0),f:checkout}:null}
for(const i of S.owned){const s=shelves[i];if(Math.hypot(pos.x-s.x,pos.z-s.z-1)<1.6&&S.stock[i]<capacity())return{t:`Restock ${P[i][0]} ($${P[i][3]})`,f:()=>{
if(S.coins<P[i][3]){if(S.coins+S.stock.reduce((a,b)=>a+b,0)>0){toast('Not enough coins');return}}
S.coins=Math.max(0,S.coins-P[i][3]);S.stock[i]++;sfx(500+S.stock[i]*30);refresh();hud()}}}
return null}
function act(){if(state!=='play')return;const a=near();if(a){a.f();hud()}}

let note='',noteT=0;function toast(t){note=t;noteT=2}
function hud(){const g=goal();$('hud').innerHTML=`<span class="tag">💰 $${S.coins}</span><span class="tag">${'❤️'.repeat(Math.max(0,hearts))}</span><span class="tag">Level ${S.level}: served ${served}/${g.n}, sales $${earned}/${g.e}</span><button id="bs">Upgrades</button><button id="bp">Pause</button>`;$('bs').onclick=shop;$('bp').onclick=pause}
const tips=['Walk to a shelf (WASD, or drag the left side of the screen). Drag the right side to look.','Tap the yellow button or press E to restock a shelf.','Shoppers queue at CHECKOUT. Stand behind the counter, scan each item, then take payment.'];
function frameUI(dt){noteT-=dt;const a=near(),b=$('act'),t=$('tip');b.style.display=a?'block':'none';if(a&&b.textContent!==a.t)b.textContent=a.t;
if(S.tut===0&&Math.hypot(pos.x,pos.z-4)>2)S.tut=1;if(S.tut===1&&a&&a.t[0]==='R')S.tut=1.5;if(S.tut===1.5&&!a)S.tut=2;if(S.tut===2&&served)S.tut=3;
const empty=S.owned.find(i=>!S.stock[i]),m=noteT>0?note:S.tut<3?tips[S.tut|0]:first()?'A shopper is waiting at checkout':empty!==undefined?P[empty][0]+' shelf is empty':'';t.style.display=m?'block':'none';t.textContent=m}

// menus
function screen(html,btns){ov.style.display='flex';card.innerHTML=html;btns.forEach(([label,fn,off])=>{const b=document.createElement('button');b.textContent=label;b.disabled=!!off;b.onclick=()=>{audio();sfx(700);fn()};card.append(b)})}
function menu(){stop('menu');$('hud').style.display='none';screen(`<h1>Corner Market Rush</h1><p>Stock shelves, ring up shoppers and grow your store.</p>`,[[`Play level ${S.level}`,start],['How to play',help],['Settings',()=>settings(menu)]])}
function help(){screen('<h1>How to play</h1><p>Keep shelves full, then serve shoppers at the checkout to hit both level targets. Each shopper who gives up costs a heart. Lose all five and the day is over.</p><p>PC: WASD to move, drag or arrows to look and turn, E to act, U upgrades, P pause.</p><p>Touch: left side moves, right side looks, yellow button acts.</p>',[['Back',menu]])}
function settings(back){screen(`<h1>Settings</h1><label>Music<input id="m" type="range" max="1" step=".05" value="${S.music}"></label><label>Sounds<input id="s" type="range" max="1" step=".05" value="${S.sfx}"></label>`,[['Done',back],['Erase progress',()=>screen('<p>Erase all coins, levels and upgrades?</p>',[['Keep progress',()=>settings(back)],['Erase',()=>{S=fresh();save();refresh();menu()}]])]]);
for(const [id,k] of [['m','music'],['s','sfx']])$(id).oninput=e=>{S[k]=+e.target.value;vol();save()}}
function pause(){if(state!=='play')return;stop('pause');screen('<h1>Paused</h1>',[['Resume',play],['Settings',()=>{const back=()=>screen('<h1>Paused</h1>',[['Resume',play],['Main menu',menu]]);settings(back)}],['Restart level',start],['Main menu',menu]])}
function shop(){if(state==='play')stop('shop');const list=[];
const buy=(label,cost,fn)=>list.push([`${label}: $${cost}`,()=>{S.coins-=cost;fn();refresh();save();sfx(520,780);shop()},S.coins<cost]);
const i=P.findIndex((p,i)=>!S.owned.includes(i)&&(i<4||S.big));if(i>=0)buy(`Add ${P[i][1]} ${P[i][0]} shelf`,P[i][4],()=>{S.owned.push(i);S.stock[i]=capacity()});
if(!S.big)buy('Expand store (4 more shelf spaces)',300,()=>S.big=1);
if(S.cap<3)buy('Deeper shelves (+3 items)',90*(S.cap+1),()=>S.cap++);
if(S.cashier<2)buy(S.cashier?'Faster cashier':'Hire a cashier',250+S.cashier*350,()=>S.cashier++);
screen(`<h1>Upgrades</h1><p>You have $${S.coins}</p>`,[...list,['Back to the store',()=>{play()}]])}
function win(){stop('win');const bonus=25+S.level*15;S.coins+=bonus;const lv=S.level++;save();sfx(523,659,784,1047);call(s=>s.game.happytime());let taken=false;
const after=fn=>()=>{if(sdk)ad('midgame',fn);else fn()};
const show=()=>{const b=[['Next level',after(start)],['Buy upgrades',()=>{cust.forEach(c=>scene.remove(c.m));cust=[];served=earned=0;hearts=5;shop()}],['Main menu',menu]];
if(sdk&&!taken)b.splice(1,0,[`Watch an ad for +$${bonus}`,()=>ad('rewarded',ok=>{if(ok){taken=true;S.coins+=bonus;save()}show()})]);
screen(`<h1>Level ${lv} complete</h1><p>Bonus $${bonus}. You have $${S.coins}.</p>`,b)};show()}
function over(){stop('over');screen(`<h1>Store closed</h1><p>Too many shoppers left. You served ${served} and keep your coins and upgrades.</p>`,[['Try again',start],['Main menu',menu]])}
function ad(type,done){ov.style.pointerEvents='none';const end=ok=>{adOn=false;vol();ov.style.pointerEvents='';done(ok)};
try{sdk.ad.requestAd(type,{adStarted:()=>{adOn=true;vol()},adFinished:()=>end(true),adError:()=>end(false)})}catch(e){end(false)}}

// input
addEventListener('keydown',e=>{if(/Arrow|Space/.test(e.code))e.preventDefault();keys[e.code]=1;if(e.repeat)return;
if(e.code==='KeyE'||e.code==='Space')act();if(e.code==='KeyP'||e.code==='Escape'){state==='play'?pause():state==='pause'&&play()}if(e.code==='KeyU'&&state==='play')shop()});
addEventListener('keyup',e=>keys[e.code]=0);
let mv=null,lk=null;const cv=ren.domElement;
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);if(e.pointerType==='touch'&&e.clientX<innerWidth/2&&!mv){mv={id:e.pointerId,x:e.clientX,y:e.clientY};Object.assign($('joy').style,{display:'block',left:e.clientX-50+'px',top:e.clientY-50+'px'})}else lk={id:e.pointerId,x:e.clientX,y:e.clientY}};
cv.onpointermove=e=>{if(mv&&e.pointerId===mv.id){joy.x=Math.max(-1,Math.min(1,(e.clientX-mv.x)/50));joy.y=Math.max(-1,Math.min(1,(e.clientY-mv.y)/50))}else if(lk&&e.pointerId===lk.id){yaw-=(e.clientX-lk.x)*.005;pitch=Math.max(-1,Math.min(.8,pitch-(e.clientY-lk.y)*.004));lk.x=e.clientX;lk.y=e.clientY}};
cv.onpointerup=cv.onpointercancel=e=>{if(mv&&e.pointerId===mv.id){mv=null;joy.x=joy.y=0;$('joy').style.display='none'}if(lk&&e.pointerId===lk.id)lk=null};
$('act').onpointerdown=e=>{e.preventDefault();audio();act()};
oncontextmenu=e=>e.preventDefault();
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();ac&&ac.suspend()}else ac&&ac.resume()});

const blocked=(x,z)=>Math.abs(x)>8.6||z>11.5||(z>8.7&&Math.abs(x)>1.25)||z<(S.big?-10:-3.2)||(Math.abs(x-6)<1.55&&Math.abs(z-4.2)<.7)||S.owned.some(i=>Math.abs(x-shelves[i].x)<1.6&&Math.abs(z-shelves[i].z+.1)<.75);
function move(dt){yaw+=((keys.ArrowLeft||0)-(keys.ArrowRight||0))*2.2*dt;
let f=(keys.KeyW||keys.ArrowUp||0)-(keys.KeyS||keys.ArrowDown||0)-joy.y,r=(keys.KeyD||0)-(keys.KeyA||0)+joy.x;const l=Math.max(1,Math.hypot(f,r)),v=4.2*dt/l;
const x=pos.x+(-Math.sin(yaw)*f+Math.cos(yaw)*r)*v,z=pos.z+(-Math.cos(yaw)*f-Math.sin(yaw)*r)*v;if(!blocked(x,pos.z))pos.x=x;if(!blocked(pos.x,z))pos.z=z}
function resize(){ren.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?85:68;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
let last=0;ren.setAnimationLoop(t=>{const dt=Math.min(.05,(t-last)/1000);last=t;
if(state==='play'){move(dt);update(dt);if(state==='play')frameUI(dt)}
clerk.visible=!!S.cashier;cam.position.copy(pos);cam.rotation.set(pitch,yaw,0);ren.render(scene,cam)});
refresh();call(s=>s.game.loadingStop());menu();
})();+p[2],256,166,460);g.strokeStyle='#d7c9a8';g.lineWidth=8;g.strokeRect(5,5,502,182);const m=new THREE.Mesh(new THREE.PlaneGeometry(1.65,.62),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.set(0,2.27,.09);par.add(m);return m}
for(let x=-9;x<9;x+=1.5)for(let z=-10.5;z<9;z+=1.5)box(1.48,.1,1.48,(Math.round((x+z)/1.5)&1)?0xf6efd9:0xd8e6d7,x+.75,-.05,z+.75);
[[18,4,.3,0,-10.6],[.3,4,20,-9.1,-.7],[.3,4,20,9.1,-.7],[7,4,.3,-5.5,9.2],[7,4,.3,5.5,9.2]].forEach(a=>box(a[0],a[1],a[2],0x6caa91,a[3],2,a[4]));
for(let x=-6;x<=6;x+=4)for(let z=-7;z<=5;z+=4)box(1.6,.08,.35,0xffffff,x,3.9,z).material=new THREE.MeshBasicMaterial({color:0xffffff});
// storefront detailing: warm trim, entrance frame and bright display windows
box(18,.16,.22,0xf2b84b,0,3.92,-10.38);
box(2.8,2.15,.08,0x6ec8d5,-6.1,1.85,-10.38);
box(2.8,2.15,.08,0x6ec8d5,6.1,1.85,-10.38);
box(.12,2.3,.16,0xf5d58a,-4.55,1.85,-10.25);
box(.12,2.3,.16,0xf5d58a,4.55,1.85,-10.25);
sign('CORNER MARKET',7.5,0,3.25,-10.2);
const barrier=box(17.8,.9,.2,0xe8432e,0,.6,-3.6),closed=sign('EXPAND STORE IN UPGRADES',5,0,1.5,-3.45);
// upgraded checkout counter
box(2.7,1.05,1,0x123f38,6,.52,4.2);box(2.78,.13,1.08,0xf4b942,6,1.1,4.2);
box(2.45,.07,.9,0x197765,6,1.19,4.2);box(.62,.4,.12,0x172b35,6.55,1.48,4.48);
box(.5,.27,.035,0x73d9e8,6.55,1.49,4.55);box(.24,.08,.18,0x222831,5.55,1.28,4.5);
box(.35,.06,.3,0xd9e6e3,5.55,1.34,4.5);sign('CHECKOUT',2.4,6,2.65,4.2);
box(.18,.18,.18,0xffd166,4.65,1.22,4.45);
const clerk=person(0x3366cc);clerk.position.set(6,0,5.2);clerk.rotation.y=Math.PI;

const shelves=P.map((p,i)=>{const g=new THREE.Group,x=-6+(i%4)*4,z=i<4?-1.8:-6.8;g.position.set(x,0,z);scene.add(g);
box(2.6,2,.15,0x70452f,0,1,-.4,g);[.35,1,1.65].forEach(y=>box(2.6,.08,.85,0xd9a66b,0,y,0,g));
const items=[];for(let n=0;n<15;n++){const round=i===0||i===3;items.push(box(.3,round?.3:.42,.3,p[5],-1+(n%5)*.5,.58+(2-(n/5|0))*.65-(round?.06:0),.1,g,round?ball:geo))}
const label=sign(p[0]+'  $'+p[2],1.8,0,2.3,0,g);return{g,x,z,items,label}});

function person(c){
const g=new THREE.Group;scene.add(g);
const skin=[0xf2c6a0,0xc9875b,0x9b6548,0xe0a77d][R()*4|0];
const hair=[0x30231e,0x17191e,0x6a4027,0x4b3026][R()*4|0];
const sphere=(r,sc,x,y,z,col)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),mat(col));m.scale.set(sc[0],sc[1],sc[2]);m.position.set(x,y,z);g.add(m);return m};
const cyl=(rt,rb,h,x,y,z,col)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,12),mat(col));m.position.set(x,y,z);g.add(m);return m};
// legs, socks and chunky trainers
g.legs=[-.17,.17].map((x,i)=>{
 const l=box(.2,.55,.23,0x26364d,x,.39,0,g);
 box(.22,.12,.24,0xe8e8e8,x,.13,.01,g);
 const shoe=box(.27,.14,.4,0x252b35,x,.075,.09,g);shoe.rotation.x=-.06;
 box(.2,.025,.18,0xffffff,x,.145,.2,g);
 return l
});
// shaped torso, neck and layered clothing
const body=box(.62,.69,.37,c,0,1.02,0,g);body.rotation.z=.015;
cyl(.115,.12,.16,0,1.42,0,skin);
box(.63,.12,.39,0xf5f2e9,0,1.31,.005,g);
const jacket=box(.12,.48,.025,0xf0c45a,0,1.02,.2,g);
for(let y=1.12;y>.82;y-=.13)sphere(.025,[1,1,1],0,y,.22,0x25313b);
// shoulders, sleeves, arms and hands
g.arms=[-.39,.39].map((x,i)=>{
 const a=box(.19,.48,.22,c,x,1.03,0,g);a.rotation.z=i?-.1:.1;
 sphere(.115,[.9,1.05,.9],x*1.08,.75,.015,skin);
 return a
});
// head and ears
sphere(.31,[.88,1.08,.83],0,1.72,0,skin);
sphere(.075,[1,.95,.8],-.285,1.73,0,skin);
sphere(.075,[1,.95,.8],.285,1.73,0,skin);
// hair cap, side locks and fringe
sphere(.305,[.98,.55,.91],0,1.91,-.015,hair);
sphere(.105,[1,1.4,1],-.25,1.78,-.01,hair);
sphere(.105,[1,1.4,1],.25,1.78,-.01,hair);
sphere(.23,[1.2,.38,.5],0,1.91,.205,hair);
// expressive eyes, brows, nose and smile
[-.105,.105].forEach(x=>{
 sphere(.052,[1,.9,.45],x,1.75,.258,0xffffff);
 sphere(.027,[1,1,.5],x,1.75,.282,0x27313b);
 sphere(.055,[1,.35,.45],x,1.83,.255,hair);
});
sphere(.045,[.8,1.3,.8],0,1.67,.29,skin);
const smile=new THREE.Mesh(new THREE.TorusGeometry(.065,.012,6,12,Math.PI),mat(0x7b3c35));
smile.position.set(0,1.61,.27);smile.rotation.z=Math.PI;g.add(smile);
// little shirt badge gives shoppers a finished uniform-like detail
box(.13,.12,.025,0xf7e7b1,-.18,1.17,.2,g);
sphere(.025,[1,1,1],-.18,1.17,.22,0xe65b45);
return g
}

function refresh(){shelves.forEach((s,i)=>{s.g.visible=S.owned.includes(i);s.items.forEach((m,n)=>m.visible=n<S.stock[i])});barrier.visible=closed.visible=!S.big}

// game state
let state='menu',cust=[],served=0,earned=0,hearts=5,spawn=2,scan=0,auto=0,yaw=0,pitch=-.12,clock=0;
const pos=new THREE.Vector3(0,1.65,5),keys={},joy={x:0,y:0};
const goal=()=>({n:4+S.level*2,e:30+S.level*S.level*8+S.level*30});
function start(){cust.forEach(c=>scene.remove(c.m));cust=[];served=earned=scan=0;hearts=5;spawn=1;pos.set(0,1.65,4);yaw=pitch=0;
S.owned.forEach(i=>S.stock[i]=Math.max(S.stock[i],3));refresh();play()}
function play(){state='play';ov.style.display='none';$('hud').style.display='flex';audio();call(s=>s.game.gameplayStart());hud()}
function stop(st){state=st;call(s=>s.game.gameplayStop());$('act').style.display=$('tip').style.display=$('joy').style.display='none';for(const k in keys)keys[k]=0;joy.x=joy.y=0;save()}

function addCustomer(){const list=[],n=1+(R()*Math.min(3,1+S.level/3)|0);for(let k=0;k<n;k++)list.push(S.owned[R()*S.owned.length|0]);
const c={m:person([0xe8432e,0x8e5bd9,0xff8a1f,0x2a9d8f,0xe85d9a][R()*5|0]),list,cart:[],path:[],phase:'go',wait:0,pat:Math.max(18,34-S.level)};c.m.position.set(R()-.5,0,8.6);cust.push(c);next(c)}
function route(c,x,z){const a=c.m.position,path=[],lane=v=>Math.max(-8,Math.min(8,Math.round(v/4)*4));
if(a.z<-3){path.push([a.x,-5.4],[lane(a.x),-5.4],[lane(a.x),-.3])}else if(a.z<0)path.push([a.x,-.3]);
if(z<-3)path.push([lane(x),-.3],[lane(x),-5.4]);else if(z<0)path.push([x,-.3]);else path.push([a.x,2.4]);
path.push([x,z]);c.path=path}
function next(c){if(c.list.length){const s=shelves[c.list[0]];c.phase='go';route(c,s.x+R()-.5,s.z+1.3)}else if(c.cart.length){c.phase='queue';route(c,4.4,3.3)}else leave(c,false)}
function leave(c,happy){c.phase='out';route(c,0,9.5);if(!happy){hearts--;sfx(220,160);toast('A shopper left unhappy');if(hearts<=0)over()}hud()}
function walk(c,dt){const t=c.path[0];if(!t)return true;const p=c.m.position,dx=t[0]-p.x,dz=t[1]-p.z,d=Math.hypot(dx,dz),v=2.4*dt;
if(d<=v){p.x=t[0];p.z=t[1];c.path.shift()}else{p.x+=dx/d*v;p.z+=dz/d*v;c.m.rotation.y=Math.atan2(dx,dz)}
c.m.legs.forEach((l,i)=>l.rotation.x=Math.sin(clock*10+i*Math.PI)*.5);return !c.path.length}

function update(dt){clock+=dt;spawn-=dt;
if(spawn<0&&cust.length<Math.min(8,3+S.level)){addCustomer();spawn=Math.max(2.5,7-S.level*.4)}
let q=0;
for(const c of [...cust]){const done=walk(c,dt);
if(c.phase==='queue'){const x=4.4-q*.9;q++;if(done&&Math.abs(c.m.position.x-x)>.05)c.path=[[x,3.3]];if(done&&q===1){c.ready=true;c.m.rotation.y=Math.PI/2}c.pat-=dt*(q===1?.6:.3);if(c.pat<0)leave(c,false)}
else if(done){c.m.legs.forEach(l=>l.rotation.x=0);
 if(c.phase==='out'){scene.remove(c.m);cust.splice(cust.indexOf(c),1)}
 else{const i=c.list[0];c.wait+=dt;c.m.rotation.y=Math.PI;
  if(S.stock[i]>0&&c.wait>1){S.stock[i]--;c.cart.push(i);c.list.shift();c.wait=0;refresh();next(c)}
  else if(c.wait>12){c.list.shift();c.wait=0;next(c)}}}
if(state!=='play')return}
if(S.cashier&&first()){auto+=dt;if(auto>1.6-S.cashier*.4){auto=0;checkout()}}}
const first=()=>cust.find(c=>c.phase==='queue'&&c.ready&&!c.path.length);
function checkout(){const c=first();if(!c)return;if(scan<c.cart.length){scan++;sfx(1200);return}
const total=c.cart.reduce((a,i)=>a+P[i][2],0);S.coins+=total;earned+=total;served++;scan=0;sfx(660,880,1320);toast('+$'+total);leave(c,true);
const g=goal();if(served>=g.n&&earned>=g.e)win();else save()}

function near(){if(Math.hypot(pos.x-6,pos.z-5)<1.8){const c=first();return c?{t:scan<c.cart.length?`Scan ${P[c.cart[scan]][1]} (${scan+1}/${c.cart.length})`:'Take payment $'+c.cart.reduce((a,i)=>a+P[i][2],0),f:checkout}:null}
for(const i of S.owned){const s=shelves[i];if(Math.hypot(pos.x-s.x,pos.z-s.z-1)<1.6&&S.stock[i]<capacity())return{t:`Restock ${P[i][0]} ($${P[i][3]})`,f:()=>{
if(S.coins<P[i][3]){if(S.coins+S.stock.reduce((a,b)=>a+b,0)>0){toast('Not enough coins');return}}
S.coins=Math.max(0,S.coins-P[i][3]);S.stock[i]++;sfx(500+S.stock[i]*30);refresh();hud()}}}
return null}
function act(){if(state!=='play')return;const a=near();if(a){a.f();hud()}}

let note='',noteT=0;function toast(t){note=t;noteT=2}
function hud(){const g=goal();$('hud').innerHTML=`<span class="tag">💰 $${S.coins}</span><span class="tag">${'❤️'.repeat(Math.max(0,hearts))}</span><span class="tag">Level ${S.level}: served ${served}/${g.n}, sales $${earned}/${g.e}</span><button id="bs">Upgrades</button><button id="bp">Pause</button>`;$('bs').onclick=shop;$('bp').onclick=pause}
const tips=['Walk to a shelf (WASD, or drag the left side of the screen). Drag the right side to look.','Tap the yellow button or press E to restock a shelf.','Shoppers queue at CHECKOUT. Stand behind the counter, scan each item, then take payment.'];
function frameUI(dt){noteT-=dt;const a=near(),b=$('act'),t=$('tip');b.style.display=a?'block':'none';if(a&&b.textContent!==a.t)b.textContent=a.t;
if(S.tut===0&&Math.hypot(pos.x,pos.z-4)>2)S.tut=1;if(S.tut===1&&a&&a.t[0]==='R')S.tut=1.5;if(S.tut===1.5&&!a)S.tut=2;if(S.tut===2&&served)S.tut=3;
const empty=S.owned.find(i=>!S.stock[i]),m=noteT>0?note:S.tut<3?tips[S.tut|0]:first()?'A shopper is waiting at checkout':empty!==undefined?P[empty][0]+' shelf is empty':'';t.style.display=m?'block':'none';t.textContent=m}

// menus
function screen(html,btns){ov.style.display='flex';card.innerHTML=html;btns.forEach(([label,fn,off])=>{const b=document.createElement('button');b.textContent=label;b.disabled=!!off;b.onclick=()=>{audio();sfx(700);fn()};card.append(b)})}
function menu(){stop('menu');$('hud').style.display='none';screen(`<h1>Corner Market Rush</h1><p>Stock shelves, ring up shoppers and grow your store.</p>`,[[`Play level ${S.level}`,start],['How to play',help],['Settings',()=>settings(menu)]])}
function help(){screen('<h1>How to play</h1><p>Keep shelves full, then serve shoppers at the checkout to hit both level targets. Each shopper who gives up costs a heart. Lose all five and the day is over.</p><p>PC: WASD to move, drag or arrows to look and turn, E to act, U upgrades, P pause.</p><p>Touch: left side moves, right side looks, yellow button acts.</p>',[['Back',menu]])}
function settings(back){screen(`<h1>Settings</h1><label>Music<input id="m" type="range" max="1" step=".05" value="${S.music}"></label><label>Sounds<input id="s" type="range" max="1" step=".05" value="${S.sfx}"></label>`,[['Done',back],['Erase progress',()=>screen('<p>Erase all coins, levels and upgrades?</p>',[['Keep progress',()=>settings(back)],['Erase',()=>{S=fresh();save();refresh();menu()}]])]]);
for(const [id,k] of [['m','music'],['s','sfx']])$(id).oninput=e=>{S[k]=+e.target.value;vol();save()}}
function pause(){if(state!=='play')return;stop('pause');screen('<h1>Paused</h1>',[['Resume',play],['Settings',()=>{const back=()=>screen('<h1>Paused</h1>',[['Resume',play],['Main menu',menu]]);settings(back)}],['Restart level',start],['Main menu',menu]])}
function shop(){if(state==='play')stop('shop');const list=[];
const buy=(label,cost,fn)=>list.push([`${label}: $${cost}`,()=>{S.coins-=cost;fn();refresh();save();sfx(520,780);shop()},S.coins<cost]);
const i=P.findIndex((p,i)=>!S.owned.includes(i)&&(i<4||S.big));if(i>=0)buy(`Add ${P[i][1]} ${P[i][0]} shelf`,P[i][4],()=>{S.owned.push(i);S.stock[i]=capacity()});
if(!S.big)buy('Expand store (4 more shelf spaces)',300,()=>S.big=1);
if(S.cap<3)buy('Deeper shelves (+3 items)',90*(S.cap+1),()=>S.cap++);
if(S.cashier<2)buy(S.cashier?'Faster cashier':'Hire a cashier',250+S.cashier*350,()=>S.cashier++);
screen(`<h1>Upgrades</h1><p>You have $${S.coins}</p>`,[...list,['Back to the store',()=>{play()}]])}
function win(){stop('win');const bonus=25+S.level*15;S.coins+=bonus;const lv=S.level++;save();sfx(523,659,784,1047);call(s=>s.game.happytime());let taken=false;
const after=fn=>()=>{if(sdk)ad('midgame',fn);else fn()};
const show=()=>{const b=[['Next level',after(start)],['Buy upgrades',()=>{cust.forEach(c=>scene.remove(c.m));cust=[];served=earned=0;hearts=5;shop()}],['Main menu',menu]];
if(sdk&&!taken)b.splice(1,0,[`Watch an ad for +$${bonus}`,()=>ad('rewarded',ok=>{if(ok){taken=true;S.coins+=bonus;save()}show()})]);
screen(`<h1>Level ${lv} complete</h1><p>Bonus $${bonus}. You have $${S.coins}.</p>`,b)};show()}
function over(){stop('over');screen(`<h1>Store closed</h1><p>Too many shoppers left. You served ${served} and keep your coins and upgrades.</p>`,[['Try again',start],['Main menu',menu]])}
function ad(type,done){ov.style.pointerEvents='none';const end=ok=>{adOn=false;vol();ov.style.pointerEvents='';done(ok)};
try{sdk.ad.requestAd(type,{adStarted:()=>{adOn=true;vol()},adFinished:()=>end(true),adError:()=>end(false)})}catch(e){end(false)}}

// input
addEventListener('keydown',e=>{if(/Arrow|Space/.test(e.code))e.preventDefault();keys[e.code]=1;if(e.repeat)return;
if(e.code==='KeyE'||e.code==='Space')act();if(e.code==='KeyP'||e.code==='Escape'){state==='play'?pause():state==='pause'&&play()}if(e.code==='KeyU'&&state==='play')shop()});
addEventListener('keyup',e=>keys[e.code]=0);
let mv=null,lk=null;const cv=ren.domElement;
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);if(e.pointerType==='touch'&&e.clientX<innerWidth/2&&!mv){mv={id:e.pointerId,x:e.clientX,y:e.clientY};Object.assign($('joy').style,{display:'block',left:e.clientX-50+'px',top:e.clientY-50+'px'})}else lk={id:e.pointerId,x:e.clientX,y:e.clientY}};
cv.onpointermove=e=>{if(mv&&e.pointerId===mv.id){joy.x=Math.max(-1,Math.min(1,(e.clientX-mv.x)/50));joy.y=Math.max(-1,Math.min(1,(e.clientY-mv.y)/50))}else if(lk&&e.pointerId===lk.id){yaw-=(e.clientX-lk.x)*.005;pitch=Math.max(-1,Math.min(.8,pitch-(e.clientY-lk.y)*.004));lk.x=e.clientX;lk.y=e.clientY}};
cv.onpointerup=cv.onpointercancel=e=>{if(mv&&e.pointerId===mv.id){mv=null;joy.x=joy.y=0;$('joy').style.display='none'}if(lk&&e.pointerId===lk.id)lk=null};
$('act').onpointerdown=e=>{e.preventDefault();audio();act()};
oncontextmenu=e=>e.preventDefault();
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();ac&&ac.suspend()}else ac&&ac.resume()});

const blocked=(x,z)=>Math.abs(x)>8.6||z>8.7||z<(S.big?-10:-3.2)||(Math.abs(x-6)<1.55&&Math.abs(z-4.2)<.7)||S.owned.some(i=>Math.abs(x-shelves[i].x)<1.6&&Math.abs(z-shelves[i].z+.1)<.75);
function move(dt){yaw+=((keys.ArrowLeft||0)-(keys.ArrowRight||0))*2.2*dt;
let f=(keys.KeyW||keys.ArrowUp||0)-(keys.KeyS||keys.ArrowDown||0)-joy.y,r=(keys.KeyD||0)-(keys.KeyA||0)+joy.x;const l=Math.max(1,Math.hypot(f,r)),v=4.2*dt/l;
const x=pos.x+(-Math.sin(yaw)*f+Math.cos(yaw)*r)*v,z=pos.z+(-Math.cos(yaw)*f-Math.sin(yaw)*r)*v;if(!blocked(x,pos.z))pos.x=x;if(!blocked(pos.x,z))pos.z=z}
function resize(){ren.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?85:68;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
let last=0;ren.setAnimationLoop(t=>{const dt=Math.min(.05,(t-last)/1000);last=t;
if(state==='play'){move(dt);update(dt);if(state==='play')frameUI(dt)}
clerk.visible=!!S.cashier;cam.position.copy(pos);cam.rotation.set(pitch,yaw,0);ren.render(scene,cam)});
refresh();call(s=>s.game.loadingStop());menu();
})();