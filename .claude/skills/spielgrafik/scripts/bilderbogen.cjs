// Bilderbogen: zeichnet die Spielgrafik im echten Browser und legt Übersichtsbilder (PNG) ab.
//   node .claude/skills/spielgrafik/scripts/bilderbogen.cjs --aus <Ordner> [--nur gesichter,epochen]
//        [--vergleich <Git-Stand>] [--breite 288] [--raster]
// --nur        nur diese Gruppen (Liste unten in GRUPPEN), ohne Angabe alle
// --vergleich  zeichnet zusätzlich den Git-Stand (z. B. HEAD, origin/main) und zeigt alle geänderten
//              Kacheln als Paar vorher/nachher; meldet, wie viele sich je Gruppe geändert haben
// --breite     Kachelbreite in Pixeln, z. B. 288 für Porträts in voller Größe
// --raster     blendet bei Porträts die Hilfslinien der festen Geometrie ein
// Braucht Playwright mit Chromium. Ende mit Code 1, wenn etwas nicht gezeichnet werden konnte.
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const WURZEL = path.resolve(__dirname, '../../../..');
const GRUPPEN = {
  gesichter: { titel: 'Gesichter nach Alter (normaler Modus)', spalten: 7, breite: 150 },
  frisuren: { titel: 'Frisuren', spalten: 7, breite: 150 },
  kinder: { titel: 'Kinder: Alter, Frisuren, Gesichter, Epochen, Kronen', spalten: 8, breite: 130 },
  locken: { titel: 'Wellig, Lockig, Dichte Locken', spalten: 6, breite: 180 },
  peruecken: {
    titel: 'Perücken: ungepudert (bis 1714), gepudert, mit Krone, Brille, Bart',
    spalten: 6,
    breite: 180,
  },
  haut: { titel: 'Alle Hauttöne von hell nach dunkel', spalten: 6, breite: 180 },
  haarfarben: { titel: 'Glatte Frisuren in allen Haarfarben, von hell nach dunkel', spalten: 6, breite: 180 },
  schnitte: {
    titel: 'Strubbelig, Zopf, Seitenscheitel, Undercut: Farben, Alter, Gesichter, Krone, Epoche',
    spalten: 6,
    breite: 180,
  },
  merkmale: { titel: 'Bärte, Brillen, Gesichtsformen, Haut- und Haartöne', spalten: 7, breite: 150 },
  epochen: { titel: 'Kleidung nach Epoche und Stand', spalten: 6, breite: 170 },
  kronen: { titel: 'Rangkronen', spalten: 5, breite: 200 },
  jahreszeiten: { titel: 'Hintergründe nach Jahreszeit', spalten: 4, breite: 200 },
  klein: { titel: 'Porträts in Listengröße (48 px)', spalten: 14, breite: 48 },
  residenzen: { titel: 'Residenzen', spalten: 3, breite: 340 },
  ereignisse: { titel: 'Ereignisbilder', spalten: 3, breite: 340 },
  wappen: { titel: 'Wappen und Flaggen', spalten: 8, breite: 120 },
  symbole: { titel: 'Symbole (hell und dunkel)', spalten: 12, breite: 76 },
  app: { titel: 'Startbildschirm' },
};

function argumente() {
  const o = { nur: Object.keys(GRUPPEN), aus: null, vergleich: null, raster: false };
  const a = process.argv.slice(2);
  while (a.length) {
    const k = a.shift();
    if (k === '--raster') o.raster = true;
    else if (k === '--breite' && Number(a[0]) > 0) {
      const b = Number(a.shift());
      for (const g of Object.values(GRUPPEN))
        if (g.breite) Object.assign(g, { breite: b, spalten: Math.max(2, Math.floor(1180 / (b + 8))) });
    } else if (k === '--aus' && a[0]) o.aus = path.resolve(a.shift());
    else if (k === '--vergleich' && a[0]) o.vergleich = a.shift();
    else if (k === '--nur' && a[0]) o.nur = a.shift().split(',');
    else ende('Unbekannte oder unvollständige Angabe: ' + k);
  }
  if (!o.aus) ende('Bitte einen Ausgabeordner außerhalb des Projekts angeben: --aus <Ordner>');
  for (const g of o.nur)
    if (!GRUPPEN[g]) ende('Unbekannte Gruppe: ' + g + '. Es gibt: ' + Object.keys(GRUPPEN).join(', '));
  return o;
}
function ende(text) {
  console.error(text);
  process.exit(2);
}

