# Level Design Framework

This game uses a **beat-based level system** with choreographed spawns, enemy roles, formations, and hazards. Levels are defined in `levels.py`.

---

## I. Core Design Principles

- **Flow & Rhythm**: Beats alternate calm (introduction) → escalation → challenge → resolution.
- **Tension & Release**: Spawn pressure, then give a breather (e.g. power-up) before the next beat.
- **Introduction → Escalation → Mastery**: Introduce a new enemy or hazard in a safe way before combining it with others.
- **Player Agency**: Skilled play (dodging, target priority) should matter; avoid undodgeable walls.
- **Thematic Consistency**: Challenges fit the level theme (e.g. debris in "Scarab Graveyard").

---

## II. Building Blocks

### A. Enemy Roles (`ENEMY_ROLES` in `levels.py`)

| Role     | HP | Speed | Score | Purpose |
|----------|----|-------|-------|---------|
| **fodder**  | 1  | 180   | 100   | Cannon fodder; easy kills, build score. |
| **heavy**   | 4  | 90    | 400   | Tank; focus fire, telegraphs presence. |
| **swarmer** | 1  | 280   | 150   | Fast, horizontal drift; flanks and chaos. |

*(Sniper / Turret: planned for future; would fire at player.)*

### B. Formations

- **line_abreast** / **line**: Horizontal row from top.
- **v** / **chevron**: V-shape; classic diving feel.
- **pincer**: Left and right sides converging (flanking).
- **gauntlet**: Left and right edges (player through center).
- **diamond**: Diamond-shaped cluster.
- **scatter**: Random positions at top.

### C. Hazards

- **Asteroids/debris**: Indestructible; drift across screen (vx, vy). Block shots and damage player on contact. Spawn with `ev_hazard(x, y)`.

### D. Power-ups (choreographed)

- **weapon**: Upgrade weapon level (1→2→3).
- **life**: +1 life.
- Placed at specific times in the timeline (e.g. after a hard wave).

---

## III. Level Structure

A level is a dict:

```python
{
    "name": "The Scarab Graveyard",
    "theme": "Derelict ships and space debris",
    "difficulty": "Medium",
    "beats": [
        { "name": "The Calm", "start": 0, "events": [ (t, ev), ... ] },
        { "name": "The Escalation", "start": 18, "events": [ ... ] },
        { "name": "The Challenge", "start": 40, "events": [ ... ] },
    ],
}
```

**Events** (use helpers from `levels.py`):

- `ev_spawn(role, formation, count)` — e.g. `ev_spawn("fodder", "line_abreast", 2)`.
- `ev_spawn(role, None, 1, x, y)` — single enemy at position.
- `ev_pickup(kind, x, y)` — `kind` is `"weapon"` or `"life"`.
- `ev_hazard(x, y)` — one debris at (x, y).
- `ev_beat_end()` — no-op; marks end of beat for design clarity.

Time in each beat is **relative** to `beat["start"]`. The engine flattens all beats into one timeline and loops the level when the timeline finishes.

---

## IV. First Level: The Scarab Graveyard

| Beat   | Start | Content |
|--------|-------|---------|
| **Calm**       | 0s  | 2× fodder line → 2× fodder line → 3× fodder V → weapon pickup. |
| **Escalation** | 18s | 2× fodder → 2× hazards → 3× swarmer pincer → 1× heavy + 2× fodder → weapon → beat end. |
| **Challenge**  | 40s | 4× fodder V → 2× hazards → 4× swarmer pincer → 2× heavy → 4× gauntlet → 3× swarmer scatter → life → 3× fodder → beat end. |

After the last event, the level **loops** from the start (same timeline, no reset of lives/score).

---

## V. How to Add or Edit Levels

1. **New formation**: Add a branch in `formation_positions()` in `levels.py` and return a list of `(x, y)`.
2. **New enemy role**: Add an entry to `ENEMY_ROLES` (hp, speed, score). In `main.py`, use the same enemy sprites (or add role-specific art later); adjust `spawn_one_enemy()` if the new role needs different movement (e.g. zigzag).
3. **New level**: Copy `LEVEL_SCARAB_GRAVEYARD`, rename, and replace `beats` with your own `start` and `events`. In `main.py`, swap `LEVEL_SCARAB_GRAVEYARD` for your level dict where the timeline is built.
4. **Hazards**: Add `ev_hazard(x, y)` at desired times; they drift and damage the player, and block bullets.

This gives you a clear vocabulary (roles, formations, events) and a repeatable structure (beats + timeline) for designing levels.
