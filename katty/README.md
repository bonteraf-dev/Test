# Katty en de Wilde Waslijn

Een mobiel springspel voor één duim. Lapjeskat Katty springt op de daken over een waslijn die door
duif Gerrit en reiger Bep wordt rondgezwaaid. Tussen de rondes hang je was aan je eigen lijn, en die was
bepaalt hoe je scoort.

Het genre (touwtjespringen als roguelite) is geïnspireerd door *Scarlet Skips* van Yerk Games. Naam, figuren,
tekeningen, daken, kleding, regels en muziek zijn eigen werk; er is niets uit dat spel overgenomen.

## Spelen

    cd katty && npm start      # http://localhost:8080

Geen bouwstap en geen afhankelijkheden. Zet de map op een https-adres en kies op je telefoon
"Zet op beginscherm" voor volledig scherm en offline spelen.

| Aanraking | Effect | Toets |
|---|---|---|
| Tik | korte sprong | spatie |
| Vasthouden | hoge, zwevende sprong | spatie vasthouden |
| Opzij vegen | naar een andere plek op de lijn | ← → |
| Omlaag vegen in de lucht | sneller landen | ↓ |

## Onderzoek en ontwerpkeuzes

De webpagina's zelf waren vanuit de ontwikkelomgeving niet te openen; dit komt uit zoekresultaten en samenvattingen.

| Gevonden over Scarlet Skips | Keuze in dit spel |
|---|---|
| Eén knop (drukken, vasthouden, loslaten); een gemiste lijn beëindigt de run | Eén duim, met drie plekken: aan de zijkant hangt de lijn hoger (minder speling, ×1,5 punten). Je begint met 4 levens, maximaal 9 |
| Tien stapelbare kaarten, steeds drie om uit te kiezen; spelers vinden de werking onduidelijk | 22 kledingstukken met exacte getallen. Vijf knijpers, dus kiezen. Volgorde en buren tellen |
| Kritiek: kort, eentonig, weinig diepgang | Vijf daken met elk een eigen gevaar, vier ritmes van de lijn, centrifuge-finale, eindeloze Nachtwas |
| Kritiek: geen unlocks of aanpassingen | 12 stempels, 10 vrij te spelen stukken, 6 vachten, 8 hoofddeksels, dagelijkse run |
| Kritiek: zeer hoge GPU-belasting, matig op Steam Deck | Achtergrond in drie voorgetekende lagen; scherpte zakt vanzelf als het toestel het niet bijhoudt |
| Discussie over seksualisering van de hoofdpersoon | Een kat op gele laarsjes, voor alle leeftijden |

Bronnen: [Steam](https://store.steampowered.com/app/4513480), [Vaporlens](https://vaporlens.app/app/4513480/scarlet_skips),
[Gaming.net](https://www.gaming.net/reviews/scarlet-skips-review-pc/), [SteamDeckHQ](https://steamdeckhq.com/news/scarlet-skips-isnt-as-great-on-steam-deck/),
[scarletskips.me](https://scarletskips.me/upgrade-cards), [ixbt.games](https://ixbt.games/en/news/2026/09/05/etu-igru-sdelal-muzcina-indi-razrabotcika-rogalika-pro-pryzki-devuski-na-skakalke-raskritikovali-za-seksualizaciiu.html),
[caniuse: trillen](https://caniuse.com/vibration).

### Voor mobiel
- Springen gebeurt bij het aanraken zelf, niet bij loslaten; vegen stuurt de sprong daarna bij.
- 60 ms genade na de lijn (35 ms aan de zijkant) vangt aanraakvertraging op, plus 110 ms onthouden vóór de landing.
- Pauzeert vanzelf bij wisselen van app, telt af bij terugkomst, en bewaart je was tussen de rondes.
- Trillen werkt op Android; iPhones ondersteunen dat niet in de browser.
- "Rustig beeld" volgt de systeeminstelling voor minder beweging.

## Opbouw

| Bestand | Inhoud |
|---|---|
| `js/sim.js` | spelregels, zonder beeld of geluid, vaste stap van 1/120 s |
| `js/garments.js`, `js/daken.js` | alle kleding en daken als gegevens |
| `js/art.js`, `js/stage.js` | figuren en toneel |
| `js/audio.js` | muziek en geluid; tel 1 valt op het moment dat de lijn onder Katty door gaat |
| `js/ui.js`, `js/save.js`, `js/main.js` | menu's, voortgang, hoofdlus en aanraking |

`npm test` draait de tests; `npm run balans` laat bots van vier niveaus hele runs spelen. Open met `#test` achter het
adres om `window.katty` in de console te krijgen.

Lettertypen: Bagel Fat One en Figtree, beide SIL Open Font License (zie `fonts/`).
