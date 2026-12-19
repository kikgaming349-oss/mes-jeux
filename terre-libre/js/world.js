// ===== Terre Libre — monde : relief infini, biomes, végétation, ressources, ciel, eau =====
'use strict';
THREE.ColorManagement.legacyMode = false;

/* ---------- hasard déterministe & bruit ---------- */
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const WORLD_SEED = 20261219;
const NZ = new THREE.SimplexNoise({ random: mulberry(WORLD_SEED) });
const n2 = (x, z) => NZ.noise(x, z);
function fbm(x, z, o) { let s = 0, a = 1, f = 1, t = 0; for (let i = 0; i < o; i++) { s += a * n2(x * f, z * f); t += a; a *= .5; f *= 2.03 } return s / t }
function ridge(x, z, o) { let s = 0, a = 1, f = 1, t = 0; for (let i = 0; i < o; i++) { let v = 1 - Math.abs(n2(x * f + 31.7, z * f - 12.3)); v *= v; s += a * v; t += a; a *= .5; f *= 2.1 } return s / t }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
function smooth(e0, e1, x) { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t) }
function hash2(x, z) { let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 }

/* ---------- relief : continents, collines, chaînes de montagnes, rivières ---------- */
function height(x, z) {
  const wx = x + fbm(x / 900 + 5, z / 900, 2) * 240, wz = z + fbm(x / 900, z / 900 + 9, 2) * 240;
  const cont = fbm(wx / 2800, wz / 2800, 3);
  let h = cont * 60 + 16;
  h += fbm(wx / 420, wz / 420, 4) * 15;
  const mm = smooth(.02, .5, fbm(wx / 3400 + 40, wz / 3400 - 20, 2));
  h += mm * Math.pow(ridge(wx / 900, wz / 900, 5), 1.7) * 210 * smooth(-.25, .15, cont);
  h += fbm(x / 55, z / 55, 2) * 1.1;
  // relief rocheux de détail : arêtes, éperons et ravines sur les montagnes
  const rock = mm * smooth(-.15, .25, cont) * smooth(30, 80, h);
  if (rock > .01) h += (ridge(x / 85 + 3.1, z / 85 - 7.7, 3) - .55) * 22 * rock + fbm(x / 26, z / 26, 2) * 3.5 * rock;
  h += fbm(x / 170 - 2, z / 170 + 4, 2) * 3.2;
  const rv = Math.abs(fbm(wx / 1600 - 7, wz / 1600 + 3, 3));
  const rw = .028;
  if (rv < rw * 2.2 && h > -3) { const t = smooth(rw * 2.2, rw * .55, rv); h = lerp(h, Math.min(h, -2.6), t * smooth(110, 35, h)) }
  return h;
}
function climate(x, z, h) {
  const T = fbm(x / 4200 + 100, z / 4200, 2) * 1.2 - Math.max(0, h - 25) / 120;
  const M = fbm(x / 3100 - 100, z / 3100 + 50, 2) * 1.2;
  return { T, M };
}
// biome dominant en un point (pour la carte, la végétation et l'ambiance)
function biomeOf(h, T, M, slope) {
  if (h < -.4) return 'eau';
  if (h < 1.9) return 'plage';
  const snowLine = 105 + Math.min(0, T + .3) * 90;
  if (h > snowLine) return 'neige';
  if (slope > .55 || h > 82) return 'roc';
  if (T < -.28) return 'taiga';
  if (T > .32 && M < -.02) return 'savane';
  if (M > .08) return 'foret';
  return 'prairie';
}
const BIOME_NAME = { eau: 'Eau', plage: 'Rivage', neige: 'Neiges éternelles', roc: 'Montagnes', taiga: 'Taïga', savane: 'Savane', foret: 'Forêt', prairie: 'Prairie' };

/* ---------- textures ---------- */
const TL = new THREE.TextureLoader();
const MAXANISO = () => (window.RENDERER ? RENDERER.capabilities.getMaxAnisotropy() : 4);
function tex(name, srgb = true, rep = true) {
  const t = TL.load('tex/' + name);
  if (srgb) t.encoding = THREE.sRGBEncoding;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Math.min(8, MAXANISO());
  return t;
}

/* ---------- uniformes partagés (vent, soleil, temps) ---------- */
const U = {
  uTime: { value: 0 }, uSunView: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, .9, .75) },
  uWind: { value: 1 }, uPlayer: { value: new THREE.Vector3() }, uGrassR: { value: 34 }, uWet: { value: 0 }
};
// ajoute vent + translucidité aux matériaux de feuillage
function foliage(mat, amp, trans) {
  mat.customProgramCacheKey = () => 'fol' + amp + '_' + trans + '_' + (mat.userData.extra || '');
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uTime: U.uTime, uSunView: U.uSunView, uSunCol: U.uSunCol, uWind: U.uWind });
    sh.vertexShader = 'uniform float uTime; uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz;
      #else
        vec3 ip = vec3(0.0);
      #endif
      float hgt = max(position.y, 0.0);
      float ph = uTime * 1.6 + ip.x * .21 + ip.z * .17;
      float sw = (sin(ph) * .6 + sin(ph * 2.3 + position.x * .7) * .25 + sin(uTime * 5.3 + position.z * 2.1 + ip.x) * .12) * uWind;
      transformed.x += sw * ${amp.toFixed(4)} * hgt * hgt * .06;
      transformed.z += sw * ${amp.toFixed(4)} * hgt * hgt * .04;
      transformed.y += sin(uTime * 4.0 + position.x * 3.0 + ip.z) * .02 * uWind * hgt * .1;`);
    sh.fragmentShader = 'uniform vec3 uSunView; uniform vec3 uSunCol;\n' + sh.fragmentShader.replace('#include <output_fragment>', `
      float bl = pow(max(dot(-normalize(vViewPosition), uSunView), 0.0), 5.0);
      outgoingLight += diffuseColor.rgb * min(uSunCol, vec3(1.2)) * bl * ${trans.toFixed(3)};
      outgoingLight += diffuseColor.rgb * uSunCol * .1;
      #include <output_fragment>`);
  };
  return mat;
}

