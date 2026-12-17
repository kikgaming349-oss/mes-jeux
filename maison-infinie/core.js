// ===== Maison Infinie — cœur : hasard, matériaux, géométries =====
'use strict';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
let _uid = Date.now() % 100000;
const uid = () => (++_uid).toString(36) + Math.floor(Math.random() * 1e6).toString(36);
const newSeed = () => Math.floor(Math.random() * 2 ** 31);

function rng(seed) {
  let a = (seed >>> 0) || 1;
  const f = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.f = (x, y) => x + f() * (y - x);
  f.i = (x, y) => Math.floor(x + f() * (y - x + 1));
  f.p = arr => arr[Math.floor(f() * arr.length)];
  f.b = (p = .5) => f() < p;
  return f;
}

// ---------- Textures (Poly Haven, CC0) ----------
// id, nom, groupe, taille (m), rugosité, métal
const TEXS = [
  ['herringbone_parquet', 'Parquet chevron', 'Parquets', 1.6, .5, 0],
  ['diagonal_parquet', 'Parquet diagonal', 'Parquets', 1.6, .5, 0],
  ['wood_floor', 'Plancher chêne', 'Parquets', 2, .55, 0],
  ['plank_flooring_02', 'Lames larges', 'Parquets', 2.4, .55, 0],
  ['dark_wooden_planks', 'Lames sombres', 'Parquets', 2.4, .6, 0],
  ['rectangular_parquet', 'Parquet bâtons', 'Parquets', 1.6, .5, 0],
  ['dirty_carpet', 'Moquette', 'Parquets', 1.5, .95, 0],
  ['marble_01', 'Marbre', 'Pierre & marbre', 2, .18, 0],
  ['marble_tiles', 'Dalles marbre', 'Pierre & marbre', 2, .2, 0],
  ['terrazzo_tiles', 'Terrazzo', 'Pierre & marbre', 1.4, .3, 0],
  ['granite_tile', 'Granit', 'Pierre & marbre', 2, .25, 0],
  ['concrete_floor', 'Béton ciré', 'Pierre & marbre', 3, .55, 0],
  ['patterned_slate_tiles', 'Ardoise', 'Pierre & marbre', 2, .6, 0],
  ['stone_tiles', 'Dalles pierre', 'Pierre & marbre', 2, .8, 0],
  ['terracotta_floor_tiles', 'Tomettes', 'Carrelage', 1.4, .6, 0],
  ['large_grey_tiles', 'Grands carreaux', 'Carrelage', 2, .3, 0],
  ['long_white_tiles', 'Carreaux métro', 'Carrelage', 1.2, .2, 0],
  ['rounded_square_tiled_wall', 'Zellige', 'Carrelage', 1, .2, 0],
  ['square_tiled_wall', 'Faïence', 'Carrelage', 1, .2, 0],
  ['white_plaster_02', 'Enduit blanc', 'Murs', 2.5, .9, 0],
  ['painted_plaster_wall', 'Plâtre peint', 'Murs', 2.5, .85, 0],
  ['clay_plaster', 'Enduit argile', 'Murs', 2.5, .9, 0],
  ['white_bricks', 'Briques blanches', 'Murs', 2, .85, 0],
  ['red_brick', 'Briques rouges', 'Murs', 2, .85, 0],
  ['stone_wall', 'Pierre de taille', 'Murs', 3, .85, 0],
  ['wood_plank_wall', 'Bardage bois', 'Murs', 2.2, .7, 0],
  ['concrete_wall_008', 'Béton brut', 'Murs', 3, .8, 0],
  ['oak_veneer_01', 'Chêne', 'Bois', 1, .5, 0],
  ['white_oak_veneer', 'Chêne blanchi', 'Bois', 1, .5, 0],
  ['black_walnut_veneer_01', 'Noyer noir', 'Bois', 1, .45, 0],
  ['smoked_walnut_veneer', 'Noyer fumé', 'Bois', 1, .45, 0],
  ['rosewood_veneer1', 'Palissandre', 'Bois', 1, .4, 0],
  ['lacquered_cherry_wood', 'Merisier', 'Bois', 1, .3, 0],
  ['hinoki_planks', 'Hinoki', 'Bois', 1.5, .6, 0],
  ['rough_linen', 'Lin', 'Tissus', .5, .95, 0],
  ['velour_velvet', 'Velours', 'Tissus', .5, .9, 0],
  ['denim_fabric', 'Toile', 'Tissus', .4, .95, 0],
  ['quatrefoil_jacquard_fabric', 'Jacquard', 'Tissus', .5, .9, 0],
  ['fabric_pattern_05', 'Tissu motif', 'Tissus', .6, .9, 0],
  ['brown_leather', 'Cuir cognac', 'Cuirs', .8, .5, 0],
  ['leather_white', 'Cuir blanc', 'Cuirs', .8, .5, 0],
  ['leather_red_02', 'Cuir rouge', 'Cuirs', .8, .5, 0],
  ['metal_plate', 'Tôle', 'Métaux', 1.5, .45, .85],
  ['rusty_metal', 'Acier corten', 'Métaux', 2, .8, .4],
  ['lawn', 'Pelouse', 'Extérieur', 3, .95, 0],
  ['leafy_grass', 'Feuilles mortes', 'Extérieur', 3, .95, 0],
  ['sparse_grass', 'Herbe sauvage', 'Extérieur', 3, .95, 0],
  ['gravel', 'Gravier', 'Extérieur', 2, .95, 0],
  ['wood_floor_deck', 'Terrasse bois', 'Extérieur', 2, .7, 0],
  ['patio_tiles', 'Dallage patio', 'Extérieur', 2, .85, 0],
  ['worn_brick_path', 'Allée briques', 'Extérieur', 2, .9, 0],
  ['cobblestone_floor_01', 'Pavés', 'Extérieur', 2, .9, 0],
  ['wood_chips', 'Copeaux', 'Extérieur', 2, .95, 0],
  ['bark_brown_02', 'Écorce de chêne', 'Écorces', .9, .95, 0],
  ['pine_bark', 'Écorce de pin', 'Écorces', 1, .95, 0],
  ['sakura_bark', 'Écorce de cerisier', 'Écorces', .7, .9, 0],
  ['bark_willow', 'Écorce grise', 'Écorces', .9, .95, 0],
  ['palm_tree_bark', 'Stipe de palmier', 'Écorces', 1.1, .95, 0],
  ['clay_roof_tiles', 'Tuiles terre cuite', 'Toiture', 2, .75, 0],
  ['grey_roof_tiles', 'Tuiles grises', 'Toiture', 2, .7, 0],
  ['roof_slates_02', 'Ardoises', 'Toiture', 2, .6, 0],
];
const TEXI = Object.fromEntries(TEXS.map(t => [t[0], { id: t[0], name: t[1], group: t[2], size: t[3], rough: t[4], metal: t[5], nor: t[0] !== 'fabric_pattern_05' && t[0] !== 'leather_red_02' }]));
const NO_DIFF = { fabric_pattern_05: 1, leather_red_02: 1 };

