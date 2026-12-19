// ===== Terre Libre — le survivant réaliste =====
// Corps humain MakeHuman (CC0) : peau texturée, yeux, dents, 80 formes de corps et de visage,
// squelette de 53 os, animations ; coiffures et vêtements ajustés au corps (tous CC0).
'use strict';

const AV = { ok: false, failed: false, base: null, cache: {}, joints: null, loader: null };

// zones du corps cachées sous les vêtements (bits de l'attribut _CCZONE)
const ZONE = { feet: 1, legs: 2, hips: 4, torso: 8, coat: 16, underwear_m: 32, underwear_f: 64, bra: 128, shorts: 256, shirt: 512, hoodie: 1024, dress: 2048, jacket: 4096, boots: 8192 };
const GARMENT = {
  briefs: { slot: 'underwear', hides: ['underwear_m'] }, panties: { slot: 'underwear', hides: ['underwear_f'] }, bra: { slot: 'bra', hides: ['bra'] },
  tshirt: { slot: 'top', hides: ['torso'], n: 'T-shirt' }, shirt: { slot: 'top', hides: ['shirt'], n: 'Chemise' }, hoodie: { slot: 'top', hides: ['hoodie'], n: 'Sweat' },
  dress: { slot: 'top', hides: ['dress'], n: 'Robe', both: 1 },
  jeans: { slot: 'bottom', hides: ['legs'], n: 'Pantalon' }, shorts: { slot: 'bottom', hides: ['shorts'], n: 'Short' }, skirt: { slot: 'bottom', hides: ['hips'], n: 'Jupe' },
  shoes: { slot: 'shoes', hides: ['feet'], n: 'Chaussures' }, boots: { slot: 'shoes', hides: ['boots'], n: 'Bottes' },
  jacket: { slot: 'outer', hides: ['jacket'] }, trenchcoat: { slot: 'outer', hides: ['coat'] }
};
const HAIRS = [['short02', 'Court'], ['short04', 'Court plaqué'], ['bob02', 'Carré'], ['bob01', 'Carré long'], ['long01', 'Long'], ['ponytail01', 'Queue de cheval'], ['braid01', 'Tresse'], ['afro01', 'Afro'], ['none', 'Rasé']];
const BODY_SLIDERS = [['height', 'Taille', 'height_short', 'height_tall', 1, .45], ['weight', 'Corpulence', 'weight_min', 'weight_max'], ['muscle', 'Muscles', 'muscle_min', 'muscle_max'],
  ['age', 'Âge', 'age_child', 'age_old', .35, 1], ['proportions', 'Silhouette', 'proportions_uncommon', 'proportions_ideal']];
const FACE_SLIDERS = [['noseWidth', 'Largeur du nez', 'nose_width'], ['noseLength', 'Longueur du nez', 'nose_length'], ['noseHeight', 'Hauteur du nez', 'nose_height'],
  ['jawWidth', 'Mâchoire', 'jaw_width'], ['chin', 'Menton', 'chin'], ['cheekbones', 'Pommettes', 'cheekbones'], ['eyeSize', 'Taille des yeux', 'eye_size', .7],
  ['eyeSpacing', 'Écart des yeux', 'eye_spacing'], ['eyeTilt', 'Inclinaison des yeux', 'eye_tilt'], ['lips', 'Lèvres', 'lips'], ['mouthWidth', 'Largeur de la bouche', 'mouth_width'],
  ['earSize', 'Oreilles', 'ear_size'], ['forehead', 'Front', 'forehead', .6]].map(([id, n, stem, s]) => [id, n, 'face_' + stem + '_decr', 'face_' + stem + '_incr', s || 1, s || 1]);
const SKINS = ['#f3d5c0', '#e8b998', '#d9a07a', '#c99a80', '#b57a55', '#9a6340', '#7a4a2c', '#5a341e', '#3e2416'];
const HAIRCOLS = ['#0f0c0a', '#2a1d14', '#3b2a1e', '#5a3a22', '#7a4f2a', '#a8773e', '#d0a865', '#e6cf9a', '#9a3a1e', '#8c8c8c', '#e8e4dc'];
const EYECOLS = ['#4a2f19', '#6b4a28', '#7a7040', '#4c6a3a', '#3e6a8a', '#7aa0c0', '#5a5f66'];
const CLOTHCOLS = ['#2f3a2c', '#4a5a3e', '#6b5a3e', '#8a7350', '#3d4f6b', '#2b3550', '#6b2a24', '#7a6a58', '#c9bca0', '#e2ddd2', '#2b2b30', '#5a5f66'];

