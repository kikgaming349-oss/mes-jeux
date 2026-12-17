// ===== Maison Infinie — moteur, outils, interface =====
'use strict';
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// ---------- Rendu ----------
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
maxAniso = renderer.capabilities.getMaxAnisotropy();
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, .1, 600);
camera.position.set(-17, 11, 21);
const controls = new THREE.OrbitControls(camera, canvas); 
controls.target.set(0, 1.2, 1);
controls.enableDamping = true; controls.dampingFactor = .09;
controls.maxPolarAngle = Math.PI * .495; controls.minDistance = 1.5; controls.maxDistance = 120;
controls.screenSpacePanning = false;

let fx = { ...FX_DEFAULT }; try { Object.assign(fx, JSON.parse(localStorage.getItem('maisonInfinie.fx') || '{}')); } catch (e) { }
const post = makePost(renderer, scene, camera);
let timeExp = 1;
function applyQuality() {
  post.on = fx.q !== 'rapide';
  renderer.setPixelRatio(fx.q === 'ultra' ? Math.min(2, Math.max(devicePixelRatio, 1.7)) : fx.q === 'haute' ? Math.min(devicePixelRatio, 1.5) : 1); // Ultra = suréchantillonnage + MSAA
  renderer.toneMapping = post.on ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  resize(); applyFx();
}
function applyFx() { if (state) rebuildGrass(); post.apply(fx, lampsOn() && ui.hour >= 19.6 || ui.hour < 6.5, timeExp); renderer.toneMappingExposure = fx.exposure * timeExp; try { localStorage.setItem('maisonInfinie.fx', JSON.stringify(fx)); } catch (e) { } }
function skyHDR(cb) { // ciel HDR embarqué (sky_hdr.js)
  const b = atob(window.SKY_HDR), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  const d = new THREE.RGBELoader().parse(u.buffer), t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type);
  t.encoding = THREE.LinearEncoding; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.flipY = true; t.needsUpdate = true; setTimeout(() => cb(t));
}
const pmrem = new THREE.PMREMGenerator(renderer);
let envDay = null, skyTex = null;
skyHDR(t => { t.mapping = THREE.EquirectangularReflectionMapping; envDay = pmrem.fromEquirectangular(t).texture; t.dispose(); applyTime(); thumbEnv(); });
texLoader.load('sky.jpg', t => { t.mapping = THREE.EquirectangularReflectionMapping; t.encoding = THREE.sRGBEncoding; skyTex = t; applyTime(); });
const nightSky = canvasTex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#02040b'); gr.addColorStop(.45, '#0b1730'); gr.addColorStop(.5, '#1d2a44'); gr.addColorStop(1, '#05070c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${r.f(.2, .9)})`; const s = r.f(.4, 1.4); g.fillRect(r.f(0, w), r.f(0, h * .46), s, s); } });
nightSky.mapping = THREE.EquirectangularReflectionMapping;

const hemi = new THREE.HemisphereLight('#dbe8ff', '#6b5a45', .35); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0db', 2.4); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); const SC = sun.shadow.camera; SC.left = SC.bottom = -26; SC.right = SC.top = 26; SC.near = 1; SC.far = 140;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = .025; sun.shadow.radius = 3;
scene.add(sun, sun.target);
const LPOOL = []; for (let i = 0; i < 10; i++) { const l = new THREE.PointLight('#ffcf8a', 0, 7, 2); l.position.set(0, -100, 0); scene.add(l); LPOOL.push(l); }

// sol / terrain
const groundGeo = boxUV(new THREE.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2));
const ground = new THREE.Mesh(groundGeo, getMat('t:lawn')); ground.receiveShadow = true; ground.userData.ent = { t: 'ground' }; scene.add(ground);
{ // horizon boisé : vrais arbres en dômes et sapins (instanciés, sans ombre portée pour garder les FPS)
  const r = rng(2026), V = (x, y, z) => new THREE.Vector3(x, y, z);
  function broadCards(R, H, per, ls, seed) {
    const rr = rng(seed), cs = [], ctr = V(0, H * .55, 0), lobes = [[V(0, H * .66, 0), R * .8]];
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + rr.f(-.3, .3); lobes.push([V(Math.cos(a) * R * .5, H * rr.f(.42, .6), Math.sin(a) * R * .5), R * rr.f(.5, .62)]); }
    lobes.forEach(([c, Rl], li) => {
      for (let k = 0; k < per; k++) {
        const d = V(rr.f(-1, 1), rr.f(-1, 1), rr.f(-1, 1)); if (d.lengthSq() > 1 || d.lengthSq() < .04) { k--; continue; } d.normalize(); if (d.y < -.5) { d.y = -.5; d.normalize(); }
        const q = c.clone().add(V(d.x * Rl, d.y * Rl * .85, d.z * Rl).multiplyScalar(rr.f(.9, 1.04)));
        if (lobes.some(([c2, R2], j) => j !== li && q.distanceTo(c2) < R2 * .86)) continue;
        const U = V(0, -1, 0).addScaledVector(d, d.y); if (U.lengthSq() < .02) U.set(rr.f(-1, 1), 0, rr.f(-1, 1)); U.normalize();
        const s = ls * rr.f(.85, 1.2), b = q.clone().addScaledVector(U, -s * .42), on = q.clone().sub(ctr).normalize().add(d).normalize();
        cs.push([b.x, b.y, b.z, U.x, U.y, U.z, d.x, d.y, d.z, s, on.x, on.y, on.z, rr.i(0, 3), leafGrad(q.y / (H * 1.02), rr.f(.86, 1.05))]);
      }
    });
    return cardsGeo(cs);
  }
  function coniferCards(R, H, seed) {
    const rr = rng(seed), cs = [];
    for (let y = H * .12; y < H; y += .55) { const t = y / H, rad = (1 - t) * R + .3, n = Math.max(4, Math.round(rad * 5)), a0 = rr.f(0, TAU);
      for (let k = 0; k < n; k++) { const a = a0 + k / n * TAU, dx = Math.cos(a), dz = Math.sin(a), U = V(dx, -.45, dz).normalize(), N = V(dx * .4, 1, dz * .4).normalize();
        cs.push([dx * rad * .35, y, dz * rad * .35, U.x, U.y, U.z, N.x, N.y, N.z, rad * 1.25 + .6, dx, .6, dz, rr.i(0, 3), leafGrad(.1 + .95 * t, rr.f(.85, 1.08))]); } }
    return cardsGeo(cs);
  }
  const models = [[broadCards(4.2, 10, 42, 2.7, 11), 'lc:#ffffff', 10], [broadCards(3.4, 11, 38, 2.4, 23), 'lc:#ffffff', 11], [coniferCards(3.2, 13, 37), 'lc:#ffffff|c', 13]];
  const PAL = [['#3f8a2a', '#4f9a2e', '#358026', '#5fae36', '#2f7a2a', '#6cb83a', '#3f8a2a', '#478f34', '#5fae36', '#4f9a2e', '#e8642a', '#f2941e'], ['#3f8a2a', '#4f9a2e', '#5fae36', '#2f7a2a', '#8cc63c', '#478f34'], ['#2e5e2c', '#244f38', '#5f9e2c', '#72b032', '#356a30']];
  const N = 1100, list = [[], [], []];
  for (let i = 0; i < N; i++) { const a = r() * TAU, d = 105 + Math.pow(r(), 1.6) * 230, k = r() < .3 ? 2 : r() < .55 ? 0 : 1; list[k].push([Math.cos(a) * d, Math.sin(a) * d, r.f(.8, 1.35), r() * TAU, r.p(PAL[k])]); }
  const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), core = blobGeo(1, 5, .12, 2);
  const coreMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, envMapIntensity: .15 });
  models.forEach(([geo, key, H], k) => {
    const L = list[k], inst = new THREE.InstancedMesh(geo, getMat(key), L.length), ci = k < 2 ? new THREE.InstancedMesh(core, coreMat, L.length) : null;
    L.forEach(([x, z, s, ry, col], i) => {
      M4.compose(V(x, -.2, z), q.setFromEuler(new THREE.Euler(0, ry, 0)), V(s, s * r.f(.9, 1.15), s)); inst.setMatrixAt(i, M4); inst.setColorAt(i, c.set(col));
      if (ci) { M4.compose(V(x, H * .55 * s, z), q, V(3.3 * s, 3.4 * s, 3.3 * s)); ci.setMatrixAt(i, M4); ci.setColorAt(i, c.set(col).multiplyScalar(.32)); }
    });
    inst.frustumCulled = false; inst.castShadow = inst.receiveShadow = false; scene.add(inst);
    if (ci) { ci.frustumCulled = false; scene.add(ci); }
  });
}
const grid = new THREE.Group(); scene.add(grid);
{ const g1 = new THREE.GridHelper(80, 320, '#ffffff', '#ffffff'); g1.material.transparent = true; g1.material.opacity = .08; g1.material.depthWrite = false;
  const g2 = new THREE.GridHelper(80, 80, '#ffffff', '#ffffff'); g2.material.transparent = true; g2.material.opacity = .22; g2.material.depthWrite = false; grid.add(g1, g2); grid.position.y = .015; }


