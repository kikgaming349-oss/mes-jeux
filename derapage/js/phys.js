// ===== Dérapage — physique de la voiture =====
// Caisse rigide (6 degrés de liberté), 4 roues avec suspension, pneus à glissement combiné,
// moteur à courbe de couple et turbo, boîte, différentiels, freins et aides. Pas fixe de 1/240 s.
'use strict';

const DEG = Math.PI / 180;
const clampN = (v, a, b) => v < a ? a : v > b ? b : v;

// surfaces : adhérence, résistance au roulement, bosses
const SURF = [
  { n: 'asphalte', mu: 1.0, roll: .012, bump: 0 },
  { n: 'vibreur', mu: .92, roll: .016, bump: .006 },
  { n: 'herbe', mu: .55, roll: .06, bump: .012 },
  { n: 'gravier', mu: .5, roll: .16, bump: .02 },
  { n: 'terre', mu: .62, roll: .05, bump: .015 }
];

// gommes : adhérence et raideur
const TIRES = {
  route: { n: 'Route', mu: .98, B: 9 },
  sport: { n: 'Sport', mu: 1.08, B: 10 },
  semi: { n: 'Semi-slick', mu: 1.2, B: 11.5 },
  slick: { n: 'Slick', mu: 1.32, B: 13 },
  drift: { n: 'Drift (dure)', mu: .9, B: 8.5 }
};

