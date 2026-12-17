// ===== Maison Infinie — générateurs procéduraux (catalogue infini) =====
'use strict';
const STY = {
  moderne: { n: 'Moderne', wood: ['t:white_oak_veneer', 't:black_walnut_veneer_01', 't:smoked_walnut_veneer', 't:oak_veneer_01'], fabc: ['#d9d4cc', '#8a8f94', '#3b4a5a', '#c9c2b6', '#2d2f33', '#a39e93', '#e9e5de'], met: ['c:#1c1c1c|0.5|0.7', 'c:#b9bcbf|0.35|1', 'c:#eeeeee|0.08|1'], stone: ['t:marble_01', 't:terrazzo_tiles', 't:granite_tile', 't:concrete_floor'], col: ['#f4f1ea', '#1d1d1c', '#8e8578', '#d9d2c3', '#3a3835', '#b5aa98'], fab: ['rough_linen', 'velour_velvet', 'denim_fabric'] },
  scandinave: { n: 'Scandinave', wood: ['t:white_oak_veneer', 't:oak_veneer_01', 't:hinoki_planks'], fabc: ['#ece7df', '#cfc8bc', '#9aa5a0', '#d8c3a5', '#b9c8a5', '#f0d7cf', '#7f8a8f'], met: ['c:#1c1c1c|0.5|0.7', 'c:#f2f2f0|0.45|0.3', 'c:#c9a45c|0.28|1'], stone: ['t:terrazzo_tiles', 't:marble_01'], col: ['#ffffff', '#f4f1ea', '#dfe6d3', '#d6e2e5', '#e8d9c4', '#b9c8a5'], fab: ['rough_linen', 'denim_fabric', 'quatrefoil_jacquard_fabric'] },
  industriel: { n: 'Industriel', wood: ['t:dark_wooden_planks', 't:smoked_walnut_veneer', 't:plank_flooring_02', 't:black_walnut_veneer_01'], fabc: ['#5f5a52', '#3a3835', '#8c6a1c', '#6e3b26', '#24414f', '#9b5b3a'], met: ['c:#1c1c1c|0.5|0.7', 't:rusty_metal', 't:metal_plate', 'c:#b8734a|0.3|1'], stone: ['t:concrete_floor', 't:concrete_wall_008', 't:patterned_slate_tiles'], col: ['#3a3835', '#5f5a52', '#1d1d1c', '#6e3b26', '#34503a'], fab: ['denim_fabric', 'rough_linen'], leather: 1 },
  luxe: { n: 'Luxe', wood: ['t:rosewood_veneer1', 't:lacquered_cherry_wood', 't:black_walnut_veneer_01'], fabc: ['#1f3529', '#22244a', '#6d2620', '#d9b36a', '#e9e4da', '#3f6676', '#5d2f52', '#c9bfae'], met: ['c:#c9a45c|0.28|1', 'c:#d9b36a|0.18|1', 'c:#eeeeee|0.08|1', 'c:#5a4632|0.4|1'], stone: ['t:marble_01', 't:marble_tiles', 't:granite_tile'], col: ['#1d1d1c', '#22244a', '#1f3529', '#e9e4da', '#6d2620'], fab: ['velour_velvet', 'quatrefoil_jacquard_fabric', 'velour_velvet'], leather: 1 },
  rustique: { n: 'Rustique', wood: ['t:wood_floor', 't:dark_wooden_planks', 't:oak_veneer_01', 't:plank_flooring_02', 't:lacquered_cherry_wood'], fabc: ['#e8d9c4', '#c08a5a', '#8ba27a', '#a2402f', '#efe5d2', '#5c7752'], met: ['c:#1c1c1c|0.5|0.7', 'c:#5a4632|0.4|1', 'c:#b8734a|0.3|1'], stone: ['t:stone_tiles', 't:terracotta_floor_tiles', 't:stone_wall'], col: ['#e8d9c4', '#c9bfae', '#8ba27a', '#6e3b26', '#f3e3b3'], fab: ['rough_linen', 'fabric_pattern_05', 'quatrefoil_jacquard_fabric'], leather: 1 },
  japandi: { n: 'Japandi', wood: ['t:hinoki_planks', 't:white_oak_veneer', 't:smoked_walnut_veneer', 't:black_walnut_veneer_01'], fabc: ['#e9e5de', '#c9c2b6', '#8e8578', '#5f5a52', '#b5aa98', '#3a3835'], met: ['c:#1c1c1c|0.5|0.7', 'c:#5a4632|0.4|1'], stone: ['t:concrete_floor', 't:patterned_slate_tiles', 't:terrazzo_tiles'], col: ['#e9e4da', '#c9bfae', '#5f5a52', '#1d1d1c', '#8e8578'], fab: ['rough_linen', 'rough_linen', 'denim_fabric'] },
  boheme: { n: 'Bohème', wood: ['t:oak_veneer_01', 't:hinoki_planks', 't:lacquered_cherry_wood', 't:rosewood_veneer1'], fabc: ['#c96f4a', '#e7c35a', '#c76b55', '#5c7752', '#efe1c8', '#cfa5bf', '#2f6b5f', '#d48c5c'], met: ['c:#c9a45c|0.28|1', 'c:#b8734a|0.3|1', 'c:#1c1c1c|0.5|0.7'], stone: ['t:terracotta_floor_tiles', 't:terrazzo_tiles', 't:rounded_square_tiled_wall'], col: ['#c96f4a', '#e7c35a', '#2f6b5f', '#efe1c8', '#f2c4a5'], fab: ['fabric_pattern_05', 'quatrefoil_jacquard_fabric', 'rough_linen', 'velour_velvet'] },
};
const STYKEYS = Object.keys(STY);

function pickKind(kind, r, S) {
  switch (kind) {
    case 'wood': return r.p(S.wood);
    case 'fab': { const f = r.p(S.fab), c = r.p(S.fabc); return 't:' + f + '|' + c; }
    case 'fab2': { const c = r.p([...S.fabc, ...PAINTS.slice(10, 50)]); return 't:' + r.p(['rough_linen', 'velour_velvet', 'denim_fabric']) + '|' + c; }
    case 'leather': return r.p(['t:brown_leather', 't:leather_white', 't:leather_red_02', 't:brown_leather|#8a5a3a', 't:leather_white|' + r.p(S.fabc)]);
    case 'seat': return S.leather && r.b(.35) ? pickKind('leather', r, S) : pickKind('fab', r, S);
    case 'met': return r.p(S.met);
    case 'stone': return r.p(S.stone);
    case 'paint': return 'c:' + r.p(S.col) + '|0.55|0';
    case 'lacq': return 'c:' + r.p([...S.col, ...S.fabc]) + '|0.22|0';
    case 'woodpaint': return r.b(.55) ? r.p(S.wood) : 'c:' + r.p([...S.col, ...S.fabc]) + '|0.4|0';
    case 'glass': return 'glass';
    case 'shade': return 'shade:' + r.p(['#f4efe6', '#ffffff', '#ece2cf', '#d9c8a8', ...S.fabc]);
    case 'bulb': return 'bulb:#ffd59a';
    case 'opal': return 'glassF';
    case 'ceramic': return 'c:' + r.p(['#f4f1ea', '#ffffff', '#1d1d1c', '#c96f4a', '#8ba27a', '#6f97a5', '#d8b98f', '#e8d9c4', '#5f5a52', ...S.fabc]) + '|0.3|0';
    case 'terracotta': return r.p(['c:#b8653f|0.85|0', 'c:#c9784e|0.85|0', 'c:#e9e4da|0.8|0', 'c:#3a3835|0.6|0', 'c:#d9d2c3|0.75|0', 'c:#8a8f94|0.7|0']);
    case 'leaf': return 'f:' + r.p(LEAFC);
    case 'leafcard': return 'lc:' + r.p(LEAFC);
    case 'autumn': return 'lc:' + r.p(AUTUMN);
    case 'blossom': return 'lc:' + r.p(['#ffd1dc', '#ffb3c7', '#ffffff', '#f6c1e0', '#ffe7ef']) + '|p';
    case 'olive': return 'lc:' + r.p(['#9aa88a', '#8d9c7c', '#a3b092']) + '|n';
    case 'needles': return 'hedge:' + r.p(['#2f5a2e', '#3f6b34', '#355c3a', '#4a6e3c']);
    case 'hedgeleaf': return 'hedge:' + r.p(LEAFC);
    case 'bark': return r.p(['t:bark_brown_02', 't:bark_brown_02', 't:bark_willow']);
    case 'pinebark': return 't:pine_bark';
    case 'sakurabark': return 't:sakura_bark';
    case 'palmbark': return 't:palm_tree_bark';
    case 'narrowleaf': return 'lc:' + r.p(['#8fa06c', '#7f945f', '#9aa978']) + '|n';
    case 'conifer': return 'lc:' + r.p(['#2e5e2c', '#244f38', '#5f9e2c', '#72b032', '#356a30']) + '|c';
    case 'flower': return 'f:' + r.p(FLOWERC);
    case 'white': return 'c:#f7f6f2|0.35|0';
    case 'sheet': return 't:rough_linen|' + r.p(['#ffffff', '#f4f1ea', '#e9e4da', '#d6e2e5', '#dfe6d3', '#f0d7cf', '#c9c2b6']);
    case 'duvet': return 't:' + r.p(['rough_linen', 'rough_linen', 'quatrefoil_jacquard_fabric', 'velour_velvet']) + '|' + r.p([...S.fabc, '#ffffff', '#f4f1ea']);
    case 'book': return 'c:' + r.p(PAINTS) + '|0.7|0';
    case 'rug': return 'rug:' + r.i(1, 1e6);
    case 'art': return 'art:' + r.i(1, 1e6);
    case 'outdoor': return r.p(['t:hinoki_planks', 't:oak_veneer_01', 't:wood_floor_deck', 'c:#1c1c1c|0.5|0.7', 'c:#f2f2f0|0.45|0.3', 'c:#3c4a3c|0.5|0.7', 't:rusty_metal']);
    case 'cushion': return 't:' + r.p(['rough_linen', 'denim_fabric']) + '|' + r.p(['#efe5d2', '#ffffff', '#d9d2c3', '#2f6b5f', '#c96f4a', '#24414f', '#e7c35a', '#8a8f94']);
    case 'tile': return r.p(['t:long_white_tiles', 't:rounded_square_tiled_wall', 't:square_tiled_wall', 't:marble_tiles']);
    case 'water': return 'water';
    case 'roof': return r.p(['t:clay_roof_tiles', 't:grey_roof_tiles', 't:roof_slates_02']);
    case 'plank': return r.p(['t:wood_plank_wall', 't:hinoki_planks', 't:dark_wooden_planks', 't:wood_plank_wall|#a8c4cc', 't:wood_plank_wall|#c76b55', 't:wood_plank_wall|#dfe6d3']);
    case 'rock': return r.p(['c:#8c8a84|0.9|0', 'c:#a59f94|0.9|0', 'c:#6f6d68|0.9|0', 't:stone_tiles']);
    case 'soil': return 'c:#4a3526|1|0';
    case 'mirror': return 'mirror';
    case 'screen': return 'screen';
    case 'fire': return 'fire';
    case 'birch': return 'birch';
    default: return 'c:#bbbbbb|0.6|0';
  }
}

// ---------- Fabrique de pièces ----------
function makeP(g, r, rm, S, mats, slots) {
  const handles = {};
  const P = {
    r, S, lights: [],
    f: r.f, i: r.i, p: r.p, b: r.b,
    M(slot, kind) {
      if (handles[slot]) return handles[slot];
      const def = pickKind(kind, rm, S), key = mats[slot] || def;
      slots[slot] = { key, kind, def };
      return handles[slot] = { m: getMat(key), s: slot, k: key };
    },
    add(geo, h, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, uv = true) {
      if (uv) boxUV(geo);
      const m = new THREE.Mesh(geo, h.m); m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
      m.castShadow = true; m.receiveShadow = true; m.userData.slot = h.s; g.add(m); return m;
    },
    box(h, w, ht, d, x = 0, y = 0, z = 0, ry = 0) { const geo = new THREE.BoxGeometry(w, ht, d); return P.add(geo, h, x, y + ht / 2, z, 0, ry, 0); },
    rbox(h, w, ht, d, rad, x = 0, y = 0, z = 0, ry = 0, rx = 0) { return P.add(rboxGeo(w, ht, d, rad), h, x, y + ht / 2, z, rx, ry, 0); },
    cyl(h, rt, rb, ht, x = 0, y = 0, z = 0, seg = 24, rx = 0, rz = 0, ry = 0) { const geo = new THREE.CylinderGeometry(rt, rb, ht, seg); geo.translate(0, ht / 2, 0); return P.add(geo, h, x, y, z, rx, ry, rz); },
    sph(h, rad, x, y, z, sx = 1, sy = 1, sz = 1, seg = 24) { const m = P.add(new THREE.SphereGeometry(rad, seg, Math.max(8, seg * .7 | 0)), h, x, y, z); m.scale.set(sx, sy, sz); return m; },
    lathe(h, pts, x = 0, y = 0, z = 0, seg = 40) { const geo = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], .0005), p[1])), seg); return P.add(geo, h, x, y, z); },
    tor(h, R, tube, arc, x, y, z, rx = 0, ry = 0, rz = 0) { return P.add(new THREE.TorusGeometry(R, tube, 12, 48, arc), h, x, y, z, rx, ry, rz); },
    tube(h, pts, rad, seg = 32, rs = 10) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); return P.add(new THREE.TubeGeometry(c, seg, rad, rs, false), h); },
    rod(h, a, b, rad, seg = 10) { // cylindre entre deux points
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
      const geo = new THREE.CylinderGeometry(rad, rad, L, seg); geo.translate(0, L / 2, 0); boxUV(geo);
      const m = new THREE.Mesh(geo, h.m); m.position.copy(A); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
      m.castShadow = m.receiveShadow = true; m.userData.slot = h.s; g.add(m); return m;
    },
    cards(h, rad, x, y, z, seed, n = 7, core = true) { // touffe de rameaux autour d'un centre
      const rr = rng(seed), cs = [];
      for (let i = 0; i < n * 2; i++) { const d = new THREE.Vector3(rr.f(-1, 1), rr.f(-.6, 1), rr.f(-1, 1)).normalize(), p = d.clone().multiplyScalar(rad * rr.f(.05, .45));
        const nn = new THREE.Vector3(rr.f(-1, 1), rr.f(-1, 1), rr.f(-1, 1)); cs.push([x + p.x, y + p.y, z + p.z, d.x, d.y + .25, d.z, nn.x, nn.y, nn.z, rad * rr.f(1, 1.35), d.x, d.y + .35, d.z, rr.i(0, 3)]); }
      const m = P.add(cardsGeo(cs), h, 0, 0, 0, 0, 0, 0, false); return m;
    },
    blob(h, rad, x, y, z, seed, rough = .22, sx = 1, sy = 1, sz = 1, det = 2) { const m = P.add(blobGeo(rad, seed, rough, det), h, x, y, z, 0, 0, 0, false); m.scale.set(sx, sy, sz); return m; },
    leaf(h, len, wid, x, y, z, ry, tilt, bend = .3, pointy = .35) { const m = P.add(leafGeo(len, wid, bend, pointy), h, x, y, z, 0, 0, 0, false); m.rotation.order = 'YXZ'; m.rotation.set(tilt, ry, 0); return m; },
    light(x, y, z, color = '#ffcf8a', intensity = 1, dist = 7) { P.lights.push({ x, y, z, color, intensity, dist }); },
    // pieds de meubles
    legs(h, type, w, d, ht, inset = .04, th = .035) {
      const pts = [[-w / 2 + inset, -d / 2 + inset], [w / 2 - inset, -d / 2 + inset], [w / 2 - inset, d / 2 - inset], [-w / 2 + inset, d / 2 - inset]];
      if (type === 'droit') pts.forEach(([x, z]) => P.box(h, th, ht, th, x, 0, z));
      else if (type === 'rond') pts.forEach(([x, z]) => P.cyl(h, th * .55, th * .55, ht, x, 0, z, 16));
      else if (type === 'fuselé') pts.forEach(([x, z]) => P.cyl(h, th * .6, th * .3, ht, x, 0, z, 16));
      else if (type === 'compas') pts.forEach(([x, z]) => P.rod(h, [x * 1.12, 0, z * 1.12], [x * .92, ht, z * .92], th * .45, 12));
      else if (type === 'épingle') pts.forEach(([x, z]) => { const sx = Math.sign(x) * .05; P.rod(h, [x, ht, z], [x - sx * .3, 0, z], .006); P.rod(h, [x - sx, ht, z], [x - sx * .3, 0, z], .006); });
      else if (type === 'luge') [-1, 1].forEach(s => { const x = s * (w / 2 - inset); P.rod(h, [x, 0, -d / 2 + inset], [x, 0, d / 2 - inset], .01); P.rod(h, [x, 0, -d / 2 + inset], [x, ht, -d / 2 + inset], .01); P.rod(h, [x, 0, d / 2 - inset], [x, ht, d / 2 - inset], .01); P.rod(h, [x, ht, -d / 2 + inset], [x, ht, d / 2 - inset], .01); });
      else if (type === 'cadre') [-1, 1].forEach(s => P.box(h, th * .8, ht, d - inset * 2, s * (w / 2 - inset), 0, 0));
      else if (type === 'socle') P.box(h, w - inset * 3, ht, d - inset * 3, 0, 0, 0);
    },
    handle(h, type, x, y, z, w = .12, vertical = false) {
      if (type === 0) P.sph(h, .016, x, y, z + .012, 1, 1, .8, 12);
      else if (type === 1) { if (vertical) P.cyl(h, .007, .007, w, x, y - w / 2, z + .022, 10); else P.cyl(h, .007, .007, w, x - w / 2, y, z + .022, 10, 0, -Math.PI / 2); }
      else if (type === 2) P.box(h, vertical ? .012 : w, vertical ? w : .012, .02, x, y - (vertical ? w / 2 : .006), z + .01);
    },
  };
  return P;
}