// Kleiner Webserver nur für den Ordner dist/
const TYP = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
};
function server(ordner) {
  return new Promise((ok) => {
    const srv = http.createServer((q, r) => {
      const p = decodeURIComponent(q.url.split('?')[0]);
      const datei = path.join(ordner, p === '/' ? 'index.html' : p);
      if (!datei.startsWith(ordner) || !fs.existsSync(datei) || fs.statSync(datei).isDirectory()) {
        r.writeHead(404);
        return r.end();
      }
      r.writeHead(200, { 'content-type': TYP[path.extname(datei)] || 'application/octet-stream' });
      r.end(fs.readFileSync(datei));
    });
    srv.listen(0, '127.0.0.1', () => ok(srv));
  });
}

// Läuft im Browser: liefert je Gruppe eine Liste { name, html, fehler }
function kacheln({ gruppen, raster }) {
  const aus = {};
  let liste;
  const dazu = (name, fn) => {
    try {
      const html = fn();
      // portrait() fängt Zeichenfehler ab und zeigt dann das alte CSS-Porträt – hier als Fehler melden
      const ersatz = /class="portrait/.test(html) && !/portrait-raster/.test(html);
      liste.push({
        name,
        html: html || '',
        fehler: !html ? 'leer' : ersatz ? 'Zeichenfehler, Ersatzbild' : null,
      });
    } catch (e) {
      liste.push({ name, html: '', fehler: e.message });
    }
  };
  const linien = [
    [25, 'Scheitel'],
    [50, 'Kronenband'],
    [96, 'Augen'],
    [174, 'Kinn'],
    [177, 'Schultern'],
  ];
  const netz =
    '<svg viewBox="0 0 220 220" style="position:absolute;inset:0;width:100%;height:100%"><line x1="110" x2="110" y2="220" stroke="#0ff" stroke-width=".7"/>' +
    linien
      .map(
        ([y, t]) =>
          `<line x2="220" y1="${y}" y2="${y}" stroke="#f0f" stroke-width=".7"/><text x="2" y="${y - 1}" font-size="8" fill="#f0f">${t} ${y}</text>`,
      )
      .join('') +
    '</svg>';
  const bild = (html) =>
    '<div style="position:relative;aspect-ratio:1">' + html + (raster ? netz : '') + '</div>';
  const A = APPEARANCE;
  const name = (k, v) => (A[k].find((x) => x[0] === v) || [v, v])[1];
  const mensch = (merkmale, g, alter, rang = null) => {
    const vor = portraitSexV27;
    portraitSexV27 = g;
    try {
      return bild(portrait(validAppearance(merkmale, g), alter, rang));
    } finally {
      portraitSexV27 = vor;
    }
  };
  const normal = () => {
    s = newLife({ name: 'Anna Berger', country: 'DE', city: 'Berlin', cash: 50000, age: 35, gender: 'w' });
    ensureLife(s);
    s.event = null;
    s.eventQueue = [];
  };
  const historisch = (jahr, estate, gender, alter = 35, terr = 'saxony') => {
    histCreating26 = { birth: jahr - alter, estate, terr, house: 'Test' };
    s = newLife({ name: 'Test Person', country: 'DE', city: 'X', cash: 0, age: alter, gender });
    histCreating26 = null;
    ensureLife(s);
    s.event = null;
    s.eventQueue = [];
  };
  // Vier Menschen mit verschiedener Haut-, Haar- und Augenfarbe
  const LEUTE = [
    [{ skin: '#edc3ac', hair: '#795031', eyes: '#70b3ce', styles: 'wavy', face: 'oval' }, 'w'],
    [{ skin: '#d8a478', hair: '#41302b', eyes: '#98713e', styles: 'short', face: 'square' }, 'm'],
    [{ skin: '#75492e', hair: '#41302b', eyes: '#30201e', styles: 'braids', face: 'heart' }, 'w'],
    [{ skin: '#3d2922', hair: '#41302b', eyes: '#30201e', styles: 'afro', face: 'round' }, 'm'],
  ];
  const BAU = {
    gesichter() {
      for (const [a, g] of LEUTE)
        for (const alter of [1, 4, 10, 18, 32, 50, 85])
          dazu(alter + ' Jahre, ' + g, () => mensch(a, g, alter));
    },
    frisuren() {
      for (const [st, n] of A.styles) {
        dazu(n + ' (w)', () => mensch({ ...LEUTE[0][0], styles: st }, 'w', 30));
        dazu(n + ' (m)', () => mensch({ ...LEUTE[1][0], styles: st }, 'm', 30));
      }
    },
    kinder() {
      for (const [a, g] of LEUTE)
        for (const alter of [1, 4, 10, 18]) dazu(alter + ' Jahre, ' + g, () => mensch(a, g, alter));
      A.styles.forEach(([st, n], i) => {
        for (const alter of [4, 10])
          dazu(n + ', ' + alter, () => mensch({ ...LEUTE[i % 4][0], styles: st }, LEUTE[i % 4][1], alter));
      });
      const [a, g] = LEUTE[0];
      for (const alter of [4, 10]) {
        for (const [f, n] of A.face)
          dazu(n + ', ' + alter, () => mensch({ ...a, styles: 'swept', face: f }, g, alter));
        for (const m of ['neutral', 'grin'])
          dazu(m + ', ' + alter, () => mensch({ ...a, mouth: m }, g, alter));
        dazu('Brille, ' + alter, () => mensch({ ...a, glasses: 'round', details: 'freckles' }, g, alter));
      }
      for (const j of [1300, 1570, 1720, 1890])
        for (const estate of ['peasant', 'gentry'])
          for (const alter of [4, 10])
            dazu(j + ' ' + estate + ', ' + alter, () => {
              const w = estate === 'gentry';
              historisch(j, estate, w ? 'w' : 'm', alter);
              Object.assign(s.appearance, LEUTE[w ? 0 : 1][0]);
              return bild(portrait(s.appearance, alter));
            });
      normal();
      for (const alter of [1, 4, 10])
        for (const rang of [0, 1])
          dazu('Rang ' + rang + ', ' + alter, () => mensch(LEUTE[rang][0], LEUTE[rang][1], alter, rang));
    },
    locken() {
      const st = ['wavy', 'curl', 'afro'];
      const farben = ['#e9c950', '#c06f35', '#795031', '#41302b', '#a6a6a6', '#261f22'];
      for (const x of st)
        farben.forEach((hair, i) => {
          const [a, g] = LEUTE[i % 4];
          dazu(name('styles', x) + ' ' + hair, () => mensch({ ...a, hair, styles: x }, g, 30));
        });
      for (const x of st)
        for (const [f] of A.face)
          dazu(name('styles', x) + ', ' + f, () => mensch({ ...LEUTE[0][0], styles: x, face: f }, 'w', 30));
      for (const x of st) {
        normal();
        for (const alter of [4, 10, 85])
          dazu(name('styles', x) + ', ' + alter, () => mensch({ ...LEUTE[1][0], styles: x }, 'm', alter));
        dazu(name('styles', x) + ', Brille, Bart', () =>
          mensch({ ...LEUTE[1][0], styles: x, glasses: 'round', beard: 'full' }, 'm', 32),
        );
        dazu(name('styles', x) + ', Krone', () => mensch({ ...LEUTE[2][0], styles: x }, 'w', 32, 0));
        for (const [j, g] of [
          [1300, 'w'],
          [1570, 'w'],
          [1720, 'm'],
          [1890, 'm'],
        ])
          dazu(name('styles', x) + ', ' + j + ' ' + g, () => {
            historisch(j, 'gentry', g);
            Object.assign(s.appearance, LEUTE[g === 'w' ? 0 : 1][0], { styles: x });
            return bild(portrait(s.appearance, 35));
          });
      }
      normal();
    },
    peruecken() {
      const [a] = LEUTE[1];
      const adel = (jahr, look, estate = 'gentry', alter = 35, art = '') =>
        dazu(jahr + ' ' + estate + ' ' + alter + ' ' + (art || look.hair || ''), () => {
          historisch(jahr, estate, 'm', alter, estate === 'ruler' ? 'bavaria' : 'saxony');
          Object.assign(s.appearance, a, look);
          return bild(portrait(s.appearance, alter, estate === 'ruler' ? histCrown26(s) : null));
        });
      for (const hair of ['#261f22', '#795031', '#c06f35', '#e9c950', '#a6a6a6']) adel(1690, { hair });
      adel(1690, {}, 'ruler', 35, 'Krone');
      for (const f of A.face) adel(1740, { face: f[0] }, 'gentry', 35, f[1]);
      adel(1740, {}, 'ruler', 35, 'Krone');
      for (const st of ['long', 'spiky', 'bun', 'ponytail', 'bald', 'afro'])
        adel(1740, { styles: st }, 'gentry', 35, st);
      for (const alter of [18, 50, 70, 85]) adel(1740, {}, 'gentry', alter);
      adel(1740, { glasses: 'round', beard: 'mustache' }, 'gentry', 35, 'Brille, Bart');
      adel(1740, { beard: 'full', skin: '#3d2922' }, 'gentry', 35, 'Vollbart');
      for (const skin of ['#f8e6d6', '#75492e', '#3d2922']) adel(1740, { skin }, 'gentry', 35, skin);
      adel(1740, { wig: 'none' }, 'gentry', 35, 'keine Perücke');
      adel(1600, { wig: 'on' }, 'peasant', 35, 'Perücke an');
      adel(1740, { wig: 'on' }, 'burgher', 35, 'Perücke an');
      normal();
      dazu('heute, Perücke an', () => {
        s.gender = 'm';
        Object.assign(s.appearance, a, { wig: 'on' });
        return bild(portrait(s.appearance, 32));
      });
      normal();
    },
    haut() {
      const hell = (h) =>
        [1, 3, 5].reduce((p, i, k) => p + parseInt(h.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][k], 0);
      const toene = [...A.skin].sort((x, y) => hell(y[0]) - hell(x[0]));
      for (const [skin, n] of toene) dazu(n + ' w', () => mensch({ ...LEUTE[0][0], skin }, 'w', 30));
      for (const [skin, n] of toene)
        dazu(n + ' m', () => mensch({ ...LEUTE[3][0], skin, styles: 'short' }, 'm', 30));
      for (const [skin, n] of toene.slice(-3)) {
        for (const alter of [1, 4, 10, 50, 70, 85])
          dazu(n + ', ' + alter, () =>
            mensch({ ...LEUTE[2][0], skin, styles: 'curl' }, alter === 4 ? 'w' : 'm', alter),
          );
        for (const [x, l] of [
          ['Breites Lächeln', { mouth: 'grin' }],
          ['Neutral', { mouth: 'neutral', nose: 'wide' }],
          ['Sommersprossen', { details: 'freckles' }],
          ['Vollbart', { beard: 'full' }],
          ['Stoppeln', { beard: 'stubble' }],
          ['Brille, Grübchen', { glasses: 'round', details: 'dimples' }],
        ])
          dazu(n + ', ' + x, () => mensch({ ...LEUTE[3][0], skin, styles: 'buzz', ...l }, 'm', 32));
      }
    },
    haarfarben() {
      const hell = (h) =>
        [1, 3, 5].reduce((p, i, k) => p + parseInt(h.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][k], 0);
      const farben = [...A.hair].sort((x, y) => hell(y[0]) - hell(x[0]));
      for (const [hair, n] of farben)
        dazu(n + ', lang', () => mensch({ ...LEUTE[0][0], hair, styles: 'long' }, 'w', 30));
      for (const [hair, n] of farben)
        dazu(n + ', kurz', () => mensch({ ...LEUTE[1][0], hair, styles: 'short' }, 'm', 30));
      const locken = ['wavy', 'curl', 'afro', 'bald'];
      for (const [hair, n] of farben.slice(0, 2))
        for (const [st, sn] of A.styles)
          if (!locken.includes(st))
            dazu(n + ', ' + sn, () => mensch({ ...LEUTE[2][0], hair, styles: st }, 'w', 30));
      for (const alter of [4, 10, 55, 70, 90])
        for (const st of ['long', 'short'])
          dazu(farben[0][1] + ', ' + alter + ', ' + st, () =>
            mensch({ ...LEUTE[0][0], hair: farben[0][0], styles: st }, st === 'long' ? 'w' : 'm', alter),
          );
    },
    schnitte() {
      for (const st of ['spiky', 'ponytail', 'swept', 'undercut']) {
        const n = A.styles.find((x) => x[0] === st)[1],
          sex = st === 'ponytail' ? 'w' : 'm';
        for (const hair of ['#261f22', '#795031', '#f0dbab', '#c54635', '#a6a6a6'])
          dazu(n + ' ' + hair, () => mensch({ ...LEUTE[1][0], hair, styles: st }, sex, 30));
        dazu(n + ', dunkle Haut', () => mensch({ ...LEUTE[3][0], styles: st }, sex, 30));
        for (const alter of [4, 10, 70])
          dazu(n + ', ' + alter, () => mensch({ ...LEUTE[0][0], styles: st }, sex, alter));
        for (const face of ['round', 'long'])
          dazu(n + ', ' + face, () => mensch({ ...LEUTE[0][0], styles: st, face }, sex, 30));
        dazu(n + ', Bart, Brille', () =>
          mensch(
            { ...LEUTE[1][0], styles: st, glasses: 'round', beard: sex === 'm' ? 'full' : 'none' },
            sex,
            30,
          ),
        );
        dazu(n + ', Krone', () => {
          s.gender = sex;
          Object.assign(s.appearance, LEUTE[1][0], { styles: st });
          return bild(portrait(s.appearance, 30, 0));
        });
        dazu(n + ', 1570', () => {
          historisch(1570, 'gentry', sex, 30);
          Object.assign(s.appearance, LEUTE[1][0], { styles: st });
          return bild(portrait(s.appearance, 30));
        });
        normal();
      }
    },
    merkmale() {
      const [a, g] = LEUTE[1];
      for (const k of [
        'beard',
        'glasses',
        'face',
        'eyeShape',
        'brows',
        'mouth',
        'nose',
        'details',
        'skin',
        'hair',
      ])
        for (const [v] of A[k]) dazu(k + ': ' + name(k, v), () => mensch({ ...a, [k]: v }, g, 32));
    },
    epochen() {
      const jahre = [1300, 1570, 1720, 1830, 1890, 1940];
      for (const [estate, titel] of [
        ['peasant', 'Bauern'],
        ['burgher', 'Bürger'],
        ['gentry', 'Adel'],
      ])
        for (const g of ['m', 'w'])
          for (const j of jahre)
            dazu(j + ' ' + titel + ' ' + g, () => {
              historisch(j, estate, g);
              Object.assign(s.appearance, LEUTE[g === 'w' ? 0 : 1][0]);
              return bild(portrait(s.appearance, 35));
            });
      for (const j of jahre.slice(0, 5))
        dazu(j + ' Herrscher', () => {
          historisch(j, 'ruler', 'm');
          return bild(portrait(s.appearance, 35, histCrown26(s)));
        });
      normal();
    },
    kronen() {
      for (const [a, g] of LEUTE.slice(0, 2))
        for (const t of Object.keys(CROWNS32))
          dazu(CROWNS32[t] + ' ' + g, () => {
            crownTypeV32 = t;
            crownFemaleV32 = g === 'w';
            portraitSexV27 = g;
            try {
              return bild('<img alt="" src="' + paintPortraitV11(validAppearance(a, g), 32, 0, 0) + '">');
            } finally {
              crownTypeV32 = portraitSexV27 = null;
              crownFemaleV32 = false;
            }
          });
    },
    jahreszeiten() {
      for (const [estate, titel] of [
        [null, 'Studio'],
        ['peasant', 'Land'],
        ['burgher', 'Stube'],
        ['gentry', 'Saal'],
      ])
        for (const z of Object.keys(SEASONS34))
          dazu(titel + ', ' + SEASONS34[z], () => {
            seasonOverride34 = z;
            try {
              if (estate) historisch(1720, estate, 'w');
              else normal();
              Object.assign(s.appearance, LEUTE[0][0]);
              return bild(portrait(s.appearance, 35));
            } finally {
              seasonOverride34 = 'sommer';
            }
          });
      normal();
    },
    klein() {
      for (const [a, g] of LEUTE)
        for (const alter of [1, 4, 10, 18, 32, 50, 85]) dazu('', () => mensch(a, g, alter));
    },
    residenzen() {
      const arten = ['huette', 'buergerhaus', 'gutshaus', 'historismus', 'villa', 'wohnung', 'haus'];
      for (const c of CASTLE_TYPES26) if (!arten.includes(c.k)) arten.push(c.k);
      arten.forEach((k, i) => {
        const z = Object.keys(SEASONS34)[i % 4];
        dazu(k + ', ' + SEASONS34[z], () =>
          residenceSVG34(s, { kind: { k, n: k, b: [], town: [] }, season: z }),
        );
      });
      for (const z of Object.keys(SEASONS34))
        dazu('historismus, ' + SEASONS34[z], () =>
          residenceSVG34(s, {
            kind: { k: 'historismus', n: 'Schloss', b: [], town: ['strasse', 'bahnhof'] },
            season: z,
          }),
        );
    },
    ereignisse() {
      for (const [k] of EVENTKINDS34) dazu(k, () => eventArt34(k));
    },
    wappen() {
      CHARGE29.forEach(([ch, , n], i) => {
        const [c1, c2] = [
          ['rot', 'gold'],
          ['silber', 'schwarz'],
          ['blau', 'silber'],
          ['gold', 'rot'],
        ][i % 4];
        const a = { c1, c2, div: DIV29[i % DIV29.length][0], ch };
        dazu(n, () => armsSVG29(a, 110));
        dazu(n + ' klein', () => armsSVG29(a, 28));
      });
      for (const [lay, n] of FLAGLAY292)
        dazu(n, () => flagSVG292({ lay, c: ['schwarz', 'rot', 'gelb'], pat: 'none', items: [] }, 110));
    },
    symbole() {
      for (const [bg, fg, thema] of [
        ['#fff', '#172b2c', 'hell'],
        ['#202f39', '#edf5ef', 'dunkel'],
      ])
        for (const k of Object.keys(ICONS34))
          dazu(k + ' ' + thema, () => {
            const g = iconSVG34(k, '');
            return `<div style="background:${bg};color:${fg};padding:10px;display:flex;gap:8px;align-items:center"><span style="width:32px">${g}</span><span style="width:18px">${g}</span></div>`;
          });
    },
  };
  seasonOverride34 = 'sommer';
  normal();
  for (const g of gruppen) {
    if (!BAU[g]) continue;
    liste = aus[g] = [];
    BAU[g]();
  }
  return aus;
}

