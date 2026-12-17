'use strict';
/* ===== Mon Domaine — core: renderer, textures, materials, geometry ===== */
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function rng(seed){let a=seed>>>0||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const lin=h=>new THREE.Color(h).convertSRGBToLinear();
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),1900)}

/* ---------- settings ---------- */
const SKEY='mon-domaine-v1';
let ST={q:'fluide',fps:false,time:'jour',oled:true,grid:true};
try{Object.assign(ST,JSON.parse(localStorage.getItem(SKEY+'-set')||'{}'))}catch(e){}
const saveSet=()=>{try{localStorage.setItem(SKEY+'-set',JSON.stringify(ST))}catch(e){}};
const QL={ultra:{pr:3,sh:4096,fx:1,bd:1,pl:8,gr:34,gd:48,n:'Ultra réaliste'},haute:{pr:2,sh:4096,fx:1,bd:1,pl:6,gr:22,gd:38,n:'Haute'},fluide:{pr:2,sh:4096,fx:1,bd:0,pl:4,gr:14,gd:30,n:'120 FPS'},basse:{pr:1.25,sh:2048,fx:0,bd:0,pl:2,gr:0,gd:0,n:'Économie'}};
const Q=()=>QL[ST.q]||QL.fluide;

/* ---------- renderer ---------- */
const cv=$('#cv');
const RD=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance',stencil:false});
RD.outputEncoding=THREE.sRGBEncoding;RD.toneMapping=THREE.ACESFilmicToneMapping;RD.toneMappingExposure=1;
RD.shadowMap.enabled=true;RD.shadowMap.type=THREE.PCFSoftShadowMap;RD.shadowMap.autoUpdate=false;RD.physicallyCorrectLights=false;
let PRM=Math.min(devicePixelRatio||1,Q().pr),PR=PRM;RD.setPixelRatio(PR);
const W=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(50,1,.1,6000);
const pmrem=new THREE.PMREMGenerator(RD);
let FX=null,dirty=2;
function resize(){RD.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();fxResize();dirty=2}
addEventListener('resize',resize);
const sun=new THREE.DirectionalLight(0xffffff,2.6);sun.castShadow=true;
sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;sun.shadow.camera.near=1;sun.shadow.camera.far=900;
W.add(sun,sun.target);
const hemi=new THREE.HemisphereLight(0xeef0f2,0x5a4e40,.35);W.add(hemi);

/* ---------- textures ---------- */
const LM=new THREE.LoadingManager();
LM.onProgress=(u,a,b)=>{const e=$('#lbar i');if(e)e.style.width=(a/b*100)+'%'};
const TL=new THREE.TextureLoader(LM);
const TL2=new THREE.TextureLoader();// lazy (does not block start)
const ANI=Math.min(8,RD.capabilities.getMaxAnisotropy());
const TXC={};
function TX(path,meters,srgb=true,lazy=false){const k=path+'|'+meters+'|'+srgb;if(TXC[k])return TXC[k];
 const t=(lazy?TL2:TL).load('tex/'+path,()=>{dirty=2;if(lazy)RD.shadowMap.needsUpdate=true});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=ANI;if(srgb)t.encoding=THREE.sRGBEncoding;t.repeat.set(1/meters,1/meters);return TXC[k]=t}
function canvas(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c}
function ctex(c,srgb=true,rep){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=ANI;if(srgb)t.encoding=THREE.sRGBEncoding;if(rep)t.repeat.set(rep[0],rep[1]);return t}