const MODELS = ['Sora', 'Nilo', 'Oslo', 'Kyoto', 'Alba', 'Luma', 'Bergen', 'Siena', 'Milo', 'Hana', 'Rio', 'Atlas', 'Iris', 'Lina', 'Orso', 'Vega', 'Nami', 'Tove', 'Elba', 'Kobe', 'Juno', 'Aria', 'Pallas', 'Rimini', 'Ume', 'Fjord', 'Capri', 'Lyra', 'Onda', 'Sami', 'Eden', 'Talia', 'Corfou', 'Nara', 'Anvers', 'Ivo', 'Mesa', 'Rosa', 'Tilde', 'Brume', 'Opale', 'Sable', 'Noa', 'Lou', 'Zéphyr', 'Arles', 'Biarritz', 'Lucca', 'Tokyo', 'Delft'];
const modelName = seed => MODELS[seed % MODELS.length] + (seed % 7 === 0 ? ' II' : seed % 11 === 0 ? ' XL' : '');

// profils d'abat-jour
function shadePts(type, rr, h) {
  if (type === 0) return [[rr, 0], [rr, h]];
  if (type === 1) return [[rr, 0], [rr * .58, h]];
  if (type === 2) return [[rr, 0], [rr * .9, h * .25], [rr * .62, h * .75], [rr * .5, h]];
  const a = []; const n = 14;
  if (type === 3) { for (let i = 0; i <= n; i++) { const t = i / n * Math.PI / 2; a.push([rr * Math.cos(t), h * Math.sin(t)]); } return a; }
  if (type === 4) { const pr = [[1, 0], [.86, .12], [.6, .35], [.45, .6], [.38, .85], [.08, 1]]; return pr.map(([x, y]) => [x * rr, y * h]); }
  for (let i = 0; i <= n; i++) { const t = i / n * Math.PI / 2; a.push([rr * Math.cos(t) * (1 + .15 * Math.sin(t * 2)), h * .55 * Math.sin(t)]); } return a;
}
function vasePts(r, H, R) {
  const k = [[R * r.f(.35, .7), 0], [R * r.f(.6, 1), H * .25], [R, H * r.f(.4, .6)], [R * r.f(.3, .8), H * .8], [R * r.f(.25, .7), H]];
  const c = new THREE.SplineCurve(k.map(p => new THREE.Vector2(p[0], p[1])));
  return [[0, 0], ...c.getPoints(24).map(v => [v.x, v.y])];
}

// ---------- Catalogue ----------
const GEN = {};
const def = (type, name, mount, fn) => GEN[type] = { type, name, mount, fn };

// ===== Luminaires =====
def('lampadaire', 'Lampadaire', 'floor', P => {
  const met = P.M('Structure', 'met'), sh = P.M('Abat-jour', 'shade'), bulb = P.M('Ampoule', 'bulb');
  const v = P.i(0, 4);
  if (v === 0) {
    const H = P.f(1.35, 1.7), base = P.M('Socle', P.b() ? 'stone' : 'met');
    P.cyl(base, .16, .17, .035, 0, 0, 0, 40); P.cyl(met, .011, .011, H, 0, .03, 0, 12);
    const st = P.i(0, 5), sr = P.f(.17, .26), shh = P.f(.24, .36);
    P.lathe(sh, shadePts(st, sr, shh), 0, H - shh * .3, 0); P.sph(bulb, .045, 0, H, 0); P.light(0, H, 0);
  } else if (v === 1) {
    const base = P.M('Socle', 'stone'); P.box(base, .3, .06, .3, 0, 0, 0);
    const R = P.f(1, 1.35), Hh = P.f(1.7, 2.05), pts = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16 * Math.PI * .5; pts.push([Math.sin(t) * R, .06 + (Hh - .06) * Math.sin(Math.min(t * 1.6, Math.PI / 2)), 0]); }
    P.tube(met, pts, .014, 40); const dr = P.f(.16, .24);
    P.lathe(P.M('Abat-jour', 'met'), shadePts(3, dr, dr * .7), R, Hh - .35, 0); P.cyl(met, .006, .006, .3, R, Hh - .3, 0, 8);
    P.sph(bulb, .045, R, Hh - .32, 0); P.light(R, Hh - .42, 0);
  } else if (v === 2) {
    const wd = P.M('Pieds', 'wood'), H = P.f(1.25, 1.55);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; P.rod(wd, [Math.cos(a) * .35, 0, Math.sin(a) * .35], [0, H, 0], .017, 10); }
    const sr = P.f(.2, .3), shh = P.f(.26, .34); P.lathe(sh, shadePts(P.p([0, 1, 2]), sr, shh), 0, H - .08, 0); P.sph(bulb, .045, 0, H, 0); P.light(0, H + .05, 0);
  } else if (v === 3) {
    const H = P.f(1.3, 1.65); P.cyl(met, .13, .13, .025, 0, 0, 0, 40); P.cyl(met, .01, .01, H, 0, 0, 0, 12);
    P.sph(P.M('Globe', 'opal'), P.f(.15, .22), 0, H + .14, 0); P.light(0, H + .14, 0);
  } else {
    const H = P.f(1.6, 1.85); P.cyl(met, .14, .14, .03, 0, 0, 0, 40); P.cyl(met, .012, .02, H, 0, 0, 0, 12);
    P.lathe(sh, [[.05, 0], [.2, .12], [.26, .16]], 0, H, 0); P.sph(bulb, .04, 0, H + .05, 0); P.light(0, H + .2, 0, '#ffd59a', 1.1, 8);
  }
});
def('lampe', 'Lampe à poser', 'floor', P => {
  const base = P.M('Pied', P.p(['ceramic', 'ceramic', 'met', 'wood', 'stone'])), sh = P.M('Abat-jour', 'shade'), bulb = P.M('Ampoule', 'bulb');
  const v = P.i(0, 4); let top;
  if (v === 0) { const H = P.f(.22, .4), R = P.f(.07, .12); P.lathe(base, vasePts(P.r, H, R)); top = H; }
  else if (v === 1) { const R = P.f(.07, .11); P.sph(base, R, 0, R, 0); top = R * 2; }
  else if (v === 2) { const H = P.f(.25, .4); P.cyl(base, .06, .08, H, 0, 0, 0, 32); top = H; }
  else if (v === 3) { let y = 0; for (let i = 0; i < 3; i++) { const R = P.f(.05, .09); P.sph(base, R, 0, y + R, 0); y += R * 1.8; } top = y; }
  else { const met = P.M('Structure', 'met'); P.cyl(met, .08, .08, .02, 0, 0, 0, 32); P.cyl(met, .008, .008, .38, 0, 0, 0, 10); top = .38; }
  P.cyl(P.M('Douille', 'met'), .008, .008, .08, 0, top, 0, 8);
  if (P.b(.75)) { const st = P.i(0, 5), sr = P.f(.12, .2), shh = P.f(.14, .24); P.lathe(st === 3 || st === 5 ? P.M('Abat-jour', 'shade') : sh, shadePts(st, sr, shh), 0, top + .02, 0); P.sph(bulb, .03, 0, top + .1, 0); }
  else P.sph(P.M('Globe', 'opal'), P.f(.09, .14), 0, top + .12, 0);
  P.light(0, top + .12, 0, '#ffcf8a', .7, 4.5);
});
def('suspension', 'Suspension', 'ceiling', P => {
  const met = P.M('Structure', 'met'), bulb = P.M('Ampoule', 'bulb'), L = P.f(.5, 1.1), v = P.i(0, 5);
  const cord = () => { P.cyl(met, .045, .045, .02, 0, -.02, 0, 24); };
  cord();
  if (v === 4) { // grappe
    const n = P.i(3, 6), gl = P.M('Globe', 'opal');
    for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = n > 3 ? .14 : .1, x = Math.cos(a) * rr, z = Math.sin(a) * rr, l = L * P.f(.6, 1.1); P.cyl(met, .003, .003, l, x, -l, z, 6); P.sph(gl, P.f(.07, .11), x, -l - .08, z); }
    P.light(0, -L, 0);
    return;
  }
  P.cyl(met, .003, .003, L, 0, -L, 0, 6);
  if (v === 0) { const rr = P.f(.18, .32); P.lathe(P.M('Abat-jour', P.b(.6) ? 'met' : 'shade'), shadePts(3, rr, rr * P.f(.5, .8)), 0, -L - rr * .5, 0); }
  else if (v === 1) { const rr = P.f(.12, .22); P.lathe(P.M('Abat-jour', 'met'), shadePts(1, rr, rr * 1.6), 0, -L - rr * 1.3, 0); }
  else if (v === 2) { P.sph(P.M('Globe', 'opal'), P.f(.14, .26), 0, -L - .2, 0); }
  else if (v === 3) { const rr = P.f(.14, .22), hh = P.f(.25, .4); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P.rod(met, [Math.cos(a) * rr, -L, Math.sin(a) * rr], [Math.cos(a) * rr * .9, -L - hh, Math.sin(a) * rr * .9], .004, 6); } P.tor(met, rr, .004, TAU, 0, -L, 0, Math.PI / 2); P.tor(met, rr * .9, .004, TAU, 0, -L - hh, 0, Math.PI / 2); }
  else { const sh = P.M('Abat-jour', 'shade'); const rr = P.f(.22, .4); P.lathe(sh, shadePts(P.p([0, 1, 2]), rr, P.f(.2, .32)), 0, -L - .25, 0); }
  P.sph(bulb, .04, 0, -L - .1, 0); P.light(0, -L - .2, 0);
});
def('applique', 'Applique murale', 'wall', P => {
  const met = P.M('Structure', 'met'), bulb = P.M('Ampoule', 'bulb'), y = P.f(1.6, 1.9), v = P.i(0, 3);
  P.cyl(met, .05, .05, .02, 0, y, .0, 24, Math.PI / 2);
  if (v === 0) { P.cyl(met, .008, .008, .2, 0, y, .02, 8, Math.PI / 2); P.sph(P.M('Globe', 'opal'), .09, 0, y, .26); }
  else if (v === 1) { P.rod(met, [0, y, .02], [0, y + .1, .18], .007); P.lathe(P.M('Abat-jour', 'shade'), shadePts(P.p([0, 1, 2]), .1, .14), 0, y + .06, .18); P.sph(bulb, .025, 0, y + .14, .18); }
  else if (v === 2) { P.box(P.M('Diffuseur', 'opal'), .12, .32, .06, 0, y - .16, .04); }
  else { P.lathe(P.M('Abat-jour', 'met'), shadePts(3, .1, .08), 0, y + .05, .14, 24); P.rod(met, [0, y, .02], [0, y + .05, .14], .007); P.sph(bulb, .03, 0, y + .06, .14); }
  P.light(0, y + .05, .25, '#ffcf8a', .6, 4);
});
def('lustre', 'Lustre', 'ceiling', P => {
  const met = P.M('Structure', 'met'), bulb = P.M('Ampoule', 'bulb'), L = P.f(.4, .8), v = P.i(0, 2);
  P.cyl(met, .06, .06, .03, 0, -.03, 0, 24); P.cyl(met, .006, .006, L, 0, -L, 0, 8);
  if (v === 0) { // spoutnik
    P.sph(met, .06, 0, -L - .05, 0); const n = P.i(10, 22), R = P.f(.35, .6);
    for (let i = 0; i < n; i++) { const u = P.r() * 2 - 1, a = P.r() * TAU, s = Math.sqrt(1 - u * u), d = [s * Math.cos(a), u * .7, s * Math.sin(a)];
      P.rod(met, [0, -L - .05, 0], [d[0] * R, -L - .05 + d[1] * R, d[2] * R], .005, 6); P.sph(bulb, .03, d[0] * R * 1.06, -L - .05 + d[1] * R * 1.06, d[2] * R * 1.06); }
  } else if (v === 1) { // couronne à bougies
    const n = P.i(5, 10), R = P.f(.3, .5); P.tor(met, R, .012, TAU, 0, -L - .1, 0, Math.PI / 2);
    for (let i = 0; i < n; i++) { const a = i / n * TAU; P.rod(met, [0, -L, 0], [Math.cos(a) * R, -L - .1, Math.sin(a) * R], .005); P.cyl(P.M('Bougie', 'white'), .014, .014, .1, Math.cos(a) * R, -L - .1, Math.sin(a) * R, 10); P.sph(bulb, .018, Math.cos(a) * R, -L + .02, Math.sin(a) * R, 1, 1.6, 1); }
  } else { // étagé à pampilles
    const gl = P.M('Cristaux', 'glass');
    for (let k = 0; k < 3; k++) { const R = .18 + k * .14, y = -L - k * .18; P.tor(met, R, .008, TAU, 0, y, 0, Math.PI / 2);
      const n = 12 + k * 6; for (let i = 0; i < n; i++) { const a = i / n * TAU; P.sph(gl, .022, Math.cos(a) * R, y - .05, Math.sin(a) * R, 1, 1.8, 1, 8); } }
    P.sph(bulb, .06, 0, -L - .2, 0);
  }
  P.light(0, -L - .2, 0, '#ffd59a', 1.4, 9);
});

