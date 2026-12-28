---
name: spielgrafik
description: Grafik des Lebenssimulators verbessern oder erweitern – Porträts (Gesichter, Frisuren, Bärte, Kleidung nach Epoche, Kronen, Perücken, Hintergründe), Wappen, Flaggen, Residenz- und Ereignisbilder, Menüsymbole, Jahreszeiten und Animationen. Immer verwenden, wenn etwas gezeichnet, gemalt, schöner, realistischer oder moderner aussehen soll oder ein Bild im Spiel falsch wirkt, auch wenn nur „Optik“, „Aussehen“ oder „Bilder“ gesagt wird. Bringt ein Werkzeug mit, das alle Bilder im echten Browser zeichnet und vorher/nachher vergleicht.
---

# Spielgrafik

Alle Bilder entstehen im Code: Porträts auf einer Canvas, alles andere als SVG-Text. Es gibt keine Bilddateien,
keine Grafikbibliothek und keinen Build-Schritt. Das soll so bleiben, denn das Spiel läuft offline auf dem Handy.
Der allgemeine Aufbau steht in `ARCHITEKTUR.md`.

## Ablauf

1. **Vorher ansehen.** Passende Gruppen zeichnen und die PNGs mit Read öffnen. Erst beschreiben, was konkret stört,
   dann ändern.
2. **Eine Sache ändern.** Zum Beispiel nur die welligen Haare, nicht gleichzeitig Augen und Licht. Sonst ist nicht zu
   erkennen, was geholfen hat.
3. **Vergleichen.** Mit `--vergleich HEAD` neu zeichnen und `vergleich-<gruppe>.png` ansehen. Die gemeldete Zahl der
   geänderten Kacheln muss zur Absicht passen: Eine neue Frisur darf keine anderen Frisuren verändern.
4. **Wiederholen,** bis es bei großer und kleiner Darstellung stimmt. Der erste Entwurf ist selten gut genug.
5. **Abschließen** (siehe unten) und dem Nutzer das Vergleichsbild schicken. Über Geschmack entscheidet der Nutzer.

```bash
node .claude/skills/spielgrafik/scripts/bilderbogen.cjs --aus <Scratchpad>/bogen --nur frisuren,klein --vergleich HEAD
```

| Gruppe | Zeigt |
| --- | --- |
| `kinder` | Säugling, 4 und 10 Jahre mit allen Frisuren, Gesichtsformen, Epochen und Kronen |
| `locken` | Wellig, Lockig, Dichte Locken in allen Farben, Altern, mit Krone, Brille, Perücke |
| `peruecken` | Barockperücke ungepudert und gepudert, mit Krone, Brille, Bart, verschiedenen Frisuren darunter |
| `schnitte` | Strubbelig, Zopf, Seitenscheitel, Undercut mit Farben, Alter, Krone, Epoche |
| `haarfarben` | glatte Frisuren in allen Haarfarben, helles Haar in allen Schnitten und Altersstufen |
| `haut` | alle zwölf Hauttöne; die drei dunkelsten mit Alter, Bart, Brille, Mundformen |
| `gesichter`, `merkmale`, `frisuren` | Alter, Haut- und Haartöne, Bärte, Brillen, Gesichtsformen, alle Frisuren |
| `epochen`, `kronen`, `jahreszeiten` | Kleidung nach Jahr und Stand, Rangkronen, Hintergründe |
| `klein` | Porträts mit 48 px wie in Listen |
| `residenzen`, `ereignisse` | Gebäude und Ereignisbilder |
| `wappen`, `symbole` | Wappen (groß und klein), Flaggen, Menüsymbole hell und dunkel |
| `app` | Startbildschirm am Handy, hell und dunkel |

Ohne `--nur` werden alle Gruppen gezeichnet (rund 10 Sekunden). `--raster` blendet die Hilfslinien der Porträts ein,
`--breite 288` zeigt Porträts in voller Größe.
Zeilen mit `FEHLER` und Ende-Code 1 heißen: Etwas ließ sich nicht zeichnen. `portrait()` fängt Zeichenfehler ab und
zeigt still das alte CSS-Porträt; im Spiel fällt das kaum auf, hier wird es gemeldet.
Der Vergleich betrachtet das erzeugte Bild oder SVG. Reine Änderungen in `style.css` zählt er nicht, dafür die Bilder
selbst ansehen. Neue Bildarten als Gruppe in `bilderbogen.cjs` ergänzen.

## Wo was gezeichnet wird