/* ---------- réglages : la liste complète, avec valeurs d'origine tirées de la fiche ---------- */
// t: type (r = curseur, c = choix) ; g: groupe ; d(spec): valeur d'origine
const TUNE = [
  // Moteur
  { k: 'power', g: 'Moteur', n: 'Puissance', u: '%', t: 'r', min: 60, max: 250, step: 1, d: () => 100, f: v => v + ' %' },
  { k: 'boost', g: 'Moteur', n: 'Pression turbo', u: 'bar', t: 'r', min: 0, max: 2.5, step: .05, d: s => s.boost || 0, f: v => v.toFixed(2) + ' bar', show: s => true },
  { k: 'redline', g: 'Moteur', n: 'Rupteur', u: 'tr/min', t: 'r', min: 5000, max: 10500, step: 100, d: s => s.redline, f: v => v + ' tr/min' },
  { k: 'turboLag', g: 'Moteur', n: 'Temps de réponse turbo', u: 's', t: 'r', min: .05, max: 1.5, step: .05, d: s => s.lag || .45, f: v => v.toFixed(2) + ' s' },
  { k: 'flywheel', g: 'Moteur', n: 'Volant moteur', u: '', t: 'r', min: .3, max: 1.6, step: .05, d: () => 1, f: v => v < .8 ? 'Allégé ' + v.toFixed(2) : v > 1.2 ? 'Lourd ' + v.toFixed(2) : 'Origine ' + v.toFixed(2) },
  // Boîte
  { k: 'gearbox', g: 'Boîte', n: 'Passage des vitesses', t: 'c', o: [['auto', 'Automatique'], ['manu', 'Manuel']], d: () => 'auto' },
  { k: 'final', g: 'Boîte', n: 'Rapport de pont', t: 'r', min: 2.5, max: 5.5, step: .01, d: s => s.final, f: v => v.toFixed(2) },
  { k: 'g1', g: 'Boîte', n: '1re', t: 'r', min: 2, max: 4.5, step: .01, d: s => s.gears[0], f: v => v.toFixed(2) },
  { k: 'g2', g: 'Boîte', n: '2e', t: 'r', min: 1.2, max: 3, step: .01, d: s => s.gears[1], f: v => v.toFixed(2) },
  { k: 'g3', g: 'Boîte', n: '3e', t: 'r', min: .9, max: 2.2, step: .01, d: s => s.gears[2], f: v => v.toFixed(2) },
  { k: 'g4', g: 'Boîte', n: '4e', t: 'r', min: .7, max: 1.8, step: .01, d: s => s.gears[3], f: v => v.toFixed(2) },
  { k: 'g5', g: 'Boîte', n: '5e', t: 'r', min: .55, max: 1.4, step: .01, d: s => s.gears[4], f: v => v.toFixed(2) },
  { k: 'g6', g: 'Boîte', n: '6e', t: 'r', min: .45, max: 1.2, step: .01, d: s => s.gears[5] || s.gears[4] * .82, f: v => v.toFixed(2) },
  { k: 'shiftTime', g: 'Boîte', n: 'Temps de passage', t: 'r', min: .05, max: .5, step: .01, d: () => .16, f: v => v.toFixed(2) + ' s' },
  // Transmission
  { k: 'drive', g: 'Transmission', n: 'Roues motrices', t: 'c', o: [['RWD', 'Propulsion'], ['AWD', 'Intégrale'], ['FWD', 'Traction']], d: s => s.drive },
  { k: 'awdSplit', g: 'Transmission', n: 'Répartition avant (intégrale)', t: 'r', min: 0, max: 60, step: 1, d: s => s.awd || 35, f: v => v + ' % avant' },
  { k: 'diff', g: 'Transmission', n: 'Différentiel', t: 'c', o: [['open', 'Ouvert'], ['lsd', 'Autobloquant'], ['welded', 'Soudé']], d: s => s.diff || 'lsd' },
  { k: 'lockAcc', g: 'Transmission', n: 'Blocage en accélération', t: 'r', min: 0, max: 100, step: 1, d: s => s.lock || 40, f: v => v + ' %' },
  { k: 'lockDec', g: 'Transmission', n: 'Blocage au lever de pied', t: 'r', min: 0, max: 100, step: 1, d: s => (s.lock || 40) * .5, f: v => v + ' %' },
  { k: 'preload', g: 'Transmission', n: 'Précharge', t: 'r', min: 0, max: 400, step: 5, d: () => 60, f: v => v + ' N·m' },
  // Suspension
  { k: 'springF', g: 'Suspension', n: 'Ressorts avant', t: 'r', min: 15, max: 220, step: 1, d: s => s.springF || 45, f: v => v + ' N/mm' },
  { k: 'springR', g: 'Suspension', n: 'Ressorts arrière', t: 'r', min: 15, max: 220, step: 1, d: s => s.springR || 40, f: v => v + ' N/mm' },
  { k: 'damp', g: 'Suspension', n: 'Amortisseurs (dureté)', t: 'r', min: 20, max: 200, step: 1, d: () => 100, f: v => v + ' %' },
  { k: 'arbF', g: 'Suspension', n: 'Barre anti-roulis avant', t: 'r', min: 0, max: 100, step: 1, d: () => 45, f: v => v + ' %' },
  { k: 'arbR', g: 'Suspension', n: 'Barre anti-roulis arrière', t: 'r', min: 0, max: 100, step: 1, d: () => 35, f: v => v + ' %' },
  { k: 'height', g: 'Suspension', n: 'Hauteur de caisse', t: 'r', min: -80, max: 60, step: 1, d: () => 0, f: v => (v > 0 ? '+' : '') + v + ' mm' },
  // Géométrie
  { k: 'lock', g: 'Géométrie', n: 'Angle de braquage', t: 'r', min: 25, max: 70, step: 1, d: s => s.lockDeg || 36, f: v => v + '°' },
  { k: 'ackermann', g: 'Géométrie', n: 'Ackermann', t: 'r', min: -50, max: 100, step: 1, d: () => 60, f: v => v + ' %' },
  { k: 'camberF', g: 'Géométrie', n: 'Carrossage avant', t: 'r', min: -8, max: 2, step: .1, d: () => -1, f: v => v.toFixed(1) + '°' },
  { k: 'camberR', g: 'Géométrie', n: 'Carrossage arrière', t: 'r', min: -6, max: 2, step: .1, d: () => -1, f: v => v.toFixed(1) + '°' },
  { k: 'toeF', g: 'Géométrie', n: 'Pincement avant', t: 'r', min: -1, max: 1, step: .05, d: () => 0, f: v => (v > 0 ? 'Pince ' : v < 0 ? 'Ouvre ' : '') + Math.abs(v).toFixed(2) + '°' },
  { k: 'toeR', g: 'Géométrie', n: 'Pincement arrière', t: 'r', min: -1, max: 1, step: .05, d: () => .1, f: v => (v > 0 ? 'Pince ' : v < 0 ? 'Ouvre ' : '') + Math.abs(v).toFixed(2) + '°' },
  { k: 'caster', g: 'Géométrie', n: 'Chasse', t: 'r', min: 2, max: 12, step: .1, d: () => 6, f: v => v.toFixed(1) + '°' },
  // Pneus
  { k: 'tireF', g: 'Pneus', n: 'Gomme avant', t: 'c', o: Object.entries(TIRES).map(([k, v]) => [k, v.n]), d: s => s.tire || 'sport' },
  { k: 'tireR', g: 'Pneus', n: 'Gomme arrière', t: 'c', o: Object.entries(TIRES).map(([k, v]) => [k, v.n]), d: s => s.tire || 'sport' },
  { k: 'pressF', g: 'Pneus', n: 'Pression avant', t: 'r', min: 1.2, max: 3.5, step: .05, d: () => 2.2, f: v => v.toFixed(2) + ' bar' },
  { k: 'pressR', g: 'Pneus', n: 'Pression arrière', t: 'r', min: 1.2, max: 3.5, step: .05, d: () => 2.2, f: v => v.toFixed(2) + ' bar' },
  { k: 'widthF', g: 'Pneus', n: 'Largeur avant', t: 'r', min: 185, max: 325, step: 5, d: s => s.wF || 235, f: v => v + ' mm' },
  { k: 'widthR', g: 'Pneus', n: 'Largeur arrière', t: 'r', min: 185, max: 345, step: 5, d: s => s.wR || 255, f: v => v + ' mm' },
  // Freins
  { k: 'brake', g: 'Freins', n: 'Puissance de freinage', t: 'r', min: 50, max: 160, step: 1, d: () => 100, f: v => v + ' %' },
  { k: 'bias', g: 'Freins', n: 'Répartition avant', t: 'r', min: 40, max: 80, step: 1, d: () => 64, f: v => v + ' %' },
  { k: 'handbrake', g: 'Freins', n: 'Frein à main', t: 'r', min: 20, max: 200, step: 1, d: () => 100, f: v => v + ' %' },
  // Poids & aéro
  { k: 'mass', g: 'Poids et aéro', n: 'Poids', t: 'r', min: -350, max: 200, step: 5, d: () => 0, f: v => (v > 0 ? '+' : '') + v + ' kg' },
  { k: 'balance', g: 'Poids et aéro', n: 'Répartition des masses (avant)', t: 'r', min: 40, max: 62, step: 1, d: s => Math.round(s.wd * 100), f: v => v + ' %' },
  { k: 'downF', g: 'Poids et aéro', n: 'Appui avant', t: 'r', min: 0, max: 100, step: 1, d: s => s.aero || 0, f: v => v + ' %' },
  { k: 'downR', g: 'Poids et aéro', n: 'Appui arrière (aileron)', t: 'r', min: 0, max: 100, step: 1, d: s => s.aero || 0, f: v => v + ' %' },
  // Aides
  { k: 'assist', g: 'Aides', n: 'Aide au contre-braquage', t: 'r', min: 0, max: 100, step: 1, d: () => 55, f: v => v ? v + ' %' : 'Aucune' },
  { k: 'steerSpeed', g: 'Aides', n: 'Vitesse de direction', t: 'r', min: 20, max: 100, step: 1, d: () => 62, f: v => v + ' %' },
  { k: 'tc', g: 'Aides', n: 'Antipatinage', t: 'r', min: 0, max: 100, step: 1, d: () => 0, f: v => v ? v + ' %' : 'Désactivé' },
  { k: 'abs', g: 'Aides', n: 'ABS', t: 'c', o: [['on', 'Activé'], ['off', 'Désactivé']], d: () => 'on' },
  { k: 'esp', g: 'Aides', n: 'Contrôle de stabilité', t: 'r', min: 0, max: 100, step: 1, d: () => 0, f: v => v ? v + ' %' : 'Désactivé' }
];
const TUNE_BY = Object.fromEntries(TUNE.map(t => [t.k, t]));

