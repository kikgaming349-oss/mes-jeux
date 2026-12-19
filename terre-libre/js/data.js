// ===== Terre Libre — toutes les ressources, objets, recettes et constructions =====
'use strict';

// id: [nom, emoji, catégorie]
const ITEMS = {
  // --- ressources végétales ---
  branche: ['Branche', '🥢', 'Végétal'], bois: ['Bois', '🪵', 'Végétal'], bouleau: ['Bois de bouleau', '🪵', 'Végétal'],
  pin: ['Bois de pin', '🪵', 'Végétal'], resine: ['Résine', '🟠', 'Végétal'], ecorce: ['Écorce', '🟫', 'Végétal'],
  fibre: ['Fibre', '🌾', 'Végétal'], feuilles: ['Feuilles', '🍃', 'Végétal'], lin: ['Lin', '🌱', 'Végétal'],
  coton: ['Coton', '☁️', 'Végétal'], baies: ['Baies', '🫐', 'Nourriture'], pomme: ['Pomme', '🍎', 'Nourriture'],
  champignon: ['Champignon', '🍄', 'Nourriture'], herbe: ['Herbe médicinale', '🌿', 'Végétal'], miel: ['Miel', '🍯', 'Nourriture'],
  graines: ['Graines', '🌰', 'Végétal'], carotte: ['Carotte sauvage', '🥕', 'Nourriture'], patate: ['Pomme de terre', '🥔', 'Nourriture'],
  roseau: ['Roseau', '🎋', 'Végétal'], cactus: ['Chair de cactus', '🌵', 'Nourriture'],
  // --- minéraux ---
  caillou: ['Caillou', '🪨', 'Minéral'], pierre: ['Pierre', '🪨', 'Minéral'], silex: ['Silex', '🔷', 'Minéral'],
  argile: ['Argile', '🟤', 'Minéral'], sable: ['Sable', '🏖️', 'Minéral'], charbon: ['Charbon', '⚫', 'Minéral'],
  cuivre: ['Minerai de cuivre', '🟧', 'Minéral'], etain: ['Minerai d\'étain', '⬜', 'Minéral'], fer: ['Minerai de fer', '🟥', 'Minéral'],
  or: ['Pépite d\'or', '🟨', 'Minéral'], quartz: ['Quartz', '💎', 'Minéral'], soufre: ['Soufre', '🟡', 'Minéral'],
  sel: ['Sel', '🧂', 'Minéral'], obsidienne: ['Obsidienne', '🖤', 'Minéral'], glace: ['Glace', '🧊', 'Minéral'],
  // --- animal ---
  viande: ['Viande crue', '🥩', 'Nourriture'], cuir: ['Peau', '🟫', 'Animal'], fourrure: ['Fourrure', '🦊', 'Animal'],
  os: ['Os', '🦴', 'Animal'], plume: ['Plume', '🪶', 'Animal'], graisse: ['Graisse', '🧈', 'Animal'],
  laine: ['Laine', '🧶', 'Animal'], poisson: ['Poisson cru', '🐟', 'Nourriture'], oeuf: ['Œuf', '🥚', 'Nourriture'],
  // --- matériaux transformés ---
  planche: ['Planche', '🟫', 'Matériau'], corde: ['Corde', '🪢', 'Matériau'], fil: ['Fil', '🧵', 'Matériau'],
  tissu: ['Tissu de lin', '🏳️', 'Matériau'], toile: ['Toile de coton', '🏳️', 'Matériau'], cuirTanne: ['Cuir tanné', '👜', 'Matériau'],
  colle: ['Colle', '🍯', 'Matériau'], lingotCuivre: ['Lingot de cuivre', '🟧', 'Matériau'], lingotEtain: ['Lingot d\'étain', '⬜', 'Matériau'],
  bronze: ['Lingot de bronze', '🟫', 'Matériau'], lingotFer: ['Lingot de fer', '⬛', 'Matériau'], acier: ['Lingot d\'acier', '🔩', 'Matériau'],
  lingotOr: ['Lingot d\'or', '🥇', 'Matériau'], verre: ['Verre', '🔲', 'Matériau'], brique: ['Brique', '🧱', 'Matériau'],
  mortier: ['Mortier', '🪣', 'Matériau'], clous: ['Clous', '📌', 'Matériau'], pierreTaillee: ['Pierre taillée', '⬜', 'Matériau'],
  tuile: ['Tuile', '🟥', 'Matériau'], chaux: ['Chaux', '🤍', 'Matériau'], teinture: ['Teinture', '🎨', 'Matériau'],
  // --- nourriture préparée ---
  viandeGrillee: ['Steak grillé', '🍖', 'Nourriture'], poissonGrille: ['Poisson grillé', '🍣', 'Nourriture'],
  patateCuite: ['Patate au feu', '🥔', 'Nourriture'], brochette: ['Brochette forestière', '🍢', 'Nourriture'],
  ragout: ['Ragoût du trappeur', '🍲', 'Nourriture'], soupe: ['Soupe de légumes', '🥣', 'Nourriture'],
  tarte: ['Tarte aux baies', '🥧', 'Nourriture'], omelette: ['Omelette aux champignons', '🍳', 'Nourriture'],
  pommeCaramel: ['Pomme au miel', '🍏', 'Nourriture'], eauPure: ['Eau bouillie', '🫙', 'Nourriture'],
  // --- soins ---
  bandage: ['Bandage', '🩹', 'Soin'], onguent: ['Onguent', '🧴', 'Soin'], potion: ['Potion de soin', '🧪', 'Soin'],
  tisane: ['Tisane chaude', '🍵', 'Soin'],
  // --- munitions ---
  fleche: ['Flèche en silex', '➶', 'Munition'], flecheFer: ['Flèche en fer', '➶', 'Munition']
};

