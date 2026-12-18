// /dl/<file>: the website's download buttons come through here. It logs who downloaded (IP, city, region,
// country, from Cloudflare's own request data) into the game's traffic table as mode 'download', then
// sends the browser on to the newest GitHub release file. Logging never delays or blocks the download.
const SUPABASE_URL = 'https://fdnbohkxuhxmuvoletmg.supabase.co';
const SUPABASE_KEY = 'sb_publishable_fecxk5etyuI8bYLWRFs5WQ_6VHgw7zT';
const REPO = 'vickeyshrestha/BloodyRoarSudeshans';
const FILES = {
  'SudeshansRoar-Windows-Setup.exe': 'Windows installer',
  'SudeshansRoar-Windows-Portable.exe': 'Windows portable',
  'SudeshansRoar-macOS.dmg': 'macOS',
  'SudeshansRoar-Android.apk': 'Android',
  // names from before the rename (1.0.21 and older), still attached to every release for old links
  'BloodyRoarSudeshans-Windows-Setup.exe': 'Windows installer',
  'BloodyRoarSudeshans-Windows-Portable.exe': 'Windows portable',
  'BloodyRoarSudeshans-macOS.dmg': 'macOS',
  'BloodyRoarSudeshans-Android.apk': 'Android'
};
const OWNER_IPS = ['35.134.126.17'];   // the owner's own downloads are never logged (same list as the game)
const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|curl|wget|python|headless/i;

function countryName(code) {
  try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code; } catch { return code; }
}

export async function onRequest({ request, params, waitUntil }) {
  const file = params.file;
  if (!FILES[file]) return new Response('Not found', { status: 404 });
  const target = `https://github.com/${REPO}/releases/latest/download/${file}`;
  const ip = request.headers.get('cf-connecting-ip') || '';
  const ua = request.headers.get('user-agent') || '';
  if (request.method === 'GET' && ip && !OWNER_IPS.includes(ip) && !BOTS.test(ua)) {
    const cf = request.cf || {};
    const parts = [cf.city, cf.region && cf.region !== cf.city ? cf.region : null, cf.country ? countryName(cf.country) : null].filter(Boolean);
    const location = (parts.length ? parts.join(', ') : 'Unknown') + ' · ' + ip;
    waitUntil(fetch(`${SUPABASE_URL}/rest/v1/br_traffic_logs`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ player_name: FILES[file], mode: 'download', location })
    }).catch(() => {}));
  }
  return new Response(null, { status: 302, headers: { Location: target, 'Cache-Control': 'no-store' } });
}