// ---------- Herbe en relief (touffes instanciées, ondulent au vent) ----------
const GR = { mesh: null, key: '', time: { value: 0 } };
function grassTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rng(77);
  for (let i = 0; i < 150; i++) {
    const x = r.f(6, 250), h = r.f(110, 250), w = r.f(1.6, 3.4), bend = r.f(-30, 30), l = r.f(.7, 1.1);
    const gr = g.createLinearGradient(0, 256, 0, 256 - h);
    gr.addColorStop(0, `rgb(${104 * l | 0},${146 * l | 0},${42 * l | 0})`); gr.addColorStop(.6, `rgb(${134 * l | 0},${184 * l | 0},${52 * l | 0})`); gr.addColorStop(1, `rgb(${184 * l | 0},${218 * l | 0},${84 * l | 0})`);
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - w, 256); g.quadraticCurveTo(x - w * .5 + bend * .3, 256 - h * .6, x + bend, 256 - h); g.quadraticCurveTo(x + w * .5 + bend * .3, 256 - h * .6, x + w, 256); g.closePath(); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
}
function grassGeo() {
  const pos = [], uv = [], nor = [], idx = []; const W = .32, H = .15;
  for (let k = 0; k < 3; k++) {
    const a = k * Math.PI / 3, dx = Math.cos(a) * W / 2, dz = Math.sin(a) * W / 2, b = pos.length / 3;
    pos.push(-dx, 0, -dz, dx, 0, dz, dx, H, dz, -dx, H, -dz); uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    for (let i = 0; i < 4; i++) nor.push(0, 1, 0);
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
const GRASS_FREE = new Set(['piscine', 'bassin', 'salon_jardin', 'table_jardin', 'transat', 'abri', 'potager', 'barbecue', 'pas', 'balancoire', 'brasero', 'banc', 'massif', 'tapis']);
function rebuildGrass() {
  const on = (state.ground || 't:lawn') === 't:lawn' && fx.q !== 'rapide';
  const holes = [];
  for (const s of state.slabs) if (!(s.lvl > 0)) holes.push([Math.min(s.x0, s.x1) - .04, Math.min(s.z0, s.z1) - .04, Math.max(s.x0, s.x1) + .04, Math.max(s.z0, s.z1) + .04]);
  for (const it of state.items) if (GRASS_FREE.has(it.type) && !(it.lvl > 0)) { const rec = objs.get(it.id); if (rec) { const b = new THREE.Box3().setFromObject(rec.o); holes.push([b.min.x - .05, b.min.z - .05, b.max.x + .05, b.max.z + .05]); } }
  for (const w of state.walls) if (!(w.lvl > 0)) { const t = (w.th || .2) / 2 + .05; holes.push([Math.min(w.a[0], w.b[0]) - t, Math.min(w.a[1], w.b[1]) - t, Math.max(w.a[0], w.b[0]) + t, Math.max(w.a[1], w.b[1]) + t]); }
  const key = on + fx.q + JSON.stringify(holes.map(h => h.map(v => v.toFixed(2))));
  if (key === GR.key) return; GR.key = key;
  if (GR.mesh) { scene.remove(GR.mesh); GR.mesh.dispose(); GR.mesh = null; }
  if (!on) return;
  let x0 = -8, z0 = -6, x1 = 8, z1 = 10;
  for (const h of holes) { x0 = Math.min(x0, h[0]); z0 = Math.min(z0, h[1]); x1 = Math.max(x1, h[2]); z1 = Math.max(z1, h[3]); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, R = clamp(Math.max(x1 - x0, z1 - z0) / 2 + 16, 26, 60);
  const N = Math.round((fx.q === 'ultra' ? 15 : 8) * Math.PI * R * R * .55); const r = rng(9);
  if (!GR.mat) {
    GR.mat = new THREE.MeshStandardMaterial({ map: grassTex(), alphaTest: .45, alphaToCoverage: true, side: THREE.DoubleSide, roughness: .95, envMapIntensity: .35 });
    GR.mat.onBeforeCompile = sh => { sh.uniforms.uTime = GR.time; sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 ip = instanceMatrix[3]; float fd = 1.0 - smoothstep(9.0, 20.0, distance(cameraPosition.xz, ip.xz) + max(cameraPosition.y - 2.0, 0.0) * .6); transformed *= fd; float hh = uv.y * uv.y; float ph = uTime * 1.6 + ip.x * .45 + ip.z * .35;
      transformed.x += (sin(ph) * .045 + sin(ph * 2.3 + ip.z) * .015) * hh; transformed.z += cos(ph * .8 + ip.x * .2) * .03 * hh;`); };
  }
  const mesh = new THREE.InstancedMesh(grassGeo(), GR.mat, N), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  let n = 0;
  for (let i = 0; i < N * 1.6 && n < N; i++) {
    const a = r() * TAU, d = R * Math.sqrt(r()), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    if (holes.some(h => x > h[0] && x < h[2] && z > h[1] && z < h[3])) continue;
    const edge = clamp((R - d) / 10, 0, 1); if (r() > edge * edge + .02) continue;
    const k = r.f(.7, 1.3) * (.35 + .65 * edge);
    M4.compose(p.set(x, 0, z), q.setFromEuler(e.set(r.f(-.12, .12), r() * TAU, r.f(-.12, .12))), s.set(k * r.f(.8, 1.2), k * r.f(.75, 1.35), k * r.f(.8, 1.2)));
    mesh.setMatrixAt(n, M4); const v = r.f(.78, 1.08); mesh.setColorAt(n, c.setRGB(v, v * 1.02, v * .9)); n++;
  }
  mesh.count = n; mesh.receiveShadow = true; mesh.castShadow = false; mesh.frustumCulled = false; mesh.userData.noPick = true; mesh.raycast = () => { };
  scene.add(mesh); GR.mesh = mesh;
}

// ---------- État ----------
let state, ui = { tool: 'select', lvl: 0, view: '3d', cut: false, roofs: true, snap: true, hour: 18, grid: true,
  wallH: 3, wallTh: .2, wallA: 'c:#f4f1ea|0.85|0', wallB: 't:white_plaster_02', floorMat: 't:herringbone_parquet', roofType: 'deux', roofMat: 't:clay_roof_tiles', pitch: 32,
  fence: 'piquets', fenceH: 1.2, opening: 'fenetre', paint: 't:white_oak_veneer', cat: 'luminaires', style: '', q: '', catSeed: newSeed() };
let sel = null, placing = null;
const objs = new Map(); // id -> {o, h}
const world = new THREE.Group(); scene.add(world);
const preview = new THREE.Group(); scene.add(preview);

function emptyState() { return { v: 1, walls: [], slabs: [], roofs: [], fences: [], items: [], ground: 't:lawn' }; }

// ---------- Synchronisation scène <-> état ----------
function hashOf(e, t) {
  if (t === 'item') { const { x, y, z, rot, ...rest } = e; return JSON.stringify(rest); }
  if (t === 'wall') return JSON.stringify(e) + (ui.cut ? 'c' : '');
  return JSON.stringify(e);
}
const BUILD = { wall: w => buildWall(w, ui.cut), slab: buildSlab, roof: buildRoof, fence: buildFence, item: it => { const r = buildItem(it); r.g.userData.lights = r.lights; r.g.userData.slots = r.slots; r.g.userData.ent = { t: 'item', id: it.id }; return r.g; } };
function disposeObj(o) { o.traverse(c => { if (c.geometry) c.geometry.dispose(); }); }
function sync() {
  const seen = new Set();
  const lists = [['wall', state.walls], ['slab', state.slabs], ['roof', state.roofs], ['fence', state.fences], ['item', state.items]];
  for (const [t, arr] of lists) for (const e of arr) {
    seen.add(e.id); const h = hashOf(e, t); let rec = objs.get(e.id);
    if (!rec || rec.h !== h) { if (rec) { world.remove(rec.o); disposeObj(rec.o); } const o = BUILD[t](e); o.userData.ent = o.userData.ent || { t, id: e.id }; world.add(o); rec = { o, h, t, e }; objs.set(e.id, rec); }
    rec.e = e;
    if (t === 'item') { rec.o.position.set(e.x, e.y, e.z); rec.o.rotation.y = e.rot || 0; }
    const lvl = e.lvl || 0;
    rec.o.visible = lvl <= ui.lvl && !(t === 'roof' && (!ui.roofs || ui.view === 'plan'));
  }
  for (const [id, rec] of objs) if (!seen.has(id)) { world.remove(rec.o); disposeObj(rec.o); objs.delete(id); }
  ground.material = getMat(state.ground || 't:lawn');
  updateLights(); updateSelBox(); rebuildGrass();
}
const _v = new THREE.Vector3();
function updateLights() {
  const on = lampsOn(), specs = [];
  if (on) for (const rec of objs.values()) if (rec.t === 'item' && rec.o.visible && rec.o.userData.lights) for (const L of rec.o.userData.lights) { rec.o.updateMatrixWorld(); _v.set(L.x, L.y, L.z); rec.o.localToWorld(_v); specs.push({ p: _v.clone(), L, d: _v.distanceToSquared(controls.target) }); }
  specs.sort((a, b) => a.d - b.d);
  LPOOL.forEach((l, i) => { const s = specs[i]; if (s) { l.position.copy(s.p); l.color.set(s.L.color); l.intensity = s.L.intensity * 1.5; l.distance = s.L.dist; } else l.intensity = 0; });
  SHADEMATS.forEach(m => { m.emissiveIntensity = on ? (m.userData.bulb ? 3 : .9) : (m.userData.bulb ? .25 : 0); });
}

// ---------- Heure du jour ----------
function lampsOn() { return ui.hour >= 19.3 || ui.hour < 6.8; }
function applyTime() {
  const h = ui.hour, t = (h - 6) / 14, el = Math.sin(clamp(t, 0, 1) * Math.PI), day = clamp(el * 2.2, 0, 1);
  const phi = clamp(t, 0, 1) * Math.PI;
  const warm = 1 - clamp(el * 2.5, 0, 1);
  sun.color.setRGB(1, lerp(.95, .62, warm), lerp(.86, .42, warm));
  const night = day < .05;
  sun.intensity = night ? .35 : 2.8 * day;
  if (night) sun.color.set('#9fb4ff');
  const dir = night ? new THREE.Vector3(.4, .8, .3) : new THREE.Vector3(Math.cos(phi), Math.max(.12, el * .78), Math.sin(phi) * .6 - .25).normalize();
  sun.userData.dir = dir;
  hemi.intensity = night ? .12 : .3 + .3 * day;
  scene.background = night ? nightSky : (skyTex || null);
  scene.environment = envDay;
  const envK = night ? .06 : .35 + .65 * day;
  for (const k in MATC) { const m = MATC[k]; if (m.envMapIntensity !== undefined) m.envMapIntensity = (m.userData.envBase ?? (m.userData.envBase = m.envMapIntensity)) * envK; }
  timeExp = night ? 1.15 : lerp(1.05, .97, day); applyFx();
  scene.fog = new THREE.Fog(night ? '#0b1322' : (warm > .6 ? '#d8c6b2' : '#c3d3e2'), 90, 520);
  if (!skyTex && !night) scene.background = new THREE.Color('#bcd3e8');
  updateLights();
  const sb = $('sunIcon'); if (sb) sb.textContent = night ? '☾' : '☀';
  $('hourLbl') && ($('hourLbl').textContent = Math.floor(h) + 'h' + String(Math.round((h % 1) * 60)).padStart(2, '0'));
}

// ---------- Historique ----------
let hist = [], hidx = -1;
function commit(skipSync) {
  hist = hist.slice(0, hidx + 1); hist.push(JSON.stringify(state)); if (hist.length > 120) hist.shift(); hidx = hist.length - 1;
  persist(); if (!skipSync) sync(); refreshPanel(); updUndo();
}
function undo() { if (hidx > 0) { hidx--; state = JSON.parse(hist[hidx]); sel = null; sync(); persist(); refreshPanel(); updUndo(); } }
function redo() { if (hidx < hist.length - 1) { hidx++; state = JSON.parse(hist[hidx]); sel = null; sync(); persist(); refreshPanel(); updUndo(); } }
function updUndo() { $('undo').disabled = hidx <= 0; $('redo').disabled = hidx >= hist.length - 1; }
function persist() { try { localStorage.setItem('maisonInfinie.v1', JSON.stringify(state)); localStorage.setItem('maisonInfinie.ui', JSON.stringify({ hour: ui.hour, lvl: ui.lvl })); } catch (e) { } }

// ---------- Outils de pointage ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function setRay(ev) { const r = canvas.getBoundingClientRect(); ndc.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); }
function visibleChain(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
function entOf(o) { while (o) { if (o.userData.ent) return { ent: o.userData.ent, root: o }; o = o.parent; } return null; }
function pickAll(ev, filter) {
  setRay(ev); const hits = ray.intersectObjects([world, ground], true);
  return hits.filter(h => h.object.isMesh && visibleChain(h.object) && (!filter || filter(h)));
}
function planePoint(ev, y) { setRay(ev); const p = new THREE.Vector3(); return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), p) ? p : null; }
function snapXZ(p, ends = true) {
  let x = p.x, z = p.z;
  if (ends) { let best = .35, bp = null; for (const w of [...state.walls, ...state.fences]) if ((w.lvl || 0) === ui.lvl) for (const q of [w.a, w.b]) { const d = Math.hypot(q[0] - x, q[1] - z); if (d < best) { best = d; bp = q; } } if (bp) return [bp[0], bp[1]]; }
  const s = ui.snap ? .25 : .01; return [Math.round(x / s) * s, Math.round(z / s) * s];
}
function lvlY() { return ui.lvl * LVH; }

// placement d'un objet : surface sous le curseur
function placeHit(ev, mount, excludeRoot) {
  const hits = pickAll(ev, h => { const e = entOf(h.object); if (!e) return false; if (excludeRoot && e.root === excludeRoot) return false; if (e.ent.t === 'roof') return false; return true; });
  for (const h of hits) {
    const e = entOf(h.object); const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
    if (h.point.y > lvlY() + 2.9) continue;
    if (mount === 'wall' && (e.ent.t === 'wall' || e.ent.t === 'opening') && Math.abs(n.y) < .3) return { x: h.point.x + n.x * .005, y: lvlY(), z: h.point.z + n.z * .005, rot: Math.atan2(n.x, n.z), wall: true };
    if (n.y > .6) { if (mount === 'ceiling') { return { x: h.point.x, y: lvlY() + 2.8, z: h.point.z }; } return { x: h.point.x, y: h.point.y, z: h.point.z }; }
  }
  const p = planePoint(ev, lvlY()); if (!p) return null;
  return { x: p.x, y: mount === 'ceiling' ? lvlY() + 2.8 : lvlY(), z: p.z };
}

// ---------- Interaction ----------
let down = null, chain = null, drag = null, hoverOp = null;
const lbl = $('dimLabel');
function showLabel(p3, text) { if (!p3) { lbl.hidden = true; return; } const v = p3.clone().project(camera), r = canvas.getBoundingClientRect(); lbl.hidden = false; lbl.textContent = text; lbl.style.left = ((v.x + 1) / 2 * r.width) + 'px'; lbl.style.top = ((1 - v.y) / 2 * r.height) + 'px'; }
function clearPreview() { preview.children.slice().forEach(c => { preview.remove(c); disposeObj(c); }); }
function previewAdd(o) { o.traverse(c => { if (c.isMesh) { c.castShadow = false; } }); preview.add(o); }

function setControlsForTool() {
  const drawing = ['wall', 'room', 'floor', 'roof', 'fence', 'opening', 'place'].includes(ui.tool);
  const M = THREE.MOUSE, T = THREE.TOUCH;
  if (ui.view === 'walk') { controls.enabled = false; return; }
  controls.enabled = true;
  controls.enableRotate = ui.view !== 'plan';
  controls.mouseButtons = { LEFT: drawing ? -1 : (ui.view === 'plan' ? M.PAN : M.ROTATE), MIDDLE: M.DOLLY, RIGHT: ui.view === 'plan' ? M.ROTATE : M.PAN };
  controls.touches = { ONE: drawing ? -1 : (ui.view === 'plan' ? T.PAN : T.ROTATE), TWO: T.DOLLY_PAN };
  grid.visible = ui.grid && (drawing || ui.view === 'plan');
  grid.position.y = lvlY() + .015;
  canvas.style.cursor = drawing ? 'crosshair' : ui.tool === 'paint' ? 'cell' : ui.tool === 'erase' ? 'not-allowed' : 'default';
}

canvas.addEventListener('pointerdown', ev => {
  if (ui.view === 'walk') { walk.drag = { x: ev.clientX, y: ev.clientY }; canvas.setPointerCapture(ev.pointerId); return; }
  if (ev.button !== 0) return;
  down = { x: ev.clientX, y: ev.clientY, t: performance.now() };
  if (ev.pointerType === 'touch' && !ev.isPrimary) return;
  const T = ui.tool;
  if (T === 'select') {
    const h = pickAll(ev)[0], e = h && entOf(h.object);
    if (e && e.ent.t === 'item') { const it = state.items.find(i => i.id === e.ent.id); if (it && sel && sel.id === it.id) { drag = { it, root: e.root, moved: false }; controls.enabled = false; canvas.setPointerCapture(ev.pointerId); } }
  }
  if (T === 'room' || T === 'floor' || T === 'roof') { const p = planePoint(ev, lvlY()); if (p) { down.start = snapXZ(p, T === 'room'); canvas.setPointerCapture(ev.pointerId); } }
});
canvas.addEventListener('pointermove', ev => {
  if (ui.view === 'walk') { if (walk.drag) { walk.yaw -= (ev.clientX - walk.drag.x) * .004; walk.pitch = clamp(walk.pitch - (ev.clientY - walk.drag.y) * .004, -1.3, 1.3); walk.drag = { x: ev.clientX, y: ev.clientY }; } return; }
  const T = ui.tool;
  if (drag) { const hit = placeHit(ev, GEN[drag.it.type].mount, drag.root); if (hit) { const sn = ev.shiftKey || !ui.snap ? .01 : .05; drag.it.x = Math.round(hit.x / sn) * sn; drag.it.z = Math.round(hit.z / sn) * sn; drag.it.y = hit.y; if (hit.rot !== undefined) drag.it.rot = hit.rot; drag.root.position.set(drag.it.x, drag.it.y, drag.it.z); drag.root.rotation.y = drag.it.rot || 0; drag.moved = true; updateSelBox(); } return; }
  if (T === 'place' && placing) { const hit = placeHit(ev, GEN[placing.it.type].mount, placing.g); if (hit) { placing.g.visible = true; placing.it.x = hit.x; placing.it.y = hit.y; placing.it.z = hit.z; if (hit.rot !== undefined) placing.it.rot = hit.rot; else if (placing.wallRot) placing.it.rot = placing.baseRot; placing.wallRot = hit.rot !== undefined; if (!placing.wallRot) placing.baseRot = placing.it.rot; placing.g.position.set(hit.x, hit.y, hit.z); placing.g.rotation.y = placing.it.rot; } return; }
  if (T === 'wall' || T === 'fence') {
    const p = planePoint(ev, lvlY()); if (!p) return; const q = snapXZ(p); clearPreview();
    const mk = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .05, 20), new THREE.MeshBasicMaterial({ color: '#2f5bff' })); mk.position.set(q[0], lvlY() + .03, q[1]); preview.add(mk);
    if (chain) { const L = Math.hypot(q[0] - chain[0], q[1] - chain[1]); if (L > .05) { const e = T === 'wall' ? { a: chain, b: q, lvl: ui.lvl, h: ui.wallH, th: ui.wallTh, matA: ui.wallA, matB: ui.wallB, ops: [] } : { a: chain, b: q, lvl: ui.lvl, style: ui.fence, h: ui.fenceH }; previewAdd(T === 'wall' ? buildWall(e, ui.cut) : buildFence(e)); } showLabel(new THREE.Vector3((q[0] + chain[0]) / 2, lvlY() + (T === 'wall' ? ui.wallH + .3 : ui.fenceH + .3), (q[1] + chain[1]) / 2), L.toFixed(2) + ' m'); }
    return;
  }
  if ((T === 'room' || T === 'floor' || T === 'roof') && down && down.start) {
    const p = planePoint(ev, lvlY()); if (!p) return; const q = snapXZ(p, T === 'room'), s = down.start; clearPreview();
    const W = Math.abs(q[0] - s[0]), D = Math.abs(q[1] - s[1]); if (W < .1 || D < .1) return;
    if (T === 'room') roomWalls(s, q).forEach(w => previewAdd(buildWall(w, ui.cut)));
    if (T === 'floor' || T === 'room') previewAdd(buildSlab(newSlab(s, q)));
    if (T === 'roof') previewAdd(buildRoof(newRoof(s, q)));
    showLabel(new THREE.Vector3((s[0] + q[0]) / 2, lvlY() + .5, (s[1] + q[1]) / 2), W.toFixed(2) + ' × ' + D.toFixed(2) + ' m  ·  ' + (W * D).toFixed(1) + ' m²');
    return;
  }
  if (T === 'opening') {
    clearPreview(); hoverOp = null; const h = pickAll(ev)[0], e = h && entOf(h.object);
    if (e && (e.ent.t === 'wall' || e.ent.t === 'opening')) { const w = state.walls.find(x => x.id === e.ent.id); if (!w) return; const op = openingAt(w, h.point); if (op) { hoverOp = { w, op }; const tmp = JSON.parse(JSON.stringify(w)); tmp.ops = [...(tmp.ops || []), op]; previewAdd(buildWall(tmp, ui.cut)); const og = objs.get(w.id); if (og) og.o.visible = false; showLabel(h.point.clone().setY(lvlY() + op.sill + op.h + .25), OPENINGS[op.kind].n + ' · ' + op.w.toFixed(2) + ' m'); } }
    else showLabel(null);
    for (const rec of objs.values()) if (rec.t === 'wall' && (!hoverOp || rec.e.id !== hoverOp.w.id)) rec.o.visible = (rec.e.lvl || 0) <= ui.lvl;
    return;
  }
  if (T === 'paint' || T === 'erase' || T === 'select') { const h = pickAll(ev)[0], e = h && entOf(h.object); hover(e && e.ent.t !== 'ground' ? e.root : null); }
});
canvas.addEventListener('pointerup', ev => {
  if (ui.view === 'walk') { walk.drag = null; return; }
  const T = ui.tool, moved = down && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 6;
  if (drag) { controls.enabled = true; if (drag.moved) commit(); drag = null; setControlsForTool(); down = null; return; }
  if ((T === 'room' || T === 'floor' || T === 'roof') && down && down.start) {
    const p = planePoint(ev, lvlY()); const s = down.start; clearPreview(); showLabel(null);
    if (p) { const q = snapXZ(p, T === 'room'); if (Math.abs(q[0] - s[0]) >= .5 && Math.abs(q[1] - s[1]) >= .5) {
      if (T === 'room') { roomWalls(s, q).forEach(w => state.walls.push(w)); state.slabs.push(newSlab(s, q)); toast('Pièce créée : ' + (Math.abs(q[0] - s[0]) * Math.abs(q[1] - s[1])).toFixed(1) + ' m²'); }
      if (T === 'floor') state.slabs.push(newSlab(s, q));
      if (T === 'roof') { const r = newRoof(s, q); state.roofs.push(r); ui.roofs = true; sel = { t: 'roof', id: r.id }; }
      commit(); } }
    down = null; return;
  }
  if (moved || !down) { down = null; return; }
  down = null; click(ev);
});
canvas.addEventListener('dblclick', () => { if (chain) { chain = null; clearPreview(); showLabel(null); } });
canvas.addEventListener('pointerleave', () => hover(null));
canvas.addEventListener('contextmenu', e => { if (chain) { e.preventDefault(); chain = null; clearPreview(); showLabel(null); } });

function click(ev) {
  const T = ui.tool;
  if (T === 'wall' || T === 'fence') {
    const p = planePoint(ev, lvlY()); if (!p) return; const q = snapXZ(p);
    if (!chain) { chain = q; return; }
    if (Math.hypot(q[0] - chain[0], q[1] - chain[1]) < .1) { chain = null; clearPreview(); showLabel(null); return; }
    if (T === 'wall') state.walls.push({ id: uid(), a: chain, b: q, lvl: ui.lvl, h: ui.wallH, th: ui.wallTh, matA: ui.wallA, matB: ui.wallB, ops: [] });
    else state.fences.push({ id: uid(), a: chain, b: q, lvl: ui.lvl, style: ui.fence, h: ui.fenceH });
    const closes = [...state.walls, ...state.fences].some(w => w.lvl === ui.lvl && w.id && (w.a[0] === q[0] && w.a[1] === q[1]) && !(w.b[0] === chain[0] && w.b[1] === chain[1]));
    chain = closes ? null : q; commit(); if (!chain) { clearPreview(); showLabel(null); } return;
  }
  if (T === 'opening') { if (hoverOp) { hoverOp.w.ops = hoverOp.w.ops || []; hoverOp.w.ops.push(hoverOp.op); sel = { t: 'opening', id: hoverOp.w.id, oid: hoverOp.op.id }; hoverOp = null; clearPreview(); showLabel(null); commit(); } return; }
  if (T === 'place' && placing) { if (!placing.g.visible) return; const it = { ...placing.it, id: uid(), mats: { ...(placing.it.mats || {}) } }; it.lvl = ui.lvl; state.items.push(it); commit(); toast(itemName(it) + ' placé'); if (!ev.shiftKey && !placing.multi) { } return; }
  const h = pickAll(ev)[0], e = h && entOf(h.object);
  if (T === 'select') { sel = e && e.ent.t !== 'ground' ? { ...e.ent } : null; if (sel && sel.t === 'item') sel.id = e.ent.id; refreshPanel(); updateSelBox(); return; }
  if (T === 'erase') { if (e && e.ent.t !== 'ground') { removeEnt(e.ent); commit(); } return; }
  if (T === 'paint') {
    if (!e) return; const k = ui.paint;
    if (ev.altKey) { const m = h.object.material; const mm = Array.isArray(m) ? m[h.face.materialIndex] : m; if (mm.userData.key) { ui.paint = mm.userData.key; refreshPanel(); toast('Matériau prélevé : ' + matLabel(ui.paint)); } return; }
    const t = e.ent.t;
    if (t === 'ground') state.ground = k;
    else if (t === 'wall') { const w = state.walls.find(x => x.id === e.ent.id); const mi = h.face.materialIndex; if (mi === 4) w.matA = k; else w.matB = k; }
    else if (t === 'slab') state.slabs.find(x => x.id === e.ent.id).mat = k;
    else if (t === 'roof') state.roofs.find(x => x.id === e.ent.id).mat = k;
    else if (t === 'fence') state.fences.find(x => x.id === e.ent.id).mat = k;
    else if (t === 'opening') { const w = state.walls.find(x => x.id === e.ent.id), o = w.ops.find(x => x.id === e.ent.oid); o.frame = k; o.leaf = k; }
    else if (t === 'item') { const it = state.items.find(x => x.id === e.ent.id), slot = h.object.userData.slot; if (slot) { it.mats = it.mats || {}; it.mats[slot] = k; } }
    commit(); return;
  }
}
function removeEnt(ent) {
  if (ent.t === 'opening') { const w = state.walls.find(x => x.id === ent.id); w.ops = w.ops.filter(o => o.id !== ent.oid); }
  else { const key = { wall: 'walls', slab: 'slabs', roof: 'roofs', fence: 'fences', item: 'items' }[ent.t]; state[key] = state[key].filter(x => x.id !== ent.id); }
  if (sel && sel.id === ent.id && (!sel.oid || sel.oid === ent.oid)) sel = null;
}
function openingAt(w, pt) {
  const def = OPENINGS[ui.opening], L = wallLen(w), ang = Math.atan2(w.b[1] - w.a[1], w.b[0] - w.a[0]);
  let d = (pt.x - w.a[0]) * Math.cos(ang) + (pt.z - w.a[1]) * Math.sin(ang);
  const ow = Math.min(def.w, L - .1), oh = Math.min(def.h, w.h - def.sill - .05); if (ow < .3 || oh < .3) return null;
  if (ui.snap) d = Math.round(d / .05) * .05; d = clamp(d, ow / 2 + .05, L - ow / 2 - .05);
  for (const o of w.ops || []) if (Math.abs(o.d - d) < (o.w + ow) / 2 + .05) return null;
  return { id: uid(), kind: ui.opening, w: ow, h: oh, sill: def.sill, d, seed: newSeed(), frame: ui.openFrame || 'c:#f2f2f0|0.45|0' };
}
function roomWalls(s, q) {
  const [x0, x1] = [Math.min(s[0], q[0]), Math.max(s[0], q[0])], [z0, z1] = [Math.min(s[1], q[1]), Math.max(s[1], q[1])];
  const P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  return P.map((a, i) => { const b = P[(i + 1) % 4]; return { id: uid(), a: b, b: a, lvl: ui.lvl, h: ui.wallH, th: ui.wallTh, matA: ui.wallA, matB: ui.wallB, ops: [] }; });
}
function newSlab(s, q) { return { id: uid(), x0: s[0], z0: s[1], x1: q[0], z1: q[1], lvl: ui.lvl, mat: ui.floorMat, th: ui.lvl ? .2 : .06 }; }
function newRoof(s, q) { return { id: uid(), x0: s[0], z0: s[1], x1: q[0], z1: q[1], lvl: ui.lvl, type: ui.roofType, mat: ui.roofMat, pitch: ui.pitch, ov: .45 }; }

// survol / sélection
const hoverBox = new THREE.BoxHelper(undefined, '#ffffff'); hoverBox.material.transparent = true; hoverBox.material.opacity = .5; hoverBox.visible = false; scene.add(hoverBox);
const selBox = new THREE.BoxHelper(undefined, '#2f5bff'); selBox.visible = false; scene.add(selBox);
function hover(o) { if (o && o !== world) { hoverBox.setFromObject(o); hoverBox.visible = true; } else hoverBox.visible = false; }
function selObj() {
  if (!sel) return null; const rec = objs.get(sel.id); if (!rec) return null;
  if (sel.t === 'opening') { let f = null; rec.o.traverse(c => { if (!f && c.userData.ent && c.userData.ent.oid === sel.oid && c.isGroup) f = c; }); return f; }
  return rec.o;
}
function updateSelBox() { const o = selObj(); if (o) { selBox.setFromObject(o); selBox.visible = true; } else selBox.visible = false; }

// ---------- Placement depuis le catalogue ----------
function startPlacing(card) {
  cancelPlacing();
  const it = { type: card.type, seed: card.seed, mseed: card.mseed, style: card.style, mats: card.mats || {}, rot: card.rot || 0, x: 0, y: 0, z: 0, lvl: ui.lvl };
  const g = BUILD.item(it); g.visible = false; g.traverse(c => { if (c.isMesh) c.castShadow = true; }); scene.add(g);
  placing = { it, g, baseRot: it.rot };
  setTool('place', true);
  hint('Clique pour poser · <b>R</b> pivoter · <b>Échap</b> terminer · Maj : sans aimant');
}
function cancelPlacing() { if (placing) { scene.remove(placing.g); disposeObj(placing.g); placing = null; } }
function rotate(delta) {
  if (placing) { placing.it.rot = (placing.it.rot || 0) + delta; placing.baseRot = placing.it.rot; placing.g.rotation.y = placing.it.rot; return; }
  if (sel && sel.t === 'item') { const it = state.items.find(i => i.id === sel.id); if (it) { it.rot = (it.rot || 0) + delta; commit(); } }
}

// ---------- Visite (vue à la première personne) ----------
const walk = { yaw: 0, pitch: 0, keys: {}, drag: null, pos: new THREE.Vector3() };
function setView(v) {
  const prev = ui.view; ui.view = v;
  document.body.dataset.view = v;
  if (v === 'plan') { const t = controls.target; camera.position.set(t.x, lvlY() + 34, t.z + .01); camera.up.set(0, 1, 0); }
  if (v === '3d' && prev !== '3d') { const t = controls.target; camera.position.set(t.x - 14, lvlY() + 12, t.z + 18); }
  if (v === 'walk') { const t = controls.target, c = camera.position, dx = c.x - t.x, dz = c.z - t.z, L = Math.hypot(dx, dz) || 1, k = Math.min(L, 12) / L; walk.pos.set(t.x + dx * k, lvlY() + 1.65, t.z + dz * k); walk.yaw = Math.atan2(dx, dz); walk.pitch = -.08; hint('Glisse pour regarder · <b>ZQSD</b> / flèches pour marcher'); }
  else if (prev === 'walk') { controls.target.set(walk.pos.x, lvlY() + 1, walk.pos.z); camera.position.set(walk.pos.x - 10, lvlY() + 9, walk.pos.z + 12); }
  document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v));
  setControlsForTool(); sync();
}
addEventListener('keydown', e => {
  if (e.target.matches('input,textarea,select')) return;
  walk.keys[e.key.toLowerCase()] = true;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redo(); return; }
  if (ui.view === 'walk') return;
  if (k === 'escape') { if (chain) { chain = null; clearPreview(); showLabel(null); } else if (placing) { cancelPlacing(); setTool('catalog'); } else { sel = null; refreshPanel(); updateSelBox(); } }
  if (k === 'r') rotate(e.shiftKey ? -Math.PI / 12 : Math.PI / 12);
  if ((k === 'delete' || k === 'backspace') && sel) { removeEnt(sel); sel = null; commit(); }
  if (k === 'd' && (e.ctrlKey || e.metaKey) && sel && sel.t === 'item') { e.preventDefault(); duplicate(); }
  const map = { v: 'select', m: 'wall', p: 'room', f: 'floor', o: 'opening', t: 'roof', c: 'fence', b: 'paint', e: 'erase', a: 'catalog' };
  if (!e.ctrlKey && !e.metaKey && map[k]) setTool(map[k]);
});
addEventListener('keyup', e => { walk.keys[e.key.toLowerCase()] = false; });
document.querySelectorAll('#walkPad button').forEach(b => { const k = b.dataset.k; const on = v => e => { e.preventDefault(); walk.keys[k] = v; }; b.addEventListener('pointerdown', on(true)); b.addEventListener('pointerup', on(false)); b.addEventListener('pointerleave', on(false)); });
function duplicate() { const it = state.items.find(i => i.id === sel.id); if (!it) return; const c = JSON.parse(JSON.stringify(it)); c.id = uid(); c.x += .4; c.z += .4; state.items.push(c); sel = { t: 'item', id: c.id }; commit(); }

// ---------- Boucle ----------
let last = performance.now();
function resize() { const r = canvas.parentElement.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return; renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); post.setSize(r.width, r.height); }
new ResizeObserver(resize).observe(canvas.parentElement);
let lightTick = 0, pf = { t: 0, n: 0, done: false };
function perf(dt) { // si la machine peine en Ultra, on allège une fois, sans couper les effets
  if (pf.done || document.hidden) return; pf.t += dt; pf.n++;
  if (pf.t > 5) { pf.done = true; if (fx.q === 'ultra' && pf.t / pf.n > .06) { fx.q = 'haute'; applyQuality(); toast('Qualité ajustée pour rester fluide (réglable dans Image)'); } }
}
function frame(now) {
  GR.time.value = now / 1000; WIND.value = now / 1000;
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (ui.view === 'walk') {
    const sp = (walk.keys.shift ? 5 : 2.4) * dt, f = new THREE.Vector3(-Math.sin(walk.yaw), 0, -Math.cos(walk.yaw)), r = new THREE.Vector3(Math.cos(walk.yaw), 0, -Math.sin(walk.yaw)), K = walk.keys;
    if (K.z || K.w || K.arrowup) walk.pos.addScaledVector(f, sp); if (K.s || K.arrowdown) walk.pos.addScaledVector(f, -sp);
    if (K.q || K.a || K.arrowleft) walk.pos.addScaledVector(r, -sp); if (K.d || K.arrowright) walk.pos.addScaledVector(r, sp);
    walk.pos.y = lvlY() + 1.65; camera.position.copy(walk.pos); camera.rotation.order = 'YXZ'; camera.rotation.set(walk.pitch, walk.yaw, 0);
    controls.target.set(walk.pos.x, walk.pos.y, walk.pos.z);
  } else controls.update();
  // ombres qui suivent la caméra
  const t = controls.target, d = sun.userData.dir || new THREE.Vector3(1, 1, 1).normalize();
  const sx = Math.round(t.x / 2) * 2, sz = Math.round(t.z / 2) * 2;
  sun.target.position.set(sx, 0, sz); sun.position.set(sx + d.x * 60, d.y * 60, sz + d.z * 60);
  if (++lightTick % 30 === 0 && lampsOn()) updateLights();
  if (post.on) post.render(); else renderer.render(scene, camera);
  perf(dt);
  requestAnimationFrame(frame);
}

// ---------- Interface ----------
const TOOLS = [
  ['select', 'Sélection', 'V', '<path d="M5 3l14 8-6 1.5L10 19z"/>'],
  ['catalog', 'Catalogue', 'A', '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>'],
  ['room', 'Pièce', 'P', '<path d="M3 5h18v14H3z"/><path d="M12 5v7h9"/>'],
  ['wall', 'Mur', 'M', '<path d="M3 17L17 3l4 4L7 21z"/>'],
  ['opening', 'Portes & fenêtres', 'O', '<path d="M6 21V3h12v18"/><path d="M12 3v18M6 12h12"/>'],
  ['floor', 'Sol & terrasse', 'F', '<path d="M2 15l10-6 10 6-10 6z"/><path d="M7 12l10 6M12 9l5 3"/>'],
  ['roof', 'Toit', 'T', '<path d="M2 13L12 4l10 9"/><path d="M5 11v9h14v-9"/>'],
  ['fence', 'Clôture', 'C', '<path d="M5 21V6l2-3 2 3v15M15 21V6l2-3 2 3v15M3 10h18M3 16h18"/>'],
  ['paint', 'Matériaux', 'B', '<path d="M4 15c0-6 5-11 11-11 4 0 6 2 6 5s-3 3-5 3-3 2-1 4-1 4-4 4c-4 0-7-2-7-5z"/><circle cx="9" cy="12" r="1.3"/><circle cx="13" cy="8" r="1.3"/>'],
  ['erase', 'Gomme', 'E', '<path d="M15 4l5 5-10 10H5l-2-2z"/><path d="M9 10l5 5"/>'],
];
function setTool(t, keepPlacing) {
  if (!keepPlacing && t !== 'place') cancelPlacing();
  chain = null; clearPreview(); showLabel(null); hover(null); hoverOp = null;
  if (ui.tool === 'opening') sync();
  ui.tool = t;
  document.querySelectorAll('#tools button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tool === t || (t === 'place' && b.dataset.tool === 'catalog')));
  setControlsForTool(); refreshPanel();
  const H = { select: 'Clique un élément pour le modifier · glisse un objet sélectionné pour le déplacer · <b>R</b> pivoter · <b>Suppr</b>', room: 'Glisse pour tracer une pièce : murs + sol en un geste', wall: 'Clique pour poser chaque angle · double-clic ou Échap pour finir', opening: 'Survole un mur puis clique pour percer l’ouverture', floor: 'Glisse pour tracer un sol, une terrasse ou une allée', roof: 'Glisse au-dessus des murs pour poser un toit', fence: 'Clique point par point pour tracer la clôture', paint: 'Choisis un matériau puis clique sur un mur, un sol, une pièce de meuble · <b>Alt</b>+clic : pipette', erase: 'Clique ce que tu veux retirer', catalog: 'Choisis un objet : la liste est sans fin, fais défiler' };
  if (H[t]) hint(H[t]);
  document.body.classList.toggle('sheet-open', t !== 'select' || !!sel);
}
function hint(h) { $('hint').innerHTML = h; }
let toastT; function toast(m) { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2200); }

$('tools').innerHTML = TOOLS.map(([id, n, k, svg]) => `<button data-tool="${id}" title="${n} (${k})" aria-pressed="false"><svg viewBox="0 0 24 24">${svg}</svg><span>${n}</span></button>`).join('');
$('tools').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setTool(b.dataset.tool); });
$('levels').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ui.lvl = +b.dataset.l; document.querySelectorAll('#levels button').forEach(x => x.setAttribute('aria-pressed', x === b)); controls.target.y = lvlY() + 1.2; setControlsForTool(); sync(); if (ui.view === 'plan') setView('plan'); });
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
$('tCut').addEventListener('click', e => { ui.cut = !ui.cut; e.currentTarget.setAttribute('aria-pressed', ui.cut); sync(); });
$('tRoof').addEventListener('click', e => { ui.roofs = !ui.roofs; e.currentTarget.setAttribute('aria-pressed', ui.roofs); sync(); });
$('tSnap').addEventListener('click', e => { ui.snap = !ui.snap; e.currentTarget.setAttribute('aria-pressed', ui.snap); });
$('hour').addEventListener('input', e => { ui.hour = +e.target.value; applyTime(); persist(); });
$('undo').addEventListener('click', undo); $('redo').addEventListener('click', redo);
$('menuBtn').addEventListener('click', () => { $('menu').hidden = !$('menu').hidden; });
$('menu').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('menu').hidden = true;
  if (b.dataset.a === 'new') { $('confirm').hidden = false; }
  if (b.dataset.a === 'demo') { state = demoState(); sel = null; sync(); settle(); commit(); focusHouse(); }
  if (b.dataset.a === 'copy') { navigator.clipboard?.writeText(JSON.stringify(state)).then(() => toast('Plan copié dans le presse-papiers'), () => toast('Copie refusée par le navigateur')); }
  if (b.dataset.a === 'paste') { $('pasteBox').hidden = false; }
});
$('confirmYes').addEventListener('click', () => { $('confirm').hidden = true; state = emptyState(); sel = null; commit(); setTool('room'); toast('Terrain vierge : trace ta première pièce'); });
$('confirmNo').addEventListener('click', () => $('confirm').hidden = true);
$('pasteGo').addEventListener('click', () => { try { const s = JSON.parse($('pasteTxt').value); if (!s.walls) throw 0; state = Object.assign(emptyState(), s); commit(); $('pasteBox').hidden = true; toast('Plan importé'); } catch (e) { toast('Ce texte n’est pas un plan valide'); } });
$('pasteNo').addEventListener('click', () => $('pasteBox').hidden = true);
const FXF = [['exposure', 'Exposition', .5, 1.8, .01], ['contrast', 'Contraste', .8, 1.4, .01], ['saturation', 'Saturation', 0, 1.8, .01], ['warmth', 'Chaleur', -1, 1, .01], ['ao', 'Ombres de contact', 0, 1.5, .01], ['bloom', 'Halo lumineux', 0, 1.5, .01], ['sharpen', 'Netteté', 0, 1, .01], ['vignette', 'Vignettage', 0, 1, .01]];
function drawFx() {
  $('fxPop').innerHTML = `<h3>Réglages de l’image</h3><p class="small" style="margin:0 0 8px">Chaque curseur agit en direct.</p>
    ${field('Qualité', `<div class="seg">${[['ultra', 'Ultra'], ['haute', 'Haute'], ['rapide', 'Rapide']].map(([k, n]) => `<button data-q="${k}" aria-pressed="${fx.q === k}">${n}</button>`).join('')}</div>`)}
    ${FXF.map(([k, n, a, b, s]) => field(n, range('fx_' + k, fx[k], a, b, s))).join('')}
    <div class="row" style="justify-content:space-between"><button id="fxReset">Réglages d’origine</button><button id="fxClose" class="big">Fermer</button></div>`;
  $('fxPop').querySelectorAll('[data-q]').forEach(b => b.onclick = () => { fx.q = b.dataset.q; pf.done = true; applyQuality(); drawFx(); });
  FXF.forEach(([k]) => bindRange('fx_' + k, v => { fx[k] = v; applyFx(); }));
  $('fxReset').onclick = () => { fx = { ...FX_DEFAULT }; applyQuality(); drawFx(); };
  $('fxClose').onclick = () => { $('fxPop').hidden = true; $('fxBtn').setAttribute('aria-pressed', false); };
}
$('fxBtn').addEventListener('click', () => { const p = $('fxPop'); p.hidden = !p.hidden; $('fxBtn').setAttribute('aria-pressed', !p.hidden); if (!p.hidden) { $('menu').hidden = true; drawFx(); } });
$('sheetToggle').addEventListener('click', () => document.body.classList.toggle('sheet-open'));

// ---------- Sélecteur de matériaux ----------
const MGROUPS = ['Couleurs', 'Bois', 'Parquets', 'Pierre & marbre', 'Carrelage', 'Murs', 'Tissus', 'Cuirs', 'Métaux', 'Verre & lumière', 'Végétal', 'Extérieur', 'Toiture'];
const KIND2GROUP = { wood: 'Bois', woodpaint: 'Bois', outdoor: 'Bois', fab: 'Tissus', fab2: 'Tissus', seat: 'Tissus', cushion: 'Tissus', sheet: 'Tissus', duvet: 'Tissus', leather: 'Cuirs', met: 'Métaux', stone: 'Pierre & marbre', paint: 'Couleurs', lacq: 'Couleurs', ceramic: 'Couleurs', terracotta: 'Couleurs', white: 'Couleurs', book: 'Couleurs', glass: 'Verre & lumière', opal: 'Verre & lumière', shade: 'Verre & lumière', bulb: 'Verre & lumière', mirror: 'Verre & lumière', leaf: 'Végétal', flower: 'Végétal', bark: 'Couleurs', tile: 'Carrelage', plank: 'Murs', roof: 'Toiture', rock: 'Pierre & marbre' };
const mp = { group: 'Couleurs', tint: '', finish: '0.85' };
function matKeysFor(g) {
  if (g === 'Couleurs') return PAINTS.map(c => 'c:' + c + '|' + mp.finish + '|0');
  if (g === 'Métaux') return METALS.map(m => m[0]);
  if (g === 'Verre & lumière') return ['glass', 'glassF', 'mirror', 'water', ...['#ffffff', '#f4efe6', '#ece2cf', '#d9c8a8', '#c96f4a', '#2f6b5f', '#22244a', '#e7c35a'].map(c => 'shade:' + c)];
  if (g === 'Végétal') return [...LEAFC.map(c => 'lc:' + c), ...AUTUMN.map(c => 'lc:' + c), ...['#ffd1dc', '#ffffff', '#ffb3c7'].map(c => 'lc:' + c + '|p'), ...LEAFC.slice(0, 4).map(c => 'hedge:' + c), ...FLOWERC.map(c => 'f:' + c)];
  return TEXS.filter(t => t[2] === g).map(t => 't:' + t[0] + (mp.tint ? '|' + mp.tint : ''));
}
function matPicker(el, cur, onPick, kind) {
  if (kind && KIND2GROUP[kind]) mp.group = KIND2GROUP[kind];
  const draw = () => {
    const tex = !['Couleurs', 'Métaux', 'Verre & lumière', 'Végétal'].includes(mp.group);
    el.innerHTML = `<div class="mtabs scroll">${MGROUPS.map(g => `<button data-g="${g}" aria-pressed="${g === mp.group}">${g}</button>`).join('')}</div>
      <div class="mgrid">${matKeysFor(mp.group).map(k => `<button class="sw" data-k="${esc(k)}" title="${esc(matLabel(k))}" aria-pressed="${k === cur}" style="${swatchCSS(k)}"><span>${esc(matLabel(k).replace(' teinté', ''))}</span></button>`).join('')}</div>
      <div class="mopts">${tex ? `<label>Teinte <input type="color" id="mpTint" value="${mp.tint || '#ffffff'}"></label><button class="lnk" id="mpNoTint">Couleur d’origine</button>` : mp.group === 'Couleurs' ? `<label>Finition <select id="mpFin"><option value="0.85">Mat</option><option value="0.5">Satiné</option><option value="0.2">Laqué</option></select></label><label>Sur mesure <input type="color" id="mpCustom" value="#7a8fa3"></label>` : ''}<button class="lnk" id="mpRand">Au hasard</button></div>`;
    const f = el.querySelector('#mpFin'); if (f) f.value = mp.finish;
  };
  draw();
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.g) { mp.group = b.dataset.g; draw(); return; }
    if (b.dataset.k) { cur = b.dataset.k; onPick(cur); draw(); return; }
    if (b.id === 'mpNoTint') { mp.tint = ''; draw(); return; }
    if (b.id === 'mpRand') { const ks = matKeysFor(mp.group); let k = ks[Math.floor(Math.random() * ks.length)]; if (k.startsWith('t:') && Math.random() < .5) k = k.split('|')[0] + '|' + PAINTS[Math.floor(Math.random() * PAINTS.length)]; cur = k; onPick(k); draw(); } };
  el.oninput = e => { if (e.target.id === 'mpTint') { mp.tint = e.target.value; } if (e.target.id === 'mpCustom') { cur = 'c:' + e.target.value + '|' + mp.finish + '|0'; onPick(cur); } };
  el.onchange = e => { if (e.target.id === 'mpTint') draw(); if (e.target.id === 'mpFin') { mp.finish = e.target.value; draw(); } };
}

// ---------- Panneau latéral ----------
const panel = $('panelBody');
function field(label, html) { return `<div class="fld"><span>${label}</span>${html}</div>`; }
function range(id, v, a, b, s, unit = '') { return `<input type="range" id="${id}" min="${a}" max="${b}" step="${s}" value="${v}"><output for="${id}">${(+v).toFixed(s < 1 ? (s < .1 ? 2 : 1) : 0)}${unit}</output>`; }
function swatchBtn(id, key, label) { return `<button class="slot" id="${id}"><i style="${swatchCSS(key)}"></i><span><b>${esc(label)}</b><small>${esc(matLabel(key))}</small></span></button>`; }
function bindRange(id, fn) { const el = $(id); if (!el) return; el.addEventListener('input', () => { el.nextElementSibling.textContent = (+el.value).toFixed(+el.step < 1 ? (+el.step < .1 ? 2 : 1) : 0) + (el.nextElementSibling.textContent.replace(/[\d.\-]/g, '')); fn(+el.value, false); }); el.addEventListener('change', () => fn(+el.value, true)); }
function slotEditor(container, rows) {
  // rows: [label, key, kind, setter]
  container.innerHTML = rows.map((r, i) => swatchBtn('slot' + i, r[1], r[0])).join('') + '<div id="slotPicker"></div>';
  rows.forEach((r, i) => $('slot' + i).addEventListener('click', () => {
    document.querySelectorAll('.slot').forEach(s => s.classList.toggle('on', s.id === 'slot' + i));
    matPicker($('slotPicker'), r[1], k => { r[1] = k; r[3](k); const b = $('slot' + i); b.querySelector('i').style.cssText = swatchCSS(k); b.querySelector('small').textContent = matLabel(k); }, r[2]);
  }));
}
function refreshPanel() {
  const T = ui.tool; let h = '', title = '';
  $('panel').dataset.tool = T;
  if (T === 'catalog' || T === 'place') return renderCatalog();
  if (T === 'select' || T === 'erase') {
    if (!sel || T === 'erase') { title = T === 'erase' ? 'Gomme' : 'Ta maison'; h = homeSummary(); }
    else return renderSelection();
  }
  if (T === 'room' || T === 'wall') {
    title = T === 'room' ? 'Tracer une pièce' : 'Tracer des murs';
    h = `<p class="lead">${T === 'room' ? 'Glisse sur le terrain : quatre murs et un sol apparaissent d’un coup.' : 'Clique chaque angle. Les murs s’accrochent aux extrémités existantes.'}</p>
      ${field('Hauteur', range('wH', ui.wallH, 2.2, 6, .1, ' m'))}${field('Épaisseur', range('wT', ui.wallTh, .08, .5, .01, ' m'))}
      <div id="slots"></div>`;
  }
  if (T === 'floor') { title = 'Sol, terrasse, allée'; h = `<p class="lead">Glisse pour tracer une surface. Choisis d’abord sa matière.</p><div id="mpk"></div>`; }
  if (T === 'roof') { title = 'Toiture'; h = `<p class="lead">Glisse au-dessus de la maison, ou couvre tout d’un clic.</p><button class="big" id="autoRoof">Couvrir toute la maison</button>
      ${field('Forme', `<div class="seg">${Object.entries(ROOFTYPES).map(([k, n]) => `<button data-rt="${k}" aria-pressed="${ui.roofType === k}">${n}</button>`).join('')}</div>`)}${field('Pente', range('rP', ui.pitch, 10, 55, 1, '°'))}<div id="mpk"></div>`; }
  if (T === 'fence') { title = 'Clôtures & haies'; h = `<div class="cards">${Object.entries(FENCES).map(([k, n]) => `<button class="opt" data-fs="${k}" aria-pressed="${ui.fence === k}">${n}</button>`).join('')}</div>${field('Hauteur', range('fH', ui.fenceH, .4, 2.5, .05, ' m'))}`; }
  if (T === 'opening') { title = 'Portes & fenêtres'; h = `<div class="cards">${Object.entries(OPENINGS).map(([k, o]) => `<button class="opt" data-op="${k}" aria-pressed="${ui.opening === k}">${o.n}<small>${o.w} × ${o.h} m</small></button>`).join('')}</div><div id="slots"></div>`; }
  if (T === 'paint') { title = 'Matériaux'; h = `<p class="lead">Choisis, puis clique sur ce que tu veux habiller : murs (chaque face), sols, toits, et chaque partie d’un meuble.</p>${swatchBtn('curPaint', ui.paint, 'Matériau actif')}<div id="mpk"></div>`; }
  $('panelTitle').textContent = title; panel.innerHTML = h;
  if (T === 'room' || T === 'wall') { bindRange('wH', v => ui.wallH = v); bindRange('wT', v => ui.wallTh = v); slotEditor($('slots'), [['Face intérieure', ui.wallA, 'paint', k => ui.wallA = k], ['Face extérieure', ui.wallB, 'Murs', k => ui.wallB = k], ...(T === 'room' ? [['Sol de la pièce', ui.floorMat, 'Parquets', k => ui.floorMat = k]] : [])]); }
  if (T === 'floor') { mp.group = TEXI[(ui.floorMat.split(/[:|]/)[1])]?.group || 'Parquets'; matPicker($('mpk'), ui.floorMat, k => ui.floorMat = k); }
  if (T === 'roof') { mp.group = 'Toiture'; matPicker($('mpk'), ui.roofMat, k => ui.roofMat = k); bindRange('rP', v => ui.pitch = v); panel.querySelectorAll('[data-rt]').forEach(b => b.onclick = () => { ui.roofType = b.dataset.rt; refreshPanel(); }); $('autoRoof').onclick = autoRoof; }
  if (T === 'fence') { panel.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => { ui.fence = b.dataset.fs; refreshPanel(); }); bindRange('fH', v => ui.fenceH = v); }
  if (T === 'opening') { panel.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { ui.opening = b.dataset.op; refreshPanel(); }); slotEditor($('slots'), [['Menuiseries', ui.openFrame || 'c:#f2f2f0|0.45|0', 'met', k => ui.openFrame = k]]); }
  if (T === 'paint') matPicker($('mpk'), ui.paint, k => { ui.paint = k; const b = $('curPaint'); b.querySelector('i').style.cssText = swatchCSS(k); b.querySelector('small').textContent = matLabel(k); });
  if (T === 'select' || T === 'erase') bindHome();
}
function homeSummary() {
  const area = state.slabs.filter(s => s.lvl === ui.lvl).reduce((a, s) => a + Math.abs((s.x1 - s.x0) * (s.z1 - s.z0)), 0);
  const nb = t => state.items.filter(i => CATS.find(c => c[0] === t)[2].includes(i.type)).length;
  return `<div class="stats"><div><b>${area.toFixed(0)}</b><span>m² de sols</span></div><div><b>${state.walls.length}</b><span>murs</span></div><div><b>${state.items.length}</b><span>objets</span></div></div>
  <p class="lead">Clique n’importe quoi dans la scène pour le modifier : couleurs, matières, taille, variante.</p>
  <div class="quick"><button data-go="catalog"><b>Meubler</b><span>Catalogue sans fin</span></button><button data-go="room"><b>Agrandir</b><span>Tracer une pièce</span></button><button data-go="jardin"><b>Jardiner</b><span>Arbres, haies, piscine</span></button><button data-go="paint"><b>Habiller</b><span>Murs, sols, tissus</span></button></div>
  ${field('Sol du terrain', `<div id="groundPick"></div>`)}
  <p class="small">Raccourcis : V sélection · A catalogue · P pièce · M mur · O ouvertures · F sol · T toit · C clôture · B matériaux · E gomme · R pivoter · Ctrl+Z annuler</p>`;
}
function bindHome() {
  panel.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { const g = b.dataset.go; if (g === 'jardin') { ui.cat = 'arbres'; setTool('catalog'); } else setTool(g); });
  const gp = $('groundPick'); if (gp) slotEditor(gp, [['Terrain', state.ground, 'Extérieur', k => { state.ground = k; commit(); }]]);
}
function autoRoof() {
  const ws = state.walls.filter(w => w.lvl === ui.lvl); if (!ws.length) { toast('Aucun mur à couvrir à ce niveau'); return; }
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; ws.forEach(w => [w.a, w.b].forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }));
  const h = Math.max(...ws.map(w => w.h));
  const r = newRoof([x0 - .1, z0 - .1], [x1 + .1, z1 + .1]); r.wallH = h; state.roofs.push(r); ui.roofs = true; $('tRoof').setAttribute('aria-pressed', true); sel = { t: 'roof', id: r.id }; commit(); toast('Toit posé');
}

function renderSelection() {
  const s = sel; let h = '', title = '', rows = [];
  if (s.t === 'item') {
    const it = state.items.find(i => i.id === s.id); if (!it) { sel = null; return refreshPanel(); }
    const rec = objs.get(it.id), slots = rec ? rec.o.userData.slots : {};
    title = itemName(it);
    h = `<p class="lead">${esc(STY[it.style]?.n || '')} · ${esc(CATS.find(c => c[2].includes(it.type))?.[1] || '')}</p>
      <div class="row"><button id="bRotL" title="Pivoter à gauche">↺ 15°</button><button id="bRotR" title="Pivoter à droite">↻ 15°</button><button id="bRot90">↻ 90°</button><button id="bDup">Dupliquer</button><button id="bDel" class="danger">Supprimer</button></div>
      <div class="row"><button id="bShape" class="big">Autre forme</button><button id="bMats" class="big">Autres matières</button></div>
      ${field('Taille', range('iS', it.scale || 1, .5, 2, .05, '×'))}
      ${field('Style', `<select id="iSty">${STYKEYS.map(k => `<option value="${k}" ${k === it.style ? 'selected' : ''}>${STY[k].n}</option>`).join('')}</select>`)}
      <h4>Matières, pièce par pièce</h4><div id="slots"></div>`;
    $('panelTitle').textContent = title; panel.innerHTML = h;
    const ch = fn => () => { fn(it); commit(); };
    $('bRotL').onclick = ch(i => i.rot = (i.rot || 0) + Math.PI / 12); $('bRotR').onclick = ch(i => i.rot = (i.rot || 0) - Math.PI / 12); $('bRot90').onclick = ch(i => i.rot = (i.rot || 0) - Math.PI / 2);
    $('bDup').onclick = duplicate; $('bDel').onclick = () => { removeEnt(s); commit(); };
    $('bShape').onclick = ch(i => { i.seed = newSeed(); i.mseed = i.mseed ?? newSeed(); });
    $('bMats').onclick = ch(i => { i.mseed = newSeed(); i.mats = {}; });
    $('iSty').onchange = e => { it.style = e.target.value; it.mats = {}; commit(); };
    bindRange('iS', (v, fin) => { it.scale = v; if (fin) commit(); else { rec.o.scale.setScalar(v); updateSelBox(); } });
    rows = Object.entries(slots || {}).map(([slot, inf]) => [slot, inf.key, inf.kind, k => { it.mats = it.mats || {}; it.mats[slot] = k; commit(true); sync(); }]);
    slotEditor($('slots'), rows); return;
  }
  if (s.t === 'wall') {
    const w = state.walls.find(x => x.id === s.id); if (!w) { sel = null; return refreshPanel(); }
    title = 'Mur · ' + wallLen(w).toFixed(2) + ' m';
    h = `${field('Hauteur', range('wH', w.h, 1, 8, .1, ' m'))}${field('Épaisseur', range('wT', w.th, .05, .6, .01, ' m'))}${field('Longueur', range('wL', wallLen(w), .3, 30, .05, ' m'))}
      <div class="row"><button id="bSwap">Inverser les faces</button><button id="bDel" class="danger">Supprimer</button></div><div id="slots"></div>`;
    $('panelTitle').textContent = title; panel.innerHTML = h;
    bindRange('wH', (v, f) => { w.h = v; if (f) commit(); }); bindRange('wT', (v, f) => { w.th = v; if (f) commit(); });
    bindRange('wL', (v, f) => { const L = wallLen(w), k = v / L; w.b = [w.a[0] + (w.b[0] - w.a[0]) * k, w.a[1] + (w.b[1] - w.a[1]) * k]; if (f) commit(); });
    $('bSwap').onclick = () => { [w.matA, w.matB] = [w.matB, w.matA]; commit(); }; $('bDel').onclick = () => { removeEnt(s); commit(); };
    slotEditor($('slots'), [['Face A', w.matA, 'paint', k => { w.matA = k; commit(true); sync(); }], ['Face B', w.matB, 'Murs', k => { w.matB = k; commit(true); sync(); }], ['Plinthes', w.base || 'c:#f4f1ea|0.5|0', 'paint', k => { w.base = k; commit(true); sync(); }]]);
    return;
  }
  if (s.t === 'opening') {
    const w = state.walls.find(x => x.id === s.id), o = w && w.ops.find(x => x.id === s.oid); if (!o) { sel = null; return refreshPanel(); }
    title = OPENINGS[o.kind].n;
    h = `${field('Largeur', range('oW', o.w, .4, Math.min(6, wallLen(w) - .1), .05, ' m'))}${field('Hauteur', range('oH', o.h, .3, w.h - .05, .05, ' m'))}${field('Allège', range('oS', o.sill, 0, w.h - .3, .05, ' m'))}${field('Position', range('oD', o.d, o.w / 2, wallLen(w) - o.w / 2, .05, ' m'))}
      ${field('Modèle', `<select id="oK">${Object.entries(OPENINGS).map(([k, x]) => `<option value="${k}" ${k === o.kind ? 'selected' : ''}>${x.n}</option>`).join('')}</select>`)}
      <div class="row"><button id="bVar">Autre dessin</button><button id="bDel" class="danger">Supprimer</button></div><div id="slots"></div>`;
    $('panelTitle').textContent = title; panel.innerHTML = h;
    const upd = (k) => (v, f) => { o[k] = v; if (f) commit(); };
    bindRange('oW', upd('w')); bindRange('oH', upd('h')); bindRange('oS', upd('sill')); bindRange('oD', upd('d'));
    $('oK').onchange = e => { o.kind = e.target.value; commit(); }; $('bVar').onclick = () => { o.seed = newSeed(); commit(); }; $('bDel').onclick = () => { removeEnt(s); commit(); };
    slotEditor($('slots'), [['Dormant', o.frame || 'c:#f2f2f0|0.45|0', 'met', k => { o.frame = k; commit(true); sync(); }], ['Ouvrant', o.leaf || o.frame || 'c:#f2f2f0|0.45|0', 'wood', k => { o.leaf = k; commit(true); sync(); }]]);
    return;
  }
  if (s.t === 'slab') {
    const sl = state.slabs.find(x => x.id === s.id); if (!sl) { sel = null; return refreshPanel(); }
    title = 'Sol · ' + Math.abs((sl.x1 - sl.x0) * (sl.z1 - sl.z0)).toFixed(1) + ' m²';
    h = `${field('Épaisseur', range('sT', sl.th, .02, .6, .01, ' m'))}<div class="row"><button id="bDel" class="danger">Supprimer</button></div><div id="mpk"></div>`;
    $('panelTitle').textContent = title; panel.innerHTML = h;
    bindRange('sT', (v, f) => { sl.th = v; if (f) commit(); }); $('bDel').onclick = () => { removeEnt(s); commit(); };
    mp.group = TEXI[sl.mat.split(/[:|]/)[1]]?.group || mp.group; matPicker($('mpk'), sl.mat, k => { sl.mat = k; commit(true); sync(); });
    return;
  }
  if (s.t === 'roof') {
    const R = state.roofs.find(x => x.id === s.id); if (!R) { sel = null; return refreshPanel(); }
    title = 'Toit';
    h = `${field('Forme', `<div class="seg">${Object.entries(ROOFTYPES).map(([k, n]) => `<button data-rt="${k}" aria-pressed="${R.type === k}">${n}</button>`).join('')}</div>`)}${field('Pente', range('rP', R.pitch, 10, 60, 1, '°'))}${field('Débord', range('rO', R.ov ?? .45, 0, 1.2, .05, ' m'))}${field('Hauteur des murs', range('rH', R.wallH || 3, 2, 8, .1, ' m'))}
      <div class="row"><button id="bDel" class="danger">Supprimer</button></div><div id="slots"></div>`;
    $('panelTitle').textContent = title; panel.innerHTML = h;
    panel.querySelectorAll('[data-rt]').forEach(b => b.onclick = () => { R.type = b.dataset.rt; commit(); });
    bindRange('rP', (v, f) => { R.pitch = v; if (f) commit(); }); bindRange('rO', (v, f) => { R.ov = v; if (f) commit(); }); bindRange('rH', (v, f) => { R.wallH = v; if (f) commit(); });
    $('bDel').onclick = () => { removeEnt(s); commit(); };
    slotEditor($('slots'), [['Couverture', R.mat, 'roof', k => { R.mat = k; commit(true); sync(); }], ['Pignons', R.gable || 'c:#f4f1ea|0.9|0', 'Murs', k => { R.gable = k; commit(true); sync(); }]]);
    return;
  }
  if (s.t === 'fence') {
    const F = state.fences.find(x => x.id === s.id); if (!F) { sel = null; return refreshPanel(); }
    title = 'Clôture · ' + Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]).toFixed(2) + ' m';
    h = `<div class="cards">${Object.entries(FENCES).map(([k, n]) => `<button class="opt" data-fs="${k}" aria-pressed="${F.style === k}">${n}</button>`).join('')}</div>${field('Hauteur', range('fH', F.h || 1.2, .3, 3, .05, ' m'))}<div class="row"><button id="bDel" class="danger">Supprimer</button></div><div id="slots"></div>`;
    $('panelTitle').textContent = title; panel.innerHTML = h;
    panel.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => { F.style = b.dataset.fs; delete F.mat; commit(); });
    bindRange('fH', (v, f) => { F.h = v; if (f) commit(); }); $('bDel').onclick = () => { removeEnt(s); commit(); };
    slotEditor($('slots'), [['Matière', F.mat || 't:hinoki_planks', 'wood', k => { F.mat = k; commit(true); sync(); }]]);
  }
}

// ---------- Catalogue infini ----------
let catCards = [], catObs, cardObs;
function catTypes() {
  if (ui.q) { const q = norm(ui.q); const ts = Object.values(GEN).filter(g => norm(g.name).includes(q) || norm(CATS.find(c => c[2].includes(g.type))[1]).includes(q)).map(g => g.type); return [...new Set(ts)]; }
  return CATS.find(c => c[0] === ui.cat)[2];
}
function renderCatalog() {
  $('panelTitle').textContent = 'Catalogue';
  panel.innerHTML = `<input id="catQ" type="search" placeholder="Chercher : lampe, canapé, palmier…" value="${esc(ui.q)}">
    <div class="cgroup"><span>Maison</span><div class="chips scroll">${CATS.slice(0, 10).map(c => `<button data-c="${c[0]}" aria-pressed="${!ui.q && ui.cat === c[0]}">${c[1]}</button>`).join('')}</div></div>
    <div class="cgroup"><span>Jardin</span><div class="chips scroll">${CATS.slice(10).map(c => `<button data-c="${c[0]}" aria-pressed="${!ui.q && ui.cat === c[0]}">${c[1]}</button>`).join('')}</div></div>
    <div class="chips scroll styles"><button data-s="" aria-pressed="${!ui.style}">Tous styles</button>${STYKEYS.map(k => `<button data-s="${k}" aria-pressed="${ui.style === k}">${STY[k].n}</button>`).join('')}</div>
    <div class="catbar"><span id="catCount"></span><button class="lnk" id="catShuffle">Nouvelles idées</button></div>
    <div id="catGrid" class="catgrid"></div><div id="catMore" class="more">Chargement de nouvelles pièces…</div>`;
  panel.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { ui.cat = b.dataset.c; ui.q = ''; renderCatalog(); });
  panel.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { ui.style = b.dataset.s; renderCatalog(); });
  $('catQ').oninput = e => { ui.q = e.target.value; clearTimeout(renderCatalog.t); renderCatalog.t = setTimeout(() => { const p = $('catQ').selectionStart; renderCatalog(); const q = $('catQ'); q.focus(); q.setSelectionRange(p, p); }, 250); };
  $('catShuffle').onclick = () => { ui.catSeed = newSeed(); renderCatalog(); };
  catCards = []; thumbQueue.length = 0;
  if (catObs) catObs.disconnect(); if (cardObs) cardObs.disconnect();
  cardObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { cardObs.unobserve(e.target); queueThumb(e.target); } }), { root: $('panelBody'), rootMargin: '300px' });
  catObs = new IntersectionObserver(es => { if (es[0].isIntersecting) moreCards(); }, { root: $('panelBody'), rootMargin: '600px' });
  catObs.observe($('catMore'));
  moreCards();
}
function moreCards() {
  const types = catTypes(), grid = $('catGrid'); if (!grid) return;
  if (!types.length) { grid.innerHTML = '<p class="small">Rien ne correspond. Essaie « lampe », « arbre », « table »…</p>'; return; }
  const r = rng(ui.catSeed + catCards.length * 7919 + types.length), frag = [];
  for (let i = 0; i < 16; i++) {
    const n = catCards.length, type = types[n % types.length], seed = Math.floor(r() * 2 ** 31), style = ui.style || STYKEYS[Math.floor(r() * STYKEYS.length)];
    const card = { type, seed, mseed: Math.floor(r() * 2 ** 31), style, n };
    catCards.push(card);
    frag.push(`<button class="card" data-n="${n}"><span class="ph"></span><b>${esc(GEN[type].name)}</b><small>« ${esc(modelName(seed))} » · ${esc(STY[style].n)}</small></button>`);
  }
  grid.insertAdjacentHTML('beforeend', frag.join(''));
  grid.querySelectorAll('.card:not([data-o])').forEach(c => { c.dataset.o = 1; cardObs.observe(c); c.onclick = () => { grid.querySelectorAll('.card').forEach(x => x.classList.toggle('on', x === c)); startPlacing(catCards[+c.dataset.n]); }; });
  $('catCount').textContent = catCards.length + ' modèles affichés · la liste continue';
}

// rendu des vignettes
const thumbR = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
thumbR.setPixelRatio(2); thumbR.setSize(240, 240); thumbR.outputEncoding = THREE.sRGBEncoding; thumbR.toneMapping = THREE.ACESFilmicToneMapping; thumbR.toneMappingExposure = 1.05;
const tScene = new THREE.Scene(), tCam = new THREE.PerspectiveCamera(30, 1, .05, 200);
tScene.add(new THREE.HemisphereLight('#ffffff', '#9a8a78', .7)); const tSun = new THREE.DirectionalLight('#fff3e2', 1.6); tSun.position.set(3, 5, 4); tScene.add(tSun);
const tPm = new THREE.PMREMGenerator(thumbR);
function thumbEnv() { skyHDR(t => { t.mapping = THREE.EquirectangularReflectionMapping; tScene.environment = tPm.fromEquirectangular(t).texture; }); }
const thumbQueue = []; let thumbBusy = false;
function queueThumb(el) { thumbQueue.push(el); if (!thumbBusy) runThumbs(); }
function texReady(g) { let ok = true; g.traverse(o => { if (o.isMesh) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { [m.map, m.normalMap].forEach(t => { if (t && !(t.image && (t.image.width || t.image.naturalWidth))) ok = false; }); }); } }); return ok; }
async function runThumbs() {
  thumbBusy = true;
  while (thumbQueue.length) {
    const el = thumbQueue.shift(); if (!el.isConnected) continue;
    const card = catCards[+el.dataset.n]; if (!card) continue;
    const it = { ...card, x: 0, y: 0, z: 0 }; const { g } = buildItem(it);
    const t0 = performance.now(); while (!texReady(g) && performance.now() - t0 < 2500) await new Promise(r => setTimeout(r, 60));
    tScene.add(g);
    const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const m = GEN[card.type].mount, R = Math.max(size.x, size.y, size.z) * .5 + .05, dist = R / Math.sin(tCam.fov * Math.PI / 360) * 1.05;
    const dir = m === 'wall' ? new THREE.Vector3(.35, .15, 1) : new THREE.Vector3(1, .75, 1.25); dir.normalize();
    tCam.position.copy(c).addScaledVector(dir, dist); tCam.lookAt(c); tCam.near = dist / 50; tCam.far = dist * 4; tCam.updateProjectionMatrix();
    thumbR.render(tScene, tCam); tScene.remove(g); disposeObj(g);
    const ph = el.querySelector('.ph'); if (ph) ph.style.backgroundImage = `url(${thumbR.domElement.toDataURL('image/png')})`; el.classList.add('ready');
    await new Promise(r => requestAnimationFrame(r));
  }
  thumbBusy = false;
}
onTexLoaded.add(() => { });

// ---------- Maison de démonstration ----------
function demoState() {
  const S = emptyState(); let n = 0; const id = () => 'd' + (n++);
  const IN = 'c:#f4f1ea|0.85|0', OUT = 't:white_plaster_02';
  const W = (a, b, ops = [], o = {}) => S.walls.push({ id: id(), a, b, lvl: 0, h: 3, th: .22, matA: o.A || IN, matB: o.B || OUT, ops: ops.map(x => ({ id: id(), seed: 7 + n, frame: x.f || 'c:#1c1c1c|0.5|0.7', w: OPENINGS[x.k].w, h: OPENINGS[x.k].h, sill: OPENINGS[x.k].sill, kind: x.k, d: x.d, ...x.o })) });
  // enveloppe 14 × 9 (x -7..7, z -4.5..4.5) – face A tournée vers l'intérieur
  W([7, 4.5], [-7, 4.5], [{ k: 'coulissante', d: 10.8 }, { k: 'porte_entree', d: 7.4, f: 't:black_walnut_veneer_01' }, { k: 'fenetre', d: 4.2 }, { k: 'fenetre', d: 1.7 }]);
  W([7, -4.5], [7, 4.5], [{ k: 'fenetre', d: 2.2 }, { k: 'fenetre', d: 8.1 }]);
  W([-7, -4.5], [7, -4.5], [{ k: 'baie', d: 2.7 }, { k: 'fenetre_haute', d: 6.6 }]);
  W([-7, 4.5], [-7, -4.5], [{ k: 'porte_fenetre', d: 4.5 }]);
  // cloisons
  S.walls.push({ id: id(), a: [2, -4.5], b: [2, 4.5], lvl: 0, h: 3, th: .12, matA: IN, matB: 'c:#5c7752|0.85|0', ops: [{ id: id(), kind: 'porte', w: .9, h: 2.1, sill: 0, d: 2.6, seed: 3, frame: 'c:#f2f2f0|0.45|0' }, { id: id(), kind: 'porte_vitree', w: .9, h: 2.1, sill: 0, d: 6.6, seed: 5, frame: 'c:#1c1c1c|0.5|0.7' }] });
  S.walls.push({ id: id(), a: [7, .4], b: [2, .4], lvl: 0, h: 3, th: .12, matA: 'c:#5c7752|0.85|0', matB: 't:rounded_square_tiled_wall|#dfe6d3', ops: [] });
  // sols
  S.slabs.push({ id: id(), x0: -7, z0: -4.5, x1: 2, z1: 4.5, lvl: 0, mat: 't:herringbone_parquet', th: .06 });
  S.slabs.push({ id: id(), x0: 2, z0: -4.5, x1: 7, z1: .4, lvl: 0, mat: 't:wood_floor', th: .06 });
  S.slabs.push({ id: id(), x0: 2, z0: .4, x1: 7, z1: 4.5, lvl: 0, mat: 't:terrazzo_tiles', th: .06 });
  S.slabs.push({ id: id(), x0: -7, z0: 4.5, x1: 1, z1: 8.5, lvl: 0, mat: 't:wood_floor_deck', th: .05 });
  S.slabs.push({ id: id(), x0: -1, z0: 8.5, x1: .2, z1: 18, lvl: 0, mat: 't:gravel', th: .03 });
  S.slabs.push({ id: id(), x0: -15, z0: 9, x1: -2, z1: 17.5, lvl: 0, mat: 't:patio_tiles', th: .04 });
  S.roofs.push({ id: id(), x0: -7.1, z0: -4.6, x1: 7.1, z1: 4.6, lvl: 0, type: 'quatre', mat: 't:grey_roof_tiles', pitch: 28, ov: .55, wallH: 3 });
  // clôtures & haies
  S.fences.push({ id: id(), a: [-18, 18.5], b: [-1.2, 18.5], lvl: 0, style: 'lattes', h: 1.3 });
  S.fences.push({ id: id(), a: [.4, 18.5], b: [18, 18.5], lvl: 0, style: 'lattes', h: 1.3 });
  S.fences.push({ id: id(), a: [18, 18.5], b: [18, -14], lvl: 0, style: 'haie', h: 1.7 });
  S.fences.push({ id: id(), a: [-18, -14], b: [-18, 18.5], lvl: 0, style: 'haie', h: 1.7 });
  S.fences.push({ id: id(), a: [-18, -14], b: [18, -14], lvl: 0, style: 'muret', h: .9 });
  const I = (type, x, z, rot, seed, style, y = .06, extra = {}) => S.items.push({ id: id(), type, x, y, z, rot, seed, mseed: seed * 3 + 1, style, lvl: 0, ...extra });
  // séjour
  I('tapis', -3.6, -.2, 0, 11, 'moderne', .06, { mats: { Motif: 'rug:5531' } });
  I('canape', -3.6, 1.3, Math.PI, 2024, 'moderne', .06, { mats: { Tissu: 't:velour_velvet|#c9bfae' } });
  I('table_basse', -3.6, -.2, 0, 88, 'moderne', .07, { mats: { Plateau: 't:marble_01' } });
  I('fauteuil', -5.6, -.6, Math.PI / 2.2, 301, 'scandinave', .06, { mats: { Tissu: 't:brown_leather' } });
  I('fauteuil', -1.7, -1.4, -Math.PI / 1.8, 302, 'luxe', .06);
  I('lampadaire', -5.9, 2.4, 0, 912, 'moderne'); I('plante', -6.4, -3.8, 0, 1234, 'boheme'); I('plante', 1.4, 3.9, 0, 77, 'scandinave');
  I('table', -.6, 2.2, Math.PI / 2, 4100, 'scandinave', .06, { mats: { Plateau: 't:white_oak_veneer' } });
  [[-1.25, 1.6], [-1.25, 2.8], [.05, 1.6], [.05, 2.8]].forEach(([x, z]) => I('chaise', x, z, x < -.6 ? Math.PI / 2 : -Math.PI / 2, 5150, 'scandinave'));
  I('suspension', -.6, 2.2, 0, 333, 'moderne', 2.8);
  I('cuisine_bas', -.3, -4.08, 0, 640, 'moderne', .06, { mats: { 'Façades': 'c:#34503a|0.4|0', 'Plan de travail': 't:marble_01', 'Poignées': 'c:#c9a45c|0.28|1' } });
  I('ilot', -.3, -2.3, 0, 1777, 'moderne', .06, { mats: { Caisson: 'c:#34503a|0.4|0', Plan: 't:marble_01' } });
  I('etagere', -6.62, 2.9, Math.PI / 2, 9001, 'japandi'); I('cheminee', -6.89, -2.4, Math.PI / 2, 61, 'luxe', 0);
  I('tableau', 1.93, -.9, -Math.PI / 2, 222, 'moderne', 0);
  // chambre
  I('lit', 4.5, -3.3, 0, 3131, 'japandi', .06, { mats: { Couette: 't:rough_linen|#e9e4da' } }); I('chevet', 3.1, -4.15, 0, 7, 'japandi'); I('chevet', 5.9, -4.15, 0, 7, 'japandi');
  I('lampe', 3.1, -4.15, 0, 5, 'japandi', .66); I('tapis', 4.5, -2.1, 0, 81, 'japandi'); I('tableau', 4.5, -4.39, 0, 909, 'japandi', .4);
  I('armoire', 6.6, -.7, -Math.PI / 2, 404, 'japandi'); I('plante', 2.5, -.2, 0, 31, 'japandi');
  // salle de bain
  I('baignoire', 4.8, 3.9, 0, 51, 'luxe'); I('lavabo', 6.62, 1.6, -Math.PI / 2, 52, 'luxe'); I('miroir', 6.89, 1.6, -Math.PI / 2, 53, 'luxe', 0); I('wc', 2.5, 1.3, Math.PI / 2, 54, 'luxe');
  // terrasse & jardin
  I('pergola', -3.6, 6.5, 0, 66, 'japandi', .05, { mats: { Structure: 't:hinoki_planks' } });
  I('table_jardin', -4.4, 6.6, 0, 700, 'scandinave', .05); I('salon_jardin', -.6, 7.4, Math.PI, 812, 'boheme', .05);
  I('piscine', -8.4, 12.4, 0, 4242, 'moderne', .04); I('transat', -12, 16.1, Math.PI, 1, 'moderne', .04); I('transat', -10.8, 16.1, Math.PI, 1, 'moderne', .04); I('parasol', -14, 16, 0, 71, 'moderne', .04);
  I('arbre', -15, 4, 0, 13, 'moderne', 0); I('arbre', 13.5, 10, 0, 99, 'moderne', 0); I('olivier', 4.5, 11, 0, 17, 'moderne', 0); I('palmier', -16.5, 10, 0, 5, 'moderne', 0);
  I('bouleau', -13, -9, 0, 3, 'moderne', 0); I('conifere', 13, -10, 0, 21, 'moderne', 0); I('conifere', 15.5, -7, 0, 22, 'moderne', 0); I('arbre_fleurs', 10.5, 15, 0, 8, 'moderne', 0);
  I('massif', 4.5, 5.6, 0, 2, 'moderne', 0); I('buisson', 1.8, 5.5, 0, 19, 'moderne', 0); I('buisson', 7.9, 5.2, 0, 29, 'moderne', 0); I('buisson', 8, -1, 0, 39, 'moderne', 0);
  I('graminees', 1.6, 9.5, 0, 4, 'moderne', 0); I('graminees', -2.6, 18, 0, 6, 'moderne', 0);
  [[-1.5, 11], [.7, 11], [-1.5, 15], [.7, 15]].forEach(([x, z]) => I('borne', x, z, 0, 1, 'moderne', 0));
  I('potager', 11, 1, Math.PI / 2, 3, 'rustique', 0); I('bassin', 9.5, -6, 0, 77, 'moderne', 0); I('banc', 12.5, 4.5, -Math.PI / 2, 9, 'rustique', 0); I('lanterne', 2.8, 8.8, 0, 3, 'moderne', 0); I('pas', 9.5, 8, 0, 5, 'moderne', 0);
  return S;
}
function settle() {
  const dn = new THREE.Vector3(0, -1, 0);
  for (const it of state.items) { if (GEN[it.type].mount !== 'floor') continue; const rec = objs.get(it.id); if (!rec) continue;
    ray.set(new THREE.Vector3(it.x, it.y + 1.2, it.z), dn);
    const h = ray.intersectObjects([world, ground], true).find(h => { const e = entOf(h.object); return e && e.root !== rec.o && e.ent.t !== 'roof' && h.face && h.face.normal.clone().transformDirection(h.object.matrixWorld).y > .5; });
    if (h) { it.y = h.point.y; rec.o.position.y = it.y; rec.o.updateMatrixWorld(true); } }
  sync();
}
function focusHouse() { controls.target.set(-1.5, 1.4, 3.5); camera.position.set(-19.5, 8.6, 21.5); }

// ---------- Démarrage ----------
function start(data) {
  let saved = null; try { saved = JSON.parse(localStorage.getItem('maisonInfinie.v1')); const u = JSON.parse(localStorage.getItem('maisonInfinie.ui') || 'null'); if (u) Object.assign(ui, { hour: u.hour ?? ui.hour }); } catch (e) { }
  const fresh = !((data && data.state) || saved);
  state = (data && data.state) || saved || demoState();
  state = Object.assign(emptyState(), state);
  if (fresh) { sync(); world.updateMatrixWorld(true); settle(); }
  $('hour').value = ui.hour;
  hist = [JSON.stringify(state)]; hidx = 0; updUndo();
  applyQuality(); sync(); applyTime(); focusHouse(); setTool('select'); setView('3d');
  requestAnimationFrame(frame);
  setTimeout(() => $('intro') && $('intro').classList.add('gone'), 400);
}
window.claude?.hot?.snapshot(() => ({ state }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