/* ---------- matériaux ---------- */
const MAT = {};
function makeMaterials() {
  const bark = tex('bark_brown_02_diff.jpg'), barkN = tex('bark_brown_02_nor_gl.jpg', false);
  MAT.bark = new THREE.MeshStandardMaterial({ map: bark, normalMap: barkN, roughness: .95, normalScale: new THREE.Vector2(1.2, 1.2) });
  MAT.birch = new THREE.MeshStandardMaterial({ map: bark, normalMap: barkN, roughness: .85, color: 0xffffff });
  MAT.birch.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float lum = dot(diffuseColor.rgb, vec3(.33));
      float st = step(.82, fract(vUv.y * 3.7 + sin(vUv.x * 18.0) * .08)) * step(.3, fract(vUv.x * 5.0 + vUv.y));
      diffuseColor.rgb = mix(vec3(.72,.71,.67) * (0.6 + lum * .6), vec3(.08,.07,.06), st * .85);`);
  };
  MAT.leaf = foliage(new THREE.MeshStandardMaterial({ map: tex('leaves.png', true, false), alphaTest: .45, side: THREE.DoubleSide, roughness: .65, color: new THREE.Color(1.12, 1.12, 1.05) }), .045, 1.0);
  MAT.needle = foliage(new THREE.MeshStandardMaterial({ map: tex('needles.png', true, false), alphaTest: .4, side: THREE.DoubleSide, roughness: .85 }), .03, .6);
  MAT.grass = foliage(new THREE.MeshStandardMaterial({ map: tex('grass.png', true, false), alphaTest: .4, side: THREE.DoubleSide, roughness: .85, color: new THREE.Color(.7, .8, .6) }), 3.5, .45);
  MAT.fern = foliage(new THREE.MeshStandardMaterial({ map: tex('fern.png', true, false), alphaTest: .4, side: THREE.DoubleSide, roughness: .85, color: new THREE.Color(.7, .78, .55) }), 2, 1);
  MAT.flower = foliage(new THREE.MeshStandardMaterial({ map: tex('flowers.png', true, false), alphaTest: .4, side: THREE.DoubleSide, roughness: .8 }), 3, .9);
  const rock = tex('rock_boulder_dry_diff.jpg'), rockN = tex('rock_boulder_dry_nor_gl.jpg', false);
  MAT.rock = new THREE.MeshStandardMaterial({ map: rock, normalMap: rockN, roughness: .92, normalScale: new THREE.Vector2(1.6, 1.6) });
  MAT.ore = new THREE.MeshStandardMaterial({ roughness: .3, metalness: .55, color: 0xffffff });
  MAT.ice = new THREE.MeshStandardMaterial({ color: 0xbfe6ff, roughness: .08, metalness: .1, transparent: true, opacity: .82, emissive: 0x0d2a3a });
  MAT.plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 });
  MAT.sand = new THREE.MeshStandardMaterial({ map: tex('coast_sand_01_diff.jpg'), roughness: 1 });
  MAT.clay = new THREE.MeshStandardMaterial({ color: 0x8a5a40, roughness: .35, metalness: 0 });
  for (const k of ['leaf', 'needle', 'grass', 'fern', 'flower']) MAT[k].shadowSide = THREE.DoubleSide;
}

/* ---------- construction de géométries ---------- */
class GB {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.v = 0 }
  vert(p, n, u, c) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u[0], u[1]); this.c.push(c ? c.r : 1, c ? c.g : 1, c ? c.b : 1); return this.v++ }
  // quad : centre, axe largeur, axe hauteur, normale(s) ; uv plein
  quad(a, b, c, d, nf, col, uv) {
    uv = uv || [[0, 0], [1, 0], [1, 1], [0, 1]];
    const s = this.v;
    [a, b, c, d].forEach((p, k) => this.vert(p, nf(p), uv[k], col));
    this.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
  }
  add(geo, m, col, uvs) {
    const g = geo.index ? geo : geo; const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    const nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), nn = new THREE.Vector3();
    const s = this.v;
    for (let k = 0; k < pos.count; k++) {
      v.fromBufferAttribute(pos, k).applyMatrix4(m); nn.fromBufferAttribute(nor, k).applyMatrix3(nm).normalize();
      this.vert(v, nn, uv ? [uv.getX(k) * (uvs ? uvs[0] : 1), uv.getY(k) * (uvs ? uvs[1] : 1)] : [0, 0], col);
    }
    if (g.index) for (let k = 0; k < g.index.count; k++) this.i.push(s + g.index.getX(k));
    else for (let k = 0; k < pos.count; k++) this.i.push(s + k);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const M4 = () => new THREE.Matrix4();
function cyl(rt, rb, h, seg, hs) { const g = new THREE.CylinderGeometry(rt, rb, h, seg, hs || 1, true); g.translate(0, h / 2, 0); return g }

// tronc légèrement tordu
function trunkGeo(gb, rnd, h, r, flare, bendAmt) {
  const g = new THREE.CylinderGeometry(r * .55, r, h, 9, 8, true); g.translate(0, h / 2, 0);
  const p = g.attributes.position;
  for (let k = 0; k < p.count; k++) {
    const y = p.getY(k), t = y / h;
    const f = 1 + flare * Math.pow(1 - clamp(t * 6, 0, 1), 2);
    p.setX(k, p.getX(k) * f + Math.sin(t * 3 + rnd * 9) * bendAmt * t);
    p.setZ(k, p.getZ(k) * f + Math.cos(t * 2.4 + rnd * 7) * bendAmt * t);
  }
  g.computeVertexNormals();
  gb.add(g, M4(), null, [2, h / 2.5]);
  return (t) => V3(Math.sin(t * 3 + rnd * 9) * bendAmt * t, t * h, Math.cos(t * 2.4 + rnd * 7) * bendAmt * t);
}
function branchGeo(gb, from, to, r) {
  const d = to.clone().sub(from), L = d.length();
  const g = new THREE.CylinderGeometry(r * .35, r, L, 6, 1, true); g.translate(0, L / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize());
  gb.add(g, M4().compose(from, q, V3(1, 1, 1)), null, [1, L / 2]);
}
// grappe de cartes de feuilles orientées aléatoirement ; normales sphériques depuis le centre du houppier
function leafCluster(gb, c, size, rng, crown, nCards) {
  for (let k = 0; k < nCards; k++) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((rng() - .5) * 1.6, rng() * Math.PI, (rng() - .5) * 1.6));
    const ax = V3(1, 0, 0).applyQuaternion(q).multiplyScalar(size / 2), ay = V3(0, 1, 0).applyQuaternion(q).multiplyScalar(size / 2);
    const a = c.clone().sub(ax).sub(ay), b = c.clone().add(ax).sub(ay), cc = c.clone().add(ax).add(ay), d = c.clone().sub(ax).add(ay);
    gb.quad(a, b, cc, d, p => p.clone().sub(crown).normalize().lerp(V3(0, 1, 0), .25).normalize());
  }
}

/* ---------- modèles d'arbres et de plantes (une fois) ---------- */
const MODELS = {};
function buildModels() {
  const rng = mulberry(77);
  // Feuillu (chêne)
  function broad(seed, h, r, crownR, crownY, nb, cardSize, spread, bend) {
    const t = new GB(), l = new GB(), rnd = mulberry(seed);
    const at = trunkGeo(t, rnd(), h * .75, r, .8, bend);
    const crown = V3(0, crownY, 0);
    for (let i = 0; i < nb; i++) {
      const a = i / nb * Math.PI * 2 + rnd() * .6, yy = h * (.42 + rnd() * .3);
      const from = at(yy / (h * .75));
      const L = crownR * (.7 + rnd() * .45);
      const to = from.clone().add(V3(Math.cos(a) * L * spread, L * (.55 + rnd() * .4), Math.sin(a) * L * spread));
      branchGeo(t, from, to, r * .42);
      leafCluster(l, to, cardSize * (.9 + rnd() * .35), rnd, crown, 4);
      leafCluster(l, from.clone().lerp(to, .55).add(V3(0, .5, 0)), cardSize * .8, rnd, crown, 2);
    }
    leafCluster(l, V3(0, crownY + crownR * .55, 0), cardSize * 1.1, rnd, crown, 5);
    for (let i = 0; i < 6; i++) { const a = rnd() * 6.28, rr = crownR * .55 * rnd(); leafCluster(l, V3(Math.cos(a) * rr, crownY + (rnd() - .3) * crownR * .7, Math.sin(a) * rr), cardSize, rnd, crown, 3) }
    return { trunk: t.build(), leaf: l.build() };
  }
  MODELS.chene = broad(11, 10, .42, 4.2, 7.2, 6, 3.6, 1, .25);
  MODELS.bouleau = broad(23, 12, .24, 2.4, 8.8, 5, 2.6, .55, .15);
  MODELS.pommier = broad(31, 5.5, .22, 2.4, 3.8, 5, 2.4, .9, .3);
  // acacia : houppier plat et large
  {
    const t = new GB(), l = new GB(), rnd = mulberry(5);
    const at = trunkGeo(t, rnd(), 4.2, .3, .5, .5);
    const top = at(1); const crown = V3(0, 6.2, 0);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * 6.28 + rnd() * .5, to = top.clone().add(V3(Math.cos(a) * 3.2, 1.8 + rnd() * .5, Math.sin(a) * 3.2));
      branchGeo(t, top, to, .18);
      for (let k = 0; k < 3; k++) {
        const c = to.clone().add(V3((rnd() - .5) * 2, rnd() * .3, (rnd() - .5) * 2));
        const s = 2.8, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + (rnd() - .5) * .5, 0, rnd() * 6));
        const ax = V3(1, 0, 0).applyQuaternion(q).multiplyScalar(s / 2), ay = V3(0, 1, 0).applyQuaternion(q).multiplyScalar(s / 2);
        l.quad(c.clone().sub(ax).sub(ay), c.clone().add(ax).sub(ay), c.clone().add(ax).add(ay), c.clone().sub(ax).add(ay), p => p.clone().sub(crown).normalize().lerp(V3(0, 1, 0), .5).normalize());
      }
      leafCluster(l, to.clone().add(V3(0, .2, 0)), 2.2, rnd, crown, 2);
    }
    MODELS.acacia = { trunk: t.build(), leaf: l.build() };
  }
  // conifère : étages de branches d'aiguilles tombantes
  function conifer(seed, h, r, tiers, startT, maxL, perTier, droop) {
    const t = new GB(), l = new GB(), rnd = mulberry(seed);
    trunkGeo(t, rnd(), h * .86, r, .6, .08);
    for (let k = 0; k < tiers; k++) {
      const tt = k / (tiers - 1), y = h * (startT + (1 - startT) * tt * .97);
      const L = maxL * Math.pow(1 - tt, .85) + .5;
      for (let j = 0; j < perTier; j++) {
        const a = j / perTier * 6.28 + k * 1.1 + rnd() * .4;
        const dir = V3(Math.cos(a), 0, Math.sin(a)), side = V3(-Math.sin(a), 0, Math.cos(a));
        for (const roll of [-.5, 0, .5]) {
          const o = V3(0, y, 0), tip = o.clone().add(dir.clone().multiplyScalar(L)).add(V3(0, -L * droop, 0));
          const w = side.clone().multiplyScalar(L * .36).applyAxisAngle(dir, roll);
          w.y += 0;
          const up = V3(0, 1, 0);
          l.quad(o.clone().sub(w), tip.clone().sub(w), tip.clone().add(w), o.clone().add(w), p => V3(p.x, (p.y - h * .5) * .3 + 1.2, p.z).normalize().lerp(up, .35).normalize(),
            null, [[0, .15], [1, .15], [1, .85], [0, .85]]);
        }
      }
    }
    return { trunk: t.build(), leaf: l.build() };
  }
  MODELS.sapin = conifer(41, 14, .34, 13, .12, 4.2, 7, .32);
  MODELS.pin = conifer(53, 17, .3, 8, .6, 3.6, 7, .12);
  // buisson
  { const l = new GB(), rnd = mulberry(9); for (let i = 0; i < 5; i++) leafCluster(l, V3((rnd() - .5) * .8, .7 + rnd() * .4, (rnd() - .5) * .8), 1.5, rnd, V3(0, .3, 0), 2); MODELS.buisson = { leaf: l.build() } }
  // baies (sphères), pommes
  const fruit = (n, rad, spread, y0, ys, col, seed) => { const g = new GB(), rnd = mulberry(seed); const s = new THREE.IcosahedronGeometry(rad, 1); for (let i = 0; i < n; i++) { const a = rnd() * 6.28, rr = spread * (.5 + rnd() * .5); g.add(s, M4().makeTranslation(Math.cos(a) * rr, y0 + rnd() * ys, Math.sin(a) * rr), col) } return g.build() };
  MODELS.baiesFruit = fruit(26, .07, .85, .5, .8, new THREE.Color(.12, .14, .5), 3);
  MODELS.baiesRouges = fruit(26, .07, .85, .5, .8, new THREE.Color(.7, .05, .08), 4);
  MODELS.pommes = fruit(16, .11, 2.2, 3.0, 2.0, new THREE.Color(.75, .1, .05), 6);
  // touffe d'herbe (cartes croisées)
  function tuft(mat, w, h, n, seed) {
    const g = new GB(), rnd = mulberry(seed);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI + rnd() * .3, dx = Math.cos(a) * w / 2, dz = Math.sin(a) * w / 2, ox = (rnd() - .5) * .3, oz = (rnd() - .5) * .3;
      g.quad(V3(ox - dx, 0, oz - dz), V3(ox + dx, 0, oz + dz), V3(ox + dx, h, oz + dz), V3(ox - dx, h, oz - dz), p => V3(0, 1, 0).lerp(V3(Math.sin(a), 0, -Math.cos(a)), .25).normalize());
    }
    return g.build();
  }
  MODELS.touffe = tuft('grass', 1.0, .62, 4, 1);
  MODELS.hautesHerbes = tuft('grass', 1.6, 1.5, 4, 2);
  MODELS.fleurs = tuft('flower', .9, .6, 2, 3);
  MODELS.fougere = (() => { const g = new GB(), rnd = mulberry(8); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + rnd() * .4, L = 1.1 + rnd() * .4, d = V3(Math.cos(a), 0, Math.sin(a)), s = V3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(.2); const tip = d.clone().multiplyScalar(L).add(V3(0, .55, 0)), mid = V3(0, .05, 0); g.quad(mid.clone().sub(s), mid.clone().add(s), tip.clone().add(s), tip.clone().sub(s), () => V3(0, 1, 0)) } return g.build() })();
  // rochers : icosaèdre déformé
  function rockGeo(seed, det, sq) {
    const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, rnd = mulberry(seed);
    const o = [rnd() * 9, rnd() * 9, rnd() * 9];
    for (let k = 0; k < p.count; k++) {
      const v = V3(p.getX(k), p.getY(k), p.getZ(k));
      const n = 1 + NZ.noise3d(v.x * 1.3 + o[0], v.y * 1.3 + o[1], v.z * 1.3 + o[2]) * .28 + NZ.noise3d(v.x * 4 + o[1], v.y * 4, v.z * 4 + o[2]) * .06;
      v.multiplyScalar(n); v.y *= sq; if (v.y < -.25) v.y = -.25;
      p.setXYZ(k, v.x, v.y, v.z);
    }
    const ng = g.index ? g.toNonIndexed() : g; ng.computeVertexNormals();
    // uv triplanaire approximatif
    const pp = ng.attributes.position, nn = ng.attributes.normal, uv = [];
    for (let k = 0; k < pp.count; k++) { const ax = Math.abs(nn.getX(k)), ay = Math.abs(nn.getY(k)); if (ay > .6) uv.push(pp.getX(k) * .5, pp.getZ(k) * .5); else if (ax > .6) uv.push(pp.getZ(k) * .5, pp.getY(k) * .5); else uv.push(pp.getX(k) * .5, pp.getY(k) * .5) }
    ng.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return ng;
  }
  MODELS.rocher = rockGeo(3, 3, .75);
  MODELS.caillou = rockGeo(9, 1, .6);
  MODELS.tas = rockGeo(12, 2, .35);
  // cristaux / veines de minerai
  { const g = new GB(), rnd = mulberry(15); const cr = new THREE.OctahedronGeometry(.22, 0); for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, y = .2 + rnd() * .5; const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(), rnd() * 6, rnd())); g.add(cr, M4().compose(V3(Math.cos(a) * .78, y, Math.sin(a) * .78), q, V3(1, 1.8 + rnd(), 1))) } MODELS.cristaux = g.build() }
  // branche au sol
  { const g = new GB(); const c = cyl(.03, .05, 1.4, 5); g.add(c, M4().makeRotationZ(Math.PI / 2).setPosition(.7, .05, 0)); const c2 = cyl(.015, .03, .5, 4); g.add(c2, M4().makeRotationZ(1.0).setPosition(.4, .06, 0)); MODELS.branche = g.build() }
  // champignon
  { const g = new GB(); const st = new THREE.CylinderGeometry(.035, .05, .16, 6); st.translate(0, .08, 0); const cap = new THREE.SphereGeometry(.12, 8, 5, 0, 6.29, 0, 1.5); cap.translate(0, .13, 0);
    g.add(st, M4(), new THREE.Color(.92, .88, .8)); g.add(cap, M4(), new THREE.Color(.62, .12, .06));
    g.add(st, M4().makeTranslation(.15, 0, .08).scale(V3(.7, .7, .7)), new THREE.Color(.92, .88, .8)); g.add(cap, M4().makeTranslation(.1, -.03, .05).multiply(M4().makeScale(.7, .7, .7)), new THREE.Color(.55, .35, .18));
    MODELS.champignon = g.build() }
  // coton (tiges + boules blanches)
  { const g = new GB(), rnd = mulberry(4); const st = cyl(.01, .015, .9, 4), ball = new THREE.IcosahedronGeometry(.07, 1); for (let i = 0; i < 7; i++) { const x = (rnd() - .5) * .5, z = (rnd() - .5) * .5, hh = .6 + rnd() * .4; g.add(st, M4().makeTranslation(x, 0, z).multiply(M4().makeScale(1, hh / .9, 1)), new THREE.Color(.3, .35, .15)); g.add(ball, M4().makeTranslation(x, hh, z), new THREE.Color(1, 1, .97)) } MODELS.coton = g.build() }
  // cactus
  { const g = new GB(); const b = new THREE.CapsuleGeometry(.22, 1.4, 4, 10); b.translate(0, .9, 0); g.add(b, M4(), new THREE.Color(.25, .45, .2)); const a = new THREE.CapsuleGeometry(.13, .5, 3, 8); g.add(a, M4().makeTranslation(.32, 1.1, 0), new THREE.Color(.27, .48, .22)); g.add(a, M4().makeTranslation(-.3, .8, 0).multiply(M4().makeScale(.9, .8, .9)), new THREE.Color(.25, .45, .2)); MODELS.cactus = g.build() }
  // roseaux (tiges + massettes)
  { const g = new GB(), rnd = mulberry(2); const st = cyl(.012, .02, 1.8, 4), cat = new THREE.CapsuleGeometry(.04, .2, 2, 6); for (let i = 0; i < 9; i++) { const x = (rnd() - .5) * .7, z = (rnd() - .5) * .7, hh = 1.2 + rnd() * .7; g.add(st, M4().makeTranslation(x, 0, z).multiply(M4().makeScale(1, hh / 1.8, 1)), new THREE.Color(.42, .5, .22)); if (i % 2) g.add(cat, M4().makeTranslation(x, hh - .1, z), new THREE.Color(.33, .2, .1)) } MODELS.roseau = g.build() }
  // nid avec œufs
  { const g = new GB(); const tor = new THREE.TorusGeometry(.22, .08, 6, 12); g.add(tor, M4().makeRotationX(Math.PI / 2).setPosition(0, .07, 0), new THREE.Color(.45, .33, .2)); const egg = new THREE.SphereGeometry(.06, 8, 6); [[0, 0], [.07, .05], [-.06, .04]].forEach(([x, z]) => g.add(egg, M4().makeTranslation(x, .08, z).multiply(M4().makeScale(1, 1.3, 1)), new THREE.Color(.95, .92, .85))); MODELS.nid = g.build() }
  // ruche sauvage
  { const g = new GB(); const s = new THREE.SphereGeometry(.35, 12, 10); g.add(s, M4().makeScale(1, 1.4, 1), new THREE.Color(.72, .55, .25)); const r = new THREE.TorusGeometry(.33, .025, 4, 16); for (let i = -2; i <= 2; i++) g.add(r, M4().makeRotationX(Math.PI / 2).setPosition(0, i * .13, 0).multiply(M4().makeScale(1 - Math.abs(i) * .15, 1 - Math.abs(i) * .15, 1)), new THREE.Color(.5, .36, .15)); MODELS.ruche = g.build() }
  // plantes à feuilles basses (carotte, patate, herbe médicinale, lin)
  MODELS.plante = tuft('fern', .6, .45, 3, 5);
}

/* ---------- définition des ressources du monde ---------- */
// kind: tree | rock | bush | pick | deposit ; mesh(es) à instancier ; drops [id, min, max, proba]
const NODES = {
  chene: { n: 'Chêne', kind: 'tree', meshes: [['chene_t', 'bark'], ['chene_l', 'leaf']], tool: 'hache', min: 1, hp: 6, r: .5, regrow: 3, tint: [.72, .9, .55],
    drops: [['bois', 4, 6], ['ecorce', 1, 2], ['branche', 1, 2], ['feuilles', 1, 3], ['graines', 0, 1]], hand: [['branche', .6], ['feuilles', .4]] },
  bouleau: { n: 'Bouleau', kind: 'tree', meshes: [['bouleau_t', 'birch'], ['bouleau_l', 'leaf']], tool: 'hache', min: 1, hp: 4, r: .32, regrow: 3, tint: [.95, 1.05, .55],
    drops: [['bouleau', 3, 5], ['ecorce', 2, 3], ['branche', 1, 2], ['feuilles', 1, 2]], hand: [['branche', .6], ['ecorce', .3]] },
  pommier: { n: 'Pommier', kind: 'tree', meshes: [['pommier_t', 'bark'], ['pommier_l', 'leaf'], ['pommes', 'plain', 'fruit']], tool: 'hache', min: 1, hp: 4, r: .3, regrow: 3, tint: [.8, .98, .55],
    drops: [['bois', 2, 4], ['branche', 1, 2], ['pomme', 1, 3]], hand: [['branche', .5]], fruit: ['pomme', 2, 4] },
  acacia: { n: 'Acacia', kind: 'tree', meshes: [['acacia_t', 'bark'], ['acacia_l', 'leaf']], tool: 'hache', min: 1, hp: 4, r: .35, regrow: 3, tint: [.85, .95, .45],
    drops: [['bois', 3, 5], ['resine', 0, 1], ['branche', 1, 2]], hand: [['branche', .6]] },
  sapin: { n: 'Sapin', kind: 'tree', meshes: [['sapin_t', 'bark'], ['sapin_l', 'needle']], tool: 'hache', min: 1, hp: 6, r: .42, regrow: 3, tint: [.75, .9, .8],
    drops: [['pin', 4, 6], ['resine', 1, 2], ['ecorce', 1, 1], ['branche', 1, 2]], hand: [['branche', .6], ['resine', .25]] },
  pin: { n: 'Pin', kind: 'tree', meshes: [['pin_t', 'bark'], ['pin_l', 'needle']], tool: 'hache', min: 1, hp: 6, r: .38, regrow: 3, tint: [.85, .95, .75],
    drops: [['pin', 4, 7], ['resine', 1, 3], ['branche', 1, 2]], hand: [['branche', .6], ['resine', .3]] },
  rocher: { n: 'Rocher', kind: 'rock', meshes: [['rocher', 'rock']], tool: 'pioche', min: 1, hp: 6, r: 1.1, regrow: 4, col: [1, 1, 1],
    drops: [['pierre', 4, 6], ['silex', 1, 2], ['caillou', 0, 2]], hand: [['caillou', .5], ['silex', .3]] },
  rocCuivre: { n: 'Veine de cuivre', kind: 'rock', meshes: [['rocher', 'rock'], ['cristaux', 'ore']], tool: 'pioche', min: 1, hp: 7, r: 1.1, regrow: 5, col: [.95, .95, .9], ore: [.15, .75, .55],
    drops: [['cuivre', 3, 5], ['pierre', 1, 3]], hand: [['caillou', .5]] },
  rocEtain: { n: 'Veine d\'étain', kind: 'rock', meshes: [['rocher', 'rock'], ['cristaux', 'ore']], tool: 'pioche', min: 1, hp: 7, r: 1.1, regrow: 5, col: [1.1, 1.1, 1.1], ore: [.85, .88, .9],
    drops: [['etain', 3, 5], ['pierre', 1, 3]], hand: [['caillou', .5]] },
  rocCharbon: { n: 'Filon de charbon', kind: 'rock', meshes: [['rocher', 'rock'], ['cristaux', 'ore']], tool: 'pioche', min: 1, hp: 6, r: 1.1, regrow: 4, col: [.55, .55, .55], ore: [.05, .05, .06],
    drops: [['charbon', 3, 6], ['pierre', 1, 2]], hand: [['caillou', .5]] },
  rocFer: { n: 'Minerai de fer', kind: 'rock', meshes: [['rocher', 'rock'], ['cristaux', 'ore']], tool: 'pioche', min: 2, hp: 9, r: 1.1, regrow: 5, col: [1, .78, .65], ore: [.55, .2, .1],
    drops: [['fer', 3, 5], ['pierre', 1, 3]], hand: [['caillou', .5]] },
  rocOr: { n: 'Filon d\'or', kind: 'rock', meshes: [['rocher', 'rock'], ['cristaux', 'ore']], tool: 'pioche', min: 3, hp: 11, r: 1.1, regrow: 6, col: [1, .95, .85], ore: [1, .75, .15], glow: 1,
    drops: [['or', 2, 4], ['quartz', 0, 1], ['pierre', 1, 2]], hand: [['caillou', .5]] },
  rocQuartz: { n: 'Cristaux de quartz', kind: 'rock', meshes: [['rocher', 'rock'], ['cristaux', 'ore']], tool: 'pioche', min: 3, hp: 9, r: 1.1, regrow: 6, col: [.9, .9, .95], ore: [.85, .8, 1], glow: 1,
    drops: [['quartz', 2, 4], ['pierre', 1, 2]], hand: [['caillou', .5]] },
  rocSoufre: { n: 'Soufre', kind: 'rock', meshes: [['rocher', 'rock'], ['cristaux', 'ore']], tool: 'pioche', min: 3, hp: 8, r: 1.1, regrow: 6, col: [1, .95, .8], ore: [.95, .85, .1],
    drops: [['soufre', 2, 4], ['pierre', 1, 2]], hand: [['caillou', .5]] },
  rocObsidienne: { n: 'Obsidienne', kind: 'rock', meshes: [['rocher', 'rock'], ['cristaux', 'ore']], tool: 'pioche', min: 3, hp: 12, r: 1.1, regrow: 7, col: [.5, .48, .55], ore: [.06, .03, .1],
    drops: [['obsidienne', 2, 3], ['pierre', 1, 2]], hand: [['caillou', .5]] },
  rocSel: { n: 'Rocher de sel', kind: 'rock', meshes: [['rocher', 'rock']], tool: 'pioche', min: 1, hp: 5, r: 1.0, regrow: 4, col: [1.6, 1.55, 1.5],
    drops: [['sel', 2, 4], ['pierre', 0, 1]], hand: [['sel', .4]] },
  glace: { n: 'Bloc de glace', kind: 'rock', meshes: [['tas', 'ice']], tool: 'pioche', min: 1, hp: 4, r: 1.0, regrow: 3, col: [1, 1, 1],
    drops: [['glace', 2, 4]], hand: [['glace', .3]] },
  baies: { n: 'Buisson à baies', kind: 'bush', meshes: [['buisson', 'leaf'], ['baiesFruit', 'plain', 'fruit']], r: .6, regrow: 1, tint: [.6, .85, .5],
    fruit: ['baies', 3, 5], drops: [['feuilles', 1, 2], ['graines', 0, 1], ['branche', 0, 1]] },
  baiesR: { n: 'Buisson de groseilles', kind: 'bush', meshes: [['buisson', 'leaf'], ['baiesRouges', 'plain', 'fruit']], r: .6, regrow: 1, tint: [.7, .88, .5],
    fruit: ['baies', 3, 5], drops: [['feuilles', 1, 2], ['graines', 0, 1]] },
  herbes: { n: 'Hautes herbes', kind: 'pick', meshes: [['hautesHerbes', 'grass']], r: 0, regrow: 1, tint: [.95, 1.05, .75], drops: [['fibre', 2, 3], ['graines', 0, 1, .2]], sickle: 1 },
  lin: { n: 'Lin', kind: 'pick', meshes: [['fleurs', 'flower']], r: 0, regrow: 1, tint: [.7, .8, 1.2], drops: [['lin', 2, 3], ['graines', 0, 1, .25]] },
  coton: { n: 'Coton', kind: 'pick', meshes: [['coton', 'plain']], r: 0, regrow: 2, drops: [['coton', 2, 4]] },
  carotte: { n: 'Carotte sauvage', kind: 'pick', meshes: [['plante', 'fern']], r: 0, regrow: 2, tint: [.8, 1.1, .7], drops: [['carotte', 1, 2], ['graines', 0, 1, .3]] },
  patate: { n: 'Plant de pomme de terre', kind: 'pick', meshes: [['buisson', 'leaf']], scale: .45, r: 0, regrow: 2, tint: [.65, .9, .55], drops: [['patate', 2, 3]] },
  herbe: { n: 'Herbe médicinale', kind: 'pick', meshes: [['plante', 'fern']], r: 0, regrow: 2, tint: [.75, .6, 1.2], drops: [['herbe', 1, 2]] },
  champignon: { n: 'Champignons', kind: 'pick', meshes: [['champignon', 'plain']], r: 0, regrow: 1, drops: [['champignon', 1, 3]] },
  branche: { n: 'Branche', kind: 'pick', meshes: [['branche', 'bark']], r: 0, regrow: 1, drops: [['branche', 1, 2]] },
  caillou: { n: 'Caillou', kind: 'pick', meshes: [['caillou', 'rock']], scale: .22, r: 0, regrow: 1, col: [1, 1, 1], drops: [['caillou', 1, 2], ['silex', 0, 1, .25]] },
  roseau: { n: 'Roseaux', kind: 'pick', meshes: [['roseau', 'plain']], r: 0, regrow: 1, drops: [['roseau', 1, 2], ['fibre', 1, 2]] },
  cactus: { n: 'Cactus', kind: 'pick', meshes: [['cactus', 'plain']], r: .35, regrow: 2, drops: [['cactus', 1, 2], ['fibre', 0, 1]] },
  nid: { n: 'Nid', kind: 'pick', meshes: [['nid', 'plain']], r: 0, regrow: 2, drops: [['oeuf', 1, 3], ['plume', 1, 2], ['branche', 0, 1]] },
  ruche: { n: 'Ruche sauvage', kind: 'pick', meshes: [['ruche', 'plain']], r: 0, regrow: 3, drops: [['miel', 1, 3]], sting: 1 },
  argile: { n: 'Dépôt d\'argile', kind: 'deposit', meshes: [['tas', 'clay']], scale: 1.2, r: 0, regrow: 1, drops: [['argile', 2, 3]], shovel: 1 },
  sable: { n: 'Tas de sable', kind: 'deposit', meshes: [['tas', 'sand']], scale: 1.2, r: 0, regrow: 1, drops: [['sable', 2, 3]], shovel: 1 }
};

/* ---------- table de répartition par biome (probabilité par cellule de 4 m) ---------- */
const SPAWN = {
  foret: [['chene', .17], ['bouleau', .07], ['sapin', .03], ['pommier', .012], ['baies', .03], ['baiesR', .015], ['herbes', .04], ['champignon', .04], ['herbe', .02], ['branche', .06], ['caillou', .02], ['rocher', .012], ['nid', .004]],
  taiga: [['sapin', .2], ['pin', .08], ['bouleau', .02], ['champignon', .025], ['baiesR', .02], ['branche', .06], ['rocher', .03], ['caillou', .025], ['herbe', .008], ['nid', .003]],
  prairie: [['chene', .018], ['pommier', .01], ['bouleau', .008], ['herbes', .09], ['lin', .03], ['carotte', .015], ['patate', .012], ['baies', .015], ['caillou', .025], ['branche', .02], ['rocher', .012], ['nid', .006]],
  savane: [['acacia', .022], ['coton', .04], ['cactus', .02], ['herbes', .06], ['rocher', .014], ['rocSel', .006], ['caillou', .025], ['branche', .01]],
  plage: [['sable', .035], ['rocSel', .006], ['caillou', .02], ['branche', .01], ['rocher', .006]],
  roc: [['rocher', .05], ['pin', .012], ['caillou', .03]],
  neige: [['rocher', .025], ['glace', .03], ['caillou', .01]],
  eau: []
};
// remplacement d'un rocher par un minerai selon l'altitude
function oreFor(h, r) {
  if (h > 85) { if (r < .2) return 'rocObsidienne'; if (r < .4) return 'rocQuartz'; if (r < .55) return 'rocOr'; }
  if (h > 55) { if (r < .1) return 'rocOr'; if (r < .2) return 'rocQuartz'; if (r < .3) return 'rocSoufre'; if (r < .5) return 'rocFer'; if (r < .6) return 'rocCharbon' }
  if (h > 25) { if (r < .18) return 'rocFer'; if (r < .36) return 'rocCuivre'; if (r < .5) return 'rocEtain'; if (r < .65) return 'rocCharbon' }
  if (r < .1) return 'rocCuivre'; if (r < .18) return 'rocEtain'; if (r < .28) return 'rocCharbon'; if (r < .3) return 'rocFer';
  return 'rocher';
}

/* ---------- terrain : matériau à mélange de textures ---------- */
function terrainMaterial(far) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0 });
  const T = {
    tG: tex('forrest_ground_01_diff.jpg'), tF: tex('forest_ground_04_diff.jpg'), tR: tex('rock_boulder_dry_diff.jpg'), tS: tex('coast_sand_01_diff.jpg'), tN: tex('snow_02_diff.jpg'),
    nG: tex('forrest_ground_01_nor_gl.jpg', false), nR: tex('rock_boulder_dry_nor_gl.jpg', false)
  };
  m.userData.T = T;
  m.customProgramCacheKey = () => 'terrain' + (far ? 'F' : 'N');
  m.onBeforeCompile = sh => {
    for (const k in T) sh.uniforms[k] = { value: T[k] };
    sh.uniforms.uTime = U.uTime; sh.uniforms.uWet = U.uWet; sh.uniforms.uPlayer = U.uPlayer; sh.uniforms.uGrassR = U.uGrassR; sh.uniforms.uHole = { value: far ? 1 : 0 };
    sh.uniforms.uHoleR = m.userData.holeR = m.userData.holeR || { value: 300 };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aw; varying vec4 vAw; varying vec3 vWP; varying vec3 vWN; uniform float uHole; uniform float uHoleR; uniform vec3 uPlayer;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vAw = aw;
        if (uHole > .5) { float dd = length(position.xz - uPlayer.xz); if (dd < uHoleR) transformed.y -= 60.0; }`)
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed,1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D tG, tF, tR, tS, tN, nG, nR; uniform float uTime, uWet, uGrassR; uniform vec3 uPlayer; varying vec4 vAw; varying vec3 vWP; varying vec3 vWN;
        vec3 tri(sampler2D t, vec3 p, vec3 w, float s){ return texture2D(t, p.zy*s).rgb*w.x + texture2D(t, p.xz*s).rgb*w.y + texture2D(t, p.xy*s).rgb*w.z; }
        vec3 anti(sampler2D t, vec2 p){ vec3 a = texture2D(t, p*.25).rgb; vec3 b = texture2D(t, p*.071 + vec2(.37,.19)).rgb; return mix(a, b, .38); }`)
      .replace('#include <map_fragment>', `
        vec3 wN = normalize(vWN);
        vec3 bw = pow(abs(wN), vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
        float wF = vAw.x, wR = vAw.y, wS = vAw.z, wSn = vAw.w;
        float wGr = max(0.0, 1.0 - wF - wR - wS - wSn);
        float dist = length(vWP - cameraPosition);
        vec3 cG = anti(tG, vWP.xz * .8) * vec3(.6, .74, .46), cF = mix(anti(tF, vWP.xz * 1.2) * vec3(.62, .58, .5), cG * .6, .4);
        vec3 cR = (tri(tR, vWP, bw, .22) * .55 + tri(tR, vWP, bw, .051) * .45) * vec3(.92, .9, .88);
        vec3 cS = anti(tS, vWP.xz * 1.4), cN = anti(tN, vWP.xz);
        // mélange « par hauteur » : la roche perce l'herbe
        float strata = sin(vWP.y * 1.3 + cR.r * 7.0 + sin(vWP.x * .05 + vWP.z * .04) * 3.0) * .5 + .5;
        cR *= mix(.78, 1.08, strata) * mix(.85, 1.1, texture2D(tR, vWP.xz * .007 + vWP.y * .004).g);
        float hR = dot(cR, vec3(.33)), hG = dot(cG, vec3(.33));
        wR = clamp(wR + (hR - .4) * wR * (1.0 - wR) * 2.5, 0.0, 1.0);
        vec3 col = cG * wGr + cF * wF + cR * wR + cS * wS + cN * wSn;
        col /= max(.001, wGr + wF + wR + wS + wSn);
        // variation à grande échelle contre la répétition
        float macro = texture2D(tF, vWP.xz * .0031).g * 1.4 + .3;
        col *= mix(1.0, macro, .35);
        // sous le tapis d'herbe : sol ombragé et verdi (évite les trous clairs entre les touffes)
        float gz = (1.0 - smoothstep(uGrassR * .55, uGrassR * .95, length(vWP.xz - uPlayer.xz))) * (1.0 - wR) * (1.0 - wSn) * smoothstep(.9, 2.6, vWP.y);
        col = mix(col, col * vec3(.42, .55, .3), gz);
        diffuseColor = vec4(col, 1.0);
        // ligne d'écume au bord de l'eau
        float shore = smoothstep(.55, .1, abs(vWP.y - .05 - sin(uTime * .9 + vWP.x * .15 + vWP.z * .11) * .12));
        float foam = shore * smoothstep(.4, .9, fract(vWP.x * .7 + vWP.z * .5 + uTime * .4 + sin(vWP.z * 1.3) * .3)) * .5;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9), foam * step(-.6, vWP.y) * step(vWP.y, .6));
        // sol humide sous l'eau et près du rivage, et sous la pluie
        float wet = max(smoothstep(.8, -.2, vWP.y), uWet * (1.0 - wSn));
        diffuseColor.rgb *= mix(1.0, .55, wet);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, .25, max(smoothstep(.8,-.2,vWP.y), uWet * .7) * (1.0 - wSn));
        roughnessFactor = mix(roughnessFactor, .55, wSn);`)
      .replace('#include <normal_fragment_maps>', `
        if (dist < 70.0) {
          vec3 bw = pow(abs(normalize(vWN)), vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
          vec3 ng = texture2D(nG, vWP.xz * .25).xyz * 2.0 - 1.0;
          vec3 nr = texture2D(nR, vWP.xz * .16).xyz * 2.0 - 1.0;
          vec3 tx = texture2D(nR, vWP.zy * .22).xyz * 2.0 - 1.0, ty = texture2D(nR, vWP.xz * .22).xyz * 2.0 - 1.0, tz = texture2D(nR, vWP.xy * .22).xyz * 2.0 - 1.0;
          vec3 rockN = vec3(0.0, tx.y, tx.x) * bw.x + vec3(ty.x, 0.0, -ty.y) * bw.y + vec3(tz.x, tz.y, 0.0) * bw.z;
          float rk = clamp(wR + wSn * .5, 0.0, 1.0);
          float k = (1.0 - smoothstep(30.0, 70.0, dist)) * .8;
          vec3 wn = normalize(wN + mix(vec3(ng.x, 0.0, -ng.y), rockN * 1.3, rk) * k);
          normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
        }`);
  };
  return m;
}

/* ---------- gestion des morceaux de terrain ---------- */
const CH = 64;               // taille d'un morceau (m)
const WORLD = {
  chunks: new Map(), scene: null, isDead: () => false, R: 5, RO: 3, RS: 1, lastCx: 1e9, lastCz: 1e9, queue: [],
  meshesByKind: {}, far: null, farC: [1e9, 1e9], terrainMat: null, farMat: null
};
const key = (cx, cz) => cx + ',' + cz;

function sampleGrid(cx, cz, seg) {
  const n = seg + 3, step = CH / seg, H = new Float32Array(n * n);
  const x0 = cx * CH - step, z0 = cz * CH - step;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = height(x0 + i * step, z0 + j * step);
  return { H, n, step, x0, z0 };
}
function buildTerrain(cx, cz, seg) {
  const { H, n, step } = sampleGrid(cx, cz, seg);
  const vs = seg + 1, X0 = cx * CH, Z0 = cz * CH;
  const pos = [], nor = [], col = [], aw = [], idx = [];
  const hs = new Float32Array(vs * vs);
  const cl = climate(X0 + CH / 2, Z0 + CH / 2, 0);
  for (let j = 0; j < vs; j++) for (let i = 0; i < vs; i++) {
    const h = H[(j + 1) * n + (i + 1)];
    const hl = H[(j + 1) * n + i], hr = H[(j + 1) * n + i + 2], hd = H[j * n + i + 1], hu = H[(j + 2) * n + i + 1];
    const nx = (hl - hr) / (2 * step), nz = (hd - hu) / (2 * step), il = 1 / Math.hypot(nx, 1, nz);
    const ny = il;
    const x = X0 + i * step, z = Z0 + j * step;
    hs[j * vs + i] = h;
    pos.push(x, h, z); nor.push(nx * il, ny, nz * il);
    const c = climate(x, z, h), slope = 1 - ny;
    // poids des couches
    const snowLine = 105 + Math.min(0, c.T + .3) * 90 + fbm(x / 40, z / 40, 2) * 6;
    let wSn = smooth(snowLine - 6, snowLine + 4, h) * (1 - smooth(.55, .8, slope) * .7);
    let wS = smooth(2.4, .9, h) * (1 - wSn);
    if (h < -.5) wS = Math.max(wS, .6);
    let wR = Math.max(smooth(.42, .62, slope), smooth(70, 90, h) * .8) * (1 - wSn);
    wR = Math.max(wR, smooth(.25, .45, slope) * .45);
    let wF = (smooth(.0, .3, c.M) * (c.T < .32 ? 1 : .2) + smooth(-.2, -.4, c.T) * .8) * (1 - wR) * (1 - wS) * (1 - wSn);
    wF = Math.min(wF, 1);
    let sum = wF + wR + wS + wSn; if (sum > 1) { wF /= sum; wR /= sum; wS /= sum; wSn /= sum }
    aw.push(wF, wR, wS, wSn);
    // teinte : sécheresse (savane), froid (taïga), fraîcheur (prairie)
    const dry = smooth(.15, .55, c.T) * smooth(.1, -.3, c.M), cold = smooth(-.15, -.5, c.T);
    let r = 1, g = 1, b = 1;
    r *= 1 + dry * .32; g *= 1 + dry * .1; b *= 1 - dry * .35;
    r *= 1 - cold * .12; g *= 1 - cold * .05; b *= 1 + cold * .05;
    const v = .92 + hash2(i + cx * 977, j + cz * 911) * .08;
    col.push(r * v, g * v, b * v);
  }
  for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) {
    const a = j * vs + i, b = a + 1, c = a + vs, d = c + 1;
    if ((i + j) & 1) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b);
  }
  // jupes contre les fissures entre niveaux de détail
  const skirt = (list) => {
    for (let k = 0; k < list.length - 1; k++) {
      const a = list[k], b = list[k + 1];
      const base = pos.length / 3;
      for (const v of [a, b]) { pos.push(pos[v * 3], pos[v * 3 + 1] - 3, pos[v * 3 + 2]); nor.push(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]); col.push(col[v * 3], col[v * 3 + 1], col[v * 3 + 2]); aw.push(aw[v * 4], aw[v * 4 + 1], aw[v * 4 + 2], aw[v * 4 + 3]) }
      idx.push(a, b, base, b, base + 1, base); idx.push(a, base, b, b, base, base + 1);
    }
  };
  const top = [], bot = [], lef = [], rig = [];
  for (let i = 0; i < vs; i++) { top.push(i); bot.push(seg * vs + i); lef.push(i * vs); rig.push(i * vs + seg) }
  skirt(top); skirt(bot); skirt(lef); skirt(rig);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aw', new THREE.Float32BufferAttribute(aw, 4));
  g.setIndex(idx); g.computeBoundingSphere(); g.computeBoundingBox();
  return { g, hs, vs, step };
}

// ressources d'un morceau (déterministes)
function genNodes(ch) {
  const rnd = mulberry((ch.cx * 73856093) ^ (ch.cz * 19349663) ^ WORLD_SEED);
  const nodes = [], cell = 4, per = CH / cell;
  for (let j = 0; j < per; j++) for (let i = 0; i < per; i++) {
    const x = ch.cx * CH + (i + .15 + rnd() * .7) * cell, z = ch.cz * CH + (j + .15 + rnd() * .7) * cell;
    const h = height(x, z);
    const s = slopeLocal(ch, x, z);
    const c = climate(x, z, h);
    let b = biomeOf(h, c.T, c.M, s);
    const r = rnd();
    // rives : argile et roseaux
    if (h > -.6 && h < 1.4 && s < .3) {
      const near = (height(x + 6, z) < -.3) || (height(x - 6, z) < -.3) || (height(x, z + 6) < -.3) || (height(x, z - 6) < -.3);
      if (near) { if (r < .05) { nodes.push(mkNode(ch, nodes.length, 'argile', x, h, z, rnd)); continue } if (r < .11 && b !== 'neige') { nodes.push(mkNode(ch, nodes.length, 'roseau', x, h, z, rnd)); continue } }
    }
    if (b === 'eau') continue;
    // densité modulée par une « clairière » à basse fréquence
    const dens = .55 + .9 * smooth(-.4, .5, fbm(x / 160 + 3, z / 160, 2));
    let acc = 0; const list = SPAWN[b];
    for (const [t, p] of list) {
      acc += p * (NODES[t].kind === 'tree' ? dens : 1);
      if (r < acc) {
        let tt = t;
        if (t === 'rocher') tt = oreFor(h, rnd());
        if (NODES[tt].kind === 'tree' && s > .5) break;
        nodes.push(mkNode(ch, nodes.length, tt, x, h, z, rnd));
        // une ruche dans certains chênes
        if (tt === 'chene' && rnd() < .05) { const a = rnd() * 6.28; nodes.push(mkNode(ch, nodes.length, 'ruche', x + Math.cos(a) * .5, h + 3.4, z + Math.sin(a) * .5, rnd, true)) }
        break;
      }
    }
  }
  return nodes;
}
function mkNode(ch, i, t, x, y, z, rnd, fixedY) {
  const d = NODES[t];
  const sc = (d.scale || 1) * (d.kind === 'tree' ? .8 + rnd() * .45 : d.kind === 'rock' ? .8 + rnd() * .9 : .8 + rnd() * .4);
  return { id: ch.cx + ':' + ch.cz + ':' + i, t, x, y: fixedY ? y : y - (d.kind === 'rock' ? .3 * sc : .05), z, s: sc, ry: rnd() * 6.283, hp: d.hp || 1, ch, inst: [], fruit: true, tv: rnd() };
}
function groundLocal(ch, x, z) {
  const t = ch.terr; if (!t) return height(x, z);
  const fx = (x - ch.cx * CH) / t.step, fz = (z - ch.cz * CH) / t.step;
  const i = clamp(Math.floor(fx), 0, t.vs - 2), j = clamp(Math.floor(fz), 0, t.vs - 2), u = fx - i, v = fz - j;
  const h = t.hs, vs = t.vs;
  const a = h[j * vs + i], b = h[j * vs + i + 1], c = h[(j + 1) * vs + i], d = h[(j + 1) * vs + i + 1];
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function slopeLocal(ch, x, z) { const e = 2; const dx = groundLocal(ch, x + e, z) - groundLocal(ch, x - e, z), dz = groundLocal(ch, x, z + e) - groundLocal(ch, x, z - e); return 1 - 1 / Math.hypot(dx / (2 * e), 1, dz / (2 * e)) }
function groundAt(x, z) { const ch = WORLD.chunks.get(key(Math.floor(x / CH), Math.floor(z / CH))); return ch && ch.terr ? groundLocal(ch, x, z) : height(x, z) }

// maillages instanciés des ressources d'un morceau
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();
function meshGeo(name) {
  const [base, part] = name.split('_');
  if (part === 't') return MODELS[base].trunk; if (part === 'l') return MODELS[base].leaf;
  if (MODELS[name].leaf) return MODELS[name].leaf;
  return MODELS[name];
}
function buildChunkObjects(ch) {
  const groups = {};
  for (const nd of ch.nodes) {
    const d = NODES[nd.t];
    d.meshes.forEach(([mn, mat, role], k) => {
      const gk = mn + '|' + mat; (groups[gk] = groups[gk] || { mn, mat, list: [] }).list.push([nd, k, role]);
    });
  }
  ch.objs = [];
  for (const gk in groups) {
    const G = groups[gk];
    const im = new THREE.InstancedMesh(meshGeo(G.mn), MAT[G.mat], G.list.length);
    im.castShadow = G.mat !== 'plain' || G.mn === 'ruche' || G.mn === 'cactus';
    im.receiveShadow = true;
    G.list.forEach(([nd, k, role], i) => {
      nd.inst[k] = [im, i, role];
      const d = NODES[nd.t];
      if (d.tint && (G.mat === 'leaf' || G.mat === 'needle' || G.mat === 'grass' || G.mat === 'fern' || G.mat === 'flower')) {
        const v = .85 + nd.tv * .3;
        // couleurs d'automne parfois dans les feuillus
        let tr = d.tint[0], tg = d.tint[1], tb = d.tint[2];
        if (G.mat === 'leaf' && nd.t === 'chene' && nd.tv > .9) { tr = 1.3; tg = .75; tb = .3 }
        if (G.mat === 'leaf' && nd.t === 'bouleau' && nd.tv > .85) { tr = 1.25; tg = 1.05; tb = .35 }
        im.setColorAt(i, _c.setRGB(tr * v, tg * v, tb * v));
      } else if (G.mat === 'rock' || G.mat === 'ore') {
        const c = (G.mat === 'ore' ? d.ore : d.col) || [1, 1, 1], v = G.mat === 'ore' ? 1 : .8 + nd.tv * .3;
        im.setColorAt(i, _c.setRGB(c[0] * v, c[1] * v, c[2] * v));
      } else im.setColorAt(i, _c.setRGB(1, 1, 1));
      setInst(nd, k, !WORLD.isDead(nd) && !(role === 'fruit' && !nd.fruit));
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.frustumCulled = false;
    ch.objs.push(im); WORLD.scene.add(im);
  }
}
const _frus = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sph = new THREE.Sphere();
function cullChunks(cam) {
  _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _frus.setFromProjectionMatrix(_pm);
  for (const ch of WORLD.chunks.values()) {
    if (!ch.objs) continue;
    _sph.center.set((ch.cx + .5) * CH, ch.cy !== undefined ? ch.cy : height((ch.cx + .5) * CH, (ch.cz + .5) * CH), (ch.cz + .5) * CH);
    if (ch.cy === undefined) ch.cy = _sph.center.y;
    _sph.radius = CH * .72 + 40;
    const v = _frus.intersectsSphere(_sph);
    for (const o of ch.objs) o.visible = v;
  }
}
function setInst(nd, k, vis) {
  const e = nd.inst[k]; if (!e) return;
  const [im, i] = e;
  const d = NODES[nd.t];
  const sy = d.kind === 'tree' ? nd.s * (.9 + nd.tv * .25) : nd.s;
  _q.setFromAxisAngle(_s.set(0, 1, 0), nd.ry);
  if (d.kind === 'rock' && d.meshes[k][0] === 'rocher') _q.setFromEuler(new THREE.Euler(nd.tv * .4, nd.ry, nd.tv * .3));
  _p.set(nd.x, nd.y, nd.z);
  if (vis) _s.set(nd.s, sy, nd.s); else _s.set(0, 0, 0);
  _m.compose(_p, _q, _s); im.setMatrixAt(i, _m); im.instanceMatrix.needsUpdate = true;
}
function showNode(nd, vis) { const d = NODES[nd.t]; d.meshes.forEach((mm, k) => setInst(nd, k, vis && !(mm[2] === 'fruit' && !nd.fruit))) }
function showFruit(nd, vis) { nd.fruit = vis; NODES[nd.t].meshes.forEach((mm, k) => { if (mm[2] === 'fruit') setInst(nd, k, vis && !WORLD.isDead(nd)) }) }

function disposeObjs(ch) { if (!ch.objs) return; for (const o of ch.objs) { WORLD.scene.remove(o); o.dispose() } ch.objs = null }

function makeChunk(cx, cz, seg) {
  const ch = { cx, cz, seg: 0, mesh: null, terr: null, nodes: null, objs: null };
  WORLD.chunks.set(key(cx, cz), ch);
  setChunkLod(ch, seg);
  return ch;
}
function setChunkLod(ch, seg) {
  if (ch.seg === seg) return;
  const t = buildTerrain(ch.cx, ch.cz, seg);
  if (ch.mesh) { WORLD.scene.remove(ch.mesh); ch.mesh.geometry.dispose() }
  ch.mesh = new THREE.Mesh(t.g, WORLD.terrainMat); ch.mesh.receiveShadow = true; ch.mesh.castShadow = seg >= 32;
  ch.terr = t; ch.seg = seg; WORLD.scene.add(ch.mesh);
}

// mise à jour autour du joueur (budget limité par image)
function worldUpdate(px, pz, budget) {
  const cx = Math.floor(px / CH), cz = Math.floor(pz / CH);
  if (cx !== WORLD.lastCx || cz !== WORLD.lastCz) {
    WORLD.lastCx = cx; WORLD.lastCz = cz;
    const want = new Set();
    const list = [];
    for (let j = -WORLD.R; j <= WORLD.R; j++) for (let i = -WORLD.R; i <= WORLD.R; i++) {
      const d = Math.max(Math.abs(i), Math.abs(j)); if (Math.hypot(i, j) > WORLD.R + .5) continue;
      want.add(key(cx + i, cz + j)); list.push([cx + i, cz + j, d]);
    }
    list.sort((a, b) => a[2] - b[2]);
    WORLD.queue = list;
    for (const [k, ch] of WORLD.chunks) if (!want.has(k)) { if (ch.mesh) { WORLD.scene.remove(ch.mesh); ch.mesh.geometry.dispose() } disposeObjs(ch); WORLD.chunks.delete(k) }
    if (WORLD.farMat) WORLD.farMat.userData.holeR.value = (WORLD.R - 1) * CH;
  }
  let work = 0;
  for (const [x, z, d] of WORLD.queue) {
    if (work >= budget) break;
    const seg = d <= 1 ? 32 : d <= 3 ? 16 : 8;
    let ch = WORLD.chunks.get(key(x, z));
    if (!ch) { makeChunk(x, z, seg); work++; continue }
    if (ch.seg !== seg && (seg > ch.seg || d > 3)) { setChunkLod(ch, seg); work++; continue }
    const wantObj = d <= WORLD.RO;
    if (wantObj && !ch.objs) { if (!ch.nodes) { ch.nodes = genNodes(ch); if (WORLD.onNodes) WORLD.onNodes(ch.nodes) } buildChunkObjects(ch); work++; continue }
    if (!wantObj && ch.objs) { disposeObjs(ch); continue }
  }
  // terrain lointain (montagnes à l'horizon)
  const fx = Math.round(px / 256) * 256, fz = Math.round(pz / 256) * 256;
  if (fx !== WORLD.farC[0] || fz !== WORLD.farC[1]) { WORLD.farC = [fx, fz]; buildFar(fx, fz) }
}
function buildFar(fx, fz) {
  const N = 160, step = 28, half = N * step / 2;
  const pos = [], col = [], aw = [], idx = [], nor = [];
  const H = new Float32Array((N + 1) * (N + 1));
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = height(fx - half + i * step, fz - half + j * step);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = fx - half + i * step, z = fz - half + j * step, h = H[j * (N + 1) + i];
    const hl = H[j * (N + 1) + Math.max(0, i - 1)], hr = H[j * (N + 1) + Math.min(N, i + 1)], hd = H[Math.max(0, j - 1) * (N + 1) + i], hu = H[Math.min(N, j + 1) * (N + 1) + i];
    const nx = (hl - hr) / (2 * step), nz = (hd - hu) / (2 * step), il = 1 / Math.hypot(nx, 1, nz);
    pos.push(x, h - .8, z); nor.push(nx * il, il, nz * il);
    const c = climate(x, z, h), slope = 1 - il;
    const snowLine = 105 + Math.min(0, c.T + .3) * 90;
    const wSn = smooth(snowLine - 6, snowLine + 4, h), wS = smooth(2.4, .9, h) * (1 - wSn), wR = Math.max(smooth(.3, .5, slope), smooth(70, 90, h) * .8) * (1 - wSn);
    const forest = (smooth(0, .3, c.M) + smooth(-.2, -.4, c.T)) * (1 - wR) * (1 - wS) * (1 - wSn);
    aw.push(Math.min(1, forest), wR, wS, wSn);
    const dry = smooth(.15, .55, c.T) * smooth(.1, -.3, c.M);
    // les forêts lointaines paraissent plus sombres (canopée)
    const f = 1 - Math.min(1, forest) * .45;
    col.push((1 + dry * .3) * f, (1 + dry * .08) * f * 1.02, (1 - dry * .35) * f * .9);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b, b, c, d) }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aw', new THREE.Float32BufferAttribute(aw, 4)); g.setIndex(idx);
  g.computeBoundingSphere();
  if (WORLD.far) { WORLD.scene.remove(WORLD.far); WORLD.far.geometry.dispose() }
  WORLD.far = new THREE.Mesh(g, WORLD.farMat); WORLD.far.receiveShadow = false; WORLD.far.frustumCulled = false;
  WORLD.scene.add(WORLD.far);
}
// ressources proches d'un point
function nodesNear(x, z, r) {
  const out = [];
  const c0x = Math.floor((x - r) / CH), c1x = Math.floor((x + r) / CH), c0z = Math.floor((z - r) / CH), c1z = Math.floor((z + r) / CH);
  for (let cz = c0z; cz <= c1z; cz++) for (let cx = c0x; cx <= c1x; cx++) {
    const ch = WORLD.chunks.get(key(cx, cz)); if (!ch || !ch.nodes || !ch.objs) continue;
    for (const n of ch.nodes) { const dx = n.x - x, dz = n.z - z; if (dx * dx + dz * dz < r * r) out.push(n) }
  }
  return out;
}

/* ---------- herbe et fleurs autour du joueur ---------- */
const GRASS = { mesh: null, fl: null, fern: null, cx: 1e9, cz: 1e9, n: 0 };
function initGrass(scene, count) {
  const mk = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; scene.add(m); return m };
  GRASS.n = count;
  GRASS.mesh = mk(MODELS.touffe, MAT.grass, count);
  GRASS.fl = mk(MODELS.fleurs, MAT.flower, Math.floor(count / 6));
  GRASS.fern = mk(MODELS.fougere, MAT.fern, Math.floor(count / 6));
  for (const k of ['grass', 'flower', 'fern']) {
    const prev = MAT[k].onBeforeCompile;
    MAT[k].onBeforeCompile = sh => {
      prev(sh);
      sh.uniforms.uPlayer = U.uPlayer; sh.uniforms.uGrassR = U.uGrassR;
      sh.vertexShader = 'uniform vec3 uPlayer; uniform float uGrassR;\n' + sh.vertexShader.replace('#include <project_vertex>', `
        #ifdef USE_INSTANCING
        { float dg = length(instanceMatrix[3].xz - uPlayer.xz);
          float fade = 1.0 - smoothstep(uGrassR * .7, uGrassR, dg);
          transformed *= fade;
          // l'herbe s'écarte sous les pas du joueur
          vec2 away = instanceMatrix[3].xz - uPlayer.xz; float pd = length(away);
          float push = (1.0 - smoothstep(.3, 1.4, pd)) * max(position.y, 0.0);
          transformed.xz += normalize(away + vec2(.001)) * push * .6; transformed.y -= push * .3; }
        #endif
        #include <project_vertex>`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb *= mix(.38, 1.08, smoothstep(.0, .75, vUv.y));`);
    };
    MAT[k].userData.extra = 'grass';
    MAT[k].needsUpdate = true;
  }
}
function updateGrass(px, pz, force) {
  const step = 6, cx = Math.round(px / step), cz = Math.round(pz / step);
  if (!force && cx === GRASS.cx && cz === GRASS.cz) return;
  GRASS.cx = cx; GRASS.cz = cz;
  const R = U.uGrassR.value, cell = Math.sqrt(Math.PI * R * R / GRASS.n) * 1.05;
  let n = 0, nf = 0, nr = 0;
  const g = GRASS.mesh, fl = GRASS.fl, fe = GRASS.fern;
  const x0 = Math.floor((px - R) / cell), x1 = Math.ceil((px + R) / cell), z0 = Math.floor((pz - R) / cell), z1 = Math.ceil((pz + R) / cell);
  for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
    const r1 = hash2(i, j), r2 = hash2(i + 913, j - 77), r3 = hash2(i - 41, j + 333);
    const x = (i + r1) * cell, z = (j + r2) * cell;
    const dx = x - px, dz = z - pz; if (dx * dx + dz * dz > R * R) continue;
    const ch = WORLD.chunks.get(key(Math.floor(x / CH), Math.floor(z / CH))); if (!ch || !ch.terr) continue;
    const h = groundLocal(ch, x, z); if (h < .3) continue;
    // poids du sol à cet endroit (approximé depuis le climat)
    const c = climate(x, z, h);
    const b = biomeOf(h, c.T, c.M, 0);
    if (b === 'neige' || b === 'plage' || b === 'roc') continue;
    const sl = slopeLocal(ch, x, z); if (sl > .35) continue;
    const dens = b === 'prairie' ? 1 : b === 'savane' ? .9 : b === 'foret' ? .8 : .55;
    if (r3 > dens) continue;
    const s = .7 + r1 * .7;
    _q.setFromAxisAngle(_s.set(0, 1, 0), r2 * 6.28);
    if (b === 'foret' && r3 < .09 && nr < fe.instanceMatrix.count) { _m.compose(_p.set(x, h - .05, z), _q, _s.set(s, s * .9, s)); fe.setMatrixAt(nr, _m); fe.setColorAt(nr, _c.setRGB(.75, .95, .6)); nr++; continue }
    if (b === 'prairie' && r3 < .08 && nf < fl.instanceMatrix.count) { _m.compose(_p.set(x, h - .03, z), _q, _s.set(s, s, s)); fl.setMatrixAt(nf, _m); fl.setColorAt(nf, _c.setRGB(1, 1, 1)); nf++; continue }
    if (n >= g.instanceMatrix.count) continue;
    _m.compose(_p.set(x, h - .04, z), _q, _s.set(s, s * (b === 'savane' ? 1.25 : 1), s));
    g.setMatrixAt(n, _m);
    const dry = smooth(.15, .55, c.T) * smooth(.1, -.3, c.M), cold = smooth(-.15, -.5, c.T), v = .8 + r3 * .3;
    const hue = hash2(Math.floor(x / 7), Math.floor(z / 7)) * .25; g.setColorAt(n, _c.setRGB((.82 + dry * .5 - cold * .1 + hue * .4) * v, (.95 + dry * .05) * v, (.7 - dry * .3) * v));
    n++;
  }
  g.count = n; fl.count = nf; fe.count = nr;
  for (const m of [g, fl, fe]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true }
}