// Effets des consommables : faim, soif, vie, chaleur (secondes de chaleur)
const FOOD = {
  baies: { f: 6, w: 3 }, pomme: { f: 9, w: 5 }, champignon: { f: 5 }, miel: { f: 10, h: 4 }, carotte: { f: 8, w: 2 }, patate: { f: 5 },
  cactus: { f: 4, w: 14 }, viande: { f: 8, h: -8 }, poisson: { f: 7, h: -6 }, oeuf: { f: 5, h: -3 },
  viandeGrillee: { f: 32, h: 6 }, poissonGrille: { f: 26, h: 6 }, patateCuite: { f: 18, h: 2 }, brochette: { f: 40, h: 10 },
  ragout: { f: 60, w: 20, h: 20, c: 180 }, soupe: { f: 45, w: 30, h: 10, c: 120 }, tarte: { f: 50, h: 12 },
  omelette: { f: 38, h: 8 }, pommeCaramel: { f: 22, h: 6 }, eauPure: { w: 60 },
  bandage: { h: 30 }, onguent: { h: 55 }, potion: { h: 100 }, tisane: { h: 10, w: 15, c: 300 }
};

// Outils : type, niveau. Le meilleur outil possédé est utilisé automatiquement.
const TOOLS = {
  hacheSilex: ['hache', 1], hacheBronze: ['hache', 2], hacheFer: ['hache', 3], hacheAcier: ['hache', 4],
  piocheSilex: ['pioche', 1], piocheBronze: ['pioche', 2], piocheFer: ['pioche', 3], piocheAcier: ['pioche', 4],
  couteauSilex: ['couteau', 1], couteauFer: ['couteau', 3], pelle: ['pelle', 1], faucille: ['faucille', 1], canne: ['canne', 1], flambeau: ['flambeau', 1]
};
const TOOLNAME = {
  hacheSilex: 'Hache en silex', hacheBronze: 'Hache en bronze', hacheFer: 'Hache en fer', hacheAcier: 'Hache en acier',
  piocheSilex: 'Pioche en silex', piocheBronze: 'Pioche en bronze', piocheFer: 'Pioche en fer', piocheAcier: 'Pioche en acier',
  couteauSilex: 'Couteau en silex', couteauFer: 'Couteau en fer', pelle: 'Pelle', faucille: 'Faucille', canne: 'Canne à pêche', flambeau: 'Flambeau'
};
// Armes : dégâts, allonge, cadence (s), distance (arc)
const WEAPONS = {
  poings: { n: 'Poings', d: 4, r: 1.6, cd: .45 },
  gourdin: { n: 'Gourdin', d: 9, r: 2.0, cd: .6 }, lanceSilex: { n: 'Lance en silex', d: 14, r: 2.8, cd: .7 },
  arc: { n: 'Arc', d: 18, r: 40, cd: .9, ammo: 1 }, epeeBronze: { n: 'Épée en bronze', d: 22, r: 2.3, cd: .55 },
  hacheGuerre: { n: 'Hache de guerre', d: 30, r: 2.3, cd: .8 }, epeeFer: { n: 'Épée en fer', d: 32, r: 2.4, cd: .5 },
  arbalete: { n: 'Arbalète', d: 45, r: 55, cd: 1.3, ammo: 1 }, epeeAcier: { n: 'Épée en acier', d: 46, r: 2.5, cd: .45 },
  masseAcier: { n: 'Masse d\'acier', d: 60, r: 2.2, cd: .95 }, epeeOr: { n: 'Lame dorée', d: 55, r: 2.6, cd: .42 }
};
// Tenues : emplacement, armure, chaleur, couleur, style
const WEAR = {
  chapeauPaille: { n: 'Chapeau de paille', s: 'tete', a: 1, c: 1, col: 0xd8be72, st: 'chapeau' },
  capucheCuir: { n: 'Capuche de cuir', s: 'tete', a: 3, c: 3, col: 0x6b4a30, st: 'capuche' },
  bonnetFourrure: { n: 'Toque de fourrure', s: 'tete', a: 2, c: 8, col: 0x8a6e52, st: 'toque' },
  casqueBronze: { n: 'Casque en bronze', s: 'tete', a: 7, c: 1, col: 0xb07a3c, st: 'casque', metal: 1 },
  casqueFer: { n: 'Casque en fer', s: 'tete', a: 11, c: 1, col: 0x8d9095, st: 'casque', metal: 1 },
  casqueAcier: { n: 'Heaume d\'acier', s: 'tete', a: 16, c: 1, col: 0xc4c9d0, st: 'heaume', metal: 1 },
  couronne: { n: 'Couronne d\'or', s: 'tete', a: 4, c: 0, col: 0xe9b93a, st: 'couronne', metal: 1 },
  tuniqueLin: { n: 'Tunique de lin', s: 'torse', a: 1, c: 3, col: 0xd9cfb4 },
  chemiseCoton: { n: 'Chemise de coton teinte', s: 'torse', a: 1, c: 3, col: 0x3d6f9e },
  vesteCuir: { n: 'Veste de cuir', s: 'torse', a: 6, c: 6, col: 0x6e4a2c },
  manteauFourrure: { n: 'Manteau de fourrure', s: 'torse', a: 5, c: 16, col: 0x8a6e52, st: 'col' },
  plastronBronze: { n: 'Plastron en bronze', s: 'torse', a: 14, c: 2, col: 0xb07a3c, metal: 1 },
  plastronFer: { n: 'Plastron en fer', s: 'torse', a: 22, c: 2, col: 0x8d9095, metal: 1 },
  plastronAcier: { n: 'Cuirasse d\'acier', s: 'torse', a: 32, c: 2, col: 0xc4c9d0, metal: 1 },
  pantalonLin: { n: 'Pantalon de lin', s: 'jambes', a: 1, c: 2, col: 0xc9bc9c },
  pantalonCuir: { n: 'Pantalon de cuir', s: 'jambes', a: 4, c: 4, col: 0x5a3c24 },
  pantalonFourrure: { n: 'Pantalon fourré', s: 'jambes', a: 3, c: 10, col: 0x7a6048 },
  jambieresFer: { n: 'Jambières en fer', s: 'jambes', a: 14, c: 1, col: 0x8d9095, metal: 1 },
  jambieresAcier: { n: 'Jambières d\'acier', s: 'jambes', a: 20, c: 1, col: 0xc4c9d0, metal: 1 },
  sandales: { n: 'Sandales', s: 'pieds', a: 1, c: 1, col: 0x9a7650 },
  bottesCuir: { n: 'Bottes de cuir', s: 'pieds', a: 3, c: 3, col: 0x4a3020 },
  bottesFourrure: { n: 'Bottes fourrées', s: 'pieds', a: 3, c: 8, col: 0x7a6048 },
  bottesFer: { n: 'Solerets en fer', s: 'pieds', a: 8, c: 1, col: 0x8d9095, metal: 1 },
  sacFibre: { n: 'Sac en fibre', s: 'dos', a: 0, c: 0, col: 0xa89060, st: 'sac', bonus: 'Récolte +25 %' },
  sacCuir: { n: 'Sac de voyageur', s: 'dos', a: 1, c: 1, col: 0x6e4a2c, st: 'sac', bonus: 'Récolte +50 %' },
  capeLaine: { n: 'Cape de laine', s: 'dos', a: 1, c: 10, col: 0x7a2a2a, st: 'cape' },
  capeRoyale: { n: 'Cape royale', s: 'dos', a: 4, c: 14, col: 0x2a3a7a, st: 'cape' }
};
const SLOTS = { tete: 'Tête', torse: 'Torse', jambes: 'Jambes', pieds: 'Pieds', dos: 'Dos' };

