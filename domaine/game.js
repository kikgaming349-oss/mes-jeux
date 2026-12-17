'use strict';
/* ===== Mon Domaine — jeu ===== */
const LH=3,SLAB=.12,WT=.2,GS=.5;
let D=null;
function blank(plot){return{v:1,plot:plot||40,walls:[],ops:[],flo:{},roofs:[],items:[],fences:[],ter:{},pools:[],nid:1}}
const nid=()=>D.nid++;
const UNDO=[];
function snap(){UNDO.push(JSON.stringify(D));if(UNDO.length>40)UNDO.shift()}
function undo(){if(!UNDO.length)return toast('Rien à annuler');D=JSON.parse(UNDO.pop());selId=0;rebuildAll();buildPanel();toast('Annulé')}
let saveT=0;function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(SKEY,JSON.stringify(D))}catch(e){toast('Sauvegarde impossible (mémoire pleine)')}},500)}
function load(){try{const d=JSON.parse(localStorage.getItem(SKEY)||'null');if(d&&d.v===1){D=Object.assign(blank(d.plot),d);return true}}catch(e){}return false}

/* ---------- scene groups ---------- */
const grp=n=>{const g=new THREE.Group();g.name=n;W.add(g);return g};
const gWalls=grp('walls'),gFlo=grp('floors'),gRoof=grp('roofs'),gItems=grp('items'),gFence=grp('fences'),gTer=grp('ter'),gPool=grp('pools'),gWorld=grp('world'),gGhost=grp('ghost'),gHelp=grp('help');
let VL=0,wallsLow=false,roofsOn=true,walk=false;

/* ---------- trees material ---------- */
const T_TREES=TL.load('tex/trees.webp');T_TREES.encoding=THREE.sRGBEncoding;T_TREES.anisotropy=4;
let _treeMat=null;function TREEMAT(){if(_treeMat)return _treeMat;_treeMat=new THREE.MeshStandardMaterial({map:T_TREES,alphaTest:.5,side:THREE.DoubleSide,roughness:1});
 _treeMat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;')};return _treeMat}
const treeDepth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:T_TREES,alphaTest:.5});
const SKY={day:TL.load('tex/sky_day.jpg'),sun:TL.load('tex/sky_sun.jpg')};for(const k in SKY){SKY[k].mapping=THREE.EquirectangularReflectionMapping;SKY[k].encoding=THREE.sRGBEncoding}

/* ---------- openings ---------- */
const OPT={
 fenetre:{n:'Fenêtre',ic:'🪟',w:1.2,h:1.35,s:.95,mul:1},
 grande:{n:'Grande fenêtre',ic:'🪟',w:1.8,h:1.6,s:.6,mul:1},
 petite:{n:'Petite fenêtre',ic:'◽',w:.6,h:.6,s:1.5},
 haute:{n:'Fenêtre bandeau',ic:'▭',w:2.4,h:.5,s:1.7},
 portefen:{n:'Porte-fenêtre',ic:'🚪',w:1.4,h:2.15,s:0,pass:1,mul:1},
 baie:{n:'Baie vitrée',ic:'🔲',w:2.8,h:2.2,s:0,pass:1,slide:1},
 vitre:{n:'Mur vitré',ic:'⬜',w:3.6,h:2.6,s:.05,fix:1},
 porte:{n:'Porte intérieure',ic:'🚪',w:.9,h:2.1,s:0,pass:1,door:1},
 entree:{n:'Porte d’entrée',ic:'🚪',w:1.05,h:2.25,s:0,pass:1,door:2},
 arche:{n:'Passage ouvert',ic:'⛩️',w:1.2,h:2.2,s:0,pass:1,open:1},
 garage:{n:'Porte de garage',ic:'🚗',w:2.6,h:2.2,s:0,gar:1}};

/* ---------- helpers ---------- */
const wById=id=>D.walls.find(w=>w.id===id);
function wInfo(w){const dx=w.b[0]-w.a[0],dz=w.b[1]-w.a[1],L=Math.hypot(dx,dz)||1e-6,tx=dx/L,tz=dz/L;return{L,tx,tz,nx:-tz,nz:tx,ry:Math.atan2(-tz,tx)}}
const base=l=>l*LH;
const cellKey=(l,x,z)=>l+':'+Math.floor(x/GS)+':'+Math.floor(z/GS);
const hasFloor=(l,x,z)=>!!D.flo[cellKey(l,x,z)];
function floorY(l,x,z){if(l>0)return base(l)+SLAB;return hasFloor(0,x,z)?SLAB:0}
function opsOf(w){return D.ops.filter(o=>o.w===w.id).map(o=>{const t=OPT[o.t]||OPT.fenetre;return{o,t,u0:o.u-t.w/2,u1:o.u+t.w/2,y0:SLAB+t.s,y1:SLAB+t.s+t.h}}).sort((a,b)=>a.u0-b.u0)}
function fitOp(w,type,u,ignore){const t=OPT[type],I=wInfo(w);if(t.w>I.L-.25)return null;u=clamp(u,t.w/2+.12,I.L-t.w/2-.12);const h=w.h;if(SLAB+t.s+t.h>h-.05)return null;
 for(const q of opsOf(w)){if(q.o.id===ignore)continue;if(u+t.w/2>q.u0-.12&&u-t.w/2<q.u1+.12)return null}return u}

/* ---------- WALLS ---------- */
function rebuildWalls(){disposeGroup(gWalls);const P=new Parts(),PO=new Parts();
 for(const w of D.walls){if(w.l>topL())continue;const I=wInfo(w),b0=base(w.l);let H=w.h;if(wallsLow&&w.l===VL&&!walk)H=Math.min(H,1.05);
  const ops=opsOf(w),e=WT/2-.002;const pieces=[];let cur=-e;
  for(const q of ops){if(q.u0>cur)pieces.push([cur,q.u0,0,H]);if(q.y0>.01)pieces.push([q.u0,q.u1,0,Math.min(q.y0,H)]);if(q.y1<H)pieces.push([q.u0,q.u1,q.y1,H]);cur=q.u1}
  pieces.push([cur,I.L+e,0,H]);
  for(const [s,f,y0,y1] of pieces){if(f-s<.005||y1-y0<.005)continue;const len=f-s,uc=(s+f)/2;
   for(const side of[1,-1]){const fin=side>0?w.fa:w.fb;const g=boxW(len,y1-y0,WT/2,{uo:s,vo:b0+y0});
    const off=side*WT/4;P.put('fin:'+fin,g,mat(w.a[0]+I.tx*uc+I.nx*off,b0+y0,w.a[1]+I.tz*uc+I.nz*off,I.ry))}}
  if(w.l===0&&H>=1)for(const side of[1,-1]){const mx=(w.a[0]+w.b[0])/2+I.nx*side*.45,mz=(w.a[1]+w.b[1])/2+I.nz*side*.45;if(hasFloor(0,mx,mz))continue;
   for(const [s0,f,y0] of pieces){if(y0>.01||f-s0<.02)continue;const uc=(s0+f)/2,off=side*(WT/2+.012);P.put('fin:beton:#8f8b84',boxW(f-s0+(s0<0||f>I.L?.024:0),.32,.024,{uo:s0}),mat(w.a[0]+I.tx*uc+I.nx*off,0,w.a[1]+I.tz*uc+I.nz*off,I.ry))}}
  for(const q of ops)buildOpening(PO,w,I,q,H)}
 P.build(gWalls,{ud:{kind:'wall'}});PO.build(gWalls,{ud:{kind:'op'}});shadowDirty()}
function extSide(w,I,u){const pA=[w.a[0]+I.tx*u+I.nx*.45,w.a[1]+I.tz*u+I.nz*.45],pB=[w.a[0]+I.tx*u-I.nx*.45,w.a[1]+I.tz*u-I.nz*.45];const a=hasFloor(w.l,pA[0],pA[1]),b=hasFloor(w.l,pB[0],pB[1]);return a&&!b?-1:1}
function buildOpening(P,w,I,q,H){const {o,t}=q,b0=base(w.l),c=o.c||'#f4f4f2',fk='trim:'+c;
 const put=(k,g,u,y,n,ry=0)=>P.put(k,g,mat(w.a[0]+I.tx*u+I.nx*n,b0+y,w.a[1]+I.tz*u+I.nz*n,I.ry+ry));
 const W_=t.w,y0=q.y0,y1=Math.min(q.y1,H),u=o.u;if(y1<=y0+.02){return}
 const fd=WT+.05,fw=.06;
 if(!t.open){put(fk,boxW(fw,y1-y0,fd),u-W_/2+fw/2,y0,0);put(fk,boxW(fw,y1-y0,fd),u+W_/2-fw/2,y0,0);if(y1>=q.y1-.001)put(fk,boxW(W_,fw,fd),u,y1-fw,0);if(t.s>0)put(fk,boxW(W_,fw,fd),u,y0,0)}
 else{put('fin:'+w.fa,boxW(W_,.02,WT),u,y1-.02,0)}
 const ex=extSide(w,I,u);
 if(t.s>0&&y0>SLAB){put('trim:#d8d4cc',boxW(W_+.12,.05,.14),u,y0-.04,ex*(WT/2+.05));put('trim:#e6e3dc',boxW(W_,.03,.06),u,y0,-ex*(WT/2))}
 if(t.mul||t.fix||t.s>0&&!t.door){const gh=y1-y0-.12;if(gh>0){put('glass',boxW(W_-.12,gh,.012,{top:false}),u,y0+.06,0);
   if(t.mul&&W_>.9){put(fk,boxW(.05,gh,.06),u,y0+.06,0)}
   if(t.fix){for(let k=1;k<Math.round(W_/1.2);k++)put(fk,boxW(.05,gh,.06),u-W_/2+k*W_/Math.round(W_/1.2),y0+.06,0)}
   if(o.v&&!t.pass&&W_<2.2){const vc='paint:'+(o.vc||'#3d6a99');for(const s of[-1,1])put(vc,boxW(W_/2,y1-y0,.04),u+s*(W_*.75+.03),y0,ex*(WT/2+.04))}}}
 if(t.slide){const gh=y1-y0-.1;for(const s of[-1,1]){put(fk,boxW(W_/2+.02,.05,.06),u+s*W_/4,y0+.03,s*.035);put(fk,boxW(W_/2+.02,.05,.06),u+s*W_/4,y1-.08,s*.035);put(fk,boxW(.05,gh,.06),u+s*(W_/2-.06),y0+.05,s*.035);put('glass',boxW(W_/2-.04,gh-.04,.012,{top:false}),u+s*W_/4,y0+.06,s*.035)}}
 if(t.door){const lw=W_-.12,lh=y1-y0-.05;const dk=t.door===2?'lacq:'+(o.dc||'#2b3a4a'):'lacq:'+(o.dc||'#f4f2ee');const hx=u-W_/2+.06;const ang=-1.2;
  const g=boxW(lw,lh,.045,{bottom:true});g.translate(lw/2,0,0);P.put(dk,g,mat(w.a[0]+I.tx*hx+I.nx*(-ex*.07),b0+y0+.01,w.a[1]+I.tz*hx+I.nz*(-ex*.07),I.ry+(-ex>0?-ang:ang)));
  const hd=new THREE.CylinderGeometry(.012,.012,.14,8).toNonIndexed();hd.rotateZ(Math.PI/2);hd.translate(lw-.1,1.0,.04*(-ex>0?1:-1));P.put('k:C',hd,mat(w.a[0]+I.tx*hx+I.nx*(-ex*.07),b0+y0+.01,w.a[1]+I.tz*hx+I.nz*(-ex*.07),I.ry+(-ex>0?-ang:ang)))}
 if(t.gar){const gh=y1-y0-.04;for(let k=0;k<6;k++)put('lacq:'+(o.dc||'#e9e9e6'),boxW(W_-.1,gh/6-.012,.05),u,y0+.02+k*gh/6,ex*.04)}}

/* ---------- FLOORS ---------- */
function rebuildFloors(){grassSoon();disposeGroup(gFlo);const P=new Parts(),PC=new Parts();const rows={};
 for(const k in D.flo){const [l,i,j]=k.split(':').map(Number);if(l>topL())continue;const rk=l+':'+j;(rows[rk]||(rows[rk]=[])).push([i,D.flo[k]])}
 for(const rk in rows){const [l,j]=rk.split(':').map(Number);const r=rows[rk].sort((a,b)=>a[0]-b[0]);let s=0;
  while(s<r.length){let e=s;while(e+1<r.length&&r[e+1][0]===r[e][0]+1&&r[e+1][1]===r[s][1])e++;const i0=r[s][0],i1=r[e][0]+1,m=r[s][1];
   const x0=i0*GS,x1=i1*GS,z0=j*GS,z1=z0+GS,cx=(x0+x1)/2,cz=(z0+z1)/2,w=x1-x0;const y=base(l);
   P.put('flo:'+m,plane(w,GS,cx,cz),mat(cx,y+SLAB,cz));P.put('flo:'+m,boxW(w,SLAB-.002,GS,{top:false}),mat(cx,y,cz));
   if(l>0){const c=plane(w,GS);c.rotateX(Math.PI);PC.put('ceil',c,mat(cx,y-.001,cz))}s=e+1}}
 P.build(gFlo,{ud:{kind:'floor'}});PC.build(gFlo,{cast:false});shadowDirty()}

/* ---------- TERRAIN PAINT ---------- */
function rebuildTer(){grassSoon();disposeGroup(gTer);const P=new Parts();const rows={};
 for(const k in D.ter){const [i,j]=k.split(':').map(Number);(rows[j]||(rows[j]=[])).push([i,D.ter[k]])}
 for(const j in rows){const r=rows[j].sort((a,b)=>a[0]-b[0]);let s=0;while(s<r.length){let e=s;while(e+1<r.length&&r[e+1][0]===r[e][0]+1&&r[e+1][1]===r[s][1])e++;
  const x0=r[s][0],x1=r[e][0]+1,cx=(x0+x1)/2,cz=+j+.5;P.put('ter:'+r[s][1],plane(x1-x0,1,cx,cz),mat(cx,.012,cz));s=e+1}}
 P.build(gTer,{cast:false})}

/* ---------- ROOFS ---------- */
function roofGeo(r){const P=new Parts();let w=Math.abs(r.x1-r.x0),d=Math.abs(r.z1-r.z0);const cx=(r.x0+r.x1)/2,cz=(r.z0+r.z1)/2,top=base(r.l)+LH;
 const rot=(r.dir||0)%2===1;if(rot)[w,d]=[d,w];const flipS=(r.dir||0)>=2;
 const M0=mat(cx,top,cz,(rot?Math.PI/2:0)+(flipS?Math.PI:0));const rk='roof:'+r.m+(r.c?':'+r.c:''),gk='fin:'+(r.g||'enduit'),tk='trim:'+(r.tc||'#efede8');
 const ov=r.t==='plat'?0:.45,pt=(r.p||35)*Math.PI/180,tn=Math.tan(pt),A=w/2+ov,B=d/2+ov,drop=ov*tn;
 const a=G(),s=G(),ge=G();const cs=Math.cos(pt);
 if(r.t==='2p'||r.t==='4p'){const H=B*tn,rr=r.t==='4p'?Math.max(0,A-B):A;
  quad(a,[-A,-drop,B],[A,-drop,B],[rr,H-drop,0],[-rr,H-drop,0],[-A,0],[A,0],[rr,B/cs],[-rr,B/cs]);
  quad(a,[A,-drop,-B],[-A,-drop,-B],[-rr,H-drop,0],[rr,H-drop,0],[A,0],[-A,0],[-rr,B/cs],[rr,B/cs]);
  if(r.t==='4p'){tri(a,[A,-drop,B],[A,-drop,-B],[rr,H-drop,0],[NaN,NaN,NaN],[B,0],[-B,0],[0,(A-rr)/cs]);tri(a,[-A,-drop,-B],[-A,-drop,B],[-rr,H-drop,0],[NaN,NaN,NaN],[B,0],[-B,0],[0,(A-rr)/cs]);}
  else{const h=d/2*tn;for(const sx of[1,-1]){const x=sx*w/2;tri(ge,sx>0?[x,0,d/2]:[x,0,-d/2],sx>0?[x,0,-d/2]:[x,0,d/2],[x,h,0],[sx,0,0],[0,0],[d,0],[d/2,h])}
   for(const sx of[1,-1])for(const sz of[1,-1]){const x=sx*A,t=.2;const p0=[x,-drop-t,sz*B],p1=[x,H-drop-t,0],p2=[x,H-drop+.02,0],p3=[x,-drop+.02,sz*B];if(sx*sz>0)quad(s,p0,p1,p2,p3,[0,0],[1,0],[1,1],[0,1]);else quad(s,p1,p0,p3,p2,[0,0],[1,0],[1,1],[0,1])}}
  const sf=G();quad(sf,[-A,0,-B],[A,0,-B],[A,0,B],[-A,0,B],[0,0],[1,0],[1,1],[0,1]);P.put('ceil',toGeo(sf),M0);
  for(const sz of[1,-1])P.put(tk,boxW(2*A,drop+.16,.04),mat(0,-drop-.16,sz*B).premultiply(M0));if(r.t==='4p')for(const sx of[1,-1])P.put(tk,boxW(.04,drop+.16,2*B),mat(sx*A,-drop-.16,0).premultiply(M0))}
 else if(r.t==='1p'){const H=2*B*tn;quad(a,[-A,-drop,B],[A,-drop,B],[A,H-drop,-B],[-A,H-drop,-B],[-A,0],[A,0],[A,2*B/cs],[-A,2*B/cs]);
  const hh=d*tn;for(const sx of[1,-1]){const x=sx*w/2;tri(ge,sx>0?[x,0,d/2]:[x,0,-d/2],sx>0?[x,0,-d/2]:[x,0,d/2],sx>0?[x,hh,-d/2]:[x,0,-d/2],[sx,0,0],[0,0],[d,0],[d,hh]);if(sx<0)tri(ge,[x,0,-d/2],[x,0,d/2],[x,hh,-d/2],[-1,0,0],[d,0],[0,0],[d,hh])}
  quad(ge,[w/2,0,-d/2],[-w/2,0,-d/2],[-w/2,hh,-d/2],[w/2,hh,-d/2],[0,0],[w,0],[w,hh],[0,hh]);
  const sf=G();quad(sf,[-A,0,-B],[A,0,-B],[A,0,B],[-A,0,B],[0,0],[1,0],[1,1],[0,1]);P.put('ceil',toGeo(sf),M0);P.put(tk,boxW(2*A,drop+.18,.04),mat(0,-drop-.18,B).premultiply(M0))}
 else{quad(a,[-w/2,.02,d/2],[w/2,.02,d/2],[w/2,.02,-d/2],[-w/2,.02,-d/2],[-w/2,d/2],[w/2,d/2],[w/2,-d/2],[-w/2,-d/2]);
  P.put(gk,boxW(w+.2,.45,.2),mat(0,0,d/2).premultiply(M0));P.put(gk,boxW(w+.2,.45,.2),mat(0,0,-d/2).premultiply(M0));P.put(gk,boxW(.2,.45,d),mat(w/2,0,0).premultiply(M0));P.put(gk,boxW(.2,.45,d),mat(-w/2,0,0).premultiply(M0));
  const sl=boxW(w,SLAB,d,{top:false,bottom:true});P.put('ceil',sl,mat(0,-SLAB+.02,0).premultiply(M0))}
 // fix normals of tris made with null normal
 for(const A_ of[a]){for(let i=0;i<A_.n.length;i+=9){if(A_.n[i]==null||Number.isNaN(A_.n[i])){const p=A_.p;const v0=[p[i],p[i+1],p[i+2]],v1=[p[i+3],p[i+4],p[i+5]],v2=[p[i+6],p[i+7],p[i+8]];const e1=[v1[0]-v0[0],v1[1]-v0[1],v1[2]-v0[2]],e2=[v2[0]-v0[0],v2[1]-v0[1],v2[2]-v0[2]];let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const l=Math.hypot(...n)||1;for(let k=0;k<3;k++){A_.n[i+k*3]=n[0]/l;A_.n[i+k*3+1]=n[1]/l;A_.n[i+k*3+2]=n[2]/l}}}}
 if(a.p.length)P.put(rk,toGeo(a),M0);if(ge.p.length)P.put(gk,toGeo(ge),M0);if(s.p.length)P.put(tk,toGeo(s),M0);
 if(r.ch&&r.t!=='plat'){const h=(r.t==='1p'?d:d/2)*tn;P.put('fin:brique',boxW(.7,h+1.1,.7),mat(w*.25,0,-d*.15).premultiply(M0));P.put('trim:#9a9a96',boxW(.85,.12,.85),mat(w*.25,h+1.1,-d*.15).premultiply(M0))}
 if(r.sol&&r.t!=='plat'){const H=B*tn;for(let i=0;i<Math.floor(w/1.1);i++){const g=boxW(1,.04,1.7);const m=mat(-w/2+.6+i*1.1,B*.45*tn-drop+.12,B*.55).multiply(matE(0,0,0,pt,0,0));P.put('k:Sol',g,m.premultiply(M0))}}
 return P}
