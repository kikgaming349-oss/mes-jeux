'use strict';
/* ===== Mon Domaine — catalogue de meubles, déco et jardin (géométrie procédurale) ===== */
const FABS={lin:{n:'Lin',fi:'rough_linen',m:.35,ro:.95},velours:{n:'Velours',fi:'velour_velvet',m:.3,ro:.9,sheen:1},cuir:{n:'Cuir',fi:'leather_white',m:.5,ro:.42,cc:.25},cuirB:{n:'Cuir brun',fi:'brown_leather',m:.5,ro:.45,cc:.3,nat:1},laine:{n:'Laine',fi:'poly_wool_herringbone',m:.4,ro:1}};
const WOODS={chene:{n:'Chêne',fi:'oak_veneer_01',m:.9,ro:.5,cc:.35},noyer:{n:'Noyer',fi:'walnut_veneer',m:.9,ro:.5,cc:.35},blanc:{n:'Chêne blanchi',fi:'white_oak_veneer',m:.9,ro:.55,cc:.2},wenge:{n:'Wengé',fi:'walnut_veneer',m:.9,ro:.5,cc:.35,tint:'#5d4a40'},laqueB:{n:'Laqué blanc',lq:'#f1f0ec'},laqueN:{n:'Laqué noir',lq:'#1b1c1e'}};
function IMAT(t,a,b){let m;
 if(t==='fab'){const o=FABS[a]||FABS.lin;const map=TX('in/'+o.fi+'_d.jpg',o.m,true,true),nm=TX('in/'+o.fi+'_n.jpg',o.m,false,true);
  m=new THREE.MeshPhysicalMaterial({map,normalMap:nm,roughness:o.ro,color:o.nat?0xffffff:lin(b||'#a0a0a0')});if(o.cc){m.clearcoat=o.cc;m.clearcoatRoughness=.4}if(o.sheen){m.sheen=lin(b||'#a0a0a0').clone().lerp(new THREE.Color(1,1,1),.35)}}
 else if(t==='wood'){const o=WOODS[a]||WOODS.chene;if(o.lq)return new THREE.MeshPhysicalMaterial({color:lin(o.lq),roughness:.22,clearcoat:.9,clearcoatRoughness:.08});
  m=new THREE.MeshPhysicalMaterial({map:TX('in/'+o.fi+'_d.jpg',o.m,true,true),normalMap:TX('in/'+o.fi+'_n.jpg',o.m,false,true),normalScale:new THREE.Vector2(.4,.4),roughness:o.ro,clearcoat:o.cc,clearcoatRoughness:.2,color:o.tint?lin(o.tint):0xffffff})}
 else if(t==='ceram')m=new THREE.MeshPhysicalMaterial({color:lin(a||'#f4f4f2'),roughness:.08,clearcoat:1,clearcoatRoughness:.04});
 else if(t==='rug')m=new THREE.MeshStandardMaterial({map:ptex(a||'tapis',2.4,512),color:lin(b||'#a0a0a0'),roughness:1});
 else if(t==='art'){const s=+a||1;m=new THREE.MeshStandardMaterial({map:ctex(canvas(256,256,(g,w,h)=>PROC.tableau(g,w,h,s)),true,[1,1]),roughness:.7})}
 else if(t==='k'){switch(a){
  case 'K':m=new THREE.MeshStandardMaterial({color:lin('#1c1d1f'),roughness:.38,metalness:.85});break;
  case 'C':m=new THREE.MeshStandardMaterial({color:lin('#e4e6e8'),roughness:.06,metalness:1});break;
  case 'Au':m=new THREE.MeshStandardMaterial({color:lin('#c9a44c'),roughness:.22,metalness:1});break;
  case 'Wh':m=new THREE.MeshPhysicalMaterial({color:lin('#f6f6f4'),roughness:.06,clearcoat:1,clearcoatRoughness:.03});break;
  case 'Wt':m=new THREE.MeshStandardMaterial({color:lin('#efeeea'),roughness:.5});break;
  case 'Bl':m=new THREE.MeshStandardMaterial({color:lin('#141416'),roughness:.4});break;
  case 'Gr':m=new THREE.MeshStandardMaterial({color:lin('#8e9296'),roughness:.55});break;
  case 'Ru':m=new THREE.MeshStandardMaterial({color:lin('#202020'),roughness:.9});break;
  case 'L':m=new THREE.MeshStandardMaterial({color:lin('#fff6e0'),emissive:lin('#ffd59a'),emissiveIntensity:.5,roughness:.4});emissiveMats.push([m,3.2,.45]);break;
  case 'Fi':m=new THREE.MeshBasicMaterial({color:lin('#ff8a2a')});m.color.multiplyScalar(2.2);break;
  case 'Sc':{const tx=ctex(canvas(512,288,PROC.ecran),true,[1,1]);tx.wrapS=tx.wrapT=THREE.ClampToEdgeWrapping;m=new THREE.MeshPhysicalMaterial({color:0x050505,emissive:0xffffff,emissiveMap:tx,emissiveIntensity:.85,roughness:.05,clearcoat:1});break}
  case 'Pl':m=new THREE.MeshStandardMaterial({map:ptex('feuilles',.4,256),roughness:.75,color:lin('#cfe6c0')});break;
  case 'Pt':m=new THREE.MeshStandardMaterial({color:lin('#b4643f'),roughness:.85});break;
  case 'Mb':m=new THREE.MeshPhysicalMaterial({map:ptex('marbre',1.2),roughness:.1,clearcoat:.7,clearcoatRoughness:.05});break;
  case 'MbN':m=new THREE.MeshPhysicalMaterial({map:ptex('marbreN',1.2),roughness:.1,clearcoat:.7});break;
  case 'Bd':m=new THREE.MeshStandardMaterial({map:TX('in/rough_linen_d.jpg',.35,true,true),normalMap:TX('in/rough_linen_n.jpg',.35,false,true),color:lin('#f4f2ee'),roughness:1});break;
  case 'Ft':m=new THREE.MeshStandardMaterial({map:TX('in/rough_linen_d.jpg',.35,true,true),color:lin('#e8e2d6'),roughness:1});break;
  case 'Bk':{const tx=ctex(canvas(512,128,PROC.livres),true,[1/.9,1/.3]);m=new THREE.MeshStandardMaterial({map:tx,roughness:.8});break}
  case 'Fl':m=new THREE.MeshStandardMaterial({map:ptex('fleursM',.25,256),roughness:.8});break;
  case 'St':m=stdTex(FIN.pierre);break;
  case 'Gs':m=stdTex(TER.herbe);break;
  case 'Mi':m=new THREE.MeshStandardMaterial({color:lin('#dfe5e8'),roughness:0,metalness:1,envMapIntensity:1.6});break;
  case 'Dk':m=new THREE.MeshPhysicalMaterial({map:TX('in/walnut_veneer_d.jpg',.9,true,true),color:lin('#6b5444'),roughness:.5,clearcoat:.3});break;
  case 'Tr':m=new THREE.MeshStandardMaterial({color:lin('#5a4634'),roughness:.95,map:TX('wood_plank_wall_d.jpg',1)});break;
  case 'Hd':m=MAT('hedge');break;
  case 'Felt':m=new THREE.MeshStandardMaterial({color:lin('#1f6b3a'),roughness:1,map:TX('in/rough_linen_d.jpg',.3,true,true)});break;
  case 'Tree0':case 'Tree1':m=TREEMAT();break;
  case 'Rat':m=new THREE.MeshStandardMaterial({map:ptex('gravier',.3),color:lin('#5b4a3a'),roughness:.9});break;
 }}
 return m}

/* ---- rounded box with metric UVs ---- */
const RBC={};
function rbox(w,h,d,r,m=2){r=Math.min(r,w/2-.001,h/2-.001,d/2-.001);const N=2*m+1;const g=new THREE.BoxGeometry(w,h,d,N,N,N);const p=g.attributes.position,nA=g.attributes.normal,uv=g.attributes.uv;const H=[w/2,h/2,d/2];
 const rem=(v,Hh)=>{const k=Math.round((v+Hh)/(2*Hh)*N);return k<=m?-Hh+r*(k/m):Hh-r*((N-k)/m)};
 const v=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3();
 for(let i=0;i<p.count;i++){v.set(rem(p.getX(i),H[0]),rem(p.getY(i),H[1]),rem(p.getZ(i),H[2]));c.set(clamp(v.x,-H[0]+r,H[0]-r),clamp(v.y,-H[1]+r,H[1]-r),clamp(v.z,-H[2]+r,H[2]-r));n.subVectors(v,c);
  if(n.lengthSq()>1e-10){n.normalize();v.copy(c).addScaledVector(n,r)}else n.set(nA.getX(i),nA.getY(i),nA.getZ(i));
  p.setXYZ(i,v.x,v.y+h/2,v.z);nA.setXYZ(i,n.x,n.y,n.z);const ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z);
  if(ay>=ax&&ay>=az)uv.setXY(i,v.x,v.z);else if(ax>=az)uv.setXY(i,v.z,v.y+h/2);else uv.setXY(i,v.x,v.y+h/2)}
 return g.toNonIndexed()}
function cylG(r,h,r2,n=16,open=false){const g=new THREE.CylinderGeometry(r2==null?r:r2,r,h,n,1,open).toNonIndexed();g.translate(0,h/2,0);const uv=g.attributes.uv,c=2*Math.PI*Math.max(r,r2||0);for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*c,uv.getY(i)*h);return g}
function sphG(r,n=12,half=false){const g=new THREE.SphereGeometry(r,n,Math.max(6,n*.66|0),0,Math.PI*2,0,half?Math.PI/2:Math.PI).toNonIndexed();const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*6.28*r,uv.getY(i)*3.14*r);return g}
function torG(R,r,arc=Math.PI*2,n=24){const g=new THREE.TorusGeometry(R,r,8,n,arc).toNonIndexed();return g}
function crossGeo(w,h,off){const a=new THREE.PlaneGeometry(w,h),b=new THREE.PlaneGeometry(w,h);b.rotateY(Math.PI/2);const g=new THREE.BufferGeometry();
 const P=[...a.attributes.position.array,...b.attributes.position.array],U=[...a.attributes.uv.array,...b.attributes.uv.array].map((v,i)=>i%2===0?v*.5+off:v);const I=[...a.index.array,...[...b.index.array].map(v=>v+4)];
 const nn=new Array(24).fill(0).map((_,i)=>i%3===1?1:0);const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g2.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g2.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g2.setIndex(I);g2.translate(0,h/2,0);return g2.toNonIndexed()}

/* ---- item builder ---- */
class IB{constructor(sl){this.sl=sl;this.parts={};this.st=[new THREE.Matrix4()];this.lights=[]}
 cur(){return this.st[this.st.length-1]}
 add(s,g,m){g.applyMatrix4(m);g.applyMatrix4(this.cur());const k=this.sl(s);(this.parts[k]||(this.parts[k]=[])).push(g);return this}
 at(x,y,z,ry,fn){this.st.push(this.cur().clone().multiply(mat(x,y,z,ry||0)));fn();this.st.pop();return this}
 B(w,h,d,x,y,z,s,r,o={}){const g=r?rbox(w,h,d,r):boxW(w,h,d,{bottom:true});if(o.c)g.translate(0,-h/2,0);return this.add(s,g,matE(x,y,z,o.rx,o.ry,o.rz))}
 C(r,h,x,y,z,s,o={}){const g=cylG(r,h,o.r2,o.n||16,o.open);if(o.c)g.translate(0,-h/2,0);return this.add(s,g,matE(x,y,z,o.rx,o.ry,o.rz))}
 S(r,x,y,z,s,o={}){const g=sphG(r,o.n||12,o.half);g.scale(o.sx||1,o.sy||1,o.sz||1);return this.add(s,g,matE(x,y,z,o.rx,o.ry,o.rz))}
 T(R,r,x,y,z,s,o={}){const g=torG(R,r,o.arc,o.n);return this.add(s,g,matE(x,y,z,o.rx,o.ry,o.rz))}
 P(w,h,x,y,z,s,o={}){const g=new THREE.PlaneGeometry(w,h).toNonIndexed();const uv=g.attributes.uv;if(o.m)for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w,uv.getY(i)*h);if(o.hz)g.rotateX(-Math.PI/2);return this.add(s,g,matE(x,y,z,o.rx,o.ry,o.rz))}
 X(g,s,m){return this.add(s,g,m||new THREE.Matrix4())}
 L(x,y,z){const v=new THREE.Vector3(x,y,z).applyMatrix4(this.cur());this.lights.push([v.x,v.y,v.z]);return this}
 leaves(cx,cy,cz,R,n,seed,s='Pl',flat=.75){const r=rng(seed);for(let i=0;i<n;i++){const a=r()*6.28,e=r()*1.2-.2,d=R*(.3+r()*.6);this.S(R*(.32+r()*.25),cx+Math.cos(a)*d,cy+Math.sin(e)*d*.6,cz+Math.sin(a)*d,s,{sy:flat,n:8,rx:r(),ry:r()*6})}return this}
 legs(w,d,h,x0,s='B',r=.022,inset=.05){for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]])this.C(r,h,sx*(w/2-inset),0,sz*(d/2-inset),s);return this}}

/* ---- catalogue ---- */
const CATS=[['salon','🛋️','Salon'],['repas','🍽️','Salle à manger'],['cuisine','🍳','Cuisine'],['chambre','🛏️','Chambre'],['sdb','🛁','Salle de bain'],['bureau','💻','Bureau'],['deco','🖼️','Déco'],['lumiere','💡','Lumières'],['plantes','🪴','Plantes'],['loisirs','🎱','Loisirs'],['structure','🪜','Structure'],['jardin','⛱️','Jardin'],['exterieur','🌳','Extérieur'],['enfants','🧸','Enfants']];
const ITEMS={};
function DI(id,cat,n,ic,o,f){ITEMS[id]=Object.assign({id,cat,n,ic,mk:'none',w:1,d:1,h:1,pl:'floor'},o,{f})}
const sofa=(L,b,deep=.95)=>{const W2=L/2;b.B(L,.36,deep,0,.1,0,'A',.05);b.B(L,.52,.22,0,.38,-deep/2+.11,'A',.09);for(const s of[-1,1])b.B(.22,.6,deep,s*(W2-.11),.08,0,'A',.09);
 const n=Math.max(1,Math.round((L-.44)/.68)),cw=(L-.44)/n;for(let i=0;i<n;i++){const x=-W2+.22+cw*(i+.5);b.B(cw-.02,.16,deep-.26,x,.44,.1,'A',.07);b.B(cw-.04,.44,.17,x,.52,-deep/2+.29,'A',.08,{rx:-.12})}
 for(const sx of[-1,1])for(const sz of[-1,1])b.C(.022,.1,sx*(W2-.08),0,sz*(deep/2-.08),'B')};
