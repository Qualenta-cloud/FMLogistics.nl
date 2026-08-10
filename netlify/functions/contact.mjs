/* =====================================================================
   F&M LOGISTICS · netlify/functions/contact.mjs
   Netlify Function. Zelfde adres, zelfde gedrag als de Cloudflare-variant:
   beide luisteren op /api/contact, dus het formulier hoeft niet te veranderen
   als de site van host wisselt.

   Instellen in Netlify, bij Site configuration, Environment variables:
     RESEND_API_KEY   verplicht
     FM_MAIL_TO       optioneel, standaard planning@fmlogistics.nl
     FM_MAIL_FROM     optioneel, standaard website@fmlogistics.nl

   Lokaal proberen: npx netlify dev
   ===================================================================== */

import { handleContact } from '../../functions/_core.js';

export default async (request) => handleContact(request, process.env);

export const config = { path: '/api/contact', method: ['POST'] };
