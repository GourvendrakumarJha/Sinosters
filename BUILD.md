# Building Sinosters for Windows

Sinosters ships as a **Windows desktop app** (Electron) — plus a web/PWA build you can
play in any browser or install in Chrome/Edge on Windows.

## Easiest way: download the prebuilt EXE

Every push runs [`.github/workflows/build-apps.yml`](.github/workflows/build-apps.yml) on GitHub:

1. Repo → **Actions** tab → latest **Build Sinosters Windows EXE** run
2. **Artifacts** → download **`Sinosters-Windows-EXE`**
3. Unzip, then run either:
   - `Sinosters Setup …exe` — installer (creates Start Menu + desktop shortcuts), or
   - `Sinosters …exe` — portable version, runs without installing

## Build it yourself (Windows)

Prereq: [Node.js 22+](https://nodejs.org). From the repo root:

```bash
npm ci
npm run dist:win          # installer + portable EXE in release/
npm run dist:win:portable # portable EXE only
```

To run the desktop app in dev mode instead of packaging it:

```bash
npm run electron:dev
```

## Web / PWA version (also on Windows)

```bash
npm run dev     # play in browser at http://localhost:5173
npm run build   # static build in dist/
```

Serve `dist/` anywhere, or open the served page in Chrome/Edge and choose **Install**
to get Sinosters as a desktop-style Windows app.

## Saves & autosave

The game autosaves to `localStorage` constantly (and shows a ✓ Autosaved tag) — closing
the app anytime is safe, and **Continue** on the title screen resumes your journey.
The Windows app and the browser keep separate saves; to carry a journey between them use
**Menu → Save → Export save file**, then **Import save file** in the other version.