/* procedural textures (canvas) */
const PROC={
 marbre:(g,w,h)=>{g.fillStyle='#f2f0ec';g.fillRect(0,0,w,h);const R=rng(7);for(let i=0;i<70;i++){g.strokeStyle=`rgba(${110+R()*40|0},${110+R()*40|0},${118+R()*40|0},${.05+R()*.22})`;g.lineWidth=.5+R()*2.5;g.beginPath();let x=R()*w,y=R()*h;g.moveTo(x,y);for(let k=0;k<26;k++){x+=(R()-.3)*40;y+=(R()-.5)*30;g.lineTo((x+w)%w,(y+h)%h)}g.stroke()}
  for(let i=0;i<9000;i++){g.fillStyle=`rgba(150,150,160,${R()*.05})`;g.fillRect(R()*w,R()*h,2,2)}},
 marbreN:(g,w,h)=>{g.fillStyle='#1b1c1f';g.fillRect(0,0,w,h);const R=rng(9);for(let i=0;i<60;i++){g.strokeStyle=`rgba(230,225,215,${.04+R()*.25})`;g.lineWidth=.5+R()*2;g.beginPath();let x=R()*w,y=R()*h;g.moveTo(x,y);for(let k=0;k<26;k++){x+=(R()-.3)*40;y+=(R()-.5)*30;g.lineTo((x+w)%w,(y+h)%h)}g.stroke()}},
 rayures:(g,w,h)=>{g.fillStyle='#f4f1ea';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=64){g.fillStyle='rgba(0,0,0,.13)';g.fillRect(x,0,26,h);g.fillStyle='rgba(0,0,0,.05)';g.fillRect(x+30,0,4,h)}},
 fleurs:(g,w,h)=>{g.fillStyle='#f6f2ea';g.fillRect(0,0,w,h);const R=rng(3);for(let i=0;i<46;i++){const x=R()*w,y=R()*h,s=8+R()*10;g.fillStyle='rgba(0,0,0,.16)';for(let p=0;p<5;p++){const a=p/5*6.283;g.beginPath();g.ellipse(x+Math.cos(a)*s,y+Math.sin(a)*s,s*.7,s*.42,a,0,7);g.fill()}g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.arc(x,y,s*.35,0,7);g.fill();g.strokeStyle='rgba(0,0,0,.12)';g.lineWidth=2;g.beginPath();g.moveTo(x,y+s);g.quadraticCurveTo(x+14,y+30,x+4,y+44);g.stroke()}},
 geo:(g,w,h)=>{g.fillStyle='#f3f0e9';g.fillRect(0,0,w,h);g.strokeStyle='rgba(0,0,0,.2)';g.lineWidth=3;const s=64;for(let y=0;y<=h;y+=s)for(let x=0;x<=w;x+=s){g.beginPath();g.moveTo(x,y-s/2);g.lineTo(x+s/2,y);g.lineTo(x,y+s/2);g.lineTo(x-s/2,y);g.closePath();g.stroke()}},
 terre:(g,w,h)=>{g.fillStyle='#5b4330';g.fillRect(0,0,w,h);const R=rng(11);for(let i=0;i<16000;i++){const v=R();g.fillStyle=`rgba(${v<.5?30:140},${v<.5?20:110},${v<.5?10:80},${R()*.22})`;g.fillRect(R()*w,R()*h,1+R()*3,1+R()*3)}},
 gravier:(g,w,h)=>{g.fillStyle='#a49d90';g.fillRect(0,0,w,h);const R=rng(5);for(let i=0;i<5200;i++){const l=110+R()*120|0;g.fillStyle=`rgb(${l},${l-4|0},${l-12|0})`;g.beginPath();g.ellipse(R()*w,R()*h,2+R()*4,1.5+R()*3,R()*3,0,7);g.fill();g.fillStyle='rgba(0,0,0,.18)';g.fillRect(R()*w,R()*h,2,2)}},
 sable:(g,w,h)=>{g.fillStyle='#d9c49a';g.fillRect(0,0,w,h);const R=rng(6);for(let i=0;i<20000;i++){g.fillStyle=`rgba(${R()<.5?120:255},${R()<.5?100:240},${R()<.5?70:210},${R()*.18})`;g.fillRect(R()*w,R()*h,1.5,1.5)}},
 fleursM:(g,w,h)=>{PROC.terre(g,w,h);const R=rng(13);for(let i=0;i<900;i++){const x=R()*w,y=R()*h;g.fillStyle=`hsl(${100+R()*40},45%,${18+R()*20}%)`;g.beginPath();g.arc(x,y,3+R()*6,0,7);g.fill()}const C=['#e63946','#f4d35e','#ffffff','#c77dff','#ff8fab','#ff9f1c'];for(let i=0;i<700;i++){g.fillStyle=C[(R()*C.length)|0];g.beginPath();g.arc(R()*w,R()*h,1.5+R()*3,0,7);g.fill()}},
 potager:(g,w,h)=>{PROC.terre(g,w,h);const R=rng(17);for(let r=0;r<4;r++){const y=(r+.5)*h/4;for(let x=8;x<w;x+=18+R()*6){g.fillStyle=`hsl(${95+R()*35},${50+R()*20}%,${22+R()*18}%)`;for(let k=0;k<6;k++){g.beginPath();g.ellipse(x+(R()-.5)*10,y+(R()-.5)*10,4+R()*5,2+R()*3,R()*3,0,7);g.fill()}}}},
 livres:(g,w,h)=>{g.fillStyle='#2a1d14';g.fillRect(0,0,w,h);const R=rng(21);const C=['#7b2d26','#1f3b5a','#2f5d3a','#c9a227','#e8e2d0','#3b3b3b','#8c4f2b','#5a2a5e','#b5452f','#1d6d73'];let x=0;while(x<w){const bw=6+R()*12,bh=h*(.7+R()*.3);g.fillStyle=C[(R()*C.length)|0];g.fillRect(x,h-bh,bw-1,bh);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(x+2,h-bh+8,bw-5,2);g.fillRect(x+2,h-14,bw-5,2);x+=bw}},
 tapis:(g,w,h)=>{g.fillStyle='#ece6da';g.fillRect(0,0,w,h);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=10;g.strokeRect(20,20,w-40,h-40);g.lineWidth=3;g.strokeRect(44,44,w-88,h-88);g.fillStyle='rgba(0,0,0,.22)';for(let y=80;y<h-80;y+=48)for(let x=80;x<w-80;x+=48){g.beginPath();g.moveTo(x,y-14);g.lineTo(x+14,y);g.lineTo(x,y+14);g.lineTo(x-14,y);g.fill()}const R=rng(4);for(let i=0;i<9000;i++){g.fillStyle=`rgba(0,0,0,${R()*.06})`;g.fillRect(R()*w,R()*h,2,2)}},
 tapisB:(g,w,h)=>{g.fillStyle='#e9e3d6';g.fillRect(0,0,w,h);const R=rng(8);for(let i=0;i<14;i++){g.fillStyle=`rgba(0,0,0,${.08+R()*.25})`;g.beginPath();g.arc(R()*w,R()*h,20+R()*70,0,7);g.fill()}for(let i=0;i<9000;i++){g.fillStyle=`rgba(0,0,0,${R()*.06})`;g.fillRect(R()*w,R()*h,2,2)}},
 grille:(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#2c3a2f';g.lineWidth=3;for(let i=-h;i<w;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i+h,h);g.stroke();g.beginPath();g.moveTo(i+h,0);g.lineTo(i,h);g.stroke()}},
 haie:(g,w,h)=>{g.fillStyle='#24391d';g.fillRect(0,0,w,h);const R=rng(2);for(let i=0;i<6500;i++){g.fillStyle=`hsl(${85+R()*35},${35+R()*25}%,${9+R()*26}%)`;g.beginPath();g.ellipse(R()*w,R()*h,1.5+R()*3.5,1+R()*2,R()*3,0,7);g.fill()}},
 feuilles:(g,w,h)=>{g.fillStyle='#2d4f22';g.fillRect(0,0,w,h);const R=rng(12);for(let i=0;i<3000;i++){g.fillStyle=`hsl(${80+R()*45},${40+R()*30}%,${14+R()*30}%)`;g.beginPath();g.ellipse(R()*w,R()*h,3+R()*6,1.5+R()*3,R()*3,0,7);g.fill()}},
 ecran:(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#6fa8dc');gr.addColorStop(.55,'#f6d6a8');gr.addColorStop(.56,'#2e5e4e');gr.addColorStop(1,'#14261f');g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='rgba(255,240,200,.9)';g.beginPath();g.arc(w*.7,h*.42,h*.08,0,7);g.fill();g.fillStyle='#1d3d33';g.beginPath();g.moveTo(0,h*.6);for(let x=0;x<=w;x+=20)g.lineTo(x,h*.56-Math.sin(x*.02)*h*.06-Math.sin(x*.05)*h*.02);g.lineTo(w,h);g.lineTo(0,h);g.fill()},
 tableau:(g,w,h,s)=>{const R=rng(s||1);const P=[['#e63946','#f1faee','#a8dadc','#457b9d','#1d3557'],['#264653','#2a9d8f','#e9c46a','#f4a261','#e76f51'],['#0b132b','#1c2541','#3a506b','#5bc0be','#ffffff'],['#f2e8cf','#386641','#6a994e','#a7c957','#bc4749']][(s||1)%4];g.fillStyle=P[1];g.fillRect(0,0,w,h);for(let i=0;i<14;i++){g.fillStyle=P[(R()*5)|0];g.globalAlpha=.6+R()*.4;if(R()<.5){g.beginPath();g.arc(R()*w,R()*h,10+R()*w*.3,0,7);g.fill()}else g.fillRect(R()*w,R()*h,R()*w*.5,R()*h*.5)}g.globalAlpha=1},
 eau:(g,w,h)=>{g.fillStyle='#6fd0e3';g.fillRect(0,0,w,h);g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=2;const s=w/8;for(let y=0;y<h;y+=s)for(let x=0;x<w;x+=s)g.strokeRect(x,y,s,s)},
};
const PCACHE={};
function ptex(name,meters,size=512,seed){const k=name+meters+(seed||'');if(PCACHE[k])return PCACHE[k];return PCACHE[k]=ctex(canvas(size,size,(g,w,h)=>PROC[name](g,w,h,seed)),true,[1/meters,1/meters])}

/* ---------- material libraries ---------- */
// wall finishes (exterior & interior). f=texture file in tex/, fi = in tex/in/, p = procedural
const FIN={
 peinture:{n:'Peinture',f:'white_stucco',m:2.5,tint:1,dc:'#efece6',ns:.25},
 enduit:{n:'Enduit',f:'white_stucco',m:2.5,tint:1,dc:'#e8e2d4'},
 crepi:{n:'Crépi ancien',f:'white_rough_plaster',m:2.5,tint:1,dc:'#e3dccd'},
 brique:{n:'Brique rouge',f:'red_brick_03',m:2.2},
 briqueF:{n:'Brique foncée',f:'dark_brick_wall',m:2.2},
 briqueB:{n:'Brique blanche',f:'white_bricks',m:2.4},
 pierre:{n:'Pierre de taille',f:'white_sandstone_bricks',m:2.6},
 moellon:{n:'Moellons',f:'castle_wall_slates',m:2.6},
 parement:{n:'Parement pierre',fi:'marble_01',m:2},
 granit:{n:'Granit',fi:'granite_tile',m:2},
 bois:{n:'Planches bois',f:'wood_plank_wall',m:2.4,tint:1},
 bardage:{n:'Bardage',f:'weathered_plank_siding',m:2.4,tint:1},
 lambris:{n:'Lambris chêne',fi:'oak_veneer_01',m:1.2,tint:1,ro:.5},
 noyer:{n:'Panneau noyer',fi:'walnut_veneer',m:1.2,ro:.5},
 beton:{n:'Béton',f:'concrete_wall_004',m:3,tint:1},
 faience:{n:'Faïence',fi:'long_white_tiles',m:1,ro:.15,tint:1},
 mosaique:{n:'Carreaux ciment',fi:'marble_mosaic_tiles',m:1},
 marbre:{n:'Marbre blanc',p:'marbre',m:2,ro:.12},
 marbreN:{n:'Marbre noir',p:'marbreN',m:2,ro:.12},
 papRay:{n:'Papier rayé',p:'rayures',m:1,tint:1,dc:'#c9d6c4'},
 papFl:{n:'Papier fleuri',p:'fleurs',m:.8,tint:1,dc:'#f0d8d0'},
 papGeo:{n:'Papier géo',p:'geo',m:.8,tint:1,dc:'#d7e1ea'},
};
const FLO={
 hongrie:{n:'Point de Hongrie',fi:'herringbone_parquet',m:1.5,ro:.45,cc:.3},
 parquet:{n:'Parquet bâtons',fi:'rectangular_parquet',m:1.5,ro:.5,cc:.2},
 strat:{n:'Parquet clair',fi:'laminate_floor_02',m:2,ro:.45,cc:.2},
 pin:{n:'Lames pin',fi:'plank_flooring_02',m:2,ro:.6},
 deck:{n:'Terrasse bois',fi:'wood_floor_deck',m:2,ro:.75,col:'#d8d2ca'},
 gres:{n:'Grès gris',fi:'large_floor_tiles_02',m:2,ro:.5},
 damier:{n:'Damier',fi:'floor_tiles_06',m:1.6,ro:.3,cc:.4},
 marbreM:{n:'Mosaïque',fi:'marble_tiles',m:1,ro:.3},
 marbre:{n:'Marbre blanc',p:'marbre',m:2,ro:.1,cc:.6},
 marbreN:{n:'Marbre noir',p:'marbreN',m:2,ro:.1,cc:.6},
 terrazzo:{n:'Terrazzo',fi:'terrazzo_tiles',m:1.5,ro:.35,cc:.4},
 beton:{n:'Béton ciré',fi:'concrete_floor',m:3,ro:.35,cc:.5,tint:1},
 tomettes:{n:'Tomettes',fi:'clay_floor_001',m:1.5,ro:.6},
 ciment:{n:'Carreaux ciment',fi:'marble_mosaic_tiles',m:1,ro:.4},
 dalles:{n:'Dalles pierre',fi:'marble_01',m:2,ro:.6},
 granit:{n:'Granit',fi:'granite_tile',m:2,ro:.4},
 moquette:{n:'Moquette',fi:'poly_wool_herringbone',m:.8,ro:1,tint:1,dc:'#b9b1a3'},
 paves:{n:'Pavés',fi:'herringbone_pavement',m:2,ro:.85},
 briques:{n:'Pavés anciens',fi:'blue_floor_tiles_01',m:2,ro:.85},
 carreaux:{n:'Carreaux béton',f:'concrete_tiles',m:3,ro:.8},
};
const ROOFS={
 tuiles:{n:'Tuiles',f:'clay_roof_tiles_02',m:2.2,tint:1},
 tuilesG:{n:'Tuiles grises',f:'grey_roof_tiles',m:2.2},
 ardoise:{n:'Ardoise',f:'roof_slates_02',m:2.2},
 zinc:{n:'Bac acier',f:'corrugated_iron',m:2,metal:1,tint:1},
 chaume:{n:'Chaume',f:'reed_roof_04',m:2.5},
 plat:{n:'Toit plat',f:'concrete_wall_004',m:3},
 vegetal:{n:'Végétal',f:'leafy_grass',m:3},
};
const TER={
 herbe:{n:'Herbe',f:'leafy_grass',m:3},
 terre:{n:'Terre',p:'terre',m:2},
 gravier:{n:'Gravier',p:'gravier',m:1.5},
 sable:{n:'Sable',p:'sable',m:2},
 fleurs:{n:'Massif fleuri',p:'fleursM',m:1.5},
 potager:{n:'Potager',p:'potager',m:2},
};
const PAL={blanc:'#f2f0ec',creme:'#ece0c8',beige:'#d8c6a6',sable:'#cfb38a',ocre:'#d49a4a',terracotta:'#b85c3c',rouge:'#a52a2a',bordeaux:'#5e1f2a',rose:'#e2a9a4',poudre:'#ecc8c0',violet:'#6b4f7a',bleuC:'#a7c0d8',bleu:'#3d6a99',nuit:'#1e2c45',canard:'#1f5e62',sauge:'#9fb39a',vert:'#3f6b45',olive:'#7a7a44',jaune:'#e2bd4a',orange:'#d9762b',gris:'#a3a6a9',grisF:'#5f6368',anthr:'#33373c',noir:'#151618',brun:'#6b4630',cognac:'#9a5a2e'};
const PALK=Object.keys(PAL);

const MC={},emissiveMats=[];let NIGHT=0;
function stdTex(o,hex){const dir=o.fi?'in/':'';const file=o.fi||o.f;const lazy=!!o.fi;
 let map,nm=null;if(o.p){map=ptex(o.p,o.m)}else{map=TX(dir+file+'_d.jpg',o.m,true,lazy);nm=TX(dir+file+'_n.jpg',o.m,false,lazy)}
 const P=o.cc?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial;
 const m=new P({map,normalMap:nm,roughness:o.ro!=null?o.ro:.9,metalness:o.metal?.55:0,color:hex?lin(hex):o.col?lin(o.col):0xffffff});
 if(nm&&o.ns)m.normalScale=new THREE.Vector2(o.ns,o.ns);
 if(o.cc){m.clearcoat=o.cc;m.clearcoatRoughness=.25}
 return m}
function waveN(){if(waveN.t)return waveN.t;const N=256,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N),h=new Float32Array(N*N),R=rng(9);const W=[];for(let i=0;i<14;i++)W.push([((R()*6)|0)+1,((R()*6)|0)-3,R()*6.28,.4+R()]);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0;for(const [a,b,p,am] of W)v+=Math.sin((a*x+b*y)/N*6.283+p)*am/(a+Math.abs(b));h[y*N+x]=v}
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N],dy=h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x];let nx=-dx*6,ny=-dy*6,nz=1;const l=Math.hypot(nx,ny,nz);const i=(y*N+x)*4;im.data[i]=(nx/l*.5+.5)*255;im.data[i+1]=(ny/l*.5+.5)*255;im.data[i+2]=(nz/l*.5+.5)*255;im.data[i+3]=255}
 g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(.35,.35);return waveN.t=t}
