# Architecture & Multiplayer Sync Overview

This document explains how the codebase fits together so anyone downloading it can modify, debug, or swap out pieces without guessing.

---

## High-Level Layout

```text
src/
  App.tsx                 # Top-level screen flow, HUD/modal wiring, multiplayer callbacks
  components/
    MainMenu.tsx          # Title screen, Character Select, Test Login bar
    CharacterCreator.tsx  # 3D preview & appearance customization
    GameHUD.tsx           # Health/MP bars, skills, minimap, Realm Live badge, nameplates
    GameModals.tsx        # Inventory, Quests, Classes, Map, Guild, Market, Party & Chat
  game/
    engine.ts             # Three.js world, player/enemy AI, combat, interpolation, beacons
    network.ts            # POST /api/login client + WebSocket adapter + seq filtering
    data.ts               # Classes, items, quests, zones, NPCs, spawns, dungeons
    models.ts             # Procedural 3D characters, monsters, props, buildings
    textures.ts           # Painterly procedural canvas textures + bump maps
    world.ts              # Terrain height, biomes, colliders, dungeon layout
    economy.ts            # Local guild & marketplace state
    storage.ts            # localStorage character/settings persistence & JSON export
    audio.ts              # Web Audio sound effects & ambient music
    types.ts              # Shared TypeScript interfaces

cloudflare/
  worker.ts               # Cloudflare Worker + RealmShard Durable Object (native WebSocketPair)
wrangler.toml             # Worker config & SQLite Durable Object binding/migration

server.ts                 # Optional local Express + ws server implementing the same protocol
launcher/                 # Electron wrapper for portable desktop builds
.github/workflows/
  deploy-worker.yml       # Validate & optionally auto-deploy Cloudflare Worker
  deploy-pages.yml        # Build & deploy static web client to GitHub Pages
  build-launcher.yml      # Package Windows/macOS/Linux launchers & publish GitHub Release
```

---

## Why There Are Two Server Files

Both `cloudflare/worker.ts` and `server.ts` speak the **exact same JSON WebSocket protocol**, so you can test locally with Node and deploy publicly on Cloudflare without changing client code:

- **`server.ts` (Node.js):** Uses Express + `ws` to serve the built `dist/` files and WebSockets on one local port (`npm start`).
- **`cloudflare/worker.ts` (Cloudflare Workers):** Uses **zero Node packages** — no `ws`, no `Socket.IO`, no Express. It manually checks the HTTP `Upgrade: websocket` header (returning `426` if missing), creates a native `new WebSocketPair()`, calls `server.accept()`, and returns `new Response(null, { status: 101, webSocket: client })` inside the `RealmShard` Durable Object (`valenreach-main`).

---

## Test Login Flow (`POST /api/login`)

1. The player enters a test account name (no password) and a server URL (`wss://.../ws`).
2. `loginTestAccount()` in `src/game/network.ts` converts `ws(s)://` → `http(s)://` and sends `POST /api/login` with `{ account }`.
3. The server returns `{ ok, account, sessionToken, expiresAt, wsUrl, maxPlayers }` signed with HMAC-SHA256 (Web Crypto on Cloudflare, Node `crypto` on `server.ts`) and `Access-Control-Allow-Origin: *`.
4. The client passes `sessionToken` on the WebSocket `join` message.
5. If no server URL is configured or the server is unreachable, the client falls back cleanly to local guest mode with a toast notification instead of crashing.

---

## Anti-Desync Strategy

The sync model focuses on preventing the two most noticeable issues when players stand near each other or fight the same creatures:

### 1. Player Movement & Ordering
- Client sends `move` updates throttled to **10 Hz** with a monotonically increasing `seq`.
- Server ignores stale `move` packets (`seq < lastSeq`) and broadcasts **10 Hz batched `snapshot` packets** with a server `snapshotSeq`.
- Client drops out-of-order `snapshot` and `player` packets.
- In `src/game/engine.ts`, remote players use **adaptive damping** for small deltas (smooth, low-jitter) and **instant snap** when distance exceeds `12m` or a player changes scenes (no gliding through walls).
- A **15-second `ping`/`pong` keepalive** keeps Cloudflare Worker WebSockets open while idle.

### 2. Server-Authoritative Shared Creatures
World and dungeon creatures already share deterministic IDs (`sp.id` from `OVERWORLD_SPAWNS` and `getDungeonSpawns`).

1. **`enemy:seed`:** When a client connects or enters a scene, it sends the scene's canonical creature list. Seeding is **idempotent** — live creatures are never reset by a joining player.
2. **`enemy:hit`:** When hitting a shared creature in multiplayer, the client plays instant hit feedback (flash, sound, floating damage, optimistic HP clamped at `>= 1`) and sends `enemy:hit` to the server. It does **not** kill or drop loot unilaterally.
3. **`enemy:pos` & Ownership:** The server tracks an `ownerId` for each engaged creature. Only the owner steers the creature and sends throttled `enemy:pos` updates (~120 ms); other nearby players smoothly interpolate to `targetX`/`targetZ` (snapping if `> 12m`).
4. **`enemy:killed`:** When server HP reaches `0`, the server atomically marks the creature dead, broadcasts `enemy:killed` with the `contributors` list, and only players who dealt damage (or landed the killing blow) roll local XP/gold/loot.
5. **`enemy:respawn`:** When the server's respawn timer elapses, it broadcasts `enemy:respawn` so the creature reappears at its home position at full HP for everyone at the same time.

*(Training dummies and dynamic local world-event spawns stay client-local.)*