// Laufende Nummern in SVG-Kennungen gleichziehen, damit nur echte Änderungen zählen
const norm = (h) => h.replace(/\b(res34|ev34|armclip29_|flagpat292_|[a-z]+31_?)\d+/gi, '$1N');

async function zeichne(browser, dist, o) {
  const srv = await server(dist);
  const seite = await browser.newPage({ viewport: { width: 1200, height: 900 }, serviceWorkers: 'block' });
  const fehler = [];
  seite.on('pageerror', (e) => fehler.push(e.message));
  const adresse = 'http://127.0.0.1:' + srv.address().port + '/';
  await seite.goto(adresse, { waitUntil: 'load' });
  const daten = await seite.evaluate(kacheln, { gruppen: o.nur, raster: o.raster });
  return { seite, daten, fehler, adresse, zu: () => (srv.closeAllConnections?.(), srv.close()) };
}

async function bogen(seite, datei, titel, liste, { spalten, breite }) {
  await seite.evaluate(
    ({ titel, liste, spalten, breite }) => {
      document.querySelector('#bilderbogen')?.remove();
      const d = document.createElement('div');
      d.id = 'bilderbogen';
      d.style.cssText =
        'position:absolute;left:0;top:0;z-index:99999;background:#fff;color:#222;padding:14px;font:11px sans-serif;width:max-content';
      const esc = (t) => t.replace(/[&<]/g, (c) => (c === '&' ? '&amp;' : '&lt;'));
      d.innerHTML =
        '<style>#bilderbogen .portrait,#bilderbogen img{width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;display:block;border-radius:0}#bilderbogen svg{max-width:100%;display:block}</style>' +
        `<b style="font-size:15px">${esc(titel)}</b><div style="display:grid;gap:10px 8px;margin-top:10px;align-items:end;grid-template-columns:repeat(${spalten},${breite}px)">` +
        liste
          .map(
            (k) =>
              `<div>${k.fehler ? '<div style="background:#c00;color:#fff;padding:8px">' + esc(k.fehler) + '</div>' : k.html}<div>${esc(k.name)}</div></div>`,
          )
          .join('') +
        '</div>';
      document.body.append(d);
    },
    { titel, liste, spalten, breite },
  );
  await seite.evaluate(() =>
    Promise.all([...document.querySelectorAll('#bilderbogen img')].map((i) => i.decode().catch(() => {}))),
  );
  await seite.locator('#bilderbogen').screenshot({ path: datei, animations: 'disabled' });
  await seite.evaluate(() => document.querySelector('#bilderbogen').remove());
  console.log('Bild: ' + datei);
}

