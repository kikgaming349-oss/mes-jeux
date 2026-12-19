// ===== Terre Libre — le survivant, ses tenues, ses outils, et la faune =====
'use strict';

const SKIN = 0xc99a78;
function stdMat(col, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .75 }, o || {})) }
function capsule(r, len, mat, seg) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, seg || 10), mat); m.castShadow = true; m.receiveShadow = true; return m }
function box(w, h, d, mat) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = true; m.receiveShadow = true; return m }
function sph(r, mat, ws, hs) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, ws || 14, hs || 10), mat); m.castShadow = true; m.receiveShadow = true; return m }

/* ---------- textures procédurales (tissu, cheveux, peau) ---------- */
function canvasTex(size, heightFn, colorFn, rep) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const cx = cv.getContext('2d'), im = cx.createImageData(size, size), H = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) H[y * size + x] = heightFn(x / size, y / size);
  const cn = document.createElement('canvas'); cn.width = cn.height = size;
  const nx = cn.getContext('2d'), nm = nx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, h = H[i];
    const hx = H[y * size + (x + 1) % size] - H[y * size + (x - 1 + size) % size], hy = H[((y + 1) % size) * size + x] - H[((y - 1 + size) % size) * size + x];
    const v = new THREE.Vector3(-hx * 3, -hy * 3, 1).normalize();
    nm.data[i * 4] = (v.x * .5 + .5) * 255; nm.data[i * 4 + 1] = (v.y * .5 + .5) * 255; nm.data[i * 4 + 2] = (v.z * .5 + .5) * 255; nm.data[i * 4 + 3] = 255;
    const c = colorFn(h, x / size, y / size); im.data[i * 4] = c; im.data[i * 4 + 1] = c; im.data[i * 4 + 2] = c; im.data[i * 4 + 3] = 255;
  }
  cx.putImageData(im, 0, 0); nx.putImageData(nm, 0, 0);
  const t = new THREE.CanvasTexture(cv), n = new THREE.CanvasTexture(cn);
  for (const q of [t, n]) { q.wrapS = q.wrapT = THREE.RepeatWrapping; q.repeat.set(rep, rep); q.anisotropy = 4 }
  t.encoding = THREE.sRGBEncoding;
  return { map: t, normal: n };
}
const HTEX = {};
function humanTextures() {
  if (HTEX.cloth) return HTEX;
  const hs = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) };
  // tissage (toile)
  HTEX.cloth = canvasTex(128, (u, v) => {
    const wx = Math.sin(u * Math.PI * 64), wy = Math.sin(v * Math.PI * 64);
    const over = (Math.floor(u * 32) + Math.floor(v * 32)) % 2 ? wx : wy;
    return over * .5 + .5 + (hs(Math.floor(u * 128), Math.floor(v * 128)) - .5) * .25;
  }, h => 200 + h * 45, 6);
  // cuir / bottes
  HTEX.leather = canvasTex(128, (u, v) => {
    let s = 0; for (let k = 0; k < 3; k++) { const f = 8 << k; s += (Math.sin(u * f * 6.28 + Math.sin(v * f * 3.1) * 2) * Math.cos(v * f * 6.28 + Math.sin(u * f * 2.7))) / (k + 1) }
    return s * .25 + .5 + (hs(Math.floor(u * 128), Math.floor(v * 128)) - .5) * .1;
  }, h => 190 + h * 60, 3);
  // cheveux : mèches
  HTEX.hair = canvasTex(256, (u, v) => {
    const k = Math.floor(u * 90); const off = hs(k, 3) * 6.28;
    return .5 + Math.sin(u * 565 + Math.sin(v * 9 + off) * 3) * .35 + (hs(k, 7) - .5) * .4;
  }, h => 150 + h * 105, 1);
  // peau : grain fin
  HTEX.skin = canvasTex(128, (u, v) => (hs(Math.floor(u * 128), Math.floor(v * 128)) * .5 + hs(Math.floor(u * 32), Math.floor(v * 32)) * .5) * .4, h => 236 + h * 40, 4);
  return HTEX;
}

