# ChordStand Offline — GitHub Monorepo

Combined repository for deploying **ChordStand Offline v3** to **Vercel (PWA frontend)** and **Cloudflare Workers + D1 (sync API)**.

## Structure
- `frontend/` — Static offline-first PWA (`index.html`, `manifest.json`, `sw.js`, `songs.json`, `icon.svg`).
  - Guitar, Piano, Ukulele & Bass offline SVG diagrams & Web Audio synths
  - Silent Live Mode by default (visual BPM beat dot)
  - Auto-Scroll, Auto-Next, Stage Mode, Screen Wake Lock, Bluetooth pedal shortcuts
  - Mic Strum-Follow & Built-in Mic Guitar Tuner (requires HTTPS/localhost)
  - Easy Capo Calculator, Strumming Guide, 1-Min Drill, Two-Line → `[ChordPro]` Converter
  - Help & Live Setup Guide in **English, Tagalog, and Bisaya**
- `worker/` — Cloudflare Worker + D1 SQLite API (`worker.js`, `schema.sql`, `wrangler.toml`, `package.json`).

## Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit: ChordStand Offline v3 PWA + CF Worker"
git branch -M main
git remote add origin https://github.com/<USERNAME>/chordstand-offline.git
git push -u origin main
```

## Deploy Frontend to Vercel
1. Connect this repo in Vercel.
2. Set **Root Directory** to `frontend`.
3. Click **Deploy** (no build command required).

## Deploy API to Cloudflare Workers + D1
```bash
cd worker
npm install -g wrangler
wrangler login
wrangler d1 create chordstand-db
# paste database_id into worker/wrangler.toml
wrangler d1 execute chordstand-db --remote --file=./schema.sql
wrangler secret put ADMIN_KEY
wrangler deploy
```

## Safety & Copyright Note
- Never commit secrets (`ADMIN_KEY`, `.dev.vars`, `.env`) to GitHub.
- Keep public `frontend/songs.json` and `worker/schema.sql` strictly limited to original, public-domain, or generic chord progression templates.