function topL(){return walk||(TOOL==='vue'&&!wallsLow)?99:VL}
function rebuildRoofs(){disposeGroup(gRoof);if(!roofsOn&&!walk){shadowDirty();return}
 for(const r of D.roofs){if(r.l>topL())continue;if(r.l>=VL+1&&!walk&&wallsLow)continue;const P=roofGeo(r);P.build(gRoof,{ud:{kind:'roof',id:r.id}})}
 shadowDirty()}

/* ---------- FENCES ---------- */
const FEN={bois:{n:'Bois',dc:'#b89670'},blanche:{n:'Barrière blanche',dc:'#f2f0ec'},palissade:{n:'Palissade',dc:'#b08d66'},grillage:{n:'Grillage',dc:'#2c3a2f'},fer:{n:'Fer forgé',dc:'#151618'},verre:{n:'Verre',dc:'#e4e6e8'},muret:{n:'Muret pierre',dc:''},mur:{n:'Mur enduit',dc:'#e8e2d4'},haie:{n:'Haie',dc:''},bambou:{n:'Brise-vue',dc:'#b9a77a'}};
function gateCuts(f,I){const cuts=[];for(const it of D.items){const df=ITEMS[it.t];if(!df||!df.gate)continue;const rx=it.x-f.a[0],rz=it.z-f.a[1];const u=rx*I.tx+rz*I.tz,v=rx*I.nx+rz*I.nz;if(Math.abs(v)<.4&&u>-df.w/2&&u<I.L+df.w/2)cuts.push([u-df.w/2,u+df.w/2])}return cuts.sort((a,b)=>a[0]-b[0])}
function fenceSpans(f){const I=wInfo(f),cuts=gateCuts(f,I);const sp=[];let cur=0;for(const [a,b] of cuts){if(a>cur)sp.push([cur,Math.min(a,I.L)]);cur=Math.max(cur,b)}if(cur<I.L)sp.push([cur,I.L]);return{I,sp}}
function rebuildFences(){disposeGroup(gFence);const P=new Parts();
 for(const f of D.fences){const {I,sp}=fenceSpans(f);const c=f.c||FEN[f.t].dc;
  const put=(k,g,u,y,n=0,ry=0)=>P.put(k,g,mat(f.a[0]+I.tx*u+I.nx*n,y,f.a[1]+I.tz*u+I.nz*n,I.ry+ry));
  for(const [s,e] of sp){const L=e-s,uc=(s+e)/2;if(L<.05)continue;const posts=Math.max(1,Math.round(L/2));
   const postAt=fn=>{for(let k=0;k<=posts;k++)fn(s+k*L/posts)};
   switch(f.t){
    case 'bois':postAt(u=>put('fin:bardage:'+c,boxW(.1,1.25,.1),u,0));for(const y of[.25,.6,.95])put('fin:bardage:'+c,boxW(L,.12,.04,{uo:s}),uc,y,.06);break;
    case 'blanche':postAt(u=>put('paint:'+c,boxW(.09,1.1,.09),u,0));for(const y of[.25,.75])put('paint:'+c,boxW(L,.07,.03),uc,y,.05);for(let u=s+.07;u<e;u+=.16)put('paint:'+c,boxW(.075,.95,.022),u,.05,.075);break;
    case 'palissade':postAt(u=>put('fin:bardage:'+c,boxW(.12,1.85,.12),u,0));for(let u=s+.07;u<e;u+=.145)put('fin:bardage:'+c,boxW(.14,1.75,.025,{uo:u}),u,.05,.07);break;
    case 'grillage':postAt(u=>put('metal:'+c,boxW(.05,1.55,.05),u,0));{const g=boxW(L,1.45,.005,{uo:s,ends:false,top:false});put('grille',g,uc,.05,0)}break;
    case 'fer':postAt(u=>put('metal:'+c,boxW(.07,1.6,.07),u,0));for(const y of[.15,1.35])put('metal:'+c,boxW(L,.04,.03),uc,y);for(let u=s+.06;u<e;u+=.13){put('metal:'+c,boxW(.018,1.45,.018),u,.05);put('metal:'+c,boxW(.04,.08,.04),u,1.5)}break;
    case 'verre':postAt(u=>put('k:C',boxW(.05,1.15,.05),u,0));put('glass',boxW(L-.08,1,.012,{top:false}),uc,.1);put('k:C',boxW(L,.04,.05),uc,1.12);break;
    case 'muret':put('fin:moellon',boxW(L,.75,.32,{uo:s}),uc,0);put('fin:parement',boxW(L+.04,.06,.38,{uo:s}),uc,.75);break;
    case 'mur':put('fin:enduit:'+c,boxW(L,1.9,.2,{uo:s}),uc,0);put('trim:#e8e6e0',boxW(L+.02,.06,.26),uc,1.9);break;
    case 'haie':put('hedge',boxW(L,1.7,.7,{uo:s}),uc,0);break;
    case 'bambou':postAt(u=>put('metal:#2a2a2a',boxW(.05,1.8,.05),u,0));{const R=rng(f.id);for(let u=s+.02;u<e;u+=.035)put('paint:'+c,boxW(.03,1.7+R()*.08,.03),u,.03,.04)}break}}}
 P.build(gFence,{ud:{kind:'fence'}});shadowDirty()}

/* ---------- POOLS ---------- */
function rebuildPools(){grassSoon();disposeGroup(gPool);const P=new Parts();
 for(const p of D.pools){const x0=Math.min(p.x0,p.x1),x1=Math.max(p.x0,p.x1),z0=Math.min(p.z0,p.z1),z1=Math.max(p.z0,p.z1),w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;
  P.put('poolTile',plane(w,d,cx,cz),mat(cx,.02,cz));P.put('water',plane(w,d,cx,cz),mat(cx,.07,cz));const m='flo:'+(p.m||'dalles'),y=SLAB+.02;
  P.put(m,boxW(w+.8,y,.4,{uo:cx}),mat(cx,0,z1+.2));P.put(m,boxW(w+.8,y,.4,{uo:cx}),mat(cx,0,z0-.2));P.put(m,boxW(.4,y,d,{uo:cz}),mat(x1+.2,0,cz));P.put(m,boxW(.4,y,d,{uo:cz}),mat(x0-.2,0,cz));
  for(const s of[-.15,.15])P.put('k:C',new THREE.TorusGeometry(.35,.02,6,12,Math.PI).toNonIndexed(),mat(x1-.5+s*2,.1,z0+.05).multiply(matE(0,0,0,0,Math.PI/2,0)))}
 P.build(gPool,{ud:{kind:'pool'}})}

/* ---------- ITEMS ---------- */
const PROTO={};
function slotKey(def,it,s){if(s==='A'){const c=it.c||def.dc||'#a0a0a0',m=it.m||def.dm;switch(def.mk){case 'fab':return 'fab:'+(m||'lin')+':'+c;case 'wood':return 'wood:'+(m||'chene');case 'paint':return 'paint:'+c;case 'lacq':return 'lacq:'+c;case 'metal':return 'metal:'+c;case 'ceram':return 'ceram:'+c;case 'rug':return 'rug:'+(m||'tapis')+':'+c;case 'art':return 'art:'+(m||'1');default:return 'k:Wt'}}
 if(s==='B'){if(def.w2==='top')return it.w2==='MbN'?'k:MbN':it.w2&&it.w2.startsWith('wood')?it.w2:it.w2==='beton'?'flo:beton':'k:Mb';return 'wood:'+(it.w2||def.dw||'chene')}
 if(s==='G')return 'glass';if(s==='Wa')return 'water';if(s.includes(':'))return s;return 'k:'+s}
function proto(it){const def=ITEMS[it.t];const key=it.t+'|'+(it.c||'')+'|'+(it.m||'')+'|'+(it.w2||'');if(PROTO[key])return PROTO[key];
 const b=new IB(s=>slotKey(def,it,s));def.f(b);const parts=[];for(const k in b.parts){const g=merge(b.parts[k]);parts.push({g,k})}
 return PROTO[key]={parts,lights:b.lights}}
function itemMesh(it){const def=ITEMS[it.t];if(!def)return null;const pr=proto(it);const g=new THREE.Group();
 for(const p of pr.parts){const ms=new THREE.Mesh(p.g,MAT(p.k));ms.userData={shared:true,item:it.id};ms.castShadow=!def.flat&&!p.k.startsWith('glass')&&!p.k.startsWith('water');ms.receiveShadow=true;if(p.k.startsWith('k:Tree'))ms.customDepthMaterial=treeDepth;g.add(ms)}
 g.position.set(it.x,it.y,it.z);g.rotation.y=it.r||0;g.userData={item:it.id};return g}
function rebuildItems(){while(gItems.children.length)gItems.remove(gItems.children[0]);
 for(const it of D.items){if(it.l>topL())continue;const m=itemMesh(it);if(m)gItems.add(m)}
 updSel();shadowDirty();updLights()}

/* ---------- WORLD (nature autour) ---------- */
let ground=null,TI=[];
function buildWorld(){disposeGroup(gWorld);const plot=D.plot,H=plot/2;
 const gt=TER.herbe;const g=new THREE.PlaneGeometry(5000,5000);g.rotateX(-Math.PI/2);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*5000,uv.getY(i)*5000);
 const mt=new THREE.MeshStandardMaterial({map:TX(gt.f+'_d.jpg',3),normalMap:TX(gt.f+'_n.jpg',3,false),roughness:1,color:lin('#84ab6c')});
 mt.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','vec4 texelColor=mix(texture2D(map,vUv),texture2D(map,vUv*.13+.3),.45);texelColor=mapTexelToLinear(texelColor);float pn=texture2D(map,vUv*.021+.7).g;texelColor.rgb*=mix(vec3(.84,.94,.84),vec3(1.06,1.03,.9),smoothstep(.12,.42,pn));diffuseColor*=texelColor;')};
 ground=new THREE.Mesh(g,mt);ground.receiveShadow=true;gWorld.add(ground);
 // road in front
 const rz=H+9,P=new Parts();P.put('k:Asph',plane(5000,7,0,rz),mat(0,.02,rz));for(let x=-400;x<400;x+=6)P.put('line:#f2f0e6',plane(3,.14),mat(x,.03,rz));
 P.put('ter:gravier',plane(5000,1.2,0,rz-4.1),mat(0,.015,rz-4.1));P.put('ter:gravier',plane(5000,1.2,0,rz+4.1),mat(0,.015,rz+4.1));
 // plot stakes
 for(const [x,z] of[[-H,-H],[H,-H],[-H,H],[H,H]])P.put('fin:bois:#8a6a4a',boxW(.1,.6,.1),mat(x,0,z));
 // lake
 const lk=new THREE.CircleGeometry(70,48).toNonIndexed();lk.rotateX(-Math.PI/2);const sh=new THREE.CircleGeometry(78,48).toNonIndexed();sh.rotateX(-Math.PI/2);
 P.put('ter:sable',sh,mat(-H-110,.01,-H-90));P.put('k:Lake',lk,mat(-H-110,.04,-H-90));
 P.build(gWorld,{cast:false});
 // hills
 const RA=140,RR=24,pos=[],cl=[],id=[],c=new THREE.Color();
 for(let j=0;j<=RR;j++){const r=900*Math.pow(4,j/RR);for(let i=0;i<=RA;i++){const a=i/RA*6.283,x=Math.cos(a)*r,z=Math.sin(a)*r,k=clamp((r-950)/1200,0,1);
  const n=Math.sin(a*5.3+1.7)*.5+Math.sin(a*11.1)*.3+Math.sin(a*23.7+j)*.15;let h=k*(150+n*140+(r>2500?(3600-r)/1100*120:0))-2;pos.push(x,Math.max(-2,h),z);c.setRGB(.24,.31,.2).lerp(new THREE.Color(.5,.53,.58),clamp(h/420,0,.6));cl.push(c.r,c.g,c.b);
  if(j<RR&&i<RA){const q=j*(RA+1)+i;id.push(q,q+RA+1,q+1,q+1,q+RA+1,q+RA+2)}}}
 const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));hg.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));hg.setIndex(id);hg.computeVertexNormals();
 gWorld.add(new THREE.Mesh(hg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide})));
 // forest (instanced photo trees)
 TI.forEach(I=>{W.remove(I)});TI=[];const R=rng(77);const pts=[[],[]];
 for(let k=0;k<6500;k++){const a=R()*6.283,r=H+14+Math.pow(R(),.75)*760;const x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(z-rz)<9)continue;if(Math.hypot(x+H+110,z+H+90)<84)continue;if(r<H+60&&R()<.45)continue;pts[R()<.5?0:1].push([x,z,.75+R()*.7,R()*6])}
 const m4=new THREE.Matrix4(),col=new THREE.Color();
 const SEC=[];for(let v=0;v<2;v++)for(const p of pts[v]){const a=Math.atan2(p[1],p[0]),r=Math.hypot(p[0],p[1]);const k=v+':'+(((a+Math.PI)/(Math.PI*2)*12)|0)+':'+(r<H+120?0:r<H+330?1:2);(SEC[k]||(SEC[k]=[])).push(p)}
 for(const key in SEC){const v=+key[0],arr=SEC[key];const geo=crossGeo(5.5,11,v*.5);const I=new THREE.InstancedMesh(geo,TREEMAT(),arr.length);I.castShadow=true;I.customDepthMaterial=treeDepth;I.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(arr.length*3),3);
  const bb=new THREE.Box3();arr.forEach(([x,z,s,r],k)=>{_q.setFromAxisAngle(_Y,r);m4.compose(_v.set(x,-.3,z),_q,new THREE.Vector3(s,s*(.9+((r*7)%1)*.3),s));I.setMatrixAt(k,m4);col.setRGB(.66+(r%1)*.18,.7+((r*3)%1)*.18,.6+((r*5)%1)*.14);I.setColorAt(k,col);bb.expandByPoint(_v.set(x,0,z))});
  bb.min.y=-1;bb.max.y=16;bb.expandByScalar(5);geo.boundingSphere=bb.getBoundingSphere(new THREE.Sphere());W.add(I);TI.push(I)}
 // plot outline (build mode)
 disposeGroup(gHelp);const lp=new THREE.BufferGeometry().setFromPoints([[-H,-H],[H,-H],[H,H],[-H,H],[-H,-H]].map(([x,z])=>new THREE.Vector3(x,.05,z)));
 gHelp.add(new THREE.Line(lp,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.5})));
 const gridG=new THREE.GridHelper(plot,plot,0xffffff,0xffffff);gridG.material.transparent=true;gridG.material.opacity=.08;gridG.position.y=.03;gridG.name='grid';gHelp.add(gridG);
 // sun shadow area
 const s=sun.shadow.camera,ext=H+12;s.left=s.bottom=-ext;s.right=s.top=ext;s.updateProjectionMatrix();shadowDirty()}