function defaultLook(sex) {
  const f = sex === 'f';
  return { sex: f ? 'f' : 'm', skin: '#c99a80', hair: f ? 'long01' : 'short02', hairCol: '#3b2a1e', eyes: '#4a2f19',
    body: { height: 0, weight: 0, muscle: f ? 0 : .25, age: 0, proportions: .4 }, face: {}, breast: .35,
    top: 'tshirt', topCol: '#4a5a3e', bottom: 'jeans', botCol: '#3d4f6b', shoes: 'boots', shoeCol: '#4a3526' };
}
function randomLook() {
  const r = a => a[Math.floor(Math.random() * a.length)], s = Math.random() < .5 ? 'm' : 'f', L = defaultLook(s);
  L.skin = r(SKINS); L.hair = r(s === 'f' ? ['long01', 'ponytail01', 'braid01', 'bob01', 'bob02', 'afro01'] : ['short02', 'short04', 'afro01', 'none', 'short02', 'long01']);
  L.hairCol = r(HAIRCOLS.slice(0, 9)); L.eyes = r(EYECOLS);
  for (const [id] of BODY_SLIDERS) L.body[id] = (Math.random() - .5) * (id === 'age' ? .8 : 1.1);
  for (const [id] of FACE_SLIDERS) L.face[id] = (Math.random() - .5) * 1.2;
  L.top = r(s === 'f' ? ['tshirt', 'shirt', 'hoodie', 'dress'] : ['tshirt', 'shirt', 'hoodie']); L.bottom = r(['jeans', 'jeans', 'shorts'].concat(s === 'f' ? ['skirt'] : []));
  L.shoes = r(['boots', 'shoes']); L.topCol = r(CLOTHCOLS); L.botCol = r(CLOTHCOLS); L.shoeCol = r(['#4a3526', '#2a1f17', '#6b3f24', '#2b2b30']);
  return L;
}

/* ---------- poids des formes (curseurs bipolaires + correctifs) ---------- */
function lookInfluences(L) {
  const w = {}, cl = v => Math.max(-1, Math.min(1, +v || 0));
  const bip = (neg, pos, v, sn, sp) => { v = cl(v); w[neg] = v < 0 ? -v * (sn || 1) : 0; w[pos] = v > 0 ? v * (sp || 1) : 0 };
  bip('gender_female', 'gender_male', L.sex === 'f' ? -1 : 1);
  for (const [id, , n, p, sn, sp] of BODY_SLIDERS) bip(n, p, L.body[id], sn, sp);
  for (const [id, , n, p, sn, sp] of FACE_SLIDERS) bip(n, p, L.face[id], sn, sp);
  const gate = (L.sex === 'f' ? 1 : 0) * Math.max(0, Math.min(1, 1 + cl(L.body.age)));
  bip('breast_cup_min', 'breast_cup_max', (L.breast ?? .35) * 1);
  bip('breast_firm_min', 'breast_firm_max', .45);
  for (const k of ['breast_cup_min', 'breast_cup_max', 'breast_firm_min', 'breast_firm_max']) w[k] *= gate;
  const pairs = [['gender_female', 'gender_male', 'age_child', 'age_old'], ['weight_min', 'weight_max', 'muscle_min', 'muscle_max'], ['gender_female', 'gender_male', 'muscle_min', 'muscle_max'],
    ['gender_female', 'gender_male', 'weight_min', 'weight_max'], ['breast_cup_min', 'breast_cup_max', 'breast_firm_min', 'breast_firm_max'], ['breast_cup_min', 'breast_cup_max', 'age_child', 'age_old'],
    ['breast_cup_min', 'breast_cup_max', 'muscle_min', 'muscle_max'], ['breast_firm_min', 'breast_firm_max', 'age_child', 'age_old']];
  for (const [a1, a2, b1, b2] of pairs) for (const a of [a1, a2]) for (const b of [b1, b2]) w['corr_' + a + '__' + b] = (w[a] || 0) * (w[b] || 0);
  return w;
}