// ===== Assises =====
function chairBody(P, opt = {}) {
  const fr = P.M('Structure', P.p(['wood', 'wood', 'met', 'woodpaint'])), up = P.b(opt.up ?? .5);
  const w = P.f(.42, .52), d = P.f(.42, .52), sh = opt.sh || P.f(.44, .47), legT = P.p(['droit', 'rond', 'fuselé', 'compas', 'luge', 'épingle']);
  P.legs(fr, legT, w, d, sh - .04, .03, .032);
  if (up) P.rbox(P.M('Assise', 'seat'), w, .07, d, .02, 0, sh - .05, 0); else P.box(fr, w, .035, d, 0, sh - .035, 0);
  const bt = P.i(0, 4), bh = P.f(.35, .5), by = sh, bz = -d / 2 + .02;
  if (bt === 0) { const n = P.i(3, 6); for (let i = 0; i < n; i++) P.box(fr, .018, bh, .018, -w / 2 + .03 + i * (w - .06) / (n - 1), by, bz); P.box(fr, w, .05, .03, 0, by + bh - .05, bz); }
  else if (bt === 1) { for (let i = 0; i < 3; i++) P.box(fr, w - .02, .05, .022, 0, by + bh * (.35 + i * .3), bz); [-1, 1].forEach(s => P.box(fr, .03, bh, .03, s * (w / 2 - .02), by, bz)); }
  else if (bt === 2) P.rbox(up ? P.M('Assise', 'seat') : fr, w, bh * .8, .05, .02, 0, by + bh * .15, bz, 0, -.12);
  else if (bt === 3) { P.tor(fr, w / 2 - .02, .014, Math.PI, 0, by + bh * .55, bz); [-1, 1].forEach(s => P.box(fr, .028, bh * .55, .028, s * (w / 2 - .02), by, bz)); }
  else { P.rbox(P.M('Assise', 'seat'), w, bh, .07, .03, 0, by, bz); }
  return { w, d, sh };
}
def('chaise', 'Chaise', 'floor', P => chairBody(P));
def('fauteuil', 'Fauteuil', 'floor', P => {
  const fab = P.M('Tissu', 'seat'), v = P.i(0, 3), W = P.f(.72, .92), D = P.f(.75, .9);
  if (v === 0) { // club
    const fr = P.M('Pieds', 'wood'); P.legs(fr, P.p(['fuselé', 'rond', 'droit']), W, D, .12, .06, .035);
    P.rbox(fab, W, .22, D, .04, 0, .12, 0); P.rbox(fab, W - .26, .14, D - .16, .05, 0, .32, .05);
    [-1, 1].forEach(s => P.rbox(fab, .14, .3, D, .05, s * (W / 2 - .07), .3, 0)); P.rbox(fab, W, .48, .16, .06, 0, .3, -D / 2 + .08);
  } else if (v === 1) { // coque
    const met = P.M('Pied', 'met'); P.cyl(met, .25, .25, .015, 0, 0, 0, 32); P.cyl(met, .025, .025, .38, 0, 0, 0, 12);
    const sh = P.lathe(fab, [[0, 0], [.33, .02], [.42, .18], [.44, .5]], 0, .38, 0); sh.scale.set(1, 1, 1); sh.rotation.x = -.15;
    P.rbox(P.M('Coussin', 'cushion'), .5, .08, .5, .04, 0, .4, .04);
  } else if (v === 2) { // bergère à oreilles
    const fr = P.M('Pieds', 'wood'); P.legs(fr, 'fuselé', W, D, .16, .05, .04);
    P.rbox(fab, W, .2, D, .03, 0, .16, 0); P.rbox(fab, W - .1, .85, .14, .05, 0, .3, -D / 2 + .07, 0, -.1);
    [-1, 1].forEach(s => { P.rbox(fab, .1, .26, D - .1, .04, s * (W / 2 - .05), .36, .03); P.rbox(fab, .1, .4, .25, .04, s * (W / 2 - .05), .7, -D / 2 + .16); });
    P.rbox(P.M('Coussin', 'seat'), W - .22, .1, D - .2, .04, 0, .36, .06);
  } else { // lounge bois
    const fr = P.M('Structure', 'wood');
    [-1, 1].forEach(s => { P.rod(fr, [s * W / 2, 0, D / 2], [s * W / 2, .55, D / 2 - .05], .02); P.rod(fr, [s * W / 2, 0, -D / 2], [s * W / 2, .75, -D / 2 - .05], .02); P.box(fr, .04, .04, D, s * W / 2, .55, 0); });
    P.rbox(fab, W - .1, .1, D - .1, .04, 0, .3, .02); P.rbox(fab, W - .1, .5, .1, .04, 0, .38, -D / 2 + .1, 0, -.25);
    P.box(fr, W, .03, .03, 0, .28, D / 2 - .05); P.box(fr, W, .03, .03, 0, .28, -D / 2 + .05);
  }
});
def('tabouret', 'Tabouret', 'floor', P => {
  const fr = P.M('Structure', P.p(['wood', 'met'])), H = P.b(.6) ? P.f(.62, .76) : P.f(.42, .48), R = P.f(.16, .2);
  if (P.b()) { P.cyl(P.M('Assise', P.b() ? 'seat' : 'wood'), R, R, .05, 0, H - .05, 0, 32); const n = P.p([3, 4]);
    for (let i = 0; i < n; i++) { const a = i / n * TAU + .4; P.rod(fr, [Math.cos(a) * R * 1.3, 0, Math.sin(a) * R * 1.3], [Math.cos(a) * R * .7, H - .05, Math.sin(a) * R * .7], .014); }
    if (H > .55) P.tor(fr, R * 1.05, .008, TAU, 0, H * .35, 0, Math.PI / 2);
  } else { P.cyl(fr, .2, .2, .02, 0, 0, 0, 32); P.cyl(fr, .025, .025, H - .05, 0, 0, 0, 12); P.rbox(P.M('Assise', 'seat'), R * 2.1, .07, R * 2.1, .03, 0, H - .07, 0); }
});
def('pouf', 'Pouf', 'floor', P => {
  const fab = P.M('Tissu', P.b() ? 'fab' : 'leather'), v = P.i(0, 2);
  if (v === 0) P.rbox(fab, .5, .42, .5, .08, 0, 0, 0); else if (v === 1) P.sph(fab, .3, 0, .22, 0, 1, .75, 1); else P.cyl(fab, .25, .25, .4, 0, 0, 0, 36);
});
def('canape', 'Canapé', 'floor', P => {
  const fab = P.M('Tissu', 'seat'), legs = P.M('Pieds', P.p(['wood', 'met'])), n = P.i(2, 4), cw = P.f(.62, .78), armT = P.i(0, 3), aw = armT === 3 ? 0 : P.f(.1, .24);
  const W = n * cw + aw * 2, D = P.f(.88, 1.02), base = P.b(.7) ? P.f(.1, .18) : .03, sh = .42;
  if (base > .05) P.legs(legs, P.p(['fuselé', 'rond', 'droit', 'compas']), W, D, base, .06, .04); else P.box(legs, W - .1, .03, D - .1, 0, 0, 0);
  P.rbox(fab, W, sh - base - .12, D, .03, 0, base, 0);
  for (let i = 0; i < n; i++) { const x = -W / 2 + aw + cw * (i + .5); P.rbox(fab, cw - .01, .15, D - .2, .05, x, sh - .15, .08); P.rbox(fab, cw - .02, .42, .22, .08, x, sh - .02, -D / 2 + .23, 0, -.18); }
  P.rbox(fab, W, .38, .18, .05, 0, base + .1, -D / 2 + .09);
  if (armT === 0) [-1, 1].forEach(s => P.rbox(fab, aw, .28, D, .04, s * (W / 2 - aw / 2), base + .1, 0));
  if (armT === 1) [-1, 1].forEach(s => { P.rbox(fab, aw, .22, D, .03, s * (W / 2 - aw / 2), base + .1, 0); P.cyl(fab, aw * .55, aw * .55, D, s * (W / 2 - aw / 2), sh + .06, D / 2, 24, Math.PI / 2); });
  if (armT === 2) [-1, 1].forEach(s => P.rbox(fab, aw, .42, D, .1, s * (W / 2 - aw / 2), base + .02, 0));
  if (P.b(.35)) { const ex = P.f(.7, .9); const s = P.p([-1, 1]); P.rbox(fab, cw, sh - base - .12, ex, .03, s * (W / 2 - aw - cw / 2), base, D / 2 + ex / 2 - .05); P.rbox(fab, cw - .01, .15, ex, .05, s * (W / 2 - aw - cw / 2), sh - .15, D / 2 + ex / 2 - .05); }
  const np = P.i(0, 4); for (let i = 0; i < np; i++) { const pc = P.M('Coussin ' + (i % 2 + 1), 'cushion'); P.rbox(pc, .42, .42, .13, .06, (i < 2 ? -1 : 1) * (W / 2 - aw - .3 - (i % 2) * .25), sh + .02, -D / 2 + .38, (i % 2 - .5) * .3, -.25); }
});

// ===== Tables =====
function tableGen(P, H, opt = {}) {
  const top = P.M('Plateau', P.p(['wood', 'wood', 'stone', 'lacq'])), leg = P.M('Piètement', P.p(['wood', 'met', 'met']));
  const shape = P.p(opt.shapes || ['rect', 'rect', 'round', 'oval']), th = P.f(.025, .05);
  let W = P.f(...(opt.w || [1.4, 2.4])), D = P.f(...(opt.d || [.8, 1.05]));
  if (shape === 'round') { D = W = P.f(...(opt.r || [.9, 1.3])); P.cyl(top, W / 2, W / 2, th, 0, H - th, 0, 64); }
  else if (shape === 'oval') { const m = P.cyl(top, .5, .5, th, 0, H - th, 0, 64); m.scale.set(W, 1, D); }
  else P.rbox(top, W, th, D, .006, 0, H - th, 0);
  const lt = shape === 'rect' ? P.p(['droit', 'rond', 'fuselé', 'compas', 'luge', 'cadre', 'tréteau', 'épingle']) : P.p(['pied', 'pied', 'compas', 'rond']);
  if (lt === 'pied') { P.cyl(leg, .05, .08, H - th, 0, 0, 0, 24); P.cyl(leg, W * .28, W * .3, .04, 0, 0, 0, 48); }
  else if (lt === 'tréteau') [-1, 1].forEach(s => { const x = s * (W / 2 - .2); P.rod(leg, [x - .2, 0, 0], [x, H - th, 0], .025); P.rod(leg, [x + .2, 0, 0], [x, H - th, 0], .025); P.box(leg, .06, .04, D * .8, x, H - th - .05, 0); });
  else P.legs(leg, lt, shape === 'rect' ? W : W * .72, shape === 'rect' ? D : D * .72, H - th, .07, .05);
  return { W, D, top };
}
def('table', 'Table à manger', 'floor', P => tableGen(P, .75));
def('table_basse', 'Table basse', 'floor', P => { const t = tableGen(P, P.f(.32, .44), { w: [.8, 1.3], d: [.5, .8], r: [.7, 1], shapes: ['rect', 'round', 'round', 'oval'] }); if (P.b(.4)) { const b = P.f(.15, .25); P.sph(P.M('Déco', 'ceramic'), .06, P.f(-.2, .2), .44, 0); } });
def('table_appoint', "Table d'appoint", 'floor', P => tableGen(P, P.f(.45, .6), { w: [.4, .55], d: [.4, .5], r: [.38, .52], shapes: ['round', 'round', 'rect'] }));
def('bureau', 'Bureau', 'floor', P => {
  const t = tableGen(P, .75, { w: [1.1, 1.6], d: [.6, .75], shapes: ['rect'] });
  if (P.b(.6)) { const c = P.M('Caisson', 'woodpaint'); P.box(c, .4, .55, t.D - .1, t.W / 2 - .25, .15, 0); for (let i = 0; i < 3; i++) P.handle(P.M('Poignées', 'met'), 1, t.W / 2 - .25, .3 + i * .17, t.D / 2 - .05, .1); }
  if (P.b(.6)) { const sc = P.M('Écran', 'screen'); P.box(P.M('Support', 'met'), .2, .02, .15, 0, .75, -t.D / 2 + .2); P.box(P.M('Support', 'met'), .03, .2, .03, 0, .77, -t.D / 2 + .2); P.box(sc, .6, .36, .02, 0, .9, -t.D / 2 + .19); }
});

