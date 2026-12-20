// Vickey Entertainment: home and product pages (menu, Products dropdown, starfield, scroll reveal,
// newest release labels from GitHub; everything works without the GitHub lookup).
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---------- menu ----------
  const bar = $('#vbar'), tog = $('#vbarToggle');
  if (tog) tog.addEventListener('click', () => {
    const open = !bar.classList.contains('open');
    bar.classList.toggle('open', open);
    tog.setAttribute('aria-expanded', open);
  });
  $$('.vbar-menu a').forEach((a) => a.addEventListener('click', () => { bar.classList.remove('open'); tog && tog.setAttribute('aria-expanded', 'false'); }));
  const drop = $('#prodDrop');
  if (drop) {
    const btn = $('.vbar-drop-btn', drop);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = !drop.classList.contains('open');
      drop.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open);
    });
    document.addEventListener('click', (e) => { if (!drop.contains(e.target)) { drop.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { drop.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); } });
  }

  // ---------- starfield ----------
  const stars = $('#stars');
  if (stars) {
    const n = window.innerWidth < 700 ? 22 : 40;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i');
      s.style.left = Math.random() * 100 + '%';
      s.style.top = Math.random() * 62 + '%';
      s.style.setProperty('--s', 6 + Math.random() * 14 + 'px');
      s.style.setProperty('--d', 2 + Math.random() * 3 + 's');
      s.style.setProperty('--w', -Math.random() * 5 + 's');
      stars.appendChild(s);
    }
  }

  // ---------- scroll reveal ----------
  const els = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach((el) => io.observe(el));
  } else els.forEach((el) => el.classList.add('in'));

  // ---------- newest releases ----------
  const day = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '');
  const gh = (path) => fetch('https://api.github.com/repos/vickeyshrestha/' + path, { headers: { Accept: 'application/vnd.github+json' } }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const setRel = (key, text) => $$(`[data-rel="${key}"]`).forEach((el) => { el.textContent = text; el.hidden = false; });

  gh('BloodyRoarSudeshans/releases/latest').then((rel) => {
    if (!rel || !rel.tag_name) return;
    setRel('sr', `Latest version ${rel.tag_name} · ${day(rel.published_at)}`);
    const n = $('#newsSr'); if (n) n.textContent = `Version ${rel.tag_name.replace(/^v/, '')} is out`;
  });

  // Injured Dragons: each file from the newest release that has it (installers appear one by one while a release builds)
  const DRAGONS_FILE = { win: /^Injured-Dragons-Setup-[\d.]+\.exe$/, 'mac-arm64': /-mac-arm64\.dmg$/, 'mac-x64': /-mac-x64\.dmg$/, android: /^Injured-Dragons-[\d.]+\.apk$/ };
  gh('Multiple-Dragon/releases?per_page=5').then((rels) => {
    if (!Array.isArray(rels)) return;
    rels = rels.filter((r) => !r.draft && !r.prerelease);
    const pick = (kind) => { for (const rel of rels) { const a = (rel.assets || []).find((x) => DRAGONS_FILE[kind].test(x.name)); if (a) return { rel, a }; } return null; };
    $$('a[data-dl]').forEach((el) => {
      const p = pick(el.dataset.dl);
      if (!p) return;
      el.href = `/dlid/${el.dataset.dl}?v=${encodeURIComponent(p.rel.tag_name)}&f=${encodeURIComponent(p.a.name)}`;   // logged, then sent to GitHub
      const sz = el.querySelector('small'); if (sz) sz.textContent = Math.round(p.a.size / 1048576) + ' MB';
    });
    const w = pick('win');
    if (!w) return;
    setRel('id', `Latest version ${w.rel.tag_name} · ${day(w.rel.published_at)}`);
    const n = $('#newsId'); if (n) n.textContent = `Version ${w.rel.tag_name.replace(/^v/, '')} is out`;
  });

  // ---------- copy buttons (product pages) ----------
  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-copy]');
    if (!c || !navigator.clipboard) return;
    navigator.clipboard.writeText($('#' + c.dataset.copy).textContent).then(() => { c.textContent = 'Copied'; setTimeout(() => { c.textContent = 'Copy'; }, 1800); }, () => {});
  });

  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
})();
