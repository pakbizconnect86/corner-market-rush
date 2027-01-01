(async()=>{
const $=i=>document.getElementById(i),ov=$('ov'),card=$('card'),R=Math.random;
let sdk=null;
// Never let a slow or blocked ad-network SDK prevent the game from starting.
try{const s=window.CrazyGames?.SDK;if(s){const ready=await Promise.race([Promise.resolve(s.init()).then(()=>true),new Promise(resolve=>setTimeout(()=>resolve(false),1800))]);if(ready&&s.environment!=='disabled')sdk=s}}catch(e){}
const call=f=>{try{if(sdk)f(sdk)}catch(e){}};
if(!window.THREE){card.innerHTML='<p>The 3D engine did not load. Check your connection and reload.</p>';return}
call(s=>s.game.loadingStart());

// name, emoji, sell price, restock cost, unlock price, colour
const P=[['Apples','🍎',4,1,0,0xe8432e],['Bread','🍞',6,2,0,0xd99a4e],['Milk','🥛',8,3,60,0xf4f8ff],['Eggs','🥚',10,4,120,0xf2dfb3],['Cereal','🥣',14,6,220,0xff8a1f],['Juice','🧃',17,7,320,0x9bd13a],['Cheese','🧀',22,9,450,0xffd21f],['Chocolate','🍫',28,11,600,0x6b3a24]];
const fresh=()=>({level:1,coins:40,owned:[0,1],stock:[6,6,0,0,0,0,0,0],cap:0,big:0,cashier:0,restocker:0,manager:0,tut:0,music:.4,sfx:.7});
const store={get:k=>{try{return (sdk?sdk.data:localStorage).getItem(k)}catch(e){return null}},set:(k,v)=>{try{(sdk?sdk.data:localStorage).setItem(k,v)}catch(e){}}};
let S=fresh();try{Object.assign(S,JSON.parse(store.get('cmr')||'{}'))}catch(e){}
// Guard old or damaged saves so a single bad value cannot break the whole shop.
S.level=Math.max(1,Math.min(999,Math.floor(Number(S.level)||1)));
S.day=Math.max(1,Math.floor(Number(S.day)||1));
S.coins=Math.max(0,Math.floor(Number(S.coins)||0));
S.owned=Array.isArray(S.owned)?[...new Set(S.owned.filter(i=>Number.isInteger(i)&&i>=0&&i<P.length))]:[0,1];if(!S.owned.length)S.owned=[0,1];
S.stock=Array.isArray(S.stock)?P.map((_,i)=>Math.max(0,Math.min(60,Math.floor(Number(S.stock[i])||0)))):[6,6,0,0,0,0,0,0];
S.cap=Math.max(0,Math.min(3,Math.floor(Number(S.cap)||0)));S.cashier=Math.max(0,Math.min(2,Math.floor(Number(S.cashier)||0)));S.restocker=Math.max(0,Math.min(2,Math.floor(Number(S.restocker)||0)));S.manager=S.manager?1:0;S.big=S.big?1:0;
S.music=Math.max(0,Math.min(1,Number(S.music)||0));S.sfx=Math.max(0,Math.min(1,Number(S.sfx)||0));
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
let ren;try{ren=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});}catch(e){card.innerHTML='<h1>3D loading issue</h1><p>Your browser could not start the 3D store. Close other tabs, then reload the game.</p>';return}
ren.setPixelRatio(Math.min(window.devicePixelRatio||1,1.15));ren.outputEncoding=THREE.sRGBEncoding;ren.toneMapping=THREE.ACESFilmicToneMapping;ren.toneMappingExposure=1.12;ren.physicallyCorrectLights=true;document.body.prepend(ren.domElement);
let composer=null,bloomPass=null;
ren.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();$('hud').style.display='none';ov.style.display='flex';card.innerHTML='<h1>Graphics paused</h1><p>Your phone paused the 3D graphics. Reload the game to continue.</p><button onclick="location.reload()">Reload game</button>'});
const scene=new THREE.Scene;scene.background=new THREE.Color(0xb5dfe9);
scene.fog=new THREE.FogExp2(0xc8dcd2,.0105);
// Low-lying volumetric-style fog banks: soft procedural density, layered through the aisles.
const fogUniforms={uTime:{value:0},uTint:{value:new THREE.Color(0xc9ddd2)}};
const fogMaterial=new THREE.ShaderMaterial({
 uniforms:fogUniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,
 vertexShader:`varying vec2 vUv; varying vec3 vWorld; void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.0);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform float uTime;uniform vec3 uTint;varying vec2 vUv;varying vec3 vWorld;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
 void main(){vec2 p=(vUv-.5)*2.0;float edge=1.0-smoothstep(.18,1.0,length(p));float n=noise(vUv*5.0+vec2(uTime*.018,-uTime*.011));float n2=noise(vUv*11.0-vec2(uTime*.012,uTime*.009));float density=edge*smoothstep(.22,.82,n*.65+n2*.35);float alpha=density*.105;gl_FragColor=vec4(uTint,alpha);}`
});
const fogVolumes=[];
for(const [x,z,w,d] of [[-5,-3,8,5],[4,-4,8,5],[0,3,13,5],[-4,7,7,3],[5,7,7,3]]){
 const fog=new THREE.Mesh(new THREE.PlaneGeometry(w,d),fogMaterial.clone());
 fog.rotation.x=-Math.PI/2;fog.position.set(x,.22+(fogVolumes.length%2)*.09,z);fog.renderOrder=1;scene.add(fog);fogVolumes.push(fog);
}
const cam=new THREE.PerspectiveCamera(70,1,.1,80);cam.rotation.order='YXZ';
if(window.EffectComposer&&window.RenderPass&&window.UnrealBloomPass){
 try{
  composer=new EffectComposer(ren);composer.addPass(new RenderPass(scene,cam));
  bloomPass=new UnrealBloomPass(new THREE.Vector2(Math.max(1,innerWidth*.55),Math.max(1,innerHeight*.55)),.72,.38,.82);
  composer.addPass(bloomPass);
  // Cinematic colour grade: richer shop colours, warm highlights and gently cool shadows.
  if(window.ShaderPass){
   const gradePass=new ShaderPass({
    uniforms:{
     tDiffuse:{value:null},uSaturation:{value:1.12},uContrast:{value:1.055},
     uBrightness:{value:1.015},uWarmth:{value:.035},uVignette:{value:.13}
    },
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`uniform sampler2D tDiffuse;uniform float uSaturation;uniform float uContrast;uniform float uBrightness;uniform float uWarmth;uniform float uVignette;varying vec2 vUv;
     void main(){
      vec3 c=texture2D(tDiffuse,vUv).rgb;
      float l=dot(c,vec3(.2126,.7152,.0722));
      c=mix(vec3(l),c,uSaturation);
      c=(c-.5)*uContrast+.5;
      c*=uBrightness;
      float shadow=1.0-smoothstep(.12,.78,l);
      c.r+=uWarmth*(1.0-shadow*.65);c.b-=uWarmth*.55;
      c+=vec3(-.012,.002,.018)*shadow;
      vec2 p=vUv-.5;float vignette=1.0-uVignette*smoothstep(.22,.78,length(p));
      c*=vignette;
      gl_FragColor=vec4(max(c,vec3(0.0)),1.0);
     }`
   });
   composer.addPass(gradePass);
  }
  composer.setPixelRatio(Math.min(window.devicePixelRatio||1,1));composer.setSize(innerWidth,innerHeight);
 }catch(e){composer=null;bloomPass=null}
}
scene.add(new THREE.HemisphereLight(0xfff8e9,0x4c665c,1.35));const sun=new THREE.DirectionalLight(0xffe6bd,1.05);sun.position.set(-5,12,8);scene.add(sun);const fill=new THREE.DirectionalLight(0xc5f1ff,.38);fill.position.set(8,7,-8);scene.add(fill);
// PBR material library: subtle procedural surface grain adds tactile detail without external texture downloads.
const pbrPixels=new Uint8Array(128*128*4);
let pbrSeed=73421;
for(let i=0;i<128*128;i++){
 pbrSeed=(pbrSeed*1664525+1013904223)>>>0;
 const v=112+((pbrSeed>>>24)%112),j=i*4;
 pbrPixels[j]=pbrPixels[j+1]=pbrPixels[j+2]=v;pbrPixels[j+3]=255;
}
const pbrGrain=new THREE.DataTexture(pbrPixels,128,128,THREE.RGBAFormat);
pbrGrain.wrapS=pbrGrain.wrapT=THREE.RepeatWrapping;pbrGrain.repeat.set(3,3);pbrGrain.needsUpdate=true;
const mats={},mat=c=>mats[c]||(mats[c]=new THREE.MeshStandardMaterial({color:c,roughness:.78,metalness:.04,bumpMap:pbrGrain,bumpScale:.018,roughnessMap:pbrGrain}));
const geo=new THREE.BoxGeometry(1,1,1),ball=new THREE.SphereGeometry(.5,10,8),sphereGeometryCache={},cylinderGeometryCache={};
function box(w,h,d,c,x,y,z,par=scene,g=geo){const m=new THREE.Mesh(g,mat(c));m.scale.set(w,h,d);m.position.set(x,y,z);par.add(m);return m}
function sign(text,w,x,y,z,par=scene){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.fillStyle='#123f35';g.fillRect(0,0,512,128);g.fillStyle='#f4bd4c';g.fillRect(0,0,512,10);g.fillStyle='#fffdf2';g.font='950 56px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,68,480);const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w/4),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));m.position.set(x,y,z);par.add(m);return m}
const floorTiles=[];
for(let x=-12;x<12;x+=1.5)for(let z=-10.5;z<22.5;z+=1.5)floorTiles.push(box(1.48,.1,1.48,(Math.round((x+z)/1.5)&1)?0xf6efd9:0xd8e6d7,x+.75,-.05,z+.75));
// Real-time planar floor reflection: a mirrored camera renders the store into a small render target.
const reflectionTarget=new THREE.WebGLRenderTarget(512,512,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,depthBuffer:true});
const reflectionCamera=new THREE.PerspectiveCamera();
const reflectionMatrix=new THREE.Matrix4();
const reflectionPlane=new THREE.Mesh(new THREE.PlaneGeometry(20,19.8),new THREE.ShaderMaterial({
 uniforms:{reflectionMap:{value:reflectionTarget.texture},reflectionMatrix:{value:reflectionMatrix},reflectionOpacity:{value:.24}},
 vertexShader:`uniform mat4 reflectionMatrix; varying vec4 vReflectionCoord; void main(){vec4 worldPosition=modelMatrix*vec4(position,1.0);vReflectionCoord=reflectionMatrix*worldPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
 fragmentShader:`uniform sampler2D reflectionMap;uniform float reflectionOpacity;varying vec4 vReflectionCoord;void main(){vec2 uv=vReflectionCoord.xy/max(vReflectionCoord.w,0.0001);vec4 reflected=texture2D(reflectionMap,uv);gl_FragColor=vec4(reflected.rgb,reflectionOpacity*reflected.a);}`,
 transparent:true,depthWrite:false
}));
reflectionPlane.rotation.x=-Math.PI/2;reflectionPlane.position.set(0,.012,-.65);reflectionPlane.renderOrder=2;scene.add(reflectionPlane);
const reflectionBias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
function renderPlanarReflection(){
 const direction=new THREE.Vector3(),up=new THREE.Vector3(),target=new THREE.Vector3();
 cam.updateMatrixWorld(true);cam.getWorldDirection(direction);up.setFromMatrixColumn(cam.matrixWorld,1);
 reflectionCamera.position.copy(cam.position);reflectionCamera.position.y=-cam.position.y;
 direction.y*=-1;up.y*=-1;target.copy(reflectionCamera.position).add(direction);
 reflectionCamera.up.copy(up);reflectionCamera.position.y=Math.max(-30,reflectionCamera.position.y);
 reflectionCamera.fov=cam.fov;reflectionCamera.aspect=1;reflectionCamera.near=cam.near;reflectionCamera.far=cam.far;reflectionCamera.updateProjectionMatrix();reflectionCamera.lookAt(target);reflectionCamera.updateMatrixWorld(true);
 reflectionMatrix.copy(reflectionBias).multiply(reflectionCamera.projectionMatrix).multiply(reflectionCamera.matrixWorldInverse);
 floorTiles.forEach(tile=>tile.visible=false);reflectionPlane.visible=false;
 const oldTarget=ren.getRenderTarget();ren.setRenderTarget(reflectionTarget);ren.clear();ren.render(scene,reflectionCamera);ren.setRenderTarget(oldTarget);
 floorTiles.forEach(tile=>tile.visible=true);reflectionPlane.visible=true;
 reflectionPlane.material.uniforms.reflectionMatrix.value.copy(reflectionMatrix);
}
// Outdoor forecourt and parking lane
box(18,.08,2.8,0xc7d8c9,0,-.02,10.45);
box(18,.08,3.6,0x48575a,0,-.02,13.65);
for(let x=-7;x<=7;x+=3.5) box(.09,.025,2.5,0xf5d78b,x,-.005,13.5);
box(18,.035,.12,0xf4d77e,0,.045,11.9);
box(18,.08,2.1,0xd4e1d3,0,-.015,16.35);
box(18,.05,.12,0xf4d77e,0,.045,15.2);
function marketShop(x,name,accent){
 box(4.55,3.9,.55,0xe7dfc8,x,1.95,20.6);
 box(4.7,.18,.72,accent,x,4.0,20.45);
 box(4.75,.16,.18,0xf4bd4c,x,3.55,20.22);
 box(1.35,1.8,.08,0x83cbd0,x-1.25,1.65,20.28);
 box(1.35,1.8,.08,0x83cbd0,x+1.25,1.65,20.28);
 box(.78,2.05,.1,0x385d55,x,1.55,20.25);
 box(.08,2.05,.12,0xf4bd4c,x,1.55,20.17);
 const shopSign=sign(name,3.8,x,3.05,20.23);shopSign.rotation.y=Math.PI;
 box(4.6,.12,.75,accent,x,2.75,19.95);
}
marketShop(-5.25,'FRESH MART',0x3d9a72);
marketShop(5.25,'CITY BAKERY',0xd77b4b);
const streetSign=sign('MARKET STREET',5.8,0,4.15,18.9);streetSign.rotation.y=Math.PI;
function marketTree(x,z){
 box(.22,1.5,.22,0x795238,x,.75,z);
 const crown=new THREE.Mesh(ball,mat(0x4f9a62));crown.scale.set(.85,1.05,.85);crown.position.set(x,2.05,z);scene.add(crown);
 const crown2=new THREE.Mesh(ball,mat(0x72b96d));crown2.scale.set(.58,.7,.58);crown2.position.set(x+.38,2.35,z+.08);scene.add(crown2);
}
marketTree(-8,17.4);marketTree(8,17.4);
function parkedCar(x,body){
 box(2.15,.62,1.05,body,x,.45,13.55);
 box(1.15,.48,.92,0x8fcbd5,x,.92,13.55);
 for(const dx of [-.7,.7])for(const dz of [-.53,.53]){
  const wheel=new THREE.Mesh(ball,mat(0x252b2d));wheel.scale.set(.22,.22,.12);wheel.position.set(x+dx,.27,13.55+dz);scene.add(wheel);
 }
 box(.24,.13,.05,0xfff0b0,x-.88,.55,13.02);
 box(.24,.13,.05,0xe84e43,x+.88,.55,13.02);
}
parkedCar(-5.1,0xe4a94d);parkedCar(5.1,0x4c8eb9);

function outdoorLamp(x,z){
 box(.12,2.7,.12,0x425653,x,1.35,z);
 box(.48,.12,.48,0x344b46,x,2.72,z);
 const glow=box(.38,.08,.38,0xffe4a1,x,2.64,z);
 glow.material=new THREE.MeshStandardMaterial({color:0xffe4a1,emissive:0xffbd54,emissiveIntensity:2.8,roughness:.25});
}
outdoorLamp(-7.8,11.2);outdoorLamp(7.8,11.2);
planter(-6.5,10.9);planter(6.5,10.9);
const exitSign=sign('THANKS FOR SHOPPING!',5.2,0,2.8,10.95);exitSign.rotation.y=Math.PI;
[[22,4,.3,0,-10.6],[.3,4,20,-11.1,-.7],[.3,4,20,11.1,-.7],[7,4,.3,-5.5,9.2],[7,4,.3,5.5,9.2]].forEach(a=>box(a[0],a[1],a[2],0x6caa91,a[3],2,a[4]));
for(let x=-6;x<=6;x+=4)for(let z=-7;z<=5;z+=4){const lamp=box(1.6,.09,.42,0xfff1cf,x,3.9,z);lamp.material=new THREE.MeshBasicMaterial({color:0xfff1cf});box(1.78,.035,.52,0xd9b875,x,3.94,z)}
// storefront detailing: warm trim, entrance frame and bright display windows
box(18,.16,.22,0xf2b84b,0,3.92,-10.38);
box(2.8,2.15,.08,0x6ec8d5,-6.1,1.85,-10.38);
box(2.8,2.15,.08,0x6ec8d5,6.1,1.85,-10.38);
box(.12,2.3,.16,0xf5d58a,-4.55,1.85,-10.25);
box(.12,2.3,.16,0xf5d58a,4.55,1.85,-10.25);
sign('CORNER MARKET',7.5,0,3.25,-10.2);
box(3.2,.16,.22,0xf2b84b,0,3.15,9.08);
box(.16,2.8,.22,0xf2b84b,-1.55,1.55,9.08);box(.16,2.8,.22,0xf2b84b,1.55,1.55,9.08);
box(1.18,2.45,.055,0x79cbd2,-2.35,1.55,9.08);box(1.18,2.45,.055,0x79cbd2,2.35,1.55,9.08);
box(.1,2.45,.12,0xf5d58a,-.62,1.55,9.08);box(.1,2.45,.12,0xf5d58a,.62,1.55,9.08);
const leftDoor=box(.92,2.35,.07,0x8ccfd0,-.55,1.55,9.12),rightDoor=box(.92,2.35,.07,0x8ccfd0,.55,1.55,9.12);
leftDoor.material=new THREE.MeshLambertMaterial({color:0x8ccfd0,transparent:true,opacity:.48});
rightDoor.material=new THREE.MeshLambertMaterial({color:0x8ccfd0,transparent:true,opacity:.48});
const doorHandles=[box(.035,.38,.055,0xf4bd4c,-.12,1.55,9.19),box(.035,.38,.055,0xf4bd4c,.12,1.55,9.19)];
const welcomeSign=sign('WELCOME',2.6,0,2.9,9.02);welcomeSign.rotation.y=Math.PI;
// leafy entrance planters and warm aisle accents
function planter(x,z){box(.9,.42,.72,0x9b6542,x,.21,z);box(.98,.1,.8,0x593d2c,x,.43,z);for(let i=0;i<5;i++){const leaf=box(.12,.8,.12,0x31845b,x+(R()-.5)*.5,.88,z+(R()-.5)*.45);leaf.rotation.z=(R()-.5)*.7;leaf.rotation.x=(R()-.5)*.5;const bloom=new THREE.Mesh(ball,mat(i%2?0x79b96c:0x4b9a62));bloom.scale.set(.24,.3,.24);bloom.position.set(x+(R()-.5)*.5,1.18,z+(R()-.5)*.45);scene.add(bloom)}}
planter(-2.5,7.8);planter(2.5,7.8);
box(5,.035,.9,0xe7c36c,0,0.012,7.4);
// Small welcome mat, aisle markers and brighter ceiling fixtures.
box(2.25,.045,1.05,0x245d4b,0,.035,8.05);
sign('COME ON IN',2.05,0,.18,8.02);
for(let x=-6;x<=6;x+=4){box(1.15,.045,.62,0xfff1c7,x,3.86,-4.8);box(.95,.025,.42,0xffd77c,x,3.9,-4.8);}
for(let z=-7;z<=5;z+=4){box(.07,.04,1.15,0xf4bd4c,-8.65,2,z);box(.07,.04,1.15,0xf4bd4c,8.65,2,z);}

const barrier=box(21.8,.9,.2,0xe8432e,0,.6,-3.6),closed=sign('EXPAND STORE IN UPGRADES',5,0,1.5,-3.45);
// upgraded checkout counter
box(2.7,1.05,1,0x123f38,6,.52,4.2);box(2.78,.13,1.08,0xf4b942,6,1.1,4.2);
box(2.45,.07,.9,0x197765,6,1.19,4.2);box(.62,.4,.12,0x172b35,6.55,1.48,4.48);
box(.5,.27,.035,0x73d9e8,6.55,1.49,4.55);box(.24,.08,.18,0x222831,5.55,1.28,4.5);
box(.35,.06,.3,0xd9e6e3,5.55,1.34,4.5);sign('CHECKOUT',2.4,6,2.65,4.2);
box(.18,.18,.18,0xffd166,4.65,1.22,4.45);
// premium checkout details: conveyor, scanner, customer display and bag station
const belt=box(1.08,.055,.72,0x253b3b,5.45,1.205,4.18);
for(let z=3.91;z<=4.42;z+=.13){const roller=box(.045,.025,.68,0x9eb7ad,5.45,1.245,z);roller.rotation.z=0}
box(.42,.045,.46,0x273b42,6.42,1.235,4.18);
const scanner=box(.25,.055,.22,0x19282c,5.98,1.27,4.49);
const scanGlass=box(.17,.018,.12,0xff544c,5.98,1.31,4.49);scanGlass.material=new THREE.MeshStandardMaterial({color:0xff554e,emissive:0xff1f12,emissiveIntensity:2.2,roughness:.2});
box(.34,.22,.28,0x243b43,7.05,1.28,4.43);
box(.27,.14,.025,0x7fe0dc,7.05,1.31,4.57);
sign('PAY HERE',1.05,7.05,1.9,4.2);
box(.35,.12,.28,0xe9eee8,5.05,1.27,4.38);
box(.22,.018,.16,0x26343a,5.05,1.34,4.38);
box(.28,.36,.22,0x5b4334,7.12,.82,4.05);
box(.31,.06,.26,0xf2bd48,7.12,1.02,4.05);
for(let i=0;i<3;i++){const bag=box(.2,.32,.16,0xe9f2e8,6.65+i*.25,.77,3.87);bag.rotation.z=(i-1)*.08}
box(.12,.18,.1,0x304f4b,6.1,1.47,4.53);
const customerScreen=sign('WELCOME!',1.2,6.1,1.78,4.58);
customerScreen.rotation.y=Math.PI;

const clerk=person(0x3366cc);clerk.position.set(6,0,5.2);clerk.rotation.y=Math.PI;
// Product manager desk and staff station in the newly widened side aisle.
box(1.8,.95,.85,0x245b4b,9.15,.48,-5.25);box(1.9,.12,.92,0xf1bd4e,9.15,1.0,-5.25);sign('PRODUCT MANAGER',2.1,9.15,1.75,-5.25);
const manager=person(0x247d69);manager.position.set(9.15,0,-6.55);manager.rotation.y=Math.PI;manager.visible=false;
// Player's small family car, used for the end-of-day drive-home sequence.
const homeCar=new THREE.Group();scene.add(homeCar);homeCar.visible=false;
box(1.75,.55,3.1,0x267e68,0,.65,0,homeCar);box(1.35,.62,1.55,0x6bc1ca,0,1.18,-.12,homeCar);
box(1.38,.08,1.6,0xf2c35c,0,1.52,-.12,homeCar);
for(const x of [-.78,.78])for(const z of [-.95,.95]){const w=new THREE.Mesh(ball,mat(0x202629));w.scale.set(.2,.28,.18);w.position.set(x,.38,z);homeCar.add(w)}
box(.35,.16,.08,0xfff0a8,-.55,.72,1.57,homeCar);box(.35,.16,.08,0xfff0a8,.55,.72,1.57,homeCar);
box(.35,.16,.08,0xe84b42,-.55,.72,-1.57,homeCar);box(.35,.16,.08,0xe84b42,.55,.72,-1.57,homeCar);
homeCar.position.set(0,0,13.55);

const shelves=P.map((p,i)=>{const g=new THREE.Group,x=-6+(i%4)*4,z=i<4?-1.8:-6.8;g.position.set(x,0,z);scene.add(g);
// Full retail gondola: dark backing, chunky uprights, warm timber shelves and metal front rails.
box(2.72,2.16,.18,0x31564b,0,1.08,-.43,g);box(2.58,2.02,.035,0x9a7652,0,1.08,-.32,g);
[-1.31,1.31].forEach(px=>{box(.12,2.35,.62,0x285346,px,1.18,-.02,g);box(.045,2.12,.66,0xe5b75e,px,1.18,.03,g)});
[.35,1,1.65].forEach(y=>{box(2.72,.12,.92,0xc58d52,0,y,0,g);box(2.74,.035,.94,0xf0c477,0,y+.075,0,g);box(2.72,.08,.1,0x7d5237,0,y-.04,.46,g)});
const items=[];
for(let n=0;n<15;n++){
 const row=n/5|0,col=n%5,xx=-1.02+col*.51,yy=.58+(2-row)*.65;
 // Individual assembled product models with visible caps, labels, leaves and packaging.
 const item=new THREE.Group();item.position.set(xx,yy,.13);g.add(item);
 const part=(geometry,color,x,y,z,sx=1,sy=1,sz=1)=>{const m=new THREE.Mesh(geometry,mat(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);item.add(m);return m};
 const front=(w,h,color,z=.17)=>part(new THREE.BoxGeometry(w,h,.018),color,0,0,z);
 if(i===0){
  part(new THREE.SphereGeometry(.17,14,10),p[5],0,0,0,1,1,.9);
  part(new THREE.CylinderGeometry(.018,.025,.075,7),0x65452c,0,.17,0);
  const leaf=part(new THREE.SphereGeometry(.065,9,6),0x4d9b49,.055,.19,0,.55,.22,.35);leaf.rotation.z=-.4;
  part(new THREE.SphereGeometry(.025,8,6),0xffd5a0,-.055,.07,.145);
 }else if(i===1){
  part(new THREE.SphereGeometry(.2,14,10),0xd89a50,0,.015,0,1.12,.72,.72);
  for(let k=-1;k<=1;k++)part(new THREE.BoxGeometry(.025,.13,.018),0xf3d39b,k*.09,.12,.137);
  part(new THREE.BoxGeometry(.3,.035,.26),0xb97838,0,-.11,0);
 }else if(i===2){
  part(new THREE.BoxGeometry(.29,.4,.25),0xf4f8ff,0,-.015,0);
  front(.2,.23,0x4e9fc0,.135);
  part(new THREE.CylinderGeometry(.065,.065,.055,10),0xe9f1ed,0,.215,0);
  part(new THREE.CylinderGeometry(.052,.052,.045,10),0x3b93b4,0,.265,0);
  part(new THREE.BoxGeometry(.13,.045,.018),0x3b93b4,0,.025,.15);
 }else if(i===3){
  part(new THREE.BoxGeometry(.35,.12,.27),0xb78b57,0,-.12,0);
  for(let k=-1;k<=1;k++)part(new THREE.SphereGeometry(.075,10,8),0xf1dfb4,k*.105,.015,0,1,1.15,1);
  part(new THREE.BoxGeometry(.36,.035,.28),0x9a7045,0,-.2,0);
 }else if(i===4){
  part(new THREE.BoxGeometry(.3,.43,.24),p[5],0,0,0);
  front(.23,.25,0xffd34d,.132);
  part(new THREE.BoxGeometry(.31,.055,.25),0xf0b54c,0,.22,0);
  part(new THREE.BoxGeometry(.18,.035,.02),0x7b4a29,0,.02,.145);
 }else if(i===5){
  part(new THREE.CylinderGeometry(.115,.14,.31,12),p[5],0,-.035,0);
  part(new THREE.CylinderGeometry(.075,.09,.09,12),0x8cbd39,0,.16,0);
  part(new THREE.CylinderGeometry(.065,.065,.06,10),0xf4f1d8,0,.235,0);
  front(.13,.1,0xf7f1d9,.14);
 }else if(i===6){
  const wedge=part(new THREE.CylinderGeometry(.19,.19,.16,3,1),p[5],0,-.035,0);wedge.rotation.y=Math.PI/6;
  front(.2,.08,0xffef9b,.105);
  part(new THREE.SphereGeometry(.018,8,6),0xe9b923,-.08,.07,.09);
 }else{
  part(new THREE.BoxGeometry(.32,.39,.25),0x563322,0,0,0);
  front(.26,.3,0x8b4b2d,.135);
  part(new THREE.BoxGeometry(.29,.055,.02),0xe9b86a,0,.02,.15);
  part(new THREE.BoxGeometry(.31,.025,.27),0x3d281f,0,.205,0);
 }
 items.push(item);
}
box(2.62,.34,.12,0x174b3d,0,2.2,-.31,g);
sign(p[0].toUpperCase(),2.35,0,2.2,.505,g);
// aisle-end colour panels and a clean category marker
box(.16,.58,.12,0xf3bd50,-1.36,2.13,-.1,g);box(.16,.58,.12,0xf3bd50,1.36,2.13,-.1,g);
const tags=[];
for(let row=0;row<3;row++){
 const c=document.createElement('canvas');c.width=512;c.height=72;
 const t=c.getContext('2d');t.fillStyle='#fff4d4';t.fillRect(0,0,512,72);
 t.strokeStyle='#d59b38';t.lineWidth=8;t.strokeRect(4,4,504,64);
 t.fillStyle='#174b3d';t.font='900 34px system-ui';t.textAlign='center';t.textBaseline='middle';
 t.fillText(p[0].toUpperCase()+' - $'+p[2]+' EACH',256,37,490);
 const m=new THREE.Mesh(new THREE.PlaneGeometry(2.42,.18),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)}));
 m.position.set(0,.43+(2-row)*.65,.445);g.add(m);tags.push({ctx:t,texture:m.material.map});
}
// Shelf feet, metal end caps and reinforced rails add depth to the gondola.
[-1,1].forEach(side=>{
 box(.18,.12,.72,0x4d5b50,side*1.15,.06,.02,g);
 box(.07,2.18,.08,0xd5b97e,side*1.34,1.15,.47,g);
 box(.12,.1,.84,0x253f38,side*1.14,.12,-.02,g);
});
for(let y of [.7,1.35,2.0]){
 const rail=box(2.5,.025,.035,0xf6d69a,0,y,.49,g);
 rail.material=new THREE.MeshStandardMaterial({color:0xf6d69a,metalness:.35,roughness:.48});
}
return{g,x,z,items,tags}});

function person(c){
const g=new THREE.Group;scene.add(g);
const skin=[0xf2c6a0,0xc9875b,0x9b6548,0xe0a77d][R()*4|0];
const hair=[0x30231e,0x17191e,0x6a4027,0x4b3026][R()*4|0];
const sphere=(r,sc,x,y,z,col)=>{const key=String(r),sg=sphereGeometryCache[key]||(sphereGeometryCache[key]=new THREE.SphereGeometry(r,12,8));const m=new THREE.Mesh(sg,mat(col));m.scale.set(sc[0],sc[1],sc[2]);m.position.set(x,y,z);g.add(m);return m};
const cyl=(rt,rb,h,x,y,z,col)=>{const key=rt+'_'+rb+'_'+h,cg=cylinderGeometryCache[key]||(cylinderGeometryCache[key]=new THREE.CylinderGeometry(rt,rb,h,10));const m=new THREE.Mesh(cg,mat(col));m.position.set(x,y,z);g.add(m);return m};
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

function refresh(){
 shelves.forEach((s,i)=>{
  s.g.visible=S.owned.includes(i);
  s.items.forEach((m,n)=>m.visible=n<S.stock[i]);
  if(s.tags)s.tags.forEach(({ctx,texture})=>{
   ctx.clearRect(0,0,512,72);
   ctx.fillStyle=S.stock[i]<=1?'#ffe0d9':'#fff4d4';ctx.fillRect(0,0,512,72);
   ctx.strokeStyle=S.stock[i]<=1?'#d94d3f':'#d59b38';ctx.lineWidth=8;ctx.strokeRect(4,4,504,64);
   ctx.fillStyle=S.stock[i]<=1?'#9b3028':'#174b3d';ctx.font='900 30px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(P[i][0].toUpperCase()+'  PRICE '+P[i][2]+'  STOCK '+S.stock[i]+'/'+capacity(),256,37,490);
   texture.needsUpdate=true;
  });
 });
 barrier.visible=closed.visible=!S.big;
}

// game state
let state='menu',cust=[],served=0,earned=0,hearts=5,spawn=2,scan=0,auto=0,restockClock=0,managerClock=0,yaw=0,pitch=-.12,clock=0,dayElapsed=0,lastHudTick=-1,carRide=null;
const pos=new THREE.Vector3(0,1.65,5),keys={},joy={x:0,y:0};
const goal=()=>({n:4+S.level*2,e:30+S.level*S.level*8+S.level*30});
// Distinct aisle toppers: readable wayfinding and colour coding for the retail floor.
[['FRESH FOOD',-6,-1.8,0x4c9b69],['DAILY NEEDS',-2,-1.8,0xd68a43],['CHILLED',2,-1.8,0x559bb7],['SNACKS',6,-1.8,0xb76a54]].forEach(([label,x,z,c])=>{box(1.85,.09,.52,c,x,3.35,z);const plate=sign(label,1.8,x,3.4,z);plate.rotation.x=-.25});
function start(){cust.forEach(c=>scene.remove(c.m));cust=[];served=earned=scan=0;hearts=5;spawn=1;dayElapsed=0;lastHudTick=-1;carRide=null;pos.set(0,1.65,4);yaw=pitch=0;
S.owned.forEach(i=>S.stock[i]=Math.max(S.stock[i],3));refresh();play()}
function play(){state='play';ov.style.display='none';$('hud').style.display='flex';audio();call(s=>s.game.gameplayStart());hud()}
function stop(st){state=st;call(s=>s.game.gameplayStop());$('act').style.display=$('tip').style.display=$('joy').style.display='none';for(const k in keys)keys[k]=0;joy.x=joy.y=0;save()}

function addCustomer(){const list=[],n=1+(R()*Math.min(3,1+S.level/3)|0);for(let k=0;k<n;k++)list.push(S.owned[R()*S.owned.length|0]);
const c={m:person([0xe8432e,0x8e5bd9,0xff8a1f,0x2a9d8f,0xe85d9a][R()*5|0]),list,cart:[],path:[],phase:'go',wait:0,pat:Math.max(18,34-S.level)};c.m.position.set(R()-.5,0,10.6);cust.push(c);next(c)}
function route(c,x,z){const a=c.m.position,path=[],lane=v=>Math.max(-8,Math.min(8,Math.round(v/4)*4));
if(z>9){path.push([0,7.7],[0,10.8]);c.path=path;return}
if(a.z>8.5){path.push([0,7.7],[0,2.4])}
if(a.z<-3){path.push([a.x,-5.4],[lane(a.x),-5.4],[lane(a.x),-.3])}else if(a.z<0)path.push([a.x,-.3]);
if(z<-3)path.push([lane(x),-.3],[lane(x),-5.4]);else if(z<0)path.push([x,-.3]);else path.push([a.x,2.4]);
path.push([x,z]);c.path=path}
function next(c){if(c.list.length){const s=shelves[c.list[0]];c.phase='go';route(c,s.x+R()-.5,s.z+1.3)}else if(c.cart.length){c.phase='queue';route(c,4.4,3.3)}else leave(c,false)}
function leave(c,happy){if(!happy&&c.phase==='queue')scan=0;c.phase='out';route(c,0,10.8);if(!happy){hearts--;sfx(220,160);toast('A shopper left unhappy');if(hearts<=0)over()}hud()}
function walk(c,dt){const t=c.path[0];if(!t)return true;const p=c.m.position,dx=t[0]-p.x,dz=t[1]-p.z,d=Math.hypot(dx,dz),v=2.4*dt;
if(d<=v){p.x=t[0];p.z=t[1];c.path.shift()}else{p.x+=dx/d*v;p.z+=dz/d*v;c.m.rotation.y=Math.atan2(dx,dz)}
c.m.legs.forEach((l,i)=>l.rotation.x=Math.sin(clock*10+i*Math.PI)*.5);if(c.m.arms)c.m.arms.forEach((a,i)=>a.rotation.x=Math.sin(clock*10+i*Math.PI)*.22);return !c.path.length}

const first=()=>cust.find(c=>c.phase==='queue'&&c.ready&&!c.path.length);
function update(dt){clock+=dt;const doorOpen=cust.some(c=>c.m.position.z>8.2&&c.m.position.z<11.8);const slide=doorOpen?.43:0;leftDoor.position.x=-.55-slide;rightDoor.position.x=.55+slide;doorHandles[0].position.x=-.12-slide;doorHandles[1].position.x=.12+slide;dayElapsed+=dt;if(dayElapsed>=180){closeShop();return}const tick=Math.floor(dayElapsed);if(tick!==lastHudTick){lastHudTick=tick;hud()}spawn-=dt;
if(spawn<0&&cust.length<Math.min(8,3+S.level)){addCustomer();spawn=Math.max(2.5,7-S.level*.4)}
let q=0;
for(const c of [...cust]){const done=walk(c,dt);
if(c.phase==='queue'){const x=4.4-q*.9;q++;if(done&&Math.abs(c.m.position.x-x)>.05)c.path=[[x,3.3]];if(done&&q===1){c.ready=true;c.m.rotation.y=Math.PI/2}c.pat-=dt*(q===1?.6:.3);if(c.pat<0)leave(c,false)}
else if(done){c.m.legs.forEach(l=>l.rotation.x=0);if(c.m.arms)c.m.arms.forEach(a=>a.rotation.x=0);
 if(c.phase==='out'){scene.remove(c.m);cust.splice(cust.indexOf(c),1)}
 else{const i=c.list[0];c.wait+=dt;c.m.rotation.y=Math.PI;
  if(S.stock[i]>0&&c.wait>1){S.stock[i]--;c.cart.push(i);c.list.shift();c.wait=0;refresh();next(c)}
  else if(c.wait>12){c.list.shift();c.wait=0;next(c)}}}
if(state!=='play')return}
if(S.cashier&&first()){auto+=dt;if(auto>1.6-S.cashier*.4){auto=0;checkout()}}
if(S.restocker){restockClock+=dt;if(restockClock>Math.max(4,13-S.restocker*3)){restockClock=0;const i=S.owned.find(i=>S.stock[i]<capacity()&&S.coins>=P[i][3]);if(i!==undefined){S.coins-=P[i][3];S.stock[i]++;refresh();toast('Stock worker restocked '+P[i][0]);hud();save()}}}
if(S.manager){managerClock+=dt;if(managerClock>Math.max(5,10-S.manager*2)){managerClock=0;const candidates=S.owned.filter(i=>S.stock[i]<capacity()&&S.coins>=P[i][3]).sort((a,b)=>S.stock[a]/capacity()-S.stock[b]/capacity());const i=candidates[0];if(i!==undefined){S.coins-=P[i][3];S.stock[i]++;refresh();toast('Manager organised '+P[i][0]+' stock');hud();save()}}}}
function checkout(){const c=first();if(!c)return;if(scan<c.cart.length){scan++;scanGlass.material.color.setHex(0x55e58b);setTimeout(()=>scanGlass.material.color.setHex(0xff554e),180);sfx(1200);return}
const total=c.cart.reduce((a,i)=>a+P[i][2],0);scanGlass.material.color.setHex(0x55e58b);setTimeout(()=>scanGlass.material.color.setHex(0xff554e),260);S.coins+=total;earned+=total;served++;scan=0;sfx(660,880,1320);toast('+$'+total);leave(c,true);
const g=goal();if(served>=g.n&&earned>=g.e)win();else save()}

function near(){if(Math.hypot(pos.x-6,pos.z-5)<1.8){const c=first();return c?{t:scan<c.cart.length?`Scan ${P[c.cart[scan]][1]} (${scan+1}/${c.cart.length})`:'Take payment $'+c.cart.reduce((a,i)=>a+P[i][2],0),f:checkout}:null}
for(const i of S.owned){const s=shelves[i];if(Math.hypot(pos.x-s.x,pos.z-s.z-1)<1.6&&S.stock[i]<capacity())return{t:`Restock ${P[i][0]} ($${P[i][3]})`,f:()=>{
if(S.coins<P[i][3]){toast('Not enough coins');return}
S.coins-=P[i][3];S.stock[i]++;sfx(500+S.stock[i]*30);refresh();hud()}}}
return null}
function act(){if(state!=='play')return;const a=near();if(a){a.f();hud()}}

let note='',noteT=0;function toast(t){note=t;noteT=2}
function hud(){const g=goal(),mins=Math.min(12*60,Math.floor(dayElapsed*4)),hh=9+Math.floor(mins/60),mm=mins%60,tm=(hh>12?hh-12:hh)+':'+String(mm).padStart(2,'0')+(hh>=12?' PM':' AM');$('hud').innerHTML=`<span class="tag">💰 ${S.coins}</span><span class="tag">${'❤️'.repeat(Math.max(0,hearts))}</span><span class="tag">Day ${S.day} · ${tm}</span><span class="tag">Level ${S.level}: served ${served}/${g.n}, sales ${earned}/${g.e}</span><button id="bs">Upgrades</button><button id="bc">Close shop</button><button id="bp">Pause</button>`;$('bs').onclick=shop;$('bc').onclick=closeShop;$('bp').onclick=pause}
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
function closeShop(){if(state!=='play')return;stop('closing');cust.forEach(c=>scene.remove(c.m));cust=[];$('hud').style.display='none';$('act').style.display=$('tip').style.display='none';homeCar.position.set(0,0,13.55);homeCar.visible=true;carRide={time:0};toast('Closing time — driving home');}
function finishDriveHome(){homeCar.visible=false;S.day++;save();screen(`<h1>Good night!</h1><p>Day finished. You served ${served} shoppers and made ${earned} in sales.</p><p>Your car brought you home. Rest up — tomorrow is Day ${S.day}!</p>`,[[`Open shop · Day ${S.day}`,start],['Main menu',menu]])}
function pause(){if(state!=='play')return;stop('pause');screen('<h1>Paused</h1>',[['Resume',play],['Settings',()=>{const back=()=>screen('<h1>Paused</h1>',[['Resume',play],['Main menu',menu]]);settings(back)}],['Restart level',start],['Main menu',menu]])}
function shop(){if(state==='play')stop('shop');const list=[];
const buy=(label,cost,fn)=>list.push([`${label}: $${cost}`,()=>{S.coins-=cost;fn();refresh();save();sfx(520,780);shop()},S.coins<cost]);
const i=P.findIndex((p,i)=>!S.owned.includes(i)&&(i<4||S.big));if(i>=0)buy(`Add ${P[i][1]} ${P[i][0]} shelf`,P[i][4],()=>{S.owned.push(i);S.stock[i]=capacity()});
if(!S.big)buy('Expand store + new wide aisle',300,()=>S.big=1);
if(S.cap<3)buy('Deeper shelves (+3 items)',90*(S.cap+1),()=>S.cap++);
if(S.cashier<2)buy(S.cashier?'Faster cashier':'Hire a cashier',250+S.cashier*350,()=>S.cashier++);
if((S.restocker||0)<2)buy(S.restocker?'Add a second stock worker':'Hire a stock worker',350+(S.restocker||0)*300,()=>{S.restocker=(S.restocker||0)+1});
if(S.big&&!S.manager)buy('Hire product manager',650,()=>S.manager=1);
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

const blocked=(x,z)=>Math.abs(x)>10.6||z>19.2||(z>8.7&&Math.abs(x)>1.25)||z<(S.big?-10:-3.2)||(Math.abs(x-6)<1.55&&Math.abs(z-4.2)<.7)||(Math.abs(x-9.15)<1.05&&Math.abs(z+5.25)<.65)||S.owned.some(i=>Math.abs(x-shelves[i].x)<1.6&&Math.abs(z-shelves[i].z+.1)<.75);
function move(dt){yaw+=((keys.ArrowLeft||0)-(keys.ArrowRight||0))*2.2*dt;
let f=(keys.KeyW||keys.ArrowUp||0)-(keys.KeyS||keys.ArrowDown||0)-joy.y,r=(keys.KeyD||0)-(keys.KeyA||0)+joy.x;const l=Math.max(1,Math.hypot(f,r)),v=4.2*dt/l;
const x=pos.x+(-Math.sin(yaw)*f+Math.cos(yaw)*r)*v,z=pos.z+(-Math.cos(yaw)*f-Math.sin(yaw)*r)*v;if(!blocked(x,pos.z))pos.x=x;if(!blocked(pos.x,z))pos.z=z}
function resize(){const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),portrait=h>w;ren.setPixelRatio(Math.min(window.devicePixelRatio||1,portrait?1:1.15));ren.setSize(w,h,false);if(composer){composer.setPixelRatio(Math.min(window.devicePixelRatio||1,1));composer.setSize(w,h);if(bloomPass)bloomPass.resolution.set(Math.max(1,w*.55),Math.max(1,h*.55))}ren.domElement.style.width='100vw';ren.domElement.style.height='100dvh';cam.aspect=w/h;cam.fov=portrait?102:68;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
let last=0;ren.setAnimationLoop(t=>{const dt=Math.min(.05,(t-last)/1000);last=t;
if(state==='play'){move(dt);update(dt);if(state==='play')frameUI(dt)}
clerk.visible=!!S.cashier;manager.visible=!!S.manager;if(carRide){carRide.time+=dt;homeCar.position.z+=dt*5;cam.position.set(homeCar.position.x,homeCar.position.y+5,homeCar.position.z-7);cam.lookAt(homeCar.position.x,1.1,homeCar.position.z+5);if(carRide.time>3.2){carRide=null;finishDriveHome()}}else{cam.position.copy(pos);cam.rotation.set(pitch,yaw,0)}fogVolumes.forEach((f,i)=>{f.material.uniforms.uTime.value=clock+i*3});renderPlanarReflection();if(composer)composer.render();else ren.render(scene,cam)});
refresh();call(s=>s.game.loadingStop());menu();
})().catch(error=>{const card=document.getElementById('card'),ov=document.getElementById('ov');if(card&&ov){ov.style.display='flex';card.innerHTML='<h1>Game loading issue</h1><p>The store hit an unexpected problem. Reload the game and try again.</p><button onclick="location.reload()">Reload game</button>'}console.error('Corner Market Rush:',error)});