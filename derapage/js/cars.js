// ===== Dérapage — le garage : 50 voitures =====
// Fiches techniques réalistes. Les Nissan sont des reconstructions (forme et chiffres proches des vraies) ;
// les autres marques sont inventées, inspirées des grandes familles de voitures de drift et de sport.
'use strict';

const CARS = (() => {
  // moteurs : régimes, turbo, son (cylindres, timbre)
  const ENG = {
    i4: { n: '4 cyl. atmo', rpmP: 7600, rpmT: 6000, redline: 8200, idle: 900, boost: 0, cyl: 4, snd: 'i4' },
    i4t: { n: '4 cyl. turbo', rpmP: 6400, rpmT: 4000, redline: 7200, idle: 850, boost: .9, lag: .45, cyl: 4, snd: 'i4' },
    i6: { n: '6 cyl. ligne atmo', rpmP: 7900, rpmT: 4900, redline: 8300, idle: 800, boost: 0, cyl: 6, snd: 'i6' },
    i6t: { n: '6 cyl. ligne biturbo', rpmP: 6800, rpmT: 4400, redline: 7800, idle: 800, boost: .9, lag: .5, cyl: 6, snd: 'i6' },
    v6: { n: 'V6 atmo', rpmP: 7000, rpmT: 4800, redline: 7500, idle: 800, boost: 0, cyl: 6, snd: 'v6' },
    v6t: { n: 'V6 biturbo', rpmP: 6800, rpmT: 3500, redline: 7100, idle: 800, boost: 1, lag: .4, cyl: 6, snd: 'v6' },
    b4: { n: '4 cyl. à plat', rpmP: 7000, rpmT: 3800, redline: 7500, idle: 850, boost: 0, cyl: 4, snd: 'b4' },
    b4t: { n: '4 cyl. à plat turbo', rpmP: 6000, rpmT: 4000, redline: 7000, idle: 850, boost: 1, lag: .5, cyl: 4, snd: 'b4' },
    b6: { n: '6 cyl. à plat', rpmP: 8400, rpmT: 6100, redline: 9000, idle: 850, boost: 0, cyl: 6, snd: 'b6' },
    v8: { n: 'V8 atmo', rpmP: 6500, rpmT: 4400, redline: 7200, idle: 700, boost: 0, cyl: 8, snd: 'v8' },
    v8t: { n: 'V8 biturbo', rpmP: 6200, rpmT: 2800, redline: 7000, idle: 700, boost: 1, lag: .35, cyl: 8, snd: 'v8f' },
    v8c: { n: 'V8 compresseur', rpmP: 6200, rpmT: 4000, redline: 6600, idle: 750, boost: .8, lag: .08, cyl: 8, snd: 'v8' },
    v10: { n: 'V10 atmo', rpmP: 8000, rpmT: 6500, redline: 8700, idle: 900, boost: 0, cyl: 10, snd: 'v10' },
    v12: { n: 'V12 atmo', rpmP: 8500, rpmT: 6000, redline: 9000, idle: 900, boost: 0, cyl: 12, snd: 'v12' },
    rot: { n: 'Rotatif biturbo', rpmP: 6500, rpmT: 5000, redline: 8000, idle: 1000, boost: .8, lag: .4, cyl: 2, snd: 'rot' },
    rot0: { n: 'Rotatif atmo', rpmP: 8200, rpmT: 5500, redline: 9000, idle: 1000, boost: 0, cyl: 2, snd: 'rot' },
    i3t: { n: '3 cyl. turbo', rpmP: 6000, rpmT: 3000, redline: 6800, idle: 850, boost: 1.2, lag: .4, cyl: 3, snd: 'i3' }
  };
  const L6 = [3.6, 2.19, 1.54, 1.21, 1.0, .82], L5 = [3.4, 2.05, 1.42, 1.08, .86];
  // [marque, modèle, année, carrosserie, moteur, ch, N·m, kg, transmission, L, l, h, empattement, jantes(pouces), options]
  const LIST = [
    // —— tes Nissan ——
    ['Nissan', 'Skyline GT-R R34 V-Spec', 1999, 'coupe', 'i6t', 330, 392, 1560, 'AWD', 4.60, 1.785, 1.36, 2.665, 18, {
      eng: { rpmT: 4400, rpmP: 6800, redline: 8000 }, gears: [3.827, 2.36, 1.685, 1.312, 1.0, .793], final: 3.545, awd: 20, trackF: 1.48, trackR: 1.49, wF: 245, wR: 245, wd: .56,
      motor: 'RB26DETT 2,6 L biturbo', paint: '#1f4fb0', fin: 'metal',
      sh: { H: 1.36, fw0: .36, fw1: .5, fr1: .71, fr2: .84, zn: .66, zh: .98, zd: 1.04, belt: [.84, .92], tumble: .78, rear: 'notch', hoodK: .9, capF: .2, capR: .14, taperF: .06, taperR: .03, flare: .035,
        hl: { t: 'r34', y: .63, z: .585, w: .36, h: .12 }, tl: { t: 'quad', y: .64, z: .86, w: .34, h: .15 }, grille: { t: 'rect', w: .62, h: .1, z: .58, low: { t: 'trap', w: 1.05, h: .17, z: .33 } }, spoiler: 'r34', rim: 'dix', rimC: 'gris', hoodVent: true, exhaust: { n: 1, r: .055 }, skirt: 'black' } }],
    ['Nissan', 'GT-R', 2017, 'coupe', 'v6t', 570, 637, 1752, 'AWD', 4.71, 1.895, 1.37, 2.78, 20, {
      eng: { rpmT: 3300, rpmP: 6800, redline: 7100 }, gears: [4.056, 2.301, 1.595, 1.248, 1.001, .796], final: 3.7, awd: 30, trackF: 1.6, trackR: 1.6, wF: 255, wR: 285, shiftTime: .08,
      motor: 'VR38DETT 3,8 L biturbo', paint: '#c9ccd2', fin: 'metal',
      sh: { H: 1.37, fw0: .37, fw1: .52, fr1: .70, fr2: .9, zn: .66, zh: .98, zd: 1.03, belt: [.82, .92], tumble: .74, capF: .3, capR: .2, flare: .04,
        hl: { t: 'r35', y: .62, z: .585, w: .38, h: .13 }, tl: { t: 'quad', y: .64, z: .86, w: .34, h: .14 }, grille: { t: 'vgt', w: .7, h: .2, z: .42, low: { t: 'slot', w: 1.2, h: .14, z: .26 } }, spoiler: 'lip', rim: 'six', rimC: 'gris', sideVent: true, hoodVent: true, exhaust: { n: 4, r: .05, y: .5, t: 'titane' } } }],
    ['Nissan', 'GT-R Nismo', 2020, 'coupe', 'v6t', 600, 652, 1725, 'AWD', 4.69, 1.895, 1.37, 2.78, 20, {
      eng: { rpmT: 3600, rpmP: 6800, redline: 7100 }, gears: [4.056, 2.301, 1.595, 1.248, 1.001, .796], final: 3.7, awd: 30, trackF: 1.6, trackR: 1.6, wF: 255, wR: 285, shiftTime: .07, aero: 45,
      motor: 'VR38DETT 3,8 L biturbo (turbos GT3)', paint: '#e8e8e6', fin: 'vernis',
      sh: { H: 1.37, fw0: .37, fw1: .52, fr1: .70, fr2: .9, zn: .66, zh: .98, zd: 1.03, belt: [.82, .92], tumble: .74, capF: .3, capR: .2, flare: .045,
        hl: { t: 'r35', y: .62, z: .585, w: .38, h: .13 }, tl: { t: 'quad', y: .64, z: .86, w: .34, h: .14 }, grille: { t: 'vgt', w: .7, h: .2, z: .42, low: { t: 'slot', w: 1.25, h: .15, z: .26 } }, spoiler: 'gt', rim: 'multi', rimC: 'noir', sideVent: true, hoodVent: true, roofC: 'carbon', mirrorC: 'carbon', skirt: 'carbon', exhaust: { n: 4, r: .05, y: .5, t: 'titane' }, cal: '#d01020' } }],
    // —— japonaises de drift ——
    ['Kaizen', 'Hachi GT', 1985, 'hatch', 'i4', 130, 149, 950, 'RWD', 4.2, 1.625, 1.335, 2.4, 15, { paint: '#f2f2ee', fin: 'vernis', two: true, sh: { fr1: .74, fr2: .95, hl: { t: 'pop' }, tl: { t: 'bar', y: .5, w: .45, h: .1 }, grille: { t: 'slot', w: 1.0, h: .08, z: .55, low: { t: 'slot', w: .9, h: .08, z: .32 } }, rim: 'jante', rimC: 'argent', lowerBlack: true, exhaust: { n: 1 } } }],
    ['Tamura', 'Sylph S-200', 2000, 'coupe', 'i4t', 250, 275, 1240, 'RWD', 4.45, 1.695, 1.285, 2.525, 17, { paint: '#e9cf3c', fin: 'vernis', sh: { hl: { t: 'slim', y: .6, w: .38, h: .11 }, tl: { t: 'slim', y: .64, w: .34 }, spoiler: 'wing', rim: 'cinq' } }],
    ['Tamura', 'Sylph S-180', 1994, 'hatch', 'i4t', 205, 274, 1220, 'RWD', 4.52, 1.69, 1.29, 2.475, 16, { paint: '#a31b22', fin: 'vernis', sh: { H: 1.29, zn: .62, zh: .92, zd: .98, fr1: .76, fr2: .95, hl: { t: 'pop' }, tl: { t: 'bar', y: .5, w: .5, h: .09 }, grille: { t: 'none', low: { t: 'slot', w: 1.0, h: .1, z: .3 } }, spoiler: 'lip', rim: 'six' } }],
    ['Raiden', 'Rotor 7 FD', 1997, 'coupe', 'rot', 280, 314, 1280, 'RWD', 4.29, 1.76, 1.23, 2.425, 17, { paint: '#c41f24', fin: 'vernis', sh: { H: 1.23, zn: .56, zh: .88, zd: .94, belt: [.74, .84], capF: .32, capR: .26, taperF: .16, flare: .05, hl: { t: 'pop' }, tl: { t: 'round', y: .62, w: .2, h: .14 }, grille: { t: 'none', low: { t: 'trap', w: .9, h: .14, z: .32 } }, spoiler: 'wing', rim: 'cinq' } }],
    ['Ronin', 'Hunter 2.5T', 1998, 'berline', 'i6t', 280, 380, 1490, 'RWD', 4.7, 1.755, 1.38, 2.73, 17, { paint: '#1a1b1e', fin: 'metal', sh: { H: 1.38, tl: { t: 'bar', y: .5, w: .62, h: .11 }, hl: { t: 'rect', y: .62, w: .4, h: .12 }, spoiler: 'lip', rim: 'multi' } }],
    ['Ronin', 'Supreme 3.0', 1997, 'coupe', 'i6t', 330, 441, 1510, 'RWD', 4.52, 1.81, 1.275, 2.55, 17, { paint: '#e5e4df', fin: 'vernis', sh: { H: 1.28, capF: .32, capR: .26, taperF: .14, hl: { t: 'angry', y: .6, w: .38, h: .13 }, tl: { t: 'round', y: .62, w: .26, h: .16 }, spoiler: 'wing', rim: 'cinq' } }],
    ['Kaizen', 'Zeta 350', 2006, 'coupe', 'v6', 300, 360, 1480, 'RWD', 4.31, 1.82, 1.32, 2.65, 18, { paint: '#e3a12b', fin: 'metal', sh: { fr1: .73, fr2: .93, capF: .34, flare: .05, hl: { t: 'angry', y: .6, w: .36, h: .14 }, tl: { t: 'L', y: .62, w: .3, h: .14 }, rim: 'dix' } }],
    ['Kaizen', 'Kensei C35', 1999, 'berline', 'i6t', 280, 343, 1440, 'RWD', 4.74, 1.73, 1.4, 2.72, 17, { paint: '#5d6066', fin: 'metal', sh: { hl: { t: 'rect', y: .6, w: .44, h: .12 }, tl: { t: 'rect', y: .66, w: .3, h: .13 }, rim: 'jante' } }],
    ['Tamura', 'Zephir A31', 1990, 'berline', 'i6t', 205, 264, 1300, 'RWD', 4.69, 1.695, 1.375, 2.67, 16, { paint: '#2b4a2e', fin: 'metal', sh: { hl: { t: 'slim', y: .62, w: .38, h: .09 }, tl: { t: 'bar', y: .5, w: .6, h: .1 }, rim: 'maille', rimC: 'or' } }],
    ['Mizu', 'Arrow EVR', 2010, 'berline', 'i4t', 300, 422, 1520, 'AWD', 4.505, 1.81, 1.48, 2.65, 18, { awd: 45, paint: '#e6e6e4', fin: 'vernis', sh: { H: 1.48, hl: { t: 'angry', y: .6, w: .38, h: .13 }, tl: { t: 'rect', y: .66, w: .3 }, grille: { t: 'trap', w: .8, h: .22, z: .48, low: { t: 'none' } }, spoiler: 'wing', hoodVent: true, rim: 'dix', rimC: 'noir' } }],
    ['Hoshi', 'Impulse ST', 2008, 'berline', 'b4t', 300, 407, 1500, 'AWD', 4.58, 1.795, 1.47, 2.625, 18, { awd: 41, paint: '#1d3b8f', fin: 'metal', sh: { H: 1.47, hl: { t: 'angry', y: .6, w: .38, h: .13 }, hoodVent: true, spoiler: 'wing', rim: 'cinq', rimC: 'or' } }],
    ['Raiden', 'Roadster NA', 1995, 'coupe', 'i4', 160, 165, 1050, 'RWD', 3.95, 1.68, 1.23, 2.265, 15, { paint: '#2a5d3a', fin: 'vernis', sh: { H: 1.23, zn: .58, zh: .86, zd: .9, fw0: .42, fw1: .55, fr1: .66, fr2: .8, capF: .3, hl: { t: 'pop' }, tl: { t: 'rect', y: .64, w: .26, h: .1 }, grille: { t: 'none', low: { t: 'rect', w: .5, h: .12, z: .32 } }, rim: 'jante' } }],
    ['Tamura', 'S-Deux 2000', 2004, 'coupe', 'i4', 240, 208, 1250, 'RWD', 4.13, 1.75, 1.285, 2.4, 17, { eng: { rpmP: 8300, rpmT: 7500, redline: 9000 }, paint: '#d3d4d6', fin: 'metal', sh: { fw0: .42, fw1: .56, fr1: .66, fr2: .8, hl: { t: 'angry', y: .6, w: .36, h: .12 }, tl: { t: 'rect', y: .64, w: .3, h: .1 }, rim: 'cinq' } }],
    ['Kaizen', 'Type-R FF', 2019, 'hatch', 'i4t', 320, 400, 1400, 'FWD', 4.56, 1.877, 1.434, 2.7, 20, { paint: '#e7e7e5', fin: 'vernis', sh: { hl: { t: 'angry', y: .6, w: .4, h: .12 }, tl: { t: 'L', y: .66, w: .3, h: .14 }, spoiler: 'wing', hoodVent: true, exhaust: { n: 4, y: .05 }, rim: 'multi', rimC: 'noir', cal: '#d01020' } }],
    // —— européennes ——
    ['Hartmann', 'R3 CSL', 2003, 'coupe', 'i6', 343, 365, 1385, 'RWD', 4.49, 1.78, 1.365, 2.73, 19, { paint: '#2f3236', fin: 'metal', sh: { H: 1.37, zh: 1.0, fr1: .72, fr2: .86, rear: 'notch', hl: { t: 'round2', y: .62, w: .36, h: .13 }, tl: { t: 'L', y: .64, w: .32, h: .13 }, grille: { t: 'rect', w: .34, h: .14, z: .55, low: { t: 'trap', w: 1.0, h: .14, z: .3 } }, roofC: 'carbon', rim: 'dix', rimC: 'gris', exhaust: { n: 4, y: .5 } } }],
    ['Hartmann', 'R5 Touring V10', 2007, 'break', 'v10', 507, 520, 1830, 'RWD', 4.86, 1.846, 1.49, 2.89, 19, { paint: '#1c2b44', fin: 'metal', sh: { H: 1.49, hl: { t: 'round2', y: .62, w: .38, h: .13 }, tl: { t: 'L', y: .66, w: .32, h: .13 }, grille: { t: 'rect', w: .32, h: .14, z: .58 }, roofRails: true, rim: 'multi', exhaust: { n: 4, y: .5 } } }],
    ['Hartmann', 'R2 Compétition', 2018, 'coupe', 'i6t', 370, 500, 1550, 'RWD', 4.47, 1.854, 1.408, 2.693, 19, { paint: '#1678c2', fin: 'metal', sh: { H: 1.41, rear: 'notch', hl: { t: 'angry', y: .62, w: .38, h: .12 }, tl: { t: 'L', y: .66, w: .32 }, grille: { t: 'rect', w: .4, h: .16, z: .55 }, rim: 'six', rimC: 'noir', exhaust: { n: 4, y: .5 } } }],
    ['Aurel', 'GT-S 4.0', 2017, 'coupe', 'v8t', 522, 670, 1620, 'RWD', 4.55, 1.94, 1.29, 2.63, 20, { paint: '#9aa3a8', fin: 'mat', sh: { H: 1.29, fw0: .44, fw1: .58, fr1: .74, fr2: .92, zn: .62, zh: .92, zd: .96, capF: .36, capR: .3, hl: { t: 'slim', y: .62, w: .4, h: .1 }, tl: { t: 'slim', y: .64, w: .3 }, grille: { t: 'trap', w: .55, h: .24, z: .44 }, rim: 'cinq', rimC: 'noir', exhaust: { n: 2, y: .3 } } }],
    ['Aurel', 'E-6 Berline', 2019, 'berline', 'v8t', 612, 850, 1880, 'RWD', 4.99, 1.907, 1.46, 2.94, 20, { paint: '#111214', fin: 'vernis', sh: { H: 1.46, hl: { t: 'slim', y: .62, w: .42, h: .1 }, tl: { t: 'L', y: .66, w: .34, h: .12 }, grille: { t: 'rect', w: .72, h: .22, z: .52 }, rim: 'multi', exhaust: { n: 4, y: .5 } } }],
    ['Falco', 'Spyder 4.0', 2019, 'super', 'b6', 500, 460, 1420, 'RWD', 4.56, 1.85, 1.27, 2.45, 20, { wd: .39, paint: '#3b6e55', fin: 'vernis', sh: { H: 1.27, zn: .58, zh: .9, zd: .98, fw0: .32, fw1: .48, fr1: .62, fr2: .9, capF: .34, capR: .3, belt: [.72, .86], hl: { t: 'round2', y: .64, w: .3, h: .16 }, tl: { t: 'bar', y: .5, w: .62, h: .08 }, grille: { t: 'none', low: { t: 'slot', w: 1.2, h: .14, z: .28 } }, spoiler: 'gt', rim: 'maille', rimC: 'noir', exhaust: { n: 2, y: .05 } } }],
    ['Veloce', 'Furia V12', 2016, 'super', 'v12', 780, 718, 1580, 'RWD', 4.7, 1.97, 1.21, 2.65, 20, { wd: .47, paint: '#c8131a', fin: 'vernis', sh: { H: 1.21, zn: .52, zh: .86, zd: .92, fw0: .43, fw1: .58, fr1: .72, fr2: .9, capF: .36, hl: { t: 'slim', y: .62, w: .38, h: .1 }, tl: { t: 'round', y: .62, w: .2, h: .14 }, grille: { t: 'none', low: { t: 'rect', w: 1.0, h: .15, z: .3 } }, rim: 'cinq', rimC: 'noir', exhaust: { n: 4, y: .2 }, cal: '#f2c200' } }],
    ['Veloce', 'Toro V10', 2015, 'super', 'v10', 640, 600, 1420, 'AWD', 4.52, 1.933, 1.165, 2.62, 20, { wd: .42, awd: 25, paint: '#83b82c', fin: 'nacre', sh: { H: 1.17, hl: { t: 'angry', y: .62, w: .4, h: .09 }, tl: { t: 'slim', y: .64, w: .32 }, grille: { t: 'none', low: { t: 'trap', w: 1.3, h: .14, z: .27 } }, spoiler: 'wing', rim: 'turbine', rimC: 'noir', exhaust: { n: 2, y: .3 } } }],
    ['Stellar', 'S6 Avant', 2021, 'break', 'v8t', 600, 800, 2075, 'AWD', 4.995, 1.95, 1.46, 2.93, 22, { awd: 40, paint: '#7d848b', fin: 'mat', sh: { H: 1.46, flare: .05, hl: { t: 'slim', y: .62, w: .42, h: .1 }, tl: { t: 'bar', y: .5, w: .64, h: .08 }, grille: { t: 'vgt', w: .9, h: .28, z: .46 }, roofRails: true, rim: 'dix', rimC: 'noir', exhaust: { n: 2, r: .07, y: .45 } } }],
    ['Borealis', '240 Turbo', 1985, 'berline', 'i4t', 160, 240, 1300, 'RWD', 4.79, 1.71, 1.41, 2.64, 15, { paint: '#b8222a', fin: 'vernis', sh: { H: 1.41, capF: .12, capR: .1, taperF: .02, taperR: .02, tumble: .86, hoodK: .95, hl: { t: 'rect', y: .66, w: .36, h: .14 }, tl: { t: 'rect', y: .7, w: .26, h: .2 }, grille: { t: 'rect', w: .7, h: .16, z: .58, low: { t: 'none' } }, rim: 'jante', lowerBlack: true } }],
    ['Vantor', 'Siroc RS Turbo', 1987, 'hatch', 'i4t', 204, 276, 1250, 'RWD', 4.46, 1.73, 1.37, 2.61, 16, { paint: '#f1f1ef', fin: 'vernis', sh: { H: 1.37, fr1: .76, fr2: .95, hl: { t: 'rect', y: .64, w: .34, h: .12 }, tl: { t: 'rect', y: .66, w: .3, h: .14 }, spoiler: 'gt', rim: 'turbine', lowerBlack: true } }],
    ['Aurel', 'Série 19 Evo', 1990, 'berline', 'i4', 235, 245, 1340, 'RWD', 4.49, 1.71, 1.36, 2.66, 17, { paint: '#2a2c31', fin: 'metal', sh: { H: 1.36, capF: .14, capR: .12, hl: { t: 'rect', y: .64, w: .34, h: .12 }, grille: { t: 'rect', w: .36, h: .16, z: .56 }, spoiler: 'wing', rim: 'multi' } }],
    ['Hartmann', 'E3 Sport', 1988, 'coupe', 'i4', 215, 240, 1200, 'RWD', 4.35, 1.68, 1.37, 2.56, 16, { paint: '#e7e8e9', fin: 'vernis', sh: { H: 1.37, rear: 'notch', capF: .12, capR: .1, taperF: .03, tumble: .84, hoodK: .95, hl: { t: 'round2', y: .62, w: .38, h: .12 }, tl: { t: 'rect', y: .66, w: .32, h: .12 }, grille: { t: 'rect', w: .3, h: .14, z: .57 }, spoiler: 'lip', rim: 'maille', rimC: 'argent' } }],
    ['Albion', 'Elsa Sport', 2011, 'super', 'i4', 220, 212, 900, 'RWD', 3.8, 1.72, 1.12, 2.3, 17, { wd: .38, paint: '#f0c419', fin: 'vernis', sh: { H: 1.13, zn: .52, zh: .82, zd: .9, capF: .32, hl: { t: 'rect', y: .62, w: .3, h: .12 }, tl: { t: 'round', y: .6, w: .2, h: .12 }, grille: { t: 'none', low: { t: 'rect', w: .9, h: .14, z: .3 } }, rim: 'six', rimC: 'noir' } }],
    ['Albion', 'Cup 430', 2018, 'super', 'v6', 436, 440, 1110, 'RWD', 4.08, 1.8, 1.13, 2.37, 18, { wd: .38, eng: { boost: .6 }, paint: '#27303a', fin: 'metal', aero: 60, sh: { H: 1.13, zn: .5, zh: .8, zd: .9, capF: .32, hl: { t: 'rect', y: .62, w: .3, h: .12 }, tl: { t: 'round', y: .6, w: .2, h: .12 }, grille: { t: 'none', low: { t: 'rect', w: 1.1, h: .14, z: .3 } }, spoiler: 'gt', rim: 'cinq', rimC: 'noir' } }],
    ['Lumière', 'Rallye T16', 1985, 'hatch', 'i4t', 200, 255, 1145, 'AWD', 3.82, 1.7, 1.35, 2.54, 16, { awd: 33, wd: .45, paint: '#e8e9ea', fin: 'vernis', sh: { H: 1.35, fr1: .82, fr2: .97, hl: { t: 'rect', y: .64, w: .36, h: .1 }, tl: { t: 'rect', y: .66, w: .3, h: .12 }, rim: 'jante', rimC: 'blanc', lowerBlack: true, flare: .05 } }],
    // —— américaines ——
    ['Stallion', 'GT 5.0', 2018, 'muscle', 'v8', 460, 570, 1730, 'RWD', 4.79, 1.916, 1.38, 2.72, 19, { paint: '#2050a8', fin: 'metal', sh: { H: 1.38, hl: { t: 'angry', y: .6, w: .4, h: .12 }, tl: { t: 'slim', y: .64, w: .32, h: .14 }, grille: { t: 'trap', w: .8, h: .28, z: .52 }, spoiler: 'lip', rim: 'cinq', rimC: 'noir', exhaust: { n: 4, y: .5 } } }],
    ['Stallion', 'Fastback 68', 1968, 'muscle', 'v8', 335, 597, 1500, 'RWD', 4.61, 1.8, 1.3, 2.74, 15, { gears: [2.78, 1.93, 1.36, 1.0], tire: 'route', paint: '#335c3a', fin: 'vernis', sh: { H: 1.3, zn: .76, zh: .96, zd: .98, capF: .1, capR: .08, taperF: .02, taperR: .02, tumble: .8, hoodK: .95, hl: { t: 'round2', y: .7, w: .2, h: .14 }, tl: { t: 'rect', y: .6, w: .38, h: .1 }, grille: { t: 'rect', w: 1.1, h: .2, z: .6, low: { t: 'none' } }, rim: 'jante', rimC: 'chrome', exhaust: { n: 2, y: .45 } } }],
    ['Serpent', 'Venom V10', 2017, 'super', 'v10', 645, 813, 1520, 'RWD', 4.47, 1.91, 1.24, 2.51, 19, { eng: { rpmP: 6200, rpmT: 5000, redline: 6600 }, paint: '#c51220', fin: 'vernis', aero: 70, sh: { H: 1.24, fw0: .48, fw1: .62, fr1: .76, fr2: .92, zn: .62, zh: .92, zd: .96, hl: { t: 'angry', y: .62, w: .38, h: .12 }, tl: { t: 'slim', y: .64, w: .3 }, hoodVent: true, spoiler: 'gt', rim: 'cinq', rimC: 'noir', exhaust: { n: 2, y: .05 } } }],
    ['Ridgeback', 'Hellion 6.2', 2021, 'berline', 'v8c', 717, 881, 2000, 'RWD', 5.1, 1.92, 1.48, 3.05, 20, { paint: '#5b2a80', fin: 'metal', sh: { H: 1.48, capF: .14, taperF: .04, hl: { t: 'slim', y: .64, w: .44, h: .1 }, tl: { t: 'bar', y: .5, w: .64, h: .1 }, grille: { t: 'rect', w: 1.2, h: .2, z: .58 }, hoodVent: true, spoiler: 'lip', rim: 'dix', rimC: 'noir', exhaust: { n: 2, r: .07, y: .45 } } }],
    ['Corsa', 'Rayon C8', 2021, 'super', 'v8', 495, 637, 1530, 'RWD', 4.63, 1.93, 1.24, 2.72, 20, { wd: .4, paint: '#e14d1a', fin: 'nacre', sh: { H: 1.24, hl: { t: 'angry', y: .62, w: .4, h: .1 }, tl: { t: 'slim', y: .64, w: .34 }, sideVent: true, spoiler: 'lip', rim: 'cinq', rimC: 'noir', exhaust: { n: 4, y: .12 } } }],
    ['Thunder', 'SS 6.2', 2019, 'muscle', 'v8', 455, 617, 1680, 'RWD', 4.78, 1.9, 1.35, 2.81, 20, { paint: '#ececea', fin: 'vernis', sh: { H: 1.35, zh: .98, belt: [.9, .95], fw0: .4, fw1: .57, hl: { t: 'slim', y: .62, w: .38, h: .09 }, tl: { t: 'slim', y: .64, w: .34, h: .1 }, grille: { t: 'rect', w: 1.0, h: .14, z: .54 }, hoodVent: true, spoiler: 'lip', rim: 'cinq', exhaust: { n: 4, y: .5 } } }],
    ['Grizzly', 'Ripper R', 2023, 'pickup', 'v8c', 700, 868, 2650, 'AWD', 5.9, 2.2, 1.99, 3.69, 17, { awd: 35, tire: 'route', paint: '#3a3d40', fin: 'metal', sh: { H: 1.99, R: .43, flare: .06, hl: { t: 'rect', y: .66, w: .3, h: .14 }, tl: { t: 'rect', y: .86, w: .12, h: .3 }, grille: { t: 'rect', w: 1.4, h: .3, z: 1.0, low: { t: 'trap', w: 1.4, h: .14, z: .5 } }, lowerBlack: true, rim: 'six', rimC: 'noir', noFrontPlate: true, exhaust: { n: 2, y: .45 } } }],
    ['Atlas', 'Track 6.2', 2019, 'suv', 'v8c', 710, 875, 2430, 'AWD', 4.85, 1.95, 1.75, 2.92, 20, { awd: 40, paint: '#12151a', fin: 'metal', sh: { H: 1.75, hl: { t: 'slim', y: .64, w: .38, h: .1 }, tl: { t: 'slim', y: .68, w: .3, h: .1 }, grille: { t: 'rect', w: 1.0, h: .2, z: .84 }, roofRails: true, lowerBlack: true, rim: 'cinq', rimC: 'gris', cal: '#f2c200', exhaust: { n: 4, y: .5 } } }],
    ['Nomad', 'Cargo 3.5T', 2020, 'van', 'v6t', 300, 470, 2050, 'RWD', 5.3, 2.0, 1.98, 3.4, 17, { tire: 'route', paint: '#f3f3f1', fin: 'vernis', sh: { H: 1.98, hl: { t: 'rect', y: .66, w: .36, h: .16 }, tl: { t: 'rect', y: .88, w: .14, h: .34 }, grille: { t: 'rect', w: 1.1, h: .22, z: .8 }, lowerBlack: true, rim: 'pleine', rimC: 'argent' } }],
    ['Borealis', '850 R Break', 1996, 'break', 'i4t', 250, 350, 1500, 'FWD', 4.71, 1.76, 1.43, 2.66, 17, { paint: '#e8c11c', fin: 'vernis', sh: { H: 1.43, capF: .12, capR: .08, taperF: .03, tumble: .86, hl: { t: 'rect', y: .64, w: .4, h: .13 }, tl: { t: 'rect', y: .88, w: .12, h: .36 }, grille: { t: 'rect', w: .6, h: .14, z: .6 }, rim: 'cinq', lowerBlack: true } }],
    // —— japonaises modernes ——
    ['Kaizen', 'Hachi Neo', 2022, 'coupe', 'b4', 235, 250, 1270, 'RWD', 4.27, 1.775, 1.31, 2.575, 18, { paint: '#a5283a', fin: 'metal', sh: { H: 1.31, hl: { t: 'angry', y: .62, w: .38, h: .11 }, tl: { t: 'bar', y: .5, w: .62, h: .1 }, grille: { t: 'trap', w: .8, h: .2, z: .42, low: { t: 'none' } }, spoiler: 'duck', rim: 'dix', rimC: 'noir' } }],
    ['Ronin', 'Supreme 90', 2020, 'coupe', 'i6t', 387, 500, 1540, 'RWD', 4.38, 1.855, 1.29, 2.47, 19, { paint: '#d2152a', fin: 'vernis', sh: { H: 1.29, capF: .34, flare: .05, hl: { t: 'angry', y: .62, w: .4, h: .11 }, tl: { t: 'slim', y: .64, w: .32 }, grille: { t: 'trap', w: 1.0, h: .22, z: .38, low: { t: 'none' } }, spoiler: 'duck', rim: 'dix', rimC: 'noir', exhaust: { n: 2, y: .3 } } }],
    ['Kaizen', 'Zeta Z 400', 2023, 'coupe', 'v6t', 400, 475, 1590, 'RWD', 4.38, 1.85, 1.31, 2.55, 19, { paint: '#f0d23a', fin: 'nacre', sh: { fr1: .73, fr2: .93, capF: .3, hl: { t: 'angry', y: .6, w: .36, h: .13 }, tl: { t: 'bar', y: .5, w: .62, h: .08 }, grille: { t: 'rect', w: .9, h: .22, z: .42, low: { t: 'none' } }, rim: 'six', rimC: 'noir', exhaust: { n: 2, y: .4 } } }],
    ['Raiden', 'Rotor 8', 2008, 'coupe', 'rot0', 231, 211, 1310, 'RWD', 4.47, 1.77, 1.34, 2.7, 18, { paint: '#1e2f6a', fin: 'metal', sh: { rear: 'notch', hl: { t: 'angry', y: .6, w: .36, h: .12 }, tl: { t: 'round', y: .64, w: .24, h: .14 }, rim: 'cinq', exhaust: { n: 2, y: .4 } } }],
    ['Tamura', 'NX-1', 1997, 'super', 'v6', 290, 304, 1370, 'RWD', 4.43, 1.81, 1.17, 2.53, 17, { wd: .42, eng: { rpmP: 7300, redline: 8000 }, paint: '#cc1c1f', fin: 'vernis', sh: { H: 1.17, hl: { t: 'pop' }, tl: { t: 'bar', y: .5, w: .64, h: .1 }, spoiler: 'lip', rim: 'cinq' } }],
    ['Kogane', 'LX-10', 2011, 'super', 'v10', 560, 480, 1480, 'RWD', 4.5, 1.895, 1.22, 2.605, 20, { wd: .48, paint: '#eceae2', fin: 'nacre', sh: { H: 1.22, fw0: .42, fw1: .58, fr1: .72, fr2: .9, zn: .56, zh: .9, zd: .96, hl: { t: 'slim', y: .62, w: .38, h: .1 }, tl: { t: 'slim', y: .64, w: .3 }, spoiler: 'wing', rim: 'multi', rimC: 'gris', exhaust: { n: 3, y: .05 } } }],
    ['Seoul', 'N Coupé', 2021, 'hatch', 'i4t', 280, 392, 1430, 'FWD', 4.24, 1.8, 1.39, 2.65, 19, { paint: '#5f8fb7', fin: 'vernis', sh: { fr1: .78, fr2: .95, hl: { t: 'angry', y: .62, w: .38, h: .11 }, tl: { t: 'slim', y: .64, w: .3 }, spoiler: 'wing', rim: 'cinq', rimC: 'gris', cal: '#d01020' } }],
    ['Mizu', 'Éclat GSX', 1995, 'coupe', 'i4t', 210, 290, 1400, 'AWD', 4.39, 1.74, 1.31, 2.51, 17, { awd: 40, paint: '#6b2b7e', fin: 'metal', sh: { H: 1.31, fr1: .74, fr2: .93, capF: .3, hl: { t: 'slim', y: .6, w: .4, h: .08 }, tl: { t: 'bar', y: .5, w: .6, h: .1 }, spoiler: 'wing', rim: 'cinq' } }],
    ['Tamura', 'Sylph S-130', 1980, 'coupe', 'i6', 170, 220, 1200, 'RWD', 4.42, 1.69, 1.3, 2.52, 15, { gears: [3.32, 2.08, 1.31, 1.0, .86], tire: 'route', paint: '#8a6b3a', fin: 'metal', sh: { H: 1.3, zn: .66, zh: .92, zd: .96, fw0: .44, fw1: .57, fr1: .72, fr2: .9, capF: .14, capR: .12, taperF: .03, tumble: .8, hoodK: .95, hl: { t: 'round2', y: .62, w: .4, h: .12 }, tl: { t: 'rect', y: .66, w: .32, h: .12 }, grille: { t: 'slot', w: .8, h: .12, z: .58, low: { t: 'none' } }, rim: 'maille', rimC: 'or' } }]
  ];

  // couleurs proposées
  const COLORS = ['#f2f2ee', '#c9ccd2', '#7d848b', '#2f3236', '#111214', '#1f4fb0', '#1678c2', '#5f8fb7', '#1d3b8f', '#c41f24', '#d2152a', '#8a1018', '#e14d1a', '#e3a12b', '#f0d23a', '#83b82c', '#2b4a2e', '#3b6e55', '#5b2a80', '#c85a9a', '#8a6b3a', '#c8a043'];

  const cars = LIST.map((r, i) => {
    const [brand, name, year, type, engK, hp, nm, kg, drive, L, W, H, wb, rim, o] = r;
    const E = Object.assign({}, ENG[engK], o.eng || {});
    const T = BODY.TYPES[type];
    const sideMM = Math.round(Math.min(345, 195 + hp * .17) / 5) * 5;
    const R = (o.sh && o.sh.R) || (rim * .0254 / 2 + (type === 'pickup' ? .17 : type === 'suv' ? .13 : rim >= 19 ? .1 : rim >= 17 ? .11 : .12));
    const wd = o.wd || (drive === 'FWD' ? .61 : type === 'super' ? .44 : type === 'pickup' ? .57 : .54);
    const gears = o.gears || (year < 1990 ? L5 : L6).slice();
    const cdA = type === 'pickup' || type === 'van' ? 1.25 : type === 'suv' ? 1.0 : type === 'super' ? .66 : .72;
    // rapport de pont : vitesse maxi atteinte au rupteur en dernière vitesse
    const vtop = Math.min(340 / 3.6, Math.cbrt(2 * hp * 745.7 * .86 / (1.2 * cdA)));
    const final = o.final || +(E.redline * Math.PI / 30 * R / (gears[gears.length - 1] * vtop * 1.04)).toFixed(2);
    const mF = kg * wd / 2, mR = kg * (1 - wd) / 2, w2 = (2 * Math.PI * (type === 'super' ? 1.9 : type === 'suv' || type === 'pickup' || type === 'van' ? 1.35 : 1.6)) ** 2;
    const spec = {
      mass: kg, hp, nm, rpmP: E.rpmP, rpmT: E.rpmT, redline: E.redline, idle: E.idle, gears, final, drive, wd, wb, R, L, width: W, H,
      cgh: H * (type === 'super' ? .36 : type === 'suv' || type === 'pickup' || type === 'van' ? .42 : .37), boost: E.boost, lag: E.lag || .4,
      lockDeg: type === 'pickup' || type === 'van' ? 34 : 37, diff: drive === 'FWD' ? 'open' : year < 1985 ? 'open' : 'lsd', lock: 40,
      springF: Math.round(mF * w2 / 1000), springR: Math.round(mR * w2 / 1000),
      tire: o.tire || (hp > 450 ? 'semi' : 'sport'), wF: o.wF || Math.max(185, sideMM - (drive === 'RWD' ? 20 : 0)), wR: o.wR || sideMM,
      awd: o.awd, trackF: o.trackF || W - .25, trackR: o.trackR || W - .23, cdA, aero: o.aero || 0, cyl: E.cyl, snd: E.snd, motor: o.motor || E.n
    };
    // forme : les hauteurs du type sont mises à l'échelle de la voiture
    const k = H / T.H, sh = { type, L, W, H, wb, R, ovF: (L - wb) * (type === 'super' ? .5 : drive === 'FWD' ? .55 : .47), rimIn: rim };
    for (const key of ['zn', 'zh', 'zd']) sh[key] = T[key] * k;
    sh.belt = [T.belt[0] * k, T.belt[1] * k];
    if (T.gc) sh.gc = T.gc;
    Object.assign(sh, o.sh || {});
    if (o.sh && o.sh.zn && !o.sh.belt) sh.belt = [T.belt[0] * k, T.belt[1] * k];
    // positions des optiques par défaut (hauteurs absolues)
    sh.hl = Object.assign({ t: 'rect', y: .62, w: .36, h: .12 }, sh.hl || {}); if (sh.hl.z === undefined) sh.hl.z = sh.zn - .09;
    sh.tl = Object.assign({ t: 'rect', y: .66, w: .3, h: .12 }, sh.tl || {}); if (sh.tl.z === undefined) sh.tl.z = Math.max(sh.gc || .13, (sh.zd || .95) - .14);
    const zgF = (sh.gc || .13) + .05;
    sh.grille = Object.assign({ t: 'rect', w: .62, h: .14 }, sh.grille || {}); if (sh.grille.z === undefined) sh.grille.z = sh.zn - .17;
    if (sh.grille.low === undefined) sh.grille.low = { t: 'trap', w: Math.min(1.1, W * .55), h: .13 };
    if (sh.grille.low && sh.grille.low.z === undefined) sh.grille.low.z = zgF + .14;
    if (!sh.plateR) sh.plateR = Math.min(sh.tl.z - .16, zgF + .3);
    return {
      id: i, brand, name, year, type, hp, nm, kg, drive, spec, sh,
      paint: o.paint || COLORS[i % COLORS.length], fin: o.fin || 'vernis', two: !!o.two,
      price: Math.round((hp * 90 + (2024 - year < 15 ? 20000 : 8000)) / 1000) * 1000
    };
  });
  return { list: cars, ENG, COLORS, byId: id => cars[id] };
})();
if (typeof module !== 'undefined') module.exports = CARS;
