// ===== Terre Libre — boucle de jeu : survie, récolte, fabrication, construction, faune, météo, interface =====
'use strict';
const $ = id => document.getElementById(id);
const IS_TOUCH = matchMedia('(hover: none)').matches || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
const QUAL = {
  bas: { pr: 1, sh: 1024, R: 3, RO: 2, grass: 3500, gR: 22, bloom: false, rays: false },
  moyen: { pr: 1.4, sh: 2048, R: 4, RO: 2, grass: 6000, gR: 28, bloom: true, rays: true },
  haut: { pr: 2, sh: 2048, R: 5, RO: 3, grass: 12000, gR: 36, bloom: true, rays: true, ao: true },
  ultra: { pr: 2.6, sh: 4096, R: 6, RO: 3, grass: 18000, gR: 46, bloom: true, rays: true, ao: true }
};
let qName = localStorage.getItem('tl-q') || (IS_TOUCH ? 'moyen' : 'haut');
const Q = QUAL[qName] || QUAL.moyen;
const DAY = 1440; // secondes réelles par journée
const SAVE_KEY = 'terre-libre-1';

/* ---------- moteur ---------- */
const cv = $('c');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', stencil: false });
window.RENDERER = renderer;
renderer.outputEncoding = THREE.LinearEncoding;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, .15, 7000);
scene.fog = new THREE.FogExp2(0x9fb4c8, .0011);
const FX = makeFX(renderer);
FX.bloom = Q.bloom; FX.rays = Q.rays; FX.ao = !!Q.ao;

const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.castShadow = true; sun.shadow.mapSize.set(Q.sh, Q.sh);
const SHR = 55; Object.assign(sun.shadow.camera, { left: -SHR, right: SHR, top: SHR, bottom: -SHR, near: 1, far: 500 });
sun.shadow.bias = -.0005; sun.shadow.normalBias = .05;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xbcd4ff, 0x40362a, .35); scene.add(hemi);
const plights = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(0xff9a50, 0, 16, 2); scene.add(l); return l });
const torchL = new THREE.PointLight(0xffa060, 0, 16, 2); scene.add(torchL);
const pmrem = new THREE.PMREMGenerator(renderer);
const skyScene = new THREE.Scene();

makeMaterials(); buildModels(); buildMats();
WORLD.scene = scene; WORLD.R = Q.R; WORLD.RO = Q.RO;
WORLD.terrainMat = terrainMaterial(false); WORLD.farMat = terrainMaterial(true);
WORLD.farMat.userData.holeR = { value: (Q.R - 1) * CH };
scene.add(makeSky());
const skyEnvMesh = new THREE.Mesh(SKY.mesh.geometry, SKY.mat); skyScene.add(skyEnvMesh);
const water = makeWater(); scene.add(water);
U.uGrassR.value = Q.gR;
initGrass(scene, Q.grass);

function resize() {
  const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, Q.pr);
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  FX.setSize(w * pr, h * pr);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

/* ---------- état du joueur ---------- */
function newPlayer() {
  return { x: 0, z: 0, y: 0, yaw: 0, hp: 100, food: 90, water: 90, stam: 100, inv: {}, got: {}, tools: {}, owned: {}, wear: {}, weapon: 'poings',
    dead: {}, fruitT: {}, builds: [], built: {}, builtT: {}, ate: {}, t: .3, spawn: null, flambeau: false, rain: 0, rainT: 0, warmBuff: 0, home: null, seed: WORLD_SEED, look: null, v: 1 };
}
let P = newPlayer();
const inv = k => P.inv[k] || 0;
WORLD.isDead = nd => P.dead[nd.id] !== undefined && P.dead[nd.id] > P.t;
WORLD.onNodes = nodes => { for (const n of nodes) n.fruit = !(P.fruitT[n.id] > P.t) };

const H = makeHuman(); scene.add(H.root);
const pl = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), vy: 0, ground: true, speed: 0, facing: 0, swim: false, cd: 0, run: false, stepT: 0 };
const cam = { yaw: 0, pitch: .32, dist: 5.6, tdist: 5.6, pos: new THREE.Vector3(), shake: 0, mode: 'play' };
let state = 'load';

/* ---------- utilitaires ---------- */
const rnd = Math.random;
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const fmtH = h => String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0');
const hour = () => (P.t % 1) * 24;
const day = () => Math.floor(P.t) + 1;
const later = []; function after(t, fn) { later.push([t, fn]) }
let toastT = 0;
function toast(h, s) { const e = $('toast'); e.innerHTML = h; e.classList.add('on'); toastT = s || 3.2 }
function feed(txt) { const f = $('feed'), d = document.createElement('div'); d.textContent = txt; f.appendChild(d); setTimeout(() => d.remove(), 2700); while (f.children.length > 6) f.firstChild.remove() }
function gain(k, n, quiet) {
  if (!n) return; P.inv[k] = inv(k) + n; P.got[k] = (P.got[k] || 0) + n;
  if (!quiet) feed(`+${n} ${ITEMS[k][1]} ${ITEMS[k][0]}`);
}
function sacBonus() { return P.wear.dos === 'sacCuir' ? 1.5 : P.wear.dos === 'sacFibre' ? 1.25 : 1 }
function rollDrops(list, mult) {
  for (const [id, a, b, p] of list) {
    if (p !== undefined && rnd() > p) continue;
    let n = ri(a, b); if (n > 0) n = Math.max(1, Math.round(n * (mult || 1) + (rnd() < ((mult || 1) % 1) ? 1 : 0) - ((mult || 1) % 1 ? .5 : 0)));
    if (n > 0) gain(id, n);
  }
}
function bestTool(kind) { let id = null, t = 0; for (const k in P.tools) if (TOOLS[k] && TOOLS[k][0] === kind && TOOLS[k][1] > t) { t = TOOLS[k][1]; id = k } return [id, t] }
function armor() { let a = 0; for (const s in P.wear) if (P.wear[s]) a += WEAR[P.wear[s]].a; return a }
function warmth() { let c = 0; for (const s in P.wear) if (P.wear[s]) c += WEAR[P.wear[s]].c; return c }

/* ---------- son (synthèse) ---------- */
const AU = { ctx: null, master: null, wind: null, rain: null, fireG: null, music: null };
function audioInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return }
  try { AU.ctx = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return }
  const c = AU.ctx; AU.master = c.createGain(); AU.master.gain.value = .8; AU.master.connect(c.destination);
  const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.5 }
  const wb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), w = wb.getChannelData(0); for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1;
  AU.noise = wb;
  const loop = (buf, f, q, g) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q; const gg = c.createGain(); gg.gain.value = g; s.connect(fl); fl.connect(gg); gg.connect(AU.master); s.start(); return { g: gg, f: fl } };
  AU.wind = loop(nb, 400, .5, 0); AU.rain = loop(wb, 2500, .4, 0); AU.fireG = loop(wb, 900, 1.2, 0);
}
function tone(f, d, type, v, f2, delay) {
  if (!AU.ctx) return; const c = AU.ctx, t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v || .1, t + .01); g.gain.exponentialRampToValueAtTime(.0005, t + d);
  o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + d + .05);
}
function nz(d, v, f, q, delay, type) {
  if (!AU.ctx) return; const c = AU.ctx, t = c.currentTime + (delay || 0), s = c.createBufferSource(); s.buffer = AU.noise;
  const fl = c.createBiquadFilter(); fl.type = type || 'bandpass'; fl.frequency.value = f || 1000; fl.Q.value = q || 1;
  const g = c.createGain(); g.gain.setValueAtTime(v || .2, t); g.gain.exponentialRampToValueAtTime(.0005, t + d);
  s.connect(fl); fl.connect(g); g.connect(AU.master); s.start(t, Math.random()); s.stop(t + d + .05);
}
const SFX = {
  chop: () => { nz(.12, .5, 700, 2); tone(140, .12, 'triangle', .25, 80) }, mine: () => { tone(1800, .18, 'square', .05, 1500); nz(.1, .35, 3000, 3); tone(420, .1, 'triangle', .1) },
  hit: () => { nz(.1, .4, 500, 1); tone(110, .1, 'sawtooth', .1, 60) }, swing: () => nz(.15, .12, 1400, .7),
  pick: () => { tone(660, .08, 'sine', .08); tone(990, .1, 'sine', .06, null, .06) }, craft: () => { [523, 659, 784].forEach((f, i) => tone(f, .25, 'triangle', .07, null, i * .07)) },
  eat: () => { nz(.06, .25, 1600, 2); nz(.06, .25, 1400, 2, .12) }, drink: () => { tone(380, .2, 'sine', .08, 600); tone(420, .2, 'sine', .06, 650, .2) },
  hurt: () => { tone(160, .3, 'sawtooth', .12, 70); nz(.2, .25, 500) }, place: () => { nz(.15, .4, 300, 1); tone(90, .2, 'triangle', .2, 60) },
  crack: () => { for (let i = 0; i < 6; i++) nz(.05, .3, 1500 + Math.random() * 1500, 4, i * .05) }, thud: () => { tone(55, .6, 'sine', .5, 35); nz(.5, .5, 200, .7) },
  step: (s) => nz(.07, s === 'roc' ? .06 : s === 'neige' ? .09 : .045, s === 'roc' ? 2400 : s === 'neige' ? 900 : 1300, 1.2),
  growl: () => { tone(80, .7, 'sawtooth', .08, 60); nz(.5, .12, 300, 2) }, splash: () => { nz(.3, .3, 1200, .8); nz(.2, .2, 2500, 1, .1) },
  bird: () => { const f = 2400 + Math.random() * 1800; for (let i = 0; i < ri(2, 5); i++) tone(f + Math.random() * 400, .09, 'sine', .025, f * 1.3, i * .12) },
  cricket: () => { for (let i = 0; i < 3; i++) tone(4300, .04, 'sine', .012, null, i * .06) },
  owl: () => { tone(380, .35, 'sine', .04, 340); tone(380, .5, 'sine', .04, 320, .5) },
  thunder: () => { nz(2.5, .6, 120, .5, 0, 'lowpass'); nz(1.2, .4, 300, .5, .2) }, bite: () => { tone(900, .08, 'square', .05); tone(1200, .08, 'square', .05, null, .1) },
  level: () => { [392, 494, 587, 784].forEach((f, i) => tone(f, .6, 'sine', .07, null, i * .14)) }, sting: () => { tone(900, .3, 'sawtooth', .04, 700); nz(.2, .1, 4000, 4) }
};
function sfx(k, a) { if (AU.ctx && SFX[k]) try { SFX[k](a) } catch (e) { } }
// petite musique d'ambiance : accords lents
function musicPad() {
  if (!AU.ctx) return; const chords = [[220, 277, 330, 415], [196, 247, 294, 370], [174, 220, 262, 330], [196, 247, 330, 392]];
  const c = AU.ctx; let t = c.currentTime;
  chords.forEach((ch, k) => ch.forEach(f => { const o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = f / 2; fl.type = 'lowpass'; fl.frequency.value = 900; g.gain.setValueAtTime(0, t + k * 3.2); g.gain.linearRampToValueAtTime(.022, t + k * 3.2 + 1.4); g.gain.linearRampToValueAtTime(0, t + k * 3.2 + 3.8); o.connect(fl); fl.connect(g); g.connect(AU.master); o.start(t + k * 3.2); o.stop(t + k * 3.2 + 4) }));
}

