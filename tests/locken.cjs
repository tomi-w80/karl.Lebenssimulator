// Version 36.2: Wellig, Lockig und Dichte Locken neu gezeichnet. Version 36.3: Perücke verdeckt das eigene Haar.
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
  assert.equal(
    zeichne({ styles, wig: 'on' }, 30, 'm').n,
    zeichne({ styles: 'buzz', wig: 'on' }, 30, 'm').n,
    styles + ': unter der Perücke nichts vom eigenen Haar',
  );
  assert.notEqual(zeichne({ styles, wig: 'none' }, 30, 'm').n, zeichne({ styles: 'buzz' }, 30, 'm').n);
}
// Wer trägt eine Perücke?
const traegt = (a, age = 30, sex = "'m'") =>
  D.run(`{portraitSexV27=${sex};const r=wigWorn33(${JSON.stringify(a)},${age});portraitSexV27=null;r}`);
assert.equal(traegt({ wig: 'on' }), true);
assert.equal(traegt({ wig: 'on' }, 30, "'w'"), false, 'Frauen nicht');
assert.equal(traegt({ wig: 'on' }, 10), false, 'Kinder nicht');
assert.equal(traegt({ wig: 'auto' }), false, 'Gegenwart: keine Perücke');
assert.equal(traegt({ wig: 'on', styles: 'long' }, 30, 'null'), false, 'Geschlecht aus der Frisur');
assert.equal(traegt({ wig: 'on', styles: 'bun' }, 30, 'null'), true, 'wie in Modul 78');
{
  // Oberteil und Seitenlocken erscheinen immer zusammen; jede Frisur ergibt dasselbe Bild
  const mit = zeichne({ styles: 'short', wig: 'on' }, 30, 'm');
  assert.equal(mit.tiefe, 0);
  assert.ok(!/NaN|undefined/.test(mit.log), 'Perücke: gültige Werte');
  assert.ok((mit.log.match(/#ece7dc/g) || []).length >= 2, 'gepudert');
  for (const styles of JSON.parse(D.run('JSON.stringify(APPEARANCE.styles.map(x=>x[0]))')))
    if (!/long|bob|wavy|braids|ponytail|curl/.test(styles))
      assert.equal(zeichne({ styles, wig: 'on' }, 30, 'm').n, mit.n, styles + ' unter der Perücke');
}
// Die drei Frisuren unterscheiden sich
assert.equal(new Set(LOCKEN.map((styles) => zeichne({ styles }).n)).size, 3);

console.log('PASS: Locken und Wellen – Zeichnung, Wiederholbarkeit, Perücke.');
