# Changelog

All notable changes to **Adventures of Questing — Valenreach** are documented here.

## [0.1.3] - 2026-12-20

### Level 10 Mounts
- Added **5 rideable 3D mounts** unlocked starting at **Level 10** (**Oakhaven Charger** auto-unlocked free at Lv 10, plus **Briarwood Dire Wolf**, **Rimehorn Stag**, **Embercore Drake**, and **Astral Panther** purchasable with gold).
- Added dedicated procedural 3D mount models with articulated gallop/leg/wing animations, turning lean, seated riding posture, hoof-dust bursts, dynamic camera pullback/FOV shift, and rarity ground aura rings.
- Bound **`Z`** (and a new **Mount** button in the HUD mobility cluster with `Lv.10` lock badge) to summon/dismount outdoors; auto-dismounts when attacking, casting, dodging, interacting with NPCs, or entering dungeons.
- Added the **Valenreach Stables / Mounts** tab inside **Classes & Progression (`K`)** showing Lv 10 unlock progress, speed bonuses (`+48%` to `+68%`), unlock/buy actions, active selection, and Ride Now toggle.
- Synced mounted state (`mountId`) over multiplayer on both **Cloudflare Workers (`WebSocketPair`)** and **Node (`server.ts`)** so nearby players see each other riding mounts with adjusted overhead nameplates.

### Polish Pass & Release Pipeline
- Added an active mount speed badge beside the combat `Empowered` indicator and `Z Mount` key hint in the HUD.
- Bumped Main Menu badge, welcome chat, server health version strings, and automated GitHub Release pipeline to **`v0.1.3`**.

## [0.1.2] - 2026-12-20

### Phase 4 — Multiplayer Test Realm & GitHub Pages
- Added real **Express + WebSocket** multiplayer server (`server.ts`) supporting **up to 50 concurrent players** (30+ player test ready) with 10 Hz batched sync, heartbeat cleanup, input validation, chat rate-limiting, and `/api/health` live count.
- Added **real 3D remote player avatars** rendered with matching hero appearances, smooth movement interpolation, walking animations, scene visibility filtering, and overhead nameplates.
- Added **Test Account Login** on the Main Menu (guest test profiles with no real passwords required) plus configurable **Realm Server URL** (`wss://.../ws`) for GitHub Pages and desktop launcher testers.
- Upgraded **Party & Chat** tab with live server connect/disconnect, live player roster (`X/50 Online`), real party invites with accept/decline banner, live HP party frame, and World/Party chat channels.
- Added clickable **`Realm Live · X/50`** HUD badge when connected.
- Added **Cloudflare Workers + Durable Objects** multiplayer server (`cloudflare/worker.ts` + `wrangler.toml`) using the native **`WebSocketPair`** API with manual HTTP `Upgrade: websocket` handling (no `ws` or `Socket.IO`).
- Added `.github/workflows/deploy-worker.yml` to validate the Worker bundle on push and auto-deploy when `CLOUDFLARE_API_TOKEN` is configured (clean dry-run skip otherwise), plus `worker:check`, `worker:dev`, and `worker:deploy` scripts in `package.json`.
- Added optional `VITE_REALM_WS_URL` build variable support for GitHub Pages and desktop launcher workflows.
- Added honest prototype disclaimer in `README.md`, step-by-step **`docs/SELF_HOSTING.md`**, and **`docs/ARCHITECTURE.md`**.
- Added CORS-enabled **`POST /api/login`** guest test login endpoint (HMAC-SHA256 session tokens) on both the Cloudflare Worker and `server.ts`, wired into the Main Menu Test Login flow with graceful offline fallback.
- Stabilized multiplayer against **desync** when players are near each other or fighting the same creatures: monotonic sequence numbers (`seq`) drop stale packets, adaptive damping + teleport snap for remote players, 15s keepalive ping, and **server-authoritative shared creature HP, aggro ownership, atomic kills, and synchronized respawns**.
- Added **GitHub Pages** deployment workflow (`.github/workflows/deploy-pages.yml`) with automatic repository base-path detection.
- Updated desktop launcher release pipeline to publish **`v0.1.2`**.

## [0.1.1] - 2026-12-20

### Launcher & Releases
- Added compact **Adventures of Questing** desktop launcher builds for Windows (portable `.exe`), macOS (`.zip`), and Linux (`.AppImage`).
- Fixed GitHub Actions workflow to work without `package-lock.json` (falling back to `npm install --legacy-peer-deps`) on Node 22.
- Disabled unsigned code-signing auto-discovery on Windows and macOS and added required Linux AppImage package metadata.
- Automated GitHub Release publishing attaching all three launcher binaries and changelog notes.
- Removed unused `.env` API key placeholders; no secrets are required to build or run.

### Gameplay & Systems
- **World Bosses & Dynamic Events:** Multi-phase boss encounters with enrage at 50% HP and interruptible casts, plus rotating live World Events with map beacons and rewards.
- **Combat Depth:** Active Block/Parry (`R` key or Shield button) that reduces damage and staggers bosses during casts, plus a `×1`–`×5` combo counter with class finishers.
- **Guild System (`G`):** Create a custom guild (name, tag, emblem, color, motto), track progression and perks from real gameplay, manage ranks, and use persisted guild chat.
- **Marketplace & Economy:** Persistent exchange with atomic listing validation, material price guide, trade history, and honest offline-ready Player-to-Player Trade tab.

### Visuals, Map & HUD
- Upgraded to painterly bump-mapped textures, softer rounded trees, meadow wildflowers, ambient biome particles, and glowing sprite particles.
- Added quest objective area rings, `?` turn-in and `!` available badges, minimap edge compass arrows, and 3D world waypoint beacons.
- Repositioned the player HP/MP/nameplate HUD so it never overlaps bottom action buttons.
- Upgraded Character Selection cards with class crests, cosmetics swatches, titles, and progression stats.