/* ---------- particules ---------- */
const PART = [];
function burst(x, y, z, col, n, sp, size, grav) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), v = [];
  for (let i = 0; i < n; i++) { p.set([x, y, z], i * 3); v.push(new THREE.Vector3((rnd() - .5) * sp, rnd() * sp * .9, (rnd() - .5) * sp)) }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color: col, size: size || .08, transparent: true, opacity: 1, depthWrite: false }));
  scene.add(m); PART.push({ m, v, t: 0, life: 1.1, grav: grav === undefined ? 9 : grav });
}
function updParts(dt) {
  for (let k = PART.length - 1; k >= 0; k--) {
    const P0 = PART[k]; P0.t += dt; const a = P0.m.geometry.attributes.position;
    for (let i = 0; i < P0.v.length; i++) { P0.v[i].y -= P0.grav * dt; a.setXYZ(i, a.getX(i) + P0.v[i].x * dt, a.getY(i) + P0.v[i].y * dt, a.getZ(i) + P0.v[i].z * dt) }
    a.needsUpdate = true; P0.m.material.opacity = 1 - P0.t / P0.life;
    if (P0.t > P0.life) { scene.remove(P0.m); P0.m.geometry.dispose(); P0.m.material.dispose(); PART.splice(k, 1) }
  }
}
// pluie / neige
const RAIN = (() => {
  const N = 1600, g = new THREE.BufferGeometry(), p = new Float32Array(N * 6);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xaab4c0, transparent: true, opacity: .35, depthWrite: false }));
  m.frustumCulled = false; scene.add(m);
  const seeds = []; for (let i = 0; i < N; i++) seeds.push([rnd() * 40 - 20, rnd() * 30, rnd() * 40 - 20, .8 + rnd() * .4]);
  return { m, p, seeds, N };
})();
const FLIES = (() => {
  const N = 70, g = new THREE.BufferGeometry(), p = new Float32Array(N * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(3, 4, 1.2), size: .09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.frustumCulled = false; scene.add(m); const s = []; for (let i = 0; i < N; i++) s.push([rnd() * 50 - 25, rnd() * 50 - 25, rnd() * 6.28, .4 + rnd() * 1.6]);
  return { m, p, s, N };
})();

/* ---------- arbres qui tombent ---------- */
const FALLING = [];
function leafMatFor(nd) {
  const d = NODES[nd.t], base = d.meshes[1][1] === 'needle' ? MAT.needle : MAT.leaf;
  const m = base.clone(); m.onBeforeCompile = base.onBeforeCompile; m.customProgramCacheKey = base.customProgramCacheKey;
  const t = d.tint || [1, 1, 1], v = .85 + nd.tv * .3; m.color.setRGB(t[0] * v, t[1] * v, t[2] * v); return m;
}
function fellTree(nd) {
  const d = NODES[nd.t], base = d.meshes[0][0].split('_')[0];
  const g = new THREE.Group(); g.position.set(nd.x, nd.y, nd.z);
  const inner = new THREE.Group(); inner.rotation.y = nd.ry; inner.scale.set(nd.s, nd.s * (.9 + nd.tv * .25), nd.s); g.add(inner);
  const tr = new THREE.Mesh(MODELS[base].trunk, nd.t === 'bouleau' ? MAT.birch : MAT.bark); tr.castShadow = true;
  const lf = new THREE.Mesh(MODELS[base].leaf, leafMatFor(nd)); lf.castShadow = true;
  inner.add(tr, lf); scene.add(g);
  const away = Math.atan2(nd.x - pl.pos.x, nd.z - pl.pos.z);
  FALLING.push({ g, t: 0, axis: new THREE.Vector3(Math.cos(away), 0, -Math.sin(away)), thud: false, nd });
  sfx('crack');
}
function updFalling(dt) {
  for (let k = FALLING.length - 1; k >= 0; k--) {
    const f = FALLING[k]; f.t += dt;
    const a = Math.min(Math.PI / 2 - .08, Math.pow(f.t / 1.7, 2.2) * (Math.PI / 2));
    let bounce = 0; if (f.t > 1.7) { bounce = Math.sin(Math.min(1, (f.t - 1.7) / .35) * Math.PI) * .06 }
    f.g.quaternion.setFromAxisAngle(f.axis, a - bounce);
    if (!f.thud && f.t > 1.7) { f.thud = true; sfx('thud'); cam.shake = .35; const dx = Math.sin(Math.atan2(f.nd.x - pl.pos.x, f.nd.z - pl.pos.z)) * 5, dz = Math.cos(Math.atan2(f.nd.x - pl.pos.x, f.nd.z - pl.pos.z)) * 5; burst(f.nd.x + dx, f.nd.y + .5, f.nd.z + dz, 0x8a7a60, 40, 4, .14, 2) }
    if (f.t > 3.2) f.g.position.y -= dt * 1.2;
    if (f.t > 4.6) { scene.remove(f.g); FALLING.splice(k, 1) }
  }
}

/* ---------- faune ---------- */
const ANIM = [];
function spawnAnimals(dt) {
  if (ANIM.length >= 14) return;
  const night = isNight();
  const a = rnd() * 6.28, r = 45 + rnd() * 40, x = pl.pos.x + Math.cos(a) * r, z = pl.pos.z + Math.sin(a) * r;
  const h = groundAt(x, z); if (h < .6) return;
  const c = climate(x, z, h), b = biomeOf(h, c.T, c.M, 0);
  let list = FAUNA[b] || []; if (!list.length) return;
  if (night && (b === 'foret' || b === 'prairie' || b === 'taiga')) list = list.concat([['loup', 3]]);
  let tot = 0; for (const [, w] of list) tot += w; let rr = rnd() * tot, type = list[0][0];
  for (const [t, w] of list) { rr -= w; if (rr <= 0) { type = t; break } }
  // près de la maison, pas de prédateurs
  if (ANIMALS[type].beh === 'hunt' && nearHome(x, z, 30)) return;
  const n = ANIMALS[type].beh === 'hunt' && type === 'loup' ? ri(1, 3) : type === 'mouton' || type === 'cerf' ? ri(1, 3) : 1;
  for (let i = 0; i < n; i++) {
    const m = makeAnimal(type); const A = { type, d: ANIMALS[type], m, x: x + (rnd() - .5) * 6, z: z + (rnd() - .5) * 6, y: h, yaw: rnd() * 6.28, hp: ANIMALS[type].hp, st: 'idle', t: rnd() * 3, sp: 0, ph: 0, cd: 0, dead: 0, flash: 0, tx: 0, tz: 0, angry: 0 };
    m.g.position.set(A.x, A.y, A.z); scene.add(m.g); ANIM.push(A);
  }
}
function nearHome(x, z, r) { for (const p of BS.list) if ((p.x - x) ** 2 + (p.z - z) ** 2 < r * r) return true; return false }
function updAnimals(dt) {
  for (let k = ANIM.length - 1; k >= 0; k--) {
    const A = ANIM[k], d = A.d;
    const dx = pl.pos.x - A.x, dz = pl.pos.z - A.z, dist = Math.hypot(dx, dz);
    if (dist > 150 || (A.dead && A.dead > 9)) { scene.remove(A.m.g); ANIM.splice(k, 1); continue }
    if (A.dead) {
      A.dead += dt; A.m.body.rotation.z = Math.min(1.5, A.dead * 4); if (A.dead > 7) A.m.g.position.y -= dt * .5; continue;
    }
    A.cd -= dt; A.t -= dt; A.flash = Math.max(0, A.flash - dt * 3);
    let want = 0, ty = A.yaw;
    const hostile = d.beh === 'hunt' || (d.beh === 'angry' && A.angry > 0);
    const aggro = d.beh === 'hunt' ? (A.type === 'ours' ? 14 : isNight() ? 26 : 16) : 30;
    if (A.angry > 0) A.angry -= dt;
    if (hostile && dist < aggro && state === 'play' && P.hp > 0) {
      A.st = 'chase'; ty = Math.atan2(dx, dz); want = d.sp * (dist > 3 ? 1 : .3);
      const reach = A.m.s * 1.3 + .9;
      if (dist < reach && A.cd <= 0) { A.cd = 1.3; A.flash = .5; hurt(d.dmg, A); sfx('growl') }
    } else if (d.beh !== 'hunt' && (dist < 11 || A.st === 'flee') && A.angry <= 0) {
      if (dist < 11 || A.t > 0) { if (A.st !== 'flee') A.t = 4; A.st = 'flee'; ty = Math.atan2(-dx, -dz); want = d.sp }
      if (A.t <= 0 && dist > 16) A.st = 'idle';
    } else {
      if (A.st !== 'walk' && A.st !== 'idle') A.st = 'idle';
      if (A.t <= 0) { if (A.st === 'idle') { A.st = 'walk'; A.t = 3 + rnd() * 5; A.tx = A.x + (rnd() - .5) * 24; A.tz = A.z + (rnd() - .5) * 24 } else { A.st = 'idle'; A.t = 2 + rnd() * 5 } }
      if (A.st === 'walk') { ty = Math.atan2(A.tx - A.x, A.tz - A.z); want = d.sp * .25 }
    }
    // tourner doucement
    let da = ty - A.yaw; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283;
    A.yaw += da * Math.min(1, dt * 6);
    A.sp += (want - A.sp) * Math.min(1, dt * 4);
    const nx = A.x + Math.sin(A.yaw) * A.sp * dt, nz2 = A.z + Math.cos(A.yaw) * A.sp * dt;
    const gh = groundAt(nx, nz2);
    if (gh < .2) { A.yaw += Math.PI * .6; A.t = 2 } else { A.x = nx; A.z = nz2; A.y = gh }
    // garder la distance avec le joueur
    if (dist < .8 + A.m.s * .5 && dist > .01) { A.x -= dx / dist * .05; A.z -= dz / dist * .05 }
    A.ph += dt * (2 + A.sp * 2.2);
    const sw = Math.sin(A.ph) * Math.min(1, A.sp / 2) * .7;
    A.m.legs.forEach((l, i) => l.rotation.x = (i % 2 === (i < 2 ? 0 : 1) ? sw : -sw));
    A.m.g.position.set(A.x, A.y + Math.abs(Math.sin(A.ph)) * .03 * Math.min(1, A.sp), A.z); A.m.g.rotation.y = A.yaw;
    if (A.m.head) A.m.head.rotation.x = A.st === 'idle' ? Math.sin(A.ph * .3) * .15 + .3 : 0;
    const sc = 1 + A.flash * .08; A.m.body.scale.set(sc, sc, sc);
  }
}
function killAnimal(A) {
  A.dead = .01; A.hp = 0; sfx('thud');
  const mult = (bestTool('couteau')[1] ? 1.4 : 1) * sacBonus();
  rollDrops(A.d.drops, mult);
  toast(`${A.d.n} abattu`, 1.8);
}

/* ---------- monde : temps, soleil, météo ---------- */
const sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3();
let envT = 99, lastEnvSun = -9, lastEnvRain = -1, env = null;
function isNight() { const h = hour(); return h < 5.6 || h > 20.4 }
function updSky(dt) {
  const h = hour(), a = (h - 6) / 24 * Math.PI * 2;
  sunDir.set(Math.cos(a) * .82, Math.sin(a) * .9, -.42).normalize();
  moonDir.set(-sunDir.x, -sunDir.y * .9 + .15, -sunDir.z + .2).normalize();
  const e = sunDir.y, dayK = smooth(-.08, .22, e), rain = P.rain;
  SKY.mat.uniforms.sunDir.value.copy(sunDir); SKY.mat.uniforms.moonDir.value.copy(moonDir);
  SKY.mat.uniforms.uRain.value = rain; SKY.mat.uniforms.uCloud.value = .42 + .1 * Math.sin(P.t * 3.1);
  // couleur du soleil : or au lever/coucher, blanc à midi
  const t = smooth(0, .42, e);
  const sc = new THREE.Color().setRGB(1, lerp(.5, .95, t), lerp(.26, .86, t));
  SKY.mat.uniforms.uSunC.value.copy(sc).multiplyScalar(lerp(.25, 1.15, dayK) * (1 - rain * .5));
  const fogC = skyFogColor(e, rain, scene.fog.color);
  SKY.mat.uniforms.uFog.value.copy(fogC);
  // brume du matin
  const mist = Math.exp(-Math.pow((h - 6.6) / 1.2, 2)) * .0016;
  const alt = smooth(10, 120, pl.pos.y);
  scene.fog.density = (.00085 + mist + rain * .0028) * (1 - alt * .4);
  // lumière : soleil le jour, lune la nuit
  const moonK = 1 - smooth(-.15, .05, e);
  if (e > -.05) { sun.position.copy(sunDir); sun.color.copy(sc); sun.intensity = 2.7 * smooth(-.04, .14, e) * (1 - rain * .65) }
  else { sun.position.copy(moonDir); sun.color.setRGB(.55, .68, 1); sun.intensity = .42 * moonK * (1 - rain * .7) }
  hemi.intensity = .14 + dayK * .26; hemi.color.copy(fogC).lerp(new THREE.Color(.6, .75, 1), .4); hemi.groundColor.setRGB(.25 * dayK + .02, .2 * dayK + .02, .15 * dayK + .03);
  const sp = sun.position.clone().multiplyScalar(220);
  // ombre stable : on cale la caméra d'ombre sur la grille des texels
  const tx = SHR * 2 / Q.sh;
  sun.target.position.set(Math.round(pl.pos.x / tx) * tx, Math.round(pl.pos.y / tx) * tx, Math.round(pl.pos.z / tx) * tx);
  sun.position.copy(sun.target.position).add(sp);
  U.uSunView.value.copy(sunDir.y > -.05 ? sunDir : moonDir).transformDirection(camera.matrixWorldInverse);
  U.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity * .35);
  // exposition : la nuit l'œil s'adapte un peu
  FX.exposure = lerp(2.3, 1.0, dayK) * (1 - rain * .1);
  FX.sunCol.copy(sc).multiplyScalar(dayK);
  FX.u.night.value = 1 - dayK;
  // rayons : position du soleil à l'écran
  const sp2 = camera.position.clone().add(sunDir.clone().multiplyScalar(1000)).project(camera);
  const fw = new THREE.Vector3(); camera.getWorldDirection(fw);
  const facing = fw.dot(sunDir);
  FX.sunUV.set(sp2.x * .5 + .5, sp2.y * .5 + .5);
  FX.sunVis = facing > 0 ? smooth(.1, .7, facing) * smooth(-.02, .1, e) * (1 - rain) * (1 - smooth(.85, 1.25, Math.max(Math.abs(sp2.x), Math.abs(sp2.y)))) : 0;
  FX.rayStr = .7 + (1 - t) * .9;
  // éclairage d'environnement (reflets du ciel) régénéré de temps en temps
  envT += dt;
  if (envT > 1.5 && (Math.abs(e - lastEnvSun) > .04 || Math.abs(rain - lastEnvRain) > .15)) {
    envT = 0; lastEnvSun = e; lastEnvRain = rain;
    SKY.mat.uniforms.uFogAmt.value = .6; SKY.mat.uniforms.uEnvK.value = .45;
    const rt = pmrem.fromScene(skyScene, 0, 1, 10000);
    SKY.mat.uniforms.uFogAmt.value = 1; SKY.mat.uniforms.uEnvK.value = 1;
    if (env) env.dispose(); env = rt; scene.environment = rt.texture;
  }
  U.uWind.value = .7 + rain * 1.2 + Math.sin(P.t * 40) * .2;
}
let weatherCheck = 0, thunderT = 0;
function updWeather(dt) {
  weatherCheck += dt;
  if (weatherCheck > DAY / 24) {
    weatherCheck = 0;
    if (P.rainT <= 0 && rnd() < .09) { P.rainT = (1 + rnd() * 3) * DAY / 24; if (rnd() < .5) toast('Le ciel se couvre…', 2.5) }
  }
  if (P.rainT > 0) P.rainT -= dt;
  const target = P.rainT > 0 ? 1 : 0;
  P.rain += (target - P.rain) * Math.min(1, dt * .05);
  U.uWet.value += ((P.rain > .3 ? 1 : 0) - U.uWet.value) * Math.min(1, dt * .03);
  // orages
  if (P.rain > .8) { thunderT -= dt; if (thunderT <= 0) { thunderT = 8 + rnd() * 20; FX.u.fade.value = 2.5; after(.1, () => FX.u.fade.value = 1); after(.25, () => { FX.u.fade.value = 1.8; after(.08, () => FX.u.fade.value = 1) }); after(1 + rnd() * 2, () => sfx('thunder')) } }
  // particules
  const b = curBiome, snow = b === 'neige' || (b === 'taiga' && tempEnv() < 0);
  RAIN.m.visible = P.rain > .05;
  if (RAIN.m.visible) {
    const p = RAIN.p, cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, fall = snow ? 2.2 : 26, len = snow ? .05 : .7;
    RAIN.m.material.color.setHex(snow ? 0xffffff : 0xaab4c0); RAIN.m.material.opacity = (snow ? .8 : .32) * P.rain;
    for (let i = 0; i < RAIN.N; i++) {
      const s = RAIN.seeds[i]; s[1] -= fall * s[3] * dt; if (s[1] < -6) s[1] += 30;
      const wx = snow ? Math.sin(P.t * 900 + i) * .5 : 0;
      const x = cx + ((s[0] - cx * .0 + 2000) % 40) - 20, z = cz + ((s[2] + 2000) % 40) - 20, y = cy + s[1] - 10;
      p[i * 6] = x + wx; p[i * 6 + 1] = y; p[i * 6 + 2] = z; p[i * 6 + 3] = x + wx + (snow ? .05 : .08); p[i * 6 + 4] = y - len; p[i * 6 + 5] = z;
    }
    RAIN.m.geometry.attributes.position.needsUpdate = true;
  }
  if (AU.ctx) { AU.rain.g.gain.value = P.rain * (snow ? .02 : .18) }
}