// Établis / ateliers (se construisent puis se posent)
const STATIONS = {
  feu: 'Feu de camp', etabli: 'Établi', four: 'Four en pierre', enclume: 'Enclume', metier: 'Métier à tisser',
  tannerie: 'Séchoir de tanneur', chaudron: 'Chaudron', fourneau: 'Haut fourneau'
};

// Recettes : out (id), q (quantité), c (coût), st (atelier requis), k (genre : item/tool/weapon/wear/build)
// cat : onglet d'affichage
const RECIPES = [];
function R(cat, out, q, c, st, k) { RECIPES.push({ cat, out, q, c, st: st || null, k: k || 'item' }) }

// ---- Bases (sans atelier) ----
R('Bases', 'corde', 1, { fibre: 3 });
R('Bases', 'planche', 2, { bois: 1 }, 'etabli');
R('Bases', 'planche', 2, { pin: 1 }, 'etabli');
R('Bases', 'planche', 2, { bouleau: 1 }, 'etabli');
R('Bases', 'colle', 1, { resine: 2 }, 'feu');
R('Bases', 'fil', 2, { lin: 2 }, 'metier');
R('Bases', 'fil', 2, { coton: 2 }, 'metier');
R('Bases', 'tissu', 1, { fil: 3 }, 'metier');
R('Bases', 'toile', 1, { fil: 2, coton: 1 }, 'metier');
R('Bases', 'cuirTanne', 1, { cuir: 2, ecorce: 1, sel: 1 }, 'tannerie');
R('Bases', 'cuirTanne', 1, { cuir: 2, ecorce: 2 }, 'tannerie');
R('Bases', 'pierreTaillee', 1, { pierre: 2 }, 'etabli');
R('Bases', 'teinture', 1, { baies: 3, fleurs: 0 }, 'chaudron');
R('Bases', 'eauPure', 1, { glace: 1 }, 'feu');
// ---- Fonderie ----
R('Fonderie', 'charbon', 2, { bois: 3 }, 'four');
R('Fonderie', 'charbon', 2, { pin: 3 }, 'four');
R('Fonderie', 'lingotCuivre', 1, { cuivre: 2, charbon: 1 }, 'four');
R('Fonderie', 'lingotEtain', 1, { etain: 2, charbon: 1 }, 'four');
R('Fonderie', 'bronze', 2, { lingotCuivre: 2, lingotEtain: 1 }, 'four');
R('Fonderie', 'lingotFer', 1, { fer: 2, charbon: 2 }, 'four');
R('Fonderie', 'acier', 1, { lingotFer: 2, charbon: 3 }, 'fourneau');
R('Fonderie', 'lingotOr', 1, { or: 3, charbon: 1 }, 'four');
R('Fonderie', 'verre', 2, { sable: 3, charbon: 1 }, 'four');
R('Fonderie', 'brique', 3, { argile: 2 }, 'four');
R('Fonderie', 'tuile', 3, { argile: 2, sable: 1 }, 'four');
R('Fonderie', 'chaux', 2, { pierre: 2, charbon: 1 }, 'four');
R('Fonderie', 'mortier', 2, { chaux: 1, sable: 2 }, 'etabli');
R('Fonderie', 'clous', 6, { lingotFer: 1 }, 'enclume');
// ---- Outils ----
R('Outils', 'hacheSilex', 1, { branche: 2, silex: 2, fibre: 3 }, null, 'tool');
R('Outils', 'piocheSilex', 1, { branche: 2, silex: 3, fibre: 3 }, null, 'tool');
R('Outils', 'couteauSilex', 1, { branche: 1, silex: 2, fibre: 1 }, null, 'tool');
R('Outils', 'flambeau', 1, { branche: 2, resine: 1, fibre: 2 }, null, 'tool');
R('Outils', 'pelle', 1, { bois: 3, corde: 1 }, 'etabli', 'tool');
R('Outils', 'faucille', 1, { branche: 2, silex: 2, corde: 1 }, 'etabli', 'tool');
R('Outils', 'canne', 1, { branche: 3, fil: 2, os: 1 }, 'etabli', 'tool');
R('Outils', 'hacheBronze', 1, { planche: 2, bronze: 3, corde: 1 }, 'enclume', 'tool');
R('Outils', 'piocheBronze', 1, { planche: 2, bronze: 4, corde: 1 }, 'enclume', 'tool');
R('Outils', 'hacheFer', 1, { planche: 2, lingotFer: 3, cuirTanne: 1 }, 'enclume', 'tool');
R('Outils', 'piocheFer', 1, { planche: 2, lingotFer: 4, cuirTanne: 1 }, 'enclume', 'tool');
R('Outils', 'couteauFer', 1, { planche: 1, lingotFer: 2 }, 'enclume', 'tool');
R('Outils', 'hacheAcier', 1, { planche: 2, acier: 3, cuirTanne: 1 }, 'enclume', 'tool');
R('Outils', 'piocheAcier', 1, { planche: 2, acier: 4, cuirTanne: 1 }, 'enclume', 'tool');
// ---- Armes ----
R('Armes', 'gourdin', 1, { bois: 3, fibre: 2 }, null, 'weapon');
R('Armes', 'lanceSilex', 1, { branche: 3, silex: 2, corde: 1 }, null, 'weapon');
R('Armes', 'arc', 1, { bois: 3, corde: 3 }, 'etabli', 'weapon');
R('Armes', 'fleche', 6, { branche: 2, silex: 1, plume: 2 }, 'etabli');
R('Armes', 'flecheFer', 6, { branche: 2, lingotFer: 1, plume: 2 }, 'enclume');
R('Armes', 'epeeBronze', 1, { bronze: 4, cuir: 1 }, 'enclume', 'weapon');
R('Armes', 'hacheGuerre', 1, { lingotFer: 5, planche: 2, cuirTanne: 1 }, 'enclume', 'weapon');
R('Armes', 'epeeFer', 1, { lingotFer: 5, cuirTanne: 1 }, 'enclume', 'weapon');
R('Armes', 'arbalete', 1, { planche: 4, acier: 2, corde: 3, colle: 1 }, 'enclume', 'weapon');
R('Armes', 'epeeAcier', 1, { acier: 5, cuirTanne: 2 }, 'enclume', 'weapon');
R('Armes', 'masseAcier', 1, { acier: 7, planche: 2 }, 'enclume', 'weapon');
R('Armes', 'epeeOr', 1, { lingotOr: 4, acier: 2, quartz: 2 }, 'enclume', 'weapon');
// ---- Tenues ----
R('Tenues', 'chapeauPaille', 1, { fibre: 8 }, null, 'wear');
R('Tenues', 'sandales', 1, { fibre: 4, cuir: 1 }, null, 'wear');
R('Tenues', 'sacFibre', 1, { fibre: 10, corde: 2 }, null, 'wear');
R('Tenues', 'tuniqueLin', 1, { tissu: 4, fil: 2 }, 'metier', 'wear');
R('Tenues', 'pantalonLin', 1, { tissu: 3, fil: 2 }, 'metier', 'wear');
R('Tenues', 'chemiseCoton', 1, { toile: 4, teinture: 1 }, 'metier', 'wear');
R('Tenues', 'capeLaine', 1, { laine: 8, fil: 2 }, 'metier', 'wear');
R('Tenues', 'capucheCuir', 1, { cuirTanne: 2, fil: 1 }, 'tannerie', 'wear');
R('Tenues', 'vesteCuir', 1, { cuirTanne: 5, fil: 2 }, 'tannerie', 'wear');
R('Tenues', 'pantalonCuir', 1, { cuirTanne: 4, fil: 2 }, 'tannerie', 'wear');
R('Tenues', 'bottesCuir', 1, { cuirTanne: 2, fil: 1 }, 'tannerie', 'wear');
R('Tenues', 'sacCuir', 1, { cuirTanne: 4, corde: 2 }, 'tannerie', 'wear');
R('Tenues', 'bonnetFourrure', 1, { fourrure: 3, fil: 1 }, 'tannerie', 'wear');
R('Tenues', 'manteauFourrure', 1, { fourrure: 8, cuirTanne: 2, fil: 2 }, 'tannerie', 'wear');
R('Tenues', 'pantalonFourrure', 1, { fourrure: 5, fil: 2 }, 'tannerie', 'wear');
R('Tenues', 'bottesFourrure', 1, { fourrure: 3, cuirTanne: 1 }, 'tannerie', 'wear');
R('Tenues', 'casqueBronze', 1, { bronze: 4, cuir: 1 }, 'enclume', 'wear');
R('Tenues', 'plastronBronze', 1, { bronze: 8, cuirTanne: 2 }, 'enclume', 'wear');
R('Tenues', 'casqueFer', 1, { lingotFer: 4, cuirTanne: 1 }, 'enclume', 'wear');
R('Tenues', 'plastronFer', 1, { lingotFer: 8, cuirTanne: 2 }, 'enclume', 'wear');
R('Tenues', 'jambieresFer', 1, { lingotFer: 6, cuirTanne: 1 }, 'enclume', 'wear');
R('Tenues', 'bottesFer', 1, { lingotFer: 3, cuirTanne: 1 }, 'enclume', 'wear');
R('Tenues', 'casqueAcier', 1, { acier: 5, tissu: 1 }, 'enclume', 'wear');
R('Tenues', 'plastronAcier', 1, { acier: 10, cuirTanne: 2 }, 'enclume', 'wear');
R('Tenues', 'jambieresAcier', 1, { acier: 7, cuirTanne: 1 }, 'enclume', 'wear');
R('Tenues', 'couronne', 1, { lingotOr: 5, quartz: 3 }, 'enclume', 'wear');
R('Tenues', 'capeRoyale', 1, { toile: 6, teinture: 3, lingotOr: 1, fourrure: 2 }, 'metier', 'wear');
// ---- Cuisine ----
R('Cuisine', 'viandeGrillee', 1, { viande: 1 }, 'feu');
R('Cuisine', 'poissonGrille', 1, { poisson: 1 }, 'feu');
R('Cuisine', 'patateCuite', 1, { patate: 1 }, 'feu');
R('Cuisine', 'brochette', 1, { viande: 1, champignon: 1, branche: 1 }, 'feu');
R('Cuisine', 'pommeCaramel', 1, { pomme: 1, miel: 1 }, 'feu');
R('Cuisine', 'omelette', 1, { oeuf: 2, champignon: 1 }, 'feu');
R('Cuisine', 'ragout', 1, { viande: 2, patate: 1, carotte: 1, sel: 1 }, 'chaudron');
R('Cuisine', 'soupe', 1, { carotte: 2, patate: 2, champignon: 1 }, 'chaudron');
R('Cuisine', 'tarte', 1, { baies: 5, miel: 1, oeuf: 1 }, 'four');
// ---- Soins ----
R('Soins', 'bandage', 1, { fibre: 4, herbe: 1 });
R('Soins', 'onguent', 1, { herbe: 3, graisse: 1 }, 'chaudron');
R('Soins', 'tisane', 1, { herbe: 2, miel: 1 }, 'feu');
R('Soins', 'potion', 1, { herbe: 4, quartz: 1, miel: 1, verre: 1 }, 'chaudron');
// la teinture : on retire la fausse clé
RECIPES.forEach(r => { delete r.c.fleurs });