/* ---------- le survivant ---------- */
function lathe(pts, mat, seg) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg || 20), mat);
  m.castShadow = true; m.receiveShadow = true; return m;
}
function makeHuman() {
  const T = humanTextures();
  const cloth = (col) => stdMat(col, { roughness: .95, map: T.cloth.map, normalMap: T.cloth.normal, normalScale: new THREE.Vector2(.6, .6) });
  const M = {
    skin: stdMat(SKIN, { roughness: .58, map: T.skin.map, normalMap: T.skin.normal, normalScale: new THREE.Vector2(.15, .15) }),
    shirt: cloth(0xb9a98a), pants: cloth(0x5b5246),
    boots: stdMat(0x3d2f24, { roughness: .7, map: T.leather.map, normalMap: T.leather.normal, normalScale: new THREE.Vector2(.5, .5) }),
    hair: stdMat(0x2b1d14, { roughness: .6, map: T.hair.map, normalMap: T.hair.normal, normalScale: new THREE.Vector2(.8, .8) }),
    eye: stdMat(0x1a120c, { roughness: .15 }), white: stdMat(0xe8e2d8, { roughness: .25 }),
    belt: stdMat(0x3a2818, { roughness: .6, map: T.leather.map }), metal: stdMat(0x9a8a6a, { roughness: .35, metalness: .9 }),
    lip: stdMat(0xa8705c, { roughness: .5 })
  };
  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = .98; root.add(hips);
  // buste modelé : taille, poitrine, épaules (profil tourné)
  const torso = lathe([[0, -.36], [.15, -.35], [.165, -.28], [.158, -.14], [.152, -.06], [.17, .06], [.19, .16], [.195, .24], [.18, .3], [.12, .345], [.06, .36], [0, .362]], M.shirt, 22);
  torso.position.y = .3; torso.scale.set(1.08, 1, .72); hips.add(torso);
  const pelvis = lathe([[0, -.13], [.1, -.13], [.158, -.08], [.168, 0], [.16, .08], [0, .09]], M.pants, 20); pelvis.position.y = .04; pelvis.scale.set(1.08, 1, .78); hips.add(pelvis);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(.166, .168, .05, 22, 1, true), M.belt); belt.position.y = .1; belt.scale.set(1.08, 1, .76); belt.castShadow = true; hips.add(belt);
  const buckle = box(.05, .04, .015, M.metal); buckle.position.set(0, .1, .128); hips.add(buckle);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(.068, .018, 6, 16), M.shirt); collar.rotation.x = Math.PI / 2; collar.position.y = .64; hips.add(collar);
  const neck = lathe([[.05, -.06], [.055, 0], [.05, .07]], M.skin, 12); neck.position.y = .67; hips.add(neck);
  const head = new THREE.Group(); head.position.y = .79; hips.add(head);
  const skull = sph(.112, M.skin, 22, 16); skull.scale.set(.9, 1.05, 1); skull.position.y = .02; head.add(skull);
  const jaw = sph(.09, M.skin, 18, 12); jaw.scale.set(.95, .75, 1); jaw.position.set(0, -.05, .02); head.add(jaw);
  for (const s of [-1, 1]) {
    const ear = sph(.028, M.skin, 8, 6); ear.scale.set(.45, 1, .75); ear.position.set(s * .1, .0, -.005); head.add(ear);
    const ew = sph(.017, M.white, 10, 8); ew.position.set(s * .036, .018, .093); ew.scale.set(1, .7, .6); head.add(ew);
    const ir = sph(.0095, M.eye, 8, 6); ir.position.set(s * .036, .018, .102); head.add(ir);
    const brow = box(.038, .009, .012, M.hair); brow.position.set(s * .037, .042, .1); brow.rotation.z = -s * .12; head.add(brow);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.021, .056, 6), M.skin); nose.rotation.x = 1.25; nose.rotation.y = Math.PI / 4; nose.scale.set(1, 1, .8); nose.position.set(0, -.006, .112); nose.castShadow = true; head.add(nose);
  const lip = box(.035, .008, .01, M.lip); lip.position.set(0, -.058, .1); head.add(lip);
  const hair = sph(.121, M.hair, 26, 14);
  { const hg = new THREE.SphereGeometry(.121, 26, 14, 0, Math.PI * 2, 0, 1.95), hp = hg.attributes.position;
    for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i);
      // dégagé sur le front et autour des oreilles, plus long derrière, mèches irrégulières
      const front = z > 0 ? Math.max(0, z / .121) : 0, low = y < .0 ? -y / .121 : 0;
      let yy = y; if (y < .03 && front > .35) yy = Math.max(y, .03 + (front - .35) * .06);
      const jag = Math.sin(Math.atan2(x, z) * 13) * .006 + Math.sin(Math.atan2(x, z) * 7 + 1) * .004;
      const r = 1 + jag / .121 + (y > .06 ? .03 : 0);
      hp.setXYZ(i, x * r, yy + (low > .5 && z < 0 ? -.01 : 0), z * r) }
    hg.computeVertexNormals(); hair.geometry = hg }
  hair.scale.set(.97, 1, 1.04); hair.position.set(0, .035, -.008); head.add(hair);
  const beard = sph(.096, M.hair, 18, 10); beard.geometry = new THREE.SphereGeometry(.096, 18, 10, Math.PI * .12, Math.PI * .76, Math.PI * .6, Math.PI * .34); beard.position.set(0, -.03, .02); beard.scale.set(1, 1, 1.06); head.add(beard);
  const must = box(.05, .012, .012, M.hair); must.position.set(0, -.046, .108); head.add(must);
  // bras
  const arm = (s) => {
    const sh = new THREE.Group(); sh.position.set(s * .24, .55, 0); hips.add(sh);
    const delt = sph(.062, M.shirt, 14, 10); delt.scale.set(.95, .85, .95); delt.position.x = -s * .01; sh.add(delt);
    const up = lathe([[0, -.27], [.052, -.26], [.06, -.18], [.065, -.06], [.068, 0], [0, .02]], M.shirt, 14); up.position.y = -.02; sh.add(up);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(.053, .012, 6, 12), M.shirt); cuff.rotation.x = Math.PI / 2; cuff.position.y = -.27; sh.add(cuff);
    const el = new THREE.Group(); el.position.y = -.3; sh.add(el);
    const lo = lathe([[0, -.26], [.036, -.25], [.045, -.16], [.052, -.05], [.05, .02], [0, .04]], M.skin, 12); el.add(lo);
    const hand = new THREE.Group(); hand.position.y = -.29; el.add(hand);
    const palm = sph(.045, M.skin, 10, 8); palm.scale.set(.85, 1.05, .45); hand.add(palm);
    const fing = sph(.04, M.skin, 10, 8); fing.scale.set(.8, .9, .45); fing.position.set(0, -.05, .008); fing.rotation.x = .3; hand.add(fing);
    const thumb = capsule(.013, .03, M.skin, 6); thumb.position.set(-s * .035, -.01, .022); thumb.rotation.z = s * .6; hand.add(thumb);
    const grip = new THREE.Group(); grip.position.set(0, -.29, .02); el.add(grip);
    return { sh, el, up, lo, grip };
  };
  const L = arm(-1), Rr = arm(1);
  // jambes
  const leg = (s) => {
    const hp = new THREE.Group(); hp.position.set(s * .095, 0, 0); hips.add(hp);
    const th = lathe([[0, -.45], [.07, -.44], [.082, -.3], [.095, -.12], [.1, 0], [0, .04]], M.pants, 14); hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -.45; hp.add(kn);
    const sh = lathe([[0, -.38], [.056, -.37], [.065, -.25], [.075, -.12], [.072, 0], [0, .03]], M.pants, 14); kn.add(sh);
    const bt = lathe([[0, -.47], [.07, -.47], [.075, -.4], [.072, -.3], [.078, -.25], [0, -.24]], M.boots, 14); kn.add(bt);
    const ft = new THREE.Mesh(new THREE.CapsuleGeometry(.055, .14, 4, 10), M.boots); ft.rotation.x = Math.PI / 2; ft.scale.set(1.05, 1, .75); ft.position.set(0, -.445, .06); ft.castShadow = true; kn.add(ft);
    return { hp, kn, th, sh, ft, bt };
  };
  const LL = leg(-1), RL = leg(1);
  const headGear = new THREE.Group(); head.add(headGear);
  const back = new THREE.Group(); back.position.set(0, .35, -.15); hips.add(back);
  const H = { root, hips, torso, pelvis, head, hair, beard, L, R: Rr, LL, RL, M, headGear, back, phase: 0, swing: 0, tool: null, toolId: null, cape: null, torchLight: null };
  return H;
}
// tenue → couleurs et accessoires
function applyOutfit(H, wear) {
  const M = H.M;
  const setMat = (mat, col, metal) => { mat.color.setHex(col); mat.metalness = metal ? .85 : 0; mat.roughness = metal ? .32 : .92 };
  const t = wear.torse && WEAR[wear.torse], j = wear.jambes && WEAR[wear.jambes], p = wear.pieds && WEAR[wear.pieds];
  setMat(M.shirt, t ? t.col : 0xb9a98a, t && t.metal);
  setMat(M.pants, j ? j.col : 0x5b5246, j && j.metal);
  setMat(M.boots, p ? p.col : 0x3d2f24, p && p.metal);
  // manches en peau si tunique sans manches de métal
  H.L.up.material = H.R.up.material = M.shirt;
  H.torso.scale.set(t && (t.metal || wear.torse === 'manteauFourrure') ? 1.18 : 1.08, 1, t && t.metal ? .82 : .72);
  // couvre-chef
  H.headGear.clear(); H.hair.visible = true;
  const hd = wear.tete && WEAR[wear.tete];
  if (hd) {
    const m = stdMat(hd.col, hd.metal ? { metalness: .85, roughness: .3 } : { roughness: .9 });
    const g = H.headGear;
    if (hd.st === 'chapeau') { const b = new THREE.Mesh(new THREE.CylinderGeometry(.27, .27, .02, 20), m); b.position.y = .08; const c = new THREE.Mesh(new THREE.CylinderGeometry(.1, .14, .14, 16), m); c.position.y = .15; g.add(b, c) }
    else if (hd.st === 'capuche') { const c = new THREE.Mesh(new THREE.SphereGeometry(.16, 16, 12, 0, Math.PI * 2, 0, 2.1), m); c.position.set(0, .02, -.02); c.rotation.x = -.25; g.add(c); H.hair.visible = false }
    else if (hd.st === 'toque') { const c = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .16, 16), m); c.position.y = .1; g.add(c) }
    else if (hd.st === 'casque') { const c = new THREE.Mesh(new THREE.SphereGeometry(.145, 16, 10, 0, Math.PI * 2, 0, 1.6), m); c.position.y = .02; const n = new THREE.Mesh(new THREE.BoxGeometry(.025, .1, .02), m); n.position.set(0, -.02, .14); g.add(c, n); H.hair.visible = false }
    else if (hd.st === 'heaume') { const c = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, .3, 16), m); c.position.y = 0; const sl = box(.18, .018, .02, stdMat(0x080808)); sl.position.set(0, .02, .15); const tp = new THREE.Mesh(new THREE.SphereGeometry(.15, 16, 8, 0, 6.29, 0, 1.57), m); tp.position.y = .15; g.add(c, sl, tp); H.hair.visible = false }
    else if (hd.st === 'couronne') { const r = new THREE.Mesh(new THREE.CylinderGeometry(.135, .13, .06, 18, 1, true), m); r.position.y = .1; g.add(r); for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.02, .06, 5), m); const a = i / 6 * 6.28; sp.position.set(Math.cos(a) * .133, .16, Math.sin(a) * .133); g.add(sp) } }
    g.traverse(o => { if (o.isMesh) o.castShadow = true });
  }
  // dos : sac ou cape
  H.back.clear(); H.cape = null;
  const bk = wear.dos && WEAR[wear.dos];
  if (bk) {
    const m = stdMat(bk.col, { roughness: .9, side: THREE.DoubleSide });
    if (bk.st === 'sac') { const b = box(.32, .4, .16, m); b.position.set(0, -.05, -.06); const r = box(.34, .1, .18, m); r.position.set(0, .2, -.06); H.back.add(b, r) }
    else { const g = new THREE.PlaneGeometry(.5, 1.05, 4, 8); g.translate(0, -.52, 0); const c = new THREE.Mesh(g, m); c.position.set(0, .22, -.05); c.castShadow = true; H.back.add(c); H.cape = c }
  }
}
// objet tenu en main
function makeHeld(id) {
  const g = new THREE.Group();
  const wood = stdMat(0x6b4a2c, { roughness: .85 });
  const metals = { Silex: 0x3b3d42, Bronze: 0xb07a3c, Fer: 0x9aa0a6, Acier: 0xd5dbe2, Or: 0xe9b93a };
  const mt = (n) => stdMat(metals[n] || 0x777777, n === 'Silex' ? { roughness: .5 } : { metalness: .9, roughness: .28 });
  const matOf = (id) => mt(/Silex/.test(id) ? 'Silex' : /Bronze/.test(id) ? 'Bronze' : /Fer|Guerre/.test(id) ? 'Fer' : /Acier/.test(id) ? 'Acier' : /Or/.test(id) ? 'Or' : 'Fer');
  const handle = (L, r) => { const h = new THREE.Mesh(new THREE.CylinderGeometry(r || .022, r || .025, L, 6), wood); h.position.y = L / 2 - .1; return h };
  if (!id || id === 'poings') return null;
  if (/^hache/.test(id)) { g.add(handle(.6)); const b = box(.03, .13, .16, matOf(id)); b.position.set(0, .45, .07); g.add(b) }
  else if (/^pioche/.test(id)) { g.add(handle(.65)); const b = new THREE.Mesh(new THREE.TorusGeometry(.2, .022, 5, 10, Math.PI), matOf(id)); b.position.set(0, .5, 0); b.rotation.y = Math.PI / 2; g.add(b) }
  else if (/^couteau/.test(id)) { g.add(handle(.12, .02)); const b = box(.01, .16, .035, matOf(id)); b.position.y = .12; g.add(b) }
  else if (id === 'pelle') { g.add(handle(.8)); const b = box(.18, .22, .02, mt('Fer')); b.position.y = .78; g.add(b) }
  else if (id === 'faucille') { g.add(handle(.18)); const b = new THREE.Mesh(new THREE.TorusGeometry(.12, .012, 4, 10, Math.PI * 1.2), matOf('Silex')); b.position.set(0, .2, .1); b.rotation.y = Math.PI / 2; g.add(b) }
  else if (id === 'canne') { const h = new THREE.Mesh(new THREE.CylinderGeometry(.008, .02, 1.6, 5), wood); h.position.y = .7; h.rotation.x = .3; g.add(h) }
  else if (id === 'gourdin') { const h = new THREE.Mesh(new THREE.CylinderGeometry(.06, .025, .7, 7), wood); h.position.y = .25; g.add(h) }
  else if (id === 'lanceSilex') { const h = handle(1.7, .02); h.position.y = .5; g.add(h); const p = new THREE.Mesh(new THREE.ConeGeometry(.04, .16, 5), mt('Silex')); p.position.y = 1.42; g.add(p) }
  else if (id === 'arc' || id === 'arbalete') {
    if (id === 'arc') { const b = new THREE.Mesh(new THREE.TorusGeometry(.55, .016, 5, 16, Math.PI * .8), wood); b.rotation.z = Math.PI / 2 + .5; b.position.y = .1; g.add(b) }
    else { const s = box(.05, .06, .7, wood); s.position.z = .25; const a = box(.7, .03, .04, mt('Acier')); a.position.z = .5; g.add(s, a) }
  }
  else if (/^epee/.test(id)) { g.add(handle(.16, .02)); const gd = box(.2, .025, .03, matOf(id)); gd.position.y = .07; const b = box(.05, .8, .012, matOf(id)); b.position.y = .48; g.add(gd, b) }
  else if (id === 'hacheGuerre') { g.add(handle(.85)); const b = box(.03, .26, .24, mt('Fer')); b.position.set(0, .65, .1); g.add(b) }
  else if (id === 'masseAcier') { g.add(handle(.7)); const b = sph(.1, mt('Acier'), 8, 6); b.position.y = .65; g.add(b) }
  else if (id === 'flambeau') { g.add(handle(.5)); const f = sph(.06, new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 3, 1) }), 8, 6); f.position.y = .45; f.scale.y = 1.6; f.name = 'flame'; g.add(f) }
  else return null;
  g.traverse(o => { if (o.isMesh) o.castShadow = true });
  return g;
}
function setHeld(H, id) {
  if (H.toolId === id) return;
  if (H.tool) H.R.grip.remove(H.tool);
  H.toolId = id; H.tool = makeHeld(id);
  if (H.tool) { H.tool.rotation.x = Math.PI / 2; H.tool.rotation.z = 0; H.R.grip.add(H.tool) }
}
// animation procédurale : marche, course, frappe, saut, nage
function animHuman(H, dt, speed, state) {
  const run = clamp(speed / 7.5, 0, 1);
  if (speed > .2) H.phase += dt * (5 + speed * 1.25); else H.phase += dt * 1.2;
  const s = Math.sin(H.phase), c = Math.cos(H.phase);
  const amp = speed > .2 ? .45 + run * .45 : 0;
  const idle = speed > .2 ? 0 : 1;
  H.LL.hp.rotation.x = s * amp; H.RL.hp.rotation.x = -s * amp;
  H.LL.kn.rotation.x = Math.max(0, -c) * amp * 1.3 + (state.air ? .6 : 0); H.RL.kn.rotation.x = Math.max(0, c) * amp * 1.3 + (state.air ? .2 : 0);
  if (state.air) { H.LL.hp.rotation.x = -.5; H.RL.hp.rotation.x = .3 }
  H.hips.position.y = .98 + Math.abs(c) * .05 * (amp > 0 ? 1 : 0) - (state.swim ? .55 : 0) + Math.sin(H.phase * 1.3) * .006 * idle;
  H.hips.rotation.x = run * .18 + (state.swim ? 1.1 : 0);
  H.torso.rotation.y = s * .12 * amp;
  H.head.rotation.x = -run * .12 - (state.swim ? .9 : 0);
  // bras
  H.L.sh.rotation.x = -s * amp * .9 + (state.swim ? Math.sin(H.phase * 1.4) * 1.6 : 0); H.L.el.rotation.x = -.25 - run * .6;
  H.L.sh.rotation.z = -.08 - idle * .02 * Math.sin(H.phase);
  let rx = s * amp * .9, rel = -.25 - run * .6;
  if (H.toolId) { rx = rx * .4 - .35; rel = -.6 }
  if (H.toolId === 'flambeau') { rx = -.9; rel = -.4 }
  if (H.swing > 0) {
    // frappe : armé puis abattu
    const t = 1 - H.swing; const k = t < .35 ? t / .35 : 1 - (t - .35) / .65;
    const kk = t < .35 ? k : Math.pow(Math.max(0, k), 1.6);
    rx = -2.6 * kk + .4 * (1 - kk); rel = -.4 - kk * .6;
    H.torso.rotation.y = -.35 * kk;
  }
  if (state.fish) { rx = -1.1; rel = -.2 }
  H.R.sh.rotation.x = rx + (state.swim ? -Math.sin(H.phase * 1.4) * 1.6 : 0); H.R.el.rotation.x = rel; H.R.sh.rotation.z = .08;
  if (H.cape) { const p = H.cape.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, (y < -.05 ? (Math.sin(H.phase * .8 + y * 3) * .03 - run * .35 * -y) : 0)) } p.needsUpdate = true }
  if (H.tool) { const f = H.tool.getObjectByName('flame'); if (f) { f.scale.set(1 + Math.random() * .2, 1.5 + Math.random() * .4, 1) } }
}