/* ---------- température ---------- */
let curBiome = 'prairie', felt = 18;
function tempEnv() {
  const c = climate(pl.pos.x, pl.pos.z, pl.pos.y);
  let t = 17 + c.T * 13 - Math.max(0, pl.pos.y - 25) * .14;
  const h = hour(); t += Math.sin((h - 9) / 24 * 6.283) * 5;
  if (isNight()) t -= 5;
  if (curBiome === 'neige') t -= 8; if (pl.swim) t -= 6;
  return t - P.rain * 4;
}
function nearHeat() {
  let w = 0;
  for (const e of BS.emit) { const d = Math.hypot(e.x - pl.pos.x, e.z - pl.pos.z); if (d < 5 && Math.abs(e.y - pl.pos.y) < 4) w = Math.max(w, e.heat * 26 * (1 - d / 5) + (e.heat ? 6 : 0)) }
  if (P.flambeau && P.tools.flambeau) w += 3;
  return w;
}
function underRoof() {
  for (const p of BS.list) if (BUILD[p.t].t === 'toit' && Math.abs(p.x - pl.pos.x) < 1.6 && Math.abs(p.z - pl.pos.z) < 1.6 && p.y > pl.pos.y) return true;
  return false;
}

/* ---------- entrées ---------- */
const keys = {}, joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 }, look = { id: null, lx: 0, ly: 0, moved: 0 };
let runHeld = false, actHeld = false;
const kb = $('joy'), knob = $('knob');
cv.addEventListener('pointerdown', e => {
  audioInit();
  if (state === 'title' || state === 'intro') { if (state === 'intro') skipIntro(); return }
  if (state !== 'play') return;
  if (e.pointerType !== 'mouse' && e.clientX < innerWidth * .45 && joy.id === null) {
    joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0;
    kb.style.left = e.clientX + 'px'; kb.style.top = e.clientY + 'px'; kb.style.display = 'block'; knob.style.transform = '';
  } else if (look.id === null) { look.id = e.pointerId; look.lx = e.clientX; look.ly = e.clientY; look.moved = 0 }
});
addEventListener('pointermove', e => {
  if (e.pointerId === joy.id) { let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const l = Math.hypot(dx, dy), m = 52; if (l > m) { dx *= m / l; dy *= m / l } joy.x = dx / m; joy.y = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)` }
  if (e.pointerId === look.id) {
    const dx = e.clientX - look.lx, dy = e.clientY - look.ly; look.lx = e.clientX; look.ly = e.clientY; look.moved += Math.abs(dx) + Math.abs(dy);
    const k = e.pointerType === 'mouse' ? .0045 : .0065;
    cam.yaw -= dx * k; cam.pitch = clamp(cam.pitch + dy * k * .8, -.35, 1.25);
  }
});
const endP = e => {
  if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; kb.style.display = 'none' }
  if (e.pointerId === look.id) { look.id = null; if (e.pointerType === 'mouse' && look.moved < 6 && state === 'play' && e.type === 'pointerup') { if (building) placePiece(); else doAction() } }
};
addEventListener('pointerup', endP); addEventListener('pointercancel', endP);
cv.addEventListener('wheel', e => { cam.tdist = clamp(cam.tdist + e.deltaY * .004, 2.2, 12) }, { passive: true });
// pincer pour zoomer
const pinch = { d: 0 };
cv.addEventListener('touchmove', e => { if (e.touches.length === 2 && joy.id === null) { const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (pinch.d) cam.tdist = clamp(cam.tdist - (d - pinch.d) * .02, 2.2, 12); pinch.d = d } }, { passive: true });
cv.addEventListener('touchend', () => pinch.d = 0);
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); keys[k] = true; audioInit();
  if (state === 'intro') { skipIntro(); return }
  if (k === 'tab' || k === 'i') { e.preventDefault(); if (state === 'panel') closePanel(); else if (state === 'play') openPanel('sac') }
  if (state === 'panel' && k === 'escape') closePanel();
  if (state === 'map' && (k === 'escape' || k === 'm')) closeMap();
  else if (state !== 'play') return;
  if (k === 'e') doUse();
  if (k === 'f') eatBest();
  if (k === ' ') { e.preventDefault(); jump() }
  if (k === 'b') openPanel('bat');
  if (k === 'c' && !building) openPanel('fab');
  if (k === 'm') openMap();
  if (k === 'r' && building) rotPiece();
  if (k === 'escape' && building) exitBuild();
  if (k === 'enter' && building) placePiece();
  if (k === 'x' && building) demolish();
  if (k === 'pageup' && building) setLevel(1); if (k === 'pagedown' && building) setLevel(-1);
  if (k === 'l') toggleTorch();
  if (k === 'h') toggleCinema();
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false });
const tapBtn = (id, fn, holdFn) => {
  const b = $(id);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audioInit(); fn(); if (holdFn) holdFn(true); b.classList.add('on') });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => { if (holdFn) holdFn(false); b.classList.remove('on') });
};
tapBtn('bAct', () => { if (building) placePiece(); else doAction() }, v => actHeld = v);
tapBtn('bUse', () => doUse());
tapBtn('bJump', () => jump());
tapBtn('bRun', () => { }, v => runHeld = v);
tapBtn('bEat', () => eatBest());
$('bBag').onclick = () => openPanel('sac'); $('bBuild').onclick = () => openPanel('bat'); $('bMap').onclick = () => openMap(); $('bCine').onclick = () => toggleCinema();
$('bbRot').onclick = () => rotPiece(); $('bbUp').onclick = () => setLevel(1); $('bbDown').onclick = () => setLevel(-1);
$('bbDel').onclick = () => demolish(); $('bbOk').onclick = () => placePiece(); $('bbX').onclick = () => exitBuild();

function jump() { if (pl.ground && !pl.swim && P.stam > 8) { pl.vy = 6.2; pl.ground = false; P.stam -= 6 } else if (pl.swim) pl.vy = 2 }
let cinema = false;
function toggleCinema() { cinema = !cinema; document.body.classList.toggle('cinema', cinema); toast(cinema ? 'Mode cinéma<em>Interface masquée. Touche 🎬 ou H pour revenir.</em>' : '', cinema ? 2.5 : .1) }
function toggleTorch() { if (!P.tools.flambeau) { toast('Fabrique d\'abord un flambeau', 2); return } P.flambeau = !P.flambeau }

/* ---------- ciblage ---------- */
let TG = null, USE = null, warnT = {};
function facingDir() { return new THREE.Vector3(Math.sin(cam.yaw), 0, Math.cos(cam.yaw)) }
function findTargets() {
  const f = facingDir(), px = pl.pos.x, pz = pl.pos.z;
  let best = null, bs = 1e9;
  for (const nd of nodesNear(px, pz, 4.2)) {
    if (WORLD.isDead(nd)) continue;
    const d = NODES[nd.t]; if (nd.t === 'ruche' && Math.abs(nd.y - pl.pos.y) > 4.5) continue;
    const dx = nd.x - px, dz = nd.z - pz, dist = Math.hypot(dx, dz);
    const reach = (d.r || 0) * nd.s + (d.kind === 'tree' || d.kind === 'rock' ? 1.6 : 1.9);
    if (dist > reach) continue;
    const dot = dist > .01 ? (dx * f.x + dz * f.z) / dist : 1;
    if (dot < -.2) continue;
    const s = dist - (d.r || 0) * nd.s + (1 - dot) * 1.6 + (d.kind === 'pick' || d.kind === 'deposit' ? -.3 : 0);
    if (s < bs) { bs = s; best = { k: 'node', nd } }
  }
  const W = WEAPONS[P.weapon] || WEAPONS.poings;
  for (const A of ANIM) {
    if (A.dead) continue;
    const dx = A.x - px, dz = A.z - pz, dist = Math.hypot(dx, dz);
    const reach = W.ammo ? W.r : W.r + A.m.s * .8;
    if (dist > reach) continue;
    const dot = (dx * f.x + dz * f.z) / Math.max(.01, dist);
    if (dot < (W.ammo ? .8 : .1)) continue;
    const s = dist * (W.ammo ? .15 : 1) + (1 - dot) * 2 - 1.2;
    if (s < bs) { bs = s; best = { k: 'animal', A } }
  }
  TG = best;
  // utilisation
  USE = null; let us = 3.2;
  for (const p of BS.list) {
    const d = BUILD[p.t]; if (d.t !== 'objet') continue;
    const dist = Math.hypot(p.x - px, p.z - pz); if (dist > us || Math.abs(p.y - pl.pos.y) > 2.2) continue;
    if (STATIONS[p.t] || ['lit', 'litPaille', 'potager', 'ruche', 'coffre', 'cheminee'].includes(p.t)) { us = dist; USE = { k: 'build', p } }
  }
  if (!USE) {
    const wx = px + f.x * 1.8, wz = pz + f.z * 1.8;
    if (pl.swim || groundAt(wx, wz) < -.25 || groundAt(px, pz) < .1) USE = { k: 'water' };
  }
}

/* ---------- actions ---------- */
let fish = null;
function doAction() {
  if (state !== 'play' || pl.cd > 0) return;
  if (fish) { if (fish.bite > 0) { const n = rnd() < .3 ? 2 : 1; gain('poisson', n); sfx('splash'); toast('Belle prise !', 1.5) } else { toast('Trop tôt… le poisson s\'est enfui', 1.5) } endFish(); return }
  const W = WEAPONS[P.weapon] || WEAPONS.poings;
  if (!TG) { setHeld(H, P.weapon); swing(W.cd); sfx('swing'); return }
  if (TG.k === 'node') return hitNode(TG.nd);
  if (TG.k === 'animal') {
    const A = TG.A; faceTo(A.x, A.z); setHeld(H, P.weapon);
    if (W.ammo) {
      const ammo = inv('flecheFer') ? 'flecheFer' : inv('fleche') ? 'fleche' : null;
      if (!ammo) { toast('Plus de flèches', 1.5); return }
      P.inv[ammo]--; swing(W.cd); sfx('swing');
      const dmg = W.d * (ammo === 'flecheFer' ? 1.4 : 1);
      shootArrow(A, dmg); return;
    }
    swing(W.cd); sfx('swing');
    after(.2, () => { if (A.dead) return; damageAnimal(A, W.d * (.9 + rnd() * .2)) });
  }
}
function damageAnimal(A, dmg) {
  A.hp -= dmg; A.flash = 1; sfx('hit'); burst(A.x, A.y + A.m.s * .6, A.z, 0x8a1010, 14, 3, .07);
  if (A.d.beh === 'angry') A.angry = 20; if (A.d.beh === 'flee') { A.st = 'flee'; A.t = 6 }
  if (A.hp <= 0) killAnimal(A);
}
function shootArrow(A, dmg) {
  const from = pl.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), to = new THREE.Vector3(A.x, A.y + A.m.s * .6, A.z);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .7, 4), new THREE.MeshStandardMaterial({ color: 0x8a6a40 }));
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  scene.add(m); const L = from.distanceTo(to), T = L / 45; let t = 0;
  ARROWS.push({ m, from, to, T, t, A, dmg });
}
const ARROWS = [];
function updArrows(dt) { for (let k = ARROWS.length - 1; k >= 0; k--) { const a = ARROWS[k]; a.t += dt; const u = Math.min(1, a.t / a.T); a.m.position.lerpVectors(a.from, a.to, u); a.m.position.y += Math.sin(u * Math.PI) * a.from.distanceTo(a.to) * .03; if (u >= 1) { scene.remove(a.m); ARROWS.splice(k, 1); if (!a.A.dead) damageAnimal(a.A, a.dmg) } } }
function swing(cdv) { H.swing = 1; pl.cd = cdv || .55 }
function faceTo(x, z) { pl.facing = Math.atan2(x - pl.pos.x, z - pl.pos.z) }
function hitNode(nd) {
  const d = NODES[nd.t]; faceTo(nd.x, nd.z);
  if (d.kind === 'tree' || d.kind === 'rock') {
    const [tid, tier] = bestTool(d.tool);
    setHeld(H, tid || (P.weapon !== 'poings' ? P.weapon : null));
    swing(tier >= 3 ? .45 : .55);
    after(.22, () => {
      if (WORLD.isDead(nd)) return;
      const isTree = d.kind === 'tree';
      sfx(isTree ? 'chop' : 'mine'); cam.shake = Math.max(cam.shake, .08);
      burst(nd.x - Math.sin(pl.facing) * (d.r * nd.s), nd.y + (isTree ? 1.1 : .7 * nd.s), nd.z - Math.cos(pl.facing) * (d.r * nd.s), isTree ? 0xc8a070 : 0x9a968c, 12, 3.5, .06);
      if (tier >= d.min) {
        nd.hp -= tier * 1.15 + .2;
        if (nd.hp <= 0) destroyNode(nd);
      } else {
        for (const [id, p] of d.hand || []) if (rnd() < p) gain(id, 1);
        const need = d.min > 1 ? `Il faut une ${d.tool} en ${['', 'silex', 'bronze', 'fer', 'acier'][d.min]}` : `Une ${d.tool} permettrait d'en tirer bien plus`;
        if (!warnT[nd.t] || warnT[nd.t] < performance.now()) { toast(need, 2.2); warnT[nd.t] = performance.now() + 15000 }
      }
    });
    return;
  }
  // cueillette
  swing(.35); setHeld(H, null);
  after(.15, () => {
    if (WORLD.isDead(nd)) return;
    sfx('pick');
    if (d.kind === 'bush') {
      if (nd.fruit) { const [id, a, b] = d.fruit; gain(id, Math.round(ri(a, b) * sacBonus())); showFruit(nd, false); P.fruitT[nd.id] = P.t + d.regrow * (.8 + rnd() * .4) }
      else { if (rnd() < .5) rollDrops(d.drops.slice(0, 1)); else toast('Plus de fruits : ils repousseront', 1.5) }
      return;
    }
    if (nd.t === 'pommier') return;
    let mult = sacBonus();
    if (d.sickle && bestTool('faucille')[1]) mult *= 2;
    if (d.shovel) mult *= bestTool('pelle')[1] ? 2 : 1;
    if (d.sting && !(P.flambeau && P.tools.flambeau)) { hurt(6); sfx('sting'); toast('Les abeilles piquent !<em>Un flambeau allumé les enfumerait.</em>', 2.4) }
    rollDrops(d.drops, mult);
    destroyNode(nd, true);
  });
}
function destroyNode(nd, quiet) {
  const d = NODES[nd.t];
  showNode(nd, false); P.dead[nd.id] = P.t + d.regrow * (.8 + rnd() * .4);
  if (d.kind === 'tree') { fellTree(nd); after(1.7, () => { rollDrops(d.drops, sacBonus()); if (d.fruit && nd.fruit) gain(d.fruit[0], ri(d.fruit[1], d.fruit[2])) }) }
  else if (d.kind === 'rock') { rollDrops(d.drops, sacBonus()); burst(nd.x, nd.y + .6 * nd.s, nd.z, 0x8a867c, 40, 5, .12); sfx('thud') }
}
function doUse() {
  if (state !== 'play') return;
  if (fish) { endFish(); return }
  // fruits d'un pommier à portée
  if (TG && TG.k === 'node' && TG.nd.t === 'pommier' && TG.nd.fruit) { const d = NODES.pommier; gain('pomme', Math.round(ri(d.fruit[1], d.fruit[2]) * sacBonus())); showFruit(TG.nd, false); P.fruitT[TG.nd.id] = P.t + 1.5; sfx('pick'); return }
  if (!USE) return;
  if (USE.k === 'water') {
    if (bestTool('canne')[1] && !pl.swim) { startFish(); return }
    P.water = Math.min(100, P.water + 25); sfx('drink'); feed('💧 Tu bois l\'eau fraîche'); return;
  }
  const p = USE.p;
  if (p.t === 'lit' || p.t === 'litPaille') {
    P.spawn = { x: p.x, z: p.z, y: p.y };
    const h = hour();
    if (h > 19 || h < 5.5) sleep(p.t === 'lit' ? 50 : 25);
    else toast('Point de réveil enregistré<em>Reviens dormir le soir pour passer la nuit.</em>', 2.6);
    return;
  }
  if (p.t === 'potager') {
    const g = P.t - (p.plant || 0);
    if (g >= .5) { gain('carotte', ri(2, 3)); gain('patate', ri(2, 3)); gain('baies', ri(1, 3)); if (rnd() < .5) gain('lin', 2); p.plant = P.t; sfx('pick') }
    else toast(`Ça pousse… encore ${Math.ceil((.5 - g) * 24)} h`, 2);
    return;
  }
  if (p.t === 'ruche') { const g = P.t - (p.plant || 0); if (g >= .5) { gain('miel', ri(1, 2)); gain('graisse', 0); p.plant = P.t; sfx('pick') } else toast(`Les abeilles travaillent… ${Math.ceil((.5 - g) * 24)} h`, 2); return }
  if (p.t === 'coffre') { toast('Un beau coffre<em>Ton sac n\'a pas de limite : il décore ta maison.</em>', 2.4); return }
  const st = p.t === 'cheminee' ? 'feu' : p.t;
  if (STATIONS[st]) { stationFilter = st; openPanel('fab') }
}
function startFish() {
  const f = facingDir(); const x = pl.pos.x + f.x * 6, z = pl.pos.z + f.z * 6;
  if (groundAt(x, z) > -.2) { toast('Vise un endroit plus profond', 1.6); return }
  setHeld(H, 'canne');
  const b = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe03a2a })); b.position.set(x, -.02, z); scene.add(b);
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xdddddd }));
  line.frustumCulled = false; scene.add(line);
  fish = { b, line, wait: 2.5 + rnd() * 5, bite: 0, x, z }; sfx('splash');
  $('fishbar').style.display = 'block'; $('fishbar').textContent = 'Patience… attends que ça morde';
}
function endFish() { if (!fish) return; scene.remove(fish.b); scene.remove(fish.line); fish = null; $('fishbar').style.display = 'none'; setHeld(H, null) }
function updFish(dt) {
  if (!fish) return;
  const tip = new THREE.Vector3(); H.R.grip.getWorldPosition(tip); tip.y += .9;
  fish.line.geometry.setFromPoints([tip, fish.b.position]);
  if (pl.speed > .5) { endFish(); return }
  if (fish.bite > 0) { fish.bite -= dt; fish.b.position.y = -.12 + Math.sin(performance.now() / 40) * .05; if (fish.bite <= 0) { toast('Il s\'est décroché…', 1.4); fish.wait = 2 + rnd() * 4; $('fishbar').textContent = 'Patience…' } }
  else { fish.wait -= dt; fish.b.position.y = -.02 + Math.sin(performance.now() / 500) * .015; if (fish.wait <= 0) { fish.bite = 1.3; sfx('bite'); $('fishbar').textContent = 'Ça mord ! Appuie sur Action !' } }
}
function sleep(heal) {
  state = 'sleep'; let t = 0;
  const id = setInterval(() => { t += .05; FX.u.fade.value = Math.max(0, 1 - t * 1.5); if (t >= .8) { clearInterval(id);
    const h = hour(); P.t = Math.floor(P.t) + (h > 19 ? 1 : 0) + 6.5 / 24; P.hp = Math.min(maxHp(), P.hp + heal); P.food = Math.max(5, P.food - 18); P.water = Math.max(5, P.water - 22); P.rainT = 0; P.rain = 0;
    let k = 0; const id2 = setInterval(() => { k += .05; FX.u.fade.value = Math.min(1, k); if (k >= 1) { clearInterval(id2); state = 'play'; toast(`Jour ${day()}<em>Une nouvelle journée commence.</em>`, 2.5); sfx('level'); save() } }, 40) } }, 40);
}
function maxHp() { return 100 }
let hurtFlash = 0;
function hurt(dmg, A) {
  if (state !== 'play') return;
  const red = dmg * 100 / (100 + armor() * 3);
  P.hp -= red; hurtFlash = 1; cam.shake = Math.max(cam.shake, .25); sfx('hurt');
  if (A) { const dx = pl.pos.x - A.x, dz = pl.pos.z - A.z, d = Math.hypot(dx, dz) || 1; pl.vel.x += dx / d * 5; pl.vel.z += dz / d * 5 }
  if (P.hp <= 0) die();
}
function die() { P.hp = 0; state = 'dead'; $('dead').hidden = false; endFish(); exitBuild() }
$('bRevive').onclick = () => {
  $('dead').hidden = true; const s = P.spawn || P.home;
  pl.pos.set(s.x, groundAt(s.x, s.z) + .5, s.z); P.hp = 60; P.food = Math.max(P.food, 45); P.water = Math.max(P.water, 45);
  for (const A of ANIM) if (A.d.beh === 'hunt' && Math.hypot(A.x - pl.pos.x, A.z - pl.pos.z) < 60) A.dead = 8;
  state = 'play';
};
function eatBest() {
  if (state !== 'play') return;
  const needH = P.hp < 60;
  let best = null, bs = -1;
  for (const k in FOOD) { if (!inv(k)) continue; const f = FOOD[k]; if (k === 'potion' && !needH) continue; const s = (f.f || 0) * (P.food < 95 ? 1 : 0) + (f.w || 0) * (P.water < 95 ? .8 : 0) + (f.h || 0) * (needH ? 1.5 : .1) - (f.h < 0 ? 15 : 0); if (s > bs) { bs = s; best = k } }
  if (!best || bs <= 0) { toast('Rien d\'utile à manger', 1.4); return }
  eat(best);
}
function eat(k) {
  const f = FOOD[k]; if (!f || !inv(k)) return;
  P.inv[k]--; P.food = clamp(P.food + (f.f || 0), 0, 100); P.water = clamp(P.water + (f.w || 0), 0, 100); P.hp = clamp(P.hp + (f.h || 0), 1, maxHp());
  if (f.c) P.warmBuff = Math.max(P.warmBuff, f.c); P.ate[k] = 1;
  sfx(f.w && !f.f ? 'drink' : 'eat'); feed(`${ITEMS[k][1]} ${ITEMS[k][0]}`);
}