// ===== Chambre =====
def('lit', 'Lit', 'floor', P => {
  const fr = P.M('Cadre', P.p(['wood', 'wood', 'seat', 'woodpaint'])), W = P.p([1.4, 1.6, 1.6, 1.8, 2]), L = 2.05, fh = P.f(.12, .3), v = P.i(0, 4);
  if (P.b()) P.legs(fr, P.p(['droit', 'rond', 'fuselé']), W + .08, L + .06, fh, .04, .05); else P.box(fr, W - .1, fh, L - .1, 0, 0, 0);
  P.rbox(fr, W + .08, .18, L + .06, .02, 0, fh, 0);
  P.rbox(P.M('Matelas', 'sheet'), W, .22, L - .04, .05, 0, fh + .15, .02);
  const du = P.M('Couette', 'duvet'); P.rbox(du, W + .04, .08, L * .66, .04, 0, fh + .34, L * .17); P.rbox(du, W + .04, .1, .1, .04, 0, fh + .32, -L * .16);
  const hh = P.f(.7, 1.2), hz = -L / 2 - .02, hb = P.M('Tête de lit', P.p(['seat', 'wood', 'woodpaint']));
  if (v === 0) P.rbox(hb, W + .1, hh, .08, .03, 0, fh + .15, hz);
  else if (v === 1) { const n = Math.round(W / .18); for (let i = 0; i < n; i++) P.rbox(hb, W / n - .01, hh, .1, .045, -W / 2 + (i + .5) * W / n, fh + .15, hz); }
  else if (v === 2) { P.rbox(hb, W + .1, hh, .1, .03, 0, fh + .15, hz); const bt = P.M('Boutons', 'met'); for (let i = 1; i < 6; i++) for (let j = 1; j < 4; j++) P.sph(bt, .012, -W / 2 + i * W / 6, fh + .15 + j * hh / 4, hz + .05, 1, 1, .5, 8); }
  else if (v === 3) { const R = W / 2 + .05, bh = Math.max(.2, hh - R * .6); P.box(hb, R * 2, bh, .08, 0, fh + .15, hz); const m = P.cyl(hb, R, R, .08, 0, fh + .15 + bh, hz - .04, 64, Math.PI / 2); m.scale.set(1, 1, .6); }
  else { const n = Math.round(W / .09); for (let i = 0; i < n; i++) P.box(hb, .04, hh, .04, -W / 2 + (i + .5) * W / n, fh + .15, hz); P.box(hb, W + .1, .05, .06, 0, fh + .15 + hh, hz); }
  const np = W > 1.5 ? 4 : 2; for (let i = 0; i < np; i++) { const s = i % 2 ? 1 : -1, back = i < 2; P.rbox(P.M(back ? 'Oreillers' : 'Coussins', back ? 'sheet' : 'cushion'), W / 2 - .12, .16, back ? .14 : .12, .06, s * W / 4, fh + .37, -L / 2 + (back ? .16 : .3), 0, back ? -.2 : -.35); }
  if (P.b(.5)) P.rbox(P.M('Plaid', 'fab2'), W + .06, .03, .5, .015, 0, fh + .43, L / 2 - .35);
});
def('chevet', 'Table de chevet', 'floor', P => {
  const b = P.M('Corps', 'woodpaint'), W = P.f(.4, .55), D = .4, H = P.f(.45, .6), leg = P.f(.08, .2);
  P.legs(P.M('Pieds', P.p(['wood', 'met'])), P.p(['droit', 'fuselé', 'compas']), W, D, leg, .03, .03); P.box(b, W, H - leg, D, 0, leg, 0);
  const n = P.i(1, 2), hd = P.M('Poignées', 'met'), ht = P.i(0, 2); for (let i = 0; i < n; i++) { P.box(b, W - .03, (H - leg) / n - .02, .01, 0, leg + .01 + i * (H - leg) / n, D / 2); P.handle(hd, ht, 0, leg + (i + .5) * (H - leg) / n, D / 2 + .005, .1); }
  if (P.b(.6)) { P.lathe(P.M('Vase', 'ceramic'), vasePts(P.r, .2, .05), -W / 4, H, 0); }
});
def('armoire', 'Armoire', 'floor', P => {
  const b = P.M('Corps', 'woodpaint'), n = P.i(2, 4), W = n * P.f(.45, .55), D = .6, H = P.f(2, 2.3), hd = P.M('Poignées', 'met'), ht = P.i(0, 2);
  P.box(b, W, H - .08, D, 0, .08, 0); P.box(P.M('Socle', 'woodpaint'), W - .04, .08, D - .04, 0, 0, 0);
  for (let i = 0; i < n; i++) { const x = -W / 2 + (i + .5) * W / n; P.box(b, W / n - .006, H - .12, .02, x, .1, D / 2 + .01); P.handle(hd, ht, x + (i % 2 ? -1 : 1) * (W / n / 2 - .05), 1.1, D / 2 + .02, .3, true); }
});
def('commode', 'Commode', 'floor', P => {
  const b = P.M('Corps', 'woodpaint'), W = P.f(.8, 1.4), D = .48, H = P.f(.75, 1.05), leg = P.f(.08, .2), hd = P.M('Poignées', 'met'), ht = P.i(0, 2);
  P.legs(P.M('Pieds', P.p(['wood', 'met'])), P.p(['droit', 'fuselé', 'compas', 'socle']), W, D, leg, .04, .04); P.box(b, W, H - leg, D, 0, leg, 0);
  const rows = P.i(3, 5), cols = W > 1.1 ? 2 : 1; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const x = -W / 2 + (j + .5) * W / cols, y = leg + .01 + i * (H - leg) / rows; P.box(b, W / cols - .02, (H - leg) / rows - .015, .012, x, y, D / 2); P.handle(hd, ht, x, y + (H - leg) / rows / 2, D / 2 + .006, .12); }
  if (P.b(.6)) P.lathe(P.M('Vase', 'ceramic'), vasePts(P.r, P.f(.2, .4), P.f(.05, .09)), W / 3, H, 0);
});

// ===== Rangements =====
def('etagere', 'Bibliothèque', 'floor', P => {
  const b = P.M('Structure', P.p(['wood', 'woodpaint', 'met'])), cols = P.i(1, 4), cw = P.f(.6, .85), W = cols * cw, rows = P.i(3, 6), H = P.f(1.4, 2.3), D = .34, rh = H / rows, th = .025;
  const open = P.b(.3);
  for (let i = 0; i <= cols; i++) P.box(b, th, H, D, -W / 2 + i * cw, 0, 0);
  for (let j = 0; j <= rows; j++) P.box(b, W, th, D, 0, j * rh - (j === rows ? th : 0), 0);
  if (!open) P.box(b, W, H, .01, 0, 0, -D / 2);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x0 = -W / 2 + i * cw + th, y0 = j * rh + th, k = P.i(0, 4);
    if (k <= 2) { let x = x0 + .02, n = P.i(5, 16); const ang = P.b(.25); for (let q = 0; q < n && x < x0 + cw - .06; q++) { const bw = P.f(.018, .045), bh = Math.min(rh - .05, P.f(.18, .3)); P.box(P.M('Livres ' + (q % 3 + 1), 'book'), bw, bh, P.f(.15, .22), x + bw / 2, y0, 0); x += bw + .002; } }
    else if (k === 3) { P.lathe(P.M('Vases', 'ceramic'), vasePts(P.r, Math.min(rh - .06, P.f(.14, .28)), P.f(.04, .08)), x0 + cw / 2, y0, 0); }
    else if (k === 4) { const pot = P.M('Pots', 'terracotta'), lf = P.M('Plantes', 'leaf'); P.cyl(pot, .06, .05, .1, x0 + cw / 2, y0, 0, 16); P.blob(lf, .09, x0 + cw / 2, y0 + .16, 0, P.i(1, 999), .3); }
  }
});
def('buffet', 'Buffet', 'floor', P => {
  const b = P.M('Corps', 'woodpaint'), W = P.f(1.4, 2.2), D = .45, H = P.f(.7, .85), leg = P.f(.12, .22), v = P.i(0, 2), hd = P.M('Poignées', 'met');
  P.legs(P.M('Pieds', P.p(['wood', 'met'])), P.p(['droit', 'fuselé', 'compas', 'épingle']), W, D, leg, .05, .04); P.box(b, W, H - leg, D, 0, leg, 0);
  const n = P.i(2, 4);
  for (let i = 0; i < n; i++) { const x = -W / 2 + (i + .5) * W / n, fw = W / n - .01, fh = H - leg - .03;
    if (v === 0) { for (let q = 0; q < Math.floor(fw / .035); q++) P.cyl(b, .016, .016, fh, x - fw / 2 + .018 + q * .035, leg + .015, D / 2, 10); }
    else if (v === 1) { P.box(b, fw, fh, .015, x, leg + .015, D / 2); P.handle(hd, 1, x + (i % 2 ? -1 : 1) * (fw / 2 - .04), leg + fh * .6, D / 2 + .008, .14, true); }
    else { P.box(b, fw, fh, .015, x, leg + .015, D / 2); P.box(P.M('Cannage', 'wood'), fw - .06, fh - .06, .005, x, leg + .045, D / 2 + .01); } }
  if (P.b(.7)) { P.lathe(P.M('Vase', 'ceramic'), vasePts(P.r, P.f(.25, .45), P.f(.06, .1)), -W / 3, H, 0); P.box(P.M('Livres', 'book'), .25, .05, .18, W / 4, H, 0); }
});
def('meuble_tv', 'Meuble TV', 'floor', P => {
  const b = P.M('Corps', 'woodpaint'), W = P.f(1.5, 2.2), D = .42, H = P.f(.38, .5);
  P.legs(P.M('Pieds', 'met'), P.p(['droit', 'compas', 'socle']), W, D, .1, .05, .03); P.box(b, W, H - .1, D, 0, .1, 0);
  for (let i = 0; i < 3; i++) P.box(b, W / 3 - .01, H - .13, .012, -W / 3 + i * W / 3, .115, D / 2);
  const tw = P.p([1.1, 1.25, 1.45]); P.box(P.M('Écran', 'screen'), tw, tw * .5625, .03, 0, H + .08, -.05); P.box(P.M('Pied TV', 'met'), .3, .015, .2, 0, H, -.05); P.box(P.M('Pied TV', 'met'), .05, .1, .03, 0, H, -.05);
});

// ===== Cuisine =====
def('cuisine_bas', 'Module cuisine', 'floor', P => {
  const b = P.M('Façades', P.p(['lacq', 'woodpaint', 'wood'])), top = P.M('Plan de travail', P.p(['stone', 'stone', 'wood'])), W = P.p([.6, .8, 1.2, 1.8, 2.4]), D = .62, H = .9, hd = P.M('Poignées', 'met'), ht = P.i(0, 2), v = P.i(0, 3);
  P.box(P.M('Plinthe', 'met'), W - .02, .1, D - .08, 0, 0, -.03); P.box(b, W, H - .14, D - .04, 0, .1, -.02);
  const n = Math.max(1, Math.round(W / .6)); for (let i = 0; i < n; i++) { const x = -W / 2 + (i + .5) * W / n;
    if (i % 3 === 1 && v !== 2) for (let k = 0; k < 3; k++) { P.box(b, W / n - .006, .23, .02, x, .11 + k * .22, D / 2 - .02); P.handle(hd, ht, x, .3 + k * .22, D / 2, .2); }
    else { P.box(b, W / n - .006, H - .16, .02, x, .11, D / 2 - .02); P.handle(hd, ht, x, H - .2, D / 2, .2); } }
  P.box(top, W + .01, .035, D, 0, H - .04, 0);
  if (v === 1) { const sx = W > .9 ? -W / 4 : 0, inox = P.M('Évier', 'met'); P.box(inox, .5, .005, .4, sx, H - .002, 0); P.box(P.M('Cuve', 'c:#7d8a96|0.3|1' && 'met'), .44, .004, .34, sx, H + .003, 0);
    P.tube(P.M('Robinet', 'met'), [[sx, H, -.24], [sx, H + .32, -.24], [sx, H + .36, -.16], [sx, H + .3, -.06]], .012); }
  if (v === 2) { const cx = W > 1 ? W / 4 : 0; P.box(P.M('Plaque', 'screen'), .58, .006, .5, cx, H - .004, 0); for (let i = 0; i < 4; i++) P.tor(P.M('Foyers', 'c:#444|0.3|0' && 'met'), .07 + (i % 2) * .02, .003, TAU, cx - .14 + (i % 2) * .28, H + .004, -.11 + (i > 1) * .22, -Math.PI / 2); P.box(P.M('Four', 'screen'), .56, .45, .02, cx, .25, D / 2); }
  if (P.b(.4)) { P.lathe(P.M('Déco', 'ceramic'), vasePts(P.r, .22, .07), W / 2 - .2, H, -.1); }
});
def('cuisine_haut', 'Meuble haut', 'wall', P => {
  const b = P.M('Façades', P.p(['lacq', 'woodpaint', 'wood'])), W = P.p([.6, .8, 1.2, 1.8]), D = .34, H = P.f(.6, .8), y = 1.5, hd = P.M('Poignées', 'met');
  if (P.b(.3)) { const sh = P.M('Étagère', 'wood'); for (let k = 0; k < 2; k++) { P.box(sh, W, .04, .26, 0, y + k * .4, .13); for (let i = 0; i < 4; i++) P.lathe(P.M('Bocaux', 'ceramic'), vasePts(P.r, P.f(.1, .2), .05), -W / 2 + .1 + i * W / 4, y + .04 + k * .4, .13); } return; }
  P.box(b, W, H, D, 0, y, D / 2); const n = Math.max(1, Math.round(W / .6)); for (let i = 0; i < n; i++) { const x = -W / 2 + (i + .5) * W / n; P.box(P.b(.3) ? P.M('Vitrage', 'glass') : b, W / n - .006, H - .01, .02, x, y + .005, D + .01); P.handle(hd, 1, x, y + .1, D + .02, .14); }
  P.box(P.M('Réglette', 'opal'), W - .1, .015, .04, 0, y - .015, D - .1); P.light(0, y - .1, D, '#fff1d6', .35, 2.5);
});
def('ilot', 'Îlot central', 'floor', P => {
  const b = P.M('Caisson', P.p(['lacq', 'woodpaint', 'wood'])), top = P.M('Plan', 'stone'), W = P.f(1.8, 2.8), D = P.f(.9, 1.1);
  P.box(b, W, .86, D - .25, 0, 0, -.12); P.box(top, W + .04, .04, D, 0, .86, 0);
  const n = Math.floor(W / .6); const st = P.M('Tabourets', P.p(['wood', 'met'])), se = P.M('Assises', 'seat');
  for (let i = 0; i < n; i++) { const x = -W / 2 + (i + .5) * W / n, z = D / 2 + .25; P.cyl(se, .17, .17, .05, x, .66, z, 24); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .78; P.rod(st, [x + Math.cos(a) * .2, 0, z + Math.sin(a) * .2], [x + Math.cos(a) * .12, .66, z + Math.sin(a) * .12], .012); } P.tor(st, .17, .007, TAU, x, .25, z, Math.PI / 2); }
  if (P.b(.6)) { P.lathe(P.M('Coupe', 'ceramic'), [[0, 0], [.08, 0], [.17, .08], [.18, .09]], 0, .9, -.1); for (let i = 0; i < 5; i++) P.sph(P.M('Fruits', 'flower'), .035, P.f(-.08, .08), .95, -.1 + P.f(-.08, .08)); }
});
def('frigo', 'Réfrigérateur', 'floor', P => {
  const b = P.M('Carrosserie', P.p(['met', 'lacq', 'lacq'])), W = P.p([.6, .7, .9]), H = P.f(1.75, 2), retro = P.b(.4);
  if (retro) { P.rbox(b, W, H, .68, .08, 0, 0, 0); P.box(P.M('Poignées', 'met'), .03, .25, .04, W / 2 - .08, H * .55, .35); }
  else { P.box(b, W, H, .66, 0, 0, 0); P.box(b, W, .005, .02, 0, H * .62, .335); P.box(P.M('Poignées', 'met'), .02, .4, .03, W / 2 - .06, H * .7, .35); P.box(P.M('Poignées', 'met'), .02, .3, .03, W / 2 - .06, H * .3, .35); }
});

