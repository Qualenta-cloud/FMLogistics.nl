/* =====================================================================
   F&M LOGISTICS · functions/_core.js
   De kern achter het aanvraagformulier. Wordt gebruikt door zowel
   functions/contact.js (Cloudflare Pages) als netlify/functions/contact.mjs
   (Netlify). Beide hosts leveren een standaard Request en verwachten een
   standaard Response, dus de logica hoeft maar één keer te bestaan.

   Wat deze functie doet:
   1. Neemt alleen de velden aan die het formulier hoort te sturen.
   2. Controleert de verplichte velden en het e-mailadres server-side.
   3. Weert bots met een honeypot en een minimale invultijd.
   4. Stuurt de aanvraag als e-mail via Resend, met het adres van de
      aanvrager als reply-to, zodat antwoorden direct bij hem terechtkomen.
   5. Antwoordt met JSON aan de fetch-aanroep, of met een omleiding naar
      contact.html?verzonden=1 als er geen JavaScript actief is.

   Benodigde omgevingsvariabelen op de host:
     RESEND_API_KEY   verplicht, de sleutel uit het Resend-dashboard
     FM_MAIL_TO       optioneel, standaard planning@fmlogistics.nl
     FM_MAIL_FROM     optioneel, standaard website@fmlogistics.nl
   ===================================================================== */

/* Toegestane velden met hun maximale lengte. Alles daarbuiten negeren wij. */
const FIELDS = {
  naam: 120,
  bedrijfsnaam: 140,
  email: 180,
  telefoon: 60,
  type_aanvraag: 40,
  laadadres: 180,
  losadres: 180,
  aantal: 80,
  afmetingen_gewicht: 240,
  laaddatum: 20,
  toelichting: 4000
};

const LABELS = {
  naam: 'Naam',
  bedrijfsnaam: 'Bedrijfsnaam',
  email: 'E-mail',
  telefoon: 'Telefoon',
  type_aanvraag: 'Type aanvraag',
  laadadres: 'Laadadres',
  losadres: 'Losadres',
  aantal: 'Aantal pallets of colli',
  afmetingen_gewicht: 'Afmetingen en gewicht',
  laaddatum: 'Gewenste laaddatum',
  toelichting: 'Toelichting'
};

