// ===== Terre Libre — le survivant, ses tenues, ses outils, et la faune =====
'use strict';

const SKIN = 0xc99a78;
function stdMat(col, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .75 }, o || {})) }
function capsule(r, len, mat, seg) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, seg || 10), mat); m.castShadow = true; m.receiveShadow = true; return m }
function box(w, h, d, mat) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = true; m.receiveShadow = true; return m }
function sph(r, mat, ws, hs) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, ws || 14, hs || 10), mat); m.castShadow = true; m.receiveShadow = true; return m }

/* ---------- le survivant ---------- */
function makeHuman() {
  const M = {
    skin: stdMat(SKIN, { roughness: .6 }), shirt: stdMat(0xb9a98a, { roughness: .95 }), pants: stdMat(0x5b5246, { roughness: .95 }),
    boots: stdMat(0x3d2f24, { roughness: .8 }), hair: stdMat(0x2b1d14, { roughness: .9 }), eye: stdMat(0x111111, { roughness: .3 })
  };
  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = .98; root.add(hips);
  const torso = capsule(.18, .36, M.shirt); torso.position.y = .3; torso.scale.set(1.08, 1, .72); hips.add(torso);
  const pelvis = capsule(.16, .08, M.pants); pelvis.position.y = .04; pelvis.scale.set(1.08, 1, .75); hips.add(pelvis);
  const neck = capsule(.06, .06, M.skin); neck.position.y = .62; hips.add(neck);
  const head = new THREE.Group(); head.position.y = .78; hips.add(head);
  const skull = sph(.125, M.skin, 18, 14); skull.scale.set(.92, 1.08, 1); head.add(skull);
  const hair = sph(.132, M.hair, 18, 10); hair.scale.set(.95, 1, 1.03); hair.position.set(0, .03, -.015); hair.geometry = new THREE.SphereGeometry(.132, 18, 10, 0, Math.PI * 2, 0, 1.75); head.add(hair);
  for (const s of [-1, 1]) { const e = sph(.016, M.eye, 6, 5); e.position.set(s * .042, .015, .112); head.add(e) }
  const nose = box(.03, .05, .04, M.skin); nose.position.set(0, -.015, .125); head.add(nose);
  const beard = sph(.1, M.hair, 12, 8); beard.scale.set(.95, .6, .7); beard.position.set(0, -.08, .05); head.add(beard);
  // bras
  const arm = (s) => {
    const sh = new THREE.Group(); sh.position.set(s * .25, .52, 0); hips.add(sh);
    const up = capsule(.062, .22, M.shirt); up.position.y = -.15; sh.add(up);
    const el = new THREE.Group(); el.position.y = -.3; sh.add(el);
    const lo = capsule(.052, .2, M.skin); lo.position.y = -.13; el.add(lo);
    const hand = sph(.055, M.skin, 8, 6); hand.position.y = -.28; hand.scale.set(.8, 1, .6); el.add(hand);
    const grip = new THREE.Group(); grip.position.set(0, -.29, .02); el.add(grip);
    return { sh, el, up, lo, grip };
  };
  const L = arm(-1), Rr = arm(1);
  // jambes
  const leg = (s) => {
    const hp = new THREE.Group(); hp.position.set(s * .1, 0, 0); hips.add(hp);
    const th = capsule(.085, .3, M.pants); th.position.y = -.22; hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -.45; hp.add(kn);
    const sh = capsule(.07, .3, M.pants); sh.position.y = -.2; kn.add(sh);
    const ft = box(.11, .08, .24, M.boots); ft.position.set(0, -.47, .05); kn.add(ft);
    const bt = capsule(.075, .12, M.boots); bt.position.y = -.38; kn.add(bt);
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
