// ===== Maison Infinie — construction : murs, ouvertures, sols, toits, clôtures =====
'use strict';
const LVH = 3; // hauteur d'un niveau

function meshW(geo, mat, ent, castS = true) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = castS; m.receiveShadow = true; m.userData.ent = ent; return m;
}
function worldBox(w, h, d, cx, cy, cz) { const g = new THREE.BoxGeometry(w, h, d); g.translate(cx, cy, cz); return boxUV(g); }

// ---------- Ouvertures ----------
const OPENINGS = {
  porte: { n: 'Porte', w: .9, h: 2.1, sill: 0 },
  porte_vitree: { n: 'Porte vitrée', w: .9, h: 2.1, sill: 0 },
  porte_double: { n: 'Porte double', w: 1.5, h: 2.2, sill: 0 },
  porte_entree: { n: "Porte d'entrée", w: 1.1, h: 2.3, sill: 0 },
  coulissante: { n: 'Baie coulissante', w: 2.6, h: 2.2, sill: 0 },
  porte_fenetre: { n: 'Porte-fenêtre', w: 1.3, h: 2.2, sill: 0 },
  fenetre: { n: 'Fenêtre', w: 1.1, h: 1.3, sill: .9 },
  fenetre_carreaux: { n: 'Fenêtre à carreaux', w: 1.1, h: 1.4, sill: .85 },
  fenetre_haute: { n: 'Imposte', w: 1.8, h: .55, sill: 1.75 },
  baie: { n: 'Baie fixe', w: 3, h: 2.3, sill: .1 },
  oeil: { n: 'Œil-de-bœuf', w: .8, h: .8, sill: 1.5 },
};
function buildOpening(o, th) {
  const g = new THREE.Group(), fr = getMat(o.frame || 'c:#f2f2f0|0.45|0'), lf = getMat(o.leaf || o.frame || 'c:#f2f2f0|0.45|0'), gl = getMat('glass'), hd = getMat('c:#1c1c1c|0.4|0.8');
  const W = o.w, H = o.h, f = .06, d = th + .02;
  const B = (m, w, h, dd, x, y, z) => { const mm = new THREE.Mesh(boxUV(new THREE.BoxGeometry(w, h, dd)), m); mm.position.set(x, y, z); mm.castShadow = true; mm.receiveShadow = true; g.add(mm); return mm; };
  // dormant (chambranle)
  B(fr, W, f, d, 0, H - f / 2, 0); if (o.sill > 0) B(fr, W, f, d, 0, f / 2, 0);
  B(fr, f, H, d, -W / 2 + f / 2, H / 2, 0); B(fr, f, H, d, W / 2 - f / 2, H / 2, 0);
  if (o.sill > 0) { B(getMat('c:#e9e4da|0.6|0'), W + .1, .04, .08, 0, -.02, th / 2 + .04); }
  const k = o.kind, r = rng(o.seed || 1);
  const pane = (x, y, w, h, z = 0, mull = [1, 1]) => { B(gl, w, h, .012, x, y, z); const [cx, cy] = mull;
    for (let i = 1; i < cx; i++) B(fr, .025, h, .03, x - w / 2 + i * w / cx, y, z); for (let j = 1; j < cy; j++) B(fr, w, .025, .03, x, y - h / 2 + j * h / cy, z); };
  if (k === 'porte' || k === 'porte_entree') {
    const lw = W - 2 * f, lh = H - f, st = r.i(0, 3);
    B(lf, lw, lh, .045, 0, lh / 2, 0);
    if (st === 1) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) B(lf, lw * .36, lh * .36, .06, (i - .5) * lw * .45, lh * (.28 + j * .45), 0);
    if (st === 2) for (let i = 0; i < 5; i++) B(lf, lw * .8, .02, .055, 0, lh * (.15 + i * .17), 0);
    if (st === 3) B(gl, .12, lh * .7, .06, -lw / 4, lh / 2, 0);
    const hx = lw / 2 - .08; B(hd, .12, .02, .02, hx - .05, 1.02, d / 2 + .02); B(hd, .12, .02, .02, hx - .05, 1.02, -d / 2 - .02);
    if (k === 'porte_entree') { B(hd, .025, .6, .03, hx, .8, d / 2 + .03); }
  } else if (k === 'porte_vitree' || k === 'porte_double') {
    const n = k === 'porte_double' ? 2 : 1, lw = (W - 2 * f) / n, lh = H - f;
    for (let i = 0; i < n; i++) { const x = -W / 2 + f + lw * (i + .5); B(lf, lw, .08, .05, x, lh - .04, 0); B(lf, lw, .2, .05, x, .1, 0); B(lf, .08, lh, .05, x - lw / 2 + .04, lh / 2, 0); B(lf, .08, lh, .05, x + lw / 2 - .04, lh / 2, 0); pane(x, lh / 2 + .06, lw - .16, lh - .28, 0, [1, r.i(1, 4)]); B(hd, .1, .02, .02, x + (n === 2 ? (i ? -1 : 1) * (lw / 2 - .1) : lw / 2 - .1), 1.02, d / 2 + .02); }
  } else if (k === 'coulissante' || k === 'baie' || k === 'porte_fenetre' || k === 'fenetre' || k === 'fenetre_carreaux' || k === 'fenetre_haute') {
    const n = k === 'coulissante' ? 2 : k === 'baie' ? Math.max(1, Math.round(W / 1.2)) : k === 'fenetre_haute' ? 1 : W > .9 ? 2 : 1;
    const lw = (W - 2 * f) / n, lh = H - (o.sill > 0 ? 2 * f : f), y0 = o.sill > 0 ? f : 0;
    const grid = k === 'fenetre_carreaux' ? [2, 3] : k === 'porte_fenetre' ? [1, r.i(1, 4)] : [1, 1];
    for (let i = 0; i < n; i++) { const x = -W / 2 + f + lw * (i + .5), z = k === 'coulissante' ? (i ? .03 : -.03) : 0; const t = .045;
      B(lf, lw, t, .05, x, y0 + lh - t / 2, z); B(lf, lw, t, .05, x, y0 + t / 2, z); B(lf, t, lh, .05, x - lw / 2 + t / 2, y0 + lh / 2, z); B(lf, t, lh, .05, x + lw / 2 - t / 2, y0 + lh / 2, z);
      pane(x, y0 + lh / 2, lw - 2 * t, lh - 2 * t, z, grid); }
    if (o.sill > 0 && k !== 'fenetre_haute' && r.b(.35)) { const sh = getMat(o.shutter || 'c:#5c7752|0.6|0'); [-1, 1].forEach(s => { const m = B(sh, W / 2, H, .04, s * (W * .75 + .02), H / 2, th / 2 + .04); for (let q = 0; q < 8; q++) B(sh, W / 2 - .06, .02, .05, s * (W * .75 + .02), H * (q + .5) / 8, th / 2 + .06); }); }
  } else if (k === 'oeil') {
    const m = new THREE.Mesh(new THREE.CircleGeometry(W / 2 - f, 32), gl); m.position.set(0, H / 2, 0); g.add(m);
    const t = new THREE.Mesh(new THREE.TorusGeometry(W / 2 - f / 2, f / 2, 8, 40), fr); t.position.set(0, H / 2, 0); g.add(t);
  }
  return g;
}