/* ---------- grass blades ---------- */
let GRASS=null,grassT=0;
function grassSoon(){clearTimeout(grassT);grassT=setTimeout(rebuildGrass,250)}
function bladeGeo(){const P=[],I=[],C=[],N=[];const R=rng(5);
 for(let b=0;b<5;b++){const a=R()*6.283,ox=(R()-.5)*.09,oz=(R()-.5)*.09,h=.6+R()*.5,w=.012+R()*.01,lean=.08+R()*.18,ca=Math.cos(a),sa=Math.sin(a);const o=P.length/3;
  const pt=(x,y,z)=>P.push(ox+x*ca+z*sa,y,oz-x*sa+z*ca);pt(-w,0,0);pt(w,0,0);pt(w*.6,h*.55,lean*.4);pt(-w*.6,h*.55,lean*.4);pt(0,h,lean);
  C.push(.66,.66,.66,.66,.66,.66,.86,.86,.86,.86,.86,.86,.97,.97,.97);for(let k=0;k<5;k++)N.push(0,1,0);I.push(o,o+1,o+2,o,o+2,o+3,o+3,o+2,o+4)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);return g}
let _gMat=null;
function rebuildGrass(){if(GRASS){W.remove(GRASS);GRASS.children.forEach(c=>c.dispose());GRASS.userData.geo.dispose();GRASS=null}const dens=Q().gr||0;if(!dens||!D)return;
 const H=D.plot/2+8,R=rng(31),pools=D.pools.map(p=>[Math.min(p.x0,p.x1)-.45,Math.min(p.z0,p.z1)-.45,Math.max(p.x0,p.x1)+.45,Math.max(p.z0,p.z1)+.45]);
 const free=(x,z)=>{if(D.flo[cellKey(0,x,z)])return false;if(D.ter[Math.floor(x)+':'+Math.floor(z)])return false;for(const b of pools)if(x>b[0]&&x<b[2]&&z>b[1]&&z<b[3])return false;return true};
 const rz=D.plot/2+9;const N=Math.floor((2*H)*(2*H)*dens/2.2),pts=[];
 for(let k=0;k<N;k++){const x=(R()*2-1)*H,z=(R()*2-1)*H;if(Math.abs(z-rz)<4.8)continue;if(!free(x,z))continue;pts.push(x,z)}
 if(!_gMat){_gMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,envMapIntensity:.5,side:THREE.DoubleSide});}
 const CS=8,chunks={};for(let i=0;i<pts.length;i+=2){const k=Math.floor(pts[i]/CS)+':'+Math.floor(pts[i+1]/CS);(chunks[k]||(chunks[k]=[])).push(pts[i],pts[i+1])}
 const geo=bladeGeo();geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,0,0),CS*.75);GRASS=new THREE.Group();GRASS.userData.geo=geo;
 const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),sc=new THREE.Vector3(),col=new THREE.Color();
 const FL=[[.95,.95,.9],[.95,.82,.25],[.75,.55,.9],[.95,.5,.55]];
 for(const k in chunks){const cp=chunks[k],n=cp.length/2,[ci,cj]=k.split(':').map(Number),cx=(ci+.5)*CS,cz=(cj+.5)*CS;
  const I=new THREE.InstancedMesh(geo,_gMat,n);I.receiveShadow=true;I.position.set(cx,0,cz);I.updateMatrix();I.matrixAutoUpdate=false;
  for(let i=0;i<n;i++){const x=cp[i*2],z=cp[i*2+1];const patch=Math.sin(x*.23+1.3)*Math.cos(z*.19)+Math.sin(x*.07-z*.11)*.8;
   const h=.08+R()*.1+patch*.025;e.set((R()-.5)*.3,R()*6.283,(R()-.5)*.3);q.setFromEuler(e);const sw=1+R()*.8;sc.set(sw,Math.max(.04,h),sw);m4.compose(v.set(x-cx,0,z-cz),q,sc);I.setMatrixAt(i,m4);
   const fl=R()<.006;if(fl){const f=FL[(R()*4)|0];col.setRGB(f[0]*1.6,f[1]*1.6,f[2]*1.6)}else{const dry=clamp(.35+patch*.3+R()*.3,0,1);const vv=.9+R()*.2;col.setRGB(lerp(.2,.34,dry)*vv,lerp(.36,.38,dry)*vv,lerp(.12,.13,dry)*vv);}I.setColorAt(i,col)}
  I.userData.c=[cx,cz];GRASS.add(I)}
 W.add(GRASS);grassCull();dirty=2}
function grassCull(){if(!GRASS)return;const gd=Q().gd||0,px=cam.position.x,py=cam.position.y,pz=cam.position.z;for(const I of GRASS.children){const [x,z]=I.userData.c;I.visible=Math.hypot(x-px,py*1.6,z-pz)<gd+6}}
const _IM0=IMAT;IMAT=function(t,a,b){if(t==='k'&&a==='Asph')return new THREE.MeshStandardMaterial({map:TX('asphalt_02_d.jpg',6),normalMap:TX('asphalt_02_n.jpg',6,false),roughness:.9,color:lin('#9a9a9a')});
 if(t==='k'&&a==='Lake')return new THREE.MeshPhysicalMaterial({color:lin('#2c5d6e'),roughness:.04,metalness:.1,clearcoat:1,envMapIntensity:2});
 if(t==='k'&&a==='Sol')return new THREE.MeshPhysicalMaterial({color:lin('#1a2433'),roughness:.15,metalness:.4,clearcoat:1});return _IM0(t,a,b)};

function rebuildAll(){grassSoon();rebuildWalls();rebuildFloors();rebuildTer();rebuildRoofs();rebuildFences();rebuildPools();rebuildItems();save();updLvl();dirty=2}
function shadowDirty(){RD.shadowMap.needsUpdate=true;dirty=2}

/* ---------- lights for lamps (night) ---------- */
let LPOOL=[];
function initLights(){LPOOL.forEach(l=>W.remove(l));LPOOL=[];for(let i=0;i<Q().pl;i++){const l=new THREE.PointLight(0xffc98a,0,10,2);W.add(l);LPOOL.push(l)}}
function updLights(){if(!LPOOL.length)return;const src=[];for(const it of D.items){if(it.l>topL())continue;const def=ITEMS[it.t];if(!def||!def.light)continue;const [lx,ly,lz]=def.light;const c=Math.cos(it.r||0),s=Math.sin(it.r||0);src.push([it.x+lx*c+lz*s,it.y+ly,it.z-lx*s+lz*c])}
 const cx=walk?PL.x:CAM.tx,cz=walk?PL.z:CAM.tz;src.sort((a,b)=>Math.hypot(a[0]-cx,a[2]-cz)-Math.hypot(b[0]-cx,b[2]-cz));
 LPOOL.forEach((l,i)=>{const p=src[i];if(p&&NIGHT>.25){l.position.set(p[0],p[1],p[2]);l.intensity=1.7*NIGHT}else l.intensity=0});dirty=2}

/* ---------- sky ---------- */
let ENV={},curSky='';const nightCol=lin('#0a1222');
function rgbeTex(img,mx){const W=img.width,H=img.height/2,c=document.createElement('canvas');c.width=W;c.height=H*2;const g=c.getContext('2d');g.drawImage(img,0,0);const px=g.getImageData(0,0,W,H*2).data;
 const out=new Uint16Array(W*H*4),T=THREE.DataUtils.toHalfFloat;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,e=px[((y+H)*W+x)*4];const f=e?Math.pow(2,e-136):0;let r=Math.min(px[i]*f,mx),gg=Math.min(px[i+1]*f,mx),b=Math.min(px[i+2]*f,mx);
  const L=.2126*r+.7152*gg+.0722*b;r=L+(r-L)*.55;gg=L+(gg-L)*.55;b=L+(b-L)*.55;const o=((H-1-y)*W+x)*4;out[o]=T(r*1.02);out[o+1]=T(gg);out[o+2]=T(b*.97);out[o+3]=T(1)}
 const t=new THREE.DataTexture(out,W,H,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.encoding=THREE.LinearEncoding;t.needsUpdate=true;return t}
const HDR={};{const IL=new THREE.ImageLoader(LM);IL.load('tex/kloofendal_48d_partly_cloudy_puresky_rgbe.png',im=>HDR.day=im);IL.load('tex/qwantani_sunset_puresky_rgbe.png',im=>HDR.sun=im)}
function setupEnv(){for(const k of['day','sun']){let src=SKY[k];try{if(HDR[k]&&THREE.DataUtils)src=rgbeTex(HDR[k],k==='day'?6:4)}catch(e){console.warn(e)}ENV[k]=pmrem.fromEquirectangular(src).texture;if(src!==SKY[k])src.dispose()}}
function applySky(){const mode=ST.time;const k=mode==='jour'?'day':mode==='soir'?'sun':'night';
 if(k!==curSky){curSky=k;if(k==='night'){W.background=nightCol;W.environment=ENV.sun}else{W.background=SKY[k];W.environment=ENV[k]}}
 const d=k==='day'?[.55,.75,.38]:k==='sun'?[.92,.2,.34]:[-.3,.6,-.55];const l=Math.hypot(...d);const H=D?D.plot/2:20;sun.position.set(d[0]/l*300,d[1]/l*300,d[2]/l*300);sun.target.position.set(0,0,0);
 sun.intensity=k==='night'?.28:k==='sun'?2.4:2.75;sun.color.set(k==='sun'?0xffc48a:k==='night'?0x8da6ff:0xfff3e0);hemi.intensity=k==='night'?.16:.3;
 NIGHT=k==='night'?1:0;const envI=k==='night'?.1:k==='sun'?.85:1;
 for(const m of Object.values(MC)){if(m.envMapIntensity===undefined)continue;if(m.userData.be===undefined)m.userData.be=m.envMapIntensity;m.envMapIntensity=m.userData.be*envI}
 if(_treeMat)_treeMat.envMapIntensity=envI;if(ground)ground.material.envMapIntensity=envI;
 for(const [m,n,dI] of emissiveMats)m.emissiveIntensity=lerp(dI==null?0:dI,n,NIGHT);
 W.fog=new THREE.FogExp2(k==='night'?0x0a1222:k==='sun'?0xcbb79f:0xaebccd,k==='night'?.0016:.0007);
 RD.toneMappingExposure=k==='night'?1.3:k==='sun'?1.05:1;$('#bTime').textContent={jour:'☀️',soir:'🌇',nuit:'🌙'}[mode];updLights();shadowDirty()}

/* ---------- camera ---------- */
const CAM={tx:0,tz:0,dist:42,yaw:.65,pitch:.62};
function camUpd(){const H=D?D.plot/2:20;CAM.pitch=clamp(CAM.pitch,.08,1.5);CAM.dist=clamp(CAM.dist,2.5,170);CAM.tx=clamp(CAM.tx,-H-30,H+30);CAM.tz=clamp(CAM.tz,-H-30,H+30);
 const ty=base(VL)+1.1,cp=Math.cos(CAM.pitch);cam.position.set(CAM.tx+Math.sin(CAM.yaw)*cp*CAM.dist,ty+Math.max(.3-ty+.4,Math.sin(CAM.pitch)*CAM.dist),CAM.tz+Math.cos(CAM.yaw)*cp*CAM.dist);
 cam.lookAt(CAM.tx,ty,CAM.tz);grassCull&&grassCull();cam.near=Math.max(.05,CAM.dist*.004);cam.updateProjectionMatrix();dirty=2;updLights.t||(updLights.t=setTimeout(()=>{updLights.t=0;updLights()},300))}

/* ---------- tools / UI ---------- */
const TOOLS=[['vue','👁️','Vue'],['murs','🧱','Murs'],['ouv','🚪','Ouvertures'],['sols','🟫','Sols'],['peinture','🎨','Peinture'],['toits','🏠','Toits'],['meubles','🛋️','Meubles'],['jardin','🌳','Jardin'],['clotures','🚧','Clôtures'],['terrain','🌱','Terrain'],['piscine','🏊','Piscine'],['gomme','🧽','Gomme']];
const TP={murs:{mode:'piece',ext:'enduit',extC:'#ece4d4',int:'peinture',intC:'#f2efe9',h:'plein'},ouv:{t:'fenetre',c:'#f4f4f2',v:0,vc:'#3d6a99',dc:''},sols:{m:'hongrie',c:'',mode:'piece'},peinture:{fin:'peinture',c:'#efece6',mode:'piece'},
 toits:{t:'2p',m:'tuiles',c:'',p:35,g:'enduit',mode:'auto',ch:0,sol:0},meubles:{cat:'salon',id:null},jardin:{cat:'jardin',id:null},clotures:{t:'bois',c:''},terrain:{m:'gravier',mode:'pinceau',sz:1},piscine:{m:'dalles'}};
let TOOL='vue',selId=0;
function buildTools(){const T=$('#tools');T.innerHTML='';for(const [k,ic,n] of TOOLS){const b=document.createElement('button');b.className='tl'+(k===TOOL?' on':'');b.innerHTML=ic+'<span>'+n+'</span>';b.onclick=()=>setTool(k);T.appendChild(b)}}
function setTool(k){const wasV=TOOL==='vue';TOOL=k;if(D&&wasV!==(k==='vue'))setTimeout(rebuildAll,0);selId=0;clearGhost();if(['sols','peinture','meubles','ouv'].includes(k)&&roofsOn&&D.roofs.length){roofsOn=false;updRoofBtn();rebuildRoofs()}buildTools();buildPanel();updSel();gHelp.visible=k!=='vue'}
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
function row(lab,els){const r=el('div','row');if(lab)r.appendChild(el('div','lab',lab));els.forEach(e=>e&&r.appendChild(e));return r}
function chips(opts,cur,on){return opts.map(([v,l])=>{const b=el('button','chip'+(v===cur?' on':''),l);b.onclick=()=>on(v);return b})}
function act(l,f,cls='act'){const b=el('button','chip '+cls,l);b.onclick=f;return b}
function swatch(cur,on,extra){const out=[];if(extra)out.push(...chips(extra,cur,on));for(const k of PALK){const h=PAL[k];const b=el('button','sw'+(h===cur?' on':''));b.style.background=h;b.title=k;b.onclick=()=>on(h);out.push(b)}return out}
function texThumb(o){if(o.p)return '';return 'url(tex/'+(o.fi?'in/'+o.fi:o.f)+'_d.jpg)'}
function matBtns(L,cur,on){return Object.keys(L).map(k=>{const o=L[k];const b=el('button','mat'+(k===cur?' on':''));const th=texThumb(o);if(th)b.style.backgroundImage=th;else{b.style.background=o.p?{marbre:'#eeeae4',marbreN:'#1d1e21',rayures:'repeating-linear-gradient(90deg,#ddd 0 8px,#bbb 8px 12px)',fleurs:'#ecd',geo:'#dde',terre:'#5b4330',gravier:'#a49d90',sable:'#d9c49a',fleursM:'radial-gradient(#e63946 20%,#4a6b2f 22%)',potager:'#5b6b30'}[o.p]||'#888':'#888'}
 b.appendChild(el('span',null,o.n));b.onclick=()=>on(k);return b})}