// ===== Salle de bain =====
def('baignoire', 'Baignoire', 'floor', P => {
  const w = P.M('Cuve', 'white'), v = P.i(0, 1), L = P.f(1.6, 1.8), W = P.f(.75, .85);
  if (v === 0) { const m = P.lathe(w, [[0, 0], [.42, .02], [.5, .25], [.52, .6], [.48, .6], [.45, .25], [.38, .08], [0, .08]], 0, 0, 0, 48); m.scale.set(L, 1, W); }
  else { P.box(P.M('Habillage', P.p(['tile', 'wood', 'white'])), L, .56, W, 0, 0, 0); P.box(P.M('Eau', 'water'), L - .12, .01, W - .12, 0, .5, 0); }
  P.box(P.M('Eau', 'water'), L * .78, .01, W * .7, 0, .45, 0).visible = v === 1;
  const m = P.M('Robinetterie', 'met'); P.rod(m, [-L / 2 + .05, 0, 0], [-L / 2 + .05, .85, 0], .015); P.tube(m, [[-L / 2 + .05, .85, 0], [-L / 2 + .12, .9, 0], [-L / 2 + .22, .8, 0]], .012);
});
def('douche', 'Douche', 'floor', P => {
  const W = P.p([.9, 1, 1.2, 1.4]), D = P.p([.9, 1]), m = P.M('Robinetterie', 'met');
  P.box(P.M('Receveur', P.p(['stone', 'white'])), W, .04, D, 0, 0, 0); P.box(P.M('Paroi', 'glass'), .01, 2, D * .8, W / 2, .04, D * .1); P.box(m, .02, 2, .03, W / 2, .04, -D / 2 + .02);
  P.rod(m, [0, 0, -D / 2 + .03], [0, 2.05, -D / 2 + .03], .012); P.rod(m, [0, 2.05, -D / 2 + .03], [0, 2.05, -D / 2 + .3], .01); P.cyl(m, .11, .11, .01, 0, 2.03, -D / 2 + .3, 32);
  if (P.b()) P.box(P.M('Faïence', 'tile'), W, 2.1, .015, 0, 0, -D / 2);
});
def('lavabo', 'Meuble vasque', 'floor', P => {
  const b = P.M('Meuble', P.p(['wood', 'lacq', 'woodpaint'])), W = P.p([.6, .8, 1, 1.2]), D = .48, top = P.M('Plan', P.p(['stone', 'wood', 'white'])), m = P.M('Robinetterie', 'met');
  const hang = P.b(); if (hang) P.box(b, W, .45, D, 0, .4, 0); else { P.legs(P.M('Pieds', 'met'), 'droit', W, D, .3, .03, .025); P.box(b, W, .45, D, 0, .3, 0); }
  const y = hang ? .85 : .75; P.box(top, W + .02, .03, D, 0, y, 0);
  const n = W > .9 ? 2 : 1; for (let i = 0; i < n; i++) { const x = n === 1 ? 0 : (i - .5) * W / 2; P.lathe(P.M('Vasque', 'ceramic'), [[0, 0], [.12, 0], [.2, .1], [.21, .13]], x, y + .03, .03, 40); P.rod(m, [x, y + .03, -.18], [x, y + .3, -.18], .01); P.rod(m, [x, y + .3, -.18], [x, y + .28, -.06], .009); }
});
def('wc', 'WC', 'floor', P => {
  const w = P.M('Céramique', 'white'), hang = P.b();
  const m = P.lathe(w, [[0, 0], [.14, 0], [.17, .25], [.2, .4], [.0, .4]], 0, hang ? .05 : 0, .08, 32); m.scale.z = 1.35;
  P.rbox(w, .4, .32, .16, .03, 0, .42, -.2); P.rbox(P.M('Abattant', 'white'), .38, .02, .46, .02, 0, .41, .07);
});

// ===== Déco =====
def('tapis', 'Tapis', 'floor', P => {
  const rug = P.M('Motif', 'rug'), round = P.b(.25);
  if (round) { const R = P.f(.8, 1.4); const m = P.cyl(rug, R, R, .012, 0, 0, 0, 64); }
  else { const W = P.f(1.6, 3.2), D = W * P.f(.55, .75); P.box(rug, W, .012, D, 0, 0, 0); if (P.b(.4)) [-1, 1].forEach(s => { for (let i = 0; i < 30; i++) P.box(P.M('Franges', 'white'), .006, .004, .06, -W / 2 + .02 + i * (W - .04) / 29, 0, s * (D / 2 + .03)); }); }
});
def('plante', 'Plante en pot', 'floor', P => {
  const pot = P.M('Pot', P.p(['terracotta', 'terracotta', 'ceramic'])), lf = P.M('Feuillage', 'leaf'), v = P.i(0, 5), ph = P.f(.25, .45), pr = P.f(.14, .24);
  if (P.b(.3)) { P.lathe(pot, [[0, 0], [pr * .8, 0], [pr, ph], [pr * 1.05, ph]], 0, 0, 0); } else P.cyl(pot, pr, pr * .8, ph, 0, 0, 0, 32);
  if (P.b(.25)) P.legs(P.M('Support', 'wood'), 'compas', pr * 2, pr * 2, .02, 0, .02);
  P.cyl(P.M('Terre', 'soil'), pr * .95, pr * .95, .005, 0, ph - .03, 0, 24);
  const y = ph - .02;
  if (v === 0) { // monstera
    const n = P.i(6, 12); for (let i = 0; i < n; i++) { const a = P.f(0, TAU), h = P.f(.35, 1), x = Math.cos(a) * .12, z = Math.sin(a) * .12; P.rod(P.M('Tiges', 'leaf'), [0, y, 0], [x * 2, y + h, z * 2], .006); P.leaf(lf, P.f(.3, .45), P.f(.3, .4), x * 2, y + h, z * 2, -a + Math.PI / 2, -P.f(.2, .7), .2, .15); }
  } else if (v === 1) { // ficus
    const tr = P.M('Tronc', 'bark'), H = P.f(1, 1.7); P.rod(tr, [0, y, 0], [P.f(-.1, .1), y + H * .6, P.f(-.1, .1)], .025);
    const lc = P.M('Feuillage dense', 'leafcard'); for (let i = 0; i < 7; i++) P.cards(lc, P.f(.18, .28), P.f(-.22, .22), y + H * P.f(.55, 1), P.f(-.22, .22), P.i(1, 999), 6);
  } else if (v === 2) { // cactus
    const c = P.M('Cactus', 'leaf'), H = P.f(.5, 1.3); P.add(new THREE.CapsuleGeometry(.08, H, 6, 16), c, 0, y + H / 2 + .08, 0);
    for (let i = 0; i < P.i(1, 3); i++) { const s = i % 2 ? 1 : -1, hh = P.f(.2, .5), yy = y + P.f(.25, H * .7); P.add(new THREE.CapsuleGeometry(.05, .14, 4, 12), c, s * .1, yy, 0, 0, 0, Math.PI / 2); P.add(new THREE.CapsuleGeometry(.05, hh, 4, 12), c, s * .18, yy + hh / 2, 0); }
  } else if (v === 3) { // sansevieria
    for (let i = 0; i < P.i(7, 14); i++) P.leaf(lf, P.f(.4, .9), P.f(.06, .1), P.f(-.06, .06), y, P.f(-.06, .06), P.f(0, TAU), -Math.PI / 2 + P.f(.05, .3), .02, .6);
  } else if (v === 4) { // palmier d'intérieur
    const n = P.i(5, 9); for (let i = 0; i < n; i++) { const a = i / n * TAU + P.f(0, .5), h = P.f(.5, 1.1); P.rod(P.M('Tiges', 'leaf'), [0, y, 0], [Math.cos(a) * .2, y + h, Math.sin(a) * .2], .006); P.leaf(lf, P.f(.5, .75), P.f(.18, .26), Math.cos(a) * .2, y + h, Math.sin(a) * .2, -a + Math.PI / 2, -.2, .6, .5); }
  } else { // olivier en pot
    const tr = P.M('Tronc', 'bark'); P.tube(tr, [[0, y, 0], [.05, y + .5, .03], [-.04, y + .9, 0]], .03, 16);
    const lc = P.M('Feuillage olivier', 'olive'); for (let i = 0; i < 8; i++) P.cards(lc, P.f(.15, .24), P.f(-.28, .28), y + P.f(.85, 1.3), P.f(-.28, .28), P.i(1, 999), 6);
  }
});
def('tableau', 'Tableau', 'wall', P => {
  const W = P.f(.5, 1.3), H = W * P.p([1.33, 1.25, .75, 1, .66, 1.5]), y = P.f(1.3, 1.6), fr = P.M('Cadre', P.p(['wood', 'met', 'lacq'])), t = P.f(.015, .04);
  P.box(P.M('Œuvre', 'art'), W, H, .02, 0, y - H / 2, .015);
  [[0, H / 2], [0, -H / 2]].forEach(([x, yy]) => P.box(fr, W + t * 2, t, .04, 0, y + yy - (yy > 0 ? 0 : t), .02));
  [-1, 1].forEach(s => P.box(fr, t, H, .04, s * (W / 2 + t / 2), y - H / 2, .02));
  if (P.b(.3)) P.box(P.M('Passe-partout', 'white'), W, H, .01, 0, y - H / 2, .008);
});
def('miroir', 'Miroir', 'wall', P => {
  const v = P.i(0, 3), fr = P.M('Cadre', P.p(['met', 'wood', 'met'])), mi = P.M('Miroir', 'mirror'), y = P.f(1.3, 1.6);
  if (v === 0) { const R = P.f(.3, .5); P.cyl(mi, R, R, .01, 0, y, .02, 64, Math.PI / 2); P.tor(fr, R, .018, TAU, 0, y, .025); }
  else if (v === 1) { const W = P.f(.5, .8), H = P.f(1.2, 1.8); P.box(mi, W, H - W / 2, .01, 0, y - H / 2, .02); P.cyl(mi, W / 2, W / 2, .01, 0, y - H / 2 + H - W / 2, .02, 48, Math.PI / 2); P.box(fr, W + .04, H - W / 2, .02, 0, y - H / 2, .01); P.cyl(fr, W / 2 + .02, W / 2 + .02, .02, 0, y - H / 2 + H - W / 2, .0, 48, Math.PI / 2); }
  else if (v === 2) { const m = P.cyl(mi, .5, .5, .01, 0, y, .02, 64, Math.PI / 2); m.scale.set(P.f(.6, .9), 1, P.f(1.1, 1.6)); }
  else { const W = P.f(.6, 1.2), H = P.f(.8, 1.4); P.box(fr, W + .06, H + .06, .03, 0, y - H / 2 - .03, .01); P.box(mi, W, H, .01, 0, y - H / 2, .03); }
});
def('rideaux', 'Rideaux', 'wall', P => {
  const fab = P.M('Tissu', 'fab2'), rod = P.M('Tringle', 'met'), W = P.f(1.6, 3), H = P.f(2.2, 2.6), lin = P.b(.4);
  P.cyl(rod, .012, .012, W + .3, -W / 2 - .15, H + .05, .1, 12, 0, -Math.PI / 2);
  [-1, 1].forEach(s => { const pw = W * P.f(.22, .35), geo = new THREE.PlaneGeometry(pw, H, 40, 4), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / pw * 9 * Math.PI) * .035); geo.computeVertexNormals();
    P.add(geo, fab, s * (W / 2 - pw / 2 + .1), H / 2 + .03, .1); });
  if (lin) { const geo = new THREE.PlaneGeometry(W, H, 60, 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 14) * .015); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, getMat('glassF')); m.position.set(0, H / 2 + .03, .07); P.add(geo, P.M('Voilage', 'opal'), 0, H / 2 + .03, .07); }
});
def('deco', 'Objet déco', 'floor', P => {
  const v = P.i(0, 4);
  if (v === 0) { const n = P.i(1, 3); for (let i = 0; i < n; i++) P.lathe(P.M('Vase ' + (i + 1), 'ceramic'), vasePts(P.r, P.f(.15, .5), P.f(.05, .12)), (i - (n - 1) / 2) * .22, 0, P.f(-.05, .05)); }
  else if (v === 1) { let y = 0; for (let i = 0; i < P.i(3, 7); i++) { const h = P.f(.025, .05); P.box(P.M('Livres ' + (i % 3), 'book'), P.f(.18, .28), h, P.f(.13, .2), P.f(-.02, .02), y, 0, P.f(-.2, .2)); y += h; } P.sph(P.M('Objet', 'ceramic'), .05, 0, y + .05, 0); }
  else if (v === 2) { P.lathe(P.M('Coupe', 'ceramic'), [[0, 0], [.06, 0], [.16, .07], [.17, .08]]); for (let i = 0; i < 6; i++) P.sph(P.M('Sphères', 'met'), .035, P.f(-.07, .07), .06, P.f(-.07, .07)); }
  else if (v === 3) { const c = P.M('Bougies', 'white'), f = P.M('Flamme', 'bulb'); for (let i = 0; i < 3; i++) { const h = P.f(.1, .3), x = (i - 1) * .09; P.cyl(c, .03, .03, h, x, 0, 0, 16); P.sph(f, .008, x, h + .015, 0, 1, 2, 1, 8); } P.light(0, .35, 0, '#ffb35c', .35, 2.5); }
  else { P.lathe(P.M('Vase', 'ceramic'), vasePts(P.r, .3, .07)); for (let i = 0; i < 7; i++) { const a = P.f(0, TAU), h = P.f(.35, .6); P.rod(P.M('Tiges', 'leaf'), [0, .28, 0], [Math.cos(a) * .12, .28 + h, Math.sin(a) * .12], .003); P.sph(P.M('Fleurs', 'flower'), .03, Math.cos(a) * .12, .28 + h, Math.sin(a) * .12, 1, 1, 1, 10); } }
});
def('cheminee', 'Cheminée', 'wall', P => {
  const st = P.M('Manteau', P.p(['stone', 'stone', 'paint'])), W = P.f(1.2, 1.8), H = P.f(1, 1.2), v = P.b(.5);
  if (v) { P.box(st, W, H, .4, 0, 0, .2); P.box(P.M('Foyer', 'c:#141414|0.9|0'), W * .55, H * .55, .05, 0, .1, .4); P.box(st, W + .15, .06, .45, 0, H, .22); }
  else { P.box(st, W, .15, .5, 0, 0, .25); P.box(P.M('Foyer', 'met'), W * .7, H * .7, .35, 0, .15, .2); P.box(P.M('Vitre', 'glass'), W * .6, H * .5, .01, 0, .2, .38); }
  P.box(P.M('Bûches', 'bark'), W * .3, .06, .08, 0, v ? .1 : .2, .3); P.sph(P.M('Flammes', 'fire'), .12, 0, v ? .22 : .32, .3, 1.6, 1, .6, 12);
  P.light(0, .5, .7, '#ff8a3a', 1.3, 6);
});

