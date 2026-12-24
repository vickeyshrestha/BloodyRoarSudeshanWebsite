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

  let dragonsPick = () => null;   // filled in once the GitHub lookup answers
  // Injured Dragons: each file from the newest release that has it (installers appear one by one while a release builds)
  const DRAGONS_FILE = { win: /^Injured-Dragons-Setup-[\d.]+\.exe$/, 'mac-arm64': /-mac-arm64\.dmg$/, 'mac-x64': /-mac-x64\.dmg$/, android: /^Injured-Dragons-[\d.]+\.apk$/ };
  gh('Multiple-Dragon/releases?per_page=5').then((rels) => {
    if (!Array.isArray(rels)) return;
    rels = rels.filter((r) => !r.draft && !r.prerelease);
    const pick = (kind) => { for (const rel of rels) { const a = (rel.assets || []).find((x) => DRAGONS_FILE[kind].test(x.name)); if (a) return { rel, a }; } return null; };
    dragonsPick = pick;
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

  // ---------- Injured Dragons download guide: requirements -> how to install -> download ----------
  // Every download button opens it (like the Sudeshans Roar page); without JavaScript the buttons download directly.
  const wiz = $('#dlWizard');
  const DRAGONS_REL = 'https://github.com/vickeyshrestha/Multiple-Dragon/releases/latest';
  const req = (rows, note) => `<div class="req-t">${rows.map(([k, v]) => `<div><b>${k}</b><span>${v}</span></div>`).join('')}</div>${note ? `<p class="why">${note}</p>` : ''}`;
  const SAFE = '<p class="safe">It\'s safe: the download comes straight from the game\'s official GitHub releases, built automatically from the game\'s own code.';
  const GUIDES = {
    win: { title: 'Windows', cols: 4,
      req: [['System', 'Windows 10 / 11, 64-bit'], ['Controls', 'Keyboard or gamepads (up to 4 players on one screen)']], note: '',
      guide: (file) => `
      <p class="why">When you open the installer, Windows may show a blue <strong>"Windows protected your PC"</strong> box. This is not a virus warning: Windows shows it for any new app whose maker hasn't bought a paid code-signing certificate. Here's how to get past it:</p>
      <ol class="steps">
        <li><b>Open</b> the downloaded <em>${file}</em>.</li>
        <li>If the blue box appears, click <b>More info</b>.<img src="/img/install/smartscreen-1.webp" alt="Windows protected your PC box, with the More info link under the message" width="532" height="498" /></li>
        <li>Click <b>Run anyway</b>.<img src="/img/install/smartscreen-2.webp" alt="The same box after More info, now showing the Run anyway button" width="524" height="493" /></li>
        <li>Pick a folder, press <b>Install</b>, and start <b>Injured Dragons</b> from the desktop or Start menu shortcut.</li>
      </ol>
      ${SAFE} The warning only appears the first time.</p>` },
    mac: { title: 'macOS', cols: 4,
      req: [['System', 'macOS 12 Monterey or newer'], ['Controls', 'Keyboard or gamepads']],
      note: 'Pick the download that matches your Mac: <em>Apple menu &rarr; About This Mac</em> shows <em>Chip: Apple M…</em> (Apple silicon) or <em>Processor: Intel…</em> (Intel).',
      guide: (file) => `
      <p class="why">There are two Mac downloads: <strong>Apple silicon</strong> (M1, M2, M3, M4…) and <strong>Intel</strong>. You picked <em>${file}</em>.</p>
      <ol class="steps">
        <li><b>Open</b> the downloaded <em>${file}</em>.</li>
        <li><b>Drag</b> Injured Dragons into the <b>Applications</b> folder.</li>
        <li>Open the game from Applications. If macOS says Apple <em>cannot check it</em>, go to <b>System Settings &rarr; Privacy &amp; Security</b>.</li>
        <li>Scroll down, press <b>Open Anyway</b>, then <b>Open</b>. From then on it opens normally.</li>
      </ol>
      <div class="fix">
        <p><strong>Does it say the app "is damaged and can't be opened"?</strong> It isn't damaged. macOS tags every file downloaded from the internet as "quarantined", and on newer Macs it refuses to open quarantined apps from developers without a paid Apple ID. Remove the tag once:</p>
        <ol>
          <li>Open <b>Terminal</b> (press <em>Cmd + Space</em>, type <em>Terminal</em>, press Return).</li>
          <li>Paste this and press Return:
            <div class="cmd"><code id="macCmdDragons">xattr -cr "/Applications/Injured Dragons.app"</code><button type="button" class="cmd-copy" data-copy="macCmdDragons">Copy</button></div></li>
          <li>Open the game again.</li>
        </ol>
      </div>
      ${SAFE} The command only removes macOS's "downloaded from the internet" tag from this one app.</p>` },
    android: { title: 'Android', cols: 3,
      req: [['System', 'Android 7.0 or newer'], ['Controls', 'On-screen controls or a Bluetooth controller']],
      note: 'The game is made for a PC with a controller, but it plays on phones with the on-screen controls.',
      guide: (file) => `
      <p class="why">The game is installed directly from this website (not the Play Store), so Android asks for permission once.</p>
      <ol class="steps">
        <li><b>Open</b> the downloaded <em>${file}</em> (from the download notification or your Downloads folder).</li>
        <li>If Android asks, turn on <b>Allow from this source</b> (<em>Install unknown apps</em>) for your browser, then go back.</li>
        <li>Tap <b>Install</b>, then <b>Open</b>. If Android says the app can't be installed over an older copy, uninstall the old Injured Dragons first, then install again.</li>
      </ol>
      ${SAFE}</p>` }
  };
  const FALLBACK_NAME = { win: 'Injured-Dragons-Setup.exe', 'mac-arm64': 'Injured Dragons (Apple silicon) .dmg', 'mac-x64': 'Injured Dragons (Intel) .dmg', android: 'Injured-Dragons.apk' };
  let step = 0;
  function showStep(n) {
    step = n;
    $$('.dlw-step', wiz).forEach((x) => { x.hidden = +x.dataset.step !== n; });
    $$('.dlw-dots li', wiz).forEach((li, i) => { li.classList.toggle('on', i === n); li.classList.toggle('done', i < n); });
    $('#dlwBack').style.visibility = n === 0 ? 'hidden' : 'visible';
    $('#dlwNext').style.display = n === 2 ? 'none' : '';
    $('#dlwNext').textContent = n === 1 ? 'I understand, next' : 'Next';
    $('.dlw-body', wiz).scrollTop = 0;
  }
  function openWizard(a) {
    const kind = a.dataset.dl, plat = kind.startsWith('mac') ? 'mac' : kind, G = GUIDES[plat];
    const p = dragonsPick(kind);
    const file = p ? p.a.name : FALLBACK_NAME[kind];
    $('#dlwKicker').textContent = 'Injured Dragons · ' + (plat === 'win' ? 'installer' : plat === 'mac' ? (kind === 'mac-arm64' ? 'Apple silicon .dmg' : 'Intel .dmg') : '.apk');
    $('#dlwTitle').textContent = G.title;
    $('#dlwReq').innerHTML = req(p ? [...G.req, ['Download', Math.round(p.a.size / 1048576) + ' MB']] : G.req, G.note);
    const g = $('#dlwGuide'); g.innerHTML = G.guide(file); g.style.setProperty('--cols', G.cols);
    const get = $('#dlwGet');
    get.href = p ? `/dlid/${kind}?v=${encodeURIComponent(p.rel.tag_name)}&f=${encodeURIComponent(p.a.name)}` : DRAGONS_REL;   // logged, then sent to GitHub
    get.textContent = 'Download for ' + G.title;
    $('#dlwFile').textContent = p ? `${p.a.name} · ${Math.round(p.a.size / 1048576)} MB · ${p.rel.tag_name}` : 'Opens the latest release page on GitHub';
    $('#dlwStarted').hidden = true;
    showStep(0);
    wiz.showModal();
  }
  if (wiz && wiz.showModal) {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[data-dl]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault();
      openWizard(a);
    });
    $('#dlwNext').addEventListener('click', () => showStep(Math.min(2, step + 1)));
    $('#dlwBack').addEventListener('click', () => showStep(Math.max(0, step - 1)));
    $('#dlwGet').addEventListener('click', () => { $('#dlwStarted').hidden = false; });
    wiz.addEventListener('click', (e) => { if (e.target === wiz) wiz.close(); });
  }

  // ---------- screenshots: area tabs and a full-size viewer (Injured Dragons page) ----------
  const grid = $('#shotGrid');
  const viewer = $('#shotViewer');
  if (grid) {
    const shots = $$('.shot', grid);
    $$('.shot-tabs button').forEach((b) => b.addEventListener('click', () => {
      $$('.shot-tabs button').forEach((o) => { o.classList.toggle('on', o === b); o.setAttribute('aria-pressed', String(o === b)); });
      shots.forEach((s) => { s.hidden = b.dataset.show !== 'all' && s.dataset.g !== b.dataset.show; });
    }));
    if (viewer && viewer.showModal) {
      let cur = 0;
      const shown = () => shots.filter((s) => !s.hidden);
      const show = (i) => {
        const list = shown();
        cur = (i + list.length) % list.length;
        const s = list[cur];
        $('#shotvImg').src = s.dataset.full;
        $('#shotvImg').alt = 'Screenshot: ' + s.dataset.title;
        $('#shotvCap').textContent = s.dataset.title;
        $('#shotvNum').textContent = (cur + 1) + ' / ' + list.length;
        const nx = list[(cur + 1) % list.length];
        if (nx) new Image().src = nx.dataset.full;   // the next one is ready when asked for
      };
      grid.addEventListener('click', (e) => {
        const s = e.target.closest('.shot');
        if (!s) return;
        show(shown().indexOf(s));
        viewer.showModal();
      });
      $('#shotvPrev').addEventListener('click', () => show(cur - 1));
      $('#shotvNext').addEventListener('click', () => show(cur + 1));
      viewer.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') show(cur - 1);
        else if (e.key === 'ArrowRight') show(cur + 1);
      });
      viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
      let tx = null;
      viewer.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
      viewer.addEventListener('touchend', (e) => {
        if (tx === null) return;
        const dx = e.changedTouches[0].clientX - tx;
        if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
        tx = null;
      });
    }
  }

  // ---------- copy buttons (product pages) ----------
  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-copy]');
    if (!c || !navigator.clipboard) return;
    navigator.clipboard.writeText($('#' + c.dataset.copy).textContent).then(() => { c.textContent = 'Copied'; setTimeout(() => { c.textContent = 'Copy'; }, 1800); }, () => {});
  });

  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
})();
