# Sudeshans Roar: official website

Static one-page site for **Sudeshans Roar: Breed of 2060 B.S.**, hosted on Cloudflare Pages.

- No build step, no framework, no server code: `index.html`, `styles.css`, `main.js`, `img/`.
- Downloads link to the game repo's GitHub releases (`releases/latest/download/...`), so the
  installers are served by GitHub and every button always gives the newest version.
- Videos are YouTube embeds that load only when a visitor presses play.

## Deploy

```
npx wrangler pages deploy . --project-name sudeshans-roar-site --branch main
```