function tuneDefaults(spec) { const o = {}; for (const t of TUNE) o[t.k] = t.d(spec); return o }

// préréglages : appliqués par-dessus les valeurs d'origine
const PRESETS = {
  origine: { n: 'Origine', d: 'Réglages d\'usine', f: () => ({}) },
  drift: { n: 'Drift', d: 'Gros angle, pont bloqué, arrière qui glisse proprement', f: s => ({
    power: s.hp < 250 ? 160 : s.hp < 400 ? 130 : 110, boost: Math.max(s.boost || 0, s.hp < 400 ? 1.1 : s.boost || 0),
    drive: 'RWD', diff: 'welded', lockAcc: 100, lockDec: 100, lock: 62, ackermann: -10, camberF: -5.5, camberR: -.5, toeF: -.2, toeR: 0, caster: 9,
    springF: Math.round((s.springF || 45) * 1.6), springR: Math.round((s.springR || 40) * 1.25), arbF: 70, arbR: 30, damp: 120, height: -30,
    tireF: 'semi', tireR: 'drift', pressF: 2.0, pressR: 2.6, handbrake: 170, abs: 'off', tc: 0, esp: 0, assist: 60, steerSpeed: 75, flywheel: .7, shiftTime: .1, final: Math.min(5.2, s.final * 1.1) }) },
  driftDebutant: { n: 'Drift facile', d: 'Drift aidé, idéal au doigt ou au clavier', f: s => ({
    power: s.hp < 250 ? 150 : 115, drive: 'RWD', diff: 'welded', lockAcc: 100, lockDec: 100, lock: 58, ackermann: 0, camberF: -4.5, camberR: -.5, caster: 8,
    springF: Math.round((s.springF || 45) * 1.4), arbF: 60, arbR: 35, height: -20, tireF: 'semi', tireR: 'sport', pressR: 2.4,
    handbrake: 150, abs: 'off', tc: 0, esp: 30, assist: 90, steerSpeed: 60, flywheel: .8 }) },
  grip: { n: 'Grip / Circuit', d: 'Adhérence maximale et temps au tour', f: s => ({
    diff: 'lsd', lockAcc: 45, lockDec: 25, lock: 36, ackermann: 70, camberF: -3, camberR: -2, toeF: 0, toeR: .2, caster: 7,
    springF: Math.round((s.springF || 45) * 1.8), springR: Math.round((s.springR || 40) * 1.7), arbF: 60, arbR: 55, damp: 140, height: -40,
    tireF: 'slick', tireR: 'slick', pressF: 2.0, pressR: 2.0, downF: 70, downR: 80, abs: 'on', tc: 20, assist: 0, esp: 0, brake: 130 }) },
  drag: { n: 'Drag', d: 'Accélération en ligne droite', f: s => ({
    power: 150, boost: Math.max(1.4, s.boost || 0), diff: 'welded', lockAcc: 100, springF: Math.round((s.springF || 45) * .9), springR: Math.round((s.springR || 40) * .7),
    arbR: 10, tireR: 'slick', pressR: 1.5, final: s.final * .9, tc: 40, height: 10, mass: -150, shiftTime: .06, gearbox: 'auto' }) },
  rallye: { n: 'Terre / Rallye', d: 'Souple, haut, glisse contrôlée', f: s => ({
    drive: s.drive === 'FWD' ? 'FWD' : 'AWD', awdSplit: 40, diff: 'lsd', lockAcc: 60, lockDec: 40, lock: 45, springF: Math.round((s.springF || 45) * .8), springR: Math.round((s.springR || 40) * .8),
    damp: 80, height: 50, tireF: 'route', tireR: 'route', handbrake: 160, abs: 'off', tc: 10, assist: 40 }) }
};

/* ---------- moteur ---------- */
function torqueAt(P, rpm) {
  const r = rpm / P.rpmP;
  // forme : monte jusqu'au couple maxi puis rejoint la puissance maxi, chute après
  const tPk = P.nm, tP = P.hpW / (P.rpmP * Math.PI / 30);
  let t;
  if (rpm < P.rpmT) t = tPk * (.58 + .42 * Math.sin(Math.min(1, rpm / P.rpmT) * Math.PI / 2));
  else if (rpm < P.rpmP) { const u = (rpm - P.rpmT) / Math.max(1, P.rpmP - P.rpmT); t = tPk + (tP - tPk) * u * u * (3 - 2 * u) }
  else t = tP * Math.max(.2, 1 - (r - 1) * 1.8);
  return Math.max(0, t);
}

