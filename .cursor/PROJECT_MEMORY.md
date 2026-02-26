# Project memory — Space Shooter

Context and recent work so the AI (and you) remember next time.

---

## Project overview

This repo contains **two game implementations** of the same space-shooter idea:

| Part | Stack | Entry | Purpose |
|------|--------|-------|---------|
| **Desktop** | Python + Pygame | `main.py`, `./run.sh` | Full game with Legacy Collection assets, beat-based levels. |
| **Web** | p5.js | `index.html`, `boss-test.html` | “Nebula Strike” — procedural graphics, waves, boss every 10 waves. |

- **Desktop**: Levels in `levels.py` (e.g. The Scarab Graveyard, The Culling Gates). See `LEVEL_DESIGN.md` and `README.md`.
- **Web**: All game logic in **`js/sketch.js`**. Both `index.html` (full game) and `boss-test.html` (skip to boss) load the same script — one codebase, two entry points (see `.cursor/rules/space-shooter-dual-entry.mdc`).

---

## Conventions

- **Dual entry (web)**: Any change in `js/sketch.js` applies to both the main game and the boss tester. No separate boss-test codebase.
- **Level design (desktop)**: Beat-based timelines, formations, roles (fodder/heavy/swarmer), hazards, pickups — all defined in `levels.py`.

---

## Web game (sketch.js) structure

- **Weapons**: Single source `WEAPON_CONFIG`; derived: `PICKUP_WEAPON_IDS`, `WEAPON_LABELS`, `WEAPON_FIRE_RATES`, `WEAPON_TINTS`, `POWERUP_TYPES`. New weapon = one config entry + shoot/draw/icon.
- **Drops**: `DROP_POOLS`, `getDropPool()`, `randomDrop('enemy')` etc.; `isWeaponPickup(type)`. No inline weapon arrays.
- **Sections**: Constants, State, Config, Input, Visual, Player, Bullets, Enemies, Power-ups, Boss, Mini-boss, Asteroids, HUD, Waves, Audio, game loop.

## Recent context / What we've been working on

- User asked to create a **project or memory file** so the AI remembers the project next time → this file and the rule that references it were added.
- No other specific “in progress” task was mentioned; you can update this section after each session with the next thing to remember.

---

*Update the “Recent context” section as you go so the next session has a clear starting point.*