function txt(t){return el('div','mini',t)}
const panelHide=()=>$('#panel').classList.add('hide');
let panelMin=false;
function buildPanel(){updHint();const Pn=$('#panel');Pn.innerHTML='';let first=true;const add=e=>{Pn.appendChild(e);if(first&&e.classList.contains('row')){first=false;const t=el('button','chip act',panelMin?'▴':'▾');t.style.marginLeft='auto';t.style.position='sticky';t.style.right='0';t.style.background='rgba(40,44,50,.95)';t.onclick=()=>{panelMin=!panelMin;buildPanel()};e.appendChild(t)}else if(panelMin)e.style.display='none'};const p=TP[TOOL];Pn.classList.remove('hide');
 if(selId&&(TOOL==='meubles'||TOOL==='jardin'||TOOL==='vue')){selPanel(add);return}
 switch(TOOL){
 case 'vue':panelHide();break;
 case 'murs':add(row('Mode',chips([['piece','Pièce (rectangle)'],['ligne','Mur seul'],['diag','Mur en biais']],p.mode,v=>{p.mode=v;buildPanel()})));
  add(row('Extérieur',matBtns(FIN,p.ext,v=>{p.ext=v;p.extC=FIN[v].tint?(FIN[v].dc||PAL.blanc):'';buildPanel()})));if(FIN[p.ext].tint)add(row('Teinte ext.',swatch(p.extC,v=>{p.extC=v;buildPanel()})));
  add(row('Intérieur',matBtns(FIN,p.int,v=>{p.int=v;p.intC=FIN[v].tint?(FIN[v].dc||PAL.blanc):'';buildPanel()})));if(FIN[p.int].tint)add(row('Teinte int.',swatch(p.intC,v=>{p.intC=v;buildPanel()})));
  add(row('Hauteur',chips([['plein','Étage complet'],['mi','Mi-hauteur 1,4 m'],['muret','Muret 1 m'],['bas','Muret 0,5 m']],p.h,v=>{p.h=v;buildPanel()})));
  add(row('',[txt(p.mode==='piece'?'Glisse le doigt pour dessiner une pièce : 4 murs d’un coup. Les murs s’accrochent à une grille de 50 cm.':'Glisse le doigt du début à la fin du mur.')]));break;
 case 'ouv':add(row('Type',Object.entries(OPT).map(([k,o])=>{const b=el('button','it'+(k===p.t?' on':''));b.innerHTML=o.ic+'<span>'+o.n+'</span>';b.onclick=()=>{p.t=k;buildPanel()};return b})));
  add(row('Cadre',swatch(p.c,v=>{p.c=v;buildPanel()})));
  if(OPT[p.t].door||OPT[p.t].gar)add(row('Porte',swatch(p.dc||'#2b3a4a',v=>{p.dc=v;buildPanel()})));
  if(!OPT[p.t].pass&&!OPT[p.t].fix)add(row('Volets',[...chips([[0,'Sans'],[1,'Avec volets']],p.v,v=>{p.v=v;buildPanel()}),...(p.v?swatch(p.vc,v=>{p.vc=v;buildPanel()}):[])]));
  add(row('',[txt('Touche un mur pour y poser l’ouverture. Touche une ouverture existante avec la Gomme pour l’enlever.')]));break;
 case 'sols':add(row('Mode',chips([['piece','Remplir la pièce'],['rect','Rectangle'],['pinceau','Pinceau'],['gomme','Effacer']],p.mode,v=>{p.mode=v;buildPanel()})));
  add(row('Sol',matBtns(FLO,p.m,v=>{p.m=v;p.c=FLO[v].tint?(FLO[v].dc||''):'';buildPanel()})));if(FLO[p.m].tint)add(row('Teinte',swatch(p.c,v=>{p.c=v;buildPanel()})));
  add(row('',[txt('Les sols servent aussi de dalle : à l’étage, le sol est le plancher. Laisse un trou au-dessus d’un escalier.')]));break;
 case 'peinture':add(row('Mode',chips([['piece','Toute la pièce'],['cote','Un seul côté de mur']],p.mode,v=>{p.mode=v;buildPanel()})));
  add(row('Revêtement',matBtns(FIN,p.fin,v=>{p.fin=v;p.c=FIN[v].tint?(FIN[v].dc||PAL.blanc):'';buildPanel()})));if(FIN[p.fin].tint)add(row('Couleur',swatch(p.c,v=>{p.c=v;buildPanel()})));
  add(row('',[txt('Touche un mur du côté à peindre.')]));break;
 case 'toits':add(row('Forme',chips([['2p','2 pans'],['4p','4 pans'],['1p','1 pan (moderne)'],['plat','Toit plat']],p.t,v=>{p.t=v;buildPanel()})));
  add(row('Couverture',matBtns(ROOFS,p.m,v=>{p.m=v;p.c='';buildPanel()})));
  if(ROOFS[p.m].tint)add(row('Teinte',swatch(p.c,v=>{p.c=v;buildPanel()},[['','Naturel']])));
  if(p.t!=='plat')add(row('Pente',chips([[18,'Douce'],[30,'Moyenne'],[40,'Forte'],[52,'Très forte']],p.p,v=>{p.p=v;buildPanel()})));
  add(row('Pignons',matBtns(FIN,p.g,v=>{p.g=v;buildPanel()})));
  add(row('Options',[...chips([[0,'Sans cheminée'],[1,'Cheminée']],p.ch,v=>{p.ch=v;buildPanel()}),...chips([[0,'Sans panneaux'],[1,'Panneaux solaires']],p.sol,v=>{p.sol=v;buildPanel()})]));
  add(row('Mode',chips([['auto','Auto sur la maison'],['rect','Dessiner un rectangle']],p.mode,v=>{p.mode=v;buildPanel()})));
  if(p.mode==='auto')add(row('',[act('🏠 Poser le toit sur l’étage '+lvlName(VL),()=>autoRoof()),txt('Touche un toit avec la Gomme pour l’enlever. Le toit se pose au-dessus de l’étage affiché.')]));
  else add(row('',[txt('Glisse pour dessiner le rectangle du toit. Il se pose au-dessus de l’étage affiché.')]));
  add(row('',[act('⟳ Tourner le dernier toit',()=>{const r=D.roofs[D.roofs.length-1];if(!r)return;snap();r.dir=((r.dir||0)+1)%4;rebuildRoofs();save()})]));break;
 case 'meubles':case 'jardin':catPanel(add,p);break;
 case 'clotures':add(row('Type',chips(Object.entries(FEN).map(([k,o])=>[k,o.n]),p.t,v=>{p.t=v;p.c='';buildPanel()})));
  if(FEN[p.t].dc)add(row('Couleur',swatch(p.c||FEN[p.t].dc,v=>{p.c=v;buildPanel()})));
  add(row('',[act('🔲 Clôturer tout le terrain',()=>{snap();const H=D.plot/2-.3;for(const [a,b] of[[[-H,-H],[H,-H]],[[H,-H],[H,H]],[[H,H],[-H,H]],[[-H,H],[-H,-H]]])D.fences.push({id:nid(),a,b,t:p.t,c:p.c});rebuildFences();save()}),txt('Glisse pour tracer une clôture. Pose un portail (Jardin › Extérieur) dessus pour faire une entrée.')]));break;
 case 'terrain':add(row('Mode',chips([['pinceau','Pinceau'],['rect','Rectangle']],p.mode,v=>{p.mode=v;buildPanel()})));
  add(row('Sol',[...matBtns(TER,p.m,v=>{p.m=v;buildPanel()})]));if(p.mode==='pinceau')add(row('Taille',chips([[1,'1 m'],[2,'2 m'],[4,'4 m']],p.sz,v=>{p.sz=v;buildPanel()})));
  add(row('',[txt('Choisis « Herbe » pour effacer. Les allées, la terre et les massifs se peignent directement sur ton terrain.')]));break;
 case 'piscine':add(row('Margelle',matBtns({dalles:FLO.dalles,deck:FLO.deck,gres:FLO.gres,terrazzo:FLO.terrazzo,beton:FLO.beton},p.m,v=>{p.m=v;buildPanel()})));add(row('',[txt('Glisse pour dessiner le bassin (rectangle). Gomme pour l’enlever.')]));break;
 case 'gomme':add(row('',[txt('Touche un meuble, une ouverture, un mur, une clôture, un toit ou une piscine pour le supprimer. ↶ pour annuler.')]));break}}
function catPanel(add,p){const cats=TOOL==='jardin'?['jardin','exterieur','animaux','garage','enfants','plantes','lumiere','loisirs','structure']:CATS.map(c=>c[0]);
 add(row('',cats.map(k=>{const c=CATS.find(x=>x[0]===k);const b=el('button','chip'+(k===p.cat?' on':''),c[1]+' '+c[2]);b.onclick=()=>{p.cat=k;buildPanel()};return b})));
 add(row('',Object.values(ITEMS).filter(i=>i.cat===p.cat).map(i=>{const b=el('button','it'+(p.id===i.id?' on':''));b.innerHTML=i.ic+'<span>'+i.n+'</span>';b.onclick=()=>{p.id=p.id===i.id?null:i.id;buildPanel();if(p.id)toast(ITEMS[p.id].pl==='wall'?'Touche un mur pour l’accrocher':'Touche le sol pour le poser')};return b})));
 add(row('',[txt(p.id?'Touche pour poser « '+ITEMS[p.id].n+' ». Touche un objet déjà posé pour le modifier ou le déplacer.':'Choisis un objet, puis touche l’endroit où le poser. Touche un objet posé pour le tourner, le recolorer ou le déplacer.')]))}
function selPanel(add){const it=D.items.find(i=>i.id===selId);if(!it){selId=0;buildPanel();return}const def=ITEMS[it.t];
 const upd=fn=>{snap();fn();rebuildItems();save();buildPanel()};
 add(row(def.n,[act('⟲ 45°',()=>upd(()=>{it.r=(it.r||0)+Math.PI/4})),act('⟳ 90°',()=>upd(()=>{it.r=(it.r||0)-Math.PI/2})),act('⧉ Dupliquer',()=>{snap();const c=JSON.parse(JSON.stringify(it));c.id=nid();if(def.pl==='wall'){c.y+=.0}else{c.x+=.6;c.z+=.6;if(def.pl!=='ceil')c.y=supportY(c,c.x,c.z)}D.items.push(c);selId=c.id;rebuildItems();save();buildPanel()}),act('🗑 Supprimer',()=>{snap();D.items=D.items.filter(i=>i!==it);selId=0;rebuildItems();save();buildPanel()},'red'),act('✓ OK',()=>{selId=0;updSel();buildPanel()})]));
 if(def.mk==='fab')add(row('Tissu',chips(Object.entries(FABS).map(([k,o])=>[k,o.n]),it.m||def.dm,v=>upd(()=>{it.m=v}))));
 if(def.mk==='wood')add(row('Bois',chips(Object.entries(WOODS).map(([k,o])=>[k,o.n]),it.m||def.dm,v=>upd(()=>{it.m=v}))));
 if(def.mk==='rug')add(row('Motif',chips([['tapis','Classique'],['tapisB','Moderne']],it.m||def.dm,v=>upd(()=>{it.m=v}))));
 if(def.mk==='art')add(row('Œuvre',chips([['1','Pop'],['2','Coucher de soleil'],['3','Nuit'],['4','Nature']],it.m||def.dm,v=>upd(()=>{it.m=v}))));
 if(['fab','paint','lacq','metal','ceram','rug'].includes(def.mk)&&!(def.mk==='fab'&&(it.m||def.dm)==='cuirB'))add(row('Couleur',swatch(it.c||def.dc,v=>upd(()=>{it.c=v}))));
 if(def.w2==='top')add(row('Plan',chips([['Mb','Marbre blanc'],['MbN','Marbre noir'],['wood:chene','Chêne'],['wood:noyer','Noyer'],['beton','Béton']],it.w2||'Mb',v=>upd(()=>{it.w2=v}))));
 else if(def.w2)add(row('Bois / pieds',chips(Object.entries(WOODS).map(([k,o])=>[k,o.n]),it.w2||def.dw||'chene',v=>upd(()=>{it.w2=v}))));
 add(row('',[txt('Fais glisser l’objet avec le doigt pour le déplacer.')]))}
const lvlName=l=>l===0?'RDC':l+(l===1?'er':'e')+' étage';
function updLvl(){$('#lvl').textContent=lvlName(VL)}
function updRoofBtn(){$('#bRoof').textContent=roofsOn?'Toits ✓':'Toits ✗';$('#bRoof').classList.toggle('on',!roofsOn)}

/* ---------- ghost & selection ---------- */
function clearGhost(){disposeGroup(gGhost);dirty=2}
let selBox=null;
function updSel(){if(selBox){W.remove(selBox);selBox.geometry.dispose();selBox=null}if(!selId)return;const g=gItems.children.find(c=>c.userData.item===selId);if(!g)return;selBox=new THREE.BoxHelper(g,0x3dffa0);W.add(selBox);dirty=2}
function ghostBox(x0,z0,x1,z1,y,h,ok=true){const w=Math.abs(x1-x0)||.05,d=Math.abs(z1-z0)||.05;const m=new THREE.Mesh(boxW(w,h,d),MAT('ghost:'+(ok?'ok':'bad')));m.position.set((x0+x1)/2,y,(z0+z1)/2);gGhost.add(m)}
function ghostSeg(a,b,y,h,ok=true){const I=wInfo({a,b});const m=new THREE.Mesh(boxW(I.L+WT,h,WT+.02),MAT('ghost:'+(ok?'ok':'bad')));m.position.set((a[0]+b[0])/2,y,(a[1]+b[1])/2);m.rotation.y=I.ry;gGhost.add(m)}

/* ---------- picking ---------- */
const ray=new THREE.Raycaster(),_p=new THREE.Plane(new THREE.Vector3(0,1,0),0),_h=new THREE.Vector3();
function setRay(x,y){ray.setFromCamera({x:x/innerWidth*2-1,y:-(y/innerHeight)*2+1},cam)}
function groundAt(x,y,h){setRay(x,y);_p.constant=-h;return ray.ray.intersectPlane(_p,_h)?_h.clone():null}
function wallAt(x,y){setRay(x,y);const o=ray.ray.origin,d=ray.ray.direction;let best=null;
 for(const w of D.walls){if(w.l>VL)continue;const I=wInfo(w);let H=w.h;if(wallsLow&&w.l===VL)H=Math.min(H,1.05);
  for(const side of[1,-1]){const off=side*WT/2;const px=w.a[0]+I.nx*off,pz=w.a[1]+I.nz*off;const den=d.x*I.nx+d.z*I.nz;if(Math.abs(den)<1e-6)continue;if(den*side>0)continue;
   const t=((px-o.x)*I.nx+(pz-o.z)*I.nz)/den;if(t<0)continue;const hx=o.x+d.x*t,hy=o.y+d.y*t,hz=o.z+d.z*t;const u=(hx-w.a[0])*I.tx+(hz-w.a[1])*I.tz;const yy=hy-base(w.l);
   if(u<-.1||u>I.L+.1||yy<0||yy>H)continue;if(!best||t<best.t)best={w,I,u,y:yy,side,t,p:new THREE.Vector3(hx,hy,hz)}}}
 return best}
function itemAt(x,y){setRay(x,y);const hits=ray.intersectObjects(gItems.children,true);for(const h of hits){let o=h.object;while(o&&!o.userData.item)o=o.parent;if(o)return{id:o.userData.item,t:h.distance,p:h.point}}return null}
function roofAt(x,y){setRay(x,y);const h=ray.intersectObjects(gRoof.children,true)[0];return h?{id:h.object.userData.id,t:h.distance}:null}
const snapG=v=>Math.round(v/GS)*GS;
function inPlot(x,z,m=0){const H=D.plot/2+m;return Math.abs(x)<=H&&Math.abs(z)<=H}

/* ---------- actions ---------- */
function wallH(){return{plein:LH,mi:1.4+SLAB,muret:1+SLAB,bas:.5+SLAB}[TP.murs.h]}
function addWall(a,b){if(Math.hypot(b[0]-a[0],b[1]-a[1])<.45)return false;const p=TP.murs;for(const w of D.walls)if(w.l===VL&&((near(w.a,a)&&near(w.b,b))||(near(w.a,b)&&near(w.b,a))))return false;
 D.walls.push({id:nid(),a,b,l:VL,h:wallH(),fa:p.int+(p.intC?':'+p.intC:''),fb:p.int+(p.intC?':'+p.intC:'')});return true}
const near=(p,q)=>Math.abs(p[0]-q[0])<.01&&Math.abs(p[1]-q[1])<.01;
function addRoom(x0,z0,x1,z1){const p=TP.murs;if(Math.abs(x1-x0)<.9||Math.abs(z1-z0)<.9)return toast('Pièce trop petite');snap();const cx=(x0+x1)/2,cz=(z0+z1)/2;
 const ext=p.ext+(p.extC?':'+p.extC:''),int=p.int+(p.intC?':'+p.intC:'');let n=0;
 for(const [a,b] of[[[x0,z0],[x1,z0]],[[x1,z0],[x1,z1]],[[x1,z1],[x0,z1]],[[x0,z1],[x0,z0]]]){
  const ex=D.walls.find(w=>w.l===VL&&((near(w.a,a)&&near(w.b,b))||(near(w.a,b)&&near(w.b,a))));
  if(ex){const I=wInfo(ex);const mx=(ex.a[0]+ex.b[0])/2+I.nx*.3,mz=(ex.a[1]+ex.b[1])/2+I.nz*.3;const aIn=Math.abs(mx-cx)<Math.abs(x1-x0)/2&&Math.abs(mz-cz)<Math.abs(z1-z0)/2;if(aIn)ex.fa=int;else ex.fb=int;continue}
  const w={id:nid(),a,b,l:VL,h:wallH(),fa:ext,fb:ext};const I=wInfo(w);const mx=(a[0]+b[0])/2+I.nx*.3,mz=(a[1]+b[1])/2+I.nz*.3;const aIn=Math.abs(mx-cx)<Math.abs(x1-x0)/2&&Math.abs(mz-cz)<Math.abs(z1-z0)/2;if(aIn)w.fa=int;else w.fb=int;D.walls.push(w);n++}
 if(TP.murs.h==='plein'&&!Object.keys(D.flo).some(k=>k.startsWith(VL+':'))||true){fillRect(VL,Math.min(x0,x1),Math.min(z0,z1),Math.max(x0,x1),Math.max(z0,z1),VL===0?'hongrie':'parquet',true)}
 rebuildWalls();rebuildFloors();save();toast('Pièce créée : '+Math.abs(x1-x0).toFixed(1)+' × '+Math.abs(z1-z0).toFixed(1)+' m')}
function fillRect(l,x0,z0,x1,z1,m,onlyEmpty){for(let x=x0+GS/2;x<x1;x+=GS)for(let z=z0+GS/2;z<z1;z+=GS){const k=cellKey(l,x,z);if(onlyEmpty&&D.flo[k])continue;if(m)D.flo[k]=m;else delete D.flo[k]}}
// room flood fill on the 0.5 m grid, walls are barriers
function barrierSet(l){const S=new Set();for(const w of D.walls){if(w.l!==l||w.h<1)continue;const ax=w.a[0],az=w.a[1],bx=w.b[0],bz=w.b[1];
  if(Math.abs(az-bz)<.01){const j=Math.round(az/GS);for(let x=Math.min(ax,bx);x<Math.max(ax,bx)-.01;x+=GS)S.add('h:'+Math.round(x/GS)+':'+j)}
  else if(Math.abs(ax-bx)<.01){const i=Math.round(ax/GS);for(let z=Math.min(az,bz);z<Math.max(az,bz)-.01;z+=GS)S.add('v:'+i+':'+Math.round(z/GS))}
  else{const I=wInfo(w);for(let u=0;u<I.L;u+=GS/3){const x=w.a[0]+I.tx*u,z=w.a[1]+I.tz*u;S.add('c:'+Math.floor(x/GS)+':'+Math.floor(z/GS))}}}return S}
