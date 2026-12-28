/* Version 33: Neue Porträtgrafik.
 * Weich gemalte, fast natürliche Gesichter im Stil des Spiels: Licht von links oben, Schatten unter
 * Kinn und Haaransatz, Augen mit Lid, Iris und Glanzpunkt, Brauen aus einzelnen Härchen, Lippen mit
 * Ober- und Unterlippe, Haare mit Strähnen und Glanz. Dazu Hintergründe nach Stand und Epoche.
 * Die Geometrie (Augen bei y≈96, Kinn bei y≈174, Schultern ab y≈177) bleibt wie bisher, damit Kronen,
 * Perücken und Kleidung nach Epoche (js/48-optik.js, js/77-…, js/78-…) weiter passen.
 * In den Einstellungen lässt sich die klassische Darstellung wieder einschalten. */

const paintPortraitClassic33 = paintPortraitV11;
const PORTRAIT_STYLE_KEY33 = 'lebensmanager-portraetstil';
function portraitClassic33() {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(PORTRAIT_STYLE_KEY33) === 'klassisch';
  } catch {
    return false;
  }
}
function setPortraitStyle33(v) {
  try {
    if (v === 'klassisch') localStorage.setItem(PORTRAIT_STYLE_KEY33, 'klassisch');
    else localStorage.removeItem(PORTRAIT_STYLE_KEY33);
  } catch {}
  if (typeof portraitCacheV11 !== 'undefined') portraitCacheV11.clear();
}
// Der Bildspeicher wird beim Umschalten geleert, daher braucht der Bild-Schlüssel keinen Stil-Vermerk.

