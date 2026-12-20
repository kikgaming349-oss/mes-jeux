// Coéquipe — appli de rencontre entre joueurs (gaming uniquement).
// Tout est enregistré sur l'appareil (localStorage). Les autres joueurs sont des profils de démonstration
// tant qu'aucun serveur n'est branché (un serveur est nécessaire pour de vrais joueurs).
'use strict';
const $=s=>document.querySelector(s);
const KEY='coequipe-v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const G=id=>GAMES.find(g=>g.id===id)||(S&&S.customGames.find(g=>g.id===id))||{id,n:id,c:'#555'};
const P=id=>PLATFORMS.find(p=>p.id===id)||{n:id};
const player=id=>PLAYERS.find(p=>p.id===id);

let S=load();
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s)return Object.assign(fresh(),s)}catch(e){}return fresh()}
function fresh(){return{me:null,friends:[],blocked:[],reported:[],convs:{},joined:[],posts:{},customGames:[],customCommus:[]}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Mémoire pleine : supprime des photos ou des discussions.')}}

function toast(t){const e=$('#toast');e.textContent=t;e.classList.remove('hide');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.add('hide'),2600)}
function ago(t){const s=(Date.now()-t)/1000;if(s<60)return'à l\'instant';if(s<3600)return Math.floor(s/60)+' min';if(s<86400)return Math.floor(s/3600)+' h';return Math.floor(s/86400)+' j'}
function avatar(u,cls=''){const st=u.photo?`background-image:url(${u.photo})`:`background:${u.color}`;return`<div class="av ${cls}" style="${st}">${u.photo?'':esc((u.name||'?')[0].toUpperCase())}${u.online?'<i class="dot"></i>':''}</div>`}
function chips(list,sel,attr){return list.map(x=>`<button class="chip${sel.includes(x.id)?' on':''}" data-${attr}="${x.id}">${esc(x.n)}</button>`).join('')}

// ---------- photo : compression avant enregistrement ----------
function pickPhoto(max=900){return new Promise(res=>{const f=$('#file');f.value='';f.onchange=()=>{const file=f.files[0];if(!file)return res(null);
 const img=new Image();img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(img.src);res(c.toDataURL('image/jpeg',.75))};img.onerror=()=>res(null);img.src=URL.createObjectURL(file)};f.click()})}

// ---------- compatibilité entre joueurs ----------
function score(p){const m=S.me;if(!m)return 0;
 const g=p.games.filter(x=>m.games.includes(x)).length,pl=p.plats.filter(x=>m.plats.includes(x)).length,
  st=p.styles.filter(x=>m.styles.includes(x)).length,la=p.langs.filter(x=>m.langs.includes(x)).length,d=p.dispos.filter(x=>m.dispos.includes(x)).length;
 return Math.min(99,Math.round(g*22+pl*14+st*8+(la?10:0)+d*5+(p.online?6:0)))}

// =================== INSCRIPTION ===================
let draft={name:'',color:COLORS[0],photo:null,age:'',plats:[],games:[],styles:[],langs:['Français'],dispos:[],bio:''};
let onbI=0;
const ONB=[
 ()=>`<div class="step">Étape 1 / 5</div><h3 class="q">Ton profil de joueur</h3>
  <div class="row" style="margin-bottom:14px"><div id="oAv">${avatar(draft,'l')}</div><div class="grow"><button class="big ghost" id="oPhoto" style="margin:0">Choisir une photo</button><div class="small mute" style="margin-top:6px">Facultatif</div></div></div>
  <label class="l">Pseudo</label><input class="field" id="oName" maxlength="20" placeholder="Ton pseudo" value="${esc(draft.name)}">
  <label class="l">Âge</label><input class="field" id="oAge" type="number" inputmode="numeric" min="13" max="99" placeholder="Ex : 17" value="${esc(draft.age)}">
  <div class="small mute">Il faut avoir au moins 13 ans. Ton âge sert à te proposer des joueurs de ta tranche d'âge (mineurs et majeurs sont séparés).</div>
  <button class="big" id="oNext">Continuer</button>`,
 ()=>`<div class="step">Étape 2 / 5</div><h3 class="q">Sur quoi tu joues ?</h3><div class="chips">${chips(PLATFORMS,draft.plats,'pl')}</div><button class="big" id="oNext">Continuer</button><button class="big ghost" id="oPrev">Retour</button>`,
 ()=>{const list=GAMES.filter(g=>!draft.plats.length||g.p.some(p=>draft.plats.includes(p))).concat(S.customGames);
  return`<div class="step">Étape 3 / 5</div><h3 class="q">Tes jeux</h3><div class="chips">${chips(list,draft.games,'gm')}</div>
  <div class="row"><input class="field grow" id="oCustom" placeholder="Un autre jeu ? Écris-le ici" style="margin:0"><button class="chip" id="oAdd">Ajouter</button></div>
  <button class="big" id="oNext">Continuer</button><button class="big ghost" id="oPrev">Retour</button>`},
 ()=>`<div class="step">Étape 4 / 5</div><h3 class="q">Ta façon de jouer</h3>
  <label class="l">Style</label><div class="chips">${chips(STYLES,draft.styles,'st')}</div>
  <label class="l">Langues</label><div class="chips">${chips(LANGS.map(l=>({id:l,n:l})),draft.langs,'lg')}</div>
  <label class="l">Disponibilités</label><div class="chips">${chips(DISPOS,draft.dispos,'dp')}</div>
  <button class="big" id="oNext">Continuer</button><button class="big ghost" id="oPrev">Retour</button>`,
 ()=>`<div class="step">Étape 5 / 5</div><h3 class="q">Présente-toi</h3>
  <textarea class="field" id="oBio" maxlength="200" placeholder="Ex : Je cherche une team pour jouer le soir, micro OK.">${esc(draft.bio)}</textarea>
  <div class="panel" style="padding:12px 14px;font-size:13px;color:#c9ccd3;line-height:1.5"><b style="color:var(--or)">Les règles de Coéquipe</b><br>Respect, pas d'insultes, pas de harcèlement. Aucune demande d'argent. On ne donne jamais son adresse ni ses mots de passe. Tu peux bloquer et signaler n'importe qui.</div>
  <button class="big" id="oNext">C'est parti !</button><button class="big ghost" id="oPrev">Retour</button>`];