/* ---------- construction ---------- */
let building = null, bRot = 0, bLevel = 0, ghost = null, ghostP = null, ghostOk = false;
function enterBuild(id) {
  closePanel(); building = id; bRot = 0; document.body.classList.add('building');
  if (ghost) scene.remove(ghost);
  ghost = pieceMesh(id); ghost.traverse(o => { if (o.isMesh || o.isSprite) { o.castShadow = false; if (o.isMesh) o.material = BMAT.ghostOk } }); scene.add(ghost);
  const lvl = BUILD[id].t; $('bbLvl').textContent = bLevel ? 'Étage ' + bLevel : 'Sol';
  for (const b of ['bbUp', 'bbDown', 'bbLvl']) $(b).style.display = lvl === 'objet' || lvl === 'fond' ? 'none' : '';
  toast(`${BUILD[id].n}<em>Vise avec la caméra, puis Poser. ${IS_TOUCH ? '' : 'R : tourner · X : démonter · Échap : sortir'}</em>`, 2.6);
}
function exitBuild() { building = null; document.body.classList.remove('building'); if (ghost) scene.remove(ghost); ghost = null }
function rotPiece() { bRot = (bRot + 1) & 3 }
function setLevel(d) { bLevel = clamp(bLevel + d, 0, 6); $('bbLvl').textContent = bLevel ? 'Étage ' + bLevel : 'Sol' }
function updGhost() {
  if (!building || !ghost) return;
  const p = placementFor(building, pl.pos.x, pl.pos.z, cam.yaw, bLevel, bRot, pl.pos.y);
  ghostP = p; const o = pieceTransform(p); ghost.position.copy(o.position); ghost.rotation.copy(o.rotation);
  const def = BUILD[building];
  ghostOk = canPay(def.c) && !BS.list.some(q => samePlace(q, p)) && !(def.t === 'objet' && groundAt(p.x, p.z) < -.6 && buildGround(p.x, p.z, p.y + .5) < -1e8);
  const mat = ghostOk ? BMAT.ghostOk : BMAT.ghostNo; ghost.traverse(o => { if (o.isMesh) o.material = mat });
}
function placePiece() {
  if (!building || !ghostP) return;
  const def = BUILD[building];
  if (!canPay(def.c)) { toast('Ressources insuffisantes', 1.5); return }
  if (!ghostOk) { toast('Emplacement occupé', 1.3); return }
  pay(def.c);
  const p = Object.assign({}, ghostP); if (building === 'potager' || building === 'ruche') p.plant = P.t;
  BS.list.push(p); addPieceMesh(p, scene); rebuildColliders();
  P.built[p.t] = (P.built[p.t] || 0) + 1; P.builtT[def.t] = (P.builtT[def.t] || 0) + 1;
  if (!P.home) P.home = { x: p.x, z: p.z };
  sfx('place'); burst(p.x, p.y + .2, p.z, 0xa89070, 20, 3, .08);
  if (!canPay(def.c)) { toast('Plus assez de ressources pour en poser une autre', 1.8); exitBuild() }
  save();
}
function demolish() {
  const f = facingDir(), ax = pl.pos.x + f.x * 2.6, az = pl.pos.z + f.z * 2.6;
  let best = null, bd = 2.8;
  for (const p of BS.list) { const o = pieceTransform(p); const d = Math.hypot(o.position.x - ax, o.position.z - az) + Math.abs(o.position.y - pl.pos.y) * .3; if (d < bd) { bd = d; best = p } }
  if (!best) { toast('Rien à démonter ici', 1.3); return }
  const def = BUILD[best.t];
  for (const k in def.c) gain(k, Math.ceil(def.c[k] / 2), true);
  feed(`♻️ ${def.n} démonté (moitié rendue)`);
  const m = BS.meshes.get(best); if (m) scene.remove(m); BS.meshes.delete(best);
  BS.list.splice(BS.list.indexOf(best), 1); BS.emit = BS.emit.filter(e => e.p !== best); rebuildColliders(); sfx('place'); save();
}
function canPay(c) { for (const k in c) if (inv(k) < c[k]) return false; return true }
function pay(c) { for (const k in c) P.inv[k] -= c[k] }
function stationNear(st) {
  if (!st) return true;
  const alt = { feu: ['feu', 'cheminee'], four: ['four', 'fourneau'] }[st] || [st];
  for (const p of BS.list) if (alt.includes(p.t) && Math.hypot(p.x - pl.pos.x, p.z - pl.pos.z) < 7 && Math.abs(p.y - pl.pos.y) < 4) return true;
  return false;
}