const PAINTS = ['#f4f1ea','#ffffff','#e9e4da','#d9d2c3','#c9bfae','#b5aa98','#8e8578','#5f5a52','#3a3835','#1d1d1c',
  '#e8d9c4','#d8b98f','#c08a5a','#9b5b3a','#6e3b26','#f0d7cf','#e2a796','#c76b55','#a2402f','#6d2620',
  '#f3e3b3','#e7c35a','#d39b2a','#8c6a1c','#dfe6d3','#b9c8a5','#8ba27a','#5c7752','#34503a','#1f3529',
  '#d6e2e5','#a8c4cc','#6f97a5','#3f6676','#24414f','#dfe0ef','#b3b7d9','#6c74b4','#3a3f7a','#22244a',
  '#ead7e4','#cfa5bf','#9c5f86','#5d2f52','#f2c4a5','#ff8a5b','#2f6bff','#ffd447','#18a57a','#e0453a'];
const METALS = [['c:#c9a45c|0.28|1', 'Laiton'], ['c:#d9b36a|0.18|1', 'Or'], ['c:#b8734a|0.3|1', 'Cuivre'], ['c:#eeeeee|0.08|1', 'Chrome'],
  ['c:#b9bcbf|0.35|1', 'Acier brossé'], ['c:#1c1c1c|0.5|0.7', 'Noir mat'], ['c:#5a4632|0.4|1', 'Bronze'], ['c:#f2f2f0|0.45|0.3', 'Blanc laqué'],
  ['c:#3c4a3c|0.5|0.7', 'Vert anglais'], ['c:#7d8a96|0.4|1', 'Zinc'], ['t:metal_plate', 'Tôle'], ['t:rusty_metal', 'Corten']];
const LEAFC = ['#4f9a2e', '#5fae36', '#3f8a2a', '#6cb83a', '#8cc63c', '#478f34', '#58a532', '#9fd046'];
const AUTUMN = ['#e0562a', '#f08a1e', '#d63a22', '#f4b02a', '#e86f1c'];
const FLOWERC = ['#ff8fab', '#e94b6a', '#ffcf3f', '#ff8c3a', '#b07cf0', '#6a5acd', '#ff5a5a', '#86b6ff', '#d9467a', '#f2a23a'];

// ---------- Chargement des textures ----------
const texLoader = new THREE.TextureLoader();
const TXC = {};
let maxAniso = 8;
const onTexLoaded = new Set();
function tex(id, kind, size) {
  const k = id + kind + size;
  if (TXC[k]) return TXC[k];
  const t = texLoader.load('tex/' + id + '_' + kind + '.jpg', () => { t.needsUpdate = true; onTexLoaded.forEach(f => f()); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / size, 1 / size);
  t.anisotropy = maxAniso;
  if (kind === 'd') t.encoding = THREE.sRGBEncoding;
  TXC[k] = t;
  return t;
}

// ---------- Textures dessinées (tapis, tableaux, écorce) ----------
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.encoding = THREE.sRGBEncoding;
  t.anisotropy = maxAniso;
  return t;
}
const RUGPAL = [['#e9e1d3', '#b8a68a', '#6d5b45', '#2f2a25'], ['#7a1f1f', '#d9b98a', '#1f2a44', '#efe5d2'], ['#20304a', '#c9a45c', '#e8e2d6', '#8a2f2f'],
  ['#e8e4dc', '#1d1d1d', '#9a9a92', '#c4b8a4'], ['#c96f4a', '#efe1c8', '#5a6b4a', '#2b2b2b'], ['#3d5a4f', '#e6dcc4', '#b88b4a', '#22302b'],
  ['#d7c9e6', '#5d4a7a', '#f4eee6', '#c28fa3'], ['#f0e6d6', '#d4a373', '#7a5c3e', '#bfae92'], ['#1b2733', '#4f6d7a', '#c0d6df', '#eaeaea']];
