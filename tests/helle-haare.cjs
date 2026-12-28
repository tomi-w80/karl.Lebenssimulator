// Version 36.5: Helles glattes Haar mit warmen Schatten, lange Strähnen verdecken die Ohren.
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

// deepen33 macht dunkler und satter, Grau bleibt grau
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const satt = (h) => 1 - Math.min(...rgb(h)) / Math.max(...rgb(h));
const tief = (h) => D.run(`deepen33('${h}',2.7)`);
for (const h of ['#f0dbab', '#e9c950', '#d27a9f']) {
  assert.match(tief(h), /^#[0-9a-f]{6}$/);
  assert.ok(D.run(`lum33('${tief(h)}')<lum33('${h}')`), h + ' wird dunkler');
  assert.ok(satt(tief(h)) > satt(h), h + ' wird satter');
}
assert.equal(new Set(rgb(tief('#a6a6a6'))).size, 1, 'Grau bleibt neutral');
assert.equal(tief('#000000'), '#000000');
assert.equal(tief('#ffffff'), '#ffffff');

const grau = (h) => D.run(`shadeV11('${h}',-0.5)`);
const LANG = ['long', 'bob', 'braids'];
for (const styles of ['short', 'swept', 'spiky', 'fringe', 'buzz', 'bun', 'undercut', 'ponytail', ...LANG]) {
  for (const hair of ['#f0dbab', '#261f22'])
    for (const age of [4, 10, 30]) {
      const z = zeichne({ styles, hair, beard: 'none' }, age, 'w'),
        wo = styles + ' ' + hair + ' ' + age;
      assert.equal(z.tiefe, 0, wo + ': save() und restore() passen zusammen');
      assert.ok(!/NaN|undefined/.test(z.log), wo + ': gültige Werte');
      // Der graue Schattenton kommt nur noch bei dunklem Haar vor
      assert.equal(z.log.includes(grau(hair)), hair === '#261f22', wo + ': Schattenton');
    }
}
// Ohren: Umriss-Ellipse 9,5 × 17
const ohren = (styles) => (zeichne({ styles }, 30, 'w').log.match(/,9\.500,17\.000,/g) || []).length;
for (const styles of LANG) assert.equal(ohren(styles), 0, styles + ' verdeckt die Ohren');
for (const styles of ['short', 'bun', 'wavy', 'ponytail'])
  assert.equal(ohren(styles), 2, styles + ' zeigt die Ohren');
console.log('PASS Helle Haare: warme Schatten, dunkles Haar wie bisher, lange Haare verdecken die Ohren.');
