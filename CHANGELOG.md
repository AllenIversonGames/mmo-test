# Changelog

All notable changes to **Adventures of Questing — Valenreach** are documented here.

## [0.1.1] - 2026-12-20

### Launcher & Releases
- Added compact **Adventures of Questing** desktop launcher builds for Windows (portable `.exe`), macOS (`.zip`), and Linux (`.AppImage`).
- Fixed GitHub Actions workflow to work without `package-lock.json` (falling back to `npm install --legacy-peer-deps`) on Node 22.
- Disabled unsigned code-signing auto-discovery on Windows and macOS and added required Linux AppImage package metadata.
- Automated GitHub Release publishing (`v0.1.1`) attaching all three launcher binaries and changelog notes.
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
