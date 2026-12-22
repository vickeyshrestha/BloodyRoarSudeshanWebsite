// POST /hit: the website's visit tracker (/track.js) reports page views, time on page and clicks here. This adds
// what only the server knows (IP address and Cloudflare's location data for it: city, region, postal code,
// approximate coordinates, time zone, internet provider) and stores one row in ve_site_visits. It always answers
// 204 at once; storing never delays the page. Bots, other sites and the owner's own IP are not stored.
const SUPABASE_URL = 'https://fdnbohkxuhxmuvoletmg.supabase.co';
const SUPABASE_KEY = 'sb_publishable_fecxk5etyuI8bYLWRFs5WQ_6VHgw7zT';
const OWNER_IPS = ['35.134.126.17'];   // same list as the download log
const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|curl|wget|python|headless|lighthouse|pingdom|uptime/i;
const EVENTS = new Set(['view', 'leave', 'click']);
const done = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
const str = (v, n) => (v == null || v === '' ? null : String(v).slice(0, n));
const int = (v, lo, hi) => (Number.isFinite(+v) ? Math.max(lo, Math.min(hi, Math.round(+v))) : null);
const id = (v) => (typeof v === 'string' && /^[a-z0-9-]{6,40}$/i.test(v) ? v : null);

function countryName(code) {
  try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code; } catch { return code; }
}
function device(ua) {
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return 'Tablet';
  if (/Mobi|iPhone|iPod|Android/i.test(ua)) return 'Mobile';
  return 'Desktop';
}
function os(ua) {
  if (/Windows NT 10/i.test(ua)) return 'Windows';
  if (/Windows/i.test(ua)) return 'Windows (old)';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS';
  if (/Android/i.test(ua)) return 'Android';
  if (/CrOS/i.test(ua)) return 'ChromeOS';
  if (/Mac OS X|Macintosh/i.test(ua)) return 'macOS';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Other';
}
function browser(ua) {
  if (/Edg\//i.test(ua)) return 'Edge';
  if (/OPR\/|Opera/i.test(ua)) return 'Opera';
  if (/SamsungBrowser/i.test(ua)) return 'Samsung Internet';
  if (/Firefox|FxiOS/i.test(ua)) return 'Firefox';
  if (/Chrome|CriOS/i.test(ua)) return 'Chrome';
  if (/Safari/i.test(ua)) return 'Safari';
  return 'Other';
}

export async function onRequestPost({ request, waitUntil }) {
  const ip = request.headers.get('cf-connecting-ip') || '';
  const ua = request.headers.get('user-agent') || '';
  const host = new URL(request.url).host;
  const from = request.headers.get('origin') || request.headers.get('referer') || '';
  let fromHost = '';
  try { fromHost = new URL(from).host; } catch {}
  if (!ip || OWNER_IPS.includes(ip) || BOTS.test(ua) || fromHost !== host) return done();
  let d;
  try { const t = await request.text(); if (t.length > 4000) return done(); d = JSON.parse(t); } catch { return done(); }
  if (!d || !EVENTS.has(d.e)) return done();
  const cf = request.cf || {};
  const view = d.e === 'view';
  const row = {
    event: d.e, visitor_id: id(d.vid), session_id: id(d.sid), view_id: id(d.view), step: int(d.step, 0, 10000),
    path: str(d.path, 300), hash: str(d.hash, 100), referrer: view ? str(d.ref, 500) : null,
    label: str(d.label, 120), href: str(d.href, 500), seconds: d.e === 'leave' ? int(d.sec, 0, 86400) : null,
    ip: str(ip, 64), city: str(cf.city, 100), region: str(cf.region, 100), postal_code: str(cf.postalCode, 20),
    country: cf.country ? str(countryName(cf.country), 100) : null, country_code: str(cf.country, 4), continent: str(cf.continent, 4),
    latitude: cf.latitude != null && isFinite(+cf.latitude) ? +cf.latitude : null, longitude: cf.longitude != null && isFinite(+cf.longitude) ? +cf.longitude : null,
    timezone: str(cf.timezone, 64), isp: str(cf.asOrganization, 200), asn: int(cf.asn, 0, 2147483647), colo: str(cf.colo, 8),
    device: device(ua), os: os(ua), browser: browser(ua), screen: view ? str(d.screen, 20) : null, language: view ? str(d.lang, 40) : null,
    user_agent: view ? str(ua, 400) : null
  };
  waitUntil(fetch(`${SUPABASE_URL}/rest/v1/ve_site_visits`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(row)
  }).catch(() => {}));
  return done();
}