function MAT(key){if(MC[key])return MC[key];const s=key.split(':'),t=s[0],a=s[1],b=s[2];let m;
 if(t==='fin')m=stdTex(FIN[a]||FIN.peinture,b||(FIN[a]&&FIN[a].dc));
 else if(t==='flo')m=stdTex(FLO[a]||FLO.parquet,b||(FLO[a]&&FLO[a].dc));
 else if(t==='roof')m=stdTex(ROOFS[a]||ROOFS.tuiles,b);
 else if(t==='ter'){m=stdTex(TER[a]||TER.herbe);m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-2}
 else if(t==='trim')m=new THREE.MeshStandardMaterial({color:lin(a||'#f4f4f2'),roughness:.4});
 else if(t==='paint')m=new THREE.MeshStandardMaterial({color:lin(a),roughness:.45});
 else if(t==='lacq')m=new THREE.MeshPhysicalMaterial({color:lin(a),roughness:.25,clearcoat:.8,clearcoatRoughness:.1});
 else if(t==='metal')m=new THREE.MeshStandardMaterial({color:lin(a||'#8d9196'),roughness:.32,metalness:.9});
 else if(t==='glass')m=new THREE.MeshPhysicalMaterial({color:lin('#a9c4cf'),roughness:.02,metalness:0,transparent:true,opacity:.22,envMapIntensity:2,clearcoat:1,depthWrite:false,side:THREE.DoubleSide});
 else if(t==='water'){m=new THREE.MeshPhysicalMaterial({color:lin('#178fae'),roughness:.04,metalness:.05,clearcoat:1,clearcoatRoughness:.02,transparent:true,opacity:.7,envMapIntensity:2.4,depthWrite:false,normalMap:waveN(),normalScale:new THREE.Vector2(.35,.35)})}
 else if(t==='poolTile')m=new THREE.MeshStandardMaterial({map:ptex('eau',1.2),roughness:.3});
 else if(t==='hedge')m=new THREE.MeshStandardMaterial({map:ptex('haie',1.4),roughness:.95});
 else if(t==='grille')m=new THREE.MeshStandardMaterial({map:ctex(canvas(256,256,PROC.grille),true,[1/.6,1/.6]),alphaTest:.5,side:THREE.DoubleSide,roughness:.6,metalness:.4});
 else if(t==='ceil')m=new THREE.MeshStandardMaterial({color:lin('#f1efea'),roughness:.95});
 else if(t==='ghost')m=new THREE.MeshBasicMaterial({color:a==='bad'?0xff4a3a:0x3dffa0,transparent:true,opacity:.38,depthWrite:false});
 else if(t==='line')m=new THREE.MeshBasicMaterial({color:lin(a||'#ffffff'),transparent:true,opacity:.55,depthWrite:false});
 else if(typeof IMAT==='function')m=IMAT(t,a,b);
 if(!m)m=new THREE.MeshStandardMaterial({color:0xff00ff});
 MC[key]=m;return m}

