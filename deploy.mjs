// Deploy to Cloudflare Pages: copies only the public site files into .deploy/ and uploads that folder.
//   node deploy.mjs
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
const OUT = '.deploy';
const FILES = ['index.html', 'styles.css', 'main.js', '_headers', 'robots.txt', 'img', 'admin'];
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const f of FILES) cpSync(f, `${OUT}/${f}`, { recursive: true });
execSync(`npx --yes wrangler@4 pages deploy ${OUT} --project-name sudeshans-roar-official --branch main --commit-dirty=true`, { stdio: 'inherit' });
