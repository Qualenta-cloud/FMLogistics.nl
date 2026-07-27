# Beeldmateriaal F&M Logistics
### Gegenereerd via Higgsfield, Nano Banana Pro, 2K. Één vaste stijlregel over alle beelden.

**Let op:** de bestanden staan op de Higgsfield CDN en konden vanuit deze sessie niet naar de projectmap worden geschreven. Download ze via de kaartjes in de chat, of via de directe links hieronder, en zet ze in `assets/img/` met de bestandsnaam uit de tabel.

---

## De set

| # | Bestandsnaam | Gebruik | Verhouding | Formaat | Directe link |
|---|---|---|---|---|---|
| 1 | `hero-snelweg.png` | Hero home, achtergrondlaag onder de meridiaanbol | 21:9 | 3168 × 1344 | [openen](https://d8j0ntlcm91z4.cloudfront.net/user_3Es3WpLgRVfntUq1tTJptbyq8Kw/hf_20260726_142229_aafa7709-fd19-4a91-9f92-40473ff107cc.png) |
| 1b | `hero-snelweg-alt.png` | Tweede variant van hetzelfde beeld, andere compositie | 21:9 | 3168 × 1344 | [openen](https://d8j0ntlcm91z4.cloudfront.net/user_3Es3WpLgRVfntUq1tTJptbyq8Kw/hf_20260726_142555_c3cb76ac-36a9-4c7f-8111-7ecaf83a6080.png) |
| 2 | `transport.png` | Dienstkaart Transport, home en `transport.html` | 4:5 | 1856 × 2304 | [openen](https://d8j0ntlcm91z4.cloudfront.net/user_3Es3WpLgRVfntUq1tTJptbyq8Kw/hf_20260726_142259_bebbfa3f-f848-4084-8b0f-32d5a53a0191.png) |
| 3 | `opslag.png` | Dienstkaart Opslag, home en `opslag.html` | 4:5 | 1856 × 2304 | [openen](https://d8j0ntlcm91z4.cloudfront.net/user_3Es3WpLgRVfntUq1tTJptbyq8Kw/hf_20260726_142417_e89a4c62-5d6b-44a8-bf63-a374d77149f7.png) |
| 4 | `overslag.png` | Dienstkaart Overslag, home en `overslag.html` | 4:5 | 1856 × 2304 | [openen](https://d8j0ntlcm91z4.cloudfront.net/user_3Es3WpLgRVfntUq1tTJptbyq8Kw/hf_20260726_142505_cfd36fe2-2456-4630-bf1c-541573965d77.png) |
| 5 | `netwerk.png` | Sectie Ons netwerk, achter de amberkleurige routebogen | 16:9 | 2752 × 1536 | [openen](https://d8j0ntlcm91z4.cloudfront.net/user_3Es3WpLgRVfntUq1tTJptbyq8Kw/hf_20260726_143128_da83cbf9-e221-4a11-a756-8c62b11c6d2f.png) |
| 6 | `over-ons.png` | Sfeerbeeld `over-ons.html` | 3:2 | 2528 × 1696 | [openen](https://d8j0ntlcm91z4.cloudfront.net/user_3Es3WpLgRVfntUq1tTJptbyq8Kw/hf_20260726_143412_3edef527-4393-44de-9464-c41eb85ec1c5.png) |
| 7 | `werkwijze-haven.png` | Sfeerbeeld `werkwijze.html`, containerhaven bij zonsopgang | 21:9 | nog bezig | zie sectie hieronder |

---

## De vaste stijlregel

Alle beelden zijn gegenereerd met dezelfde staart achter de prompt. Gebruik die ook voor eventuele aanvullingen, anders valt de set uit elkaar:

```
cinematic editorial photography, European logistics setting, cool navy blue and steel grey
palette with a single warm amber light accent, soft directional light, shallow depth of field,
subtle film grain, muted desaturated colours, no text, no logos, no brand names,
no visible faces, photorealistic, 35mm, high detail
```

Model: `nano_banana_pro`, resolutie `2k`.

---

## Beeld 7 opnieuw genereren

Deze liep nog toen de sessie afsloot. Prompt:

```
Container port at sunrise, gantry cranes silhouetted against a pale sky, neatly stacked
shipping containers in muted blue and steel tones, wide cinematic composition, calm and orderly,
cinematic editorial photography, cool navy blue and steel grey palette with a single warm amber
light accent on the horizon, subtle film grain, muted desaturated colours, no text, no logos,
no brand names, no visible faces, photorealistic, 35mm, high detail
```
Verhouding 21:9, resolutie 2k. Job-ID `4a677d69-2972-4121-b44b-8df53b8a83d7`.

---

## Nog te maken

**OG-beeld** (1200 × 630) voor social sharing. Dit is geen foto maar een ontwerp: navy vlak `#04122B`, het witte F&M-wordmark links, daaronder de slogan in Cabinet Grotesk, en rechts de meridiaanbogen die deels buiten beeld lopen. Laat Fable 5 dit als SVG of HTML-canvas maken, dan blijft het scherp.

**Favicon**, afgeleid van het bolletje uit het logo, uitgesneden op een navy vlak.

---

## Verwerking in de site

Vergeet de vaste beeldbehandeling uit sectie 7.1 van de build-prompt niet, anders oogt het alsnog als losse stockfoto's:

- Duotone-overlay in `--ink` op `mix-blend-mode: multiply`, `opacity: .32`
- Filter `saturate(.85) contrast(1.05)`
- Bij hover op interactieve kaarten valt de overlay terug naar `.14` en schaalt het beeld naar `1.04` over 600ms
- Converteer naar WebP met JPG-fallback, houd elk beeld onder 250KB
- Zet `width`, `height` en `loading="lazy"` op alles behalve het herobeeld
