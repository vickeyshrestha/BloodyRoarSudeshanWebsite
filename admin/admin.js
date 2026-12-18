// Admin report for Sudeshans Roar (moved here from the in-game Admin panel).
// Same Supabase project, same admin login (admin_verify_login) and the same admin headers the game used,
// so the database rules are unchanged. Data stays light: tables load one page at a time, counts come from
// the database (no rows downloaded), and bulk deletes run on the server.
(() => {
  const SUPABASE_URL = 'https://fdnbohkxuhxmuvoletmg.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_fecxk5etyuI8bYLWRFs5WQ_6VHgw7zT';
  const REPO = 'vickeyshrestha/BloodyRoarSudeshans';
  const FIGHTERS = { munna: 'Munna Thapa', nirbhaya: 'Nirbhaya Risal', dinesh: 'Dinesh Sapkota', sumit: 'Sumit J Thapa', vickey: 'Vickey Shrestha',
    adheesh: 'Adheesh Bhandari', krishna: 'Krishna Hari Thapa', sunil: 'Sunil Thapa', beemal: 'Beemal K.C.', suwas: 'Suwas Thapa',
    sunmaya: 'Sunmaya Tamang', ibu: 'Ibu Raj Thapa', sarin: 'Sarin Rajkarnikar', anita: 'Anita Galami', ayasha: 'Ayasha Shakya' };
  const MODE_LABEL = { visit: 'Game opened', arcade: 'Arcade run', online: 'Online match', download: 'Website download' };
  // releases up to here were only the owner's own testing: left out of download counts unless asked for
  const TEST_UPTO = '1.0.17';
  const verNum = (t) => String(t || '').replace(/^v/i, '').split('.').map((x) => parseInt(x, 10) || 0).reduce((a, x) => a * 1000 + x, 0);
  const T_TRAFFIC = 'br_traffic_logs', T_SCORES = 'br_high_scores';
  const FREE_DB_BYTES = 500 * 1024 * 1024;

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n || 0).toLocaleString();
  const when = (d) => (d ? new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
  const day = (d) => (d ? new Date(d).toLocaleDateString([], { dateStyle: 'medium' }) : '');
  const ipOf = (loc) => { const m = /·\s*([0-9a-f.:]+)\s*$/i.exec(loc || ''); return m ? m[1] : ''; };
  const placeOf = (loc) => (loc ? String(loc).replace(/\s*·\s*[0-9a-f.:]+\s*$/i, '') || 'Unknown' : 'Unknown');
  const fighter = (id) => (id ? FIGHTERS[id] || id : '');
  const sinceIso = (days) => new Date(Date.now() - days * 86400000).toISOString();
  const cleanSearch = (s) => String(s || '').replace(/[,()*%\\]/g, ' ').trim().slice(0, 60);

  let toastT = 0;
  function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200); }

  // ---------- login ----------
  const pub = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  let db = null;   // admin client
  function adminClient(u, p) {
    return window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { 'x-admin-user': u, 'x-admin-pass': p } }
    });
  }
  async function verify(u, p) {
    const { data, error } = await pub.rpc('admin_verify_login', { p_username: u, p_password: p });
    return !error && data === true;
  }
  async function startSession(u, p) {
    db = adminClient(u, p);
    sessionStorage.setItem('br_admin', JSON.stringify({ u, p }));   // this tab only; gone when it closes
    $('login').classList.add('hidden'); $('app').classList.remove('hidden'); $('logout').classList.remove('hidden');
    showTab(location.hash.replace('#', '') || 'overview');
  }
  $('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const u = $('user').value.trim(), p = $('pass').value;
    $('loginMsg').textContent = 'Checking…';
    if (await verify(u, p)) { $('loginMsg').textContent = ''; startSession(u, p); }
    else $('loginMsg').textContent = 'Wrong username or password.';
  });
  $('logout').addEventListener('click', () => { sessionStorage.removeItem('br_admin'); location.hash = ''; location.reload(); });
  (async () => {
    try {
      const s = JSON.parse(sessionStorage.getItem('br_admin') || 'null');
      if (s && await verify(s.u, s.p)) startSession(s.u, s.p);
    } catch {}
  })();

  // ---------- tabs ----------
  const loaders = { overview: loadOverview, downloads: loadDownloads, traffic: loadTraffic, scores: loadScores };
  function showTab(tab) {
    if (!loaders[tab]) tab = 'overview';
    document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    document.querySelectorAll('.pane').forEach((p) => p.classList.toggle('hidden', p.id !== 'tab-' + tab));
    history.replaceState(null, '', '#' + tab);
    loaders[tab]();
  }
  document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
  document.querySelectorAll('[data-refresh]').forEach((b) => b.addEventListener('click', () => { dlCache = null; loaders[b.dataset.refresh](); }));

  // ---------- shared helpers ----------
  async function count(table, apply) {
    let q = db.from(table).select('id', { count: 'exact', head: true });
    if (apply) q = apply(q);
    const { count: n, error } = await q;
    return error ? null : n || 0;
  }
  async function fetchAll(table, cols, apply, cap = 10000) {
    const out = [];
    for (let from = 0; from < cap; from += 1000) {
      let q = db.from(table).select(cols).order('created_at', { ascending: false }).range(from, from + 999);
      if (apply) q = apply(q);
      const { data, error } = await q;
      if (error) throw error;
      out.push(...(data || []));
      if (!data || data.length < 1000) break;
    }
    return out;
  }
  async function deleteIds(table, ids) {
    for (let i = 0; i < ids.length; i += 200) {
      const { error } = await db.from(table).delete().in('id', ids.slice(i, i + 200));
      if (error) { toast('Delete failed: ' + error.message); return false; }
    }
    return true;
  }
  function pager(el, page, size, total, go) {
    const pages = Math.max(1, Math.ceil(total / size));
    el.innerHTML = `<span>${fmt(total)} rows</span>
      <label class="inline">Rows per page <select class="pp">${[25, 50, 100, 200].map((n) => `<option ${n === size ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <button class="btn ghost mini prev" ${page <= 0 ? 'disabled' : ''} type="button">&lsaquo; Prev</button>
      <span>Page ${page + 1} of ${pages}</span>
      <button class="btn ghost mini next" ${page >= pages - 1 ? 'disabled' : ''} type="button">Next &rsaquo;</button>`;
    el.querySelector('.prev').onclick = () => go(page - 1, size);
    el.querySelector('.next').onclick = () => go(page + 1, size);
    el.querySelector('.pp').onchange = (e) => go(0, +e.target.value);
  }
  // checkbox selection on a table: header box selects the page, each row box its row
  function wireSelection(table, selLabel, delBtn, onChange) {
    const boxes = () => [...table.querySelectorAll('tbody input.sel')];
    const sync = () => {
      const on = boxes().filter((b) => b.checked);
      boxes().forEach((b) => b.closest('tr').classList.toggle('sel', b.checked));
      selLabel.textContent = on.length + ' selected';
      delBtn.disabled = !on.length;
      const all = table.querySelector('thead input.all');
      if (all) all.checked = on.length && on.length === boxes().length;
      if (onChange) onChange(on);
    };
    table.onchange = (e) => {
      if (e.target.classList.contains('all')) boxes().forEach((b) => { b.checked = e.target.checked; });
      sync();
    };
    sync();
    return () => boxes().filter((b) => b.checked).map((b) => b.dataset.ids.split(',').map((x) => (/^\d+$/.test(x) ? +x : x))).flat();
  }

  // ---------- downloads (GitHub's counters) ----------
  let dlCache = null;
  async function downloadStats() {
    if (dlCache && dlCache.showTest === $('dlShowTest').checked) return dlCache;
    let releases = [];
    for (let page = 1; page <= 3; page++) {
      const r = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=100&page=${page}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status === 403 ? 'GitHub rate limit reached, try again in a few minutes' : 'GitHub error ' + r.status);
      const batch = await r.json();
      releases = releases.concat(batch);
      if (batch.length < 100) break;
    }
    // Old releases' download files were deleted from GitHub (they held music that had to go); their
    // download counts were saved first in archived-downloads.json and are counted from there
    let archive = {};
    try { const r = await fetch('/admin/archived-downloads.json', { cache: 'no-store' }); if (r.ok) archive = await r.json(); } catch {}
    const live = new Set(releases.map((r) => r.tag_name));
    releases = releases.map((r) => ((!r.assets || !r.assets.length) && archive[r.tag_name] ? { ...r, assets: archive[r.tag_name].assets } : r));
    for (const [tag, a] of Object.entries(archive)) if (!live.has(tag)) releases.push({ tag_name: tag, published_at: a.date, assets: a.assets });
    releases.sort((x, y) => verNum(y.tag_name) - verNum(x.tag_name));
    const KEYS = ['setup', 'portable', 'mac', 'android'];
    const keyOf = (n) => (/\.apk$/i.test(n) ? 'android' : /\.dmg$/i.test(n) ? 'mac' : /\.exe$/i.test(n) ? (/portable/i.test(n) ? 'portable' : 'setup') : null);
    const blank = () => Object.fromEntries(KEYS.map((k) => [k, { n: 0, u: 0 }]));
    const total = blank();
    const rows = [];
    for (const rel of releases) {
      if (rel.draft) continue;
      const t = blank();
      const names = new Set((rel.assets || []).map((a) => a.name));
      // from 1.0.22 the files are SudeshansRoar-...; the BloodyRoarSudeshans-... copies beside them are for
      // older installs' updaters, and only the new names are fetched by the workflow
      const renamed = [...names].some((n) => n.startsWith('SudeshansRoar-'));
      for (const a of rel.assets || []) {
        const k = keyOf(a.name);
        if (!k) continue;
        const versioned = /-\d+\.\d+\.\d+-/.test(a.name);
        let c = a.download_count || 0;
        // the "Stable download names" workflow downloads each versioned Windows / Mac file once
        if (versioned && k !== 'android' && (!renamed || a.name.startsWith('SudeshansRoar-')) && names.has(a.name.replace(/-\d+\.\d+\.\d+-/, '-'))) c = Math.max(0, c - 1);
        t[k][versioned ? 'u' : 'n'] += c;
      }
      const test = verNum(rel.tag_name) <= verNum(TEST_UPTO);
      if (test && !$('dlShowTest').checked) continue;
      for (const k of KEYS) { total[k].n += t[k].n; total[k].u += t[k].u; }
      rows.push({ tag: rel.tag_name, date: rel.published_at || rel.created_at, t, test });
    }
    dlCache = { rows, total, showTest: $('dlShowTest').checked };
    return dlCache;
  }
  const sumP = (o) => o.n + o.u;
  function platformTotals(total) {
    return {
      win: { n: total.setup.n + total.portable.n, u: total.setup.u + total.portable.u },
      mac: total.mac, and: total.android
    };
  }
  function tile(cls, k, v, s) { return `<div class="tile ${cls}"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`; }

  // ---------- website download log (who downloaded: IP + place, logged by the website's /dl/ links) ----------
  const dlog = { page: 0, size: 50 };
  let dlogSelected = () => [];
  async function loadDownloadLog() {
    const table = $('dlLog');
    table.innerHTML = '<tbody><tr><td class="empty">Loading…</td></tr></tbody>';
    const from = dlog.page * dlog.size;
    const filt = (q) => { q = q.eq('mode', 'download'); const f = $('dlLogFile').value; return f ? q.eq('player_name', f) : q; };
    const [{ data, count: total, error }, all] = await Promise.all([
      filt(db.from(T_TRAFFIC).select('id, player_name, location, created_at', { count: 'exact' }).order('created_at', { ascending: false }).range(from, from + dlog.size - 1)),
      fetchAll(T_TRAFFIC, 'player_name, location, created_at', (q) => q.eq('mode', 'download')).catch(() => [])
    ]);
    if (error) { table.innerHTML = `<tbody><tr><td class="empty">${esc(error.message)}</td></tr></tbody>`; return; }
    const by = (f) => all.filter((l) => l.player_name === f).length;
    const ips = new Set(all.map((l) => ipOf(l.location)).filter(Boolean));
    const countries = new Set(all.map((l) => placeOf(l.location).split(', ').pop()));
    $('dlLogSummary').innerHTML = `<b>${fmt(all.length)}</b> website downloads from <b>${fmt(ips.size)}</b> IP addresses in <b>${fmt(countries.size)}</b> countries &bull; ` +
      `Windows installer <b>${fmt(by('Windows installer'))}</b> &bull; portable <b>${fmt(by('Windows portable'))}</b> &bull; macOS <b>${fmt(by('macOS'))}</b> &bull; Android <b>${fmt(by('Android'))}</b>`;
    table.innerHTML = `<thead><tr><th><input type="checkbox" class="all" aria-label="Select page"></th><th>When</th><th>File</th><th>Place</th><th>IP</th><th></th></tr></thead><tbody>` +
      (data.length ? data.map((l) => `<tr>
        <td><input type="checkbox" class="sel" data-ids="${esc(l.id)}" aria-label="Select row"></td>
        <td>${esc(when(l.created_at))}</td><td><b>${esc(l.player_name)}</b></td><td class="wrap">${esc(placeOf(l.location))}</td><td>${esc(ipOf(l.location))}</td>
        <td><button class="btn ghost mini danger del" data-ids="${esc(l.id)}" type="button">Delete</button></td></tr>`).join('')
        : '<tr><td colspan="6" class="empty">No website downloads logged yet. They appear here from now on.</td></tr>') + '</tbody>';
    pager($('dlLogPager'), dlog.page, dlog.size, total, (p, s2) => { dlog.page = p; dlog.size = s2; loadDownloadLog(); });
    dlogSelected = wireSelection(table, $('dlLogSel'), $('dlLogDelSel'));
    table.querySelectorAll('button.del').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Permanently delete this download row?')) return;
      if (await deleteIds(T_TRAFFIC, [+b.dataset.ids || b.dataset.ids])) { toast('Deleted'); loadDownloadLog(); }
    }));
  }
  $('dlLogFile').addEventListener('change', () => { dlog.page = 0; loadDownloadLog(); });
  $('dlLogDelSel').addEventListener('click', async () => {
    const ids = dlogSelected();
    if (!ids.length || !confirm(`Permanently delete ${fmt(ids.length)} selected download row(s)?`)) return;
    if (await deleteIds(T_TRAFFIC, ids)) { toast(`Deleted ${fmt(ids.length)} row(s)`); loadDownloadLog(); }
  });
  $('dlShowTest').addEventListener('change', () => loadDownloads());

  async function loadDownloads() {
    loadDownloadLog();
    $('dlTiles').innerHTML = ''; $('dlTable').innerHTML = '<tbody><tr><td class="empty">Loading from GitHub…</td></tr></tbody>';
    let st;
    try { st = await downloadStats(); } catch (e) { $('dlTable').innerHTML = `<tbody><tr><td class="empty">${esc(e.message)}</td></tr></tbody>`; return; }
    const p = platformTotals(st.total);
    const all = sumP(p.win) + sumP(p.mac) + sumP(p.and);
    $('dlTiles').innerHTML =
      tile('', 'All downloads', fmt(all), `${fmt(p.win.n + p.mac.n + p.and.n)} new · ${fmt(p.win.u + p.mac.u + p.and.u)} updates`) +
      tile('win', 'Windows', fmt(sumP(p.win)), `${fmt(p.win.n)} new · ${fmt(p.win.u)} updates<br>installer ${fmt(sumP(st.total.setup))} · portable ${fmt(sumP(st.total.portable))}`) +
      tile('mac', 'macOS', fmt(sumP(p.mac)), `${fmt(p.mac.n)} new · ${fmt(p.mac.u)} updates`) +
      tile('and', 'Android', fmt(sumP(p.and)), `${fmt(p.and.n)} new · ${fmt(p.and.u)} updates`);
    const G = [['setup', 'Windows installer', 'c-win'], ['portable', 'Windows portable', 'c-win'], ['mac', 'macOS', 'c-mac'], ['android', 'Android', 'c-and']];
    const cells = (t) => G.map(([k]) => `<td class="gl">${fmt(t[k].n)}</td><td>${fmt(t[k].u)}</td>`).join('');
    const rowTotal = (t) => G.reduce((s, [k]) => s + sumP(t[k]), 0);
    $('dlTable').innerHTML =
      `<thead><tr><th rowspan="2">Release</th><th rowspan="2">Date</th>${G.map(([, l, c]) => `<th colspan="2" class="grp ${c}">${l}</th>`).join('')}<th rowspan="2">Total</th></tr>
       <tr>${G.map(() => '<th class="gl">New</th><th>Updates</th>').join('')}</tr></thead>
       <tbody>${st.rows.map((r) => `<tr${r.test ? ' class="test"' : ''}><td><b>${esc(r.tag)}</b>${r.test ? ' <span class="mute">test</span>' : ''}</td><td>${esc(day(r.date))}</td>${cells(r.t)}<td><b>${fmt(rowTotal(r.t))}</b></td></tr>`).join('')}</tbody>
       <tfoot><tr><td>All releases</td><td></td>${cells(st.total)}<td>${fmt(rowTotal(st.total))}</td></tr></tfoot>`;
  }

  // ---------- overview ----------
  async function loadOverview() {
    $('ovTiles').innerHTML = '<div class="empty">Loading…</div>';
    const [visits, d1, d7, arcade, online, scores, st, recent] = await Promise.all([
      count(T_TRAFFIC, (q) => q.eq('mode', 'visit')), count(T_TRAFFIC, (q) => q.eq('mode', 'visit').gte('created_at', sinceIso(1))), count(T_TRAFFIC, (q) => q.eq('mode', 'visit').gte('created_at', sinceIso(7))),
      count(T_TRAFFIC, (q) => q.eq('mode', 'arcade')), count(T_TRAFFIC, (q) => q.eq('mode', 'online')), count(T_SCORES),
      downloadStats().catch(() => null),
      fetchAll(T_TRAFFIC, 'player_name, mode, fighter_id, location, created_at', (q) => q.gte('created_at', sinceIso(30))).catch(() => [])
    ]);
    if (visits === null) { $('ovTiles').innerHTML = '<div class="empty">Could not read the database. Log out and in again.</div>'; return; }
    const people = new Set(recent.filter((l) => l.mode !== 'download').map((l) => ipOf(l.location) || `${(l.player_name || '').toLowerCase()}|${placeOf(l.location)}`));
    let dl = '—', dlSub = 'GitHub unavailable';
    if (st) { const p = platformTotals(st.total); dl = fmt(sumP(p.win) + sumP(p.mac) + sumP(p.and)); dlSub = `Windows ${fmt(sumP(p.win))} · Mac ${fmt(sumP(p.mac))} · Android ${fmt(sumP(p.and))}`; }
    $('ovTiles').innerHTML =
      tile('', 'Downloads', dl, dlSub) +
      tile('', 'Players · 30 days', fmt(people.size), 'unique people (by IP)') +
      tile('', 'Game opened', fmt(visits), `${fmt(d1)} today · ${fmt(d7)} this week`) +
      tile('', 'Arcade runs', fmt(arcade), 'all time') +
      tile('', 'Online matches', fmt(online), 'all time') +
      tile('', 'High scores', fmt(scores), 'rows on the board');
    const top = (arr, n = 8) => [...arr.reduce((m, k) => m.set(k, (m.get(k) || 0) + 1), new Map())].sort((a, b) => b[1] - a[1]).slice(0, n);
    const bars = (rows, label) => {
      if (!rows.length) return `<tbody><tr><td class="empty">No data yet</td></tr></tbody>`;
      const max = rows[0][1];
      return `<thead><tr><th>${label}</th><th>Count</th><th style="width:40%"></th></tr></thead><tbody>${rows.map(([k, v]) =>
        `<tr><td>${esc(k)}</td><td>${fmt(v)}</td><td><div class="bar" style="width:${(v / max * 100).toFixed(1)}%"></div></td></tr>`).join('')}</tbody>`;
    };
    $('ovPlaces').innerHTML = bars(top(recent.map((l) => placeOf(l.location))), 'Place');
    $('ovFighters').innerHTML = bars(top(recent.filter((l) => l.fighter_id).map((l) => fighter(l.fighter_id))), 'Fighter');
    const rowsAll = (await count(T_TRAFFIC)) || visits;
    const bytes = rowsAll * 260 + scores * 230;   // rough size of one row of each table, indexes included
    $('ovDb').innerHTML = `${fmt(rowsAll)} traffic rows and ${fmt(scores)} high scores: about <b>${(bytes / 1048576).toFixed(2)} MB</b> of the free plan's 500 MB (${(bytes / FREE_DB_BYTES * 100).toFixed(2)}%). ` +
      'Each time someone opens the game adds one small row. To keep it small, delete old visits now and then:';
  }
  $('pruneBtn').addEventListener('click', async () => {
    const days = +$('pruneDays').value;
    if (!confirm(`Permanently delete every traffic row older than ${days} days?`)) return;
    const { error, count: n } = await db.from(T_TRAFFIC).delete({ count: 'exact' }).lt('created_at', sinceIso(days));
    toast(error ? 'Delete failed: ' + error.message : `Deleted ${fmt(n)} old visits`);
    loadOverview();
  });

  // ---------- players & traffic ----------
  const tr = { view: 'visits', page: 0, size: 50 };
  const trFilter = (q) => {
    const days = +$('trPeriod').value, mode = $('trMode').value, s = cleanSearch($('trSearch').value);
    if (days) q = q.gte('created_at', sinceIso(days));
    if (mode) q = q.eq('mode', mode);
    if (s) q = q.or(`player_name.ilike.*${s}*,location.ilike.*${s}*`);
    return q;
  };
  const trHasFilter = () => +$('trPeriod').value || $('trMode').value || cleanSearch($('trSearch').value);
  let trSearchT = 0;
  $('trSearch').addEventListener('input', () => { clearTimeout(trSearchT); trSearchT = setTimeout(() => { tr.page = 0; loadTraffic(); }, 350); });
  ['trPeriod', 'trMode'].forEach((id) => $(id).addEventListener('change', () => { tr.page = 0; loadTraffic(); }));
  document.querySelectorAll('#trView button').forEach((b) => b.addEventListener('click', () => {
    tr.view = b.dataset.v; tr.page = 0;
    document.querySelectorAll('#trView button').forEach((x) => x.classList.toggle('on', x === b));
    loadTraffic();
  }));
  let trSelected = () => [];
  async function loadTraffic() {
    const table = $('trTable');
    table.innerHTML = '<tbody><tr><td class="empty">Loading…</td></tr></tbody>';
    $('trPager').innerHTML = '';
    if (tr.view === 'visits') {
      const from = tr.page * tr.size;
      const { data, count: total, error } = await trFilter(db.from(T_TRAFFIC)
        .select('id, player_name, mode, fighter_id, location, created_at', { count: 'exact' })
        .order('created_at', { ascending: false }).range(from, from + tr.size - 1));
      if (error) { table.innerHTML = `<tbody><tr><td class="empty">${esc(error.message)}</td></tr></tbody>`; return; }
      $('trSummary').innerHTML = `<b>${fmt(total)}</b> visits match this filter.`;
      table.innerHTML = `<thead><tr><th><input type="checkbox" class="all" aria-label="Select page"></th><th>When</th><th>Player</th><th>Type</th><th>Fighter</th><th>Place</th><th>IP</th><th></th></tr></thead><tbody>` +
        (data.length ? data.map((l) => `<tr>
          <td><input type="checkbox" class="sel" data-ids="${esc(l.id)}" aria-label="Select row"></td>
          <td>${esc(when(l.created_at))}</td><td><b>${esc(l.player_name || 'Guest')}</b></td>
          <td><span class="pill ${esc(l.mode)}">${esc(MODE_LABEL[l.mode] || l.mode)}</span></td>
          <td>${esc(fighter(l.fighter_id))}</td><td class="wrap">${esc(placeOf(l.location))}</td><td>${esc(ipOf(l.location))}</td>
          <td><button class="btn ghost mini danger del" data-ids="${esc(l.id)}" type="button">Delete</button></td></tr>`).join('')
          : '<tr><td colspan="8" class="empty">No visits match this filter.</td></tr>') + '</tbody>';
      pager($('trPager'), tr.page, tr.size, total, (p, s) => { tr.page = p; tr.size = s; loadTraffic(); });
    } else {
      let rows;
      try { rows = await fetchAll(T_TRAFFIC, 'id, player_name, mode, location, created_at', trFilter); }
      catch (e) { table.innerHTML = `<tbody><tr><td class="empty">${esc(e.message)}</td></tr></tbody>`; return; }
      const by = new Map();
      for (const l of rows) {
        const ip = ipOf(l.location);
        const k = ip || `${(l.player_name || '').toLowerCase()}|${placeOf(l.location)}`;
        const e = by.get(k) || { ip, place: placeOf(l.location), names: new Set(), ids: [], visit: 0, arcade: 0, online: 0, first: l.created_at, last: l.created_at };
        if (l.player_name) e.names.add(l.player_name);
        e.ids.push(l.id); e[l.mode] = (e[l.mode] || 0) + 1; e.first = l.created_at;
        by.set(k, e);
      }
      const people = [...by.values()].sort((a, b) => (a.last < b.last ? 1 : -1));
      $('trSummary').innerHTML = `<b>${fmt(people.length)}</b> people · <b>${fmt(rows.length)}</b> visits in this filter${rows.length >= 10000 ? ' (newest 10,000 only)' : ''}.`;
      const page = people.slice(tr.page * tr.size, tr.page * tr.size + tr.size);
      table.innerHTML = `<thead><tr><th><input type="checkbox" class="all" aria-label="Select page"></th><th>Player name(s)</th><th>Place</th><th>IP</th><th>Total</th><th>Opened</th><th>Arcade</th><th>Online</th><th>First seen</th><th>Last seen</th><th></th></tr></thead><tbody>` +
        (page.length ? page.map((e) => `<tr>
          <td><input type="checkbox" class="sel" data-ids="${esc(e.ids.join(','))}" aria-label="Select person"></td>
          <td class="wrap"><b>${esc([...e.names].join(', ') || 'Guest')}</b></td><td class="wrap">${esc(e.place)}</td><td>${esc(e.ip)}</td>
          <td><b>${fmt(e.ids.length)}</b></td><td>${fmt(e.visit)}</td><td>${fmt(e.arcade)}</td><td>${fmt(e.online)}</td>
          <td>${esc(when(e.first))}</td><td>${esc(when(e.last))}</td>
          <td><button class="btn ghost mini danger del" data-ids="${esc(e.ids.join(','))}" type="button">Delete all ${fmt(e.ids.length)}</button></td></tr>`).join('')
          : '<tr><td colspan="11" class="empty">No people match this filter.</td></tr>') + '</tbody>';
      pager($('trPager'), tr.page, tr.size, people.length, (p, s) => { tr.page = p; tr.size = s; loadTraffic(); });
    }
    trSelected = wireSelection(table, $('trSel'), $('trDelSel'));
    table.querySelectorAll('button.del').forEach((b) => b.addEventListener('click', async () => {
      const ids = b.dataset.ids.split(',').map((x) => (/^\d+$/.test(x) ? +x : x));
      if (!confirm(`Permanently delete ${ids.length > 1 ? ids.length + ' rows' : 'this row'}?`)) return;
      if (await deleteIds(T_TRAFFIC, ids)) { toast(`Deleted ${fmt(ids.length)} row(s)`); loadTraffic(); }
    }));
  }
  $('trDelSel').addEventListener('click', async () => {
    const ids = trSelected();
    if (!ids.length || !confirm(`Permanently delete ${fmt(ids.length)} selected row(s)?`)) return;
    if (await deleteIds(T_TRAFFIC, ids)) { toast(`Deleted ${fmt(ids.length)} row(s)`); loadTraffic(); }
  });
  $('trDelMatch').addEventListener('click', async () => {
    if (!trHasFilter()) { $('trClear').click(); return; }
    const n = await count(T_TRAFFIC, trFilter);
    if (!n) { toast('Nothing matches this filter'); return; }
    if (!confirm(`Permanently delete all ${fmt(n)} visits that match this filter?`)) return;
    const { error } = await trFilter(db.from(T_TRAFFIC).delete());
    toast(error ? 'Delete failed: ' + error.message : `Deleted ${fmt(n)} visits`);
    tr.page = 0; loadTraffic();
  });
  $('trClear').addEventListener('click', async () => {
    const n = await count(T_TRAFFIC);
    if (!confirm(`Permanently delete ALL ${fmt(n)} traffic rows? This cannot be undone.`)) return;
    const { error } = await db.from(T_TRAFFIC).delete().not('id', 'is', null);
    toast(error ? 'Delete failed: ' + error.message : 'All traffic deleted');
    tr.page = 0; loadTraffic();
  });

  // ---------- high scores ----------
  const sc = { page: 0, size: 50 };
  const scFilter = (q) => {
    const mode = $('scMode').value, s = cleanSearch($('scSearch').value);
    if (mode) q = q.eq('mode', mode);
    if (s) q = q.or(`player_name.ilike.*${s}*,location.ilike.*${s}*`);
    return q;
  };
  let scSearchT = 0;
  $('scSearch').addEventListener('input', () => { clearTimeout(scSearchT); scSearchT = setTimeout(() => { sc.page = 0; loadScores(); }, 350); });
  $('scMode').addEventListener('change', () => { sc.page = 0; loadScores(); });
  let scSelected = () => [];
  async function loadScores() {
    const table = $('scTable');
    table.innerHTML = '<tbody><tr><td class="empty">Loading…</td></tr></tbody>';
    const from = sc.page * sc.size;
    const { data, count: total, error } = await scFilter(db.from(T_SCORES)
      .select('id, player_name, fighter_id, mode, score, wins, location, clear_time, created_at', { count: 'exact' })
      .order('score', { ascending: false }).order('created_at', { ascending: false }).range(from, from + sc.size - 1));
    if (error) { table.innerHTML = `<tbody><tr><td class="empty">${esc(error.message)}</td></tr></tbody>`; return; }
    // Hall of Champions rows: mode 'champion:<difficulty>:<continues>'
    const modeCell = (m) => {
      const [k, diff, cont] = String(m || '').split(':');
      if (k !== 'champion') return `<span class="pill ${esc(m)}">${esc(String(m || '').toUpperCase())}</span>`;
      return `<span class="pill arcade">CHAMPION</span> ${esc((diff || '').toUpperCase())} &middot; ${Number(cont) ? esc(cont) + ' cont.' : 'no continue'}`;
    };
    const ct = (v) => (v == null || v === '' ? '' : (isFinite(v) ? `${Math.floor(v / 60)}:${String(Math.round(v % 60)).padStart(2, '0')}` : esc(v)));
    table.innerHTML = `<thead><tr><th><input type="checkbox" class="all" aria-label="Select page"></th><th>#</th><th>Player</th><th>Fighter</th><th>Mode</th><th>Score</th><th>Wins</th><th>Clear time</th><th>Place</th><th>Date</th><th></th></tr></thead><tbody>` +
      (data.length ? data.map((r, i) => `<tr>
        <td><input type="checkbox" class="sel" data-ids="${esc(r.id)}" aria-label="Select row"></td>
        <td>${from + i + 1}</td><td><b>${esc(r.player_name)}</b></td><td>${esc(fighter(r.fighter_id))}</td>
        <td>${modeCell(r.mode)}</td>
        <td><b>${fmt(r.score)}</b></td><td>${fmt(r.wins)}</td><td>${ct(r.clear_time)}</td>
        <td class="wrap">${esc(placeOf(r.location))}</td><td>${esc(when(r.created_at))}</td>
        <td><button class="btn ghost mini danger del" data-ids="${esc(r.id)}" type="button">Delete</button></td></tr>`).join('')
        : '<tr><td colspan="11" class="empty">No high scores.</td></tr>') + '</tbody>';
    pager($('scPager'), sc.page, sc.size, total, (p, s) => { sc.page = p; sc.size = s; loadScores(); });
    scSelected = wireSelection(table, $('scSel'), $('scDelSel'));
    table.querySelectorAll('button.del').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Permanently delete this high score?')) return;
      if (await deleteIds(T_SCORES, [b.dataset.ids])) { toast('High score deleted'); loadScores(); }
    }));
  }
  $('scDelSel').addEventListener('click', async () => {
    const ids = scSelected();
    if (!ids.length || !confirm(`Permanently delete ${fmt(ids.length)} selected high score(s)?`)) return;
    if (await deleteIds(T_SCORES, ids)) { toast(`Deleted ${fmt(ids.length)} high score(s)`); loadScores(); }
  });
  $('scClear').addEventListener('click', async () => {
    const n = await count(T_SCORES);
    if (!confirm(`Permanently delete ALL ${fmt(n)} high scores? This cannot be undone.`)) return;
    const { error } = await db.from(T_SCORES).delete().gt('id', 0);
    toast(error ? 'Delete failed: ' + error.message : 'All high scores deleted');
    sc.page = 0; loadScores();
  });
})();
