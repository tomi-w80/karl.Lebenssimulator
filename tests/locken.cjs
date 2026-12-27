// Version 36.2: Wellig, Lockig und Dichte Locken neu gezeichnet; unter der Perücke liegen sie flach an.
const assert = require('assert');
const { device } = require('./hilfen/geraet.cjs');

const D = device(new Map());
D.run("seasonOverride34 = 'sommer'");
// Leinwand-Attrappe: schreibt jeden Zeichenbefehl mit
const zeichne = (look, age = 30, sex = 'w') =>
  JSON.parse(
    D.run(`{const log=[];let tiefe=0;const g={addColorStop(){}};
      const ctx=new Proxy({},{get:(t,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>g
        :typeof k==='string'&&/^[a-z]/i.test(k)?(...a)=>{if(k==='save')tiefe++;if(k==='restore')tiefe--;log.push(k+a.map(x=>typeof x==='number'?x.toFixed(3):'').join(','))}:undefined,
        set:(t,k,v)=>{if(typeof v==='string')log.push(k+v);return true}});
      const ce=document.createElement;
      document.createElement=(tag)=>tag==='canvas'?{width:0,height:0,getContext:()=>ctx,toDataURL:()=>'data:x'}:ce.call(document,tag);
      portraitSexV27='${sex}';
      try{paintPortraitV11({...validAppearance(${JSON.stringify(look)},'${sex}'),wig:${JSON.stringify(look.wig || 'auto')}},${age},null,0)}
      finally{document.createElement=ce;portraitSexV27=null;portraitDressV27=null;portraitEstateV32=null}
      JSON.stringify({tiefe,n:log.length,log:log.join(';')})}`),
  );

const LOCKEN = ['wavy', 'curl', 'afro'];
for (const styles of LOCKEN) {
  for (const age of [4, 10, 30, 85]) {
    const z = zeichne({ styles }, age);
    assert.equal(z.tiefe, 0, styles + ' ' + age + ': save() und restore() passen zusammen');
    assert.equal(
      z.log,
      zeichne({ styles }, age).log,
      styles + ' ' + age + ': gleiches Aussehen, gleiches Bild',
    );
    assert.ok(z.n < 12000, styles + ': nicht zu aufwendig (' + z.n + ' Befehle)');
    assert.ok(!/NaN|undefined/.test(z.log), styles + ' ' + age + ': gültige Werte');
  }
  // Perücke: Locken liegen flach an wie „Sehr kurz“, Frauen und Kinder tragen keine
  assert.equal(
    zeichne({ styles, wig: 'on' }, 30, 'm').n,
    zeichne({ styles: 'buzz', wig: 'on' }, 30, 'm').n,
    styles + ' unter der Perücke wie „Sehr kurz“',
  );
  assert.notEqual(zeichne({ styles, wig: 'none' }, 30, 'm').n, zeichne({ styles: 'buzz' }, 30, 'm').n);
}
assert.equal(D.run("wigWorn33({wig:'on'},30,false)"), true);
assert.equal(D.run("wigWorn33({wig:'on'},30,true)"), false);
assert.equal(D.run("wigWorn33({wig:'on'},10,false)"), false);
assert.equal(D.run("wigWorn33({wig:'auto'},30,false)"), false, 'Gegenwart: keine Perücke');
// Die drei Frisuren unterscheiden sich
assert.equal(new Set(LOCKEN.map((styles) => zeichne({ styles }).n)).size, 3);

console.log('PASS: Locken und Wellen – Zeichnung, Wiederholbarkeit, Perücke.');