| Bild | Datei in `dist/js/` | Einstieg |
| --- | --- | --- |
| Porträt (Standard) | `79-portraets-v33.js` | `paintPortraitV11`, `portraitScene33` (Hintergrund), `wig32` |
| Porträt „Klassisch“ | `16-portraits.js` | erste Fassung von `paintPortraitV11`, `portrait` mit Bildspeicher |
| Falten, Kleidung nach Epoche | `48-optik.js` | `portraitExtrasV27`, `DRESS27` |
| Stand, Bauernkleidung, Bärte | `78-portraets-epoche.js` | `peasantDress32`, `chain32`, `ERA_BEARDS32` |
| Kronen | `77-kronen-flaggen-haare.js` | `drawCrown32` |
| Auswahl im Editor | `11-aussehen.js`, `16-portraits.js` | `APPEARANCE`, `validAppearance` |
| Wappen | `63-…`, `65-…`, `76-grafik.js`, Figuren in `75-wappenbilder-daten.js` | `armsSVG29`, `chargeSVG31` |
| Flaggen | `65-…`, `77-…`, `80-flaggen-v33.js` | `flagSVG292`, `flagField292` |
| Residenz, Ereignisse, Animationen | `81-bilder-v34.js` | `residenceSVG34`, `eventArt34`, `anim34` |
| Menüsymbole | `84-symbole-klaenge.js` | `ICONS34`, `iconSVG34` |

Viele Funktionen werden in späteren Dateien erweitert (`const xBase = x; x = function …`). Vor einer Änderung mit
`grep -n "name = function\|function name" dist/js/*.js` prüfen, welche Fassung zuletzt gilt.

## Feste Regeln für Porträts

**Geometrie nicht verschieben.** Gezeichnet wird in 220 × 220 Einheiten, Mitte x = 110. Augen y ≈ 96,
Kinn y ≈ 174, Schultern ab y ≈ 177, Scheitel y ≈ 25, Kronenband y ≈ 50. Kronen, Perücken, Kragen,
Falten und Brillen aus fünf Dateien verlassen sich darauf. Muss sich etwas verschieben, alle mitziehen und
`epochen`, `kronen` und `merkmale` prüfen.

**Kinder bis 13 Jahre** haben eigene Maße im Objekt `K` in `79-portraets-v33.js`, eines je Stufe (0, 4, 10). Kopf und
Krone werden zwischen `inHead()` und `leave()` gezeichnet, Körper und Epochenkleidung zwischen `inBody()` und `leave()`.
So passen Teile mit festen Koordinaten auch bei Kindern. Für Erwachsene ist `K` leer und nichts wird verschoben. Nach
Änderungen immer die Gruppe `kinder` ansehen.

**Die Perücke hat drei Ebenen:** `wigBack33` hinter dem Kopf, `wigTop33` vor der Krone, `wig32` mit den Locken über der
Kleidung. `wigWorn33` muss dieselben Bedingungen haben wie `portraitExtrasV27` in `78-portraets-epoche.js`.

**Neue Schnitte:** Vorbild ist der Block „Schnitte mit eigenem Haaransatz“: `lay` malt die Form mit Schatten, `comb`
zieht Strähnen darin. Bei `crowned` nichts über den Kopf hinausragen lassen.

**Helles Haar:** Für glatte Frisuren `hShade` und `hFall` statt `hDark` und `hMid` nehmen, sonst vergraut Blond.
`shadeV11` mit negativem Wert macht helle Farben grau, `deepen33` macht sie dunkler und satter.

**Dunkle Haut:** `dusk` (0 bis 1) steuert warme Lichter, Lichtkanten (`sGlow`), Lippen, Bart und Brauen. Neue
Gesichtsteile nie nur mit `sDeep` zeichnen, sonst verschwinden sie auf dunkler Haut. Immer mit `--nur haut` prüfen.

**Reihenfolge der Ebenen:** Hintergrund → Haare hinten → Körper → Hals → Ohren → Gesicht → Augen → Nase → Bart → Mund →
Schnurrbart → Haare vorne → Brille → Krone → Epochenkleidung und Falten → warmer Farbton.

**Gleiches Aussehen, gleiches Bild.** Kein `Math.random()` und keine Uhrzeit beim Zeichnen, sondern der vorhandene
Zufall `r()` mit Startwert aus dem Aussehen. Ein zusätzlicher Aufruf von `r()` verändert alles, was danach gezeichnet
wird. Für neue Details deshalb einen eigenen Startwert nehmen (Vorbild: `r2` bei den Jahreszeiten).

**Bildspeicher beachten.** Bilder werden nach Aussehen, Altersstufe, Rang und `portraitKeyV27()` gespeichert. Hängt ein
Bild von etwas Neuem ab, gehört das in diesen Schlüssel, sonst erscheint das falsche Bild. Gezeichnet wird nur in den
Altersstufen 0, 4, 10, 18, 32, 50, 70 und 85.

**Der klassische Stil bleibt,** wie er ist. Er ist eine Einstellung für Spieler, die ihn bevorzugen.