/* ---------- geometry helpers (UV in metres) ---------- */
function G(){return{p:[],n:[],u:[]}}
function tri(a,p0,p1,p2,n,u0,u1,u2){a.p.push(...p0,...p1,...p2);a.n.push(...n,...n,...n);a.u.push(...u0,...u1,...u2)}
function quad(a,p0,p1,p2,p3,u0,u1,u2,u3){const e1=[p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]],e2=[p2[0]-p0[0],p2[1]-p0[1],p2[2]-p0[2]];let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const l=Math.hypot(...n)||1;n=n.map(v=>v/l);tri(a,p0,p1,p2,n,u0,u1,u2);tri(a,p0,p2,p3,n,u0,u2,u3)}
function toGeo(a){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(a.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(a.u,2));return g}
function boxW(w,h,d,o={}){const a=G(),x=w/2,z=d/2,vo=o.vo||0,uo=o.uo||0;
 quad(a,[-x,0,z],[x,0,z],[x,h,z],[-x,h,z],[uo,vo],[uo+w,vo],[uo+w,vo+h],[uo,vo+h]);
 quad(a,[x,0,-z],[-x,0,-z],[-x,h,-z],[x,h,-z],[-uo-w,vo],[-uo,vo],[-uo,vo+h],[-uo-w,vo+h]);
 if(o.ends!==false){quad(a,[x,0,z],[x,0,-z],[x,h,-z],[x,h,z],[0,vo],[d,vo],[d,vo+h],[0,vo+h]);
 quad(a,[-x,0,-z],[-x,0,z],[-x,h,z],[-x,h,-z],[0,vo],[d,vo],[d,vo+h],[0,vo+h])}
 if(o.top!==false)quad(a,[-x,h,z],[x,h,z],[x,h,-z],[-x,h,-z],[uo-x,z],[uo+x,z],[uo+x,-z],[uo-x,-z]);
 if(o.bottom)quad(a,[-x,0,-z],[x,0,-z],[x,0,z],[-x,0,z],[-x,-z],[x,-z],[x,z],[-x,z]);
 return toGeo(a)}