/* ---------- fabrication ---------- */
function owns(r) { return (r.k === 'tool' && P.tools[r.out]) || ((r.k === 'weapon' || r.k === 'wear') && P.owned[r.out]) }
function outName(r) { return r.k === 'tool' ? TOOLNAME[r.out] : r.k === 'weapon' ? WEAPONS[r.out].n : r.k === 'wear' ? WEAR[r.out].n : ITEMS[r.out][0] }
function outIcon(r) { if (r.k === 'tool') return /hache/.test(r.out) ? '🪓' : /pioche/.test(r.out) ? '⛏️' : /couteau/.test(r.out) ? '🔪' : r.out === 'pelle' ? '🪏' : r.out === 'canne' ? '🎣' : r.out === 'flambeau' ? '🔥' : '🌙'; if (r.k === 'weapon') return /arc|arbalete/.test(r.out) ? '🏹' : /epee/.test(r.out) ? '🗡️' : r.out === 'gourdin' ? '🏏' : r.out === 'lanceSilex' ? '🔱' : '🪓'; if (r.k === 'wear') { const s = WEAR[r.out].s; return s === 'tete' ? (/casque|heaume/.test(r.out) ? '⛑️' : r.out === 'couronne' ? '👑' : '🎩') : s === 'torse' ? (WEAR[r.out].metal ? '🛡️' : '🧥') : s === 'jambes' ? '👖' : s === 'pieds' ? '🥾' : r.out === 'capeLaine' || r.out === 'capeRoyale' ? '🧣' : '🎒' } return ITEMS[r.out][1] }
function craft(r, n) {
  for (let i = 0; i < n; i++) {
    if (!canPay(r.c) || !stationNear(r.st) || owns(r)) break;
    pay(r.c);
    if (r.k === 'item') gain(r.out, r.q, true);
    else if (r.k === 'tool') { P.tools[r.out] = 1; if (r.out === 'flambeau') P.flambeau = true }
    else if (r.k === 'weapon') { P.owned[r.out] = 1; if (!WEAPONS[P.weapon] || WEAPONS[r.out].d > WEAPONS[P.weapon].d) P.weapon = r.out }
    else if (r.k === 'wear') { P.owned[r.out] = 1; const s = WEAR[r.out].s; if (!P.wear[s] || WEAR[r.out].a + WEAR[r.out].c >= WEAR[P.wear[s]].a + WEAR[P.wear[s]].c) { P.wear[s] = r.out; applyOutfit(H, P.wear) } }
  }
  sfx('craft'); feed(`🔨 ${outName(r)}${r.q > 1 ? ' ×' + r.q * n : ''}`); save();
}

/* ---------- panneau (sac, fabrication, bâtir, tenue, journal, options) ---------- */
let tab = 'sac', chip = 'Tout', stationFilter = null, selItem = null;
function openPanel(t) { if (state !== 'play' && state !== 'panel') return; if (building) exitBuild(); endFish(); tab = t; chip = 'Tout'; state = 'panel'; $('panel').hidden = false; renderPanel() }
// écran de création : au début d'une partie, puis depuis la Tenue
function editLook(after) {
  const prev = state; state = 'creator'; $('title').classList.add('off'); $('hud').classList.add('off'); creInit();
  const ok = openCreator(H, P.look, L => { if (L) P.look = L; state = prev === 'title' ? 'title' : 'play'; if (after) after(L); else { $('hud').classList.remove('off'); save() } });
  if (!ok) { state = prev === 'title' ? 'title' : 'play'; if (after) after(null); else $('hud').classList.remove('off') }
}
function closePanel() { $('panel').hidden = true; if (state === 'panel') state = 'play'; stationFilter = null; selItem = null }
$('pclose').onclick = closePanel;
document.querySelectorAll('.tab').forEach(b => b.onclick = () => { tab = b.dataset.t; chip = 'Tout'; stationFilter = null; selItem = null; renderPanel() });
const TITLES = { sac: 'Sac', fab: 'Fabriquer', bat: 'Bâtir', tenue: 'Tenue', jour: 'Journal', opt: 'Options' };
function costHTML(c) { return Object.entries(c).map(([k, v]) => `<span class="${inv(k) >= v ? 'ok' : 'no'}">${P.got[k] ? ITEMS[k][1] + ' ' + ITEMS[k][0] : '❔ ???'} ${inv(k)}/${v}</span>`).join('') }
function renderPanel() {
  $('pTitle').textContent = TITLES[tab];
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  let chips = [], h = '';
  if (tab === 'sac') {
    const cats = ['Tout', 'Nourriture', 'Végétal', 'Minéral', 'Animal', 'Matériau', 'Soin', 'Munition']; chips = cats;
    const ids = Object.keys(ITEMS).filter(k => inv(k) > 0 && (chip === 'Tout' || ITEMS[k][2] === chip));
    if (selItem && ITEMS[selItem]) {
      const it = ITEMS[selItem], f = FOOD[selItem];
      h += `<div class="info"><div class="ic">${it[1]}</div><div><h3>${it[0]} × ${inv(selItem)}</h3><p>${SOURCES[selItem] ? 'Où : ' + SOURCES[selItem] : 'Fabriqué'}</p>${f ? `<p>${f.f ? 'Faim +' + f.f + ' ' : ''}${f.w ? 'Soif +' + f.w + ' ' : ''}${f.h ? (f.h > 0 ? 'Vie +' : 'Vie ') + f.h + ' ' : ''}${f.c ? 'Chaleur durable' : ''}</p><button data-eat="${selItem}">${f.f ? 'Manger' : f.w && !f.h ? 'Boire' : 'Utiliser'}</button>` : ''}</div></div>`;
    }
    h += ids.length ? '<div class="grid">' + ids.map(k => `<button class="it ${k === selItem ? 'sel' : ''}" data-it="${k}"><b>${inv(k)}</b>${ITEMS[k][1]}<small>${ITEMS[k][0]}</small></button>`).join('') + '</div>' : '<p style="color:var(--dim)">Rien ici pour l\'instant. Explore et récolte !</p>';
    const tl = Object.keys(P.tools); if (tl.length) h += `<h4>Outils</h4><div class="grid">${tl.map(k => `<div class="it">${outIcon({ k: 'tool', out: k })}<small>${TOOLNAME[k]}</small></div>`).join('')}</div>`;
    if (P.tools.flambeau) h += `<div class="opt" style="margin-top:12px"><button data-torch="1" class="${P.flambeau ? 'on' : ''}">🔥 Flambeau ${P.flambeau ? 'allumé' : 'éteint'}</button></div>`;
  } else if (tab === 'fab') {
    const cats = ['Tout', 'Bases', 'Outils', 'Armes', 'Tenues', 'Cuisine', 'Soins', 'Fonderie']; chips = cats;
    if (stationFilter) h += `<p style="color:var(--gold);margin:0 0 8px">Recettes de l'atelier : ${STATIONS[stationFilter]}</p>`;
    let list = RECIPES.map((r, i) => [r, i]).filter(([r]) => (chip === 'Tout' || r.cat === chip) && (!stationFilter || r.st === stationFilter));
    // tri : faisable d'abord, puis débloquées
    const known = r => Object.keys(r.c).some(k => P.got[k]);
    list.sort((a, b) => ((canPay(b[0].c) && stationNear(b[0].st) && !owns(b[0])) - (canPay(a[0].c) && stationNear(a[0].st) && !owns(a[0]))) || (known(b[0]) - known(a[0])));
    const unl = RECIPES.filter(known).length;
    h += `<p style="color:var(--dim);font-size:12px;margin:0 0 8px">${unl} / ${RECIPES.length} recettes découvertes. Récolte de nouvelles ressources pour en débloquer.</p>`;
    h += list.map(([r, i]) => {
      const kn = known(r), own = owns(r), near = stationNear(r.st), ok = kn && canPay(r.c) && near && !own;
      const desc = r.k === 'weapon' ? `Dégâts ${WEAPONS[r.out].d}${WEAPONS[r.out].ammo ? ' · à distance (flèches)' : ''}` : r.k === 'wear' ? `${SLOTS[WEAR[r.out].s]} · Armure ${WEAR[r.out].a} · Chaleur ${WEAR[r.out].c}${WEAR[r.out].bonus ? ' · ' + WEAR[r.out].bonus : ''}` : r.k === 'tool' ? `Outil${TOOLS[r.out][1] > 1 ? ' de niveau ' + TOOLS[r.out][1] : ''}` : FOOD[r.out] ? 'Repas / soin' : `Matériau × ${r.q}`;
      return `<div class="rc ${kn ? '' : 'lock'}"><div class="ic">${kn ? outIcon(r) : '❔'}</div><div><h3>${kn ? outName(r) : '???'}${r.q > 1 && kn ? ' ×' + r.q : ''}</h3><p>${kn ? desc : 'Découvre ses ingrédients pour la débloquer'}</p><div class="cost">${costHTML(r.c)}</div>${r.st ? `<div class="st2 ${near ? '' : 'no'}">${near ? '✓' : '✗'} Près de : ${STATIONS[r.st]}</div>` : ''}</div>
        <div style="display:flex;flex-direction:column;gap:6px"><button data-cr="${i}" data-n="1" ${ok ? '' : 'disabled'}>${own ? 'Possédé' : 'Fabriquer'}</button>${r.k === 'item' && ok ? `<button data-cr="${i}" data-n="5">×5</button>` : ''}</div></div>`;
    }).join('');
  } else if (tab === 'bat') {
    const cats = ['Tout', 'Ateliers', 'Maison en bois', 'Maison en pierre', 'Mobilier']; chips = cats;
    h += `<p style="color:var(--dim);font-size:12px;margin:0 0 8px">Grille de 3 m. Pose une fondation, puis des murs sur ses côtés, un toit au-dessus. Les étages se règlent avec Étage + / −.</p>`;
    h += Object.entries(BUILD).filter(([, b]) => chip === 'Tout' || b.cat === chip).map(([id, b]) => {
      const ok = canPay(b.c); const kn = Object.keys(b.c).some(k => P.got[k]);
      return `<div class="rc ${kn ? '' : 'lock'}"><div class="ic">${{ objet: '🪑', fond: '🟫', sol: '▭', mur: '🧱', toit: '🏠', esc: '🪜' }[b.t]}</div><div><h3>${b.n}</h3><p>${b.d || b.cat}</p><div class="cost">${costHTML(b.c)}</div>${P.built[id] ? `<div class="st2">Posés : ${P.built[id]}</div>` : ''}</div><button data-bd="${id}" ${ok ? '' : 'disabled'}>Placer</button></div>`;
    }).join('');
  } else if (tab === 'tenue') {
    h += `<div class="slots">${Object.entries(SLOTS).map(([s, n]) => `<div class="slot"><small>${n}</small><div>${P.wear[s] ? WEAR[P.wear[s]].n : '—'}</div></div>`).join('')}<div class="slot"><small>Arme</small><div>${(WEAPONS[P.weapon] || WEAPONS.poings).n}</div></div><div class="slot"><small>Protection</small><div>Armure ${armor()} · Chaleur ${warmth()}</div></div></div>`;
    const wears = Object.keys(P.owned).filter(k => WEAR[k]), weps = Object.keys(P.owned).filter(k => WEAPONS[k]);
    if (H.real) h += '<div class="opt"><button data-look="1">✎ Modifier l\'apparence</button></div>';
    h += '<h4>Vêtements et armures</h4>' + (wears.length ? '<div class="grid">' + wears.map(k => `<button class="it ${P.wear[WEAR[k].s] === k ? 'sel' : ''}" data-wear="${k}">${outIcon({ k: 'wear', out: k })}<small>${WEAR[k].n}</small></button>`).join('') + '</div>' : '<p style="color:var(--dim)">Fabrique des tenues : chapeau de paille et sandales se font sans atelier.</p>');
    h += '<h4>Armes</h4><div class="grid"><button class="it ' + (P.weapon === 'poings' ? 'sel' : '') + '" data-wep="poings">✊<small>Poings</small></button>' + weps.map(k => `<button class="it ${P.weapon === k ? 'sel' : ''}" data-wep="${k}">${outIcon({ k: 'weapon', out: k })}<small>${WEAPONS[k].n}</small></button>`).join('') + '</div>';
  } else if (tab === 'jour') {
    const qi = QUESTS.findIndex(q => !q.ok(P));
    h += '<h4>Objectifs</h4>' + QUESTS.map((q, i) => `<div class="q ${q.ok(P) ? 'done' : i === qi ? 'cur' : ''}"><b>${q.t}</b>${i === qi ? `<br><span style="color:var(--dim)">${q.d}</span>` : ''}</div>`).join('');
    const all = Object.keys(ITEMS), seen = all.filter(k => P.got[k]).length;
    h += `<h4>Encyclopédie des ressources · ${seen} / ${all.length}</h4><div class="grid">` + all.map(k => `<div class="it ${P.got[k] ? '' : 'unk'}">${P.got[k] ? ITEMS[k][1] : '❔'}<small>${P.got[k] ? ITEMS[k][0] : (SOURCES[k] || '???')}</small></div>`).join('') + '</div>';
    h += `<h4>Carnet</h4><p style="color:var(--dim);font-size:13px">Jour ${day()} · ${Object.values(P.built).reduce((a, b) => a + b, 0)} pièces construites · ${Math.round(Math.hypot(pl.pos.x, pl.pos.z))} m du point de départ</p>`;
  } else if (tab === 'opt') {
    h += `<h4>Graphismes</h4><div class="opt">${Object.keys(QUAL).map(q => `<button data-q="${q}" class="${q === qName ? 'on' : ''}">${{ bas: 'Rapide', moyen: 'Équilibré', haut: 'Beau', ultra: 'Ultra' }[q]}</button>`).join('')}</div><p style="color:var(--dim);font-size:12px">Changer la qualité recharge le jeu (la partie est sauvegardée).</p>`;
    h += `<h4>Affichage</h4><div class="opt"><button data-cine="1">🎬 Mode cinéma</button></div>`;
    h += `<h4>Commandes</h4><p style="color:var(--dim);font-size:13px">${IS_TOUCH ? 'Glisse à gauche pour marcher, à droite pour tourner la caméra, pince pour zoomer.' : 'ZQSD/WASD marcher · souris : glisser pour regarder, clic pour frapper · E utiliser · Espace sauter · Maj courir · F manger · Tab sac · C fabriquer · B bâtir · M carte · L flambeau · H cinéma'}</p>`;
    h += `<h4>Partie</h4><div class="opt"><button data-save="1">Sauvegarder</button><button data-reset="1" style="color:var(--red)">Nouvelle partie</button></div>`;
  }
  const ch = $('chips'); ch.innerHTML = chips.map(c => `<button class="chip ${c === chip ? 'on' : ''}" data-chip="${c}">${c}</button>`).join(''); ch.style.display = chips.length ? 'flex' : 'none';
  $('pbody').innerHTML = h;
}
$('chips').addEventListener('click', e => { const b = e.target.closest('[data-chip]'); if (!b) return; chip = b.dataset.chip; renderPanel() });
$('pbody').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.it) { selItem = b.dataset.it === selItem ? null : b.dataset.it; renderPanel(); return }
  if (b.dataset.eat) { eat(b.dataset.eat); if (!inv(selItem)) selItem = null; renderPanel(); return }
  if (b.dataset.cr) { craft(RECIPES[+b.dataset.cr], +b.dataset.n); renderPanel(); return }
  if (b.dataset.bd) { enterBuild(b.dataset.bd); return }
  if (b.dataset.wear) { const k = b.dataset.wear, s = WEAR[k].s; P.wear[s] = P.wear[s] === k ? null : k; applyOutfit(H, P.wear); renderPanel(); return }
  if (b.dataset.wep) { P.weapon = b.dataset.wep; renderPanel(); return }
  if (b.dataset.torch) { P.flambeau = !P.flambeau; renderPanel(); return }
  if (b.dataset.q) { save(); localStorage.setItem('tl-q', b.dataset.q); location.reload(); return }
  if (b.dataset.cine) { closePanel(); toggleCinema(); return }
  if (b.dataset.save) { save(); toast('Partie sauvegardée', 1.4); return }
  if (b.dataset.look) { closePanel(); editLook(); return }
  if (b.dataset.reset) { if (confirm('Recommencer une nouvelle partie ? Tout sera perdu.')) { localStorage.removeItem(SAVE_KEY); location.reload() } return }
});