function renderOnb(){$('#onbStep').innerHTML=ONB[onbI]();}
$('#onb').addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;
 const d=t.dataset;
 const tog=(arr,v)=>{const i=arr.indexOf(v);i<0?arr.push(v):arr.splice(i,1);t.classList.toggle('on')};
 if(d.pl)return tog(draft.plats,d.pl);if(d.gm)return tog(draft.games,d.gm);if(d.st)return tog(draft.styles,d.st);if(d.lg)return tog(draft.langs,d.lg);if(d.dp)return tog(draft.dispos,d.dp);
 if(t.id==='oPhoto'){const ph=await pickPhoto(400);if(ph){draft.photo=ph;$('#oAv').innerHTML=avatar(draft,'l')}return}
 if(t.id==='oAdd'){const v=$('#oCustom').value.trim();if(!v)return;const id='x-'+v.toLowerCase().replace(/[^a-z0-9]+/g,'-');
  if(!S.customGames.find(g=>g.id===id)&&!GAMES.find(g=>g.n.toLowerCase()===v.toLowerCase()))S.customGames.push({id,n:v,c:'#6b7280',p:[]});
  const real=GAMES.find(g=>g.n.toLowerCase()===v.toLowerCase());const gid=real?real.id:id;if(!draft.games.includes(gid))draft.games.push(gid);return renderOnb()}
 if(t.id==='oPrev'){onbI--;return renderOnb()}
 if(t.id==='oNext'){
  if(onbI===0){draft.name=$('#oName').value.trim();draft.age=$('#oAge').value;
   if(draft.name.length<2)return toast('Choisis un pseudo (2 caractères minimum).');
   if(!(+draft.age>=13))return toast('Il faut avoir au moins 13 ans pour utiliser Coéquipe.')}
  if(onbI===1&&!draft.plats.length)return toast('Choisis au moins une plateforme.');
  if(onbI===2&&!draft.games.length)return toast('Choisis au moins un jeu.');
  if(onbI===3&&!draft.styles.length)draft.styles=['chill'];
  if(onbI===4){draft.bio=$('#oBio').value.trim();draft.age=+draft.age;S.me={...draft};
   S.joined=COMMUS.filter(c=>S.me.games.includes(c.game)).slice(0,3).map(c=>c.id);welcome();save();return startApp()}
  onbI++;renderOnb()}
});
$('#onb').addEventListener('input',e=>{if(e.target.id==='oName'){draft.name=e.target.value;if(!draft.photo)$('#oAv').innerHTML=avatar({...draft,name:draft.name||'?'},'l')}});

function welcome(){const best=visiblePlayers().sort((a,b)=>score(b)-score(a))[0];if(!best)return;
 S.convs[best.id]={msgs:[{from:best.id,txt:`Salut ${S.me.name} ! On a des jeux en commun, ça te dit de jouer ensemble ? 🎮`,t:Date.now()}],unread:1}}

// =================== APPLI ===================
let tab='decouvrir',flt={game:'all',plat:'all',online:false};
const ageGroup=a=>a<18?'mineur':'majeur';
function visiblePlayers(){return PLAYERS.filter(p=>!S.blocked.includes(p.id)&&(!S.me||ageGroup(p.age)===ageGroup(S.me.age)))}

function startApp(){$('#onb').classList.add('hide');$('#app').classList.remove('hide');go(tab)}
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>go(b.dataset.t));
function go(t){tab=t;document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
 $('#view').scrollTop=0;({decouvrir:vDiscover,commus:vCommus,messages:vMessages,profil:vProfile})[t]();badge()}
function badge(){const n=Object.values(S.convs).reduce((a,c)=>a+(c.unread||0),0);const b=$('#badge');b.textContent=n;b.classList.toggle('hide',!n)}
function setTop(title,act=''){$('#title').textContent=title;$('#topAct').innerHTML=act}

