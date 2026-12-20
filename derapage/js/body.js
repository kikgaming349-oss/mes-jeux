// ===== Dérapage — générateur de carrosseries =====
// Une carrosserie lisse est construite à partir d'un profil latéral, d'une vue de dessus et de sections
// arrondies (surface paramétrique continue). Vitres, joints de portes et poignées sont peints dans une
// texture calculée en 3D (bords nets) ; phares, feux, calandre et plaques sont des « décalques » collés
// sur la surface. Roues, jantes, freins, rétroviseurs, ailerons et échappements sont des maillages.
'use strict';

const BODY = (() => {
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t) };

  // interpolation cubique monotone (pas de dépassement entre les points)
  function mono(xs, ys) {
    const n = xs.length, d = [], m = new Array(n);
    for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = m[i + 1] = 0; continue }
      const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i] }
    }
    return x => {
      if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
      let i = 0; while (x > xs[i + 1]) i++;
      const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
    };
  }

  /* ---------- formes types ---------- */
  const TYPES = {
    coupe: { H: 1.32, fw0: .37, fw1: .52, fr1: .70, fr2: .86, zn: .64, zh: .96, zd: 1.0, belt: [.8, .88], tumble: .74, rear: 'fast', doors: 2 },
    berline: { H: 1.43, fw0: .33, fw1: .46, fr1: .70, fr2: .84, zn: .68, zh: 1.0, zd: 1.03, belt: [.86, .92], tumble: .78, rear: 'notch', doors: 4 },
    break: { H: 1.46, fw0: .32, fw1: .45, fr1: .93, fr2: .985, zn: .68, zh: 1.0, zd: 1.05, belt: [.86, .93], tumble: .8, rear: 'wagon', doors: 4 },
    hatch: { H: 1.45, fw0: .30, fw1: .46, fr1: .80, fr2: .965, zn: .7, zh: .98, zd: 1.0, belt: [.84, .9], tumble: .78, rear: 'hatch', doors: 2 },
    super: { H: 1.12, fw0: .34, fw1: .53, fr1: .66, fr2: .88, zn: .5, zh: .8, zd: .9, belt: [.66, .8], tumble: .7, rear: 'fast', doors: 2 },
    muscle: { H: 1.36, fw0: .42, fw1: .56, fr1: .72, fr2: .85, zn: .78, zh: 1.0, zd: 1.02, belt: [.86, .9], tumble: .76, rear: 'fast', doors: 2 },
    suv: { H: 1.7, fw0: .3, fw1: .43, fr1: .93, fr2: .985, zn: .86, zh: 1.16, zd: 1.2, belt: [1.06, 1.12], tumble: .82, rear: 'wagon', doors: 4, gc: .2 },
    pickup: { H: 1.82, fw0: .3, fw1: .41, fr1: .55, fr2: .565, zn: .98, zh: 1.22, zd: 1.18, belt: [1.12, 1.16], tumble: .84, rear: 'bed', doors: 4, gc: .23 },
    van: { H: 1.95, fw0: .1, fw1: .26, fr1: .96, fr2: .99, zn: 1.0, zh: 1.18, zd: 1.85, belt: [1.1, 1.2], tumble: .9, rear: 'wagon', doors: 2, gc: .16 }
  };

  /* ---------- la surface ---------- */
  function makeShape(sh0) {
    const sh = Object.assign({}, TYPES[sh0.type || 'coupe'], sh0);
    const L = sh.L, W2 = sh.W / 2, H = sh.H, R = sh.R;
    const xF = L / 2, xR = -L / 2, xa = xF - sh.ovF, xb = xa - sh.wb;
    const X = f => xF - f * L;
    const xw0 = X(sh.fw0), xw1 = X(sh.fw1), xr1 = X(sh.fr1), xr2 = X(sh.fr2);
    const zn = sh.zn, zh = sh.zh, zd = sh.zd;
    const rF = sh.capF || .26, rR = sh.capR || .2;
    const gc = sh.gc || .13;
    const duck = sh.spoiler === 'duck' ? .035 : 0;
    // profil du dessus (x croissant = vers l'avant)
    let px, pz;
    if (sh.rear === 'wagon') { px = [xR, xR + .06, xr2, xr1, (xr1 + xw1) / 2, xw1, xw0, xF - .32, xF - .08, xF]; pz = [zd + .02, zd + .1, H - .06, H - .01, H, H - .01, zh, zn + .07, zn + .01, zn - .02] }
    else if (sh.rear === 'hatch') { px = [xR, xR + .08, xr2, xr1, (xr1 + xw1) / 2, xw1, xw0, xF - .32, xF - .08, xF]; pz = [zd - .03, zd + .04, zd + .14, H - .02, H, H - .01, zh, zn + .07, zn + .01, zn - .02] }
    else if (sh.rear === 'bed') { px = [xR, xR + .1, xr2 - .02, xr2 + .01, xr1, (xr1 + xw1) / 2, xw1, xw0, xF - .32, xF - .08, xF]; pz = [zd - .02, zd, zd, H - .25, H - .01, H, H - .01, zh, zn + .06, zn + .01, zn - .02] }
    else { px = [xR, xR + .12, xr2, xr1, (xr1 + xw1) / 2, xw1, xw0, xF - .32, xF - .08, xF]; pz = [zd - .05 + duck, zd + duck * 1.4, zd + .02, H - .01, H, H - .01, zh, zn + .07, zn + .01, zn - .02] }
    if (sh.rear === 'notch') { px.splice(2, 0, xr2 + (xR + .12 - xr2) * .5); pz.splice(2, 0, zd + .012); px.sort((a, b) => a - b) }
    const top = mono(px, pz);
    const beltL = x => lerp(sh.belt[1], sh.belt[0], clamp((x - xR) / L, 0, 1));
    const plan = x => {
      const df = (x - (xF - .7)) / .7, dr = ((xR + .6) - x) / .6;
      return 1 - (sh.taperF || .1) * clamp(df, 0, 1) ** 2 - (sh.taperR || .07) * clamp(dr, 0, 1) ** 2;
    };
    const Ra = R + .055;
    const flare = sh.flare || .02;
    const bump = x => Math.max(Math.exp(-(((x - xa) / (Ra + .2)) ** 4)), Math.exp(-(((x - xb) / (Ra + .2)) ** 4)) * (sh.flareR || 1.25));
    const cab = x => sh.rear === 'bed' && x < xr2 ? 0 : sm((xw0 - x) / Math.max(.05, xw0 - xw1)) * sm((x - xr2) / Math.max(.05, xr1 - xr2) + (sh.rear === 'wagon' ? .6 : 0));
    const zgL = x => gc + .05 * clamp((x - xa - Ra) / (xF - xa - Ra), 0, 1) ** 2 + .05 * clamp((xb - Ra - x) / (xb - Ra - xR), 0, 1) ** 2;
    const SK = .06; // galbe des flancs
    function section(x) {
      const zt = top(x), zg = zgL(x), p = plan(x);
      const zb = Math.min(beltL(x), zt - .045);
      const fb = flare * bump(x);
      const w = W2 * p + fb;
      const c = cab(x);
      const wr = W2 * p * lerp(sh.hoodK || .86, sh.tumble, c);
      const yb = W2 * p * (1 - .36 * SK) + fb * .25;
      const rr = clamp((zt - zb) * .35, .018, .075);
      return { x, zt, zg, zb, w, wr, yb, rr, rb: .075, crown: lerp(.018, .03, c), c };
    }
    // point d'une demi-section ; v de 0 (dessous, centre) à 1 (dessus, centre)
    function half(S, v, o) {
      const wc = S.w * (1 - .16 * SK);
      let y, z, lab;
      if (v < .1) { const t = v / .1; y = t * (wc - S.rb); z = S.zg; lab = 0 }
      else if (v < .2) { const a = -Math.PI / 2 + (v - .1) / .1 * Math.PI / 2; y = wc - S.rb + S.rb * Math.cos(a); z = S.zg + S.rb + S.rb * Math.sin(a); lab = 1 }
      else if (v < .5) { const t = (v - .2) / .3; z = S.zg + S.rb + t * (S.zb - S.zg - S.rb); y = S.w * (1 - SK * (t - .4) ** 2) + (S.yb - S.w * (1 - SK * .36)) * t * t; lab = 2 }
      else if (v < .8) {
        const t = (v - .5) / .3, u = 1 - t;
        const z0 = S.zb, z2 = S.zt - S.rr, y0 = S.yb, y2 = S.wr;
        const y1 = y0 + .006, z1 = z0 + (z2 - z0) * .5;
        y = u * u * y0 + 2 * u * t * y1 + t * t * y2; z = u * u * z0 + 2 * u * t * z1 + t * t * z2; lab = 3;
      } else if (v < .88) {
        const t = (v - .8) / .08, u = 1 - t;
        const ye = S.wr - S.rr, ze = S.zt + S.crown * (1 - (ye / S.wr) ** 2);
        y = u * u * S.wr + 2 * u * t * S.wr + t * t * ye; z = u * u * (S.zt - S.rr) + 2 * u * t * ze + t * t * ze; lab = 4;
      } else { const t = (v - .88) / .12; y = (S.wr - S.rr) * (1 - t); z = S.zt + S.crown * (1 - (y / S.wr) ** 2); lab = 5 }
      o.y = y; o.z = z; o.lab = lab; return o;
    }
    // stations : bout arrière (calotte), milieu, bout avant (calotte)
    const NCr = 20, NCf = 24, NM = 120, NS = NCr + NM + NCf;
    const xm0 = xR + rR, xm1 = xF - rF, P = 3;
    // paramètre continu de station sp ∈ [0,1] → { x de base, k (échelle de la calotte), xd (x réel) }
    function station(sp) {
      const i = sp * NS;
      if (i <= NCr) { const k = i / NCr; return { xb: xm0, k, xd: xm0 - rR * Math.pow(1 - Math.pow(k, P), 1 / P), end: -1 } }
      if (i >= NCr + NM) { const k = (NS - i) / NCf; return { xb: xm1, k, xd: xm1 + rF * Math.pow(1 - Math.pow(k, P), 1 / P), end: 1 } }
      const x = lerp(xm0, xm1, (i - NCr) / NM); return { xb: x, k: 1, xd: x, end: 0 };
    }
    const tmp = { y: 0, z: 0, lab: 0 };
    // point de surface : V ∈ [0,1] fait le tour (0 = dessous, .5 = dessus, gauche puis droite)
    function point(st, S, V, o) {
      const left = V <= .5, v = left ? V * 2 : (1 - V) * 2;
      half(S, v, tmp);
      let y = tmp.y, z = tmp.z;
      if (st.k < 1) { const zc = (S.zg + Math.min(S.zt, S.zb + .2)) / 2; y *= st.k; z = zc + (z - zc) * st.k }
      o.x = st.xd; o.y = left ? y : -y; o.z = z; o.lab = tmp.lab; o.k = st.k; o.end = st.end; o.ay = y;
      return o;
    }
    return { sh, L, W2, H, R, Ra, xF, xR, xa, xb, xw0, xw1, xr1, xr2, zn, zh, zd, gc, section, point, station, NS, NCr, NCf, NM, top, cab, X };
  }

  /* ---------- texture de carrosserie : peinture, vitres, joints ---------- */
  // classes : 0 peinture, 1 vitre, 2 noir brillant, 3 plastique mat, 4 chrome, 5 joint, 6 carbone
  function bodyClasses(G, TW, TH) {
    const sh = G.sh, cls = new Uint8Array(TW * TH), o = {};
    const xB = sh.doors === 4 ? lerp(G.xw1, G.xr1, .5) : lerp(G.xw1, G.xr1, .62);
    const cpw = sh.rear === 'notch' ? .1 : sh.rear === 'wagon' ? .06 : .05;
    const hasRW = sh.rear !== 'bed' || true;
    for (let u = 0; u < TW; u++) {
      const st = G.station((u + .5) / TW), S = G.section(st.xb);
      for (let j = 0; j < TH; j++) {
        G.point(st, S, (j + .5) / TH, o);
        let c = 0;
        const x = o.x, z = o.z, ay = o.ay, lab = o.lab;
        if (st.k < .999) {
          // bouts : bas de bouclier en plastique pour certains modèles
          if (sh.lowerBlack && z < S.zg + .1) c = 3;
          cls[j * TW + u] = c; continue;
        }
        // pare-brise
        if (lab >= 4 && x < G.xw0 - .02 && x > G.xw1) {
          const d = Math.min(G.xw0 - .035 - x, x - G.xw1 - .025, S.wr - .05 - ay);
          if (d > .018) c = 1; else if (d > 0) c = 2;
        }
        // lunette arrière
        if (lab >= 4 && x > G.xr2 && x < G.xr1 + .02 && sh.rear !== 'bed') {
          const d = Math.min(x - G.xr2 - .035, G.xr1 + .015 - x, S.wr - .055 - ay);
          if (d > .018) c = 1; else if (d > 0) c = 2;
        }
        if (sh.rear === 'bed' && lab >= 3 && x > G.xr2 && x < G.xr1 && Math.abs(x - G.xr2) < .1) {
          const d = Math.min(z - (S.zb + .1), S.zt - .06 - z, S.wr - .14 - ay);
          if (lab === 3 && d > .015) c = 1;
        }
        // vitres latérales
        if (lab === 3) {
          const fA = (z - G.zh) / Math.max(.1, G.H - G.zh), fC = (z - G.zd) / Math.max(.1, G.H - G.zd);
          const xA = G.xw0 + (G.xw1 - G.xw0) * clamp(fA, 0, 1.2) - .07;
          const xC = sh.rear === 'bed' ? G.xr1 + .08 : G.xr2 + (G.xr1 - G.xr2) * clamp(fC, 0, 1.2) + cpw;
          const d = Math.min(z - (S.zb + .03), (S.zt - S.rr - .03) - z, xA - x, x - xC);
          if (d > .016) c = Math.abs(x - xB) < .035 ? 2 : 1; else if (d > 0) c = 2;
        }
        // joints de carrosserie, poignées, trappe à essence
        if (c === 0) {
          const zs = z > S.zg + .1 && z < S.zb - .005;
          const ln = (a, b) => Math.abs(a - b) < .0045;
          if ((lab === 2 || lab === 3) && zs) {
            if (ln(x, G.xw0 + .03)) c = 5;
            if (ln(x, xB + (sh.doors === 2 ? .12 : 0))) c = 5;
            if (sh.doors === 4 && ln(x, G.xb + G.Ra + .1) && z > G.R + G.Ra * .5) c = 5;
            if (z > S.zb - .085 && z < S.zb - .055) {
              const hx = xB - .1;
              if (x > hx - .07 && x < hx + .07) c = 4;
              if (sh.doors === 4 && x > G.xb + G.Ra + .22 && x < G.xb + G.Ra + .34) c = 4;
            }
            if (o.y < 0 && Math.abs(Math.hypot(x - (G.xb + .05), z - (S.zb - .12)) - .065) < .005) c = 5;
          }
          if (lab >= 3 && x > G.xw0 && ln(x, G.xw0 + .045)) c = 5; // bord arrière du capot
          if (lab >= 3 && x > G.xw0 && x < G.xF - .3 && ln(ay, S.wr - .025)) c = 5; // côtés du capot
          if (sh.rear === 'notch' && lab >= 3 && x < G.xr2 && x > G.xR + .2 && (ln(x, G.xr2 - .04) || ln(ay, S.wr - .03))) c = 5;
          if ((lab === 1 || lab === 2) && ln(x, G.xa + G.Ra + .12) && z < S.zb - .05) c = 5;
          if ((lab === 1 || lab === 2) && ln(x, G.xb - G.Ra - .1) && z < S.zb - .05) c = 5;
          if (sh.lowerBlack && (lab <= 1 || (lab === 2 && z < S.zg + .14))) c = 3;
          if (sh.skirt && lab <= 2 && z < S.zg + .09 && x > G.xb + G.Ra && x < G.xa - G.Ra) c = sh.skirt === 'carbon' ? 6 : 3;
          if (sh.roofC && lab >= 4 && x < G.xw1 - .02 && x > G.xr1 + .02) c = sh.roofC === 'carbon' ? 6 : 2;
        }
        cls[j * TW + u] = c;
      }
    }
    return cls;
  }

  const FIN = {
    vernis: { rough: .32, metal: 0, cc: 1, ccr: .03 },
    metal: { rough: .38, metal: .75, cc: 1, ccr: .03 },
    nacre: { rough: .3, metal: .5, cc: 1, ccr: .02 },
    mat: { rough: .62, metal: .2, cc: 0, ccr: .4 },
    chrome: { rough: .06, metal: 1, cc: .5, ccr: .02 }
  };
  function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] }
  function paintTex(cls, TW, TH, cv, ormCv, hex, fin) {
    const g = cv.getContext('2d'), id = g.createImageData(TW, TH), d = id.data;
    const go = ormCv.getContext('2d'), io = go.createImageData(TW, TH), e = io.data;
    const [r, gg, b] = hexRGB(hex), F = FIN[fin] || FIN.vernis;
    const tab = [
      [r, gg, b, F.rough, F.metal], [6, 8, 10, .04, 0], [9, 9, 10, .18, 0], [26, 26, 27, .7, 0],
      [205, 205, 210, .08, 1], [r * .28, gg * .28, b * .28, .6, 0], [34, 34, 36, .3, .3]
    ];
    for (let i = 0; i < cls.length; i++) {
      const t = tab[cls[i]], k = i * 4;
      d[k] = t[0]; d[k + 1] = t[1]; d[k + 2] = t[2]; d[k + 3] = 255;
      e[k] = 255; e[k + 1] = t[3] * 255; e[k + 2] = t[4] * 255; e[k + 3] = 255;
    }
    g.putImageData(id, 0, 0); go.putImageData(io, 0, 0);
    // carbone : petit motif tissé
    return F;
  }

  /* ---------- maillage de la caisse ---------- */
  function bodyGeometry(G) {
    const NS = G.NS, NV = 128;
    const pos = new Float32Array((NS + 1) * (NV + 1) * 3), uv = new Float32Array((NS + 1) * (NV + 1) * 2);
    const meta = new Float32Array((NS + 1) * (NV + 1) * 2); // lab, k
    const o = {};
    for (let i = 0; i <= NS; i++) {
      const st = G.station(i / NS), S = G.section(st.xb);
      for (let j = 0; j <= NV; j++) {
        G.point(st, S, j / NV, o);
        let x = o.x, z = o.z;
        // passages de roue : la tôle est repoussée sur le cercle de l'arche
        if (o.k > .999 && o.lab <= 2 && o.ay > S.w - .36) {
          for (const xc of [G.xa, G.xb]) {
            const dx = x - xc, dz = z - G.R, dd = Math.hypot(dx, dz);
            if (dd < G.Ra) { const s = G.Ra / Math.max(1e-4, dd); x = xc + dx * s; z = G.R + (dd < 1e-3 ? G.Ra : dz * s); if (z < G.R) z = G.R + Math.abs(z - G.R) }
          }
        }
        const k = i * (NV + 1) + j;
        pos[k * 3] = o.y; pos[k * 3 + 1] = z; pos[k * 3 + 2] = x;
        uv[k * 2] = i / NS; uv[k * 2 + 1] = j / NV;
        meta[k * 2] = o.lab; meta[k * 2 + 1] = o.k;
      }
    }
    const idx = [];
    for (let i = 0; i < NS; i++) for (let j = 0; j < NV; j++) {
      const a = i * (NV + 1) + j, b = a + NV + 1, c = b + 1, d = a + 1;
      idx.push(a, d, b, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    // pôles des calottes et couture du dessous : normales propres
    const N = g.attributes.normal;
    for (let j = 0; j <= NV; j++) { N.setXYZ(j, 0, 0, -1); N.setXYZ(NS * (NV + 1) + j, 0, 0, 1) }
    for (let i = 0; i <= NS; i++) { const a = i * (NV + 1), b = a + NV; const nx = (N.getX(a) + N.getX(b)) / 2, ny = (N.getY(a) + N.getY(b)) / 2, nz = (N.getZ(a) + N.getZ(b)) / 2, l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(a, nx / l, ny / l, nz / l); N.setXYZ(b, nx / l, ny / l, nz / l) }
    g.userData = { NS, NV };
    return g;
  }

  // décalque : morceau de la surface (projection plane) avec sa propre matière
  // axis : 'f' avant, 'r' arrière, 't' dessus, 's' côté ; box = [a0, a1, b0, b1] dans le plan de projection
  function decal(bg, axis, box, mat, off = .004, mirror = false) {
    const P = bg.attributes.position, N = bg.attributes.normal, I = bg.index.array;
    const pr = (k) => {
      const x = P.getX(k), y = P.getY(k), z = P.getZ(k);
      if (axis === 'f' || axis === 'r') return [mirror ? -x : x, y, axis === 'f' ? N.getZ(k) : -N.getZ(k)];
      if (axis === 't') return [mirror ? -x : x, z, N.getY(k)];
      return [z, y, mirror ? -N.getX(k) : N.getX(k)];
    };
    const mapV = new Map(), pos = [], nor = [], uv = [], idx = [];
    const [a0, a1, b0, b1] = box, ea = (a1 - a0) * .08 + .02, eb = (b1 - b0) * .08 + .02;
    for (let t = 0; t < I.length; t += 3) {
      let ok = true, inBox = false;
      for (let q = 0; q < 3; q++) {
        const [a, b, n] = pr(I[t + q]);
        if (n < .15) { ok = false; break }
        if (a > a0 - ea && a < a1 + ea && b > b0 - eb && b < b1 + eb) inBox = true;
      }
      if (!ok || !inBox) continue;
      // les trois sommets doivent être proches de la boîte
      let near = true;
      for (let q = 0; q < 3; q++) { const [a, b] = pr(I[t + q]); if (a < a0 - ea * 3 || a > a1 + ea * 3 || b < b0 - eb * 3 || b > b1 + eb * 3) near = false }
      if (!near) continue;
      // côté : ne garder que le bon flanc
      if (axis === 's') { const x = P.getX(I[t]); if (mirror ? x > 0 : x < 0) continue }
      for (let q = 0; q < 3; q++) {
        const k = I[t + q];
        let v = mapV.get(k);
        if (v === undefined) {
          v = pos.length / 3; mapV.set(k, v);
          const nx = N.getX(k), ny = N.getY(k), nz = N.getZ(k);
          pos.push(P.getX(k) + nx * off, P.getY(k) + ny * off, P.getZ(k) + nz * off); nor.push(nx, ny, nz);
          const [a, b] = pr(k); uv.push((a - a0) / (a1 - a0), (b - b0) / (b1 - b0));
        }
        idx.push(v);
      }
    }
    if (!idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.renderOrder = 1; return m;
  }

  /* ---------- dessins des phares, feux, calandres ---------- */
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }
  function poly(g, pts) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath() }
  // canvas : y vers le bas = z vers le haut ; u = côté intérieur (0) → extérieur (1) pour un phare gauche
  function headCanvas(style) {
    const W = 256, H = 128, c = canvas(W, H), e = canvas(W, H), g = c.getContext('2d'), ge = e.getContext('2d');
    ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
    const shape = (gg) => {
      if (style === 'round2') { gg.beginPath(); gg.arc(W * .3, H * .5, H * .44, 0, 7); gg.arc(W * .74, H * .5, H * .44, 0, 7) }
      else if (style === 'slim') poly(gg, [[4, H * .35], [W - 6, H * .08], [W - 2, H * .55], [10, H * .78]]);
      else if (style === 'angry') poly(gg, [[4, H * .2], [W - 30, H * .02], [W - 2, H * .5], [W - 20, H * .96], [14, H * .9]]);
      else if (style === 'r34') poly(gg, [[3, H * .12], [W - 40, H * .04], [W - 3, H * .4], [W - 18, H * .95], [8, H * .9]]);
      else if (style === 'r35') poly(gg, [[4, H * .45], [W * .5, H * .12], [W - 4, H * .04], [W - 10, H * .55], [W * .55, H * .9], [12, H * .96]]);
      else rr(gg, 3, 3, W - 6, H - 6, H * .28);
    };
    shape(g); g.save(); g.clip();
    // boîtier : chrome sombre en dégradé
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#3b3e44'); gr.addColorStop(.5, '#14161a'); gr.addColorStop(1, '#2a2c31');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // optiques
    const lens = (x, y, r) => {
      const rg = g.createRadialGradient(x - r * .25, y - r * .3, r * .05, x, y, r);
      rg.addColorStop(0, '#ffffff'); rg.addColorStop(.25, '#cdd3db'); rg.addColorStop(.6, '#6c737d'); rg.addColorStop(.85, '#1e2126'); rg.addColorStop(1, '#aab0b8');
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.strokeStyle = 'rgba(220,225,232,.8)'; g.lineWidth = 2; g.stroke();
      ge.fillStyle = '#d9e4ff'; ge.beginPath(); ge.arc(x, y, r * .55, 0, 7); ge.fill();
    };
    if (style === 'round2') { lens(W * .3, H * .5, H * .3); lens(W * .74, H * .5, H * .3) }
    else if (style === 'slim') { lens(W * .25, H * .48, H * .17); lens(W * .52, H * .38, H * .17); lens(W * .78, H * .3, H * .17) }
    else { lens(W * .3, H * .5, H * .26); lens(W * .64, H * .46, H * .2) }
    // feux de jour : bande LED
    g.strokeStyle = '#f4f8ff'; g.lineWidth = 6; ge.strokeStyle = '#ffffff'; ge.lineWidth = 6;
    const drl = gg => { gg.beginPath(); if (style === 'r35') { gg.moveTo(W * .1, H * .8); gg.lineTo(W * .55, H * .72); gg.lineTo(W * .92, H * .45) } else if (style === 'round2') { gg.arc(W * .3, H * .5, H * .38, 0, 7) } else { gg.moveTo(W * .08, H * .86); gg.lineTo(W * .94, H * .8) } gg.stroke() };
    drl(g); drl(ge);
    // clignotant orange
    g.fillStyle = '#d6892a'; g.globalAlpha = .55; g.fillRect(W * .86, H * .15, W * .1, H * .25); g.globalAlpha = 1;
    g.restore();
    // reflet sur la glace
    const hl = g.createLinearGradient(0, 0, W, H); hl.addColorStop(0, 'rgba(255,255,255,.18)'); hl.addColorStop(.4, 'rgba(255,255,255,0)'); g.fillStyle = hl; shape(g); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.9)'; g.lineWidth = 4; shape(g); g.stroke();
    return { c, e, shape };
  }
  function tailCanvas(style) {
    const W = 256, H = 128, c = canvas(W, H), e = canvas(W, H), g = c.getContext('2d'), ge = e.getContext('2d');
    ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
    const shape = gg => {
      if (style === 'quad') { gg.beginPath(); gg.arc(W * .28, H * .5, H * .44, 0, 7); gg.arc(W * .72, H * .5, H * .44, 0, 7) }
      else if (style === 'round') { gg.beginPath(); gg.arc(W * .5, H * .5, H * .46, 0, 7) }
      else if (style === 'slim') poly(gg, [[2, H * .3], [W - 2, H * .1], [W - 2, H * .55], [2, H * .75]]);
      else if (style === 'bar') rr(gg, 1, H * .2, W - 2, H * .6, H * .2);
      else if (style === 'L') poly(gg, [[2, H * .1], [W - 2, H * .1], [W - 2, H * .95], [W * .62, H * .95], [W * .62, H * .55], [2, H * .55]]);
      else rr(gg, 3, 3, W - 6, H - 6, H * .2);
    };
    shape(g); g.save(); g.clip();
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#7a0d12'); gr.addColorStop(.5, '#3a0406'); gr.addColorStop(1, '#5c080c');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    ge.save(); shape(ge); ge.clip();
    if (style === 'quad' || style === 'round') {
      const cs = style === 'quad' ? [W * .28, W * .72] : [W * .5];
      for (const x of cs) {
        g.strokeStyle = '#ff4b4b'; g.lineWidth = 9; g.beginPath(); g.arc(x, H * .5, H * .3, 0, 7); g.stroke();
        g.fillStyle = '#25060a'; g.beginPath(); g.arc(x, H * .5, H * .18, 0, 7); g.fill();
        g.fillStyle = '#e8e8ea'; g.beginPath(); g.arc(x, H * .5, H * .08, 0, 7); g.fill();
        ge.strokeStyle = '#ff2020'; ge.lineWidth = 11; ge.beginPath(); ge.arc(x, H * .5, H * .3, 0, 7); ge.stroke();
      }
    } else {
      g.strokeStyle = '#ff5050'; g.lineWidth = 7; ge.strokeStyle = '#ff2a2a'; ge.lineWidth = 9;
      for (const gg of [g, ge]) { gg.beginPath(); gg.moveTo(W * .04, H * .5); gg.lineTo(W * .96, H * .42); gg.stroke() }
      ge.globalAlpha = .45; ge.fillStyle = '#ff1a1a'; ge.fillRect(0, 0, W, H); ge.globalAlpha = 1;
      g.fillStyle = 'rgba(230,230,235,.5)'; g.fillRect(W * .7, H * .62, W * .2, H * .18);
    }
    ge.restore(); g.restore();
    const hl = g.createLinearGradient(0, 0, 0, H); hl.addColorStop(0, 'rgba(255,255,255,.16)'); hl.addColorStop(.35, 'rgba(255,255,255,0)'); g.fillStyle = hl; shape(g); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.85)'; g.lineWidth = 4; shape(g); g.stroke();
    return { c, e };
  }
  function grilleCanvas(style, W = 256, H = 96) {
    const c = canvas(W, H), g = c.getContext('2d');
    const shape = gg => {
      if (style === 'trap') poly(gg, [[W * .05, 2], [W * .95, 2], [W * .82, H - 2], [W * .18, H - 2]]);
      else if (style === 'vgt') poly(gg, [[W * .02, H * .08], [W * .98, H * .08], [W * .86, H * .7], [W * .5, H - 2], [W * .14, H * .7]]);
      else if (style === 'slot') rr(gg, 2, H * .3, W - 4, H * .4, H * .2);
      else rr(gg, 2, 2, W - 4, H - 4, H * .25);
    };
    shape(g); g.save(); g.clip();
    g.fillStyle = '#050506'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#2b2d31'; g.lineWidth = 2;
    for (let y = 0; y < H + 10; y += 9) for (let x = 0; x < W + 10; x += 11) { g.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; g.lineTo(x + (y / 9 % 2) * 5.5 + Math.cos(a) * 5, y + Math.sin(a) * 5) } g.closePath(); g.stroke() }
    g.restore(); g.strokeStyle = 'rgba(150,150,155,.9)'; g.lineWidth = 3; shape(g); g.stroke();
    return c;
  }
  function plateCanvas(txt) {
    const c = canvas(256, 56), g = c.getContext('2d');
    g.fillStyle = '#f2f2ec'; rr(g, 1, 1, 254, 54, 6); g.fill();
    g.fillStyle = '#1d3fa8'; g.fillRect(2, 2, 24, 52); g.fillRect(230, 2, 24, 52);
    g.fillStyle = '#f2c200'; g.font = 'bold 11px Arial'; g.textAlign = 'center'; g.fillText('F', 14, 46);
    g.fillStyle = '#111'; g.font = 'bold 34px Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText(txt, 128, 30);
    g.strokeStyle = '#222'; g.lineWidth = 2; rr(g, 2, 2, 252, 52, 6); g.stroke();
    return c;
  }
  function tex(cv, srgb = true) { const t = new THREE.CanvasTexture(cv); if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t }

  /* ---------- roues ---------- */
  const RIMS = {
    cinq: { n: '5 branches', sp: 5, w: .32, dish: .015 },
    dix: { n: '10 branches', sp: 10, w: .14, dish: .02 },
    six: { n: '6 branches course', sp: 6, w: .2, dish: .045 },
    maille: { n: 'Nid d\'abeille', sp: 14, w: .07, dish: .03, mesh: true },
    jante: { n: 'Creuse 8 branches', sp: 8, w: .12, dish: .07 },
    turbine: { n: 'Turbine', sp: 18, w: .06, dish: .02, twist: .5 },
    multi: { n: 'Multibranches', sp: 20, w: .05, dish: .035 },
    pleine: { n: 'Pleine (aéro)', sp: 0, w: 0, dish: .01 }
  };
  const RIMC = { argent: ['#c9ccd1', .28, 1], bronze: ['#8a6a33', .32, 1], noir: ['#18191b', .35, .9], gris: ['#4b4e54', .3, 1], chrome: ['#f1f3f6', .04, 1], or: ['#c8a043', .25, 1], blanc: ['#e9e9e6', .3, .2] };
  const geoCache = new Map();
  function rimGeo(style, rimR, width) {
    const key = style + rimR.toFixed(3) + width.toFixed(3);
    if (geoCache.has(key)) return geoCache.get(key);
    const S = RIMS[style] || RIMS.cinq;
    const face = new THREE.Shape(); face.absarc(0, 0, rimR * .97, 0, Math.PI * 2, false);
    const hubR = rimR * .26, inR = rimR * .3, outR = rimR * .86;
    if (S.sp) {
      for (let s = 0; s < S.sp; s++) {
        const a0 = (s / S.sp) * Math.PI * 2, a1 = ((s + 1) / S.sp) * Math.PI * 2;
        const gapA = (a1 - a0) - S.w * (Math.PI * 2 / Math.max(5, S.sp)) * (5 / Math.max(5, S.sp)) * (S.sp <= 6 ? 1.6 : 1);
        if (gapA <= .05) continue;
        const m0 = (a0 + a1) / 2 - gapA / 2, m1 = (a0 + a1) / 2 + gapA / 2, tw = S.twist || 0;
        const h = new THREE.Path(); const st = 10;
        for (let i = 0; i <= st; i++) { const a = m0 + (m1 - m0) * i / st + tw * .3; h.lineTo(Math.cos(a) * outR, Math.sin(a) * outR) }
        const ia = (m1 - m0) * (inR / outR) * .55, mid = (m0 + m1) / 2;
        for (let i = 0; i <= st; i++) { const a = mid + ia - 2 * ia * i / st; h.lineTo(Math.cos(a) * inR * 1.08, Math.sin(a) * inR * 1.08) }
        h.closePath(); face.holes.push(h);
      }
    }
    const fg = new THREE.ExtrudeGeometry(face, { depth: .03, bevelEnabled: true, bevelThickness: .008, bevelSize: .006, bevelSegments: 2, curveSegments: 40 });
    // cuvette : les branches s'enfoncent vers le centre
    const p = fg.attributes.position;
    for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); p.setZ(i, p.getZ(i) - S.dish * (1 - clamp((r - hubR) / (outR - hubR), 0, 1)) - .015) }
    fg.computeVertexNormals();
    // fût et lèvre (tour)
    const lp = [[rimR * .9, -width], [rimR, -width + .01], [rimR * 1.02, -width + .02], [rimR * .96, -width + .03], [rimR * .92, -width * .5], [rimR * .93, -.02], [rimR * 1.03, -.012], [rimR * 1.04, 0], [rimR * .97, .012], [rimR * .9, .005]].map(q => new THREE.Vector2(q[0], q[1]));
    const bg = new THREE.LatheGeometry(lp, 48); bg.rotateX(Math.PI / 2);
    // moyeu, écrous
    const hub = new THREE.CylinderGeometry(hubR * .55, hubR * .6, .04, 24); hub.rotateX(Math.PI / 2); hub.translate(0, 0, -S.dish - .002);
    const res = { face: fg, barrel: bg, hub };
    geoCache.set(key, res); return res;
  }
  function tireGeo(R, rimR, width) {
    const key = 't' + R.toFixed(3) + rimR.toFixed(3) + width.toFixed(3);
    if (geoCache.has(key)) return geoCache.get(key);
    const hw = width / 2, pts = [];
    const prof = [[rimR * .99, -hw * .92], [rimR + (R - rimR) * .35, -hw * 1.02], [R - .03, -hw * 1.0], [R - .008, -hw * .9], [R, -hw * .72], [R, hw * .72], [R - .008, hw * .9], [R - .03, hw * 1.0], [rimR + (R - rimR) * .35, hw * 1.02], [rimR * .99, hw * .92]];
    for (const q of prof) pts.push(new THREE.Vector2(q[0], q[1]));
    const g = new THREE.LatheGeometry(pts, 56); g.rotateX(Math.PI / 2);
    geoCache.set(key, g); return g;
  }
  let tireMat = null, discMat = null, linerMat = null, blackMat = null, chromeMat = null, carbonMat = null, glassMat = null;
  function sharedMats() {
    if (tireMat) return;
    // flanc : relief de la gomme et inscriptions discrètes
    const c = canvas(1024, 64), g = c.getContext('2d');
    g.fillStyle = '#1b1b1c'; g.fillRect(0, 0, 1024, 64);
    for (let i = 0; i < 1024; i += 16) { g.fillStyle = i % 32 ? '#141415' : '#202022'; g.fillRect(i, 0, 9, 64) }
    const t = tex(c); t.wrapS = THREE.RepeatWrapping;
    tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1b, roughness: .88, metalness: 0 });
    const dc = canvas(128, 128), dg = dc.getContext('2d');
    const rg = dg.createRadialGradient(64, 64, 20, 64, 64, 64); rg.addColorStop(0, '#4a4c50'); rg.addColorStop(.45, '#8d9096'); rg.addColorStop(1, '#6d7075');
    dg.fillStyle = rg; dg.fillRect(0, 0, 128, 128);
    dg.strokeStyle = 'rgba(30,30,34,.55)'; for (let i = 0; i < 70; i++) { dg.beginPath(); dg.arc(64, 64, 30 + Math.random() * 33, Math.random() * 6, Math.random() * 6 + .5); dg.stroke() }
    dg.fillStyle = '#141416'; for (let k = 0; k < 2; k++) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + k * .2, r = 40 + k * 12; dg.beginPath(); dg.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 2.3, 0, 7); dg.fill() }
    discMat = new THREE.MeshStandardMaterial({ map: tex(dc), roughness: .42, metalness: .85 });
    linerMat = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: .95, side: THREE.DoubleSide });
    blackMat = new THREE.MeshStandardMaterial({ color: 0x0e0e0f, roughness: .5, metalness: .1 });
    chromeMat = new THREE.MeshStandardMaterial({ color: 0xdfe2e6, roughness: .12, metalness: 1 });
    const cc = canvas(64, 64), cg = cc.getContext('2d');
    for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) { const on = ((x + y) / 8) % 2; const gr = cg.createLinearGradient(x, y, on ? x + 8 : x, on ? y : y + 8); gr.addColorStop(0, '#151517'); gr.addColorStop(.5, '#3a3b3f'); gr.addColorStop(1, '#151517'); cg.fillStyle = gr; cg.fillRect(x, y, 8, 8) }
    const ct = tex(cc); ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(8, 8);
    carbonMat = new THREE.MeshPhysicalMaterial({ map: ct, roughness: .35, metalness: .2, clearcoat: 1, clearcoatRoughness: .05 });
    glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0a0c0f, roughness: .03, metalness: .2, clearcoat: 1 });
  }

  function makeWheel(o) {
    // o : R, width, rimIn (pouces), style, color, caliper, side (+1 gauche)
    sharedMats();
    const R = o.R, rimR = Math.min(R - .06, o.rimIn * .0254 / 2 + .01), w = o.width;
    const pivot = new THREE.Group(), spin = new THREE.Group(); pivot.add(spin);
    const RC = RIMC[o.color] || RIMC.argent;
    const rimMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(RC[0]).convertSRGBToLinear(), roughness: RC[1], metalness: RC[2], clearcoat: .6, clearcoatRoughness: .1 });
    const rg = rimGeo(o.style, rimR, w * .92);
    const face = new THREE.Mesh(rg.face, rimMat), barrel = new THREE.Mesh(rg.barrel, rimMat), hub = new THREE.Mesh(rg.hub, rimMat);
    const tire = new THREE.Mesh(tireGeo(R, rimR, w), tireMat);
    const inner = new THREE.Group(); inner.add(face, barrel, hub);
    // écrous
    const nutG = new THREE.CylinderGeometry(.011, .011, .02, 6); nutG.rotateX(Math.PI / 2);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, n = new THREE.Mesh(nutG, chromeMat); n.position.set(Math.cos(a) * rimR * .17, Math.sin(a) * rimR * .17, -(RIMS[o.style] || RIMS.cinq).dish - .008); inner.add(n) }
    inner.position.z = .0; tire.position.z = -w / 2 + .01;
    inner.position.z = -.005;
    spin.add(inner, tire);
    // disque (tourne) et étrier (fixe)
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(rimR * .82, rimR * .82, .028, 40), discMat); disc.rotation.x = Math.PI / 2; disc.position.z = -w * .62; spin.add(disc);
    const calM = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(o.caliper || '#b8131a').convertSRGBToLinear(), roughness: .35, clearcoat: 1 });
    const cal = new THREE.Mesh(new THREE.BoxGeometry(.075, rimR * .62, .07), calM); cal.position.set(-rimR * .62, rimR * .22, -w * .62); cal.rotation.z = .35; pivot.add(cal);
    // la roue gauche regarde vers +x : la face de jante tournée vers l'extérieur
    const holder = new THREE.Group(); holder.add(pivot);
    pivot.rotation.y = o.side > 0 ? Math.PI / 2 : -Math.PI / 2;
    // la jante se trouve sur l'axe z local ; tourner autour de z local = rotation de roulement
    return { holder, pivot, spin, rimMat, calM, rimR, tireMesh: tire, side: o.side };
  }

  /* ---------- la voiture complète ---------- */
  function build(car, cu) {
    sharedMats();
    const shIn = Object.assign({}, car.sh);
    if (cu && cu.wide) { shIn.W += .08; shIn.flare = (shIn.flare || .02) + .03 }
    const G = makeShape(shIn), sh = G.sh;
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    // texture de caisse
    const TW = 1024, TH = 512;
    const cls = bodyClasses(G, TW, TH);
    const cv = canvas(TW, TH), ormCv = canvas(TW, TH);
    const F = paintTex(cls, TW, TH, cv, ormCv, cu.paint, cu.fin);
    const map = tex(cv), orm = tex(ormCv, false);
    map.flipY = false; orm.flipY = false;
    const paint = new THREE.MeshPhysicalMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, clearcoat: F.cc, clearcoatRoughness: F.ccr, envMapIntensity: 1 });
    const bg = bodyGeometry(G);
    const bm = new THREE.Mesh(bg, paint); bm.castShadow = true; bm.receiveShadow = true; body.add(bm);
    // matière unie (même teinte) pour les pièces rapportées
    const solid = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(cu.paint).convertSRGBToLinear(), roughness: F.rough, metalness: F.metal, clearcoat: F.cc, clearcoatRoughness: F.ccr });
    // passages de roue : coques noires
    for (const xc of [G.xa, G.xb]) for (const s of [1, -1]) {
      const S = G.section(xc);
      const lg = new THREE.CylinderGeometry(G.Ra - .004, G.Ra - .004, .32, 28, 1, true, -Math.PI * .12, Math.PI * 1.24);
      const lm = new THREE.Mesh(lg, linerMat); lm.rotation.z = Math.PI / 2; lm.position.set(s * (S.w - .2), G.R, xc); body.add(lm);
    }
    // dessous de caisse
    {
      const ug = new THREE.PlaneGeometry(G.W2 * 1.7, G.L * .86); ug.rotateX(Math.PI / 2);
      const um = new THREE.Mesh(ug, linerMat); um.position.y = G.gc + .03; body.add(um);
    }
    // décalques : phares, feux, calandre, prises d'air, plaques
    const S0 = G.section(G.xF - .3), Sr = G.section(G.xR + .3);
    const hl = Object.assign({ t: 'rect', y: .62, z: .68, w: .34, h: .13 }, sh.hl || {});
    const tl = Object.assign({ t: 'rect', y: .66, z: .82, w: .3, h: .12 }, sh.tl || {});
    const hc = headCanvas(hl.t), tc = tailCanvas(tl.t);
    const headMat = new THREE.MeshPhysicalMaterial({ map: tex(hc.c), emissiveMap: tex(hc.e), emissive: 0xffffff, emissiveIntensity: .6, alphaTest: .5, transparent: false, roughness: .06, metalness: .3, clearcoat: 1, clearcoatRoughness: .01, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const tailMat = new THREE.MeshPhysicalMaterial({ map: tex(tc.c), emissiveMap: tex(tc.e), emissive: 0xffffff, emissiveIntensity: .5, alphaTest: .5, roughness: .08, metalness: .1, clearcoat: 1, clearcoatRoughness: .01, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const flipU = (m) => { if (!m) return; const u = m.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)) };
    const fz = (z, S) => S.zg + (Math.min(S.zt, S.zb + .2) - S.zg) * 0 + z; // hauteurs absolues
    const addDecal = (axis, box, mat, mirror, flip, off) => { const m = decal(bg, axis, box, mat, off, mirror); if (m) { if (flip) flipU(m); body.add(m) } return m };
    // phares (gauche : x positif) — les boîtes sont en [x0,x1] latéral, [z0,z1] vertical
    const hx0 = G.W2 * hl.y - G.W2 * hl.w, hx1 = G.W2 * hl.y + G.W2 * hl.w * 0;
    {
      const cx = G.W2 * hl.y, w = hl.w, h = hl.h;
      if (hl.t !== 'pop') {
        addDecal('f', [cx - w / 2, cx + w / 2, hl.z - h / 2, hl.z + h / 2], headMat, false, true, .005);
        addDecal('f', [cx - w / 2, cx + w / 2, hl.z - h / 2, hl.z + h / 2], headMat, true, false, .005);
      }
    }
    {
      const cx = G.W2 * tl.y, w = tl.w, h = tl.h;
      if (tl.t === 'bar') addDecal('r', [-cx - w / 2, cx + w / 2, tl.z - h / 2, tl.z + h / 2], tailMat, false, false, .005);
      else { addDecal('r', [cx - w / 2, cx + w / 2, tl.z - h / 2, tl.z + h / 2], tailMat, false, false, .005); addDecal('r', [cx - w / 2, cx + w / 2, tl.z - h / 2, tl.z + h / 2], tailMat, true, true, .005) }
    }
    // calandre et bouclier
    const gr = Object.assign({ t: 'rect', w: .62, h: .14, z: .5, low: { t: 'trap', w: 1.0, h: .14, z: .3 } }, sh.grille || {});
    const grMat = new THREE.MeshStandardMaterial({ map: tex(grilleCanvas(gr.t)), alphaTest: .5, roughness: .5, metalness: .3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    if (gr.t !== 'none') addDecal('f', [-gr.w / 2, gr.w / 2, gr.z - gr.h / 2, gr.z + gr.h / 2], grMat, false, false, .003);
    if (gr.low && gr.low.t !== 'none') { const lm = new THREE.MeshStandardMaterial({ map: tex(grilleCanvas(gr.low.t)), alphaTest: .5, roughness: .6, metalness: .2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); addDecal('f', [-gr.low.w / 2, gr.low.w / 2, gr.low.z - gr.low.h / 2, gr.low.z + gr.low.h / 2], lm, false, false, .003) }
    // prises d'air sur le capot (vue du dessus)
    if (sh.hoodVent) { const vm = new THREE.MeshStandardMaterial({ map: tex(grilleCanvas('slot', 128, 96)), alphaTest: .5, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); const xv = G.xw0 + (G.xF - G.xw0) * .45; addDecal('t', [-.28, .28, xv - .18, xv + .18], vm, false, false, .003) }
    if (sh.sideVent) { const vm = new THREE.MeshStandardMaterial({ map: tex(grilleCanvas('slot', 128, 96)), alphaTest: .5, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); const xv = G.xa - G.Ra - .22; for (const m of [false, true]) addDecal('s', [xv - .14, xv + .14, .58, .72], vm, m, false, .003) }
    // plaques
    const plate = new THREE.MeshStandardMaterial({ map: tex(plateCanvas(cu.plate || 'DR-1FT')), roughness: .4, metalness: .1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    if (!sh.noFrontPlate) addDecal('f', [-.26, .26, (gr.low ? gr.low.z : .34) - .056, (gr.low ? gr.low.z : .34) + .056], plate, false, false, .006);
    const pz = sh.plateR || (G.gc + .3);
    addDecal('r', [-.26, .26, pz - .056, pz + .056], plate, true, false, .006);
    // rétroviseurs
    {
      const xm = G.xw0 - .1, S = G.section(xm);
      for (const s of [1, -1]) {
        const g = new THREE.Group();
        const hs = new THREE.Mesh(new THREE.SphereGeometry(.1, 20, 12), sh.mirrorC === 'carbon' ? carbonMat : solid); hs.scale.set(.75, .5, .9); hs.position.set(s * .08, 0, 0); hs.castShadow = true;
        const gl = new THREE.Mesh(new THREE.CircleGeometry(.055, 20), glassMat); gl.position.set(s * .08, 0, -.072); gl.rotation.y = Math.PI; gl.scale.set(1.3, .8, 1);
        const st = new THREE.Mesh(new THREE.BoxGeometry(.08, .025, .05), blackMat); st.position.set(s * .02, -.02, .01);
        g.add(hs, gl, st); g.position.set(s * (S.yb + .02), S.zb + .07, xm); body.add(g);
      }
    }
    // essuie-glaces
    for (const s of [-.28, .22]) { const S = G.section(G.xw0 - .02); const wp = new THREE.Mesh(new THREE.BoxGeometry(.55, .012, .018), blackMat); wp.position.set(s, S.zt + .015, G.xw0 - .03); wp.rotation.y = s * .25; body.add(wp) }
    // aileron
    const sp = cu && cu.wing !== undefined ? cu.wing : sh.spoiler;
    if (sp && sp !== 'none' && sp !== 'duck') {
      const xs = G.xR + .2, S = G.section(xs);
      const wingMat = sp === 'gt' || (cu && cu.wingC === 'carbon') ? carbonMat : solid;
      if (sp === 'lip') { const lg = new THREE.BoxGeometry(S.wr * 1.8, .02, .1); const m = new THREE.Mesh(lg, wingMat); m.position.set(0, S.zt + .018, xs - .04); m.rotation.x = -.15; body.add(m) }
      else {
        const span = sp === 'gt' ? G.W2 * 1.92 : G.W2 * 1.62, hgt = sp === 'gt' ? .32 : sp === 'r34' ? .14 : .2, chord = sp === 'gt' ? .3 : .22;
        const af = new THREE.Shape(); af.moveTo(0, 0); af.bezierCurveTo(chord * .2, .04, chord * .7, .035, chord, .0); af.bezierCurveTo(chord * .7, .012, chord * .2, .01, 0, 0);
        const wg = new THREE.ExtrudeGeometry(af, { depth: span, bevelEnabled: false, curveSegments: 12 }); wg.translate(-chord / 2, 0, -span / 2); wg.rotateY(Math.PI / 2); wg.computeVertexNormals();
        const w = new THREE.Mesh(wg, wingMat); w.position.set(0, S.zt + hgt, xs - .06); w.rotation.x = -.12; w.castShadow = true; body.add(w);
        if (sp === 'r34') { const fl = new THREE.Mesh(new THREE.BoxGeometry(span * .98, .01, .07), wingMat); fl.position.set(0, S.zt + hgt + .03, xs - .2); fl.rotation.x = -.5; body.add(fl) }
        const so = sp === 'gt' ? .42 : .55;
        for (const s of [1, -1]) {
          const strut = new THREE.Mesh(new THREE.BoxGeometry(.03, hgt, .12), sp === 'gt' ? blackMat : wingMat); strut.position.set(s * S.wr * so, S.zt + hgt / 2, xs - .02); body.add(strut);
          const ep = new THREE.Mesh(new THREE.BoxGeometry(.012, sp === 'gt' ? .2 : .08, chord * 1.1), wingMat); ep.position.set(s * span / 2, S.zt + hgt + .02, xs - .06); body.add(ep);
        }
      }
    }
    // échappements
    {
      const ex = Object.assign({ n: 2, r: .045, y: .4, t: 'rond' }, sh.exhaust || {});
      const S = G.section(G.xR + .05), xz = G.xR + .03, zz = G.gc + .1;
      const tipG = new THREE.CylinderGeometry(ex.r, ex.r, .14, 20, 1, true); tipG.rotateX(Math.PI / 2);
      const inG = new THREE.CircleGeometry(ex.r * .9, 20);
      const ys = ex.n === 1 ? [-.45] : ex.n === 2 ? (ex.y > .3 ? [ex.y, -ex.y] : [-.25, -.37]) : ex.n === 4 ? [ex.y, ex.y + .11, -ex.y, -ex.y - .11] : [0];
      for (const y of ys) {
        const t = new THREE.Mesh(tipG, ex.t === 'titane' ? new THREE.MeshStandardMaterial({ color: 0x8b7aa8, metalness: 1, roughness: .2 }) : chromeMat); t.position.set(y * G.W2 * 1.2, zz, xz); body.add(t);
        const c = new THREE.Mesh(inG, linerMat); c.position.set(y * G.W2 * 1.2, zz, xz - .03); c.rotation.y = Math.PI; body.add(c);
      }
    }
    // plateau du pick-up
    if (sh.rear === 'bed') {
      const x0 = G.xR + .06, x1 = G.xr2 - .02, S = G.section((x0 + x1) / 2);
      const bed = new THREE.Mesh(new THREE.BoxGeometry(S.wr * 1.85, .03, x1 - x0), new THREE.MeshStandardMaterial({ color: 0x151617, roughness: .7 }));
      bed.position.set(0, S.zt + .016, (x0 + x1) / 2); body.add(bed);
      for (const s of [1, -1]) { const rl = new THREE.Mesh(new THREE.BoxGeometry(.05, .04, x1 - x0), blackMat); rl.position.set(s * S.wr * .93, S.zt + .04, (x0 + x1) / 2); body.add(rl) }
    }
    // barres de toit (break, SUV)
    if (sh.roofRails) for (const s of [1, -1]) { const S = G.section((G.xw1 + G.xr1) / 2); const rl = new THREE.Mesh(new THREE.BoxGeometry(.035, .04, G.xw1 - G.xr1 - .2), blackMat); rl.position.set(s * (S.wr - .08), G.H + .03, (G.xw1 + G.xr1) / 2); body.add(rl) }
    // phares : lumière portée la nuit, feux stop
    const brakeGlow = [];
    // roues
    const tw = (cu && cu.tw) || 0;
    const wheels = [];
    const defs = [{ x: G.xa, s: 1, ax: 0 }, { x: G.xa, s: -1, ax: 0 }, { x: G.xb, s: 1, ax: 1 }, { x: G.xb, s: -1, ax: 1 }];
    for (const d of defs) {
      const width = ((d.ax ? car.spec.wR : car.spec.wF) || 235) / 1000 + (cu && cu.wide ? .02 : 0);
      const wh = makeWheel({ R: G.R, width, rimIn: (cu && cu.rimIn) || sh.rimIn || 18, style: (cu && cu.rim) || sh.rim || 'cinq', color: (cu && cu.rimC) || sh.rimC || 'argent', caliper: (cu && cu.cal) || sh.cal || '#b8131a', side: d.s });
      const S = G.section(d.x);
      const track = (d.ax ? car.spec.trackR : car.spec.trackF) || (G.W2 * 2 - width - .06);
      wh.baseX = d.s * track / 2; wh.baseZ = d.x; wh.ax = d.ax;
      wh.holder.position.set(wh.baseX, G.R, d.x);
      wh.holder.traverse(o => { if (o.isMesh) o.castShadow = true });
      root.add(wh.holder); wheels.push(wh);
    }
    const midZ = (G.xa + G.xb) / 2;
    root.traverse(o => { if (o.isMesh && o !== bm) o.castShadow = o.castShadow || false });
    return {
      root, body, wheels, G, paint, solid, headMat, tailMat, cls, cv, ormCv, map, orm, midZ,
      setPaint(hex, fin) { const F2 = paintTex(cls, TW, TH, cv, ormCv, hex, fin); map.needsUpdate = true; orm.needsUpdate = true; paint.clearcoat = F2.cc; paint.clearcoatRoughness = F2.ccr; solid.color.set(hex).convertSRGBToLinear(); solid.roughness = F2.rough; solid.metalness = F2.metal; solid.clearcoat = F2.cc },
      dispose() { root.traverse(o => { if (o.isMesh) { if (!geoCache.size || ![...geoCache.values()].some(v => v === o.geometry || (v.face && (v.face === o.geometry || v.barrel === o.geometry || v.hub === o.geometry)))) o.geometry.dispose(); const m = o.material; if (m && ![tireMat, discMat, linerMat, blackMat, chromeMat, carbonMat, glassMat].includes(m)) { for (const k of ['map', 'emissiveMap', 'roughnessMap']) if (m[k]) m[k].dispose(); m.dispose() } } }) }
    };
  }

  return { build, makeShape, TYPES, RIMS, RIMC, FIN, makeWheel };
})();
if (typeof module !== 'undefined') module.exports = BODY;