const REQUIRED = ['naam', 'email', 'type_aanvraag'];
const TYPES = ['transport', 'opslag', 'overslag', 'anders'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_FILL_MS = 2500;

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/* Stuurtekens weghalen, maar regeleinden in de toelichting bewaren. */
const CONTROL_RE = /[\u0000-\u0009\u000B\u000C\u000E-\u001F\u007F]/g;

function clean(value, max) {
  return String(value == null ? '' : value)
    .replace(/\r\n?/g, '\n')
    .replace(CONTROL_RE, '')
    .trim()
    .slice(0, max);
}

/* Omleiding na een verzending zonder JavaScript. Wij houden de taal aan van
   de pagina waar het formulier op stond.

   De uitkomst gaat mee in de URL, en dat luistert nauw: dit pad meldde eerder
   altijd ?verzonden=1, ook als de mail nooit de deur uit ging. Een bezoeker
   zonder JavaScript kreeg dan "uw aanvraag is binnen" te zien terwijl er niets
   verstuurd was, en niemand die het merkte. Nu is er precies één uitkomst die
   ?verzonden=1 oplevert: een e-mail die Resend heeft aangenomen.
     status 'ok'     de mail is aangenomen
     status 'velden' de invoer was onvolledig of ongeldig
     status 'fout'   er ging iets mis bij het versturen */
function redirectBack(request, status) {
  let target = new URL('/contact.html', request.url);
  const ref = request.headers.get('referer');
  if (ref) {
    try {
      const url = new URL(ref);
      /* Alleen terug naar de contactpagina zelf. Een referer van een andere
         pagina volgen zou de melding op een pagina zetten die er geen vak
         voor heeft: de bezoeker ziet dan niets en denkt dat het gelukt is. */
      const path = url.pathname.replace(/\/$/, '');
      if (url.origin === new URL(request.url).origin &&
          (path === '/contact' || path === '/contact.html')) {
        target = url;
      }
    } catch (e) { /* onbruikbare referer, standaard aanhouden */ }
  }
  target.searchParams.delete('verzonden');
  target.searchParams.delete('fout');
  if (status === 'ok') target.searchParams.set('verzonden', '1');
  else target.searchParams.set('fout', status === 'velden' ? 'velden' : '1');
  target.hash = 'aanvraag';
  return new Response(null, { status: 303, headers: { location: target.toString() } });
}

export async function handleContact(request, env) {
  if (request.method !== 'POST') {
    return json({ ok: false, error: 'method_not_allowed' }, 405);
  }

  const accept = request.headers.get('accept') || '';
  const wantsJson = accept.includes('application/json');

  let form;
  try {
    form = await request.formData();
  } catch (e) {
    return wantsJson ? json({ ok: false, error: 'bad_request' }, 400) : redirectBack(request, 'fout');
  }

  /* 1 · honeypot. Een bot vult alles in, ook het veld dat verborgen is.
     Een bot krijgt bewust wél de bevestiging te zien: wie denkt dat het
     gelukt is, probeert het niet nog eens op een andere manier. */
  if (clean(form.get('_gotcha'), 200)) {
    return wantsJson ? json({ ok: true, skipped: true }) : redirectBack(request, 'ok');
  }

  /* 2 · invultijd. Wie binnen tweeënhalve seconde verzendt, typt niet. */
  const stamp = Number(form.get('_t'));
  if (Number.isFinite(stamp) && stamp > 0 && Date.now() - stamp < MIN_FILL_MS) {
    return wantsJson ? json({ ok: true, skipped: true }) : redirectBack(request, 'ok');
  }

  /* 3 · velden overnemen en valideren */
  const data = {};
  for (const key of Object.keys(FIELDS)) {
    data[key] = clean(form.get(key), FIELDS[key]);
  }

  const errors = {};
  for (const key of REQUIRED) {
    if (!data[key]) errors[key] = 'required';
  }
  if (data.email && !EMAIL_RE.test(data.email)) errors.email = 'email';
  if (data.type_aanvraag && !TYPES.includes(data.type_aanvraag)) errors.type_aanvraag = 'invalid';
  if (!form.get('consent')) errors.consent = 'required';

  if (Object.keys(errors).length) {
    return wantsJson ? json({ ok: false, error: 'validation', fields: errors }, 422) : redirectBack(request, 'velden');
  }

  /* 4 · e-mail opbouwen */
  const order = Object.keys(FIELDS);
  const lines = order
    .filter((k) => data[k])
    .map((k) => LABELS[k] + ': ' + data[k]);

  const text =
    'Nieuwe aanvraag via de website\n' +
    '------------------------------\n\n' +
    lines.join('\n') +
    '\n\nAkkoord met de privacyverklaring: ja' +
    '\nOntvangen: ' + new Date().toLocaleString('nl-NL', { timeZone: 'Europe/Amsterdam' }) + '\n';

  const rows = order
    .filter((k) => data[k])
    .map(
      (k) =>
        '<tr><th align="left" style="padding:6px 16px 6px 0;color:#55637A;font-weight:600;' +
        'white-space:nowrap;vertical-align:top">' + esc(LABELS[k]) + '</th>' +
        '<td style="padding:6px 0;color:#10203A">' + esc(data[k]).replace(/\n/g, '<br>') + '</td></tr>'
    )
    .join('');

  const html =
    '<div style="font-family:Segoe UI,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#10203A">' +
    '<p style="margin:0 0 4px;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#1E5AA8">' +
    'Aanvraag via fmlogistics.nl</p>' +
    '<h2 style="margin:0 0 18px;font-size:20px;color:#04122B">' + esc(data.naam) +
    (data.bedrijfsnaam ? ' &middot; ' + esc(data.bedrijfsnaam) : '') + '</h2>' +
    '<table cellpadding="0" cellspacing="0" style="border-collapse:collapse">' + rows + '</table>' +
    '<p style="margin:20px 0 0;font-size:13px;color:#55637A">Akkoord met de privacyverklaring: ja.<br>' +
    'Antwoorden op deze mail gaat rechtstreeks naar de aanvrager.</p></div>';

  const subjectBits = ['Aanvraag ' + data.type_aanvraag, data.naam];
  if (data.bedrijfsnaam) subjectBits.push(data.bedrijfsnaam);

  /* 5 · versturen via Resend */
  const key = env && env.RESEND_API_KEY;
  if (!key) {
    console.error('RESEND_API_KEY ontbreekt op de host: aanvraag van ' + data.email + ' is NIET verstuurd.');
    return wantsJson ? json({ ok: false, error: 'not_configured' }, 500) : redirectBack(request, 'fout');
  }

  const payload = {
    from: (env.FM_MAIL_FROM || 'F&M Logistics website <website@fmlogistics.nl>'),
    to: [(env.FM_MAIL_TO || 'planning@fmlogistics.nl')],
    reply_to: data.email,
    subject: subjectBits.join(' · '),
    text: text,
    html: html
  };

  let res;
  try {
    res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        authorization: 'Bearer ' + key,
        'content-type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
  } catch (e) {
    console.error('Resend was niet bereikbaar; aanvraag van ' + data.email + ' is NIET verstuurd.');
    return wantsJson ? json({ ok: false, error: 'upstream_unreachable' }, 502) : redirectBack(request, 'fout');
  }

  if (!res.ok) {
    let detail = '';
    try { detail = (await res.text()).slice(0, 300); } catch (e) { /* niets */ }
    console.error('Resend weigerde de aanvraag van ' + data.email + ':', res.status, detail);
    return wantsJson ? json({ ok: false, error: 'send_failed' }, 502) : redirectBack(request, 'fout');
  }

  return wantsJson ? json({ ok: true }) : redirectBack(request, 'ok');
}
