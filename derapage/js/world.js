// ===== Dérapage — le circuit et son paysage =====
// Circuit fermé de 3,2 km avec dénivelé, aire de drift ouverte, relief, murets en béton, herbe, buissons, ciel photographié.
'use strict';

const WORLD = (() => {
  const HW = 7; // demi-largeur de piste
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) };

  /* ---------- bruit ---------- */
  function hash2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
  function vnoise(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    return lerp(lerp(hash2(xi, zi), hash2(xi + 1, zi), u), lerp(hash2(xi, zi + 1), hash2(xi + 1, zi + 1), u), v);
  }
  function fbm(x, z, o = 5) { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, z * f); f *= 2.03; a *= .5 } return s }

  /* ---------- tracé ---------- */
  const CP = [[-360, -210, 0], [-120, -210, 0], [120, -210, 0], [300, -200, 1], [380, -140, 2], [400, -40, 4], [360, 40, 6], [280, 60, 7], [220, 30, 7], [160, 60, 6], [130, 140, 5], [170, 220, 6], [260, 250, 8], [330, 300, 9], [310, 380, 9], [220, 390, 8], [100, 330, 6], [-20, 300, 4], [-120, 350, 3], [-230, 390, 3], [-330, 340, 2], [-350, 240, 2], [-290, 170, 3], [-200, 140, 4], [-160, 60, 3], [-240, 0, 2], [-360, -30, 1], [-430, -110, 0]];
  const PAD = { x0: -110, x1: 130, z0: -203, z1: -72, y: 0 }; // aire de drift (bord sud = bord de la ligne droite)
  const T = {};
  function buildTrack() {
    const cu = new THREE.CatmullRomCurve3(CP.map(p => new THREE.Vector3(p[0], p[2], p[1])), true, 'centripetal');
    const L = cu.getLength(), N = Math.round(L);
    const pts = cu.getSpacedPoints(N);
    const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N), tx = new Float32Array(N), tz = new Float32Array(N), nx = new Float32Array(N), nz = new Float32Array(N), k = new Float32Array(N);
    for (let i = 0; i < N; i++) { px[i] = pts[i].x; py[i] = pts[i].y; pz[i] = pts[i].z }
    // lissage du dénivelé
    for (let it = 0; it < 4; it++) { const c = py.slice(); for (let i = 0; i < N; i++) { let s = 0; for (let j = -15; j <= 15; j++) s += c[(i + j + N) % N]; py[i] = s / 31 } }
    for (let i = 0; i < N; i++) {
      const a = (i - 1 + N) % N, b = (i + 1) % N;
      let dx = px[b] - px[a], dz = pz[b] - pz[a]; const l = Math.hypot(dx, dz); dx /= l; dz /= l;
      tx[i] = dx; tz[i] = dz; nx[i] = dz; nz[i] = -dx; // n : à gauche dans le sens de la course (repère x droite, z bas)
    }
    // courbure signée (positive : le virage tourne vers n)
    for (let i = 0; i < N; i++) {
      const a = (i - 8 + N) % N, b = (i + 8) % N;
      const da = Math.atan2(tz[b], tx[b]) - Math.atan2(tz[a], tx[a]);
      const d = Math.atan2(Math.sin(da), Math.cos(da));
      k[i] = -d / 16;
    }
    for (let it = 0; it < 3; it++) { const c = k.slice(); for (let i = 0; i < N; i++) { let s = 0; for (let j = -6; j <= 6; j++) s += c[(i + j + N) % N]; k[i] = s / 13 } }
    // bords : dégagements et murets (côté intérieur réduit dans les virages serrés)
    const offL = new Float32Array(N), offR = new Float32Array(N), grvL = new Uint8Array(N), grvR = new Uint8Array(N), curbL = new Uint8Array(N), curbR = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      const R = 1 / Math.max(1e-4, Math.abs(k[i])), inL = k[i] > 0;
      const inner = clamp(R - HW - 6, 3, 11), outer = Math.abs(k[i]) > 1 / 90 ? 16 : 11;
      offL[i] = HW + (inL ? inner : outer); offR[i] = HW + (inL ? outer : inner);
      const tight = Math.abs(k[i]) > 1 / 110;
      grvL[i] = !inL && Math.abs(k[i]) > 1 / 90 ? 1 : 0; grvR[i] = inL && Math.abs(k[i]) > 1 / 90 ? 1 : 0;
      curbL[i] = tight ? 1 : 0; curbR[i] = tight ? 1 : 0;
    }
    for (const o of [offL, offR]) for (let it = 0; it < 5; it++) { const c = o.slice(); for (let i = 0; i < N; i++) { let s = 1e9; for (let j = -20; j <= 20; j++) s = Math.min(s, c[(i + j + N) % N] + Math.abs(j) * .15); o[i] = (s + c[i]) / 2 } }
    for (const c of [curbL, curbR, grvL, grvR]) { const cc = c.slice(); for (let i = 0; i < N; i++) { let m = 0; for (let j = -12; j <= 12; j++) m |= cc[(i + j + N) % N]; c[i] = m } }
    Object.assign(T, { N, L, px, py, pz, tx, tz, nx, nz, k, offL, offR, grvL, grvR, curbL, curbR });
    // l'aire de drift prend la place du muret intérieur le long de la ligne droite
    T.padSide = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (px[i] > PAD.x0 - 8 && px[i] < PAD.x1 + 8 && Math.abs(pz[i] - (PAD.z0 - HW)) < 4) {
        // côté de l'aire : celui qui pointe vers +z
        T.padSide[i] = nz[i] > 0 ? 1 : 2;
      }
    }
    // table de proximité : échantillon le plus proche sur une grille de 2 m
    const minX = -520, minZ = -320, cs = 2, GW = Math.ceil(1040 / cs), GH = Math.ceil(780 / cs);
    const near = new Int32Array(GW * GH).fill(-1), nd = new Float32Array(GW * GH).fill(1e9);
    const RAD = 46;
    for (let i = 0; i < N; i++) {
      const cx = (px[i] - minX) / cs, cz = (pz[i] - minZ) / cs, r = RAD / cs;
      for (let gz = Math.max(0, Math.floor(cz - r)); gz <= Math.min(GH - 1, Math.ceil(cz + r)); gz++)
        for (let gx = Math.max(0, Math.floor(cx - r)); gx <= Math.min(GW - 1, Math.ceil(cx + r)); gx++) {
          const dx = gx - cx, dz = gz - cz, d = dx * dx + dz * dz;
          const g = gz * GW + gx; if (d < nd[g]) { nd[g] = d; near[g] = i }
        }
    }
    Object.assign(T, { minX, minZ, cs, GW, GH, near });
  }
  // échantillon le plus proche (affiné), position latérale et longitudinale
  const Q = { i: -1, lat: 0, al: 0, y: 0 };
  function query(x, z) {
    const gx = Math.floor((x - T.minX) / T.cs), gz = Math.floor((z - T.minZ) / T.cs);
    if (gx < 0 || gz < 0 || gx >= T.GW || gz >= T.GH) { Q.i = -1; return Q }
    let i = T.near[gz * T.GW + gx]; if (i < 0) { Q.i = -1; return Q }
    const N = T.N;
    let best = 1e9, bi = i;
    for (let j = -3; j <= 3; j++) { const q = (i + j + N) % N, dx = x - T.px[q], dz = z - T.pz[q], d = dx * dx + dz * dz; if (d < best) { best = d; bi = q } }
    i = bi; const dx = x - T.px[i], dz = z - T.pz[i];
    Q.i = i; Q.lat = dx * T.nx[i] + dz * T.nz[i]; Q.al = dx * T.tx[i] + dz * T.tz[i];
    const j = Q.al >= 0 ? (i + 1) % N : (i - 1 + N) % N, f = Math.min(1, Math.abs(Q.al));
    Q.y = lerp(T.py[i], T.py[j], f);
    return Q;
  }
  function inPad(x, z) { return x > PAD.x0 && x < PAD.x1 && z > PAD.z0 && z < PAD.z1 }

  /* ---------- relief ---------- */
  function baseH(x, z) {
    let h = (fbm(x / 210 + 3.1, z / 210 - 1.7, 4) - .5) * 14 + (fbm(x / 55, z / 55, 3) - .5) * 2.2;
    const d = Math.hypot(x + 20, z - 90);
    const m = sstep(560, 1500, d);
    h += m * (fbm(x / 700 + 9, z / 700, 5) * 260 + 30) + sstep(380, 700, d) * 18;
    return h;
  }
  // hauteur du terrain (hors piste) avec raccord progressif vers la piste et l'aire
  function terrainH(x, z) {
    let h = baseH(x, z);
    const q = query(x, z);
    if (q.i >= 0) { const t = sstep(HW + 4, HW + 34, Math.abs(q.lat)); h = lerp(q.y - .12, h, t) }
    const dp = Math.max(PAD.x0 - x, x - PAD.x1, PAD.z0 - z, z - PAD.z1, 0);
    if (dp < 40) h = lerp(PAD.y - .12, h, sstep(3, 38, dp));
    return h;
  }
  // sol pour la physique : hauteur + surface
  const G = { h: 0, nx: 0, ny: 1, nz: 0, s: 0 };
  function hs(x, z, out) {
    if (inPad(x, z)) { out.s = 0; return PAD.y }
    const q = query(x, z);
    if (q.i >= 0) {
      const a = Math.abs(q.lat), left = q.lat > 0;
      if (a < HW) { out.s = 0; return q.y }
      const curb = left ? T.curbL[q.i] : T.curbR[q.i];
      if (a < HW + 1.3 && curb) { out.s = 1; return q.y + .04 * sstep(HW, HW + .5, a) }
      if (a < HW + 1.3) { out.s = 0; return q.y - .02 * (a - HW) }
      const grv = left ? T.grvL[q.i] : T.grvR[q.i], off = left ? T.offL[q.i] : T.offR[q.i];
      out.s = grv && a > HW + 2.5 && a < off - 1 ? 3 : 2;
    } else out.s = 2;
    return terrainH(x, z);
  }
  const _o = { s: 0 };
  function ground(x, z) {
    const h = hs(x, z, G);
    const e = .6, hx = hs(x + e, z, _o), hz = hs(x, z + e, _o);
    let nx = -(hx - h) / e, nz = -(hz - h) / e; const l = Math.hypot(nx, 1, nz);
    G.h = h; G.nx = nx / l; G.ny = 1 / l; G.nz = nz / l;
    return G;
  }
  // murets : renvoie la normale et l'enfoncement si un point les traverse
  const W = { hit: false, nx: 0, nz: 0, pen: 0 };
  function wall(x, z) {
    W.hit = false;
    // murs de l'aire de drift
    if (x > PAD.x0 - 1 && x < PAD.x1 + 1 && z > PAD.z0 - 2 && z < PAD.z1 + 1) {
      const m = .6;
      if (x < PAD.x0 + m) { W.hit = true; W.nx = 1; W.nz = 0; W.pen = PAD.x0 + m - x; return W }
      if (x > PAD.x1 - m) { W.hit = true; W.nx = -1; W.nz = 0; W.pen = x - (PAD.x1 - m); return W }
      if (z > PAD.z1 - m) { W.hit = true; W.nx = 0; W.nz = -1; W.pen = z - (PAD.z1 - m); return W }
      return W;
    }
    const q = query(x, z);
    if (q.i < 0) return W;
    const left = q.lat > 0;
    if (T.padSide[q.i] && ((T.padSide[q.i] === 1) === left)) return W;
    const off = (left ? T.offL[q.i] : T.offR[q.i]) - .35;
    const a = Math.abs(q.lat);
    if (a > off) { const s = left ? -1 : 1; W.hit = true; W.nx = T.nx[q.i] * s; W.nz = T.nz[q.i] * s; W.pen = a - off }
    return W;
  }

  /* ---------- textures ---------- */
  let TL, ANI = 8;
  function tex(name, rep, srgb = true) {
    const t = TL.load('tex/' + name); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = ANI;
    if (rep) t.repeat.set(rep, rep); return t;
  }
  const U = { uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uGrassR: { value: 70 } };

  /* ---------- piste : ruban avec lignes, gomme et vibreurs ---------- */
  function trackMesh() {
    const N = T.N, X = [-HW - 1.3, -HW - .6, -HW, -HW + .5, -4, -2, 0, 2, 4, HW - .5, HW, HW + .6, HW + 1.3];
    const NX = X.length, pos = new Float32Array(N * NX * 3 + NX * 3), uv = new Float32Array((N + 1) * NX * 2), lat = new Float32Array((N + 1) * NX), cb = new Float32Array((N + 1) * NX);
    let s = 0;
    for (let i = 0; i <= N; i++) {
      const q = i % N;
      if (i > 0) s += Math.hypot(T.px[q] - T.px[i - 1], T.pz[q] - T.pz[i - 1]);
      for (let j = 0; j < NX; j++) {
        const l = X[j], a = Math.abs(l), left = l > 0, curb = left ? T.curbL[q] : T.curbR[q];
        let y = T.py[q] + .02;
        if (a > HW) y += curb ? .04 * sstep(HW, HW + .5, a) - (a > HW + 1.0 ? .03 : 0) : -.02 * (a - HW);
        if (T.padSide[q] && ((T.padSide[q] === 1) === left) && a > HW) y = T.py[q] + .02;
        const k = i * NX + j;
        pos[k * 3] = T.px[q] + T.nx[q] * l; pos[k * 3 + 1] = y; pos[k * 3 + 2] = T.pz[q] + T.nz[q] * l;
        uv[k * 2] = l / 6; uv[k * 2 + 1] = s / 6;
        lat[k] = l; cb[k] = a > HW ? (curb && !(T.padSide[q] && ((T.padSide[q] === 1) === left)) ? 1 : 0) : 0;
      }
    }
    const idx = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < NX - 1; j++) { const a = i * NX + j, b = a + NX; idx.push(a, a + 1, b, b, a + 1, b + 1) }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, (N + 1) * NX * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('aLat', new THREE.BufferAttribute(lat, 1));
    g.setAttribute('aCurb', new THREE.BufferAttribute(cb, 1));
    g.setIndex(idx); g.computeVertexNormals();
    // sens des triangles : vers le haut
    if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t } g.setIndex(idx); g.computeVertexNormals() }
    const m = new THREE.MeshStandardMaterial({ map: tex('asphalte_c.jpg'), normalMap: tex('asphalte_n.jpg', 0, false), roughnessMap: tex('asphalte_r.jpg', 0, false), roughness: 1, metalness: 0, normalScale: new THREE.Vector2(.8, .8), color: new THREE.Color(4, 4, 4) });
    m.onBeforeCompile = sh => {
      sh.uniforms.uCam = U.uCam;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLat; attribute float aCurb; varying float vLat; varying float vCurb; varying vec3 vWP;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvLat = aLat; vCurb = aCurb; vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLat; varying float vCurb; varying vec3 vWP; uniform vec3 uCam;\nfloat h1(float x){ return fract(sin(x * 91.7) * 43758.5453); }\nfloat n1(float x){ float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.0), f * f * (3.0 - 2.0 * f)); }')
        .replace('#include <map_fragment>', `#include <map_fragment>
          float a = abs(vLat);
          // variation de teinte à grande échelle + gomme sur la trajectoire
          float s = vUv.y * 6.0;
          float macro = .82 + .3 * n1(s * .013 + 3.0) * n1(vWP.x * .02 + vWP.z * .017);
          diffuseColor.rgb *= macro;
          float line = 1.0 - smoothstep(0.0, 3.2, abs(vLat - (n1(s * .006) - .5) * 7.0));
          diffuseColor.rgb *= 1.0 - line * .32;
          // traces de pneus discrètes
          float tr = smoothstep(.55, .9, n1(vLat * 7.0 + n1(s * .05) * 3.0)) * smoothstep(.3, .8, n1(s * .02 + vLat));
          diffuseColor.rgb *= 1.0 - tr * .22;
          // lignes blanches de bord
          float wl = smoothstep(.16, .1, abs(a - (${HW.toFixed(1)} - .3)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.82, .82, .8), wl * (.85 + .15 * n1(s * 3.0)));
          // vibreurs rouge et blanc
          if (a > ${HW.toFixed(1)}) {
            float st = step(.5, fract(s / 3.0));
            vec3 cc = mix(vec3(.62, .06, .05), vec3(.85, .85, .82), st);
            diffuseColor.rgb = mix(diffuseColor.rgb * .9, cc, vCurb);
          }`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, .55, (1.0 - smoothstep(0.0, 3.2, abs(vLat))) * .5);
          if (abs(vLat) > ${HW.toFixed(1)}) roughnessFactor = mix(roughnessFactor, .45, vCurb);`);
    };
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true;
    return mesh;
  }
  // ligne de départ (damier)
  function startLine() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d');
    for (let y = 0; y < 2; y++) for (let x = 0; x < 16; x++) { g.fillStyle = (x + y) % 2 ? '#111' : '#e8e8e4'; g.fillRect(x * 16, y * 16, 16, 16) }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const i = 30, mesh = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, 1.2), new THREE.MeshStandardMaterial({ map: t, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2 }));
    mesh.rotation.x = -Math.PI / 2; mesh.rotation.z = Math.atan2(T.tx[i], T.tz[i]) + Math.PI / 2 * 0;
    mesh.position.set(T.px[i], T.py[i] + .025, T.pz[i]);
    mesh.rotation.set(-Math.PI / 2, 0, -Math.atan2(T.tz[i], T.tx[i]) + Math.PI / 2); mesh.receiveShadow = true;
    return mesh;
  }
  // aire de drift : grande dalle d'asphalte avec marquages
  function padMesh() {
    const w = PAD.x1 - PAD.x0, d = PAD.z1 - PAD.z0;
    const g = new THREE.PlaneGeometry(w, d, 24, 14); g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 6, uv.getY(i) * d / 6);
    const m = new THREE.MeshStandardMaterial({ map: tex('asphalte_c.jpg'), normalMap: tex('asphalte_n.jpg', 0, false), roughnessMap: tex('asphalte_r.jpg', 0, false), roughness: 1, normalScale: new THREE.Vector2(.8, .8), color: new THREE.Color(4, 4, 4) });
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\nfloat hh(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }\nfloat nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }')
        .replace('#include <map_fragment>', `#include <map_fragment>
          diffuseColor.rgb *= .8 + .35 * nn(vWP.xz * .03);
          // cercles de gomme laissés par les drifts
          float r1 = abs(length(vWP.xz - vec2(-40.0, -140.0)) - 22.0), r2 = abs(length(vWP.xz - vec2(55.0, -135.0)) - 26.0);
          float ring = (1.0 - smoothstep(0.0, 3.0, min(r1, r2))) * (.5 + .5 * nn(vWP.xz * .4));
          diffuseColor.rgb *= 1.0 - ring * .45;
          // marquages : cercles blancs et pointillés
          float c1 = smoothstep(.13, .07, abs(length(vWP.xz - vec2(-40.0, -140.0)) - 18.0)), c2 = smoothstep(.13, .07, abs(length(vWP.xz - vec2(55.0, -135.0)) - 20.0));
          float dash = step(.5, fract(atan(vWP.z + 140.0, vWP.x + 40.0) * 6.0)) * c1 + step(.5, fract(atan(vWP.z + 135.0, vWP.x - 55.0) * 6.0)) * c2;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8), dash * .85);`);
    };
    const mesh = new THREE.Mesh(g, m); mesh.position.set((PAD.x0 + PAD.x1) / 2, PAD.y + .015, (PAD.z0 + PAD.z1) / 2); mesh.receiveShadow = true;
    return mesh;
  }
  // murets en béton (profil « Jersey ») le long des bords
  function wallMeshes() {
    const prof = [[-.3, 0], [-.3, .08], [-.12, .25], [-.08, .81], [.08, .81], [.12, .25], [.3, .08], [.3, 0]];
    let pl = 0; for (let i = 1; i < prof.length; i++) pl += Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]);
    const pos = [], uv = [], idx = [];
    const addStrip = (P) => { // P : liste de [x, y, z, nx, nz]
      const base = pos.length / 3; let s = 0;
      for (let i = 0; i < P.length; i++) {
        if (i) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]);
        let v = 0;
        for (let j = 0; j < prof.length; j++) {
          if (j) v += Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]);
          pos.push(P[i][0] + P[i][3] * prof[j][0], P[i][1] + prof[j][1], P[i][2] + P[i][4] * prof[j][0]);
          uv.push(s / 2.7, v / pl);
        }
      }
      const n = prof.length;
      for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = base + i * n + j, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1) }
    };
    // bords de piste (deux côtés), coupés le long de l'aire
    for (const side of [1, -1]) {
      let run = [];
      for (let i = 0; i <= T.N; i += 2) {
        const q = i % T.N, left = side > 0;
        const skip = T.padSide[q] && ((T.padSide[q] === 1) === left);
        if (skip) { if (run.length > 1) addStrip(run); run = []; continue }
        const off = (left ? T.offL[q] : T.offR[q]) + .3;
        const x = T.px[q] + T.nx[q] * off * side, z = T.pz[q] + T.nz[q] * off * side;
        run.push([x, terrainH(x, z) - .05, z, T.nx[q] * side, T.nz[q] * side]);
      }
      if (run.length > 1) addStrip(run);
    }
    // murs de l'aire
    const pw = [[PAD.x0, PAD.z0 - 2, PAD.x0, PAD.z1], [PAD.x0, PAD.z1, PAD.x1, PAD.z1], [PAD.x1, PAD.z1, PAD.x1, PAD.z0 - 2]];
    for (const [x0, z0, x1, z1] of pw) {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 3), dx = (x1 - x0) / L, dz = (z1 - z0) / L, run = [];
      for (let i = 0; i <= n; i++) { const t = i / n; run.push([x0 + (x1 - x0) * t, PAD.y - .02, z0 + (z1 - z0) * t, dz, -dx]) }
      addStrip(run);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ map: tex('beton_c.jpg'), normalMap: tex('beton_n.jpg', 0, false), roughness: .88, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true;
    return mesh;
  }
  /* ---------- terrain ---------- */
  function terrainMesh(quality) {
    // grille dense au centre, de plus en plus lâche vers les montagnes
    const n = quality > 1 ? 300 : 220, half = n / 2;
    const f = u => Math.sign(u) * (700 * Math.abs(u) + 5300 * Math.pow(Math.abs(u), 5));
    const pos = new Float32Array((n + 1) * (n + 1) * 3), aw = new Float32Array((n + 1) * (n + 1) * 3);
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const x = f((i - half) / half) - 20, z = f((j - half) / half) + 90;
      const k = j * (n + 1) + i;
      let h = terrainH(x, z);
      const q = query(x, z);
      let gravel = 0, dirt = 0;
      if (q.i >= 0) {
        const a = Math.abs(q.lat), left = q.lat > 0;
        if (a < HW + 1.6) h = Math.min(h, q.y - .14);
        const grv = left ? T.grvL[q.i] : T.grvR[q.i], off = left ? T.offL[q.i] : T.offR[q.i];
        if (grv && a > HW + 2 && a < off) gravel = sstep(HW + 2, HW + 3.5, a);
        dirt = (1 - sstep(HW + 1, HW + 4, a)) * .8;
      }
      if (inPad(x, z)) h = Math.min(h, PAD.y - .14);
      pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
      aw[k * 3] = gravel; aw[k * 3 + 1] = dirt; aw[k * 3 + 2] = 0;
    }
    const idx = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1) }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aw', new THREE.BufferAttribute(aw, 3)); g.setIndex(idx);
    g.computeVertexNormals();
    // la roche apparaît dans les pentes
    const N = g.attributes.normal; for (let k = 0; k < N.count; k++) aw[k * 3 + 2] = sstep(.88, .72, N.getY(k));
    const m = new THREE.MeshStandardMaterial({ roughness: .96, metalness: 0 });
    const TX = { tG: tex('sol_c.jpg'), nG: tex('sol_n.jpg', 0, false), tV: tex('gravier_c.jpg'), nV: tex('gravier_n.jpg', 0, false), tR: tex('roche_c.jpg'), nR: tex('roche_n.jpg', 0, false) };
    m.onBeforeCompile = sh => {
      for (const k in TX) sh.uniforms[k] = { value: TX[k] };
      sh.uniforms.uGrassR = U.uGrassR; sh.uniforms.uCam = U.uCam;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aw; varying vec3 vAw; varying vec3 vWP; varying vec3 vWN;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvAw = aw; vWP = (modelMatrix * vec4(transformed,1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D tG, nG, tV, nV, tR, nR; uniform float uGrassR; uniform vec3 uCam; varying vec3 vAw; varying vec3 vWP; varying vec3 vWN;
        vec3 anti(sampler2D t, vec2 p){ return mix(texture2D(t, p).rgb, texture2D(t, p * .37 + vec2(.31, .17)).rgb, .4); }`)
        .replace('#include <map_fragment>', `
          float dist = length(vWP - cameraPosition);
          vec3 cG = anti(tG, vWP.xz * .045);
          cG = mix(cG, texture2D(tG, vWP.xz * .006).rgb, .35);
          cG *= vec3(.86, .95, .78);
          vec3 cV = anti(tV, vWP.xz * .32) * vec3(1.0, .96, .9);
          vec3 cD = mix(cV * vec3(.72, .64, .54), cG * .7, .35);
          vec3 cR = mix(texture2D(tR, vWP.xz * .06).rgb, texture2D(tR, vec2(vWP.x + vWP.z, vWP.y) * .05).rgb, .5);
          float wV = vAw.x, wD = vAw.y * (1.0 - wV), wR = vAw.z * (1.0 - wV);
          vec3 col = cG;
          col = mix(col, cD, wD); col = mix(col, cV, wV); col = mix(col, cR, wR);
          // grandes taches de variation (prés plus secs ou plus verts)
          float macro = texture2D(tG, vWP.xz * .0011 + .5).g;
          col *= mix(.8, 1.18, macro);
          col = mix(col, col * vec3(1.08, 1.0, .82), smoothstep(.45, .7, texture2D(tR, vWP.xz * .0016).r) * (1.0 - wV));
          // sous le tapis d'herbe : sol ombré
          float gz = (1.0 - smoothstep(uGrassR * .6, uGrassR, length(vWP.xz - uCam.xz))) * (1.0 - wV) * (1.0 - wD) * (1.0 - wR);
          col = mix(col, col * vec3(.8, .86, .7), gz * .5);
          diffuseColor = vec4(col, 1.0);`)
        .replace('#include <normal_fragment_maps>', `
          if (dist < 120.0) {
            vec3 ng = texture2D(nG, vWP.xz * .045).xyz * 2.0 - 1.0, nv = texture2D(nV, vWP.xz * .32).xyz * 2.0 - 1.0;
            vec3 nn = mix(ng, nv, vAw.x);
            float k = (1.0 - smoothstep(60.0, 120.0, dist)) * .9;
            vec3 wn = normalize(normalize(vWN) + vec3(nn.x, 0.0, -nn.y) * k);
            normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
          }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.97, .9, vAw.x);');
    };
    m.customProgramCacheKey = () => 'terrainD';
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true;
    return mesh;
  }

  /* ---------- ciel photographié ---------- */
  let skyMesh = null;
  function skyDome(img, info) {
    const t = TL.load(img); t.encoding = THREE.sRGBEncoding; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
    const m = new THREE.ShaderMaterial({
      uniforms: { t: { value: t }, K: { value: info.K }, rows: { value: info.rows }, haze: { value: new THREE.Color() }, mul: { value: 1 } },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `uniform sampler2D t; uniform float K, rows, mul; uniform vec3 haze; varying vec3 vD;
        void main(){ vec3 d = normalize(vD); float el = asin(clamp(d.y, -1.0, 1.0));
          float u = atan(d.z, d.x) / 6.2831853 + .5;
          float v = (1.5707963 - el) / (3.14159265 * rows);
          vec3 c = texture2D(t, vec2(u, 1.0 - min(v, .995))).rgb;
          c = pow(c, vec3(2.2)) * K * mul;
          float below = smoothstep(.96, 1.0, v);
          c = mix(c, haze, below);
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(5000, 48, 24), m); mesh.frustumCulled = false; mesh.renderOrder = -1;
    return mesh;
  }

  /* ---------- herbe photographiée (cartes croisées) autour de la caméra ---------- */
  const GR = { mesh: null, n: 0, cx: 1e9, cz: 1e9 };
  function grassInit(scene, count) {
    const tx = tex('herbe.png'); tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
    // touffe : 3 plans croisés, 4 variantes dans l'atlas
    const geo = new THREE.BufferGeometry(), pos = [], uv = [], nor = [], idx = [];
    for (let p = 0; p < 3; p++) {
      const a = p / 3 * Math.PI, ca = Math.cos(a) * .5, sa = Math.sin(a) * .5, b = pos.length / 3;
      pos.push(-ca, 0, -sa, ca, 0, sa, ca, 1, sa, -ca, 1, -sa);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      for (let k = 0; k < 4; k++) nor.push(0, 1, 0);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
    const vari = new Float32Array(count); geo.setAttribute('aV', new THREE.InstancedBufferAttribute(vari, 1));
    const m = new THREE.MeshStandardMaterial({ map: tx, alphaTest: .4, side: THREE.DoubleSide, roughness: .85, color: new THREE.Color(.95, 1, .85) });
    m.onBeforeCompile = sh => {
      sh.uniforms.uCam = U.uCam; sh.uniforms.uGrassR = U.uGrassR; sh.uniforms.uTime = U.uTime;
      sh.vertexShader = 'attribute float aV; uniform vec3 uCam; uniform float uGrassR, uTime;\n' + sh.vertexShader
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvUv = vec2((uv.x + floor(aV)) * .25, uv.y);')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec4 wp0 = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float dg = length(wp0.xz - uCam.xz);
          float fade = 1.0 - smoothstep(uGrassR * .65, uGrassR, dg);
          transformed *= fade;
          transformed.x += sin(uTime * 1.7 + wp0.x * .3 + wp0.z * .2) * .05 * position.y;`)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = vec3(0.0, 1.0, 0.0);');
    };
    m.customProgramCacheKey = () => 'grassD';
    const mesh = new THREE.InstancedMesh(geo, m, count); mesh.frustumCulled = false; mesh.receiveShadow = true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh); GR.mesh = mesh; GR.n = count; GR.vari = vari;
  }
  const _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _s4 = new THREE.Vector3(), _p4 = new THREE.Vector3(), _y4 = new THREE.Vector3(0, 1, 0);
  function grassUpdate(cx, cz) {
    if (!GR.mesh) return;
    const step = 6, gx = Math.round(cx / step), gz = Math.round(cz / step);
    if (gx === GR.cx && gz === GR.cz) return; GR.cx = gx; GR.cz = gz;
    const R = U.uGrassR.value, cell = Math.sqrt(Math.PI * R * R / GR.n) * .95;
    const x0 = Math.floor((cx - R) / cell), x1 = Math.ceil((cx + R) / cell), z0 = Math.floor((cz - R) / cell), z1 = Math.ceil((cz + R) / cell);
    let n = 0; const o = { s: 0 };
    for (let iz = z0; iz <= z1 && n < GR.n; iz++) for (let ix = x0; ix <= x1 && n < GR.n; ix++) {
      const r1 = hash2(ix * 1.3, iz * .7), r2 = hash2(ix * .9 + 7, iz * 1.1 + 3), r3 = hash2(ix + 11, iz - 5);
      const x = (ix + r1) * cell, z = (iz + r2) * cell;
      if ((x - cx) ** 2 + (z - cz) ** 2 > R * R) continue;
      if (inPad(x, z)) continue;
      const q = query(x, z);
      if (q.i >= 0) { const a = Math.abs(q.lat), left = q.lat > 0, off = left ? T.offL[q.i] : T.offR[q.i]; if (a < HW + 2.2) continue; const grv = left ? T.grvL[q.i] : T.grvR[q.i]; if (grv && a < off + .5) continue }
      const dp = Math.max(PAD.x0 - x, x - PAD.x1, PAD.z0 - z, z - PAD.z1, 0); if (dp < 1.5) continue;
      const h = terrainH(x, z);
      const sc = .45 + r3 * .55 + (fbm(x * .05, z * .05, 2) - .3) * .6;
      if (sc < .25) continue;
      _q4.setFromAxisAngle(_y4, r1 * 6.28); _s4.set(sc * 1.3, sc * .46, sc * 1.3); _p4.set(x, h - .03, z);
      _m4.compose(_p4, _q4, _s4); GR.mesh.setMatrixAt(n, _m4); GR.vari[n] = Math.floor(r2 * 4) % 4; n++;
    }
    GR.mesh.count = n; GR.mesh.instanceMatrix.needsUpdate = true; GR.mesh.geometry.attributes.aV.needsUpdate = true;
  }

  /* ---------- buissons et rochers ---------- */
  function scatter(scene, buissonGltf, quality) {
    const pts = [];
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const want = quality > 1 ? 520 : 260;
    for (let t = 0; t < want * 30 && pts.length < want; t++) {
      const x = -650 + rnd() * 1300, z = -450 + rnd() * 1100;
      if (inPad(x, z)) continue;
      const dp = Math.max(PAD.x0 - x, x - PAD.x1, PAD.z0 - z, z - PAD.z1, 0); if (dp < 4) continue;
      const q = query(x, z);
      if (q.i >= 0) { const a = Math.abs(q.lat), off = q.lat > 0 ? T.offL[q.i] : T.offR[q.i]; if (a < off + 2.5) continue }
      if (fbm(x * .012, z * .012, 3) < .48 && rnd() > .25) continue; // en bosquets
      pts.push([x, z, rnd(), rnd()]);
    }
    const group = new THREE.Group();
    if (buissonGltf) {
      // un maillage instancié par partie du buisson
      const parts = [];
      buissonGltf.scene.updateMatrixWorld(true);
      buissonGltf.scene.traverse(o => { if (o.isMesh) parts.push(o) });
      const bb = new THREE.Box3().setFromObject(buissonGltf.scene), sz = bb.getSize(new THREE.Vector3());
      const norm = 1.6 / Math.max(sz.x, sz.z);
      const nB = Math.floor(pts.length * .8);
      for (const p of parts) {
        const mat = p.material; mat.alphaTest = .5; mat.side = THREE.DoubleSide; if (mat.map) mat.map.anisotropy = ANI;
        if (mat.color) mat.color.multiplyScalar(.85);
        const im = new THREE.InstancedMesh(p.geometry, mat, nB); im.castShadow = true; im.receiveShadow = true;
        for (let i = 0; i < nB; i++) {
          const [x, z, r1, r2] = pts[i], s = norm * (.7 + r1 * 1.3);
          _q4.setFromAxisAngle(_y4, r2 * 6.28); _s4.set(s, s * (.8 + r2 * .5), s); _p4.set(x, terrainH(x, z) - .1, z);
          _m4.compose(_p4, _q4, _s4).multiply(p.matrixWorld); im.setMatrixAt(i, _m4);
        }
        group.add(im);
      }
    }
    // rochers : sphères déformées, texture de roche
    const rg = new THREE.IcosahedronGeometry(1, 3), rp = rg.attributes.position;
    for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i); const d = .75 + fbm(x * 1.7 + 4, z * 1.7 + y * 1.3, 3) * .55; rp.setXYZ(i, x * d * 1.25, y * d * .7, z * d) }
    rg.computeVertexNormals();
    const rm = new THREE.MeshStandardMaterial({ map: tex('roche_c.jpg', .6), normalMap: tex('roche_n.jpg', .6, false), roughness: .92 });
    const nR = pts.length - Math.floor(pts.length * .8);
    const rim = new THREE.InstancedMesh(rg, rm, nR); rim.castShadow = true; rim.receiveShadow = true;
    for (let i = 0; i < nR; i++) {
      const [x, z, r1, r2] = pts[pts.length - 1 - i], s = .4 + r1 * r1 * 1.8;
      _q4.setFromEuler(new THREE.Euler(r2 * .4, r1 * 6.28, r2 * .3)); _s4.set(s, s, s); _p4.set(x, terrainH(x, z) - s * .25, z);
      _m4.compose(_p4, _q4, _s4); rim.setMatrixAt(i, _m4);
    }
    group.add(rim);
    scene.add(group);
    return group;
  }

  /* ---------- montage ---------- */
  function build(scene, loader, opts) {
    TL = loader; ANI = opts.aniso || 8;
    buildTrack();
    const g = new THREE.Group();
    g.add(trackMesh()); g.add(startLine()); g.add(padMesh()); g.add(wallMeshes()); g.add(terrainMesh(opts.quality));
    scene.add(g);
    return g;
  }
  // points de départ
  function spawn(k) {
    if (k === 'aire') return { x: (PAD.x0 + PAD.x1) / 2 - 60, z: PAD.z1 - 25, yaw: Math.PI / 2 };
    const i = 40; return { x: T.px[i], z: T.pz[i], yaw: Math.atan2(T.tx[i], T.tz[i]) };
  }
  // mini-carte : contour du tracé
  function outline(step = 6) { const o = []; for (let i = 0; i < T.N; i += step) o.push([T.px[i], T.pz[i]]); return o }

  return { HW, PAD, T, U, build, ground, wall, terrainH, query, inPad, skyDome, grassInit, grassUpdate, scatter, spawn, outline, fbm };
})();
