# Min hund Tuss och jag!

Ett mysigt äventyr i webbläsaren om en pojke och hans hund Tuss. Inget våld och ingen skräck.

## Starta

Spelet är vanliga filer och behöver varken npm eller något byggsteg. Det måste öppnas genom en webbserver, till exempel GitHub Pages, eftersom webbläsare inte läser modulerna direkt från en mapp. På den egna datorn räcker det här, och sedan `http://localhost:8000`:

```bash
python3 -m http.server
```

Three.js hämtas från jsDelivr, så man behöver vara uppkopplad första gången.

## Filerna

| Fil | Innehåll |
| --- | --- |
| `index.html` | Sidan, utseendet på knappar och rutor, titelskärmen |
| `manus.js` | Alla texter: repliker, uppdrag, saker, platser, knappar |
| `game.js` | Spelets regler: uppdrag, djur, rörelse, kamera, menyer, sparning |
| `world.js` | Gläntans och stadens karta: mark, vatten, stigar, hinder, var sakerna ligger |
| `gfx.js` | Pojken, djuren och sakerna, samt byggbitarna som de andra filerna använder |
| `koja.js` | Trädkojan i Björkdungen |
| `stad.js`, `hus.js` | Staden, folket och husen |
| `bat.js`, `ballong.js`, `landskap.js` | Ekan, ballongen och utsikten på vägen |
| `dalen.js`, `berg.js` | Kanalen upp till bäverdammen och vägen förbi den |
| `skog.js`, `svart.js`, `kalla.js` | Den mörka skogen, den svarta skogen och Stjärnkällan |
| `sound.js` | Ljuden, som skapas i webbläsaren |

## Ändra och bygga ut

- **En text:** ändra i `manus.js`. Överst i filen står hur den läses.
- **Ett uppdrag:** en rad i `GOALS` i `game.js` och en text med samma namn i `uppdrag` i `manus.js`.
- **Ett djur:** en rad i `ANIMALS` i `game.js`. Där står också hur det följer pojken och när det tröttnar.
- **En sak att hitta:** lägg den sist i `world.js`. Sakerna numreras i ordning och sparfilen minns numren, så inget får hamna emellan.
- **Speltest:** håll in knappen Speltest längst ner i boken i en sekund. Där kan man hoppa till platser och göra klart eller ångra uppdrag.

Sparfilen ligger i webbläsaren och innehåller bara namn som koden använder, aldrig text som syns i spelet.

## Översätta

1. Kopiera `manus.js` till exempelvis `manus.en.js` och byt ut texterna. Namnen till vänster om kolon ska vara kvar. Böjningar och ordföljd bestäms i samma fil.
2. Välj fil på raden `import * as M from './manus.js'` i `game.js`.
3. Byt titeln och felmeddelandet i `index.html`, som visas innan spelet har laddats, och `lang="sv"`.

Repliker ska helst få plats på två eller tre rader på en telefon. Rutorna växer med texten, och menyerna klarar att den blir en fjärdedel längre.

Bestäm först vad alla ska heta: Sill, Pinne, Kotte och Flinga är också vanliga ord på svenska.