/* ---------- mini-carte et grande carte ---------- */
function mapColor(h, x, z) {
  if (h < -.4) { const d = clamp(-h / 12, 0, 1); return [lerp(60, 18, d), lerp(120, 50, d), lerp(150, 95, d)] }
  const c = climate(x, z, h), b = biomeOf(h, c.T, c.M, 0);
  switch (b) {
    case 'plage': return [214, 198, 150]; case 'neige': return [238, 242, 246]; case 'roc': return [128, 122, 112];
    case 'taiga': return [58, 84, 62]; case 'savane': return [176, 160, 92]; case 'foret': return [58, 96, 48];
    default: return [104, 142, 70];
  }
}
const MM = { off: document.createElement('canvas'), buf: null, N: 72, step: 4, cx: 1e9, cz: 1e9, row: 0, ncx: 0, ncz: 0, hs: null };
MM.off.width = MM.off.height = MM.N;
function updMinimapGen() {
  const N = MM.N;
  if (MM.buf === null) {
    if (Math.hypot(pl.pos.x - MM.cx, pl.pos.z - MM.cz) < 40) return;
    MM.buf = MM.off.getContext('2d').createImageData(N, N); MM.row = 0; MM.ncx = Math.round(pl.pos.x / 8) * 8; MM.ncz = Math.round(pl.pos.z / 8) * 8; MM.hs = new Float32Array(N * N);
  }
  for (let r = 0; r < 6 && MM.row < N; r++, MM.row++) {
    const j = MM.row;
    for (let i = 0; i < N; i++) {
      const x = MM.ncx + (i - N / 2) * MM.step, z = MM.ncz + (j - N / 2) * MM.step, h = height(x, z); MM.hs[j * N + i] = h;
      let [r0, g0, b0] = mapColor(h, x, z);
      const hp = j > 0 && i > 0 ? MM.hs[(j - 1) * N + i - 1] : h; const sh = h > -.4 ? clamp(1 + (h - hp) * .08, .6, 1.4) : 1;
      const o = (j * N + i) * 4; MM.buf.data[o] = r0 * sh; MM.buf.data[o + 1] = g0 * sh; MM.buf.data[o + 2] = b0 * sh; MM.buf.data[o + 3] = 255;
    }
  }
  if (MM.row >= N) { MM.off.getContext('2d').putImageData(MM.buf, 0, 0); MM.cx = MM.ncx; MM.cz = MM.ncz; MM.buf = null }
}
const mini = $('mini'), mctx = mini.getContext('2d');
function drawMinimap() {
  const S = mini.width, k = S / (MM.N * MM.step) * 1.6; // pixels par mètre
  mctx.save(); mctx.clearRect(0, 0, S, S); mctx.beginPath(); mctx.arc(S / 2, S / 2, S / 2, 0, 6.283); mctx.clip();
  mctx.fillStyle = '#123'; mctx.fillRect(0, 0, S, S);
  mctx.translate(S / 2, S / 2); mctx.rotate(cam.yaw + Math.PI);
  mctx.imageSmoothingEnabled = true;
  const w = MM.N * MM.step * k;
  mctx.save(); mctx.scale(-1, 1);
  mctx.drawImage(MM.off, -(MM.cx - pl.pos.x) * k - w / 2, (MM.cz - pl.pos.z) * k - w / 2, w, w);
  mctx.restore();
  const dot = (x, z, col, r) => { const dx = -(x - pl.pos.x) * k, dz = (z - pl.pos.z) * k; mctx.fillStyle = col; mctx.beginPath(); mctx.arc(-dx, -dz, r, 0, 6.283); mctx.fill() };
  for (const p of BS.list) if (BUILD[p.t].t === 'fond' || BUILD[p.t].t === 'objet') dot(p.x, p.z, '#f0b54a', 2.5);
  if (P.spawn) dot(P.spawn.x, P.spawn.z, '#fff', 4);
  for (const A of ANIM) if (!A.dead) dot(A.x, A.z, A.d.beh === 'hunt' || A.angry > 0 ? '#ff5040' : 'rgba(255,255,255,.7)', 2.4);
  mctx.restore();
  // joueur au centre + nord
  mctx.fillStyle = '#fff'; mctx.beginPath(); mctx.moveTo(S / 2, S / 2 - 9); mctx.lineTo(S / 2 + 6, S / 2 + 6); mctx.lineTo(S / 2, S / 2 + 2); mctx.lineTo(S / 2 - 6, S / 2 + 6); mctx.fill();
  const na = -(cam.yaw + Math.PI); const nx = S / 2 + Math.sin(na) * (S / 2 - 12), ny = S / 2 - Math.cos(na) * (S / 2 - 12);
  mctx.fillStyle = '#e9b65a'; mctx.font = 'bold 15px Inter,sans-serif'; mctx.textAlign = 'center'; mctx.textBaseline = 'middle'; mctx.fillText('N', nx, ny);
}
const BM = { zoom: 30, gen: null };
function openMap() { if (state !== 'play') return; state = 'map'; $('mapv').hidden = false; genBigMap() }
function closeMap() { $('mapv').hidden = true; state = 'play'; BM.gen = null }
$('mapX').onclick = closeMap;
document.querySelectorAll('#mapv [data-z]').forEach(b => b.onclick = () => { BM.zoom = +b.dataset.z; document.querySelectorAll('#mapv [data-z]').forEach(x => x.classList.toggle('on', x === b)); genBigMap() });
function genBigMap() {
  const c = $('bigmap'), N = c.width; BM.gen = { ctx: c.getContext('2d'), img: c.getContext('2d').createImageData(N, N), row: 0, N, cx: pl.pos.x, cz: pl.pos.z, z: BM.zoom, hp: new Float32Array(N) };
  $('mapInfo').textContent = `Position : ${Math.round(pl.pos.x)} , ${Math.round(pl.pos.z)} · altitude ${Math.round(pl.pos.y)} m · carte de ${(N * BM.zoom / 1000).toFixed(1)} km — le monde continue bien au-delà.`;
}
function updBigMap() {
  const G = BM.gen; if (!G) return; const N = G.N;
  const t0 = performance.now();
  while (G.row < N && performance.now() - t0 < 12) {
    const j = G.row;
    for (let i = 0; i < N; i++) {
      const x = G.cx + (i - N / 2) * G.z, z = G.cz + (j - N / 2) * G.z, h = height(x, z);
      let [r, g, b] = mapColor(h, x, z); const sh = h > -.4 ? clamp(1 + (h - G.hp[i]) * (2 / Math.sqrt(G.z)) * .25, .6, 1.4) : 1; G.hp[i] = h;
      const o = (j * N + i) * 4; G.img.data[o] = r * sh; G.img.data[o + 1] = g * sh; G.img.data[o + 2] = b * sh; G.img.data[o + 3] = 255;
    }
    G.row++;
  }
  G.ctx.putImageData(G.img, 0, 0);
  const px = (x, z) => [(x - G.cx) / G.z + N / 2, (z - G.cz) / G.z + N / 2];
  G.ctx.fillStyle = '#f0b54a'; for (const p of BS.list) { const [a, b] = px(p.x, p.z); G.ctx.fillRect(a - 1, b - 1, 3, 3) }
  if (P.spawn) { const [a, b] = px(P.spawn.x, P.spawn.z); G.ctx.fillStyle = '#fff'; G.ctx.fillRect(a - 3, b - 3, 6, 6) }
  G.ctx.save(); G.ctx.translate(N / 2, N / 2); G.ctx.rotate(-cam.yaw); G.ctx.fillStyle = '#ff4030'; G.ctx.beginPath(); G.ctx.moveTo(0, 9); G.ctx.lineTo(6, -6); G.ctx.lineTo(0, -2); G.ctx.lineTo(-6, -6); G.ctx.fill(); G.ctx.restore();
  if (G.row >= N && !G.done) G.done = true;
}

/* ---------- sauvegarde ---------- */
function save() {
  if (state === 'load' || state === 'title' || state === 'intro') return;
  P.x = pl.pos.x; P.z = pl.pos.z; P.y = pl.pos.y; P.yaw = cam.yaw; P.builds = BS.list;
  // on oublie les ressources repoussées depuis longtemps
  for (const k in P.dead) if (P.dead[k] < P.t) delete P.dead[k];
  for (const k in P.fruitT) if (P.fruitT[k] < P.t) delete P.fruitT[k];
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(P)) } catch (e) { }
}
function load() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.v === 1) return s } catch (e) { } return null }
addEventListener('visibilitychange', () => { if (document.hidden) save() });
addEventListener('pagehide', save);

