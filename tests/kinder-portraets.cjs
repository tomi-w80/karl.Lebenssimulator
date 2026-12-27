// Version 36.1: Kinder haben im Porträt eigene Proportionen, ab 14 Jahren bleibt alles beim Alten.
const assert = require('assert');
const { device } = require('./hilfen/geraet.cjs');

const D = device(new Map());
D.run("seasonOverride34 = 'sommer'");
// Leinwand-Attrappe: merkt sich Maßstäbe, offene save() und die Ellipsen (Augen, Wangen …)
const zeichne = (age, extra = '{}') =>
  JSON.parse(
    D.run(`{const log={scales:[],tiefe:0,min:0,clips:[]};const g={addColorStop(){}};
      const ctx=new Proxy({},{get:(t,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>g
        :k==='scale'?(x,y)=>{log.scales.push([x,y])}
        :k==='save'?()=>{log.tiefe++}
        :k==='restore'?()=>{log.tiefe--;log.min=Math.min(log.min,log.tiefe)}
        :k==='clip'?(r)=>{log.clips.push(r||'')}
        :typeof k==='string'&&/^[a-z]/i.test(k)?()=>{}:undefined,set:()=>true});
      const ce=document.createElement;
      document.createElement=(tag)=>tag==='canvas'?{width:0,height:0,getContext:()=>ctx,toDataURL:()=>'data:x'}:ce.call(document,tag);
      try{paintPortraitV11(validAppearance(${extra},'w'),${age},null,0)}finally{document.createElement=ce}
      JSON.stringify(log)}`),
  );

for (const age of [0, 4, 10, 18, 32, 85]) {
  const z = zeichne(age);
  assert.equal(z.tiefe, 0, age + ' Jahre: jedes save() hat sein restore()');
  assert.equal(z.min, 0, age + ' Jahre: kein restore() zu viel');
  const koerper = z.scales.filter(([x, y]) => x < 0.9 && x > 0.5 && y < 0.9);
  if (age < 14) {
    assert.ok(koerper.length >= 2, age + ' Jahre: kleinerer Körper, auch für die Kleidung');
    assert.ok(z.clips.includes('evenodd'), age + ' Jahre: Kragen verdeckt das Kinn nicht');
  } else {
    assert.equal(z.scales.length, 1, age + ' Jahre: Erwachsene unverändert, nur der Bildmaßstab');
    assert.ok(!z.clips.includes('evenodd'));
  }
}
// Je jünger, desto schmaler die Schultern
const breite = (age) => Math.min(...zeichne(age).scales.map((x) => x[0]));
assert.ok(breite(0) < breite(4) && breite(4) < breite(10) && breite(10) < 1);
// Alle Frisuren und Gesichtsformen lassen sich für jedes Kindesalter zeichnen
for (const age of [0, 4, 10])
  for (const [k, werte] of JSON.parse(
    D.run(
      "JSON.stringify(['styles','face','nose','mouth','glasses','details'].map(k=>[k,APPEARANCE[k].map(x=>x[0])]))",
    ),
  ))
    for (const v of werte)
      assert.equal(zeichne(age, JSON.stringify({ [k]: v })).tiefe, 0, age + ' ' + k + ' ' + v);

console.log('PASS: Kinderporträts – eigene Proportionen, Erwachsene unverändert.');