// ---------- Murs ----------
function wallLen(w) { return Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); }
function buildWall(w, cut) {
  const L = wallLen(w), ang = Math.atan2(w.b[1] - w.a[1], w.b[0] - w.a[0]);
  const grp = new THREE.Group(); grp.position.set(w.a[0], w.lvl * LVH, w.a[1]); grp.rotation.y = -ang;
  const th = w.th || .2, H = cut ? Math.min(w.h, 1.1) : w.h;
  const mA = getMat(w.matA), mB = getMat(w.matB), top = getMat('c:#d8d4cc|0.9|0');
  const mats = [mB, mB, top, top, mA, mB];
  const ent = { t: 'wall', id: w.id };
  const ops = (w.ops || []).slice().sort((a, b) => a.d - b.d);
  const piece = (x0, x1, y0, y1) => { if (x1 - x0 < .005 || y1 - y0 < .005) return; grp.add(meshW(worldBox(x1 - x0, y1 - y0, th, (x0 + x1) / 2, (y0 + y1) / 2, 0), mats, ent)); };
  let x = -th / 2;
  for (const o of ops) { const a = o.d - o.w / 2, b = o.d + o.w / 2; piece(x, a, 0, H); piece(a, b, 0, Math.min(o.sill, H)); piece(a, b, Math.min(o.sill + o.h, H), H); x = b; }
  piece(x, L + th / 2, 0, H);
  // plinthes côté A et B (si enduit/peinture)
  if (!cut || H > .2) {
    const bb = getMat(w.base || 'c:#f4f1ea|0.5|0'); let x0 = 0;
    const segs = []; for (const o of ops) { if (o.sill < .1) { segs.push([x0, o.d - o.w / 2]); x0 = o.d + o.w / 2; } } segs.push([x0, L]);
    for (const [a, b] of segs) if (b - a > .05) [1, -1].forEach(s => { const m = new THREE.Mesh(worldBox(b - a, .08, .012, (a + b) / 2, .04, s * (th / 2 + .006)), bb); m.receiveShadow = true; m.userData.ent = ent; grp.add(m); });
  }
  for (const o of ops) { if (cut && o.sill > H) continue; const og = buildOpening(o, th); og.position.set(o.d, o.sill, 0); og.traverse(c => c.userData.ent = { t: 'opening', id: w.id, oid: o.id }); if (cut) og.traverse(c => { if (c.isMesh && c.position.y + o.sill > H) c.visible = false; }); grp.add(og); }
  return grp;
}

