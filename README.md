# Website F&M Logistics

Statische website, gebouwd door Qualenta. Pure HTML, CSS en vanilla JavaScript, geen bouwstap en geen frameworks. De pagina's werken door `index.html` te openen in een browser. Alleen het contactformulier heeft de server nodig, want dat verstuurt echte e-mail.

Domein: **fmlogistics.nl**. Alle canonical-tags, de sitemap en de structured data verwijzen naar `https://www.fmlogistics.nl/`.

F&M regelt vervoer **wereldwijd**, over de weg, over zee, per spoor en door de lucht. Wegvervoer binnen Europa is de kern; daarbuiten loopt het via zee, spoor of lucht. Dat is overal in de teksten zo verwoord, en `areaServed` in de structured data staat op `Worldwide`.

---

## Het contactformulier

Web3Forms was vol, dus het formulier loopt nu via een eigen serverfunctie die de aanvraag mailt met **Resend**. Dat is een dienst die alleen mail verstuurt; de gegevens gaan dus niet langs een formulierdienst die ze ook opslaat.

### Hoe het in elkaar zit

```
contact.html   formulier post naar /contact
     |
functions/_core.js        alle logica: validatie, spamfilter, mail opbouwen
     |                    (wordt door beide varianten hieronder gebruikt)
     |-- functions/contact.js          Cloudflare Pages Function
     |-- netlify/functions/contact.mjs Netlify Function
     |
Resend API  -->  mail naar planning@fmlogistics.nl, reply-to is de aanvrager
```

Beide hosts luisteren op hetzelfde adres `/contact`. Wisselen van Cloudflare naar Netlify of terug vraagt dus geen enkele aanpassing in de HTML.

### Instellen, eenmalig

