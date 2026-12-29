# Israel Jazz Calendar — jazzinisrael.com

Static site (no build step): `index.html` + `styles.css` + `app.js` + `data/events.json`.
Hosted on Cloudflare Pages, source on GitHub. Muse updates `data/events.json`
from its 8-hour Instagram scan, commits, and Cloudflare auto-deploys in ~1 minute.

## Deploy (one time, Lawrence)

1. **GitHub account** (free): github.com → Sign up. Then **New repository**:
   name `jazzinisrael`, Public, no README/license (this folder already has them).
2. **Push this folder** (Muse can do this once the repo exists and access is granted):
   ```bash
   cd ~/workspace/jazzinisrael
   git init && git add -A && git commit -m "Israel Jazz Calendar"
   git branch -M main
   git remote add origin https://github.com/<your-username>/jazzinisrael.git
   git push -u origin main
   ```
3. **Cloudflare account** (free): cloudflare.com → Sign up → **Workers & Pages →
   Create → Pages → Connect to Git** → authorize GitHub → pick `jazzinisrael`.
   Build settings: framework preset **None**, build command **empty**,
   build output directory **`/`** (root). Deploy.
   You get a `jazzinisrael.pages.dev` URL — check the site there first.
4. **Custom domain**: in the Pages project → **Custom domains → Set up a domain**
   → `jazzinisrael.com`, then again for `www.jazzinisrael.com`.
   Cloudflare shows the DNS records to add. Two routes:
   - **Easiest (recommended): move DNS to Cloudflare.** Cloudflare → Add a site →
     `jazzinisrael.com` (Free plan) → it gives two nameservers → at your registrar,
     replace the domain's nameservers with Cloudflare's. Then the custom-domain
     step adds records automatically, HTTPS included. Propagation: minutes–hours.
   - **Keep registrar DNS:** add the records Cloudflare shows, typically
     `CNAME  @    jazzinisrael.pages.dev` (or ALIAS/ANAME if registrar supports it)
     and `CNAME  www  jazzinisrael.pages.dev`. Some registrars can't CNAME the root —
     then use the nameserver route.
5. Verify https://jazzinisrael.com and https://www.jazzinisrael.com load, and the
   registrar's auto-renew is ON for the domain.

## Updating shows (Muse, every 8 hours)

1. Scan jazz/sacred roster; merge new shows into `data/events.json`
   (schema: events[] {date,time,title,musician,venue,city,category jazz|sacred,
   price,postUrl,ticketUrl,notes}; musicians[] {name,category,spotify,youtube}).
   Only verified https links; never guess a Spotify/YouTube URL.
2. `node scripts/update-events.mjs` — validates, dedupes, drops past shows,
   stamps `updated`. Do not commit if it fails.
3. `git add data/events.json && git commit -m "Update shows <date>" && git push`
4. Cloudflare Pages auto-deploys `main`. Rollback = revert the commit.

Local preview: `python3 -m http.server 8000` in this folder → http://localhost:8000

## Second version (/second-version)

An alternative design, live beside the homepage so people can compare. It reads the same `data/events.json`.
Row pictures are set in `second-version/pictures.json`: add an artist photo by putting the file in
`second-version/assets/photos/` and listing it under `photos` with the artist's name as in `events.json`.
