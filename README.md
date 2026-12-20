# Adventures of Questing — Valenreach (v0.1.2)

A 3D fantasy action RPG built with React, TypeScript, Tailwind CSS, Three.js, and an optional Express + WebSocket multiplayer server supporting **up to 50 concurrent players**.

## Local Development

```bash
npm install
npm run dev
```

## Run the 50-Player Multiplayer Test Server

```bash
npm run build
npm start
```

The server listens on `PORT` (default `3000`), serves the built client, exposes `/api/health`, and accepts WebSocket connections on `/ws`.

## GitHub Pages Hosting

1. In your GitHub repo, open **Settings → Pages** and set **Source** to **GitHub Actions**.
2. Push to `main` (or run **Actions → Deploy Adventures of Questing to GitHub Pages** manually).
3. Players visiting your GitHub Pages URL can play offline immediately, or sign in with a **Test Login** and enter your hosted `server.ts` WebSocket URL (`wss://your-host/ws`) to join the 30–50 player test realm.

## Desktop Launchers & Releases

Pushing to `main` (or a `v*` tag) also runs **Build Adventures of Questing Launcher**, builds Windows (`.exe`), macOS (`.zip`), and Linux (`.AppImage`) launchers, and publishes them to GitHub Releases (`v0.1.2` by default) with notes from `CHANGELOG.md`.
