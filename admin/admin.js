// Vickey Entertainment admin: one login, a landing page for all games, then Sudeshans Roar and Injured Dragons
// in their own sections. (The Sudeshans Roar report moved here from the in-game Admin panel.)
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
  const T_TRAFFIC = 'br_traffic_logs', T_SCORES = 'br_high_scores', T_ID_VISITS = 'cik_visit_logs';
  const ID_REPO = 'vickeyshrestha/Multiple-Dragon';
  // Injured Dragons website downloads share the traffic table: mode 'download', player_name 'ID-<platform>'
  const ID_DL = { 'ID-Windows': 'Windows', 'ID-Mac-ARM': 'Mac · Apple silicon', 'ID-Mac-Intel': 'Mac · Intel', 'ID-Android': 'Android' };
  const NOT_ID_DL = 'mode.neq.download,player_name.not.like.ID-*';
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
  function toast(msg, ms = 3200) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms); }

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
    route(location.hash.replace('#', '') || 'all');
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
  const loaders = { overview: loadOverview, downloads: loadDownloads, traffic: loadTraffic, scores: loadScores,
    'id-overview': loadIdOverview, 'id-downloads': loadIdDownloads, 'id-visits': loadIdVisits,
    'web-overview': loadWebOverview, 'web-visitors': loadWebVisitors, 'web-log': loadWebLog, ips: loadIps };
  const lastTab = { sr: 'overview', id: 'id-overview', web: 'web-overview', ips: 'ips' };
  function showGame(g) {
    document.querySelectorAll('.game').forEach((b) => b.classList.toggle('on', b.dataset.game === g));
    document.querySelectorAll('.gsec').forEach((x) => x.classList.toggle('hidden', x.id !== 'g-' + g));
  }
  // #all, or a tab of one game (#overview… for Sudeshans Roar, #id-… for Injured Dragons)
  function route(tab) {
    if (tab === 'all' || !loaders[tab]) { showGame('all'); history.replaceState(null, '', '#all'); loadHub(); return; }
    const g = tab.startsWith('id-') ? 'id' : tab.startsWith('web-') ? 'web' : tab === 'ips' ? 'ips' : 'sr';
    lastTab[g] = tab;
    showGame(g);
    const sec = $('g-' + g);
    sec.querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    sec.querySelectorAll('.pane').forEach((p) => p.classList.toggle('hidden', p.id !== 'tab-' + tab));
    history.replaceState(null, '', '#' + tab);
    loaders[tab]();
  }
  const showTab = route;
  document.querySelectorAll('.game').forEach((b) => b.addEventListener('click', () => route(b.dataset.game === 'all' ? 'all' : lastTab[b.dataset.game])));
  document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => route(lastTab[b.dataset.open])));
  document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
  document.querySelectorAll('[data-refresh]').forEach((b) => b.addEventListener('click', () => { dlCache = null; idRelCache = null; loaders[b.dataset.refresh](); }));
  $('hubRefresh').addEventListener('click', () => { dlCache = null; idRelCache = null; loadHub(); });

  // ---------- excluded IP addresses (supabase/ve_excluded_ips.sql: the database drops rows from these) ----------
  const T_IPS = 've_excluded_ips';
  const IP_SETUP = `<h3>One step left: update the database</h3>
    <p>In Supabase open <b>SQL Editor &rarr; New query</b>, paste everything from
    <a href="https://github.com/vickeyshrestha/BloodyRoarSudeshanWebsite/blob/main/supabase/ve_excluded_ips.sql" target="_blank" rel="noopener">supabase/ve_excluded_ips.sql</a>
    and press <b>Run</b>. It makes the Delete buttons work and turns this list on. Then press Refresh here.</p>`;
  const noIpSetup = (e) => e && /PGRST20[25]|42P01|42883|Could not find the (table|function)/i.test(`${e.code || ''} ${e.message || ''}`);
  const ipCell = (ip) => (ip ? `${esc(ip)} <button class="btn ghost mini ex-ip" data-ip="${esc(ip)}" title="Stop recording this address" type="button">Exclude</button>` : '');
  async function excludeIp(ip, note) {
    const { data: net, error } = await db.rpc('ve_exclude_ip', { p_ip: ip, p_note: note || null });
    if (error) {
      if (noIpSetup(error)) { route('ips'); toast('The database needs its one-time setup first', 6000); } else toast(error.message, 6000);
      return false;
    }
    if (confirm(`${net} will not be recorded any more.\n\nAlso permanently delete everything already recorded from it (website and both games)?`)) {
      const { data: n, error: e2 } = await db.rpc('ve_delete_ip_rows', { p_net: net });
      toast(e2 ? 'Excluded, but deleting failed: ' + e2.message : `Excluded ${net} and deleted ${fmt(n)} row(s)`, 5000);
    } else toast(`Excluded ${net}`);
    return true;
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('.ex-ip');
    if (!b || !confirm(`Stop recording visits and downloads from ${b.dataset.ip}?`)) return;
    b.disabled = true;
    if (await excludeIp(b.dataset.ip)) route(location.hash.slice(1)); else b.disabled = false;
  });
  async function loadIps() {
    const table = $('ipTable');
    table.innerHTML = '<tbody><tr><td class="empty">Loading…</td></tr></tbody>';
    const { data, error } = await db.from(T_IPS).select('net, note, created_at').order('created_at', { ascending: false });
    const setup = noIpSetup(error);
    $('ipSetup').innerHTML = setup ? IP_SETUP : '';
    $('ipSetup').classList.toggle('hidden', !setup);
    $('ipBody').classList.toggle('hidden', setup);
    if (error) { table.innerHTML = `<tbody><tr><td class="empty">${esc(error.message)}</td></tr></tbody>`; return; }
    table.innerHTML = '<thead><tr><th>Address</th><th>Note</th><th>Added</th><th></th></tr></thead><tbody>' +
      (data.length ? data.map((r) => `<tr><td><b>${esc(String(r.net).replace(/\/32$/, ''))}</b></td><td class="wrap">${esc(r.note || '')}</td><td>${esc(when(r.created_at))}</td>
        <td><button class="btn ghost mini" data-net="${esc(r.net)}" type="button">Record again</button></td></tr>`).join('')
        : '<tr><td colspan="4" class="empty">No addresses excluded yet.</td></tr>') + '</tbody>';
    table.querySelectorAll('[data-net]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm(`Record visits from ${b.dataset.net} again?`)) return;
      const { error: e2 } = await db.from(T_IPS).delete().eq('net', b.dataset.net);
      toast(e2 ? e2.message : 'Removed from the list'); loadIps();
    }));
  }
  $('ipForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (await excludeIp($('ipNew').value.trim(), $('ipNote').value.trim())) { $('ipForm').reset(); loadIps(); }
  });
  $('ipMine').addEventListener('click', async () => {
    try { $('ipNew').value = /^ip=(.+)$/m.exec(await (await fetch('/cdn-cgi/trace', { cache: 'no-store' })).text())[1]; if (!$('ipNote').value) $('ipNote').value = 'Me'; }
    catch { toast('Could not look up your address'); }
  });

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
      const part = ids.slice(i, i + 200);
      const { error, count: n } = await db.from(table).delete({ count: 'exact' }).in('id', part);
      if (error) { toast('Delete failed: ' + error.message); return false; }
      if (!n) { toast(NOT_DELETED, 9000); return false; }
    }
    return true;
  }
  // the database answers "OK" to a delete it has no rule for, and removes nothing: go by the number of rows
  const NOT_DELETED = 'Nothing was deleted: the database refused it, or the rows were already gone. Open "Excluded IPs" for the one-time setup.';
  async function bulkDelete(q, what) {
    const { error, count: n } = await q;
    toast(error ? 'Delete failed: ' + error.message : n ? `Deleted ${fmt(n)} ${what}` : NOT_DELETED, error || !n ? 9000 : 3200);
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
    const filt = (q) => { q = q.eq('mode', 'download').not('player_name', 'like', 'ID-*'); const f = $('dlLogFile').value; return f ? q.eq('player_name', f) : q; };
    const [{ data, count: total, error }, all] = await Promise.all([
      filt(db.from(T_TRAFFIC).select('id, player_name, location, created_at', { count: 'exact' }).order('created_at', { ascending: false }).range(from, from + dlog.size - 1)),
      fetchAll(T_TRAFFIC, 'player_name, location, created_at', (q) => q.eq('mode', 'download').not('player_name', 'like', 'ID-*')).catch(() => [])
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
        <td>${esc(when(l.created_at))}</td><td><b>${esc(l.player_name)}</b></td><td class="wrap">${esc(placeOf(l.location))}</td><td>${ipCell(ipOf(l.location))}</td>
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
      fetchAll(T_TRAFFIC, 'player_name, mode, fighter_id, location, created_at', (q) => q.gte('created_at', sinceIso(30)).neq('mode', 'download')).catch(() => [])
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
    const { error, count: n } = await db.from(T_TRAFFIC).delete({ count: 'exact' }).lt('created_at', sinceIso(days)).or(NOT_ID_DL);
    toast(error ? 'Delete failed: ' + error.message : `Deleted ${fmt(n)} old visits`);
    loadOverview();
  });

  // ---------- players & traffic ----------
  const tr = { view: 'visits', page: 0, size: 50 };
  const trFilter = (q) => {
    const days = +$('trPeriod').value, mode = $('trMode').value, s = cleanSearch($('trSearch').value);
    if (days) q = q.gte('created_at', sinceIso(days));
    if (mode) q = q.eq('mode', mode);
    // Injured Dragons website downloads have their own list in the Injured Dragons section
    q = s ? q.or(`and(or(${NOT_ID_DL}),or(player_name.ilike.*${s}*,location.ilike.*${s}*))`) : q.or(NOT_ID_DL);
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
          <td>${esc(fighter(l.fighter_id))}</td><td class="wrap">${esc(placeOf(l.location))}</td><td>${ipCell(ipOf(l.location))}</td>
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
          <td class="wrap"><b>${esc([...e.names].join(', ') || 'Guest')}</b></td><td class="wrap">${esc(e.place)}</td><td>${ipCell(e.ip)}</td>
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
    await bulkDelete(trFilter(db.from(T_TRAFFIC).delete({ count: 'exact' })), 'visits');
    tr.page = 0; loadTraffic();
  });
  $('trClear').addEventListener('click', async () => {
    const n = await count(T_TRAFFIC, (q) => q.or(NOT_ID_DL));
    if (!confirm(`Permanently delete ALL ${fmt(n)} Sudeshans Roar traffic rows? This cannot be undone.`)) return;
    await bulkDelete(db.from(T_TRAFFIC).delete({ count: 'exact' }).not('id', 'is', null).or(NOT_ID_DL), 'visits');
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
    await bulkDelete(db.from(T_SCORES).delete({ count: 'exact' }).gt('id', 0), 'high scores');
    sc.page = 0; loadScores();
  });
  // ======================= INJURED DRAGONS =======================
  const idPlace = (v) => [v.city, v.region && v.region !== v.city ? v.region : null, v.country].filter(Boolean).join(', ') || 'Unknown';
  const topN = (arr, n = 8) => [...arr.reduce((m, k) => m.set(k, (m.get(k) || 0) + 1), new Map())].sort((a, b) => b[1] - a[1]).slice(0, n);
  function barsTable(rows, label) {
    if (!rows.length) return '<tbody><tr><td class="empty">No data yet</td></tr></tbody>';
    const max = rows[0][1];
    return `<thead><tr><th>${label}</th><th>Count</th><th style="width:40%"></th></tr></thead><tbody>${rows.map(([k, v]) =>
      `<tr><td>${esc(k)}</td><td>${fmt(v)}</td><td><div class="bar" style="width:${(v / max * 100).toFixed(1)}%"></div></td></tr>`).join('')}</tbody>`;
  }
  async function idCount(apply) {
    let q = db.from(T_ID_VISITS).select('id', { count: 'exact', head: true });
    if (apply) q = apply(q);
    const { count: n, error } = await q;
    return error ? null : n || 0;
  }

  // ---------- releases (GitHub's counters) ----------
  let idRelCache = null;
  const ID_COLS = [['win', 'Windows', 'c-win'], ['arm', 'Mac · Apple silicon', 'c-mac'], ['x64', 'Mac · Intel', 'c-mac'], ['and', 'Android', 'c-and'], ['macupd', 'Mac updates', 'c-mac'], ['check', 'Update checks', '']];
  const idKey = (n) => (/\.exe$/i.test(n) ? 'win' : /-mac-arm64\.dmg$/i.test(n) ? 'arm' : /-mac-x64\.dmg$/i.test(n) ? 'x64' : /\.apk$/i.test(n) ? 'and'
    : /-mac-(arm64|x64)\.zip$/i.test(n) ? 'macupd' : /^latest(-mac)?\.yml$/i.test(n) ? 'check' : null);
  async function idReleases() {
    if (idRelCache) return idRelCache;
    let rels = [];
    for (let page = 1; page <= 3; page++) {
      const r = await fetch(`https://api.github.com/repos/${ID_REPO}/releases?per_page=100&page=${page}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status === 403 ? 'GitHub rate limit reached, try again in a few minutes' : 'GitHub error ' + r.status);
      const b = await r.json();
      rels = rels.concat(b);
      if (b.length < 100) break;
    }
    rels = rels.filter((r) => !r.draft).sort((x, y) => verNum(y.tag_name) - verNum(x.tag_name));
    const total = Object.fromEntries(ID_COLS.map(([k]) => [k, 0]));
    const rows = rels.map((rel) => {
      const t = Object.fromEntries(ID_COLS.map(([k]) => [k, 0]));
      for (const a of rel.assets || []) { const k = idKey(a.name); if (k) t[k] += Math.max(0, (a.download_count || 0) - 1); }   // the release robot's own copy
      for (const k in t) total[k] += t[k];
      return { tag: rel.tag_name, date: rel.published_at || rel.created_at, t, pre: rel.prerelease };
    });
    idRelCache = { rows, total };
    return idRelCache;
  }
  const idInstalls = (t) => t.win + t.arm + t.x64 + t.and;

  async function loadIdDownloads() {
    loadIdDlLog();
    $('idDlTiles').innerHTML = ''; $('idDlTable').innerHTML = '<tbody><tr><td class="empty">Loading from GitHub…</td></tr></tbody>';
    let st;
    try { st = await idReleases(); } catch (e) { $('idDlTable').innerHTML = `<tbody><tr><td class="empty">${esc(e.message)}</td></tr></tbody>`; return; }
    const T = st.total;
    $('idDlTiles').innerHTML =
      tile('', 'All downloads', fmt(idInstalls(T)), `${fmt(st.rows.length)} releases`) +
      tile('win', 'Windows', fmt(T.win), 'installs and self-updates') +
      tile('mac', 'macOS', fmt(T.arm + T.x64), `Apple silicon ${fmt(T.arm)} · Intel ${fmt(T.x64)}<br>${fmt(T.macupd)} self-updates`) +
      tile('and', 'Android', fmt(T.and), '.apk downloads') +
      tile('', 'Update checks', fmt(T.check), 'installed copies asking for news');
    const cells = (t) => ID_COLS.map(([k]) => `<td class="gl">${fmt(t[k])}</td>`).join('');
    $('idDlTable').innerHTML =
      `<thead><tr><th>Release</th><th>Date</th>${ID_COLS.map(([, l, c]) => `<th class="gl ${c}">${l}</th>`).join('')}<th>Downloads</th></tr></thead>
       <tbody>${st.rows.map((r) => `<tr><td><b>${esc(r.tag)}</b>${r.pre ? ' <span class="mute">pre-release</span>' : ''}</td><td>${esc(day(r.date))}</td>${cells(r.t)}<td><b>${fmt(idInstalls(r.t))}</b></td></tr>`).join('')}</tbody>
       <tfoot><tr><td>All releases</td><td></td>${cells(T)}<td>${fmt(idInstalls(T))}</td></tr></tfoot>`;
  }

  // ---------- website download log ----------
  const idl = { page: 0, size: 50 };
  let idlSelected = () => [];
  async function loadIdDlLog() {
    const table = $('idDlLog');
    table.innerHTML = '<tbody><tr><td class="empty">Loading…</td></tr></tbody>';
    const from = idl.page * idl.size;
    const [{ data, count: total, error }, all] = await Promise.all([
      db.from(T_TRAFFIC).select('id, player_name, location, created_at', { count: 'exact' }).eq('mode', 'download').like('player_name', 'ID-*')
        .order('created_at', { ascending: false }).range(from, from + idl.size - 1),
      fetchAll(T_TRAFFIC, 'player_name, location', (q) => q.eq('mode', 'download').like('player_name', 'ID-*')).catch(() => [])
    ]);
    if (error) { table.innerHTML = `<tbody><tr><td class="empty">${esc(error.message)}</td></tr></tbody>`; return; }
    const ips = new Set(all.map((l) => ipOf(l.location)).filter(Boolean));
    $('idDlLogSummary').innerHTML = `<b>${fmt(all.length)}</b> website downloads from <b>${fmt(ips.size)}</b> IP addresses &bull; ` +
      Object.entries(ID_DL).map(([k, l]) => `${l} <b>${fmt(all.filter((x) => x.player_name === k).length)}</b>`).join(' &bull; ');
    table.innerHTML = `<thead><tr><th><input type="checkbox" class="all" aria-label="Select page"></th><th>When</th><th>File</th><th>Place</th><th>IP</th><th></th></tr></thead><tbody>` +
      (data.length ? data.map((l) => `<tr>
        <td><input type="checkbox" class="sel" data-ids="${esc(l.id)}" aria-label="Select row"></td>
        <td>${esc(when(l.created_at))}</td><td><b>${esc(ID_DL[l.player_name] || l.player_name)}</b></td><td class="wrap">${esc(placeOf(l.location))}</td><td>${ipCell(ipOf(l.location))}</td>
        <td><button class="btn ghost mini danger del" data-ids="${esc(l.id)}" type="button">Delete</button></td></tr>`).join('')
        : '<tr><td colspan="6" class="empty">No Injured Dragons website downloads logged yet. They appear here from now on.</td></tr>') + '</tbody>';
    pager($('idDlLogPager'), idl.page, idl.size, total, (p, s2) => { idl.page = p; idl.size = s2; loadIdDlLog(); });
    idlSelected = wireSelection(table, $('idDlLogSel'), $('idDlLogDelSel'));
    table.querySelectorAll('button.del').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Permanently delete this download row?')) return;
      if (await deleteIds(T_TRAFFIC, [+b.dataset.ids || b.dataset.ids])) { toast('Deleted'); loadIdDlLog(); }
    }));
  }
  $('idDlLogDelSel').addEventListener('click', async () => {
    const ids = idlSelected();
    if (!ids.length || !confirm(`Permanently delete ${fmt(ids.length)} selected download row(s)?`)) return;
    if (await deleteIds(T_TRAFFIC, ids)) { toast(`Deleted ${fmt(ids.length)} row(s)`); loadIdDlLog(); }
  });

  // ---------- overview ----------
  async function loadIdOverview() {
    $('idTiles').innerHTML = '<div class="empty">Loading…</div>';
    const [all, d1, d7, d30, recent, st] = await Promise.all([
      idCount(), idCount((q) => q.gte('created_at', sinceIso(1))), idCount((q) => q.gte('created_at', sinceIso(7))), idCount((q) => q.gte('created_at', sinceIso(30))),
      fetchAll(T_ID_VISITS, 'ip_address, session_token, city, region, country, device_type, os_name, browser_name, created_at', (q) => q.gte('created_at', sinceIso(30))).catch(() => []),
      idReleases().catch(() => null)
    ]);
    if (all === null) { $('idTiles').innerHTML = '<div class="empty">Could not read the Injured Dragons visits. Log out and in again.</div>'; return; }
    const people = new Set(recent.map((v) => v.ip_address || v.session_token));
    const latest = st && st.rows[0];
    $('idTiles').innerHTML =
      tile('', 'Downloads', st ? fmt(idInstalls(st.total)) : '—', st ? `Windows ${fmt(st.total.win)} · Mac ${fmt(st.total.arm + st.total.x64)} · Android ${fmt(st.total.and)}` : 'GitHub unavailable') +
      tile('', 'Players · 30 days', fmt(people.size), 'unique people (by IP)') +
      tile('', 'Game opened', fmt(all), `${fmt(d1)} today · ${fmt(d7)} this week · ${fmt(d30)} in 30 days`) +
      tile('', 'Latest version', latest ? esc(latest.tag) : '—', latest ? 'released ' + esc(day(latest.date)) : '');
    $('idPlaces').innerHTML = barsTable(topN(recent.map(idPlace)), 'Place');
    $('idDevices').innerHTML = barsTable(topN(recent.map((v) => v.device_type || 'Unknown')), 'Device');
    $('idOs').innerHTML = barsTable(topN(recent.map((v) => v.os_name || 'Unknown')), 'System');
    $('idBrowsers').innerHTML = barsTable(topN(recent.map((v) => v.browser_name || 'Unknown')), 'Browser');
    const bytes = all * 420;   // rough size of one visit row (it keeps the full user agent), indexes included
    $('idDb').innerHTML = `${fmt(all)} Injured Dragons visit rows: about <b>${(bytes / 1048576).toFixed(2)} MB</b> of the free plan's 500 MB (shared with Sudeshans Roar). To keep it small, delete old visits now and then:`;
  }
  $('idPruneBtn').addEventListener('click', async () => {
    const days = +$('idPruneDays').value;
    if (!confirm(`Permanently delete every Injured Dragons visit older than ${days} days?`)) return;
    const { error, count: n } = await db.from(T_ID_VISITS).delete({ count: 'exact' }).lt('created_at', sinceIso(days));
    toast(error ? 'Delete failed: ' + error.message : `Deleted ${fmt(n)} old visits`);
    loadIdOverview();
  });

  // ---------- players & visits ----------
  const iv = { view: 'visits', page: 0, size: 50 };
  const ivFilter = (q) => {
    const days = +$('ivPeriod').value, dev = $('ivDevice').value, s = cleanSearch($('ivSearch').value);
    if (days) q = q.gte('created_at', sinceIso(days));
    if (dev) q = q.eq('device_type', dev);
    if (s) q = q.or(['city', 'region', 'country', 'ip_address', 'os_name', 'browser_name'].map((c) => `${c}.ilike.*${s}*`).join(','));
    return q;
  };
  let ivSearchT = 0, ivDevicesLoaded = false;
  $('ivSearch').addEventListener('input', () => { clearTimeout(ivSearchT); ivSearchT = setTimeout(() => { iv.page = 0; loadIdVisits(); }, 350); });
  ['ivPeriod', 'ivDevice'].forEach((id) => $(id).addEventListener('change', () => { iv.page = 0; loadIdVisits(); }));
  document.querySelectorAll('#ivView button').forEach((b) => b.addEventListener('click', () => {
    iv.view = b.dataset.v; iv.page = 0;
    document.querySelectorAll('#ivView button').forEach((x) => x.classList.toggle('on', x === b));
    loadIdVisits();
  }));
  let ivSelected = () => [];
  async function loadIdVisits() {
    const table = $('ivTable');
    table.innerHTML = '<tbody><tr><td class="empty">Loading…</td></tr></tbody>';
    $('ivPager').innerHTML = '';
    if (!ivDevicesLoaded) {
      ivDevicesLoaded = true;
      fetchAll(T_ID_VISITS, 'device_type', (q) => q.gte('created_at', sinceIso(90)), 3000).then((rows) => {
        const sel = $('ivDevice');
        [...new Set(rows.map((r) => r.device_type).filter(Boolean))].sort().forEach((d) => { const o = document.createElement('option'); o.textContent = d; sel.appendChild(o); });
      }).catch(() => {});
    }
    if (iv.view === 'visits') {
      const from = iv.page * iv.size;
      const { data, count: total, error } = await ivFilter(db.from(T_ID_VISITS)
        .select('id, ip_address, city, region, country, device_type, os_name, browser_name, screen_res, created_at', { count: 'exact' })
        .order('created_at', { ascending: false }).range(from, from + iv.size - 1));
      if (error) { table.innerHTML = `<tbody><tr><td class="empty">${esc(error.message)}</td></tr></tbody>`; return; }
      $('ivSummary').innerHTML = `<b>${fmt(total)}</b> visits match this filter.`;
      table.innerHTML = `<thead><tr><th><input type="checkbox" class="all" aria-label="Select page"></th><th>When</th><th>Place</th><th>IP</th><th>Device</th><th>System</th><th>Browser</th><th>Screen</th><th></th></tr></thead><tbody>` +
        (data.length ? data.map((v) => `<tr>
          <td><input type="checkbox" class="sel" data-ids="${esc(v.id)}" aria-label="Select row"></td>
          <td>${esc(when(v.created_at))}</td><td class="wrap">${esc(idPlace(v))}</td><td>${ipCell(v.ip_address)}</td>
          <td>${esc(v.device_type || '')}</td><td>${esc(v.os_name || '')}</td><td>${esc(v.browser_name || '')}</td><td>${esc(v.screen_res || '')}</td>
          <td><button class="btn ghost mini danger del" data-ids="${esc(v.id)}" type="button">Delete</button></td></tr>`).join('')
          : '<tr><td colspan="9" class="empty">No visits match this filter.</td></tr>') + '</tbody>';
      pager($('ivPager'), iv.page, iv.size, total, (p, s) => { iv.page = p; iv.size = s; loadIdVisits(); });
    } else {
      let rows;
      try { rows = await fetchAll(T_ID_VISITS, 'id, ip_address, session_token, city, region, country, device_type, os_name, browser_name, created_at', ivFilter); }
      catch (e) { table.innerHTML = `<tbody><tr><td class="empty">${esc(e.message)}</td></tr></tbody>`; return; }
      const by = new Map();
      for (const v of rows) {
        const k = v.ip_address || v.session_token;
        const e = by.get(k) || { ip: v.ip_address || '', place: idPlace(v), dev: new Set(), ids: [], first: v.created_at, last: v.created_at };
        e.ids.push(v.id); e.first = v.created_at;
        e.dev.add([v.device_type, v.os_name, v.browser_name].filter(Boolean).join(' · '));
        by.set(k, e);
      }
      const people = [...by.values()].sort((a, b) => (a.last < b.last ? 1 : -1));
      $('ivSummary').innerHTML = `<b>${fmt(people.length)}</b> people · <b>${fmt(rows.length)}</b> visits in this filter${rows.length >= 10000 ? ' (newest 10,000 only)' : ''}.`;
      const page = people.slice(iv.page * iv.size, iv.page * iv.size + iv.size);
      table.innerHTML = `<thead><tr><th><input type="checkbox" class="all" aria-label="Select page"></th><th>Place</th><th>IP</th><th>Devices</th><th>Visits</th><th>First seen</th><th>Last seen</th><th></th></tr></thead><tbody>` +
        (page.length ? page.map((e) => `<tr>
          <td><input type="checkbox" class="sel" data-ids="${esc(e.ids.join(','))}" aria-label="Select person"></td>
          <td class="wrap"><b>${esc(e.place)}</b></td><td>${ipCell(e.ip)}</td><td class="wrap">${esc([...e.dev].join(', '))}</td>
          <td><b>${fmt(e.ids.length)}</b></td><td>${esc(when(e.first))}</td><td>${esc(when(e.last))}</td>
          <td><button class="btn ghost mini danger del" data-ids="${esc(e.ids.join(','))}" type="button">Delete all ${fmt(e.ids.length)}</button></td></tr>`).join('')
          : '<tr><td colspan="8" class="empty">No people match this filter.</td></tr>') + '</tbody>';
      pager($('ivPager'), iv.page, iv.size, people.length, (p, s) => { iv.page = p; iv.size = s; loadIdVisits(); });
    }
    ivSelected = wireSelection(table, $('ivSel'), $('ivDelSel'));
    table.querySelectorAll('button.del').forEach((b) => b.addEventListener('click', async () => {
      const ids = b.dataset.ids.split(',');
      if (!confirm(`Permanently delete ${ids.length > 1 ? ids.length + ' visits' : 'this visit'}?`)) return;
      if (await deleteIds(T_ID_VISITS, ids)) { toast(`Deleted ${fmt(ids.length)} visit(s)`); loadIdVisits(); }
    }));
  }
  // visit ids are uuids: keep them as strings
  const ivIds = () => ivSelected().map(String);
  $('ivDelSel').addEventListener('click', async () => {
    const ids = ivIds();
    if (!ids.length || !confirm(`Permanently delete ${fmt(ids.length)} selected visit(s)?`)) return;
    if (await deleteIds(T_ID_VISITS, ids)) { toast(`Deleted ${fmt(ids.length)} visit(s)`); loadIdVisits(); }
  });
  $('ivDelMatch').addEventListener('click', async () => {
    const n = await idCount(ivFilter);
    if (!n) { toast('Nothing matches this filter'); return; }
    if (!confirm(`Permanently delete all ${fmt(n)} Injured Dragons visits that match this filter?`)) return;
    await bulkDelete(ivFilter(db.from(T_ID_VISITS).delete({ count: 'exact' }).not('id', 'is', null)), 'visits');
    iv.page = 0; loadIdVisits();
  });

  // ======================= ALL GAMES (landing page) =======================
  function relList(rows) {
    return rows.slice(0, 5).map((r) => `<li><b>${esc(r.tag)}</b><span>${esc(day(r.date))}</span></li>`).join('') || '<li class="mute">GitHub unavailable</li>';
  }
  async function loadHub() {
    loadHubWeb();
    $('hubSr').innerHTML = $('hubId').innerHTML = '<div class="empty">Loading…</div>';
    const [srSt, sr1, sr7, srRecent, srArc, idSt, id1, id7, idRecent] = await Promise.all([
      downloadStats().catch(() => null),
      count(T_TRAFFIC, (q) => q.eq('mode', 'visit').gte('created_at', sinceIso(1))), count(T_TRAFFIC, (q) => q.eq('mode', 'visit').gte('created_at', sinceIso(7))),
      fetchAll(T_TRAFFIC, 'player_name, location, mode', (q) => q.gte('created_at', sinceIso(30)).neq('mode', 'download')).catch(() => []),
      count(T_TRAFFIC, (q) => q.eq('mode', 'arcade').gte('created_at', sinceIso(30))),
      idReleases().catch(() => null),
      idCount((q) => q.gte('created_at', sinceIso(1))), idCount((q) => q.gte('created_at', sinceIso(7))),
      fetchAll(T_ID_VISITS, 'ip_address, session_token', (q) => q.gte('created_at', sinceIso(30))).catch(() => [])
    ]);
    // Sudeshans Roar
    const srPeople = new Set(srRecent.map((l) => ipOf(l.location) || `${(l.player_name || '').toLowerCase()}|${placeOf(l.location)}`));
    let srDl = '—', srDlSub = 'GitHub unavailable';
    if (srSt) { const p = platformTotals(srSt.total); srDl = fmt(sumP(p.win) + sumP(p.mac) + sumP(p.and)); srDlSub = `${fmt(p.win.n + p.mac.n + p.and.n)} new · ${fmt(p.win.u + p.mac.u + p.and.u)} updates`; }
    $('hubSr').innerHTML = tile('', 'Downloads', srDl, srDlSub) + tile('', 'Game opened', fmt(sr7), `${fmt(sr1)} today · last 7 days`) +
      tile('', 'Players · 30 days', fmt(srPeople.size), 'unique people') + tile('', 'Arcade runs', fmt(srArc), 'last 30 days');
    $('hubSrRels').innerHTML = srSt ? relList(srSt.rows) : relList([]);
    $('hubSrRel').textContent = srSt && srSt.rows[0] ? `Latest ${srSt.rows[0].tag} · ${day(srSt.rows[0].date)}` : '';
    // Injured Dragons
    const idPeople = new Set(idRecent.map((v) => v.ip_address || v.session_token));
    $('hubId').innerHTML = tile('', 'Downloads', idSt ? fmt(idInstalls(idSt.total)) : '—', idSt ? `${fmt(idSt.total.check)} update checks` : 'GitHub unavailable') +
      tile('', 'Game opened', id7 === null ? '—' : fmt(id7), `${fmt(id1)} today · last 7 days`) +
      tile('', 'Players · 30 days', fmt(idPeople.size), 'unique people') + tile('', 'Releases', idSt ? fmt(idSt.rows.length) : '—', 'builds on GitHub');
    $('hubIdRels').innerHTML = idSt ? relList(idSt.rows) : relList([]);
    $('hubIdRel').textContent = idSt && idSt.rows[0] ? `Latest ${idSt.rows[0].tag} · ${day(idSt.rows[0].date)}` : '';
  }
  // ======================= WEBSITE (visits logged by /track.js and /hit into ve_site_visits) =======================
  const T_WEB = 've_site_visits';
  const WEB_GEO = 'ip, city, region, postal_code, country, country_code, latitude, longitude, timezone, isp';
  const webPlace = (v) => [v.city, v.region && v.region !== v.city ? v.region : null, v.country].filter(Boolean).join(', ') || 'Unknown';
  const webArea = (v) => [v.city, v.region && v.region !== v.city ? v.region : null, v.postal_code, v.country].filter(Boolean).join(', ') || 'Unknown';
  const mapLink = (v) => (v.latitude != null && v.longitude != null
    ? `<a href="https://www.openstreetmap.org/?mlat=${+v.latitude}&mlon=${+v.longitude}#map=12/${+v.latitude}/${+v.longitude}" target="_blank" rel="noopener">${(+v.latitude).toFixed(3)}, ${(+v.longitude).toFixed(3)}</a>` : '');
  const PAGE_NAMES = { '/': 'Home', '/index.html': 'Home', '/sudeshans-roar/': 'Sudeshans Roar', '/injured-dragons/': 'Injured Dragons' };
  const pageName = (p) => PAGE_NAMES[p] || p || '';
  const dur = (sec) => (sec == null ? '' : sec < 60 ? `${sec}s` : sec < 3600 ? `${Math.floor(sec / 60)}m ${sec % 60}s` : `${Math.floor(sec / 3600)}h ${Math.floor((sec % 3600) / 60)}m`);
  const refHost = (r) => { if (!r) return '(typed in / bookmark)'; try { const h = new URL(r).hostname.replace(/^www\./, ''); return h === location.hostname ? null : h; } catch { return r.slice(0, 60); } };
  const noTable = (err) => err && /does not exist|Could not find the table|PGRST205|42P01/i.test((err.message || '') + ' ' + (err.code || ''));
  const SETUP_MSG = `<h3>One step left: create the visits table</h3>
    <p>The website is ready to log visits, but the database table doesn't exist yet. In Supabase open <b>SQL Editor &rarr; New query</b>, paste everything from
    <a href="https://github.com/vickeyshrestha/BloodyRoarSudeshanWebsite/blob/main/supabase/ve_site_visits.sql" target="_blank" rel="noopener">supabase/ve_site_visits.sql</a>
    and press <b>Run</b>. Visits start appearing here right after.</p>`;
  const webPeriod = (q, days) => (days ? q.gte('created_at', sinceIso(days)) : q);
  async function webRows(cols, apply, cap = 20000) {
    try { return { rows: await fetchAll(T_WEB, cols, apply, cap) }; } catch (e) { return { error: e }; }
  }
  function setupOr(el, err) {
    if (noTable(err)) { el.innerHTML = SETUP_MSG; el.classList.remove('hidden'); return true; }
    return false;
  }

  // ---------- overview ----------
  async function loadWebOverview() {
    const days = +$('wbPeriod').value;
    $('wbSetup').classList.add('hidden');
    $('wbTiles').innerHTML = '<div class="empty">Loading…</div>';
    const { rows, error } = await webRows('event, visitor_id, session_id, view_id, step, path, referrer, label, seconds, city, region, country, device, os, browser, isp, created_at', (q) => webPeriod(q, days));
    if (error) {
      $('wbTiles').innerHTML = '';
      if (!setupOr($('wbSetup'), error)) $('wbTiles').innerHTML = `<div class="empty">${esc(error.message)}</div>`;
      return;
    }
    const views = rows.filter((r) => r.event === 'view');
    const visitors = new Set(views.map((r) => r.visitor_id).filter(Boolean));
    const sessions = new Map();
    for (const v of views) if (v.session_id) sessions.set(v.session_id, (sessions.get(v.session_id) || 0) + 1);
    const perView = new Map();
    for (const r of rows) if (r.event === 'leave' && r.view_id) perView.set(r.view_id, (perView.get(r.view_id) || 0) + (r.seconds || 0));
    const times = [...perView.values()];
    const avg = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : null;
    const bounce = sessions.size ? Math.round([...sessions.values()].filter((n) => n === 1).length / sessions.size * 100) : 0;
    const live = new Set(rows.filter((r) => new Date(r.created_at) > Date.now() - 5 * 60000).map((r) => r.visitor_id)).size;
    const label = days ? (days === 1 ? 'last 24 hours' : `last ${days} days`) : 'all time';
    $('wbTiles').innerHTML =
      tile('', 'Page views', fmt(views.length), label) +
      tile('', 'Visitors', fmt(visitors.size), 'different browsers') +
      tile('', 'Visits', fmt(sessions.size), `${sessions.size ? (views.length / sessions.size).toFixed(1) : 0} pages per visit`) +
      tile('', 'Time on a page', avg == null ? '—' : dur(avg), 'average') +
      tile('', 'Left after one page', `${bounce}%`, 'of visits') +
      tile('', 'Right now', fmt(live), 'visitors in the last 5 minutes');
    $('wbPages').innerHTML = barsTable(topN(views.map((r) => pageName(r.path)), 10), 'Page');
    $('wbPlaces').innerHTML = barsTable(topN(views.map(webPlace), 10), 'Place');
    $('wbRefs').innerHTML = barsTable(topN(views.filter((r) => !r.step || r.step === 1).map((r) => refHost(r.referrer)).filter(Boolean), 10), 'Came from');
    $('wbClicks').innerHTML = barsTable(topN(rows.filter((r) => r.event === 'click' && r.label).map((r) => `${r.label} · ${pageName(r.path)}`), 10), 'Button or link');
    $('wbDevices').innerHTML = barsTable(topN(views.map((r) => [r.device, r.os, r.browser].filter(Boolean).join(' · ') || 'Unknown'), 10), 'Device');
    $('wbIsps').innerHTML = barsTable(topN(views.map((r) => r.isp || 'Unknown'), 10), 'Provider');
    // visits per day (newest last), up to 60 days
    const byDay = new Map();
    for (const v of views) { const d = String(v.created_at).slice(0, 10); byDay.set(d, (byDay.get(d) || 0) + 1); }
    const n = Math.min(days || 60, 60), list = [];
    for (let i = n - 1; i >= 0; i--) { const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10); list.push([d, byDay.get(d) || 0]); }
    const max = Math.max(1, ...list.map((x) => x[1]));
    $('wbDays').innerHTML = list.map(([d, c]) => `<div class="day" title="${esc(day(d + 'T12:00:00'))}: ${fmt(c)} page views"><i style="height:${(c / max * 100).toFixed(1)}%"></i><span>${c || ''}</span></div>`).join('');
    const total = await count(T_WEB);
    $('wbDb').innerHTML = `${fmt(total)} website rows: about <b>${((total || 0) * 520 / 1048576).toFixed(2)} MB</b> of the free plan's 500 MB (shared with both games). To keep it small, delete old visits now and then:`;
  }
  $('wbPeriod').addEventListener('change', loadWebOverview);
  $('wbPruneBtn').addEventListener('click', async () => {
    const d = +$('wbPruneDays').value;
    if (!confirm(`Permanently delete every website visit row older than ${d} days?`)) return;
    const { error, count: n } = await db.from(T_WEB).delete({ count: 'exact' }).lt('created_at', sinceIso(d));
    toast(error ? 'Delete failed: ' + error.message : `Deleted ${fmt(n)} old rows`);
    loadWebOverview();
  });

  // ---------- visitors & flow ----------
  const wv = { page: 0, size: 25, people: [] };
  const geoSearch = (q, s) => (s ? q.or(['city', 'region', 'postal_code', 'country', 'ip', 'isp'].map((c) => `${c}.ilike.*${s}*`).join(',')) : q);
  let wvSearchT = 0;
  $('wvSearch').addEventListener('input', () => { clearTimeout(wvSearchT); wvSearchT = setTimeout(() => { wv.page = 0; loadWebVisitors(); }, 350); });
  $('wvPeriod').addEventListener('change', () => { wv.page = 0; loadWebVisitors(); });
  function flowHtml(p) {
    const bySess = new Map();
    for (const r of [...p.rows].reverse()) { const k = r.session_id || 'x'; if (!bySess.has(k)) bySess.set(k, []); bySess.get(k).push(r); }
    const time = new Map();
    for (const r of p.rows) if (r.event === 'leave' && r.view_id) time.set(r.view_id, (time.get(r.view_id) || 0) + (r.seconds || 0));
    return [...bySess.values()].reverse().map((ev) => {
      const first = ev.find((r) => r.event === 'view') || ev[0];
      const ref = refHost(first.referrer);
      const items = ev.filter((r) => r.event !== 'leave').map((r) => r.event === 'view'
        ? `<li class="fv"><span class="t">${esc(new Date(r.created_at).toLocaleTimeString([], { timeStyle: 'short' }))}</span>Opened <b>${esc(pageName(r.path))}</b>${r.hash ? ` <span class="mute">${esc(r.hash)}</span>` : ''}${time.has(r.view_id) ? ` <span class="pill">${esc(dur(time.get(r.view_id)))}</span>` : ''}</li>`
        : `<li class="fc"><span class="t">${esc(new Date(r.created_at).toLocaleTimeString([], { timeStyle: 'short' }))}</span>Pressed <b>${esc(r.label || 'link')}</b>${r.href ? ` <span class="mute">&rarr; ${esc(r.href.replace(/^https?:\/\//, '').slice(0, 80))}</span>` : ''}</li>`).join('');
      return `<div class="sess"><div class="sess-h"><b>${esc(when(first.created_at))}</b> · ${esc(webArea(first))}${first.ip ? ' · ' + esc(first.ip) : ''}${ref === null ? '' : ` · came from <b>${esc(ref)}</b>`}</div><ol class="flow">${items}</ol></div>`;
    }).join('');
  }
  async function loadWebVisitors() {
    const table = $('wvTable');
    table.innerHTML = '<tbody><tr><td class="empty">Loading…</td></tr></tbody>';
    $('wvPager').innerHTML = '';
    const s = cleanSearch($('wvSearch').value);
    const { rows, error } = await webRows(`id, event, visitor_id, session_id, view_id, step, path, hash, referrer, label, href, seconds, device, os, browser, created_at, ${WEB_GEO}`,
      (q) => geoSearch(webPeriod(q, +$('wvPeriod').value), s));
    if (error) { table.innerHTML = `<tbody><tr><td class="empty">${noTable(error) ? SETUP_MSG : esc(error.message)}</td></tr></tbody>`; return; }
    const by = new Map();
    for (const r of rows) {
      const k = r.visitor_id || r.ip || 'unknown';
      const e = by.get(k) || { key: k, rows: [], ips: new Set(), sessions: new Set(), views: 0, secs: 0, last: r, first: r.created_at };
      e.rows.push(r); if (r.ip) e.ips.add(r.ip); if (r.session_id) e.sessions.add(r.session_id);
      if (r.event === 'view') e.views++;
      if (r.event === 'leave') e.secs += r.seconds || 0;
      e.first = r.created_at;
      by.set(k, e);
    }
    wv.people = [...by.values()];
    $('wvSummary').innerHTML = `<b>${fmt(wv.people.length)}</b> visitors · <b>${fmt(rows.filter((r) => r.event === 'view').length)}</b> page views${rows.length >= 20000 ? ' (newest 20,000 rows only)' : ''}.`;
    const page = wv.people.slice(wv.page * wv.size, wv.page * wv.size + wv.size);
    table.innerHTML = `<thead><tr><th>Area</th><th>Map</th><th>IP</th><th>Provider</th><th>Device</th><th>Visits</th><th>Pages</th><th>Time</th><th>First seen</th><th>Last seen</th><th></th></tr></thead><tbody>` +
      (page.length ? page.map((p, i) => { const v = p.last; return `<tr>
        <td class="wrap"><b>${esc(webArea(v))}</b>${v.timezone ? `<br><span class="mute">${esc(v.timezone)}</span>` : ''}</td><td>${mapLink(v)}</td>
        <td class="wrap">${[...p.ips].map(ipCell).join('<br>')}</td><td class="wrap">${esc(v.isp || '')}</td>
        <td>${esc([v.device, v.os, v.browser].filter(Boolean).join(' · '))}</td>
        <td>${fmt(p.sessions.size)}</td><td><b>${fmt(p.views)}</b></td><td>${esc(dur(p.secs))}</td>
        <td>${esc(when(p.first))}</td><td>${esc(when(v.created_at))}</td>
        <td><button class="btn ghost mini flow-btn" data-i="${i}" type="button">Flow</button> <button class="btn ghost mini danger del" data-i="${i}" type="button">Delete all ${fmt(p.rows.length)}</button></td></tr>
        <tr class="flow-row hidden"><td colspan="11"></td></tr>`; }).join('')
        : '<tr><td colspan="11" class="empty">No visitors in this period yet.</td></tr>') + '</tbody>';
    pager($('wvPager'), wv.page, wv.size, wv.people.length, (pg, sz) => { wv.page = pg; wv.size = sz; loadWebVisitors(); });
    table.querySelectorAll('.flow-btn').forEach((b) => b.addEventListener('click', () => {
      const row = b.closest('tr').nextElementSibling, p = page[+b.dataset.i];
      if (row.classList.toggle('hidden')) { b.textContent = 'Flow'; return; }
      b.textContent = 'Hide';
      row.firstElementChild.innerHTML = flowHtml(p);
    }));
    table.querySelectorAll('button.del').forEach((b) => b.addEventListener('click', async () => {
      const p = page[+b.dataset.i];
      if (!confirm(`Permanently delete all ${fmt(p.rows.length)} rows of this visitor (in this period)?`)) return;
      if (await deleteIds(T_WEB, p.rows.map((r) => r.id))) { toast(`Deleted ${fmt(p.rows.length)} row(s)`); loadWebVisitors(); }
    }));
  }

  // ---------- visit log ----------
  const wl = { page: 0, size: 50 };
  const wlFilter = (q) => {
    const d = +$('wlPeriod').value, ev = $('wlEvent').value, s = cleanSearch($('wlSearch').value);
    q = webPeriod(q, d);
    if (ev) q = q.eq('event', ev);
    if (s) q = q.or(['path', 'city', 'region', 'postal_code', 'country', 'ip', 'isp', 'label', 'referrer'].map((c) => `${c}.ilike.*${s}*`).join(','));
    return q;
  };
  let wlSearchT = 0;
  $('wlSearch').addEventListener('input', () => { clearTimeout(wlSearchT); wlSearchT = setTimeout(() => { wl.page = 0; loadWebLog(); }, 350); });
  ['wlPeriod', 'wlEvent'].forEach((x) => $(x).addEventListener('change', () => { wl.page = 0; loadWebLog(); }));
  let wlSelected = () => [];
  const EV_LABEL = { view: 'Page view', click: 'Click', leave: 'Time on page' };
  async function loadWebLog() {
    const table = $('wlTable');
    table.innerHTML = '<tbody><tr><td class="empty">Loading…</td></tr></tbody>';
    const from = wl.page * wl.size;
    const { data, count: total, error } = await wlFilter(db.from(T_WEB)
      .select(`id, event, path, hash, referrer, label, href, seconds, device, os, browser, screen, language, created_at, ${WEB_GEO}`, { count: 'exact' })
      .order('created_at', { ascending: false }).range(from, from + wl.size - 1));
    if (error) { table.innerHTML = `<tbody><tr><td class="empty">${noTable(error) ? SETUP_MSG : esc(error.message)}</td></tr></tbody>`; $('wlPager').innerHTML = ''; return; }
    $('wlSummary').innerHTML = `<b>${fmt(total)}</b> rows match this filter.`;
    const detail = (r) => (r.event === 'view' ? (r.referrer ? 'from ' + esc(refHost(r.referrer) || 'this site') : '<span class="mute">typed in / bookmark</span>')
      : r.event === 'click' ? `<b>${esc(r.label || '')}</b>${r.href ? `<br><span class="mute">${esc(r.href.replace(/^https?:\/\//, '').slice(0, 70))}</span>` : ''}`
      : esc(dur(r.seconds)));
    table.innerHTML = `<thead><tr><th><input type="checkbox" class="all" aria-label="Select page"></th><th>When</th><th>Type</th><th>Page</th><th>Detail</th><th>Area</th><th>Map</th><th>IP</th><th>Provider</th><th>Device</th><th></th></tr></thead><tbody>` +
      (data.length ? data.map((r) => `<tr>
        <td><input type="checkbox" class="sel" data-ids="${esc(r.id)}" aria-label="Select row"></td>
        <td>${esc(when(r.created_at))}</td><td><span class="pill ${esc(r.event)}">${esc(EV_LABEL[r.event] || r.event)}</span></td>
        <td><b>${esc(pageName(r.path))}</b>${r.hash ? ` <span class="mute">${esc(r.hash)}</span>` : ''}</td><td class="wrap">${detail(r)}</td>
        <td class="wrap">${esc(webArea(r))}${r.timezone ? `<br><span class="mute">${esc(r.timezone)}</span>` : ''}</td><td>${mapLink(r)}</td>
        <td>${ipCell(r.ip)}</td><td class="wrap">${esc(r.isp || '')}</td>
        <td>${esc([r.device, r.os, r.browser].filter(Boolean).join(' · '))}${r.screen ? `<br><span class="mute">${esc(r.screen)}${r.language ? ' · ' + esc(r.language) : ''}</span>` : ''}</td>
        <td><button class="btn ghost mini danger del" data-ids="${esc(r.id)}" type="button">Delete</button></td></tr>`).join('')
        : '<tr><td colspan="11" class="empty">Nothing matches this filter yet.</td></tr>') + '</tbody>';
    pager($('wlPager'), wl.page, wl.size, total, (pg, sz) => { wl.page = pg; wl.size = sz; loadWebLog(); });
    wlSelected = wireSelection(table, $('wlSel'), $('wlDelSel'));
    table.querySelectorAll('button.del').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Permanently delete this row?')) return;
      if (await deleteIds(T_WEB, [+b.dataset.ids])) { toast('Deleted'); loadWebLog(); }
    }));
  }
  $('wlDelSel').addEventListener('click', async () => {
    const ids = wlSelected();
    if (!ids.length || !confirm(`Permanently delete ${fmt(ids.length)} selected row(s)?`)) return;
    if (await deleteIds(T_WEB, ids)) { toast(`Deleted ${fmt(ids.length)} row(s)`); loadWebLog(); }
  });
  $('wlDelMatch').addEventListener('click', async () => {
    const n = await count(T_WEB, wlFilter);
    if (!n) { toast('Nothing matches this filter'); return; }
    if (!confirm(`Permanently delete all ${fmt(n)} website rows that match this filter?`)) return;
    await bulkDelete(wlFilter(db.from(T_WEB).delete({ count: 'exact' })), 'rows');
    wl.page = 0; loadWebLog();
  });

  // landing page card
  async function loadHubWeb() {
    const el = $('hubWeb');
    el.innerHTML = '<div class="empty">Loading…</div>';
    const { rows, error } = await webRows('event, visitor_id, session_id, created_at', (q) => q.gte('created_at', sinceIso(30)).neq('event', 'click'));
    if (error) { el.innerHTML = noTable(error) ? `<div class="empty">Visit tracking is ready: run <b>supabase/ve_site_visits.sql</b> once in Supabase to start (open the Website section for the steps).</div>` : `<div class="empty">${esc(error.message)}</div>`; return; }
    const views = rows.filter((r) => r.event === 'view');
    const inDays = (d) => views.filter((r) => new Date(r.created_at) > Date.now() - d * 86400000);
    el.innerHTML = tile('', 'Page views · today', fmt(inDays(1).length), `${fmt(inDays(7).length)} this week`) +
      tile('', 'Visitors · 30 days', fmt(new Set(views.map((r) => r.visitor_id)).size), 'different browsers') +
      tile('', 'Visits · 30 days', fmt(new Set(views.map((r) => r.session_id)).size), `${fmt(views.length)} page views`) +
      tile('', 'Right now', fmt(new Set(rows.filter((r) => new Date(r.created_at) > Date.now() - 5 * 60000).map((r) => r.visitor_id)).size), 'last 5 minutes');
  }
})();