/* ---------- lumières des feux ---------- */
let lightT = 0;
function updLights(dt) {
  lightT -= dt;
  if (lightT <= 0) {
    lightT = .4;
    const near = BS.emit.map(e => [e, Math.hypot(e.x - pl.pos.x, e.z - pl.pos.z)]).filter(a => a[1] < 70).sort((a, b) => a[1] - b[1]).slice(0, 4);
    plights.forEach((l, i) => { const e = near[i]; l.userData.e = e ? e[0] : null; if (e) l.position.set(e[0].x, e[0].y + .6, e[0].z) });
  }
  const t = performance.now() / 1000, nightK = 1 - smooth(-.1, .2, sunDir.y) * .7;
  plights.forEach((l, i) => { const e = l.userData.e; l.intensity = e ? (2.2 + Math.sin(t * 11 + i) * .25 + Math.sin(t * 23 + i * 3) * .2) * e.pow * nightK : 0 });
  for (const e of BS.emit) { if (Math.abs(e.x - pl.pos.x) > 60 || Math.abs(e.z - pl.pos.z) > 60) continue; e.g.traverse(o => { if (o.isSprite && o.userData.flame) { const s = o.userData.flame * (.88 + Math.random() * .24); o.scale.set(s, s * (1.4 + Math.random() * .3), 1) } }) }
  const on = P.flambeau && P.tools.flambeau && !building;
  if (on) { const p = new THREE.Vector3(); H.R.grip.getWorldPosition(p); torchL.position.set(p.x, p.y + .5, p.z); torchL.intensity = (2.4 + Math.sin(t * 13) * .3) * nightK }
  else torchL.intensity = 0;
}

