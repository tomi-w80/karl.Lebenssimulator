// Version 36: Fernseher-Modus – Erkennung, Einstellung, Vergrößerung und Tasten der Fernbedienung
// (Das Bewegen mit den Pfeiltasten braucht echte Bildschirmpositionen: werkzeuge/fernseher-pruefen.cjs.)
const assert = require('assert');
const { device } = require('./hilfen/geraet.cjs');

const D = device();
const run = (c) => D.run('{' + c + '\n}');
const UA_TV =
  'Mozilla/5.0 (Linux; Android 12; BRAVIA 4K VH2) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36';
const key = (k, code = 0) => `tvKey35({key:'${k}',keyCode:${code},preventDefault(){},stopPropagation(){}})`;

// --- Erkennung und Einstellung ---
assert.equal(D.run('tvActive35()'), false, 'normaler Browser: aus');
for (const ua of [
  UA_TV,
  'Mozilla/5.0 (SMART-TV; Linux; Tizen 6.0) AppleWebKit/537.36',
  'Mozilla/5.0 (Web0S; Linux/SmartTV)',
  'Mozilla/5.0 (Linux; Android 9; AFTMM Build/PS7233)',
]) {
  D.ctx.navigator.userAgent = ua;
  assert.equal(D.run('tvDetected35()'), true, 'erkannt: ' + ua);
}
D.ctx.navigator.userAgent =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36';
assert.equal(D.run('tvDetected35()'), false, 'Handy ist kein Fernseher');
D.ctx.navigator.userAgent = UA_TV;
assert.equal(D.run('tvActive35()'), true, 'Fernseher: automatisch an');
run("tvSet35('off')");
assert.equal(D.storage.get('lebensmanager-tv'), 'off');
assert.equal(D.run('tvActive35()'), false, 'von Hand aus');
D.ctx.navigator.userAgent = '';
run("tvSet35('on')");
assert.equal(D.run('tvActive35()'), true, 'von Hand an, auch ohne Fernseher');
assert.match(D.toasts.at(-1), /Pfeiltasten/);
run("tvSet35('auto')");
assert.equal(D.storage.has('lebensmanager-tv'), false, 'automatisch = kein Eintrag');
assert.equal(D.run('tvActive35()'), false);

// --- Vergrößerung für große Bildschirme ---
run("tvSet35('on')");
for (const [w, z] of [
  [1920, '1.92'],
  [1280, '1.28'],
  [3840, '2.4'],
  [960, ''],
]) {
  D.ctx.innerWidth = w;
  run('tvApply35()');
  assert.equal(D.run('document.documentElement.style.zoom'), z, 'Breite ' + w);
}
D.ctx.innerWidth = 1920;
run("tvSet35('off')");
assert.equal(D.run('document.documentElement.style.zoom'), '', 'aus: keine Vergrößerung');
run("tvSet35('on')");

// --- Einstellungen enthalten den Schalter ---
run('settingsModal()');
const m = D.node('#dialogs .modal').innerHTML;
assert.match(m, /id="tv35mode"[\s\S]*value="on" selected/, 'Schalter mit aktueller Auswahl');
assert.equal((m.match(/tv35mode/g) || []).length, 2, 'nur einmal eingefügt (id + for)');
run('settingsModal()');
assert.equal(
  (D.node('#dialogs .modal').innerHTML.match(/id="tv35mode"/g) || []).length,
  1,
  'kein doppelter Schalter',
);

// --- Tasten der Fernbedienung ---
run(
  "s=newLife({name:'Anna Berger',country:'DE',city:'Berlin',cash:0,age:30,gender:'w'});s.event=null;s.eventQueue=[];ensureLife(s);forceClose();go('home')",
);
run('document.documentElement.classList.contains=(c)=>c==="tv35"');
// Zurück schließt den Dialog
run('achievementsModal()');
assert.ok(D.dialog().length > 20);
run(key('GoBack'));
assert.equal(D.dialog(), '', 'Zurück schließt den Dialog');
// Samsung (10009) und LG (461)
for (const code of [10009, 461]) {
  run('achievementsModal()');
  run(key('Unidentified', code));
  assert.equal(D.dialog(), '', 'Zurück-Taste ' + code);
}
// Gesperrter Dialog (Pflicht-Entscheidung) bleibt offen
run("modal('Entscheidung','<p>x</p>',{locked:true})");
run(key('Escape'));
assert.ok(D.dialog().length > 20, 'gesperrter Dialog bleibt');
run('forceClose()');
// Ohne Dialog: Zurück führt zur Startseite
run("go('money')");
run(key('BrowserBack'));
assert.equal(D.run('view'), 'home');
// Play/Pause: ein Jahr älter (nicht bei offenem Dialog)
const age = D.run('s.age');
run(key('MediaPlayPause'));
assert.equal(D.run('s.age'), age + 1, 'Play: ein Jahr älter');
run('forceClose(); s.event=null; s.eventQueue=[]; achievementsModal()');
run(key('Unidentified', 415));
assert.equal(D.run('s.age'), age + 1, 'mit offenem Dialog kein Jahr');
run('forceClose()');
// Pfeiltasten ohne Bildschirm stürzen nicht ab
run(key('ArrowDown'));
// Ausgeschaltet: Tasten werden nicht abgefangen
run('document.documentElement.classList.contains=()=>false; achievementsModal()');
run(key('GoBack'));
assert.ok(D.dialog().length > 20, 'aus: keine Wirkung');

console.log('PASS: Version 36 – Fernseher-Modus.');