// ---------- Découvrir ----------
function vDiscover(){setTop('Découvrir',`<button class="ib" id="tFlt" title="Filtres"><svg viewBox="0 0 24 24"><path d="M3 5h18v2H3zm4 6h10v2H7zm3 6h4v2h-4z"/></svg></button>`);
 $('#tFlt').onclick=filterModal;
 let list=visiblePlayers().filter(p=>(flt.game==='all'||p.games.includes(flt.game))&&(flt.plat==='all'||p.plats.includes(flt.plat))&&(!flt.online||p.online));
 list.sort((a,b)=>score(b)-score(a));
 const gameChips=[{id:'all',n:'Tous mes jeux'}].concat(S.me.games.map(G));
 $('#view').innerHTML=`<div class="filters"><div class="hscroll">${gameChips.map(g=>`<button class="chip${flt.game===g.id?' on':''}" data-fg="${g.id}">${esc(g.n)}</button>`).join('')}</div></div>
 ${list.length?list.map(cardPlayer).join(''):'<div class="empty"><b>Personne pour l\'instant</b>Change les filtres pour voir plus de joueurs.</div>'}`;
 $('#view').onclick=e=>{const t=e.target.closest('[data-fg],[data-open],[data-msg],[data-add]');if(!t)return;
  if(t.dataset.fg){flt.game=t.dataset.fg;return vDiscover()}
  if(t.dataset.open)return openPlayer(t.dataset.open);if(t.dataset.msg)return openChat(t.dataset.msg);
  if(t.dataset.add){addFriend(t.dataset.add);vDiscover()}}}
function cardPlayer(p){const fr=S.friends.includes(p.id);
 return`<div class="panel card"><div class="row" data-open="${p.id}">${avatar(p)}<div class="grow"><div style="font-weight:800;font-size:17px">${esc(p.name)} <span class="small mute">· ${p.age} ans · ${esc(p.ville)}</span></div>
 <div class="small mute">${p.online?'<span style="color:#3ad06b">● En ligne</span>':'Hors ligne'} · Niv. ${p.level} · ★ ${p.rep}${p.mic?' · 🎙️':''}</div></div><div class="match">${score(p)}%</div></div>
 <div class="bio">${esc(p.bio)}</div>
 <div>${p.plats.map(x=>`<span class="tag p">${esc(P(x).n)}</span>`).join('')}${p.games.map(x=>`<span class="tag"${S.me.games.includes(x)?' style="color:#fff;background:rgba(232,65,44,.25)"':''}>${esc(G(x).n)}</span>`).join('')}</div>
 <div class="acts"><button data-open="${p.id}">Profil</button><button data-add="${p.id}">${fr?'✓ Ami':'+ Ajouter'}</button><button class="pri" data-msg="${p.id}">Message</button></div></div>`}
function filterModal(){modal(`<h3>Filtres</h3><label class="l">Plateforme</label><div class="chips">${[{id:'all',n:'Toutes'}].concat(PLATFORMS).map(p=>`<button class="chip${flt.plat===p.id?' on':''}" data-fp="${p.id}">${esc(p.n)}</button>`).join('')}</div>
 <label class="l">Jeu</label><div class="chips">${[{id:'all',n:'Tous mes jeux'}].concat(GAMES).map(g=>`<button class="chip${flt.game===g.id?' on':''}" data-fgm="${g.id}">${esc(g.n)}</button>`).join('')}</div>
 <div class="chips"><button class="chip${flt.online?' on':''}" data-fo="1">En ligne seulement</button></div><button class="big" data-close>Voir les joueurs</button>`,
 (t)=>{if(t.dataset.fp){flt.plat=t.dataset.fp;t.parentNode.querySelectorAll('.chip').forEach(c=>c.classList.toggle('on',c===t))}
  if(t.dataset.fgm){flt.game=t.dataset.fgm;t.parentNode.querySelectorAll('.chip').forEach(c=>c.classList.toggle('on',c===t))}
  if(t.dataset.fo){flt.online=!flt.online;t.classList.toggle('on')}},()=>vDiscover())}
function addFriend(id){const i=S.friends.indexOf(id);if(i<0){S.friends.push(id);toast('Ajouté à tes amis ✓')}else{S.friends.splice(i,1);toast('Retiré de tes amis')}save()}

// ---------- fiche joueur ----------
function openPlayer(id){const p=player(id);if(!p)return;
 sheet(p.name,`<button class="ib" id="pMore">⋯</button>`,`<div style="text-align:center">${avatar(p,'l').replace('class="av l"','class="av l" style="margin:6px auto 10px;'+(p.photo?'':'background:'+p.color)+'"')}
 <div style="font-size:26px;font-weight:900;font-style:italic">${esc(p.name)}</div><div class="mute small">${p.age} ans · ${esc(p.ville)} · ${p.online?'<span style="color:#3ad06b">En ligne</span>':'Hors ligne'}</div>
 <div style="margin:10px 0"><span class="match" style="font-size:28px">${score(p)}%</span> <span class="mute small">compatible avec toi</span></div></div>
 <div class="bio" style="text-align:center">${esc(p.bio)}</div>
 <div class="row" style="gap:8px;margin:14px 0"><button class="big" style="margin:0" id="pMsg">Message</button><button class="big ghost" style="margin:0" id="pCall">📞 Appel</button><button class="big ghost" style="margin:0" id="pVid">🎥 Vidéo</button></div>
 <button class="big ghost" id="pAdd">${S.friends.includes(id)?'✓ Dans tes amis':'+ Ajouter en ami'}</button>
 <div class="sec">Plateformes</div>${p.plats.map(x=>`<span class="tag p">${esc(P(x).n)}</span>`).join('')}
 <div class="sec">Jeux</div>${p.games.map(x=>`<span class="tag">${esc(G(x).n)}</span>`).join('')}
 <div class="sec">Style</div>${p.styles.map(x=>`<span class="tag">${esc(STYLES.find(s=>s.id===x).n)}</span>`).join('')}
 <div class="sec">Langues</div>${p.langs.map(x=>`<span class="tag">${esc(x)}</span>`).join('')}
 <div class="sec">Dispos</div>${p.dispos.map(x=>`<span class="tag">${esc(DISPOS.find(s=>s.id===x).n)}</span>`).join('')}
 <div class="sec">Infos</div><div class="small mute">Niveau ${p.level} · Réputation ★ ${p.rep} · ${p.mic?'Joue avec micro':'Sans micro'}</div>`);
 $('#pMsg').onclick=()=>openChat(id);$('#pCall').onclick=()=>startCall(id,false);$('#pVid').onclick=()=>startCall(id,true);
 $('#pAdd').onclick=()=>{addFriend(id);openPlayer(id)};$('#pMore').onclick=()=>safety(id)}