/* ---------- chargement ---------- */
function avLoad(url, onProg) {
  if (!AV.loader) AV.loader = new THREE.GLTFLoader();
  if (!AV.cache[url]) AV.cache[url] = new Promise((res, rej) => AV.loader.load(url, res, onProg, rej));
  return AV.cache[url];
}
// garde les formes d'origine pour pouvoir « cuire » le corps à volonté (rendu bien plus léger que 80 formes en direct)
function prepMorphs(mesh) {
  const g = mesh.geometry; if (mesh.userData.mo || !g.morphAttributes.position) return;
  const names = Object.keys(mesh.morphTargetDictionary).sort((a, b) => mesh.morphTargetDictionary[a] - mesh.morphTargetDictionary[b]);
  const toF = a => { const n = a.count * 3, o = new Float32Array(n); for (let i = 0; i < a.count; i++) { o[i * 3] = a.getX(i); o[i * 3 + 1] = a.getY(i); o[i * 3 + 2] = a.getZ(i) } return o };
  const P0 = toF(g.attributes.position), N0 = g.attributes.normal ? toF(g.attributes.normal) : null;
  const mp = g.morphAttributes.position.map(toF), mn = g.morphAttributes.normal ? g.morphAttributes.normal.map(toF) : null;
  g.setAttribute('position', new THREE.BufferAttribute(P0.slice(), 3));
  if (N0) g.setAttribute('normal', new THREE.BufferAttribute(N0.slice(), 3));
  g.morphAttributes = {}; mesh.morphTargetInfluences = undefined; mesh.morphTargetDictionary = undefined;
  mesh.userData.mo = { names, P0, N0, mp, mn };
}
function bakeMorphs(mesh, infl) {
  const mo = mesh.userData.mo; if (!mo) return;
  const P = mesh.geometry.attributes.position.array, N = mo.N0 ? mesh.geometry.attributes.normal.array : null;
  P.set(mo.P0); if (N) N.set(mo.N0);
  mo.names.forEach((nm, k) => {
    const w = infl[nm]; if (!w) return;
    const d = mo.mp[k]; for (let i = 0; i < P.length; i++) P[i] += d[i] * w;
    if (N && mo.mn) { const e = mo.mn[k]; for (let i = 0; i < N.length; i++) N[i] += e[i] * w }
  });
  if (N) for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l }
  mesh.geometry.attributes.position.needsUpdate = true; if (N) mesh.geometry.attributes.normal.needsUpdate = true;
  mesh.geometry.computeBoundingSphere(); mesh.geometry.computeBoundingBox();
}
// masque de zones (peau ou vêtement couvert) + teinte à masque secondaire
function patchMat(mat, opts) {
  if (mat.userData.pat) return mat.userData.pat;
  const u = { uHide: { value: 0 }, uPri: { value: new THREE.Color(1, 1, 1) }, uSec: { value: new THREE.Color(1, 1, 1) }, uMask: { value: opts.mask || null }, uSkin: { value: opts.skin ? 1 : 0 } };
  const zone = !!opts.zone && RENDERER.capabilities.isWebGL2, mask = !!opts.mask;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    if (zone) {
      sh.vertexShader = 'attribute float _cczone; uniform int uHide; varying float vHide;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHide = ((int(_cczone + .5) & uHide) != 0) ? 1.0 : 0.0;');
      sh.fragmentShader = 'varying float vHide;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif (vHide > .5) discard;');
    }
    if (mask) {
      sh.fragmentShader = 'uniform sampler2D uMask; uniform vec3 uPri, uSec;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{ float mk = texture2D(uMask, vUv).r; diffuseColor.rgb *= mix(uPri, uSec, mk); }');
    }
    if (opts.skin) {
      // peau : diffusion douce de la lumière sous la surface (teinte chaude dans les ombres)
      sh.fragmentShader = sh.fragmentShader.replace('#include <output_fragment>', 'outgoingLight += diffuseColor.rgb * vec3(.9,.35,.25) * .06 * (1.0 - roughnessFactor * .3);\n#include <output_fragment>');
    }
  };
  mat.customProgramCacheKey = () => 'av' + (zone ? 'z' : '') + (mask ? 'm' : '') + (opts.skin ? 's' : '');
  mat.needsUpdate = true;
  mat.userData.pat = u; return u;
}
function tintMat(mat, hex) { const g = (mat.userData.tint && mat.userData.tint.gain) || 1; mat.color.set(hex).multiplyScalar(g) }

// relie un maillage chargé à part (vêtement, coiffure) au squelette du corps, par nom d'os
function bindTo(mesh, R) {
  const own = mesh.skeleton, idx = new Map(R.skel.bones.map((b, i) => [b.name, i]));
  const map = own.bones.map(b => idx.get(b.name));
  if (map.some(v => v === undefined)) return false;
  // les attributs sont entrelacés : on recopie les indices d'os dans un tableau à part
  const a = mesh.geometry.attributes.skinIndex, si = new Uint16Array(a.count * 4);
  for (let i = 0; i < a.count; i++) { si[i * 4] = map[a.getX(i)]; si[i * 4 + 1] = map[a.getY(i)]; si[i * 4 + 2] = map[a.getZ(i)]; si[i * 4 + 3] = map[a.getW(i)] }
  mesh.geometry.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  // les vêtements sont compressés avec leur propre échelle : on la cuit dans la géométrie
  let top = mesh; while (top.parent) top = top.parent; top.position.set(0, 0, 0); top.rotation.set(0, 0, 0); top.scale.set(1, 1, 1); top.updateMatrixWorld(true);
  const M = new THREE.Matrix4().copy(R.bodyW0inv).multiply(mesh.matrixWorld);
  prepMorphs(mesh);
  const mo = mesh.userData.mo, N3 = new THREE.Matrix3().getNormalMatrix(M), v = new THREE.Vector3();
  const xf = (arr, mat, isN, lin) => { if (!arr) return; for (let i = 0; i < arr.length; i += 3) { v.set(arr[i], arr[i + 1], arr[i + 2]); if (isN) v.applyMatrix3(mat).normalize(); else if (lin) v.applyMatrix3(lin); else v.applyMatrix4(mat); arr[i] = v.x; arr[i + 1] = v.y; arr[i + 2] = v.z } };
  const L3 = new THREE.Matrix3().setFromMatrix4(M);
  if (mo) { xf(mo.P0, M); xf(mo.N0, N3, true); for (const d of mo.mp) xf(d, null, false, L3); mesh.geometry.attributes.position.array.set(mo.P0); if (mo.N0) mesh.geometry.attributes.normal.array.set(mo.N0) }
  else {
    const g = mesh.geometry;
    const toF = at => { const o = new Float32Array(at.count * 3); for (let i = 0; i < at.count; i++) { o[i * 3] = at.getX(i); o[i * 3 + 1] = at.getY(i); o[i * 3 + 2] = at.getZ(i) } return o };
    const P = toF(g.attributes.position); xf(P, M); g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    if (g.attributes.normal) { const N = toF(g.attributes.normal); xf(N, N3, true); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)) }
  }
  mesh.geometry.computeBoundingSphere();
  // même place que le corps dans la scène
  const B = R.body; B.parent.add(mesh); mesh.position.copy(B.position); mesh.quaternion.copy(B.quaternion); mesh.scale.copy(B.scale);
  mesh.bind(R.skel, R.bindM);
  return true;
}
async function loadAvatarBase(onProg) {
  const [gl, joints] = await Promise.all([avLoad('perso/body.glb', onProg), fetch('perso/joints.json').then(r => r.json())]);
  AV.base = gl; AV.joints = joints; AV.ok = true;
  return gl;
}

