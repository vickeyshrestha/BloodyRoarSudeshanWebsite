// /dlid/<kind>?v=<tag>&f=<file>: the website's Injured Dragons download buttons come through here. Like /dl/, it
// logs the download (place + IP from Cloudflare) into the traffic table as mode 'download' with player_name
// 'ID-<platform>', then sends the browser on to the GitHub release file. Only real Injured Dragons release files
// are allowed (no open redirect); anything else goes to the latest release page.
const SUPABASE_URL = 'https://fdnbohkxuhxmuvoletmg.supabase.co';
const SUPABASE_KEY = 'sb_publishable_fecxk5etyuI8bYLWRFs5WQ_6VHgw7zT';
const REPO = 'vickeyshrestha/Multiple-Dragon';
const KINDS = {
  win: { label: 'ID-Windows', file: /^Injured-Dragons-Setup-\d+\.\d+\.\d+\.exe$/ },
  'mac-arm64': { label: 'ID-Mac-ARM', file: /^Injured-Dragons-\d+\.\d+\.\d+-mac-arm64\.dmg$/ },
  'mac-x64': { label: 'ID-Mac-Intel', file: /^Injured-Dragons-\d+\.\d+\.\d+-mac-x64\.dmg$/ },
  android: { label: 'ID-Android', file: /^Injured-Dragons-\d+\.\d+\.\d+\.apk$/ }
};
const OWNER_IPS = ['35.134.126.17'];
const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|curl|wget|python|headless/i;

function countryName(code) {
  try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code; } catch { return code; }
}

export async function onRequest({ request, params, waitUntil }) {
  const k = KINDS[params.kind];
  if (!k) return new Response('Not found', { status: 404 });
  const url = new URL(request.url);
  const tag = url.searchParams.get('v') || '', file = url.searchParams.get('f') || '';
  const target = /^v\d+\.\d+\.\d+$/.test(tag) && k.file.test(file)
    ? `https://github.com/${REPO}/releases/download/${tag}/${file}`
    : `https://github.com/${REPO}/releases/latest`;
  const ip = request.headers.get('cf-connecting-ip') || '';
  const ua = request.headers.get('user-agent') || '';
  if (request.method === 'GET' && ip && !OWNER_IPS.includes(ip) && !BOTS.test(ua)) {
    const cf = request.cf || {};
    const parts = [cf.city, cf.region && cf.region !== cf.city ? cf.region : null, cf.country ? countryName(cf.country) : null].filter(Boolean);
    const location = (parts.length ? parts.join(', ') : 'Unknown') + ' · ' + ip;
    waitUntil(fetch(`${SUPABASE_URL}/rest/v1/br_traffic_logs`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ player_name: k.label, mode: 'download', location })
    }).catch(() => {}));
  }
  return new Response(null, { status: 302, headers: { Location: target, 'Cache-Control': 'no-store' } });
}