// ---- Constructions : pièces de maison (grille de 3 m) et objets posables ----
// t : type de pose (fond, sol, mur, toit, esc, objet), mat : rendu
const BUILD = {
  // Ateliers
  feu: { n: 'Feu de camp', c: { branche: 4, caillou: 5 }, t: 'objet', cat: 'Ateliers', d: 'Cuisine, chaleur et lumière' },
  etabli: { n: 'Établi', c: { bois: 8, caillou: 4, fibre: 4 }, t: 'objet', cat: 'Ateliers', d: 'Planches, outils, armes' },
  four: { n: 'Four en pierre', c: { pierre: 14, argile: 6 }, t: 'objet', cat: 'Ateliers', d: 'Fonte des métaux, verre, briques' },
  tannerie: { n: 'Séchoir de tanneur', c: { bois: 6, corde: 4, cuir: 2 }, t: 'objet', cat: 'Ateliers', d: 'Cuir tanné, tenues en cuir et fourrure' },
  metier: { n: 'Métier à tisser', c: { planche: 8, corde: 4, fibre: 6 }, t: 'objet', cat: 'Ateliers', d: 'Fil, tissu, vêtements' },
  chaudron: { n: 'Chaudron', c: { lingotCuivre: 4, pierre: 6 }, t: 'objet', cat: 'Ateliers', d: 'Ragoûts, soupes, potions' },
  enclume: { n: 'Enclume', c: { bronze: 6, pierre: 8, planche: 2 }, t: 'objet', cat: 'Ateliers', d: 'Armes, armures et outils en métal' },
  fourneau: { n: 'Haut fourneau', c: { brique: 20, lingotFer: 4, mortier: 4 }, t: 'objet', cat: 'Ateliers', d: 'Acier' },
  // Bois
  fondBois: { n: 'Fondation en bois', c: { bois: 6 }, t: 'fond', m: 'bois', cat: 'Maison en bois' },
  solBois: { n: 'Plancher', c: { planche: 4 }, t: 'sol', m: 'bois', cat: 'Maison en bois' },
  murBois: { n: 'Mur en rondins', c: { bois: 5 }, t: 'mur', m: 'rondin', cat: 'Maison en bois' },
  porteBois: { n: 'Mur avec porte', c: { bois: 4, planche: 2 }, t: 'mur', m: 'rondin', v: 'porte', cat: 'Maison en bois' },
  fenetreBois: { n: 'Mur avec fenêtre', c: { bois: 4, planche: 1 }, t: 'mur', m: 'rondin', v: 'fenetre', cat: 'Maison en bois' },
  murPlanche: { n: 'Mur en planches', c: { planche: 6, clous: 2 }, t: 'mur', m: 'planche', cat: 'Maison en bois' },
  toitChaume: { n: 'Toit de chaume', c: { bois: 2, fibre: 10 }, t: 'toit', m: 'chaume', cat: 'Maison en bois' },
  toitBois: { n: 'Toit en bardeaux', c: { planche: 5, clous: 2 }, t: 'toit', m: 'bardeau', cat: 'Maison en bois' },
  escBois: { n: 'Escalier', c: { planche: 6 }, t: 'esc', m: 'bois', cat: 'Maison en bois' },
  // Pierre & brique
  fondPierre: { n: 'Fondation en pierre', c: { pierre: 10 }, t: 'fond', m: 'pierre', cat: 'Maison en pierre' },
  solPierre: { n: 'Dallage', c: { pierreTaillee: 4 }, t: 'sol', m: 'dalle', cat: 'Maison en pierre' },
  murPierre: { n: 'Mur en pierre', c: { pierreTaillee: 5, mortier: 1 }, t: 'mur', m: 'pierre', cat: 'Maison en pierre' },
  portePierre: { n: 'Arche en pierre', c: { pierreTaillee: 4, mortier: 1, planche: 2 }, t: 'mur', m: 'pierre', v: 'porte', cat: 'Maison en pierre' },
  fenetrePierre: { n: 'Mur en pierre vitré', c: { pierreTaillee: 4, mortier: 1, verre: 2 }, t: 'mur', m: 'pierre', v: 'vitre', cat: 'Maison en pierre' },
  murBrique: { n: 'Mur en briques', c: { brique: 10, mortier: 2 }, t: 'mur', m: 'brique', cat: 'Maison en pierre' },
  fenetreBrique: { n: 'Mur en briques vitré', c: { brique: 8, mortier: 2, verre: 2 }, t: 'mur', m: 'brique', v: 'vitre', cat: 'Maison en pierre' },
  toitTuile: { n: 'Toit en tuiles', c: { tuile: 8, planche: 2 }, t: 'toit', m: 'tuile', cat: 'Maison en pierre' },
  escPierre: { n: 'Escalier en pierre', c: { pierreTaillee: 6 }, t: 'esc', m: 'dalle', cat: 'Maison en pierre' },
  // Mobilier
  litPaille: { n: 'Lit de paille', c: { fibre: 12, feuilles: 6 }, t: 'objet', cat: 'Mobilier', d: 'Point de réveil, fait passer la nuit' },
  lit: { n: 'Lit douillet', c: { planche: 6, tissu: 3, laine: 4 }, t: 'objet', cat: 'Mobilier', d: 'Point de réveil, dormir soigne' },
  coffre: { n: 'Coffre', c: { planche: 6, clous: 2 }, t: 'objet', cat: 'Mobilier', d: 'Stockage décoratif' },
  table: { n: 'Table', c: { planche: 5 }, t: 'objet', cat: 'Mobilier' },
  chaise: { n: 'Chaise', c: { planche: 3 }, t: 'objet', cat: 'Mobilier' },
  torche: { n: 'Torche sur pied', c: { branche: 2, resine: 1, fibre: 1 }, t: 'objet', cat: 'Mobilier', d: 'Lumière et chaleur' },
  lanterne: { n: 'Lanterne', c: { verre: 2, lingotFer: 1, graisse: 1 }, t: 'objet', cat: 'Mobilier', d: 'Belle lumière chaude' },
  tapis: { n: 'Tapis', c: { tissu: 3, teinture: 1 }, t: 'objet', cat: 'Mobilier' },
  cheminee: { n: 'Cheminée', c: { pierreTaillee: 10, mortier: 2 }, t: 'objet', cat: 'Mobilier', d: 'Grande chaleur, cuisine' },
  etagere: { n: 'Étagère', c: { planche: 4, clous: 1 }, t: 'objet', cat: 'Mobilier' },
  potager: { n: 'Potager', c: { planche: 4, graines: 3 }, t: 'objet', cat: 'Mobilier', d: 'Fait pousser carottes, patates et baies' },
  cloture: { n: 'Clôture', c: { branche: 4, corde: 1 }, t: 'objet', cat: 'Mobilier' },
  ruche: { n: 'Ruche', c: { planche: 4, miel: 1 }, t: 'objet', cat: 'Mobilier', d: 'Produit du miel avec le temps' },
  statue: { n: 'Statue en or', c: { lingotOr: 6, pierreTaillee: 6 }, t: 'objet', cat: 'Mobilier', d: 'Pour la gloire' }
};
// Les ateliers comptent comme « pièces » ; pour les recettes on vérifie qu'un atelier de ce type est proche.