async function app(browser, adresse, aus, fehler) {
  for (const thema of ['light', 'dark']) {
    const seite = await browser.newPage({ viewport: { width: 393, height: 1500 }, serviceWorkers: 'block' });
    seite.on('pageerror', (e) => fehler.push('Startbildschirm: ' + e.message));
    await seite.goto(adresse, { waitUntil: 'load' });
    await seite.addStyleTag({ content: '.toast,.achievement-toast,.confetti34{display:none!important}' });
    await seite.evaluate((thema) => {
      seasonOverride34 = 'sommer';
      histCreating26 = { birth: 1685, estate: 'ruler', terr: 'wernigerode', house: 'Stolberg' };
      s = newLife({ name: 'Moritz Test', country: 'DE', city: 'W', cash: 0, age: 35, gender: 'm' });
      histCreating26 = null;
      ensureLife(s);
      s.event = null;
      s.eventQueue = [];
      forceClose();
      render();
      document.documentElement.dataset.theme = thema;
    }, thema);
    await seite.waitForTimeout(600);
    const datei = path.join(aus, 'app-' + (thema === 'dark' ? 'dunkel' : 'hell') + '.png');
    await seite.screenshot({ path: datei, animations: 'disabled' });
    console.log('Bild: ' + datei);
    await seite.close();
  }
}