function safety(id){const p=player(id);modal(`<h3>${esc(p.name)}</h3><button class="big ghost" data-rep>🚩 Signaler</button><button class="big ghost" data-blk style="color:#ff6b57">⛔ Bloquer</button><button class="big ghost" data-close>Annuler</button>`,
 t=>{if(t.dataset.rep){closeModal();modal(`<h3>Signaler ${esc(p.name)}</h3><div class="chips">${['Insultes','Harcèlement','Arnaque / demande d\'argent','Contenu choquant','Faux profil','Triche','Autre'].map(r=>`<button class="chip" data-r="${r}">${r}</button>`).join('')}</div><button class="big ghost" data-close>Annuler</button>`,
   t2=>{if(t2.dataset.r){S.reported.push({id,why:t2.dataset.r,t:Date.now()});save();closeModal();toast('Merci, le signalement a été envoyé à la modération.')}})}
  if(t.dataset.blk){S.blocked.push(id);S.friends=S.friends.filter(x=>x!==id);delete S.convs[id];save();closeModal();closeSheet();go(tab);toast(p.name+' est bloqué.')}})}

// ---------- discussions ----------
function vMessages(){setTop('Messages');
 const ids=Object.keys(S.convs).filter(id=>player(id)&&!S.blocked.includes(id)).sort((a,b)=>last(b).t-last(a).t);
 const fr=S.friends.filter(id=>player(id)&&!S.blocked.includes(id));
 $('#view').innerHTML=(fr.length?`<div class="sec" style="margin-top:4px">Amis</div><div class="hscroll" style="gap:14px">${fr.map(id=>{const p=player(id);return`<button data-c="${id}" style="text-align:center;width:60px">${avatar(p)}<div class="small ell" style="margin-top:4px">${esc(p.name)}</div></button>`}).join('')}</div>`:'')+
 `<div class="sec">Discussions</div>`+(ids.length?ids.map(id=>{const p=player(id),c=S.convs[id],l=last(id);
  return`<button class="conv" style="width:100%;text-align:left" data-c="${id}">${avatar(p)}<div class="grow"><div style="font-weight:700">${esc(p.name)}</div><div class="small mute ell">${l.from==='me'?'Toi : ':''}${l.img?'📷 Photo':esc(l.txt)}</div></div><div class="small mute">${ago(l.t)}</div>${c.unread?'<i class="unread"></i>':''}</button>`}).join('')
 :'<div class="empty"><b>Aucune discussion</b>Va dans Découvrir et envoie un message à un joueur.</div>');
 $('#view').onclick=e=>{const t=e.target.closest('[data-c]');if(t)openChat(t.dataset.c)}}