function plane(w,d,uo=0,vo=0){const a=G(),x=w/2,z=d/2;quad(a,[-x,0,z],[x,0,z],[x,0,-z],[-x,0,-z],[uo-x,vo+z],[uo+x,vo+z],[uo+x,vo-z],[uo-x,vo-z]);return toGeo(a)}
class Parts{constructor(){this.m={}}put(k,g,M){if(M)g.applyMatrix4(M);(this.m[k]||(this.m[k]=[])).push(g)}
 build(group,o={}){for(const k in this.m){const ms=new THREE.Mesh(merge(this.m[k]),MAT(k));ms.castShadow=o.cast!==false&&!k.startsWith('ter')&&!k.startsWith('glass')&&!k.startsWith('water');ms.receiveShadow=true;ms.matrixAutoUpdate=false;if(o.ud)ms.userData=Object.assign({},o.ud);group.add(ms)}}}
function merge(list){let n=0;for(const g of list)n+=g.attributes.position.count;const P=new Float32Array(n*3),Nn=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;
 for(const g of list){const c=g.attributes.position.count;P.set(g.attributes.position.array,o*3);Nn.set(g.attributes.normal.array,o*3);if(g.attributes.uv)U.set(g.attributes.uv.array,o*2);o+=c;g.dispose()}
 const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.BufferAttribute(P,3));r.setAttribute('normal',new THREE.BufferAttribute(Nn,3));r.setAttribute('uv',new THREE.BufferAttribute(U,2));r.computeBoundingSphere();r.computeBoundingBox();return r}