/* ---------- construction des paramètres physiques ---------- */
function buildParams(spec, tune) {
  const T = Object.assign(tuneDefaults(spec), tune || {});
  const m = spec.mass + T.mass;
  const wd = T.balance / 100, wb = spec.wb;
  const a = wb * (1 - wd), b = wb * wd; // CdG → essieu avant / arrière
  const R = spec.R || .33;
  const cgh = (spec.cgh || .5) + T.height / 1000 * .8;
  const powerK = T.power / 100 * (1 + .55 * Math.max(0, T.boost - (spec.boost || 0)));
  const P = {
    spec, T, m, wb, a, b, R, cgh,
    trackF: spec.trackF || 1.55, trackR: spec.trackR || 1.55,
    I: [m * ((spec.width || 1.8) ** 2 + (spec.H || 1.3) ** 2) / 14, m * ((spec.L || 4.4) ** 2 + (spec.width || 1.8) ** 2) / 12.5, m * ((spec.L || 4.4) ** 2 + (spec.H || 1.3) ** 2) / 14], // roulis, lacet, tangage
    hpW: spec.hp * 745.7 * powerK, nm: spec.nm * powerK, rpmP: spec.rpmP, rpmT: spec.rpmT, redline: T.redline, idle: spec.idle || 900,
    turbo: (spec.boost || 0) > 0 || T.boost > 0 ? Math.min(.6, .3 + T.boost * .22) : 0, turboLag: T.turboLag,
    engI: .2 * T.flywheel, engBrake: .045,
    gears: [T.g1, T.g2, T.g3, T.g4, T.g5, T.g6].slice(0, spec.gears.length < 6 ? Math.max(5, spec.gears.length) : 6), final: T.final, rev: 3.3, shiftTime: T.shiftTime, auto: T.gearbox === 'auto',
    drive: T.drive, awdF: T.awdSplit / 100, diff: T.diff, lockAcc: T.lockAcc / 100, lockDec: T.lockDec / 100, preload: T.preload,
    lockRad: T.lock * DEG, ack: T.ackermann / 100, camber: [T.camberF, T.camberR], toe: [T.toeF * DEG, T.toeR * DEG], caster: T.caster,
    brakeT: m * 9.81 * R * 1.25 * T.brake / 100, bias: T.bias / 100, hbT: m * 9.81 * R * .9 * T.handbrake / 100, abs: T.abs === 'on', tc: T.tc / 100, esp: T.esp / 100,
    assist: T.assist / 100, steerSpeed: T.steerSpeed / 100,
    cdA: spec.cdA || .72, clF: T.downF / 100 * 1.1, clR: T.downR / 100 * 1.4,
    wheelI: 1.1 + R * 1.2
  };
  // suspension : ressorts (N/m par roue), amortisseurs critiques ~ 0.3
  const mF = m * wd / 2, mR = m * (1 - wd) / 2;
  P.k = [T.springF * 1000, T.springR * 1000];
  P.c = [2 * Math.sqrt(P.k[0] * mF) * .32 * T.damp / 100, 2 * Math.sqrt(P.k[1] * mR) * .32 * T.damp / 100];
  P.arb = [T.arbF / 100 * 60000, T.arbR / 100 * 60000];
  P.rest = .3; // course libre
  // précharge : la caisse descend de sag au repos
  P.sag = [mF * 9.81 / P.k[0], mR * 9.81 / P.k[1]];
  // pneus
  const tf = TIRES[T.tireF] || TIRES.sport, tr = TIRES[T.tireR] || TIRES.sport;
  const press = p => 1 - Math.abs(p - 2.1) * .09 - (p > 2.1 ? (p - 2.1) * .05 : 0); // trop gonflé : moins d'adhérence
  const pressB = p => .82 + p * .085; // pression : raideur
  const width = w => .9 + (w - 185) / 160 * .2;
  P.mu = [tf.mu * press(T.pressF) * width(T.widthF), tr.mu * press(T.pressR) * width(T.widthR)];
  P.B = [tf.B * pressB(T.pressF), tr.B * pressB(T.pressR)];
  // carrossage : adhérence latérale optimale vers -3°, longitudinale pénalisée
  P.camLat = P.camber.map(c => 1 + .045 * Math.min(3, -c) - .04 * Math.max(0, -c - 3.5) - .05 * Math.max(0, c));
  P.camLon = P.camber.map(c => 1 - .022 * Math.abs(c));
  // roues : position locale (x gauche, z avant), points d'ancrage de la suspension
  const hy = R + P.rest * .5 - .05 + T.height / 1000;
  P.wheels = [
    { x: P.trackF / 2, z: a, ax: 0, side: 1 }, { x: -P.trackF / 2, z: a, ax: 0, side: -1 },
    { x: P.trackR / 2, z: -b, ax: 1, side: 1 }, { x: -P.trackR / 2, z: -b, ax: 1, side: -1 }
  ].map(w => Object.assign(w, { y: hy - cgh + R * .2 }));
  P.dims = { L: spec.L || 4.4, W: spec.width || 1.8, H: spec.H || 1.3 };
  return P;
}

/* ---------- la voiture ---------- */
function makeCar(P) {
  const C = {
    P, pos: new THREE.Vector3(), vel: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(),
    steer: 0, steerIn: 0, thr: 0, brk: 0, hb: 0, clutch: 1,
    rpm: P.idle, gear: 1, shiftT: 0, boost: 0, limiter: 0,
    wh: P.wheels.map(w => ({ w: 0, ang: 0, comp: 0, compV: 0, load: 0, slipA: 0, slipR: 0, fx: 0, fy: 0, contact: false, surf: 0, cp: new THREE.Vector3(), steer: 0, skid: 0, lastComp: 0 })),
    speed: 0, fwdSpeed: 0, driftAng: 0, yawRate: 0, gforce: new THREE.Vector3(), hitV: 0, ground: { h: 0, nx: 0, ny: 1, nz: 0, s: 0 }, t: 0,
    input: { thr: 0, brk: 0, steer: 0, hb: 0, up: 0, down: 0 }
  };
  return C;
}
function placeCar(C, x, z, yaw, groundFn) {
  const P = C.P; const g = groundFn(x, z);
  C.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  C.pos.set(x, g.h + P.cgh + .02, z); C.vel.set(0, 0, 0); C.w.set(0, 0, 0);
  C.wh.forEach((w, i) => { w.w = 0; w.comp = P.sag[P.wheels[i].ax]; w.compV = 0 }); C.betaF = 0; C.betaPrev = 0;
  C.gear = 1; C.rpm = P.idle; C.boost = 0;
}

