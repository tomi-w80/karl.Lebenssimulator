// Prüft den Fernseher-Modus in einem echten Browser (Full-HD-Fernseher, Fernbedienung = Pfeiltasten).
// Nutzung (braucht Playwright mit Chromium und den laufenden Server):
//   PORT=8768 node server/server.js &
//   URL=http://127.0.0.1:8768/ node werkzeuge/fernseher-pruefen.cjs
const assert = require('assert');
const { chromium } = require('playwright');
const UA =
  'Mozilla/5.0 (Linux; Android 12; BRAVIA 4K VH2) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1920, height: 1080 }, userAgent: UA })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(process.env.URL || 'http://127.0.0.1:8768/');
  await p.waitForTimeout(1200);
  const active = () =>
    p.evaluate(() => {
      const a = document.activeElement;
      return {
        onclick: a?.getAttribute('onclick') || '',
        inForm: !!a?.closest('.setup-form'),
        inDialog: !!a?.closest('#dialogs'),
      };
    });
  const press = async (k, n = 1) => {
    for (let i = 0; i < n; i++) {
      await p.keyboard.press(k);
      await p.waitForTimeout(120);
    }
  };
  assert.ok(await p.evaluate(() => document.documentElement.classList.contains('tv35')), 'Fernseher erkannt');
  assert.equal(await p.evaluate(() => document.documentElement.style.zoom), '1.92', 'vergrößert');
  assert.ok((await active()).inForm, 'Start: im Formular „Neues Leben“');
  await p.evaluate(() => {
    s = newLife({ name: 'Anna Berger', country: 'DE', city: 'Berlin', cash: 0, age: 35, gender: 'w' });
    ensureLife(s);
    s.event = null;
    s.eventQueue = [];
    save();
    forceClose();
    go('home');
    document.activeElement?.blur();
  });
  await p.waitForTimeout(300);
  await press('ArrowDown');
  assert.ok(
    await p.evaluate(() => !!document.activeElement?.closest('#gameContent')),
    'Startseite: Fokus im Inhalt',
  );
  // Nach links in die Seitenleiste und zu „Vermögen“
  await press('ArrowLeft', 4);
  assert.match((await active()).onclick, /^go\(/, 'Seitenleiste erreicht');
  // In der Seitenleiste nach oben bis „Vermögen“ (Links landet auf dem Eintrag in gleicher Höhe)
  for (let i = 0; i < 8 && !/go\('money'/.test((await active()).onclick); i++) await press('ArrowUp');
  assert.match((await active()).onclick, /go\('money'/);
  await press('Enter');
  assert.equal(await p.evaluate(() => view), 'money', 'OK öffnet Vermögen');
  await press('ArrowRight');
  const opener = (await active()).onclick;
  await press('Enter');
  await p.waitForTimeout(200);
  assert.ok((await active()).inDialog, 'Dialog: Fokus im Dialog');
  await press('Escape');
  assert.equal(await p.evaluate(() => document.querySelector('#dialogs').innerHTML), '', 'Zurück schließt');
  assert.equal((await active()).onclick, opener, 'Fokus zurück auf dem öffnenden Knopf');
  await press('Escape');
  assert.equal(await p.evaluate(() => view), 'home', 'Zurück: Startseite');
  const age = await p.evaluate(() => s.age);
  await press('MediaPlayPause');
  assert.equal(await p.evaluate(() => s.age), age + 1, 'Play: ein Jahr älter');
  assert.deepEqual(errs, [], 'keine Fehlermeldungen');
  console.log('PASS: Fernseher-Modus im Browser.');
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