(async () => {
  const o = argumente();
  fs.mkdirSync(o.aus, { recursive: true });
  const browser = await chromium.launch();
  let tmp = null,
    schlecht = 0;
  try {
    const neu = await zeichne(browser, path.join(WURZEL, 'dist'), o);
    for (const [g, liste] of Object.entries(neu.daten)) {
      for (const k of liste.filter((x) => x.fehler)) {
        schlecht++;
        console.log('FEHLER ' + g + ' / ' + k.name + ': ' + k.fehler);
      }
      await bogen(neu.seite, path.join(o.aus, g + '.png'), GRUPPEN[g].titel, liste, GRUPPEN[g]);
    }
    if (o.nur.includes('app')) await app(browser, neu.adresse, o.aus, neu.fehler);
    for (const f of new Set(neu.fehler)) {
      schlecht++;
      console.log('FEHLER auf der Seite: ' + f);
    }
    if (o.vergleich) {
      tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bilderbogen-'));
      const tar = execFileSync('git', ['-C', WURZEL, 'archive', o.vergleich, 'dist'], { maxBuffer: 1 << 28 });
      execFileSync('tar', ['-x', '-C', tmp], { input: tar });
      const alt = await zeichne(browser, path.join(tmp, 'dist'), o);
      for (const [g, liste] of Object.entries(neu.daten)) {
        const paare = [];
        liste.forEach((k, i) => {
          const v = alt.daten[g][i] || { name: k.name, html: '', fehler: 'gab es nicht' };
          if (norm(v.html) !== norm(k.html))
            paare.push({ ...v, name: 'vorher: ' + v.name }, { ...k, name: 'nachher: ' + k.name });
        });
        console.log(
          'Vergleich ' + g + ': ' + paare.length / 2 + ' von ' + liste.length + ' Kacheln geändert',
        );
        if (paare.length)
          await bogen(
            neu.seite,
            path.join(o.aus, 'vergleich-' + g + '.png'),
            GRUPPEN[g].titel + ': vorher / nachher',
            paare,
            {
              spalten: Math.max(2, Math.floor(GRUPPEN[g].spalten / 2) * 2),
              breite: GRUPPEN[g].breite,
            },
          );
      }
      alt.zu();
    }
    neu.zu();
  } finally {
    await browser.close();
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
  }
  process.exit(schlecht ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