**Spielstände bleiben gültig.** Schlüssel in `APPEARANCE` nie umbenennen oder entfernen, nur neue anhängen. Manche
Listen werden mit `% länge` auf Personen verteilt: Neue Einträge können dort das Aussehen bestehender Figuren ändern.

## Malstil

Vorbild ist ein ruhiges, weich gemaltes Ölporträt, leicht stilisiert, nicht fotorealistisch und kein Comic.

- **Licht von links oben**, überall. Schatten rechts, unter Kinn, Nase und Haaransatz.
- **Formen aus Verläufen**, nicht aus Umrissen. Drei bis vier Töne je Fläche: Schatten, Grundton, Licht, kleiner Glanz.
- **Schattentöne** aus der Grundfarbe ableiten (`shadeV11`, `mix33`, `alpha33`), nicht Schwarz darüberlegen. So
  funktionieren alle 12 Hauttöne und 18 Haarfarben.
- **Haare** zuerst als geschlossene Masse, dann wenige Strähnen und ein Glanzband. Einzelne gleich große Kreise in einer
  Reihe wirken wie eine Perlenkette. Vorbild für Locken ist `ringlet`, für fließende Strähnen `wavePanel` (Strähnen
  laufen zwischen Außen- und Innenkante mit). Bei hellem Haar `curlDark` statt `hDark` für Schatten nehmen.
- **Leichte Unregelmäßigkeit** statt perfekter Spiegelung bei Strähnen, Falten und Stoff.
- **Epochen:** Kleidung muss zu Jahr und Stand passen. Grundlage sind `DRESS27` und die Beschreibungen am Dateianfang.
- **SVG-Szenen** haben einfache, klare Flächen mit Verlauf und einem deutlichen Hauptmotiv. Farben je Jahreszeit aus
  `SEASONPAL34`.
- **Wappen:** Metall (Gold, Silber) auf Farbe und umgekehrt, siehe `chargeTinct31`.
- **Menüsymbole:** 24 × 24, nur Striche mit `currentColor`, Strichstärke 1.8, bei 18 px noch erkennbar.

## Worauf beim Ansehen achten

- Dunkelste und hellste Hauttöne: Sind Nase, Lippen und Augen noch erkennbar?
- Weiße, blonde und schwarze Haare: Wirken Strähnen zu hart oder verschwinden sie?
- Ragt etwas heraus, gibt es Lücken zwischen Haar und Kopf, schneiden Haare Ohren, Brille oder Krone?
- Wirkt ein Kind wie ein Kind und ein alter Mensch alt, ohne dass die Haarfarbe allein das zeigt?
- Ist das Bild mit 48 px noch lesbar? Dort sehen Spieler die meisten Porträts.
- Hell und dunkel: Passt das Bild in beide Farbschemata?

Bekannte Schwächen (Stand Version 36.6), gute nächste Verbesserungen:

1. „Kurz“ und „Dutt“ haben einen schiefen, helmartigen Umriss ohne natürlichen Haaransatz.
2. „Flechtfrisur“ zeigt einzelne Ovale statt geflochtener Strähnen, dahinter hängt langes Haar.

Ist eine Schwäche behoben, den Eintrag hier streichen.

## Technische Grenzen

- Keine fremden Bilder, Schriften oder Bibliotheken nachladen. Neue Grafikdaten nur mit passender Lizenz und Nachweis.
- SVG-Kennungen (`id` für Verläufe) müssen je Bild eindeutig sein, Vorbild ist der Zähler `residenceSVG34.n`.
- Eingaben aus Spielständen nie ungeprüft in SVG oder HTML setzen (`esc`, `flagClean292`, `armsClean29`).
- Animationen hören auf `anim34()` und laufen nur als CSS über `transform` und `opacity`.
- Listen zeigen viele Porträts auf einmal. Auf große Weichzeichner und tausende Striche je Bild verzichten.

## Abschließen

1. `npm run format` und die Tests: `npm test`. Bei Grafik zuerst `tests/grafik-v33.cjs`, `tests/grafik.cjs`,
   `tests/portraets-epoche.cjs`, `tests/kronen-flaggen-haare.cjs`, `tests/bilder-v34.cjs` und `tests/optik.cjs`.
   Einige prüfen bestimmte Farbwerte (z. B. `#ece7dc` für die gepuderte Perücke). Wird so ein Wert absichtlich
   geändert, den Test anpassen und das erwähnen, sonst den Wert behalten.
2. Bilderbogen ohne `FEHLER`, dazu einmal `--nur app`.
3. Bei neuen Dateien: in `dist/index.html` am Ende einbinden und in `APP_FILES` in `dist/sw.js` eintragen.
4. Wie bei früheren Versionen: `offline-v…` in `dist/sw.js` hochzählen, Version in
   `19-bildschirm-und-einstellungen.js` und `README.md` nachziehen.
