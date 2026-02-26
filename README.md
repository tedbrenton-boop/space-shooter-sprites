# Space Shooter

Top-down space shooter for Linux. Uses **Legacy Collection** asset pack. Features **enemy waves** (formations), **weapon upgrades**, and **pickups**.

## Controls

- **Menu**: Arrows or 1/2 to select level, **Enter/Space** to start, **Esc** to quit
- **Game**: **WASD** or **arrow keys** – move, **Space** – shoot
- **R** – restart (after game over) or return to level select (after level complete)
- **Escape** – quit (from menu)

## Levels

- **1. The Scarab Graveyard** (Medium): Beat-based level with fodder, heavies, swarmers, and debris. Loops.
- **2. The Culling Gates** (Expert): Single 65-second onslaught – crossfire, shield wall, moving walls, mousetrap, victory lap. No loops; complete to win.

## Gameplay

- **Level 1**: Choreographed waves and formations (line, V, pincer, gauntlet, scatter). Weapon and life pickups.
- **Level 2**: Overlapping threats, moving walls that shrink the play area, flankers from below, and timed power-ups.
- **Weapon levels** (1→2→3): Blue pickups; Level 3 = triple spread.
- **Heavies** take 4 hits; **swarmers** are fast and flank. **Hazards** (debris) block shots and damage on contact.

## Setup

1. Install Python 3 and create a venv (or use `run.sh`):

   ```bash
   python3 -m venv .venv
   .venv/bin/pip install -r requirements.txt
   ```

2. Point the game at your Legacy Collection folder. By default it uses:

   ```
   ~/Downloads/Legacy Collection/Legacy Collection
   ```

   To use another path, set:

   ```bash
   export SPACE_SHOOTER_ASSETS="/path/to/Legacy Collection/Legacy Collection"
   ```

3. Run:

   ```bash
   ./run.sh
   # or
   .venv/bin/python main.py
   ```

## Assets used

Primary pack: **Packs/SpaceShooter/Space Shooter files/** (player, shoot, enemy, explosion).

- **Player**: `Packs/SpaceShooter/Space Shooter files/player/sprites/` (ship faces forward/up)
- **Bullets**: `.../shoot/` (shoot1, shoot2)
- **Enemies**: `.../enemy/sprites/` (enemy1–5)
- **Explosions**: `.../explosion/sprites/` (explosion1–5)

Fallbacks: `Misc/spaceship-unit/`, `Misc/Warped Fast Ship Files/`, etc.

If any asset is missing, the game falls back to simple colored shapes so it still runs.