const _v = new THREE.Vector3(), _f = new THREE.Vector3(), _l = new THREE.Vector3(), _u = new THREE.Vector3(), _a = new THREE.Vector3(), _r = new THREE.Vector3(),
  _n = new THREE.Vector3(), _fw = new THREE.Vector3(), _lw = new THREE.Vector3(), _F = new THREE.Vector3(), _T = new THREE.Vector3(), _tmp = new THREE.Vector3(), _qi = new THREE.Quaternion();

// force de pneu : glissement combiné (formule « magique » sur le glissement théorique)
function tireForce(P, ax, load, vx, vy, wR, mu, out) {
  const den = Math.max(Math.abs(vx), 3.5);
  const sx = (wR - vx) / den; // taux de glissement
  const sy = vy / den;        // ≈ tan(angle de dérive)
  const s = Math.hypot(sx, sy);
  // sensibilité à la charge : un pneu très chargé adhère moins par kg
  const Fz0 = P.m * 9.81 / 4, lk = 1 - .1 * (load / Fz0 - 1);
  const D = mu * load * lk;
  const B = P.B[ax], Cc = 1.45, E = .2;
  if (s < 1e-6) { out.fx = 0; out.fy = 0; out.k = B * Cc * D / den; return }
  const Bs = B * s, F = D * Math.sin(Cc * Math.atan(Bs - E * (Bs - Math.atan(Bs))));
  out.fx = F * sx / s * P.camLon[ax];
  out.fy = -F * sy / s * P.camLat[ax];
  // raideur longitudinale locale (pour l'intégration implicite de la roue)
  const ds = 1e-3, s2 = Math.hypot(sx + ds, sy), Bs2 = B * s2, F2 = D * Math.sin(Cc * Math.atan(Bs2 - E * (Bs2 - Math.atan(Bs2))));
  out.k = Math.max(0, ((F2 * (sx + ds) / s2) - F * sx / s) / ds / den * P.camLon[ax]);
  out.sx = sx; out.sy = sy;
}

