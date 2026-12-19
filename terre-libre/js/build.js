// ===== Terre Libre — construction : pièces de maison sur grille, ateliers, mobilier, collisions =====
'use strict';
const GRID = 3, WALLH = 3;
const BMAT = {};
let FIRE_TEX = null;
function buildMats() {
  const m = (file, o) => new THREE.MeshStandardMaterial(Object.assign({ map: tex(file), roughness: .9 }, o || {}));
  BMAT.rondin = m('pine_bark_d.jpg'); BMAT.bois = m('plank_flooring_02_d.jpg', { roughness: .8 }); BMAT.planche = m('wood_plank_wall_d.jpg');
  BMAT.sombre = m('dark_wooden_planks_d.jpg'); BMAT.pierre = m('stone_wall_d.jpg'); BMAT.dalle = m('cobblestone_floor_01_d.jpg');
  BMAT.brique = m('red_brick_d.jpg'); BMAT.tuile = m('clay_roof_tiles_d.jpg'); BMAT.bardeau = m('roof_slates_02_d.jpg'); BMAT.chaume = m('chaume_d.jpg', { roughness: 1 });
  BMAT.verre = new THREE.MeshStandardMaterial({ color: 0xcfe8f0, roughness: .04, metalness: .1, transparent: true, opacity: .28, envMapIntensity: 2 });
  BMAT.fer = new THREE.MeshStandardMaterial({ color: 0x55585c, metalness: .9, roughness: .4 });
  BMAT.cuivre = new THREE.MeshStandardMaterial({ color: 0xb06a3a, metalness: .9, roughness: .35 });
  BMAT.or = new THREE.MeshStandardMaterial({ color: 0xe9b93a, metalness: 1, roughness: .22 });
  BMAT.tissu = new THREE.MeshStandardMaterial({ color: 0xd8ccb0, roughness: 1 });
  BMAT.rouge = new THREE.MeshStandardMaterial({ color: 0x7a2a28, roughness: 1 });
  BMAT.paille = new THREE.MeshStandardMaterial({ map: tex('chaume_d.jpg'), color: 0xe8d090, roughness: 1 });
  BMAT.terre = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 1 });
  BMAT.cuir = new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: .9, side: THREE.DoubleSide });
  BMAT.braise = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.3, .3) });
  BMAT.ghostOk = new THREE.MeshBasicMaterial({ color: 0x8fe08a, transparent: true, opacity: .35, depthWrite: false });
  BMAT.ghostNo = new THREE.MeshBasicMaterial({ color: 0xe05a4a, transparent: true, opacity: .35, depthWrite: false });
  // flamme : dégradé radial
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(32, 40, 2, 32, 36, 30); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(.25, 'rgba(255,190,80,.9)'); gr.addColorStop(.6, 'rgba(240,90,20,.35)'); gr.addColorStop(1, 'rgba(200,40,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); FIRE_TEX = new THREE.CanvasTexture(cv);
}
// boîte dont les UV suivent la taille réelle (texture à l'échelle du monde)
function wbox(w, h, d, mat, sc) {
  sc = sc || 1.5;
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / sc, uv.getY(i) * dims[f][1] / sc) }
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
}
function cylm(rt, rb, h, mat, seg) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), mat); m.castShadow = true; m.receiveShadow = true; return m }
function flame(s) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: FIRE_TEX, color: new THREE.Color(3.2, 2.2, 1.2), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  sp.scale.set(s, s * 1.5, 1); sp.userData.flame = s; return sp;
}
// murs avec ouvertures : liste de rectangles [x0,x1,y0,y1]
function wallRects(v) {
  if (v === 'porte') return [[-1.5, -.6, 0, 3], [.6, 1.5, 0, 3], [-.6, .6, 2.25, 3]];
  if (v === 'fenetre' || v === 'vitre') return [[-1.5, -.6, 0, 3], [.6, 1.5, 0, 3], [-.6, .6, 0, 1], [-.6, .6, 2.1, 3]];
  return [[-1.5, 1.5, 0, 3]];
}
function wallMesh(def) {
  const g = new THREE.Group(), rects = wallRects(def.v);
  if (def.m === 'rondin') {
    for (let i = 0; i < 9; i++) {
      const y0 = i * .333, yc = y0 + .166;
      for (const [x0, x1, ry0, ry1] of rects) {
        if (yc < ry0 || yc > ry1) continue;
        const L = x1 - x0 + (x0 <= -1.5 ? .25 : 0) + (x1 >= 1.5 ? .25 : 0), cx = (x0 + x1) / 2 + (x0 <= -1.5 ? -.125 : 0) + (x1 >= 1.5 ? .125 : 0);
        const c = cylm(.17, .17, L, BMAT.rondin, 9); c.rotation.z = Math.PI / 2; c.position.set(cx, yc, 0); g.add(c);
      }
    }
  } else {
    const mat = BMAT[def.m] || BMAT.planche;
    for (const [x0, x1, y0, y1] of rects) { const b = wbox(x1 - x0, y1 - y0, .26, mat); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); g.add(b) }
  }
  if (def.v === 'vitre' || def.v === 'fenetre') {
    const fr = wbox(1.24, .08, .3, BMAT.sombre); fr.position.set(0, 1.02, 0); g.add(fr);
    const fr2 = fr.clone(); fr2.position.y = 2.08; g.add(fr2);
    if (def.v === 'vitre') { const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.1), BMAT.verre); gl.position.set(0, 1.55, 0); g.add(gl); const mu = wbox(.05, 1.1, .06, BMAT.sombre); mu.position.set(0, 1.55, 0); g.add(mu) }
  }
  if (def.v === 'porte') { const d = wbox(1.1, 2.2, .07, BMAT.sombre, 1); d.position.set(-.55, 1.1, 0); const p = new THREE.Group(); p.position.set(.55, 0, .05); p.add(d); p.rotation.y = -1.25; p.name = 'porte'; g.add(p) }
  return g;
}
// ---- modèle 3D de chaque pièce ----
function pieceMesh(id) {
  const def = BUILD[id], g = new THREE.Group();
  const add = (o, x, y, z) => { o.position.set(x || 0, y || 0, z || 0); g.add(o); return o };
  if (def.t === 'fond') { const d = 2.2; add(wbox(3, d, 3, def.m === 'pierre' ? BMAT.pierre : BMAT.sombre), 0, -d / 2); if (def.m === 'bois') for (const [x, z] of [[-1.35, -1.35], [1.35, -1.35], [-1.35, 1.35], [1.35, 1.35]]) add(cylm(.18, .2, 2.6, BMAT.rondin, 8), x, -1.3, z) }
  else if (def.t === 'sol') add(wbox(3, .18, 3, BMAT[def.m] || BMAT.bois), 0, -.09);
  else if (def.t === 'mur') g.add(wallMesh(def));
  else if (def.t === 'toit') {
    const mat = BMAT[def.m]; const th = def.m === 'chaume' ? .3 : .14;
    const s = wbox(3.5, th, Math.hypot(3, 1.6) + .4, mat, 1.5); s.rotation.x = -Math.atan2(1.6, 3); s.position.set(0, .8 + th / 2, 0); g.add(s);
    // pignons triangulaires
    const sh = new THREE.Shape(); sh.moveTo(-1.5, 0); sh.lineTo(1.5, 0); sh.lineTo(1.5, 1.6); sh.lineTo(-1.5, 0);
    const tg = new THREE.ShapeGeometry(sh); const gm = def.m === 'tuile' ? BMAT.brique : def.m === 'chaume' ? BMAT.rondin : BMAT.planche;
    for (const x of [-1.5, 1.5]) { const t = new THREE.Mesh(tg, gm); t.rotation.y = Math.PI / 2 * (x < 0 ? 1 : -1); t.position.x = x; t.material = gm.clone(); t.material.side = THREE.DoubleSide; t.castShadow = true; t.rotation.y = Math.PI / 2; t.scale.z = 1; const p = new THREE.Group(); p.add(t); t.position.set(0, 0, 0); t.rotation.set(0, -Math.PI / 2, 0); p.position.x = x; g.add(p) }
  }
  else if (def.t === 'esc') { const mat = BMAT[def.m] || BMAT.bois; for (let i = 0; i < 10; i++) add(wbox(1.4, .3, .3, mat), 0, i * .3 + .15, -1.35 + i * .3) ; add(wbox(.1, 3, 3, BMAT.sombre), -.75, 1.5 - .75, 0).scale.y = .5 }
  else {
    switch (id) {
      case 'feu': {
        for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; const r = add(new THREE.Mesh(MODELS.caillou, MAT.rock), Math.cos(a) * .55, .05, Math.sin(a) * .55); r.scale.setScalar(.16); r.castShadow = true }
        for (let i = 0; i < 4; i++) { const l = add(cylm(.06, .07, .9, BMAT.rondin, 6), 0, .2, 0); l.rotation.set(.9, i * 1.57, 0) }
        add(new THREE.Mesh(new THREE.CircleGeometry(.35, 12), BMAT.braise), 0, .04, 0).rotation.x = -Math.PI / 2;
        add(flame(1.0), 0, .55, 0); add(flame(.7), .12, .45, .08); g.userData.light = 1; g.userData.heat = 1; break }
      case 'etabli': { add(wbox(1.8, .12, .8, BMAT.bois), 0, .9); for (const [x, z] of [[-.8, -.32], [.8, -.32], [-.8, .32], [.8, .32]]) add(wbox(.1, .9, .1, BMAT.sombre), x, .45, z); const t = makeHeld('hacheSilex'); t.rotation.z = 1.57; add(t, .3, 1.0, 0); add(wbox(.5, .05, .3, BMAT.planche), -.4, .99, 0); break }
      case 'four': { const d = add(new THREE.Mesh(new THREE.SphereGeometry(.95, 16, 10, 0, 6.29, 0, 1.57), BMAT.pierre), 0, .4); d.castShadow = true; add(wbox(1.9, .4, 1.9, BMAT.pierre), 0, .2); add(new THREE.Mesh(new THREE.CircleGeometry(.3, 12), BMAT.braise), 0, .7, .93); add(cylm(.15, .18, .8, BMAT.pierre), 0, 1.5, -.2); add(flame(.5), 0, .7, .8); g.userData.light = .7; g.userData.heat = .7; break }
      case 'tannerie': { for (const x of [-1, 1]) add(cylm(.06, .07, 2, BMAT.rondin, 6), x, 1); const b = add(cylm(.05, .05, 2.1, BMAT.rondin, 6), 0, 1.9); b.rotation.z = 1.57; const h = add(new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.3), BMAT.cuir), 0, 1.2, 0); h.castShadow = true; break }
      case 'metier': { for (const x of [-.7, .7]) add(wbox(.1, 1.5, .1, BMAT.sombre), x, .75); for (const y of [.5, 1.4]) add(wbox(1.5, .08, .08, BMAT.sombre), 0, y); add(new THREE.Mesh(new THREE.PlaneGeometry(1.3, .85), BMAT.tissu), 0, .95, 0).material.side = THREE.DoubleSide; add(wbox(1.5, .08, .7, BMAT.bois), 0, .55, .35); break }
      case 'chaudron': { const p = add(new THREE.Mesh(new THREE.SphereGeometry(.45, 16, 10, 0, 6.29, 1.2, 1.94), BMAT.cuivre), 0, .7); p.castShadow = true; for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28; const l = add(cylm(.03, .03, 1.6, BMAT.rondin, 5), Math.cos(a) * .45, .75, Math.sin(a) * .45); l.rotation.set(Math.sin(a) * .25, 0, -Math.cos(a) * .25) } add(new THREE.Mesh(new THREE.CircleGeometry(.3, 10), BMAT.braise), 0, .03, 0).rotation.x = -1.57; add(flame(.6), 0, .3, 0); g.userData.light = .5; break }
      case 'enclume': { add(cylm(.35, .4, .6, BMAT.rondin), 0, .3); add(wbox(.7, .2, .3, BMAT.fer), 0, .75); add(wbox(.3, .15, .22, BMAT.fer), 0, .62); const h = add(new THREE.Mesh(new THREE.ConeGeometry(.12, .35, 6), BMAT.fer), .5, .75); h.rotation.z = -1.57; break }
      case 'fourneau': { add(wbox(1.8, 2.2, 1.8, BMAT.brique), 0, 1.1); add(wbox(1.0, 2, 1.0, BMAT.brique), 0, 3.2); add(new THREE.Mesh(new THREE.PlaneGeometry(.7, .6), BMAT.braise), 0, .6, .91); add(flame(.8), 0, .7, .95); g.userData.light = 1; g.userData.heat = 1; break }
      case 'litPaille': { add(wbox(1.1, .25, 2.1, BMAT.paille), 0, .12); add(wbox(.5, .12, .3, BMAT.tissu), 0, .3, -.8); break }
      case 'lit': { add(wbox(1.3, .35, 2.2, BMAT.sombre), 0, .18); add(wbox(1.2, .2, 2.05, BMAT.tissu), 0, .45); add(wbox(1.22, .06, 1.3, BMAT.rouge), 0, .57, .35); add(wbox(.6, .14, .35, BMAT.tissu), 0, .6, -.75); add(wbox(1.3, 1, .1, BMAT.sombre), 0, .5, -1.1); break }
      case 'coffre': { add(wbox(1, .55, .6, BMAT.sombre), 0, .28); const l = add(new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, 1, 12, 1, false, 0, Math.PI), BMAT.sombre), 0, .55); l.rotation.z = 1.57; l.castShadow = true; for (const x of [-.35, .35]) add(wbox(.06, .6, .62, BMAT.fer), x, .45); break }
      case 'table': { add(wbox(1.6, .08, .9, BMAT.bois), 0, .78); for (const [x, z] of [[-.7, -.35], [.7, -.35], [-.7, .35], [.7, .35]]) add(wbox(.08, .76, .08, BMAT.sombre), x, .38, z); break }
      case 'chaise': { add(wbox(.5, .06, .5, BMAT.bois), 0, .47); for (const [x, z] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) add(wbox(.05, .46, .05, BMAT.sombre), x, .23, z); add(wbox(.5, .55, .05, BMAT.bois), 0, .78, -.22); break }
      case 'torche': { add(cylm(.04, .05, 1.6, BMAT.rondin, 6), 0, .8); add(cylm(.08, .05, .2, BMAT.cuir, 6), 0, 1.6); add(flame(.55), 0, 1.85); g.userData.light = .6; g.userData.heat = .3; break }
      case 'lanterne': { add(cylm(.04, .05, 1.8, BMAT.fer, 6), 0, .9); add(wbox(.25, .35, .25, BMAT.verre), 0, 1.95); add(wbox(.3, .04, .3, BMAT.fer), 0, 2.15); add(flame(.3), 0, 1.95); g.userData.light = .8; break }
      case 'tapis': { const t = add(wbox(2, .02, 1.3, BMAT.rouge), 0, .01); t.castShadow = false; break }
      case 'cheminee': { add(wbox(2, 1.4, .9, BMAT.pierre), 0, .7); add(wbox(1.1, 2.2, .7, BMAT.pierre), 0, 2.5, -.1); const ins = add(wbox(1.1, .8, .5, BMAT.terre), 0, .45, .25); ins.castShadow = false; add(flame(.8), 0, .5, .3); g.userData.light = 1; g.userData.heat = 1; break }
      case 'etagere': { for (const y of [.02, .6, 1.2, 1.8]) add(wbox(1.4, .05, .35, BMAT.bois), 0, y); for (const x of [-.68, .68]) add(wbox(.05, 1.85, .35, BMAT.sombre), x, .92); break }
      case 'potager': { add(wbox(2, .35, 1.2, BMAT.planche), 0, .17); const s = add(wbox(1.85, .05, 1.05, BMAT.terre), 0, .33); s.name = 'sol'; const pl = new THREE.Group(); pl.name = 'plants'; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(MODELS.plante, MAT.fern); m.position.set(-.6 + (i % 3) * .6, .35, i < 3 ? -.25 : .25); pl.add(m) } g.add(pl); break }
      case 'cloture': { for (const x of [-1.4, 0, 1.4]) add(cylm(.05, .06, 1.1, BMAT.rondin, 6), x, .55); for (const y of [.4, .85]) { const r = add(cylm(.035, .035, 3, BMAT.rondin, 5), 0, y); r.rotation.z = 1.57 } break }
      case 'ruche': { add(wbox(.6, .8, .5, BMAT.planche), 0, .6); add(wbox(.7, .06, .6, BMAT.sombre), 0, 1.03); for (const x of [-.25, .25]) add(wbox(.06, .2, .06, BMAT.sombre), x, .1); break }
      case 'statue': { add(wbox(1, .8, 1, BMAT.pierre), 0, .4); const b = add(new THREE.Mesh(new THREE.CapsuleGeometry(.25, .8, 4, 12), BMAT.or), 0, 1.55); b.castShadow = true; const h = add(new THREE.Mesh(new THREE.SphereGeometry(.2, 14, 10), BMAT.or), 0, 2.3); h.castShadow = true; const a = add(cylm(.06, .06, .9, BMAT.or), .35, 1.9); a.rotation.z = -.6; break }
    }
  }
  g.traverse(o => { if (o.isMesh && !o.material.transparent && o.material !== BMAT.braise) { o.castShadow = o.castShadow !== false; o.receiveShadow = true } });
  return g;
}

