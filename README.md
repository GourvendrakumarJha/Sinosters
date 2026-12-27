# SINOSTERS

### The monsters were born because of a sin.

A big 16-bit, 2D monster-catching adventure inspired by the feel of *Let's Go*-style play —
your partner Sinoster follows you everywhere (on the ground behind you, just like a certain
yellow friend), wild Sinosters roam the tall grass in the open world, and you bind them by
**attention**: offer a Sweetberry, watch the ring, throw the Mirror Orb at the perfect moment.
No wild battles. Your whole party shares XP from every catch and win.

**Original story, world and monsters.** The Seven Virtues were betrayed 213 years ago by a king
who wished they would obey only him. They curdled into the seven **Sins** — Pride, Wrath, Greed,
Envy, Lust, Gluttony, Sloth — and every Sin took a monster body. Those are the Sinosters: not evil,
just feelings nobody ever sat with. You are a Warden, and at seven Sin Temples you will hear seven
Guardians out — because *"a shadow cannot be beaten. It can only be carried."* Full story: **[STORY.md](STORY.md)**

## The game

- **72 Sinosters** to bind (Sinodex), with evolutions, shinies, Treats that permanently raise stats,
  and 4 hidden mythic species
- **A continent to explore**: 8 towns/cities + the Mirror Sanctum, roads, forests, ashfields,
  flower steppe, marsh, a great lake — one big hand-built-feel overworld
- **7 Sin Temple Guardians** (with confession cutscenes) + the final confrontation with
  **Cassian, the First Sinner**, and a choice: *Absolve* or *Shatter* — both open free play
- **Turn-based battles** vs 12 route Wardens and Guardians: 8 types in a confession cycle
  (Wrath ▸ Greed ▸ Pride ▸ Lust ▸ Gluttony ▸ Sloth ▸ Envy ▸ Wrath; Pure cuts through Sins),
  ~40 moves, healing/draining moves, party switching, battle bag
- **Side quests** (6), shops (4 orb tiers, berries, tonics), berry trees, signs, a region map,
  shrines that heal, rematchable trainers
- **Partner follower** that trails you through the world, evolutions with celebration scenes
- **Chiptune soundtrack + SFX** (procedural WebAudio, no audio files) — overworld & battle themes
- **Autosave everywhere**: every few seconds, at every catch/battle/heal/temple, and when the app
  closes. The title screen shows your progress — **Continue** picks up exactly where you left off.
  Export/import your save file from Menu → Save to move between phone, Windows and web.

## Controls

| | Keyboard / mouse | Touch |
|---|---|---|
| Move | WASD / arrow keys | Virtual joystick (bottom-left) |
| Run | Hold `Shift` | Hold **B** |
| Interact / talk | `E` (or click dialog) | **A** |
| Catch wild Sinoster | `F` near one, then `Space` to throw, `B`/`F` berry — or click buttons | **CATCH** button; in capture: Berry / THROW ORB |
| Map / Menu | `M` / `Esc` | 🗺 / ☰ in the top bar |

## Get the apps 📱🪟

This one codebase ships as **Android APK**, **Windows EXE** and **web/PWA**:

### APK & Windows EXE (prebuilt by GitHub Actions)
1. Open this repo's **Actions** tab → open the latest **“Build Sinosters apps”** run
2. Under **Artifacts**, download **`Sinosters-Android-APK`** (the `.apk`) and/or
   **`Sinosters-Windows-EXE`** (installer + portable `.exe`)
3. Android: allow “install from unknown sources” for your browser/files app, then open the APK.
   Windows: run `Sinosters Setup …exe` (or the portable exe — no install needed).

### Build them yourself
See **[BUILD.md](BUILD.md)** — Windows: `npm run dist:win` · Android: `npm run apk:debug`
(needs JDK 17 + Android SDK / Android Studio). Web: `npm run dev` to play instantly, or
`npm run build` and serve `dist/` — on Windows you can also **Install** it as a PWA from
Chrome/Edge's address bar.

## Project structure

```
index.html            title / HUD / dialogs / battle & menu screens
src/data.js           72 Sinosters, moves, types, items, temples, story text
src/world.js          Avelia generation (168×122): towns, roads, lake, forests, spawns
src/sprites.js        procedural 16-bit monster / hero / tile sprites
src/audio.js          chiptune music + SFX engine (WebAudio)
src/main.js           game loop, overworld, capture, battle, menus, autosave, quests
electron/             Windows (and macOS/Linux) desktop wrapper
android/              Capacitor Android project (APK source)
.github/workflows/    CI that builds the APK + Windows EXE artifacts
```

> Sinosters is an original fan-made-style tribute. Mechanics are inspired by
> monster-catching games, but all names, creatures, story and art are original —
> not affiliated with Nintendo or GAME FREAK.
