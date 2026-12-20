// ===== Dérapage — le jeu : rendu, caméra, commandes, effets, score, garage =====
'use strict';
(() => {
  const $ = s => document.querySelector(s);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const DEG = Math.PI / 180;
  const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

  /* ---------- sauvegarde ---------- */
  const SAVE = 'derapage-v1';
  let ST = { sel: 0, cu: {}, set: { q: isTouch ? 'moyenne' : 'haute', vol: .8, steer: 'fleches', cam: 0, units: 'kmh', assistHud: true }, sky: 'dore', spawn: 'piste', best: 0, total: 0 };
  try { const s = JSON.parse(localStorage.getItem(SAVE)); if (s) ST = Object.assign(ST, s, { set: Object.assign(ST.set, s.set || {}) }) } catch (e) { }
  let saveT = 0; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(SAVE, JSON.stringify(ST)) } catch (e) { } }, 250) };
  const CL = CARS.list;
  if (!CL[ST.sel]) ST.sel = 0;
  function CU(i) {
    const c = CL[i];
    const d = { paint: c.paint, fin: c.fin, rim: c.sh.rim || 'cinq', rimC: c.sh.rimC || 'argent', cal: c.sh.cal || '#b8131a', wing: c.sh.spoiler || 'none', wide: false, plate: 'DR-1FT', rimIn: c.sh.rimIn, tune: {}, preset: 'origine' };
    if (!ST.cu[i]) ST.cu[i] = d; else for (const k in d) if (ST.cu[i][k] === undefined) ST.cu[i][k] = d[k];
    return ST.cu[i];
  }

  /* ---------- rendu ---------- */
  const canvas = $('#c');
  const RD = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  RD.physicallyCorrectLights = true;
  RD.shadowMap.enabled = true; RD.shadowMap.type = THREE.PCFSoftShadowMap; RD.shadowMap.autoUpdate = true;
  const gl2 = RD.capabilities.isWebGL2;
  const S = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(60, 1, .12, 9000);
  const FX = makeFX(RD);
  const QUAL = {
    ultra: { pr: 2, sh: 4096, ao: true, bloom: true, grass: 14000, fx: true, q: 2 },
    haute: { pr: 1.5, sh: 2048, ao: false, bloom: true, grass: 9000, fx: true, q: 2 },
    moyenne: { pr: 1.1, sh: 2048, ao: false, bloom: true, grass: 5000, fx: true, q: 1 },
    basse: { pr: .85, sh: 1024, ao: false, bloom: false, grass: 2500, fx: false, q: 1 }
  };
  let Qs = QUAL[ST.set.q] || QUAL.haute, PR = Math.min(devicePixelRatio || 1, Qs.pr), PRmax = PR;
  function resize() {
    const w = innerWidth, h = innerHeight;
    RD.setPixelRatio(PR); RD.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    FX.setSize(w * PR, h * PR);
  }
  addEventListener('resize', resize);

  /* ---------- lumière ---------- */
  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true; sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
  S.add(sun); S.add(sun.target);
  const fillHemi = new THREE.HemisphereLight(0xbcd3ff, 0x4a4030, 0); S.add(fillHemi);
  function setShadow(size) {
    sun.shadow.mapSize.set(size, size); const c = sun.shadow.camera; c.left = -34; c.right = 34; c.top = 34; c.bottom = -34; c.near = 1; c.far = 400; c.updateProjectionMatrix();
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null }
  }
  setShadow(Qs.sh);

  /* ---------- chargement ---------- */
  const LM = new THREE.LoadingManager();
  let loadN = 0, loadD = 0;
  LM.onProgress = (u, l, t) => { $('#lbar').style.width = (l / t * 100).toFixed(0) + '%' };
  const TL = new THREE.TextureLoader(LM);
  const pmrem = new THREE.PMREMGenerator(RD);
  let SKY = null, skyInfo = null, SKIES = null;
  const ENV = {};
  // ciel : fond photographié + éclairage de l'image HDR (le soleil est retiré de l'image et rendu par la lumière directionnelle)
  function loadSky(k, cb) {
    const info = SKIES[k];
    if (ENV[k]) return cb(ENV[k]);
    new THREE.RGBELoader().setDataType(THREE.FloatType).load('env/env_' + k + '.hdr', t => {
      const im = t.image, d = im.data, w = im.width, h = im.height;
      // seuil : le disque solaire
      let lmax = 0; for (let i = 0; i < w * h; i++) { const l = d[i * 4] * .2126 + d[i * 4 + 1] * .7152 + d[i * 4 + 2] * .0722; if (l > lmax) lmax = l }
      const th = Math.max(12, lmax * .02);
      let E = 0; const dir = new THREE.Vector3(), col = new THREE.Vector3(), sd = new THREE.Vector3();
      for (let j = 0; j < h; j++) {
        const el = (.5 - (j + .5) / h) * Math.PI, dOm = (2 * Math.PI / w) * (Math.PI / h) * Math.cos(el);
        for (let i = 0; i < w; i++) {
          const p = (j * w + i) * 4, r = d[p], g = d[p + 1], b = d[p + 2], l = r * .2126 + g * .7152 + b * .0722;
          if (l <= th) continue;
          const k2 = (l - th) / l;
          const er = r * k2, eg = g * k2, eb = b * k2;
          d[p] -= er; d[p + 1] -= eg; d[p + 2] -= eb;
          const ex = (er * .2126 + eg * .7152 + eb * .0722) * dOm;
          E += ex; col.x += er * dOm; col.y += eg * dOm; col.z += eb * dOm;
          const ph = ((i + .5) / w - .5) * 2 * Math.PI;
          dir.set(Math.cos(ph) * Math.cos(el), Math.sin(el), Math.sin(ph) * Math.cos(el));
          sd.addScaledVector(dir, ex);
        }
      }
      t.needsUpdate = true;
      t.mapping = THREE.EquirectangularReflectionMapping;
      const env = pmrem.fromEquirectangular(t).texture; t.dispose();
      if (sd.lengthSq() < 1e-9) sd.set(Math.cos(info.az - Math.PI) * Math.cos(info.el), Math.sin(info.el), Math.sin(info.az - Math.PI) * Math.cos(info.el));
      sd.normalize();
      const m = Math.max(col.x, col.y, col.z) || 1;
      ENV[k] = { env, E, dir: sd, col: new THREE.Color(col.x / m, col.y / m, col.z / m) };
      cb(ENV[k]);
    });
  }
  // couleur de la brume : ligne d'horizon de l'image du ciel
  function hazeFrom(img, info) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.drawImage(img, 0, 0, 256, 64);
    const yy = Math.floor(64 * (1 - (.5 / info.rows) * 0 - .02 / info.rows)) - 3;
    const row = Math.floor(64 * ((Math.PI / 2 - .03) / (Math.PI * info.rows)));
    const dta = g.getImageData(0, Math.min(63, row), 256, 1).data;
    let r = 0, gg = 0, b = 0; for (let i = 0; i < 256; i++) { r += dta[i * 4]; gg += dta[i * 4 + 1]; b += dta[i * 4 + 2] }
    const col = new THREE.Color(r / 256 / 255, gg / 256 / 255, b / 256 / 255).convertSRGBToLinear().multiplyScalar(info.K);
    return col;
  }
  let skyKey = null;
  function applySky(k, cb) {
    const info = SKIES[k];
    loadSky(k, E => {
      skyKey = k; ST.sky = k; save();
      S.environment = E.env;
      if (SKY) { S.remove(SKY); SKY.material.uniforms.t.value.dispose() }
      SKY = WORLD.skyDome('env/ciel_' + k + '.jpg', info); S.add(SKY);
      const img = new Image(); img.onload = () => { const hz = hazeFrom(img, info); SKY.material.uniforms.haze.value.copy(hz); S.fog.color.copy(hz) }; img.src = 'env/ciel_' + k + '.jpg';
      sun.color.copy(E.col); sun.intensity = E.E;
      sunDir.copy(E.dir);
      night = k === 'soir' ? 1 : 0;
      S.fog = S.fog || new THREE.Fog(0xaabbcc, 200, 4200);
      S.fog.near = k === 'soir' ? 120 : 250; S.fog.far = k === 'soir' ? 3000 : 4800;
      FX.exposure = k === 'jour' ? .62 : k === 'dore' ? .6 : .5;
      fillHemi.intensity = k === 'soir' ? .15 : 0;
      if (V) carLights();
      cb && cb();
    });
  }
  const sunDir = new THREE.Vector3(0, 1, 0);
  let night = 0;

  /* ---------- état ---------- */
  let mode = 'load'; // load, menu, garage, drive, pause
  let CAR = null, V = null, P = null, C = null;
  const carRoot = new THREE.Group(); S.add(carRoot);
  const prevPos = new THREE.Vector3(), prevQ = new THREE.Quaternion();
  let offY = 0, offZ = 0;
  let headSpot = null;
  let buisson = null;

  /* ---------- voiture : visuel + physique ---------- */
  function visual() {
    if (V) { carRoot.remove(V.root); V.dispose() }
    const cu = CU(ST.sel);
    V = BODY.build(CAR, cu);
    V.root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } });
    carRoot.add(V.root);
    // ombre de contact sous la caisse
    const sc = document.createElement('canvas'); sc.width = sc.height = 128; const g = sc.getContext('2d');
    const rg = g.createRadialGradient(64, 64, 4, 64, 64, 64); rg.addColorStop(0, 'rgba(0,0,0,.75)'); rg.addColorStop(.55, 'rgba(0,0,0,.45)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    const st = new THREE.CanvasTexture(sc);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(V.G.W2 * 2.5, V.G.L * 1.12), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, opacity: .8 }));
    sh.rotation.x = -Math.PI / 2; sh.position.set(0, .03, (V.G.xF + V.G.xR) / 2); sh.renderOrder = 2; V.root.add(sh); V.shadow = sh;
    carLights();
    $('#cnB').textContent = CAR.brand + ' ' + CAR.name;
    $('#cnS').textContent = `${CAR.year} · ${Math.round(CAR.hp * (cu.tune.power || 100) / 100)} ch · ${CAR.drive === 'RWD' ? 'propulsion' : CAR.drive === 'AWD' ? 'intégrale' : 'traction'} · ${CAR.spec.motor}`;
  }
  function carLights() {
    if (!V) return;
    V.headMat.emissiveIntensity = night ? 8 : .8;
    V.tailMat.emissiveIntensity = night ? 2.5 : .6;
    if (night && !headSpot) {
      headSpot = new THREE.SpotLight(0xfff4e0, 180, 120, .5, .5, 1.4); headSpot.castShadow = false;
      carRoot.add(headSpot); carRoot.add(headSpot.target);
    }
    if (headSpot) { headSpot.visible = !!night; headSpot.position.set(0, .7, 1.8); headSpot.target.position.set(0, -.5, 30) }
  }
  function physics() {
    const cu = CU(ST.sel);
    P = buildParams(CAR.spec, cu.tune);
    const keep = C ? { pos: C.pos.clone(), q: C.q.clone() } : null;
    C = makeCar(P);
    if (keep) { C.pos.copy(keep.pos); C.q.copy(keep.q); C.wh.forEach((w, i) => { w.comp = P.sag[P.wheels[i].ax] }) }
    // décalage entre le repère physique (centre de gravité) et la carrosserie (sol, milieu)
    const sag = (P.sag[0] + P.sag[1]) / 2;
    // calcul direct : sol au repos dans le repère de la caisse
    offY = (P.wheels[0].y - (P.rest - P.sag[0])) - P.R;
    offZ = P.a - V.G.xa;
    V.root.position.set(0, offY, offZ);
  }
  function selectCar(i) {
    ST.sel = i; CAR = CL[i]; save();
    visual(); physics();
  }
  function place(k) {
    const sp = k === 'here' && C ? null : WORLD.spawn(k || ST.spawn);
    if (sp) placeCar(C, sp.x, sp.z, sp.yaw, WORLD.ground);
    prevPos.copy(C.pos); prevQ.copy(C.q);
    resetFx();
  }
  // replacer sur la piste, au plus près, dans le sens de la course
  function recover() {
    const q = WORLD.query(C.pos.x, C.pos.z);
    if (WORLD.inPad(C.pos.x, C.pos.z)) { const f = new THREE.Vector3(0, 0, 1).applyQuaternion(C.q); placeCar(C, C.pos.x, C.pos.z, Math.atan2(f.x, f.z), WORLD.ground) }
    else if (q.i >= 0) { const T = WORLD.T, i = q.i; placeCar(C, T.px[i], T.pz[i], Math.atan2(T.tx[i], T.tz[i]), WORLD.ground) }
    else place();
    prevPos.copy(C.pos); prevQ.copy(C.q); DS.chain = 0; DS.mult = 1;
  }

  /* ---------- commandes ---------- */
  const keys = {};
  const IN = { thr: 0, brk: 0, steer: 0, hb: 0, up: 0, down: 0, analog: false };
  const TB = { l: 0, r: 0, gas: 0, brk: 0, hb: 0, wheel: 0, wheelOn: false };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    keys[e.code] = 1;
    if (mode === 'drive') {
      if (e.code === 'KeyC') nextCam();
      if (e.code === 'KeyR') recover();
      if (e.code === 'Escape' || e.code === 'KeyP') pause(true);
      if (e.code === 'KeyE' || e.code === 'ShiftLeft') IN.upQ = 1;
      if (e.code === 'KeyA' || e.code === 'ControlLeft') IN.downQ = 1;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    } else if (mode === 'pause' && e.code === 'Escape') pause(false);
  });
  addEventListener('keyup', e => { keys[e.code] = 0 });
  addEventListener('blur', () => { for (const k in keys) keys[k] = 0 });
  let kbSteer = 0, padPrev = {};
  function readInput(dt) {
    const k = c => keys[c] ? 1 : 0;
    let thr = Math.max(k('ArrowUp'), k('KeyW'), k('KeyZ'), TB.gas);
    let brk = Math.max(k('ArrowDown'), k('KeyS'), TB.brk);
    let hb = Math.max(k('Space'), TB.hb);
    const left = Math.max(k('ArrowLeft'), k('KeyQ'), TB.l), right = Math.max(k('ArrowRight'), k('KeyD'), TB.r);
    let target = left - right, analog = false, steer;
    // rampe clavier : progressive, retour plus rapide
    const rate = (Math.sign(target) !== Math.sign(kbSteer) && kbSteer !== 0) || target === 0 ? 7 : 4.2;
    kbSteer += clamp(target - kbSteer, -rate * dt, rate * dt);
    steer = kbSteer;
    if (TB.wheelOn) { steer = TB.wheel; analog = true }
    // manette
    const gps = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of gps) {
      if (!gp || !gp.connected) continue;
      const ax = gp.axes[0] || 0, dz = .08;
      if (Math.abs(ax) > dz) { const v = (Math.abs(ax) - dz) / (1 - dz) * Math.sign(ax); steer = -Math.sign(v) * Math.pow(Math.abs(v), 1.4); analog = true }
      const b = i => gp.buttons[i] ? gp.buttons[i].value || (gp.buttons[i].pressed ? 1 : 0) : 0;
      thr = Math.max(thr, b(7)); brk = Math.max(brk, b(6)); hb = Math.max(hb, b(0), b(2));
      const pr = i => b(i) > .5 && !padPrev[i];
      if (mode === 'drive') { if (pr(5)) IN.upQ = 1; if (pr(4)) IN.downQ = 1; if (pr(3)) nextCam(); if (pr(9)) pause(true); if (pr(8)) recover() }
      else if (mode === 'pause' && pr(9)) pause(false);
      for (let i = 0; i < gp.buttons.length; i++) padPrev[i] = b(i) > .5;
    }
    IN.thr = thr; IN.brk = brk; IN.hb = hb; IN.steer = clamp(steer, -1, 1); IN.analog = analog;
    IN.up = IN.upQ || 0; IN.down = IN.downQ || 0; IN.upQ = 0; IN.downQ = 0;
  }
  // tactile
  function hold(id, key) {
    const el = $(id);
    const on = e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId) } catch (_) { } TB[key] = 1; el.classList.add('on'); AUDIO.resume() };
    const off = () => { TB[key] = 0; el.classList.remove('on') };
    el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('lostpointercapture', off);
  }
  hold('#tL', 'l'); hold('#tR', 'r'); hold('#tGas', 'gas'); hold('#tBrk', 'brk'); hold('#tHb', 'hb');
  $('#tUp').addEventListener('pointerdown', e => { e.preventDefault(); IN.upQ = 1 });
  $('#tDn').addEventListener('pointerdown', e => { e.preventDefault(); IN.downQ = 1 });
  {
    const wl = $('#tWheel'), knob = wl.querySelector('i');
    let id = null, x0 = 0;
    wl.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; try { wl.setPointerCapture(id) } catch (_) { } const r = wl.getBoundingClientRect(); x0 = r.left + r.width / 2; TB.wheelOn = true; move(e); AUDIO.resume() });
    const move = e => { if (e.pointerId !== id) return; const v = clamp((e.clientX - x0) / 75, -1, 1); TB.wheel = -v; knob.style.transform = `translateX(${v * 70}px)` };
    wl.addEventListener('pointermove', move);
    const up = e => { if (e.pointerId !== id) return; id = null; TB.wheel = 0; TB.wheelOn = false; knob.style.transform = '' };
    wl.addEventListener('pointerup', up); wl.addEventListener('pointercancel', up);
  }
  function touchLayout() {
    const show = isTouch && mode === 'drive';
    $('#touch').classList.toggle('hide', !show);
    const wheel = ST.set.steer === 'volant';
    $('#tL').classList.toggle('hide', wheel); $('#tR').classList.toggle('hide', wheel); $('#tWheel').classList.toggle('hide', !wheel);
    const manu = P && !P.auto; $('#tUp').classList.toggle('hide', !manu); $('#tDn').classList.toggle('hide', !manu);
  }

  /* ---------- caméra ---------- */
  const CAMS = [{ n: 'Poursuite', d: 6.3, h: 2.0 }, { n: 'Poursuite loin', d: 9, h: 2.9 }, { n: 'Capot' }, { n: 'Pare-chocs' }, { n: 'Hélico', d: 16, h: 9 }];
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camDir = new THREE.Vector3(0, 0, 1);
  let camInit = true;
  function nextCam() { ST.set.cam = (ST.set.cam + 1) % CAMS.length; save(); camInit = true; flash(CAMS[ST.set.cam].n) }
  const _f = new THREE.Vector3(), _v = new THREE.Vector3(), _t = new THREE.Vector3(), _u = new THREE.Vector3(0, 1, 0);
  function updateCam(dt, rp, rq) {
    const cm = CAMS[ST.set.cam];
    _f.set(0, 0, 1).applyQuaternion(rq); _f.y = 0; _f.normalize();
    _v.copy(C.vel); _v.y = 0;
    const sp = _v.length();
    if (cm.d) {
      // la caméra suit un mélange de l'axe de la voiture et de sa trajectoire : en drift, on voit la voiture de côté
      let want = _f.clone();
      if (sp > 3 && C.fwdSpeed > -1) { _v.normalize(); want.lerp(_v, clamp((sp - 3) / 8, 0, 1) * .62).normalize() }
      const k = 1 - Math.exp(-dt * (camInit ? 1e3 : 4.5));
      camDir.lerp(want, k).normalize();
      const d = cm.d + clamp(sp * .03, 0, 1.8), h = cm.h + clamp(sp * .008, 0, .5);
      _t.copy(rp).addScaledVector(camDir, -d); _t.y = rp.y + h;
      const gh = WORLD.ground(_t.x, _t.z).h + .5; if (_t.y < gh) _t.y = gh;
      const kp = 1 - Math.exp(-dt * (camInit ? 1e3 : 9));
      camPos.lerp(_t, kp);
      camLook.copy(rp).addScaledVector(camDir, 2.2); camLook.y = rp.y + .75 + (cm.h > 5 ? -1 : 0);
      cam.position.copy(camPos); cam.lookAt(camLook);
      cam.fov = lerp(cam.fov, 58 + clamp(sp * .22, 0, 16), 1 - Math.exp(-dt * 3));
    } else {
      // caméras embarquées
      const G = V.G;
      const loc = ST.set.cam === 2 ? new THREE.Vector3(0, G.zh + .12 + offY, G.xw0 - .1 + offZ) : new THREE.Vector3(0, .55 + offY, G.xF + .05 + offZ);
      cam.position.copy(loc.applyQuaternion(rq).add(rp));
      _t.set(0, 0, 30).applyQuaternion(rq).add(cam.position); _t.y -= ST.set.cam === 2 ? .8 : .2;
      cam.up.set(0, 1, 0).lerp(_u.set(0, 1, 0).applyQuaternion(rq), .6);
      cam.lookAt(_t); cam.up.set(0, 1, 0);
      cam.fov = lerp(cam.fov, 66 + clamp(sp * .15, 0, 12), 1 - Math.exp(-dt * 3));
    }
    camInit = false;
    cam.updateProjectionMatrix();
  }

  /* ---------- fumée ---------- */
  const SMK = { n: 700, i: 0, list: [] };
  function smokeInit() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    for (let k = 0; k < 26; k++) { const x = 64 + (Math.random() - .5) * 46, y = 64 + (Math.random() - .5) * 46, r = 14 + Math.random() * 26; const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, 'rgba(255,255,255,.22)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128) }
    const t = new THREE.CanvasTexture(c);
    const geo = new THREE.InstancedBufferGeometry(); const base = new THREE.PlaneGeometry(1, 1);
    geo.index = base.index; geo.attributes.position = base.attributes.position; geo.attributes.uv = base.attributes.uv;
    const n = SMK.n;
    SMK.pos = new Float32Array(n * 3); SMK.dat = new Float32Array(n * 4); // taille, opacité, rotation, teinte
    geo.setAttribute('iPos', new THREE.InstancedBufferAttribute(SMK.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('iDat', new THREE.InstancedBufferAttribute(SMK.dat, 4).setUsage(THREE.DynamicDrawUsage));
    geo.instanceCount = n;
    const m = new THREE.ShaderMaterial({
      uniforms: { t: { value: t }, uSun: { value: new THREE.Color(1, 1, 1) }, uAmb: { value: new THREE.Color(.5, .55, .6) }, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 } },
      vertexShader: `attribute vec3 iPos; attribute vec4 iDat; varying vec2 vUv; varying float vA; varying float vTint; varying float vFog;
        uniform float fogNear, fogFar;
        void main(){ vUv = uv; vA = iDat.y; vTint = iDat.w;
          vec4 mv = modelViewMatrix * vec4(iPos, 1.0);
          float c = cos(iDat.z), s = sin(iDat.z);
          vec2 p = mat2(c, -s, s, c) * position.xy * iDat.x;
          mv.xy += p; vFog = smoothstep(fogNear, fogFar, -mv.z);
          gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D t; uniform vec3 uSun, uAmb, fogColor; varying vec2 vUv; varying float vA; varying float vTint; varying float vFog;
        void main(){ vec4 c = texture2D(t, vUv); vec3 base = mix(vec3(.92, .92, .9), vec3(.55, .45, .33), vTint);
          vec3 col = base * (uAmb * (.75 + .25 * vUv.y) + uSun * (.3 + .7 * vUv.y));
          col = mix(col, fogColor, vFog);
          gl_FragColor = vec4(col, c.a * vA); }`,
      transparent: true, depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 3;
    S.add(mesh); SMK.mesh = mesh; SMK.m = m;
    for (let i = 0; i < n; i++) SMK.list.push({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, l: 1, s0: .5, s1: 3, a: .3, r: 0, vr: 0, tint: 0 });
  }
  function puff(x, y, z, vx, vz, amt, tint) {
    const p = SMK.list[SMK.i]; SMK.i = (SMK.i + 1) % SMK.n;
    p.on = true; p.x = x + (Math.random() - .5) * .4; p.y = y + .25; p.z = z + (Math.random() - .5) * .4;
    p.vx = vx * .22 + (Math.random() - .5) * 1.4; p.vz = vz * .22 + (Math.random() - .5) * 1.4; p.vy = .35 + Math.random() * .6;
    p.t = 0; p.l = tint ? 1.3 + Math.random() : 2.4 + Math.random() * 1.6; p.s0 = .5 + Math.random() * .4; p.s1 = (tint ? 2.4 : 4.2) + Math.random() * 2.2;
    p.a = Math.min(.85, .25 + amt * .5); p.r = Math.random() * 6.28; p.vr = (Math.random() - .5) * .8; p.tint = tint;
  }
  function smokeUpdate(dt) {
    const L = SMK.list, pos = SMK.pos, dat = SMK.dat;
    for (let i = 0; i < SMK.n; i++) {
      const p = L[i];
      if (!p.on) { dat[i * 4 + 1] = 0; dat[i * 4] = 0; continue }
      p.t += dt; const k = p.t / p.l;
      if (k >= 1) { p.on = false; dat[i * 4 + 1] = 0; dat[i * 4] = 0; continue }
      const dr = Math.exp(-dt * 1.2); p.vx *= dr; p.vz *= dr; p.vy = p.vy * Math.exp(-dt * .5) + dt * .15;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.vr * dt;
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
      dat[i * 4] = lerp(p.s0, p.s1, 1 - (1 - k) * (1 - k));
      dat[i * 4 + 1] = p.a * Math.min(1, p.t * 6) * Math.pow(1 - k, 1.6);
      dat[i * 4 + 2] = p.r; dat[i * 4 + 3] = p.tint;
    }
    const g = SMK.mesh.geometry; g.attributes.iPos.needsUpdate = true; g.attributes.iDat.needsUpdate = true;
    const u = SMK.m.uniforms; u.uSun.value.copy(sun.color).multiplyScalar(sun.intensity / Math.PI * .75); if (S.fog) u.uAmb.value.copy(S.fog.color).multiplyScalar(.85);
    if (S.fog) { u.fogColor.value.copy(S.fog.color); u.fogNear.value = S.fog.near; u.fogFar.value = S.fog.far }
  }

  /* ---------- traces de pneus ---------- */
  const SK = { n: 6000, i: 0, last: [null, null, null, null] };
  function skidInit() {
    const n = SK.n;
    SK.pos = new Float32Array(n * 4 * 3); SK.a = new Float32Array(n * 4);
    const idx = new Uint32Array(n * 6); for (let i = 0; i < n; i++) { const b = i * 4; idx.set([b, b + 2, b + 1, b + 1, b + 2, b + 3], i * 6) }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(SK.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aA', new THREE.BufferAttribute(SK.a, 1).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: 'attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(.015, .015, .016, vA); }',
      transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
    });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1; S.add(mesh); SK.mesh = mesh; SK.dirty = false;
  }
  function skid(k, p, side, on, a) {
    if (!on) { SK.last[k] = null; return }
    const L = SK.last[k];
    if (L && p.distanceToSquared(L.p) < .09) return;
    if (L && p.distanceToSquared(L.p) < 9) {
      const i = SK.i; SK.i = (SK.i + 1) % SK.n;
      const w = .13, b = i * 12;
      const o = [L.p.x - side.x * w, L.p.y, L.p.z - side.z * w, L.p.x + side.x * w, L.p.y, L.p.z + side.z * w, p.x - side.x * w, p.y, p.z - side.z * w, p.x + side.x * w, p.y, p.z + side.z * w];
      SK.pos.set(o, b); const aa = Math.min(.6, a); SK.a.set([L.a, L.a, aa, aa], i * 4); SK.dirty = true;
    }
    SK.last[k] = { p: p.clone(), a: Math.min(.6, a) };
  }
  function resetFx() { SK.last = [null, null, null, null]; for (const p of SMK.list) p.on = false }

  /* ---------- score de drift ---------- */
  const DS = { chain: 0, mult: 1, mt: 0, idle: 0, total: 0, off: 0, show: 0 };
  function flash(t, col) { const m = $('#msg'); m.textContent = t; m.style.color = col || '#fff'; m.style.opacity = 1; clearTimeout(flash.t); flash.t = setTimeout(() => m.style.opacity = 0, 1300) }
  function bank() {
    if (DS.chain > 50) {
      DS.total += DS.chain; ST.total = (ST.total || 0) + Math.round(DS.chain);
      if (DS.chain > (ST.best || 0)) { ST.best = Math.round(DS.chain); flash('Record ! ' + Math.round(DS.chain), '#ffb13b') }
      else if (DS.chain > 3000) flash(DS.chain > 20000 ? 'Incroyable !' : DS.chain > 9000 ? 'Énorme !' : 'Beau drift !', '#fff');
      save();
    }
    DS.chain = 0; DS.mult = 1; DS.mt = 0;
  }
  function scoreUpdate(dt) {
    const ang = Math.abs(C.driftAng) / DEG, sp = C.speed;
    let rearOn = 0, off = 0;
    for (let i = 0; i < 4; i++) { const w = C.wh[i]; if (w.contact && w.surf <= 1) rearOn++; if (w.contact && w.surf >= 2) off++ }
    if (off >= 2) DS.off += dt; else DS.off = 0;
    const drifting = rearOn >= 2 && sp > 5.5 && ang > 10 && ang < 120 && C.fwdSpeed > 0;
    if (drifting) {
      DS.chain += (ang - 8) * sp * .9 * DS.mult * dt;
      DS.mt += dt; DS.idle = 0; DS.mult = Math.min(5, 1 + Math.floor(DS.mt / 2.5) * .5);
    } else {
      DS.idle += dt;
      if (DS.idle > 1.6) bank();
    }
    if (C.hitV > 2.5) { if (DS.chain > 100) flash('Choc ! Drift perdu', '#ff6b5a'); DS.chain = 0; DS.mult = 1; DS.mt = 0; AUDIO.thud(C.hitV) }
    if (DS.off > .6 && DS.chain > 0) { flash('Hors piste', '#ff6b5a'); DS.chain = 0; DS.mult = 1; DS.mt = 0 }
    C.hitV = 0;
    // affichage
    const ch = $('#chain');
    ch.textContent = Math.round(DS.chain).toLocaleString('fr-FR');
    ch.style.opacity = DS.chain > 0 ? 1 : .25;
    $('#mult').textContent = DS.chain > 0 && DS.mult > 1 ? '× ' + DS.mult.toFixed(1) : '';
    $('#angle i').style.width = (drifting ? clamp(ang / 70, 0, 1) * 100 : 0) + '%';
    $('#tot').textContent = `Session ${Math.round(DS.total).toLocaleString('fr-FR')} · Record ${(ST.best || 0).toLocaleString('fr-FR')}`;
  }

  /* ---------- tableau de bord ---------- */
  const dc = $('#dashC'), dg = dc.getContext('2d');
  let dashT = 0;
  function dash() {
    const W = dc.width, cx = W / 2, cy = W / 2, R = W * .44;
    dg.clearRect(0, 0, W, W);
    const red = P.redline, max = Math.ceil((red + 1000) / 1000) * 1000;
    const a0 = Math.PI * .75, a1 = Math.PI * 2.25, ang = v => a0 + (a1 - a0) * clamp(v / max, 0, 1);
    dg.lineWidth = 14; dg.lineCap = 'butt';
    dg.strokeStyle = 'rgba(0,0,0,.45)'; dg.beginPath(); dg.arc(cx, cy, R, a0, a1); dg.stroke();
    dg.strokeStyle = 'rgba(232,65,44,.55)'; dg.beginPath(); dg.arc(cx, cy, R, ang(red), a1); dg.stroke();
    const rpmA = ang(C.rpm);
    const gr = dg.createLinearGradient(0, W, W, 0); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, C.rpm > red * .92 ? '#ff4b33' : '#ffd27a');
    dg.strokeStyle = gr; dg.beginPath(); dg.arc(cx, cy, R, a0, rpmA); dg.stroke();
    dg.fillStyle = 'rgba(255,255,255,.8)'; dg.font = '600 17px system-ui'; dg.textAlign = 'center'; dg.textBaseline = 'middle';
    for (let r = 0; r <= max; r += 1000) { const a = ang(r); dg.fillText(r / 1000, cx + Math.cos(a) * (R - 30), cy + Math.sin(a) * (R - 30)) }
    const kmh = ST.set.units === 'mph' ? C.speed * 2.237 : C.speed * 3.6;
    dg.font = '800 76px system-ui'; dg.fillStyle = '#fff'; dg.fillText(Math.round(Math.abs(C.fwdSpeed) * (ST.set.units === 'mph' ? 2.237 : 3.6)), cx, cy - 6);
    dg.font = '600 18px system-ui'; dg.fillStyle = 'rgba(255,255,255,.65)'; dg.fillText(ST.set.units === 'mph' ? 'mph' : 'km/h', cx, cy + 36);
    dg.font = '800 40px system-ui'; dg.fillStyle = C.rpm > red * .95 ? '#ff4b33' : '#ffb13b';
    dg.fillText(C.gear < 0 ? 'R' : C.gear === 0 ? 'N' : C.gear, cx, cy + 92);
    if (P.turbo > 0) { dg.lineWidth = 6; dg.strokeStyle = 'rgba(255,255,255,.18)'; dg.beginPath(); dg.arc(cx, cy, R - 56, Math.PI * .8, Math.PI * .2, true); dg.stroke(); dg.strokeStyle = '#6fd0ff'; dg.beginPath(); dg.arc(cx, cy, R - 56, Math.PI * .8, Math.PI * .8 - Math.PI * .6 * clamp(C.boost, 0, 1), true); dg.stroke() }
  }
  // mini-carte
  const mc = $('#map'), mg = mc.getContext('2d');
  let mapBase = null;
  function mapInit() {
    const o = WORLD.outline(4); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const [x, z] of o) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) }
    const P2 = WORLD.PAD; x0 = Math.min(x0, P2.x0); x1 = Math.max(x1, P2.x1); z0 = Math.min(z0, P2.z0); z1 = Math.max(z1, P2.z1);
    const s = 270 / Math.max(x1 - x0, z1 - z0), ox = 150 - (x0 + x1) / 2 * s, oz = 150 - (z0 + z1) / 2 * s;
    mapBase = { s, ox, oz };
    const c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(150, 150, 148, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(P2.x0 * s + ox, P2.z0 * s + oz, (P2.x1 - P2.x0) * s, (P2.z1 - P2.z0) * s);
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath();
    o.forEach(([x, z], i) => i ? g.lineTo(x * s + ox, z * s + oz) : g.moveTo(x * s + ox, z * s + oz)); g.closePath(); g.stroke();
    mapBase.c = c;
  }
  function mapDraw() {
    mg.clearRect(0, 0, 300, 300); mg.drawImage(mapBase.c, 0, 0);
    const { s, ox, oz } = mapBase, x = C.pos.x * s + ox, z = C.pos.z * s + oz;
    _f.set(0, 0, 1).applyQuaternion(C.q);
    const a = Math.atan2(_f.z, _f.x);
    mg.save(); mg.translate(x, z); mg.rotate(a); mg.fillStyle = '#ff5a3a'; mg.beginPath(); mg.moveTo(12, 0); mg.lineTo(-8, 8); mg.lineTo(-4, 0); mg.lineTo(-8, -8); mg.closePath(); mg.fill(); mg.restore();
  }

  /* ---------- boucle ---------- */
  const H = 1 / 240;
  let acc = 0, last = performance.now(), ft = 16, frameN = 0, perfT = 0;
  const rp = new THREE.Vector3(), rq = new THREE.Quaternion();
  const corners = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0]];
  const _c = new THREE.Vector3(), _side = new THREE.Vector3(), _wp = new THREE.Vector3();
  let orbit = 0;
  function physStep() {
    stepCar(C, H, WORLD.ground);
    // murets
    const hw = P.dims.W / 2 - .02, hl = P.dims.L / 2;
    const zf = V.G.xF + offZ, zr = V.G.xR + offZ;
    for (const [sx, sz] of corners) {
      _c.set(sx * hw, .1, sz > 0 ? zf : sz < 0 ? zr : (zf + zr) / 2).applyQuaternion(C.q).add(C.pos);
      const w = WORLD.wall(_c.x, _c.z);
      if (w.hit) wallHit(C, _c.x, _c.z, w.nx, w.nz, w.pen);
    }
    // sécurité : sous le sol ou valeurs invalides
    if (!isFinite(C.pos.x) || !isFinite(C.vel.x) || C.pos.y < WORLD.ground(C.pos.x, C.pos.z).h - 3) { recover() }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(.1, (now - last) / 1000); last = now;
    ft = ft * .95 + dt * 1000 * .05;
    WORLD.U.uTime.value += dt;
    if (mode === 'drive') {
      readInput(dt);
      Object.assign(C.input, IN);
      acc += dt; let n = 0;
      while (acc >= H && n < 24) { prevPos.copy(C.pos); prevQ.copy(C.q); physStep(); acc -= H; n++; C.input.up = 0; C.input.down = 0 }
      if (n >= 24) acc = 0;
      const al = acc / H;
      rp.lerpVectors(prevPos, C.pos, al); rq.copy(prevQ).slerp(C.q, al);
      effects(dt);
      scoreUpdate(dt);
      AUDIO.update(C, true, C.input.thr);
      if ((dashT += dt) > 1 / 30) { dashT = 0; dash(); mapDraw() }
    } else if (C) {
      // menu, garage, pause : la voiture est posée, la caméra tourne autour
      if (mode !== 'pause') {
        for (let i = 0; i < 6; i++) { C.input.thr = 0; C.input.brk = 1; C.input.steer = 0; C.input.hb = 0; stepCar(C, H, WORLD.ground) }
        rp.copy(C.pos); rq.copy(C.q);
        orbit += dt * (mode === 'garage' ? .12 : .08);
        const r = mode === 'garage' ? 6.8 : 7.8;
        _f.set(0, 0, 1).applyQuaternion(rq);
        const base = Math.atan2(_f.x, _f.z) + orbit;
        cam.position.set(rp.x + Math.sin(base) * r, rp.y + 1.1 + Math.sin(orbit * .7) * .3, rp.z + Math.cos(base) * r);
        cam.lookAt(rp.x, rp.y + .05, rp.z); cam.fov = 40; cam.updateProjectionMatrix();
        camInit = true;
      }
      AUDIO.update(C, false, 0);
    }
    if (C && V) {
      carRoot.position.copy(rp); carRoot.quaternion.copy(rq);
      // roues : position (suspension), braquage, rotation
      for (let i = 0; i < 4; i++) {
        const W = P.wheels[i], S2 = C.wh[i], wh = V.wheels[i];
        const t = Math.min(S2.t === undefined ? P.rest : S2.t - P.R, P.rest);
        wh.holder.position.set(W.x * 1, W.y - Math.max(-.05, t) - offY, W.z - offZ);
        wh.holder.rotation.y = S2.steer || 0;
        wh.spin.rotation.z = wh.side > 0 ? S2.ang : -S2.ang;
      }
      // feux stop
      V.tailMat.emissiveIntensity = (C.input.brk > .1 && mode === 'drive' ? 4 : 0) + (night ? 2.5 : .6);
      if (mode === 'drive') updateCam(dt, rp, rq);
      // soleil et ombres qui suivent la voiture
      sun.position.copy(rp).addScaledVector(sunDir, 150); sun.target.position.copy(rp);
      WORLD.U.uCam.value.copy(cam.position);
      WORLD.grassUpdate(cam.position.x, cam.position.z);
    }
    if (SKY) SKY.position.copy(cam.position);
    // rendu
    FX.bloom = Qs.bloom; FX.ao = Qs.ao;
    sunScreen();
    if (Qs.fx) FX.render(S, cam, dt); else { RD.setRenderTarget(null); RD.render(S, cam) }
    // résolution adaptative : garder la fluidité
    if (++frameN > 30 && mode !== 'load') {
      perfT += dt;
      if (perfT > 1.2) {
        perfT = 0;
        if (ft > 21 && PR > PRmax * .55) { PR = Math.max(PRmax * .55, PR - .1); resize() }
        else if (ft < 14.5 && PR < PRmax) { PR = Math.min(PRmax, PR + .05); resize() }
      }
    }
  }
  const _sp = new THREE.Vector3();
  function sunScreen() {
    _sp.copy(cam.position).addScaledVector(sunDir, 1000).project(cam);
    const vis = _sp.z < 1 && Math.abs(_sp.x) < 1.3 && Math.abs(_sp.y) < 1.3 ? 1 - Math.max(Math.abs(_sp.x), Math.abs(_sp.y)) / 1.3 : 0;
    FX.sunUV.set(_sp.x * .5 + .5, _sp.y * .5 + .5); FX.sunVis = vis * (night ? .3 : 1); FX.sunCol.copy(sun.color);
  }
  // fumée et traces, à chaque image
  const _cp = new THREE.Vector3();
  function effects(dt) {
    _side.set(1, 0, 0).applyQuaternion(C.q);
    const smokeK = ST.set.q === 'basse' ? .45 : ST.set.q === 'moyenne' ? .75 : 1;
    for (let i = 0; i < 4; i++) {
      const w = C.wh[i];
      const on = w.contact && w.surf <= 1 && w.skid > .3 && C.speed > 1.5;
      _cp.copy(w.cp); _cp.y += .025;
      skid(i, _cp, _side, on, w.skid * .75);
      if (w.contact && C.speed > 2) {
        if (w.surf <= 1 && w.skid > .35) {
          const rate = (w.skid - .3) * Math.min(1.5, C.speed / 10) * (i >= 2 ? 26 : 14) * smokeK;
          let n = rate * dt; while (n > 0) { if (Math.random() < n) puff(w.cp.x, w.cp.y, w.cp.z, C.vel.x, C.vel.z, w.skid, 0); n -= 1 }
        } else if (w.surf >= 2) {
          const rate = Math.min(1, C.speed / 15) * (w.surf === 3 ? 22 : 10) * smokeK;
          let n = rate * dt; while (n > 0) { if (Math.random() < n) puff(w.cp.x, w.cp.y, w.cp.z, C.vel.x, C.vel.z, .4, 1); n -= 1 }
        }
      }
    }
    smokeUpdate(dt);
    if (SK.dirty) { SK.mesh.geometry.attributes.position.needsUpdate = true; SK.mesh.geometry.attributes.aA.needsUpdate = true; SK.dirty = false }
  }

  /* ---------- interfaces ---------- */
  function show(id) { ['#menu', '#garage', '#hud', '#pause', '#opts', '#help', '#carName'].forEach(s => $(s).classList.add('hide')); for (const s of [].concat(id || [])) $(s).classList.remove('hide'); touchLayout() }
  function chips(el, opts, cur, on) {
    el.innerHTML = '';
    for (const [v, l] of opts) { const b = document.createElement('button'); b.className = 'chip' + (v === cur ? ' on' : ''); b.textContent = l; b.onclick = () => { on(v); chips(el, opts, v, on) }; el.appendChild(b) }
  }
  const SPN = [['piste', 'Circuit'], ['aire', 'Aire de drift']];
  const SKN = [['jour', 'Midi'], ['dore', 'Fin d\'après-midi'], ['soir', 'Crépuscule']];
  function menu() {
    mode = 'menu'; show(['#menu', '#carName']);
    chips($('#mSpawn'), SPN, ST.spawn, v => { ST.spawn = v; save(); place(v); $('#bDriveSub').textContent = v === 'aire' ? 'Aire de drift ouverte' : 'Circuit de 3,2 km' });
    chips($('#mSky'), SKN, ST.sky, v => applySky(v));
    $('#bDriveSub').textContent = ST.spawn === 'aire' ? 'Aire de drift ouverte' : 'Circuit de 3,2 km';
    AUDIO.update(C, false, 0);
  }
  function drive() {
    AUDIO.resume();
    physics(); place(ST.spawn);
    mode = 'drive'; show('#hud'); camInit = true;
    DS.chain = 0; DS.total = 0; DS.mult = 1;
    flash(P.T.preset === undefined ? (CAR.brand + ' ' + CAR.name) : CAR.brand + ' ' + CAR.name);
  }
  function pause(on) {
    if (on) {
      mode = 'pause'; show('#pause');
      chips($('#pSpawn'), SPN, ST.spawn, v => { ST.spawn = v; save(); place(v); pause(false) });
      chips($('#pSky'), SKN, ST.sky, v => applySky(v));
    } else { mode = 'drive'; show('#hud'); last = performance.now(); acc = 0 }
  }
  $('#bDrive').onclick = drive;
  $('#bGarage').onclick = () => garage();
  $('#bOpts').onclick = () => opts('menu'); $('#pOpts').onclick = () => opts('pause');
  $('#bHelp').onclick = () => { $('#help').classList.remove('hide') }; $('#hClose').onclick = () => $('#help').classList.add('hide');
  $('#pRes').onclick = () => pause(false); $('#pReset').onclick = () => { recover(); pause(false) };
  $('#pMenu').onclick = () => { bank(); place(ST.spawn); menu() };
  $('#pGarage').onclick = () => { bank(); garage() };
  $('#hCam').onclick = nextCam; $('#hReset').onclick = recover; $('#hPause').onclick = () => pause(true);

  // options
  let optFrom = 'menu';
  function opts(from) {
    optFrom = from; $('#opts').classList.remove('hide');
    const B = $('#optBody'); B.innerHTML = '';
    const sec = (t) => { const d = document.createElement('div'); d.className = 'lbl'; d.textContent = t; B.appendChild(d) };
    const row = () => { const d = document.createElement('div'); d.className = 'row'; B.appendChild(d); return d };
    sec('Qualité graphique'); chips(row(), [['ultra', 'Ultra'], ['haute', 'Haute'], ['moyenne', 'Moyenne'], ['basse', 'Basse']], ST.set.q, v => { ST.set.q = v; save(); applyQuality() });
    sec('Direction tactile'); chips(row(), [['fleches', 'Flèches'], ['volant', 'Volant glissant']], ST.set.steer, v => { ST.set.steer = v; save(); touchLayout() });
    sec('Unités'); chips(row(), [['kmh', 'km/h'], ['mph', 'mph']], ST.set.units, v => { ST.set.units = v; save() });
    sec('Volume');
    const r = document.createElement('input'); r.type = 'range'; r.min = 0; r.max = 1; r.step = .05; r.value = ST.set.vol; r.style.width = '100%'; r.oninput = () => { ST.set.vol = +r.value; AUDIO.setVol(+r.value); save() }; B.appendChild(r);
    const n = document.createElement('div'); n.className = 'note'; n.textContent = 'La résolution s\'adapte toute seule pour garder une image fluide.'; B.appendChild(n);
  }
  $('#oClose').onclick = () => $('#opts').classList.add('hide');
  function applyQuality() {
    Qs = QUAL[ST.set.q] || QUAL.haute; PRmax = Math.min(devicePixelRatio || 1, Qs.pr); PR = PRmax;
    setShadow(Qs.sh); RD.shadowMap.enabled = Qs.sh > 0;
    if (!Qs.fx) { RD.toneMapping = THREE.ACESFilmicToneMapping; RD.outputEncoding = THREE.sRGBEncoding; RD.toneMappingExposure = FX.exposure }
    else { RD.toneMapping = THREE.NoToneMapping; RD.outputEncoding = THREE.LinearEncoding }
    S.traverse(o => { if (o.material) { const ms = [].concat(o.material); ms.forEach(m => m.needsUpdate = true) } });
    WORLD.U.uGrassR.value = ST.set.q === 'basse' ? 40 : ST.set.q === 'moyenne' ? 55 : 70;
    resize();
  }

  /* ---------- garage ---------- */
  let gTab = 'look', gFilter = 'Toutes', gSearch = '';
  const FILTERS = [['Toutes', 'Toutes'], ['Nissan', 'Nissan'], ['RWD', 'Propulsion'], ['AWD', 'Intégrale'], ['FWD', 'Traction']];
  function garage() {
    mode = 'garage'; show('#garage');
    place(ST.spawn === 'aire' ? 'aire' : 'aire');
    chips($('#gFilt'), FILTERS, gFilter, v => { gFilter = v; carList() });
    $('#gSearch').value = gSearch; $('#gSearch').oninput = e => { gSearch = e.target.value; carList() };
    carList(); tabs(); body();
  }
  function carList() {
    const L = $('#gCars'); L.innerHTML = '';
    const q = gSearch.toLowerCase();
    CL.forEach(c => {
      if (gFilter === 'Nissan' && c.brand !== 'Nissan') return;
      if (['RWD', 'AWD', 'FWD'].includes(gFilter) && c.drive !== gFilter) return;
      if (q && !(c.brand + ' ' + c.name + ' ' + c.year).toLowerCase().includes(q)) return;
      const b = document.createElement('button'); b.className = 'car' + (c.id === ST.sel ? ' on' : '');
      b.innerHTML = `<b>${c.brand} ${c.name}</b>${c.brand === 'Nissan' ? '<span class="mine">ta Nissan</span>' : ''}<i>${c.year} · ${c.hp} ch · ${c.kg} kg · ${c.drive === 'RWD' ? 'propulsion' : c.drive === 'AWD' ? 'intégrale' : 'traction'}</i>`;
      b.onclick = () => { selectCar(c.id); place('aire'); carList(); body() };
      L.appendChild(b);
    });
    const on = L.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  }
  const TABS = [['look', 'Apparence'], ['tune', 'Réglages'], ['spec', 'Fiche']];
  function tabs() { const T = $('#gTabs'); T.innerHTML = ''; for (const [k, l] of TABS) { const b = document.createElement('button'); b.textContent = l; b.className = k === gTab ? 'on' : ''; b.onclick = () => { gTab = k; tabs(); body() }; T.appendChild(b) } }
  const sec = (B, t, cls = 'lbl') => { const d = document.createElement('div'); d.className = cls; d.textContent = t; B.appendChild(d); return d };
  function body() {
    const B = $('#gBody'); B.innerHTML = ''; B.scrollTop = 0;
    const cu = CU(ST.sel);
    if (gTab === 'look') {
      sec(B, 'Couleur');
      const sw = document.createElement('div'); sw.className = 'sw';
      for (const c of CARS.COLORS) { const b = document.createElement('button'); b.style.background = c; if (c === cu.paint) b.className = 'on'; b.onclick = () => { cu.paint = c; save(); V.setPaint(cu.paint, cu.fin); [...sw.children].forEach(x => x.classList && x.classList.remove('on')); b.className = 'on' }; sw.appendChild(b) }
      const ci = document.createElement('input'); ci.type = 'color'; ci.value = cu.paint; ci.oninput = () => { cu.paint = ci.value; save(); V.setPaint(cu.paint, cu.fin) }; sw.appendChild(ci);
      B.appendChild(sw);
      sec(B, 'Finition'); const r1 = document.createElement('div'); r1.className = 'row'; B.appendChild(r1);
      chips(r1, [['vernis', 'Vernie'], ['metal', 'Métallisée'], ['nacre', 'Nacrée'], ['mat', 'Mate'], ['chrome', 'Chrome']], cu.fin, v => { cu.fin = v; save(); V.setPaint(cu.paint, cu.fin) });
      sec(B, 'Jantes'); const r2 = document.createElement('div'); r2.className = 'row'; B.appendChild(r2);
      chips(r2, Object.entries(BODY.RIMS).map(([k, v]) => [k, v.n]), cu.rim, v => { cu.rim = v; save(); rebuild() });
      sec(B, 'Couleur des jantes'); const r3 = document.createElement('div'); r3.className = 'row'; B.appendChild(r3);
      chips(r3, [['argent', 'Argent'], ['gris', 'Anthracite'], ['noir', 'Noir'], ['bronze', 'Bronze'], ['or', 'Or'], ['blanc', 'Blanc'], ['chrome', 'Chrome']], cu.rimC, v => { cu.rimC = v; save(); rebuild() });
      sec(B, 'Taille des jantes'); const r4 = document.createElement('div'); r4.className = 'row'; B.appendChild(r4);
      chips(r4, [15, 16, 17, 18, 19, 20, 21].map(v => [v, v + '"']), cu.rimIn, v => { cu.rimIn = v; save(); rebuild() });
      sec(B, 'Étriers de frein'); const r5 = document.createElement('div'); r5.className = 'row'; B.appendChild(r5);
      chips(r5, [['#b8131a', 'Rouge'], ['#d8a514', 'Jaune'], ['#1d4fae', 'Bleu'], ['#16171a', 'Noir'], ['#c9ccd2', 'Argent'], ['#e2591b', 'Orange']], cu.cal, v => { cu.cal = v; save(); rebuild() });
      sec(B, 'Aileron'); const r6 = document.createElement('div'); r6.className = 'row'; B.appendChild(r6);
      chips(r6, [['none', 'Aucun'], ['lip', 'Becquet'], ['duck', 'Queue de canard'], ['wing', 'Aileron'], ['r34', 'Aileron GT-R'], ['gt', 'Aileron course']], cu.wing, v => { cu.wing = v; save(); rebuild() });
      sec(B, 'Carrosserie'); const r7 = document.createElement('div'); r7.className = 'row'; B.appendChild(r7);
      chips(r7, [[false, 'Origine'], [true, 'Kit large']], cu.wide, v => { cu.wide = v; save(); rebuild() });
      sec(B, 'Plaque'); const pi = document.createElement('input'); pi.maxLength = 9; pi.value = cu.plate; pi.style.cssText = 'width:100%;padding:9px 12px;border-radius:8px;border:1px solid rgba(255,255,255,.12);background:rgba(0,0,0,.3);color:#fff;font:inherit;text-transform:uppercase;user-select:text';
      pi.onchange = () => { cu.plate = pi.value.toUpperCase().slice(0, 9) || 'DR-1FT'; save(); rebuild() }; B.appendChild(pi);
    } else if (gTab === 'tune') {
      sec(B, 'Réglages tout prêts');
      for (const [k, p] of Object.entries(PRESETS)) {
        const b = document.createElement('button'); b.className = 'preset' + (cu.preset === k ? ' on' : '');
        b.innerHTML = `<b>${p.n}</b><small>${p.d}</small>`;
        b.onclick = () => { cu.preset = k; cu.tune = Object.assign({}, p.f(CAR.spec)); save(); physics(); body(); flash(p.n) };
        B.appendChild(b);
      }
      const n = document.createElement('div'); n.className = 'note'; n.textContent = 'Tout se règle ci-dessous, à ton goût. Chaque changement est appliqué tout de suite et gardé en mémoire.'; B.appendChild(n);
      const T = Object.assign(tuneDefaults(CAR.spec), cu.tune);
      let grp = '';
      for (const t of TUNE) {
        if (t.g !== grp) { grp = t.g; sec(B, grp, 'grp') }
        if (t.t === 'c') {
          const d = document.createElement('div'); d.className = 'rg'; d.innerHTML = `<div class="t">${t.n}</div>`; const r = document.createElement('div'); r.className = 'row'; d.appendChild(r); B.appendChild(d);
          chips(r, t.o, T[t.k], v => { cu.tune[t.k] = v; cu.preset = 'perso'; save(); physics(); markPresets() });
        } else {
          const d = document.createElement('div'); d.className = 'rg';
          const tt = document.createElement('div'); tt.className = 't'; tt.innerHTML = `${t.n}<span></span>`;
          const i = document.createElement('input'); i.type = 'range'; i.min = t.min; i.max = t.max; i.step = t.step; i.value = T[t.k];
          const sp = tt.querySelector('span'); sp.textContent = t.f(+T[t.k]);
          i.oninput = () => { sp.textContent = t.f(+i.value) };
          i.onchange = () => { cu.tune[t.k] = +i.value; cu.preset = 'perso'; save(); physics(); markPresets() };
          d.appendChild(tt); d.appendChild(i); B.appendChild(d);
        }
      }
      const rs = document.createElement('button'); rs.className = 'big'; rs.textContent = 'Revenir aux réglages d\'origine'; rs.onclick = () => { cu.tune = {}; cu.preset = 'origine'; save(); physics(); body() }; B.appendChild(rs);
    } else {
      const s = CAR.spec, T = Object.assign(tuneDefaults(s), cu.tune);
      const hp = Math.round(s.hp * T.power / 100 * (1 + .55 * Math.max(0, T.boost - (s.boost || 0))));
      const nm = Math.round(s.nm * T.power / 100 * (1 + .55 * Math.max(0, T.boost - (s.boost || 0))));
      const kg = s.mass + T.mass;
      const g = document.createElement('div'); g.className = 'spec';
      const rows = [['Moteur', s.motor], ['Puissance', hp + ' ch' + (hp !== s.hp ? ` (origine ${s.hp})` : '')], ['Couple', nm + ' N·m'], ['Régime maxi', T.redline + ' tr/min'], ['Poids', kg + ' kg'], ['Rapport poids/puissance', (kg / hp).toFixed(2) + ' kg/ch'],
        ['Transmission', { RWD: 'Propulsion', AWD: 'Intégrale', FWD: 'Traction' }[T.drive]], ['Différentiel', { open: 'Ouvert', lsd: 'Autobloquant', welded: 'Soudé' }[T.diff]], ['Boîte', (s.gears.length) + ' rapports, ' + (T.gearbox === 'auto' ? 'automatique' : 'manuelle')],
        ['Répartition des masses', T.balance + ' / ' + (100 - T.balance)], ['Empattement', s.wb.toFixed(3) + ' m'], ['Longueur', s.L.toFixed(2) + ' m'], ['Pneus', `${T.widthF} / ${T.widthR} mm, ${TIRES[T.tireF].n} / ${TIRES[T.tireR].n}`], ['Braquage', T.lock + '°']];
      for (const [a, b] of rows) { const x = document.createElement('span'); x.textContent = a; const y = document.createElement('span'); y.textContent = b; g.appendChild(x); g.appendChild(y) }
      B.appendChild(g);
      const n = document.createElement('div'); n.className = 'note';
      n.textContent = CAR.brand === 'Nissan' ? 'Reconstruction fidèle de la silhouette et des chiffres de la vraie voiture (forme dessinée par le jeu, pas le modèle officiel).' : 'Marque et modèle inventés, chiffres réalistes pour ce type de voiture.';
      B.appendChild(n);
    }
  }
  function markPresets() { document.querySelectorAll('.preset').forEach(b => b.classList.remove('on')) }
  let rbQ = false;
  function rebuild() { if (rbQ) return; rbQ = true; requestAnimationFrame(() => { rbQ = false; visual(); physics(); place('aire') }) }
  $('#gBack').onclick = () => { place(ST.spawn); menu() };
  $('#gGo').onclick = drive;

  /* ---------- démarrage ---------- */
  async function boot() {
    $('#ltxt').textContent = 'Préparation du circuit…';
    SKIES = await (await fetch('env/ciels.json')).json();
    S.fog = new THREE.Fog(0xaabbcc, 250, 4800);
    WORLD.build(S, TL, { quality: Qs.q, aniso: Math.min(8, RD.capabilities.getMaxAnisotropy()) });
    mapInit();
    WORLD.grassInit(S, QUAL.ultra.grass);
    WORLD.grassUpdate(0, 0);
    smokeInit(); skidInit();
    const gl = new THREE.GLTFLoader(LM);
    const ready = new Promise(res => {
      let n = 2; const one = () => { if (--n === 0) res() };
      gl.load('mod/buisson.glb', g => { buisson = g; WORLD.scatter(S, g, Qs.q); one() }, undefined, () => one());
      applySky(SKIES[ST.sky] ? ST.sky : 'dore', one);
    });
    selectCar(ST.sel);
    place(ST.spawn);
    applyQuality();
    resize();
    await ready;
    await new Promise(r => { if (LM.itemsLoaded >= LM.itemsTotal) r(); else { const o = LM.onLoad; LM.onLoad = () => { o && o(); r() } } setTimeout(r, 12000) });
    $('#load').classList.add('hide');
    menu();
    window.__ready = true;
    document.title = 'Dérapage';
  }
  requestAnimationFrame(frame);
  boot();
  // accès pour les tests
  window.__G = { get C() { return C }, get P() { return P }, get V() { return V }, IN, keys, drive, garage, menu, selectCar, place, recover, ST, DS, cam, FX, applySky, setMode: m => mode = m, get mode() { return mode } };
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
})();