function flood(l,x,z,max=6000){const B=barrierSet(l),H=D.plot/2+10;const i0=Math.floor(x/GS),j0=Math.floor(z/GS);if(B.has('c:'+i0+':'+j0))return null;const seen=new Set([i0+':'+j0]),q=[[i0,j0]],out=[];
 while(q.length){const [i,j]=q.pop();out.push([i,j]);if(out.length>max)return null;
  const nb=[[i+1,j,'v:'+(i+1)+':'+j],[i-1,j,'v:'+i+':'+j],[i,j+1,'h:'+i+':'+(j+1)],[i,j-1,'h:'+i+':'+j]];
  for(const [a,b,bk] of nb){const k=a+':'+b;if(seen.has(k)||B.has(bk)||B.has('c:'+a+':'+b))continue;if(Math.abs(a*GS)>H||Math.abs(b*GS)>H)return null;seen.add(k);q.push([a,b])}}
 return out}
function paintRoom(x,z){const cells=flood(VL,x,z);if(!cells){toast('Pièce non fermée : ferme les murs (une porte ne compte pas comme trou)');return}snap();
 // treat door/passage openings as closed for the fill (they are part of walls), already the case since walls are barriers
 const p=TP.sols;for(const [i,j] of cells){const k=VL+':'+i+':'+j;if(p.mode==='gomme')delete D.flo[k];else D.flo[k]=p.m+(p.c?':'+p.c:'')}rebuildFloors();rebuildWalls();save()}
function paintWallRoom(hit){const p=TP.peinture,fin=p.fin+(p.c?':'+p.c:'');snap();
 if(p.mode==='cote'){if(hit.side>0)hit.w.fa=fin;else hit.w.fb=fin;rebuildWalls();save();return}
 const sx=hit.p.x+hit.I.nx*hit.side*.3,sz=hit.p.z+hit.I.nz*hit.side*.3;const cells=flood(VL,sx,sz);
 if(!cells){if(hit.side>0)hit.w.fa=fin;else hit.w.fb=fin;rebuildWalls();save();toast('Pièce ouverte : seul ce côté est peint');return}
 const cs=new Set(cells.map(c=>c[0]+':'+c[1]));let n=0;
 for(const w of D.walls){if(w.l!==VL)continue;const I=wInfo(w);for(const side of[1,-1]){let hitc=0;for(let u=.25;u<I.L;u+=.5){const x=w.a[0]+I.tx*u+I.nx*side*.25,z=w.a[1]+I.tz*u+I.nz*side*.25;if(cs.has(Math.floor(x/GS)+':'+Math.floor(z/GS))){hitc++;break}}if(hitc){if(side>0)w.fa=fin;else w.fb=fin;n++}}}
 rebuildWalls();save();toast('Pièce peinte ('+n+' murs)')}
function autoRoof(){const ws=D.walls.filter(w=>w.l===VL&&w.h>=LH-.01);if(!ws.length)return toast('Pas de murs à cet étage');snap();let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const w of ws)for(const p of[w.a,w.b]){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}
 D.roofs=D.roofs.filter(r=>r.l!==VL);const p=TP.toits;D.roofs.push({id:nid(),x0,z0,x1,z1,l:VL,t:p.t,m:p.m,c:p.c,p:p.p,g:p.g,ch:p.ch,sol:p.sol,dir:(x1-x0)>=(z1-z0)?0:1});roofsOn=true;updRoofBtn();rebuildRoofs();save();toast('Toit posé')}
function supportY(it,x,z){const def=ITEMS[it.t];const fy=floorY(it.l,x,z);if(def.pl!=='stack')return fy;let y=fy;
 for(const o of D.items){if(o.id===it.id||o.l!==it.l)continue;const od=ITEMS[o.t];if(!od||!od.surf)continue;const c=Math.cos(-(o.r||0)),s=Math.sin(-(o.r||0));const dx=x-o.x,dz=z-o.z;const lx=dx*c+dz*s,lz=-dx*s+dz*c;if(Math.abs(lx)<=od.w/2&&Math.abs(lz)<=od.d/2)y=Math.max(y,o.y+od.surf)}return y}
function placeItem(id,sx,sy){const def=ITEMS[id];const it={id:nid(),t:id,l:VL,r:0,x:0,y:0,z:0};
 if(def.pl==='wall'){const h=wallAt(sx,sy);if(!h){D.nid--;return toast('Touche un mur pour accrocher cet objet')}const n=h.side;it.r=Math.atan2(h.I.nx*n,h.I.nz*n);const off=WT/2+def.d/2+.005;it.x=h.p.x+h.I.nx*n*(off-WT/2)*1;it.z=h.p.z+h.I.nz*n*(off-WT/2);
  it.x=h.w.a[0]+h.I.tx*h.u+h.I.nx*n*off;it.z=h.w.a[1]+h.I.tz*h.u+h.I.nz*n*off;it.y=base(h.w.l)+SLAB+(def.wy!=null?def.wy:1.4);it.l=h.w.l}
 else{const g=groundAt(sx,sy,VL===0?0:base(VL)+SLAB);if(!g){D.nid--;return}if(VL===0&&!inPlot(g.x,g.z,40)){D.nid--;return toast('Reste près de ton terrain')}
  it.x=Math.round(g.x*20)/20;it.z=Math.round(g.z*20)/20;const ci=itemAt(sx,sy);
  if(def.pl==='ceil')it.y=base(VL+1)-def.h;else it.y=supportY(it,it.x,it.z);
  // face the camera horizontally for convenience
  const a=Math.atan2(cam.position.x-it.x,cam.position.z-it.z);it.r=Math.round(a/(Math.PI/2))*(Math.PI/2)}
 snap();D.nid++;D.nid--;D.items.push(it);selId=it.id;rebuildItems();save();buildPanel()}
function eraseAt(x,y){const cands=[];const ih=itemAt(x,y);if(ih)cands.push({t:ih.t,f:()=>{D.items=D.items.filter(i=>i.id!==ih.id);rebuildItems();rebuildFences()},n:'Objet supprimé'});
 const wh=wallAt(x,y);if(wh){const q=opsOf(wh.w).find(q=>wh.u>=q.u0&&wh.u<=q.u1&&wh.y>=q.y0-.05&&wh.y<=q.y1+.05);if(q)cands.push({t:wh.t-.01,f:()=>{D.ops=D.ops.filter(o=>o!==q.o);rebuildWalls()},n:'Ouverture supprimée'});else cands.push({t:wh.t,f:()=>{D.ops=D.ops.filter(o=>o.w!==wh.w.id);D.walls=D.walls.filter(w=>w!==wh.w);rebuildWalls()},n:'Mur supprimé'})}
 const rh=roofsOn?roofAt(x,y):null;if(rh)cands.push({t:rh.t,f:()=>{D.roofs=D.roofs.filter(r=>r.id!==rh.id);rebuildRoofs()},n:'Toit supprimé'});
 const g=groundAt(x,y,0);if(g){for(const f of D.fences){const I=wInfo(f);const u=(g.x-f.a[0])*I.tx+(g.z-f.a[1])*I.tz,v=(g.x-f.a[0])*I.nx+(g.z-f.a[1])*I.nz;if(u>-.2&&u<I.L+.2&&Math.abs(v)<.6){cands.push({t:g.distanceTo(cam.position)+.5,f:()=>{D.fences=D.fences.filter(q=>q!==f);rebuildFences()},n:'Clôture supprimée'});break}}
  for(const p of D.pools){if(g.x>Math.min(p.x0,p.x1)-.4&&g.x<Math.max(p.x0,p.x1)+.4&&g.z>Math.min(p.z0,p.z1)-.4&&g.z<Math.max(p.z0,p.z1)+.4){cands.push({t:g.distanceTo(cam.position)+.3,f:()=>{D.pools=D.pools.filter(q=>q!==p);rebuildPools()},n:'Piscine supprimée'});break}}}
 if(!cands.length)return toast('Rien à supprimer ici');cands.sort((a,b)=>a.t-b.t);snap();cands[0].f();save();toast(cands[0].n)}
function paintTer(g,sz){const r=sz/2;let ch=false;for(let x=Math.floor(g.x-r+.5);x<g.x+r;x++)for(let z=Math.floor(g.z-r+.5);z<g.z+r;z++){if(!inPlot(x+.5,z+.5,1))continue;const k=x+':'+z;const m=TP.terrain.m;if(m==='herbe'){if(D.ter[k]){delete D.ter[k];ch=true}}else if(D.ter[k]!==m){D.ter[k]=m;ch=true}}return ch}
function paintFloorBrush(g){const k=cellKey(VL,g.x,g.z);const p=TP.sols;const v=p.m+(p.c?':'+p.c:'');if(p.mode==='gomme'){if(D.flo[k]){delete D.flo[k];return true}return false}if(D.flo[k]!==v){D.flo[k]=v;return true}return false}

/* ---------- input (build) ---------- */
const PTR=new Map();let gest=null,act0=null;
function wpp(){return 2*CAM.dist*Math.tan(cam.fov*Math.PI/360)/innerHeight}
function pan(dx,dy){const s=wpp()*1.1,c=Math.cos(CAM.yaw),sn=Math.sin(CAM.yaw);CAM.tx+=(-dx*c-dy*sn/Math.max(.45,Math.sin(CAM.pitch)))*s;CAM.tz+=(dx*sn-dy*c/Math.max(.45,Math.sin(CAM.pitch)))*s;camUpd()}
const gstate=()=>{const ps=[...PTR.values()];const a=ps[0],b=ps[1];return{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(10,Math.hypot(a.x-b.x,a.y-b.y)),a:Math.atan2(b.y-a.y,b.x-a.x)}};
const DRAW=['murs','toits','clotures','piscine'];
function levelH(){return VL===0?0:base(VL)+SLAB}
cv.addEventListener('pointerdown',e=>{if(walk)return wDown(e);cv.setPointerCapture(e.pointerId);PTR.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(PTR.size===2){act0=null;clearGhost();$('#dim').classList.add('hide');gest=gstate();return}if(PTR.size>2)return;
 const a={x0:e.clientX,y0:e.clientY,moved:false,btn:e.button,tool:e.button===2?'orbit':TOOL};act0=a;
 if(a.tool==='meubles'||a.tool==='jardin'||a.tool==='vue'){const ih=itemAt(e.clientX,e.clientY);if(ih&&(ih.id===selId||(a.tool!=='vue'&&!(TP[a.tool]&&TP[a.tool].id)))){a.drag=ih.id;a.snap=false}}
 if(DRAW.includes(a.tool)||(a.tool==='sols'&&TP.sols.mode==='rect')||(a.tool==='terrain'&&TP.terrain.mode==='rect')){const g=groundAt(e.clientX,e.clientY,a.tool==='toits'?base(VL+1):levelH());if(g){a.g0=[snapG(g.x),snapG(g.z)];a.draw=true}}
 if((a.tool==='sols'&&TP.sols.mode==='pinceau'||a.tool==='sols'&&TP.sols.mode==='gomme')||(a.tool==='terrain'&&TP.terrain.mode==='pinceau')){a.brush=true;snap();a.ch=false;brushAt(a,e.clientX,e.clientY)}});
function brushAt(a,x,y){if(a.tool==='terrain'){const g=groundAt(x,y,0);if(g&&paintTer(g,TP.terrain.sz)){a.ch=true;rebuildTer();dirty=2}}else{const g=groundAt(x,y,levelH());if(g&&paintFloorBrush(g)){a.ch=true;rebuildFloors()}}}
cv.addEventListener('pointermove',e=>{if(walk)return wMove(e);const p=PTR.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
 if(PTR.size>=2&&gest){const g=gstate();CAM.dist*=gest.d/g.d;let da=g.a-gest.a;da=Math.atan2(Math.sin(da),Math.cos(da));CAM.yaw-=da;pan(g.x-gest.x,g.y-gest.y);gest=g;camUpd();return}
 const a=act0;if(!a)return;if(Math.hypot(e.clientX-a.x0,e.clientY-a.y0)>7)a.moved=true;
 if(a.drag){if(!a.moved)return;if(!a.snap){snap();a.snap=true;if(selId!==a.drag){selId=a.drag;updSel();buildPanel()}}const it=D.items.find(i=>i.id===a.drag);const def=ITEMS[it.t];
  if(def.pl==='wall'){const h=wallAt(e.clientX,e.clientY);if(h){const n=h.side,off=WT/2+def.d/2+.005;it.r=Math.atan2(h.I.nx*n,h.I.nz*n);it.x=h.w.a[0]+h.I.tx*h.u+h.I.nx*n*off;it.z=h.w.a[1]+h.I.tz*h.u+h.I.nz*n*off;it.y=clamp(base(h.w.l)+h.y-def.h/2,base(h.w.l)+SLAB,base(h.w.l)+h.w.h-def.h)}}
  else{const g=groundAt(e.clientX,e.clientY,def.pl==='ceil'?base(VL+1)-def.h:levelH());if(g){it.x=Math.round(g.x*20)/20;it.z=Math.round(g.z*20)/20;if(def.pl!=='ceil')it.y=supportY(it,it.x,it.z)}}
  const m=gItems.children.find(c=>c.userData.item===it.id);if(m){m.position.set(it.x,it.y,it.z);m.rotation.y=it.r}if(selBox)selBox.update();shadowDirty();return}
 if(a.brush){brushAt(a,e.clientX,e.clientY);return}
 if(a.draw&&a.moved){const g=groundAt(e.clientX,e.clientY,a.tool==='toits'?base(VL+1):levelH());if(!g)return;let b=[snapG(g.x),snapG(g.z)];clearGhost();const y=a.tool==='toits'?base(VL+1):base(VL);
  if(a.tool==='murs'){if(TP.murs.mode==='piece')ghostRoom(a.g0,b,y);else{if(TP.murs.mode==='ligne'){if(Math.abs(b[0]-a.g0[0])>Math.abs(b[1]-a.g0[1]))b[1]=a.g0[1];else b[0]=a.g0[0]}ghostSeg(a.g0,b,y,wallH())}}
  else if(a.tool==='clotures'){ghostSeg(a.g0,b,0,1.2)}
  else if(a.tool==='toits')ghostBox(a.g0[0],a.g0[1],b[0],b[1],y,.3);
  else ghostBox(a.g0[0],a.g0[1],b[0],b[1],a.tool==='piscine'?0:y,a.tool==='piscine'?.15:.2);
  a.g1=b;showDim(a,b,e.clientX,e.clientY);return}
 if(a.tool==='orbit'||(!a.draw&&!a.brush&&a.moved)){CAM.yaw-=dx*.006;CAM.pitch+=dy*.005;camUpd()}});
const fm=v=>(Math.round(v*100)/100).toLocaleString('fr-FR')+' m';
function showDim(a,b,x,y){const d=$('#dim');const w=Math.abs(b[0]-a.g0[0]),h=Math.abs(b[1]-a.g0[1]);let t;
 if((a.tool==='murs'&&TP.murs.mode!=='piece')||a.tool==='clotures')t='📏 '+fm(Math.hypot(w,h));else t='📐 '+fm(w)+' × '+fm(h)+'  ·  '+(Math.round(w*h*10)/10).toLocaleString('fr-FR')+' m²';
 d.textContent=t;d.style.left=clamp(x,70,innerWidth-70)+'px';d.style.top=Math.max(70,y-64)+'px';d.classList.remove('hide')}