1. Maak een account op [resend.com](https://resend.com). De gratis laag doet 3.000 mails per maand en 100 per dag. Deze site zit daar met gemak onder.
2. Voeg in Resend het domein `fmlogistics.nl` toe en zet de DNS-records die Resend aangeeft (SPF, DKIM en DMARC). Dat is nodig, anders komt de mail in de spamfilter.
3. Maak een API-sleutel aan met alleen verzendrechten.
4. Zet die sleutel als omgevingsvariabele bij de host, **niet** in een bestand in deze map:

   | Variabele | Verplicht | Standaard |
   |---|---|---|
   | `RESEND_API_KEY` | ja | geen |
   | `FM_MAIL_TO` | nee | `planning@fmlogistics.nl` |
   | `FM_MAIL_FROM` | nee | `F&M Logistics website <website@fmlogistics.nl>` |

   Bij Cloudflare Pages staat dat onder Settings, Variables and Secrets. Bij Netlify onder Site configuration, Environment variables.
5. In `netlify.toml` staan de cachekoppen. Beeld blijft een jaar staan, maar CSS en JavaScript bewust maar vijf minuten: de teksten zitten in `translations.js`, en met een lange cache zou een bezoeker na een tekstwijziging de oude versie blijven zien. Bij Netlify wordt `netlify.toml` automatisch opgepakt. Bij Cloudflare Pages is dat bestand niet nodig; zet daar de build output directory op de hoofdmap en laat het build-commando leeg.

### Waarom deze aanpak

- **Geen limiet die knelt.** 3.000 mails per maand tegenover de 50 per maand van een gratis formulierdienst.
- **Eigen afzender.** De mail komt van fmlogistics.nl, niet van een formulierdienst met eigen naam in de afzender.
- **De sleutel blijft geheim.** Die staat op de server, niet in de JavaScript van de pagina. Dat kan niet met een aanpak waarbij het formulier rechtstreeks naar een API post.
- **Reply-to staat goed.** Antwoorden op de melding gaat rechtstreeks naar de aanvrager, dus Mike kan direct terugmailen.
- **AVG.** De gegevens gaan alleen langs de host en Resend. Beide staan in de privacyverklaring beschreven als verwerker.
- **Werkt zonder JavaScript.** Staat JavaScript uit, dan post het formulier gewoon en stuurt de functie de bezoeker terug naar `contact.html?verzonden=1`, waar de bevestiging alsnog verschijnt. De taalkeuze blijft daarbij staan.

### Spam tegenhouden

Drie lagen, zonder dat de bezoeker een puzzel hoeft op te lossen:

1. Een honeypot-veld dat onzichtbaar is voor mensen. Wordt het gevuld, dan doet de functie alsof het gelukt is en verstuurt niets.
2. Een tijdstempel. Komt de inzending binnen tweeënhalve seconde na het laden binnen, dan is het geen mens.
3. De functie neemt alleen de bekende velden aan, kapt ze af op lengte en controleert alles opnieuw server-side.

Komt er ondanks dat spam door, dan is Cloudflare Turnstile de volgende stap. Dat is gratis en onzichtbaar voor echte bezoekers.

### Lokaal proberen

```bash
npx wrangler pages dev .
```

Of bij Netlify:

```bash
npx netlify dev
```

Zonder die commando's werkt de site wel, maar geeft het formulier netjes de melding dat het versturen niet lukte, met het e-mailadres als alternatief. Dat is bewust: er verschijnt nooit een valse bevestiging.

---

## Checklist voor livegang

1. **Domein en e-mail.** `fmlogistics.nl` registreren en de drie postbussen aanmaken: `info@`, `planning@` en `facturatie@`. Die adressen staan in de footer van elke pagina en op de contactpagina.
2. **Resend instellen** volgens de stappen hierboven, inclusief de DNS-records. Zonder `RESEND_API_KEY` verstuurt het formulier niets.
3. **LinkedIn.** De bedrijfspagina bestaat nog niet. In de footer en op de contactpagina staat daarom een placeholder met het label `binnenkort` en géén link, zodat niemand op een verkeerd bedrijf uitkomt. Zoek op `QUALENTA` in de HTML voor de plekken.
4. **Algemene voorwaarden.** `algemene-voorwaarden.html` heeft een gemarkeerd placeholder-blok. Vaststellen met de klant welke voorwaarden gelden (voor Nederlandse expediteurs zijn de Nederlandse Expeditievoorwaarden gebruikelijk, voor wegvervoer AVC en CMR), daarna het blok vervangen en een PDF toevoegen. Noem pas een specifieke set zodra dat bevestigd is.
5. **Datum privacyverklaring.** Staat nu op 26 juli 2026. Bijwerken bij elke inhoudelijke wijziging.
6. **404.** De host zo instellen dat `404.html` als foutpagina wordt geserveerd.
7. **Logo.** Uit het aangeleverde JPG zijn de contouren nagetrokken tot een vectorversie, zodat het logo op elk formaat scherp is. Levert de klant later een eigen vectorbestand, dan kan `logo-fm.svg` daardoor vervangen worden; let er dan op dat de witte variant ook wordt bijgewerkt.

---

## Openstaande punten uit de briefing

Alle aannames staan in de HTML gemarkeerd met een `<!-- QUALENTA: ... -->` comment.

- **Bereikbaarheid.** Overal `Bereikbaar 07:00 tot 19:00`, met op de home de toevoeging dat wij ook daarbuiten bereikbaar zijn als er een zending loopt. Nergens een harde 24/7-claim.
- **Vervoerscondities.** Neutrale formulering, geen voorwaardenset en geen verzekerd bedrag genoemd.
- **Portret Mike Fecken.** Niet aangeleverd, dus de initialen `MF` in een navy vlak op `over-ons.html`. Geen stockportret.

---

## Waar staat wat

| Wat | Waar |
|---|---|
| Alle teksten, Nederlands en Engels | `assets/js/translations.js` |
| Taalwissel | `assets/js/i18n.js` |
| Interactie: menu, wereldbol, tijdlijnen, accordeon, formulier | `assets/js/main.js` |
| Kustlijnen voor de wereldbol in de hero | `assets/js/globe-data.js` |
| Alle styling | `assets/css/style.css`, gesecteerd met commentaarkoppen |
| Serverfunctie voor het formulier | `functions/` en `netlify/functions/` |
| Beeldmateriaal | `assets/img/`, WebP met JPG-fallback, elk onder 250KB |
| Logo als vector | `assets/img/logo-fm.svg` (merkblauw) en `logo-fm-wit.svg` (wit) |
| Logo als bitmap | `assets/img/logo-fm-navy.png` en `logo-fm-wit.png`, alleen voor structured data en het deelbeeld |
| Filmkorrel | `assets/img/grain.png`, een tegel van 64 bij 64 |
| Favicons | `assets/favicon/` |
| 2K-bronbestanden van de beelden | `_bronbestanden/`, niet meepubliceren |

### De wereldbol in de hero

De bol is geen plaatje maar wordt live getekend op een canvas. `globe-data.js` bevat vereenvoudigde kustlijnen van de hele wereld uit de Natural Earth 110m-dataset (publiek domein). `main.js` projecteert die orthografisch en laat de bol in ruim twee minuten één keer volledig ronddraaien, met een rustige helling zodat beide halfronden langskomen. Daarover tekenen zich steeds nieuwe routes tussen knooppunten op alle continenten, via de kortste weg over de bol, met de plaatsnamen zoals ze op een vrachtbrief staan.

Drie dingen om te weten bij aanpassingen:

- De bol staat als eigen kolom naast de tekst, niet als achtergrond. Daardoor kan een route nooit over de kop of de knoppen vallen.
- De grootte wordt begrensd door de kolombreedte én de vensterhoogte, zodat de strook onderaan de hero altijd in beeld blijft.
- Op schermen smaller dan 768px worden de routes overgeslagen en dient de bol alleen als textuur, omdat de tekst daar over de volle breedte staat.

Bij `prefers-reduced-motion` staat de bol stil op één beeld met een volledig getekende route.

### De kop van de pagina

Eén kop over de volle breedte die boven de vouw volledig doorzichtig over de hero ligt: links het merk, daarnaast de navigatie, rechts de knop. Daarboven staat rechts een dunne regel met de contactgegevens en de taalkeuze. Bij scroll verandert alleen de kleur — de kop zakt dicht op het merkblauw en op de onderrand loopt een amberen streep mee met de leesvoortgang. De hoogte blijft altijd `--head-h` (124px op desktop): op elke pagina en in elke scrollstand dezelfde maat, zodat de navigatie bij een paginawissel niet verspringt. Op mobiel vervalt de contactregel en blijven het logo en een hamburger over.

### Twee valkuilen in de opmaak

Deze twee dingen zijn er bewust uit gehaald. Zet ze niet terug:

- **Geen `mix-blend-mode` en geen `backdrop-filter`.** Overlays werken met gewone doorzichtigheid.
- **Geen halfdoorzichtige overlay over een hele sectie.** De filmkorrel lag eerst als absoluut vlak over elke donkere sectie. Zo'n laag stelt de browser in tegels samen, en waar een tegel misgaat blijft er een rechthoekige vlek over de tekst staan. De korrel is nu een gewone achtergrondlaag van de sectie zelf, met de doorzichtigheid ingebakken in `grain.png`. Elke sectie met de klasse `grain` zet daarom alleen `background-color`, nooit de `background`-shorthand: die zou de korrel wissen.

---

## Teksten aanpassen

Elke zichtbare tekst staat twee keer in `assets/js/translations.js`, onder `nl` en onder `en`. De Nederlandse versie staat daarnaast ook in de HTML zelf als startinhoud, zodat de pagina meteen goed staat voordat het script draait. Bij een tekstwijziging dus beide plekken aanpassen.

In de kop van de hero staat in het woord `verantwoordelijkheid` twee keer een zachte afbreekstreep (`&shy;`). Die is onzichtbaar, maar zorgt dat het woord op een telefoon met een streepje afbreekt in plaats van middenin een lettergreep. Bij het herschrijven van die kop is het handig die te behouden.

## Huisregels uit de briefing

- Geen gedachtestreepjes in zichtbare tekst. Tijden als `07:00 tot 19:00`, scheiding met `·`.
- Geen verzonnen cijfers, klanten, reviews of certificeringen.
- Het adres is een post- en factuuradres, geen bezoekadres. Geen kaart tonen.
- Geen tracking en geen analytics, dus geen cookiebanner. Dat staat expliciet in de privacyverklaring. Het enige dat lokaal wordt opgeslagen is de taalkeuze.