/* ---------- ciel physique : diffusion Rayleigh/Mie, nuages, étoiles, lune ---------- */
const SKY = { mesh: null, mat: null, env: null };
function makeSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sunDir: { value: new THREE.Vector3(0, 1, 0) }, moonDir: { value: new THREE.Vector3(0, -1, 0) }, uTime: U.uTime, uCloud: { value: .45 }, uFog: { value: new THREE.Color() }, uFogAmt: { value: 1 }, uCamY: { value: 0 }, uRain: { value: 0 }, uSunC: { value: new THREE.Color(1, .9, .8) }, uEnvK: { value: 1 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: `
      precision highp float;
      varying vec3 vDir; uniform vec3 sunDir, moonDir, uFog, uSunC; uniform float uTime, uCloud, uFogAmt, uCamY, uRain, uEnvK;
      #define PI 3.14159265
      vec2 rsi(vec3 r0, vec3 rd, float sr){ float a=dot(rd,rd), b=2.0*dot(rd,r0), c=dot(r0,r0)-sr*sr, d=b*b-4.0*a*c; if(d<0.0) return vec2(1e5,-1e5); return vec2((-b-sqrt(d))/(2.0*a),(-b+sqrt(d))/(2.0*a)); }
      vec3 atmosphere(vec3 r, vec3 pSun){
        vec3 r0 = vec3(0,6372e3,0); float rPlanet=6371e3, rAtmos=6471e3;
        vec3 kRlh=vec3(5.5e-6,13.0e-6,22.4e-6); float kMie=21e-6, shRlh=8e3, shMie=1.2e3, g=.758, iSun=22.0;
        vec2 p = rsi(r0, r, rAtmos); if(p.x>p.y) return vec3(0); p.y = min(p.y, rsi(r0, r, rPlanet).x);
        const int IS=12; const int JS=4;
        float iStep=(p.y-p.x)/float(IS), iTime=0.0, iOdR=0.0, iOdM=0.0; vec3 tR=vec3(0), tM=vec3(0);
        float mu=dot(r,pSun), mumu=mu*mu, gg=g*g;
        float pR=3.0/(16.0*PI)*(1.0+mumu), pM=3.0/(8.0*PI)*((1.0-gg)*(mumu+1.0))/(pow(1.0+gg-2.0*mu*g,1.5)*(2.0+gg));
        for(int i=0;i<IS;i++){
          vec3 iPos=r0+r*(iTime+iStep*.5); float iH=length(iPos)-rPlanet;
          float odR=exp(-iH/shRlh)*iStep, odM=exp(-iH/shMie)*iStep; iOdR+=odR; iOdM+=odM;
          float jStep=rsi(iPos,pSun,rAtmos).y/float(JS), jTime=0.0, jOdR=0.0, jOdM=0.0;
          for(int j=0;j<JS;j++){ vec3 jPos=iPos+pSun*(jTime+jStep*.5); float jH=length(jPos)-rPlanet; jOdR+=exp(-jH/shRlh)*jStep; jOdM+=exp(-jH/shMie)*jStep; jTime+=jStep; }
          vec3 att=exp(-(kMie*(iOdM+jOdM)+kRlh*(iOdR+jOdR)));
          tR+=odR*att; tM+=odM*att; iTime+=iStep;
        }
        return iSun*(pR*kRlh*tR+pM*kMie*tM);
      }
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
      float cfbm(vec2 p){ float s=0.0,a=.5; for(int i=0;i<5;i++){ s+=a*vnoise(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
      void main(){
        vec3 d = normalize(vDir);
        vec3 dd = d; dd.y = max(dd.y, .0);
        vec3 col = atmosphere(normalize(dd + vec3(0,.02,0)), sunDir);
        // nuit : lumière lunaire bleutée
        float night = smoothstep(.05, -.2, sunDir.y);
        if (night > .01) col += atmosphere(normalize(dd + vec3(0,.02,0)), moonDir) * .035 * night * vec3(.6,.75,1.0);
        // étoiles
        if (night > .01 && d.y > 0.0) {
          vec3 sp = d * 300.0; vec2 g = floor(sp.xz / (1.0 + d.y) + vec2(sp.y));
          float h = hash(g); float tw = .6 + .4 * sin(uTime * 3.0 + h * 50.0);
          col += vec3(smoothstep(.9965, 1.0, h)) * night * tw * 2.0 * smoothstep(.0, .25, d.y);
          // voie lactée
          float mw = exp(-pow(dot(d, normalize(vec3(.3,.5,.8))) * 3.2, 2.0)) * cfbm(d.xz * 9.0);
          col += vec3(.5,.55,.7) * mw * night * .12;
        }
        // disque solaire et lune
        float sd = dot(d, sunDir);
        col += vec3(1.0,.9,.75) * smoothstep(.99965, .99985, sd) * 60.0 * smoothstep(-.05, .02, sunDir.y);
        float md = dot(d, moonDir);
        col += vec3(.9,.93,1.0) * smoothstep(.9994, .9996, md) * 2.5;
        // nuages
        if (d.y > 0.0) {
          vec2 cp = d.xz / (d.y + .08) * 1.6 + vec2(uTime * .006, uTime * .002);
          float cov = mix(uCloud, .95, uRain);
          float den = smoothstep(1.0 - cov, 1.0 - cov + .35, cfbm(cp));
          float den2 = smoothstep(1.0 - cov, 1.0 - cov + .35, cfbm(cp + sunDir.xz * .06));
          float lit = clamp(1.0 - (den2 - den) * 2.5, 0.0, 1.0);
          vec3 sunC = uSunC;
          vec3 amb = col * .9 + vec3(.04);
          vec3 cc = mix(amb * .7, sunC * (1.2 + pow(max(sd,0.0), 8.0) * 2.5), lit * (1.0 - night * .9));
          cc = mix(cc, vec3(.25,.27,.3) * (1.0 - night * .9), uRain * .6);
          col = mix(col, cc, den * smoothstep(.0, .12, d.y) * .95);
        }
        // fondu dans la brume à l'horizon (même couleur que le brouillard du terrain)
        float hz = 1.0 - smoothstep(-.02, .22 - uRain * .1, d.y);
        col = mix(col, uFog, hz * uFogAmt);
        gl_FragColor = vec4(col * uEnvK, 1.0);
      }`
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(5000, 48, 24), mat);
  m.frustumCulled = false; m.renderOrder = -10;
  SKY.mesh = m; SKY.mat = mat;
  return m;
}
// couleur de la brume (approximation CPU du ciel à l'horizon)
function skyFogColor(sunY, rain, out) {
  const day = smooth(-.12, .3, sunY), golden = Math.exp(-Math.pow((sunY - .03) / .12, 2));
  const r = lerp(.012, .58, day) + golden * .5, g = lerp(.018, .68, day) + golden * .22, b = lerp(.04, .85, day) + golden * .02;
  out.setRGB(r, g, b);
  const gr = (r + g + b) / 3 * .8; out.r = lerp(out.r, gr, rain * .7); out.g = lerp(out.g, gr, rain * .7); out.b = lerp(out.b, gr * 1.05, rain * .7);
  return out;
}