function ghostRoom(a,b,y){const h=wallH();ghostSeg([a[0],a[1]],[b[0],a[1]],y,h);ghostSeg([b[0],a[1]],[b[0],b[1]],y,h);ghostSeg([b[0],b[1]],[a[0],b[1]],y,h);ghostSeg([a[0],b[1]],[a[0],a[1]],y,h)}
function endPtr(e){$('#dim').classList.add('hide');if(walk)return wUp(e);const p=PTR.get(e.pointerId);if(!p)return;PTR.delete(e.pointerId);if(PTR.size<2)gest=null;if(PTR.size>0||!act0){act0=PTR.size?null:act0;if(PTR.size)return}
 const a=act0;act0=null;if(!a)return;clearGhost();
 if(a.drag){if(a.snap){rebuildItems();save();updSel()}else tap(a.tool,e.clientX,e.clientY);return}
 if(a.brush){if(a.ch){save();if(a.tool==='sols')rebuildWalls()}else UNDO.pop();return}
 if(a.draw&&a.moved&&a.g1){const g0=a.g0,g1=a.g1;
  if(a.tool==='murs'){if(TP.murs.mode==='piece')addRoom(Math.min(g0[0],g1[0]),Math.min(g0[1],g1[1]),Math.max(g0[0],g1[0]),Math.max(g0[1],g1[1]));
   else{let b=g1;if(TP.murs.mode==='ligne'){if(Math.abs(b[0]-g0[0])>Math.abs(b[1]-g0[1]))b=[b[0],g0[1]];else b=[g0[0],b[1]]}snap();if(addWall(g0,b)){rebuildWalls();save()}else UNDO.pop()}}
  else if(a.tool==='clotures'){if(Math.hypot(g1[0]-g0[0],g1[1]-g0[1])>.4){snap();D.fences.push({id:nid(),a:g0,b:g1,t:TP.clotures.t,c:TP.clotures.c});rebuildFences();save()}}
  else if(a.tool==='toits'){const p=TP.toits;if(Math.abs(g1[0]-g0[0])>=1&&Math.abs(g1[1]-g0[1])>=1){snap();D.roofs.push({id:nid(),x0:Math.min(g0[0],g1[0]),z0:Math.min(g0[1],g1[1]),x1:Math.max(g0[0],g1[0]),z1:Math.max(g0[1],g1[1]),l:VL,t:p.t,m:p.m,c:p.c,p:p.p,g:p.g,ch:p.ch,sol:p.sol,dir:Math.abs(g1[0]-g0[0])>=Math.abs(g1[1]-g0[1])?0:1});roofsOn=true;updRoofBtn();rebuildRoofs();save()}}
  else if(a.tool==='piscine'){if(Math.abs(g1[0]-g0[0])>=1.5&&Math.abs(g1[1]-g0[1])>=1.5){snap();D.pools.push({id:nid(),x0:g0[0],z0:g0[1],x1:g1[0],z1:g1[1],m:TP.piscine.m});rebuildPools();save()}else toast('Bassin trop petit')}
  else if(a.tool==='sols'){snap();const x0=Math.min(g0[0],g1[0]),x1=Math.max(g0[0],g1[0]),z0=Math.min(g0[1],g1[1]),z1=Math.max(g0[1],g1[1]);fillRect(VL,x0,z0,x1,z1,TP.sols.m+(TP.sols.c?':'+TP.sols.c:''));rebuildFloors();rebuildWalls();save()}
  else if(a.tool==='terrain'){snap();const x0=Math.min(g0[0],g1[0]),x1=Math.max(g0[0],g1[0]),z0=Math.min(g0[1],g1[1]),z1=Math.max(g0[1],g1[1]);for(let x=Math.floor(x0);x<x1;x++)for(let z=Math.floor(z0);z<z1;z++){const k=x+':'+z;if(TP.terrain.m==='herbe')delete D.ter[k];else D.ter[k]=TP.terrain.m}rebuildTer();save()}
  return}
 if(a.moved)return;
 tap(a.tool,e.clientX,e.clientY)}
function tap(tool,x,y){switch(tool){
 case 'vue':case 'meubles':case 'jardin':{const p=TP[tool];const ih=itemAt(x,y);if(p&&p.id){placeItem(p.id,x,y);return}
  if(ih){selId=ih.id;updSel();buildPanel();return}if(selId){selId=0;updSel();buildPanel()}break}
 case 'ouv':{const h=wallAt(x,y);if(!h)return toast('Touche un mur');const p=TP.ouv;const u=fitOp(h.w,p.t,h.u);if(u==null)return toast('Pas assez de place sur ce mur');snap();D.ops.push({id:nid(),w:h.w.id,u,t:p.t,c:p.c,v:p.v,vc:p.vc,dc:p.dc});rebuildWalls();save();break}
 case 'peinture':{const h=wallAt(x,y);if(!h)return toast('Touche un mur');paintWallRoom(h);break}
 case 'sols':{if(TP.sols.mode==='piece'){const g=groundAt(x,y,levelH());if(g)paintRoom(g.x,g.z)}break}
 case 'gomme':eraseAt(x,y);break}}
cv.addEventListener('pointerup',endPtr);cv.addEventListener('pointercancel',e=>{$('#dim').classList.add('hide');PTR.delete(e.pointerId);act0=null;gest=null;clearGhost();if(walk)wUp(e)});
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{e.preventDefault();if(walk)return;CAM.dist*=Math.exp(e.deltaY*.0012);camUpd()},{passive:false});
const KEYS={};addEventListener('keydown',e=>{KEYS[e.key.toLowerCase()]=1;if(walk)return;const k=e.key.toLowerCase();if(k==='q')CAM.yaw+=.1;if(k==='e')CAM.yaw-=.1;if(e.ctrlKey&&k==='z')undo();camUpd()});addEventListener('keyup',e=>{KEYS[e.key.toLowerCase()]=0});

/* ---------- WALK MODE ---------- */
const PL={x:0,z:0,y:0,L:0,yaw:Math.PI,pitch:0,vy:0};let stick=null,look=null;
function startWalk(){walk=true;setTimeout(updHint,0);selId=0;updSel();clearGhost();const H=D.plot/2;PL.x=0;PL.z=H-1.5;PL.L=0;PL.yaw=0;PL.pitch=-.05;PL.y=floorY(0,PL.x,PL.z);
 $('#bottom').classList.add('hide');$('#walkui').classList.remove('hide');$('#bWalk').classList.add('on');gHelp.visible=false;rebuildAll();cam.near=.05;cam.fov=68;cam.updateProjectionMatrix();toast('Balade : joystick à gauche, regarde à droite')}
function stopWalk(){walk=false;setTimeout(updHint,0);$('#bottom').classList.remove('hide');$('#walkui').classList.add('hide');$('#bWalk').classList.remove('on');$('#stick').style.display='none';cam.fov=50;cam.updateProjectionMatrix();gHelp.visible=TOOL!=='vue';rebuildAll();camUpd()}
function wDown(e){cv.setPointerCapture(e.pointerId);if(e.clientX<innerWidth*.45&&!stick){stick={id:e.pointerId,x0:e.clientX,y0:e.clientY,dx:0,dy:0};const s=$('#stick');s.style.display='block';s.style.left=(e.clientX-60)+'px';s.style.top=(e.clientY-60)+'px';$('#stick i').style.transform=''}else if(!look)look={id:e.pointerId,x:e.clientX,y:e.clientY}}
function wMove(e){if(stick&&e.pointerId===stick.id){let dx=e.clientX-stick.x0,dy=e.clientY-stick.y0;const l=Math.hypot(dx,dy);if(l>50){dx*=50/l;dy*=50/l}stick.dx=dx/50;stick.dy=dy/50;$('#stick i').style.transform=`translate(${dx}px,${dy}px)`}
 else if(look&&e.pointerId===look.id){PL.yaw-=(e.clientX-look.x)*.005;PL.pitch=clamp(PL.pitch-(e.clientY-look.y)*.004,-1.3,1.3);look.x=e.clientX;look.y=e.clientY}}
function wUp(e){if(stick&&e.pointerId===stick.id){stick=null;$('#stick').style.display='none'}if(look&&e.pointerId===look.id)look=null}
function colSegs(){const S=[];for(const w of D.walls){if(w.l!==PL.L||w.h<.6)continue;const I=wInfo(w);let cur=0;for(const q of opsOf(w)){if(q.t.pass||q.t.open){if(q.u0>cur)S.push([w,cur,q.u0,I]);cur=q.u1}}S.push([w,cur,I.L,I])}
 if(PL.L===0)for(const f of D.fences){const {I,sp}=fenceSpans(f);for(const [a,b] of sp)S.push([f,a,b,I])}return S}
function walkStep(dt){let fx=0,fz=0;if(stick){fx=stick.dx;fz=stick.dy}if(KEYS.w||KEYS.arrowup)fz=-1;if(KEYS.s||KEYS.arrowdown)fz=1;if(KEYS.a||KEYS.arrowleft)fx=-1;if(KEYS.d||KEYS.arrowright)fx=1;
 const sp=(KEYS.shift?4.5:2.6)*dt,c=Math.cos(PL.yaw),s=Math.sin(PL.yaw);let nx=PL.x+(fx*c+fz*s)*sp,nz=PL.z+(-fx*s+fz*c)*sp;
 const R=.28;for(const [w,u0,u1,I] of colSegs()){const rx=nx-w.a[0],rz=nz-w.a[1];const u=clamp(rx*I.tx+rz*I.tz,u0,u1);const px=w.a[0]+I.tx*u,pz=w.a[1]+I.tz*u;const ddx=nx-px,ddz=nz-pz,dd=Math.hypot(ddx,ddz);const lim=R+WT/2;if(dd<lim&&dd>1e-5){nx=px+ddx/dd*lim;nz=pz+ddz/dd*lim}}
 const H=D.plot/2+60;PL.x=clamp(nx,-H,H);PL.z=clamp(nz,-H,H);
 // stairs
 let foot=null;for(const it of D.items){if(!ITEMS[it.t]||!ITEMS[it.t].stair)continue;if(it.l!==PL.L&&it.l!==PL.L-1)continue;const cc=Math.cos(-(it.r||0)),ss=Math.sin(-(it.r||0));const dx=PL.x-it.x,dz=PL.z-it.z;const lx=dx*cc+dz*ss,lz=-dx*ss+dz*cc;if(Math.abs(lx)<.6&&Math.abs(lz)<2.2){const t=clamp((lz+2.08)/4.16,0,1);foot=it.y+t*LH;PL.L=t>.5?it.l+1:it.l;break}}
 if(foot==null){while(PL.L>0&&!hasFloor(PL.L,PL.x,PL.z))PL.L--;foot=floorY(PL.L,PL.x,PL.z)}
 PL.y=lerp(PL.y,foot,Math.min(1,dt*12));const ey=PL.y+1.62;cam.position.set(PL.x,ey,PL.z);_e.set(PL.pitch,PL.yaw,0,'YXZ');cam.quaternion.setFromEuler(_e);
 walkStep.t=(walkStep.t||0)+dt;if(walkStep.t>.5){walkStep.t=0;updLights()}}

/* ---------- top buttons ---------- */
$('#bUndo').onclick=undo;
$('#bUp').onclick=()=>{if(VL>=3)return;VL++;selId=0;rebuildAll();camUpd();toast(lvlName(VL))};
$('#bDown').onclick=()=>{if(VL<=0)return;VL--;selId=0;rebuildAll();camUpd();toast(lvlName(VL))};
$('#bWalls').onclick=()=>{wallsLow=!wallsLow;$('#bWalls').textContent=wallsLow?'Murs bas':'Murs hauts';$('#bWalls').classList.toggle('on',wallsLow);rebuildWalls();rebuildRoofs()};
$('#bRoof').onclick=()=>{roofsOn=!roofsOn;updRoofBtn();rebuildRoofs()};
$('#bWalk').onclick=()=>{walk?stopWalk():startWalk()};$('#walkExit').onclick=()=>stopWalk();
$('#bTime').onclick=()=>{const L=['jour','soir','nuit'];ST.time=L[(L.indexOf(ST.time)+1)%3];saveSet();applySky();toast({jour:'Plein jour',soir:'Coucher de soleil',nuit:'Nuit : les lampes s’allument'}[ST.time])};
let photo=false;$('#bPhoto').onclick=()=>{photo=!photo;$('#bottom').classList.toggle('hide',photo||walk);gHelp.visible=!photo&&TOOL!=='vue';$('#top').style.opacity=photo?.35:1;if(photo){selId=0;updSel()}updHint();toast(photo?'Mode photo : touche 📷 pour revenir':'Interface affichée');dirty=2};
function confirmBox(t,yes){$('#cfTxt').textContent=t;$('#confirm').classList.remove('hide');$('#cfYes').onclick=()=>{$('#confirm').classList.add('hide');yes()};$('#cfNo').onclick=()=>$('#confirm').classList.add('hide')}
function applyQuality(){const q=Q();PRM=Math.min(devicePixelRatio||1,q.pr);PR=PRM;RD.setPixelRatio(PR);resize();if(sun.shadow.mapSize.x!==q.sh){sun.shadow.mapSize.set(q.sh,q.sh);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}initLights();updLights();grassSoon();$('#fps').classList.toggle('hide',!ST.fps);if(FX)FX.grade.uniforms.oled.value=ST.oled?1:0;shadowDirty()}
function openSet(){const B=$('#setBody');B.innerHTML='';const sec=t=>el('div','sec',t);const wrap=els=>{const d=el('div','chips');els.forEach(e=>d.appendChild(e));return d};
 B.append(sec('Qualité graphique'),wrap(chips(Object.entries(QL).map(([k,v])=>[k,v.n]),ST.q,v=>{ST.q=v;saveSet();applyQuality();openSet()})));
 B.append(el('p',null,'120 FPS (conseillé) : vise la fréquence max de ton écran, la résolution s’adapte toute seule. Ultra réaliste : pleine résolution, plus d’herbe, halo lumineux. Économie : pour les vieux téléphones.'));
 B.append(sec('Rendu OLED (noirs profonds, couleurs vives)'),wrap(chips([[true,'Activé'],[false,'Naturel']],ST.oled,v=>{ST.oled=v;saveSet();applyQuality();openSet()})));
 B.append(sec('Compteur FPS'),wrap(chips([[true,'Afficher'],[false,'Masquer']],ST.fps,v=>{ST.fps=v;saveSet();applyQuality();openSet()})));
 B.append(sec('Terrain'),wrap([act('Recommencer à zéro',()=>confirmBox('Effacer tout ton domaine et repartir d’un terrain vide ?',()=>{newGame(false,D.plot);$('#settings').classList.add('hide')}),'red')]));
 B.append(sec('Commandes'),el('p',null,'Un doigt : utiliser l’outil, ou tourner la vue. Deux doigts : déplacer, pincer pour zoomer, tourner pour pivoter. Balade : joystick à gauche, glisser à droite pour regarder. Sur ordinateur : clic droit pour tourner, molette, ZQSD/WASD en balade.'));
 $('#settings').classList.remove('hide')}
$('#bSet').onclick=openSet;$('#mSet').onclick=openSet;$('#mHelp').onclick=showHelp;$('#setClose').onclick=()=>$('#settings').classList.add('hide');