/* ---------- construction de l'avatar ---------- */
function buildAvatar(H) {
  const gl = AV.base, scene = gl.scene;
  scene.position.set(0, 0, 0); scene.rotation.set(0, 0, 0); scene.updateMatrixWorld(true);
  const R = { scene, meshes: [], parts: {}, garments: {}, hairMesh: null, hairId: null, look: null, infl: null };
  scene.traverse(o => { if (o.isSkinnedMesh) { R.meshes.push(o); o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false } });
  const body = R.meshes.find(m => m.material && m.material.name === 'Skin') || R.meshes[0];
  R.body = body; R.skel = body.skeleton; R.bindM = body.bindMatrix.clone(); R.bodyW0inv = body.matrixWorld.clone().invert();
  for (const m of R.meshes) { if (m !== body) m.bind(R.skel, R.bindM); prepMorphs(m) }
  R.bone = {}; R.skel.bones.forEach(b => R.bone[b.name] = b);
  // état de repos (pour déplacer les articulations selon la morphologie)
  const rootInv = new THREE.Matrix4().copy(scene.matrixWorld).invert();
  R.rest = R.skel.bones.map(b => ({ pos: b.position.clone(), quat: b.quaternion.clone(), W: new THREE.Matrix4().multiplyMatrices(rootInv, b.matrixWorld), toP: b.parent && b.parent.isBone ? new THREE.Matrix4().multiplyMatrices(rootInv, b.parent.matrixWorld).setPosition(0, 0, 0).invert() : new THREE.Matrix4() }));
  R.inv0 = R.skel.boneInverses.map(m => m.clone());
  R.Winv = R.rest.map(r => r.W.clone().invert());
  // matériaux
  for (const m of R.meshes) {
    const mat = m.material; R.parts[mat.name] = mat;
    if (mat.name === 'Skin') { R.skinU = patchMat(mat, { zone: true, skin: true }); mat.roughness = Math.max(mat.roughness, .5) }
  }
  // animations (rotations seulement : la morphologie garde ses articulations)
  R.mixer = new THREE.AnimationMixer(scene); R.act = {}; R.clipDur = {};
  for (const c of gl.animations) {
    c.tracks = c.tracks.filter(t => /\.quaternion$/.test(t.name));
    const a = R.mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); R.act[c.name] = a; R.clipDur[c.name] = c.duration;
  }
  R.animated = new Set(); for (const c of gl.animations) for (const t of c.tracks) R.animated.add(t.name.split('.')[0]);
  R.phase = 0; R.w = { idle: 1, walk: 0, run: 0, fall: 0 };
  // groupes qui suivent la main, la tête et le dos
  R.grip = new THREE.Group(); R.headG = new THREE.Group(); R.backG = new THREE.Group();
  H.root.add(scene, R.grip, R.headG, R.backG);
  H.real = R;
  return R;
}
// déplace les articulations selon la morphologie puis recale les matrices de liaison
function avSkeleton(R, infl) {
  const bones = R.skel.bones, n = bones.length, D = bones.map(() => new THREE.Vector3());
  for (const [mo, w] of Object.entries(infl)) {
    if (!w) continue; const offs = AV.joints.morphs[mo]; if (!offs) continue;
    for (const nm in offs) { const i = bones.findIndex(b => b.name === nm); if (i >= 0) { const d = offs[nm]; D[i].x += w * d[0]; D[i].y += w * d[1]; D[i].z += w * d[2] } }
  }
  const tmp = new THREE.Vector3(), T = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const b = bones[i], pi = bones.indexOf(b.parent);
    tmp.copy(D[i]); if (pi >= 0) tmp.sub(D[pi]); tmp.applyMatrix4(R.rest[i].toP);
    b.position.copy(R.rest[i].pos).add(tmp);
    T.makeTranslation(-D[i].x, -D[i].y, -D[i].z);
    R.skel.boneInverses[i].copy(R.Winv[i]).multiply(T).multiply(R.rest[i].W).multiply(R.inv0[i]);
  }
  R.D = D;
}