function rugTexture(seed) {
  const r = rng(seed), pal = r.p(RUGPAL), kind = r.i(0, 5);
  return canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = pal[0]; g.fillRect(0, 0, w, h);
    if (kind === 0) { // rayures
      const n = r.i(6, 18); for (let i = 0; i < n; i++) { g.fillStyle = pal[1 + i % 3]; const y = i * h / n; g.fillRect(0, y, w, h / n * r.f(.15, .5)); }
    } else if (kind === 1) { // médaillon classique
      g.fillStyle = pal[1]; g.fillRect(40, 40, w - 80, h - 80); g.fillStyle = pal[0]; g.fillRect(90, 90, w - 180, h - 180);
      g.strokeStyle = pal[2]; g.lineWidth = 10; g.strokeRect(120, 120, w - 240, h - 240);
      for (let k = 6; k > 0; k--) { g.fillStyle = pal[k % 4]; g.beginPath(); g.ellipse(w / 2, h / 2, k * 40, k * 60, 0, 0, TAU); g.fill(); }
      for (let i = 0; i < 4; i++) { g.fillStyle = pal[2]; g.beginPath(); g.arc(i % 2 ? w - 160 : 160, i < 2 ? 160 : h - 160, 50, 0, TAU); g.fill(); }
    } else if (kind === 2) { // losanges berbères
      g.strokeStyle = pal[3]; g.lineWidth = r.i(4, 10); const s = r.i(60, 140);
      for (let x = -w; x < 2 * w; x += s) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.stroke(); g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.stroke(); }
    } else if (kind === 3) { // abstrait
      for (let i = 0; i < r.i(5, 12); i++) { g.fillStyle = pal[r.i(1, 3)]; g.globalAlpha = r.f(.5, 1); g.beginPath(); g.arc(r.f(0, w), r.f(0, h), r.f(60, 300), 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    } else if (kind === 4) { // damier
      const n = r.i(4, 10), s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2) { g.fillStyle = pal[1 + (i * j) % 3]; g.fillRect(i * s, j * s, s, s); }
    } else { // uni avec bordure
      g.strokeStyle = pal[1]; g.lineWidth = r.i(20, 60); g.strokeRect(50, 50, w - 100, h - 100);
    }
    // grain de laine
    const img = g.getImageData(0, 0, w, h), d = img.data; const rr = rng(seed + 9);
    for (let i = 0; i < d.length; i += 4) { const n = (rr() - .5) * 26; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    g.putImageData(img, 0, 0);
  });
}
const ARTPAL = [['#f2ede4', '#e0603a', '#1f3b5a', '#e8b84a', '#2b2b2b'], ['#efe9df', '#7d8f69', '#c9a27a', '#3e4a3d', '#d9cbb5'], ['#141414', '#f4f1ea', '#c43a2f', '#2e5bff', '#ffd23f'],
  ['#e9e2f0', '#6c5b9a', '#f2a7b5', '#2a2140', '#fbe3c8'], ['#f7efe2', '#2f6b5f', '#d48c5c', '#e9c46a', '#264653'], ['#dfe7ea', '#1b3a4b', '#8fb3c4', '#f1ede4', '#c8553d']];