/* ---------- boucle ---------- */
let last = performance.now(), saveT = 0, regrowT = 0, spawnT = 0, ambT = 0, hudT = 0;
function update(dt) {
  U.uTime.value += dt;
  for (let i = later.length - 1; i >= 0; i--) { later[i][0] -= dt; if (later[i][0] <= 0) { const f = later[i][1]; later.splice(i, 1); f() } }
  if (state === 'play' || state === 'panel' || state === 'map') P.t += dt / DAY;
  if (state === 'play') updPlayer(dt);
  if (state === 'creator') { creCamera(dt, camera, H, pl); H.root.position.copy(pl.pos); H.root.rotation.y = pl.facing; animHuman(H, dt, 0, {}) } else updCamera(dt);
  worldUpdate(pl.pos.x, pl.pos.z, state === 'play' ? 1 : 2);
  updateGrass(pl.pos.x, pl.pos.z);
  U.uPlayer.value.copy(pl.pos);
  water.position.set(Math.round(camera.position.x / 50) * 50, -.05, Math.round(camera.position.z / 50) * 50);
  SKY.mesh.position.copy(camera.position);
  updSky(dt); updWeather(dt); updLights(dt); updParts(dt); updFalling(dt); updArrows(dt); updFish(dt);
  if (state !== 'title') updAnimals(dt);
  updGhost();
  // repousse des ressources
  regrowT += dt; if (regrowT > 4) { regrowT = 0; for (const ch of WORLD.chunks.values()) if (ch.objs && ch.nodes) for (const nd of ch.nodes) { if (P.dead[nd.id] !== undefined && P.dead[nd.id] <= P.t) { delete P.dead[nd.id]; nd.hp = NODES[nd.t].hp || 1; showNode(nd, true) } if (!nd.fruit && !(P.fruitT[nd.id] > P.t) && NODES[nd.t].fruit) showFruit(nd, true) } }
  if (state === 'play') {
    spawnT += dt; if (spawnT > 2.5) { spawnT = 0; spawnAnimals() }
    saveT += dt; if (saveT > 20) { saveT = 0; save() }
  }
  // lucioles la nuit
  const night = isNight(); FLIES.m.visible = night && (curBiome === 'prairie' || curBiome === 'foret') && P.rain < .3;
  if (FLIES.m.visible) { const t = U.uTime.value; for (let i = 0; i < FLIES.N; i++) { const s = FLIES.s[i]; const x = pl.pos.x + ((s[0] + Math.sin(t * .3 + s[2]) * 2 - pl.pos.x * 0 + 1000) % 50) - 25, z = pl.pos.z + ((s[1] + Math.cos(t * .27 + s[2]) * 2 + 1000) % 50) - 25; FLIES.p[i * 3] = x; FLIES.p[i * 3 + 1] = groundAt(x, z) + s[3] + Math.sin(t * 1.3 + s[2]) * .3; FLIES.p[i * 3 + 2] = z } FLIES.m.geometry.attributes.position.needsUpdate = true; FLIES.m.material.size = .07 + Math.sin(U.uTime.value * 3) * .02 }
  // ambiance sonore
  if (AU.ctx && state !== 'load') {
    AU.wind.g.gain.value = .05 + smooth(20, 120, pl.pos.y) * .12 + P.rain * .05; AU.wind.f.frequency.value = 300 + Math.sin(U.uTime.value * .2) * 120;
    let fireNear = 0; for (const e of BS.emit) { const d = Math.hypot(e.x - pl.pos.x, e.z - pl.pos.z); if (d < 10) fireNear = Math.max(fireNear, 1 - d / 10) } AU.fireG.g.gain.value = fireNear * .05 * (.7 + Math.random() * .6);
    ambT -= dt; if (ambT <= 0) { ambT = 1.5 + rnd() * 5; if (P.rain < .4) { if (!night && (curBiome === 'foret' || curBiome === 'prairie' || curBiome === 'taiga')) sfx('bird'); else if (night) { if (rnd() < .2) sfx('owl'); else sfx('cricket') } } }
  }
}
function updPlayer(dt) {
  // survie
  const moving = pl.speed > .5, running = pl.run && moving;
  const hot = felt > 32 ? 1.6 : 1;
  P.food = Math.max(0, P.food - dt * (running ? .085 : .05));
  P.water = Math.max(0, P.water - dt * (running ? .11 : .07) * hot);
  if (running) P.stam = Math.max(0, P.stam - dt * 14); else P.stam = Math.min(100, P.stam + dt * (pl.swim ? 2 : 16));
  if (pl.swim) P.stam = Math.max(0, P.stam - dt * 3);
  if (pl.swim && P.stam <= 0) hurt(dt * 6);
  if (P.food <= 0) P.hp -= dt * .6; if (P.water <= 0) P.hp -= dt * .8;
  if (P.food > 55 && P.water > 55 && P.hp < maxHp()) P.hp = Math.min(maxHp(), P.hp + dt * .35);
  P.warmBuff = Math.max(0, P.warmBuff - dt);
  const env = tempEnv() + (underRoof() ? 6 : 0);
  felt = env + warmth() * .9; { const hb = nearHeat() + (P.warmBuff > 0 ? 12 : 0); if (hb > 0) felt = Math.max(felt, Math.min(26, felt + hb)) }
  if (felt < 3) { P.hp -= dt * (3 - felt) * .06; if (!warnT.cold || warnT.cold < performance.now()) { toast('Tu as froid…<em>Habille-toi chaudement, ou approche-toi d\'un feu.</em>', 2.8); warnT.cold = performance.now() + 40000 } }
  if (P.hp <= 0) { die(); return }
  pl.cd = Math.max(0, pl.cd - dt);
  if (actHeld && pl.cd <= 0 && !building) doAction();
  // déplacement
  let mx = joy.x, mz = joy.y;
  if (keys.q || keys.a || keys.arrowleft) mx = -1; if (keys.d || keys.arrowright) mx = 1;
  if (keys.z || keys.w || keys.arrowup) mz = -1; if (keys.s || keys.arrowdown) mz = 1;
  const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml }
  const f = facingDir(), r = new THREE.Vector3(-f.z, 0, f.x);
  const wish = new THREE.Vector3().addScaledVector(f, -mz).addScaledVector(r, -mx);
  const wl = wish.length();
  pl.run = (runHeld || keys.shift) && P.stam > 2 && wl > .3;
  let spd = (pl.swim ? 2.4 : pl.run ? 7.6 : 4.3) * Math.min(1, wl);
  if (fish) spd = 0;
  const target = wish.clone().normalize().multiplyScalar(wl > .05 ? spd : 0);
  const acc = pl.ground ? 10 : 3;
  pl.vel.x += (target.x - pl.vel.x) * Math.min(1, dt * acc); pl.vel.z += (target.z - pl.vel.z) * Math.min(1, dt * acc);
  pl.speed = Math.hypot(pl.vel.x, pl.vel.z);
  if (wl > .1 && H.swing <= 0) { const ta = Math.atan2(wish.x, wish.z); let da = ta - pl.facing; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283; pl.facing += da * Math.min(1, dt * 10) }
  const np = pl.pos.clone(); np.x += pl.vel.x * dt; np.z += pl.vel.z * dt;
  // collisions : troncs, rochers, cactus
  for (const nd of nodesNear(np.x, np.z, 3)) {
    const d = NODES[nd.t]; if (!d.r || WORLD.isDead(nd)) continue; const rr = d.r * nd.s * (d.kind === 'rock' ? .85 : 1) + .35;
    const dx = np.x - nd.x, dz = np.z - nd.z, dd = Math.hypot(dx, dz);
    if (dd < rr && dd > 1e-4 && np.y < nd.y + (d.kind === 'rock' ? 1.2 * nd.s : 50)) { np.x = nd.x + dx / dd * rr; np.z = nd.z + dz / dd * rr }
  }
  for (const A of ANIM) { if (A.dead) continue; const dx = np.x - A.x, dz = np.z - A.z, dd = Math.hypot(dx, dz), rr = A.m.s * .5 + .35; if (dd < rr && dd > 1e-4) { np.x = A.x + dx / dd * rr; np.z = A.z + dz / dd * rr } }
  pushOut(np, .35, pl.pos.y);
  // sol
  const gT = groundAt(np.x, np.z), gB = buildGround(np.x, np.z, pl.pos.y);
  // pentes trop raides : on glisse
  if (gT - pl.pos.y > .9 && gB < gT && pl.ground) { np.x = pl.pos.x; np.z = pl.pos.z }
  pl.pos.x = np.x; pl.pos.z = np.z;
  let g = Math.max(groundAt(pl.pos.x, pl.pos.z), gB);
  const wasSwim = pl.swim;
  pl.swim = g < -1.15 && gB < -1e8;
  if (pl.swim) { const wy = -1.15; pl.vy += (wy - pl.pos.y) * dt * 6 - pl.vy * dt * 2; pl.pos.y += pl.vy * dt; if (!wasSwim) sfx('splash'); pl.ground = false }
  else {
    pl.vy -= 20 * dt; pl.pos.y += pl.vy * dt;
    if (pl.pos.y <= g) { if (!pl.ground && pl.vy < -14) hurt((-pl.vy - 14) * 4); pl.pos.y = g; pl.vy = 0; pl.ground = true }
    else if (pl.pos.y - g > .3) pl.ground = false;
    if (pl.ground && pl.pos.y > g) pl.pos.y = Math.max(g, pl.pos.y - dt * 8);
  }
  // pas
  if (pl.ground && pl.speed > .6) { pl.stepT -= dt * pl.speed * .55; if (pl.stepT <= 0) { pl.stepT = 1; sfx('step', curBiome) } }
  // flambeau en main la nuit
  const wantHeld = fish ? 'canne' : (P.flambeau && P.tools.flambeau && H.swing <= 0 && pl.cd <= 0) ? 'flambeau' : H.toolId;
  if (wantHeld !== H.toolId && H.swing <= 0 && pl.cd <= 0) setHeld(H, wantHeld === 'flambeau' ? 'flambeau' : wantHeld);
  if (H.swing > 0) H.swing = Math.max(0, H.swing - dt * 2.4);
  H.root.position.copy(pl.pos); H.root.rotation.y = pl.facing;
  animHuman(H, dt, pl.speed, { air: !pl.ground && !pl.swim, swim: pl.swim, fish: !!fish });
  findTargets();
}
function updCamera(dt) {
  if (state === 'title') {
    const t = U.uTime.value * .04, c = TITLECAM;
    camera.position.set(c.x + Math.cos(t) * 38, c.y + 14 + Math.sin(t * .7) * 3, c.z + Math.sin(t) * 38);
    const gy = groundAt(camera.position.x, camera.position.z); if (camera.position.y < gy + 4) camera.position.y = gy + 4;
    camera.lookAt(c.x, c.y + 4, c.z); return;
  }
  if (state === 'intro') { updIntro(dt); return }
  cam.dist += (cam.tdist - cam.dist) * Math.min(1, dt * 6);
  const pivot = pl.pos.clone().add(new THREE.Vector3(0, pl.swim ? .9 : 1.62, 0));
  const pitch = building ? Math.max(cam.pitch, .55) : cam.pitch;
  const dist = building ? Math.max(cam.dist, 7) : cam.dist;
  const back = new THREE.Vector3(-Math.sin(cam.yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(cam.yaw) * Math.cos(pitch));
  const right = new THREE.Vector3(-Math.cos(cam.yaw), 0, Math.sin(cam.yaw));
  let d = dist;
  // le relief et les murs rapprochent la caméra
  for (let i = 1; i <= 6; i++) { const p = pivot.clone().addScaledVector(back, d * i / 6); if (p.y < groundAt(p.x, p.z) + .35) { d = Math.max(1.2, d * (i - 1) / 6); break } }
  const want = pivot.clone().addScaledVector(back, d).addScaledVector(right, -.45 * Math.min(1, d / 4));
  want.y = Math.max(want.y, groundAt(want.x, want.z) + .4, -.6);
  cam.pos.lerp(want, 1 - Math.exp(-dt * 14));
  camera.position.copy(cam.pos);
  if (cam.shake > 0) { cam.shake = Math.max(0, cam.shake - dt); const s = cam.shake * .15; camera.position.x += (rnd() - .5) * s; camera.position.y += (rnd() - .5) * s }
  camera.lookAt(pivot.clone().addScaledVector(right, -.45 * Math.min(1, d / 4)).add(new THREE.Vector3(0, .15, 0)));
  camera.fov += ((pl.run && pl.speed > 5 ? 62 : 55) - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix();
}

/* ---------- interface tête haute ---------- */
function updHUD(dt) {
  hudT -= dt; if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on') }
  hurtFlash = Math.max(0, hurtFlash - dt * 1.5);
  if (state === 'play') FX.letter += ((cinema ? 1 : 0) - FX.letter) * Math.min(1, dt * 2);
  FX.u.hurt.value = Math.max(hurtFlash, P.hp < 25 ? .4 + Math.sin(U.uTime.value * 4) * .2 : 0);
  FX.u.cold.value = clamp((6 - felt) / 12, 0, 1);
  if (hudT > 0) return; hudT = .12;
  $('sHp').style.width = clamp(P.hp, 0, 100) + '%'; $('sFood').style.width = P.food + '%'; $('sWater').style.width = P.water + '%'; $('sStam').style.width = P.stam + '%';
  $('tVal').textContent = Math.round(felt) + ' °C'; $('tVal').style.color = felt < 3 ? '#8cc8ff' : felt > 32 ? '#ff9a6a' : '';
  const c = climate(pl.pos.x, pl.pos.z, pl.pos.y); curBiome = pl.swim ? 'eau' : biomeOf(pl.pos.y, c.T, c.M, 0);
  $('clk').textContent = `Jour ${day()} · ${fmtH(hour())}${P.rain > .4 ? ' · 🌧️' : ''}`; $('bio').textContent = `${BIOME_NAME[curBiome]} · ${Math.round(pl.pos.y)} m`;
  const qi = QUESTS.findIndex(q => !q.ok(P));
  if (qi !== updHUD.qi) { if (updHUD.qi !== undefined && qi > updHUD.qi) { sfx('level'); toast('Objectif accompli !<em>' + QUESTS[updHUD.qi].t + '</em>', 2.6) } updHUD.qi = qi }
  if (qi >= 0) { $('qT').textContent = QUESTS[qi].t; $('qD').textContent = QUESTS[qi].d } else { $('qT').textContent = 'Tu es libre.'; $('qD').textContent = 'Explore, bâtis, survis.' }
  // cible
  const tg = $('target');
  if (TG && !building) {
    tg.style.display = 'block';
    if (TG.k === 'node') { const d = NODES[TG.nd.t]; $('tName').textContent = d.n + (d.kind === 'bush' && !TG.nd.fruit ? ' (cueilli)' : ''); $('tHp').style.width = (d.hp ? TG.nd.hp / d.hp * 100 : 100) + '%'; const [, tier] = d.tool ? bestTool(d.tool) : [0, 0]; $('tHint').textContent = d.tool ? (tier >= d.min ? 'Prêt à récolter' : `Demande : ${d.tool} ${['', 'en silex', 'en bronze', 'en fer', 'en acier'][d.min]}`) : (TG.nd.t === 'pommier' ? 'Utiliser pour cueillir' : 'À ramasser') }
    else { const A = TG.A; $('tName').textContent = A.d.n; $('tHp').style.width = Math.max(0, A.hp / A.d.hp * 100) + '%'; $('tHint').textContent = A.d.beh === 'hunt' ? 'Dangereux' : A.d.beh === 'angry' ? 'Charge si on l\'attaque' : 'Craintif' }
  } else tg.style.display = 'none';
  // boutons contextuels
  let al = 'Frapper', ai = '✊';
  if (fish) { al = fish.bite > 0 ? 'Ferrer !' : 'Attendre'; ai = '🎣' }
  else if (TG && TG.k === 'node') { const d = NODES[TG.nd.t]; if (d.kind === 'tree') { al = 'Couper'; ai = '🪓' } else if (d.kind === 'rock') { al = 'Miner'; ai = '⛏️' } else { al = 'Ramasser'; ai = '✋' } }
  else if (TG && TG.k === 'animal') { al = 'Attaquer'; ai = WEAPONS[P.weapon] && WEAPONS[P.weapon].ammo ? '🏹' : '⚔️' }
  $('actL').textContent = al; $('bAct').firstChild.textContent = ai;
  let ul = '', ui = '👐';
  if (TG && TG.k === 'node' && TG.nd.t === 'pommier' && TG.nd.fruit) { ul = 'Cueillir'; ui = '🍎' }
  else if (USE) { if (USE.k === 'water') { if (bestTool('canne')[1] && !pl.swim) { ul = 'Pêcher'; ui = '🎣' } else { ul = 'Boire'; ui = '💧' } } else { const t = USE.p.t; ul = t === 'lit' || t === 'litPaille' ? 'Dormir' : t === 'potager' || t === 'ruche' ? 'Récolter' : 'Ouvrir'; ui = t === 'lit' || t === 'litPaille' ? '🛏️' : t === 'potager' ? '🥕' : t === 'ruche' ? '🍯' : '🔨' } }
  $('useL').textContent = ul || 'Utiliser'; $('bUse').firstChild.textContent = ui; $('bUse').classList.toggle('hide', !ul);
  let food = 0; for (const k in FOOD) food += inv(k); $('eatN').textContent = food;
  $('cross').style.display = building ? 'block' : 'none';
}

/* ---------- titre et introduction ---------- */
let TITLECAM = { x: 0, y: 0, z: 0 };
let intro = null;
function startIntro() {
  state = 'intro'; FX.letter = 1; $('title').classList.add('off');
  const s = pl.pos, f = facingDir();
  intro = { t: 0, from: new THREE.Vector3(s.x - f.x * 140 + 60, s.y + 70, s.z - f.z * 140), mid: new THREE.Vector3(s.x - f.x * 30 + 12, s.y + 14, s.z - f.z * 30), look0: new THREE.Vector3(s.x + f.x * 200, s.y + 30, s.z + f.z * 200) };
  musicPad();
  after(1.6, () => { if (!intro) return; $('cineT').textContent = 'TERRE LIBRE'; $('cineS').textContent = 'Tu t\'éveilles seul, au bord du monde.'; $('cine').classList.add('on') });
  after(6.2, () => $('cine').classList.remove('on'));
}
function updIntro(dt) {
  intro.t += dt; const T = 9.5, u = Math.min(1, intro.t / T), e = u * u * (3 - 2 * u);
  const back = new THREE.Vector3(-Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), -Math.cos(cam.yaw) * Math.cos(cam.pitch));
  const endP = pl.pos.clone().add(new THREE.Vector3(0, 1.62, 0)).addScaledVector(back, cam.dist);
  const a = intro.from.clone().lerp(intro.mid, Math.min(1, e * 1.4)), p = a.lerp(endP, smooth(.5, 1, u));
  p.y = Math.max(p.y, groundAt(p.x, p.z) + 1);
  camera.position.copy(p); cam.pos.copy(p);
  const look = intro.look0.clone().lerp(pl.pos.clone().add(new THREE.Vector3(0, 1.7, 0)), smooth(.15, .85, u));
  camera.lookAt(look);
  H.root.position.copy(pl.pos); H.root.rotation.y = pl.facing; animHuman(H, dt, 0, {});
  FX.letter = 1 - smooth(.8, 1, u);
  if (u >= 1) endIntro();
}
function skipIntro() { if (intro) intro.t = Math.max(intro.t, 8.6) }
function endIntro() { intro = null; $('cine').classList.remove('on'); state = 'play'; FX.letter = 0; $('hud').classList.remove('off'); toast('Ramasse branches et cailloux pour commencer<em>' + (IS_TOUCH ? 'Glisse à gauche pour marcher, à droite pour regarder.' : 'ZQSD pour marcher, glisse la souris pour regarder, clic pour frapper.') + '</em>', 5); save() }
function showTitle(hasSave) {
  state = 'title';
  $('title').classList.remove('off'); $('tCont').hidden = !hasSave;
  document.querySelectorAll('#title [data-q]').forEach(b => { b.classList.toggle('on', b.dataset.q === qName); b.onclick = () => { localStorage.setItem('tl-q', b.dataset.q); location.reload() } });
}
$('tNew').onclick = () => {
  audioInit();
  if (load() && !confirm('Commencer une nouvelle partie ? La sauvegarde actuelle sera remplacée.')) return;
  P = newPlayer(); const s = findSpawn(); P.home = { x: s.x, z: s.z };
  placePlayer(s.x, s.z, 0); cam.yaw = pl.facing; resetWorldState();
  P.t = .4; P.look = P.look || (H.real && H.real.look) || null;
  editLook(L => { P.t = .29; startIntro() });
};
$('tCont').onclick = () => {
  audioInit(); $('title').classList.add('off'); state = 'play'; $('hud').classList.remove('off');
  toast(`Jour ${day()}<em>Bon retour, survivant.</em>`, 2.5);
};
function placePlayer(x, z, yaw) { pl.pos.set(x, groundAt(x, z), z); pl.facing = yaw; cam.yaw = yaw; cam.pos.set(x, pl.pos.y + 3, z - 5) }
function findSpawn() {
  for (let r = 0; r < 6000; r += 41) for (let a = 0; a < 6.28; a += .45) {
    const x = Math.cos(a) * r, z = Math.sin(a) * r, h = height(x, z); if (h < 5 || h > 28) continue;
    const c = climate(x, z, h), b = biomeOf(h, c.T, c.M, 0);
    if (b !== 'prairie' && b !== 'foret') continue;
    if (Math.abs(height(x + 4, z) - h) + Math.abs(height(x, z + 4) - h) > 1.4) continue;
    // de l'eau pas trop loin pour boire
    let water = false; for (let k = 0; k < 16 && !water; k++) { const aa = k / 16 * 6.28; for (const rr of [30, 60, 90]) if (height(x + Math.cos(aa) * rr, z + Math.sin(aa) * rr) < -.5) { water = true; break } }
    if (water) return { x, z };
  }
  return { x: 0, z: 0 };
}
// reconstruit maisons et ressources selon la sauvegarde
function resetWorldState() {
  for (const m of BS.meshes.values()) scene.remove(m); BS.meshes.clear(); BS.list = P.builds; BS.emit = [];
  for (const p of BS.list) addPieceMesh(p, scene); rebuildColliders();
  for (const ch of WORLD.chunks.values()) if (ch.nodes) { WORLD.onNodes(ch.nodes); for (const nd of ch.nodes) { nd.hp = NODES[nd.t].hp || 1; if (ch.objs) showNode(nd, !WORLD.isDead(nd)) } }
  applyOutfit(H, P.wear); setHeld(H, null);
  for (const A of ANIM) scene.remove(A.m.g); ANIM.length = 0;
  updHUD.qi = undefined; MM.cx = 1e9; GRASS.cx = 1e9;
}

/* ---------- démarrage ---------- */
async function boot() {
  const saved = load();
  // le corps réaliste se charge pendant que le monde se forme
  const avP = (typeof loadAvatarBase === 'function' ? Promise.race([loadAvatarBase(), new Promise((_, r) => setTimeout(() => r(new Error('délai')), 60000))]) : Promise.reject(new Error('absent'))).catch(e => { console.warn('avatar', e); return null });
  let sx, sz;
  if (saved) { P = Object.assign(newPlayer(), saved); sx = P.x; sz = P.z }
  else { const s = findSpawn(); sx = s.x; sz = s.z; P.home = { x: sx, z: sz } }
  placePlayer(sx, sz, saved ? saved.yaw || 0 : 0);
  // pré-génération du monde autour du joueur
  WORLD.lastCx = 1e9; worldUpdate(sx, sz, 0);
  const total = WORLD.queue.length * 1.6; let done = 0;
  while (true) {
    const before = performance.now(); let did = 0;
    while (performance.now() - before < 40) { const q0 = countWork(); if (!q0) break; worldUpdate(sx, sz, 1); did++; done++ }
    $('lfill').style.width = Math.min(100, done / total * 100) + '%';
    if (!countWork()) break;
    await new Promise(r => setTimeout(r, 0));
  }
  placePlayer(sx, sz, saved ? saved.yaw || 0 : 0);
  if (saved) { pl.pos.y = Math.max(groundAt(sx, sz), buildGround(sx, sz, (saved.y || 0) + .5)) }
  $('lmsg').textContent = 'Ton survivant prend forme…';
  if (await avP && avatarAttach(H, P.look || defaultLook('m'))) { if (!P.look) P.look = H.real.look; try { await H.real.ready } catch (e) { console.warn(e) } }
  resetWorldState();
  updateGrass(sx, sz, true);
  TITLECAM = { x: sx, y: pl.pos.y, z: sz };
  if (!saved) P.t = .76;
  // compile les shaders avant d'afficher
  $('lmsg').textContent = 'La lumière se lève…';
  await new Promise(r => setTimeout(r, 30));
  updSky(0); renderer.compile(scene, camera);
  for (let i = 0; i < 20; i++) updMinimapGen();
  $('loading').classList.add('off');
  showTitle(!!saved);
  if (!saved) P.t = .76; // coucher de soleil sur l'écran titre
}
function countWork() {
  let n = 0;
  for (const [x, z, d] of WORLD.queue) { const ch = WORLD.chunks.get(key(x, z)); const seg = d <= 1 ? 32 : d <= 3 ? 16 : 8; if (!ch || ch.seg !== seg && seg > ch.seg || (d <= WORLD.RO && !ch.objs)) n++ }
  return n;
}
function frame() {
  requestAnimationFrame(frame);
  const now = performance.now(); let dt = Math.min(.05, (now - last) / 1000); last = now;
  if (state === 'load') return;
  if (state === 'dead' || state === 'sleep') dt = Math.min(dt, .05);
  update(dt);
  if (state !== 'title') updHUD(dt);
  updMinimapGen(); if (state !== 'title' && !cinema) drawMinimap();
  if (state === 'map') updBigMap();
  camera.updateMatrixWorld(); cullChunks(camera);
  FX.render(scene, camera, dt);
}
boot().then(() => { last = performance.now(); frame() }).catch(e => { $('lmsg').textContent = 'Erreur : ' + e.message; console.error(e) });