/* ---------- demo house ---------- */
function room(x0,z0,x1,z1,l,ext,int){const cx=(x0+x1)/2,cz=(z0+z1)/2;for(const [a,b] of[[[x0,z0],[x1,z0]],[[x1,z0],[x1,z1]],[[x1,z1],[x0,z1]],[[x0,z1],[x0,z0]]]){const w={id:nid(),a,b,l,h:LH,fa:ext,fb:ext};const I=wInfo(w);const mx=(a[0]+b[0])/2+I.nx*.3,mz=(a[1]+b[1])/2+I.nz*.3;if(Math.abs(mx-cx)<(x1-x0)/2&&Math.abs(mz-cz)<(z1-z0)/2)w.fa=int;else w.fb=int;D.walls.push(w)}}
function iwall(a,b,l,f){const w={id:nid(),a,b,l,h:LH,fa:f,fb:f};D.walls.push(w);return w}
function opOn(w,u,t,o={}){D.ops.push(Object.assign({id:nid(),w:w.id,u,t,c:'#2f3236'},o))}
function wallAtPts(a,b){return D.walls.find(w=>near(w.a,a)&&near(w.b,b)||near(w.a,b)&&near(w.b,a))}
function it(t,x,z,r=0,o={}){const def=ITEMS[t];const l=o.l||0;const i=Object.assign({id:nid(),t,x,z,r,l,y:0},o);if(def.pl==='ceil')i.y=base(l+1)-def.h;else if(def.pl==='wall')i.y=base(l)+SLAB+(def.wy!=null?def.wy:1.4);else i.y=supportY(i,x,z);D.items.push(i);return i}
function demo(){const E='enduit:#ece4d4',I='peinture:#f2efe9';
 room(-6,-8,6,0,0,E,I);const wx1=iwall([-1,-8],[-1,0],0,I),wz=iwall([-6,-4],[-1,-4],0,I),wb=iwall([-3.5,-8],[-3.5,-4],0,'faience:#f4f2ee');
 const F=wallAtPts([-6,0],[6,0])||wallAtPts([6,0],[-6,0]),B=wallAtPts([6,-8],[-6,-8]),R=wallAtPts([6,-8],[6,0]),L=wallAtPts([-6,0],[-6,-8]);
 const uF=x=>Math.abs(x-F.a[0]),uB=x=>Math.abs(x-B.a[0]),uR=z=>Math.abs(z-R.a[1]),uL=z=>Math.abs(z-L.a[1]);
 opOn(F,uF(1.2),'entree',{dc:'#22303d'});opOn(F,uF(4),'baie');opOn(F,uF(-3.5),'fenetre',{v:1,vc:'#4f6b5a'});
 opOn(B,uB(3.5),'fenetre');opOn(B,uB(.8),'portefen');opOn(B,uB(-2.3),'fenetre',{v:1,vc:'#4f6b5a'});opOn(B,uB(-4.8),'petite');opOn(R,uR(-4.5),'grande');opOn(L,uL(-2),'fenetre',{v:1,vc:'#4f6b5a'});
 opOn(wx1,Math.abs(-2-wx1.a[1]),'porte',{c:'#f4f4f2'});opOn(wx1,Math.abs(-6-wx1.a[1]),'porte',{c:'#f4f4f2'});opOn(wz,Math.abs(-4.75-wz.a[0]),'porte',{c:'#f4f4f2'});
 fillRect(0,-1,-8,6,0,'hongrie');fillRect(0,-6,-4,-1,0,'parquet');fillRect(0,-3.5,-8,-1,-4,'parquet');fillRect(0,-6,-8,-3.5,-4,'marbre');fillRect(0,-6,0,6,3,'deck');fillRect(0,-3,-11,7,-8,'deck');
 for(const [l,k] of Object.entries({}))0;
 for(let z=3;z<D.plot/2;z++)for(let x=0;x<2;x++)D.ter[(x+0)+':'+z]='gravier';for(let x=-8;x<-6;x++)for(let z=-16;z<-2;z++)D.ter[x+':'+z]='fleurs';for(let x=10;x<14;x++)for(let z=-14;z<-8;z++)D.ter[x+':'+z]='potager';
 D.roofs.push({id:nid(),x0:-6,z0:-8,x1:6,z1:0,l:0,t:'4p',m:'ardoise',c:'',p:28,g:'enduit:#ece4d4',ch:1,sol:0,dir:0});
 D.pools.push({id:nid(),x0:-2,z0:-17,x1:6,z1:-13,m:'dalles'});
 const H=D.plot/2-.3;D.fences.push({id:nid(),a:[-H,H],b:[H,H],t:'blanche',c:'#f2f0ec'});for(const [a,b] of[[[H,H],[H,-H]],[[H,-H],[-H,-H]],[[-H,-H],[-H,H]]])D.fences.push({id:nid(),a,b,t:'haie'});
 // living
 it('tapis',3.9,-2.3,Math.PI/2,{c:'#8c6f5a'});it('canape3',2.4,-2.3,Math.PI/2,{c:'#8f939a'});it('tableBasse',3.9,-2.3,Math.PI/2);it('meubleTV',5.65,-2.3,-Math.PI/2);it('tv',5.65,-2.3,-Math.PI/2);
 it('fauteuil',4.2,-.85,Math.PI,{c:'#c98a3c'});it('plante',5.45,-.6);it('lampadaire',2.2,-.8);it('biblio',3.9,-3.9,0);it('suspension',3.9,-2.3);
 it('table',.45,-2.2,Math.PI/2);for(const [x,z,r] of[[-.05,-2.75,Math.PI/2],[-.05,-1.65,Math.PI/2],[.95,-2.75,-Math.PI/2],[.95,-1.65,-Math.PI/2]])it('chaise',x,z,r);it('suspensions3',.45,-2.2,Math.PI/2);it('vase',.45,-2.2);
 it('cuisBas',5.55,-7.6);it('cuisson',4.95,-7.6);it('cuisBas120',4.05,-7.6);it('evier',2.85,-7.6);it('frigoUS',1.8,-7.55);it('cuisHaut',5.55,-7.75);it('hotte',4.95,-7.68);it('cuisHaut',4.35,-7.75);
 it('ilot',3.6,-5.6);it('tabouret',3.0,-4.9,Math.PI);it('tabouret',4.2,-4.9,Math.PI);it('vaisselle',3.6,-5.6);it('cafe',5.6,-7.6);it('tableau',-.88,-5.5,Math.PI/2,{m:'2'});it('tableauG',2.2,-.12,Math.PI);
 // bedroom 1
 it('litD',-4.78,-2,Math.PI/2,{c:'#9fb39a'});it('chevet',-5.65,-.75,Math.PI/2);it('chevet',-5.65,-3.25,Math.PI/2);it('lampeChevet',-5.65,-.75);it('lampeChevet',-5.65,-3.25);it('armoire',-2,-3.58,0);it('tapis',-3.4,-2,Math.PI/2,{c:'#c9c2b6',m:'tapisB'});it('plafonnier',-3.5,-2);it('tableau',-5.88,-2,Math.PI/2,{m:'4',y:SLAB+1.75});
 // bedroom 2
 it('litS',-2.25,-6.92,0,{c:'#a7c0d8'});it('bureau',-1.8,-4.45,Math.PI);it('chaiseB',-1.8,-5.0,0);it('ordi',-1.8,-4.4,Math.PI);it('plafonnier',-2.25,-6);
 // bathroom
 it('baignoire',-4.75,-7.5);it('vasque2',-5.62,-5.2,Math.PI/2);it('miroirSdb',-5.89,-5.2,Math.PI/2);it('wc',-3.82,-4.6,-Math.PI/2);it('plantePetite',-5.6,-4.4);
 // terrace & garden
 it('tableJ',-3.2,1.6);it('parasol',-3.2,1.6);it('salonJ',4,1.7);it('transat',-.5,-12.2,Math.PI);it('transat',.6,-12.2,Math.PI);it('barbecue',6.2,-9.8,Math.PI);it('lampJ',2.8,8);it('lampJ',2.8,14);it('lampJ',-.3,8);it('lampJ',-.3,14);
 it('portail',1,D.plot/2-.3);it('boiteL',3.2,D.plot/2-.6,Math.PI);it('arbre',-15,-15);it('arbre2',14,-15);it('feuillu',-13,9);it('feuillu',13,12);it('olivier',-5,2.4);it('olivier',6.6,2.4);
 it('cabane',-15,-3,Math.PI/2);it('trampoline',13,1);it('balancoire',12,-20+5);it('potsF',2.5,.6);it('buisson',-8,4);it('buisson',8,4);it('bancJ',-14,14,Math.PI);it('fontaine',-12,-12);it('voiture',8.5,12,0,{c:'#7d1f1f'});
}

function villa(){const E='enduit:#f4f3ef',I='peinture:#f4f2ee',BD='bardage:#4a3a2c',FA='faience:#f4f2ee';const P2=Math.PI/2,PI=Math.PI;
 room(-7,-6,7,4,0,E,I);const wc=iwall([-7,-2],[-4.5,-2],0,I),wc2=iwall([-4.5,-6],[-4.5,-2],0,I);
 const F=wallAtPts([-7,4],[7,4]),B=wallAtPts([7,-6],[-7,-6]),R=wallAtPts([7,-6],[7,4]),L=wallAtPts([-7,4],[-7,-6]);const uX=(w,x)=>Math.abs(x-w.a[0]),uZ=(w,z)=>Math.abs(z-w.a[1]);
 opOn(F,uX(F,-4),'entree',{dc:'#1d1f22'});opOn(F,uX(F,0),'baie');opOn(F,uX(F,3.5),'baie');opOn(F,uX(F,6.1),'petite');
 opOn(B,uX(B,-1.5),'vitre');opOn(B,uX(B,3.4),'haute');opOn(B,uX(B,6),'portefen');opOn(B,uX(B,-5.8),'petite');opOn(R,uZ(R,-1),'grande');opOn(L,uZ(L,-4),'fenetre');
 opOn(wc,uX(wc,-5.6),'porte',{c:'#f4f4f2'});
 fillRect(0,-7,-6,7,4,'beton');fillRect(0,-7,-6,-4.5,-2,'terrazzo');fillRect(0,-7,4,7,7.5,'deck');fillRect(0,-5,-9.5,7,-6,'deck');fillRect(0,7,8,11,D.plot/2,'paves');
 // upper floor (box in wood cladding)
 room(-7,-6,1,4,1,BD,I);const u1=iwall([-3,-6],[-3,4],1,I),u2=iwall([-7,-2],[-3,-2],1,FA);
 const F1=wallAtPts([-7,4],[1,4]),B1=wallAtPts([1,-6],[-7,-6]),R1=wallAtPts([1,-6],[1,4]);
 opOn(F1,uX(F1,-1),'baie');opOn(F1,uX(F1,-5),'fenetre');opOn(B1,uX(B1,-1),'grande');opOn(B1,uX(B1,-5),'petite');opOn(R1,uZ(R1,-1),'vitre');
 opOn(u1,uZ(u1,1.5),'porte',{c:'#f4f4f2'});opOn(u2,uX(u2,-4.2),'porte',{c:'#f4f4f2'});
 fillRect(1,-7,-6,1,4,'strat');fillRect(1,-7,-6,-3,-2,'marbre');fillRect(1,-7,-.5,-5.5,3.5,null);
 D.roofs.push({id:nid(),x0:1,z0:-6,x1:7,z1:4,l:0,t:'plat',m:'vegetal',c:'',p:0,g:E,ch:0,sol:0,dir:0});
 D.roofs.push({id:nid(),x0:-7,z0:-6,x1:1,z1:4,l:1,t:'plat',m:'plat',c:'',p:0,g:BD,ch:0,sol:1,dir:0});
 D.pools.push({id:nid(),x0:-4,z0:-15,x1:6,z1:-11,m:'dalles'});
 for(let z=8;z<D.plot/2;z++)for(let x=-5;x<-3;x++)D.ter[x+':'+z]='gravier';for(let x=-14;x<-9;x++)for(let z=-8;z<4;z++)D.ter[x+':'+z]='fleurs';
 const H=D.plot/2-.3;D.fences.push({id:nid(),a:[-H,H],b:[H,H],t:'fer',c:'#151618'});for(const [a,b] of[[[H,H],[H,-H]],[[H,-H],[-H,-H]],[[-H,-H],[-H,H]]])D.fences.push({id:nid(),a,b,t:'haie'});
 // ground: living, kitchen, dining, office, wc, stairs
 it('escalier',-6.4,1.55,0);
 it('tapis',3.4,1.4,P2,{c:'#b9b0a2',m:'tapisB'});it('canape3',1.7,1.4,P2,{c:'#d6d1c8'});it('tableBasse',3.4,1.4,P2);it('meubleTV',6.6,1.4,-P2);it('tv',6.6,1.4,-P2);it('fauteuil',3.6,3.2,PI,{c:'#2f4a5c'});it('lampadaire',1.5,3.3);it('suspension',3.4,1.4);it('plante',6.4,3.4);it('tableauG',4,-1.9+.0,PI);
 it('cuisBas',4.55,-5.6);it('cuisson',3.95,-5.6);it('cuisBas120',3.05,-5.6);it('evier',1.85,-5.6);it('frigoUS',.75,-5.55);it('cuisHaut',4.55,-5.75);it('hotte',3.95,-5.68);
 it('ilot',3,-3.4);it('tabouret',2.4,-2.7,PI);it('tabouret',3.6,-2.7,PI);it('vaisselle',3,-3.4);
 it('table',-1.5,-1.2,P2);for(const [x,z,r] of[[-2,-1.75,P2],[-2,-.65,P2],[-1,-1.75,-P2],[-1,-.65,-P2]])it('chaise',x,z,r);it('suspensions3',-1.5,-1.2,P2);it('vase',-1.5,-1.2);
 it('wc',-6.6,-3.5,P2);it('vasque2',-6.62,-5.2,P2);it('miroirSdb',-6.89,-5.2,P2);
 it('bureau',-3.2,-5.55,0);it('chaiseB',-3.2,-5.0,PI);it('ordi',-3.2,-5.6,0);it('plante',-4.1,-.5);
 // upper: master bedroom + bathroom + landing
 const o={l:1};it('litD',-1.78,-1.5,P2,{l:1,c:'#cfc6b8'});it('chevet',-2.65,-.25,P2,o);it('chevet',-2.65,-2.75,P2,o);it('lampeChevet',-2.65,-.25,0,o);it('lampeChevet',-2.65,-2.75,0,o);
 it('armoire',-.5,-5.58,0,o);it('tapis',-.4,-1.5,P2,{l:1,c:'#d9d2c4'});it('plafonnier',-1,-1.5,0,o);it('fauteuil',.2,3.2,PI,{l:1,c:'#9a5a2e'});it('plante',.5,-4.3,0,o);
 it('baignoire',-4.75,-5.5,0,o);it('vasque2',-6.62,-3.4,P2,o);it('miroirSdb',-6.89,-3.4,P2,o);it('plafonnier',-5,-4,0,o);it('plafonnier',-4.5,1.5,0,o);it('plante',-3.6,3.4,0,o);
 // outside
 it('salonJ',4,5.8);it('tableJ',-1.5,5.9);it('parasol',-1.5,5.9);it('transat',-1.6,-8.4,PI);it('transat',-.4,-8.4,PI);it('transat',.8,-8.4,PI);it('barbecue',6.3,-8.6,PI);
 for(const z of[9,13,17])for(const x of[-5.4,-2.6])it('lampJ',x,z);it('portail',-4,D.plot/2-.3);it('boiteL',-1.8,D.plot/2-.6,PI);it('voiture',9,13,0,{c:'#1c1d20'});
 it('olivier',-8.5,5.5);it('olivier',8.5,5.5);it('feuillu',-14,12);it('feuillu',14,-12);it('arbre',-15,-16);it('arbre2',15,-17);it('buisson',-8,-7);it('buisson',8,-7);it('buisson',-8,1);it('bancJ',-12,-15,0);
}