function artTexture(seed) {
  const r = rng(seed), pal = r.p(ARTPAL), kind = r.i(0, 4);
  return canvasTex(768, 1024, (g, w, h) => {
    g.fillStyle = pal[0]; g.fillRect(0, 0, w, h);
    if (kind === 0) { // formes géométriques
      for (let i = 0; i < r.i(4, 9); i++) { g.fillStyle = pal[r.i(1, 4)]; g.globalAlpha = r.f(.75, 1);
        if (r.b()) { g.beginPath(); g.arc(r.f(.1, .9) * w, r.f(.1, .9) * h, r.f(40, 230), r.f(0, TAU), r.f(0, TAU) + r.f(1, TAU)); g.fill(); }
        else g.fillRect(r.f(0, w * .7), r.f(0, h * .8), r.f(60, 380), r.f(30, 420)); }
    } else if (kind === 1) { // paysage
      const sky = g.createLinearGradient(0, 0, 0, h * .6); sky.addColorStop(0, pal[4]); sky.addColorStop(1, pal[0]); g.fillStyle = sky; g.fillRect(0, 0, w, h);
      g.fillStyle = pal[3]; g.beginPath(); g.arc(r.f(.2, .8) * w, h * r.f(.2, .4), r.f(50, 110), 0, TAU); g.fill();
      for (let k = 0; k < 4; k++) { g.fillStyle = pal[(k + 1) % 5]; g.globalAlpha = .9; g.beginPath(); const y0 = h * (.45 + k * .12); g.moveTo(0, h);
        for (let x = 0; x <= w; x += 32) g.lineTo(x, y0 + Math.sin(x * .01 * r.f(.5, 1.5) + k * 3 + seed) * r.f(20, 70)); g.lineTo(w, h); g.fill(); }
    } else if (kind === 2) { // lignes
      g.lineCap = 'round'; for (let i = 0; i < r.i(10, 40); i++) { g.strokeStyle = pal[r.i(1, 4)]; g.lineWidth = r.f(4, 30); g.beginPath();
        g.moveTo(r.f(0, w), r.f(0, h)); g.bezierCurveTo(r.f(0, w), r.f(0, h), r.f(0, w), r.f(0, h), r.f(0, w), r.f(0, h)); g.stroke(); }
    } else if (kind === 3) { // champs de couleur
      const n = r.i(2, 4); for (let i = 0; i < n; i++) { g.fillStyle = pal[1 + i]; g.globalAlpha = .88; g.fillRect(w * .1, h * (.08 + i * .84 / n), w * .8, h * .84 / n - 22); }
    } else { // botanique
      g.strokeStyle = pal[3]; g.fillStyle = pal[1]; for (let i = 0; i < 7; i++) { const x = w / 2, y = h * .9 - i * 110; g.save(); g.translate(x, y); g.rotate(i % 2 ? .7 : -.7);
        g.beginPath(); g.ellipse(70, 0, 80, 26, 0, 0, TAU); g.fill(); g.restore(); }
      g.lineWidth = 8; g.beginPath(); g.moveTo(w / 2, h * .95); g.lineTo(w / 2, h * .15); g.stroke();
    }
    g.globalAlpha = 1;
    const img = g.getImageData(0, 0, w, h), d = img.data; const rr = rng(seed + 3);
    for (let i = 0; i < d.length; i += 4) { const n = (rr() - .5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    g.putImageData(img, 0, 0);
  });
}
const _atlas = [];
const WIND = { value: 0 };
// Atlas 2×2 de rameaux feuillus dessinés en haute définition (gris neutre, teinté par le matériau)
// type : 0 feuillu · 1 fleurs · 2 feuilles fines · 3 aiguilles
function leafAtlas(type) {
  type = +type || 0;
  if (_atlas[type]) return _atlas[type];
  const t = canvasTex(1024, 1024, (g, W, H) => {
    const r = rng(31 + type * 101), C = 512;
    const stemCol = (l = 1) => `rgb(${100 * l | 0},${86 * l | 0},${66 * l | 0})`;
    function stem(x0, y0, x1, y1, bend, w0, w1) {
      const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2; g.strokeStyle = stemCol(r.f(.8, 1)); g.lineCap = 'round';
      const N = 12; for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N; const q = t => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1]; const a = q(t0), b = q(t1); g.lineWidth = w0 + (w1 - w0) * t0; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
      return t => { const u = 1 - t; return [u * u * x0 + 2 * u * t * mx + t * t * x1, u * u * y0 + 2 * u * t * my + t * t * y1, Math.atan2(2 * u * (my - y0) + 2 * t * (y1 - my), 2 * u * (mx - x0) + 2 * t * (x1 - mx))]; };
    }
    function leaf(x, y, ang, L, Wd, lum, pointy) {
      g.save(); g.translate(x, y); g.rotate(ang);
      // pétiole
      g.strokeStyle = stemCol(.9); g.lineWidth = Math.max(1.2, L * .025); g.beginPath(); g.moveTo(0, 0); g.lineTo(L * .12, 0); g.stroke(); g.translate(L * .1, 0);
      const path = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * .2, -Wd * 1.05, L * (.62 + pointy * .1), -Wd * .9, L, 0); g.bezierCurveTo(L * (.62 + pointy * .1), Wd * .9, L * .2, Wd * 1.05, 0, 0); g.closePath(); };
      const gr = g.createLinearGradient(0, -Wd, L * .3, Wd); const l = lum;
      gr.addColorStop(0, `rgb(${Math.min(255, l * 1.08) | 0},${Math.min(255, l * 1.12) | 0},${l * .86 | 0})`); gr.addColorStop(1, `rgb(${l * .74 | 0},${l * .8 | 0},${l * .62 | 0})`);
      path(); g.fillStyle = gr; g.fill();
      g.save(); path(); g.clip();
      g.strokeStyle = `rgba(255,255,225,${.32})`; g.lineWidth = Math.max(1, L * .018); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * .5, -Wd * .05, L * .96, 0); g.stroke();
      g.strokeStyle = 'rgba(255,255,225,.16)'; g.lineWidth = Math.max(.8, L * .008);
      for (let k = 1; k < 7; k++) { const px = L * k / 7.5; [-1, 1].forEach(s => { g.beginPath(); g.moveTo(px, 0); g.quadraticCurveTo(px + L * .07, s * Wd * .45, px + L * .16, s * Wd * .85); g.stroke(); }); }
      g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, 0, L, Wd * 1.2); // moitié ombrée
      g.restore();
      path(); g.strokeStyle = 'rgba(30,30,20,.35)'; g.lineWidth = 1.1; g.stroke();
      g.restore();
    }
    function flower(x, y, R, lum) {
      const n = 5, a0 = r() * TAU;
      for (let k = 0; k < n; k++) { g.save(); g.translate(x, y); g.rotate(a0 + k / n * TAU); const gr = g.createRadialGradient(R * .5, 0, 1, R * .5, 0, R * .6); gr.addColorStop(0, `rgb(${lum},${lum},${lum})`); gr.addColorStop(1, `rgb(${lum * .84 | 0},${lum * .82 | 0},${lum * .84 | 0})`); g.fillStyle = gr; g.beginPath(); g.ellipse(R * .52, 0, R * .55, R * .36, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1; g.stroke(); g.restore(); }
      g.fillStyle = 'rgb(200,150,70)'; g.beginPath(); g.arc(x, y, R * .18, 0, TAU); g.fill();
      g.fillStyle = 'rgb(240,210,120)'; for (let k = 0; k < 6; k++) { const a = r() * TAU; g.beginPath(); g.arc(x + Math.cos(a) * R * .25, y + Math.sin(a) * R * .25, 1.6, 0, TAU); g.fill(); }
    }
    for (let cell = 0; cell < 4; cell++) {
      const ox = (cell % 2) * C, oy = (cell >> 1) * C;
      g.save(); g.beginPath(); g.rect(ox + 2, oy + 2, C - 4, C - 4); g.clip();
      const bx = ox + C / 2, by = oy + C - 6;
      if (type === 3) { // rameau de conifère
        // silhouette pleine sous les aiguilles (reste visible de loin)
        g.fillStyle = 'rgb(78,96,62)'; g.beginPath(); g.moveTo(bx, by); g.bezierCurveTo(ox + 40, oy + C * .55, ox + C * .25, oy + 40, bx, oy + 18); g.bezierCurveTo(ox + C * .75, oy + 40, ox + C - 40, oy + C * .55, bx, by); g.fill();
        const f = stem(bx, by, bx + r.f(-30, 30), oy + 20, r.f(-25, 25), 6, 2);
        for (let s = 0; s < 7; s++) { const t = .12 + s * .12, [x, y, a] = f(t), side = s % 2 ? 1 : -1, L2 = C * .32 * (1.1 - t * .6); const sub = stem(x, y, x + Math.cos(a + side * .9) * L2, y + Math.sin(a + side * .9) * L2, r.f(-10, 10), 3.2, 1.2);
          for (let k = 0; k < 26; k++) { const [nx, ny, na] = sub(k / 26); [-1, 1].forEach(sd => { const l = r.f(130, 210); g.strokeStyle = `rgb(${l * .9 | 0},${l | 0},${l * .78 | 0})`; g.lineWidth = 4; g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(na + sd * 1.05) * 28, ny + Math.sin(na + sd * 1.05) * 28); g.stroke(); }); } }
        for (let k = 0; k < 60; k++) { const [nx, ny, na] = f(.1 + k / 70); [-1, 1].forEach(sd => { const l = r.f(140, 215); g.strokeStyle = `rgb(${l * .9 | 0},${l | 0},${l * .78 | 0})`; g.lineWidth = 4.5; g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(na + sd * .9) * 34, ny + Math.sin(na + sd * .9) * 34); g.stroke(); }); }
      } else if (type === 1) { // branche fleurie
        const tw = []; for (let s = 0; s < 3; s++) tw.push(stem(bx + (s - 1) * 30, by, bx + (s - 1) * r.f(110, 170), oy + r.f(30, 90), r.f(-40, 40), 5, 1.5));
        for (let k = 0; k < 75; k++) { const [x, y] = r.p(tw)(r.f(.15, 1)); flower(x + r.f(-30, 30), y + r.f(-30, 30), r.f(17, 27), Math.floor(r.f(205, 255))); }
      } else { // rameaux feuillus
        const narrow = type === 2, ns = narrow ? 3 : 3;
        const items = [];
        for (let s = 0; s < ns; s++) {
          const ex = bx + (s - 1) * r.f(120, 170), ey = oy + r.f(25, 70) + (s === 1 ? 0 : 50);
          const f = stem(bx + (s - 1) * 12, by, ex, ey, r.f(-35, 35), 5, 1.6);
          const n = narrow ? 13 : 8;
          for (let k = 0; k < n; k++) { const t = .2 + k / n * .82, [x, y, a] = f(Math.min(1, t)), side = k % 2 ? 1 : -1;
            const L = narrow ? r.f(85, 125) : r.f(105, 150) * (1.05 - t * .25), Wd = narrow ? L * r.f(.12, .17) : L * r.f(.34, .44);
            items.push([x, y, a + side * r.f(.55, 1.0), L, Wd, Math.floor(r.f(150, 228) * (narrow ? 1 : r.f(.85, 1.05))), narrow ? .9 : .4]); }
          const [x, y, a] = f(1); items.push([x, y, a, narrow ? 100 : 120, narrow ? 15 : 46, 210, .5]);
        }
        items.sort(() => r() - .5).forEach(it => leaf(...it));
      }
      g.restore();
    }
  });
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return _atlas[type] = t;
}
// Rameaux en cartes : un seul maillage par plante, normales « volume » (vers l'extérieur de la couronne)
function cardsGeo(cards) { // cards: [cx,cy,cz, ux,uy,uz (axe du rameau), nx,ny,nz (face), size, onx,ony,onz (normale volume), cell]
  const pos = new Float32Array(cards.length * 12), nor = new Float32Array(cards.length * 12), uv = new Float32Array(cards.length * 8), col = new Float32Array(cards.length * 12), idx = [];
  const U = new THREE.Vector3(), N = new THREE.Vector3(), S = new THREE.Vector3(), O = new THREE.Vector3();
  cards.forEach((c, i) => {
    U.set(c[3], c[4], c[5]).normalize(); N.set(c[6], c[7], c[8]); S.crossVectors(U, N).normalize(); N.crossVectors(S, U).normalize();
    const s = c[9], h = s / 2; O.set(c[10], c[11], c[12]).normalize();
    const cx = c[0], cy = c[1], cz = c[2];
    const P4 = [[-h, 0], [h, 0], [h, s], [-h, s]];
    const cu = (c[13] % 2) * .5, cv = (c[13] >> 1) * .5;
    P4.forEach(([a, b], k) => { const j = i * 12 + k * 3; pos[j] = cx + S.x * a + U.x * b; pos[j + 1] = cy + S.y * a + U.y * b; pos[j + 2] = cz + S.z * a + U.z * b;
      nor[j] = O.x; nor[j + 1] = O.y; nor[j + 2] = O.z; const cc = c[14] || [1, 1, 1], kb = b > 0 ? 1 : .85; col[j] = cc[0] * kb; col[j + 1] = cc[1] * kb; col[j + 2] = cc[2] * kb;
      uv[i * 8 + k * 2] = cu + (a / s + .5) * .5; uv[i * 8 + k * 2 + 1] = 1 - (cv + (1 - b / s) * .5); });
    const b = i * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
// dégradé stylisé du feuillage : sommet clair et chaud, dessous sombre et bleuté
function leafGrad(h, o = 1) { const t = Math.min(1, Math.max(0, h)), q = t * t * (3 - 2 * t); return [(.26 + .9 * q) * o, (.33 + .82 * q) * o, (.42 + .42 * q) * o]; }
let _hedge;
function hedgeTex() {
  if (_hedge) return _hedge;
  _hedge = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#3a3a36'; g.fillRect(0, 0, w, h); const r = rng(9);
    for (let i = 0; i < 2600; i++) { const L = r.f(7, 15), sh = Math.floor(r.f(110, 255)); g.save(); g.translate(r() * w, r() * h); g.rotate(r() * TAU); g.fillStyle = `rgb(${sh},${sh},${Math.max(0, sh - 25)})`; g.beginPath(); g.ellipse(0, 0, L, L * .45, 0, 0, TAU); g.fill();
      // bords tuilables
      g.restore(); }
  });
  _hedge.wrapS = _hedge.wrapT = THREE.RepeatWrapping; _hedge.repeat.set(1 / .7, 1 / .7);
  return _hedge;
}
let _birch;
function birchTexture() {
  return _birch || (_birch = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#ebe7df'; g.fillRect(0, 0, w, h); const r = rng(42);
    for (let i = 0; i < 90; i++) { g.fillStyle = r.b(.7) ? '#2a2724' : '#8f8a80'; g.fillRect(r.f(0, w), r.f(0, h), r.f(8, 60), r.f(2, 7)); }
  }));
}

