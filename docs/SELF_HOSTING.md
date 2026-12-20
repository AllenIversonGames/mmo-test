# Self-Hosting & Deployment Guide

This guide walks through downloading, installing, and deploying **Adventures of Questing — Valenreach** yourself, whether you just want to run it locally or host a 30–50 player test server using Cloudflare Workers and GitHub Pages.

> Keep in mind: this repo is an AI-generated MMO foundation/experiment (not a finished game). Everything below works out of the box, and none of it requires paid services — Cloudflare's free tier supports the SQLite-backed Durable Object configured in `wrangler.toml`, and GitHub Pages is free for public repos.

---

## Prerequisites

- **Node.js 22 or newer** (`node -v`)
- **Git**
- *(Optional)* A free **Cloudflare** account if you want live public multiplayer over `wss://`
- *(Optional)* A **GitHub** repository if you want automated Pages, Worker, and desktop launcher builds

---

## 1. Download & Install

```bash
git clone <your-repo-url>
cd <repo-folder>
npm install --legacy-peer-deps
```

*(Note: this repo does not ship a `package-lock.json` by default, so use `npm install --legacy-peer-deps` rather than `npm ci`.)*

Verify everything type-checks and builds cleanly:

```bash
npm run lint
npm run build
```

---

## 2. Run Locally

### Option A: Frontend only (offline single-player)

```bash
npm run dev
```

Visit `http://localhost:3000`. Click **New Character** or **Continue** to play locally. No backend is required.

### Option B: Frontend + Local Node Multiplayer Server (`server.ts`)

```bash
npm run build
npm start
```

This runs Express + `ws` on port `3000` (or `PORT` if set):

- Game client: `http://localhost:3000`
- Health check: `http://localhost:3000/api/health`
- Test login API: `POST http://localhost:3000/api/login`
- WebSocket endpoint: `ws://localhost:3000/ws`

To test multiplayer locally, open two browser tabs (or two devices on your LAN pointing at `ws://<your-lan-ip>:3000/ws`), sign in with two different **Test Login** names, and create/select characters.

---

## 3. Deploy the Cloudflare Workers Multiplayer Server

The Worker in `cloudflare/worker.ts` uses Cloudflare's native **`WebSocketPair` API** and a single Durable Object shard (`RealmShard`) — it does **not** use `ws` or `Socket.IO`.

### Option A: Deploy manually from your computer

1. Test the bundle first (no login required):
   ```bash
   npm run worker:check
   ```
2. Log in to Cloudflare once:
   ```bash
   npx wrangler login
   ```
3. Deploy:
   ```bash
   npm run worker:deploy
   ```
4. Wrangler will print a URL like:
   ```
   https://valenreach-realm.<your-subdomain>.workers.dev
   ```
5. *(Optional)* Set a custom signing secret for the test login tokens:
   ```bash
   npx wrangler secret put AUTH_SECRET
   ```
6. Your WebSocket URL for the game is:
   ```
   wss://valenreach-realm.<your-subdomain>.workers.dev/ws
   ```
   Test the health endpoint in your browser at `https://valenreach-realm.<your-subdomain>.workers.dev/api/health`.

### Option B: Deploy automatically via GitHub Actions

The workflow `.github/workflows/deploy-worker.yml` runs on every push that changes `cloudflare/**`, `wrangler.toml`, or the workflow file itself (or manually via **Actions → Run workflow**).

- **Without secrets:** It still validates the Worker bundle (`esbuild --platform=neutral`) and runs `wrangler deploy --dry-run`, then cleanly skips the live upload so forks don't fail CI.
- **With secrets:** It automatically deploys `valenreach-realm` live.

To enable automatic deploys on your repo:

1. In Cloudflare Dashboard → **My Profile → API Tokens → Create Token**.
2. Use the **Edit Cloudflare Workers** template.
3. In your GitHub repo, open **Settings → Secrets and variables → Actions → Secrets**.
4. Add:
   - `CLOUDFLARE_API_TOKEN` — the token you just created
   - *(Optional)* `CLOUDFLARE_ACCOUNT_ID` — only needed if your token has access to multiple Cloudflare accounts
5. Trigger **Actions → Deploy Cloudflare Worker Multiplayer Server → Run workflow** (or push a change to `cloudflare/` or `wrangler.toml`).

### Connecting clients to your Worker

Players can paste `wss://<your-worker>.workers.dev/ws` directly into the **Test Login** or **Party & Chat → Server URL** box.

To make **GitHub Pages** and **desktop launchers** pre-fill that URL automatically:

1. In your GitHub repo, open **Settings → Secrets and variables → Actions → Variables** (note: *Variables*, not Secrets — WebSocket URLs are public).
2. Add a variable named `VITE_REALM_WS_URL` with value `wss://<your-worker>.workers.dev/ws`.
3. Re-run **Deploy Adventures of Questing to GitHub Pages** (and/or the launcher workflow).

---

## 4. Deploy the Web Client to GitHub Pages

1. In your GitHub repo, open **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Push to `main` (or run **Actions → Deploy Adventures of Questing to GitHub Pages** manually).
4. Once finished, your site will be live at `https://<username>.github.io/<repo-name>/`.

The workflow automatically detects your repository base path (`VITE_BASE_PATH`), strips unused temporary assets, and adds `.nojekyll`.

---

## 5. Build Portable Desktop Launchers

`.github/workflows/build-launcher.yml` packages unsigned Electron launchers for:

- **Windows:** portable `.exe`
- **macOS:** `.zip` (unsigned — right-click → Open on first launch if Gatekeeper warns)
- **Linux:** `.AppImage` (`chmod +x` before running)

It runs automatically on pushes to `main`/`master` or tags matching `v*`, and attaches all three binaries to a GitHub Release with notes pulled from `CHANGELOG.md`.

---

## 6. Troubleshooting

| Problem | Fix |
| --- | --- |
| `npm ci` fails with missing `package-lock.json` | Run `npm install --legacy-peer-deps` instead (all included workflows already handle this). |
| `wrangler deploy` says not authenticated | Run `npx wrangler login` locally, or set `CLOUDFLARE_API_TOKEN` in GitHub Actions secrets. |
| Cloudflare free tier rejects Durable Objects | Keep `new_sqlite_classes = ["RealmShard"]` in `wrangler.toml` (already configured — SQLite Durable Objects work on the free plan). |
| WebSocket fails on `https://` GitHub Pages | Always use **`wss://`** (not `ws://`) when connecting from an HTTPS page. |
| Browser console shows CORS error on `/api/login` | Make sure your server URL uses your deployed Worker (`https://.../api/login` is derived automatically from `wss://.../ws`). Both `cloudflare/worker.ts` and `server.ts` return `Access-Control-Allow-Origin: *`. |
| TypeScript complains about `WebSocketPair` or `DurableObject` | Keep `"cloudflare"` in `tsconfig.json` `exclude` — the web app uses DOM types while `wrangler` / `esbuild` bundles `cloudflare/worker.ts`. |
| Two players see a creature slightly differently | Ensure both clients are connected to the **same** `wss://` shard URL. In offline mode, each client simulates creatures independently. |