/* ---------- données de placement ---------- */
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // r : 0=+z, 1=+x, 2=-z, 3=-x
const BS = { list: [], meshes: new Map(), walls: [], surf: [], circles: [], emit: [] };
function cellOf(x, z) { return [Math.floor(x / GRID), Math.floor(z / GRID)] }
function cellCenter(gx, gz) { return [(gx + .5) * GRID, (gz + .5) * GRID] }
function pieceTransform(p) {
  const def = BUILD[p.t], o = new THREE.Object3D();
  if (def.t === 'mur') { const [dx, dz] = DIRS[p.r]; o.position.set(p.x + dx * 1.5, p.y, p.z + dz * 1.5); o.rotation.y = p.r % 2 ? Math.PI / 2 : 0 }
  else { o.position.set(p.x, p.y, p.z); o.rotation.y = p.r * Math.PI / 2 }
  return o;
}
function addPieceMesh(p, scene) {
  const g = pieceMesh(p.t); const o = pieceTransform(p);
  g.position.copy(o.position); g.rotation.copy(o.rotation);
  scene.add(g); BS.meshes.set(p, g);
  if (g.userData.light) BS.emit.push({ p, x: p.x, y: p.y + 1, z: p.z, pow: g.userData.light, heat: g.userData.heat || 0, g });
  return g;
}
// zones de collision et de marche
function rebuildColliders() {
  BS.walls = []; BS.surf = []; BS.circles = [];
  for (const p of BS.list) {
    const def = BUILD[p.t];
    if (def.t === 'fond' || def.t === 'sol') BS.surf.push({ x0: p.x - 1.5, x1: p.x + 1.5, z0: p.z - 1.5, z1: p.z + 1.5, y: p.y });
    else if (def.t === 'esc') BS.surf.push({ x0: p.x - .7, x1: p.x + .7, z0: p.z - 1.5, z1: p.z + 1.5, y: p.y, ramp: p.r, cx: p.x, cz: p.z, rot: true });
    else if (def.t === 'mur') {
      const [dx, dz] = DIRS[p.r], cx = p.x + dx * 1.5, cz = p.z + dz * 1.5, along = p.r % 2 === 0;
      for (const [a0, a1, y0, y1] of wallRects(def.v)) {
        if (def.v && y0 > 1.9) continue; // linteau au-dessus de la tête
        const c = (a0 + a1) / 2, hl = (a1 - a0) / 2;
        // le mur est orienté le long de x quand r est pair
        if (along) BS.walls.push({ x: cx + c, z: cz, hx: hl, hz: .16, y0: p.y + y0, y1: p.y + Math.max(y1, 3) });
        else BS.walls.push({ x: cx, z: cz - c, hx: .16, hz: hl, y0: p.y + y0, y1: p.y + Math.max(y1, 3) });
      }
    } else if (def.t === 'objet') {
      const r = { feu: .45, etabli: .9, four: 1.0, tannerie: .8, metier: .8, chaudron: .5, enclume: .45, fourneau: 1.1, lit: .9, litPaille: .7, coffre: .5, table: .8, chaise: .3, torche: .15, lanterne: .15, cheminee: 1.0, etagere: .6, potager: .9, cloture: .2, ruche: .4, statue: .6 }[p.t];
      if (r) BS.circles.push({ x: p.x, z: p.z, r, y0: p.y, y1: p.y + 2 });
    }
  }
}
// hauteur du sol construit sous un point (fondations, planchers, escaliers)
function buildGround(x, z, yFeet) {
  let best = -1e9;
  for (const s of BS.surf) {
    if (s.ramp !== undefined) {
      // repère local de l'escalier
      const [dx, dz] = DIRS[s.ramp];
      const lx = x - s.cx, lz = z - s.cz;
      const along = lx * dx + lz * dz, side = lx * dz - lz * dx;
      if (Math.abs(along) > 1.5 || Math.abs(side) > .75) continue;
      const top = s.y + clamp((along + 1.5) / 3, 0, 1) * 3;
      if (top <= yFeet + .7 && top > best) best = top;
      continue;
    }
    if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
    if (s.y <= yFeet + .7 && s.y > best) best = s.y;
  }
  return best;
}
// repousse un cercle hors des murs/objets
function pushOut(pos, rad, yFeet) {
  for (const w of BS.walls) {
    if (yFeet + 1.7 < w.y0 || yFeet > w.y1 - .1) continue;
    const dx = pos.x - w.x, dz = pos.z - w.z;
    const cx = clamp(dx, -w.hx, w.hx), cz = clamp(dz, -w.hz, w.hz);
    const ex = dx - cx, ez = dz - cz, d2 = ex * ex + ez * ez;
    if (d2 < rad * rad) {
      if (d2 > 1e-6) { const d = Math.sqrt(d2), k = (rad - d) / d; pos.x += ex * k; pos.z += ez * k }
      else { if (w.hx - Math.abs(dx) < w.hz - Math.abs(dz)) pos.x = w.x + Math.sign(dx || 1) * (w.hx + rad); else pos.z = w.z + Math.sign(dz || 1) * (w.hz + rad) }
    }
  }
  for (const c of BS.circles) {
    if (yFeet + 1.7 < c.y0 || yFeet > c.y1) continue;
    const dx = pos.x - c.x, dz = pos.z - c.z, d = Math.hypot(dx, dz), m = c.r + rad;
    if (d < m && d > 1e-4) { pos.x = c.x + dx / d * m; pos.z = c.z + dz / d * m }
  }
}
function piecesInCell(gx, gz) { const [cx, cz] = cellCenter(gx, gz); return BS.list.filter(p => Math.abs(p.x - cx) < .01 && Math.abs(p.z - cz) < .01) }
// fondation dans la cellule ?
function cellBase(gx, gz) {
  const f = piecesInCell(gx, gz).filter(p => BUILD[p.t].t === 'fond');
  if (f.length) return f[0].y;
  return null;
}
function groundMaxCell(gx, gz) {
  const [cx, cz] = cellCenter(gx, gz); let m = -1e9;
  for (const [a, b] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4], [0, 0]]) m = Math.max(m, groundAt(cx + a, cz + b));
  return m;
}
// calcule la position d'une pièce visée depuis le joueur
function placementFor(id, px, pz, yaw, level, rot, pFeet) {
  const def = BUILD[id];
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  if (def.t === 'objet') {
    const x = Math.round((px + fx * 2.4) * 4) / 4, z = Math.round((pz + fz * 2.4) * 4) / 4;
    const gb = buildGround(x, z, pFeet + .5);
    const y = Math.max(groundAt(x, z), gb);
    return { t: id, x, y, z, r: rot & 3 };
  }
  const ax = px + fx * (def.t === 'mur' ? 2.2 : 3.4), az = pz + fz * (def.t === 'mur' ? 2.2 : 3.4);
  const [gx, gz] = cellOf(ax, az), [cx, cz] = cellCenter(gx, gz);
  let r = rot & 3;
  if (def.t === 'fond') {
    let top = Math.ceil((groundMaxCell(gx, gz) + .2) * 4) / 4;
    // aligne sur les fondations voisines
    for (const [dx, dz] of DIRS) { const b = cellBase(gx + dx, gz + dz); if (b !== null && Math.abs(b - top) < 1.6) { top = b; break } }
    return { t: id, x: cx, y: top, z: cz, r: 0 };
  }
  const base = cellBase(gx, gz);
  const y0 = (base !== null ? base : Math.ceil(groundMaxCell(gx, gz) * 4) / 4) + level * WALLH;
  if (def.t === 'mur') {
    // côté de la cellule le plus proche du joueur, puis rotation manuelle
    const dxp = px - cx, dzp = pz - cz;
    let side = Math.abs(dxp) > Math.abs(dzp) ? (dxp > 0 ? 1 : 3) : (dzp > 0 ? 0 : 2);
    side = (side + rot) & 3;
    return { t: id, x: cx, y: y0, z: cz, r: side };
  }
  if (def.t === 'sol') return { t: id, x: cx, y: level === 0 && base === null ? y0 + .18 : (level === 0 ? y0 + .01 : y0), z: cz, r: 0 };
  if (def.t === 'toit') return { t: id, x: cx, y: y0 + WALLH, z: cz, r };
  if (def.t === 'esc') return { t: id, x: cx, y: y0, z: cz, r };
  return { t: id, x: cx, y: y0, z: cz, r };
}
function samePlace(a, b) {
  const ta = BUILD[a.t].t, tb = BUILD[b.t].t;
  const cls = t => t === 'fond' || t === 'sol' ? 'floor' : t;
  if (cls(ta) !== cls(tb) || ta === 'objet') return false;
  if (Math.abs(a.x - b.x) > .01 || Math.abs(a.z - b.z) > .01 || Math.abs(a.y - b.y) > .3) return false;
  if (ta === 'mur') return a.r === b.r;
  return true;
}