// ---------- Matériaux (cache par clé) ----------
// clés : t:id[|#teinte]  c:#hex|rough|metal  glass glassF mirror water  shade:#hex  bulb:#hex  f:#hex(feuillage)  rug:seed  art:seed  birch  fire
const MATC = {};
const SHADEMATS = [];
let envTex = null;
// casse la répétition des grandes surfaces : 2e lecture tournée à une autre échelle + variations lentes de teinte
function antiTile(m) {
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
        vec2 uvB = mat2(.8, -.6, .6, .8) * vUv * .31 + vec2(.37, .71);
        vec4 tA = texture2D(map, vUv), tB = texture2D(map, uvB), tC = texture2D(map, vUv * .043);
        float nz = smoothstep(.25, .75, texture2D(map, vUv * .071 + .5).g * 1.6 - .3);
        vec4 texelColor = mix(tA, tB, .35 + .3 * nz);
        texelColor.rgb *= mix(.88, 1.06, smoothstep(.2, .8, dot(tC.rgb, vec3(.33)) * 1.5));
        diffuseColor *= texelColor;
      #endif`);
  };
  m.customProgramCacheKey = () => 'antiTile';
}
function getMat(key) {
  if (MATC[key]) return MATC[key];
  let m;
  const [k, a, b, c] = key.split(/[:|]/);
  if (k === 't') {
    const ti = TEXI[a] || TEXI.oak_veneer_01;
    const tint = b && b[0] === '#' ? b : null;
    m = new THREE.MeshStandardMaterial({ color: tint || '#ffffff', roughness: ti.rough, metalness: ti.metal });
    if (!NO_DIFF[ti.id]) m.map = tex(ti.id, 'd', ti.size); else m.color.set(tint || (ti.id === 'leather_red_02' ? '#7a1e1e' : '#b9a58a'));
    if (ti.nor) { m.normalMap = tex(ti.id, 'n', ti.size); const s = ti.group === 'Tissus' || ti.group === 'Cuirs' ? .7 : 1; m.normalScale.set(s, s); }
  } else if (k === 'c') {
    m = new THREE.MeshStandardMaterial({ color: a, roughness: +b || .6, metalness: +c || 0 });
  } else if (k === 'glass') {
    m = new THREE.MeshPhysicalMaterial({ color: '#dfeef2', roughness: .04, metalness: 0, transparent: true, opacity: .22, envMapIntensity: 1.6, depthWrite: false, clearcoat: 1 });
  } else if (k === 'glassF') {
    m = new THREE.MeshStandardMaterial({ color: '#fbf6ee', roughness: .5, transparent: true, opacity: .85, emissive: '#ffe2b0', emissiveIntensity: 0 });
    SHADEMATS.push(m);
  } else if (k === 'mirror') {
    m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .02, metalness: 1, envMapIntensity: 1.3 });
  } else if (k === 'water') {
    m = new THREE.MeshPhysicalMaterial({ color: '#1f9fc4', roughness: .05, metalness: .1, transparent: true, opacity: .88, clearcoat: 1, envMapIntensity: 1.5 });
  } else if (k === 'shade') {
    m = new THREE.MeshStandardMaterial({ color: a, roughness: .95, emissive: a, emissiveIntensity: 0, side: THREE.DoubleSide });
    m.map = tex('rough_linen', 'd', .25);
    SHADEMATS.push(m);
  } else if (k === 'bulb') {
    m = new THREE.MeshStandardMaterial({ color: '#fff6e5', roughness: .3, emissive: a || '#ffd59a', emissiveIntensity: .25 });
    m.userData.bulb = 1; SHADEMATS.push(m);
  } else if (k === 'fire') {
    m = new THREE.MeshStandardMaterial({ color: '#ff7a1a', emissive: '#ff5a00', emissiveIntensity: 2.2, roughness: 1 });
  } else if (k === 'core') { // cœur de feuillage : mat, sans reflet du ciel
    m = new THREE.MeshStandardMaterial({ color: a, roughness: 1, envMapIntensity: .15 });
  } else if (k === 'f') {
    m = new THREE.MeshStandardMaterial({ color: a, roughness: .85 });
  } else if (k === 'lc') {
    m = new THREE.MeshStandardMaterial({ color: a, map: leafAtlas({ p: 1, n: 2, c: 3 }[b] || 0), alphaTest: .4, alphaToCoverage: true, roughness: .82, side: THREE.DoubleSide, envMapIntensity: .55, vertexColors: true });
    m.onBeforeCompile = sh => { // feuillage : normales de volume (pas d'inversion au dos) + léger vent + lumière traversante
      sh.uniforms.uWind = WIND;
      sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wp = modelMatrix * vec4(transformed, 1.0); float sw = sin(uWind * 1.7 + wp.x * .7 + wp.z * .5) * .5 + sin(uWind * 2.9 + wp.y * 1.3) * .5;
        transformed += vec3(sw * .035, sw * .012, cos(uWind * 1.3 + wp.x) * .025) * clamp(wp.y * .25, 0.0, 1.0);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `
        // bords lissés : la couverture suit la pente de l'alpha (pas d'escaliers), et reste pleine de loin
        diffuseColor.rgb /= max(diffuseColor.a, 0.3);
        vec2 tdx = dFdx(vUv * 1024.0), tdy = dFdy(vUv * 1024.0);
        float mipL = max(0.0, 0.5 * log2(max(dot(tdx, tdx), dot(tdy, tdy))));
        diffuseColor.a *= 1.0 + mipL * 0.22;
        diffuseColor.a = clamp((diffuseColor.a - 0.4) / max(fwidth(diffuseColor.a), 0.0001) + 0.5, 0.0, 1.0);
        if (diffuseColor.a < 0.01) discard;`).replace('normal = normal * faceDirection;', '').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * .04;');
    };
    m.customProgramCacheKey = () => 'leafcard';
  } else if (k === 'hedge') {
    m = new THREE.MeshStandardMaterial({ color: a, map: hedgeTex(), roughness: .85 });
    m.normalMap = tex('lawn', 'n', .6); m.normalScale.set(1.4, 1.4);
  } else if (k === 'rug') {
    m = new THREE.MeshStandardMaterial({ map: rugTexture(+a), roughness: 1 });
    m.normalMap = tex('dirty_carpet', 'n', .8); m.normalScale.set(.6, .6);
  } else if (k === 'art') {
    m = new THREE.MeshStandardMaterial({ map: artTexture(+a), roughness: .85 });
  } else if (k === 'birch') {
    m = new THREE.MeshStandardMaterial({ map: birchTexture(), roughness: .8 });
  } else if (k === 'screen') {
    m = new THREE.MeshStandardMaterial({ color: '#0b0c0e', roughness: .15, metalness: .2 });
  } else {
    m = new THREE.MeshStandardMaterial({ color: '#bbbbbb', roughness: .6 });
  }
  if (k === 't' && (a === 'lawn' || TEXI[a]?.group === 'Extérieur')) antiTile(m);
  if (k !== 'glass' && k !== 'water') m.side = THREE.DoubleSide;
  m.shadowSide = THREE.FrontSide;
  m.userData.key = key;
  MATC[key] = m;
  return m;
}