// Dunkler und zugleich satter (Potenzkurve je Farbkanal); shadeV11 lässt helle Farben vergrauen
function deepen33(hex, k) {
  const n = parseInt(hex.slice(1, 7), 16);
  return (
    '#' +
    [(n >> 16) & 255, (n >> 8) & 255, n & 255]
      .map((x) =>
        Math.round(255 * Math.pow(x / 255, k))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
// Helligkeit 0–255
function lum33(hex) {
  const n = parseInt(hex.slice(1, 7), 16);
  return 0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255);
}
function mix33(h1, h2, t) {
  const p = (h) => {
    const n = parseInt(h.slice(1, 7), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const a = p(h1),
    b = p(h2);
  return (
    '#' +
    a
      .map((x, i) =>
        Math.round(x + (b[i] - x) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
function alpha33(hex, a) {
  return (
    hex.slice(0, 7) +
    Math.round(Math.max(0, Math.min(1, a)) * 255)
      .toString(16)
      .padStart(2, '0')
  );
}
function hash33(str) {
  let h = 2166136261;
  for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

// Hintergrund: welche Szene passt zum Bild?
// Jahreszeit nach dem Kalender des Geräts (Version 34); für Tests überschreibbar
let seasonOverride34 = null;
function season34() {
  if (seasonOverride34) return seasonOverride34;
  const m = new Date().getMonth();
  return m < 2 || m === 11 ? 'winter' : m < 5 ? 'fruehling' : m < 8 ? 'sommer' : 'herbst';
}
function portraitScene33(a) {
  const est = typeof portraitEstateV32 !== 'undefined' ? portraitEstateV32 : null,
    dress = typeof portraitDressV27 !== 'undefined' ? portraitDressV27 : null;
  if (est === 'high' && dress) return 'saal';
  if (est === 'mid' && dress) return 'stube';
  if (est === 'low' && dress) return 'land';
  // Normaler Modus: vier ruhige Studiofarben, je nach Person
  return ['studio-tuerkis', 'studio-sand', 'studio-abend', 'studio-salbei'][
    hash33(a.skin + a.hair + a.eyes + a.clothes) % 4
  ];
}

// Trägt die Person eine Perücke? (gleiche Bedingungen wie portraitExtrasV27 in js/78-portraets-epoche.js)
function wigWorn33(a, age) {
  const woman =
    portraitSexV27 === 'w' || (!portraitSexV27 && /long|bob|wavy|braids|ponytail/.test(a.styles || ''));
  if (woman || age < 16 || a.wig === 'none') return false;
  return a.wig === 'on' || (!!portraitDressV27 && portraitEstateV32 === 'high' && wigYear32() != null);
}

paintPortraitV11 = function (a, age, rank = null, crownStyle = 0) {
  if (portraitClassic33()) return paintPortraitClassic33(a, age, rank, crownStyle);
  const canvas = document.createElement('canvas'),
    N = 288;
  canvas.width = N;
  canvas.height = N;
  const c = canvas.getContext('2d');
  if (!c) return null;
  c.scale(N / 220, N / 220);

  const baby = age < 6,
    child = age < 14,
    old = age >= 65,
    mature = age >= 42,
    woman =
      (typeof portraitSexV27 !== 'undefined' && portraitSexV27 === 'w') ||
      ((typeof portraitSexV27 === 'undefined' || !portraitSexV27) &&
        /long|bob|wavy|braids|ponytail|bun/.test(a.styles || '')),
    skin = a.skin,
    hair =
      age >= 85
        ? shadeV11(a.hair, 0.74)
        : old
          ? shadeV11(a.hair, 0.5)
          : age >= 50
            ? shadeV11(a.hair, 0.17)
            : a.hair,
    // Unter der Perücke ist vom eigenen Haar nichts zu sehen
    wigOn = wigWorn33(a, age),
    wigYear = wigOn ? (a.wig === 'on' ? wigDrawYear32() : wigYear32()) : null,
    style = age < 2 ? 'buzz' : wigOn ? 'bald' : a.styles;
  // Dunkle Haut (0 = ab mittlerem Braun, 1 = Espresso): Dunkle Linien allein sind dort kaum zu sehen.
  // Deshalb warme statt weißlicher Lichter, tiefere Schatten und helle Kanten an Nase, Lippen und Falten.
  const dusk = Math.max(0, Math.min(1, (98 - lum33(skin)) / 45)),
    sLight = mix33(shadeV11(skin, 0.22), mix33(skin, '#c07a50', 0.3), dusk),
    sHigh = mix33(shadeV11(skin, 0.42), mix33(skin, '#eab28a', 0.55), dusk),
    sDark = shadeV11(skin, -0.24),
    sDeep = shadeV11(skin, -0.42 - 0.3 * dusk),
    sGlow = mix33(skin, '#f0b48c', 0.5),
    blush = mix33(skin, '#d0645c', 0.35),
    hDark = shadeV11(hair, -0.5),
    hMid = shadeV11(hair, -0.18),
    hLum = lum33(hair),
    hSoft = shadeV11(hair, hLum < 95 ? 0.12 : 0.28),
    hSheen = shadeV11(hair, hLum < 95 ? 0.22 : 0.5),
    // Glatte Haare (Version 36.5): Helles Haar wird im Schatten warm und satt, nicht grau.
    // pale: 0 = dunkles Haar (Töne wie bisher), 1 = blond, grau, weiß
    pale = Math.max(0, Math.min(1, (hLum - 95) / 60)),
    hShade = mix33(hDark, deepen33(hair, 2.7), 0.55 * pale),
    hFall = mix33(hMid, deepen33(hair, 1.5), 0.6 * pale);

  const radial = (x, y, r0, stops, x2 = x, y2 = y, r1 = 0) => {
    const g = c.createRadialGradient(x2, y2, r1, x, y, r0);
    for (const [p, v] of stops) g.addColorStop(p, v);
    return g;
  };
  const linear = (x, y, x2, y2, stops) => {
    const g = c.createLinearGradient(x, y, x2, y2);
    for (const [p, v] of stops) g.addColorStop(p, v);
    return g;
  };
  const path = (fill, draw, stroke, width = 1) => {
    c.beginPath();
    draw(c);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.stroke();
    }
  };
  const ellipse = (x, y, rx, ry, fill, stroke, width = 1, angle = 0) =>
    path(
      fill,
      (q) => q.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), angle, 0, Math.PI * 2),
      stroke,
      width,
    );
  const line = (color, width, draw) => path(null, draw, color, width);
  const soft = (blur, color, fn) => {
    c.save();
    c.shadowBlur = blur;
    c.shadowColor = color;
    fn();
    c.restore();
  };
  let seed = hash33(JSON.stringify([a.skin, a.hair, a.styles, a.face, a.eyes])) || 217;
  const r = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // ---------- Hintergrund ----------
  const scene = portraitScene33(a),
    season = season34(),
    bySeason = (sommer, fruehling, herbst, winter) => ({ sommer, fruehling, herbst, winter })[season];
  if (scene === 'saal') {
    c.fillStyle = linear(0, 0, 220, 220, [
      [0, '#5a1420'],
      [0.55, '#3b0d17'],
      [1, '#1d070c'],
    ]);
    c.fillRect(0, 0, 220, 220);
    // Wandbespannung mit feinem Muster
    c.save();
    c.globalAlpha = 0.09;
    for (let y = 6; y < 220; y += 22)
      for (let x = (y / 22) % 2 ? 11 : 0; x < 220; x += 22) ellipse(x, y, 4, 6, '#f3c86a');
    c.restore();
    // Vorhang links mit Falten und goldener Kordel
    path(
      linear(0, 0, 58, 0, [
        [0, '#2c0a12'],
        [0.35, '#7d1c2c'],
        [0.6, '#5a1220'],
        [0.85, '#8d2535'],
        [1, '#3a0c15'],
      ]),
      (q) => {
        q.moveTo(0, 0);
        q.lineTo(64, 0);
        q.bezierCurveTo(46, 60, 58, 120, 30, 220);
        q.lineTo(0, 220);
        q.closePath();
      },
    );
    line('#d9ac4e', 2.4, (q) => {
      q.moveTo(8, 96);
      q.quadraticCurveTo(30, 110, 48, 100);
    });
    ellipse(48, 102, 3.4, 5, '#e8c065');
    // Goldleiste und Lichtschein hinter dem Kopf
    path('#b88a3a55', (q) => q.rect(0, 186, 220, 3));
    ellipse(
      124,
      92,
      92,
      92,
      radial(124, 92, 92, [
        [0, '#ffd9a033'],
        [1, '#ffd9a000'],
      ]),
    );
  } else if (scene === 'stube') {
    c.fillStyle = linear(0, 0, 0, 220, [
      [0, '#6a4a2e'],
      [1, '#2e1e12'],
    ]);
    c.fillRect(0, 0, 220, 220);
    // Holztäfelung
    for (let x = 0; x < 220; x += 44) {
      path('#00000022', (q) => q.rect(x, 0, 2, 220));
      path('#ffffff10', (q) => q.rect(x + 2, 0, 1.2, 220));
    }
    path('#00000030', (q) => q.rect(0, 150, 220, 3));
    // Fenster rechts oben mit warmem Licht
    path(
      linear(160, 10, 214, 80, [
        [0, '#f8e6b8'],
        [1, '#c9a96a'],
      ]),
      (q) => q.rect(162, 12, 50, 64),
    );
    if (season === 'winter') path('#f4f8fbcc', (q) => q.rect(162, 58, 50, 18));
    if (season === 'fruehling') path('#9fc48566', (q) => q.rect(162, 56, 50, 20));
    if (season === 'herbst') path('#c8742c55', (q) => q.rect(162, 56, 50, 20));
    path('#4a321e', (q) => {
      q.rect(186, 12, 3, 64);
      q.rect(162, 42, 50, 3);
    });
    ellipse(
      190,
      50,
      80,
      70,
      radial(190, 50, 85, [
        [0, '#ffe9b540'],
        [1, '#ffe9b500'],
      ]),
    );
  } else if (scene === 'land') {
    c.fillStyle = linear(0, 0, 0, 220, [
      [0, bySeason('#9ec3dc', '#a9d3ec', '#b4c0cc', '#b9c7d3')],
      [0.5, bySeason('#dfe6d8', '#e6efe0', '#efdcc4', '#e3e9ee')],
      [1, bySeason('#e8d8b0', '#e2e8c0', '#e8c89a', '#eef2f5')],
    ]);
    c.fillRect(0, 0, 220, 220);
    // Wolken
    c.save();
    c.globalAlpha = 0.55;
    for (const [x, y, w] of [
      [40, 30, 26],
      [62, 26, 20],
      [170, 40, 30],
      [194, 36, 18],
    ])
      ellipse(x, y, w, w * 0.38, '#ffffff');
    c.restore();
    // Hügel und Felder
    path(bySeason('#8fae7a', '#9fc485', '#c19a56', '#e9eff3'), (q) => {
      q.moveTo(0, 140);
      q.bezierCurveTo(50, 118, 90, 132, 130, 124);
      q.bezierCurveTo(170, 116, 200, 126, 220, 120);
      q.lineTo(220, 220);
      q.lineTo(0, 220);
      q.closePath();
    });
    path(bySeason('#6f9261', '#7fae69', '#a3713f', '#d5e0e8'), (q) => {
      q.moveTo(0, 164);
      q.bezierCurveTo(60, 148, 120, 166, 220, 150);
      q.lineTo(220, 220);
      q.lineTo(0, 220);
      q.closePath();
    });
    path(bySeason('#c9b06a', '#b9cf7a', '#b8743c', '#f2f5f7'), (q) => {
      q.moveTo(150, 160);
      q.lineTo(220, 152);
      q.lineTo(220, 176);
      q.lineTo(162, 180);
      q.closePath();
    });
  } else {
    const pal = {
      'studio-tuerkis': ['#e4efea', '#9fc2bd', '#3f6469'],
      'studio-sand': ['#f4e9d8', '#d4bc98', '#7a5d40'],
      'studio-abend': ['#e8e3f0', '#a9a3c8', '#45406b'],
      'studio-salbei': ['#eef1e2', '#b7c4a0', '#566447'],
    }[scene];
    c.fillStyle = radial(80, 52, 230, [
      [0, pal[0]],
      [0.55, pal[1]],
      [1, pal[2]],
    ]);
    c.fillRect(0, 0, 220, 220);
    // Weiche Lichtkreise (Bokeh)
    c.save();
    for (let i = 0; i < 7; i++) {
      const x = r() * 220,
        y = r() * 120,
        rad = 8 + r() * 18;
      ellipse(
        x,
        y,
        rad,
        rad,
        radial(x, y, rad, [
          [0, '#ffffff26'],
          [1, '#ffffff00'],
        ]),
      );
    }
    c.restore();
  }
  // Jahreszeit: Schnee, Blüten oder Laub (draußen und im Studio, nicht im Saal)
  if (scene !== 'saal') {
    let sd = 987654;
    const r2 = () => (sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296;
    const inWin = scene === 'stube',
      n = season === 'winter' ? 30 : season === 'sommer' ? 0 : 12;
    for (let i = 0; i < n; i++) {
      const x = inWin ? 163 + r2() * 48 : r2() * 220,
        y = inWin ? 13 + r2() * 62 : r2() * 150;
      if (season === 'winter') ellipse(x, y, 1 + r2() * 1.4, 1 + r2() * 1.4, '#ffffffd9');
      else if (season === 'fruehling') ellipse(x, y, 1.8, 1.2, r2() < 0.5 ? '#f7c6d4cc' : '#ffffffcc');
      else ellipse(x, y, 2.2, 1.2, r2() < 0.5 ? '#c8742cbb' : '#e0a33abb');
    }
  }
  // Lebensabend: warmes Abendlicht
  if (old)
    ellipse(
      200,
      60,
      170,
      170,
      radial(200, 60, 170, [
        [0, '#ffb45a30'],
        [1, '#ffb45a00'],
      ]),
    );
  // Vignette
  c.fillStyle = radial(110, 100, 170, [
    [0.55, '#00000000'],
    [1, '#00000059'],
  ]);
  c.fillRect(0, 0, 220, 220);

  // ---------- Geometrie ----------
  // Kinder (bis 13) haben eigene Proportionen: hohe Stirn, tiefer sitzende große Augen, kleine Nase, volle
  // Wangen, kurzes Kinn. Kopf und Körper werden als Ganzes verkleinert, damit Kleidung nach Epoche und
  // Kronen (feste Koordinaten) weiter passen. head/body: [Maßstab x, Maßstab y, Höhe des Halsansatzes].
  const K = !child
    ? null
    : age < 2
      ? {
          head: [0.95, 0.95, 192],
          body: [0.66, 0.72],
          top: 32,
          eyeY: 115,
          chin: 169,
          cheek: 7,
          eye: 1.26,
          nose: 0.62,
          noseY: 131,
          mouth: 0.64,
          mouthY: 146,
          brow: 0.4,
          shade: 0.4,
        }
      : baby
        ? {
            head: [0.95, 0.95, 189],
            body: [0.72, 0.8],
            top: 28,
            eyeY: 111,
            chin: 169,
            cheek: 5,
            eye: 1.22,
            nose: 0.68,
            noseY: 129,
            mouth: 0.74,
            mouthY: 145.5,
            brow: 0.55,
            shade: 0.5,
          }
        : {
            head: [0.94, 0.94, 184],
            body: [0.82, 0.88],
            top: 25,
            eyeY: 104,
            chin: 172,
            cheek: 2,
            eye: 1.12,
            nose: 0.8,
            noseY: 127,
            mouth: 0.86,
            mouthY: 147,
            brow: 0.75,
            shade: 0.68,
          };
  const inHead = () => {
      if (!K) return;
      c.save();
      c.translate(110, K.head[2]);
      c.scale(K.head[0], K.head[1]);
      c.translate(-110, -177);
    },
    inBody = () => {
      if (!K) return;
      c.save();
      c.translate(110, 220);
      c.scale(K.body[0], K.body[1]);
      c.translate(-110, -220);
    },
    leave = () => {
      if (K) c.restore();
    },
    soften = K ? K.shade : 1;
  const top = K ? K.top : 25,
    eyeY = K ? K.eyeY : 96,
    chin = K ? K.chin : 174,
    wide = { round: 57, square: 54, long: 46, heart: 54, oval: 51 }[a.face] || 51;
  const fx = K ? Math.min(58, wide + K.cheek) : wide,
    jaw = a.face === 'square' ? 42 : a.face === 'heart' ? 28 : a.face === 'round' ? 40 : 34;
  const longHair = ['long', 'bob', 'wavy', 'braids'].includes(style);

  // Schlagschatten der Figur
  inBody();
  ellipse(122, 214, 104, 26, '#0000002e');
  leave();

  // ---------- Haare hinten ----------
  inHead();
  const strands = (x0, y0, x1, y1, n, spread, colors, width = 0.8, bend = 10) => {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1),
        ox = (t - 0.5) * spread + (r() - 0.5) * 3;
      c.globalAlpha = 0.18 + r() * 0.3;
      line(colors[i % colors.length], width + r() * 0.6, (q) => {
        q.moveTo(x0 + ox * 0.4, y0 + r() * 4);
        q.quadraticCurveTo(
          x0 + ox + (r() - 0.5) * bend,
          (y0 + y1) / 2,
          x1 + ox + (r() - 0.5) * 4,
          y1 - r() * 6,
        );
      });
    }
    c.globalAlpha = 1;
  };
  // ---------- Locken und Wellen (Version 36.2) ----------
  // Eigener Zufall, damit das Gesicht davon unberührt bleibt
  let curlSeed = hash33(a.skin + a.hair + a.styles + a.face) || 1;
  const cr = () => {
    curlSeed = (Math.imul(curlSeed, 1664525) + 1013904223) >>> 0;
    return curlSeed / 4294967296;
  };
  // Weiche Linie durch eine Punktfolge
  const smooth = (q, pts, start = true) => {
    if (start) q.moveTo(pts[0][0], pts[0][1]);
    else q.lineTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)],
        p1 = pts[i],
        p2 = pts[i + 1],
        p3 = pts[Math.min(pts.length - 1, i + 2)];
      q.bezierCurveTo(
        p1[0] + (p2[0] - p0[0]) / 6,
        p1[1] + (p2[1] - p0[1]) / 6,
        p2[0] - (p3[0] - p1[0]) / 6,
        p2[1] - (p3[1] - p1[1]) / 6,
        p2[0],
        p2[1],
      );
    }
  };
  // Schattenton der Locken: bei hellem Haar weicher, sonst wirken sie wie Draht
  const curlDark = hLum < 95 ? hDark : mix33(hMid, hDark, hLum > 150 ? 0.38 : 0.55);
  // Eine Ringellocke: offene Spirale mit Schatten, Grundton und schmalem Glanz
  const ringlet = (x, y, size, rot, dir, light) => {
    const pts = [];
    for (let k = 0; k <= 9; k++) {
      const ang = rot + dir * k * 0.52,
        rad = size * (1 - k * 0.07);
      pts.push([x + Math.cos(ang) * rad, y + Math.sin(ang) * rad * 0.92]);
    }
    const w = size * 0.72;
    line(alpha33(curlDark, 0.8), w + 1.5, (q) => smooth(q, pts));
    const tone = light < 0.5 ? mix33(hMid, hair, light * 2) : mix33(hair, hSoft, (light - 0.5) * 1.3);
    line(tone, w, (q) => smooth(q, pts));
    line(alpha33(hSheen, 0.2 + light * 0.4), w * 0.26, (q) => smooth(q, pts.slice(2, 6)));
  };
  // Licht von links oben: 0 = Schattenseite, 1 = im Licht
  const hairLight = (x, y) => Math.max(0, Math.min(1, 1.02 - Math.hypot(x - 82, y - 22) / 105));
  // Seitliche Bahn langer Wellen: Außen- und Innenkante mit gleich vielen Punkten vom Scheitel zur Spitze
  const wavePanel = (side) => {
    const px = 102 - side * 1.2,
      X = (d) => 110 + side * d;
    return {
      outer: [
        [px, 15],
        [X(34), 19],
        [X(58), 42],
        [X(65), 70],
        [X(62), 94],
        [X(70), 118],
        [X(64), 143],
        [X(74), 168],
        [X(64), 203],
      ],
      inner: [
        [px, 34],
        [X(24), 42],
        [X(fx - 14), 58],
        [X(fx - 3), 78],
        [X(fx - 7), 99],
        [X(fx + 1), 122],
        [X(fx - 6), 147],
        [X(fx + 4), 171],
        [X(60), 202],
      ],
    };
  };
  if (style === 'wavy') {
    const wavyBack = (q) => {
      smooth(q, [
        [110, 13],
        [62, 24],
        [44, 62],
        [47, 92],
        [39, 118],
        [46, 144],
        [36, 170],
        [44, 199],
      ]);
      q.quadraticCurveTo(110, 208, 176, 199);
      smooth(
        q,
        [
          [176, 199],
          [184, 170],
          [174, 144],
          [181, 118],
          [173, 92],
          [176, 62],
          [158, 24],
          [110, 13],
        ],
        false,
      );
      q.closePath();
    };
    path(
      linear(40, 20, 180, 200, [
        [0, hMid],
        [0.5, hDark],
        [1, shadeV11(hair, -0.6)],
      ]),
      wavyBack,
    );
    c.save();
    c.beginPath();
    wavyBack(c);
    c.clip();
    for (let i = 0; i < 26; i++) {
      const x = 42 + (i / 25) * 136,
        ph = cr() * 2;
      c.globalAlpha = 0.25 + cr() * 0.25;
      line(i % 3 ? hMid : hair, 1.1, (q) => {
        q.moveTo(x, 90);
        for (let y = 96; y <= 200; y += 6) q.lineTo(x + Math.sin(y / 11 + ph) * 3.2, y);
      });
    }
    c.restore();
  } else if (style === 'afro') {
    // Runde Haarwolke hinter Kopf und Ohren
    path(
      radial(110, 78, 92, [
        [0, hDark],
        [0.75, hMid],
        [1, hDark],
      ]),
      (q) => {
        for (let i = 0; i <= 60; i++) {
          const an = (i / 60) * Math.PI * 2,
            k = 1 + Math.sin(i * 2.7) * 0.012;
          q[i ? 'lineTo' : 'moveTo'](110 + Math.cos(an) * 77 * k, 73 + Math.sin(an) * 62 * k);
        }
        q.closePath();
      },
    );
    for (let i = 0; i < 170; i++) {
      const an = (i / 170) * Math.PI * 2,
        d = 0.95 + cr() * 0.06,
        x = 110 + Math.cos(an) * 77 * d,
        y = 73 + Math.sin(an) * 62 * d;
      line(alpha33(hairLight(x, y) > 0.4 ? hMid : curlDark, 0.8), 1.7, (q) =>
        q.arc(x, y, 1.6 + cr() * 1.3, cr() * 6, cr() * 6 + 4),
      );
    }
  } else if (longHair) {
    const bottom = style === 'bob' ? 152 : 200;
    const backPath = (q) => {
      q.moveTo(48, 85);
      q.bezierCurveTo(32, 22, 85, 10, 110, 14);
      q.bezierCurveTo(166, 6, 184, 58, 172, 111);
      q.bezierCurveTo(174, 150, style === 'bob' ? 168 : 188, 176, style === 'bob' ? 163 : 182, bottom);
      q.quadraticCurveTo(110, bottom + 8, 40, bottom);
      q.bezierCurveTo(44, 150, 38, 120, 48, 85);
      q.closePath();
    };
    path(
      linear(40, 20, 180, 200, [
        [0, hShade],
        [0.35, hFall],
        [0.6, hair],
        [1, hShade],
      ]),
      backPath,
    );
    c.save();
    c.beginPath();
    backPath(c);
    c.clip();
    strands(60, 60, 54, bottom, 22, 34, [hShade, hSoft, hFall], 1.1, 14);
    strands(160, 60, 166, bottom, 22, 34, [hShade, hSoft, hFall], 1.1, 14);
    // Schatten innen am Hals
    ellipse(
      110,
      160,
      50,
      44,
      radial(110, 160, 52, [
        [0, alpha33(hShade, 0.8)],
        [1, alpha33(hShade, 0)],
      ]),
    );
    c.restore();
  }
  if (style === 'bun') {
    ellipse(
      133,
      26,
      28,
      25,
      radial(
        133,
        26,
        30,
        [
          [0, hSoft],
          [0.55, hair],
          [1, hShade],
        ],
        124,
        16,
        2,
      ),
    );
    c.save();
    c.globalAlpha = 0.35;
    for (let i = 0; i < 6; i++)
      line(i % 2 ? hShade : hSheen, 1, (q) => q.ellipse(133, 26, 22 - i * 3, 18 - i * 2.5, 0.3, 3.6, 5.8));
    c.restore();
  }
  if (style === 'ponytail') {
    // Hoch gebundener Zopf: steigt am Hinterkopf auf und fällt hinter der Schulter herab
    const tail = (q) => {
      q.moveTo(140, 28);
      q.bezierCurveTo(152, 6, 188, 16, 196, 58);
      q.bezierCurveTo(204, 98, 184, 122, 194, 152);
      q.bezierCurveTo(196, 168, 188, 182, 176, 192);
      q.bezierCurveTo(180, 170, 164, 152, 166, 122);
      q.bezierCurveTo(168, 88, 164, 52, 140, 28);
      q.closePath();
    };
    path(
      linear(150, 20, 200, 180, [
        [0, hFall],
        [0.3, hSoft],
        [0.6, hair],
        [1, hShade],
      ]),
      tail,
    );
    c.save();
    c.beginPath();
    tail(c);
    c.clip();
    for (let i = 0; i < 26; i++) {
      const u = i / 25,
        k = cr();
      line(
        alpha33(k < 0.45 ? hShade : k < 0.75 ? hSoft : hSheen, 0.2 + cr() * 0.28),
        0.8 + cr() * 0.7,
        (q) => {
          q.moveTo(141 + u * 6, 27 - u * 6);
          q.bezierCurveTo(158 + u * 32, 48 - u * 34, 164 + u * 36, 92, 168 + u * 22, 124);
          q.bezierCurveTo(166 + u * 22, 142, 172 + u * 24, 160, 176 + u * 6, 192);
        },
      );
    }
    c.restore();
  }

  leave();

  if (wigOn) wigBack33(c, a, wigYear);

  // ---------- Körper und Kleidung ----------
  inBody();
  const body = (q) => {
    q.moveTo(15, 220);
    q.bezierCurveTo(21, 190, 43, 182, 89, 177);
    q.lineTo(131, 177);
    q.bezierCurveTo(177, 181, 199, 191, 205, 220);
    q.closePath();
  };
  path(
    linear(20, 180, 200, 220, [
      [0, shadeV11(a.clothes, -0.38)],
      [0.35, shadeV11(a.clothes, 0.1)],
      [0.7, a.clothes],
      [1, shadeV11(a.clothes, -0.48)],
    ]),
    body,
  );
  c.save();
  c.beginPath();
  body(c);
  c.clip();
  // Weiche Falten an den Achseln und Licht auf den Schultern
  for (const side of [-1, 1])
    ellipse(
      110 + side * 66,
      214,
      16,
      9,
      radial(110 + side * 66, 214, 18, [
        [0, '#00000030'],
        [1, '#00000000'],
      ]),
    );
  ellipse(
    58,
    192,
    34,
    9,
    linear(30, 186, 80, 196, [
      [0, '#ffffff00'],
      [0.5, '#ffffff30'],
      [1, '#ffffff00'],
    ]),
    null,
    1,
    -0.25,
  );
  // Halsausschnitt und Kragen
  path(shadeV11(a.clothes, -0.45), (q) => {
    q.moveTo(86, 177);
    q.quadraticCurveTo(110, 206, 134, 177);
    q.closePath();
  });
  c.restore();

  // ---------- Hals ----------
  path(
    linear(84, 150, 136, 150, [
      [0, sDark],
      [0.4, skin],
      [1, sDeep],
    ]),
    (q) => {
      q.moveTo(88, 140);
      q.lineTo(132, 140);
      q.lineTo(134, 178);
      q.quadraticCurveTo(110, 198, 86, 178);
      q.closePath();
    },
  );
  // Schatten unter dem Kinn
  ellipse(
    110,
    156,
    30,
    16,
    radial(110, 152, 32, [
      [0, alpha33(sDeep, 0.75)],
      [1, alpha33(sDeep, 0)],
    ]),
  );
  if (!woman && !child)
    line(alpha33(sDeep, 0.35), 1.4, (q) => {
      q.moveTo(106, 166);
      q.quadraticCurveTo(110, 172, 114, 166);
    });

  leave();
  inHead();

  // ---------- Ohren ----------
  // Unter langem, glattem Haar sind sie verdeckt (sonst schauen sie zwischen den Strähnen hervor)
  for (const side of longHair && style !== 'wavy' ? [] : [-1, 1]) {
    const x = 110 + side * fx,
      earY = K ? eyeY + 9 : 110;
    ellipse(
      x + side * 1,
      earY,
      9.5,
      17,
      linear(
        x - 8,
        earY - 16,
        x + 8,
        earY + 16,
        side < 0
          ? [
              [0, sLight],
              [0.6, skin],
              [1, sDark],
            ]
          : [
              [0, skin],
              [0.6, sDark],
              [1, sDeep],
            ],
      ),
    );
    line(alpha33(sDeep, 0.6), 1.4, (q) => {
      q.moveTo(x + side * 4, earY - 12);
      q.quadraticCurveTo(x + side * 8, earY, x + side * 3, earY + 12);
    });
    ellipse(x + side * 1.5, earY + 2, 3, 6, alpha33(sDeep, 0.45));
  }

  // ---------- Gesicht ----------
  const facePath = (q) => {
    q.moveTo(110, top);
    if (K) {
      // Runde Wangen und kleines, weiches Kinn
      q.bezierCurveTo(76, top - 5, 110 - fx - 5, 60, 110 - fx, 94);
      q.bezierCurveTo(110 - fx - 1, eyeY + 22, 110 - jaw - 9, chin - 9, 110 - jaw * 0.45, chin - 2);
      q.quadraticCurveTo(110, chin + 4, 110 + jaw * 0.45, chin - 2);
      q.bezierCurveTo(110 + jaw + 9, chin - 9, 110 + fx + 1, eyeY + 22, 110 + fx, 94);
      q.bezierCurveTo(110 + fx + 5, 60, 144, top - 5, 110, top);
      q.closePath();
      return;
    }
    q.bezierCurveTo(78, top - 5, 110 - fx - 5, 58, 110 - fx, 89);
    q.bezierCurveTo(110 - fx - 1, 124, 110 - jaw - 7, 150, 110 - jaw, 158);
    q.quadraticCurveTo(110, chin + 12, 110 + jaw, 158);
    q.bezierCurveTo(110 + jaw + 7, 150, 110 + fx + 1, 124, 110 + fx, 89);
    q.bezierCurveTo(110 + fx + 4, 58, 142, top - 5, 110, top);
    q.closePath();
  };
  path(
    radial(
      116,
      112,
      120,
      [
        [0, sLight],
        [0.45, skin],
        [0.85, shadeV11(skin, -0.12)],
        [1, sDark],
      ],
      88,
      72,
      6,
    ),
    facePath,
  );
  c.save();
  c.beginPath();
  facePath(c);
  c.clip();
  // Schattenseite rechts
  c.fillStyle = linear(104, 0, 110 + fx + 4, 0, [
    [0, alpha33(sDeep, 0)],
    [0.55, alpha33(sDeep, 0.18 * soften)],
    [1, alpha33(sDeep, 0.5 * soften)],
  ]);
  c.fillRect(100, 0, 120, 220);
  // Schläfen und Kieferkante
  for (const side of [-1, 1])
    ellipse(110 + side * (fx - 4), 78, 12, 22, alpha33(sDeep, (side < 0 ? 0.1 : 0.2) * soften));
  ellipse(
    110,
    chin + 6,
    jaw + 10,
    14,
    radial(110, chin + 4, jaw + 12, [
      [0, alpha33(sDeep, 0.35 * soften)],
      [1, alpha33(sDeep, 0)],
    ]),
  );
  // Stirnlicht, Wangenknochen, Kinnlicht
  ellipse(
    100,
    58,
    40,
    26,
    radial(100, 58, 42, [
      [0, alpha33(sHigh, 0.5)],
      [1, alpha33(sHigh, 0)],
    ]),
  );
  ellipse(
    80,
    112,
    16,
    8,
    radial(80, 112, 17, [
      [0, alpha33(sHigh, 0.45)],
      [1, alpha33(sHigh, 0)],
    ]),
    null,
    1,
    -0.3,
  );
  ellipse(
    104,
    chin - 6,
    9,
    5,
    radial(104, chin - 6, 10, [
      [0, alpha33(sHigh, 0.35)],
      [1, alpha33(sHigh, 0)],
    ]),
  );
  // Wangenröte
  const cheekA = K ? (baby ? 0.5 : 0.38) : woman ? 0.32 : 0.2,
    cheekY = K ? eyeY + 23 : 124;
  for (const [x, aMul] of [
    [80, 1],
    [140, 0.8],
  ])
    ellipse(
      x,
      cheekY,
      22,
      15,
      radial(x, cheekY, 23, [
        [0, alpha33(blush, cheekA * aMul)],
        [1, alpha33(blush, 0)],
      ]),
    );
  // Augenhöhlen
  for (const side of [-1, 1])
    ellipse(
      110 + side * 24,
      eyeY - 3,
      19,
      12,
      radial(110 + side * 24, eyeY - 2, 20, [
        [0, alpha33(sDeep, (side < 0 ? 0.16 : 0.24) * soften)],
        [1, alpha33(sDeep, 0)],
      ]),
    );
  // Nasolabialfalten (Erwachsene) – sanft, im Alter deutlicher
  if (!child) {
    const fa = old ? 0.38 : mature ? 0.24 : 0.12;
    for (const side of [-1, 1])
      line(alpha33(sDeep, fa), 1.6, (q) => {
        q.moveTo(110 + side * 12, 128);
        q.quadraticCurveTo(110 + side * 22, 138, 110 + side * 20, 150);
      });
    if (dusk)
      for (const side of [-1, 1])
        line(alpha33(sGlow, Math.min(0.2, fa) * dusk * (side < 0 ? 0.8 : 0.5)), 1.4, (q) => {
          q.moveTo(110 + side * 14, 128.5);
          q.quadraticCurveTo(110 + side * 24, 138, 110 + side * 22, 150);
        });
  }
  if (mature)
    for (const offset of [0, 6])
      line(alpha33(sDeep, old ? 0.3 : 0.16), 0.9, (q) => {
        q.moveTo(86, 62 + offset);
        q.quadraticCurveTo(110, 57 + offset, 134, 62 + offset);
      });
  if (old)
    for (const side of [-1, 1]) {
      line(alpha33(sDeep, 0.35), 1, (q) => {
        q.moveTo(110 + side * 34, 140);
        q.quadraticCurveTo(110 + side * 36, 152, 110 + side * 28, 160);
      });
    }
  if (a.details === 'freckles') {
    for (let i = 0; i < 46; i++) {
      const x = 74 + r() * 72,
        y = (K ? eyeY + 10 : 104) + r() * (K ? 18 : 22) - Math.abs(x - 110) * 0.08;
      ellipse(x, y, 0.5 + r() * 0.8, 0.5 + r() * 0.6, alpha33(shadeV11(skin, -0.5), 0.35 + r() * 0.3));
    }
  }
  if (a.details === 'beauty') ellipse(141, K ? eyeY + 30 : 134, 1.7, 1.6, shadeV11(skin, -0.66));
  c.restore();

  // ---------- Augen ----------
  const browHair = a.browColor === 'auto' ? hair : a.browColor,
    brow = dusk && lum33(browHair) < 75 ? shadeV11(browHair, -0.55 * dusk) : browHair;
  const eyeSpacing = K ? 25 : 24,
    sc = K ? K.eye : 1,
    ew = (a.eyeShape === 'round' ? 11.5 : a.eyeShape === 'narrow' ? 13 : 12.5) * sc,
    eh = (a.eyeShape === 'round' ? 6.6 : a.eyeShape === 'narrow' ? 3.6 : 5.2) * sc * (K ? 1.14 : 1);
  for (const side of [-1, 1]) {
    const x = 110 + side * eyeSpacing,
      y = eyeY,
      tilt = a.eyeShape === 'narrow' ? 1.6 : 0.8;
    const outer = x + side * ew,
      inner = x - side * ew;
    const eyePath = (q) => {
      q.moveTo(inner, y + 0.5);
      q.bezierCurveTo(
        inner + side * ew * 0.4,
        y - eh * 1.45,
        outer - side * ew * 0.35,
        y - eh * 1.5,
        outer,
        y - tilt,
      );
      q.bezierCurveTo(
        outer - side * ew * 0.4,
        y + eh * 1.05,
        inner + side * ew * 0.35,
        y + eh * 1.1,
        inner,
        y + 0.5,
      );
      q.closePath();
    };
    // Lidfalte
    line(alpha33(sDeep, K ? 0.26 : 0.45), 1.2, (q) => {
      q.moveTo(inner + side * 1, y - eh * 0.9);
      q.bezierCurveTo(
        inner + side * ew * 0.4,
        y - eh * 2.3,
        outer - side * ew * 0.3,
        y - eh * 2.35,
        outer + side * 1.5,
        y - eh * 0.9,
      );
    });
    // Augapfel
    path(
      radial(x, y, ew * 1.1, [
        [0, '#faf6f1'],
        [0.7, '#ece3da'],
        [1, '#c9b8ad'],
      ]),
      eyePath,
    );
    c.save();
    c.beginPath();
    eyePath(c);
    c.clip();
    const ir = Math.max(eh * 1.02, 4.4 * sc),
      iy = y - eh * 0.12;
    ellipse(
      x,
      iy,
      ir,
      ir,
      radial(
        x,
        iy,
        ir,
        [
          [0, shadeV11(a.eyes, 0.42)],
          [0.55, a.eyes],
          [0.86, shadeV11(a.eyes, -0.35)],
          [1, shadeV11(a.eyes, -0.7)],
        ],
        x - ir * 0.2,
        iy - ir * 0.3,
        0.5,
      ),
    );
    // Iris-Struktur
    c.globalAlpha = 0.28;
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * Math.PI * 2;
      line(i % 2 ? shadeV11(a.eyes, 0.5) : shadeV11(a.eyes, -0.4), 0.45, (q) => {
        q.moveTo(x + Math.cos(t) * ir * 0.45, iy + Math.sin(t) * ir * 0.45);
        q.lineTo(x + Math.cos(t) * ir * 0.92, iy + Math.sin(t) * ir * 0.92);
      });
    }
    c.globalAlpha = 1;
    ellipse(x, iy, ir * 0.42, ir * 0.42, '#0c0d10');
    // Schatten des Oberlids
    c.fillStyle = linear(0, y - eh * 1.5, 0, y + 1, [
      [0, alpha33(sDeep, 0.65)],
      [1, alpha33(sDeep, 0)],
    ]);
    c.fillRect(x - ew - 2, y - eh * 1.6, ew * 2 + 4, eh * 1.6);
    c.restore();
    // Glanzpunkte
    ellipse(x - ir * 0.32, iy - ir * 0.36, ir * 0.24, ir * 0.22, '#ffffffee');
    ellipse(x + ir * 0.35, iy + ir * 0.32, ir * 0.1, ir * 0.1, '#ffffff99');
    // Wimpernlinie oben, untere Lidkante, Tränenkarunkel
    const lash = shadeV11(hair, -0.7);
    line(lash, K ? 1.5 : woman ? 2.1 : 1.6, (q) => {
      q.moveTo(inner, y + 0.3);
      q.bezierCurveTo(
        inner + side * ew * 0.4,
        y - eh * 1.45,
        outer - side * ew * 0.35,
        y - eh * 1.5,
        outer + side * 1,
        y - tilt - 0.4,
      );
    });
    if (woman && !child)
      for (let i = 0; i < 3; i++)
        line(lash, 1, (q) => {
          const bx = outer - side * i * 2.6,
            by = y - tilt - eh * (0.4 + i * 0.25);
          q.moveTo(bx, by);
          q.lineTo(bx + side * 2.6, by - 2.4);
        });
    line(alpha33(sDeep, 0.5), 0.8, (q) => {
      q.moveTo(inner + side * 2, y + eh * 0.55);
      q.bezierCurveTo(
        inner + side * ew * 0.5,
        y + eh * 1.15,
        outer - side * ew * 0.3,
        y + eh * 1.05,
        outer - side * 0.5,
        y - tilt + 0.6,
      );
    });
    ellipse(inner + side * 1.6, y + 0.6, 1.6, 1.2, '#d98c86aa');
    if (old)
      line(alpha33(sDeep, 0.4), 0.8, (q) => {
        q.moveTo(inner + side * 2, y + eh + 4);
        q.quadraticCurveTo(x, y + eh + 7.5, outer - side * 1, y + eh + 3);
      });
    // Augenbrauen aus einzelnen Härchen
    if (a.brows !== 'none') {
      const thick =
          ({ soft: 1, straight: 0.95, arched: 0.95, thick: 1.6, fine: 0.55 }[a.brows] || 1) *
          (K ? K.brow : 1),
        lift = a.brows === 'arched' ? 9 : a.brows === 'straight' ? 1 : 5,
        by0 = y - (K ? 15 + (K.eye - 1) * 14 : 15);
      const at = (t) => {
        const bx = x - side * 15 + side * 30 * t;
        const curve = Math.sin(Math.min(1, t * 1.25) * Math.PI) * lift * (t < 0.8 ? 1 : 0.8);
        return [bx, by0 + (side < 0 ? 1 : 0) - curve + t * 2];
      };
      c.save();
      c.globalAlpha = K ? 0.35 : 0.45;
      line(alpha33(brow, 0.6), 3.2 * thick, (q) => {
        const p0 = at(0.04);
        q.moveTo(p0[0], p0[1]);
        for (let t = 0.1; t <= 0.98; t += 0.1) {
          const p = at(t);
          q.lineTo(p[0], p[1]);
        }
      });
      c.globalAlpha = K ? 0.35 + K.brow * 0.5 : 0.85;
      const count = Math.round(26 * thick + 8);
      for (let i = 0; i < count; i++) {
        const t = i / count,
          [bx, by] = at(t),
          h = (t < 0.3 ? 3.4 : t < 0.75 ? 2.8 : 2) * thick + r() * 1.2,
          ang = t < 0.25 ? -1.2 : -0.35 - t * 0.3;
        line(r() < 0.5 ? brow : shadeV11(brow, -0.3), 0.7, (q) => {
          q.moveTo(bx, by + h * 0.5);
          q.lineTo(bx + side * Math.cos(ang) * h * 0.9, by + Math.sin(ang) * h);
        });
      }
      c.restore();
    }
  }

  // ---------- Nase ----------
  const nw = (a.nose === 'wide' ? 10.5 : a.nose === 'small' ? 6.2 : 8.2) * (K ? K.nose : 1),
    ny = K ? K.noseY + (a.nose === 'long' ? 2 : 0) : a.nose === 'long' ? 129 : 125,
    bridge = K ? eyeY + 6 : 100;
  // Nasenrücken: Licht links, Schatten rechts
  line(alpha33(sHigh, 0.5 * soften), 3, (q) => {
    q.moveTo(107, bridge);
    q.quadraticCurveTo(106, K ? ny - 9 : 114, 107, ny - 4);
  });
  path(
    linear(110, bridge, 122, ny, [
      [0, alpha33(sDeep, 0)],
      [1, alpha33(sDeep, 0.42 * soften)],
    ]),
    (q) => {
      q.moveTo(113, bridge);
      q.quadraticCurveTo(K ? 114 : 118, K ? ny - 9 : 114, 110 + nw + 1, ny - 1);
      q.quadraticCurveTo(114, ny - 4, 111, bridge + 2);
      q.closePath();
    },
  );
  // Nasenflügel und Spitze; bei dunkler Haut wölbt ein warmes Licht die Flügel
  if (dusk)
    for (const side of [-1, 1])
      ellipse(
        110 + side * (nw - 1.5),
        ny - 2,
        3.6,
        3.8,
        radial(110 + side * (nw - 1.5), ny - 2.6, 3.9, [
          [0, alpha33(sGlow, dusk * (side < 0 ? 0.6 : 0.42))],
          [1, alpha33(sGlow, 0)],
        ]),
      );
  for (const side of [-1, 1])
    line(alpha33(sDeep, ((side < 0 ? 0.45 : 0.6) + 0.25 * dusk) * soften), 1.5, (q) => {
      q.moveTo(110 + side * (nw - 2), ny - 6);
      q.quadraticCurveTo(110 + side * (nw + 2), ny - 1, 110 + side * (nw - 1.5), ny + 2.5);
    });
  ellipse(
    108,
    ny - 2.5,
    nw * 0.45,
    3.4,
    radial(108, ny - 3, nw * 0.6, [
      [0, alpha33(sHigh, 0.7)],
      [1, alpha33(sHigh, 0)],
    ]),
  );
  for (const side of [-1, 1])
    ellipse(
      110 + side * nw * 0.5,
      ny + 2.2,
      K ? 1.7 : 2.2,
      K ? 1 : 1.2,
      alpha33(shadeV11(skin, -0.55 - 0.3 * dusk), K ? 0.6 : 0.85),
      null,
      1,
      side * 0.35,
    );
  // Schatten unter der Nase und Philtrum
  ellipse(
    111,
    ny + 6,
    nw * 0.9,
    3.2,
    radial(111, ny + 6, nw, [
      [0, alpha33(sDeep, 0.38)],
      [1, alpha33(sDeep, 0)],
    ]),
  );
  for (const side of [-1, 1])
    line(alpha33(sDeep, 0.18), 1, (q) => {
      q.moveTo(110 + side * 2.4, ny + 6);
      q.lineTo(110 + side * 3.2, K ? K.mouthY - 6 : 140);
    });

  // ---------- Bart (unter den Lippen) ----------
  const mid = K ? K.mouthY : 146,
    m = (a.mouth === 'grin' ? 16 : a.mouth === 'neutral' ? 13 : 14.5) * (K ? K.mouth : 1),
    smile = a.mouth === 'neutral' ? 0 : a.mouth === 'grin' ? 4.5 : 2.8;
  const beardOn = age >= 14 && a.beard !== 'none',
    beardHair = a.beardColor === 'auto' ? hair : a.beardColor,
    // Dunkler Bart auf dunkler Haut: etwas dunkler als gewählt, damit er sich abhebt
    bc = dusk && lum33(beardHair) < 75 ? shadeV11(beardHair, -0.5 * dusk) : beardHair,
    bDark = shadeV11(bc, -0.35),
    bSoft = shadeV11(bc, 0.25);
  if (beardOn && ['full', 'longbeard', 'stubble', 'circle', 'goatee'].includes(a.beard)) {
    const full = a.beard === 'full' || a.beard === 'longbeard',
      beardPath = (q) => {
        if (full || a.beard === 'stubble') {
          q.moveTo(110 - fx + 3, 116);
          q.quadraticCurveTo(80, 152, 92, 154);
          q.quadraticCurveTo(110, 162, 128, 154);
          q.quadraticCurveTo(140, 152, 110 + fx - 3, 116);
          q.quadraticCurveTo(162, 164, 132, a.beard === 'longbeard' ? 196 : 172);
          q.quadraticCurveTo(
            110,
            a.beard === 'longbeard' ? 212 : 186,
            88,
            a.beard === 'longbeard' ? 196 : 172,
          );
          q.quadraticCurveTo(58, 164, 110 - fx + 3, 116);
        } else {
          q.moveTo(94, 152);
          q.quadraticCurveTo(110, 160, 126, 152);
          q.quadraticCurveTo(a.beard === 'circle' ? 128 : 122, 178, 110, 181);
          q.quadraticCurveTo(a.beard === 'circle' ? 92 : 98, 178, 94, 152);
        }
        q.closePath();
      };
    if (a.beard === 'stubble') {
      c.save();
      c.beginPath();
      facePath(c);
      c.clip();
      c.beginPath();
      beardPath(c);
      c.clip();
      ellipse(110, 150, 60, 40, alpha33(bDark, 0.12));
      for (let i = 0; i < 520; i++) {
        const x = 50 + r() * 120,
          y = 110 + r() * 80;
        ellipse(x, y, 0.45, 0.45, alpha33(bDark, 0.35 + r() * 0.3));
      }
      c.restore();
    } else {
      soft(3, alpha33(bDark, 0.6), () =>
        path(
          linear(64, 120, 156, 196, [
            [0, bDark],
            [0.45, bc],
            [1, bDark],
          ]),
          beardPath,
        ),
      );
      c.save();
      c.beginPath();
      beardPath(c);
      c.clip();
      for (let i = 0; i < 90; i++) {
        const x = 56 + r() * 108,
          y = 118 + r() * 70;
        c.globalAlpha = 0.25 + r() * 0.35;
        line(r() < 0.5 ? bDark : bSoft, 0.7, (q) => {
          q.moveTo(x, y);
          q.quadraticCurveTo(x + (x - 110) * 0.04, y + 6, x + (110 - x) * 0.03, y + 11);
        });
      }
      c.globalAlpha = 1;
      c.restore();
    }
  }

  // ---------- Mund ----------
  // Bei dunkler Haut ist die Unterlippe deutlich heller und rosiger, die Oberlippe bleibt dunkler
  const lipPlain = K
      ? mix33(shadeV11(skin, -0.12), '#c9686a', 0.34)
      : mix33(shadeV11(skin, -0.18), woman ? '#b4424e' : '#a8585a', woman ? 0.5 : 0.3),
    lipBase = mix33(
      lipPlain,
      mix33(skin, woman && !K ? '#d4606a' : '#c97a6c', woman && !K ? 0.62 : K ? 0.52 : 0.5),
      Math.min(1, dusk * 2.4), // früh voll, sonst sind Lippen und Haut bei Kastanie gleich hell
    ),
    lipDark = shadeV11(lipBase, K ? -0.16 : -0.28),
    lipLight = shadeV11(lipBase, 0.25);
  const L = 110 - m,
    R = 110 + m,
    cy = mid - smile;
  if (a.mouth === 'grin') {
    path('#4a1f22', (q) => {
      q.moveTo(L, cy);
      q.quadraticCurveTo(110, mid - 2, R, cy);
      q.quadraticCurveTo(110, mid + 9, L, cy);
      q.closePath();
    });
    path('#f6f0e6', (q) => {
      q.moveTo(L + 2, cy + 0.6);
      q.quadraticCurveTo(110, mid - 1, R - 2, cy + 0.6);
      q.quadraticCurveTo(110, mid + 4.5, L + 2, cy + 0.6);
      q.closePath();
    });
  }
  // Lichtkante über der Oberlippe
  if (dusk)
    line(alpha33(sGlow, 0.5 * dusk), 1.6, (q) => {
      q.moveTo(L + m * 0.25, cy - 1.4);
      q.bezierCurveTo(L + m * 0.5, mid - 4.6, 110 - 4, mid - 6.4, 110, mid - 4.4);
      q.bezierCurveTo(110 + 4, mid - 6.4, R - m * 0.5, mid - 4.6, R - m * 0.25, cy - 1.4);
    });
  // Oberlippe mit Amorbogen
  path(
    linear(0, mid - 6, 0, mid + 1, [
      [0, lipDark],
      [1, shadeV11(lipBase, -0.12)],
    ]),
    (q) => {
      q.moveTo(L, cy);
      q.bezierCurveTo(L + m * 0.45, mid - 3.5, 110 - 4, mid - 5.2, 110, mid - 3.2);
      q.bezierCurveTo(110 + 4, mid - 5.2, R - m * 0.45, mid - 3.5, R, cy);
      q.quadraticCurveTo(110, mid + (a.mouth === 'grin' ? -1 : 1), L, cy);
      q.closePath();
    },
  );
  // Unterlippe
  if (a.mouth !== 'grin')
    path(
      linear(0, mid, 0, mid + 8, [
        [0, lipBase],
        [1, lipDark],
      ]),
      (q) => {
        q.moveTo(L + 1.5, cy + 0.6);
        q.quadraticCurveTo(110, mid + 1.8, R - 1.5, cy + 0.6);
        q.bezierCurveTo(R - m * 0.4, mid + 8.5, L + m * 0.4, mid + 8.5, L + 1.5, cy + 0.6);
        q.closePath();
      },
    );
  else
    path(lipBase, (q) => {
      q.moveTo(L + 1, cy + 0.8);
      q.quadraticCurveTo(110, mid + 9, R - 1, cy + 0.8);
      q.quadraticCurveTo(110, mid + 12, L + 1, cy + 0.8);
      q.closePath();
    });
  // Lippenspalt, Glanz, Mundwinkel
  line(alpha33(shadeV11(lipBase, -0.55), 0.85), 1, (q) => {
    q.moveTo(L, cy);
    q.quadraticCurveTo(110, mid + (a.mouth === 'grin' ? -1 : 1.2), R, cy);
  });
  ellipse(107, mid + (a.mouth === 'grin' ? 9 : 4.2), 4.5, 1.3, alpha33(lipLight, 0.75));
  for (const side of [-1, 1]) ellipse(110 + side * (m + 0.8), cy - 0.3, 1.4, 1.2, alpha33(sDeep, 0.45));
  // Schatten unter der Unterlippe
  ellipse(
    110,
    mid + 12,
    9,
    2.6,
    radial(110, mid + 12, 9, [
      [0, alpha33(sDeep, 0.3)],
      [1, alpha33(sDeep, 0)],
    ]),
  );
  if (a.details === 'dimples')
    for (const side of [-1, 1]) ellipse(110 + side * (m + 6), mid + 2, 1.6, 2.4, alpha33(sDeep, 0.45));

  // ---------- Schnurrbart ----------
  if (beardOn && ['mustache', 'full', 'longbeard', 'circle', 'goatee'].includes(a.beard)) {
    const must = (q) => {
      q.moveTo(110, ny + 6.5);
      q.bezierCurveTo(118, ny + 5, 128, mid - 9, R + 3, mid - 1.5);
      q.quadraticCurveTo(122, mid - 3.5, 110, mid - 5.5);
      q.quadraticCurveTo(98, mid - 3.5, L - 3, mid - 1.5);
      q.bezierCurveTo(92, mid - 9, 102, ny + 5, 110, ny + 6.5);
      q.closePath();
    };
    soft(2, alpha33(bDark, 0.5), () =>
      path(
        linear(0, ny + 4, 0, mid, [
          [0, bc],
          [1, bDark],
        ]),
        must,
      ),
    );
    c.save();
    c.beginPath();
    must(c);
    c.clip();
    for (let i = 0; i < 40; i++) {
      const x = L - 2 + r() * (m * 2 + 4),
        y = ny + 5 + r() * 8;
      c.globalAlpha = 0.3 + r() * 0.3;
      line(r() < 0.5 ? bDark : bSoft, 0.6, (q) => {
        q.moveTo(x, y);
        q.lineTo(x + (x < 110 ? -2 : 2), y + 4);
      });
    }
    c.globalAlpha = 1;
    c.restore();
  }

  // ---------- Haare vorne ----------
  if (style !== 'bald') {
    if (style === 'afro') {
      // Dichte Locken: runde Form, natürlicher Haaransatz, viele kleine Spiralen
      const cloud = (q) => {
        q.moveTo(110 - fx - 3, 100);
        q.bezierCurveTo(24, 92, 26, 12, 110, 11);
        q.bezierCurveTo(194, 12, 196, 92, 110 + fx + 3, 100);
        q.quadraticCurveTo(110 + fx - 5, 88, 110 + fx - 9, 70);
        q.quadraticCurveTo(110 + 26, 50, 110, 51);
        q.quadraticCurveTo(110 - 26, 50, 110 - fx + 9, 70);
        q.quadraticCurveTo(110 - fx + 5, 88, 110 - fx - 3, 100);
        q.closePath();
      };
      soft(7, alpha33(sDeep, 0.75), () =>
        path(
          radial(
            110,
            66,
            98,
            [
              [0, mix33(hair, hSoft, 0.5)],
              [0.5, hair],
              [1, hDark],
            ],
            84,
            28,
            4,
          ),
          cloud,
        ),
      );
      c.save();
      c.beginPath();
      cloud(c);
      c.clip();
      for (let i = 0; i < 300; i++) {
        const x = 34 + cr() * 152,
          y = 10 + cr() * 90,
          lit = hairLight(x, y),
          rad = 1.8 + cr() * 2.2,
          st = cr() * 6.28;
        line(alpha33(curlDark, 0.5), 1.3, (q) => q.arc(x, y, rad, st, st + 4.2));
        line(alpha33(lit > 0.45 ? hSheen : hSoft, 0.14 + lit * 0.4), 0.8, (q) =>
          q.arc(x - 0.8, y - 0.9, rad, st + 0.4, st + 2.6),
        );
      }
      c.restore();
      // Weicher, krauser Haaransatz
      for (let i = 0; i <= 34; i++) {
        const u = i / 34,
          x = 110 - fx + 7 + u * (fx * 2 - 14),
          y = 51 + Math.pow(Math.abs(u - 0.5) * 2, 2.6) * 24,
          st = cr() * 6.28;
        line(alpha33(hair, 0.75), 1.1, (q) => q.arc(x, y + cr() * 2, 1.6 + cr() * 1.2, st, st + 4));
      }
    } else if (style === 'curl') {
      // Lockig: geschlossene Haarmasse, darauf versetzte Ringellocken vom Hinterkopf zur Stirn
      const mass = (q) => {
        q.moveTo(110 - fx - 1, 92);
        q.bezierCurveTo(36, 66, 48, 14, 110, 13);
        q.bezierCurveTo(172, 14, 184, 66, 110 + fx + 1, 92);
        q.quadraticCurveTo(110 + fx - 4, 72, 110 + fx - 13, 62);
        q.quadraticCurveTo(114, 46, 110 - fx + 13, 62);
        q.quadraticCurveTo(110 - fx + 4, 72, 110 - fx - 1, 92);
        q.closePath();
      };
      soft(6, alpha33(sDeep, 0.75), () =>
        path(
          linear(56, 14, 170, 92, [
            [0, hMid],
            [0.4, hair],
            [1, hDark],
          ]),
          mass,
        ),
      );
      // Reihen von außen nach innen; die vorderen Locken fallen unregelmäßig in die Stirn
      const rows = [
        [15, 62, 49, 6.4],
        [14, 53, 39, 7],
        [12, 43, 29, 7.2],
        [10, 31, 19, 6.8],
      ];
      rows.forEach(([n, rx, ry, size], row) => {
        // Reihenfolge mischen, damit keine gleichmäßige Schuppung entsteht
        const order = Array.from({ length: n }, (_, i) => i).sort((p, q) => ((p * 7) % n) - ((q * 7) % n));
        for (const i of order) {
          const an = Math.PI * (1.02 + ((i + 0.5 * (row % 2) + (cr() - 0.5) * 0.7) / (n - 0.5)) * 0.96),
            x = 110 + Math.cos(an) * (rx + (fx - 51) * 0.7) + (cr() - 0.5) * 5,
            y = 66 + Math.sin(an) * ry + (cr() - 0.5) * 5;
          ringlet(x, y, size * (0.78 + cr() * 0.5), cr() * 6.28, cr() < 0.5 ? 1 : -1, hairLight(x, y));
        }
      });
      for (const side of [-1, 1])
        for (const [dy, dx, size] of [
          [70, 1, 6],
          [80, 2, 5.4],
          [89, 1, 4.4],
        ]) {
          const x = 110 + side * (fx + dx - 1) + (cr() - 0.5) * 3;
          ringlet(x, dy, size, cr() * 6.28, side, hairLight(x, dy) * 0.9);
        }
    } else if (style === 'wavy') {
      // Wellig: zwei Bahnen vom Scheitel, die neben dem Gesicht in Wellen herabfallen
      for (const side of [1, -1]) {
        const { outer, inner } = wavePanel(side),
          panel = (q) => {
            smooth(q, outer);
            smooth(q, [...inner].reverse(), false);
            q.closePath();
          };
        soft(6, alpha33(sDeep, 0.7), () =>
          path(
            linear(110, 14, 110 + side * 24, 196, [
              [0, side < 0 ? mix33(hair, hSoft, 0.4) : hair],
              [0.45, hair],
              [1, hMid],
            ]),
            panel,
          ),
        );
        c.save();
        c.beginPath();
        panel(c);
        c.clip();
        const strandAt = (u, jit) =>
          outer.map(([x, y], i) => [
            x + (inner[i][0] - x) * u + Math.sin(i * 1.9 + jit * 6) * 0.9,
            y + (inner[i][1] - y) * u,
          ]);
        // Breite Schatten- und Lichtsträhnen, dann feine Haare
        for (const [u, col, w, al] of [
          [0.04, hDark, 6, 0.5],
          [0.42, hDark, 4, 0.28],
          [0.97, hDark, 5, 0.42],
          [0.24, hSoft, 5, side < 0 ? 0.5 : 0.3],
          [0.66, hSoft, 4, side < 0 ? 0.42 : 0.24],
        ])
          line(alpha33(col, al), w, (q) => smooth(q, strandAt(u, u)));
        for (let i = 0; i < 26; i++) {
          const u = (i + cr() * 0.8) / 26,
            k = cr();
          line(
            alpha33(k < 0.45 ? hDark : k < 0.75 ? hSoft : hSheen, 0.16 + cr() * 0.24),
            0.6 + cr() * 0.6,
            (q) => smooth(q, strandAt(u, cr())),
          );
        }
        // Schatten am Scheitel
        line(alpha33(hDark, 0.55), 1.6, (q) => {
          q.moveTo(102, 15);
          q.quadraticCurveTo(101.5, 25, 102, 36);
        });
        // Glanz auf den Wellenbergen
        for (const [d, y] of [
          [44, 38],
          [63, 80],
          [62, 128],
        ]) {
          const x = 110 + side * d;
          ellipse(
            x,
            y,
            15,
            8,
            radial(x, y, 15, [
              [0, alpha33(hSheen, side < 0 ? 0.34 : 0.18)],
              [1, alpha33(hSheen, 0)],
            ]),
          );
        }
        c.restore();
      }
    } else if (age < 2) {
      // Säugling: weicher Flaum und eine kleine Locke statt einer Haarkappe
      const fuzz = (cx, cy, rx, ry, al) => {
        c.save();
        c.translate(cx, cy);
        c.scale(1, ry / rx);
        ellipse(
          0,
          0,
          rx,
          rx,
          radial(0, 0, rx, [
            [0, alpha33(hair, al)],
            [0.55, alpha33(hair, al * 0.75)],
            [1, alpha33(hair, 0)],
          ]),
        );
        c.restore();
      };
      c.save();
      c.beginPath();
      facePath(c);
      c.clip();
      fuzz(110, top - 4, 68, 46, 0.85);
      for (const side of [-1, 1]) fuzz(110 + side * (fx + 4), 72, 20, 44, 0.6);
      for (let i = 0; i < 130; i++) {
        const t = -1 + r() * 2,
          x = 110 + t * 50,
          y = top + t * t * 24 + r() * 20;
        c.globalAlpha = 0.12 + r() * 0.2;
        line(r() < 0.5 ? hMid : hSoft, 0.7, (q) => {
          q.moveTo(x, y);
          q.quadraticCurveTo(x + t * 4, y + 1, x + t * 7, y + 6 + r() * 4);
        });
      }
      c.restore();
      // Kleine Locke am Scheitel
      soft(1.5, alpha33(hDark, 0.35), () =>
        path(
          linear(104, top - 12, 124, top + 4, [
            [0, hSoft],
            [0.6, hair],
            [1, hMid],
          ]),
          (q) => {
            q.moveTo(100, top + 3);
            q.bezierCurveTo(100, top - 9, 113, top - 14, 122, top - 9);
            q.bezierCurveTo(126, top - 6, 123, top - 2, 119, top - 3);
            q.bezierCurveTo(121, top - 7, 112, top - 6, 114, top + 3);
            q.quadraticCurveTo(107, top + 6, 100, top + 3);
            q.closePath();
          },
        ),
      );
    } else if (style === 'buzz') {
      const capB = (q) => {
        q.moveTo(110 - fx, 84);
        q.bezierCurveTo(48, 16, 92, 17, 111, 18);
        q.bezierCurveTo(152, 16, 175, 42, 110 + fx, 84);
        q.quadraticCurveTo(110 + fx * 0.6, 50, 110, 46);
        q.quadraticCurveTo(110 - fx * 0.6, 50, 110 - fx, 84);
        q.closePath();
      };
      c.save();
      c.globalAlpha = baby ? 0.78 : 0.85;
      path(
        linear(64, 20, 156, 80, [
          [0, hSoft],
          [1, hShade],
        ]),
        capB,
      );
      c.beginPath();
      capB(c);
      c.clip();
      c.globalAlpha = 0.5;
      for (let i = 0; i < 360; i++)
        ellipse(56 + r() * 108, 16 + r() * 70, 0.5, 0.5, r() < 0.5 ? hShade : hSheen);
      c.restore();
    } else if (['spiky', 'ponytail', 'swept', 'undercut'].includes(style)) {
      // ---------- Schnitte mit eigenem Haaransatz (Version 36.6) ----------
      const lay = (shape) =>
        soft(6, alpha33(sDeep, 0.7), () =>
          path(
            linear(56, 14, 168, 96, [
              [0, hFall],
              [0.3, hSoft],
              [0.62, hair],
              [1, hShade],
            ]),
            shape,
          ),
        );
      // Strähnen innerhalb der Form; draw(q, t) zeichnet eine Strähne, t läuft von 0 bis 1
      const comb = (shape, n, draw) => {
        c.save();
        c.beginPath();
        shape(c);
        c.clip();
        for (let i = 0; i < n; i++) {
          const k = cr(),
            al = hLum < 95 ? 0.16 + cr() * 0.24 : 0.16 + cr() * 0.22;
          line(alpha33(k < 0.45 ? hShade : k < 0.75 ? hSoft : hSheen, al), 0.7 + cr() * 0.7, (q) =>
            draw(q, i / (n - 1)),
          );
        }
        ellipse(
          102,
          32,
          36,
          11,
          radial(102, 32, 38, [
            [0, alpha33(hSheen, 0.24)],
            [1, alpha33(hSheen, 0)],
          ]),
          null,
          1,
          -0.12,
        );
        c.restore();
      };
      const j = (n) => (cr() - 0.5) * n,
        crowned = Number.isInteger(rank);
      // Vom Scheitel (links) nach rechts über die Stirn und links zur Schläfe
      const sidePart = (shape, side, low) => {
        comb(shape, 54, (q, u) => {
          q.moveTo(85 + u * 7, 40 - u * 26);
          q.bezierCurveTo(
            108 + u * 8,
            60 - u * 50,
            146 + u * 6,
            60 - u * 46 + j(3),
            110 + side,
            low - u * 30,
          );
        });
        comb(shape, 24, (q, u) => {
          q.moveTo(85 + u * 7, 40 - u * 26);
          q.quadraticCurveTo(74 - u * 8, 46 - u * 26 + j(3), 110 - side, low - u * 34);
        });
        line(alpha33(hShade, 0.7), 1.2, (q) => {
          q.moveTo(85, 41);
          q.quadraticCurveTo(86, 28, 92, 16);
        });
      };
      if (style === 'swept') {
        const shape = (q) => {
          q.moveTo(110 - fx - 2, 94);
          q.bezierCurveTo(44, 50, 56, 14, 106, 13);
          q.bezierCurveTo(162, 9, 182, 46, 110 + fx + 2, 93);
          q.bezierCurveTo(110 + fx - 2, 80, 110 + fx - 4, 68, 110 + fx - 15, 62);
          q.bezierCurveTo(132, 57, 102, 62, 85, 41);
          q.bezierCurveTo(82, 52, 110 - fx + 9, 56, 110 - fx + 5, 74);
          q.quadraticCurveTo(110 - fx + 2, 85, 110 - fx - 2, 94);
          q.closePath();
        };
        lay(shape);
        sidePart(shape, fx + 2, 92);
      } else if (style === 'undercut') {
        // Rasierte Seiten: Haut scheint durch, kurze Stoppeln; nicht über den Kopf hinaus
        c.save();
        c.beginPath();
        facePath(c);
        c.clip();
        for (const side of [-1, 1]) {
          const X = (d) => 110 + side * d,
            shaved = (q) => {
              q.moveTo(X(fx + 1.5), 95);
              q.bezierCurveTo(X(fx + 7), 66, X(fx + 3), 46, X(44), 34);
              q.lineTo(X(30), 52);
              q.bezierCurveTo(X(fx - 11), 58, X(fx - 6), 72, X(fx - 5), 80);
              q.quadraticCurveTo(X(fx - 2), 88, X(fx + 1.5), 95);
              q.closePath();
            };
          path(
            linear(0, 40, 0, 96, [
              [0, alpha33(mix33(hair, hShade, 0.5), 0.8)],
              [1, alpha33(mix33(hair, hShade, 0.5), 0.28)],
            ]),
            shaved,
          );
          c.save();
          c.beginPath();
          shaved(c);
          c.clip();
          for (let i = 0; i < 130; i++)
            ellipse(X(28 + cr() * 36), 34 + cr() * 60, 0.5, 0.6, alpha33(cr() < 0.6 ? hShade : hSoft, 0.45));
          c.restore();
        }
        c.restore();
        const shape = (q) => {
          q.moveTo(110 - fx + 1, 66);
          q.bezierCurveTo(48, 34, 66, 10, 108, 10);
          q.bezierCurveTo(158, 7, 178, 36, 110 + fx + 1, 70);
          q.bezierCurveTo(110 + fx - 6, 66, 110 + fx - 10, 62, 110 + fx - 20, 60);
          q.bezierCurveTo(126, 58, 102, 60, 85, 41);
          q.bezierCurveTo(82, 50, 76, 56, 110 - fx + 1, 66);
          q.closePath();
        };
        lay(shape);
        sidePart(shape, fx + 1, 68);
      } else if (style === 'ponytail') {
        // Straff nach hinten gekämmt, Haargummi oben am Hinterkopf
        const shape = (q) => {
          q.moveTo(110 - fx - 1, 97);
          q.bezierCurveTo(44, 50, 58, 14, 112, 14);
          q.bezierCurveTo(164, 13, 178, 50, 110 + fx + 1, 97);
          q.bezierCurveTo(110 + fx - 3, 78, 110 + fx - 8, 58, 133, 48);
          q.quadraticCurveTo(110, 40, 87, 48);
          q.bezierCurveTo(110 - fx + 8, 58, 110 - fx + 3, 78, 110 - fx - 1, 97);
          q.closePath();
        };
        lay(shape);
        comb(shape, 80, (q, u) => {
          const v = u * 2 - 1,
            x = 110 + v * (fx + 1),
            y = 43 + Math.pow(Math.abs(v), 2.4) * 52;
          q.moveTo(x, y + 2);
          q.quadraticCurveTo(x + (144 - x) * 0.3 + v * 12, 22 + Math.abs(v) * 14 + j(3), 144, 20);
        });
        // Feine Härchen an den Schläfen
        for (const side of [-1, 1])
          for (let i = 0; i < 3; i++)
            line(alpha33(hair, 0.55), 0.8, (q) => {
              q.moveTo(110 + side * (fx - 6 + i), 66 + i * 5);
              q.quadraticCurveTo(
                110 + side * (fx - 9 + i),
                78 + i * 5,
                110 + side * (fx - 5 + i),
                88 + i * 5,
              );
            });
        if (!crowned)
          ellipse(
            145,
            20,
            6.5,
            9.5,
            linear(140, 12, 152, 28, [
              [0, shadeV11(a.clothes, 0.25)],
              [1, shadeV11(a.clothes, -0.35)],
            ]),
            null,
            1,
            0.75,
          );
      } else {
        // Strubbelig: Büschel in verschiedenen Längen und Richtungen, vorne kurze Fransen
        const tuft = (x, y, dir, len, w, bend, lit) => {
          const dx = Math.cos(dir),
            dy = Math.sin(dir),
            tx = x + dx * len - dy * bend,
            ty = Math.max(1.5, y + dy * len + dx * bend),
            leaf = (q) => {
              q.moveTo(x - dy * w, y + dx * w);
              q.quadraticCurveTo(
                x + dx * len * 0.55 - dy * w * 0.8,
                y + dy * len * 0.55 + dx * w * 0.8,
                tx,
                ty,
              );
              q.quadraticCurveTo(
                x + dx * len * 0.5 + dy * w * 0.7,
                y + dy * len * 0.5 - dx * w * 0.7,
                x + dy * w,
                y - dx * w,
              );
              q.quadraticCurveTo(x - dx * w, y - dy * w, x - dy * w, y + dx * w);
              q.closePath();
            };
          path(
            linear(x, y, tx, ty, [
              [0, mix33(hair, hFall, 0.5)],
              [1, mix33(hair, lit > 0.5 ? hSoft : hShade, 0.2 + Math.abs(lit - 0.5))],
            ]),
            leaf,
          );
          for (const o of [-0.45, 0, 0.45])
            line(alpha33(o ? hShade : hSheen, 0.3), 0.8, (q) => {
              q.moveTo(x - dy * w * o, y + dx * w * o);
              q.quadraticCurveTo(x + dx * len * 0.5 - dy * w * o, y + dy * len * 0.5 + dx * w * o, tx, ty);
            });
        };
        const mass = (q) => {
          q.moveTo(110 - fx - 2, 94);
          q.bezierCurveTo(44, 52, 56, 17, 110, 16);
          q.bezierCurveTo(166, 15, 178, 52, 110 + fx + 2, 94);
          q.quadraticCurveTo(110 + fx - 4, 72, 110 + fx - 12, 62);
          q.quadraticCurveTo(110, 44, 110 - fx + 12, 62);
          q.quadraticCurveTo(110 - fx + 4, 72, 110 - fx - 2, 94);
          q.closePath();
        };
        // Kranz hinter dem Deckhaar; an den Seiten kürzer, unter einer Krone liegt das Haar an
        for (let i = 0; i < 15 && !crowned; i++) {
          const u = i / 14,
            dir = Math.PI * (1.1 + u * 0.8),
            up = 0.55 + 0.45 * Math.sin(u * Math.PI);
          tuft(
            110 + Math.cos(dir) * (fx - 6),
            62 + Math.sin(dir) * 38,
            dir + (0.5 - u) * -0.5 + j(0.6),
            (17 + cr() * 9) * up,
            6.5,
            j(12),
            1 - u,
          );
        }
        lay(mass);
        comb(mass, 40, (q, u) => {
          q.moveTo(106 + j(20), 20 + cr() * 8);
          q.quadraticCurveTo(
            70 + u * 80,
            26 + j(8),
            110 + (u * 2 - 1) * (fx + 2),
            62 + Math.abs(u - 0.5) * 50,
          );
        });
        // Büschel auf dem Kopf, von hinten nach vorne
        for (const [row, n, rx, y] of [
          [0, 9, 42, 34],
          [1, 8, 36, 44],
        ])
          for (let i = 0; i < n; i++) {
            const u = (i + 0.5) / n,
              x = 110 + (u * 2 - 1) * rx;
            tuft(
              x,
              y + Math.abs(u - 0.5) * 20,
              -Math.PI / 2 + (u - 0.5) * 1.7 + j(0.9),
              15 + cr() * 8 - row * 2,
              6,
              j(9),
              1 - u + j(0.3),
            );
          }
        // Fransen auf der Stirn
        soft(3, alpha33(sDeep, 0.6), () => {
          for (let i = 0; i < 10; i++) {
            const u = (i + 0.5) / 10,
              v = u * 2 - 1;
            tuft(
              110 + v * (fx - 9),
              45 + v * v * 17,
              Math.PI / 2 - v * 0.25 + 0.3 + j(0.5),
              13 + cr() * 7,
              5.5,
              j(6),
              1 - u,
            );
          }
        });
      }
    } else {
      const cap = (q) => {
        q.moveTo(110 - fx - 2, 93);
        q.bezierCurveTo(40, 44, 58, 15, 110, 16);
        q.bezierCurveTo(184, 40, 180, 69, 110 + fx, 89);
        if (style === 'fringe') {
          q.quadraticCurveTo(143, 74, 137, 66);
          q.quadraticCurveTo(119, 86, 110, 70);
          q.quadraticCurveTo(89, 81, 74, 67);
        } else if (longHair) {
          q.quadraticCurveTo(146, 47, 114, 42);
          q.quadraticCurveTo(78, 65, 65, 88);
        } else q.quadraticCurveTo(110, 52, 68, 64);
        q.closePath();
      };
      // Haare werfen einen weichen Schatten auf die Stirn
      soft(6, alpha33(sDeep, 0.7), () =>
        path(
          linear(60, 14, 166, 96, [
            [0, hShade],
            [0.3, hSoft],
            [0.62, hair],
            [1, hShade],
          ]),
          cap,
        ),
      );
      c.save();
      c.beginPath();
      cap(c);
      c.clip();
      // Strähnen vom Scheitel aus
      const part = longHair ? 112 : 104;
      for (let i = 0; i < 70; i++) {
        const t = i / 69,
          ex = 46 + t * 128,
          ey = 70 + Math.sin(t * Math.PI) * -26 + 30 + r() * 10;
        c.globalAlpha = hLum < 95 ? 0.1 + r() * 0.18 : 0.18 - 0.04 * pale + r() * (0.28 - 0.08 * pale);
        line(r() < 0.45 ? hShade : r() < 0.6 ? hSheen : hSoft, 0.7 + r() * 0.7, (q) => {
          q.moveTo(part + (r() - 0.5) * 8, 18 + r() * 6);
          q.quadraticCurveTo((part + ex) / 2 + (ex < part ? -10 : 10), 26 + r() * 10, ex, ey);
        });
      }
      c.globalAlpha = 1;
      // Glanz
      c.save();
      c.globalAlpha = 0.5;
      ellipse(
        104,
        36,
        38,
        11,
        radial(104, 36, 40, [
          [0, alpha33(hSheen, 0.45)],
          [1, alpha33(hSheen, 0)],
        ]),
        null,
        1,
        -0.12,
      );
      c.restore();
      c.restore();
    }
    if (longHair && style !== 'wavy') {
      // Strähnen, die neben dem Gesicht herunterfallen
      c.save();
      for (const side of [-1, 1]) {
        const x0 = 110 + side * (fx - 6),
          bottom = style === 'bob' ? 148 : 190;
        // Oben blenden sie in das Deckhaar über, unten laufen sie spitz aus
        const lock = (q) => {
          q.moveTo(x0 - side * 3, 60);
          q.bezierCurveTo(x0 - side * 5, 84, x0 + side * 2, 116, x0 + side * 9, bottom - 16);
          q.quadraticCurveTo(x0 + side * 11, bottom - 4, x0 + side * 15, bottom);
          q.quadraticCurveTo(x0 + side * 19, bottom - 14, x0 + side * 17.5, bottom - 40);
          q.bezierCurveTo(x0 + side * 16, 110, x0 + side * 14, 84, x0 + side * 9, 60);
          q.closePath();
        };
        path(
          linear(x0, 60, x0, bottom, [
            [0, alpha33(hair, 0)],
            [style === 'bob' ? 0.34 : 0.22, hair],
            [0.6, mix33(hair, hFall, 0.6)],
            [1, hShade],
          ]),
          lock,
        );
        c.save();
        c.beginPath();
        lock(c);
        c.clip();
        strands(x0 + side * 4, 78, x0 + side * 14, bottom, 8, 10, [hShade, hSheen, hSoft], 0.8, 6);
        c.restore();
      }
      c.restore();
    }
    if (style === 'braids') {
      for (const side of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const x = 110 + side * (58 + i * 0.5),
            y = 100 + i * 13;
          soft(2, alpha33(hShade, 0.5), () =>
            ellipse(
              x,
              y,
              7.5,
              11,
              radial(
                x,
                y,
                11,
                [
                  [0, hSoft],
                  [0.6, hair],
                  [1, hShade],
                ],
                x - 2,
                y - 3,
                1,
              ),
              null,
              0,
              side * (i % 2 ? 0.4 : -0.4),
            ),
          );
          line(alpha33(hSheen, 0.5), 0.9, (q) =>
            q.ellipse(x - 1, y - 2, 4, 6, side * (i % 2 ? 0.4 : -0.4), 3.4, 4.6),
          );
        }
    }
  } else {
    // Glatze: Glanz auf dem Kopf
    ellipse(
      98,
      40,
      24,
      12,
      radial(98, 40, 26, [
        [0, alpha33(sHigh, 0.6)],
        [1, alpha33(sHigh, 0)],
      ]),
    );
  }

  if (wigOn) wigTop33(c, a, wigYear);

  // ---------- Brille ----------
  if (a.glasses !== 'none') {
    const dark = a.glasses === 'dark',
      round = a.glasses === 'round';
    for (const side of [-1, 1]) {
      const x = 110 + side * 24;
      c.beginPath();
      if (round) c.ellipse(x, eyeY, 17, 13.5, 0, 0, Math.PI * 2);
      else if (c.roundRect) c.roundRect(x - 17.5, eyeY - 12, 35, 24, 5);
      else c.rect(x - 17.5, eyeY - 12, 35, 24);
      c.fillStyle = dark
        ? linear(x, eyeY - 12, x, eyeY + 12, [
            [0, '#1c2730e6'],
            [1, '#3a4b57d0'],
          ])
        : linear(x - 16, eyeY - 12, x + 16, eyeY + 12, [
            [0, '#ffffff30'],
            [0.5, '#ffffff08'],
            [1, '#ffffff22'],
          ]);
      c.fill();
      c.strokeStyle = '#2b3338';
      c.lineWidth = 2.2;
      c.stroke();
      line('#ffffffa0', 1.1, (q) => {
        q.moveTo(x - 11, eyeY - 8);
        q.lineTo(x - 4, eyeY - 10);
      });
      line('#2b3338', 2, (q) => {
        q.moveTo(x + side * 17.5, eyeY - 4);
        q.lineTo(110 + side * (fx - 1), eyeY - 6);
      });
    }
    line('#2b3338', 2.4, (q) => {
      q.moveTo(103, eyeY - 3);
      q.quadraticCurveTo(110, eyeY - 7, 117, eyeY - 3);
    });
  }

  // ---------- Krone, Epoche ----------
  if (Number.isInteger(rank) && rank >= 0 && rank <= 4 && typeof crownV32 === 'function')
    crownV32(c, rank, crownStyle);
  leave();
  if (typeof portraitExtrasV27 === 'function') {
    c.save();
    if (K) {
      // Hohe Kragen enden bei Kindern hinter dem Kinn: nur außerhalb des Gesichts zeichnen
      c.beginPath();
      c.rect(0, 0, 220, 220);
      c.translate(110, K.head[2]);
      c.scale(K.head[0], K.head[1]);
      c.translate(-110, -177);
      facePath(c);
      c.translate(110, 177);
      c.scale(1 / K.head[0], 1 / K.head[1]);
      c.translate(-110, -K.head[2]);
      c.clip('evenodd');
    }
    inBody();
    portraitExtrasV27(c, a, age, rank);
    leave();
    c.restore();
  }

  // Leichter warmer Farbton über dem ganzen Bild (Ölbild-Gefühl)
  try {
    c.save();
    c.globalCompositeOperation = 'soft-light';
    c.fillStyle = scene === 'saal' || scene === 'stube' ? '#f2c98c2e' : '#f5e3c41f';
    c.fillRect(0, 0, 220, 220);
    c.restore();
  } catch {}
  return canvas.toDataURL('image/webp', 0.88);
};

// --- Einstellung: Porträtstil ---
function portraitStyleRow33() {
  const classic = portraitClassic33();
  return (
    '<section class="detail-card portrait-style33"><h3>Porträts</h3><p class="small">Neue, fein gemalte Gesichter oder die klassische Darstellung.</p><div class="button-row">' +
    btn(
      (classic ? '' : '✓ ') + 'Neu (Version 33)',
      "setPortraitStyle33('neu');portraitStyleRefresh33()",
      classic ? 'secondary' : 'primary',
    ) +
    btn(
      (classic ? '✓ ' : '') + 'Klassisch',
      "setPortraitStyle33('klassisch');portraitStyleRefresh33()",
      classic ? 'primary' : 'secondary',
    ) +
    '</div></section>'
  );
}
function portraitStyleRefresh33() {
  forceClose();
  render();
  if (typeof settingsModal === 'function') settingsModal();
  toast(portraitClassic33() ? 'Klassische Porträts eingeschaltet.' : 'Neue Porträts eingeschaltet.');
}
const settingsModalV33 = settingsModal;
settingsModal = function (...args) {
  const r = settingsModalV33(...args);
  if (typeof $ !== 'function') return r;
  const d = $('#dialogs');
  if (!d?.innerHTML || d.innerHTML.includes('portrait-style33')) return r;
  d.innerHTML = d.innerHTML.replace(/<\/section><\/div>\s*$/, portraitStyleRow33() + '</section></div>');
  return r;
};

// --- Barockperücke (Allongeperücke), Version 36.3 ---
// Drei Ebenen: Haarmasse hinter dem Kopf (wigBack33), Oberteil mit Scheitel unter der Krone (wigTop33) und
// seitliche Korkenzieherlocken über der Kleidung (wig32, aufgerufen aus js/78-portraets-epoche.js).
function wigTones33(a, year) {
  if (year >= 1715)
    return { base: '#ece7dc', light: '#fdfbf6', mid: '#d9d1c1', dark: '#b3a893', deep: '#8d826e' };
  const h = a.hair || '#5a3b22';
  return {
    base: shadeV11(h, 0.05),
    light: shadeV11(h, 0.34),
    mid: shadeV11(h, -0.16),
    dark: shadeV11(h, -0.4),
    deep: shadeV11(h, -0.62),
  };
}
const wigWide33 = (a) => ({ round: 57, square: 54, long: 48, heart: 54, oval: 51 })[a.face] || 51;
// Große, weich gerollte Locken entlang einer Linie: Jede Rolle liegt schräg über der vorigen und zeigt
// ihre Haarlinien; Breite und Neigung schwanken leicht, unten laufen sie schmal aus.
function wigCurl33(c, pts, width, tones, side, lit, phase = 0) {
  const lens = pts.slice(1).map(([x, y], i) => Math.hypot(x - pts[i][0], y - pts[i][1])),
    total = lens.reduce((p, q) => p + q, 0),
    at = (d) => {
      let i = 0;
      while (i < lens.length - 1 && d > lens[i]) d -= lens[i++];
      const f = Math.min(1, d / lens[i]);
      return [
        pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f,
        pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f,
        Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]),
      ];
    },
    n = Math.round(total / (width * 0.92));
  c.lineCap = 'round';
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      [x, y, dir] = at(u * total),
      wob = Math.sin(i * 2.4 + phase * 1.7),
      w = width * (u > 0.7 ? 1 - (u - 0.7) * 1.05 : 1) * (1 + wob * 0.07),
      h = w * 0.66;
    c.save();
    c.translate(x + wob * 1.3, y);
    c.rotate(dir - Math.PI / 2 + side * (0.38 + wob * 0.1));
    const roll = () => {
      // Tropfenform: außen rund, innen spitz eingerollt
      c.beginPath();
      c.moveTo(-side * w, h * 0.15);
      c.bezierCurveTo(-side * w * 0.9, -h * 1.15, side * w * 0.75, -h * 1.25, side * w, -h * 0.1);
      c.bezierCurveTo(side * w * 1.05, h * 0.85, -side * w * 0.55, h * 1.25, -side * w, h * 0.15);
      c.closePath();
    };
    const g = c.createLinearGradient(0, -h, 0, h);
    g.addColorStop(0, lit > 0.5 ? tones.base : tones.mid);
    g.addColorStop(0.35, lit > 0.5 ? tones.light : tones.base);
    g.addColorStop(0.7, lit > 0.5 ? tones.base : tones.mid);
    g.addColorStop(1, tones.dark);
    c.shadowColor = alpha33(tones.deep, 0.7);
    c.shadowBlur = 2.5;
    c.shadowOffsetY = 1;
    roll();
    c.fillStyle = g;
    c.fill();
    c.shadowColor = 'transparent';
    roll();
    c.clip();
    for (const [k, col, al] of [
      [-0.5, tones.dark, 0.35],
      [-0.12, tones.light, 0.3 + lit * 0.4],
      [0.22, tones.dark, 0.4],
      [0.55, tones.deep, 0.35],
    ]) {
      c.beginPath();
      c.moveTo(-side * w, h * (0.15 + k * 0.2));
      c.bezierCurveTo(
        -side * w * 0.4,
        h * (k - 0.35),
        side * w * 0.5,
        h * (k - 0.4),
        side * w,
        h * (k * 0.7),
      );
      c.strokeStyle = alpha33(col, al);
      c.lineWidth = 0.85;
      c.stroke();
    }
    c.restore();
  }
}
function wigBack33(c, a, year) {
  const T = wigTones33(a, year),
    g = c.createLinearGradient(30, 0, 190, 0);
  g.addColorStop(0, T.dark);
  g.addColorStop(0.5, T.deep);
  g.addColorStop(1, T.deep);
  c.save();
  c.beginPath();
  c.moveTo(110, 14);
  c.bezierCurveTo(48, 6, 34, 60, 34, 110);
  c.bezierCurveTo(32, 150, 30, 180, 40, 206);
  c.lineTo(180, 206);
  c.bezierCurveTo(190, 180, 188, 150, 186, 110);
  c.bezierCurveTo(186, 60, 172, 6, 110, 14);
  c.closePath();
  c.fillStyle = g;
  c.fill();
  c.restore();
}
function wigTop33(c, a, year) {
  const T = wigTones33(a, year),
    fx = wigWide33(a);
  c.save();
  // Zwei Wölbungen neben dem Scheitel
  const top = () => {
    c.beginPath();
    c.moveTo(110, 15);
    c.bezierCurveTo(98, 0, 62, 4, 48, 34);
    c.bezierCurveTo(38, 56, 36, 82, 38, 112);
    c.lineTo(110 - fx + 3, 112);
    c.bezierCurveTo(110 - fx + 1, 88, 110 - fx + 9, 64, 84, 55);
    c.quadraticCurveTo(102, 50, 110, 40);
    c.quadraticCurveTo(118, 50, 136, 55);
    c.bezierCurveTo(110 + fx - 9, 64, 110 + fx - 1, 88, 110 + fx - 3, 112);
    c.lineTo(182, 112);
    c.bezierCurveTo(184, 82, 182, 56, 172, 34);
    c.bezierCurveTo(158, 4, 122, 0, 110, 15);
    c.closePath();
  };
  c.shadowColor = alpha33(shadeV11(a.skin, -0.5), 0.75);
  c.shadowBlur = 7;
  c.shadowOffsetY = 1.5;
  const g = c.createLinearGradient(50, 4, 176, 104);
  g.addColorStop(0, T.light);
  g.addColorStop(0.4, T.base);
  g.addColorStop(1, T.dark);
  top();
  c.fillStyle = g;
  c.fill();
  c.shadowColor = 'transparent';
  top();
  c.clip();
  // Vom Scheitel nach außen gekämmte Strähnen
  let seed = 4711;
  const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  c.lineCap = 'round';
  for (const side of [-1, 1])
    for (let i = 0; i < 26; i++) {
      const u = i / 25,
        k = r();
      c.beginPath();
      c.moveTo(110 + side * 0.5, 16 + u * 24);
      c.bezierCurveTo(
        110 + side * (22 + u * 2),
        4 + u * 44,
        110 + side * (62 - u * 22),
        18 + u * 38,
        110 + side * (72 - u * (75 - fx)),
        108,
      );
      c.strokeStyle = alpha33(
        k < 0.55 ? T.dark : k < 0.7 ? T.deep : T.light,
        (side < 0 ? 0.3 : 0.4) + r() * 0.25,
      );
      c.lineWidth = 0.6 + r() * 0.8;
      c.stroke();
    }
  // Scheitel
  c.beginPath();
  c.moveTo(110, 13);
  c.lineTo(110, 42);
  c.strokeStyle = alpha33(T.deep, 0.7);
  c.lineWidth = 1.3;
  c.stroke();
  c.restore();
}
const wig32Classic33 = wig32;
wig32 = function (c, a, year, crowned) {
  if (portraitClassic33()) return wig32Classic33(c, a, year, crowned);
  const T = wigTones33(a, year),
    fx = wigWide33(a),
    y0 = crowned ? 68 : 60;
  c.save();
  for (const side of [1, -1]) {
    const X = (d) => 110 + side * d,
      lit = side < 0 ? 0.9 : 0.35;
    // Grundfläche mit weichem Schatten auf Gesicht und Rock
    c.save();
    c.shadowColor = '#00000055';
    c.shadowBlur = 6;
    c.shadowOffsetY = 2;
    c.beginPath();
    c.moveTo(X(fx + 1), y0 + 8);
    c.quadraticCurveTo(X(80), 92, X(82), 140);
    c.quadraticCurveTo(X(84), 176, X(74), 196);
    c.lineTo(X(44), 196);
    c.quadraticCurveTo(X(fx - 1), 150, X(fx - 3), 112);
    c.closePath();
    c.fillStyle = T.base;
    c.fill();
    c.restore();
    c.fillStyle = alpha33(T.deep, 0.55);
    c.fill();
    // Locken von außen nach innen, unten verschieden lang
    wigCurl33(
      c,
      [
        [X(66), y0 + 16],
        [X(77), 104],
        [X(80), 150],
        [X(73), 190],
      ],
      11.5,
      T,
      side,
      lit,
      1,
    );
    wigCurl33(
      c,
      [
        [X(fx + 6), y0 + 6],
        [X(fx + 10), 104],
        [X(fx + 13), 150],
        [X(56), 200],
      ],
      12.5,
      T,
      side,
      lit,
      2,
    );
  }
  c.restore();
};
