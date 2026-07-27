/* =====================================================================
   F&M LOGISTICS · functions/contact.js
   Cloudflare Pages Function. Dit bestand maakt het adres /contact aan,
   waar het formulier op contact.html naartoe post.

   Instellen in het Cloudflare-dashboard, bij Settings, Variables:
     RESEND_API_KEY   verplicht
     FM_MAIL_TO       optioneel, standaard planning@fmlogistics.nl
     FM_MAIL_FROM     optioneel, standaard website@fmlogistics.nl

   Lokaal proberen: npx wrangler pages dev .
   ===================================================================== */

import { handleContact } from './_core.js';

export const onRequestPost = ({ request, env }) => handleContact(request, env);

/* Een GET op /contact hoort niet voor te komen. Wij sturen die naar de
   contactpagina, zodat er nooit een lege of technische pagina verschijnt. */
export const onRequestGet = ({ request }) =>
  new Response(null, { status: 303, headers: { location: new URL('/contact.html', request.url).toString() } });
