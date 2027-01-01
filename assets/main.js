/* Slates to States — shared script (~2 KB). Theme, menu, tabs, filters, reveal, demo playback, video carousel. */
(function () {
  var d = document, root = d.documentElement, $ = function (s, c) { return (c || d).querySelector(s); }, $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  d.body.classList.remove('no-js');
  var y = $('#y, .year'); if (y) y.textContent = new Date().getFullYear();

  /* Country and currency selector. USD remains the source currency for prices. */
  var countries = [
    { code: 'IN', name: 'India', currency: 'INR', locale: 'en-IN' },
    { code: 'US', name: 'United States', currency: 'USD', locale: 'en-US' },
    { code: 'GB', name: 'United Kingdom', currency: 'GBP', locale: 'en-GB' },
    { code: 'CA', name: 'Canada', currency: 'CAD', locale: 'en-CA' },
    { code: 'AU', name: 'Australia', currency: 'AUD', locale: 'en-AU' },
    { code: 'AE', name: 'United Arab Emirates', currency: 'AED', locale: 'en-AE' },
    { code: 'SG', name: 'Singapore', currency: 'SGD', locale: 'en-SG' },
    { code: 'DE', name: 'Germany', currency: 'EUR', locale: 'de-DE' },
    { code: 'FR', name: 'France', currency: 'EUR', locale: 'fr-FR' },
    { code: 'NL', name: 'Netherlands', currency: 'EUR', locale: 'nl-NL' },
    { code: 'NZ', name: 'New Zealand', currency: 'NZD', locale: 'en-NZ' },
    { code: 'SA', name: 'Saudi Arabia', currency: 'SAR', locale: 'en-SA' },
    { code: 'ZA', name: 'South Africa', currency: 'ZAR', locale: 'en-ZA' },
    { code: 'OT', name: 'Other', currency: 'USD', locale: 'en-US' }
  ];
  var countryKey = 'site-country';
  var rateKey = 'site-usd-rates';
  var selectedCountry = null, rates = null, ratesDate = '', ratesFetchedAt = 0, ratesRequest = null;
  try {
    var savedCountry = localStorage.getItem(countryKey);
    selectedCountry = countries.filter(function (c) { return c.code === savedCountry; })[0] || null;
  } catch (e) {}
  try {
    var cachedRates = JSON.parse(localStorage.getItem(rateKey) || 'null');
    if (cachedRates && cachedRates.rates && cachedRates.fetchedAt && Date.now() - cachedRates.fetchedAt < 86400000) {
      rates = cachedRates.rates; ratesDate = cachedRates.date || ''; ratesFetchedAt = cachedRates.fetchedAt;
    }
  } catch (e) {}
  function currentCurrency() {
    var preferred = selectedCountry ? selectedCountry.currency : 'USD';
    return rates && rates[preferred] ? preferred : 'USD';
  }
  function formatMoney(amount) {
    var code = currentCurrency(), rate = code === 'USD' ? 1 : rates[code];
    var locale = selectedCountry ? selectedCountry.locale : 'en-US';
    return new Intl.NumberFormat(locale, { style: 'currency', currency: code, maximumFractionDigits: 0 }).format(amount * rate);
  }
  function applyCurrency() {
    var code = currentCurrency();
    $$('[data-money-usd]').forEach(function (el) {
      el.textContent = (el.dataset.moneyPrefix || '') + formatMoney(+el.dataset.moneyUsd);
    });
    var button = $('#site-currency-button');
    if (button) {
      var country = selectedCountry || countries[countries.length - 1];
      button.textContent = country.code + ' · ' + code;
      button.title = 'Country: ' + country.name + '. Prices shown in ' + code + '. Click to change.';
      button.setAttribute('aria-label', button.title);
    }
    var note = $('#rate-calc .calc-note');
    if (note) {
      if (selectedCountry && selectedCountry.currency !== code) {
        note.textContent = 'Live conversion to ' + selectedCountry.currency + ' is unavailable; estimates are shown in USD. We confirm a fixed price within 24 hours.';
      } else if (code !== 'USD') {
        note.textContent = 'Estimate converted from USD to ' + code + ' using exchange rates dated ' + (ratesDate || 'today') + '. We confirm a fixed price within 24 hours.';
      } else {
        note.textContent = 'Estimate shown in USD. We confirm a fixed price within 24 hours.';
      }
    }
    d.dispatchEvent(new Event('sitecurrencychange'));
  }
  function loadRates(force) {
    if (!force && rates && Date.now() - ratesFetchedAt < 86400000) return Promise.resolve(rates);
    if (!force && ratesRequest) return ratesRequest;
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, 10000);
    ratesRequest = fetch('https://open.er-api.com/v6/latest/USD', { signal: controller.signal })
      .then(function (response) {
        if (!response.ok) throw new Error('Rate service returned ' + response.status);
        return response.json();
      })
      .then(function (data) {
        if (data.result !== 'success' || !data.rates || typeof data.rates.USD !== 'number') throw new Error('Rate service returned invalid data');
        rates = data.rates; ratesDate = data.time_last_update_utc || ''; ratesFetchedAt = Date.now();
        try { localStorage.setItem(rateKey, JSON.stringify({ rates: rates, date: ratesDate, fetchedAt: ratesFetchedAt })); } catch (e) {}
        applyCurrency();
        return rates;
      })
      .finally(function () { clearTimeout(timeout); ratesRequest = null; });
    return ratesRequest;
  }
  var currencyDialog = d.createElement('dialog');
  currencyDialog.className = 'currency-dialog';
  currencyDialog.tabIndex = -1;
  currencyDialog.setAttribute('aria-labelledby', 'currency-title');
  currencyDialog.innerHTML = '<div class="currency-dialog-card">' +
    '<span class="eyebrow">Local pricing</span>' +
    '<h2 id="currency-title">Where are you visiting from?</h2>' +
    '<p>Choose your country to see prices in its currency. You can change this later.</p>' +
    '<label for="site-country-select">Country</label>' +
    '<select id="site-country-select"><option value="">Select your country</option>' +
    countries.map(function (c) { return '<option value="' + c.code + '">' + c.name + ' (' + c.currency + ')</option>'; }).join('') +
    '</select><p class="currency-status" id="currency-status" role="status" aria-live="polite">Loading exchange rates…</p>' +
    '<div class="currency-dialog-actions"><button class="btn btn-ghost btn-sm" id="currency-retry" type="button" hidden>Retry rates</button>' +
    '<button class="btn btn-primary" id="currency-continue" type="button">Continue</button></div></div>';
  d.body.appendChild(currencyDialog);
  var countrySelect = $('#site-country-select', currencyDialog);
  var currencyStatus = $('#currency-status', currencyDialog);
  var retryRates = $('#currency-retry', currencyDialog);
  var setCountry = function (code) {
    selectedCountry = countries.filter(function (c) { return c.code === code; })[0] || null;
    if (!selectedCountry) return;
    try { localStorage.setItem(countryKey, selectedCountry.code); } catch (e) {}
    countrySelect.value = selectedCountry.code;
    var quoteCountry = $('#rate-calc select[name=country]');
    if (quoteCountry && Array.prototype.some.call(quoteCountry.options, function (option) { return option.value === selectedCountry.code; })) {
      quoteCountry.value = selectedCountry.code;
    }
    applyCurrency();
  };
  var quoteCountryField = $('#rate-calc select[name=country]');
  if (quoteCountryField && !selectedCountry) quoteCountryField.value = '';
  if (quoteCountryField) quoteCountryField.addEventListener('change', function () {
    if (quoteCountryField.value && selectedCountry) setCountry(quoteCountryField.value);
  });
  var openCurrencyDialog = function () {
    countrySelect.value = selectedCountry ? selectedCountry.code : '';
    if (!currencyDialog.open) {
      currencyDialog.showModal();
      currencyDialog.focus({ preventScroll: true });
    }
  };
  var currencyButton = d.createElement('button');
  currencyButton.type = 'button';
  currencyButton.id = 'site-currency-button';
  currencyButton.className = 'icon-btn currency-btn';
  currencyButton.onclick = openCurrencyDialog;
  var navRight = $('.nav-r');
  if (navRight) navRight.insertBefore(currencyButton, navRight.querySelector('.btn, .menu-btn'));
  else {
    var navWrap = $('.nav .wrap');
    if (navWrap) navWrap.appendChild(currencyButton);
  }
  $('#currency-continue', currencyDialog).onclick = function () {
    if (!countrySelect.value) {
      currencyStatus.textContent = 'Select a country to continue.';
      countrySelect.focus();
      return;
    }
    setCountry(countrySelect.value);
    currencyDialog.close();
  };
  retryRates.onclick = function () {
    currencyStatus.textContent = 'Loading exchange rates…';
    retryRates.hidden = true;
    loadRates(true).then(function () {
      currencyStatus.textContent = 'Exchange rates updated.';
    }).catch(function () {
      currencyStatus.textContent = 'Could not load exchange rates. Prices will remain in USD until rates are available.';
      retryRates.hidden = false;
      applyCurrency();
    });
  };
  currencyDialog.addEventListener('cancel', function (event) {
    if (!selectedCountry) event.preventDefault();
  });
  countrySelect.onchange = function () {
    if (countrySelect.value) {
      var chosen = countries.filter(function (c) { return c.code === countrySelect.value; })[0];
      currencyStatus.textContent = chosen.currency === 'USD' || (rates && rates[chosen.currency]) ?
        'Prices will be shown in ' + chosen.currency + '.' :
        'Loading live ' + chosen.currency + ' rates…';
    }
  };
  if (selectedCountry) {
    setCountry(selectedCountry.code);
  } else {
    openCurrencyDialog();
  }
  loadRates(false).then(function () {
    currencyStatus.textContent = 'Exchange rates updated.';
    retryRates.hidden = true;
  }).catch(function () {
    currencyStatus.textContent = 'Could not load exchange rates. Prices remain in USD until rates are available.';
    retryRates.hidden = false;
    applyCurrency();
  });

  var whatsappLink = d.createElement('a');
  whatsappLink.className = 'whatsapp-link';
  whatsappLink.href = 'https://wa.me/message/NLJIY2NGQ7RQP1';
  whatsappLink.target = '_blank';
  whatsappLink.rel = 'noopener noreferrer';
  whatsappLink.setAttribute('aria-label', 'Chat with us on WhatsApp');
  whatsappLink.title = 'Chat with us on WhatsApp';
  whatsappLink.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3a12.7 12.7 0 0 0-10.9 19.2L3.5 29l7-1.8A12.9 12.9 0 1 0 16 3Zm0 23.3a10.4 10.4 0 0 1-5.3-1.5l-.4-.2-4.1 1.1 1.1-4-.3-.4A10.4 10.4 0 1 1 16 26.3Zm5.7-7.8c-.3-.2-1.8-.9-2.1-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.4 8.4 0 0 1-2.5-1.5 9.4 9.4 0 0 1-1.7-2.1c-.2-.3 0-.5.1-.7l.5-.5.3-.5c.1-.2 0-.4 0-.6l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.8.4 3.4 3.4 0 0 0-1.1 2.5 5.8 5.8 0 0 0 1.2 3.1 13.2 13.2 0 0 0 5.1 4.5 17.4 17.4 0 0 0 1.7.6 4.1 4.1 0 0 0 1.9.1 3.1 3.1 0 0 0 2-1.4 2.4 2.4 0 0 0 .2-1.4c-.1-.1-.3-.2-.6-.3Z"/></svg>';
  d.body.appendChild(whatsappLink);

  var topBtn = $('#top-btn');
  if (topBtn) {
    topBtn.onclick = function () { window.scrollTo({ top: 0, behavior: 'smooth' }); };
  }

  /* Theme toggle */
  var tb = $('#theme');
  if (tb) tb.onclick = function () { var t = root.dataset.theme === 'dark' ? 'light' : 'dark'; root.dataset.theme = t; try { localStorage.setItem('theme', t); } catch (e) {} };

  /* Mobile menu */
  var nav = $('#nav'), mb = $('#menu');
  if (nav && mb) {
    mb.onclick = function () { var o = nav.classList.toggle('open'); mb.setAttribute('aria-expanded', o); };
    $$('.mobile a', nav).forEach(function (a) { a.onclick = function () { nav.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); }; });
    $$('ul a', nav).forEach(function (a) { a.onclick = function () { nav.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); }; });
  }

  /* Tabs (scoped per tablist so multiple tab groups don't interfere) */
  $$('[role=tablist]').forEach(function (list) {
    var tabs = $$('[role=tab]', list);
    tabs.forEach(function (t) {
      t.onclick = function () {
        tabs.forEach(function (x) {
          x.setAttribute('aria-selected', x === t);
          var panel = d.getElementById(x.getAttribute('aria-controls'));
          if (panel) panel.hidden = x !== t;
        });
      };
    });
  });

  /* Problems section mobile continuous slider: sync tabs <-> horizontal scroll */
  var probSec = $('#problems');
  if (probSec) {
    var probList = $('[role=tablist]', probSec);
    var probTabs = $$('[role=tab]', probList);
    var probTrack = $('.prob-panels', probSec);
    var probCards = $$('.prob', probTrack);
    var probMq = window.matchMedia && matchMedia('(max-width: 760px)');
    var probLock = 0;

    function centerTabPill(tab) {
      if (!probList || !tab) return;
      var target = tab.offsetLeft - (probList.clientWidth - tab.offsetWidth) / 2;
      probList.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
    }

    function setProbTab(tab) {
      if (!tab) return;
      probTabs.forEach(function (x) {
        x.setAttribute('aria-selected', x === tab);
        var panel = d.getElementById(x.getAttribute('aria-controls'));
        if (panel) panel.hidden = x !== tab;
      });
      centerTabPill(tab);
    }

    probTabs.forEach(function (t) {
      t.addEventListener('click', function () {
        if (!probMq || !probMq.matches || !probTrack) return;
        var panel = d.getElementById(t.getAttribute('aria-controls'));
        var firstCard = panel && $('.prob', panel);
        if (!firstCard) return;
        probLock = Date.now() + 500;
        var left = firstCard.offsetLeft - (probTrack.clientWidth - firstCard.offsetWidth) / 2;
        probTrack.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
        centerTabPill(t);
      });
    });

    if (probTrack && probCards.length) {
      var probScrollTimer;
      probTrack.addEventListener('scroll', function () {
        if (!probMq || !probMq.matches || Date.now() < probLock) return;
        clearTimeout(probScrollTimer);
        probScrollTimer = setTimeout(function () {
          var center = probTrack.scrollLeft + probTrack.clientWidth / 2;
          var best = probCards[0], bestDist = 1e9;
          probCards.forEach(function (card) {
            var mid = card.offsetLeft + card.offsetWidth / 2;
            var dist = Math.abs(mid - center);
            if (dist < bestDist) { bestDist = dist; best = card; }
          });
          var parentPanel = best.closest('.prob-panel');
          if (!parentPanel) return;
          var matchTab = probTabs.filter(function (x) { return x.getAttribute('aria-controls') === parentPanel.id; })[0];
          if (matchTab && matchTab.getAttribute('aria-selected') !== 'true') {
            setProbTab(matchTab);
          }
        }, 60);
      }, { passive: true });
    }
  }

  /* Work filters */
  var fbtns = $$('[data-filter]');
  function filter(f) {
    fbtns.forEach(function (b) { b.setAttribute('aria-selected', b.dataset.filter === f); });
    $$('.work[data-cat]').forEach(function (c) { c.hidden = f !== 'all' && c.dataset.cat.indexOf(f) < 0; });
  }
  if (fbtns.length) {
    fbtns.forEach(function (b) { b.onclick = function () { filter(b.dataset.filter); }; });
    var h = location.hash.slice(1); if (h === 'shopify' || h === 'react') filter(h);
  }

  /* Reveal on scroll + play demos only while visible */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    $$('.rv,.reveal').forEach(function (el) { io.observe(el); });
    var so = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('on', e.isIntersecting); }); }, { threshold: .25 });
    $$('.stage').forEach(function (el) { so.observe(el); });
  } else {
    $$('.rv,.reveal').forEach(function (el) { el.classList.add('in'); });
    $$('.stage').forEach(function (el) { el.classList.add('on'); });
  }

  /* Contact form: post to the Resend worker; fall back to the visitor's email app */
  var cf = $('#contact-form');
  if (cf) cf.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var st = $('.form-status', cf), btn = $('button[type=submit]', cf), url = cf.dataset.endpoint;
    var data = { page: location.href };
    $$('input,select,textarea', cf).forEach(function (el) { if (el.name) data[el.name] = el.value; });
    function show(msg, ok) { st.textContent = msg; st.className = 'form-status ' + (ok ? 'ok' : 'err'); }
    if (!url) {
      location.href = 'mailto:support@slatestostate.com?subject=' + encodeURIComponent('Enquiry: ' + data.type + ' from ' + data.name) +
        '&body=' + encodeURIComponent(data.message + '\n\n' + data.name + ' (' + data.email + ')');
      return;
    }
    btn.disabled = true; btn.textContent = 'Sending…'; show('', true);
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || 'Send failed'); }); })
      .then(function () { cf.reset(); show("Thanks! Your message is on its way. We'll reply within one business day.", true); })
      .catch(function (e) { show((e.message && e.message !== 'Failed to fetch' ? e.message : 'Could not send.') + ' Please email support@slatestostate.com instead.', false); })
      .then(function () { btn.disabled = false; btn.textContent = 'Send message'; });
  });

  /* Rate calculator: platform (web / android / ios) sets prices and range; reference APRF-<MON>-<COUNTRY>-<NAME>-<TOTAL> */
  var rc = $('#rate-calc');
  if (rc) {
    var pages = $('#calc-pages', rc), lines = $('.calc-lines', rc), totalEl = $('#calc-total', rc), refBox = $('.calc-ref', rc), cst = $('.form-status', rc), capEl = $('.calc-cap', rc);
    var money = function (n) { return formatMoney(n); };
    var esc = function (t) { var x = d.createElement('span'); x.textContent = t; return x.innerHTML; };
    var clampPages = function (v) { return Math.max(0, Math.min(50, parseInt(v, 10) || 0)); };
    var chk = $('.calc-check', rc), chkSt = $('.calc-check-status', rc), last = null;
    var plat = function () { return $('input[name=platform]:checked', rc); };
    var label = function (f, p) { return p !== 'web' && f.dataset.app ? f.dataset.app : f.value; };
    /* Show the chosen platform's sizes and prices */
    var setPlatform = function () {
      var p = plat(), k = p.value, unit = p.dataset.unit;
      $$('[data-for]', rc).forEach(function (g) { g.hidden = g.dataset.for !== k; });
      $$('input[name=platform]', rc).forEach(function (input) {
        $('em', input.parentNode).textContent = money(+input.dataset.min) + ' – ' + money(+input.dataset.max) + (input.dataset.plus === '1' ? '+' : '');
      });
      $$('input[name^=base-]', rc).forEach(function (input) {
        $('em', input.parentNode).textContent = money(+input.dataset.price);
      });
      $('.calc-unit-title', rc).textContent = 'Extra ' + unit + 's';
      $('.calc-unit-note', rc).textContent = money(+pages.dataset[k]) + ' per extra ' + unit;
      $$('input[name=feat]', rc).forEach(function (f) {
        $('em', f.parentNode).textContent = '+' + money(+f.dataset[k]);
        var i = $('i', f.parentNode); if (i) i.textContent = label(f, k);
      });
      $$('option', rc.support).forEach(function (o, n) { o.textContent = o.value + (n ? ' (+' + money(+o.dataset[k]) + ')' : ' (included)'); });
      $('.calc-range', rc).textContent = p.dataset.name + ' range: ' + money(p.dataset.min) + ' – ' + money(p.dataset.max) + (p.dataset.plus === '1' ? '+' : '');
    };
    var quote = function () {
      var p = plat(), k = p.value, rows = [], sum = 0;
      var base = $('input[name=base-' + k + ']:checked', rc); rows.push([base.value, +base.dataset.price]);
      var n = clampPages(pages.value);
      if (n) rows.push([n + ' extra ' + p.dataset.unit + (n > 1 ? 's' : ''), n * +pages.dataset[k]]);
      $$('input[name=feat]:checked', rc).forEach(function (f) { rows.push([label(f, k), +f.dataset[k]]); });
      var sup = rc.support.options[rc.support.selectedIndex]; if (+sup.dataset[k]) rows.push([sup.value, +sup.dataset[k]]);
      rows.forEach(function (r) { sum += r[1]; });
      var sp = rc.speed.options[rc.speed.selectedIndex], pct = +sp.dataset.pct;
      if (pct) { rows.push([sp.value + ' timeline (+' + pct + '%)', sum * pct / 100]); sum += sum * pct / 100; }
      var min = +p.dataset.min, max = +p.dataset.max, plus = p.dataset.plus === '1';
      sum = Math.max(min, Math.round(sum));
      var over = sum >= max, total = Math.min(sum, max);
      return { p: p, rows: rows, total: total, over: over, plus: plus, shown: money(total) + (over && plus ? '+' : '') };
    };
    var render = function () {
      var q = quote();
      lines.innerHTML = q.rows.map(function (r) { return '<li><span>' + esc(r[0]) + '</span><b>' + money(r[1]) + '</b></li>'; }).join('');
      totalEl.textContent = q.shown;
      capEl.hidden = !q.over;
      capEl.textContent = q.plus ? 'This is at the top of our ' + q.p.dataset.name + ' range, so we\'ll send a custom quote.' : 'Capped at our ' + q.p.dataset.name + ' maximum of ' + money(q.total) + '.';
      refBox.hidden = true; cst.textContent = '';
      return q;
    };
    /* After Calculate the quote is locked: touching any option starts a fresh quote (keeping that one tap),
       so the reference, Check and email always match what was calculated. */
    var calcBtn = $('button[type=submit]', rc), locked = false;
    var unlock = function () {
      locked = false; last = null; rc.classList.remove('calc-locked');
      calcBtn.disabled = false; calcBtn.textContent = 'Calculate & get reference';
    };
    var resetOptions = function (keep) {
      var saved = keep && (keep.type === 'checkbox' || keep.type === 'radio' ? keep.checked : keep.tagName === 'SELECT' ? keep.selectedIndex : keep.value);
      $$('input[type=radio]', rc).forEach(function (r) { r.checked = r.defaultChecked; });
      $$('input[name=feat]', rc).forEach(function (f) { f.checked = false; });
      pages.value = 0; rc.speed.selectedIndex = 0; rc.support.selectedIndex = 0;
      if (keep) { if (keep.type === 'checkbox' || keep.type === 'radio') keep.checked = saved; else if (keep.tagName === 'SELECT') keep.selectedIndex = saved; else keep.value = saved; }
      if (keep && /^base-/.test(keep.name)) $('input[name=platform][value=' + keep.name.slice(5) + ']', rc).checked = true;
      setPlatform();
    };
    var optionChanged = function (el) {
      var wasLocked = locked;
      if (locked) { unlock(); resetOptions(el); }
      else if (el && el.name === 'platform') setPlatform();
      render();
      if (wasLocked) { cst.className = 'form-status ok'; cst.textContent = 'Calculator reset for a new quote. Choose your options and calculate again.'; }
    };
    $$('[data-step]', rc).forEach(function (b) { b.onclick = function () {
      var next = clampPages((parseInt(pages.value, 10) || 0) + +b.dataset.step);
      if (locked) next = clampPages(+b.dataset.step);
      pages.value = next; optionChanged(pages);
    }; });
    rc.addEventListener('change', function (e) {
      var n = e.target.name;
      if (n === 'cemail' || n === 'pages') return;
      if (n === 'cname' || n === 'country') { if (locked) { unlock(); refBox.hidden = true; cst.className = 'form-status ok'; cst.textContent = 'Details changed. Calculate again to get your reference.'; } return; }
      optionChanged(e.target);
    });
    pages.addEventListener('input', function () { optionChanged(pages); });
    rc.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var name = rc.cname.value.trim(), cc = rc.country.value;
      if (!name || !cc) { cst.className = 'form-status err'; cst.textContent = 'Please add your name and country to get a reference number.'; (name ? rc.country : rc.cname).focus(); return; }
      var q = render();
      var mon = new Date().toLocaleString('en-US', { month: 'short' }).toUpperCase();
      var first = name.split(/\s+/)[0];
      var nm = (first.normalize ? first.normalize('NFD') : first).replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 12) || 'CLIENT';
      var ref = ['APRF', mon, cc, nm, q.total].join('-');
      $('#calc-ref', rc).textContent = ref;
      var body = 'Hi Slates to States,\n\nMy reference number is ' + ref + '.\nPlease let me know what\'s new on offer.\n\nPlatform: ' + q.p.dataset.name + '\nMy selection:\n' +
        q.rows.map(function (r) { return '- ' + r[0] + ': ' + money(r[1]); }).join('\n') + '\nEstimated total: ' + q.shown + '\n\n' + name;
      var mailto = 'mailto:support@slatestostate.com?subject=' + encodeURIComponent('Quote reference ' + ref) + '&body=' + encodeURIComponent(body);
      $('#calc-mail', rc).href = mailto;
      last = { ref: ref, name: name, body: body, mailto: mailto, quote: {
        ref: ref, platform: q.p.dataset.name, country: rc.country.options[rc.country.selectedIndex].text,
        items: q.rows.map(function (r) { return { item: r[0], price: money(r[1]) }; }),
        total: q.shown, timeline: rc.speed.value, support: rc.support.value } };
      chk.textContent = 'Check'; chk.disabled = false; chkSt.textContent = '';
      refBox.hidden = false;
      locked = true; rc.classList.add('calc-locked');
      calcBtn.disabled = true; calcBtn.textContent = 'Calculated ✓';
      cst.className = 'form-status ok'; cst.textContent = 'Your estimate is ready and locked. Changing any option starts a new quote.';
    });
    /* Check: send the quote to us through the same worker as the contact form. */
    chk.onclick = function () {
      if (!last) return;
      var email = rc.cemail.value.trim(), cf = $('#contact-form'), url = cf && cf.dataset.endpoint;
      var say = function (msg, ok) { chkSt.textContent = msg; chkSt.style.color = ok ? '' : '#ffd5d5'; };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { say('Add your email above so we can reply with offers.', false); rc.cemail.focus(); return; }
      if (!url) { say('Automatic sending is not configured. Please email support@slatestostate.com.', false); return; }
      chk.disabled = true; chk.textContent = 'Sending…'; say('', true);
      fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        name: last.name, email: email, type: 'Quote ' + last.ref, message: last.body, quote: last.quote, page: location.href, company_website: '' }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || 'Send failed'); }); })
        .then(function () { chk.textContent = 'Sent ✓'; say("Sent! We'll email you what's new on offer within one business day.", true); })
        .catch(function () { chk.disabled = false; chk.textContent = 'Check'; say('Could not send automatically. Please try again later or email support@slatestostate.com.', false); });
    };
    $('.calc-copy', rc).onclick = function () {
      var b = this, t = $('#calc-ref', rc).textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1500); }, function () {});
    };
    d.addEventListener('sitecurrencychange', function () { setPlatform(); render(); });
    setPlatform();
    render();
  }

  /* Live client work: count-up stat, ClassScribe language demo, Madhumohni oil picker, Manga Drift modes */
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function whenVisible(el, cb) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { cb(es[0].isIntersecting); }, { threshold: .35 }).observe(el);
  }
  $$('[data-count]').forEach(function (el) {
    var end = +el.dataset.count, pre = el.dataset.prefix || '', done = false;
    function fmt(n) { return el.hasAttribute('data-currency-count') ? (el.dataset.moneyPrefix || '') + formatMoney(n) : pre + Math.round(n).toLocaleString('en-US'); }
    if (still) return;
    whenVisible(el, function (v) {
      if (!v || done) return; done = true;
      var t0 = performance.now(), dur = 1600;
      (function step(t) { var p = Math.min(1, (t - t0) / dur); el.textContent = fmt(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(t0);
    });
  });

  $$('[data-cs]').forEach(function (cs) {
    var btns = $$('[data-phrase]', cs), ph = $('.cs-phrase span', cs), out = $('.cs-out', cs), rec = $('.cs-rec b', cs);
    var i = 0, secs = 42, visible = false, auto = !still, timer, clock;
    function show(n) {
      i = n;
      btns.forEach(function (b, k) { b.setAttribute('aria-pressed', k === n); });
      ph.classList.add('out');
      setTimeout(function () { ph.textContent = btns[n].dataset.phrase; ph.classList.remove('out'); }, still ? 0 : 280);
      out.classList.remove('go'); void out.offsetWidth; out.classList.add('go');
    }
    btns.forEach(function (b, k) { b.onclick = function () { auto = false; show(k); }; });
    function tick() { clearInterval(timer); clearInterval(clock); if (!visible) return;
      if (auto) timer = setInterval(function () { if (auto) show((i + 1) % btns.length); }, 2600);
      if (!still) clock = setInterval(function () { secs++; rec.textContent = String(Math.floor(secs / 60)).padStart(2, '0') + ':' + String(secs % 60).padStart(2, '0'); }, 1000);
    }
    whenVisible(cs, function (v) { visible = v; tick(); });
    out.classList.add('go');
  });

  $$('[data-mm]').forEach(function (mm) {
    var btns = $$('.mm-swatches button', mm), oil = $('.mm-oil', mm), i = 0, auto = !still, visible = false, timer;
    function show(n) {
      var b = btns[n]; i = n;
      btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      mm.style.setProperty('--oil', b.dataset.color);
      oil.style.fill = b.dataset.color;
      if (!still) { // empty the bottle instantly, then let it refill with the new oil
        oil.style.transition = 'none'; oil.style.transform = 'translateY(150px)'; oil.getBoundingClientRect();
        oil.style.transition = ''; oil.style.transform = 'translateY(0)';
      }
      $('.mm-kicker', mm).textContent = b.dataset.kicker;
      $('.mm-info h4', mm).textContent = b.dataset.name;
      $('.mm-info p', mm).textContent = b.dataset.desc;
      $('.mm-uses', mm).innerHTML = b.dataset.uses.split('|').map(function (u) { return '<span>' + u + '</span>'; }).join('');
    }
    btns.forEach(function (b, k) { b.onclick = function () { auto = false; show(k); }; });
    whenVisible(mm, function (v) { visible = v; clearInterval(timer); if (v && auto) timer = setInterval(function () { if (auto && visible) show((i + 1) % btns.length); }, 3200); });
  });

  $$('[data-md]').forEach(function (md) {
    var btns = $$('.md-modes button', md), i = 0, auto = !still, timer;
    function show(n) {
      var b = btns[n]; i = n;
      btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      md.style.setProperty('--ink', b.dataset.color);
      $('.md-kicker', md).textContent = b.dataset.kicker;
      $('.md-info h4', md).textContent = b.textContent;
      $('.md-info p', md).textContent = b.dataset.desc;
    }
    btns.forEach(function (b, k) { b.onclick = function () { auto = false; show(k); }; });
    whenVisible(md, function (v) { clearInterval(timer); if (v && auto) timer = setInterval(function () { if (auto) show((i + 1) % btns.length); }, 3200); });
  });

  /* Video carousel: only the active slide "plays"; autoplay pauses off-screen, on hover and on touch */
  $$('[data-carousel]').forEach(function (vc) {
    var track = $('.vc-track', vc), slides = $$('.vc-slide', vc), dots = $('.vc-dots', vc), stat = $('[data-stat]', vc.parentNode), i = 0, timer, visible = false, hover = false;
    slides.forEach(function (s, n) {
      var b = d.createElement('button'); b.setAttribute('aria-label', 'Go to video ' + (n + 1)); b.onclick = function () { go(n); }; dots.appendChild(b);
    });
    var dbs = $$('button', dots);
    function mark(n) {
      i = n;
      slides.forEach(function (s, k) { s.classList.toggle('active', k === n); $('.state', s).textContent = k === n ? '▶ Playing' : 'Poster only'; });
      dbs.forEach(function (b, k) { b.setAttribute('aria-current', k === n); });
      if (stat) stat.textContent = '1 video loaded · ~1.2 MB';
    }
    function go(n) { n = (n + slides.length) % slides.length; var s = slides[n]; track.scrollTo({ left: s.offsetLeft - (track.clientWidth - s.clientWidth) / 2, behavior: 'smooth' }); mark(n); restart(); }
    function restart() { clearInterval(timer); if (visible && !hover) timer = setInterval(function () { go(i + 1); }, 4000); vc.classList.toggle('paused', !visible || hover); }
    $('[data-prev]', vc).onclick = function () { go(i - 1); };
    $('[data-next]', vc).onclick = function () { go(i + 1); };
    var st; track.addEventListener('scroll', function () {
      clearTimeout(st); st = setTimeout(function () {
        var c = track.scrollLeft + track.clientWidth / 2, best = 0, bd = 1e9;
        slides.forEach(function (s, k) { var m = Math.abs(s.offsetLeft + s.clientWidth / 2 - c); if (m < bd) { bd = m; best = k; } });
        if (best !== i) { mark(best); restart(); }
      }, 90);
    }, { passive: true });
    vc.addEventListener('mouseenter', function () { hover = true; restart(); });
    vc.addEventListener('mouseleave', function () { hover = false; restart(); });
    vc.addEventListener('touchstart', function () { hover = true; restart(); setTimeout(function () { hover = false; restart(); }, 6000); }, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; restart(); }, { threshold: .3 }).observe(vc);
    else visible = true;
    mark(0); restart();
  });
})();