function matLabel(key) {
  const [k, a, b] = key.split(/[:|]/);
  if (k === 't') return (TEXI[a] ? TEXI[a].name : a) + (b ? ' teinté' : '');
  if (k === 'c') { const mt = METALS.find(x => x[0] === key); return mt ? mt[1] : 'Couleur ' + a; }
  return { glass: 'Verre', glassF: 'Verre opalin', mirror: 'Miroir', water: 'Eau', shade: 'Abat-jour tissu', bulb: 'Ampoule', f: 'Végétal uni', lc: b === 'p' ? 'Floraison' : 'Feuillage', hedge: 'Haie taillée', rug: 'Motif tapis', art: 'Œuvre', birch: 'Écorce de bouleau', fire: 'Flammes', screen: 'Écran' }[k] || key;
}
function swatchCSS(key) {
  const [k, a, b] = key.split(/[:|]/);
  if (k === 't') {
    if (NO_DIFF[a]) return `background:${b || (a === 'leather_red_02' ? '#7a1e1e' : '#b9a58a')}`;
    return `background:${b || '#fff'} url(tex/${a}_d.jpg) center/180% ;background-blend-mode:multiply`;
  }
  if (k === 'c' || k === 'shade' || k === 'f' || k === 'lc' || k === 'hedge') return `background:${a}`;
  if (k === 'glass') return 'background:linear-gradient(135deg,#e8f4f7,#9cc7d2 60%,#fff)';
  if (k === 'glassF') return 'background:radial-gradient(#fff,#efe6d8)';
  if (k === 'mirror') return 'background:linear-gradient(135deg,#f5f5f5,#9aa3a8 50%,#e8e8e8)';
  if (k === 'water') return 'background:#1f9fc4';
  if (k === 'rug' || k === 'art') return 'background:conic-gradient(#c96f4a,#efe1c8,#3d5a4f,#c96f4a)';
  if (k === 'birch') return 'background:repeating-linear-gradient(0deg,#ebe7df 0 6px,#2a2724 6px 8px)';
  return 'background:#888';
}

