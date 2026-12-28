// Version 36.6: Strubbelig, Zopf, Seitenscheitel und Undercut neu gezeichnet.
const assert = require('assert');
const { device } = require('./hilfen/geraet.cjs');

const D = device(new Map());
D.run("seasonOverride34 = 'sommer'");
// Leinwand-Attrappe: schreibt jeden Zeichenbefehl samt Farben und Verläufen mit
const zeichne = (look, age = 30, sex = 'm', rang = null) =>
  JSON.parse(
    D.run(`{const log=[];let tiefe=0;const g={addColorStop(o,f){log.push('stop'+f)}};
      const ctx=new Proxy({},{get:(t,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>g
        :typeof k==='string'&&/^[a-z]/i.test(k)?(...a)=>{if(k==='save')tiefe++;if(k==='restore')tiefe--;log.push(k+a.map(x=>typeof x==='number'?x.toFixed(3):'').join(','))}:undefined,
        set:(t,k,v)=>{if(typeof v==='string')log.push(k+v);return true}});
      const ce=document.createElement;
      document.createElement=(tag)=>tag==='canvas'?{width:0,height:0,getContext:()=>ctx,toDataURL:()=>'data:x'}:ce.call(document,tag);
      portraitSexV27='${sex}';
      try{paintPortraitV11(validAppearance(${JSON.stringify(look)},'${sex}'),${age},${rang},0)}
      finally{document.createElement=ce;portraitSexV27=null}
      JSON.stringify({tiefe,log:log.join(';')})}`),
  );

const NEU = ['spiky', 'ponytail', 'swept', 'undercut'];
for (const styles of NEU)
  for (const hair of ['#f0dbab', '#261f22'])
    for (const age of [2, 10, 30, 85]) {
      const z = zeichne({ styles, hair }, age),
        wo = styles + ' ' + hair + ' ' + age;
      assert.equal(z.tiefe, 0, wo + ': save() und restore() passen zusammen');
      assert.ok(!/NaN|undefined/.test(z.log), wo + ': gültige Werte');
      assert.equal(z.log, zeichne({ styles, hair }, age).log, wo + ': gleiches Aussehen, gleiches Bild');
      assert.ok(z.log.split(';').length < 12000, wo + ': nicht zu aufwendig');
    }
// Vier verschiedene Bilder
assert.equal(new Set(NEU.map((styles) => zeichne({ styles }).log)).size, 4);

// Zopf: Haargummi (gedrehte Ellipse 6,5 × 9,5), unter der Krone nicht; Männer und Frauen
const gummi = (rang) =>
  (zeichne({ styles: 'ponytail' }, 30, 'w', rang).log.match(/,6\.500,9\.500,0\.750,/g) || []).length;
assert.equal(gummi(null), 1, 'Haargummi');
assert.equal(gummi(0), 0, 'unter der Krone kein Haargummi');
// Strubbelig: unter der Krone ragt der Haarkranz nicht heraus
const striche = (rang) =>
  (zeichne({ styles: 'spiky' }, 30, 'm', rang).log.match(/quadraticCurveTo/g) || []).length;
assert.ok(striche(null) - striche(0) >= 15 * 6, 'Krone: Haar liegt an');
console.log('PASS Schnitte: Strubbelig, Zopf, Seitenscheitel und Undercut, auch unter der Krone.');