// ===== Structure =====
def('escalier', 'Escalier', 'floor', P => {
  const s = P.M('Marches', P.p(['wood', 'wood', 'stone'])), fr = P.M('Limons', P.p(['met', 'woodpaint', 'wood'])), W = P.f(.9, 1.1), n = 15, rise = 3 / n, run = .27, v = P.i(0, 2);
  for (let i = 0; i < n; i++) { if (v === 2) P.box(s, W, rise * (i + 1), run, 0, 0, -i * run); else P.box(s, W, .05, run + .02, 0, rise * (i + 1) - .05, -i * run); }
  if (v === 0) [-1, 1].forEach(k => { const x = k * (W / 2 + .02); const a = [x, -.05, run / 2], b = [x, 3 - .05, -n * run + run / 2]; P.rod(fr, a, b, .03, 4); });
  if (v === 1) P.rod(fr, [0, 0, run / 2], [0, 3, -n * run + run / 2], .1, 6);
  const rail = P.M('Rampe', P.p(['met', 'glass', 'wood']));
  if (rail.k === 'glass') P.add(new THREE.BoxGeometry(.012, 1, n * run), rail, W / 2 + .02, 1.5 + .45, -n * run / 2 + run / 2, Math.atan2(3, n * run));
  else { for (let i = 0; i < n; i += 2) P.cyl(P.M('Balustres', 'met'), .008, .008, .9, W / 2 - .03, rise * (i + 1), -i * run, 8); P.rod(rail, [W / 2 - .03, .9 + rise, 0], [W / 2 - .03, .9 + 3, -(n - 1) * run], .022, 12); }
});
def('pergola', 'Pergola', 'floor', P => {
  const w = P.M('Structure', P.p(['outdoor', 'wood', 'met'])), W = P.f(3, 5), D = P.f(3, 4.2), H = P.f(2.4, 2.7);
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => P.box(w, .12, H, .12, a * W / 2, 0, b * D / 2));
  [-1, 1].forEach(b => P.box(w, W + .4, .18, .08, 0, H, b * D / 2));
  const n = Math.floor(W / .35); for (let i = 0; i <= n; i++) P.box(w, .05, .12, D + .5, -W / 2 + i * W / n, H + .18, 0);
  if (P.b(.6)) { const lf = P.M('Grimpante', 'leafcard'); for (let i = 0; i < 6; i++) P.cards(lf, P.f(.3, .45), P.f(-W / 2, W / 2), H + .3, P.f(-D / 2, D / 2), P.i(1, 999), 5, false); for (let i = 0; i < 6; i++) P.sph(P.M('Fleurs', 'flower'), .05, P.f(-W / 2, W / 2), H + .35, P.f(-D / 2, D / 2), 1, 1, 1, 8); }
  if (P.b(.25)) { for (let i = 0; i < 4; i++) { const x = -W / 2 + (i + .5) * W / 4; P.cyl(P.M('Guirlande', 'met'), .002, .002, .25, x, H - .25, 0, 4); P.sph(P.M('Ampoules', 'bulb'), .05, x, H - .3, 0); } P.light(0, H - .4, 0, '#ffc477', 1, 7); }
});
def('abri', 'Abri de jardin', 'floor', P => {
  const wall = P.M('Bardage', 'plank'), roof = P.M('Toiture', 'roof'), W = P.f(2.2, 3.2), D = P.f(2, 2.6), H = 2.1, frm = P.M('Huisseries', 'white');
  P.box(wall, W, H, D, 0, 0, 0);
  const rh = D / 2 * .7, half = Math.hypot(D / 2 + .25, rh);
  [-1, 1].forEach(s => { const m = P.box(roof, W + .4, .05, half, 0, H + rh / 2 - .03, s * (D / 4 + .06)); m.rotation.x = s * Math.atan2(rh, D / 2); });
  const geo = new THREE.BufferGeometry(); const v = []; [-1, 1].forEach(s => v.push(s * W / 2, H, D / 2, s * W / 2, H, -D / 2, s * W / 2, H + rh, 0)); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); P.add(geo, wall);
  P.box(P.M('Porte', 'woodpaint'), .8, 1.85, .04, -W / 4, 0, D / 2); P.box(frm, .9, .06, .05, -W / 4, 1.85, D / 2); P.box(P.M('Fenêtre', 'glass'), .6, .5, .02, W / 4, 1, D / 2 + .01); P.box(frm, .66, .04, .05, W / 4, .97, D / 2 + .01);
});

