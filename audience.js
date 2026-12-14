/* Boule&Stats website analytics. No Google request before explicit consent. */
(function () {
  'use strict';
  var ID = 'G-NHE46TREY5';
  var SITE = 'boulestats';
  var HOST = SITE + '.mproact.com';
  if (location.protocol !== 'https:' || location.hostname !== HOST) return;
  var KEY = 'boulestats-audience-v1';
  var DURATION = 180 * 24 * 60 * 60 * 1000;
  if (document.getElementById('audience-panel')) return;

  // Static content only. Browsing and all download links also work without JS.
  var panel = document.createElement('section');
  panel.id = 'audience-panel';
  panel.hidden = true;
  panel.setAttribute('aria-labelledby', 'audience-title');
  panel.innerHTML = '<div class="audience-inner"><div><h2 id="audience-title">Mesure d’audience facultative</h2>' +
    '<p>Avec votre accord, MPRO’ACT utilise les cookies de Google Analytics pour mesurer les visites du site et les clics vers les boutiques. ' +
    'Vous pouvez refuser sans perdre aucune fonctionnalité. <a href="privacy.html#audience">En savoir plus</a>.</p></div>' +
    '<div class="audience-actions"><button type="button" id="audience-refuse">Refuser</button>' +
    '<button type="button" id="audience-accept">Accepter</button></div></div>';
  var controls = document.createElement('div');
  controls.className = 'audience-controls';
  controls.innerHTML = '<button type="button" id="audience-settings">Gérer mes choix d’audience</button>' +
    '<span id="audience-status" role="status" aria-live="polite"></span>';
  var skip = document.querySelector('.skip-link');
  document.body.insertBefore(panel, skip ? skip.nextSibling : document.body.firstChild);
  document.body.appendChild(controls);
  var settings = document.getElementById('audience-settings');
  var status = document.getElementById('audience-status');
  var loaded = false;
  var returnFocus = false;
  var memory = null;
  var memoryOnly = false;
  var expiryTimer;
  window['ga-disable-' + ID] = true;

  function readChoice() {
    if (!memoryOnly) {
      try { memory = JSON.parse(localStorage.getItem(KEY)); } catch (_) { memory = null; }
    }
    if (!memory || memory.version !== 1 || typeof memory.time !== 'number' ||
        memory.time > Date.now() || Date.now() - memory.time >= DURATION ||
        (memory.choice !== 'yes' && memory.choice !== 'no')) return null;
    return memory.choice;
  }
  function forgetCookies() {
    var cookies;
    try { cookies = document.cookie; } catch (_) { return; }
    cookies.split(';').forEach(function (item) {
      var name = item.split('=')[0].trim();
      if (name.indexOf(SITE + '_audience_') !== 0) return;
      ['', '; domain=' + HOST].forEach(function (domain) {
        document.cookie = name + '=; Max-Age=0; path=/' + domain + '; SameSite=Lax; Secure';
      });
    });
  }
  function allowed() { return readChoice() === 'yes'; }
  function tag() { window.dataLayer.push(arguments); }
  function safeReferrer() {
    try { var u = new URL(document.referrer); return /^https?:$/.test(u.protocol) ? u.origin + '/' : ''; }
    catch (_) { return ''; }
  }
  function start() {
    if (loaded || !allowed()) return;
    var page = location.origin + location.pathname;
    var query = new URLSearchParams(location.search);
    var labels = new URLSearchParams();
    var config = {
      // Only config sends the initial view. No manual page_view.
      send_page_view: true, site_name: SITE, allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_prefix: SITE + '_audience', cookie_domain: HOST,
      cookie_expires: 15552000, cookie_update: false,
      cookie_flags: 'SameSite=Lax;Secure',
      page_location: page, page_referrer: safeReferrer(), page_title: document.title,
      linker: {accept_incoming: false, domains: []}
    };
    ['source', 'medium', 'campaign', 'content'].forEach(function (field) {
      var key = 'utm_' + field;
      var value = query.get(key);
      if (value && /^[a-zA-Z0-9_-]{1,64}$/.test(value)) {
        labels.set(key, value);
        config[field === 'campaign' ? 'campaign_name' : 'campaign_' + field] = value;
      }
    });
    // These static pages have no functional query parameters. The Google tag
    // can use the browser URL even with page_location set. Sanitize it first,
    // preserving in-page navigation and the four allowed campaign labels.
    var clean = page + (labels.toString() ? '?' + labels.toString() : '') + location.hash;
    if (location.href !== clean) {
      try { history.replaceState(history.state, '', clean); }
      catch (_) { return; }
      if (location.href !== clean) return;
    }
    loaded = true;
    window['ga-disable-' + ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = tag;
    tag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    tag('js', new Date());
    tag('set', {
      page_location: page, page_referrer: config.page_referrer,
      allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_prefix: config.cookie_prefix, cookie_domain: HOST,
      cookie_expires: config.cookie_expires, cookie_update: false,
      cookie_flags: config.cookie_flags, ads_data_redaction: true
    });
    tag('config', ID, config);
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    script.referrerPolicy = 'origin';
    document.head.appendChild(script);
  }
  function refresh() {
    var choice = readChoice();
    clearTimeout(expiryTimer);
    if (choice) {
      // Browser timers are limited to a signed 32-bit delay.
      expiryTimer = setTimeout(refresh, Math.min(2147483647, memory.time + DURATION - Date.now() + 1));
    }
    status.textContent = choice === 'yes' ? 'Mesure d’audience acceptée.' :
      choice === 'no' ? 'Mesure d’audience refusée.' : 'Mesure d’audience désactivée tant que vous n’acceptez pas.';
    if (!returnFocus) panel.hidden = choice !== null;
    if (choice === 'yes') start();
    else {
      window['ga-disable-' + ID] = true;
      forgetCookies();
      // Unload the Google code after withdrawal, including in another open tab.
      if (loaded) location.reload();
    }
  }
  function choose(choice) {
    memory = {version: 1, choice: choice, time: Date.now()};
    try { localStorage.setItem(KEY, JSON.stringify(memory)); memoryOnly = false; }
    catch (_) {
      memoryOnly = true;
      try { localStorage.removeItem(KEY); } catch (_) {}
    }
    var wasEditing = returnFocus;
    returnFocus = false;
    refresh();
    if (wasEditing) settings.focus();
  }
  document.getElementById('audience-accept').addEventListener('click', function () { choose('yes'); });
  document.getElementById('audience-refuse').addEventListener('click', function () { choose('no'); });
  settings.addEventListener('click', function () {
    panel.hidden = false;
    returnFocus = true;
    panel.scrollIntoView({block: 'center'});
    document.getElementById('audience-refuse').focus({preventScroll: true});
  });
  document.addEventListener('click', function (event) {
    var link = event.target.closest && event.target.closest('a[href]');
    if (!link || !loaded || !allowed() || event.defaultPrevented) return;
    var name;
    if (link.origin === 'https://play.google.com' && link.pathname === '/store/apps/details' &&
        new URL(link.href).searchParams.get('id') === 'com.boulestats.app') {
      name = 'boulestats_google_play_click';
    } else if (link.origin === 'https://apps.apple.com' && /\/id6834775312\/?$/.test(link.pathname)) {
      name = 'boulestats_app_store_click';
    } else return;
    tag('event', name, {send_to: ID, site_name: SITE, transport_type: 'beacon'});
    // Navigation is never prevented or delayed by analytics.
  });
  window.addEventListener('storage', function (event) {
    if (event.key === KEY || event.key === null) { memoryOnly = false; returnFocus = false; refresh(); }
  });
  window.addEventListener('pageshow', refresh);
  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
  refresh();
}());