// ---------- Sols / dalles ----------
function slabTop(s) { return s.lvl * LVH + (s.lvl === 0 ? s.th : 0); }
function buildSlab(s) {
  const x0 = Math.min(s.x0, s.x1), x1 = Math.max(s.x0, s.x1), z0 = Math.min(s.z0, s.z1), z1 = Math.max(s.z0, s.z1), top = slabTop(s), th = s.th;
  const m = getMat(s.mat), side = getMat(s.lvl ? 'c:#e9e4da|0.9|0' : s.mat), under = getMat(s.under || 'c:#f4f1ea|0.95|0');
  const mesh = meshW(worldBox(x1 - x0, th, z1 - z0, (x0 + x1) / 2, top - th / 2, (z0 + z1) / 2), [side, side, m, under, side, side], { t: 'slab', id: s.id }, s.lvl > 0);
  return mesh;
}

// ---------- Toits ----------
const ROOFTYPES = { deux: 'Deux pans', quatre: 'Quatre pans', mono: 'Monopente', plat: 'Toit plat' };
function buildRoof(R) {
  const grp = new THREE.Group(), ent = { t: 'roof', id: R.id };
  const x0 = Math.min(R.x0, R.x1), x1 = Math.max(R.x0, R.x1), z0 = Math.min(R.z0, R.z1), z1 = Math.max(R.z0, R.z1);
  const ov = R.ov ?? .45, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; let W = x1 - x0 + ov * 2, D = z1 - z0 + ov * 2;
  const base = R.lvl * LVH + (R.wallH || 3), mat = getMat(R.mat), gab = getMat(R.gable || 'c:#f4f1ea|0.9|0'), fasc = getMat('c:#ece8e0|0.6|0');
  grp.position.set(cx, base, cz);
  const p = (R.pitch || 35) * Math.PI / 180;
  if (R.type === 'plat') {
    grp.add(meshW(worldBox(W - ov * 2 + .3, .25, D - ov * 2 + .3, 0, .125, 0), [fasc, fasc, mat, fasc, fasc, fasc], ent));
    const pw = W - ov * 2 + .3, pd = D - ov * 2 + .3;
    [[pw, .12, 0, pd / 2 - .06], [pw, .12, 0, -pd / 2 + .06]].forEach(([w, t, x, z]) => grp.add(meshW(worldBox(w, .4, t, x, .45, z), fasc, ent)));
    [[pd / 2 - .06], [-pd / 2 + .06]].forEach(([x]) => grp.add(meshW(worldBox(.12, .4, pd, (x > 0 ? 1 : -1) * (pw / 2 - .06), .45, 0), fasc, ent)));
    return grp;
  }
  const swap = D > W; if (swap) { [W, D] = [D, W]; grp.rotation.y = Math.PI / 2; }
  const hw = W / 2, hd = D / 2, rh = (R.type === 'mono' ? D : hd) * Math.tan(p);
  const pos = [], gp = [];
  const quad = (arr, a, b, c, d) => arr.push(...a, ...b, ...c, ...a, ...c, ...d);
  const tri = (arr, a, b, c) => arr.push(...a, ...b, ...c);
  const drop = ov * Math.tan(p); // les rives descendent sous la ligne des murs
  if (R.type === 'deux') {
    quad(pos, [-hw, -drop, hd], [hw, -drop, hd], [hw, rh - drop, 0], [-hw, rh - drop, 0]);
    quad(pos, [hw, -drop, -hd], [-hw, -drop, -hd], [-hw, rh - drop, 0], [hw, rh - drop, 0]);
    [-1, 1].forEach(s => tri(gp, [s * (hw - ov), 0, hd - ov], [s * (hw - ov), 0, -hd + ov], [s * (hw - ov), rh - drop - .02, 0]));
  } else if (R.type === 'quatre') {
    const rx = Math.max(hw - hd, 0);
    quad(pos, [-hw, -drop, hd], [hw, -drop, hd], [rx, rh - drop, 0], [-rx, rh - drop, 0]);
    quad(pos, [hw, -drop, -hd], [-hw, -drop, -hd], [-rx, rh - drop, 0], [rx, rh - drop, 0]);
    tri(pos, [hw, -drop, hd], [hw, -drop, -hd], [rx, rh - drop, 0]); tri(pos, [-hw, -drop, -hd], [-hw, -drop, hd], [-rx, rh - drop, 0]);
  } else { // monopente
    quad(pos, [-hw, -drop, hd], [hw, -drop, hd], [hw, rh - drop, -hd], [-hw, rh - drop, -hd]);
    [-1, 1].forEach(s => tri(gp, [s * (hw - ov), 0, hd - ov], [s * (hw - ov), 0, -hd + ov], [s * (hw - ov), rh - 2 * drop, -hd + ov]));
    gp.push(-(hw - ov), 0, -hd + ov, hw - ov, 0, -hd + ov, hw - ov, rh - 2 * drop, -hd + ov, -(hw - ov), 0, -hd + ov, hw - ov, rh - 2 * drop, -hd + ov, -(hw - ov), rh - 2 * drop, -hd + ov);
  }
  const mk = (arr, m, thick) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); boxUV(g); const mm = meshW(g, m, ent); grp.add(mm); return g; };
  if (pos.length) { mk(pos, mat); const under = pos.slice(); for (let i = 1; i < under.length; i += 3) under[i] -= .12; mk(under, getMat('c:#e9e4da|0.9|0')); }
  if (gp.length) mk(gp, gab);
  // gouttière / bandeau
  return grp;
}