function last(id){const m=S.convs[id].msgs;return m[m.length-1]||{t:0,txt:''}}
let chatId=null;
function openChat(id){const p=player(id);chatId=id;S.convs[id]=S.convs[id]||{msgs:[],unread:0};S.convs[id].unread=0;save();badge();
 sheet(p.name,`<button class="ib" id="cAud" title="Appel">📞</button><button class="ib" id="cVid" title="Vidéo">🎥</button>`,`<div class="msgs" id="msgs"></div>`,
 `<div class="compose"><button class="ib" id="cImg" title="Envoyer une photo"><svg viewBox="0 0 24 24"><path d="M4 5h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V7a2 2 0 012-2zm1 12h14l-4.5-6-3.5 4.5-2.5-3z"/></svg></button><textarea class="field" id="cTxt" rows="1" placeholder="Message…"></textarea><button class="ib send" id="cSend"><svg viewBox="0 0 24 24"><path d="M3 20l18-8L3 4v6l12 2-12 2z"/></svg></button></div>`);
 $('#sTitle').onclick=()=>openPlayer(id);
 $('#cAud').onclick=()=>startCall(id,false);$('#cVid').onclick=()=>startCall(id,true);
 const send=()=>{const v=$('#cTxt').value.trim();if(!v)return;$('#cTxt').value='';pushMsg(id,{from:'me',txt:v,t:Date.now()});botReply(id,v)};
 $('#cSend').onclick=send;$('#cTxt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}};
 $('#cTxt').oninput=e=>{e.target.style.height='auto';e.target.style.height=Math.min(120,e.target.scrollHeight)+'px'};
 $('#cImg').onclick=async()=>{const ph=await pickPhoto();if(ph){pushMsg(id,{from:'me',img:ph,t:Date.now()});botReply(id,'',true)}};
 drawMsgs()}
function drawMsgs(){if(!chatId||!$('#msgs'))return;const p=player(chatId);
 $('#msgs').innerHTML=S.convs[chatId].msgs.map(m=>m.sys?`<div class="bub sys">${esc(m.txt)}</div>`:`<div class="bub${m.from==='me'?' me':''}${m.img?' img':''}">${m.img?`<img src="${m.img}">`:esc(m.txt)}</div>`).join('')+
 (typingFor===chatId?`<div class="typing">${esc(p.name)} écrit…</div>`:'');
 const b=$('#sBody');requestAnimationFrame(()=>b.scrollTop=b.scrollHeight)}
function pushMsg(id,m){S.convs[id]=S.convs[id]||{msgs:[],unread:0};S.convs[id].msgs.push(m);
 if(m.from!=='me'&&!m.sys&&chatId!==id)S.convs[id].unread=(S.convs[id].unread||0)+1;save();drawMsgs();badge();if(tab==='messages'&&!chatId)vMessages()}
let typingFor=null;
function botReply(id,txt,photo){const p=player(id);if(!p)return;const low=txt.toLowerCase();
 const pool=photo?REPLIES.photo:/jou|partie|game|\bgo\b|team|squad|duo|ranked|ce soir/.test(low)?REPLIES.play:/salut|slt|\byo\b|hello|bonjour|wesh|\bcc\b|coucou/.test(low)?REPLIES.hello:REPLIES.def;
 const r=pool[Math.floor(Math.random()*pool.length)];
 setTimeout(()=>{typingFor=id;drawMsgs();setTimeout(()=>{typingFor=null;pushMsg(id,{from:id,txt:r,t:Date.now()});if(chatId!==id)toast(p.name+' : '+r)},1200+Math.random()*1500)},600)}

// ---------- communautés ----------
const allCommus=()=>COMMUS.concat(S.customCommus);
const commu=id=>allCommus().find(c=>c.id===id);
function vCommus(){setTop('Communautés',`<button class="ib" id="tNew" title="Créer"><svg viewBox="0 0 24 24"><path d="M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z"/></svg></button>`);
 $('#tNew').onclick=newCommu;
 const mine=allCommus().filter(c=>S.joined.includes(c.id)),sugg=allCommus().filter(c=>!S.joined.includes(c.id)&&(c.game===null||S.me.games.includes(c.game))),rest=allCommus().filter(c=>!mine.includes(c)&&!sugg.includes(c));
 const row=c=>`<button class="panel commu" style="width:100%;text-align:left" data-cm="${c.id}"><div class="cicon" style="background:${c.color}">${esc(c.name.slice(0,2).toUpperCase())}</div><div class="grow"><div style="font-weight:800" class="ell">${esc(c.name)}</div><div class="small mute ell">${c.members.toLocaleString('fr-FR')} membres${c.game?' · '+esc(G(c.game).n):''}</div></div>${S.joined.includes(c.id)?'<span class="tag p">Membre</span>':''}</button>`;
 $('#view').innerHTML=`<input class="field" id="cmQ" placeholder="Rechercher une communauté">`+
 `<div id="cmL">${mine.length?`<div class="sec">Mes communautés</div>${mine.map(row).join('')}`:''}${sugg.length?`<div class="sec">Pour toi</div>${sugg.map(row).join('')}`:''}<div class="sec">Toutes</div>${rest.map(row).join('')}</div>`;
 $('#cmQ').oninput=e=>{const q=e.target.value.toLowerCase().trim();$('#cmL').innerHTML=q?allCommus().filter(c=>c.name.toLowerCase().includes(q)).map(row).join('')||'<div class="empty">Aucun résultat</div>':'';if(!q)vCommus()};
 $('#view').onclick=e=>{const t=e.target.closest('[data-cm]');if(t)openCommu(t.dataset.cm)}}
function newCommu(){modal(`<h3>Créer une communauté</h3><label class="l">Nom</label><input class="field" id="ncN" maxlength="30" placeholder="Ex : Les nocturnes de Warzone">
 <label class="l">Description</label><textarea class="field" id="ncD" maxlength="160" placeholder="De quoi on parle ici ?"></textarea>
 <label class="l">Jeu (facultatif)</label><select class="field" id="ncG"><option value="">Aucun / tous les jeux</option>${GAMES.map(g=>`<option value="${g.id}">${esc(g.n)}</option>`).join('')}</select>
 <button class="big" data-ok>Créer</button><button class="big ghost" data-close>Annuler</button>`,t=>{if(!t.dataset.ok)return;const n=$('#ncN').value.trim();if(n.length<3)return toast('Donne un nom (3 caractères minimum).');
 const g=$('#ncG').value||null;const c={id:'c-u'+Date.now(),game:g,name:n,desc:$('#ncD').value.trim()||'Communauté créée par '+S.me.name,members:1,color:g?G(g).c:'#e8412c',mine:true};
 S.customCommus.push(c);S.joined.push(c.id);S.posts[c.id]=[];save();closeModal();vCommus();openCommu(c.id)})}
function posts(cid){if(!S.posts[cid]){S.posts[cid]=seedPosts(cid);save()}return S.posts[cid].filter(p=>!S.blocked.includes(p.by))}
function openCommu(cid){const c=commu(cid);const joined=S.joined.includes(cid);
 const online=visiblePlayers().filter(p=>p.online&&(!c.game||p.games.includes(c.game))).slice(0,12);
 sheet(c.name,'',`<div class="row"><div class="cicon" style="background:${c.color};width:64px;height:64px;font-size:24px">${esc(c.name.slice(0,2).toUpperCase())}</div><div class="grow"><div style="font-size:22px;font-weight:900;font-style:italic">${esc(c.name)}</div><div class="small mute">${(c.members+(joined&&!c.mine?1:0)).toLocaleString('fr-FR')} membres · ${online.length} en ligne</div></div></div>
 <div class="bio">${esc(c.desc)}</div><button class="big${joined?' ghost':''}" id="cmJ">${joined?'✓ Membre — quitter':'Rejoindre'}</button>
 ${online.length?`<div class="sec">En ligne maintenant</div><div class="hscroll" style="gap:14px">${online.map(p=>`<button data-pl="${p.id}" style="text-align:center;width:60px">${avatar(p)}<div class="small ell" style="margin-top:4px">${esc(p.name)}</div></button>`).join('')}</div>`:''}
 <div class="sec">Publications</div>
 ${joined?`<div class="panel post"><textarea class="field" id="poT" maxlength="400" placeholder="Partage quelque chose avec la communauté…" style="margin:0 0 8px"></textarea><div id="poPrev"></div><div class="row"><button class="chip" id="poImg">📷 Photo</button><div class="grow"></div><button class="chip on" id="poGo">Publier</button></div></div>`:'<div class="small mute">Rejoins la communauté pour publier.</div>'}
 <div id="feed"></div>`);
 let ph=null;
 $('#cmJ').onclick=()=>{if(joined)S.joined=S.joined.filter(x=>x!==cid);else S.joined.push(cid);save();openCommu(cid);toast(joined?'Tu as quitté '+c.name:'Bienvenue dans '+c.name+' !')};
 if(joined){$('#poImg').onclick=async()=>{ph=await pickPhoto();$('#poPrev').innerHTML=ph?`<img src="${ph}" style="width:100%;border-radius:10px;margin-bottom:8px">`:''};
  $('#poGo').onclick=()=>{const t=$('#poT').value.trim();if(!t&&!ph)return;posts(cid).unshift({id:cid+'-'+Date.now(),by:'me',txt:t,img:ph,t:Date.now(),likes:0,liked:false,comments:0});S.posts[cid]=S.posts[cid];save();openCommu(cid);toast('Publié ✓')}}
 drawFeed(cid);
 $('#sBody').onclick=e=>{const t=e.target.closest('[data-pl],[data-like],[data-del]');if(!t)return;
  if(t.dataset.pl)return openPlayer(t.dataset.pl);
  const list=S.posts[cid],po=list.find(x=>x.id===(t.dataset.like||t.dataset.del));
  if(t.dataset.like){po.liked=!po.liked;po.likes+=po.liked?1:-1;save();drawFeed(cid)}
  if(t.dataset.del){S.posts[cid]=list.filter(x=>x!==po);save();drawFeed(cid)}}}
function drawFeed(cid){$('#feed').innerHTML=posts(cid).map(po=>{const u=po.by==='me'?S.me:player(po.by);if(!u)return'';
 return`<div class="panel post"><div class="row" ${po.by!=='me'?`data-pl="${po.by}"`:''}>${avatar({...u,online:false},'s')}<div class="grow"><b>${esc(u.name)}</b> <span class="small mute">· ${ago(po.t)}</span></div></div>
 ${po.txt?`<div class="bio" style="margin-bottom:0">${esc(po.txt)}</div>`:''}${po.img?`<img src="${po.img}">`:''}
 <div class="pacts"><button data-like="${po.id}" class="${po.liked?'on':''}">${po.liked?'♥':'♡'} ${po.likes}</button><span>💬 ${po.comments}</span>${po.by==='me'?`<button data-del="${po.id}">Supprimer</button>`:''}</div></div>`}).join('')}

// ---------- profil ----------
function vProfile(){setTop('Profil',`<button class="ib" id="tEdit" title="Modifier"><svg viewBox="0 0 24 24"><path d="M3 17.2V21h3.8l11-11-3.8-3.8-11 11zM20.7 7c.4-.4.4-1 0-1.4l-2.3-2.3a1 1 0 00-1.4 0l-1.8 1.8 3.8 3.8L20.7 7z"/></svg></button>`);
 const m=S.me;$('#tEdit').onclick=editProfile;
 $('#view').innerHTML=`<div style="text-align:center;margin-top:6px">${avatar(m,'l').replace('class="av l"','class="av l" style="margin:0 auto 10px;'+(m.photo?'':'background:'+m.color)+'"')}
 <div style="font-size:28px;font-weight:900;font-style:italic">${esc(m.name)}</div><div class="small mute">${m.age} ans · ${S.friends.length} ami${S.friends.length>1?'s':''} · ${S.joined.length} communauté${S.joined.length>1?'s':''}</div></div>
 ${m.bio?`<div class="bio" style="text-align:center">${esc(m.bio)}</div>`:''}
 <div class="sec">Plateformes</div>${m.plats.map(x=>`<span class="tag p">${esc(P(x).n)}</span>`).join('')}
 <div class="sec">Jeux</div>${m.games.map(x=>`<span class="tag">${esc(G(x).n)}</span>`).join('')}
 <div class="sec">Style</div>${m.styles.map(x=>`<span class="tag">${esc(STYLES.find(s=>s.id===x).n)}</span>`).join('')}
 <div class="sec">Langues · Dispos</div>${m.langs.map(x=>`<span class="tag">${esc(x)}</span>`).join('')}${m.dispos.map(x=>`<span class="tag">${esc(DISPOS.find(s=>s.id===x).n)}</span>`).join('')}
 <div class="sec">Sécurité</div>
 <button class="big ghost" id="prBlk">Joueurs bloqués (${S.blocked.length})</button>
 <div class="panel" style="padding:12px 14px;font-size:13px;color:#c9ccd3;line-height:1.5;margin-top:8px">Ne donne jamais ton adresse, ton mot de passe ou tes codes. Personne n'a le droit de te demander de l'argent. Si quelqu'un te met mal à l'aise : bloque, signale, et parles-en à un adulte de confiance.</div>
 <div class="sec">Version démo</div><div class="small mute" style="line-height:1.5">Les autres joueurs sont des profils de démonstration et tes données restent sur ton téléphone. Pour que de vrais joueurs se retrouvent, il faut brancher un serveur (étape suivante : brancher un serveur).</div>
 <button class="big ghost" id="prReset" style="color:#ff6b57;margin-top:16px">Effacer mon compte et mes données</button>`;
 $('#prBlk').onclick=()=>{const l=S.blocked.map(player).filter(Boolean);modal(`<h3>Joueurs bloqués</h3>${l.length?l.map(p=>`<div class="row" style="margin:8px 0">${avatar(p,'s')}<div class="grow">${esc(p.name)}</div><button class="chip" data-ub="${p.id}">Débloquer</button></div>`).join(''):'<div class="mute">Personne.</div>'}<button class="big ghost" data-close>Fermer</button>`,
  t=>{if(t.dataset.ub){S.blocked=S.blocked.filter(x=>x!==t.dataset.ub);save();t.closest('.row').remove();toast('Débloqué')}},()=>vProfile())};
 $('#prReset').onclick=()=>modal(`<h3>Tout effacer ?</h3><div class="mute" style="margin-bottom:10px">Ton profil, tes messages, tes amis et tes publications seront supprimés de cet appareil.</div><button class="big" data-ok style="background:#e8412c;color:#fff">Oui, tout effacer</button><button class="big ghost" data-close>Annuler</button>`,
  t=>{if(t.dataset.ok){localStorage.removeItem(KEY);location.reload()}})}
function editProfile(){draft=JSON.parse(JSON.stringify(S.me));
 const list=GAMES.concat(S.customGames);
 modal(`<h3>Modifier mon profil</h3><div class="row" style="margin-bottom:10px"><div id="eAv">${avatar(draft,'l')}</div><div class="grow"><button class="chip" data-ph>Changer la photo</button> ${draft.photo?'<button class="chip" data-rph>Retirer</button>':''}<div class="chips" style="margin-top:8px">${COLORS.map(c=>`<button data-col="${c}" style="width:26px;height:26px;border-radius:50%;background:${c}"></button>`).join('')}</div></div></div>
 <label class="l">Pseudo</label><input class="field" id="eN" maxlength="20" value="${esc(draft.name)}">
 <label class="l">Bio</label><textarea class="field" id="eB" maxlength="200">${esc(draft.bio)}</textarea>
 <label class="l">Plateformes</label><div class="chips">${chips(PLATFORMS,draft.plats,'pl')}</div>
 <label class="l">Jeux</label><div class="chips">${chips(list,draft.games,'gm')}</div>
 <label class="l">Style</label><div class="chips">${chips(STYLES,draft.styles,'st')}</div>
 <label class="l">Langues</label><div class="chips">${chips(LANGS.map(l=>({id:l,n:l})),draft.langs,'lg')}</div>
 <label class="l">Dispos</label><div class="chips">${chips(DISPOS,draft.dispos,'dp')}</div>
 <button class="big" data-ok>Enregistrer</button><button class="big ghost" data-close>Annuler</button>`,
 async t=>{const d=t.dataset,tog=(a,v)=>{const i=a.indexOf(v);i<0?a.push(v):a.splice(i,1);t.classList.toggle('on')};
  if(d.pl)return tog(draft.plats,d.pl);if(d.gm)return tog(draft.games,d.gm);if(d.st)return tog(draft.styles,d.st);if(d.lg)return tog(draft.langs,d.lg);if(d.dp)return tog(draft.dispos,d.dp);
  if(d.col){draft.color=d.col;$('#eAv').innerHTML=avatar(draft,'l')}
  if(d.ph!==undefined){const ph=await pickPhoto(400);if(ph){draft.photo=ph;$('#eAv').innerHTML=avatar(draft,'l')}}
  if(d.rph!==undefined){draft.photo=null;$('#eAv').innerHTML=avatar(draft,'l')}
  if(d.ok!==undefined){draft.name=$('#eN').value.trim()||S.me.name;draft.bio=$('#eB').value.trim();
   if(!draft.plats.length||!draft.games.length)return toast('Garde au moins une plateforme et un jeu.');S.me=draft;save();closeModal();vProfile();toast('Profil enregistré ✓')}})}

// ---------- fenêtre glissante / modale ----------
function sheet(title,act,body,foot=''){$('#sTitle').textContent=title;$('#sAct').innerHTML=act;$('#sBody').innerHTML=body;$('#sFoot').innerHTML=foot;$('#sBody').onclick=null;$('#sTitle').onclick=null;$('#sheet').classList.remove('hide');$('#sBody').scrollTop=0}
function closeSheet(){$('#sheet').classList.add('hide');chatId=null;if(tab==='messages')vMessages();if(tab==='decouvrir')vDiscover()}
$('#back').onclick=closeSheet;
let mOnClose=null;
function modal(html,onClick,onClose){$('.mbox').innerHTML=html;$('#modal').classList.remove('hide');mOnClose=onClose||null;
 $('#modal').onclick=e=>{if(e.target.id==='modal')return closeModal();const t=e.target.closest('button');if(!t)return;if(t.dataset.close!==undefined)return closeModal();onClick&&onClick(t)}}
function closeModal(){$('#modal').classList.add('hide');const f=mOnClose;mOnClose=null;f&&f()}

// =================== APPELS (voix, vidéo, partage d'écran) ===================
let call=null;
async function startCall(id,video){const p=player(id);
 call={id,video,start:Date.now(),stream:null,share:null};
 $('#call').classList.remove('hide');$('.ravatar').style.cssText=p.photo?`background-image:url(${p.photo})`:`background:${p.color}`;$('.ravatar').textContent=p.photo?'':p.name[0].toUpperCase();
 $('.rname').textContent=p.name;$('.rstate').textContent=(video?'Appel vidéo':'Appel vocal')+' · connexion…';
 ['#cMic','#cCam','#cShare'].forEach(s=>$(s).className='');
 try{call.stream=await navigator.mediaDevices.getUserMedia({audio:true,video:video?{facingMode:'user'}:false});
  if(video){$('#me').srcObject=call.stream;$('#me').classList.remove('hide')}}
 catch(e){toast('Micro / caméra refusés : autorise-les dans les réglages du navigateur.')}
 if(!video)$('#cCam').classList.add('off');
 setTimeout(()=>{if(call&&call.id===id)$('.rstate').textContent=(video?'Appel vidéo':'Appel vocal')+' · connecté (démo)'},1500);
 call.timer=setInterval(()=>{const s=Math.floor((Date.now()-call.start)/1000);$('#ctime').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')},500)}
$('#cMic').onclick=()=>{if(!call)return;const on=$('#cMic').classList.toggle('off');call.stream&&call.stream.getAudioTracks().forEach(t=>t.enabled=!on)};
$('#cCam').onclick=async()=>{if(!call)return;const tr=call.stream&&call.stream.getVideoTracks()[0];
 if(!tr){try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'}});s.getVideoTracks().forEach(t=>call.stream?call.stream.addTrack(t):(call.stream=s));$('#me').srcObject=call.stream;$('#me').classList.remove('hide');$('#cCam').classList.remove('off')}catch(e){toast('Caméra indisponible.')}return}
 tr.enabled=!tr.enabled;$('#cCam').classList.toggle('off',!tr.enabled);$('#me').classList.toggle('hide',!tr.enabled)};
$('#cShare').onclick=async()=>{if(!call)return;
 if(call.share){stopShare();return}
 if(!navigator.mediaDevices||!navigator.mediaDevices.getDisplayMedia){
  modal(`<h3>Partager l'écran</h3><div class="bio">Ton navigateur ne permet pas le partage d'écran (c'est le cas sur iPhone et iPad).</div>
  <div class="bio"><b style="color:var(--or)">Pour montrer l'écran de ta console :</b><br>• <b>PlayStation 5 :</b> utilise « Partager l'écran » dans une soirée (party) PS5, ou l'appli PS Remote Play sur PC / Mac puis partage depuis l'ordinateur.<br>• <b>Xbox :</b> appli Xbox sur PC puis partage la fenêtre.<br>• <b>Switch ou autre :</b> un boîtier d'acquisition (capture card) branché à un ordinateur, puis partage depuis l'ordinateur.<br>• <b>PC :</b> ouvre Coéquipe dans Chrome ou Edge, le bouton marche directement.</div><button class="big" data-close>OK</button>`);return}
 try{call.share=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true});$('#share').srcObject=call.share;$('#share').classList.remove('hide');$('#cShare').classList.add('act');
  call.share.getVideoTracks()[0].onended=stopShare;toast('Tu partages ton écran')}catch(e){call.share=null}};
function stopShare(){if(!call||!call.share)return;call.share.getTracks().forEach(t=>t.stop());call.share=null;$('#share').classList.add('hide');$('#cShare').classList.remove('act')}
$('#cEnd').onclick=()=>{if(!call)return;stopShare();call.stream&&call.stream.getTracks().forEach(t=>t.stop());clearInterval(call.timer);
 const s=Math.floor((Date.now()-call.start)/1000);pushMsg(call.id,{sys:1,from:'me',txt:`${call.video?'🎥 Appel vidéo':'📞 Appel vocal'} · ${Math.floor(s/60)} min ${s%60} s`,t:Date.now()});
 call=null;$('#me').classList.add('hide');$('#me').srcObject=null;$('#call').classList.add('hide');$('#ctime').textContent='00:00'};

// =================== DÉMARRAGE ===================
// Quelques messages arrivent tout seuls pour faire vivre la démo
setInterval(()=>{if(!S.me||document.hidden||Math.random()>.25)return;
 const cands=visiblePlayers().filter(p=>p.online&&!S.convs[p.id]&&score(p)>40);if(!cands.length||Object.keys(S.convs).length>8)return;
 const p=cands[Math.floor(Math.random()*cands.length)],g=p.games.find(x=>S.me.games.includes(x));
 pushMsg(p.id,{from:p.id,txt:g?`Yo, tu joues à ${G(g).n} ? On fait une partie ?`:'Salut, ça te dit de jouer ensemble ?',t:Date.now()});toast('Nouveau message de '+p.name)},45000);

requestAnimationFrame(()=>$('#load .bar i').style.width='100%');
setTimeout(()=>{$('#load').style.opacity=0;setTimeout(()=>$('#load').remove(),400);
 if(S.me)startApp();else{$('#onb').classList.remove('hide');renderOnb()}},700);
