# Adventures of Questing — Valenreach

A 3D fantasy action RPG built with React, TypeScript, Tailwind CSS, and Three.js. No API keys or `.env` secrets are required to run or build the game.

## Local Development

```bash
npm install
npm run dev
```

## Build Web Bundle

```bash
npm run build
```

## Desktop Launcher (GitHub Actions)

Pushing to `main` (or triggering the workflow manually under **Actions → Build Adventures of Questing Launcher**) automatically builds portable desktop launchers displaying **Adventures of Questing** for:

- **Windows** (`portable` `.exe`)
- **macOS** (`.zip`)
- **Linux** (`.AppImage`)

Download the built launcher from the workflow run's **Artifacts** section.