// ---------- Clôtures ----------
const FENCES = { piquets: 'Piquets bois', lattes: 'Lattes horizontales', claustra: 'Claustra', metal: 'Grille métal', grillage: 'Grillage', haie: 'Haie', muret: 'Muret pierre', gabion: 'Gabion', bambou: 'Bambou', verre: 'Verre' };
function buildFence(F) {
  const grp = new THREE.Group(), ent = { t: 'fence', id: F.id };
  const L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]), ang = Math.atan2(F.b[1] - F.a[1], F.b[0] - F.a[0]);
  grp.position.set(F.a[0], F.lvl * LVH, F.a[1]); grp.rotation.y = -ang;
  const H = F.h || 1.2, st = F.style, n = Math.max(1, Math.ceil(L / 2)), sp = L / n;
  const wood = getMat(F.mat || ({ piquets: 'c:#f2f2f0|0.6|0', lattes: 't:hinoki_planks', claustra: 't:smoked_walnut_veneer', metal: 'c:#1c1c1c|0.5|0.7', grillage: 'c:#2f4a35|0.5|0.6', haie: 'hedge:#4f7a3a', muret: 't:stone_wall', gabion: 'c:#8c8a84|0.9|0', bambou: 'c:#b59a5a|0.6|0', verre: 'glass' })[st]);
  const post = getMat(st === 'verre' || st === 'grillage' || st === 'metal' ? 'c:#1c1c1c|0.5|0.7' : st === 'piquets' ? 'c:#f2f2f0|0.6|0' : 't:smoked_walnut_veneer');
  const add = (geo, m) => { const mm = meshW(boxUV(geo), m, ent); grp.add(mm); return mm; };
  const box = (m, w, h, d, x, y, z) => add(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), m);
  if (st === 'haie') { const g = new THREE.BoxGeometry(L + .3, H, .6, Math.round(L * 8), Math.round(H * 8), 5); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = (hash3(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50), 7) - .5) * .08; p.setXYZ(i, x + q, y + q, z + q); } g.computeVertexNormals(); g.translate(L / 2, H / 2, 0); boxUV(g); const mm = meshW(g, wood, ent); grp.add(mm); return grp; }
  if (st === 'muret') { box(wood, L + .3, H, .3, L / 2, 0, 0); box(getMat('t:stone_tiles'), L + .36, .06, .36, L / 2, H, 0); return grp; }
  if (st === 'gabion') { box(getMat('t:stone_wall|#cfcac0'), L + .3, H, .4, L / 2, 0, 0); const m = getMat('c:#7d8a96|0.4|1'); for (let i = 0; i <= Math.round(L / .1); i++) box(m, .006, H, .41, i * L / Math.round(L / .1), 0, 0); return grp; }
  for (let i = 0; i <= n; i++) box(post, .09, H + .05, .09, i * sp, 0, 0);
  if (st === 'piquets') { for (let x = .08; x < L; x += .14) { box(wood, .08, H - .1, .025, x, 0, .05); const tip = new THREE.ConeGeometry(.057, .1, 4); tip.rotateY(Math.PI / 4); tip.scale(1, 1, .3); tip.translate(x, H - .05, .05); add(tip, wood); } [.25, H - .3].forEach(y => box(wood, L, .07, .025, L / 2, y, .025)); }
  else if (st === 'lattes') { const k = Math.floor(H / .13); for (let j = 0; j < k; j++) box(wood, L, .11, .025, L / 2, .03 + j * .13, .05); }
  else if (st === 'claustra') { for (let x = .05; x < L; x += .1) box(wood, .045, H, .045, x, 0, .05); box(wood, L, .05, .09, L / 2, H - .05, 0); }
  else if (st === 'metal') { for (let x = .06; x < L; x += .12) { const g = new THREE.CylinderGeometry(.009, .009, H - .05, 6); g.translate(x, (H - .05) / 2, 0); add(g, wood); } [.1, H - .12].forEach(y => box(wood, L, .035, .025, L / 2, y, 0)); }
  else if (st === 'grillage') { const m = new THREE.Mesh(new THREE.PlaneGeometry(L, H - .05), new THREE.MeshStandardMaterial({ color: '#2f4a35', transparent: true, opacity: .35, side: THREE.DoubleSide, roughness: .6, metalness: .4 })); m.position.set(L / 2, H / 2, 0); m.userData.ent = ent; grp.add(m); }
  else if (st === 'bambou') { for (let x = .02; x < L; x += .045) { const g = new THREE.CylinderGeometry(.02, .022, H + hash3(x * 100, 1, 1, 3) * .15, 8); g.translate(x, H / 2, .04); add(g, wood); } }
  else if (st === 'verre') { box(wood, L - .1, H - .05, .015, L / 2, .03, 0); box(post, L, .04, .06, L / 2, H, 0); }
  return grp;
}