// ===== Jardin : végétation réaliste =====
const _V = (x, y, z) => new THREE.Vector3(x, y, z);
// branche effilée le long d'une courbe, UV en mètres pour l'écorce, évasement au pied
function limbGeo(pts, r0, r1, radial, flare, seed) {
  const curve = new THREE.CatmullRomCurve3(pts), len = curve.getLength(), N = Math.max(2, Math.ceil(len / .14));
  const fr = curve.computeFrenetFrames(N, false), pos = [], nor = [], uv = [], idx = [], circ = TAU * (r0 + r1) / 2;
  for (let i = 0; i <= N; i++) {
    const t = i / N, P = curve.getPointAt(t), n = fr.normals[i], b = fr.binormals[i];
    let r = r0 + (r1 - r0) * Math.pow(t, .75); if (flare) r *= 1 + flare * Math.exp(-t * len / (r0 * 2.2));
    for (let j = 0; j <= radial; j++) {
      const a = j / radial * TAU, ca = Math.cos(a), sa = Math.sin(a), jj = j % radial;
      const bump = 1 + (hash3(i, jj, seed, 7) - .5) * .1 + (flare ? Math.max(0, Math.sin(a * 5 + seed)) * flare * .5 * Math.exp(-t * len / (r0 * 1.5)) : 0);
      const dx = n.x * ca + b.x * sa, dy = n.y * ca + b.y * sa, dz = n.z * ca + b.z * sa;
      pos.push(P.x + dx * r * bump, P.y + dy * r * bump, P.z + dz * r * bump); nor.push(dx, dy, dz); uv.push(j / radial * Math.max(circ, .12), t * len);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < radial; j++) { const a = i * (radial + 1) + j, b2 = a + radial + 1; idx.push(a, b2, a + 1, a + 1, b2, b2 + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
// Arbre procédural : tronc, charpentières, rameaux, puis rameaux feuillus (cartes) au bout
function growTree(P, o) {
  const limbs = [], spots = [];
  const rot = (d, ang) => { const ax = _V(P.f(-1, 1), P.f(-.3, .3), P.f(-1, 1)).cross(d).normalize(); return d.clone().applyAxisAngle(ax, ang).normalize(); };
  function branch(p0, dir, len, r0, depth) {
    const pts = [p0.clone()]; let p = p0.clone(), d = dir.clone();
    for (let k = 1; k <= 3; k++) { d.add(_V(P.f(-.22, .22) * o.wiggle, o.up[depth] * .3, P.f(-.22, .22) * o.wiggle)).normalize(); p = p.clone().addScaledVector(d, len / 3); pts.push(p); }
    const r1 = Math.max(.004, r0 * .42); limbs.push([pts, r0, r1, depth]);
    const curve = new THREE.CatmullRomCurve3(pts);
    if (depth >= o.depth) { for (let t = .35; t <= 1.001; t += o.leafStep / len) spots.push([curve.getPointAt(Math.min(1, t)), curve.getTangentAt(Math.min(1, t))]); return; }
    const nc = depth === 0 ? 0 : P.i(o.kids[0], o.kids[1]);
    for (let c = 0; c < nc; c++) {
      const t = P.f(.3, .95), q = curve.getPointAt(t), tg = curve.getTangentAt(t);
      branch(q, rot(tg, P.f(.45, .95)), len * P.f(.5, .7), Math.max(.005, (r0 + (r1 - r0) * t) * .62), depth + 1);
    }
    if (depth >= 1) { const q = curve.getPointAt(1), tg = curve.getTangentAt(1); branch(q, rot(tg, P.f(.1, .35)), len * P.f(.45, .6), r1 * .9, depth + 1); }
  }
  // troncs
  const stems = o.stems || 1;
  for (let s = 0; s < stems; s++) {
    const base = stems > 1 ? _V(P.f(-.35, .35), 0, P.f(-.35, .35)) : _V(0, 0, 0), lean = _V(P.f(-1, 1) * o.lean + base.x * .6, 1, P.f(-1, 1) * o.lean + base.z * .6).normalize();
    const th = o.trunkH * P.f(.85, 1.1), tp = [base]; let p = base.clone();
    for (let k = 1; k <= 4; k++) { p = p.clone().addScaledVector(_V(lean.x + P.f(-.08, .08) * o.wiggle, 1, lean.z + P.f(-.08, .08) * o.wiggle).normalize(), th / 4); tp.push(p); }
    const tr = o.trunkR * (stems > 1 ? .7 : 1);
    limbs.push([tp, tr, tr * .62, 0, o.flare]);
    const tc = new THREE.CatmullRomCurve3(tp);
    const nb = P.i(o.mains[0], o.mains[1]), a0 = P.f(0, TAU);
    for (let i = 0; i < nb; i++) {
      const t = o.split + (1 - o.split) * (i / Math.max(1, nb - 1)) * .9, q = tc.getPointAt(t), az = a0 + i * 2.4 + P.f(-.3, .3), el = P.f(o.elev[0], o.elev[1]);
      const d = _V(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
      branch(q, d, o.mainL * P.f(.75, 1.1) * (1 - t * .25), tr * .62 * P.f(.55, .8), 1);
    }
    if (o.leader) { const q = tc.getPointAt(1); branch(q, _V(lean.x * .5, 1, lean.z * .5).normalize(), o.mainL * .8, tr * .5, 1); }
  }
  // écorce : tous les membres dans un maillage
  const geos = limbs.map(([pts, r0, r1, d, fl], k) => limbGeo(pts, r0, r1, d === 0 ? 14 : d === 1 ? 9 : d === 2 ? 6 : 4, fl || 0, k));
  const bark = mergeGeos(geos); P.add(bark, o.bark, 0, 0, 0, 0, 0, 0, false);
  // couronne : rameaux feuillus orientés depuis la branche, normales vers l'extérieur
  if (!spots.length) return;
  const ctr = _V(0, 0, 0); spots.forEach(s => ctr.add(s[0])); ctr.divideScalar(spots.length); ctr.y -= o.crownDrop || 0;
  // couronne stylisée : un grand dôme + des lobes, couverts de feuilles « en écailles » qui retombent,
  // avec un dégradé clair en haut / sombre et bleuté dessous
  let rx = 0, ymin = 1e9, ymax = -1e9; for (const [q] of spots) { rx = Math.max(rx, Math.hypot(q.x - ctr.x, q.z - ctr.z)); ymin = Math.min(ymin, q.y); ymax = Math.max(ymax, q.y); }
  const ls = o.leafSize, lobeR = Math.max(ls * 1.25, o.clump || 0, rx * .42), centers = [];
  for (const [q] of spots) if (!centers.some(c => c.distanceTo(q) < lobeR * .95)) centers.push(q.clone());
  const lobes = centers.map(c => [c, lobeR * P.f(.85, 1.08)]);
  lobes.push([_V(ctr.x, (ymin + ymax) / 2 + (ymax - ymin) * .18 + (o.crownDrop || 0), ctr.z), Math.max(lobeR, rx * .72)]);
  const bot = ymin - lobeR * .7, top = ymax + lobeR * .9, cards = [], cores = [];
  lobes.forEach(([c, R], ci) => {
    const core = blobGeo(R * .8, ci * 7 + 3, .1, 2); core.scale(1, .85, 1); core.translate(c.x, c.y, c.z); cores.push(core);
    const n = clamp(Math.round(4 * Math.PI * R * R / (ls * ls * .17)), 24, 460);
    for (let k = 0; k < n; k++) {
      const d = _V(P.f(-1, 1), P.f(-1, 1), P.f(-1, 1)); if (d.lengthSq() > 1 || d.lengthSq() < .04) { k--; continue; } d.normalize(); if (d.y < -.5) { d.y = -.5 + (-.5 - d.y) * .3; d.normalize(); }
      const q = c.clone().addScaledVector(d, R * P.f(.9, 1.04));
      if (lobes.some(([c2, R2], j) => j !== ci && q.distanceTo(c2) < R2 * .86)) continue; // caché dans un autre lobe
      const U = _V(0, -1, 0).addScaledVector(d, d.y); if (U.lengthSq() < .02) U.set(P.f(-1, 1), 0, P.f(-1, 1)); U.normalize().lerp(_V(P.f(-1, 1), P.f(-.3, .3), P.f(-1, 1)).normalize(), .25).normalize();
      const s = ls * P.f(.85, 1.2), base = q.clone().addScaledVector(U, -s * .42);
      const on = q.clone().sub(ctr).normalize().multiplyScalar(.5).add(d.clone().multiplyScalar(.5)).normalize();
      cards.push([base.x, base.y, base.z, U.x, U.y, U.z, d.x, d.y, d.z, s, on.x, on.y, on.z, P.i(0, 3), leafGrad((q.y - bot) / (top - bot) * 1.05, P.f(.86, 1.06))]);
    }
  });
  if (cores.length) { const col = new THREE.Color(o.leaf.k.split(/[:|]/)[1] || '#4f7a3a').multiplyScalar(.3); P.add(mergeGeos(cores), { m: getMat('core:#' + col.getHexString()), s: o.leaf.s }, 0, 0, 0, 0, 0, 0, false); }
  P.add(cardsGeo(cards), o.leaf, 0, 0, 0, 0, 0, 0, false);
}
function mergeGeos(geos) {
  let nv = 0, ni = 0; geos.forEach(g => { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni), hasC = geos.some(g => g.attributes.color), col = hasC ? new Float32Array(nv * 3).fill(1) : null; let v = 0, i = 0;
  for (const g of geos) {
    const c = g.attributes.position.count; pos.set(g.attributes.position.array, v * 3);
    if (g.attributes.normal) nor.set(g.attributes.normal.array, v * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, v * 2);
    if (hasC && g.attributes.color) col.set(g.attributes.color.array, v * 3);
    if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k++) idx[i++] = a[k] + v; } else for (let k = 0; k < c; k++) idx[i++] = v + k;
    v += c; g.dispose();
  }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); m.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (hasC) m.setAttribute('color', new THREE.BufferAttribute(col, 3)); m.setIndex(new THREE.BufferAttribute(idx, 1)); return m;
}
const TREE_BASE = { depth: 3, kids: [2, 4], up: [0, .25, .2, .1], wiggle: 1, lean: .08, split: .45, elev: [.45, 1.0], mains: [4, 6], leader: true, leafStep: .28, perSpot: 2, flare: .45 };
def('arbre', 'Arbre feuillu', 'floor', P => {
  const autumn = P.b(.3), H = P.f(5, 8.5);
  growTree(P, { ...TREE_BASE, bark: P.M('Tronc', 'bark'), leaf: P.M('Feuillage', autumn ? 'autumn' : 'leafcard'), trunkH: H * P.f(.36, .46), trunkR: H * P.f(.04, .05), mainL: H * P.f(.38, .5), leafSize: P.f(.8, 1.05), lean: P.f(0, .12), flare: .7 });
});
def('conifere', 'Conifère', 'floor', P => {
  const bark = P.M('Tronc', 'pinebark'), lf = P.M('Aiguilles', 'conifer'), H = P.f(4, 9), slim = P.b(.3), R = H * (slim ? .12 : P.f(.2, .27));
  P.add(limbGeo([_V(0, 0, 0), _V(P.f(-.05, .05), H * .5, 0), _V(0, H, 0)], H * .028, .02, 12, .4, 3), bark, 0, 0, 0, 0, 0, 0, false);
  const cards = [], lim = [];
  const whorls = Math.round(H / (slim ? .3 : .42));
  for (let w = 0; w < whorls; w++) {
    const t = .1 + .88 * w / whorls, y = H * t, L = R * (1 - t) * 1.05 + .35, nb = P.i(5, 7), a0 = P.f(0, TAU);
    for (let b = 0; b < nb; b++) {
      const a = a0 + b / nb * TAU, d = _V(Math.cos(a), -.18 - t * .1, Math.sin(a)).normalize(), p0 = _V(0, y, 0), p1 = p0.clone().addScaledVector(d, L * .55).add(_V(0, .06, 0)), p2 = p0.clone().addScaledVector(d, L).add(_V(0, -L * .12, 0));
      if (L > .5) lim.push(limbGeo([p0, p1, p2], .025 + (1 - t) * .03, .006, 5, 0, w * 9 + b));
      const n = Math.max(3, Math.round(L / .16));
      for (let k = 0; k < n; k++) { const q = p0.clone().lerp(p2, (k + .6) / n), out = _V(Math.cos(a), .25, Math.sin(a)), s = P.f(.85, 1.15) * (slim ? .8 : 1) * (.7 + (1 - t) * .5);
        [-1, 1].forEach(sd => { const dir = _V(Math.cos(a + sd * .6), P.f(-.5, -.1), Math.sin(a + sd * .6)); cards.push([q.x, q.y, q.z, dir.x, dir.y, dir.z, P.f(-.3, .3), 1, P.f(-.3, .3), s, out.x, out.y + .2, out.z, P.i(0, 3), leafGrad(.1 + .95 * q.y / H, P.f(.85, 1.08))]); }); }
    }
  }
  for (let k = 0; k < 5; k++) { const q = _V(0, H - .1 - k * .12, 0); cards.push([q.x, q.y - .2, q.z, P.f(-.2, .2), 1, P.f(-.2, .2), P.f(-1, 1), 0, P.f(-1, 1), .8, 0, 1, 0, P.i(0, 3), leafGrad(1.05)]); }
  for (let k = 0; k < H * 6; k++) { const y = P.f(H * .12, H * .95), rr = R * (1 - y / H) * .45, a = P.f(0, TAU), q = _V(Math.cos(a) * rr, y, Math.sin(a) * rr), d = _V(Math.cos(a), P.f(-.3, .4), Math.sin(a)); cards.push([q.x, q.y, q.z, d.x, d.y, d.z, P.f(-1, 1), 1, P.f(-1, 1), P.f(.8, 1.1) * (.6 + (1 - y / H) * .6), d.x, .3, d.z, P.i(0, 3), leafGrad(.05 + .7 * y / H, .8)]); }
  if (lim.length) P.add(mergeGeos(lim), bark, 0, 0, 0, 0, 0, 0, false);
  P.add(cardsGeo(cards), lf, 0, 0, 0, 0, 0, 0, false);
});
def('palmier', 'Palmier', 'floor', P => {
  const tr = P.M('Stipe', 'palmbark'), lf = P.M('Palmes', 'leaf'), H = P.f(4, 7.5), bend = P.f(-.9, .9);
  const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(_V(bend * t * t, H * t, 0)); }
  P.add(limbGeo(pts, .2, .15, 14, .25, 5), tr, 0, 0, 0, 0, 0, 0, false);
  const top = pts[6], n = P.i(11, 15), pos = [], nor = [], idx = [];
  const quad = (a, b, c, d, nn) => { const k = pos.length / 3; [a, b, c, d].forEach(v => { pos.push(v.x, v.y, v.z); nor.push(nn.x, nn.y, nn.z); }); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  for (let i = 0; i < n; i++) {
    const az = i / n * TAU + P.f(-.15, .15), L = P.f(2, 2.9), rise = P.f(.15, .7), dirH = _V(Math.cos(az), 0, Math.sin(az));
    const rach = t => top.clone().addScaledVector(dirH, L * t).add(_V(0, rise * t * 1.2 - (rise + .5) * t * t * 1.6, 0));
    const side = _V(-Math.sin(az), 0, Math.cos(az));
    for (let k = 1; k < 34; k++) { const t = k / 34, q = rach(t), q2 = rach(t + 1 / 34), ll = .55 * Math.sin(Math.PI * Math.min(1, t * 1.1)) + .08, w = .028;
      [-1, 1].forEach(s => { const tip = q.clone().addScaledVector(side, s * ll).add(_V(0, -ll * .45, 0)).addScaledVector(dirH, ll * .25), nn = _V(0, 1, 0).addScaledVector(side, -s * .3).normalize();
        quad(q, q2, tip.clone().addScaledVector(dirH, w), tip, nn); }); }
    for (let k = 0; k < 12; k++) { const a = rach(k / 12), b = rach((k + 1) / 12); quad(a.clone().addScaledVector(side, -.02), b.clone().addScaledVector(side, -.015), b.clone().addScaledVector(side, .015), a.clone().addScaledVector(side, .02), _V(0, 1, 0)); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.setIndex(idx);
  P.add(g, lf, 0, 0, 0, 0, 0, 0, false);
  for (let i = 0; i < 6; i++) P.sph(P.M('Noix', 'c:#5a4228|0.8|0' && 'bark'), .09, top.x + P.f(-.18, .18), top.y - .25, P.f(-.18, .18), 1, 1, 1, 12);
});
def('bouleau', 'Bouleau', 'floor', P => {
  const H = P.f(5, 8);
  growTree(P, { ...TREE_BASE, bark: P.M('Écorce', 'birch'), leaf: P.M('Feuillage', 'leafcard'), stems: P.i(1, 3), trunkH: H * .55, trunkR: H * .02, mainL: H * .3, leafSize: .6, elev: [.7, 1.2], up: [0, .3, -.15, -.35], droop: -.5, mains: [5, 7], flare: .2, crownDrop: .5 });
});
def('arbre_fleurs', 'Arbre en fleurs', 'floor', P => {
  const H = P.f(3.2, 5);
  growTree(P, { ...TREE_BASE, bark: P.M('Tronc', 'sakurabark'), leaf: P.M('Floraison', 'blossom'), trunkH: H * .35, trunkR: H * .035, mainL: H * .5, leafSize: .62, elev: [.25, .8], split: .6, perSpot: 3, leafStep: .22 });
  const pet = P.M('Pétales au sol', 'flower'), R = H * .5; for (let i = 0; i < 60; i++) P.add(new THREE.CircleGeometry(.025, 5), pet, P.f(-R, R), .012, P.f(-R, R), -Math.PI / 2, 0, 0, false);
});
def('olivier', 'Olivier', 'floor', P => {
  const H = P.f(3, 4.5);
  growTree(P, { ...TREE_BASE, bark: P.M('Tronc', 'c:#8a8070|0.95|0' && 'bark'), leaf: P.M('Feuillage', 'olive'), stems: P.i(2, 3), trunkH: H * .35, trunkR: H * .045, mainL: H * .42, leafSize: .6, wiggle: 2.2, lean: .3, elev: [.3, .8], perSpot: 3, flare: .6 });
});
// ===== Massifs =====
def('buisson', 'Arbuste', 'floor', P => {
  const R = P.f(.5, 1), fl = P.b(.4), lf = P.M('Feuillage', 'leafcard');
  growTree(P, { ...TREE_BASE, bark: P.M('Bois', 'bark'), leaf: lf, stems: P.i(4, 7), trunkH: R * .3, trunkR: .025, mainL: R * .9, mains: [1, 2], leader: false, depth: 2, kids: [2, 3], elev: [.6, 1.2], leafSize: R * .55 + .1, leafStep: .14, perSpot: 2, lean: .7, flare: 0 });
  if (fl) { const f = P.M('Fleurs', 'flower'); const geos = []; for (let i = 0; i < 26; i++) { const a = P.f(0, TAU), b = P.f(.25, 1.3); geos.push(flowerGeo(P.f(.035, .05), Math.cos(a) * R * .85 * Math.sin(b), R * .55 + Math.cos(b) * R * .7, Math.sin(a) * R * .85 * Math.sin(b), P)); } P.add(mergeGeos(geos), f, 0, 0, 0, 0, 0, 0, false); }
});
// fleur à 5 pétales (petit maillage)
function flowerGeo(R, x, y, z, P) {
  const pos = [], nor = [], idx = [], n = P.i(5, 6), a0 = P.f(0, TAU), tilt = P.f(.1, .45);
  pos.push(x, y + R * .12, z); nor.push(0, 1, 0);
  for (let k = 0; k < n; k++) { const a = a0 + k / n * TAU; for (let s = -1; s <= 1; s++) { const b = a + s * .42 / (s ? 1 : 1e9), rr = s ? R * .7 : R; pos.push(x + Math.cos(a + s * .38) * rr, y + rr * tilt, z + Math.sin(a + s * .38) * rr); nor.push(0, 1, 0); } const j = 1 + k * 3; idx.push(0, j, j + 1, 0, j + 1, j + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.setIndex(idx); return g;
}
def('massif', 'Massif de fleurs', 'floor', P => {
  const W = P.f(1.2, 3), D = P.f(.6, 1.2), soil = P.M('Terre', 'soil'), edge = P.b(.6), st = P.M('Tiges', 'leaf'), lf = P.M('Feuillage', 'leafcard');
  P.box(soil, W, .08, D, 0, 0, 0); if (edge) { const b = P.M('Bordure', P.p(['rock', 'wood'])); [-1, 1].forEach(s => { P.box(b, W + .1, .14, .05, 0, 0, s * (D / 2 + .025)); P.box(b, .05, .14, D, s * (W / 2 + .025), 0, 0); }); }
  const nc = P.i(1, 3); const fls = []; for (let k = 0; k < nc; k++) fls.push([P.M('Fleurs ' + (k + 1), 'flower'), []]);
  const stems = [], cards = [];
  for (let i = 0; i < W * D * 34; i++) { const x = P.f(-W / 2 + .06, W / 2 - .06), z = P.f(-D / 2 + .06, D / 2 - .06), h = P.f(.15, .5), tx = x + P.f(-.04, .04), tz = z + P.f(-.04, .04);
    stems.push(limbGeo([_V(x, .07, z), _V((x + tx) / 2, .07 + h * .5, (z + tz) / 2), _V(tx, .07 + h, tz)], .005, .003, 3, 0, i)); P.p(fls)[1].push(flowerGeo(P.f(.03, .055), tx, .07 + h, tz, P)); }
  for (let i = 0; i < W * D * 14; i++) { const x = P.f(-W / 2 + .05, W / 2 - .05), z = P.f(-D / 2 + .05, D / 2 - .05), d = _V(P.f(-1, 1), P.f(.6, 1.2), P.f(-1, 1)).normalize(); cards.push([x, .07, z, d.x, d.y, d.z, P.f(-1, 1), P.f(-.3, .3), P.f(-1, 1), P.f(.22, .34), 0, 1, 0, P.i(0, 3)]); }
  P.add(mergeGeos(stems), st, 0, 0, 0, 0, 0, 0, false); P.add(cardsGeo(cards), lf, 0, 0, 0, 0, 0, 0, false);
  fls.forEach(([h, gs]) => { if (gs.length) P.add(mergeGeos(gs), h, 0, 0, 0, 0, 0, 0, false); });
});
def('haie', 'Haie taillée', 'floor', P => {
  const lf = P.M('Feuillage', 'hedgeleaf'), L = P.f(2, 4), H = P.f(.8, 1.8), T = P.f(.5, .8);
  const g = new THREE.BoxGeometry(L - .12, H - .1, T - .12, Math.round(L * 8), Math.round(H * 8), Math.round(T * 8)), p = g.attributes.position, sd = P.i(1, 999);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = (hash3(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50), sd) - .5) * .07; p.setXYZ(i, x + n, y + n, z + n); }
  g.computeVertexNormals(); P.add(g, lf, 0, H / 2 - .02, 0);
  // rameaux en surface pour un bord feuillu
  const lc = P.M('Feuilles', 'leafcard'), cards = [], dens = 16;
  const face = (n, cx, cy, cz, du, dv, U, V) => { for (let i = 0; i < U * V * dens; i++) { const a = P.f(-.5, .5), b = P.f(-.5, .5), q = _V(cx + du.x * a * U + dv.x * b * V, cy + du.y * a * U + dv.y * b * V, cz + du.z * a * U + dv.z * b * V).addScaledVector(n, -.08);
    const d = n.clone().multiplyScalar(.8).add(_V(P.f(-.6, .6), P.f(-.2, .6), P.f(-.6, .6))).normalize(); cards.push([q.x, q.y, q.z, d.x, d.y, d.z, P.f(-1, 1), P.f(-1, 1), P.f(-1, 1), P.f(.22, .32), n.x, n.y + .3, n.z, P.i(0, 3)]); } };
  face(_V(0, 0, 1), 0, H / 2, T / 2, _V(1, 0, 0), _V(0, 1, 0), L, H); face(_V(0, 0, -1), 0, H / 2, -T / 2, _V(1, 0, 0), _V(0, 1, 0), L, H);
  face(_V(0, 1, 0), 0, H, 0, _V(1, 0, 0), _V(0, 0, 1), L, T); face(_V(1, 0, 0), L / 2, H / 2, 0, _V(0, 0, 1), _V(0, 1, 0), T, H); face(_V(-1, 0, 0), -L / 2, H / 2, 0, _V(0, 0, 1), _V(0, 1, 0), T, H);
  P.add(cardsGeo(cards), lc, 0, 0, 0, 0, 0, 0, false);
});
def('graminees', 'Graminées', 'floor', P => {
  const lf = P.M('Herbes', 'leaf'), n = P.i(60, 110), R = P.f(.3, .6), pl = P.b(.5) ? P.M('Plumets', 'flower') : null, bl = [], pg = [];
  for (let i = 0; i < n; i++) { const a = P.f(0, TAU), r = P.f(0, R * .35), h = P.f(.5, 1.2), x = Math.cos(a) * r, z = Math.sin(a) * r, o = P.f(.25, .6);
    const tip = _V(x + Math.cos(a) * h * o, h * (1 - o * .35), z + Math.sin(a) * h * o), mid = _V(x + Math.cos(a) * h * o * .35, h * .6, z + Math.sin(a) * h * o * .35);
    const c = new THREE.QuadraticBezierCurve3(_V(x, 0, z), mid, tip), side = _V(-Math.sin(a), 0, Math.cos(a)), w = P.f(.006, .012), pos = [], nor = [], idx = [];
    for (let k = 0; k <= 8; k++) { const t = k / 8, q = c.getPoint(t), ww = w * (1 - t * .9); pos.push(q.x - side.x * ww, q.y, q.z - side.z * ww, q.x + side.x * ww, q.y, q.z + side.z * ww); nor.push(Math.cos(a) * .5, .85, Math.sin(a) * .5, Math.cos(a) * .5, .85, Math.sin(a) * .5); if (k < 8) idx.push(k * 2, k * 2 + 1, k * 2 + 3, k * 2, k * 2 + 3, k * 2 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.setIndex(idx); bl.push(g);
    if (pl && i % 3 === 0) { const s = new THREE.SphereGeometry(.022, 6, 5); s.scale(1, 4, 1); s.translate(tip.x, tip.y + .05, tip.z); pg.push(s); } }
  P.add(mergeGeos(bl), lf, 0, 0, 0, 0, 0, 0, false); if (pg.length) P.add(mergeGeos(pg), pl, 0, 0, 0, 0, 0, 0, false);
});
def('potager', 'Carré potager', 'floor', P => {
  const w = P.M('Bois', 'outdoor'), W = P.f(1.2, 2.4), D = P.f(.8, 1.2), H = P.f(.25, .6);
  [-1, 1].forEach(s => { P.box(w, W, H, .05, 0, 0, s * (D / 2 - .025)); P.box(w, .05, H, D, s * (W / 2 - .025), 0, 0); }); P.box(P.M('Terre', 'soil'), W - .1, H - .05, D - .1, 0, 0, 0);
  const lf = P.M('Feuilles', 'leaf'), veg = [P.M('Légumes 1', 'flower'), P.M('Légumes 2', 'c:#d23b2a|0.5|0' && 'flower')];
  for (let i = 0; i < 4; i++) for (let j = 0; j < Math.floor(W / .3); j++) { const x = -W / 2 + .2 + j * .3, z = -D / 2 + .15 + i * (D - .3) / 3; P.blob(lf, P.f(.08, .14), x, H + .05, z, i * 10 + j, .4, 1, .7, 1, 1); if ((i + j) % 3 === 0) P.sph(P.p(veg), .04, x + .05, H + .05, z + .03, 1, 1, 1, 10); }
});
def('pas', 'Pas japonais', 'floor', P => {
  const s = P.M('Pierre', P.p(['rock', 'stone'])), n = P.i(4, 8); let x = 0, z = 0;
  for (let i = 0; i < n; i++) { const m = P.cyl(s, P.f(.22, .3), P.f(.24, .32), .04, x, 0, z, 9, 0, 0, P.f(0, TAU)); m.scale.set(1, 1, P.f(.7, 1)); z -= P.f(.55, .7); x += P.f(-.2, .2); }
});

// ===== Mobilier de jardin =====
def('transat', 'Transat', 'floor', P => {
  const fr = P.M('Structure', 'outdoor'), c = P.M('Matelas', 'cushion'), L = 1.95, W = .68;
  P.legs(fr, 'droit', W, L, .25, .04, .05); P.box(fr, W, .05, L, 0, .25, 0);
  P.rbox(c, W - .06, .07, L * .62, .03, 0, .3, L * .18); P.rbox(c, W - .06, .07, L * .38, .03, 0, .38, -L * .3, 0, .55);
  P.box(fr, W, .04, L * .38, 0, .32, -L * .3).rotation.x = .55;
});
def('salon_jardin', 'Canapé de jardin', 'floor', P => {
  const fr = P.M('Structure', 'outdoor'), c = P.M('Coussins', 'cushion'), n = P.i(2, 3), W = n * .7 + .3, D = .85;
  if (P.b()) { for (let i = 0; i < Math.floor(W / .06); i++) P.box(fr, .03, .6, .03, -W / 2 + i * .06, 0, -D / 2 + .02); P.box(fr, W, .05, D, 0, .25, 0); P.legs(fr, 'droit', W, D, .25, .03, .06); [-1, 1].forEach(s => P.box(fr, .08, .55, D, s * (W / 2 - .04), 0, 0)); }
  else { P.rbox(P.M('Tressage', 'c:#6e5a44|0.9|0' && 'wood'), W, .6, D, .05, 0, 0, 0); }
  for (let i = 0; i < n; i++) { const x = -W / 2 + .15 + (i + .5) * .7; P.rbox(c, .68, .12, D - .2, .04, x, .3, .08); P.rbox(c, .66, .38, .16, .06, x, .4, -D / 2 + .16, 0, -.2); }
});
def('table_jardin', 'Table de jardin', 'floor', P => {
  const fr = P.M('Structure', 'outdoor'), top = P.M('Plateau', P.p(['outdoor', 'stone'])), round = P.b(.4), n = round ? P.i(2, 4) : P.i(4, 6), W = round ? 1.1 : P.f(1.6, 2.2), D = round ? 1.1 : .9;
  if (round) P.cyl(top, W / 2, W / 2, .04, 0, .72, 0, 48); else P.box(top, W, .04, D, 0, .72, 0); P.legs(fr, round ? 'compas' : 'droit', round ? W * .7 : W, round ? D * .7 : D, .72, .06, .05);
  const ch = P.M('Chaises', 'outdoor');
  for (let i = 0; i < n; i++) { let x, z, ry; if (round) { const a = i / n * TAU; x = Math.cos(a) * .85; z = Math.sin(a) * .85; ry = -a - Math.PI / 2; } else { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2); x = -W / 2 + (k + .5) * W / Math.ceil(n / 2); z = s * (D / 2 + .3); ry = s > 0 ? Math.PI : 0; }
    const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry;
    [[-.2, -.2], [.2, -.2], [.2, .2], [-.2, .2]].forEach(([a, b]) => { const m = new THREE.Mesh(boxUV(new THREE.BoxGeometry(.04, .45, .04)), ch.m); m.position.set(a, .225, b); m.castShadow = true; m.userData.slot = ch.s; c.add(m); });
    const s1 = new THREE.Mesh(boxUV(new THREE.BoxGeometry(.46, .04, .46)), ch.m); s1.position.y = .45; s1.castShadow = true; s1.userData.slot = ch.s; c.add(s1);
    const s2 = new THREE.Mesh(boxUV(new THREE.BoxGeometry(.46, .4, .04)), ch.m); s2.position.set(0, .67, -.22); s2.castShadow = true; s2.userData.slot = ch.s; c.add(s2);
    P.add; P.r; c.traverse(o => o.isMesh && (o.receiveShadow = true)); P._g.add(c); }
});
def('parasol', 'Parasol', 'floor', P => {
  const fab = P.M('Toile', 'cushion'), m = P.M('Mât', P.p(['wood', 'met'])), R = P.f(1.2, 1.6), H = 2.4, sq = P.b(.4);
  P.cyl(P.M('Pied', 'stone'), .25, .28, .08, 0, 0, 0, 24); P.cyl(m, .02, .02, H + .1, 0, 0, 0, 10);
  if (sq) { const g = new THREE.ConeGeometry(R * 1.3, .5, 4, 1, true); g.rotateY(Math.PI / 4); P.add(g, fab, 0, H - .1, 0); } else P.add(new THREE.ConeGeometry(R, .45, 16, 1, true), fab, 0, H - .1, 0);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P.rod(m, [0, H - .6, 0], [Math.cos(a) * R * .55, H - .3, Math.sin(a) * R * .55], .008); }
});
def('banc', 'Banc', 'floor', P => {
  const w = P.M('Bois', 'outdoor'), L = P.f(1.2, 2), v = P.i(0, 2);
  if (v === 0) { P.legs(P.M('Pieds', P.p(['met', 'outdoor'])), 'cadre', L, .4, .42, .08, .05); for (let i = 0; i < 4; i++) P.box(w, L, .03, .085, 0, .42, -.15 + i * .1); }
  else if (v === 1) { P.box(P.M('Pierre', 'stone'), .3, .42, .4, -L / 2 + .3, 0, 0); P.box(P.M('Pierre', 'stone'), .3, .42, .4, L / 2 - .3, 0, 0); P.box(w, L, .06, .45, 0, .42, 0); }
  else { P.legs(P.M('Pieds', 'met'), 'droit', L, .5, .42, .05, .04); for (let i = 0; i < 4; i++) P.box(w, L, .03, .1, 0, .42, -.2 + i * .12); for (let i = 0; i < 3; i++) P.box(w, L, .1, .03, 0, .55 + i * .14, -.26); [-1, 1].forEach(s => P.box(P.M('Pieds', 'met'), .04, .5, .04, s * (L / 2 - .05), .42, -.27)); }
});
def('balancoire', 'Balançoire', 'floor', P => {
  const w = P.M('Structure', 'outdoor'), rope = P.M('Cordes', 'c:#c9b28a|0.9|0' && 'white'), H = 2.3, W = 2;
  [-1, 1].forEach(s => { P.rod(w, [s * W / 2, 0, -.7], [s * W / 2, H, 0], .06); P.rod(w, [s * W / 2, 0, .7], [s * W / 2, H, 0], .06); });
  P.cyl(w, .07, .07, W + .2, -W / 2 - .1, H, 0, 12, 0, -Math.PI / 2);
  [-.3, .3].forEach(x => { P.cyl(rope, .008, .008, H - .5, x - .2, .5, 0, 6); P.cyl(rope, .008, .008, H - .5, x + .2, .5, 0, 6); });
  P.box(P.M('Assises', 'outdoor'), .5, .04, .22, -.3, .48, 0); P.box(P.M('Assises', 'outdoor'), .5, .04, .22, .3, .48, 0);
});
// ===== Piscine & déco jardin =====
def('piscine', 'Piscine', 'floor', P => {
  const W = P.f(5, 10), D = P.f(2.6, 4.5), c = P.M('Margelles', P.p(['stone', 'stone', 'outdoor'])), wa = P.M('Eau', 'water'), lin = P.M('Liner', P.p(['c:#5fc3d8|0.3|0', 'c:#9fd6da|0.3|0', 'c:#3d8fa6|0.3|0', 'c:#e8e4dc|0.3|0']));
  P.box(lin, W, .02, D, 0, 0, 0); P.box(wa, W - .02, .01, D - .02, 0, .06, 0);
  const cw = .35; [-1, 1].forEach(s => { P.box(c, W + cw * 2, .08, cw, 0, 0, s * (D / 2 + cw / 2)); P.box(c, cw, .08, D, s * (W / 2 + cw / 2), 0, 0); });
  const m = P.M('Échelle', 'met'); [-.25, .25].forEach(x => P.tube(m, [[W / 2 - .3 + x, -.2, D / 2 - .05], [W / 2 - .3 + x, .6, D / 2 + .05], [W / 2 - .3 + x, .7, D / 2 + .3], [W / 2 - .3 + x, .08, D / 2 + .35]], .02, 16));
  P.light(0, .3, 0, '#7fe3ff', .5, 6);
});
def('bassin', 'Bassin', 'floor', P => {
  const R = P.f(1, 1.8), wa = P.M('Eau', 'water'), rk = P.M('Pierres', 'rock'), sd = P.i(1, 999);
  const m = P.add(new THREE.CircleGeometry(R, 40), wa, 0, .04, 0, -Math.PI / 2, 0, 0, false); m.scale.set(1, P.f(.6, .9), 1); const sy = m.scale.y;
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; P.blob(rk, P.f(.12, .25), Math.cos(a) * R * 1.02, .05, Math.sin(a) * R * sy * 1.02, sd + i, .35, 1, .55, 1, 1); }
  const lf = P.M('Roseaux', 'leaf'); for (let i = 0; i < 18; i++) { const a = P.f(0, 1.3), x = Math.cos(a) * R * .9, z = Math.sin(a) * R * sy * .9; P.rod(lf, [x, 0, z], [x + P.f(-.1, .1), P.f(.6, 1.2), z], .008, 3); }
  for (let i = 0; i < 3; i++) P.add(new THREE.CircleGeometry(.14, 12, 0, 5.6), P.M('Nénuphars', 'leaf'), P.f(-R * .5, R * .5), .055, P.f(-R * .3, R * .3) * sy, -Math.PI / 2, 0, P.f(0, TAU), false);
});
def('barbecue', 'Barbecue', 'floor', P => {
  const b = P.M('Cuve', P.p(['met', 'lacq'])), fr = P.M('Pieds', 'met'), v = P.b();
  if (v) { P.legs(fr, 'compas', .5, .5, .65, .05, .04); P.sph(b, .3, 0, .78, 0, 1, .7, 1); P.cyl(P.M('Grille', 'met'), .29, .29, .01, 0, .8, 0, 32); }
  else { P.box(P.M('Maçonnerie', P.p(['stone', 'rock'])), 1.4, .85, .6, 0, 0, 0); P.box(P.M('Plan', 'stone'), 1.45, .05, .65, 0, .85, 0); P.box(b, .6, .3, .45, -.3, .9, 0); }
});
def('brasero', 'Brasero', 'floor', P => {
  const b = P.M('Vasque', P.p(['met', 'stone'])), sd = P.i(1, 999);
  P.lathe(b, [[0, 0], [.35, 0], [.45, .35], [.5, .38]]); P.box(P.M('Bûches', 'bark'), .4, .06, .08, 0, .12, 0, .6); P.box(P.M('Bûches', 'bark'), .4, .06, .08, 0, .15, 0, -.6);
  P.sph(P.M('Flammes', 'fire'), .15, 0, .3, 0, 1, 1.4, 1, 12); P.light(0, .7, 0, '#ff8a3a', 1.6, 8);
});
def('borne', 'Borne lumineuse', 'floor', P => {
  const b = P.M('Corps', 'met'), H = P.f(.4, .9); if (P.b()) P.cyl(b, .07, .07, H, 0, 0, 0, 24); else P.box(b, .12, H, .12, 0, 0, 0);
  P.cyl(P.M('Diffuseur', 'opal'), .065, .065, .1, 0, H - .14, 0, 24); P.cyl(b, .08, .08, .03, 0, H, 0, 24); P.light(0, H - .1, 0, '#ffd59a', .5, 4);
});
def('lanterne', 'Lampadaire de jardin', 'floor', P => {
  const b = P.M('Structure', 'met'), H = P.f(2.2, 3.2), v = P.b();
  P.cyl(b, .1, .12, .3, 0, 0, 0, 16); P.cyl(b, .04, .05, H, 0, 0, 0, 12);
  if (v) { P.box(P.M('Vitrage', 'opal'), .22, .32, .22, 0, H, 0); P.cyl(b, .02, .2, .12, 0, H + .32, 0, 4); } else { P.sph(P.M('Globe', 'opal'), .2, 0, H + .2, 0); }
  P.light(0, H + .15, 0, '#ffd59a', 1.2, 10);
});

// petit correctif : P._g pour les générateurs qui composent des groupes
const _makeP = makeP;
makeP = function (g, ...a) { const P = _makeP(g, ...a); P._g = g; return P; };

// Catégories du catalogue
const CATS = [
  ['luminaires', 'Luminaires', ['lampadaire', 'lampe', 'suspension', 'applique', 'lustre']],
  ['assises', 'Assises', ['chaise', 'fauteuil', 'tabouret', 'pouf']],
  ['canapes', 'Canapés', ['canape']],
  ['tables', 'Tables', ['table', 'table_basse', 'table_appoint', 'bureau']],
  ['chambre', 'Chambre', ['lit', 'chevet', 'armoire', 'commode']],
  ['rangements', 'Rangements', ['etagere', 'buffet', 'meuble_tv', 'commode']],
  ['cuisine', 'Cuisine', ['cuisine_bas', 'cuisine_haut', 'ilot', 'frigo']],
  ['bain', 'Salle de bain', ['baignoire', 'douche', 'lavabo', 'wc']],
  ['deco', 'Déco', ['tapis', 'plante', 'tableau', 'miroir', 'rideaux', 'deco', 'cheminee']],
  ['structure', 'Structures', ['escalier', 'pergola', 'abri']],
  ['arbres', 'Arbres', ['arbre', 'conifere', 'palmier', 'bouleau', 'arbre_fleurs', 'olivier']],
  ['vegetal', 'Massifs & haies', ['buisson', 'massif', 'haie', 'graminees', 'potager', 'pas']],
  ['jardin', 'Mobilier de jardin', ['transat', 'salon_jardin', 'table_jardin', 'parasol', 'banc', 'balancoire']],
  ['piscine', 'Piscine & feu', ['piscine', 'bassin', 'barbecue', 'brasero', 'borne', 'lanterne']],
];

function buildItem(it) {
  const G = GEN[it.type]; const g = new THREE.Group(); const slots = {};
  const P = makeP(g, rng(it.seed), rng(it.mseed ?? (it.seed * 7 + 3)), STY[it.style] || STY.moderne, it.mats || {}, slots);
  try { G.fn(P); } catch (e) { console.error(it.type, e); }
  mergeItem(g);
  if (it.scale && it.scale !== 1) g.scale.setScalar(it.scale);
  return { g, slots, lights: P.lights };
}
// regroupe les petits maillages de même matière (moins d'appels de dessin, même rendu)
function mergeItem(g) {
  g.updateMatrixWorld(true); const groups = new Map();
  g.traverse(o => { if (!o.isMesh || Array.isArray(o.material) || o.userData.noMerge) return; const k = o.material.uuid + '|' + o.userData.slot + '|' + o.castShadow; (groups.get(k) || groups.set(k, []).get(k)).push(o); });
  const seen = new Set();
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const geos = list.map(o => { let geo = o.geometry; if (seen.has(geo)) geo = geo.clone(); seen.add(geo); if (!geo.attributes.normal) geo.computeVertexNormals(); if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); geo.applyMatrix4(o.matrixWorld); return geo; });
    const m = new THREE.Mesh(mergeGeos(geos), list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = true; m.userData.slot = list[0].userData.slot;
    list.forEach(o => o.parent.remove(o)); g.add(m);
  }
}
function itemName(it) { return GEN[it.type].name + ' « ' + modelName(it.seed) + ' »'; }