/* ---------- la faune ---------- */
const ANIMALS = {
  lapin: { n: 'Lapin', hp: 8, sp: 7, size: .35, col: 0x8a7560, belly: 0xd8cbb8, beh: 'flee', drops: [['viande', 1, 1], ['fourrure', 0, 1]], ears: 1 },
  poule: { n: 'Poule sauvage', hp: 6, sp: 4.5, size: .3, col: 0x9a5a2e, belly: 0xc98a4e, beh: 'flee', drops: [['plume', 2, 3], ['viande', 1, 1], ['oeuf', 0, 1]], bird: 1 },
  cerf: { n: 'Cerf', hp: 40, sp: 9, size: 1.15, col: 0x8a5a34, belly: 0xd8c2a0, beh: 'flee', drops: [['viande', 3, 4], ['cuir', 2, 2], ['os', 1, 2]], antlers: 1 },
  mouton: { n: 'Mouton', hp: 28, sp: 4.5, size: .85, col: 0xe8e2d6, belly: 0xe8e2d6, beh: 'flee', drops: [['laine', 3, 4], ['viande', 2, 2], ['os', 1, 1]], wool: 1 },
  sanglier: { n: 'Sanglier', hp: 60, sp: 7.5, size: .95, col: 0x3f3128, belly: 0x55453a, beh: 'angry', dmg: 10, drops: [['viande', 3, 5], ['cuir', 2, 2], ['graisse', 1, 2], ['os', 1, 1]], tusks: 1 },
  loup: { n: 'Loup', hp: 50, sp: 9.5, size: .95, col: 0x6d6862, belly: 0xbab3a8, beh: 'hunt', dmg: 12, drops: [['fourrure', 2, 3], ['viande', 2, 2], ['os', 1, 1]], wolf: 1 },
  ours: { n: 'Ours brun', hp: 170, sp: 8, size: 1.7, col: 0x4a3222, belly: 0x5a4030, beh: 'hunt', dmg: 26, drops: [['fourrure', 4, 5], ['viande', 5, 7], ['graisse', 3, 3], ['cuir', 2, 2], ['os', 2, 3]], bear: 1 }
};
const FAUNA = {
  prairie: [['lapin', 3], ['cerf', 2], ['mouton', 3], ['poule', 2], ['sanglier', 1]],
  foret: [['cerf', 3], ['sanglier', 2], ['lapin', 2], ['poule', 1], ['ours', .4], ['loup', .4]],
  taiga: [['loup', 2], ['cerf', 2], ['lapin', 2], ['ours', .8]],
  savane: [['sanglier', 2], ['poule', 2], ['lapin', 1], ['cerf', 1]],
  roc: [['loup', 1], ['mouton', 1]], neige: [['loup', 2], ['lapin', 1]], plage: [['poule', 1]], eau: []
};
function makeAnimal(type) {
  const A = ANIMALS[type], s = A.size;
  const m = stdMat(A.col, { roughness: .95 }), mb = stdMat(A.belly, { roughness: .95 }), dk = stdMat(0x1a1512, { roughness: .6 });
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const legs = [];
  if (A.bird) {
    const b = sph(.16, m, 12, 10); b.scale.set(1, .9, 1.3); b.position.y = .25; body.add(b);
    const hd = sph(.08, m, 10, 8); hd.position.set(0, .42, .14); body.add(hd);
    const bk = new THREE.Mesh(new THREE.ConeGeometry(.025, .07, 5), stdMat(0xd8a030)); bk.rotation.x = Math.PI / 2; bk.position.set(0, .42, .24); body.add(bk);
    const cr = box(.02, .05, .07, stdMat(0xc02020)); cr.position.set(0, .51, .14); body.add(cr);
    const tl = sph(.09, mb, 8, 6); tl.scale.set(.6, 1.2, .6); tl.position.set(0, .35, -.18); body.add(tl);
    for (const x of [-.06, .06]) { const l = new THREE.Group(); l.position.set(x, .13, 0); const c = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .14, 4), stdMat(0xd8a030)); c.position.y = -.07; l.add(c); body.add(l); legs.push(l) }
    return { g, body, legs, head: hd, type, s: .3 };
  }
  const L = s * 1.1, R = s * .3, legH = s * (A.bear ? .5 : A.wool ? .45 : .7);
  const torso = capsule(R, L * .6, A.wool ? stdMat(0xf0ebe0, { roughness: 1 }) : m, 12); torso.rotation.x = Math.PI / 2; torso.position.y = legH + R * .8; body.add(torso);
  if (A.wool) torso.scale.set(1.3, 1, 1.25);
  const belly = capsule(R * .85, L * .45, mb, 10); belly.rotation.x = Math.PI / 2; belly.position.y = legH + R * .55; body.add(belly);
  const neck = new THREE.Group(); neck.position.set(0, legH + R * 1.1, L * .45); body.add(neck);
  const nk = capsule(R * .45, R * (A.antlers ? 1.4 : .6), m, 8); nk.rotation.x = A.antlers ? -.5 : -1.1; nk.position.set(0, R * .3, R * .3); neck.add(nk);
  const head = new THREE.Group(); head.position.set(0, A.antlers ? R * 1.4 : R * .5, R * (A.antlers ? .6 : .9)); neck.add(head);
  const hd = capsule(R * .45, R * .7, m, 10); hd.rotation.x = Math.PI / 2 - .3; hd.position.z = R * .3; head.add(hd);
  const sn = sph(R * .28, A.wolf || A.bear ? dk : mb, 8, 6); sn.position.set(0, -R * .12, R * .85); head.add(sn);
  for (const x of [-1, 1]) {
    const e = sph(R * .07, A.wolf ? new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.6, .3) }) : dk, 6, 5); e.position.set(x * R * .28, R * .12, R * .55); head.add(e);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(R * (A.ears ? .12 : .16), R * (A.ears ? 1.2 : .45), 5), m); ear.position.set(x * R * .25, R * (A.ears ? .75 : .42), R * .05); ear.rotation.z = -x * .2; ear.castShadow = true; head.add(ear);
    if (A.antlers) { for (let k = 0; k < 3; k++) { const a = new THREE.Mesh(new THREE.CylinderGeometry(.015, .025, .4 - k * .08, 4), stdMat(0xcbb89a)); a.position.set(x * (.12 + k * .08), R * .6 + .2 + k * .1, -k * .05); a.rotation.z = -x * (.5 + k * .25); head.add(a) } }
    if (A.tusks) { const t = new THREE.Mesh(new THREE.ConeGeometry(.02, .12, 4), stdMat(0xeee8d8)); t.position.set(x * R * .25, -R * .1, R * .9); t.rotation.x = -.9; head.add(t) }
  }
  const tail = capsule(R * (A.wolf ? .2 : .15), R * (A.wolf ? 1.2 : .3), A.wolf ? m : mb, 6); tail.position.set(0, legH + R, -L * .5); tail.rotation.x = A.wolf ? -2.2 : -2.6; body.add(tail);
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const l = new THREE.Group(); l.position.set(x * R * .6, legH + R * .3, z * L * .32); body.add(l);
    const up = capsule(R * (A.bear ? .32 : .2), legH * .45, m, 6); up.position.y = -legH * .3; l.add(up);
    const lo = capsule(R * (A.bear ? .26 : .13), legH * .45, A.bear ? m : dk, 6); lo.position.y = -legH * .72; l.add(lo);
    legs.push(l);
  }
  return { g, body, legs, head: neck, tail, type, s };
}