const _q=new THREE.Quaternion(),_v=new THREE.Vector3(),_Y=new THREE.Vector3(0,1,0),_e=new THREE.Euler();
function mat(x,y,z,ry=0,sx=1,sy=1,sz=1){_q.setFromAxisAngle(_Y,ry);return new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),_q,new THREE.Vector3(sx,sy,sz))}
function matE(x,y,z,rx,ry,rz){_q.setFromEuler(_e.set(rx||0,ry||0,rz||0,'YXZ'));return new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),_q,new THREE.Vector3(1,1,1))}
function disposeGroup(g){while(g.children.length){const o=g.children.pop();o.traverse(c=>{if(c.geometry&&!c.userData.shared)c.geometry.dispose()})}}

/* ---------- post FX ---------- */
function fxInit(){if(FX||!THREE.EffectComposer)return FX;try{const sz=RD.getDrawingBufferSize(new THREE.Vector2());
 const rt=new THREE.WebGLRenderTarget(sz.x,sz.y,{type:THREE.HalfFloatType,format:THREE.RGBAFormat});
 const comp=new THREE.EffectComposer(RD,rt);const rp=new THREE.RenderPass(W,cam);comp.addPass(rp);
 const bloom=new THREE.UnrealBloomPass(new THREE.Vector2(sz.x/2,sz.y/2),.25,.45,.92);comp.addPass(bloom);
 const grade=new THREE.ShaderPass({uniforms:{tDiffuse:{value:null},res:{value:new THREE.Vector2(sz.x,sz.y)},night:{value:0},oled:{value:1}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 res;uniform float night,oled;varying vec2 vUv;
  float lu(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
  void main(){vec2 px=1./res;vec3 c=texture2D(tDiffuse,vUv).rgb;
   vec3 cn=texture2D(tDiffuse,vUv+vec2(0.,px.y)).rgb,cs=texture2D(tDiffuse,vUv-vec2(0.,px.y)).rgb,ce=texture2D(tDiffuse,vUv+vec2(px.x,0.)).rgb,cw=texture2D(tDiffuse,vUv-vec2(px.x,0.)).rgb;
   float ln=lu(cn),ls=lu(cs),le=lu(ce),lw=lu(cw),l=lu(c);
   float rg=max(max(max(ln,ls),max(le,lw)),l)-min(min(min(ln,ls),min(le,lw)),l);
   if(rg>.06){vec2 d=normalize(vec2(-(ln-ls),(le-lw))+1e-5)*px;c=mix(c,.5*(texture2D(tDiffuse,vUv+d).rgb+texture2D(tDiffuse,vUv-d).rgb),.55);}
   else{c+= (c-(cn+cs+ce+cw)*.25)*.45*oled;}
   c=pow(max(c,0.),vec3(1./2.2));
   float k=mix(.18,.3,oled);c=mix(c,c*c*(3.-2.*c),k);
   c=max(c-.018*oled,0.)/(1.-.018*oled);
   float L=lu(c);float sat=1.06+.1*oled;float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));sat+= .18*oled*(1.-(mx-mn));c=mix(vec3(L),c,sat);
   c+=vec3(.012,.005,-.01)*smoothstep(.5,1.,L)*(1.-night);
   vec2 q=vUv-.5;c*=1.-dot(q,q)*(night>.5?.75:.42);gl_FragColor=vec4(clamp(c,0.,1.),1.);}`});
 comp.addPass(grade);FX={comp,bloom,grade,rp};fxResize()}catch(e){console.warn(e);FX=null}return FX}
function fxResize(){if(!FX)return;const sz=RD.getDrawingBufferSize(new THREE.Vector2());FX.comp.setPixelRatio(1);FX.comp.setSize(sz.x,sz.y);FX.grade.uniforms.res.value.set(sz.x,sz.y)}