function stepCar(C, dt, groundFn) {
  const P = C.P, I = C.input;
  C.t += dt;
  // axes de la caisse
  _f.set(0, 0, 1).applyQuaternion(C.q); _l.set(1, 0, 0).applyQuaternion(C.q); _u.set(0, 1, 0).applyQuaternion(C.q);
  const vF = C.vel.dot(_f), vL = C.vel.dot(_l);
  C.fwdSpeed = vF; C.speed = C.vel.length();
  C.yawRate = C.w.dot(_u);
  // angle de dérive de la caisse (au centre de gravité)
  const vPlan = Math.hypot(vF, vL);
  C.driftAng = vPlan > 2 ? Math.atan2(vL, Math.abs(vF)) * Math.sign(vF || 1) : 0;

  /* --- direction : entrée lissée + aide au contre-braquage --- */
  const sp = P.steerSpeed * 9 + 2;
  let target = I.steer * P.lockRad;
  // limite à haute vitesse quand on ne dérive pas (stabilité au clavier)
  const grip = 1 - Math.min(1, Math.abs(C.driftAng) / .25);
  target *= 1 - grip * Math.min(.65, Math.max(0, (vPlan - 18) / 50)) * (I.analog ? .3 : 1);
  if (P.assist > 0 && vPlan > 3 && vF > 0) {
    // les roues avant suivent la trajectoire de l'essieu avant (chasse) : contre-braquage naturel,
    // le joueur dose autour de cette position
    const alignF = clampN(Math.atan2(vL + C.yawRate * P.a, Math.max(1, vF)), -P.lockRad, P.lockRad);
    const k = Math.min(1, P.assist * 1.7) * Math.min(1, Math.abs(C.driftAng) / .1);
    const want = alignF + I.steer * P.lockRad * .5;
    target = target + (clampN(want, -P.lockRad, P.lockRad) - target) * k;
  }
  C.steer += clampN(target - C.steer, -sp * dt, sp * dt);
  // retour de chasse : à vitesse, le volant revient
  C.steerIn = I.steer;

  /* --- moteur et boîte --- */
  const G = P.gears;
  if (C.shiftT > 0) C.shiftT -= dt;
  const driven = P.drive === 'RWD' ? [2, 3] : P.drive === 'FWD' ? [0, 1] : [0, 1, 2, 3];
  let wDrv = 0; for (const i of driven) wDrv += C.wh[i].w; wDrv /= driven.length;
  const ratio = C.gear > 0 ? G[C.gear - 1] * P.final : C.gear < 0 ? -P.rev * P.final : 0;
  const wheelRpm = wDrv * ratio * 30 / Math.PI;
  // embrayage : patine au démarrage pour garder le moteur dans les tours
  let thr = I.thr;
  if (C.rpm >= P.redline) C.limiter = .06;
  if (C.limiter > 0) { C.limiter -= dt; thr = 0 }
  if (C.shiftT > 0) thr = 0;
  // antipatinage
  if (P.tc > 0) { let sl = 0; for (const i of driven) sl = Math.max(sl, C.wh[i].slipR); if (sl > .12) thr *= Math.max(0, 1 - (sl - .12) * 6 * P.tc) }
  // aide au drift : le patinage arrière reste dans une plage où la voiture garde de la vitesse
  if (P.assist > 0 && vPlan > 4) { let sl = 0; for (const i of driven) sl = Math.max(sl, C.wh[i].slipR); const lim = 1.6 - P.assist * 1.1; if (sl > lim) thr *= Math.max(.25, 1 - (sl - lim) * 1.5 * P.assist) }
  const launch = Math.min(P.redline * .92, P.idle + 1600 + I.thr * 2600);
  let rpm = Math.abs(wheelRpm);
  let slip = false;
  if (C.gear !== 0 && rpm < launch && I.thr > .05) { rpm = rpm + (launch - rpm) * Math.min(1, I.thr * 1.2); slip = true }
  if (C.gear === 0 || (rpm < P.idle && !slip)) rpm = Math.max(rpm, P.idle);
  // inertie du moteur : il ne suit pas instantanément (volant moteur)
  C.rpm += (rpm - C.rpm) * Math.min(1, dt / (P.engI * .12));
  C.rpm = clampN(C.rpm, P.idle * .8, P.redline + 150);
  // turbo
  const spool = thr * clampN((C.rpm - 2200) / 2500, 0, 1);
  C.boost += (spool - C.boost) * Math.min(1, dt / P.turboLag * (spool > C.boost ? 1 : 2.5));
  let tq = torqueAt(P, C.rpm) * (1 - P.turbo + P.turbo * C.boost) * thr;
  tq -= P.engBrake * (1 - thr) * C.rpm * .1 * (C.gear !== 0 ? 1 : 0);
  C.engTq = tq;
  const driveT = C.gear !== 0 ? tq * ratio * .9 : 0;
  // boîte automatique
  if (P.auto && C.shiftT <= 0) {
    // décisions sur la vitesse réelle de la voiture (le patinage ne fait pas monter les rapports)
    const vr = g => C.speed / P.R * G[g - 1] * P.final * 30 / Math.PI;
    if (C.gear > 0 && C.gear < G.length && C.rpm > P.redline * .96 && I.thr > .3 && (vr(C.gear) > P.redline * .86 || Math.abs(C.driftAng) < .15 && vr(C.gear) > P.redline * .5 && Math.abs(wheelRpm) > P.redline * .97)) { C.gear++; C.shiftT = P.shiftTime; C.shifted = 1 }
    else if (C.gear > 1 && vr(C.gear - 1) < P.redline * .74 && C.rpm < P.redline * .6 && (Math.abs(C.driftAng) < .2 || C.speed < 6) && (vr(C.gear) < P.redline * .45 || I.brk > .5 && vr(C.gear) < P.redline * .6)) { C.gear--; C.shiftT = P.shiftTime * .7; C.shifted = -1 }
  }
  // marche arrière : frein à l'arrêt
  if (C.gear >= 1 && vF < .5 && I.brk > .5 && I.thr < .1 && P.auto) { C.revT = (C.revT || 0) + dt; if (C.revT > .35) { C.gear = -1; C.revT = 0 } } else if (C.gear >= 1) C.revT = 0;
  if (C.gear === -1 && P.auto && vF > -.5 && I.thr > .5 && I.brk < .1) C.gear = 1;
  // en marche arrière : l'accélérateur devient le frein et inversement
  let thrEff = thr, brkEff = I.brk;
  if (C.gear === -1 && P.auto) { thrEff = I.brk; brkEff = I.thr; tq = torqueAt(P, C.rpm) * thrEff; }
  const driveTq = C.gear === -1 && P.auto ? torqueAt(P, C.rpm) * thrEff * ratio * .9 : driveT;
  // manuel
  if (!P.auto && C.shiftT <= 0) {
    if (I.up && C.gear < G.length) { C.gear = C.gear === -1 ? 0 : C.gear + 1; C.shiftT = P.shiftTime; C.shifted = 1 }
    if (I.down && C.gear > -1) { C.gear--; C.shiftT = P.shiftTime; C.shifted = -1 }
  }
  I.up = I.down = 0;

  /* --- répartition du couple : centre puis ponts --- */
  const Tw = [0, 0, 0, 0];
  const axleT = P.drive === 'AWD' ? [driveTq * P.awdF, driveTq * (1 - P.awdF)] : P.drive === 'FWD' ? [driveTq, 0] : [0, driveTq];
  for (let ax = 0; ax < 2; ax++) { Tw[ax * 2] += axleT[ax] / 2; Tw[ax * 2 + 1] += axleT[ax] / 2 }

  /* --- roues : suspension, pneus --- */
  _F.set(0, -9.81 * P.m, 0); _T.set(0, 0, 0);
  const comps = [0, 0, 0, 0];
  const g = C.ground;
  for (let i = 0; i < 4; i++) {
    const W = P.wheels[i], S = C.wh[i];
    _a.set(W.x, W.y, W.z).applyQuaternion(C.q).add(C.pos); // ancrage
    // rayon vers le bas (axe de la caisse)
    const maxL = P.rest + P.R;
    let t = maxL;
    let gr = groundFn(_a.x, _a.z); let dy = _a.y - gr.h;
    const cosU = Math.max(.3, _u.y);
    t = dy / cosU;
    gr = groundFn(_a.x - _u.x * t, _a.z - _u.z * t); dy = _a.y - gr.h; t = dy / cosU;
    S.surf = gr.s;
    const comp = maxL - t;
    if (comp > 0) {
      const x = Math.min(comp, P.rest + .05);
      comps[i] = x;
    }
    S.gr = gr; S.t = t;
  }
  for (let i = 0; i < 4; i++) {
    const W = P.wheels[i], S = C.wh[i], ax = W.ax;
    const x = comps[i];
    S.compV = clampN((x - S.comp) / dt, -4, 4); S.comp = x;
    if (x <= 0) { S.contact = false; S.load = 0; S.fx = S.fy = 0;
      // roue en l'air : couple moteur et freins seulement
      const Tb = (brkEff * P.brakeT * (ax ? 1 - P.bias : P.bias) + (ax ? I.hb * P.hbT : 0));
      S.w += (Tw[i] / P.wheelI) * dt; const dw = Tb / P.wheelI * dt; S.w = Math.abs(S.w) <= dw ? 0 : S.w - Math.sign(S.w) * dw;
      S.ang += S.w * dt; S.slipR = 0; S.slipA = 0; S.skid = 0; continue }
    S.contact = true;
    const gr = S.gr; _n.set(gr.nx, gr.ny, gr.nz);
    // ressort + amortisseur + anti-roulis + butée
    const other = comps[i ^ 1];
    let Fs = P.k[ax] * (x + 0) + P.c[ax] * S.compV + P.arb[ax] * (x - other);
    if (x > P.rest - .02) Fs += (x - P.rest + .02) * 400000;
    // bosses du revêtement
    const sf = SURF[gr.s] || SURF[0];
    if (sf.bump) Fs *= 1 + Math.sin(C.t * 37 + i * 1.7) * Math.sin(C.t * 23.3 + i) * sf.bump * Math.min(1, C.speed / 8) * 8;
    Fs = clampN(Fs, 0, P.m * 9.81 * 2.5);
    S.load = Fs;
    // point de contact et repère de la roue
    _a.set(W.x, W.y, W.z).applyQuaternion(C.q).add(C.pos);
    S.cp.copy(_a).addScaledVector(_u, -S.t);
    _r.copy(S.cp).sub(C.pos);
    // braquage (Ackermann) + pincement
    let st = 0;
    if (ax === 0) {
      const base = C.steer, inner = Math.sign(base) === W.side; // braque vers la gauche : roue gauche intérieure
      const ackK = 1 + P.ack * .25 * Math.abs(base) / Math.max(.1, P.lockRad) * (inner ? 1 : -1);
      st = base * ackK;
    }
    st += P.toe[ax] * -W.side;
    S.steer = st;
    _fw.copy(_f).applyAxisAngle(_u, st);
    _fw.addScaledVector(_n, -_fw.dot(_n)).normalize();
    _lw.crossVectors(_n, _fw).normalize();
    // vitesse au contact
    _v.crossVectors(C.w, _r).add(C.vel);
    const vx = _v.dot(_fw), vy = _v.dot(_lw);
    const mu = P.mu[ax] * sf.mu;
    const tf = tireForce._o || (tireForce._o = {});
    // couples sur la roue
    let Tb = brkEff * P.brakeT * (ax ? 1 - P.bias : P.bias);
    if (P.abs && Tb > 0 && Math.abs(vx) > 2) { const sr = (S.w * P.R - vx) / Math.abs(vx); if (sr < -.12) Tb *= .3 }
    if (ax === 1) Tb += I.hb * P.hbT;
    // roue : intégration implicite (la raideur du pneu est très forte)
    tireForce(P, ax, Fs, vx, vy, S.w * P.R, mu, tf);
    const Td = Tw[i];
    let wNew = S.w + dt * (Td - tf.fx * P.R) / (P.wheelI + dt * tf.k * P.R * P.R);
    // frein : ne peut pas inverser le sens de rotation
    const dB = Tb * dt / (P.wheelI + dt * tf.k * P.R * P.R);
    if (dB > 0) wNew = Math.abs(wNew) <= dB ? 0 : wNew - Math.sign(wNew) * dB;
    S.w = wNew;
    tireForce(P, ax, Fs, vx, vy, S.w * P.R, mu, tf);
    // basse vitesse : immobilisation propre
    let fx = tf.fx, fy = tf.fy;
    if (C.speed < 1.2) { const lim = mu * Fs; fy = clampN(-vy * P.m * .25 / dt * .02 + fy * Math.min(1, C.speed), -lim, lim) }
    // résistance au roulement
    fx -= Math.sign(vx) * Math.min(Math.abs(vx) * 40, sf.roll * Fs);
    S.fx = fx; S.fy = fy; S.slipR = Math.abs(tf.sx || 0); S.slipA = Math.atan(tf.sy || 0);
    S.skid = Math.min(1, Math.max(0, Math.hypot(tf.sx || 0, tf.sy || 0) - .12) * 2.2) * Math.min(1, Fs / (P.m * 2.5));
    S.ang += S.w * dt;
    // forces sur la caisse
    _tmp.copy(_u).multiplyScalar(Fs).addScaledVector(_fw, fx).addScaledVector(_lw, fy);
    _F.add(_tmp);
    _T.add(_v.crossVectors(_r, _tmp));
  }
  /* --- différentiels : transfert de couple entre roues d'un même pont --- */
  const pairs = P.drive === 'RWD' ? [[2, 3]] : P.drive === 'FWD' ? [[0, 1]] : [[0, 1], [2, 3]];
  for (const [i, j] of pairs) {
    const A = C.wh[i], B = C.wh[j];
    if (P.diff === 'welded') { const m2 = (A.w + B.w) / 2; A.w = B.w = m2 }
    else if (P.diff === 'lsd') {
      const tin = Math.abs(Tw[i] + Tw[j]), lock = Tw[i] + Tw[j] >= 0 ? P.lockAcc : P.lockDec;
      const maxT = P.preload + lock * tin * 1.5;
      const need = (A.w - B.w) * P.wheelI / 2 / dt;
      const tt = clampN(need, -maxT, maxT) * dt / P.wheelI;
      A.w -= tt; B.w += tt;
    }
  }
  // pont avant/arrière couplés en intégrale (viscocoupleur)
  if (P.drive === 'AWD') { const f = (C.wh[0].w + C.wh[1].w) / 2, r = (C.wh[2].w + C.wh[3].w) / 2, d = (r - f) * Math.min(1, dt * 6) * .5; for (const k of [0, 1]) C.wh[k].w += d; for (const k of [2, 3]) C.wh[k].w -= d }

  /* --- aérodynamique --- */
  const v2 = C.vel.lengthSq();
  if (v2 > .01) {
    const vn = C.vel.clone().normalize();
    _F.addScaledVector(vn, -.5 * 1.2 * P.cdA * v2);
    // appui : réparti sur les essieux
    const dfF = .5 * 1.2 * P.clF * v2, dfR = .5 * 1.2 * P.clR * v2;
    _F.addScaledVector(_u, -(dfF + dfR));
    _T.add(_tmp.copy(_f).multiplyScalar(P.a).cross(_u.clone().multiplyScalar(-dfF)));
    _T.add(_tmp.copy(_f).multiplyScalar(-P.b).cross(_u.clone().multiplyScalar(-dfR)));
  }
  /* --- aide au drift : l'angle de glisse varie sans à-coups (amortissement de sa vitesse de variation) --- */
  const bd = (C.driftAng - (C.betaPrev || 0)) / dt; C.betaPrev = C.driftAng;
  C.betaF = (C.betaF || 0) + (clampN(bd, -8, 8) - (C.betaF || 0)) * Math.min(1, dt * 30);
  if (P.assist > 0 && vPlan > 3 && vF > 0 && C.betaF * C.driftAng > 0) _T.addScaledVector(_u, C.betaF * P.I[1] * 4 * P.assist * Math.min(1, (vPlan - 3) / 5));
  /* --- aide au drift : au-delà de ~60°, la caisse est retenue pour éviter le tête-à-queue --- */
  if (P.assist > 0 && vPlan > 3 && vF > 0) {
    const over = Math.abs(C.driftAng) - (1.15 - P.assist * .25);
    if (over > 0 && Math.sign(C.yawRate) === -Math.sign(C.driftAng)) _T.addScaledVector(_u, -C.yawRate * P.I[1] * over * 6 * P.assist);
  }
  /* --- contrôle de stabilité : freine la rotation excessive --- */
  if (P.esp > 0 && vPlan > 4) {
    const want = C.steer * vF / P.wb;
    const err = C.yawRate - want;
    if (Math.abs(err) > .35) _T.addScaledVector(_u, -err * P.I[1] * 2.2 * P.esp);
  }

  /* --- intégration de la caisse --- */
  C.gforce.copy(_F).divideScalar(P.m).add(_tmp.set(0, 9.81, 0));
  C.vel.addScaledVector(_F, dt / P.m);
  // couple → repère de la caisse
  _qi.copy(C.q).invert();
  const tb = _T.clone().applyQuaternion(_qi), wb = C.w.clone().applyQuaternion(_qi);
  // inerties : x roulis (gauche), y lacet, z tangage (avant)
  // repère local : x gauche (tangage), y haut (lacet), z avant (roulis)
  wb.x += tb.x / P.I[2] * dt; wb.y += tb.y / P.I[1] * dt; wb.z += tb.z / P.I[0] * dt;
  // amortissement léger (frottements, pneus)
  wb.multiplyScalar(1 - dt * .15);
  C.w.copy(wb.applyQuaternion(C.q));
  C.pos.addScaledVector(C.vel, dt);
  const dq = new THREE.Quaternion(C.w.x * dt * .5, C.w.y * dt * .5, C.w.z * dt * .5, 0).multiply(C.q);
  C.q.x += dq.x; C.q.y += dq.y; C.q.z += dq.z; C.q.w += dq.w; C.q.normalize();
  // la caisse ne traverse pas le sol (coins de la carrosserie)
  bodyGround(C, groundFn);
}