// ---------- Géométrie ----------
// UV projetées en mètres selon la normale (continuité des textures)
function boxUV(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal; if (!n) geo.computeVertexNormals();
  const N = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ax >= ay && ax >= az) { uv[i * 2] = z; uv[i * 2 + 1] = y; }
    else if (ay >= az) { uv[i * 2] = x; uv[i * 2 + 1] = z; }
    else { uv[i * 2] = x; uv[i * 2 + 1] = y; }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}
function rboxGeo(w, h, d, r) {
  r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001);
  const s = new THREE.Shape(), x = -w / 2 + r, y = -h / 2 + r, W = w - 2 * r, H = h - 2 * r;
  s.moveTo(x, y); s.lineTo(x + W, y); s.lineTo(x + W, y + H); s.lineTo(x, y + H); s.lineTo(x, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(d - 2 * r, .001), bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 4, curveSegments: 4, steps: 1 });
  g.translate(0, 0, -(d - 2 * r) / 2);
  g.computeVertexNormals();
  return g;
}
function hash3(x, y, z, s) { let h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 13.3) * 43758.5453; return h - Math.floor(h); }
function blobGeo(r, seed, rough = .22, detail = 2) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + (hash3(Math.round(x * 1000), Math.round(y * 1000), Math.round(z * 1000), seed) - .5) * 2 * rough;
    p.setXYZ(i, x * k, y * k * .9, z * k);
  }
  g.computeVertexNormals();
  return g;
}
function leafGeo(len, wid, bend = 0, pointy = .35) {
  const s = new THREE.Shape(); s.moveTo(0, 0);
  s.bezierCurveTo(wid * .6, len * .15, wid * .55, len * (1 - pointy), 0, len);
  s.bezierCurveTo(-wid * .55, len * (1 - pointy), -wid * .6, len * .15, 0, 0);
  const g = new THREE.ShapeGeometry(s, 8); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); p.setZ(i, -bend * (y / len) ** 2 * len + Math.abs(x) * .25); }
  g.rotateX(-Math.PI / 2); g.computeVertexNormals();
  return g;
}