/* ---------- eau : reflets du ciel, vaguelettes, transparence ---------- */
function makeWater() {
  // carte de normales générée (bruit tuilable)
  const S = 256, data = new Uint8Array(S * S * 4), hgt = new Float32Array(S * S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    let v = 0, a = 1;
    for (let o = 1; o <= 4; o++) { const f = o * o; v += a * (Math.sin((i / S) * Math.PI * 2 * f + Math.sin(j / S * 6.28 * o) * 1.3) + Math.cos((j / S) * Math.PI * 2 * f + Math.sin(i / S * 6.28 * (o + 1)) * 1.1)); a *= .5 }
    hgt[j * S + i] = v;
  }
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const dx = hgt[j * S + (i + 1) % S] - hgt[j * S + (i - 1 + S) % S], dz = hgt[((j + 1) % S) * S + i] - hgt[((j - 1 + S) % S) * S + i];
    const n = new THREE.Vector3(-dx * 2, -dz * 2, 1).normalize();
    data.set([(n.x * .5 + .5) * 255, (n.y * .5 + .5) * 255, (n.z * .5 + .5) * 255, 255], (j * S + i) * 4);
  }
  const nt = new THREE.DataTexture(data, S, S); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.needsUpdate = true; nt.generateMipmaps = true; nt.minFilter = THREE.LinearMipmapLinearFilter; nt.magFilter = THREE.LinearFilter;
  const mat = new THREE.MeshStandardMaterial({ color: 0x0b3a40, roughness: .1, metalness: .0, transparent: true, opacity: .86, normalMap: nt, normalScale: new THREE.Vector2(.2, .2), envMapIntensity: 1.4 });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = U.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPw;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPw = (modelMatrix * vec4(transformed,1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vWPw;')
      .replace('#include <normal_fragment_maps>', `
        vec2 wuv = vWPw.xz;
        vec3 n1 = texture2D(normalMap, wuv * .045 + vec2(uTime * .012, uTime * .007)).xyz * 2.0 - 1.0;
        vec3 n2 = texture2D(normalMap, wuv * .11 - vec2(uTime * .018, -uTime * .011)).xyz * 2.0 - 1.0;
        vec3 n3 = texture2D(normalMap, wuv * .6 + vec2(uTime * .05, uTime * .03)).xyz * 2.0 - 1.0;
        vec3 wn = normalize(vec3((n1.xy * .55 + n2.xy * .35 + n3.xy * .12) * .32, 1.0));
        float fd = length(vWPw - cameraPosition); wn.xy *= 1.0 - smoothstep(60.0, 400.0, fd) * .7;
        normal = normalize((viewMatrix * vec4(wn.x, wn.z, -wn.y, 0.0)).xyz);`)
      .replace('#include <output_fragment>', `
        float fres = pow(1.0 - max(dot(normalize(vViewPosition), normal), 0.0), 4.0);
        diffuseColor.a = mix(.72, 1.0, fres);
        #include <output_fragment>`);
  };
  const g = new THREE.PlaneGeometry(6000, 6000, 1, 1); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat); m.position.y = -.05; m.receiveShadow = false; m.renderOrder = 2;
  return m;
}