// ---- Journal : objectifs progressifs ----
const QUESTS = [
  { t: 'Ramasse des branches et des cailloux', d: 'Ils sont au sol partout. Bouton Ramasser.', ok: P => P.got.branche >= 4 && P.got.caillou >= 4 },
  { t: 'Arrache de la fibre', d: 'Les hautes herbes donnent de la fibre.', ok: P => P.got.fibre >= 6 },
  { t: 'Trouve du silex', d: 'Frappe les rochers à mains nues : parfois du silex.', ok: P => P.got.silex >= 3 },
  { t: 'Fabrique une hache en silex', d: 'Sac → Fabriquer → Outils.', ok: P => P.tools.hacheSilex },
  { t: 'Abats un arbre', d: 'Avec la hache, tu obtiens du vrai bois.', ok: P => P.got.bois + P.got.pin + P.got.bouleau >= 5 },
  { t: 'Allume un feu de camp', d: 'Sac → Construire → Ateliers. Le feu cuit et réchauffe.', ok: P => P.built.feu },
  { t: 'Mange un repas cuit', d: 'Chasse un animal, cuis la viande au feu.', ok: P => P.ate.viandeGrillee || P.ate.poissonGrille || P.ate.brochette },
  { t: 'Construis un établi', d: 'Il débloque planches, arc, pelle, canne…', ok: P => P.built.etabli },
  { t: 'Pose une fondation et quatre murs', d: 'Ta première cabane.', ok: P => (P.builtT.fond || 0) >= 1 && (P.builtT.mur || 0) >= 4 },
  { t: 'Mets un toit et un lit', d: 'Le lit devient ton point de réveil.', ok: P => (P.builtT.toit || 0) >= 1 && (P.built.litPaille || P.built.lit) },
  { t: 'Trouve de l\'argile et du cuivre', d: 'Argile au bord de l\'eau, cuivre dans les rochers verdâtres.', ok: P => P.got.argile >= 6 && P.got.cuivre >= 2 },
  { t: 'Construis un four', d: 'Pour fondre les métaux.', ok: P => P.built.four },
  { t: 'Coule du bronze', d: 'Cuivre + étain (rochers pâles) au four.', ok: P => P.got.bronze >= 2 },
  { t: 'Forge une pioche en bronze', d: 'Construis une enclume en bronze, puis forge la pioche : elle mine le fer.', ok: P => P.tools.piocheBronze },
  { t: 'Monte une tannerie et un métier à tisser', d: 'Pour les vraies tenues.', ok: P => P.built.tannerie && P.built.metier },
  { t: 'Habille-toi entièrement', d: 'Tête, torse, jambes, pieds.', ok: P => P.wear.tete && P.wear.torse && P.wear.jambes && P.wear.pieds },
  { t: 'Forge de l\'acier', d: 'Haut fourneau : briques, fer et mortier.', ok: P => P.got.acier >= 1 },
  { t: 'Explore les hautes montagnes', d: 'Or, quartz et obsidienne t\'y attendent.', ok: P => P.got.or >= 1 },
  { t: 'Bâtis une maison en pierre', d: 'Murs en pierre ou briques, toit en tuiles.', ok: P => (P.built.murPierre || 0) + (P.built.murBrique || 0) + (P.built.fenetrePierre || 0) + (P.built.fenetreBrique || 0) >= 6 && P.built.toitTuile },
  { t: 'Deviens roi de la Terre Libre', d: 'Couronne d\'or et cape royale.', ok: P => P.owned.couronne && P.owned.capeRoyale }
];