// coins de la caisse contre le sol (tonneaux, sauts)
const _c = new THREE.Vector3();
function bodyGround(C, groundFn) {
  const P = C.P, d = P.dims;
  for (const [sx, sy, sz] of [[1, -.15, 1], [-1, -.15, 1], [1, -.15, -1], [-1, -.15, -1], [1, .8, 1], [-1, .8, 1], [1, .8, -1], [-1, .8, -1]]) {
    _c.set(sx * d.W * .45, sy * d.H * .6 - (sy < 0 ? P.cgh * .5 : 0), sz * d.L * .45).applyQuaternion(C.q).add(C.pos);
    const g = groundFn(_c.x, _c.z), pen = g.h - _c.y;
    if (pen > 0) {
      C.pos.y += pen * .5;
      _r.copy(_c).sub(C.pos); _v.crossVectors(C.w, _r).add(C.vel);
      const vn = _v.y;
      if (vn < 0) {
        const j = -vn * P.m * .25;
        C.vel.y += j / P.m;
        // frottement de la carrosserie
        C.vel.x *= .985; C.vel.z *= .985;
        C.w.multiplyScalar(.97);
      }
    }
  }
}

// collision avec un mur : n = normale (vers l'intérieur), pen = enfoncement
function wallHit(C, px, pz, nx, nz, pen) {
  const P = C.P;
  C.pos.x += nx * pen; C.pos.z += nz * pen;
  _r.set(px - C.pos.x, 0, pz - C.pos.z);
  _v.crossVectors(C.w, _r).add(C.vel);
  const vn = _v.x * nx + _v.z * nz;
  if (vn < 0) {
    const e = .25;
    // impulsion au point de contact (avec rotation)
    _n.set(nx, 0, nz);
    const rxn = _tmp.crossVectors(_r, _n);
    const invI = rxn.y * rxn.y / P.I[1];
    const j = -(1 + e) * vn / (1 / P.m + invI);
    C.vel.addScaledVector(_n, j / P.m);
    C.w.y += rxn.y * j / P.I[1];
    // frottement le long du mur
    const vt = _v.clone().addScaledVector(_n, -vn); vt.y = 0;
    C.vel.addScaledVector(vt, -.18);
    C.hitV = Math.max(C.hitV, -vn);
  }
}

if (typeof module !== 'undefined') module.exports = { SURF, TIRES, TUNE, TUNE_BY, PRESETS, tuneDefaults, buildParams, makeCar, placeCar, stepCar, wallHit, torqueAt };