async function avApplyLook(H, L) {
  const R = H.real; if (!R) return;
  R.look = L;
  const infl = R.infl = lookInfluences(L);
  for (const m of R.meshes) bakeMorphs(m, infl);
  avSkeleton(R, infl);
  // teintes
  const P = R.parts;
  if (P.Skin) tintMat(P.Skin, L.skin);
  if (P.Iris) tintMat(P.Iris, L.eyes);
  if (P.Eyebrow) tintMat(P.Eyebrow, L.hairCol);
  if (P.Eyelash) tintMat(P.Eyelash, '#1c1510');
  await avSetHair(H, L.hair, L.hairCol);
  for (const id in R.garments) { const g = R.garments[id]; if (g.mesh) bakeMorphs(g.mesh, infl) }
  avMeasure(R);
}
async function avSetHair(H, id, col) {
  const R = H.real; if (!R) return;
  if (R.hairId !== id) {
    if (R.hairMesh) R.hairMesh.visible = false;
    R.hairId = id; R.hairMesh = null;
    if (id && id !== 'none') {
      const gl = await avLoad('perso/h_' + id + '.glb');
      if (R.hairId !== id) return;
      let m = null; gl.scene.traverse(o => { if (o.isSkinnedMesh && !m) m = o });
      if (m) {
        if (!m.userData.bound) { bindTo(m, R); m.castShadow = true; m.frustumCulled = false; m.userData.bound = 1; m.material.alphaTest = .5; m.material.side = THREE.DoubleSide }
        m.visible = true; R.hairMesh = m;
      }
    }
  }
  if (R.hairMesh) { bakeMorphs(R.hairMesh, R.infl); tintMat(R.hairMesh.material, col); R.hairMesh.visible = !R.hideHair }
}
async function avGarment(R, id) {
  if (R.garments[id]) return R.garments[id];
  const rec = R.garments[id] = { mesh: null, u: null };
  const gl = await avLoad('perso/c_' + id + '.glb');
  let m = null; gl.scene.traverse(o => { if (o.isSkinnedMesh && !m) m = o });
  if (!m) return rec;
  bindTo(m, R); bakeMorphs(m, R.infl);
  m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  const mat = m.material, ex = mat.userData || {};
  let mask = null; if (ex.ccMask) try { mask = await gl.parser.getDependency('texture', ex.ccMask.index) } catch (e) { }
  rec.u = patchMat(mat, { zone: !!m.geometry.attributes._cczone, mask });
  rec.gain = (ex.tint && ex.tint.gain) || 1; rec.mask = !!mask;
  rec.mesh = m; m.visible = false;
  return rec;
}
const hexOf = c => typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c;
// tenue réelle : vêtements de départ du personnage, remplacés par ce qu'on fabrique
async function avOutfit(H, wear) {
  const R = H.real; if (!R || !R.look) return;
  const L = R.look, W = id => wear[id] && WEAR[wear[id]];
  const list = {}; // id -> {col, metal, col2}
  const add = (id, col, metal, col2) => list[id] = { col: hexOf(col), metal, col2: hexOf(col2 || col) };
  add(L.sex === 'f' ? 'panties' : 'briefs', '#2b2b30'); if (L.sex === 'f') add('bra', '#2b2b30');
  const t = W('torse'), j = W('jambes'), p = W('pieds');
  let dress = false;
  if (!t) { if (L.top === 'dress' && !j) { add('dress', L.topCol); dress = true } else add(L.top === 'dress' ? 'tshirt' : L.top, L.topCol) }
  else if (wear.torse === 'tuniqueLin' || wear.torse === 'chemiseCoton') add('shirt', t.col, false, '#e8e2d4');
  else if (wear.torse === 'manteauFourrure') { add('hoodie', '#6b5a48'); add('trenchcoat', t.col) }
  else { add('tshirt', L.topCol); add('jacket', t.col, t.metal, t.metal ? t.col : '#3a2818') }
  if (!dress) { if (!j) add(L.bottom === 'dress' ? 'jeans' : L.bottom, L.botCol); else add('jeans', j.col, j.metal) }
  if (!p) { if (L.shoes !== 'none') add(L.shoes, L.shoeCol, false, '#d9d9d9') }
  else add(wear.pieds === 'sandales' ? 'shoes' : 'boots', p.col, p.metal, p.col);
  // conflits : le sweat ne se porte pas sous la veste courte
  if (list.jacket && list.hoodie) delete list.hoodie;
  R.wantOutfit = list;
  const recs = await Promise.all(Object.keys(list).map(id => avGarment(R, id).then(r => [id, r])));
  if (R.wantOutfit !== list) return;
  let hide = 0;
  for (const id in list) for (const z of GARMENT[id].hides) hide |= ZONE[z];
  for (const id in R.garments) { const g = R.garments[id]; if (g.mesh) g.mesh.visible = !!list[id] }
  for (const [id, g] of recs) {
    if (!g.mesh) continue; const o = list[id], mat = g.mesh.material;
    if (g.mask) { mat.color.setScalar(g.gain); g.u.uPri.value.set(o.col); g.u.uSec.value.set(o.col2) } else tintMat(mat, o.col);
    mat.metalness = o.metal ? .85 : 0; mat.roughness = o.metal ? .32 : .9;
    // un vêtement cache ce que couvrent ceux portés par-dessus
    let gh = 0; for (const id2 in list) if (id2 !== id && layerOf(id2) > layerOf(id)) for (const z of GARMENT[id2].hides) gh |= ZONE[z];
    if (g.u) g.u.uHide.value = gh;
  }
  if (R.skinU) R.skinU.uHide.value = hide;
}
function layerOf(id) { const s = GARMENT[id].slot; return s === 'underwear' || s === 'bra' ? 0 : s === 'outer' ? 3 : s === 'shoes' ? 1 : s === 'bottom' ? 1.5 : 2 }