// Pour les infos : d'où viennent les ressources
const SOURCES = {
  branche: 'Au sol, en forêt', bois: 'Arbres feuillus (hache)', bouleau: 'Bouleaux blancs (hache)', pin: 'Sapins et pins (hache)',
  resine: 'Sapins et pins', ecorce: 'Tous les arbres', fibre: 'Hautes herbes', feuilles: 'Buissons, arbres', lin: 'Fleurs bleues des prairies',
  coton: 'Plaines sèches (savane)', baies: 'Buissons à baies', pomme: 'Pommiers', champignon: 'Sous-bois humides', herbe: 'Plantes violettes en forêt',
  miel: 'Ruches dans les arbres', graines: 'Buissons et herbes', carotte: 'Prairies', patate: 'Prairies et lisières', roseau: 'Bords de lacs',
  cactus: 'Savane', caillou: 'Au sol', pierre: 'Rochers (pioche)', silex: 'Rochers', argile: 'Rives des lacs et rivières',
  sable: 'Plages', charbon: 'Rochers noirs', cuivre: 'Rochers à veines vertes', etain: 'Rochers à veines pâles', fer: 'Rochers rouillés (pioche bronze)',
  or: 'Rochers dorés en montagne (pioche fer)', quartz: 'Cristaux de montagne (pioche fer)', soufre: 'Rochers jaunes en altitude (pioche fer)',
  sel: 'Rochers blancs des plages et savanes', obsidienne: 'Hauts sommets (pioche fer)', glace: 'Blocs de glace dans la neige',
  viande: 'Animaux', cuir: 'Cerfs, sangliers, ours', fourrure: 'Loups, ours, lapins', os: 'Animaux', plume: 'Poules sauvages',
  graisse: 'Sangliers, ours', laine: 'Moutons', poisson: 'Pêche (canne)', oeuf: 'Nids de poules sauvages'
};
