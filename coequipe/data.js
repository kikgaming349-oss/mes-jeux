// Données de départ de Coéquipe : plateformes, jeux, joueurs et communautés.
const PLATFORMS=[
 {id:'ps5',n:'PlayStation 5'},{id:'ps4',n:'PlayStation 4'},{id:'xbox',n:'Xbox Series'},
 {id:'switch',n:'Switch'},{id:'pc',n:'PC'},{id:'mobile',n:'Mobile'}];
const GAMES=[
 {id:'fortnite',n:'Fortnite',c:'#7b4dff',p:['ps5','ps4','xbox','switch','pc','mobile']},
 {id:'fc',n:'EA Sports FC',c:'#1aa260',p:['ps5','ps4','xbox','switch','pc']},
 {id:'cod',n:'Call of Duty',c:'#4b5563',p:['ps5','ps4','xbox','pc']},
 {id:'warzone',n:'Warzone',c:'#556b2f',p:['ps5','ps4','xbox','pc']},
 {id:'rl',n:'Rocket League',c:'#1e88e5',p:['ps5','ps4','xbox','switch','pc']},
 {id:'minecraft',n:'Minecraft',c:'#5d9b2f',p:['ps5','ps4','xbox','switch','pc','mobile']},
 {id:'gta',n:'GTA Online',c:'#d97706',p:['ps5','ps4','xbox','pc']},
 {id:'apex',n:'Apex Legends',c:'#c2410c',p:['ps5','ps4','xbox','switch','pc']},
 {id:'valorant',n:'Valorant',c:'#ff4655',p:['ps5','xbox','pc']},
 {id:'lol',n:'League of Legends',c:'#0a7ea4',p:['pc']},
 {id:'cs2',n:'Counter-Strike 2',c:'#e6a019',p:['pc']},
 {id:'brawl',n:'Brawl Stars',c:'#f5b800',p:['mobile']},
 {id:'clash',n:'Clash Royale',c:'#2f6fdb',p:['mobile']},
 {id:'cod-m',n:'COD Mobile',c:'#374151',p:['mobile']},
 {id:'roblox',n:'Roblox',c:'#e11d48',p:['ps5','ps4','xbox','pc','mobile']},
 {id:'smash',n:'Smash Bros',c:'#b91c1c',p:['switch']},
 {id:'mk',n:'Mario Kart',c:'#dc2626',p:['switch']},
 {id:'overwatch',n:'Overwatch 2',c:'#f97316',p:['ps5','ps4','xbox','switch','pc']},
 {id:'r6',n:'Rainbow Six Siege',c:'#475569',p:['ps5','ps4','xbox','pc']},
 {id:'tekken',n:'Tekken 8',c:'#7c2d12',p:['ps5','xbox','pc']},
 {id:'sf6',n:'Street Fighter 6',c:'#9333ea',p:['ps5','ps4','xbox','pc']},
 {id:'nba',n:'NBA 2K',c:'#1d4ed8',p:['ps5','ps4','xbox','switch','pc']},
 {id:'destiny',n:'Destiny 2',c:'#334155',p:['ps5','ps4','xbox','pc']},
 {id:'genshin',n:'Genshin Impact',c:'#0ea5e9',p:['ps5','ps4','pc','mobile']}];
const STYLES=[{id:'chill',n:'Chill'},{id:'compet',n:'Compétitif'},{id:'ranked',n:'Classé / Ranked'},{id:'fun',n:'Pour rigoler'},{id:'tryhard',n:'Tryhard'}];
const LANGS=['Français','English','Español','Deutsch','Italiano','Português','العربية'];
const DISPOS=[{id:'matin',n:'Matin'},{id:'aprem',n:'Après-midi'},{id:'soir',n:'Soir'},{id:'nuit',n:'Nuit'},{id:'we',n:'Week-end'}];

// Générateur pseudo-aléatoire stable (mêmes joueurs à chaque ouverture)
function rng(seed){let s=seed;return()=>{s=(s*1664525+1013904223)%4294967296;return s/4294967296}}
const R=rng(42),pick=a=>a[Math.floor(R()*a.length)],some=(a,min,max)=>{const n=min+Math.floor(R()*(max-min+1));return [...a].sort(()=>R()-.5).slice(0,n)};