// repères : paume, sommet du crâne, haut du dos (dans le repère du personnage)
function avMeasure(R) {
  R.scene.updateMatrixWorld(true);
  const pa = R.body.geometry.attributes.position, bb = new THREE.Box3().setFromBufferAttribute(pa);
  R.height = bb.max.y; R.headTop = bb.max.y;
  // orientation de la main à la pose de repos animée (bras le long du corps)
  for (const k in R.act) R.act[k].setEffectiveWeight(k === 'idle' ? 1 : 0);
  R.act.idle && (R.act.idle.time = 0);
  R.mixer.update(0); R.scene.updateMatrixWorld(true);
  const q = new THREE.Quaternion(), qr = new THREE.Quaternion(); R.scene.getWorldQuaternion(qr); qr.invert();
  const rel = b => q.copy(qr).multiply(b.getWorldQuaternion(new THREE.Quaternion())).clone();
  R.gripOff = rel(R.bone.hand_r).invert();
  R.headOff = rel(R.bone.head).invert();
  R.backOff = rel(R.bone.spine_03).invert();
  const hp = R.bone.head.getWorldPosition(new THREE.Vector3()); R.scene.worldToLocal(hp);
  R.headLift = R.headTop - hp.y;
}
function boneRel(R, H, b, off, outP, outQ) {
  b.getWorldPosition(outP); H.root.worldToLocal(outP);
  const qr = H.root.getWorldQuaternion(new THREE.Quaternion()).invert();
  outQ.copy(qr).multiply(b.getWorldQuaternion(new THREE.Quaternion())).multiply(off);
}
// rotation d'un os autour d'un axe exprimé dans le repère du personnage
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _va = new THREE.Vector3();
function rotBone(H, b, axis, ang) {
  if (!ang) return;
  b.parent.getWorldQuaternion(_qa);
  H.root.getWorldQuaternion(_qb);
  _va.copy(axis).applyQuaternion(_qb);
  _qc.setFromAxisAngle(_va, ang);
  // q_local' = qp^-1 * qrot * qp * q_local
  const qpi = _qa.clone().invert();
  b.quaternion.premultiply(_qa).premultiply(_qc).premultiply(qpi);
}
const AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };

function avAnimate(H, dt, speed, state) {
  const R = H.real; if (!R || !R.look) return;
  const S = R.scene, air = state.air, swim = state.swim;
  // poids cibles
  const tW = { idle: 0, walk: 0, run: 0, fall: 0 };
  if (air) tW.fall = 1;
  else if (speed < .3) tW.idle = 1;
  else { const r = smooth(3.4, 6.2, speed); tW.walk = 1 - r; tW.run = r }
  const k = Math.min(1, dt * 7);
  for (const n in tW) R.w[n] += (tW[n] - R.w[n]) * k;
  // marche et course synchronisées sur une même phase de pas
  const stride = lerp(1.55, 2.6, R.w.run / Math.max(.001, R.w.run + R.w.walk));
  R.phase = (R.phase + dt * speed / (stride * 2) * (swim ? .5 : 1)) % 1;
  const set = (n, w, t) => { const a = R.act[n]; if (!a) return; a.setEffectiveWeight(w); a.timeScale = t === undefined ? 1 : 0; if (t !== undefined) a.time = t * R.clipDur[n] };
  set('idle', R.w.idle); set('walk', R.w.walk, R.phase); set('run', R.w.run, R.phase); set('fall', R.w.fall);
  for (const n in R.act) if (!(n in tW)) R.act[n].setEffectiveWeight(0);
  // les os que nous retouchons reviennent à leur pose avant le mixeur
  for (const nm of ['upperarm_r', 'lowerarm_r', 'spine_02', 'spine_03', 'pelvis']) if (!R.animated.has(nm)) R.bone[nm].quaternion.copy(R.rest[R.skel.bones.indexOf(R.bone[nm])].quat);
  R.mixer.update(dt);
  S.updateMatrixWorld(true);
  // gestes : outil tenu, frappe, pêche, flambeau
  let rx = 0, rel = 0, tw = 0;
  if (H.toolId) { rx = -.3; rel = -.5 }
  if (H.toolId === 'flambeau') { rx = -.8; rel = -.5 }
  if (H.swing > 0) {
    const t = 1 - H.swing, kk = t < .35 ? t / .35 : Math.pow(Math.max(0, 1 - (t - .35) / .65), 1.6);
    rx = -2.5 * kk + .3 * (1 - kk); rel = -.3 - kk * .7; tw = -.35 * kk;
  }
  if (state.fish) { rx = -1.0; rel = -.3 }
  if (tw) rotBone(H, R.bone.spine_02, AX.y, tw);
  S.updateMatrixWorld(true);
  rotBone(H, R.bone.upperarm_r, AX.x, rx); R.bone.upperarm_r.updateMatrixWorld(true);
  rotBone(H, R.bone.lowerarm_r, AX.x, rel);
  // nage : corps à l'horizontale
  const tilt = swim ? 1.15 : 0;
  S.rotation.x += (tilt - S.rotation.x) * Math.min(1, dt * 5);
  S.position.y += ((swim ? -1.05 : 0) - S.position.y) * Math.min(1, dt * 5);
  S.updateMatrixWorld(true);
  // la main, la tête et le dos portent outils, coiffes et sacs
  const p = new THREE.Vector3(), q = new THREE.Quaternion();
  boneRel(R, H, R.bone.hand_r, R.gripOff, p, q);
  const mid = R.bone.middle_01_r.getWorldPosition(new THREE.Vector3()); H.root.worldToLocal(mid);
  R.grip.position.copy(p).lerp(mid, .75); R.grip.quaternion.copy(q);
  boneRel(R, H, R.bone.head, R.headOff, p, q);
  R.headG.position.copy(p).add(new THREE.Vector3(0, R.headLift - .125, .0).applyQuaternion(q)); R.headG.quaternion.copy(q);
  boneRel(R, H, R.bone.spine_03, R.backOff, p, q);
  R.backG.position.copy(p).add(new THREE.Vector3(0, .02, -.16).applyQuaternion(q)); R.backG.quaternion.copy(q);
}

