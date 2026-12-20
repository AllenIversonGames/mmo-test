# Adventures of Questing — Valenreach (v0.1.3)

> **What this actually is:** This is just a rough **foundation/prototype** of an "MMO" — an experiment put together with AI coding tools (Gemini) to see how far it could go for a friend who was curious about it. It is **not** a finished or commercial MMORPG, not actively maintained, and shouldn't be hyped as more than a starting point. Take it, fork it, learn from it, or tear it apart however you want.

No secrets, databases, or external accounts are required to run it locally in offline mode.

## Quick Start (Local)

Requires **Node.js 22+**.

```bash
git clone <your-repo-url>
cd <repo-folder>
npm install --legacy-peer-deps
npm run dev
```

Open `http://localhost:3000`. You can create a character and play immediately offline — saves live in browser `localStorage`.

To run the local client + Node WebSocket multiplayer server together (up to 50 concurrent players):

```bash
npm run build
npm start
```

## Documentation & Guides

- **[Self-Hosting & Deployment Guide](docs/SELF_HOSTING.md)** — step-by-step setup for:
  - Running locally (single-player or with the Node server)
  - Deploying the **Cloudflare Workers** multiplayer server (`WebSocketPair` + Durable Objects) manually **or** via GitHub Actions
  - Deploying the web client to **GitHub Pages**
  - Building portable **Windows / macOS / Linux desktop launchers**
  - Troubleshooting common setup issues
- **[Architecture & Sync Overview](docs/ARCHITECTURE.md)** — how the Three.js client, `POST /api/login` test login, `WebSocketPair` Worker, Node server, and anti-desync creature combat sync work.
- **[Changelog](CHANGELOG.md)** — version notes for `v0.1.1`, `v0.1.2`, and `v0.1.3`.

## Useful Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite frontend dev server on port 3000 |
| `npm run build` | Build the production web bundle into `dist/` |
| `npm start` | Run the bundled Node + Express + `ws` server (`server.ts`) |
| `npm run lint` | Run TypeScript type-checking (`tsc --noEmit`) |
| `npm run worker:check` | Validate `cloudflare/worker.ts` and `wrangler.toml` without deploying |
| `npm run worker:dev` | Run the Cloudflare Worker locally via Wrangler |
| `npm run worker:deploy` | Deploy the Cloudflare Worker (`valenreach-realm`) to your account |

## GitHub Actions Workflows

| Workflow | Purpose |
| --- | --- |
| `.github/workflows/deploy-worker.yml` | Validates the Cloudflare Worker bundle on push and deploys live automatically if `CLOUDFLARE_API_TOKEN` is set |
| `.github/workflows/deploy-pages.yml` | Builds and deploys the static web client to GitHub Pages (reads optional `VITE_REALM_WS_URL` repo variable) |
| `.github/workflows/build-launcher.yml` | Packages unsigned Windows (`.exe`), macOS (`.zip`), and Linux (`.AppImage`) Electron launchers and publishes a GitHub Release |

## Known Limitations

Because this is a prototype/foundation rather than a real production MMO:

- **Test login only:** `POST /api/login` issues signed guest session tokens with **no real passwords or accounts**. Do not put real user credentials in it.
- **Browser-local progression:** Character saves, inventory, guilds, and marketplace listings live in `localStorage`. Multiplayer syncs player positions, appearances, party/chat, and shared creature HP/kills/respawns in memory — there is no persistent backend database.
- **Single shard:** The Durable Object routes everyone into one shard (`valenreach-main`) targeting ~30–50 concurrent test players.
- **Unsigned desktop launchers:** Windows/macOS launchers are intentionally unsigned to build in CI without paid certificates.
