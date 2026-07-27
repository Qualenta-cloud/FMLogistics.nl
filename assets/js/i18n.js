/* =====================================================================
   F&M LOGISTICS · i18n.js
   Taalwissel NL/EN. Voorkeursvolgorde: ?lang= in de URL, daarna
   localStorage ('fm-lang'), daarna navigator.language, standaard nl.
   De eerste bepaling gebeurt al in een inline script in de <head>
   (voor de eerste paint); dit bestand past het woordenboek toe en
   verzorgt de schakelaar.
   ===================================================================== */

(function () {
  'use strict';

  var STORAGE_KEY = 'fm-lang';

  function currentLang() {
    var l = document.documentElement.getAttribute('data-lang') || document.documentElement.lang || 'nl';
    return l === 'en' ? 'en' : 'nl';
  }

  function t(key) {
    var dict = (typeof T !== 'undefined' && T[currentLang()]) || {};
    return dict[key] != null ? dict[key] : key;
  }

  function apply(lang) {
    lang = lang === 'en' ? 'en' : 'nl';
    var dict = (typeof T !== 'undefined' && T[lang]) || {};

    /* tekstinhoud */
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute('data-i18n');
      if (dict[key] != null) nodes[i].innerHTML = dict[key];
    }

    /* attributen: data-i18n-attr="placeholder:form.naam,aria-label:nav.menu" */
    var attrNodes = document.querySelectorAll('[data-i18n-attr]');
    for (var j = 0; j < attrNodes.length; j++) {
      var pairs = attrNodes[j].getAttribute('data-i18n-attr').split(',');
      for (var k = 0; k < pairs.length; k++) {
        var sep = pairs[k].indexOf(':');
        if (sep === -1) continue;
        var attr = pairs[k].slice(0, sep).trim();
        var tkey = pairs[k].slice(sep + 1).trim();
        if (dict[tkey] != null) {
          /* alt/aria mogen geen HTML-entiteiten als tekst tonen */
          var val = dict[tkey].replace(/&amp;/g, '&');
          attrNodes[j].setAttribute(attr, val);
        }
      }
    }

    /* titel en metadata per pagina */
    var page = document.body.getAttribute('data-page');
    if (page) {
      var titleKey = 'meta.' + page + '.title';
      var descKey = 'meta.' + page + '.desc';
      if (dict[titleKey]) {
        document.title = dict[titleKey];
        setMeta('property', 'og:title', dict[titleKey]);
        setMeta('name', 'twitter:title', dict[titleKey]);
      }
      if (dict[descKey]) {
        setMeta('name', 'description', dict[descKey]);
        setMeta('property', 'og:description', dict[descKey]);
        setMeta('name', 'twitter:description', dict[descKey]);
      }
    }

    /* documentstatus */
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* privémodus */ }

    /* URL bijwerken zonder herladen */
    try {
      var url = new URL(window.location.href);
      if (lang === 'en') { url.searchParams.set('lang', 'en'); }
      else { url.searchParams.delete('lang'); }
      history.replaceState(null, '', url.toString());
    } catch (e) { /* file:// zonder URL-API-steun */ }

    /* schakelaars bijwerken */
    var btns = document.querySelectorAll('.lang-switch button');
    for (var b = 0; b < btns.length; b++) {
      btns[b].setAttribute('aria-pressed', btns[b].getAttribute('data-lang') === lang ? 'true' : 'false');
    }

    /* andere scripts laten weten dat de taal is gewisseld */
    document.dispatchEvent(new CustomEvent('fm:langapplied', { detail: { lang: lang } }));
  }

  function init() {
    var lang = currentLang();
    /* Nederlands staat al in de HTML, maar we passen het woordenboek
       altijd toe zodat een terugwissel vanuit het Engels ook werkt. */
    if (lang === 'en') apply('en');
    else apply('nl');

    var btns = document.querySelectorAll('.lang-switch button');
    for (var b = 0; b < btns.length; b++) {
      btns[b].addEventListener('click', function () {
        apply(this.getAttribute('data-lang'));
      });
    }
  }

  function setMeta(attrName, attrValue, content) {
    var el = document.querySelector('meta[' + attrName + '="' + attrValue + '"]');
    if (el) el.setAttribute('content', content);
  }

  window.FMI18N = { apply: apply, t: t, lang: currentLang };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