function opAt(l,x,z,t,o={}){for(const w of D.walls){if(w.l!==l)continue;const I=wInfo(w),rx=x-w.a[0],rz=z-w.a[1],u=rx*I.tx+rz*I.tz,v=rx*I.nx+rz*I.nz;if(Math.abs(v)<.06&&u>0&&u<I.L){D.ops.push(Object.assign({id:nid(),w:w.id,u,t,c:'#2f3236'},o));return}}}
function chalet(){const E='bois:#7a5a3a',I='lambris',P2=Math.PI/2,PI=Math.PI;
 room(-5,-4,5,4,0,E,I);iwall([1,-4],[1,4],0,I);iwall([1,0],[5,0],0,'faience:#f4f2ee');
 opAt(0,-2,4,'entree',{dc:'#5e1f2a'});opAt(0,-3.6,4,'fenetre',{v:1,vc:'#3f6b45'});opAt(0,2.5,4,'fenetre',{v:1,vc:'#3f6b45'});opAt(0,-1.5,-4,'baie');opAt(0,3,-4,'fenetre',{v:1,vc:'#3f6b45'});opAt(0,-5,-1,'grande');opAt(0,5,2,'petite');
 opAt(0,1,-2,'porte',{c:'#b89670'});opAt(0,1,2.2,'porte',{c:'#b89670'});
 fillRect(0,-5,-4,1,4,'pin');fillRect(0,1,-4,5,0,'pin');fillRect(0,1,0,5,4,'tomettes');fillRect(0,-5,4,5,6.5,'deck');fillRect(0,-5,-7,1,-4,'deck');
 D.roofs.push({id:nid(),x0:-5,z0:-4,x1:5,z1:4,l:0,t:'2p',m:'tuilesG',c:'',p:38,g:E,ch:1,sol:0,dir:1});
 const H=D.plot/2-.3;D.fences.push({id:nid(),a:[-H,H],b:[H,H],t:'bois',c:'#8a6a4a'});for(const [a,b] of[[[H,H],[H,-H]],[[H,-H],[-H,-H]],[[-H,-H],[-H,H]]])D.fences.push({id:nid(),a,b,t:'palissade',c:'#8a6a4a'});
 for(let z=7;z<D.plot/2;z++)for(let x=-3;x<-1;x++)D.ter[x+':'+z]='gravier';
 it('chemineeP',-4.6,-.5,P2);it('chesterfield',-2.3,-.5,P2,{c:'#6b4630'});it('tapis',-3.3,-.5,P2,{c:'#7a3b2e'});it('tableBasse',-3.3,-.5,P2,{m:'noyer'});it('rocking',-3.9,2.6,PI-.5);it('lampadaire',-1.4,1.7);
 it('tableR',-1.2,-2.6,0);for(const [x,z,r] of[[-1.2,-3.3,0],[-1.2,-1.9,PI],[-1.9,-2.6,P2],[-.5,-2.6,-P2]])it('chaiseRot',x,z,r);it('lustre',-1.2,-2.6);it('trophee',-4.89,-2.6,P2);
 it('cuisBas',.55,3.55,PI,{c:'#4f6b5a'});it('cuisson',-.05,3.55,PI,{c:'#4f6b5a'});it('evier',-.85,3.55,PI,{c:'#4f6b5a'});it('frigo',-4.6,3.58,PI,{c:'#e8e2d4'});
 it('litD',3,-2.9,0,{c:'#a52a2a',m:'laine'});it('chevet',1.95,-3.6);it('chevet',4.05,-3.6);it('lampeChevet',1.95,-3.6);it('lampeChevet',4.05,-3.6);it('commode',4.55,-1.2,-P2);it('plafonnier',3,-2);
 it('douche',4.3,3.3);it('lavabo',2,.4,PI);it('wc',1.4,3.4,P2);it('serviettes',2,.4);
 it('salonJ',2.5,5.3,PI);it('bainNordique',-3,-5.8);it('bucher',4,-5.2,PI);it('lanterne',-2.6,4.4);it('arbre2',-14,-14);it('arbre2',-10,-16);it('arbre2',13,-15);it('arbre',15,10);it('arbre2',-15,10);it('rocher',-8,8);it('rocher',9,-8);it('chien',0,6,.6);it('mangeoire',-9,2);it('veloE',6.2,3,P2);
}
function mas(){const E='moellon',I='enduit:#efe6d6',P2=Math.PI/2,PI=Math.PI;
 room(-6,-4,6,4,0,E,I);iwall([-1,-4],[-1,4],0,I);iwall([2.5,-4],[2.5,0],0,'faience:#f4f2ee');
 room(-6,-4,6,4,1,E,I);iwall([0,-4],[0,4],1,I);iwall([-6,0],[-2.5,0],1,I);
 const V={v:1,vc:'#7a8f9a'};opAt(0,-3.5,4,'entree',{dc:'#3d6a99'});opAt(0,-.8+3,4,'portefen',V);opAt(0,4.5,4,'portefen',V);opAt(0,-5,4,'fenetre',V);opAt(0,-3,-4,'fenetre',V);opAt(0,1,-4,'fenetre',V);opAt(0,4.2,-4,'petite',V);opAt(0,-6,-1,'fenetre',V);opAt(0,6,-2,'fenetre',V);
 opAt(0,-1,1.5,'arche');opAt(0,2.5,-1.5,'porte',{c:'#f2f0ec'});
 opAt(1,-4,4,'fenetre',V);opAt(1,-1.5,4,'fenetre',V);opAt(1,2,4,'fenetre',V);opAt(1,4.5,4,'fenetre',V);opAt(1,-3,-4,'fenetre',V);opAt(1,3,-4,'fenetre',V);opAt(1,-6,-2,'petite',V);opAt(1,6,2,'fenetre',V);
 opAt(1,0,2,'porte',{c:'#f2f0ec'});opAt(1,0,-2,'porte',{c:'#f2f0ec'});opAt(1,-4,0,'porte',{c:'#f2f0ec'});
 fillRect(0,-6,-4,6,4,'tomettes');fillRect(0,2.5,-4,6,0,'ciment');fillRect(0,-6,4,6,7,'dalles');
 fillRect(1,-6,-4,6,4,'parquet');fillRect(1,-6,-4,0,0,'carreaux');fillRect(1,-2.2,-3.6,-1,.6,null);
 D.roofs.push({id:nid(),x0:-6,z0:-4,x1:6,z1:4,l:1,t:'2p',m:'tuiles',c:'',p:30,g:E,ch:1,sol:0,dir:0});
 D.pools.push({id:nid(),x0:-4,z0:-15,x1:5,z1:-10.5,m:'dalles'});
 const H=D.plot/2-.3;D.fences.push({id:nid(),a:[-H,H],b:[H,H],t:'muret'});for(const [a,b] of[[[H,H],[H,-H]],[[H,-H],[-H,-H]],[[-H,-H],[-H,H]]])D.fences.push({id:nid(),a,b,t:'muret'});
 for(let z=7;z<D.plot/2;z++)for(let x=-4;x<-2;x++)D.ter[x+':'+z]='gravier';for(let x=8;x<12;x++)for(let z=-12;z<-6;z++)D.ter[x+':'+z]='potager';for(let x=-12;x<-8;x++)for(let z=-4;z<6;z++)D.ter[x+':'+z]='fleurs';
 it('escalier',-1.6,-1.5,0);
 it('chemineeP',-5.6,-1,P2);it('canape3',-3.5,1.3,0,{c:'#ece0c8'});it('club',-4.9,-1.2+3,P2+.3);it('tapis',-3.5,0,0,{c:'#a52a2a'});it('tableBasse',-3.5,0,0,{m:'noyer'});it('biblio',-3.2,-3.6,0);it('horloge',-1.4,3.6,PI);
 it('tableExt',1,1.5,P2,{m:'chene'});for(const z of[.6,1.5,2.4])for(const [x,r] of[[.4,P2],[1.6,-P2]])it('chaise',x,z,r);it('lustre',1,1.5);it('buffet',2.2,3.6,PI);
 it('piano_c',4.3,-3.55,0);it('cuisBas',3.3,-3.6,0,{c:'#9fb39a'});it('cuisBas',5.3,-3.6,0,{c:'#9fb39a'});it('evier',4.5,-.45,PI,{c:'#9fb39a'});it('caveVin',5.6,-1.2,-P2);it('vaisselier',3,-.3,PI);
 const o={l:1};it('litBal',-3,-2.8,0,o);it('chevet',-4.2,-3.6,0,o);it('commode',-5.55,-1.5,P2,o);it('plafonnier',-3,-2,0,o);
 it('litD',3,2.9,PI,{l:1,c:'#7a8f9a'});it('chevet',1.8,3.6,PI,o);it('chevet',4.2,3.6,PI,o);it('lampeChevet',1.8,3.6,0,o);it('armoire',5.6,0,-P2,o);it('plafonnier',3,2,0,o);
 it('litS',3,-3,0,{l:1,c:'#e2a9a4'});it('cheval',4.5,-1.5,0,o);it('jouets',1.5,-3.6,0,o);
 it('baignoireI',-3,2,P2,o);it('vasquePied',-5.5,3.4,P2,o);it('wc',-1,.4+3,PI,o);
 it('pergola',0,5.5);it('tableJ',0,5.5);it('olivier',-7.5,5);it('olivier',7.5,5);it('fontaine',-9,-12);it('transat',-2,-9.5,PI);it('transat',-.8,-9.5,PI);it('palmier',7,-12);it('poulailler',12,-15);it('ficus',-1.8,3.5);it('feuillu',-14,-14);it('feuillu',14,13);it('chat',-3,1.3);
}
function loft(){const E='briqueF',I='briqueB',P2=Math.PI/2,PI=Math.PI;
 room(-7,-5,4,5,0,E,I);const n0=D.walls.length;room(4,-5,10,2,0,E,'beton');D.walls=D.walls.filter((w,i)=>!(i>=n0&&w.a[0]===4&&w.b[0]===4));iwall([-7,-1],[-3,-1],0,'faience:#1b1c1f');iwall([-3,-5],[-3,-1],0,I);
 opAt(0,-1,5,'vitre');opAt(0,2.5,5,'entree',{dc:'#151618'});opAt(0,-5,5,'fenetre');opAt(0,0,-5,'vitre');opAt(0,-7,2,'grande');opAt(0,7,2,'garage',{dc:'#33373c'});opAt(0,4,-1.5,'porte',{c:'#151618'});opAt(0,-3,-3,'porte',{c:'#151618'});opAt(0,10,-1.5,'petite');opAt(0,-5,-5,'haute');
 fillRect(0,-7,-5,4,5,'beton');fillRect(0,-7,-5,-3,-1,'damier');fillRect(0,4,-5,10,2,'carreaux');fillRect(0,4,2,10,D.plot/2,'paves');fillRect(0,-7,5,4,7.5,'gres');
 D.roofs.push({id:nid(),x0:-7,z0:-5,x1:4,z1:5,l:0,t:'1p',m:'zinc',c:'',p:12,g:E,ch:0,sol:1,dir:1});D.roofs.push({id:nid(),x0:4,z0:-5,x1:10,z1:2,l:0,t:'plat',m:'plat',c:'',p:0,g:E,ch:0,sol:0,dir:0});
 const H=D.plot/2-.3;D.fences.push({id:nid(),a:[-H,H],b:[H,H],t:'grillage',c:'#2c3a2f'});for(const [a,b] of[[[H,H],[H,-H]],[[H,-H],[-H,-H]],[[-H,-H],[-H,H]]])D.fences.push({id:nid(),a,b,t:'bambou'});
 it('angle',-3.5,2.6,0,{c:'#33373c',m:'cuir'});it('tapisR',-3.2,1.5,0,{c:'#5f6368'});it('tableBasseR',-3.2,1.5);it('homeCine',-3.2,-.85,0);it('enceinte',-5,-.8);it('enceinte',-1.4,-.8);it('lampArc',-6.4,3.5,P2);it('vinyle',-6.5,.5);
 it('bar',2,-3.5,0);it('tabouret',1.4,-2.8,PI);it('tabouret',2.6,-2.8,PI);it('caveVin',3.6,-4.6,-P2);it('billard',1.3,1.2,P2);it('spots',1.3,1.2,P2);it('ampoules',-3.2,1.5);it('neon',-6.95,-.2+1,P2);it('plante',3.5,4.5);it('strelitzia',-6.5,4.5);it('arcade',-2.6,4.6,PI);
 it('douche',-6.4,-4.4);it('vasque2',-5,-1.45,PI);it('wc',-3.45,-3,-P2);
 it('voitureS',7,-1.8,0);it('etabli',8.6,-4.6,0);it('outils',5,-4.7,0);it('moto',9.3,-2.5,0);it('etagereG',9.7,-.2,-P2);it('compresseur',4.6,-.5);
 it('bureauAssis',-1.5,-4.5,0);it('ecranX2',-1.5,-4.6);it('fauteuilG',-1.5,-3.8,PI);
 it('salonJ',-3,6.3,PI);it('brasero',0,6.4);it('bambou',-8,6);it('palmier',-12,-12);it('trampo2',13,10,-P2);it('jacuzzi',-10,-14);it('chien',2,8,1);
}
function newGame(withDemo,plot){D=blank(plot||D&&D.plot||40);UNDO.length=0;VL=0;selId=0;const MF={villa,chalet,mas,loft};if(MF[withDemo])MF[withDemo]();else if(withDemo)demo();buildWorld();Object.assign(CAM,{tx:0,tz:-3,dist:withDemo?34:45,yaw:.75,pitch:.55});roofsOn=true;updRoofBtn();rebuildAll();camUpd();save()}

/* ---------- menu ---------- */
let plotSel=40;function plotChips(){const c=$('#plotSz');c.innerHTML='';chips([[30,'30 × 30 m'],[40,'40 × 40 m'],[60,'60 × 60 m'],[80,'80 × 80 m']],plotSel,v=>{plotSel=v;plotChips()}).forEach(b=>c.appendChild(b))}
function startGame(){$('#menu').classList.add('hide');$('#top').classList.remove('hide');$('#bottom').classList.remove('hide');setTool('vue');updLvl();updRoofBtn();updHint();let seen=null;try{seen=localStorage.getItem('mon-domaine-help')}catch(e){}if(!seen)showHelp()}
$('#mCont').onclick=()=>startGame();
$('#mDemo').onclick=()=>{newGame(true,Math.max(40,plotSel));startGame()};for(const k of['villa','chalet','mas','loft']){const b=document.getElementById('m_'+k);if(b)b.onclick=()=>{newGame(k,Math.max(40,plotSel));startGame()}}
$('#mNew').onclick=()=>{newGame(false,plotSel);startGame()};


/* ---------- simple controls: hint bar, camera pad, help ---------- */
function hintText(){const p=TP[TOOL]||{};
 if(selId){const it=D.items.find(i=>i.id===selId);return '✋ Glisse « '+(it&&ITEMS[it.t]?ITEMS[it.t].n:'l’objet')+' » pour le déplacer · règle-le en bas'}
 switch(TOOL){
 case 'vue':return '👆 Glisse pour tourner · ✌️ Pince pour zoomer';
 case 'murs':return p.mode==='piece'?'✏️ Glisse ton doigt pour dessiner une pièce':'✏️ Glisse ton doigt pour tracer un mur';
 case 'ouv':return '🚪 Touche un mur pour poser : '+OPT[p.t].n;
 case 'sols':return {piece:'🟫 Touche une pièce pour poser le sol',rect:'🟫 Glisse pour couvrir une zone',pinceau:'🖌️ Frotte pour peindre le sol',gomme:'🧽 Frotte pour effacer le sol'}[p.mode];
 case 'peinture':return p.mode==='piece'?'🎨 Touche un mur : toute la pièce est peinte':'🎨 Touche un côté de mur pour le peindre';
 case 'toits':return '🏠 Touche « Toit auto » en bas, ou glisse au-dessus des murs';
 case 'meubles':case 'jardin':return p.id?'👇 Touche pour poser : '+ITEMS[p.id].n:'Choisis un objet en bas · un objet posé se déplace au doigt';
 case 'clotures':return '🚧 Glisse ton doigt pour tracer la clôture';
 case 'terrain':return p.mode==='rect'?'🌱 Glisse pour couvrir une zone':'🌱 Frotte avec le doigt pour peindre le terrain';
 case 'piscine':return '🏊 Glisse ton doigt pour dessiner la piscine';
 case 'gomme':return '🧽 Touche ce que tu veux enlever';}return ''}
function updHint(){const h=$('#hint');if(!h)return;if(walk||photo){h.classList.add('hide');$('#camPad').classList.add('hide');return}h.classList.remove('hide');$('#camPad').classList.remove('hide');
 h.innerHTML='';h.appendChild(el('span','',hintText()));const p=TP[TOOL];
 if((TOOL==='meubles'||TOOL==='jardin')&&p&&p.id&&!selId){const b=el('button','hb','✓ Terminé');b.onclick=()=>{p.id=null;buildPanel()};h.appendChild(b)}
 if(selId){const b=el('button','hb','✓ OK');b.onclick=()=>{selId=0;updSel();buildPanel()};h.appendChild(b)}}
let camHold=null;
function camTween(to,ms=450){const fr={...CAM},t0=performance.now();let da=to.yaw!=null?Math.atan2(Math.sin(to.yaw-fr.yaw),Math.cos(to.yaw-fr.yaw)):0;
 const st=()=>{const k=Math.min(1,(performance.now()-t0)/ms),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;for(const key of['tx','tz','dist','pitch'])if(to[key]!=null)CAM[key]=lerp(fr[key],to[key],e);if(to.yaw!=null)CAM.yaw=fr.yaw+da*e;camUpd();if(k<1)requestAnimationFrame(st)};st()}
function houseCenter(){const ws=D.walls.filter(w=>w.l===VL);if(!ws.length)return{x:0,z:0,r:14};let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const w of ws)for(const q of[w.a,w.b]){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1])}return{x:(x0+x1)/2,z:(z0+z1)/2,r:Math.max(x1-x0,z1-z0)}}
const PADA={zin:dt=>{CAM.dist*=Math.exp(-dt*1.6)},zout:dt=>{CAM.dist*=Math.exp(dt*1.6)},rl:dt=>{CAM.yaw+=dt*1.5},rr:dt=>{CAM.yaw-=dt*1.5}};
function padLoop(){if(!camHold)return;const now=performance.now(),dt=Math.min(.05,(now-camHold.t)/1000);camHold.t=now;PADA[camHold.k](dt);camUpd();requestAnimationFrame(padLoop)}
function initPad(){const P=$('#camPad');P.innerHTML='';
 const B=[['zin','＋','Zoomer'],['rl','⟲','Tourner'],['home','⌂','Recentrer'],['zout','－','Dézoomer'],['rr','⟳','Tourner'],['top','⬒','Vue de dessus']];
 for(const [k,ic,t] of B){const b=el('button','pb',ic);b.title=t;
  if(PADA[k]){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);camHold={k,t:performance.now()};padLoop()};b.onpointerup=b.onpointercancel=()=>{camHold=null}}
  else b.onclick=()=>{if(k==='home'){const c=houseCenter();camTween({tx:c.x,tz:c.z,dist:clamp(c.r*2.4,14,90),pitch:.6})}else{camTween({pitch:CAM.pitch>1.2?.6:1.48})}};
  P.appendChild(b)}}
const HELP=[['👆','Un doigt','Glisse pour tourner autour de ta maison.'],['✌️','Deux doigts','Écarte pour zoomer, glisse pour te déplacer. Ou utilise les boutons ＋ － ⟲ ⟳ à droite.'],['🧰','Les outils','Choisis un outil en bas : la consigne s’affiche en haut de l’écran.'],['↶','Une erreur ?','Touche la flèche ↶ en haut à gauche pour annuler.'],['🚶','Balade','Touche « Balade » pour marcher dans ta maison.']];
function showHelp(){const B=$('#helpBody');B.innerHTML='';for(const [ic,t,d] of HELP){const r=el('div','hrow');r.appendChild(el('div','hic',ic));const c=el('div','');c.appendChild(el('b','',t));c.appendChild(el('div','hd',d));r.appendChild(c);B.appendChild(r)}$('#help').classList.remove('hide')}
$('#helpOk').onclick=()=>{$('#help').classList.add('hide');try{localStorage.setItem('mon-domaine-help','1')}catch(e){}};
initPad();

/* ---------- loop ---------- */
let HZ=60,HZs=[],last0=performance.now();let last=performance.now(),fpsA=60,frames=0,fpsT=0,drT=0;
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.1,(now-last)/1000);last=now;fpsA=lerp(fpsA,1/Math.max(dt,.001),.05);frames++;fpsT+=dt;
 if(fpsT>.5){if(ST.fps)$('#fps').textContent=Math.round(frames/fpsT)+' / '+HZ+' Hz · '+PR.toFixed(2)+'x';frames=0;fpsT=0}
 if(HZs.length<90){HZs.push(now-last0);if(HZs.length===90){const m=HZs.slice(10).sort((a,b)=>a-b)[40];HZ=m<10?120:m<14?90:60}}last0=now;
 drT+=dt;if(drT>1.2&&(walk||dirty)){drT=0;let np=PR;if(fpsA<HZ*.82)np=Math.max(Math.max(.7,PRM*.45),PR-.15);else if(fpsA>HZ*.95)np=Math.min(PRM,PR+.1);if(Math.abs(np-PR)>.01){PR=np;RD.setPixelRatio(PR);resize()}}
 if(walk){walkStep(dt);grassCull();dirty=1}
 if(!dirty)return;dirty=Math.max(0,dirty-1);
 if(Q().fx&&fxInit()){FX.grade.uniforms.night.value=NIGHT;FX.grade.uniforms.oled.value=ST.oled?1:0;FX.bloom.strength=.2+NIGHT*.55;FX.bloom.enabled=!!(NIGHT||Q().bd);FX.comp.render()}else RD.render(W,cam)}

/* ---------- start ---------- */
plotChips();
let started=false;
['white_stucco','white_rough_plaster','roof_slates_02','leafy_grass','asphalt_02','clay_roof_tiles_02'].forEach(f=>{TX(f+'_d.jpg',f==='asphalt_02'?6:f==='leafy_grass'?3:f.startsWith('roof')||f.startsWith('clay')?2.2:2.5);TX(f+'_n.jpg',f==='asphalt_02'?6:f==='leafy_grass'?3:f.startsWith('roof')||f.startsWith('clay')?2.2:2.5,false)});
LM.onLoad=()=>{if(started)return;started=true;try{setupEnv();const had=load();if(!had)newGame(true,40);else{buildWorld();rebuildAll();Object.assign(CAM,{tx:0,tz:-3,dist:36,yaw:.75,pitch:.55})}
 $('#mCont').classList.toggle('hide',!had);applySky();applyQuality();camUpd();buildTools();$('#loading').remove();$('#menu').classList.remove('hide');requestAnimationFrame(frame)}catch(e){$('#ltxt').textContent='Erreur : '+e.message;console.error(e)}};
window.__G={get D(){return D},CAM,camUpd,setTool,TP,startGame,newGame,applySky,ST,applyQuality,rebuildAll,startWalk,stopWalk,PL,tap,placeItem,get VL(){return VL},set VL(v){VL=v},wallAt,groundAt,itemAt};
