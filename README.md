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
  Export/import your save file from Menu → Save to move between the Windows app and the web version.

## Controls

| | Keyboard / mouse | Touch |
|---|---|---|
| Move | WASD / arrow keys | Virtual joystick (bottom-left) |
| Run | Hold `Shift` | Hold **B** |
| Interact / talk | `E` (or click dialog) | **A** |
| Catch wild Sinoster | `F` near one, then `Space` to throw, `B`/`F` berry — or click buttons | **CATCH** button; in capture: Berry / THROW ORB |
| Map / Menu | `M` / `Esc` | 🗺 / ☰ in the top bar |

## Get the Windows app 🪟

Sinosters is a **Windows desktop app** (Electron), with a web/PWA version that runs
from the same codebase:

### Windows EXE (prebuilt by GitHub Actions)
1. Open this repo's **Actions** tab → open the latest **“Build Sinosters Windows EXE”** run
2. Under **Artifacts**, download **`Sinosters-Windows-EXE`**
3. Unzip it and run `Sinosters Setup …exe` (installer) — or the portable `.exe`, no install needed.

### Build it yourself
See **[BUILD.md](BUILD.md)** — `npm run dist:win` makes the installer + portable EXE.
Or play instantly in a browser with `npm run dev`, or **Install** the web version as a
PWA from Chrome/Edge's address bar on Windows.

## Project structure

```
index.html            title / HUD / dialogs / battle & menu screens
src/data.js           72 Sinosters, moves, types, items, temples, story text
src/world.js          Avelia generation (168×122): towns, roads, lake, forests, spawns
src/sprites.js        procedural 16-bit monster / hero / tile sprites
src/audio.js          chiptune music + SFX engine (WebAudio)
src/main.js           game loop, overworld, capture, battle, menus, autosave, quests
electron/             Windows desktop wrapper (Electron)
.github/workflows/    CI that builds the Windows EXE artifact
```

> Sinosters is an original fan-made-style tribute. Mechanics are inspired by
> monster-catching games, but all names, creatures, story and art are original —
> not affiliated with Nintendo or GAME FREAK.
