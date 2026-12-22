// Visit tracker for the Vickey Entertainment website (not the admin portal). Sends small reports to /hit: a page
// view, the time spent when the page is left, and clicks on links and buttons, tied together by a browser id
// (kept in this browser) and a visit id (new after 30 minutes away), so the admin portal can show each visitor's
// path through the site. The server adds the IP address and its approximate location.
(() => {
  try {
    if (navigator.webdriver || !window.JSON) return;
    const rnd = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2));
    const ls = window.localStorage;
    let vid = ls.getItem('ve_vid');
    if (!vid) { vid = rnd(); ls.setItem('ve_vid', vid); }
    const now = Date.now();
    let s = null;
    try { s = JSON.parse(ls.getItem('ve_sid') || 'null'); } catch {}
    if (!s || !s.id || now - s.t > 30 * 60 * 1000) s = { id: rnd(), n: 0 };
    s.t = now; s.n += 1;
    ls.setItem('ve_sid', JSON.stringify(s));
    const view = rnd();
    const send = (o) => {
      const body = JSON.stringify(Object.assign({ vid, sid: s.id, view, path: location.pathname }, o));
      if (navigator.sendBeacon && navigator.sendBeacon('/hit', new Blob([body], { type: 'text/plain' }))) return;
      fetch('/hit', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
    };
    send({ e: 'view', step: s.n, hash: location.hash, ref: document.referrer, screen: `${screen.width}x${screen.height}`, lang: navigator.language });
    // time on page: counted while the page is visible; reported once, when it's hidden or closed
    let shown = 0, since = document.visibilityState === 'visible' ? performance.now() : null, left = false;
    const leave = () => {
      if (since != null) { shown += performance.now() - since; since = null; }
      if (left) return;
      left = true;
      send({ e: 'leave', sec: Math.round(shown / 1000) });
    };
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') leave();
      else if (since == null) {
        since = performance.now();
        // came back: the next hide reports the rest as a new leave for this view
        if (left) { left = false; shown = 0; }
      }
    });
    addEventListener('pagehide', leave);
    // clicks on links and buttons (what was pressed, and where it goes)
    document.addEventListener('click', (e) => {
      const el = e.target.closest && e.target.closest('a, button');
      if (!el) return;
      const label = (el.getAttribute('aria-label') || el.textContent || el.querySelector('img')?.alt || '').replace(/\s+/g, ' ').trim().slice(0, 120);
      const href = el.tagName === 'A' ? el.href : '';
      if (!label && !href) return;
      send({ e: 'click', label, href });
    }, true);
  } catch {}
})();
