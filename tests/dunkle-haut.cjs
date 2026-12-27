// Version 36.4: Bei dunkler Haut zeichnen warme Lichtkanten Nase, Lippen und Falten nach.
const assert = require('assert');
const { device } = require('./hilfen/geraet.cjs');

const D = device(new Map());
D.run("seasonOverride34 = 'sommer'");
// Leinwand-Attrappe: schreibt jeden Zeichenbefehl samt Farben und Verläufen mit
const zeichne = (look, age = 30, sex = 'm') =>
  JSON.parse(
    D.run(`{const log=[];let tiefe=0;const g={addColorStop(o,f){log.push('stop'+f)}};
      const ctx=new Proxy({},{get:(t,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>g
        :typeof k==='string'&&/^[a-z]/i.test(k)?(...a)=>{if(k==='save')tiefe++;if(k==='restore')tiefe--;log.push(k+a.map(x=>typeof x==='number'?x.toFixed(3):'').join(','))}:undefined,
        set:(t,k,v)=>{if(typeof v==='string')log.push(k+v);return true}});
      const ce=document.createElement;
      document.createElement=(tag)=>tag==='canvas'?{width:0,height:0,getContext:()=>ctx,toDataURL:()=>'data:x'}:ce.call(document,tag);
      portraitSexV27='${sex}';
      try{paintPortraitV11(validAppearance(${JSON.stringify(look)},'${sex}'),${age},null,0)}
      finally{document.createElement=ce;portraitSexV27=null}
      JSON.stringify({tiefe,log:log.join(';')})}`),
  );
const hell = (h) => D.run(`lum33('${h}')`);
const licht = (h) => D.run(`mix33('${h}','#f0b48c',0.5)`);

const toene = JSON.parse(D.run('JSON.stringify(APPEARANCE.skin)'));
let dunkle = 0;
for (const [skin, name] of toene)
  for (const [age, sex] of [
    [1, 'w'],
    [10, 'm'],
    [30, 'w'],
    [30, 'm'],
    [85, 'm'],
  ]) {
    const z = zeichne({ skin, beard: 'none' }, age, sex),
      wo = name + ' ' + sex + ' ' + age;
    assert.equal(z.tiefe, 0, wo + ': save() und restore() passen zusammen');
    assert.ok(!/NaN|undefined/.test(z.log), wo + ': gültige Werte');
    assert.ok(z.log.includes(skin), wo + ': die gewählte Hautfarbe bleibt Grundton');
    // Nur dunkle Töne bekommen die Lichtkanten, helle bleiben, wie sie waren
    assert.equal(z.log.includes('strokeStyle' + licht(skin)), hell(skin) < 98, wo + ': Lichtkanten');
    if (hell(skin) < 98) dunkle++;
  }
assert.equal(dunkle, 15, 'Kastanie, Tief und Espresso');

// Dunkler Bart hebt sich von dunkler Haut ab, auf heller Haut und bei hellem Bart bleibt die Wahl unverändert
const bart = (skin, beardColor) => zeichne({ skin, beard: 'full', beardColor, hair: '#e9c950' }).log;
assert.ok(bart('#f5d2b6', '#261f22').includes('stop#261f22'), 'helle Haut: Bartfarbe wie gewählt');
assert.ok(!bart('#3d2922', '#261f22').includes('stop#261f22'), 'dunkle Haut: Bart dunkler');
assert.ok(bart('#3d2922', '#e9c950').includes('stop#e9c950'), 'heller Bart bleibt');
console.log(
  'PASS Dunkle Haut: Lichtkanten nur bei dunklen Tönen, Bart hebt sich ab, helle Töne unverändert.',
);
