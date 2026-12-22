// Deploy to Cloudflare Pages.
//   node deploy.mjs            the site, to vickey-entertainment.pages.dev (copies only the public files into
//                              .deploy/; wrangler also uploads ./functions, the /dl/ download logger)
//   node deploy.mjs redirect   the old address, sudeshans-roar-official.pages.dev: a redirect-only build that sends
//                              every path to the same path on the new site (old bookmarks and /dl/ links keep working)
import { cpSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const NEW = 'https://vickey-entertainment.pages.dev';
const OUT = '.deploy';
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
if (process.argv[2] === 'redirect') {
  writeFileSync(`${OUT}/_redirects`, `/* ${NEW}/:splat 301\n`);
  writeFileSync(`${OUT}/index.html`, `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Moved to Vickey Entertainment</title><meta http-equiv="refresh" content="0; url=${NEW}/"><link rel="canonical" href="${NEW}/"></head><body><p>This site moved to <a href="${NEW}/">${NEW.replace('https://', '')}</a>.</p></body></html>\n`);
  // run from .deploy so the project's ./functions are not uploaded to the redirect site
  execSync(`npx --yes wrangler@4 pages deploy . --project-name sudeshans-roar-official --branch main --commit-dirty=true`, { stdio: 'inherit', cwd: OUT });
} else {
  const FILES = ['index.html', 'home.css', 'home.js', 'track.js', 'styles.css', 'main.js', '_headers', 'robots.txt', 'img', 'fonts', 'admin', 'sudeshans-roar', 'injured-dragons'];
  for (const f of FILES) cpSync(f, `${OUT}/${f}`, { recursive: true });
  execSync(`npx --yes wrangler@4 pages deploy ${OUT} --project-name vickey-entertainment --branch main --commit-dirty=true`, { stdio: 'inherit' });
}
