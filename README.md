# Vickey Entertainment: website

Static site for Vickey Entertainment and its games, hosted on Cloudflare Pages.

- `/`: the studio home (`index.html`, `home.css`, `home.js`; logo font Russo One, OFL, in `fonts/`).
- `/sudeshans-roar/`: Sudeshans Roar (`styles.css`, `main.js`).
- `/injured-dragons/`: Injured Dragons (uses the home styles).
- `/admin/`: download and traffic stats. `functions/dl/`: logs a download, then sends it to the GitHub release.
- `supabase/`: database setup, run by hand in the Supabase SQL editor. `ve_excluded_ips.sql` makes the admin Delete buttons work
  and holds the list of IP addresses that are never recorded.
- No build step, no framework. Downloads come from each game's GitHub releases.

## Deploy

Live at https://vickey-entertainment.pages.dev (Cloudflare Pages project `vickey-entertainment`).

```
node deploy.mjs
```

The old address, https://sudeshans-roar-official.pages.dev, is a redirect-only build: every path goes to the
same path on the new site. To redeploy it: `node deploy.mjs redirect`.