const PSEUDOS=['NoxRider','Kaïra','ZeroTilt','LunaSnipe','Mehdi_GG','Tiboo','Saphyr','KrakenFR','Yasmine.exe','Darkos','PixelPaco','Ninja_Lou','Brakmar','Shoko','Fenrir92','Lilou_Rush','Kenzo','VexIA','Inès_TTV','Rafal','Moumoute','Sk8erBoy','Naïa','TitanBZH','Jojo_Lapin','OxyZ','Nayel','Cassos_Pro','MiraFlow','ElGato13','Zélie','Rexou','Hyuga','Bastos','Kalista','Momo974','Synaps','Wawa','Orka','Lyna_Pad'];
const BIOS=['Je cherche une team sérieuse pour monter en ranked le soir.','Joueur chill, micro OK, je rigole beaucoup 😂','Toujours partant pour une partie, même à 2h du mat.','Main support, je cherche un duo régulier.','On fait des tournois entre potes le week-end, rejoins-nous !','Je débute, soyez cools 🙏','Ancien top 500, je coache si tu veux.','Je stream un peu, viens jouer avec moi.','Que du fun, pas de prise de tête.','Cherche des joueurs FR pour du squad.'];
const COLORS=['#ffb13b','#ff7a45','#e8412c','#f9d65c','#7ee0a8','#7ab8ff','#c79bff','#ff9fc8'];
const VILLES=['Paris','Lyon','Marseille','Lille','Bordeaux','Nantes','Toulouse','Bruxelles','Genève','Montréal','Nice','Rennes','Strasbourg','La Réunion'];

const PLAYERS=PSEUDOS.map((n,i)=>{
 const plats=some(PLATFORMS.map(p=>p.id),1,3);
 let games=GAMES.filter(g=>g.p.some(p=>plats.includes(p))).map(g=>g.id);
 games=some(games,2,5);
 return {id:'p'+i,name:n,color:pick(COLORS),plats,games,styles:some(STYLES.map(s=>s.id),1,2),langs:R()<.8?['Français']:['Français',pick(LANGS)],
  dispos:some(DISPOS.map(d=>d.id),1,3),bio:pick(BIOS),ville:pick(VILLES),age:16+Math.floor(R()*20),level:1+Math.floor(R()*80),
  online:R()<.45,mic:R()<.8,rep:Math.round((3.6+R()*1.4)*10)/10};
});

const COMMUS=GAMES.slice(0,16).map((g,i)=>({id:'c-'+g.id,game:g.id,name:g.n+' FR',desc:'La communauté francophone '+g.n+' : trouve des coéquipiers, partage tes clips, organise des parties.',members:300+Math.floor(R()*12000),color:g.c}))
 .concat([
 {id:'c-retro',game:null,name:'Rétro Gaming',desc:'Les vieilles consoles, les classiques, la nostalgie.',members:2140,color:'#a16207'},
 {id:'c-debut',game:null,name:'Débutants bienvenus',desc:'Ici on apprend ensemble, zéro jugement.',members:5310,color:'#15803d'},
 {id:'c-tournois',game:null,name:'Tournois entre potes',desc:'Organise et rejoins des petits tournois amicaux (sans argent).',members:3870,color:'#b45309'},
 {id:'c-setup',game:null,name:'Mon setup',desc:'Montre ton setup, tes manettes, ton bureau gaming.',members:4520,color:'#4338ca'}]);

const POST_TXT=['Quelqu\'un pour une partie ce soir vers 21h ? 🎮','Je viens de faire mon meilleur score, je suis refait 🔥','Cherche 2 joueurs pour compléter la squad, micro obligatoire.','Vous jouez avec quels réglages de sensibilité ?','Petit tournoi samedi, inscriptions ouvertes, venez !','Clip de la semaine, vous en pensez quoi ?','Le dernier patch a tout cassé non ?','Merci à ceux d\'hier, trop bonne session 🙌'];
function seedPosts(cid){const r=rng([...cid].reduce((a,c)=>a+c.charCodeAt(0),0));const out=[];const n=4+Math.floor(r()*4);
 for(let i=0;i<n;i++){const p=PLAYERS[Math.floor(r()*PLAYERS.length)];out.push({id:cid+'-s'+i,by:p.id,txt:POST_TXT[Math.floor(r()*POST_TXT.length)],t:Date.now()-Math.floor(r()*72)*3600e3-i*60e3,likes:Math.floor(r()*80),liked:false,comments:Math.floor(r()*20)})}
 return out.sort((a,b)=>b.t-a.t)}

const REPLIES={
 hello:['Salut ! 👋 Ça dit quoi ?','Yo ! Bien ou quoi ?','Hey, merci pour le message 😄'],
 play:['Grave, je suis chaud ! Tu me rajoutes ? Mon pseudo c\'est le même ici.','Ok go, dans 10 min je suis co.','Ce soir vers 21h ça te va ?','Carrément, on lance une partie 🎮'],
 photo:['Trop stylé 🔥','Haha énorme 😂','Joli setup !'],
 def:['Ah ouais je vois 😄','Ça marche !','Mdr t\'es un bon','Tu joues souvent ?','Ok, on se capte en jeu alors 👊','Pas mal ! Tu es de quelle région ?','Tu veux qu\'on s\'appelle pour jouer ?']};