DI('canape3','salon','Canapé 3 places','🛋️',{mk:'fab',dm:'lin',dc:'#8f939a',w2:1,w:2.3,d:.95,h:.9,surf:.6},b=>sofa(2.3,b));
DI('canape2','salon','Canapé 2 places','🛋️',{mk:'fab',dm:'velours',dc:'#1f5e62',w2:1,w:1.7,d:.92,h:.9},b=>sofa(1.7,b,.92));
DI('angle','salon','Canapé d’angle','🛋️',{mk:'fab',dm:'lin',dc:'#c9c2b6',w2:1,w:2.8,d:2,h:.9},b=>{b.at(0,0,-.52,0,()=>sofa(2.8,b));b.B(.95,.36,1.1,-.92,.1,.5,'A',.05);b.B(.93,.16,1.08,-.92,.44,.5,'A',.07);b.B(.22,.6,1.1,-1.29,.08,.5,'A',.09)});
DI('fauteuil','salon','Fauteuil','🪑',{mk:'fab',dm:'velours',dc:'#c98a3c',w2:1,w:.85,d:.85,h:.85},b=>sofa(.9,b,.85));
DI('club','salon','Fauteuil club','🪑',{mk:'fab',dm:'cuirB',dc:'#9a5a2e',w:.95,d:.95,h:.8},b=>{b.B(.95,.42,.92,0,.05,0,'A',.12);b.B(.95,.4,.25,0,.4,-.34,'A',.12);for(const s of[-1,1])b.B(.24,.32,.9,s*.36,.4,0,'A',.11);b.B(.48,.14,.62,0,.44,.08,'A',.06)});
DI('pouf','salon','Pouf','🟤',{mk:'fab',dm:'laine',dc:'#d8c6a6',w:.55,d:.55,h:.42,surf:.42},b=>{b.C(.28,.4,0,0,0,'A',{r2:.27,n:24});b.S(.27,0,.38,0,'A',{sy:.12,n:20})});
DI('repose','salon','Repose-pieds','🟫',{mk:'fab',dm:'velours',dc:'#5e1f2a',w2:1,w:.9,d:.6,h:.42,surf:.42},b=>{b.B(.9,.28,.6,0,.12,0,'A',.07);b.legs(.9,.6,.12,0)});
DI('tableBasse','salon','Table basse bois','🟫',{mk:'wood',dm:'chene',w:1.2,d:.6,h:.4,surf:.4},b=>{b.B(1.2,.05,.6,0,.35,0,'A',.01);b.B(1.1,.02,.5,0,.12,0,'A');b.legs(1.2,.6,.35,0,'A',.025)});
DI('tableBasseV','salon','Table basse verre','🔲',{mk:'metal',dc:'#e4e6e8',w:1.1,d:.6,h:.4,surf:.4},b=>{b.B(1.1,.012,.6,0,.38,0,'G');for(const s of[-1,1]){b.B(.02,.38,.55,s*.5,0,0,'A');}b.B(1,.02,.02,0,.36,0,'A')});
DI('tableBasseR','salon','Table basse marbre','⚪',{mk:'none',w:.9,d:.9,h:.38,surf:.38},b=>{b.C(.45,.04,0,.34,0,'Mb',{n:40});b.C(.12,.34,0,0,0,'K',{r2:.06,n:20})});
DI('meubleTV','salon','Meuble TV','📺',{mk:'wood',dm:'noyer',w:1.8,d:.42,h:.5,surf:.5},b=>{b.B(1.8,.4,.42,0,.1,0,'A',.01);for(let i=0;i<3;i++)b.B(.57,.34,.01,-.6+i*.6,.13,.21,'A');b.legs(1.8,.42,.1,0,'K',.015,.06)});
DI('tv','salon','Télévision 65″','📺',{mk:'none',pl:'stack',w:1.46,d:.3,h:.95},b=>{b.B(1.46,.84,.035,0,.1,0,'Bl');b.P(1.42,.8,0,.52,.019,'Sc');b.B(.3,.015,.22,0,0,0,'K');b.B(.05,.1,.03,0,0,-.02,'K')});
DI('tvMur','salon','TV murale 75″','📺',{mk:'none',pl:'wall',wy:1.4,w:1.68,d:.05,h:.96},b=>{b.B(1.68,.96,.04,0,0,0,'Bl');b.P(1.64,.92,0,.48,.021,'Sc')});
DI('biblio','salon','Bibliothèque','📚',{mk:'wood',dm:'chene',w:1,d:.35,h:2,surf:2},b=>{for(const s of[-1,1])b.B(.03,2,.35,s*.485,0,0,'A');b.B(1,.02,.35,0,1.98,0,'A');b.B(1,.01,.01,0,0,-.17,'A');for(let k=0;k<5;k++){b.B(.94,.025,.33,0,.02+k*.39,0,'A');b.P(.9,.3,0,.2+k*.39,0,'Bk',{m:1})}b.B(.94,2,.01,0,0,-.17,'A')});
DI('etagere','salon','Étagère murale','📏',{mk:'wood',dm:'chene',pl:'wall',wy:1.5,w:1,d:.25,h:.3},b=>{b.B(1,.03,.25,0,0,0,'A');b.P(.6,.25,-.15,.155,0,'Bk',{m:1});b.C(.05,.18,.32,.03,0,'Pt');b.leaves(.32,.26,0,.12,5,3)});
DI('chemineeM','salon','Cheminée moderne','🔥',{mk:'none',w:1.6,d:.45,h:1.1,surf:1.1,light:[0,.45,.3]},b=>{b.B(1.6,1.1,.42,0,0,0,'k:MbN');b.B(1,.4,.05,0,.3,.2,'G');b.B(.96,.36,.06,0,.32,.15,'Bl');b.C(.04,.16,-.2,.36,.15,'Fi',{r2:.0,n:8});b.C(.05,.22,0,.36,.15,'Fi',{r2:0,n:8});b.C(.04,.15,.2,.36,.15,'Fi',{r2:0,n:8})});
DI('chemineeP','salon','Cheminée pierre','🔥',{mk:'wood',dm:'noyer',w:1.7,d:.6,h:1.3,surf:1.3,light:[0,.4,.3]},b=>{for(const s of[-1,1])b.B(.35,1.15,.55,s*.67,0,0,'St');b.B(1.7,.12,.62,0,1.15,0,'A',.01);b.B(1,.3,.55,0,.85,0,'St');b.B(1,.85,.05,0,0,-.24,'Bl');b.B(1.1,.08,.55,0,0,0,'St');for(let i=0;i<3;i++)b.C(.05,.6,-.25+i*.08,.1,.05+i*.02,'k:Tr',{rz:Math.PI/2,ry:.3*i});b.C(.07,.28,-.1,.12,.05,'Fi',{r2:0,n:8});b.C(.06,.22,.08,.12,0,'Fi',{r2:0,n:8})});
DI('tapis','salon','Tapis','🟥',{mk:'rug',dm:'tapis',dc:'#9a5a46',w:2.4,d:1.7,h:.01,flat:1},b=>{b.B(2.4,.012,1.7,0,0,0,'A')});
DI('tapisR','salon','Tapis rond','⭕',{mk:'rug',dm:'tapisB',dc:'#c9c2b6',w:1.8,d:1.8,h:.01,flat:1},b=>{b.C(.9,.012,0,0,0,'A',{n:40})});
DI('tapisL','salon','Tapis couloir','➖',{mk:'rug',dm:'tapis',dc:'#3d6a99',w:.8,d:3,h:.01,flat:1},b=>{b.B(.8,.012,3,0,0,0,'A')});
DI('piano','salon','Piano droit','🎹',{mk:'wood',dm:'laqueN',w:1.5,d:.6,h:1.25,surf:1.25},b=>{b.B(1.5,1.25,.35,0,0,-.12,'A',.01);b.B(1.4,.06,.28,0,.72,.18,'A');b.B(1.3,.03,.18,0,.74,.17,'k:Wt');for(let i=0;i<36;i++)b.B(.016,.012,.09,-.62+i*.035,.775,.13,'k:Bl');for(const s of[-1,1])b.B(.06,.72,.06,s*.62,0,.25,'A');b.B(.8,.46,.35,0,0,.6,'A',.02)});
DI('pianoQ','salon','Piano à queue','🎹',{mk:'wood',dm:'laqueN',w:1.5,d:2,h:1,surf:1},b=>{b.C(.75,.32,0,.62,-.25,'A',{n:28,r2:.75});b.B(1.5,.32,.9,0,.62,.4,'A',.02);b.B(1.4,.05,.25,0,.72,.92,'k:Wt');for(const p of[[-.6,.7],[.6,.7],[0,-.8]])b.C(.05,.62,p[0],0,p[1],'A');b.B(1.4,.9,.02,.0,.94,-.2,'A',0,{rx:-.9})});
DI('horloge','salon','Horloge comtoise','🕰️',{mk:'wood',dm:'noyer',w:.5,d:.3,h:2.1},b=>{b.B(.5,2,.3,0,0,0,'A',.02);b.C(.17,.02,0,1.7,.15,'k:Wt',{rx:Math.PI/2,n:24});b.B(.3,.8,.02,0,.5,.15,'G');b.C(.08,.01,0,.75,.13,'Au',{rx:Math.PI/2})});
DI('enceinte','salon','Enceintes colonne','🔊',{mk:'wood',dm:'laqueN',w:.25,d:.3,h:1.1},b=>{b.B(.22,1.05,.28,0,0,0,'A',.01);for(const y of[.75,.5,.25])b.C(.07,.01,0,y,.14,'k:Gr',{rx:Math.PI/2,n:20})});
DI('console','salon','Console d’entrée','🟫',{mk:'wood',dm:'chene',w:1.1,d:.35,h:.8,surf:.8},b=>{b.B(1.1,.04,.35,0,.76,0,'A',.01);b.legs(1.1,.35,.76,0,'K',.012,.04)});
/* salle à manger */
DI('table','repas','Table 6 places','🍽️',{mk:'wood',dm:'chene',w:1.9,d:.95,h:.76,surf:.76},b=>{b.B(1.9,.045,.95,0,.715,0,'A',.008);b.legs(1.9,.95,.715,0,'A',.032,.08)});
DI('tableR','repas','Table ronde','⚪',{mk:'wood',dm:'noyer',w:1.2,d:1.2,h:.76,surf:.76},b=>{b.C(.6,.04,0,.72,0,'A',{n:40});b.C(.06,.72,0,0,0,'A',{n:16});b.C(.3,.03,0,0,0,'A',{n:24,r2:.2})});
DI('tableM','repas','Table marbre','⬜',{mk:'none',w:2,d:1,h:.76,surf:.76},b=>{b.B(2,.04,1,0,.72,0,'Mb',.01);for(const s of[-1,1])b.B(.08,.72,.7,s*.7,0,0,'K')});
const chair=(b,fab)=>{b.B(.44,.05,.44,0,.44,0,'B',.01);if(fab)b.B(.42,.06,.42,0,.48,0,'A',.03);b.legs(.44,.44,.44,0,'B',.018,.03);for(const s of[-1,1])b.B(.03,.45,.03,s*.2,.48,-.2,'B');b.B(.42,.22,.025,0,.66,-.2,fab?'A':'B',.01)};
DI('chaise','repas','Chaise bois','🪑',{mk:'fab',dm:'lin',dc:'#d8c6a6',w2:1,w:.45,d:.45,h:.9},b=>chair(b,1));
DI('chaiseD','repas','Chaise design','🪑',{mk:'paint',dc:'#f2f0ec',w2:1,w:.47,d:.5,h:.82},b=>{b.B(.46,.04,.44,0,.44,0,'A',.02);b.B(.46,.36,.04,0,.46,-.2,'A',.02,{rx:-.15});for(const [x,z] of[[-.18,-.16],[.18,-.16],[-.18,.16],[.18,.16]])b.C(.014,.45,x,0,z,'B',{rx:z>0?.12:-.12,rz:x>0?-.1:.1})});
DI('tabouret','repas','Tabouret de bar','🪑',{mk:'fab',dm:'cuir',dc:'#33373c',w:.4,d:.4,h:.78},b=>{b.C(.19,.07,0,.7,0,'A',{n:20});b.C(.025,.7,0,0,0,'k:C');b.C(.2,.02,0,0,0,'k:C',{n:24});b.T(.15,.01,0,.3,0,'k:C',{rx:Math.PI/2})});
DI('banc','repas','Banc','🟫',{mk:'wood',dm:'chene',w:1.6,d:.38,h:.46,surf:.46},b=>{b.B(1.6,.05,.38,0,.41,0,'A',.01);for(const s of[-1,1])b.B(.05,.41,.34,s*.7,0,0,'A')});
DI('buffet','repas','Buffet','🗄️',{mk:'wood',dm:'noyer',w2:1,w:1.8,d:.45,h:.85,surf:.85},b=>{b.B(1.8,.68,.45,0,.17,0,'A',.01);for(let i=0;i<4;i++){b.B(.44,.62,.01,-.675+i*.45,.2,.225,'A');b.C(.008,.12,-.5+i*.45-.0,.48,.235,'k:Au')}b.legs(1.8,.45,.17,0,'K',.015,.08)});
DI('vaisselier','repas','Vaisselier vitré','🗄️',{mk:'wood',dm:'blanc',w:1.1,d:.45,h:2},b=>{b.B(1.1,.85,.45,0,0,0,'A',.01);b.B(1.06,1.1,.38,0,.85,-.03,'A');b.B(.98,1.0,.01,0,.9,.165,'G');for(let k=0;k<3;k++){b.B(.98,.02,.34,0,1.15+k*.28,-.03,'A');for(let i=0;i<6;i++)b.C(.06,.01,-.38+i*.15,1.17+k*.28,-.05,'k:Wh',{rx:-1.3,n:16})}});
/* cuisine */
const kbase=(b,w=.6)=>{b.B(w,.1,.55,0,0,-.02,'k:Bl');b.B(w,.76,.6,0,.1,0,'A',.004);b.B(w+.01,.04,.64,0,.86,.01,'B');b.B(w*.3,.012,.012,0,.78,.305,'k:C')};
DI('cuisBas','cuisine','Meuble bas','🟧',{mk:'lacq',dc:'#2f3b3a',w2:'top',w:.6,d:.65,h:.9,surf:.9},b=>kbase(b));
DI('cuisBas120','cuisine','Meuble bas 120','🟧',{mk:'lacq',dc:'#2f3b3a',w2:'top',w:1.2,d:.65,h:.9,surf:.9},b=>{kbase(b,1.2);b.B(.01,.7,.01,0,.12,.302,'k:Bl')});
DI('evier','cuisine','Évier + robinet','🚰',{mk:'lacq',dc:'#2f3b3a',w2:'top',w:1.2,d:.65,h:1.2,surf:.9},b=>{kbase(b,1.2);b.B(.8,.02,.45,0,.895,.03,'k:C');b.B(.76,.03,.41,0,.875,.03,'k:K');b.C(.016,.3,0,.9,-.2,'k:C');b.C(.014,.22,0,1.17,-.2,'k:C',{rx:Math.PI/2.4})});
DI('cuisson','cuisine','Four + plaque','🔥',{mk:'lacq',dc:'#2f3b3a',w2:'top',w:.6,d:.65,h:.9,surf:.9},b=>{kbase(b);b.B(.56,.45,.01,0,.25,.302,'k:Bl');b.B(.4,.22,.012,0,.33,.305,'G');b.B(.56,.006,.5,0,.9,0,'k:Bl');for(const [x,z] of[[-.14,-.1],[.14,-.1],[-.14,.12],[.14,.12]])b.T(.07,.004,x,.908,z,'k:Gr',{rx:Math.PI/2})});
DI('cuisHaut','cuisine','Meuble haut','⬛',{mk:'lacq',dc:'#2f3b3a',pl:'wall',wy:1.5,w:.6,d:.35,h:.72},b=>{b.B(.6,.72,.35,0,0,0,'A',.004);b.B(.012,.18,.012,.24,.05,.18,'k:C')});
DI('hotte','cuisine','Hotte','🌬️',{mk:'metal',dc:'#c9ccd0',pl:'wall',wy:1.6,w:.9,d:.5,h:1},b=>{b.B(.9,.08,.5,0,0,0,'A');b.B(.3,.92,.25,0,.08,-.12,'A')});
DI('frigo','cuisine','Réfrigérateur','🧊',{mk:'metal',dc:'#c9ccd0',w:.7,d:.68,h:1.85,surf:1.85},b=>{b.B(.7,1.85,.68,0,0,0,'A',.02);b.B(.7,.01,.02,0,1.2,.34,'k:K');b.B(.02,.4,.03,-.3,1.3,.35,'k:C');b.B(.02,.5,.03,-.3,.6,.35,'k:C')});
DI('frigoUS','cuisine','Frigo américain','🧊',{mk:'metal',dc:'#c9ccd0',w:.92,d:.72,h:1.8,surf:1.8},b=>{b.B(.92,1.8,.72,0,0,0,'A',.02);b.B(.01,1.8,.02,0,0,.36,'k:K');for(const s of[-1,1])b.B(.02,.8,.03,s*.05,.6,.37,'k:C');b.B(.2,.3,.01,-.22,1.1,.365,'k:Bl')});
DI('laveV','cuisine','Lave-vaisselle','🫧',{mk:'metal',dc:'#c9ccd0',w2:'top',w:.6,d:.65,h:.9,surf:.9},b=>{b.B(.6,.82,.6,0,.04,0,'A',.006);b.B(.6,.04,.64,0,.86,.01,'B');b.B(.4,.02,.02,0,.75,.31,'k:K')});
DI('ilot','cuisine','Îlot central','🟫',{mk:'lacq',dc:'#f1f0ec',w2:'top',w:2.2,d:1,h:.92,surf:.92},b=>{b.B(2,.86,.8,0,0,0,'A',.004);b.B(2.2,.05,1,0,.86,0,'B',.01);for(let i=0;i<3;i++)b.B(.012,.7,.01,-.66+i*.66,.1,.4,'k:Bl')});
DI('microondes','cuisine','Micro-ondes','📦',{mk:'metal',dc:'#c9ccd0',pl:'stack',w:.5,d:.38,h:.3},b=>{b.B(.5,.3,.38,0,0,0,'A',.01);b.B(.32,.22,.01,-.06,.04,.19,'k:Bl')});
DI('cafe','cuisine','Machine à café','☕',{mk:'metal',dc:'#33373c',pl:'stack',w:.28,d:.38,h:.4},b=>{b.B(.28,.38,.36,0,0,0,'A',.03);b.B(.2,.12,.15,0,.12,.12,'k:Bl');b.C(.04,.08,0,.03,.12,'k:Wh')});
DI('vaisselle','cuisine','Vaisselle & fruits','🍎',{mk:'none',pl:'stack',w:.4,d:.4,h:.15},b=>{b.C(.18,.06,0,0,0,'k:Wh',{r2:.22,n:24});const r=rng(5);for(let i=0;i<6;i++)b.S(.04,(r()-.5)*.18,.07,(r()-.5)*.18,i%2?'k:Pt':'Pl',{n:10})});
/* chambre */
DI('litD','chambre','Lit double 160','🛏️',{mk:'fab',dm:'velours',dc:'#9fb39a',w2:1,w:1.75,d:2.15,h:1.15,surf:.6},b=>{b.B(1.75,.3,2.1,0,.08,0,'A',.04);b.B(1.6,.22,1.98,0,.38,.04,'k:Bd',.08);b.B(1.62,.08,1.5,0,.58,.27,'k:Bd',.04);b.B(1.75,.8,.12,0,.32,-1.02,'A',.05);for(const s of[-1,1])b.B(.65,.16,.4,s*.38,.6,-.75,'k:Ft',.07);b.B(1.66,.06,.55,0,.6,.72,'A',.03);b.legs(1.7,2,.08,0,'B',.03)});
DI('litS','chambre','Lit simple 90','🛏️',{mk:'fab',dm:'lin',dc:'#a7c0d8',w2:1,w:1,d:2.05,h:1,surf:.6},b=>{b.B(1,.3,2,0,.08,0,'A',.04);b.B(.9,.2,1.9,0,.38,.03,'k:Bd',.07);b.B(.92,.07,1.4,0,.56,.25,'A',.03);b.B(1,.65,.1,0,.3,-.97,'A',.04);b.B(.6,.14,.36,0,.58,-.72,'k:Ft',.06);b.legs(.96,1.96,.08,0,'B',.025)});
DI('superpose','enfants','Lits superposés','🛏️',{mk:'wood',dm:'blanc',w:1,d:2,h:1.7},b=>{for(const sx of[-1,1])for(const sz of[-1,1])b.B(.06,1.7,.06,sx*.47,0,sz*.97,'A');for(const y of[.25,1.15]){b.B(1,.08,2,0,y,0,'A');b.B(.9,.15,1.9,0,y+.08,0,'k:Bd',.05);b.B(.92,.05,1.3,0,y+.23,.3,'Pl',.02)}for(let k=0;k<5;k++)b.B(.03,.03,.4,.47,.35+k*.27,.75,'A');b.B(1,.2,.04,0,1.4,.97,'A')});
DI('chevet','chambre','Table de nuit','🟫',{mk:'wood',dm:'chene',w:.45,d:.4,h:.5,surf:.5},b=>{b.B(.45,.4,.4,0,.1,0,'A',.01);b.B(.43,.16,.01,0,.3,.2,'A');b.C(.012,.02,0,.38,.205,'k:Au',{rx:Math.PI/2});b.legs(.45,.4,.1,0,'A',.015,.04)});
DI('armoire','chambre','Armoire','🚪',{mk:'wood',dm:'blanc',w:1.3,d:.6,h:2.2,surf:2.2},b=>{b.B(1.3,2.2,.6,0,0,0,'A',.01);b.B(.01,2.1,.01,0,.05,.302,'k:Bl');for(const s of[-1,1])b.B(.015,.5,.02,s*.05,.9,.31,'k:Au')});
DI('dressing','chambre','Dressing ouvert','👔',{mk:'wood',dm:'chene',w:2,d:.55,h:2.2},b=>{for(const x of[-1,0,1])b.B(.03,2.2,.55,x*.985,0,0,'A');b.B(2,.03,.55,0,2.17,0,'A');b.B(2,.03,.55,0,.4,0,'A');b.C(.012,1.94,-.97,1.8,0,'k:C',{rz:Math.PI/2});const r=rng(9);const C=['#3d6a99','#f2f0ec','#151618','#a52a2a','#cfb38a','#5f6368'];for(let i=0;i<14;i++){const x=-.9+i*.13;b.B(.04,.75,.42,x,1.0,0,'paint:'+C[(r()*6)|0],.015)}for(let i=0;i<6;i++)b.B(.25,.12,.3,-.8+i*.3,.43,0,'paint:'+C[i])});
DI('commode','chambre','Commode','🗄️',{mk:'wood',dm:'noyer',w:1,d:.48,h:.85,surf:.85},b=>{b.B(1,.75,.48,0,.1,0,'A',.01);for(let k=0;k<3;k++){b.B(.96,.22,.01,0,.13+k*.24,.24,'A');b.B(.18,.015,.02,0,.24+k*.24,.25,'k:Au')}b.legs(1,.48,.1,0,'A',.02,.05)});
DI('coiffeuse','chambre','Coiffeuse','🪞',{mk:'wood',dm:'laqueB',w:1,d:.45,h:1.5},b=>{b.B(1,.04,.45,0,.74,0,'A',.01);b.B(1,.14,.45,0,.6,0,'A');b.legs(1,.45,.6,0,'A',.02,.04);b.B(.7,.6,.03,0,.85,-.2,'k:Au',.01);b.B(.64,.54,.01,0,.88,-.18,'k:Mi')});
DI('miroirPied','chambre','Miroir sur pied','🪞',{mk:'metal',dc:'#c9a44c',w:.6,d:.4,h:1.7},b=>{b.B(.6,1.7,.04,0,0,0,'A',.01,{rx:-.1});b.B(.54,1.62,.01,0,.04,.03,'k:Mi',0,{rx:-.1})});
DI('berceau','enfants','Berceau','👶',{mk:'wood',dm:'blanc',w:.65,d:1.1,h:.9},b=>{b.B(.6,.12,1.05,0,.35,0,'k:Bd',.03);for(const sx of[-1,1])for(const sz of[-1,1])b.B(.04,.9,.04,sx*.3,0,sz*.52,'A');for(let i=0;i<12;i++){b.B(.02,.45,.02,-.3,.4,-.48+i*.087,'A');b.B(.02,.45,.02,.3,.4,-.48+i*.087,'A')}b.B(.64,.03,1.08,0,.85,0,'A');b.B(.64,.25,.03,0,.4,.52,'A');b.B(.64,.25,.03,0,.4,-.52,'A')});
DI('jouets','enfants','Coffre à jouets','🧸',{mk:'paint',dc:'#e2bd4a',w:.8,d:.45,h:.45,surf:.45},b=>{b.B(.8,.42,.45,0,0,0,'A',.02);b.S(.1,-.2,.5,0,'paint:#a52a2a',{n:12});b.B(.12,.12,.12,.15,.42,0,'paint:#3d6a99')});
DI('peluche','enfants','Ours en peluche','🧸',{mk:'fab',dm:'laine',dc:'#9a5a2e',pl:'stack',w:.3,d:.25,h:.4},b=>{b.S(.12,0,.13,0,'A',{sy:1.1});b.S(.09,0,.32,0,'A');for(const s of[-1,1]){b.S(.035,s*.06,.4,0,'A');b.S(.045,s*.12,.17,.05,'A');b.S(.05,s*.07,.03,.08,'A')}b.S(.03,0,.31,.08,'k:Ft')});
DI('tipi','enfants','Tipi','⛺',{mk:'fab',dm:'lin',dc:'#ece0c8',w:1.2,d:1.2,h:1.7},b=>{b.C(.65,1.6,0,0,0,'A',{r2:.04,n:6,open:true});for(let i=0;i<5;i++){const a=i/5*6.28;b.C(.015,1.85,Math.cos(a)*.62,0,Math.sin(a)*.62,'B',{rx:Math.sin(a)*-.37,rz:Math.cos(a)*.37})}});
/* salle de bain */
DI('baignoire','sdb','Baignoire','🛁',{mk:'ceram',dc:'#f6f6f4',w:1.75,d:.8,h:.58},b=>{b.B(1.75,.56,.8,0,0,0,'A',.04);b.B(1.55,.02,.6,0,.5,0,'Wa');b.C(.02,.25,.7,.56,-.32,'k:C');b.C(.018,.15,.7,.8,-.32,'k:C',{rx:Math.PI/2})});
DI('baignoireI','sdb','Baignoire îlot','🛁',{mk:'ceram',dc:'#f6f6f4',w:1.7,d:.8,h:.6},b=>{const g=cylG(.4,.58,.36,32);g.scale(2.1,1,1);b.X(g,'A');const w=cylG(.36,.02,null,32);w.scale(2.15,1,1);w.translate(0,.5,0);b.X(w,'Wa');b.C(.02,.9,.95,0,0,'k:C');b.C(.016,.2,.95,.9,0,'k:C',{rz:Math.PI/2})});
DI('douche','sdb','Douche italienne','🚿',{mk:'none',w:1.2,d:1.2,h:2.1},b=>{b.B(1.2,.04,1.2,0,0,0,'k:Wt');b.B(.01,2,1.2,.6,.04,0,'G');b.B(.02,2,.02,.6,.04,.6,'k:K');b.B(1.2,.02,.02,0,2.04,.6,'k:K');b.C(.012,1.9,-.55,.1,-.55,'k:C');b.C(.13,.012,-.4,2,-.4,'k:C',{n:24});b.C(.01,.25,-.55,2,-.55,'k:C',{rx:Math.PI/2,ry:-.78})});
DI('lavabo','sdb','Meuble vasque','🚰',{mk:'wood',dm:'chene',w:.85,d:.5,h:1.1,surf:.85},b=>{b.B(.85,.45,.5,0,.4,0,'A',.01);b.B(.86,.03,.5,0,.85,0,'k:Wh');b.C(.2,.12,0,.85,.03,'k:Wh',{r2:.22,n:28});b.C(.012,.22,0,.85,-.18,'k:C');b.C(.01,.12,0,1.06,-.18,'k:C',{rx:Math.PI/2})});
DI('vasque2','sdb','Double vasque','🚰',{mk:'wood',dm:'noyer',w:1.5,d:.52,h:1.1,surf:.85},b=>{b.B(1.5,.45,.52,0,.4,0,'A',.01);b.B(1.5,.03,.52,0,.85,0,'Mb');for(const s of[-1,1]){b.C(.19,.12,s*.38,.88,.03,'k:Wh',{r2:.21,n:28});b.C(.012,.22,s*.38,.88,-.19,'k:C');b.C(.01,.12,s*.38,1.09,-.19,'k:C',{rx:Math.PI/2})}});
DI('wc','sdb','WC suspendu','🚽',{mk:'ceram',dc:'#f6f6f4',w:.4,d:.6,h:.85},b=>{b.B(.38,.36,.52,0,.25,.04,'A',.12);b.B(.36,.03,.48,0,.6,.05,'A',.08);b.B(.5,1,.15,0,0,-.25,'k:Wt',.01);b.B(.2,.13,.01,0,.95,-.17,'k:C',.005)});
DI('miroirSdb','sdb','Miroir lumineux','🪞',{mk:'none',pl:'wall',wy:1.2,w:.9,d:.03,h:.7,light:[0,.35,.1]},b=>{b.B(.9,.7,.02,0,0,0,'k:Mi',.01);b.B(.92,.72,.01,0,-.01,-.01,'k:L',.01)});
DI('radiateur','sdb','Sèche-serviettes','♨️',{mk:'paint',dc:'#f2f0ec',pl:'wall',wy:.4,w:.55,d:.08,h:1.1},b=>{for(const s of[-1,1])b.C(.015,1.1,s*.26,0,0,'A');for(let k=0;k<11;k++)b.C(.01,.52,-.26,.05+k*.1,0,'A',{rz:-Math.PI/2});b.B(.5,.25,.04,0,.6,.03,'k:Ft',.02)});
DI('laveL','sdb','Lave-linge','🫧',{mk:'ceram',dc:'#f6f6f4',w:.6,d:.6,h:.85,surf:.85},b=>{b.B(.6,.85,.6,0,0,0,'A',.02);b.T(.17,.025,0,.42,.3,'k:Gr');b.C(.15,.01,0,.42,.3,'G',{rx:Math.PI/2,n:24});b.B(.5,.08,.01,0,.73,.3,'k:Gr')});
DI('panier','sdb','Panier à linge','🧺',{mk:'none',w:.4,d:.4,h:.6},b=>{b.C(.2,.6,0,0,0,'k:Rat',{r2:.22,n:16})});
/* bureau */
DI('bureau','bureau','Bureau','🖥️',{mk:'wood',dm:'chene',w2:'metal',w:1.4,d:.7,h:.75,surf:.75},b=>{b.B(1.4,.03,.7,0,.72,0,'A',.006);for(const s of[-1,1]){b.B(.04,.72,.04,s*.66,0,.3,'K');b.B(.04,.72,.04,s*.66,0,-.3,'K')}b.B(.4,.5,.6,.45,.22,0,'A',.01)});
DI('chaiseB','bureau','Fauteuil de bureau','💺',{mk:'fab',dm:'cuir',dc:'#151618',w:.65,d:.65,h:1.2},b=>{for(let i=0;i<5;i++){const a=i/5*6.28;b.B(.04,.03,.32,Math.sin(a)*.15,.06,Math.cos(a)*.15,'K',0,{ry:a});b.S(.03,Math.sin(a)*.3,.03,Math.cos(a)*.3,'K',{n:8})}b.C(.03,.42,0,.06,0,'k:C');b.B(.52,.1,.5,0,.46,0,'A',.04);b.B(.48,.65,.08,0,.56,-.26,'A',.04,{rx:-.12});for(const s of[-1,1])b.B(.05,.04,.3,s*.27,.7,-.02,'K')});
DI('ordi','bureau','Ordinateur','💻',{mk:'none',pl:'stack',w:.62,d:.3,h:.45},b=>{b.B(.62,.38,.02,0,.1,-.05,'k:Bl');b.P(.6,.34,0,.29,-.039,'Sc');b.B(.04,.1,.04,0,0,-.08,'k:Gr');b.B(.2,.01,.14,0,0,-.08,'k:Gr');b.B(.42,.015,.13,0,0,.08,'k:Gr');b.B(.06,.015,.1,.3,0,.1,'k:Gr')});
DI('portable','bureau','Ordinateur portable','💻',{mk:'none',pl:'stack',w:.34,d:.24,h:.24},b=>{b.B(.34,.015,.24,0,0,0,'k:Gr',.005);b.B(.34,.22,.01,0,.015,-.115,'k:Gr',0,{rx:-.25});b.P(.31,.19,0,.125,-.08,'Sc',{rx:-.25})});
DI('imprimante','bureau','Imprimante','🖨️',{mk:'none',pl:'stack',w:.42,d:.36,h:.2},b=>{b.B(.42,.2,.36,0,0,0,'k:Wt',.02);b.B(.3,.01,.12,0,.12,.2,'k:Gr')});
DI('lampeB','bureau','Lampe de bureau','💡',{mk:'metal',dc:'#151618',pl:'stack',w:.25,d:.25,h:.5,light:[.12,.36,0]},b=>{b.C(.08,.02,0,0,0,'A',{n:20});b.C(.01,.35,0,.02,0,'A',{rz:-.3});b.C(.01,.25,.1,.34,0,'A',{rz:-1.6});b.C(.06,.08,.15,.3,0,'A',{r2:.02,rz:-.3});b.S(.025,.15,.3,0,'k:L')});
DI('caisson','bureau','Caisson','🗄️',{mk:'wood',dm:'laqueB',w:.42,d:.55,h:.6,surf:.6},b=>{b.B(.42,.6,.55,0,0,0,'A',.01);for(let k=0;k<3;k++)b.B(.16,.012,.02,0,.12+k*.19,.28,'k:C')});
/* déco */
DI('tableau','deco','Tableau','🖼️',{mk:'art',dm:'1',pl:'wall',wy:1.45,w:.9,d:.04,h:.7},b=>{b.B(.9,.7,.03,0,0,0,'k:Bl',.005);b.P(.84,.64,0,.35,.016,'A')});
DI('tableauG','deco','Grand tableau','🖼️',{mk:'art',dm:'2',pl:'wall',wy:1.4,w:1.6,d:.04,h:1},b=>{b.B(1.6,1,.03,0,0,0,'k:Au',.005);b.P(1.52,.92,0,.5,.016,'A')});
DI('triptyque','deco','Triptyque','🖼️',{mk:'art',dm:'3',pl:'wall',wy:1.5,w:1.5,d:.03,h:.5},b=>{for(let i=-1;i<=1;i++){b.B(.44,.5,.025,i*.52,0,0,'k:Wt');b.P(.4,.46,i*.52,.25,.013,'A')}});
DI('miroir','deco','Miroir rond','🪞',{mk:'none',pl:'wall',wy:1.5,w:.8,d:.04,h:.8},b=>{b.T(.4,.02,0,.4,0,'k:Au',{n:40});b.C(.39,.01,0,.4,0,'k:Mi',{rx:Math.PI/2,n:40,c:1})});
DI('horlogeM','deco','Horloge murale','🕐',{mk:'none',pl:'wall',wy:1.8,w:.4,d:.04,h:.4},b=>{b.C(.2,.03,0,.2,0,'k:Wt',{rx:Math.PI/2,n:32,c:1});b.T(.2,.012,0,.2,0,'k:Bl',{n:32});b.B(.01,.12,.005,0,.2,.02,'k:Bl',0,{rz:.5});b.B(.01,.16,.005,0,.2,.022,'k:Bl',0,{rz:2.6})});
DI('rideaux','deco','Rideaux','🪟',{mk:'fab',dm:'lin',dc:'#ece0c8',pl:'wall',wy:.02,w:2.2,d:.15,h:2.5},b=>{b.C(.015,2.3,-1.15,2.45,.04,'k:K',{rz:-Math.PI/2});for(const s of[-1,1])for(let i=0;i<6;i++)b.C(.045,2.42,s*(.75+i*.07),0,.04+((i%2)*.03),'A',{n:8})});
DI('vase','deco','Vase de fleurs','💐',{mk:'none',pl:'stack',w:.2,d:.2,h:.5},b=>{b.C(.06,.25,0,0,0,'G',{r2:.04});b.C(.003,.15,0,.22,0,'Pl');b.leaves(0,.38,0,.12,7,4,'k:Fl',1)});
DI('bougies','deco','Bougies','🕯️',{mk:'none',pl:'stack',w:.25,d:.15,h:.25,light:[0,.22,0]},b=>{b.C(.03,.18,-.06,0,0,'k:Wt');b.C(.03,.12,.03,0,.02,'k:Wt');b.C(.03,.08,.08,0,-.02,'k:Wt');b.S(.01,-.06,.2,0,'k:L',{sy:2})});
DI('livres','deco','Pile de livres','📚',{mk:'none',pl:'stack',w:.3,d:.22,h:.18},b=>{const C=['#7b2d26','#1f3b5a','#e8e2d0','#2f5d3a','#c9a227'];for(let i=0;i<5;i++)b.B(.26-i*.01,.035,.2,0,i*.036,0,'paint:'+C[i],0,{ry:(i%2)*.15})});
DI('statue','deco','Sculpture','🗿',{mk:'none',w:.4,d:.4,h:1.6},b=>{b.B(.4,.9,.4,0,0,0,'k:Wt');b.S(.15,0,1.05,0,'Mb',{sy:1.2});b.S(.11,0,1.35,0,'Mb',{sy:1.3})});
DI('vaseSol','deco','Grand vase','🏺',{mk:'ceram',dc:'#1f5e62',w:.4,d:.4,h:.9},b=>{const pts=[];for(let i=0;i<=12;i++){const t=i/12;pts.push(new THREE.Vector2(.08+Math.sin(t*3.1)*.12+(t>.85?.02:0),t*.85))}const g=new THREE.LatheGeometry(pts,28).toNonIndexed();b.X(g,'A');b.C(.003,.5,.0,.7,0,'k:Tr',{rz:.2});b.C(.003,.45,.03,.7,0,'k:Tr',{rz:-.3})});
DI('aquarium','deco','Aquarium','🐠',{mk:'wood',dm:'laqueN',w:1.2,d:.45,h:1.35,light:[0,1.2,0]},b=>{b.B(1.2,.75,.45,0,0,0,'A',.01);b.B(1.2,.55,.45,0,.75,0,'G');b.B(1.16,.45,.41,0,.76,0,'Wa');b.B(1.18,.05,.43,0,1.3,0,'A');b.leaves(-.4,.85,0,.1,5,8);const r=rng(4);for(let i=0;i<5;i++)b.S(.02,(r()-.5)*.9,.9+r()*.3,(r()-.5)*.25,'k:'+(i%2?'Au':'Pt'),{sx:1.8,n:8})});
DI('globe','deco','Globe','🌍',{mk:'none',pl:'stack',w:.3,d:.3,h:.45},b=>{b.C(.08,.02,0,0,0,'k:Au');b.C(.01,.15,0,.02,0,'k:Au');b.S(.14,0,.3,0,'paint:#3d6a99',{n:20});b.T(.155,.006,0,.3,0,'k:Au',{arc:Math.PI})});
DI('coussins','deco','Coussins','🟨',{mk:'fab',dm:'velours',dc:'#e2bd4a',pl:'stack',w:.6,d:.2,h:.4},b=>{b.B(.42,.42,.13,-.12,0,0,'A',.06,{rx:-.2});b.B(.38,.38,.12,.18,0,.05,'k:Ft',.06,{rx:-.2,ry:-.3})});
DI('photos','deco','Cadres photo','🖼️',{mk:'none',pl:'stack',w:.3,d:.1,h:.22},b=>{b.B(.18,.22,.02,-.06,0,0,'k:Au',0,{rx:-.15});b.P(.15,.18,-.06,.11,.015,'art:4',{rx:-.15});b.B(.13,.16,.02,.1,0,.03,'k:Bl',0,{rx:-.15})});
DI('plaid','deco','Panier & plaid','🧺',{mk:'fab',dm:'laine',dc:'#b85c3c',w:.45,d:.45,h:.5},b=>{b.C(.22,.4,0,0,0,'k:Rat',{r2:.24});b.S(.2,0,.4,0,'A',{sy:.6,n:12})});
/* lumières */
DI('lampadaire','lumiere','Lampadaire','💡',{mk:'fab',dm:'lin',dc:'#efe7d8',w:.4,d:.4,h:1.7,light:[0,1.45,0]},b=>{b.C(.16,.025,0,0,0,'k:K',{n:24});b.C(.012,1.45,0,0,0,'k:K');b.C(.22,.32,0,1.35,0,'A',{r2:.16,n:28,open:true});b.S(.05,0,1.45,0,'k:L')});
DI('lampArc','lumiere','Lampadaire arc','💡',{mk:'metal',dc:'#e4e6e8',w:1.6,d:.4,h:2.1,light:[1.3,1.6,0]},b=>{b.B(.3,.08,.3,-.6,0,0,'Mb');b.T(1,.015,.4,1,0,'A',{arc:Math.PI*.6,n:24,rz:.6});b.S(.22,1.3,1.62,0,'A',{half:1,rx:Math.PI});b.S(.06,1.3,1.6,0,'k:L')});
DI('lampeP','lumiere','Lampe à poser','💡',{mk:'ceram',dc:'#cfb38a',pl:'stack',w:.3,d:.3,h:.55,light:[0,.42,0]},b=>{b.S(.12,0,.12,0,'A',{n:20});b.C(.01,.2,0,.22,0,'k:Au');b.C(.16,.2,0,.32,0,'k:Ft',{r2:.11,open:true});b.S(.035,0,.4,0,'k:L')});
DI('suspension','lumiere','Suspension','💡',{mk:'metal',dc:'#151618',pl:'ceil',w:.45,d:.45,h:1,light:[0,.1,0]},b=>{b.C(.004,.75,0,.25,0,'k:Bl');b.S(.22,0,.03,0,'A',{half:1,rx:Math.PI,n:24});b.S(.05,0,.06,0,'k:L');b.C(.06,.02,0,.98,0,'A')});
DI('suspensions3','lumiere','Trio de suspensions','💡',{mk:'metal',dc:'#c9a44c',pl:'ceil',w:1.4,d:.3,h:1,light:[0,.1,0]},b=>{for(const x of[-.5,0,.5]){b.C(.003,.8,x,.2,0,'k:Bl');b.C(.1,.2,x,0,0,'A',{r2:.03,open:true});b.S(.04,x,.05,0,'k:L')}b.B(1.2,.02,.08,0,.98,0,'A')});
DI('lustre','lumiere','Lustre','✨',{mk:'metal',dc:'#c9a44c',pl:'ceil',w:.9,d:.9,h:1,light:[0,.25,0]},b=>{b.C(.01,.6,0,.4,0,'A');b.T(.35,.012,0,.25,0,'A',{rx:Math.PI/2});for(let i=0;i<8;i++){const a=i/8*6.28;b.C(.012,.08,Math.cos(a)*.35,.26,Math.sin(a)*.35,'k:Wt');b.S(.025,Math.cos(a)*.35,.37,Math.sin(a)*.35,'k:L',{sy:1.5})}b.S(.06,0,.2,0,'A')});
DI('plafonnier','lumiere','Plafonnier','⚪',{mk:'none',pl:'ceil',w:.5,d:.5,h:.1,light:[0,0,0]},b=>{b.C(.25,.08,0,0,0,'k:L',{r2:.22,n:32})});
DI('applique','lumiere','Applique murale','🔆',{mk:'metal',dc:'#151618',pl:'wall',wy:1.8,w:.2,d:.18,h:.25,light:[0,.1,.1]},b=>{b.B(.08,.12,.02,0,.06,-.08,'A');b.C(.07,.18,0,.03,.02,'A',{r2:.05,open:true});b.S(.03,0,.1,.02,'k:L')});
DI('lampeChevet','lumiere','Lampe de chevet','💡',{mk:'fab',dm:'lin',dc:'#efe7d8',pl:'stack',w:.25,d:.25,h:.45,light:[0,.32,0]},b=>{b.C(.07,.18,0,0,0,'k:Wh',{r2:.04});b.C(.13,.18,0,.22,0,'A',{r2:.09,open:true});b.S(.03,0,.3,0,'k:L')});
DI('guirlande','lumiere','Guirlande lumineuse','✨',{mk:'none',pl:'wall',wy:2.2,w:2,d:.05,h:.3,light:[0,0,.1]},b=>{for(let i=0;i<=20;i++){const x=-1+i*.1,y=-Math.sin(i/20*Math.PI)*.25;b.S(.018,x,y,0,'k:L',{n:6})}});
/* plantes */
DI('plante','plantes','Grande plante','🪴',{mk:'ceram',dc:'#f2f0ec',w:.6,d:.6,h:1.6},b=>{b.C(.2,.38,0,0,0,'A',{r2:.23,n:24});b.C(.004,1,0,.35,0,'k:Tr');b.leaves(0,1.05,0,.42,16,7);b.leaves(0,.7,0,.3,8,8)});
DI('monstera','plantes','Monstera','🌿',{mk:'ceram',dc:'#151618',w:.8,d:.8,h:1.1},b=>{b.C(.18,.35,0,0,0,'A',{r2:.2,n:24});const r=rng(3);for(let i=0;i<9;i++){const a=r()*6.28,e=.4+r()*.5;b.C(.006,.5+r()*.3,0,.33,0,'Pl',{rx:Math.cos(a)*e,rz:Math.sin(a)*e});b.S(.16,Math.sin(a)*e*.55,.33+.55*Math.cos(e)*.9,-Math.cos(a)*e*.55,'Pl',{sy:.12,rx:Math.cos(a)*e,rz:Math.sin(a)*e,n:10})}});
DI('olivier','plantes','Olivier en pot','🌳',{mk:'none',w:.8,d:.8,h:2},b=>{b.C(.3,.5,0,0,0,'k:Pt',{r2:.34,n:24});b.C(.05,1.1,0,.45,0,'k:Tr',{r2:.03});b.leaves(0,1.65,0,.5,22,5,'Pl',.7)});
DI('cactus','plantes','Cactus','🌵',{mk:'none',w:.4,d:.4,h:1.2},b=>{b.C(.16,.25,0,0,0,'k:Pt');b.C(.08,.9,0,.25,0,'paint:#3f6b45',{n:12});b.S(.08,0,1.15,0,'paint:#3f6b45',{n:12});b.C(.05,.3,.1,.6,0,'paint:#3f6b45',{n:10});b.C(.05,.25,-.1,.75,0,'paint:#3f6b45',{n:10})});
DI('plantePetite','plantes','Petite plante','🌱',{mk:'ceram',dc:'#b85c3c',pl:'stack',w:.2,d:.2,h:.3},b=>{b.C(.07,.12,0,0,0,'A',{r2:.08});b.leaves(0,.2,0,.09,7,2)});
DI('suspendue','plantes','Plante suspendue','🌿',{mk:'none',pl:'ceil',w:.4,d:.4,h:1.2},b=>{b.C(.003,.6,0,.55,0,'k:Bl');b.C(.14,.16,0,.4,0,'k:Rat',{r2:.17});b.leaves(0,.35,0,.22,12,6,'Pl',1.4)});
DI('bambou','plantes','Bambou','🎋',{mk:'none',w:.5,d:.5,h:2.2},b=>{b.B(.45,.4,.45,0,0,0,'k:Bl');const r=rng(2);for(let i=0;i<7;i++){const x=(r()-.5)*.3,z=(r()-.5)*.3;b.C(.015,1.8,x,.4,z,'paint:#7a8a44');b.leaves(x,1.8+r()*.3,z,.2,4,i)}});
/* loisirs */
DI('billard','loisirs','Billard','🎱',{mk:'wood',dm:'noyer',w:2.6,d:1.5,h:.8,surf:.8},b=>{b.B(2.6,.18,1.5,0,.62,0,'A',.02);b.B(2.36,.01,1.26,0,.8,0,'k:Felt');for(const sx of[-1,1])for(const sz of[-1,1])b.B(.16,.62,.16,sx*1.1,0,sz*.55,'A',.02);const C=['#e2bd4a','#3d6a99','#a52a2a','#6b4f7a','#d9762b','#3f6b45','#151618','#f2f0ec'];for(let i=0;i<8;i++)b.S(.028,.4+(i%4)*.06,.83,-.1+(i>>2)*.06,'paint:'+C[i],{n:10});b.C(.012,1.4,-.5,.82,.3,'B',{rz:Math.PI/2,ry:.2})});
DI('pingpong','loisirs','Ping-pong','🏓',{mk:'paint',dc:'#1e2c45',w:2.74,d:1.53,h:.76,surf:.76},b=>{b.B(2.74,.03,1.53,0,.73,0,'A');b.B(2.74,.004,.02,0,.761,0,'k:Wt');b.B(.02,.004,1.53,0,.761,0,'k:Wt');b.B(.01,.15,1.7,0,.76,0,'k:Ru');b.legs(2.4,1.3,.73,0,'k:K',.02)});
DI('babyfoot','loisirs','Baby-foot','⚽',{mk:'wood',dm:'chene',w:1.4,d:.75,h:1,surf:.95},b=>{b.B(1.2,.25,.7,0,.7,0,'A',.01);b.B(1.16,.01,.66,0,.72,0,'k:Felt');for(const sx of[-1,1])for(const sz of[-1,1])b.B(.08,.7,.08,sx*.5,0,sz*.28,'A');for(let i=0;i<8;i++)b.C(.008,1.1,-.5+i*.143,.9,0,'k:C',{rx:Math.PI/2,c:1})});
DI('arcade','loisirs','Borne d’arcade','🕹️',{mk:'paint',dc:'#a52a2a',w:.7,d:.8,h:1.8},b=>{b.B(.7,1.8,.6,0,0,-.1,'A');b.B(.6,.45,.02,0,1.1,.21,'Sc',0,{rx:-.2});b.B(.66,.06,.3,0,.95,.3,'k:Bl');b.S(.025,-.15,1.02,.3,'paint:#e63946');for(let i=0;i<3;i++)b.S(.02,.05+i*.07,1.01,.3,'paint:#e2bd4a')});
DI('velo','loisirs','Vélo d’appartement','🚲',{mk:'paint',dc:'#151618',w:.55,d:1.1,h:1.2},b=>{b.B(.5,.05,.1,0,0,-.45,'A');b.B(.5,.05,.1,0,0,.45,'A');b.B(.06,.9,.06,0,0,-.2,'A',0,{rx:.35});b.C(.25,.06,0,.35,.2,'k:Gr',{rz:Math.PI/2,c:1,n:24});b.B(.12,.04,.25,0,.95,-.3,'k:Ru');b.B(.06,.85,.06,0,.2,.3,'A',0,{rx:-.2});b.B(.5,.03,.03,0,1.08,.4,'k:Ru')});
DI('tapisC','loisirs','Tapis de course','🏃',{mk:'paint',dc:'#33373c',w:.8,d:1.9,h:1.4},b=>{b.B(.8,.18,1.9,0,0,0,'A',.03);b.B(.55,.01,1.6,0,.18,0,'k:Ru');for(const s of[-1,1])b.B(.05,1.2,.06,s*.36,.18,.8,'A');b.B(.8,.2,.15,0,1.3,.8,'A',.03);b.B(.3,.14,.01,0,1.36,.73,'Sc')});
DI('muscu','loisirs','Banc de musculation','🏋️',{mk:'fab',dm:'cuir',dc:'#151618',w:1.6,d:1.4,h:1.3},b=>{b.B(.3,.08,1.2,0,.42,0,'A',.03);b.B(.06,.42,.06,0,0,.5,'k:K');b.B(.06,.42,.06,0,0,-.5,'k:K');for(const s of[-1,1])b.B(.05,1.2,.05,s*.5,0,-.6,'k:K');b.C(.015,1.6,-.8,1.1,-.6,'k:C',{rz:-Math.PI/2});for(const s of[-1,1])b.C(.2,.05,s*.7,1.1,-.6,'k:Bl',{rz:Math.PI/2,c:1,n:20})});
DI('guitare','loisirs','Guitare','🎸',{mk:'wood',dm:'chene',w:.4,d:.3,h:1.05},b=>{b.B(.2,.03,.25,0,0,0,'k:K');b.at(0,.05,0,0,()=>{b.C(.18,.09,0,.2,0,'A',{rx:Math.PI/2-.25,c:1,n:24});b.C(.14,.09,0,.45,-.06,'A',{rx:Math.PI/2-.25,c:1,n:24});b.B(.05,.45,.02,0,.55,-.08,'k:Dk',0,{rx:-.25});b.C(.05,.1,0,.3,.0,'k:Bl',{rx:Math.PI/2-.25,c:1})})});
DI('batterie','loisirs','Batterie','🥁',{mk:'paint',dc:'#a52a2a',w:1.5,d:1.2,h:1.3},b=>{b.C(.28,.4,0,.28,.2,'A',{rx:Math.PI/2,c:1,n:24});for(const [x,z,r,h,y] of[[-.45,-.1,.17,.25,.5],[.45,-.1,.2,.3,.45],[-.2,-.3,.12,.15,.75],[.2,-.3,.12,.15,.75]]){b.C(r,h,x,y,z,'A',{n:20});b.C(.012,y,x,0,z,'k:C')}for(const x of[-.7,.7]){b.C(.01,1.1,x,0,-.4,'k:C');b.C(.22,.01,x,1.1,-.4,'k:Au',{n:24})}b.C(.15,.5,0,0,-.6,'k:Ru')});
DI('homeCine','loisirs','Écran home cinéma','🎬',{mk:'none',pl:'wall',wy:.9,w:2.8,d:.05,h:1.6},b=>{b.B(2.8,1.6,.03,0,0,0,'k:Bl');b.P(2.74,1.54,0,.8,.016,'Sc')});
/* structure */
DI('escalier','structure','Escalier droit','🪜',{mk:'wood',dm:'chene',w:1,d:4.2,h:3,stair:1},b=>{const n=16,rise=3/n,run=4.16/n;for(let k=0;k<n;k++)b.B(1,.045,run+.03,0,(k+1)*rise-.045,-2.08+(k+.5)*run,'A',.006);const L=Math.hypot(4.16,3),an=Math.atan2(3,4.16);for(const s of[-1,1]){b.B(.05,.3,L,s*.52,1.5,0,'k:Wt',0,{rx:-an,c:1});for(let k=0;k<6;k++){const t=k/5;b.C(.012,.9,s*.52,t*3+.15,-2.08+t*4.16,'k:K')}b.C(.022,L,s*.52,1.06,-2.08,'k:K',{rx:Math.PI/2-an})}});
DI('colimacon','structure','Escalier colimaçon','🌀',{mk:'metal',dc:'#151618',w:1.6,d:1.6,h:3},b=>{b.C(.05,3,0,0,0,'A');for(let k=0;k<14;k++){const a=k/14*Math.PI*1.75;b.B(.75,.04,.3,Math.cos(a)*.38,(k+1)*3/15,-Math.sin(a)*.38,'k:Dk',0,{ry:a});b.C(.01,.9,Math.cos(a)*.76,(k+1)*3/15,-Math.sin(a)*.76,'A')}});
DI('poteau','structure','Poteau / colonne','🏛️',{mk:'paint',dc:'#f2f0ec',w:.3,d:.3,h:2.9},b=>{b.C(.13,2.9,0,0,0,'A',{n:20});b.B(.32,.08,.32,0,0,0,'A');b.B(.32,.08,.32,0,2.82,0,'A')});
DI('cloisonV','structure','Verrière atelier','🪟',{mk:'metal',dc:'#151618',w:1.5,d:.06,h:2.85},b=>{b.B(1.5,2.85,.01,0,0,0,'G');for(let i=0;i<=3;i++)b.B(.035,2.85,.04,-.75+i*.5,0,0,'A');for(let k=0;k<=4;k++)b.B(1.5,.035,.04,0,k*.7,0,'A')});
DI('porteInt','structure','Porte coulissante grange','🚪',{mk:'wood',dm:'chene',pl:'wall',wy:0,w:1.1,d:.08,h:2.3},b=>{b.B(1,2.2,.04,0,0,.02,'A',.005);b.B(1.4,.03,.03,0,2.25,0,'k:K');for(const y of[.4,1.1,1.8])b.B(.9,.04,.01,0,y,.04,'A',0,{rz:.3})});
DI('radiateurF','structure','Radiateur fonte','♨️',{mk:'paint',dc:'#f2f0ec',pl:'wall',wy:.15,w:1,d:.12,h:.6},b=>{for(let i=0;i<12;i++)b.B(.06,.6,.1,-.45+i*.082,0,0,'A',.02)});
/* jardin */
DI('salonJ','jardin','Salon de jardin','🛋️',{mk:'fab',dm:'lin',dc:'#ece0c8',w:2.4,d:2,h:.8},b=>{const r=(L,x,z,ry)=>b.at(x,0,z,ry,()=>{b.B(L,.36,.8,0,0,0,'k:Rat',.03);b.B(L,.36,.18,0,.36,-.31,'k:Rat',.03);b.B(L-.05,.12,.6,0,.36,.08,'A',.05);b.B(L-.1,.34,.12,0,.44,-.18,'A',.05)});r(2.2,0,-.6,0);r(1.2,-.75,.5,Math.PI/2);b.B(.9,.06,.6,.4,.3,.4,'k:Rat');b.B(.86,.01,.56,.4,.36,.4,'G')});
DI('tableJ','jardin','Table + 4 chaises','🍽️',{mk:'wood',dm:'noyer',w:2.2,d:2,h:.76},b=>{b.B(1.6,.04,.9,0,.72,0,'A');b.legs(1.6,.9,.72,0,'k:K',.02);for(const [x,z,r] of[[-.45,.65,Math.PI],[.45,.65,Math.PI],[-.45,-.65,0],[.45,-.65,0]])b.at(x,0,z,r,()=>{b.B(.45,.04,.45,0,.44,0,'A');b.legs(.45,.45,.44,0,'k:K',.012,.03);b.B(.45,.4,.03,0,.48,-.21,'A')})});
DI('transat','jardin','Bain de soleil','🏖️',{mk:'fab',dm:'lin',dc:'#f2f0ec',w:.7,d:2,h:.8},b=>{b.B(.7,.1,1.4,0,.2,.3,'k:Rat',.02);b.B(.66,.06,1.36,0,.3,.3,'A',.03);b.B(.7,.08,.7,0,.25,-.55,'k:Rat',.02,{rx:-.7});b.B(.66,.05,.66,0,.32,-.5,'A',.03,{rx:-.7});b.legs(.66,1.8,.22,0,'k:K',.015)});
DI('parasol','jardin','Parasol','⛱️',{mk:'fab',dm:'lin',dc:'#ece0c8',w:2.6,d:2.6,h:2.5},b=>{b.C(.25,.08,0,0,0,'k:K',{n:20});b.C(.025,2.4,0,0,0,'B');b.C(1.3,.45,0,1.95,0,'A',{r2:.03,n:8,open:true})});
DI('barbecue','jardin','Barbecue','🍖',{mk:'metal',dc:'#151618',w:1.2,d:.6,h:1.1},b=>{b.B(.7,.25,.5,0,.8,0,'A',.04);b.S(.3,0,1.04,-.02,'A',{half:1,sx:1.2,sz:.85,n:16});for(const s of[-1,1])b.B(.25,.03,.45,s*.5,.85,0,'k:C');b.legs(.65,.45,.8,0,'k:K',.02);b.B(.6,.02,.4,0,.3,0,'k:C')});
DI('brasero','jardin','Brasero','🔥',{mk:'metal',dc:'#5b3a24',w:.9,d:.9,h:.5,light:[0,.4,0]},b=>{b.C(.42,.35,0,0,0,'A',{r2:.45,n:24});b.C(.38,.02,0,.32,0,'k:Bl',{n:24});for(let i=0;i<4;i++)b.C(.04,.4,(i-1.5)*.12,.35,0,'k:Tr',{rz:Math.PI/2,ry:i});b.C(.12,.3,0,.36,0,'Fi',{r2:0,n:8})});
DI('hamac','jardin','Hamac','🪢',{mk:'fab',dm:'lin',dc:'#d49a4a',w:.9,d:3.4,h:1.5},b=>{for(const s of[-1,1])b.C(.05,1.6,0,0,s*1.6,'k:Tr');for(let i=0;i<10;i++){const t=i/9-.5,y=1.25-Math.cos(t*Math.PI)*.45;b.B(.8,.02,.32,0,y,t*2.9,'A',0,{rx:Math.sin(t*Math.PI)*.4})}});
DI('balancoire','enfants','Balançoire','🎠',{mk:'paint',dc:'#3f6b45',w:2.4,d:1.6,h:2.2},b=>{for(const s of[-1,1])for(const z of[-1,1])b.C(.05,2.3,s*1.1,0,z*.7,'A',{rx:-z*.3});b.C(.06,2.3,-1.15,2.18,0,'A',{rz:-Math.PI/2});for(const x of[-.35,.35]){for(const s of[-.2,.2])b.C(.006,1.7,x+s,.45,0,'k:K');b.B(.45,.03,.18,x,.45,0,'k:Ru')}});
DI('toboggan','enfants','Toboggan','🛝',{mk:'paint',dc:'#d9762b',w:.8,d:3,h:1.9},b=>{for(const s of[-1,1])for(const z of[-1.3,-.6])b.C(.04,1.6,s*.3,0,z,'paint:#3d6a99');b.B(.7,.05,.7,0,1.55,-.95,'paint:#3d6a99');b.B(.55,.04,2.4,0,.8,.55,'A',.02,{rx:.62,c:1});for(let k=0;k<5;k++)b.B(.55,.03,.08,0,k*.3+.2,-1.45,'paint:#3d6a99')});
DI('trampoline','enfants','Trampoline','🔵',{mk:'paint',dc:'#1f5e62',w:3.2,d:3.2,h:.9},b=>{b.T(1.55,.08,0,.85,0,'A',{rx:Math.PI/2,n:40});b.C(1.5,.01,0,.84,0,'k:Ru',{n:40});for(let i=0;i<6;i++){const a=i/6*6.28;b.C(.03,.85,Math.cos(a)*1.55,0,Math.sin(a)*1.55,'k:C')}});
DI('bacSable','enfants','Bac à sable','🏖️',{mk:'wood',dm:'chene',w:1.8,d:1.8,h:.3},b=>{for(const s of[-1,1]){b.B(1.8,.3,.1,0,0,s*.85,'A');b.B(.1,.3,1.8,s*.85,0,0,'A')}b.B(1.6,.22,1.6,0,0,0,'ter:sable')});
DI('cabane','exterieur','Abri de jardin','🛖',{mk:'paint',dc:'#5b6b4a',w:2.6,d:2.2,h:2.6},b=>{b.B(2.4,2,2,0,0,0,'fin:bardage:'+'#7c8c6a');b.B(.9,1.9,.04,0,0,1.01,'A');const g=new THREE.CylinderGeometry(1.5,1.5,2.7,3,1).toNonIndexed();g.rotateZ(Math.PI/2);g.rotateX(Math.PI/2);g.scale(1,.42,1);g.rotateY(Math.PI/2);g.translate(0,2.2,0);b.X(g,'roof:ardoise');b.B(.5,.5,.03,.75,1,1.01,'G')});
DI('pergola','exterieur','Pergola bois','🏗️',{mk:'wood',dm:'noyer',w:3.6,d:3.6,h:2.6},b=>{for(const sx of[-1,1])for(const sz of[-1,1])b.B(.14,2.5,.14,sx*1.7,0,sz*1.7,'A');for(const s of[-1,1])b.B(3.8,.2,.08,0,2.4,s*1.7,'A');for(let i=0;i<10;i++)b.B(.06,.14,3.8,-1.7+i*.378,2.6,0,'A');b.leaves(-1.7,2.6,1.7,.4,8,3)});
DI('jacuzzi','exterieur','Jacuzzi','♨️',{mk:'wood',dm:'noyer',w:2.2,d:2.2,h:.95},b=>{b.B(2.2,.9,2.2,0,0,0,'A',.04);b.B(1.9,.02,1.9,0,.8,0,'Wa',.1);b.B(1.95,.05,1.95,0,.88,0,'k:Wt',.1)});
DI('fontaine','exterieur','Fontaine','⛲',{mk:'none',w:2,d:2,h:1.4},b=>{b.C(1,.45,0,0,0,'k:St',{n:32});b.C(.9,.02,0,.38,0,'Wa',{n:32});b.C(.12,.9,0,.4,0,'k:St');b.C(.4,.1,0,1.2,0,'k:St',{r2:.3,n:24});b.C(.35,.02,0,1.27,0,'Wa',{n:24})});
DI('bancJ','exterieur','Banc de jardin','🪑',{mk:'wood',dm:'chene',w:1.5,d:.6,h:.85},b=>{for(let i=0;i<4;i++)b.B(1.5,.03,.1,0,.44,-.18+i*.12,'A');for(let i=0;i<3;i++)b.B(1.5,.08,.025,0,.55+i*.1,-.25,'A',0,{rx:-.15});for(const s of[-1,1])b.B(.05,.82,.55,s*.7,0,-.02,'k:K')});
DI('lampJ','exterieur','Borne lumineuse','🔦',{mk:'metal',dc:'#33373c',w:.2,d:.2,h:.7,light:[0,.6,0]},b=>{b.C(.07,.55,0,0,0,'A',{n:16});b.C(.065,.1,0,.55,0,'k:L',{n:16});b.C(.08,.03,0,.65,0,'A',{n:16})});
DI('lampadaireE','exterieur','Lampadaire extérieur','🏮',{mk:'metal',dc:'#151618',w:.4,d:.4,h:3,light:[0,2.75,0]},b=>{b.C(.12,.3,0,0,0,'A',{r2:.08});b.C(.04,2.6,0,.3,0,'A');b.C(.16,.3,0,2.6,0,'k:L',{r2:.12,n:6});b.C(.2,.08,0,2.9,0,'A',{r2:.02,n:6})});
DI('nain','exterieur','Nain de jardin','🧙',{mk:'paint',dc:'#a52a2a',w:.3,d:.3,h:.5},b=>{b.C(.1,.2,0,0,0,'paint:#3d6a99',{r2:.09});b.S(.08,0,.25,0,'paint:#ecc8c0',{n:10});b.S(.07,0,.21,.03,'k:Wt',{sy:1.3,n:10});b.C(.09,.22,0,.29,0,'A',{r2:0,n:12})});
DI('statueJ','exterieur','Statue','🗽',{mk:'none',w:.8,d:.8,h:2},b=>{b.B(.7,.8,.7,0,0,0,'k:St');b.C(.18,.8,0,.8,0,'k:St',{r2:.12});b.S(.13,0,1.75,0,'k:St');b.C(.04,.5,.15,1.2,0,'k:St',{rz:-.6})});
DI('boiteL','exterieur','Boîte aux lettres','📫',{mk:'paint',dc:'#1e2c45',w:.4,d:.3,h:1.2},b=>{b.C(.04,.9,0,0,0,'k:K');b.B(.38,.3,.3,0,.9,0,'A',.03);b.B(.25,.02,.01,0,1.1,.15,'k:Bl')});
DI('niche','exterieur','Niche','🐕',{mk:'paint',dc:'#9a5a2e',w:1,d:1.1,h:1},b=>{b.B(.9,.6,1,0,0,0,'A');const g=new THREE.CylinderGeometry(.75,.75,1.1,3,1).toNonIndexed();g.rotateZ(Math.PI/2);g.rotateX(Math.PI/2);g.rotateY(Math.PI/2);g.scale(1,.5,1);g.translate(0,.75,0);b.X(g,'roof:tuilesG');b.B(.4,.45,.02,0,0,.51,'k:Bl')});
DI('potsF','exterieur','Pots de fleurs','🌷',{mk:'none',w:1,d:.5,h:.6},b=>{for(const [x,s] of[[-.3,.2],[0,.15],[.3,.12]]){b.C(s,s*1.5,x,0,0,'k:Pt',{r2:s*1.2});b.leaves(x,s*1.6+.05,0,s*.9,6,x*10,'k:Fl',.9)}});
DI('arbre','exterieur','Arbre (pin)','🌲',{mk:'none',w:3,d:3,h:9,tree:1},b=>{b.X(crossGeo(5,10,0),'k:Tree0')});
DI('arbre2','exterieur','Arbre (sapin)','🌲',{mk:'none',w:3,d:3,h:9,tree:1},b=>{b.X(crossGeo(4.5,9.5,.5),'k:Tree1')});
DI('feuillu','exterieur','Arbre feuillu','🌳',{mk:'none',w:4,d:4,h:6},b=>{b.C(.18,2.6,0,0,0,'k:Tr',{r2:.12,n:10});for(const [x,z,a] of[[.4,0,.5],[-.3,.3,-.6],[0,-.4,.3]])b.C(.07,1.2,x*.5,2.2,z*.5,'k:Tr',{rx:z,rz:-x});b.leaves(0,3.8,0,1.9,26,11,'Pl',.8)});
DI('palmier','exterieur','Palmier','🌴',{mk:'none',w:3,d:3,h:5},b=>{for(let i=0;i<10;i++)b.C(.16-i*.006,.45,Math.sin(i*.3)*.08*i,i*.44,0,'k:Tr',{r2:.15-i*.006,rz:-.03*i});for(let i=0;i<9;i++){const a=i/9*6.28;b.S(1.3,Math.cos(a)*1.1+.35,4.4-.2,Math.sin(a)*1.1,'Pl',{sy:.04,sz:.25,ry:-a,rz:-.35,n:10})}});
DI('buisson','exterieur','Buisson','🟢',{mk:'none',w:1.2,d:1.2,h:1},b=>{b.leaves(0,.45,0,.55,12,9,'Hd',.85)});
DI('haieB','exterieur','Bloc de haie 2 m','🟩',{mk:'none',w:2,d:.7,h:1.7},b=>{b.B(2,1.7,.7,0,0,0,'Hd',.15)});
DI('rocher','exterieur','Rocher','🪨',{mk:'none',w:1.2,d:1,h:.7},b=>{const g=new THREE.DodecahedronGeometry(.6,1).toNonIndexed();const p=g.attributes.position,r=rng(3);for(let i=0;i<p.count;i++){p.setY(i,p.getY(i)*.6);}g.computeVertexNormals();g.translate(0,.2,0);const uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){uv[i*2]=p.getX(i);uv[i*2+1]=p.getY(i)+p.getZ(i)}g.setAttribute('uv',new THREE.BufferAttribute(uv,2));b.X(g,'fin:moellon')});
DI('potagerB','exterieur','Carré potager','🥕',{mk:'wood',dm:'chene',w:2,d:1.2,h:.45},b=>{for(const s of[-1,1]){b.B(2,.4,.05,0,0,s*.58,'A');b.B(.05,.4,1.2,s*.98,0,0,'A')}b.B(1.9,.36,1.1,0,0,0,'ter:potager')});
DI('portail','exterieur','Portail 3,5 m','🚧',{mk:'paint',dc:'#33373c',w:3.6,d:.15,h:1.6,gate:1},b=>{for(const s of[-1,1]){b.B(.18,1.7,.18,s*1.8,0,0,'k:St');b.at(s*.9,0,0,0,()=>{b.B(1.7,.06,.05,0,.15,0,'A');b.B(1.7,.06,.05,0,1.4,0,'A');for(let i=0;i<12;i++)b.B(.03,1.3,.03,-.8+i*.145,.15,0,'A');b.B(.05,1.3,.05,-.83*s,.15,0,'A')})}});
DI('portillon','exterieur','Portillon','🚪',{mk:'paint',dc:'#f2f0ec',w:1.2,d:.12,h:1.2,gate:1},b=>{for(const s of[-1,1])b.B(.12,1.25,.12,s*.6,0,0,'A');b.B(1,.06,.04,0,.2,0,'A');b.B(1,.06,.04,0,.9,0,'A');for(let i=0;i<8;i++)b.B(.07,1,.025,-.44+i*.126,.12,0,'A')});
DI('voiture','exterieur','Voiture','🚗',{mk:'lacq',dc:'#1e2c45',w:1.9,d:4.5,h:1.5},b=>{b.B(1.85,.6,4.4,0,.3,0,'A',.15);b.B(1.6,.55,2.3,0,.82,-.25,'A',.2);b.B(1.62,.45,2.1,0,.88,-.25,'G',.15);for(const [x,z] of[[-.86,1.4],[.86,1.4],[-.86,-1.4],[.86,-1.4]]){b.C(.34,.24,x,.34,z,'k:Ru',{rz:Math.PI/2,c:1,n:20});b.C(.22,.25,x,.34,z,'k:C',{rz:Math.PI/2,c:1,n:16})}b.B(1.5,.12,.04,0,.6,2.2,'k:L');b.B(1.4,.1,.04,0,.65,-2.2,'paint:#a01010')});
DI('veloE','exterieur','Vélo','🚲',{mk:'paint',dc:'#a52a2a',w:.5,d:1.8,h:1.1},b=>{for(const z of[-.55,.55]){b.T(.34,.022,0,.34,z,'k:Ru',{ry:Math.PI/2});b.T(.05,.01,0,.34,z,'k:C',{ry:Math.PI/2})}b.C(.018,.75,0,.34,-.55,'A',{rx:.95});b.C(.018,.62,0,.34,.0,'A',{rx:-.2});b.C(.018,.6,0,.92,-.2,'A',{rx:Math.PI/2});b.B(.1,.04,.24,0,.95,-.25,'k:Ru');b.C(.015,.5,0,1.0,.45,'k:K',{rz:Math.PI/2,c:1})});
DI('piscineHS','exterieur','Piscine hors-sol','🏊',{mk:'wood',dm:'noyer',w:4,d:4,h:1.2},b=>{b.C(2,1.2,0,0,0,'A',{n:12});b.C(1.92,.02,0,1.05,0,'Wa',{n:24});b.C(2.08,.06,0,1.2,0,'A',{n:12})});
/* ===== extension : encore plus de meubles ===== */
CATS.push(['garage','🔧','Garage & atelier'],['animaux','🐾','Animaux']);
const P2_=Math.PI/2;
/* salon */
DI('meridienne','salon','Méridienne','🛋️',{mk:'fab',dm:'velours',dc:'#6b4f7a',w2:1,w:1.8,d:.8,h:.85},b=>{b.B(1.8,.3,.8,0,.12,0,'A',.06);b.B(.25,.5,.8,-.78,.3,0,'A',.1);b.B(1.2,.35,.18,-.2,.36,-.31,'A',.08,{rx:-.1});b.legs(1.8,.8,.12,0,'B',.02,.06)});
DI('canapeC','salon','Canapé convertible','🛋️',{mk:'fab',dm:'lin',dc:'#5f6368',w2:1,w:2.1,d:1,h:.88},b=>sofa(2.1,b,1));
DI('chesterfield','salon','Chesterfield cuir','🛋️',{mk:'fab',dm:'cuirB',dc:'#6b4630',w:2.2,d:.95,h:.78},b=>{b.B(2.2,.32,.95,0,.08,0,'A',.08);b.B(2.2,.4,.22,0,.38,-.36,'A',.11);for(const s of[-1,1])b.B(.26,.42,.95,s*.97,.36,0,'A',.13);for(let i=0;i<3;i++)b.B(.54,.14,.66,-.56+i*.56,.4,.08,'A',.06);for(const sx of[-1,1])for(const sz of[-1,1])b.C(.03,.08,sx*1,0,sz*.4,'k:Au',{r2:.02})});
DI('pouf2','salon','Pouf poire','🟣',{mk:'fab',dm:'velours',dc:'#e2bd4a',w:.8,d:.8,h:.7},b=>{b.S(.42,0,.3,0,'A',{sy:.75,n:18});b.S(.3,0,.62,-.1,'A',{sy:.6,n:14})});
DI('rocking','salon','Rocking-chair','🪑',{mk:'wood',dm:'noyer',w:.65,d:.95,h:1.05},b=>{for(const s of[-1,1]){b.T(.7,.02,s*.28,.72,0,'A',{arc:.9,ry:P2_,rz:-.45-Math.PI/2+.25});b.B(.04,.55,.04,s*.28,.15,.15,'A');b.B(.04,.95,.04,s*.28,.1,-.25,'A',0,{rx:-.15})}b.B(.6,.04,.5,0,.42,0,'A');b.B(.56,.5,.03,0,.5,-.3,'A',0,{rx:-.2})});
DI('sideTable','salon','Bout de canapé','⚫',{mk:'metal',dc:'#1c1d1f',w:.45,d:.45,h:.55,surf:.55},b=>{b.C(.22,.02,0,.53,0,'Mb',{n:28});b.C(.012,.53,0,0,0,'A');b.C(.16,.015,0,0,0,'A',{n:24})});
DI('vinyle','salon','Platine vinyle','💿',{mk:'wood',dm:'noyer',pl:'stack',w:.45,d:.36,h:.14},b=>{b.B(.45,.1,.36,0,0,0,'A',.01);b.C(.15,.012,-.05,.1,0,'k:Bl',{n:32});b.C(.03,.014,-.05,.105,0,'k:Ru');b.B(.015,.03,.2,.15,.1,0,'k:C')});
DI('cheminEth','salon','Cheminée bioéthanol','🔥',{mk:'none',w:1.2,d:.3,h:.5,light:[0,.3,.1]},b=>{b.B(1.2,.25,.3,0,0,0,'k:Bl',.01);b.B(1.1,.25,.01,0,.25,.14,'G');b.B(1.1,.25,.01,0,.25,-.14,'G');for(let i=0;i<6;i++)b.C(.03,.14+(i%3)*.04,-.4+i*.16,.25,0,'Fi',{r2:0,n:6})});
DI('paravent','salon','Paravent','🗂️',{mk:'wood',dm:'chene',w:1.6,d:.3,h:1.75},b=>{for(let i=0;i<3;i++){b.B(.5,1.7,.03,-.52+i*.52,.03,(i%2)*.12,'A',.01,{ry:(i%2?.4:-.4)});b.B(.42,1.4,.01,-.52+i*.52,.17,(i%2)*.12+.02,'k:Ft',0,{ry:(i%2?.4:-.4)})}});
/* repas */
DI('tableExt','repas','Table extensible 10 pers.','🍽️',{mk:'wood',dm:'noyer',w:2.8,d:1,h:.76,surf:.76},b=>{b.B(2.8,.05,1,0,.71,0,'A',.008);for(const s of[-1,1])b.B(.1,.71,.8,s*1.2,0,0,'A');b.B(2.3,.06,.08,0,.62,0,'A')});
DI('chaiseT','repas','Chaise tolix','🪑',{mk:'metal',dc:'#3f6b45',w:.45,d:.48,h:.85},b=>{b.B(.42,.03,.42,0,.45,0,'A',.01);b.B(.4,.35,.02,0,.48,-.2,'A',.01,{rx:-.1});for(const [x,z] of[[-.19,-.19],[.19,-.19],[-.19,.19],[.19,.19]])b.C(.012,.45,x,0,z,'A',{rx:z>0?.08:-.08,rz:x>0?-.08:.08})});
DI('chaiseRot','repas','Chaise en rotin','🪑',{mk:'wood',dm:'chene',w:.5,d:.52,h:.85},b=>{b.B(.46,.06,.44,0,.42,0,'k:Rat',.02);b.B(.46,.4,.04,0,.46,-.21,'k:Rat',.02);b.legs(.46,.44,.42,0,'A',.016,.03)});
DI('bar','repas','Bar / comptoir','🍸',{mk:'wood',dm:'wenge',w:2,d:.6,h:1.1,surf:1.1},b=>{b.B(2,1.02,.45,0,0,0,'A',.01);b.B(2.1,.05,.62,0,1.02,.05,'k:MbN',.01);b.B(2,.03,.03,0,.25,.28,'k:Au')});
DI('caveVin','repas','Cave à vin','🍷',{mk:'metal',dc:'#1c1d1f',w:.6,d:.6,h:1.8},b=>{b.B(.6,1.8,.6,0,0,0,'A',.01);b.B(.5,1.6,.01,0,.1,.3,'G');for(let k=0;k<7;k++)for(let i=0;i<4;i++)b.C(.035,.3,-.18+i*.12,.2+k*.22,.12,k%2?'k:Bl':'paint:#5e1f2a',{rx:P2_,n:8})});
/* cuisine */
DI('cuisHautV','cuisine','Meuble haut vitré','🔲',{mk:'lacq',dc:'#f1f0ec',pl:'wall',wy:1.5,w:.6,d:.35,h:.72},b=>{b.B(.6,.72,.35,0,0,0,'A',.004);b.B(.5,.62,.01,0,.05,.176,'G');for(let i=0;i<3;i++)b.C(.05,.1,-.15+i*.15,.38,0,'k:Wh')});
DI('etagereC','cuisine','Étagère à épices','🧂',{mk:'wood',dm:'chene',pl:'wall',wy:1.45,w:.9,d:.18,h:.3},b=>{b.B(.9,.025,.18,0,0,0,'A');b.B(.9,.025,.18,0,.2,0,'A');for(let i=0;i<8;i++)b.C(.025,.1,-.38+i*.11,.025,0,i%2?'k:Pt':'G')});
DI('piano_c','cuisine','Piano de cuisson','🔥',{mk:'metal',dc:'#c9ccd0',w2:'top',w:1,d:.65,h:.92,surf:.92},b=>{b.B(1,.86,.62,0,0,0,'A',.006);b.B(.44,.4,.012,-.25,.2,.31,'k:Bl');b.B(.44,.4,.012,.25,.2,.31,'k:Bl');b.B(1,.03,.65,0,.88,0,'k:K');for(const [x,z] of[[-.3,-.12],[0,-.12],[.3,-.12],[-.3,.13],[0,.13],[.3,.13]])b.T(.07,.006,x,.915,z,'k:Gr',{rx:P2_});for(let i=0;i<6;i++)b.C(.02,.03,-.4+i*.16,.72,.33,'k:C',{rx:P2_})});
DI('robot','cuisine','Robot pâtissier','🥣',{mk:'paint',dc:'#a52a2a',pl:'stack',w:.4,d:.25,h:.4},b=>{b.B(.22,.05,.3,0,0,0,'A',.02);b.B(.12,.26,.1,0,.05,-.1,'A',.04);b.B(.12,.12,.3,0,.28,0,'A',.05);b.C(.1,.14,0,.05,.05,'k:C',{r2:.12})});
DI('tableBistro','cuisine','Table bistrot','☕',{mk:'metal',dc:'#1c1d1f',w:.7,d:.7,h:.75,surf:.75},b=>{b.C(.35,.03,0,.72,0,'Mb',{n:32});b.C(.025,.72,0,0,0,'A');b.C(.25,.02,0,0,0,'A',{n:20})});
/* chambre */
DI('litK','chambre','Lit king size 180','🛏️',{mk:'fab',dm:'lin',dc:'#c9c2b6',w2:1,w:1.95,d:2.2,h:1.25,surf:.6},b=>{b.B(1.95,.3,2.15,0,.08,0,'A',.04);b.B(1.8,.24,2,0,.38,.05,'k:Bd',.08);b.B(1.82,.08,1.5,0,.6,.3,'A',.04);b.B(1.95,1.05,.14,0,.3,-1.04,'A',.06);for(const s of[-1,1])b.B(.75,.17,.42,s*.43,.62,-.75,'k:Ft',.08);b.legs(1.9,2.1,.08,0,'B',.03)});
DI('litBal','chambre','Lit à baldaquin','🛏️',{mk:'wood',dm:'noyer',w:1.8,d:2.2,h:2.2,surf:.6},b=>{b.B(1.8,.3,2.15,0,.1,0,'A',.03);b.B(1.65,.22,2,0,.4,0,'k:Bd',.08);b.B(1.67,.08,1.5,0,.6,.25,'k:Ft',.04);for(const sx of[-1,1])for(const sz of[-1,1])b.B(.07,2.2,.07,sx*.86,0,sz*1.04,'A');for(const sz of[-1,1])b.B(1.8,.07,.07,0,2.13,sz*1.04,'A');for(const sx of[-1,1])b.B(.07,.07,2.15,sx*.86,2.13,0,'A');for(const s of[-1,1])b.B(.6,.16,.38,s*.4,.6,-.75,'k:Bd',.07)});
DI('banquette','chambre','Banc de lit','🟫',{mk:'fab',dm:'velours',dc:'#d8c6a6',w2:1,w:1.3,d:.4,h:.46},b=>{b.B(1.3,.12,.4,0,.32,0,'A',.04);b.legs(1.3,.4,.32,0,'B',.02,.05)});
DI('bureauEnf','enfants','Bureau enfant','✏️',{mk:'paint',dc:'#a7c0d8',w2:1,w:1,d:.55,h:.65,surf:.65},b=>{b.B(1,.03,.55,0,.62,0,'B',.01);b.B(.35,.58,.5,.3,.04,0,'A',.01);b.legs(1,.55,.62,0,'A',.018)});
DI('cheval','enfants','Cheval à bascule','🐴',{mk:'paint',dc:'#f2f0ec',w:.3,d:.9,h:.7},b=>{for(const s of[-1,1])b.T(.55,.02,s*.13,.55,0,'k:Dk',{arc:1.1,ry:P2_,rz:-Math.PI/2-.55});b.B(.18,.22,.55,0,.25,0,'A',.08);b.B(.13,.3,.14,0,.38,.28,'A',.05,{rx:.4});b.B(.12,.12,.22,0,.6,.36,'A',.05)});
DI('cuisineJ','enfants','Cuisine jouet','🧸',{mk:'paint',dc:'#ecc8c0',w:.8,d:.35,h:.9},b=>{b.B(.8,.55,.35,0,0,0,'A',.02);b.B(.8,.35,.04,0,.55,-.15,'A',.02);for(const x of[-.2,.15])b.T(.07,.008,x,.555,.02,'k:Wh',{rx:P2_})});
/* sdb */
DI('vasquePied','sdb','Vasque sur pied','🚰',{mk:'ceram',dc:'#f6f6f4',w:.55,d:.45,h:.9},b=>{b.C(.08,.8,0,0,0,'A',{r2:.12});b.C(.27,.1,0,.8,0,'A',{r2:.2,n:24});b.C(.012,.2,0,.9,-.18,'k:C')});
DI('doucheV','sdb','Cabine de douche','🚿',{mk:'none',w:.9,d:.9,h:2.1},b=>{b.B(.9,.05,.9,0,0,0,'k:Wh');b.B(.9,2,.01,0,.05,.445,'G');b.B(.01,2,.9,.445,.05,0,'G');b.C(.012,1.9,-.4,0,-.4,'k:C');b.C(.1,.012,-.35,1.95,-.35,'k:C')});
DI('meubleSdb','sdb','Colonne de rangement','🗄️',{mk:'wood',dm:'chene',w:.4,d:.33,h:1.7},b=>{b.B(.4,1.7,.33,0,0,0,'A',.01);b.B(.01,1.6,.01,0,.05,.166,'k:Bl')});
DI('serviettes','sdb','Serviettes','🧺',{mk:'fab',dm:'laine',dc:'#f2f0ec',pl:'stack',w:.4,d:.3,h:.2},b=>{for(let i=0;i<3;i++)b.B(.38,.06,.28,0,i*.065,0,'A',.02)});
/* bureau */
DI('bureauAssis','bureau','Bureau assis-debout','🖥️',{mk:'wood',dm:'chene',w:1.6,d:.8,h:1.05,surf:1.05},b=>{b.B(1.6,.03,.8,0,1.02,0,'A',.01);for(const s of[-1,1]){b.B(.07,1.02,.07,s*.65,0,0,'k:K');b.B(.07,.03,.7,s*.65,0,0,'k:K')}});
DI('ecranX2','bureau','Double écran','🖥️',{mk:'none',pl:'stack',w:1.2,d:.25,h:.5},b=>{for(const s of[-1,1]){b.B(.56,.34,.02,s*.29,.16,0,'k:Bl',0,{ry:-s*.15});b.P(.54,.31,s*.29,.31,.012,'k:Sc',{ry:-s*.15})}b.B(.04,.18,.04,0,0,-.05,'k:K');b.B(.3,.01,.2,0,0,0,'k:K')});
DI('fauteuilG','bureau','Fauteuil gamer','🎮',{mk:'fab',dm:'cuir',dc:'#a52a2a',w:.7,d:.7,h:1.35},b=>{b.C(.3,.02,0,.05,0,'k:K',{n:5});b.C(.03,.4,0,.05,0,'k:C');b.B(.55,.1,.52,0,.45,0,'A',.04);b.B(.55,.85,.12,0,.5,-.25,'A',.06,{rx:-.08});for(const s of[-1,1])b.B(.06,.04,.3,s*.3,.72,0,'k:K')});
DI('etabliB','bureau','Classeur métal','🗃️',{mk:'metal',dc:'#5f6368',w:.45,d:.6,h:1.3},b=>{b.B(.45,1.3,.6,0,0,0,'A',.005);for(let i=0;i<4;i++){b.B(.43,.3,.01,0,.03+i*.32,.3,'A');b.B(.12,.02,.02,0,.25+i*.32,.31,'k:C')}});
/* déco */
DI('cadresMur','deco','Mur de cadres','🖼️',{mk:'art',dm:'3',pl:'wall',wy:1.4,w:1.4,d:.03,h:1},b=>{const F=[[-.45,.2,.4,.5],[.05,.25,.5,.4],[.5,.15,.3,.4],[-.4,-.3,.5,.35],[.15,-.25,.35,.35],[.5,-.3,.25,.3]];for(const [x,y,w,h] of F){b.B(w,h,.025,x,y-h/2,0,'k:Bl');b.P(w-.05,h-.05,x,y,.014,'A')}});
DI('tapisRayé','deco','Tapis berbère','🟫',{mk:'rug',dm:'tapisB',dc:'#ece0c8',w:2,d:3,h:.01,flat:1},b=>{b.B(2,.012,3,0,0,0,'A')});
DI('lanterne','deco','Lanterne','🏮',{mk:'metal',dc:'#151618',w:.25,d:.25,h:.5,light:[0,.2,0]},b=>{b.B(.22,.35,.22,0,.03,0,'G');for(const sx of[-1,1])for(const sz of[-1,1])b.B(.015,.4,.015,sx*.11,0,sz*.11,'A');b.C(.12,.05,0,.38,0,'A',{r2:.02,n:4});b.C(.04,.12,0,.05,0,'k:L')});
DI('trophee','deco','Tête de cerf (déco)','🦌',{mk:'wood',dm:'blanc',pl:'wall',wy:1.8,w:.6,d:.35,h:.6},b=>{b.C(.15,.03,0,0,0,'A',{rx:P2_,n:20});b.B(.14,.2,.3,0,-.05,.12,'A',.06);for(const s of[-1,1]){b.C(.015,.3,s*.08,.12,.05,'A',{rz:-s*.5});b.C(.012,.15,s*.18,.3,.05,'A',{rz:s*.3})}});
DI('globeT','deco','Terrarium','🌿',{mk:'none',pl:'stack',w:.3,d:.3,h:.35},b=>{b.S(.15,0,.15,0,'G',{n:16});b.C(.12,.03,0,.03,0,'k:Tr');b.leaves(0,.1,0,.08,5,7)});
DI('coussinSol','deco','Coussins de sol','🟤',{mk:'fab',dm:'laine',dc:'#d49a4a',w:1.2,d:.6,h:.2},b=>{b.B(.6,.18,.6,-.3,0,0,'A',.08);b.B(.55,.16,.55,.32,0,.02,'A',.08,{ry:.3})});
/* lumières */
DI('spots','lumiere','Rail de spots','🔦',{mk:'metal',dc:'#1c1d1f',pl:'ceil',w:1.5,d:.1,h:.2,light:[0,.05,0]},b=>{b.B(1.5,.04,.05,0,.16,0,'A');for(let i=0;i<4;i++){b.C(.035,.1,-.6+i*.4,.04,0,'A',{rx:.4});b.C(.025,.01,-.6+i*.4,.03,.02,'k:L',{rx:.4})}});
DI('ampoules','lumiere','Ampoules suspendues','💡',{mk:'metal',dc:'#151618',pl:'ceil',w:.8,d:.5,h:1,light:[0,.2,0]},b=>{const r=rng(3);for(let i=0;i<5;i++){const x=(r()-.5)*.7,z=(r()-.5)*.4,l=.4+r()*.5;b.C(.004,l,x,1-l,z,'A');b.S(.05,x,1-l-.04,z,'k:L',{sy:1.3})}});
DI('lampeSol','lumiere','Lampe trépied','💡',{mk:'wood',dm:'chene',w:.6,d:.6,h:1.6,light:[0,1.35,0]},b=>{for(let i=0;i<3;i++){const a=i/3*6.28;b.C(.015,1.3,Math.cos(a)*.2,0,Math.sin(a)*.2,'A',{rx:-Math.sin(a)*.16,rz:Math.cos(a)*.16})}b.C(.25,.32,0,1.22,0,'k:Ft',{r2:.18,open:true,n:24})});
DI('neon','lumiere','Néon LED','🌈',{mk:'none',pl:'wall',wy:1.6,w:.8,d:.04,h:.3,light:[0,0,.1]},b=>{b.T(.12,.012,-.2,0,.02,'k:L');b.B(.4,.025,.025,.15,0,.02,'k:L');b.B(.025,.24,.025,.35,-.12,.02,'k:L')});
/* plantes */
DI('ficus','plantes','Ficus','🌳',{mk:'none',w:.6,d:.6,h:1.9},b=>{b.C(.2,.35,0,0,0,'k:Pt',{r2:.24});b.C(.025,1.2,0,.35,0,'k:Tr');b.leaves(0,1.45,0,.45,14,21)});
DI('strelitzia','plantes','Oiseau de paradis','🌴',{mk:'none',w:.7,d:.7,h:1.6},b=>{b.C(.22,.4,0,0,0,'k:Bl',{r2:.24});const r=rng(4);for(let i=0;i<7;i++){const a=r()*6.28,t=.2+r()*.3;b.C(.008,1,0,.4,0,'Pl',{rx:Math.cos(a)*t,rz:Math.sin(a)*t});b.S(.09,Math.sin(a)*t*1.0,1.35,-Math.cos(a)*t*1.0,'Pl',{sx:.4,sy:1.6,n:8})}});
DI('orchidee','plantes','Orchidée','🌸',{mk:'none',pl:'stack',w:.2,d:.2,h:.55},b=>{b.C(.07,.12,0,0,0,'k:Wh',{r2:.08});b.C(.004,.4,0,.12,0,'Pl');for(let i=0;i<5;i++)b.S(.03,.02*i,.35+i*.04,.02,'paint:#f2f0ec',{sy:.5,n:8})});
DI('jardiniere','plantes','Jardinière de fleurs','🌼',{mk:'none',w:1,d:.35,h:.6},b=>{b.B(1,.35,.35,0,0,0,'k:Pt',.02);b.B(.95,.12,.3,0,.35,0,'Fl',.05)});
/* jardin / extérieur */
DI('kiosque','exterieur','Kiosque / gloriette','⛩️',{mk:'paint',dc:'#f2f0ec',w:3.2,d:3.2,h:3.2},b=>{b.C(1.6,.15,0,0,0,'flo:dalles',{n:8});for(let i=0;i<8;i++){const a=i/8*6.28;b.C(.05,2.3,Math.cos(a)*1.45,.15,Math.sin(a)*1.45,'A')}b.C(1.75,.9,0,2.45,0,'roof:ardoise',{r2:.05,n:8})});
DI('serre','exterieur','Serre','🏡',{mk:'metal',dc:'#e4e6e8',w:2.5,d:3.5,h:2.4},b=>{b.B(2.5,1.7,3.5,0,0,0,'G');for(const s of[-1,1])b.B(1.4,.02,3.5,s*.62,1.95,0,'G',0,{rz:-s*.55});for(let i=0;i<5;i++){const z=-1.7+i*.85;b.B(2.5,.04,.04,0,1.7,z,'A');for(const s of[-1,1])b.B(.04,1.7,.04,s*1.23,0,z,'A')}b.B(2.2,.3,.6,0,0,-1.1,'Fl',.02)});
DI('poulailler','exterieur','Poulailler','🐔',{mk:'paint',dc:'#a52a2a',w:1.5,d:1.2,h:1.6},b=>{b.B(1.2,.8,1,0,.5,0,'A',.01);b.legs(1.2,1,.5,0,'k:Tr',.04);b.B(1.4,.05,.7,0,1.45,-.25,'k:Tr',0,{rx:.6});b.B(1.4,.05,.7,0,1.45,.25,'k:Tr',0,{rx:-.6});b.B(.12,.6,.6,.7,0,.6,'k:Tr',0,{rz:.6})});
DI('bucher','exterieur','Abri à bûches','🪵',{mk:'wood',dm:'noyer',w:2,d:.8,h:1.8},b=>{b.B(2,.06,.8,0,0,0,'A');for(const s of[-1,1])b.B(.08,1.7,.8,s*.96,0,0,'A');b.B(2.2,.05,1,0,1.72,0,'A',0,{rx:.1});for(let k=0;k<6;k++)for(let i=0;i<8;i++)b.C(.06,.7,-.8+i*.22+(k%2)*.1,.12+k*.13,0,'k:Tr',{rx:P2_,n:8})});
DI('bainNordique','exterieur','Bain nordique','🛁',{mk:'wood',dm:'noyer',w:1.9,d:1.9,h:1.1},b=>{b.C(.95,1,0,0,0,'A',{n:24});b.C(.88,.02,0,.85,0,'Wa',{n:24});b.C(.12,1.6,-.95,0,0,'k:K',{n:12})});
DI('trampo2','exterieur','Panier de basket','🏀',{mk:'paint',dc:'#1e2c45',w:1,d:1,h:3.3},b=>{b.C(.05,3,0,0,0,'A');b.B(1.1,.7,.03,0,2.7,.1,'k:Wt');b.T(.22,.012,0,2.75,.35,'paint:#d9762b',{rx:P2_})});
DI('lampadaireS','exterieur','Lampadaire solaire','☀️',{mk:'metal',dc:'#151618',w:.3,d:.3,h:2.5,light:[0,2.4,0]},b=>{b.C(.04,2.4,0,0,0,'A');b.C(.18,.06,0,2.42,0,'A',{n:20});b.C(.15,.02,0,2.4,0,'k:L',{n:20});b.B(.3,.01,.2,0,2.5,0,'k:Sol')});
DI('tondeuse','exterieur','Tondeuse','🌿',{mk:'paint',dc:'#3f6b45',w:.55,d:.9,h:1},b=>{b.B(.5,.25,.55,0,.1,0,'A',.05);for(const sx of[-1,1])for(const sz of[-1,1])b.C(.09,.05,sx*.27,.09,sz*.22,'k:Ru',{rz:P2_});for(const s of[-1,1])b.C(.015,.85,s*.2,.25,-.25,'k:K',{rx:-.6});b.C(.015,.42,-.21,.94,-.68,'k:K',{rz:P2_})});
/* garage & atelier */
DI('etabli','garage','Établi','🔨',{mk:'wood',dm:'chene',w:1.8,d:.7,h:.9,surf:.9},b=>{b.B(1.8,.06,.7,0,.84,0,'A');b.B(1.7,.03,.6,0,.2,0,'A');b.legs(1.8,.7,.84,0,'A',.04,.07);b.B(1.8,.8,.02,0,.9,-.34,'paint:#9a8a6a');for(let i=0;i<6;i++)b.B(.03,.2,.02,-.7+i*.28,1.3,-.32,'k:K')});
DI('outils','garage','Armoire à outils','🧰',{mk:'paint',dc:'#a52a2a',w:.7,d:.45,h:1,surf:1},b=>{b.B(.7,.95,.45,0,.05,0,'A',.01);for(let i=0;i<5;i++){b.B(.66,.15,.01,0,.12+i*.17,.225,'A');b.B(.3,.02,.02,0,.22+i*.17,.235,'k:C')}for(const sx of[-1,1])for(const sz of[-1,1])b.C(.03,.05,sx*.3,0,sz*.18,'k:Ru')});
DI('moto','garage','Moto','🏍️',{mk:'paint',dc:'#151618',w:.7,d:2.1,h:1.1},b=>{for(const z of[-.72,.72]){b.T(.3,.06,0,.32,z,'k:Ru',{ry:P2_});b.C(.2,.04,0,.32,z,'k:C',{rz:P2_})}b.B(.3,.3,.7,0,.45,-.05,'A',.08);b.B(.26,.22,.5,0,.72,.15,'A',.08);b.B(.24,.1,.55,0,.8,-.4,'k:Ru',.04);b.C(.015,.6,0,.5,.62,'k:C',{rx:-.4});b.C(.012,.6,0,1.05,.65,'k:K',{rz:P2_})});
DI('etagereG','garage','Étagère métal','🗄️',{mk:'metal',dc:'#8e9296',w:1.2,d:.45,h:1.9},b=>{for(const sx of[-1,1])for(const sz of[-1,1])b.B(.03,1.9,.03,sx*.58,0,sz*.21,'A');for(let k=0;k<5;k++)b.B(1.2,.02,.45,0,.1+k*.44,0,'A');const r=rng(9);for(let k=0;k<4;k++)for(let i=0;i<3;i++)b.B(.3,.2+r()*.1,.3,-.4+i*.4,.12+k*.44,0,r()<.5?'paint:#3d6a99':'paint:#d49a4a',.01)});
DI('voitureS','garage','Voiture de sport','🏎️',{mk:'paint',dc:'#d49a4a',w:1.95,d:4.4,h:1.2},b=>{b.B(1.95,.5,4.4,0,.2,0,'A',.2);b.B(1.6,.4,2,0,.62,-.2,'G',.15);for(const sx of[-1,1])for(const sz of[-1,1]){b.C(.34,.26,sx*.85,.34,sz*1.4,'k:Ru',{rz:P2_,n:20});b.C(.22,.27,sx*.85,.34,sz*1.4,'k:C',{rz:P2_,n:12})}b.B(1.6,.06,.04,0,.45,2.2,'k:L')});
DI('compresseur','garage','Bidons & outils','🛢️',{mk:'paint',dc:'#3f6b45',w:.8,d:.4,h:.6},b=>{b.C(.18,.6,-.2,0,0,'A',{n:16});b.B(.3,.4,.2,.2,0,0,'paint:#a52a2a',.02)});
/* animaux */
DI('chien','animaux','Chien','🐕',{mk:'paint',dc:'#9a5a2e',w:.35,d:.8,h:.6},b=>{b.S(.2,0,.4,0,'A',{sz:1.9,sy:.85});b.S(.12,0,.6,.35,'A');b.S(.05,0,.58,.47,'A',{sz:1.4});for(const sx of[-1,1])for(const sz of[-1,1])b.C(.035,.32,sx*.1,0,sz*.22,'A');b.C(.02,.25,0,.45,-.38,'A',{rx:-.8});for(const s of[-1,1])b.S(.04,s*.08,.66,.32,'A',{sy:1.6})});
DI('chat','animaux','Chat','🐈',{mk:'paint',dc:'#5f6368',w:.2,d:.45,h:.3},b=>{b.S(.1,0,.12,0,'A',{sz:1.7,sy:.9});b.S(.07,0,.24,.14,'A');for(const s of[-1,1])b.C(.025,.04,s*.04,.3,.14,'A',{r2:0,n:4});b.C(.012,.22,0,.12,-.17,'A',{rx:-1.1})});
DI('panierC','animaux','Panier pour animal','🧺',{mk:'fab',dm:'laine',dc:'#c9c2b6',w:.8,d:.6,h:.25},b=>{b.C(.4,.25,0,0,0,'A',{n:20});b.C(.33,.08,0,.1,0,'k:Ft',{n:20})});
DI('arbreChat','animaux','Arbre à chat','🐾',{mk:'fab',dm:'laine',dc:'#d8c6a6',w:.6,d:.6,h:1.5},b=>{b.B(.6,.04,.6,0,0,0,'A');b.C(.06,1.4,0,0,0,'k:Rat');b.B(.45,.04,.45,.05,.6,0,'A');b.B(.4,.25,.4,-.05,1.0,0,'A',.03);b.B(.4,.04,.4,0,1.45,0,'A')});
DI('aquaTortue','animaux','Clapier','🐇',{mk:'wood',dm:'chene',w:1.2,d:.6,h:.9},b=>{b.B(1.2,.6,.6,0,.3,0,'A',.01);b.B(.7,.45,.01,-.2,.38,.3,'k:K');b.legs(1.2,.6,.3,0,'A',.03);b.B(1.3,.04,.7,0,.9,0,'A',0,{rx:.12})});
DI('mangeoire','animaux','Mangeoire à oiseaux','🐦',{mk:'wood',dm:'blanc',w:.35,d:.35,h:1.7},b=>{b.C(.03,1.4,0,0,0,'k:Tr');b.B(.32,.2,.32,0,1.4,0,'A');for(const s of[-1,1])b.B(.4,.02,.24,0,1.65,s*.09,'paint:#a52a2a',0,{rx:s*.6})});
