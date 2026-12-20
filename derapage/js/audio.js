// ===== Dérapage — sons synthétisés : moteur (selon le nombre de cylindres), turbo, pneus, vent, chocs =====
'use strict';

const AUDIO = (() => {
  let AC = null, A = null, vol = .8;
  const RB = 3000; // régime de référence des boucles
  const filt = (type, f, q) => { const b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; return b };
  const gainN = v => { const g = AC.createGain(); g.gain.value = v; return g };
  function noiseSrc() { const s = AC.createBufferSource(); s.buffer = A.nb; s.loop = true; s.start(0, Math.random() * 1.5); return s }
  // une boucle de quelques cycles moteur : explosions réparties selon l'ordre d'allumage
  function engBuf(snd, cyl, on) {
    const sr = AC.sampleRate, T = 120 / RB, cycles = 8, N = Math.round(sr * T * cycles), d = new Float32Array(N);
    let seed = cyl * 7 + (on ? 3 : 1) + snd.length; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const rot = snd === 'rot', cross = snd === 'v8';
    const fire = rot ? [0, .25, .5, .75] : cross ? [0, .105, .26, .37, .5, .615, .76, .87] : Array.from({ length: cyl }, (_, i) => i / cyl);
    const f1 = rot ? 560 : cyl >= 10 ? 470 : cyl === 8 ? 200 : snd === 'b4' || snd === 'b6' ? 240 : cyl === 6 ? 320 : cyl === 3 ? 230 : 270;
    const f2 = cyl === 8 ? 72 : snd === 'b4' ? 80 : 98, t1 = rot ? .0032 : cyl === 8 ? .009 : .006, t2 = .011;
    const L = Math.round(sr * .05);
    for (let c = 0; c < cycles; c++) fire.forEach((fp, ci) => {
      const st = Math.round((c + fp) * T * sr + (rnd() - .5) * sr * .0004);
      const A0 = (.75 + rnd() * .5) * ((cross || snd === 'b4') && ci % 2 ? 1.18 : 1);
      for (let k = 0; k < L; k++) {
        const tt = k / sr;
        let v = A0 * (Math.exp(-tt / t1) * Math.sin(6.283 * f1 * tt) + .8 * Math.exp(-tt / t2) * Math.sin(6.283 * f2 * tt));
        if (on) v += A0 * .35 * Math.exp(-tt / .002) * (rnd() * 2 - 1);
        d[(st + k) % N] += v;
      }
    });
    let mx = 0; for (let i = 0; i < N; i++) mx = Math.max(mx, Math.abs(d[i]));
    for (let i = 0; i < N; i++) d[i] = Math.tanh(d[i] / mx * (on ? 1.8 : 1.1));
    mx = 0; for (let i = 0; i < N; i++) mx = Math.max(mx, Math.abs(d[i]));
    const B = AC.createBuffer(1, N, sr), o = B.getChannelData(0); for (let i = 0; i < N; i++) o[i] = d[i] / mx; return B;
  }
  function init() {
    if (AC) return;
    try { AC = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return }
    const master = gainN(vol), comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; master.connect(comp); comp.connect(AC.destination);
    const nb = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    A = { master, nb };
    const eLP = filt('lowpass', 1500, .9), eHS = filt('peaking', 180, 1.2); eHS.gain.value = 5;
    const limG = gainN(1), lfo = AC.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 15; const lfoD = gainN(0); lfo.connect(lfoD); lfoD.connect(limG.gain); lfo.start();
    const shG = gainN(1), eg = gainN(0); eLP.connect(eHS); eHS.connect(limG); limG.connect(shG); shG.connect(eg); eg.connect(master);
    const gOn = gainN(0), gOff = gainN(0); gOn.connect(eLP); gOff.connect(eLP);
    const iN = noiseSrc(), iBP = filt('bandpass', 400, 1.4), iG = gainN(0); iN.connect(iBP); iBP.connect(iG); iG.connect(shG);
    const tN = noiseSrc(), tB1 = filt('bandpass', 850, 9), tB2 = filt('bandpass', 1500, 12), tB3 = filt('lowpass', 380, .7), tg1 = gainN(1), tg2 = gainN(.55), sq = gainN(0), scr = gainN(0);
    tN.connect(tB1); tN.connect(tB2); tB1.connect(tg1); tB2.connect(tg2); tg1.connect(sq); tg2.connect(sq); sq.connect(master); tN.connect(tB3); tB3.connect(scr); scr.connect(master);
    const sqO = AC.createOscillator(); sqO.type = 'triangle'; sqO.frequency.value = 900; const sqOG = gainN(0); sqO.connect(sqOG); sqOG.connect(master); sqO.start();
    const wN = noiseSrc(), wLP = filt('lowpass', 500, .5), wG = gainN(0); wN.connect(wLP); wLP.connect(wG); wG.connect(master);
    const rN = noiseSrc(), rLP = filt('lowpass', 140, 1), rG = gainN(0); rN.connect(rLP); rLP.connect(rG); rG.connect(master);
    const tu = AC.createOscillator(); tu.type = 'sine'; const tgN = gainN(0); tu.connect(tgN); tgN.connect(master); tu.start();
    Object.assign(A, { eLP, limG, lfoD, lfo, shG, eg, gOn, gOff, iBP, iG, tB1, tB2, sq, scr, sqO, sqOG, wLP, wG, rG, tu, tg: tgN, sig: '', srcs: [], gear: 1, lastThr: 0 });
  }
  function sources(spec) {
    const sig = spec.snd + spec.cyl; if (A.sig === sig) return; A.sig = sig;
    A.srcs.forEach(s => { try { s.stop() } catch (e) { } });
    const mk = (on, g) => { const s = AC.createBufferSource(); s.buffer = engBuf(spec.snd, spec.cyl, on); s.loop = true; s.connect(g); s.start(); return s };
    A.srcs = [mk(true, A.gOn), mk(false, A.gOff)];
  }
  function pop(t0, big) {
    const s = AC.createBufferSource(); s.buffer = A.nb; const f = filt('lowpass', big ? 1200 : 2600, 1), g = gainN(0); s.connect(f); f.connect(g); g.connect(A.master);
    const a = (big ? .9 : .45) * (.5 + Math.random() * .5); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(a, t0 + .003); g.gain.exponentialRampToValueAtTime(.001, t0 + (big ? .09 : .04)); s.start(t0, Math.random() * 1.5); s.stop(t0 + .12);
  }
  function crackle(n, dur) { const t = AC.currentTime; for (let i = 0; i < n; i++) pop(t + Math.random() * dur, Math.random() < .25) }
  function blowoff(k) {
    const s = AC.createBufferSource(); s.buffer = A.nb; const f = filt('bandpass', 3200, 1.2); const g = AC.createGain(); const t0 = AC.currentTime;
    g.gain.setValueAtTime(0, t0); for (let i = 0; i < 7; i++) { const a = .35 * k * (1 - i / 8); g.gain.linearRampToValueAtTime(a, t0 + i * .045 + .008); g.gain.linearRampToValueAtTime(a * .15, t0 + i * .045 + .035) }
    g.gain.linearRampToValueAtTime(0, t0 + .4); s.connect(f); f.connect(g); g.connect(A.master); s.start(); s.stop(t0 + .6);
  }
  function thud(v) {
    if (!AC) return; const s = AC.createBufferSource(); s.buffer = A.nb; const f = filt('lowpass', 220); const g = gainN(Math.min(1, v / 10));
    g.gain.setTargetAtTime(0, AC.currentTime + .05, .08); s.connect(f); f.connect(g); g.connect(A.master); s.start(); s.stop(AC.currentTime + .5);
  }
  // C : voiture physique ; on : en jeu ; thr : accélérateur ; off : hors piste
  function update(C, on, thr) {
    if (!AC || !A) return;
    const t = AC.currentTime;
    if (!on) { [A.eg, A.sq, A.scr, A.sqOG, A.wG, A.rG, A.tg, A.iG].forEach(g => g.gain.setTargetAtTime(0, t, .08)); return }
    const P = C.P, spec = P.spec; sources(spec);
    const x = C.rpm / P.redline, rate = Math.max(.2, C.rpm / RB), spd = C.speed;
    A.srcs.forEach(s => s.playbackRate.setTargetAtTime(rate, t, .015));
    const load = Math.min(1, thr * 1.3);
    A.gOn.gain.setTargetAtTime(load, t, .04); A.gOff.gain.setTargetAtTime((1 - load) * .55, t, .06);
    A.eLP.frequency.setTargetAtTime(500 + x * 1800 + load * 3200, t, .04); A.eg.gain.setTargetAtTime(.22 + x * .25 + load * .18, t, .05);
    A.iBP.frequency.setTargetAtTime(250 + x * 1400, t, .04); A.iG.gain.setTargetAtTime(load * x * .12, t, .05);
    const lim = C.limiter > 0; A.lfo.frequency.setTargetAtTime(13 + spec.cyl * .4, t, .1);
    const dep = lim ? .92 : 0; A.lfoD.gain.setTargetAtTime(dep / 2, t, .01); A.limG.gain.setTargetAtTime(1 - dep / 2, t, .01);
    if (lim && Math.random() < .15) pop(t + Math.random() * .05, Math.random() < .3);
    if (A.lastThr > .6 && thr < .15 && x > .55) crackle(4 + ((Math.random() * 6) | 0), .8);
    if (C.gear !== A.gear) { A.shG.gain.cancelScheduledValues(t); A.shG.gain.setValueAtTime(.25, t); A.shG.gain.linearRampToValueAtTime(1, t + .12); if (C.gear > A.gear && x > .6) crackle(2, .15); A.gear = C.gear }
    // pneus : on écoute le glissement des roues au sol (asphalte)
    let sk = 0, off = 0, n = 0;
    for (const w of C.wh) if (w.contact) { n++; if (w.surf <= 1) sk = Math.max(sk, w.skid); else off++ }
    const v = Math.min(1, spd / 18);
    const wob = Math.sin(t * 7.3) * 40 + Math.sin(t * 2.1) * 60;
    A.tB1.frequency.setTargetAtTime(700 + sk * 350 + wob, t, .05); A.tB2.frequency.setTargetAtTime(1350 + sk * 500 - wob, t, .05); A.sqO.frequency.setTargetAtTime(820 + sk * 300 + wob * 1.5, t, .05);
    A.sq.gain.setTargetAtTime(sk * sk * .8 * (.4 + .6 * v) * (spd > 2 ? 1 : 0), t, .04); A.sqOG.gain.setTargetAtTime(sk * sk * .016 * v, t, .04);
    A.scr.gain.setTargetAtTime(Math.min(1, sk * 2) * .22 * v, t, .05);
    A.wLP.frequency.setTargetAtTime(300 + spd * 25, t, .1); A.wG.gain.setTargetAtTime(Math.min(.35, spd * spd * .00012), t, .1);
    A.rG.gain.setTargetAtTime(n && off ? Math.min(.8, spd * .04) * off / n : 0, t, .08);
    A.tu.frequency.setTargetAtTime(1800 + C.boost * 4200, t, .05); A.tg.gain.setTargetAtTime(P.turbo * C.boost * thr * .03, t, .05);
    if (P.turbo > 0 && A.lastThr > .5 && thr < .2 && C.boost > .5) blowoff(P.turbo);
    A.lastThr = thr;
  }
  function setVol(v) { vol = v; if (A) A.master.gain.value = v }
  function resume() { init(); if (AC && AC.state === 'suspended') AC.resume() }
  return { init, update, thud, setVol, resume };
})();
