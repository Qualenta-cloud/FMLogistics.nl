/* =====================================================================
   F&M LOGISTICS · functions/api/contact.js
   Cloudflare Pages Function. Dit bestand maakt het adres /api/contact aan,
   waar het formulier op contact.html naartoe post.

   Waarom /api/contact en niet /contact:
   Cloudflare Pages serveert contact.html uit zichzelf al op /contact, en
   stuurt /contact.html met een 308 daarheen. Stond de functie op /contact,
   dan claimden de functie en de pagina hetzelfde adres: de functie stuurde
   naar /contact.html, Cloudflare stuurde die terug naar /contact, en de
   bezoeker kwam in een oneindige lus terecht waardoor de contactpagina
   onbereikbaar werd. Een eigen adres onder /api houdt de twee gescheiden.

   Instellen in het Cloudflare-dashboard, bij Settings, Variables and Secrets:
     RESEND_API_KEY   verplicht
     FM_MAIL_TO       optioneel, standaard planning@fmlogistics.nl
     FM_MAIL_FROM     optioneel, standaard website@fmlogistics.nl

   Lokaal proberen: npx wrangler pages dev public
   ===================================================================== */

import { handleContact } from '../_core.js';

export const onRequestPost = ({ request, env }) => handleContact(request, env);

/* Een GET op /api/contact hoort niet voor te komen. Wij sturen die naar de
   contactpagina, zodat er nooit een lege of technische pagina verschijnt. */
export const onRequestGet = ({ request }) =>
  new Response(null, { status: 303, headers: { location: new URL('/contact', request.url).toString() } });
