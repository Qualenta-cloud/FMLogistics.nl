/* =====================================================================
   F&M LOGISTICS · main.js
   Navigatie, wereldbol in de hero, scroll-reveal, tijdlijnen, accordeon
   en het aanvraagformulier. Vanilla JavaScript, geen afhankelijkheden.
   ===================================================================== */

(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- kop van de pagina ----------
     Boven de vouw is de balk doorzichtig en hoort hij bij de hero. Zodra er
     gescrold wordt zakt hij dicht op het merkblauw en loopt op de onderrand
     een amberen streep mee met de leesvoortgang (--read). */
  function initHeader() {
    var top = document.querySelector('.site-top');
    if (!top) return;
    var ticking = false;
    function update() {
      ticking = false;
      var y = window.scrollY || window.pageYOffset || 0;
      var span = document.documentElement.scrollHeight - window.innerHeight;
      top.classList.toggle('is-scrolled', y > 40);
      top.style.setProperty('--read', span > 20 ? Math.max(0, Math.min(1, y / span)) : 0);
    }
    function request() {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request, { passive: true });
    update();
  }

  /* ---------- mobiel menu met focus trap ---------- */
  function initMenu() {
    var toggle = document.querySelector('.nav-toggle');
    var menu = document.getElementById('mobile-menu');
    if (!toggle || !menu) return;
    var closeBtn = menu.querySelector('.menu-close');
    var lastFocus = null;

    function openMenu() {
      lastFocus = document.activeElement;
      menu.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      var first = menu.querySelector('a, button');
      if (first) first.focus();
      document.addEventListener('keydown', onKey);
    }
    function closeMenu() {
      menu.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
      if (lastFocus) lastFocus.focus();
    }
    function onKey(e) {
      if (e.key === 'Escape') { closeMenu(); return; }
      if (e.key !== 'Tab') return;
      var focusables = menu.querySelectorAll('a[href], button:not([disabled])');
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }

    toggle.addEventListener('click', function () {
      if (menu.classList.contains('is-open')) closeMenu(); else openMenu();
    });
    if (closeBtn) closeBtn.addEventListener('click', closeMenu);
    menu.querySelectorAll('nav a').forEach(function (a) {
      a.addEventListener('click', closeMenu);
    });
    menu.querySelectorAll('nav li').forEach(function (li, i) {
      li.style.setProperty('--i', i);
    });
  }

  /* ---------- scroll-reveal ---------- */
  function initReveal() {
    var items = document.querySelectorAll('[data-reveal]');
    if (!items.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    document.querySelectorAll('[data-reveal-group]').forEach(function (group) {
      group.querySelectorAll('[data-reveal]').forEach(function (child, i) {
        child.style.setProperty('--rd', (i * 70) + 'ms');
      });
    });
    /* De drempel van 15 procent werkt voor blokken die in het venster passen.
       Een blok dat hoger is dan het venster haalt die drempel nooit voordat er
       gescrold wordt: op de contactpagina bleven het formulier en de
       gegevenskolom (ruim duizend pixels hoog) daardoor op een breed scherm
       onzichtbaar staan, met een leeg wit vlak onder de kop tot je een tikje
       scrolde. Zulke blokken verschijnen nu zodra ze in beeld komen. */
    function toon(el) {
      el.classList.add('is-in');
      io.unobserve(el);
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var hoogerDanVenster = entry.boundingClientRect.height > window.innerHeight * 0.55;
        if (hoogerDanVenster || entry.intersectionRatio >= 0.15) toon(entry.target);
      });
    }, { threshold: [0, 0.15], rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });

    /* Vangnet voor de eerste weergave. Zodra alles geladen is en de opmaak
       definitief staat, mag niets wat al in beeld staat nog onzichtbaar zijn.
       Een bezoeker die nog niet gescrold heeft hoort een afgemaakte pagina te
       zien, geen leeg vlak dat wacht op een muisbeweging. */
    function toonWatAlInBeeldStaat() {
      items.forEach(function (el) {
        if (el.classList.contains('is-in')) return;
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) toon(el);
      });
    }
    if (document.readyState === 'complete') toonWatAlInBeeldStaat();
    else window.addEventListener('load', toonWatAlInBeeldStaat, { once: true });
  }

  /* ---------- hero: woord-voor-woord reveal van de H1 ---------- */
  function wrapHeroWords() {
    var h1 = document.querySelector('.hero h1');
    if (!h1) return;
    /* Op smalle schermen geen woordmaskers: die verhinderen het afbreken van
       lange woorden zoals "verantwoordelijkheid". */
    if (reduceMotion || window.innerWidth < 720) return;

    var idx = 0;
    function makeWord(text) {
      var outer = document.createElement('span');
      outer.className = 'w';
      var inner = document.createElement('span');
      inner.style.setProperty('--i', idx++);
      inner.textContent = text;
      outer.appendChild(inner);
      return outer;
    }
    var frag = document.createDocumentFragment();
    h1.textContent.trim().split(/\s+/).forEach(function (word, i) {
      if (i) frag.appendChild(document.createTextNode(' '));
      frag.appendChild(makeWord(word));
    });
    h1.textContent = '';
    h1.appendChild(frag);
    h1.classList.add('is-ready');
  }

  /* =====================================================================
     DE WERELDBOL IN DE HERO
     Orthografische projectie op canvas. De bol draait volledig rond, want
     F&M regelt vervoer wereldwijd. Over de bol tekenen zich telkens nieuwe
     routes tussen wereldsteden, via de kortste weg over de bol. Kustlijnen
     komen uit assets/js/globe-data.js (Natural Earth).
     ===================================================================== */
  var DEG = Math.PI / 180, TAU = Math.PI * 2;

  /* Alleen steden die iedereen kent. Eerder stonden hier ook vakknooppunten
     als Laem Chabang, Jebel Ali en Callao: kloppend voor een expediteur, maar
     op een homepage zeggen die namen een bezoeker niets. De schrijfwijze is
     die van de vrachtbrief en dus taalneutraal (ROMA, WIEN, KOBENHAVN). */
  var CITIES = [
    /* Nederland: de vertrekpunten. */
    ['ROTTERDAM', 4.48, 51.92], ['AMSTERDAM', 4.90, 52.37],
    ['VENLO', 6.17, 51.37], ['EINDHOVEN', 5.48, 51.44], ['GRONINGEN', 6.57, 53.22],
    /* Europa, de kern van het werk */
    ['ANTWERPEN', 4.40, 51.22],
    ['DUISBURG', 6.76, 51.43], ['HAMBURG', 10.00, 53.55], ['BERLIN', 13.40, 52.52],
    ['MUNCHEN', 11.58, 48.14], ['PARIS', 2.35, 48.86], ['LONDON', -0.13, 51.51],
    ['MADRID', -3.70, 40.42], ['BARCELONA', 2.17, 41.39], ['LISBOA', -9.14, 38.72],
    ['MILANO', 9.19, 45.46], ['ROMA', 12.50, 41.90], ['WIEN', 16.37, 48.21],
    ['PRAHA', 14.42, 50.09], ['WARSZAWA', 21.01, 52.23], ['KOBENHAVN', 12.57, 55.68],
    ['STOCKHOLM', 18.07, 59.33], ['OSLO', 10.75, 59.91], ['ATHINA', 23.73, 37.98],
    ['ISTANBUL', 28.98, 41.01], ['LYON', 4.84, 45.76], ['BUDAPEST', 19.04, 47.50],
    ['HELSINKI', 24.94, 60.17],
    /* Midden-Oosten en Afrika */
    ['DUBAI', 55.27, 25.20], ['CAIRO', 31.24, 30.04], ['CASABLANCA', -7.62, 33.59],
    ['LAGOS', 3.39, 6.45], ['NAIROBI', 36.82, -1.29], ['JOHANNESBURG', 28.05, -26.20],
    ['CAPE TOWN', 18.42, -33.92],
    /* Azie */
    ['SHANGHAI', 121.47, 31.23], ['BEIJING', 116.41, 39.90], ['HONG KONG', 114.17, 22.32],
    ['SINGAPORE', 103.82, 1.35], ['SEOUL', 126.98, 37.57], ['TOKYO', 139.69, 35.69],
    ['MUMBAI', 72.88, 19.08], ['DELHI', 77.21, 28.61], ['BANGKOK', 100.50, 13.75],
    /* Amerika */
    ['NEW YORK', -74.01, 40.71], ['CHICAGO', -87.63, 41.88], ['LOS ANGELES', -118.24, 34.05],
    ['TORONTO', -79.38, 43.65], ['MONTREAL', -73.57, 45.50], ['MEXICO CITY', -99.13, 19.43],
    ['SAO PAULO', -46.63, -23.55],
    ['RIO DE JANEIRO', -43.20, -22.91], ['BUENOS AIRES', -58.38, -34.60],
    /* Oceanie */
    ['SYDNEY', 151.21, -33.87], ['MELBOURNE', 144.96, -37.81], ['AUCKLAND', 174.76, -36.85]
  ];

  /* Vaste corridors in plaats van willekeurige paren. Twee namen die door het
     toeval bij elkaar kwamen leverden ritten op die niemand rijdt; deze lijst
     is een selectie van verbindingen die daadwerkelijk bestaan, tussen steden
     die een bezoeker meteen plaatst.

     HOME_LANES vertrekken uit Nederland. Die krijgen voorrang: F&M zit in
     Valthermond en de bol hoort te laten zien dat het werk hier begint. */
  var HOME_LANES = [
    ['ROTTERDAM', 'MILANO'], ['ROTTERDAM', 'MADRID'], ['ROTTERDAM', 'WARSZAWA'],
    ['ROTTERDAM', 'ISTANBUL'], ['ROTTERDAM', 'NEW YORK'], ['ROTTERDAM', 'SHANGHAI'],
    ['ROTTERDAM', 'DUBAI'], ['ROTTERDAM', 'STOCKHOLM'], ['ROTTERDAM', 'LISBOA'],
    ['ROTTERDAM', 'ATHINA'], ['ROTTERDAM', 'CASABLANCA'], ['ROTTERDAM', 'SINGAPORE'],
    ['ROTTERDAM', 'MONTREAL'], ['ROTTERDAM', 'CAIRO'], ['ROTTERDAM', 'HELSINKI'],
    ['AMSTERDAM', 'LONDON'], ['AMSTERDAM', 'BARCELONA'], ['AMSTERDAM', 'ROMA'],
    ['AMSTERDAM', 'PRAHA'], ['AMSTERDAM', 'OSLO'], ['AMSTERDAM', 'WIEN'],
    ['AMSTERDAM', 'NEW YORK'], ['AMSTERDAM', 'DUBAI'], ['AMSTERDAM', 'MUNCHEN'],
    ['AMSTERDAM', 'BUDAPEST'], ['AMSTERDAM', 'DELHI'],
    ['VENLO', 'MILANO'], ['VENLO', 'WARSZAWA'], ['VENLO', 'BARCELONA'],
    ['VENLO', 'BERLIN'], ['VENLO', 'PARIS'], ['VENLO', 'WIEN'],
    ['EINDHOVEN', 'LONDON'], ['EINDHOVEN', 'PRAHA'], ['EINDHOVEN', 'LYON'],
    ['GRONINGEN', 'KOBENHAVN'], ['GRONINGEN', 'OSLO'],
    ['GRONINGEN', 'MILANO'], ['GRONINGEN', 'WARSZAWA'],
    /* Lange vaarten. Deze houden een Nederlands vertrekpunt in beeld op de
       standen waarop Europa naar de rand van de bol schuift. */
    ['ROTTERDAM', 'CHICAGO'], ['ROTTERDAM', 'LOS ANGELES'], ['ROTTERDAM', 'MEXICO CITY'],
    ['ROTTERDAM', 'SAO PAULO'], ['ROTTERDAM', 'MUMBAI'], ['ROTTERDAM', 'TOKYO'],
    ['ROTTERDAM', 'JOHANNESBURG'], ['ROTTERDAM', 'LAGOS'], ['ROTTERDAM', 'NAIROBI'],
    ['AMSTERDAM', 'HONG KONG'], ['AMSTERDAM', 'SINGAPORE'], ['AMSTERDAM', 'CAPE TOWN'],
    ['AMSTERDAM', 'TORONTO'], ['AMSTERDAM', 'BANGKOK'], ['AMSTERDAM', 'SEOUL'],
    ['AMSTERDAM', 'BUENOS AIRES'], ['AMSTERDAM', 'RIO DE JANEIRO']
  ];

  var LANES = [
    ['ANTWERPEN', 'LISBOA'], ['ANTWERPEN', 'ATHINA'],
    ['ANTWERPEN', 'NEW YORK'], ['ANTWERPEN', 'CASABLANCA'],
    ['DUISBURG', 'MILANO'], ['DUISBURG', 'WIEN'], ['DUISBURG', 'SHANGHAI'],
    ['DUISBURG', 'ISTANBUL'], ['DUISBURG', 'BARCELONA'],
    ['HAMBURG', 'OSLO'], ['HAMBURG', 'STOCKHOLM'], ['HAMBURG', 'WARSZAWA'],
    ['HAMBURG', 'NEW YORK'], ['BERLIN', 'PARIS'], ['BERLIN', 'ROMA'], ['BERLIN', 'MADRID'],
    ['MUNCHEN', 'MADRID'], ['MUNCHEN', 'ATHINA'], ['PARIS', 'LISBOA'], ['PARIS', 'ATHINA'],
    ['PARIS', 'CASABLANCA'], ['LONDON', 'MILANO'], ['LONDON', 'NEW YORK'], ['LONDON', 'DUBAI'],
    ['BARCELONA', 'ISTANBUL'], ['MILANO', 'KOBENHAVN'], ['MADRID', 'CASABLANCA'],
    ['WARSZAWA', 'ISTANBUL'], ['BUDAPEST', 'ISTANBUL'], ['HELSINKI', 'STOCKHOLM'],
    ['ISTANBUL', 'DUBAI'], ['ISTANBUL', 'CAIRO'], ['CAIRO', 'NAIROBI'],
    ['DUBAI', 'MUMBAI'], ['DUBAI', 'DELHI'], ['DUBAI', 'SINGAPORE'], ['DUBAI', 'NAIROBI'],
    ['MUMBAI', 'SINGAPORE'], ['DELHI', 'BANGKOK'], ['BANGKOK', 'SINGAPORE'],
    ['SHANGHAI', 'SINGAPORE'], ['SHANGHAI', 'TOKYO'], ['SHANGHAI', 'LOS ANGELES'],
    ['BEIJING', 'SEOUL'], ['SEOUL', 'TOKYO'], ['HONG KONG', 'SINGAPORE'],
    ['SINGAPORE', 'SYDNEY'], ['MELBOURNE', 'SINGAPORE'],
    /* Stille Oceaan: zonder deze verbindingen staat de bol een halve
       omwenteling lang leeg, want daar liggen vrijwel alleen zeeën. */
    ['TOKYO', 'LOS ANGELES'], ['TOKYO', 'SYDNEY'], ['SEOUL', 'LOS ANGELES'],
    ['SHANGHAI', 'SYDNEY'], ['HONG KONG', 'SYDNEY'], ['SINGAPORE', 'TOKYO'],
    ['LOS ANGELES', 'SYDNEY'], ['SYDNEY', 'AUCKLAND'], ['MELBOURNE', 'AUCKLAND'],
    ['TOKYO', 'BANGKOK'], ['BEIJING', 'SINGAPORE'],
    ['NEW YORK', 'CHICAGO'], ['NEW YORK', 'TORONTO'], ['NEW YORK', 'LOS ANGELES'],
    ['NEW YORK', 'SAO PAULO'], ['CHICAGO', 'LOS ANGELES'], ['LOS ANGELES', 'MEXICO CITY'],
    ['MONTREAL', 'CHICAGO'], ['LYON', 'MADRID'], ['LOS ANGELES', 'TORONTO'],
    ['CHICAGO', 'MEXICO CITY'], ['NEW YORK', 'BUENOS AIRES'], ['NEW YORK', 'LISBOA'],
    ['MEXICO CITY', 'SAO PAULO'], ['SAO PAULO', 'BUENOS AIRES'], ['SAO PAULO', 'CAPE TOWN'],
    ['RIO DE JANEIRO', 'BUENOS AIRES'], ['JOHANNESBURG', 'CAPE TOWN'],
    ['MUMBAI', 'NAIROBI'], ['DUBAI', 'JOHANNESBURG'], ['DELHI', 'SINGAPORE'],
    ['LAGOS', 'CASABLANCA'], ['LAGOS', 'NAIROBI'], ['LAGOS', 'CAPE TOWN']
  ];

  function vec(lon, lat) {
    var l = lon * DEG, p = lat * DEG, cp = Math.cos(p);
    return [cp * Math.cos(l), cp * Math.sin(l), Math.sin(p)];
  }
  function toLonLat(v) {
    return [Math.atan2(v[1], v[0]) / DEG, Math.asin(Math.max(-1, Math.min(1, v[2]))) / DEG];
  }
  function slerp(a, b, t) {
    var dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
    var w = Math.acos(dot);
    if (w < 1e-6) return a.slice();
    var s = Math.sin(w), f1 = Math.sin((1 - t) * w) / s, f2 = Math.sin(t * w) / s;
    return [a[0] * f1 + b[0] * f2, a[1] * f1 + b[1] * f2, a[2] * f1 + b[2] * f2];
  }
  function angleBetween(a, b) {
    var dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
    return Math.acos(dot) / DEG;
  }

  function initGlobe() {
    var wrap = document.querySelector('.hero-globe');
    if (!wrap || typeof GLOBE_COAST === 'undefined') return;
    var canvas = wrap.querySelector('canvas');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var labels = [wrap.querySelector('[data-glabel="a"]'), wrap.querySelector('[data-glabel="b"]')];

    var W = 0, H = 0, R = 0, cx = 0, cy = 0, rectLeft = 0;
    var lam0 = 12, phi0 = 46, sinPhi0 = 0, cosPhi0 = 1;
    /* Het vrije vlak: de strook van het canvas die rechts van de tekst ligt en
       binnen het venster valt. Alleen daar mag een route landen. */
    var clearMin = 0, clearMax = 0, routesOn = false;

    /* De werkelijke inktbreedte van een tekstblok, niet de breedte van het
       kader eromheen. Zo schuift het vrije vlak vanzelf mee met de taal en
       met de vensterbreedte. */
    function inkRight(el) {
      if (!el) return 0;
      var box = el.getBoundingClientRect();
      try {
        var range = document.createRange();
        range.selectNodeContents(el);
        var rects = range.getClientRects(), max = 0, i;
        for (i = 0; i < rects.length; i++) if (rects[i].right > max) max = rects[i].right;
        range.detach && range.detach();
        if (max) return max;
      } catch (e) { /* oudere browser */ }
      return box.right;
    }

    function measureClearZone() {
      var pad = Math.max(48, Math.min(96, W * 0.06));
      var edge = 0;
      ['.hero h1', '.hero .lead'].forEach(function (sel) {
        edge = Math.max(edge, inkRight(document.querySelector(sel)));
      });
      var actions = document.querySelector('.hero-actions');
      if (actions) edge = Math.max(edge, actions.getBoundingClientRect().right);

      /* clientWidth en niet innerWidth: die laatste telt de schuifbalk mee, en
         dan zou een label er half achter kunnen vallen. */
      var vw = document.documentElement.clientWidth || window.innerWidth;
      clearMin = edge + pad - rectLeft;
      clearMax = vw - 24 - rectLeft;
      routesOn = vw >= 768 && (clearMax - clearMin) > R * 0.5;
      if (routesOn) measureAvailability();
    }

    function resize() {
      var rect = wrap.getBoundingClientRect();
      if (!rect.width) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = rect.width; H = rect.height; rectLeft = rect.left;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.min(W, H) * 0.5 - 2;
      cx = W / 2; cy = H / 2;
      measureClearZone();
    }

    /* projectie: geeft null terug als het punt aan de achterkant zit */
    function proj(lon, lat) {
      var l = (lon - lam0) * DEG, p = lat * DEG;
      var cp = Math.cos(p), sp = Math.sin(p), cl = Math.cos(l);
      if (sinPhi0 * sp + cosPhi0 * cp * cl <= 0.002) return null;
      return [cx + R * cp * Math.sin(l), cy - R * (cosPhi0 * sp - sinPhi0 * cp * cl)];
    }

    function strokeFlat(flat, style, width) {
      ctx.beginPath();
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      var pen = false;
      for (var i = 0; i < flat.length; i += 2) {
        var q = proj(flat[i], flat[i + 1]);
        if (!q) { pen = false; continue; }
        if (pen) ctx.lineTo(q[0], q[1]); else { ctx.moveTo(q[0], q[1]); pen = true; }
      }
      ctx.stroke();
    }

    /* graticule wordt één keer opgebouwd als reeks lijnen */
    var GRAT = (function () {
      var lines = [];
      var lon, lat, f;
      for (lon = -180; lon < 180; lon += 20) {
        f = [];
        for (lat = -84; lat <= 84; lat += 4) { f.push(lon, lat); }
        lines.push(f);
      }
      for (lat = -60; lat <= 80; lat += 20) {
        f = [];
        for (lon = -180; lon <= 180; lon += 4) { f.push(lon, lat); }
        lines.push(f);
      }
      return lines;
    })();

    /* ---- routes ---- */
    var SAMPLES = 72;

    /* Namen omzetten naar de stadsrecords, één keer bij het laden. */
    var BY_NAME = {};
    CITIES.forEach(function (c) { BY_NAME[c[0]] = c; });
    var CORRIDORS = [];
    function addLanes(list, home) {
      list.forEach(function (pair) {
        var a = BY_NAME[pair[0]], b = BY_NAME[pair[1]];
        if (!a || !b || a === b) return;
        var va = vec(a[1], a[2]), vb = vec(b[1], b[2]);
        var d = angleBetween(va, vb);
        /* De ondergrens stond op 10 graden, uit de tijd dat de bol nog een
           kolom naast de tekst was. Op dit formaat is 3 graden al een lijn van
           enkele tientallen pixels, en juist de korte Europese ritten zijn het
           dagelijkse werk. Boven de 140 graden buigt een boog om de bol heen. */
        if (d < 3 || d > 140) return;
        CORRIDORS.push({ a: a, b: b, va: va, vb: vb, home: home });
      });
    }
    addLanes(HOME_LANES, true);
    addLanes(LANES, false);

    /* Een eindpunt telt mee als het aan de voorkant van de bol staat, niet op
       de rand ligt, in beeld valt én rechts van de tekst blijft. */
    function usable(city, margin) {
      var q = proj(city[1], city[2]);
      if (!q) return null;
      var dx = q[0] - cx, dy = q[1] - cy;
      if (dx * dx + dy * dy > (R * 0.86) * (R * 0.86)) return null;
      if (q[0] < clearMin + margin || q[0] > clearMax - margin) return null;
      if (q[1] < H * 0.1 || q[1] > H * 0.9) return null;
      return q;
    }

    /* De boog zelf mag ook niet de tekst in zwenken. */
    function arcStaysClear(pts) {
      for (var i = 0; i <= SAMPLES; i += 6) {
        var q = proj(pts[i][0], pts[i][1]);
        if (!q || q[0] < clearMin - 10) return false;
      }
      return true;
    }

    var DRAW_MS = 2100, HOLD_MS = 3600, FADE_MS = 1000;

    /* Er lopen meerdere zendingen tegelijk, maar niet zoveel dat het een
       spinnenweb wordt: één hoofdroute met de plaatsnamen erbij, en daarnaast
       hooguit twee stillere lijnen. De hoofdroute vertrekt bij voorkeur uit
       Nederland; alleen als er even geen Nederlandse corridor in beeld staat
       valt hij terug op de rest. */
    var MAX_LIVE = 3;
    var live = [];
    var order = [], nextTry = 0, nextSpawn = 0;

    /* De bol draait niet overal even snel. Boven de Stille Oceaan ligt bijna
       niets, en bij een gelijkmatige draai stond er ruim een derde van de tijd
       geen enkele corridor in beeld. Daarom loopt hij door waar het leeg is en
       houdt hij in waar het netwerk ligt. Hij blijft een hele wereldbol die
       rond gaat, alleen niet met de onverschilligheid van een klok.

       Hoeveel er te zien valt hangt af van het vrije vlak, en dus van de
       vensterbreedte en van de lengte van de kop. De tabel wordt daarom bij
       elke hermeting opnieuw opgebouwd: voor elke stand van de bol tellen we
       hoeveel corridors er dan werkelijk passen. */
    var BUCKETS = 72, SPAN = 360 / BUCKETS, SPIN_MAX = 5;
    var AVAIL = [], SPIN_BASE = 360 / 150;

    function bucketOf(lon) {
      return Math.floor(((((lon + 180) % 360) + 360) % 360) / SPAN) % BUCKETS;
    }

    function measureAvailability() {
      if (!CORRIDORS.length || !R) return;
      var keepLam = lam0, keepSin = sinPhi0, keepCos = cosPhi0;
      phi0 = 22; sinPhi0 = Math.sin(phi0 * DEG); cosPhi0 = Math.cos(phi0 * DEG);
      var raw = [], b, k, n;
      for (b = 0; b < BUCKETS; b++) {
        lam0 = -180 + b * SPAN + SPAN / 2;
        n = 0;
        for (k = 0; k < CORRIDORS.length; k++) {
          if (usable(CORRIDORS[k].a, 14) && usable(CORRIDORS[k].b, 14)) n++;
        }
        raw.push(n);
      }
      var max = Math.max.apply(null, raw) || 1;
      AVAIL = raw.map(function (v) { return v / max; });
      /* Grondsnelheid zo kiezen dat een hele omwenteling nog altijd
         tweeënhalve minuut duurt, hoe ongelijk hij onderweg ook loopt. */
      var sum = 0;
      for (b = 0; b < BUCKETS; b++) sum += SPAN / (1 + SPIN_MAX * (1 - AVAIL[b]));
      SPIN_BASE = sum / 150;
      lam0 = keepLam; sinPhi0 = keepSin; cosPhi0 = keepCos;
    }

    function spinSpeed(lon) {
      if (!AVAIL.length) return 1;
      return 1 + SPIN_MAX * (1 - AVAIL[bucketOf(lon)]);
    }

    function deck() {
      if (order.length) return;
      order = CORRIDORS.slice();
      for (var s = order.length - 1; s > 0; s--) {
        var r = (Math.random() * (s + 1)) | 0, tmp = order[s];
        order[s] = order[r]; order[r] = tmp;
      }
    }

    function isLive(lane) {
      for (var i = 0; i < live.length; i++) if (live[i].lane === lane) return true;
      return false;
    }

    /* homeOnly: 1 = alleen Nederlandse vertrekpunten, 0 = alles mag */
    function pickRoute(now, lead, homeOnly) {
      deck();
      for (var k = 0; k < order.length; k++) {
        var lane = order[k];
        if (homeOnly && !lane.home) continue;
        if (isLive(lane)) continue;
        if (!usable(lane.a, 14) || !usable(lane.b, 14)) continue;
        var pts = [], i;
        for (i = 0; i <= SAMPLES; i++) pts.push(toLonLat(slerp(lane.va, lane.vb, i / SAMPLES)));
        if (!arcStaysClear(pts)) continue;
        order.splice(k, 1);                /* niet twee keer achter elkaar dezelfde */
        return {
          lane: lane, a: lane.a, b: lane.b, pts: pts, born: now, lead: lead,
          /* elke lijn een eigen standtijd, anders ademen ze in de maat */
          hold: HOLD_MS + (lead ? 0 : (Math.random() * 2600 - 500))
        };
      }
      return null;
    }

    function updateRoutes(now) {
      var i;
      /* afgelopen lijnen opruimen */
      for (i = live.length - 1; i >= 0; i--) {
        if (now - live[i].born > DRAW_MS + live[i].hold + FADE_MS) live.splice(i, 1);
      }
      if (now < nextTry) return;

      var hasLead = false;
      for (i = 0; i < live.length; i++) if (live[i].lead) hasLead = true;

      var fresh = null;
      if (!hasLead) {
        fresh = pickRoute(now, true, true) || pickRoute(now, true, false);
      } else if (live.length < MAX_LIVE && now > nextSpawn) {
        fresh = pickRoute(now, false, Math.random() < 0.6);
        if (!fresh) fresh = pickRoute(now, false, false);
      }

      if (fresh) {
        live.push(fresh);
        nextSpawn = now + 1500 + Math.random() * 1800;
      } else {
        /* Even niets bruikbaars in beeld. De bol draait door, dus rustig
           opnieuw proberen in plaats van elk beeld de hele lijst aflopen. */
        nextTry = now + 360;
      }
    }

    function hideLabel(el) {
      if (!el) return;
      el.style.opacity = '0';
      el.classList.remove('is-on');
    }

    /* Het label staat naast het knooppunt, maar klapt naar de andere kant
       zodra het anders de vensterrand uit zou lopen. */
    function setLabel(el, city, alpha) {
      if (!el) return;
      if (!city || alpha <= 0.02) { hideLabel(el); return; }
      var q = proj(city[1], city[2]);
      if (!q) { hideLabel(el); return; }
      el.textContent = city[0];
      var flip = rectLeft + q[0] > window.innerWidth - 190;
      el.style.left = Math.round(q[0]) + 'px';
      el.style.top = Math.round(q[1]) + 'px';
      el.style.transform = flip ? 'translate(calc(-100% - 14px), -50%)' : 'translate(14px, -50%)';
      el.style.opacity = alpha;
      el.classList.add('is-on');
      return flip;
    }

    /* Knooppunt in de vorm van een vierkantje met een streepje naar het label:
       de tekens van een verzendlabel, niet van een landkaart. */
    function marker(q, alpha, flip, lead) {
      var s = lead ? 3 : 2;
      ctx.fillStyle = 'rgba(233,161,59,' + alpha + ')';
      ctx.fillRect(q[0] - s, q[1] - s, s * 2, s * 2);
      ctx.lineWidth = 1;
      if (!lead) return;
      ctx.strokeStyle = 'rgba(255,214,150,' + (alpha * 0.55) + ')';
      ctx.strokeRect(q[0] - 6.5, q[1] - 6.5, 13, 13);
      ctx.beginPath();
      ctx.moveTo(q[0] + (flip ? -7 : 7), q[1]);
      ctx.lineTo(q[0] + (flip ? -13 : 13), q[1]);
      ctx.strokeStyle = 'rgba(233,161,59,' + (alpha * 0.7) + ')';
      ctx.stroke();
    }

    function drawRoutes(now) {
      if (!routesOn) {
        live.length = 0;
        setLabel(labels[0], null, 0);
        setLabel(labels[1], null, 0);
        return;
      }
      if (!reduceMotion) updateRoutes(now);   /* het stilstaande beeld zet zelf op */
      var i, drewLead = false;
      /* de stille lijnen eerst, zodat de hoofdroute er bovenop komt */
      for (i = 0; i < live.length; i++) if (!live[i].lead) drawRoute(now, live[i]);
      for (i = 0; i < live.length; i++) if (live[i].lead) { drawRoute(now, live[i]); drewLead = true; }
      if (!drewLead) {
        setLabel(labels[0], null, 0);
        setLabel(labels[1], null, 0);
      }
    }

    function drawRoute(now, route) {
      var lead = route.lead;
      var age = now - route.born;
      var alpha = 1, frac = 1;
      if (age < DRAW_MS) {
        frac = age / DRAW_MS;
        frac = 1 - Math.pow(1 - frac, 3);            /* ease-out */
      } else if (age > DRAW_MS + route.hold) {
        alpha = 1 - (age - DRAW_MS - route.hold) / FADE_MS;
        if (alpha <= 0) return;
      }
      if (!lead) alpha *= 0.5;                       /* bijrol, dus zachter */

      var pts = route.pts;
      var upto = frac * (pts.length - 1);
      var last = Math.floor(upto);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      /* De boog twee keer: eerst breed en zacht als lichtspoor, daarna scherp.
         Dat leest als een lijn die licht geeft in plaats van een streep. */
      var pass, pen, i, q;
      for (pass = 0; pass < 2; pass++) {
        ctx.beginPath();
        ctx.strokeStyle = pass ? (lead ? 'rgba(255,197,116,.98)' : 'rgba(233,161,59,.9)')
                               : 'rgba(233,161,59,.2)';
        ctx.lineWidth = pass ? (lead ? 1.6 : 1.1) : (lead ? 6 : 4);
        pen = false;
        for (i = 0; i <= last; i++) {
          q = proj(pts[i][0], pts[i][1]);
          if (!q) { pen = false; continue; }
          if (pen) ctx.lineTo(q[0], q[1]); else { ctx.moveTo(q[0], q[1]); pen = true; }
        }
        /* laatste, deels afgelegde segment */
        if (last < pts.length - 1 && pen) {
          var t = upto - last;
          var p0 = pts[last], p1 = pts[last + 1];
          var mid = proj(p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t);
          if (mid) ctx.lineTo(mid[0], mid[1]);
        }
        ctx.stroke();
      }

      /* Alleen de hoofdroute krijgt de plaatsnamen. Twee labels per lijn maal
         drie lijnen zou de bol dichtplakken. */
      var flipA = false, flipB = false;
      if (lead) {
        flipA = setLabel(labels[0], route.a, alpha);
        flipB = setLabel(labels[1], route.b, frac >= 0.999 ? alpha : 0);
      }

      var qa = proj(route.a[1], route.a[2]);
      if (qa) marker(qa, lead ? 1 : 0.75, flipA, lead);
      if (frac >= 0.999) {
        var qb = proj(route.b[1], route.b[2]);
        if (qb) marker(qb, lead ? 1 : 0.75, flipB, lead);
      }

      /* vertrekring: één korte tik op het moment dat de lijn losgaat */
      if (qa && age < 1100) {
        var rt = age / 1100;
        ctx.beginPath();
        ctx.arc(qa[0], qa[1], 8 + rt * 26, 0, TAU);
        ctx.strokeStyle = 'rgba(233,161,59,' + (0.5 * (1 - rt)) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      /* zending die de route aflegt zolang de lijn blijft staan */
      if (lead && age > DRAW_MS && age < DRAW_MS + route.hold) {
        var tt = ((age - DRAW_MS) % 1900) / 1900;
        var idx = tt * (pts.length - 1);
        var i0 = Math.floor(idx), ft = idx - i0;
        var a0 = pts[i0], a1 = pts[Math.min(i0 + 1, pts.length - 1)];
        var moving = proj(a0[0] + (a1[0] - a0[0]) * ft, a0[1] + (a1[1] - a0[1]) * ft);
        if (moving) {
          ctx.beginPath();
          ctx.arc(moving[0], moving[1], 2.8, 0, TAU);
          ctx.fillStyle = 'rgba(255,226,178,1)';
          ctx.shadowColor = 'rgba(233,161,59,.95)';
          ctx.shadowBlur = 12;
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
      ctx.restore();
    }

    /* Alle knooppunten als stille achtergrond: het netwerk is er ook wanneer
       er even geen route loopt. Dichter bij de rand van de bol doven ze uit. */
    function drawNetwork() {
      var i, q, dx, dy, d2, a;
      for (i = 0; i < CITIES.length; i++) {
        q = proj(CITIES[i][1], CITIES[i][2]);
        if (!q) continue;
        dx = q[0] - cx; dy = q[1] - cy;
        d2 = (dx * dx + dy * dy) / (R * R);
        if (d2 > 0.94) continue;
        a = 0.3 * (1 - d2 * 0.85);
        ctx.fillStyle = 'rgba(201,218,240,' + a.toFixed(3) + ')';
        ctx.fillRect(q[0] - 1, q[1] - 1, 2, 2);
      }
    }

    function frame(now) {
      if (!W) resize();
      ctx.clearRect(0, 0, W, H);

      sinPhi0 = Math.sin(phi0 * DEG);
      cosPhi0 = Math.cos(phi0 * DEG);

      /* dampkring: een zachte kern die de bol massa geeft */
      var core = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, R);
      core.addColorStop(0, 'rgba(30,90,168,.13)');
      core.addColorStop(0.7, 'rgba(30,90,168,.06)');
      core.addColorStop(1, 'rgba(30,90,168,0)');
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU);
      ctx.fillStyle = core; ctx.fill();

      var g;
      for (g = 0; g < GRAT.length; g++) strokeFlat(GRAT[g], 'rgba(242,245,250,.075)', 1);
      for (g = 0; g < GLOBE_COAST.length; g++) strokeFlat(GLOBE_COAST[g], 'rgba(242,245,250,.26)', 1);

      /* rand donkerder maken. Dat is wat een cirkel tot een bol maakt: het
         beeld loopt naar de omtrek toe weg in plaats van vlak af te breken. */
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
      var vig = ctx.createRadialGradient(cx, cy, R * 0.5, cx, cy, R);
      vig.addColorStop(0, 'rgba(4,18,43,0)');
      vig.addColorStop(1, 'rgba(4,18,43,.6)');
      ctx.fillStyle = vig; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      ctx.restore();

      /* de omtrek zelf, plus een dunne gloed erbuiten */
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU);
      ctx.strokeStyle = 'rgba(201,218,240,.16)';
      ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, R + 1.5, 0, TAU);
      ctx.strokeStyle = 'rgba(30,90,168,.28)';
      ctx.lineWidth = 3; ctx.stroke();

      drawNetwork();
      drawRoutes(now);
    }

    /* ---- aandrijving ---- */
    resize();
    window.addEventListener('resize', function () { resize(); if (reduceMotion) staticFrame(); }, { passive: true });
    /* De tekst bepaalt het vrije vlak; na een taalwissel klopt de oude meting
       niet meer, want de Engelse kop is korter. */
    document.addEventListener('fm:langapplied', function () {
      window.requestAnimationFrame(function () { measureClearZone(); live.length = 0; });
    });
    /* De kop is bij de eerste meting nog in de terugvalletter gezet en dus
       smaller of breder dan straks. Opnieuw meten zodra de webletters staan. */
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { resize(); }).catch(function () {});
    }

    function staticFrame() {
      /* Eén stilstaand beeld voor wie beweging heeft uitgezet: Europa staat
         rechts van de tekst, met Rotterdam naar Milano als hoofdroute en
         Rotterdam naar Istanbul erachter. De leeftijd valt precies in de
         rustfase, dus er beweegt niets en er fadet niets uit. */
      lam0 = -20; phi0 = 24;
      sinPhi0 = Math.sin(phi0 * DEG); cosPhi0 = Math.cos(phi0 * DEG);
      live.length = 0;
      [['ROTTERDAM', 'MILANO', true], ['ROTTERDAM', 'ISTANBUL', false]].forEach(function (t) {
        var a = BY_NAME[t[0]], b = BY_NAME[t[1]], i;
        if (!a || !b) return;
        var va = vec(a[1], a[2]), vb = vec(b[1], b[2]), pts = [];
        for (i = 0; i <= SAMPLES; i++) pts.push(toLonLat(slerp(va, vb, i / SAMPLES)));
        live.push({ lane: null, a: a, b: b, pts: pts, born: -(DRAW_MS + 20), lead: t[2], hold: HOLD_MS });
      });
      frame(0);
    }

    if (reduceMotion) { staticFrame(); return; }

    var t0 = performance.now(), lastPaint = 0, prevT = t0, running = true, visible = true;
    lam0 = -20;                                      /* start met Europa rechts van de tekst */

    function loop(now) {
      if (!running) return;
      if (visible && now - lastPaint > 32) {         /* rond de 30 beelden per seconde */
        lastPaint = now;
        /* De stap volgt de klok en niet het beeldnummer, zodat de bol even
           snel draait op een scherm van 60 als op een van 120 hertz. Na een
           tabblad op de achtergrond kan het gat groot zijn; die begrenzen we,
           anders springt de bol een kwartslag door. */
        var dt = Math.min(0.12, (now - prevT) / 1000);
        prevT = now;
        lam0 -= SPIN_BASE * spinSpeed(lam0) * dt;
        if (lam0 < -360) lam0 += 360;
        phi0 = 22 + 9 * Math.sin((now - t0) / 31000);
        frame(now);
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    document.addEventListener('visibilitychange', function () {
      visible = !document.hidden;
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting && !document.hidden;
      }, { threshold: 0 }).observe(wrap);
    }
  }

  /* ---------- horizontale tijdlijn (home) ---------- */
  function initTimeline() {
    var tl = document.querySelector('.timeline');
    if (!tl) return;
    var steps = tl.querySelectorAll('.tl-step');
    if (reduceMotion) {
      tl.style.setProperty('--tl-progress', 1);
      steps.forEach(function (s) { s.classList.add('is-passed'); });
      return;
    }
    var ticking = false;
    function update() {
      ticking = false;
      var rect = tl.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = (vh * 0.8 - rect.top) / (rect.height + vh * 0.3);
      p = Math.max(0, Math.min(1, p));
      tl.style.setProperty('--tl-progress', p);
      steps.forEach(function (s, i) {
        s.classList.toggle('is-passed', p >= (i + 0.6) / steps.length);
      });
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ---------- verticale voortgangslijn (werkwijze) ---------- */
  function initStepsFlow() {
    var flow = document.querySelector('.steps-flow');
    if (!flow) return;
    var blocks = flow.querySelectorAll('.step-block');
    if (reduceMotion) {
      flow.style.setProperty('--flow-progress', 1);
      blocks.forEach(function (b) { b.classList.add('is-passed'); });
      return;
    }
    var ticking = false;
    function update() {
      ticking = false;
      var rect = flow.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = (vh * 0.6 - rect.top) / rect.height;
      p = Math.max(0, Math.min(1, p));
      flow.style.setProperty('--flow-progress', p);
      blocks.forEach(function (b) {
        b.classList.toggle('is-passed', b.getBoundingClientRect().top < vh * 0.6);
      });
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ---------- netwerkkaart tekent bij scroll-in ---------- */
  function initNetMap() {
    var map = document.querySelector('.net-map');
    if (!map) return;
    map.querySelectorAll('.arc, .city').forEach(function (el, i) {
      el.style.setProperty('--i', i % 8);
    });
    if (reduceMotion || !('IntersectionObserver' in window)) { map.classList.add('is-in'); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { map.classList.add('is-in'); io.unobserve(map); }
      });
    }, { threshold: 0.3 });
    io.observe(map);
  }

  /* ---------- FAQ-accordeon ---------- */
  function initFaq() {
    document.querySelectorAll('.faq-item').forEach(function (item) {
      var btn = item.querySelector('.faq-q');
      if (!btn) return;
      btn.addEventListener('click', function () {
        var open = item.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
  }

  /* ---------- aanvraagformulier ---------- */
  function initForm() {
    var form = document.getElementById('request-form');
    if (!form) return;
    var success = document.getElementById('form-success');
    var problem = document.getElementById('form-problem');

    /* tijdstempel: de serverfunctie weigert inzendingen die binnen enkele
       seconden na het laden binnenkomen, want dat is bijna altijd een bot */
    var stamp = form.querySelector('[name="_t"]');
    if (stamp) stamp.value = String(Date.now());

    /* Uitkomst van een verzending zonder JavaScript. De serverfunctie stuurt
       terug met ?verzonden=1 als de mail is aangenomen, en anders met ?fout=1
       (of ?fout=velden bij onvolledige invoer). Alleen het eerste geval mag de
       bevestiging tonen; bij een fout krijgt de bezoeker het telefoonnummer en
       het mailadres te zien, zodat een aanvraag nooit stilletjes verdwijnt. */
    try {
      var q = new URLSearchParams(location.search);
      if (q.get('verzonden') === '1' && success) {
        success.classList.add('is-visible');
      } else if (q.get('fout') && problem) {
        var p = problem.querySelector('p');
        if (p && q.get('fout') === 'velden') {
          /* de sleutel meeverhuizen, zodat een taalwissel de juiste tekst houdt */
          p.setAttribute('data-i18n', 'contact.f.incomplete');
          if (window.FMI18N) p.innerHTML = window.FMI18N.t('contact.f.incomplete');
        }
        problem.classList.add('is-visible');
      }
    } catch (e) { /* oudere browser */ }

    function fieldError(field, key) {
      var wrap = field.closest('.field');
      var err = wrap ? wrap.querySelector('.ferr') : null;
      if (key) {
        field.setAttribute('aria-invalid', 'true');
        if (wrap) wrap.classList.add('has-error');
        if (err) err.textContent = window.FMI18N ? window.FMI18N.t(key) : key;
      } else {
        field.removeAttribute('aria-invalid');
        if (wrap) wrap.classList.remove('has-error');
      }
    }

    function validate() {
      var ok = true, firstBad = null;
      form.querySelectorAll('[data-required]').forEach(function (field) {
        var bad = null;
        if (field.type === 'checkbox') {
          if (!field.checked) bad = 'contact.err.consent';
        } else if (!field.value.trim()) {
          bad = 'contact.err.required';
        } else if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(field.value.trim())) {
          bad = 'contact.err.email';
        }
        fieldError(field, bad);
        if (bad) { ok = false; if (!firstBad) firstBad = field; }
      });
      if (firstBad) firstBad.focus();
      return ok;
    }

    form.querySelectorAll('[data-required]').forEach(function (field) {
      field.addEventListener('input', function () { fieldError(field, null); });
      field.addEventListener('change', function () { fieldError(field, null); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (problem) problem.classList.remove('is-visible');
      if (!validate()) return;

      var btn = form.querySelector('button[type="submit"]');
      if (btn) btn.setAttribute('disabled', 'disabled');

      fetch(form.getAttribute('action'), {
        method: 'POST',
        body: new FormData(form),
        headers: { 'Accept': 'application/json' }
      }).then(function (res) {
        return res.json().catch(function () { return { ok: res.ok }; });
      }).then(function (data) {
        if (btn) btn.removeAttribute('disabled');
        if (data && data.ok) showSuccess(); else showProblem();
      }).catch(function () {
        if (btn) btn.removeAttribute('disabled');
        showProblem();
      });
    });

    function showSuccess() {
      form.reset();
      if (stamp) stamp.value = String(Date.now());
      if (success) {
        success.classList.add('is-visible');
        success.setAttribute('tabindex', '-1');
        success.focus({ preventScroll: false });
        success.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
      }
    }
    function showProblem() {
      if (!problem) return;
      problem.classList.add('is-visible');
      problem.setAttribute('tabindex', '-1');
      problem.focus({ preventScroll: false });
    }
  }

  /* ---------- na een taalwissel de hero-H1 opnieuw opbouwen ---------- */
  var firstApply = true;
  document.addEventListener('fm:langapplied', function () {
    if (firstApply) { firstApply = false; return; }
    var h1 = document.querySelector('.hero h1');
    if (h1) { h1.classList.remove('is-ready'); wrapHeroWords(); }
  });

  /* ---------- start ---------- */
  function init() {
    initHeader();
    initMenu();
    initReveal();
    wrapHeroWords();
    initGlobe();
    initTimeline();
    initStepsFlow();
    initNetMap();
    initFaq();
    initForm();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