/* ---------- branchement dans le jeu ---------- */
// le personnage procédural reste en secours ; quand le vrai corps est prêt, il prend sa place
function avatarAttach(H, look) {
  if (!AV.ok || H.real) return !!H.real;
  try {
    const proc = H.root.children.slice();
    const R = buildAvatar(H);
    for (const o of proc) o.visible = false;
    R.proc = proc;
    // la main, la tête et le dos du vrai corps portent outils, coiffes et sacs
    if (H.tool) { H.R.grip.remove(H.tool); R.grip.add(H.tool) }
    H.R = Object.assign({}, H.R, { grip: R.grip });
    R.headG.scale.setScalar(.86);
    H.headGear = R.headG; H.back = R.backG;
    R.ready = avApplyLook(H, look || defaultLook('m')).then(() => avOutfit(H, H.wearNow || {}));
    return true;
  } catch (e) { console.warn('avatar', e); AV.failed = true; return false }
}
const _applyOutfit0 = applyOutfit, _animHuman0 = animHuman;
applyOutfit = function (H, wear) {
  H.wearNow = Object.assign({}, wear);
  _applyOutfit0(H, wear);
  const R = H.real; if (!R) return;
  const hd = wear.tete && WEAR[wear.tete];
  R.hideHair = !!(hd && /capuche|casque|heaume/.test(hd.st));
  if (R.hairMesh) R.hairMesh.visible = !R.hideHair;
  avOutfit(H, wear);
};
animHuman = function (H, dt, speed, state) {
  if (!H.real || !H.real.look) return _animHuman0(H, dt, speed, state);
  avAnimate(H, dt, speed, state || {});
  if (H.cape) { const p = H.cape.geometry.attributes.position, run = Math.min(1, speed / 7.5); H.phase += dt * 3; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, (y < -.05 ? (Math.sin(H.phase * .8 + y * 3) * .03 - run * .35 * -y) : 0)) } p.needsUpdate = true }
  if (H.tool) { const f = H.tool.getObjectByName('flame'); if (f) f.scale.set(1 + Math.random() * .2, 1.5 + Math.random() * .4, 1) }
};

/* ---------- créateur de personnage ---------- */
const CRE = { on: false, H: null, L: null, tab: 'corps', yaw: 0, tyaw: 0, focus: 0, tfocus: 0, done: null, t: null };
function openCreator(H, look, done) {
  if (!H.real) { done && done(look || null); return false }
  CRE.on = true; CRE.H = H; CRE.L = JSON.parse(JSON.stringify(look || H.real.look || defaultLook('m'))); CRE.done = done;
  CRE.yaw = CRE.tyaw = 0; CRE.tab = 'corps'; CRE.focus = CRE.tfocus = 0;
  CRE.held = H.toolId; setHeld(H, null); H.real.prevLook = JSON.parse(JSON.stringify(H.real.look || CRE.L));
  // essayage sans les tenues fabriquées, pour bien voir le corps et les habits de départ
  avOutfit(H, {}); const R = H.real; R.hideHair = false; R.headG.visible = false; R.backG.visible = false;
  CRE.grassVis = [GRASS.mesh, GRASS.fl, GRASS.fern].map(m => m && m.visible);
  for (const m of [GRASS.mesh, GRASS.fl, GRASS.fern]) if (m) m.visible = false;
  creRender(); document.getElementById('creator').hidden = false;
  return true;
}
function closeCreator(ok) {
  const H = CRE.H, R = H.real; CRE.on = false;
  document.getElementById('creator').hidden = true;
  R.headG.visible = true; R.backG.visible = true;
  [GRASS.mesh, GRASS.fl, GRASS.fern].forEach((m, i) => { if (m) m.visible = CRE.grassVis[i] !== false });
  if (ok) avApplyLook(H, CRE.L); else avApplyLook(H, R.prevLook || CRE.L);
  applyOutfit(H, H.wearNow || {}); setHeld(H, CRE.held || null);
  const d = CRE.done; CRE.done = null; d && d(ok ? CRE.L : null);
}
function creApply(now) {
  clearTimeout(CRE.t);
  const go = () => avApplyLook(CRE.H, CRE.L).then(() => avOutfit(CRE.H, {}));
  if (now) go(); else CRE.t = setTimeout(go, 70);
}
function creRender() {
  const L = CRE.L, el = document.getElementById('crBody');
  const sw = (key, cols) => '<div class="sw">' + cols.map(c => `<button data-k="${key}" data-v="${c}" class="${L[key] === c ? 'on' : ''}" style="background:${c}"></button>`).join('') + '</div>';
  const choice = (key, opts) => '<div class="ch">' + opts.map(([v, n]) => `<button data-k="${key}" data-v="${v}" class="${L[key] === v ? 'on' : ''}">${n}</button>`).join('') + '</div>';
  const sl = (grp, id, n, min) => { const v = grp ? L[grp][id] || 0 : L[id] || 0; return `<label class="sl"><span>${n}</span><input type="range" min="${min ?? -100}" max="100" value="${Math.round(v * 100)}" data-g="${grp || ''}" data-s="${id}"></label>` };
  let h = '';
  if (CRE.tab === 'corps') {
    h += '<h4>Corps</h4>' + choice('sex', [['m', 'Homme'], ['f', 'Femme']]);
    h += '<h4>Peau</h4>' + sw('skin', SKINS);
    h += '<h4>Silhouette</h4>' + BODY_SLIDERS.map(([id, n]) => sl('body', id, n)).join('');
    if (L.sex === 'f') h += sl('', 'breast', 'Poitrine');
  } else if (CRE.tab === 'visage') {
    h += '<h4>Yeux</h4>' + sw('eyes', EYECOLS);
    h += '<h4>Traits</h4>' + FACE_SLIDERS.map(([id, n]) => sl('face', id, n)).join('');
  } else if (CRE.tab === 'cheveux') {
    h += '<h4>Coiffure</h4>' + choice('hair', HAIRS);
    h += '<h4>Couleur</h4>' + sw('hairCol', HAIRCOLS);
  } else {
    h += '<h4>Haut</h4>' + choice('top', [['tshirt', 'T-shirt'], ['shirt', 'Chemise'], ['hoodie', 'Sweat']].concat(L.sex === 'f' ? [['dress', 'Robe']] : [])) + sw('topCol', CLOTHCOLS);
    if (L.top !== 'dress') h += '<h4>Bas</h4>' + choice('bottom', [['jeans', 'Pantalon'], ['shorts', 'Short']].concat(L.sex === 'f' ? [['skirt', 'Jupe']] : [])) + sw('botCol', CLOTHCOLS);
    h += '<h4>Pieds</h4>' + choice('shoes', [['boots', 'Bottes'], ['shoes', 'Chaussures'], ['none', 'Pieds nus']]) + (L.shoes !== 'none' ? sw('shoeCol', ['#4a3526', '#2a1f17', '#6b3f24', '#8a6a48', '#2b2b30', '#d8d2c6']) : '');
    h += '<p class="note">Les vêtements que tu fabriqueras remplaceront ceux-ci.</p>';
  }
  el.innerHTML = h;
  document.querySelectorAll('#crTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === CRE.tab));
}
function creInit() {
  const root = document.getElementById('creator'); if (!root || root.dataset.ok) return; root.dataset.ok = 1;
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.t) { CRE.tab = b.dataset.t; CRE.tfocus = (b.dataset.t === 'visage' || b.dataset.t === 'cheveux') ? 1 : 0; creRender(); return }
    if (b.id === 'crOk') return closeCreator(true);
    if (b.id === 'crX') return closeCreator(false);
    if (b.id === 'crRnd') { const s = CRE.L.sex; CRE.L = randomLook(); creApply(true); creRender(); return }
    if (b.id === 'crL') { CRE.tyaw -= .6; return } if (b.id === 'crR') { CRE.tyaw += .6; return }
    if (b.dataset.k) {
      const k = b.dataset.k, v = b.dataset.v, L = CRE.L; L[k] = v;
      if (k === 'sex') { if (v === 'm') { if (L.top === 'dress') L.top = 'tshirt'; if (L.bottom === 'skirt') L.bottom = 'jeans' } }
      creApply(true); creRender();
    }
  });
  root.addEventListener('input', e => {
    const i = e.target; if (!i.dataset.s) return; const v = +i.value / 100;
    if (i.dataset.g) CRE.L[i.dataset.g][i.dataset.s] = v; else CRE.L[i.dataset.s] = v;
    creApply(false);
  });
  // glisser pour tourner autour du personnage
  let drag = null; const vp = document.getElementById('crView');
  vp.addEventListener('pointerdown', e => { drag = e.clientX; vp.setPointerCapture(e.pointerId) });
  vp.addEventListener('pointermove', e => { if (drag === null) return; CRE.tyaw -= (e.clientX - drag) * .012; drag = e.clientX });
  vp.addEventListener('pointerup', () => drag = null); vp.addEventListener('pointercancel', () => drag = null);
}
// caméra de studio autour du personnage
function creCamera(dt, camera, H, pl) {
  const k = Math.min(1, dt * 6); CRE.yaw += (CRE.tyaw - CRE.yaw) * k; CRE.focus += (CRE.tfocus - CRE.focus) * Math.min(1, dt * 4);
  const R = H.real, ht = (R && R.height) || 1.75, wide = innerWidth > innerHeight * 1.15;
  const f = CRE.focus, a = pl.facing + CRE.yaw;
  const dist = lerp(ht * 1.55, .62, f), ty = lerp(ht * .53, ht * .93, f);
  // le personnage se décale vers la gauche quand le panneau occupe la droite
  const side = wide ? lerp(.42, .14, f) : 0, sx = Math.cos(a), sz = -Math.sin(a);
  const target = new THREE.Vector3(pl.pos.x + sx * side, pl.pos.y + ty - (wide ? 0 : lerp(.35, .06, f)), pl.pos.z + sz * side);
  camera.position.set(target.x + Math.sin(a) * dist, target.y + lerp(.15, .02, f), target.z + Math.cos(a) * dist);
  camera.lookAt(target);
}
