// Nebula Strike — p5.js space shooter (all assets procedural)

// ========== Canvas & gameplay constants ==========
let W = 800;
let H = 600;
const PLAYER_SPEED = 5;
const PLAYER_AFTERBURNER_MULT = 2;
const BULLET_SPEED = -16;
const ENEMY_BULLET_SPEED = 6;
const STAR_LAYERS = 3;
const SHAKE_DECAY = 0.9;
const INVINCIBLE_FRAMES = 90;
const BOSS_WAVE_INTERVAL = 10;
const POWERUP_DROP_CHANCE = 0.18;
const COMBO_TIMEOUT = 90;
const COMBO_BONUS_PER = 15;
const PLAYER_MAX_HEALTH = 5;
const WAVE_TITLE_FRAMES = 120;
const ASTEROIDS_PER_WAVE = 3;
const LASER_HEAT_RATE = 3;
const LASER_COOL_RATE = 5;
const LASER_MAX_HEAT = 100;
const WEAPON_AMMO_PICKUP = 45;
const MINI_BOSS_WAVES = [6, 14, 22, 30, 38, 46, 54, 62];
const MAX_BOMBS = 3;
const BOSS_LASER_DURATION = 300;
const BOSS_LASER_COOLDOWN = 420;
const BOSS_LASER_CHARGE = 60;
const BOSS_HIT_STOP_FRAMES = 3;
const BOSS_MESSAGE_DURATION = 180;
const BOSS_MESSAGE_DURATION_DOWN = 120;
const BOSS_HIT_FLASH_DURATION = 8; // Frames to show damage flash on bosses and mini-bosses
const BOSS2_ADD_PHASE_DURATION = 1800;   // 30 seconds of waves
const BOSS2_ADD_SPAWN_INTERVAL = 200;    // new wave every ~3.3 sec
const BOSS2_BEAM_CHARGE = 60;
const BOSS2_BEAM_DURATION = 180;
const BOSS2_BEAM_COOLDOWN = 420;
const WEAPON_NOTIFY_DURATION = 120;

// ========== Game state ==========
let stars = [];
let player;
let bullets = [];
let enemyBullets = [];
let enemies = [];
let powerups = [];
let particles = [];
let boss = null;
let miniBoss = null;
let shake = 0;
let score = 0;
let highScore = 0;
let lives = 3;
let wave = 1;
let bossTestMode = false;
let bossTest2Mode = false;
let bossTest3Mode = false;
let bossTest4Mode = false;
let waveTestMode = false;
let asteroidRunMode = false;
let asteroidRunTimer = 0;
let asteroidRunCorridorY = 300;
let asteroidRunCorridorVY = 0;
let asteroidRunScore = 0;
let asteroidRunBest = 0;
let asteroidRunStarSpeedMult = 1;
let wingman = null;
const ASTEROID_RUN_DURATION = 60 * 60; // 60 seconds at 60fps
const ASTEROID_RUN_CORRIDOR_W = 280;
let hitStopUntil = 0;
let bossMessageText = '';
let bossMessageUntil = 0;
let gameState = 'menu'; // menu | play | paused | gameover | continue
let showHowToPlay = false;
let menuSelection = 0; // 0 = regular, 1 = cheat, 2 = boss battle
let menuScreen = 'main'; // 'main' | 'bossSelect'
let bossBattleMode = false; // from menu boss battle; after boss defeat → random waves
let cheatMode = false;
let continues = 1;
let continueTimer = 0;
let invincibleUntil = 0;
let shieldUntil = 0;
let keys = {};
let waveSpawned = 0;
let waveEnemies = [];
let waveTimer = 0;
let bossSpawned = false;
let waveCompleteUntil = 0;
let comboCount = 0;
let comboUntil = 0;
let asteroids = [];
let waveTitleUntil = 0;
let bombCooldown = 0;
let bombFlashUntil = 0;
let musicBossMode = false;
// Wave-test swarm director (Alien Shooter style)
let waveTestSpawnBudget = 0;
let waveTestSpawnTimer = 0;
let waveTestBurstUntil = 0;
let waveTestIntensity = 0;
let musicNode = null;
let SONG_NORMAL = null;
let SONG_BOSS = null;
let SONG_LEVEL2 = null;  // I Am Back — plays after 1st boss (level 2)
let SONG_LEVEL3 = null;  // Sanxion — plays after 2nd boss (level 3)
let musicReady = false;
let musicStartedThisSession = false;
let weaponNotifyUntil = 0;
let weaponNotifyText = '';

// ========== Weapon & power-up config (single source of truth) ==========
// Add new weapons here only; labels, colors, fire rates, damage, and drop pools are derived.
// Slow weapons = higher damage. Each weapon has a distinct purpose.
const WEAPON_CONFIG = {
  default:       { label: 'Standard',   color: [80, 180, 255],  fireRate: 3,  damage: 1 },
  rapid:         { label: 'Rapid',     color: [120, 255, 180], fireRate: 1,  damage: 1 },
  spread:        { label: 'Spread',    color: [255, 200, 120], fireRate: 4,  damage: 1 },
  scatter:       { label: 'Scatter',   color: [255, 160, 80],  fireRate: 6,  damage: 1 },
  pierce:        { label: 'Pierce',    color: [100, 255, 220], fireRate: 6,  damage: 2 },
  broadside:     { label: 'Broadside', color: [255, 220, 100], fireRate: 8,  damage: 1 },
  missile:       { label: 'Missile',   color: [255, 220, 120], fireRate: 10, damage: 2 },
  heavy:         { label: 'Heavy',     color: [220, 150, 255], fireRate: 14, damage: 5 },
  heavy_missile: { label: 'Heavy+Missile', color: [230, 180, 255], fireRate: 12, damage: 4 },
  laser:         { label: 'Laser',     color: [120, 240, 255], fireRate: 8,  damage: 1 },
  plasma:        { label: 'Plasma',    color: [255, 120, 200], fireRate: 20, damage: 4 }
};
const PICKUP_WEAPON_IDS = Object.keys(WEAPON_CONFIG).filter(id => id !== 'default');
const WEAPON_IDS = ['default', ...PICKUP_WEAPON_IDS];
const WEAPON_LABELS = Object.fromEntries(Object.entries(WEAPON_CONFIG).map(([id, c]) => [id, c.label]));
const WEAPON_FIRE_RATES = Object.fromEntries(Object.entries(WEAPON_CONFIG).map(([id, c]) => [id, c.fireRate]));
const WEAPON_TINTS = Object.fromEntries(Object.entries(WEAPON_CONFIG).map(([id, c]) => [id, c.color]));

const POWERUP_TYPES = {
  ...Object.fromEntries(PICKUP_WEAPON_IDS.map(id => [id, { color: WEAPON_CONFIG[id].color, label: WEAPON_CONFIG[id].label }])),
  life:   { color: [255, 100, 120], label: '+1 Life' },
  shield: { color: [100, 200, 255], label: 'Shield' },
  bomb:   { color: [255, 100, 80],  label: 'Bomb' }
};

const DROP_POOLS = {
  enemy:      [...PICKUP_WEAPON_IDS, 'life', 'shield'],
  boss:       [...PICKUP_WEAPON_IDS, 'life', 'shield'],
  miniboss:   PICKUP_WEAPON_IDS,
  miniboss75: ['spread', 'scatter', 'rapid', 'heavy', 'laser', 'missile', 'life', 'shield'],
  miniboss50: ['spread', 'scatter', 'rapid', 'heavy', 'heavy_missile', 'laser', 'missile', 'shield'],
  miniboss25: ['heavy_missile', 'laser', 'plasma', 'life', 'shield']
};
const PICKUP_TYPES_ALL = [...PICKUP_WEAPON_IDS, 'life', 'shield', 'bomb'];

function getDropPool(name) {
  return DROP_POOLS[name] || DROP_POOLS.enemy;
}
function isWeaponPickup(type) {
  return PICKUP_WEAPON_IDS.includes(type);
}
function randomDrop(poolName) {
  const pool = getDropPool(poolName);
  return pool[floor(random(pool.length))];
}
// To add a new weapon: add one entry to WEAPON_CONFIG (label, color, fireRate). Then implement
// shoot() and draw() for that id in Player, and add icon in drawWeaponIcon and PowerUp.draw.
// Drop pools (DROP_POOLS) control what can drop where; extend miniboss75/50/25 if needed.

// ========== Input: gamepad ==========
const GPAD_DEAD = 0.4;
let lastGpCycleWeapon = false;
let lastGpStart = false;
let lastGpUp = false;
let lastGpDown = false;

// ========== Input: touch (mobile / on-screen controls) ==========
let touchMoveX = null;
let touchMoveY = null;
let touchFire = false;
let moveTouchId = null;
let fireTouchId = null;
// Track whether user is using keyboard/mouse so we can show PC HUD even inside the APK
let usingKeyboard = false;

const SAFE_TOP_FRAC = 0.06;
const SAFE_BOTTOM_FRAC = 0.12;

// Move = bottom-left half (invisible). Fire = bottom-right half (invisible). 1.5x bigger zone for reliability.
function getMoveFireZoneTop() {
  if (!useTouchUI()) return 0.65;
  return 0.5;
}
function isInMovePad(px, py) {
  const zoneTop = getMoveFireZoneTop();
  return py >= H * zoneTop && px < W / 2;
}
function isInFireButton(px, py) {
  const zoneTop = getMoveFireZoneTop();
  return py >= H * zoneTop && px >= W / 2;
}
// Top-left HUD (mobile): weapon + bomb only, vertical stack below notifications, 1.25x size
const MOBILE_ICON_HIT_MULT = 1.2;
const MOBILE_ICON_SIZE_MULT = 1.25;
function getMobileHUDIconSize() {
  return min(48, 0.1 * min(W, H)) * MOBILE_ICON_SIZE_MULT;
}
function getWeaponIconBounds() {
  const s = getMobileHUDIconSize();
  const cx = 28 + s * 0.5;
  const cy = H * SAFE_TOP_FRAC + 88;
  return { cx, cy, r: s * 0.55 };
}
function getBombIconBounds() {
  const s = getMobileHUDIconSize();
  const weapon = getWeaponIconBounds();
  return { cx: weapon.cx, cy: weapon.cy + weapon.r * 2 + 18, r: s * 0.55 };
}
function isInWeaponIcon(px, py) {
  const b = getWeaponIconBounds();
  return dist(px, py, b.cx, b.cy) <= b.r * MOBILE_ICON_HIT_MULT;
}
function isInBombIcon(px, py) {
  const b = getBombIconBounds();
  return dist(px, py, b.cx, b.cy) <= b.r * MOBILE_ICON_HIT_MULT;
}

function cycleWeaponFromTouch() {
  if (!player) return;
  let next = (player.weaponIndex + 1) % player.weapons.length;
  for (let i = 0; i < player.weapons.length; i++) {
    const w = player.weapons[next];
    if (w === 'default' || (player.ammo[w] || 0) > 0) break;
    next = (next + 1) % player.weapons.length;
  }
  player.weaponIndex = next;
  player.weapon = player.weapons[player.weaponIndex];
  weaponNotifyText = WEAPON_LABELS[player.weapon] || player.weapon;
  weaponNotifyUntil = frameCount + WEAPON_NOTIFY_DURATION;
  sfxWeaponSwitch();
}

function getGamepadState() {
  const pad = navigator.getGamepads ? navigator.getGamepads()[0] : null;
  if (!pad || !pad.connected) return { left: false, right: false, up: false, down: false, fire: false, bomb: false, cycleWeapon: false, start: false };
  const ax = pad.axes;
  const bt = pad.buttons;
  const btn = (i) => (bt[i] && bt[i].pressed) || (bt[i] && bt[i].value > 0.5);
  return {
    left:  ax[0] < -GPAD_DEAD,
    right: ax[0] >  GPAD_DEAD,
    up:    ax[1] < -GPAD_DEAD,
    down:  ax[1] >  GPAD_DEAD,
    fire:  btn(0) || btn(7),   // A or R2
    bomb:  btn(5) || btn(1),   // R1 or B
    cycleWeapon: btn(3) || btn(4), // Y or L1
    boost: btn(6),              // L2 / left trigger — afterburner
    start: btn(9)              // Start
  };
}

// ========== Visual: starfield & particles ==========
class Star {
  constructor(layer) {
    this.layer = layer;
    this.x = random(-W, W);
    this.y = random(-H, H);
    this.speed = 0.5 + layer * 0.4;
    this.size = 0.5 + layer * 0.5;
    this.brightness = 100 + layer * 50;
  }
  update() {
    this.y += this.speed;
    if (this.y > H + 10) {
      this.y = -10;
      this.x = random(W);
    }
  }
  draw() {
    const sx = this.x + (shake * (4 - this.layer));
    const sy = this.y + (shake * 0.5);
    noStroke();
    // Light motion blur: short trail behind star (stars move down, so trail is above)
    const trailLen = 2 + this.speed * 2;
    fill(255, 255, 255, this.brightness * 0.08);
    ellipse(sx, sy - trailLen * 0.6, this.size * 2, trailLen * 1.2);
    fill(255, 255, 255, this.brightness * 0.2);
    ellipse(sx, sy - trailLen * 0.3, this.size * 1.4, trailLen * 0.6);
    fill(255, 255, 255, this.brightness * 0.5);
    ellipse(sx, sy - trailLen * 0.1, this.size * 1.1, this.size * 1.2);
    fill(255, 255, 255, this.brightness);
    circle(sx, sy, this.size);
  }
}

class Particle {
  constructor(x, y, vx, vy, color, life, size = 4) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.life = life;
    this.maxLife = life;
    this.size = size;
  }
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vx *= 0.98;
    this.vy *= 0.98;
    this.life--;
  }
  draw() {
    if (this.maxLife <= 0) return;
    const t = this.life / this.maxLife;
    let r = 255, g = 255, b = 255;
    try {
      if (this.color != null && typeof this.color !== 'number') {
        r = red(this.color);
        g = green(this.color);
        b = blue(this.color);
      }
    } catch (e) { /* use default white */ }
    fill(r, g, b, 255 * t);
    noStroke();
    circle(this.x, this.y, this.size * t);
  }
}

// ========== Player ==========
class Player {
  constructor() {
    this.x = W / 2;
    this.y = H - 80;
    this.w = 36;
    this.h = 44;
    this.shootCooldown = 0;
    this.enginePhase = 0;
    this.weapons = ['default'];
    this.weaponIndex = 0;
    this.weapon = 'default';
    this.ammo = {};
    this.health = PLAYER_MAX_HEALTH;
    this.maxHealth = PLAYER_MAX_HEALTH;
    this.bombs = 0;
    this.laserHeat = 0;
  }
  update() {
    const gp = getGamepadState();
    const margin = this.w / 2 + 4;
    if (touchMoveX != null && touchMoveY != null) {
      this.x = constrain(touchMoveX, margin, W - margin);
      this.y = constrain(touchMoveY, margin, H - margin);
      this.afterburner = false;
    } else {
      const left = keys['arrowleft'] || keys['a'] || gp.left;
      const right = keys['arrowright'] || keys['d'] || gp.right;
      const up = keys['arrowup'] || keys['w'] || gp.up;
      const down = keys['arrowdown'] || keys['s'] || gp.down;
      this.afterburner = keys['shift'] || gp.boost || false;
      const speed = this.afterburner ? PLAYER_SPEED * PLAYER_AFTERBURNER_MULT : PLAYER_SPEED;
      if (left) this.x -= speed;
      if (right) this.x += speed;
      if (up) this.y -= speed;
      if (down) this.y += speed;
      if (asteroidRunMode) {
        this.x = constrain(this.x, margin, W - margin);
      } else {
        if (this.x < margin) this.x = W - margin;
        if (this.x > W - margin) this.x = margin;
      }
      this.y = constrain(this.y, margin, H - margin);
    }
    this.shootCooldown = max(0, this.shootCooldown - 1);
    this.enginePhase += 0.2;
    // Tab / gamepad Y or L1 to cycle weapons (only to weapons that have ammo or default)
    const cycleNow = keys['tab'] || (gp.cycleWeapon && !lastGpCycleWeapon);
    if (cycleNow) {
      keys['tab'] = false;
      let next = (this.weaponIndex + 1) % this.weapons.length;
      for (let i = 0; i < this.weapons.length; i++) {
        const w = this.weapons[next];
        if (w === 'default' || (this.ammo[w] || 0) > 0) break;
        next = (next + 1) % this.weapons.length;
      }
      this.weaponIndex = next;
      this.weapon = this.weapons[this.weaponIndex];
      weaponNotifyText = WEAPON_LABELS[this.weapon] || this.weapon;
      weaponNotifyUntil = frameCount + WEAPON_NOTIFY_DURATION;
      sfxWeaponSwitch();
    }
    lastGpCycleWeapon = gp.cycleWeapon;
    const firing = asteroidRunMode ? false : (keys[' '] || keys['z'] || gp.fire || touchFire);
    if (this.weapon === 'laser') {
      if (firing && this.laserHeat < LASER_MAX_HEAT && (this.ammo['laser'] || 0) > 0) {
        this.laserHeat = min(LASER_MAX_HEAT, this.laserHeat + LASER_HEAT_RATE);
        if (frameCount % 4 === 0) this.consumeAmmo('laser');
        if (frameCount % 8 === 0) sfxShoot('laser');
      } else {
        this.laserHeat = max(0, this.laserHeat - LASER_COOL_RATE);
      }
    } else if (firing && this.shootCooldown <= 0) {
      if (this.weapon !== 'default' && (this.ammo[this.weapon] || 0) <= 0) {
        this.switchToDefault();
      } else {
        this.shoot();
        if (this.weapon !== 'default') this.consumeAmmo(this.weapon);
        this.shootCooldown = WEAPON_FIRE_RATES[this.weapon] ?? 3;
      }
    }
  }
  consumeAmmo(name) {
    if (name === 'default') return;
    if (cheatMode) return;
    this.ammo[name] = (this.ammo[name] || 0) - 1;
    if (this.ammo[name] <= 0) {
      this.ammo[name] = 0;
      if (this.weapon === name) this.switchToDefault();
    }
  }
  switchToDefault() {
    const idx = this.weapons.indexOf('default');
    this.weaponIndex = idx >= 0 ? idx : 0;
    this.weapon = this.weapons[this.weaponIndex];
  }
  addWeapon(name) {
    if (name === 'default') return;
    const hadWeapon = this.weapons.includes(name);
    if (!hadWeapon) this.weapons.push(name);
    this.ammo[name] = (this.ammo[name] || 0) + WEAPON_AMMO_PICKUP;
    this.weaponIndex = this.weapons.indexOf(name);
    this.weapon = name;
    weaponNotifyText = hadWeapon ? (WEAPON_LABELS[name] || name) + ' +' + WEAPON_AMMO_PICKUP : (WEAPON_LABELS[name] || name);
    weaponNotifyUntil = frameCount + WEAPON_NOTIFY_DURATION;
  }
  shoot() {
    sfxShoot(this.weapon);
    const cy = this.y - this.h / 2;
    const sp = BULLET_SPEED;
    const d = (w) => (WEAPON_CONFIG[w] && WEAPON_CONFIG[w].damage) || 1;
    if (this.weapon === 'spread') {
      // Wide cone — clear formations in front
      const spread = 1.6;
      for (let i = -2; i <= 2; i++) {
        bullets.push(new Bullet(this.x + i * 10, cy, i * spread * 0.5, sp, true, d('spread')));
      }
      bullets.push(new Bullet(this.x - 6, cy - 3, -spread, sp * 0.95, true, d('spread')));
      bullets.push(new Bullet(this.x + 6, cy - 3, spread, sp * 0.95, true, d('spread')));
    } else if (this.weapon === 'scatter') {
      // Buckshot — many pellets, wide spray, close-range crowd control
      for (let i = 0; i < 14; i++) {
        const angle = -0.9 + random(1.8);
        const vx = angle * 2.5;
        const vy = sp * (0.7 + random(0.3));
        bullets.push(new Bullet(this.x + random(-8, 8), cy, vx, vy, true, d('scatter')));
      }
    } else if (this.weapon === 'rapid') {
      bullets.push(new Bullet(this.x - 4, cy, -0.15, sp, true, d('rapid')));
      bullets.push(new Bullet(this.x + 4, cy, 0.15, sp, true, d('rapid')));
    } else if (this.weapon === 'heavy') {
      bullets.push(new Bullet(this.x - 8, cy, -0.2, sp * 0.9, true, d('heavy'), true));
      bullets.push(new Bullet(this.x + 8, cy, 0.2, sp * 0.9, true, d('heavy'), true));
    } else if (this.weapon === 'heavy_missile') {
      bullets.push(new Bullet(this.x - 8, cy, -0.2, sp * 0.9, true, d('heavy_missile'), true));
      bullets.push(new Bullet(this.x + 8, cy, 0.2, sp * 0.9, true, d('heavy_missile'), true));
      bullets.push(new Bullet(this.x - 6, cy, 0, sp * 0.6, true, 3, false, true));
      bullets.push(new Bullet(this.x + 6, cy, 0, sp * 0.6, true, 3, false, true));
    } else if (this.weapon === 'laser') {
      return;
    } else if (this.weapon === 'missile') {
      bullets.push(new Bullet(this.x, cy, 0, sp * 0.65, true, d('missile'), false, true));
    } else if (this.weapon === 'pierce') {
      bullets.push(new Bullet(this.x, cy, 0, sp * 1.1, true, d('pierce'), false, false, null, 4));
    } else if (this.weapon === 'plasma') {
      bullets.push(new Bullet(this.x, cy, 0, sp * 0.4, true, d('plasma'), false, false, null, 0, true));
    } else if (this.weapon === 'broadside') {
      // Horizontal flank — enemies from sides
      bullets.push(new Bullet(this.x - 14, cy, -8, 0, true, d('broadside')));
      bullets.push(new Bullet(this.x + 14, cy, 8, 0, true, d('broadside')));
      bullets.push(new Bullet(this.x, cy, 0, sp * 0.9, true, d('broadside')));
    } else {
      bullets.push(new Bullet(this.x - 5, cy, -0.08, sp, true, d('default')));
      bullets.push(new Bullet(this.x + 5, cy, 0.08, sp, true, d('default')));
    }
  }
  draw() {
    const sx = this.x + random(-shake, shake);
    const sy = this.y + random(-shake, shake);
    push();
    translate(sx, sy);
    const inv = frameCount < invincibleUntil ? (sin(frameCount * 0.3) > 0 ? 255 : 120) : 255;
    const upgraded = this.weapon !== 'default';
    const tint = WEAPON_TINTS[this.weapon] || [80, 180, 255];

    // Afterburner jet / fire behind ship when engaged
    if (this.afterburner) {
      const flicker = 0.85 + 0.15 * sin(frameCount * 0.5);
      const len = 28 + 8 * sin(frameCount * 0.2);
      noStroke();
      // Outer glow — red/orange
      fill(255, 80, 40, 90 * flicker);
      beginShape();
      vertex(-14, this.h / 2 + 4);
      vertex(0, this.h / 2 + len);
      vertex(14, this.h / 2 + 4);
      endShape(CLOSE);
      // Mid — orange
      fill(255, 160, 50, 180 * flicker);
      beginShape();
      vertex(-10, this.h / 2 + 6);
      vertex(0, this.h / 2 + len * 0.75);
      vertex(10, this.h / 2 + 6);
      endShape(CLOSE);
      // Core — yellow/white
      fill(255, 240, 120, 220 * flicker);
      beginShape();
      vertex(-5, this.h / 2 + 8);
      vertex(0, this.h / 2 + len * 0.5);
      vertex(5, this.h / 2 + 8);
      endShape(CLOSE);
      fill(255, 255, 200, 200 * flicker);
      ellipse(0, this.h / 2 + 12, 8, 14 + 4 * sin(frameCount * 0.3));
    }

    // Hull — pointed nose, wide wings (tinted when upgraded)
    noStroke();
    fill(upgraded ? tint[0] : 80, upgraded ? tint[1] : 180, upgraded ? tint[2] : 255);
    beginShape();
    vertex(0, -this.h / 2 + 4);
    vertex(this.w / 2 - 2, this.h / 4);
    vertex(this.w / 4, this.h / 2);
    vertex(0, this.h / 2 - 4);
    vertex(-this.w / 4, this.h / 2);
    vertex(-this.w / 2 + 2, this.h / 4);
    endShape(CLOSE);
    // Upgrade glow outline
    if (upgraded) {
      noFill();
      stroke(tint[0], tint[1], tint[2], 100);
      strokeWeight(2);
      beginShape();
      vertex(0, -this.h / 2 + 4);
      vertex(this.w / 2 - 2, this.h / 4);
      vertex(this.w / 4, this.h / 2);
      vertex(0, this.h / 2 - 4);
      vertex(-this.w / 4, this.h / 2);
      vertex(-this.w / 2 + 2, this.h / 4);
      endShape(CLOSE);
      noStroke();
    }
    // Cockpit
    fill(120, 220, 255, inv);
    ellipse(0, -4, 14, 18);
    // Weapon-specific cannons / pods
    if (this.weapon === 'spread') {
      fill(255, 200, 100);
      rect(-this.w/2 - 4, 0, 6, 12);
      rect(this.w/2 - 2, 0, 6, 12);
    } else if (this.weapon === 'rapid') {
      fill(100, 255, 180);
      rect(-12, -6, 6, 10);
      rect(6, -6, 6, 10);
    } else if (this.weapon === 'heavy') {
      fill(200, 120, 255);
      rect(-8, -this.h/2 - 4, 16, 12);
    } else if (this.weapon === 'laser') {
      fill(80, 220, 255);
      rect(-4, -this.h/2 - 2, 8, 14);
      fill(180, 245, 255);
      rect(-2, -this.h/2, 4, 10);
    } else if (this.weapon === 'missile' || this.weapon === 'heavy_missile') {
      fill(255, 200, 80);
      ellipse(-this.w/2 - 6, 4, 10, 14);
      ellipse(this.w/2 + 6, 4, 10, 14);
      if (this.weapon === 'heavy_missile') {
        fill(200, 120, 255);
        rect(-8, -this.h/2 - 4, 16, 12);
      }
    } else if (this.weapon === 'pierce') {
      fill(100, 255, 220);
      rect(-2, -this.h/2 - 2, 4, 16);
    } else if (this.weapon === 'plasma') {
      fill(255, 150, 220);
      ellipse(0, -this.h/2 - 4, 14, 14);
    } else if (this.weapon === 'broadside') {
      fill(255, 220, 100);
      rect(-this.w/2 - 8, -4, 8, 8);
      rect(this.w/2, -4, 8, 8);
      rect(-2, -this.h/2, 4, 10);
    }
    // Wing accents
    stroke(60, 140, 220);
    strokeWeight(2);
    noFill();
    line(-this.w / 2 + 4, this.h / 4, this.w / 2 - 4, this.h / 4);
    // Engine glow
    noStroke();
    const glow = 120 + 80 * sin(this.enginePhase);
    fill(100, 200, 255, glow);
    ellipse(-8, this.h / 2 - 2, 10, 14);
    ellipse(8, this.h / 2 - 2, 10, 14);
    fill(180, 230, 255, glow * 0.8);
    ellipse(-8, this.h / 2 + 4, 6, 10);
    ellipse(8, this.h / 2 + 4, 6, 10);
    // Exhaust particles (stronger / orange when afterburner)
    if (frameCount % 2 === 0) {
      const vy = this.afterburner ? random(2, 5) : random(1, 2.5);
      const life = this.afterburner ? 8 : 12;
      const size = this.afterburner ? 4 : 3;
      const c = this.afterburner ? color(255, 180 + random(60), 80) : color(150, 220, 255);
      particles.push(new Particle(
        this.x + random(-6, 6), this.y + this.h / 2 + 6,
        random(-0.5, 0.5), vy, c, life, size
      ));
    }
    pop();
  }
  hitbox() {
    return { x: this.x - this.w / 3, y: this.y - this.h / 3, w: this.w * 0.66, h: this.h * 0.66 };
  }
}

// ========== Bullets ==========
const ENEMY_BULLET_COLORS = {
  scout: [[100, 200, 255], [150, 220, 255], [200, 240, 255]],
  fighter: [[255, 160, 80], [255, 190, 120], [255, 220, 180]],
  tank: [[255, 80, 80], [255, 120, 120], [255, 180, 180]],
  zigzag: [[255, 255, 100], [255, 255, 160], [255, 255, 220]],
  sniper: [[200, 100, 255], [220, 150, 255], [255, 200, 255]],
  bomber: [[180, 120, 80], [220, 160, 120], [255, 200, 160]],
  interceptor: [[100, 255, 180], [140, 255, 220], [200, 255, 240]],
  drone: [[180, 180, 255], [210, 210, 255], [240, 240, 255]],
  cruiser: [[100, 140, 220], [140, 180, 255], [200, 220, 255]],
  elite_purple: [[140, 80, 220], [180, 120, 255], [220, 160, 255]],
  boss: [[255, 80, 120], [255, 120, 160], [255, 180, 220]],
  boss3: [[80, 160, 255], [120, 200, 255], [180, 230, 255]],
  flamer: [[255, 120, 40], [255, 160, 60], [255, 200, 100]],
  miniboss: [[255, 100, 140], [255, 140, 180], [255, 200, 220]],
  asteroid: [[140, 100, 80], [180, 140, 100], [220, 180, 140]]
};

class Bullet {
  constructor(x, y, vx, vy, isPlayer, damage = 1, isHeavy = false, isHoming = false, enemyType = null, pierceCount = 0, isPlasma = false, isFlame = false) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.isPlayer = isPlayer;
    this.damage = damage;
    this.isHeavy = isHeavy;
    this.isHoming = isHoming;
    this.enemyType = enemyType || 'scout';
    this.pierceCount = pierceCount || 0;
    this.isPlasma = isPlasma;
    this.isFlame = isFlame;
    this.isLightning = false;
    if (isPlasma) {
      this.w = 20;
      this.h = 20;
    } else if (isFlame) {
      this.w = 14;
      this.h = 48;
    } else if (isHeavy) {
      this.w = 14;
      this.h = 22;
    } else if (isHoming) {
      this.w = 10;
      this.h = 16;
    } else if (pierceCount > 0) {
      this.w = 4;
      this.h = 24;
    } else {
      this.w = isPlayer ? 4 : 6;
      this.h = isPlayer ? 14 : 10;
    }
  }
  update() {
    if (this.isHoming && this.isPlayer) {
      let tx = null, ty = null, best = 1e9;
      enemies.forEach(e => {
        const d = dist(this.x, this.y, e.x, e.y);
        if (d < best && e.y > 0) { best = d; tx = e.x; ty = e.y; }
      });
      if (boss && boss.hp > 0) {
        const d = dist(this.x, this.y, boss.x, boss.y);
        if (d < best) { best = d; tx = boss.x; ty = boss.y; }
      }
      if (tx != null) {
        const dx = tx - this.x;
        const dy = ty - this.y;
        const mag = sqrt(dx * dx + dy * dy) || 1;
        const sp = 4;
        this.vx += (dx / mag) * 0.4;
        this.vy += (dy / mag) * 0.4;
        const vmag = sqrt(this.vx * this.vx + this.vy * this.vy) || 1;
        if (vmag > sp) {
          this.vx = (this.vx / vmag) * sp;
          this.vy = (this.vy / vmag) * sp;
        }
      }
    }
    // Enemy heat-seeking: steer toward player with limited turn rate (fast player can dodge)
    if (this.isHoming && !this.isPlayer && player) {
      const dx = player.x - this.x;
      const dy = (player.y - this.y) || 0.01;
      const mag = sqrt(dx * dx + dy * dy) || 1;
      const sp = 4.2;
      const turn = 0.12;
      this.vx += (dx / mag) * turn;
      this.vy += (dy / mag) * turn;
      const vmag = sqrt(this.vx * this.vx + this.vy * this.vy) || 1;
      if (vmag > sp) {
        this.vx = (this.vx / vmag) * sp;
        this.vy = (this.vy / vmag) * sp;
      }
    }
    // Boss3 lightning: arc inward toward player so bolts from left curve right, right curve left (converging strike)
    if (this.isLightning && this.enemyType === 'boss3' && player) {
      const dx = player.x - this.x;
      const dy = (player.y - this.y) || 0.01;
      const mag = sqrt(dx * dx + dy * dy) || 1;
      const curve = 0.065;
      this.vx += (dx / mag) * curve;
      this.vy += (dy / mag) * curve;
      const vmag = sqrt(this.vx * this.vx + this.vy * this.vy) || 1;
      const sp = BOSS3_LIGHTNING_SPEED;
      if (vmag > sp) {
        this.vx = (this.vx / vmag) * sp;
        this.vy = (this.vy / vmag) * sp;
      }
    }
    this.x += this.vx;
    this.y += this.vy;
  }
  draw() {
    noStroke();
    if (this.isPlayer) {
      // Glow layers for player shots
      if (this.pierceCount > 0) {
        fill(100, 255, 220, 60);
        rect(this.x - this.w / 2 - 4, this.y - this.h / 2, this.w + 8, this.h + 8);
        fill(120, 255, 230, 180);
        rect(this.x - this.w / 2, this.y - this.h / 2, this.w, this.h);
        fill(200, 255, 245);
        rect(this.x - 1, this.y - this.h / 2, 2, this.h);
      } else if (this.isPlasma) {
        fill(255, 120, 200, 50);
        ellipse(this.x, this.y, this.w + 20, this.h + 20);
        fill(255, 150, 220, 120);
        ellipse(this.x, this.y, this.w + 8, this.h + 8);
        fill(255, 180, 230);
        ellipse(this.x, this.y, this.w, this.h);
        fill(255, 220, 245);
        ellipse(this.x, this.y, this.w * 0.5, this.h * 0.5);
      } else if (this.isHoming) {
        fill(255, 200, 80, 35);
        ellipse(this.x, this.y, this.w + 16, this.h + 20);
        fill(255, 220, 100, 70);
        ellipse(this.x, this.y, this.w + 8, this.h + 10);
        fill(255, 200, 80);
        ellipse(this.x, this.y, this.w, this.h);
        fill(255, 240, 180);
        ellipse(this.x, this.y, this.w * 0.5, this.h * 0.5);
      } else if (this.isHeavy) {
        fill(180, 200, 255, 40);
        rect(this.x - this.w / 2 - 6, this.y - 4, this.w + 12, this.h + 12, 6);
        fill(200, 220, 255, 100);
        rect(this.x - this.w / 2 - 2, this.y - 2, this.w + 4, this.h + 4, 4);
        fill(180, 200, 255);
        rect(this.x - this.w / 2, this.y, this.w, this.h, 4);
        fill(220, 240, 255, 220);
        rect(this.x - 4, this.y, 6, this.h);
      } else {
        fill(100, 220, 255, 50);
        rect(this.x - this.w / 2 - 4, this.y - 2, this.w + 8, this.h + 6);
        fill(100, 220, 255);
        rect(this.x - this.w / 2, this.y, this.w, this.h);
        fill(180, 240, 255, 200);
        rect(this.x - 2, this.y, 2, this.h);
      }
    } else if (this.isLightning) {
      const cols = ENEMY_BULLET_COLORS[this.enemyType] || ENEMY_BULLET_COLORS.boss3;
      const [r, g, b] = cols[2];
      const len = (this.boltLength != null && this.boltLength > 0) ? this.boltLength : 52;
      const segs = max(14, floor(len / 3.5));
      const mag = sqrt(this.vx * this.vx + this.vy * this.vy) || 1;
      const dx = -this.vx / mag;
      const dy = -this.vy / mag;
      const perpX = -this.vy / mag;
      const perpY = this.vx / mag;
      const seed = this.x * 0.17 + this.y * 0.13 + frameCount * 0.35;
      const points = [{ x: this.x, y: this.y }];
      for (let i = 1; i <= segs; i++) {
        const jitter = 7 * sin(seed + i * 2.9) + 3 * sin(seed * 1.3 + i * 5.1);
        points.push({
          x: points[i - 1].x + dx * (len / segs) + perpX * jitter,
          y: points[i - 1].y + dy * (len / segs) + perpY * jitter
        });
      }
      noFill();
      strokeWeight(12);
      stroke(r, g, b, 45);
      beginShape();
      for (let i = 0; i < points.length; i++) vertex(points[i].x, points[i].y);
      endShape();
      strokeWeight(5);
      stroke(r, g, b, 120);
      beginShape();
      for (let i = 0; i < points.length; i++) vertex(points[i].x, points[i].y);
      endShape();
      strokeWeight(2);
      stroke(180, 220, 255);
      beginShape();
      for (let i = 0; i < points.length; i++) vertex(points[i].x, points[i].y);
      endShape();
      strokeWeight(1);
      stroke(220, 240, 255);
      beginShape();
      for (let i = 0; i < points.length; i++) vertex(points[i].x, points[i].y);
      endShape();
      noStroke();
      fill(220, 240, 255);
      ellipse(this.x, this.y, 4, 4);
      for (let branch = 0; branch < 2; branch++) {
        const idx = max(1, min(points.length - 2, 3 + branch * 5 + floor(2 * sin(seed + branch * 7))));
        if (idx >= points.length - 1) continue;
        const p0 = points[idx];
        const side = sin(seed + branch * 11) > 0 ? 1 : -1;
        const b1x = p0.x + perpX * side * (8 + 4 * sin(seed + 1));
        const b1y = p0.y + perpY * side * (8 + 4 * sin(seed + 1));
        const b2x = b1x + perpX * side * (6 + 3 * sin(seed + 2)) + dx * 4;
        const b2y = b1y + perpY * side * (6 + 3 * sin(seed + 2)) + dy * 4;
        strokeWeight(4);
        stroke(r, g, b, 80);
        line(p0.x, p0.y, b1x, b1y);
        line(b1x, b1y, b2x, b2y);
        strokeWeight(1.5);
        stroke(200, 230, 255, 150);
        line(p0.x, p0.y, b1x, b1y);
        line(b1x, b1y, b2x, b2y);
        noStroke();
      }
    } else if (this.isFlame) {
      noStroke();
      // Sprite-like flame: multiple flickering blobs so it reads as fire, not a laser
      const t = frameCount * 0.2 + this.x * 0.02;
      const h = this.h / 2;
      const hw = this.w / 2;
      push();
      translate(this.x, this.y);
      // Outer glow
      fill(255, 80, 20, 40 + 25 * sin(t));
      ellipse(0, 0, this.w + 24, this.h + 20);
      // 3–4 flame lobes with wobble
      for (let lobe = 0; lobe < 4; lobe++) {
        const a = (lobe / 4) * TWO_PI + sin(t + lobe) * 0.4;
        const wx = (hw + 4 + sin(t + lobe * 2) * 3) * cos(a);
        const wy = (h * 0.3 + sin(t + lobe * 1.5) * 2) * sin(a);
        const r = 255; const g = 140 + lobe * 15; const b = 40 + lobe * 10;
        fill(r, g, b, 90 + 50 * sin(t + lobe));
        beginShape();
        vertex(0, -h + 4);
        vertex(wx + sin(t * 1.3) * 2, wy);
        vertex(wx * 0.6 + cos(t + lobe) * 2, wy + h * 0.5);
        vertex(0, h - 4);
        vertex(-wx * 0.6 - cos(t + lobe) * 2, wy + h * 0.5);
        vertex(-wx - sin(t * 1.3) * 2, wy);
        endShape(CLOSE);
      }
      fill(255, 200, 80, 160 + 60 * sin(t * 1.1));
      ellipse(0, -h * 0.2, this.w * 0.7, h * 0.8);
      fill(255, 240, 160, 180);
      ellipse(0, -h * 0.3, this.w * 0.4, h * 0.4);
      pop();
    } else {
      const cols = ENEMY_BULLET_COLORS[this.enemyType] || ENEMY_BULLET_COLORS.scout;
      const [o, m, c] = [cols[0], cols[1], cols[2]];
      fill(o[0], o[1], o[2], 50);
      ellipse(this.x, this.y, this.w + 14, this.h + 14);
      fill(m[0], m[1], m[2], 130);
      ellipse(this.x, this.y, this.w + 6, this.h + 6);
      fill(c[0], c[1], c[2]);
      ellipse(this.x, this.y, this.w, this.h);
      fill(255, 255, 255, 180);
      ellipse(this.x, this.y, this.w * 0.5, this.h * 0.5);
    }
  }
  hitbox() {
    if (this.isPlayer) {
      return { x: this.x - this.w / 2, y: this.y, w: this.w, h: this.h };
    }
    return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h };
  }
}

// ========== Enemies ==========
const ENEMY_TYPES = {
  scout: { hp: 1, score: 100, w: 28, h: 24, shootRate: 0.008, speed: 1.8, color: [100, 220, 255], aim: false },
  fighter: { hp: 2, score: 200, w: 40, h: 32, shootRate: 0.012, speed: 1.2, color: [255, 180, 80], aim: false },
  tank: { hp: 4, score: 400, w: 48, h: 40, shootRate: 0.02, speed: 0.6, color: [255, 100, 100], aim: false },
  zigzag: { hp: 1, score: 150, w: 22, h: 22, shootRate: 0.01, speed: 1.5, color: [255, 255, 120], aim: false },
  sniper: { hp: 1, score: 250, w: 26, h: 26, shootRate: 0.018, speed: 0.9, color: [200, 100, 255], aim: true },
  bomber: { hp: 3, score: 300, w: 44, h: 36, shootRate: 0.025, speed: 0.8, color: [140, 100, 80], aim: false },
  interceptor: { hp: 1, score: 180, w: 24, h: 30, shootRate: 0.014, speed: 2, color: [100, 255, 180], aim: true },
  drone: { hp: 1, score: 120, w: 20, h: 20, shootRate: 0.006, speed: 1.4, color: [180, 180, 255], aim: false },
  cruiser: { hp: 3, score: 350, w: 52, h: 38, shootRate: 0.015, speed: 0.7, color: [120, 140, 200], aim: false },
  elite_purple: { hp: 12, score: 450, w: 36, h: 30, shootRate: 0, speed: 1, color: [180, 80, 220], aim: false, orbCooldownFrames: 240, orbCount: 3 },
  flamer: { hp: 11, score: 300, w: 24, h: 28, shootRate: 0, speed: 0.8, color: [255, 140, 60], aim: false, flamerCooldownFrames: 300 }
};

function roleFromType(type) {
  if (['zigzag', 'interceptor', 'scout'].includes(type)) return 'rusher';
  if (type === 'fighter') return 'flanker';
  if (['sniper', 'bomber', 'flamer'].includes(type)) return 'ranged';
  if (['tank', 'cruiser', 'elite_purple'].includes(type)) return 'tank';
  return 'rusher';
}

class Enemy {
  constructor(type, x, y, speedOverride = null, isBossAdd = false, swarmRole = null) {
    const t = ENEMY_TYPES[type];
    this.type = type;
    this.x = x;
    this.y = y;
    this.hp = t.hp;
    this.maxHp = t.hp;
    this.w = t.w;
    this.h = t.h;
    this.shootRate = t.shootRate;
    this.speed = speedOverride != null ? speedOverride : t.speed;
    this.color = t.color;
    this.score = t.score;
    this.phase = random(TWO_PI);
    this.aim = t.aim || false;
    this.isBossAdd = isBossAdd;
    this.swarmRole = swarmRole;
    this.orbShootCooldown = (t.orbCooldownFrames != null) ? 0 : null;
    this.orbCount = t.orbCount || 0;
    this.orbCooldownFrames = t.orbCooldownFrames || 240;
    this.flamerShootCooldown = (t.flamerCooldownFrames != null) ? t.flamerCooldownFrames : null;
    this.flamerCooldownFrames = t.flamerCooldownFrames || 300;
  }
  update() {
    if (this.swarmRole != null) {
      const pad = WAVE_TEST_PAD;
      const sepR = WAVE_TEST_SEPARATION_RADIUS;
      const sepStr = WAVE_TEST_SEPARATION_STRENGTH;
      const seekStr = WAVE_TEST_SEEK_STRENGTH;
      const standoff = WAVE_TEST_STANDOFF_DIST;
      let vx = 0, vy = 0;
      for (let i = 0; i < enemies.length; i++) {
        if (enemies[i] === this) continue;
        const o = enemies[i];
        const d = dist(this.x, this.y, o.x, o.y);
        if (d < sepR && d > 0) {
          const f = (1 - d / sepR) * sepStr;
          vx -= ((this.x - o.x) / d) * f;
          vy -= ((this.y - o.y) / d) * f;
        }
      }
      const tx = player ? player.x : W / 2;
      const ty = player ? player.y : H / 2;
      const dx = tx - this.x;
      const dy = (ty - this.y) || 0.01;
      const distToPlayer = sqrt(dx * dx + dy * dy) || 1;
      if (this.swarmRole === 'rusher') {
        vx += (dx / distToPlayer) * seekStr * 1.4;
        vy += (dy / distToPlayer) * seekStr * 1.4;
      } else if (this.swarmRole === 'flanker') {
        const side = this.x < W / 2 ? 1 : -1;
        const fx = tx + side * 90 - this.x;
        const fy = ty - 30 - this.y;
        const fmag = sqrt(fx * fx + fy * fy) || 1;
        vx += (fx / fmag) * seekStr * 1.1;
        vy += (fy / fmag) * seekStr * 1.1;
      } else if (this.swarmRole === 'ranged') {
        if (distToPlayer < standoff * 0.6) {
          vx -= (dx / distToPlayer) * seekStr;
          vy -= (dy / distToPlayer) * seekStr;
        } else if (distToPlayer > standoff * 1.2) {
          vx += (dx / distToPlayer) * seekStr * 0.8;
          vy += (dy / distToPlayer) * seekStr * 0.8;
        }
      } else {
        vx += (dx / distToPlayer) * seekStr * 0.65;
        vy += (dy / distToPlayer) * seekStr * 0.65;
      }
      const vmag = sqrt(vx * vx + vy * vy) || 1;
      const cap = this.speed * 0.5;
      if (vmag > cap) {
        vx = (vx / vmag) * cap;
        vy = (vy / vmag) * cap;
      }
      this.x += vx;
      this.y += vy;
      this.x = constrain(this.x, pad, W - pad);
      if (waveTestMode && this.y > H + 50) {
        this.y = -40 - random(30);
        this.x = pad + random(W - pad * 2);
      }
      if (this.y < -60) this.y = -60;
    } else {
      this.y += this.speed;
      if (this.type === 'zigzag') {
        this.x += 2.5 * sin(this.phase + frameCount * 0.08);
        this.phase += 0.02;
      }
      this.x = constrain(this.x, 20, W - 20);
    }
    if (this.orbShootCooldown != null) {
      this.orbShootCooldown--;
      if (this.orbShootCooldown <= 0) {
        this.orbShootCooldown = this.orbCooldownFrames;
        const sp = ENEMY_BULLET_SPEED * 0.9;
        for (let i = 0; i < this.orbCount; i++) {
          const offset = (i - (this.orbCount - 1) / 2) * 6;
          enemyBullets.push(new Bullet(this.x + offset, this.y + this.h / 2, 0, sp, false, 1, false, false, this.type));
        }
      }
    } else if (this.flamerShootCooldown != null) {
      this.flamerShootCooldown--;
      if (this.flamerShootCooldown <= 0) {
        this.flamerShootCooldown = this.flamerCooldownFrames;
        const sp = 11;
        if (player) {
          const dx = player.x - this.x;
          const dy = (player.y - (this.y + this.h / 2)) || 0.01;
          const mag = sqrt(dx * dx + dy * dy) || 1;
          enemyBullets.push(new Bullet(this.x, this.y + this.h / 2, (dx / mag) * sp, (dy / mag) * sp, false, 1, false, false, 'flamer', 0, false, true));
        } else {
          enemyBullets.push(new Bullet(this.x, this.y + this.h / 2, 0, sp, false, 1, false, false, 'flamer', 0, false, true));
        }
      }
    } else if (random(1) < this.shootRate) {
      if (this.aim && player) {
        const dx = player.x - this.x;
        const dy = (player.y - this.y - this.h / 2) || 0.1;
        const mag = sqrt(dx * dx + dy * dy) || 1;
        const sp = ENEMY_BULLET_SPEED;
        enemyBullets.push(new Bullet(this.x, this.y + this.h / 2, (dx / mag) * sp, (dy / mag) * sp, false, 1, false, false, this.type));
      } else {
        enemyBullets.push(new Bullet(this.x, this.y + this.h / 2, 0, ENEMY_BULLET_SPEED, false, 1, false, false, this.type));
      }
    }
  }
  draw() {
    const [r, g, b] = this.color;
    const sx = this.x + random(-shake, shake);
    const sy = this.y + random(-shake, shake);
    const w2 = this.w / 2, h2 = this.h / 2;
    const glow = 0.5 + 0.25 * sin(frameCount * 0.1 + this.phase);
    push();
    translate(sx, sy);
    noStroke();
    // ——— Scout: sleek interceptor with nacelle glow ———
    if (this.type === 'scout') {
      fill(r, g, b, 50);
      ellipse(0, 0, this.w + 16, this.h + 14);
      fill(r * 0.5, g * 0.5, b, 180);
      beginShape();
      vertex(0, -h2 + 4);
      vertex(w2, 4);
      vertex(w2 * 0.4, h2 - 2);
      vertex(-w2 * 0.4, h2 - 2);
      vertex(-w2, 4);
      endShape(CLOSE);
      fill(r, g, b);
      beginShape();
      vertex(0, -h2 + 3);
      vertex(w2 - 2, 3);
      vertex(w2 * 0.35, h2 - 3);
      vertex(-w2 * 0.35, h2 - 3);
      vertex(-w2 + 2, 3);
      endShape(CLOSE);
      fill(140, 220, 255);
      ellipse(0, 0, 10, 12);
      fill(200, 245, 255);
      ellipse(0, -1, 6, 8);
      fill(r * 0.6, g * 0.7, b, 200);
      triangle(-w2 + 3, 2, -w2 + 12, 6, -w2 + 3, 10);
      triangle(w2 - 3, 2, w2 - 12, 6, w2 - 3, 10);
      fill(100 + 40 * glow, 220, 255, 120);
      ellipse(-w2 * 0.6, 2, 5, 6);
      ellipse(w2 * 0.6, 2, 5, 6);
      stroke(40, 80, 120);
      strokeWeight(1);
      noFill();
      beginShape();
      vertex(0, -h2 + 4);
      vertex(w2, 4);
      vertex(w2 * 0.4, h2 - 2);
      vertex(-w2 * 0.4, h2 - 2);
      vertex(-w2, 4);
      endShape(CLOSE);
      noStroke();
    } else if (this.type === 'fighter') {
      fill(r, g, b, 45);
      ellipse(0, 0, this.w + 14, this.h + 12);
      fill(r * 0.45, g * 0.5, b * 0.6, 200);
      beginShape();
      vertex(0, h2 - 4);
      vertex(w2 - 4, -h2 / 4);
      vertex(w2 / 2, -h2 + 4);
      vertex(0, 0);
      vertex(-w2 / 2, -h2 + 4);
      vertex(-w2 + 4, -h2 / 4);
      endShape(CLOSE);
      fill(r, g, b);
      beginShape();
      vertex(0, h2 - 5);
      vertex(w2 - 6, -h2 / 5);
      vertex(w2 / 2 - 2, -h2 + 5);
      vertex(0, 2);
      vertex(-w2 / 2 + 2, -h2 + 5);
      vertex(-w2 + 6, -h2 / 5);
      endShape(CLOSE);
      fill(255, 230, 180);
      ellipse(0, -h2 / 8, 14, 12);
      fill(255, 250, 220);
      ellipse(0, -h2 / 8, 8, 6);
      fill(180, 90, 50);
      beginShape();
      vertex(-7, h2 - 8);
      vertex(0, h2 + 2);
      vertex(7, h2 - 8);
      endShape(CLOSE);
      fill(255, 140, 60, 80 + 60 * glow);
      triangle(-5, h2 - 4, 0, h2, 5, h2 - 4);
      stroke(80, 60, 30);
      strokeWeight(1);
      noFill();
      beginShape();
      vertex(0, h2 - 4);
      vertex(w2 - 4, -h2 / 4);
      vertex(w2 / 2, -h2 + 4);
      vertex(0, 0);
      vertex(-w2 / 2, -h2 + 4);
      vertex(-w2 + 4, -h2 / 4);
      endShape(CLOSE);
      noStroke();
    } else if (this.type === 'tank') {
      fill(r, g, b, 40);
      ellipse(0, 0, this.w + 20, this.h + 16);
      fill(r * 0.4, g * 0.4, b * 0.4);
      rect(-w2 + 2, -h2 + 2, this.w - 4, this.h - 4, 6);
      fill(r, g, b);
      rect(-w2 + 6, -h2 + 6, this.w - 12, this.h - 12, 4);
      fill(255, 190, 190);
      rect(-w2 / 2 - 2, -h2 / 2 - 2, w2 + 4, h2 + 4, 3);
      fill(255, 220, 220);
      rect(-w2 / 2, -h2 / 2, w2, h2, 2);
      fill(220, 90, 90);
      rect(-5, h2 / 4, 10, 12);
      fill(255, 120, 120);
      rect(-3, h2 / 4 + 2, 6, 6);
      fill(70, 55, 55);
      rect(-w2 + 10, -h2 + 4, 8, 14);
      rect(w2 - 18, -h2 + 4, 8, 14);
      fill(90, 70, 70);
      rect(-w2 + 12, -h2 + 6, 4, 10);
      rect(w2 - 16, -h2 + 6, 4, 10);
      stroke(50, 40, 40);
      strokeWeight(1);
      noFill();
      rect(-w2 + 6, -h2 + 6, this.w - 12, this.h - 12, 4);
      noStroke();
    } else if (this.type === 'sniper') {
      fill(r, g, b, 55);
      ellipse(0, 0, this.w + 18, this.h + 18);
      fill(r * 0.5, g * 0.4, b * 0.6);
      beginShape();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TWO_PI;
        vertex((w2 + 2) * cos(a), (h2 + 2) * sin(a));
      }
      endShape(CLOSE);
      fill(r, g, b);
      beginShape();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TWO_PI;
        vertex(w2 * cos(a), h2 * sin(a));
      }
      endShape(CLOSE);
      fill(255, 210, 255);
      ellipse(0, 0, 10, 10);
      fill(240, 180, 255);
      ellipse(0, 0, 6, 6);
      fill(180, 90, 230);
      ellipse(0, -h2 * 0.35, 5, 8);
      fill(220, 180, 255, 100 + 80 * glow);
      ellipse(0, -h2 * 0.35, 3, 4);
      stroke(60, 40, 80);
      strokeWeight(1);
      noFill();
      beginShape();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TWO_PI;
        vertex(w2 * cos(a), h2 * sin(a));
      }
      endShape(CLOSE);
      noStroke();
    } else if (this.type === 'zigzag') {
      fill(r, g, b, 50);
      ellipse(0, 0, this.w + 12, this.h + 12);
      fill(r * 0.5, g * 0.5, b * 0.5);
      beginShape();
      vertex(0, -h2 - 1);
      vertex(w2 + 1, 0);
      vertex(0, h2 + 1);
      vertex(-w2 - 1, 0);
      endShape(CLOSE);
      fill(r, g, b);
      beginShape();
      vertex(0, -h2);
      vertex(w2, 0);
      vertex(0, h2);
      vertex(-w2, 0);
      endShape(CLOSE);
      fill(255, 255, 220);
      ellipse(0, 0, 8, 8);
      fill(255, 255, 180);
      ellipse(0, 0, 4, 4);
      fill(r * 0.7, g * 0.7, b * 0.7);
      rect(-w2 * 0.55, -1.5, w2 * 1.1, 3);
      stroke(70, 70, 50);
      strokeWeight(1);
      noFill();
      beginShape();
      vertex(0, -h2);
      vertex(w2, 0);
      vertex(0, h2);
      vertex(-w2, 0);
      endShape(CLOSE);
      noStroke();
    } else if (this.type === 'bomber') {
      fill(r, g, b, 45);
      ellipse(0, 0, this.w + 18, this.h + 14);
      fill(r * 0.45, g * 0.4, b * 0.4);
      beginShape();
      vertex(0, -h2 + 6);
      vertex(w2 - 4, 4);
      vertex(w2 - 2, h2 - 4);
      vertex(10, h2);
      vertex(0, h2 - 6);
      vertex(-10, h2);
      vertex(-w2 + 2, h2 - 4);
      vertex(-w2 + 4, 4);
      endShape(CLOSE);
      fill(r, g, b);
      beginShape();
      vertex(0, -h2 + 5);
      vertex(w2 - 6, 3);
      vertex(w2 - 4, h2 - 6);
      vertex(6, h2 - 2);
      vertex(0, h2 - 8);
      vertex(-6, h2 - 2);
      vertex(-w2 + 4, h2 - 6);
      vertex(-w2 + 6, 3);
      endShape(CLOSE);
      fill(200, 165, 125);
      rect(-w2 * 0.45, -h2 + 3, w2 * 0.9, 10, 2);
      fill(255, 215, 120);
      ellipse(0, 0, 12, 10);
      fill(255, 240, 200);
      ellipse(0, 0, 6, 5);
      fill(160, 85, 45);
      rect(-4, h2 - 6, 8, 8);
      fill(200, 100, 50, 100 + 60 * glow);
      rect(-2, h2 - 4, 4, 4);
      stroke(60, 50, 40);
      strokeWeight(1);
      noFill();
      beginShape();
      vertex(0, -h2 + 5);
      vertex(w2 - 6, 3);
      vertex(w2 - 4, h2 - 6);
      vertex(6, h2 - 2);
      vertex(0, h2 - 8);
      vertex(-6, h2 - 2);
      vertex(-w2 + 4, h2 - 6);
      vertex(-w2 + 6, 3);
      endShape(CLOSE);
      noStroke();
    } else if (this.type === 'interceptor') {
      fill(r, g, b, 50);
      ellipse(0, 0, this.w + 14, this.h + 16);
      fill(r * 0.5, g * 0.5, b * 0.6);
      beginShape();
      vertex(0, -h2 + 2);
      vertex(w2 - 2, 2);
      vertex(5, h2 - 2);
      vertex(0, h2);
      vertex(-5, h2 - 2);
      vertex(-w2 + 2, 2);
      endShape(CLOSE);
      fill(r, g, b);
      beginShape();
      vertex(0, -h2 + 1);
      vertex(w2 - 4, 1);
      vertex(3, h2 - 3);
      vertex(0, h2 - 1);
      vertex(-3, h2 - 3);
      vertex(-w2 + 4, 1);
      endShape(CLOSE);
      fill(160, 255, 235);
      ellipse(0, -2, 8, 10);
      fill(200, 255, 245);
      ellipse(0, -2, 4, 6);
      fill(110, 230, 200);
      triangle(-7, 4, 0, 14, 7, 4);
      fill(140, 255, 220, 80 + 70 * glow);
      triangle(-4, 6, 0, 10, 4, 6);
      stroke(40, 80, 70);
      strokeWeight(1);
      noFill();
      beginShape();
      vertex(0, -h2 + 2);
      vertex(w2 - 2, 2);
      vertex(5, h2 - 2);
      vertex(0, h2);
      vertex(-5, h2 - 2);
      vertex(-w2 + 2, 2);
      endShape(CLOSE);
      noStroke();
    } else if (this.type === 'drone') {
      fill(r, g, b, 60);
      ellipse(0, 0, this.w + 20, this.h + 20);
      fill(r * 0.5, g * 0.5, b * 0.6);
      ellipse(0, 0, this.w + 2, this.h + 2);
      fill(r, g, b);
      ellipse(0, 0, this.w - 2, this.h - 2);
      fill(230, 230, 255);
      ellipse(0, 0, 10, 10);
      fill(255, 255, 255);
      ellipse(0, 0, 5, 5);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TWO_PI + 0.8 + frameCount * 0.02;
        const x = 9 * cos(a), y = 9 * sin(a);
        fill(r * 0.6, g * 0.6, b);
        ellipse(x, y, 6, 6);
        fill(180 + 40 * glow, 180, 255, 180);
        ellipse(x, y, 3, 3);
      }
      stroke(60, 60, 90);
      strokeWeight(1);
      noFill();
      ellipse(0, 0, this.w - 2, this.h - 2);
      noStroke();
    } else if (this.type === 'cruiser') {
      fill(r, g, b, 45);
      ellipse(0, 0, this.w + 18, this.h + 14);
      fill(r * 0.45, g * 0.5, b * 0.55);
      beginShape();
      vertex(-w2 + 6, h2);
      vertex(-w2 + 12, 0);
      vertex(-w2 + 8, -h2 + 6);
      vertex(w2 - 8, -h2 + 6);
      vertex(w2 - 12, 0);
      vertex(w2 - 6, h2);
      vertex(0, h2 - 4);
      endShape(CLOSE);
      fill(r, g, b);
      beginShape();
      vertex(-w2 + 8, h2 - 2);
      vertex(-w2 + 14, 2);
      vertex(-w2 + 10, -h2 + 8);
      vertex(w2 - 10, -h2 + 8);
      vertex(w2 - 14, 2);
      vertex(w2 - 8, h2 - 2);
      vertex(0, h2 - 6);
      endShape(CLOSE);
      fill(170, 200, 255);
      ellipse(0, -4, 16, 14);
      fill(220, 235, 255);
      ellipse(0, -4, 8, 7);
      fill(110, 140, 230);
      rect(-w2 / 2 + 1, -h2 + 2, 8, 16);
      rect(w2 / 2 - 9, -h2 + 2, 8, 16);
      fill(180, 210, 255, 100 + 50 * glow);
      rect(-w2 / 2 + 3, -h2 + 4, 4, 12);
      rect(w2 / 2 - 7, -h2 + 4, 4, 12);
      fill(210, 230, 255);
      rect(-2.5, h2 / 2, 5, 8);
      stroke(50, 70, 100);
      strokeWeight(1);
      noFill();
      beginShape();
      vertex(-w2 + 8, h2 - 2);
      vertex(-w2 + 14, 2);
      vertex(-w2 + 10, -h2 + 8);
      vertex(w2 - 10, -h2 + 8);
      vertex(w2 - 14, 2);
      vertex(w2 - 8, h2 - 2);
      vertex(0, h2 - 6);
      endShape(CLOSE);
      noStroke();
    } else if (this.type === 'elite_purple') {
      fill(r, g, b, 45);
      ellipse(0, 0, this.w + 14, this.h + 12);
      fill(50, 60, 120);
      triangle(-w2 * 0.5, -h2 + 2, -w2 * 0.35, 2, -w2 * 0.2, -h2 + 6);
      triangle(w2 * 0.5, -h2 + 2, w2 * 0.35, 2, w2 * 0.2, -h2 + 6);
      fill(80, 100, 200);
      triangle(-w2 * 0.45, -h2 + 4, -w2 * 0.38, 0, -w2 * 0.25, -h2 + 4);
      triangle(w2 * 0.45, -h2 + 4, w2 * 0.38, 0, w2 * 0.25, -h2 + 4);
      fill(r * 0.6, g * 0.5, b);
      beginShape();
      vertex(0, -h2 + 6);
      vertex(w2 * 0.5, 4);
      vertex(w2 * 0.35, h2 - 4);
      vertex(0, h2);
      vertex(-w2 * 0.35, h2 - 4);
      vertex(-w2 * 0.5, 4);
      endShape(CLOSE);
      fill(r, g, b);
      beginShape();
      vertex(0, -h2 + 8);
      vertex(w2 * 0.4, 2);
      vertex(w2 * 0.28, h2 - 6);
      vertex(0, h2 - 2);
      vertex(-w2 * 0.28, h2 - 6);
      vertex(-w2 * 0.4, 2);
      endShape(CLOSE);
      fill(180, 120, 255, 180 + 40 * glow);
      ellipse(0, -h2 * 0.3, 6, 6);
      ellipse(0, 0, 6, 6);
      ellipse(0, h2 * 0.35, 6, 6);
      fill(220, 180, 255);
      ellipse(0, -h2 * 0.3, 3, 3);
      ellipse(0, 0, 3, 3);
      ellipse(0, h2 * 0.35, 3, 3);
      stroke(100, 60, 140);
      strokeWeight(1);
      noFill();
      beginShape();
      vertex(0, -h2 + 8);
      vertex(w2 * 0.4, 2);
      vertex(w2 * 0.28, h2 - 6);
      vertex(0, h2 - 2);
      vertex(-w2 * 0.28, h2 - 6);
      vertex(-w2 * 0.4, 2);
      endShape(CLOSE);
      noStroke();
    } else if (this.type === 'flamer') {
      // Flamer: distinct sub-unit — glowing orange, flame-nozzle, armored
      const pulse = 0.85 + 0.15 * sin(frameCount * 0.12 + this.phase);
      fill(255, 80, 20, 50);
      ellipse(0, 0, this.w + 20, this.h + 18);
      fill(80, 45, 30);
      beginShape();
      vertex(0, -h2 - 2);
      vertex(w2 - 2, 4);
      vertex(w2 * 0.7, h2 - 4);
      vertex(w2 * 0.3, h2 + 4);
      vertex(0, h2 - 2);
      vertex(-w2 * 0.3, h2 + 4);
      vertex(-w2 * 0.7, h2 - 4);
      vertex(-w2 + 2, 4);
      endShape(CLOSE);
      fill(120, 55, 35);
      beginShape();
      vertex(0, -h2 + 2);
      vertex(w2 - 6, 2);
      vertex(w2 * 0.6, h2 - 8);
      vertex(w2 * 0.25, h2);
      vertex(0, h2 - 4);
      vertex(-w2 * 0.25, h2);
      vertex(-w2 * 0.6, h2 - 8);
      vertex(-w2 + 6, 2);
      endShape(CLOSE);
      fill(255, 140, 60, 200 + 55 * pulse);
      beginShape();
      vertex(0, -h2 + 6);
      vertex(w2 - 10, 0);
      vertex(w2 * 0.5, h2 - 12);
      vertex(w2 * 0.2, h2 - 4);
      vertex(0, h2 - 8);
      vertex(-w2 * 0.2, h2 - 4);
      vertex(-w2 * 0.5, h2 - 12);
      vertex(-w2 + 10, 0);
      endShape(CLOSE);
      fill(255, 180, 90, 220);
      ellipse(0, -h2 * 0.4, 10, 8);
      fill(255, 220, 140);
      ellipse(0, -h2 * 0.4, 5, 4);
      // Nozzle (flame emitter)
      fill(40, 35, 30);
      rect(-6, h2 - 6, 12, 10);
      fill(60, 50, 45);
      rect(-5, h2 - 4, 10, 6);
      fill(255, 120, 50, 100 + 60 * glow);
      rect(-4, h2 - 2, 8, 4);
      fill(255, 200, 100, 140 + 50 * sin(frameCount * 0.2));
      rect(-3, h2, 6, 3);
      // Vents / armor lines
      stroke(180, 90, 50);
      strokeWeight(1);
      line(-w2 + 8, -4, -w2 + 14, 6);
      line(w2 - 14, 6, w2 - 8, -4);
      line(-w2 * 0.5, -h2 + 8, -w2 * 0.3, h2 - 10);
      line(w2 * 0.3, h2 - 10, w2 * 0.5, -h2 + 8);
      noStroke();
      fill(255, 200, 120, 80 + 40 * sin(frameCount * 0.15));
      ellipse(-w2 * 0.5, 0, 4, 4);
      ellipse(w2 * 0.5, 0, 4, 4);
    } else {
      fill(r, g, b, 50);
      ellipse(0, 0, this.w + 10, this.h + 10);
      fill(r * 0.5, g * 0.5, b * 0.5);
      beginShape();
      vertex(0, -h2 - 1);
      vertex(w2 + 1, 0);
      vertex(0, h2 + 1);
      vertex(-w2 - 1, 0);
      endShape(CLOSE);
      fill(r, g, b);
      beginShape();
      vertex(0, -h2);
      vertex(w2, 0);
      vertex(0, h2);
      vertex(-w2, 0);
      endShape(CLOSE);
      fill(255, 255, 210);
      ellipse(0, 0, 6, 6);
      stroke(60, 60, 50);
      strokeWeight(1);
      noFill();
      beginShape();
      vertex(0, -h2);
      vertex(w2, 0);
      vertex(0, h2);
      vertex(-w2, 0);
      endShape(CLOSE);
      noStroke();
    }
    pop();
    // HP bar for multi-HP
    if (this.maxHp > 1 && this.hp < this.maxHp) {
      const barW = 28;
      fill(30, 30, 35);
      rect(this.x - barW / 2 - 1, this.y - this.h / 2 - 12, barW + 2, 6);
      fill(80, 80, 90);
      rect(this.x - barW / 2, this.y - this.h / 2 - 11, barW, 4);
      fill(255, 100, 100);
      rect(this.x - barW / 2, this.y - this.h / 2 - 11, barW * (this.hp / this.maxHp), 4);
      fill(255, 180, 180);
      rect(this.x - barW / 2, this.y - this.h / 2 - 11, barW * (this.hp / this.maxHp) * 0.7, 2);
    }
  }
  hitbox() {
    return { x: this.x - this.w / 2 + 4, y: this.y - this.h / 2 + 4, w: this.w - 8, h: this.h - 8 };
  }
}

// ========== Power-ups ==========
// POWERUP_TYPES is defined in config section above.

class PowerUp {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.type = type;
    this.vy = 1.2;
    this.w = 28;
    this.h = 28;
    this.bob = random(TWO_PI);
  }
  update() {
    this.y += this.vy;
    this.bob += 0.06;
  }
  draw() {
    const [r, g, b] = POWERUP_TYPES[this.type] ? POWERUP_TYPES[this.type].color : [200, 200, 200];
    const sy = this.y + 4 * sin(this.bob);
    const pulse = 1 + 0.08 * sin(this.bob * 2);
    const glowAlpha = 80 + 50 * sin(this.bob * 1.5);
    const rot = this.bob * 0.4;
    push();
    translate(this.x, sy);
    noStroke();
    // Outer glow — layered
    for (let layer = 4; layer >= 1; layer--) {
      const size = (this.w / 2 + layer * 12) * pulse;
      fill(r, g, b, glowAlpha / (layer * 1.2));
      ellipse(0, 0, size * 2, size * 2);
    }
    // Hex frame
    fill(20, 20, 28, 220);
    beginShape();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TWO_PI + rot;
      vertex(18 * cos(a), 18 * sin(a));
    }
    endShape(CLOSE);
    stroke(r, g, b, 200);
    strokeWeight(2);
    noFill();
    beginShape();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TWO_PI + rot;
      vertex(18 * cos(a), 18 * sin(a));
    }
    endShape(CLOSE);
    noStroke();
    // Inner panel
    fill(35, 35, 48, 240);
    rect(-this.w / 2 * pulse + 2, -this.h / 2 * pulse + 2, this.w * pulse - 4, this.h * pulse - 4, 5);
    fill(r, g, b, 100);
    rect(-this.w / 2 * pulse + 4, -this.h / 2 * pulse + 4, this.w * pulse - 8, this.h * pulse - 8, 4);
    // Icon
    fill(255, 255, 255);
    if (this.type === 'spread') {
      stroke(255, 220, 150);
      strokeWeight(1.5);
      for (let i = -1; i <= 1; i++) {
        line(0, 5, i * 9, -9);
        line(0, 2, i * 6, -5);
      }
      noStroke();
    } else if (this.type === 'scatter') {
      noStroke();
      for (let i = 0; i < 9; i++) {
        const a = -0.7 + (i / 8) * 1.4;
        const dx = sin(a) * 8;
        const dy = -cos(a) * 8;
        fill(255, 200, 120, 255 - i * 20);
        circle(dx * 0.5, dy * 0.5, 3);
      }
    } else if (this.type === 'rapid') {
      for (let i = 0; i < 5; i++) {
        fill(255, 255, 255, 255 - i * 35);
        circle(-8 + i * 4, 0, 5);
      }
    } else if (this.type === 'heavy') {
      fill(220, 200, 255);
      rect(-7, -8, 14, 16, 2);
      fill(255, 255, 255);
      rect(-4, -5, 8, 10);
    } else if (this.type === 'heavy_missile') {
      fill(220, 200, 255);
      rect(-7, -8, 14, 16, 2);
      fill(255, 240, 200);
      ellipse(0, 0, 10, 12);
      fill(255, 255, 255);
      ellipse(0, 0, 4, 5);
    } else if (this.type === 'laser') {
      fill(180, 240, 255);
      rect(-2.5, -14, 5, 28);
      fill(220, 248, 255);
      rect(-1, -12, 2, 24);
      fill(255, 255, 255, 180 + 75 * sin(this.bob * 2));
      rect(-0.5, -10, 1, 20);
    } else if (this.type === 'missile') {
      fill(255, 230, 180);
      ellipse(0, 0, 12, 16);
      fill(255, 255, 255);
      ellipse(0, -5, 5, 7);
      fill(200, 180, 140);
      triangle(0, 4, -3, 8, 3, 8);
    } else if (this.type === 'pierce') {
      fill(120, 255, 230);
      rect(-2, -12, 4, 24);
      fill(200, 255, 245);
      rect(-0.5, -10, 1, 20);
    } else if (this.type === 'plasma') {
      fill(255, 150, 220, 180);
      ellipse(0, 0, 18, 18);
      fill(255, 200, 235, 220);
      ellipse(0, 0, 12, 12);
      fill(255, 255, 255);
      ellipse(0, 0, 6, 6);
    } else if (this.type === 'broadside') {
      stroke(255, 230, 150);
      strokeWeight(2);
      line(-10, 0, -2, 0);
      line(2, 0, 10, 0);
      line(0, 2, 0, -10);
      noStroke();
      fill(255, 255, 255);
      circle(-6, 0, 4);
      circle(6, 0, 4);
      circle(0, -5, 4);
    } else if (this.type === 'life') {
      fill(255, 120, 140);
      beginShape();
      vertex(0, -10);
      vertex(8, 8);
      vertex(0, 4);
      vertex(-8, 8);
      endShape(CLOSE);
      fill(255, 200, 210);
      beginShape();
      vertex(0, -6);
      vertex(5, 4);
      vertex(0, 2);
      vertex(-5, 4);
      endShape(CLOSE);
    } else if (this.type === 'bomb') {
      fill(255, 180, 160);
      ellipse(0, 0, 16, 16);
      fill(80, 50, 45);
      beginShape();
      vertex(0, -7);
      vertex(5, 3);
      vertex(2.5, 7);
      vertex(-2.5, 7);
      vertex(-5, 3);
      endShape(CLOSE);
      fill(255, 100, 80);
      ellipse(0, 0, 6, 6);
      fill(255, 200, 180);
      ellipse(0, 0, 3, 3);
    } else {
      fill(100, 200, 255);
      beginShape();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TWO_PI - HALF_PI;
        vertex(10 * cos(a), 10 * sin(a));
      }
      endShape(CLOSE);
      fill(180, 230, 255);
      beginShape();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TWO_PI - HALF_PI;
        vertex(6 * cos(a), 6 * sin(a));
      }
      endShape(CLOSE);
    }
    pop();
  }
  hitbox() {
    return { x: this.x - this.w / 2 + 4, y: this.y - this.h / 2 + 4, w: this.w - 8, h: this.h - 8 };
  }
}

function spawnPowerUp(x, y, typeOverride) {
  const type = typeOverride || PICKUP_TYPES_ALL[floor(random(PICKUP_TYPES_ALL.length))];
  powerups.push(new PowerUp(x, y, type));
}

function useBomb() {
  if (!player || player.bombs <= 0) return;
  if (!cheatMode) player.bombs--;
  bombCooldown = 45;
  bombFlashUntil = frameCount + 35;
  shake = 38;
  sfxBomb();
  // Big nuke explosion in center
  spawnNukeExplosion(W / 2, H / 2);
  // Secondary explosions across screen
  for (let i = 0; i < 18; i++) {
    spawnExplosion(
      W / 2 + random(-W * 0.4, W * 0.4),
      H / 2 + random(-H * 0.3, H * 0.3),
      color(255, 200, 120),
      10 + floor(random(6))
    );
  }
  // Kill all enemies, give score, and drop power-ups where they died
  let bossAddsKilled = 0;
  enemies.forEach(e => {
    if (e.isBossAdd) bossAddsKilled++;
    score += e.score;
    spawnExplosion(e.x, e.y, color(e.color[0], e.color[1], e.color[2]), 14);
    if (random(1) < 0.85) spawnPowerUp(e.x + random(-12, 12), e.y, randomDrop('enemy'));
  });
  if (boss && boss.forceFieldOn && bossAddsKilled > 0) {
    boss.forceFieldAddCount = max(0, boss.forceFieldAddCount - bossAddsKilled);
    if (boss.forceFieldAddCount <= 0 && !boss.isBoss2) {
      boss.forceFieldOn = false;
      bossMessageText = 'Barrier down!';
      bossMessageUntil = frameCount + BOSS_MESSAGE_DURATION_DOWN;
      sfxBarrierDown();
    }
  }
  enemies = [];
  enemyBullets = [];
  // Damage boss and mini-boss
  if (miniBoss) {
    applyMiniBossDamage(miniBoss, 25);
    spawnExplosion(miniBoss.x, miniBoss.y, color(255, 120, 100), 20);
    if (miniBoss.hp <= 0) {
      const mx = miniBoss.x, my = miniBoss.y;
      score += miniBoss.score;
      player.bombs = min(MAX_BOMBS, player.bombs + 1);
      miniBoss = null;
      spawnBigExplosion(mx, my, color(255, 100, 120));
      spawnPowerUp(mx + random(-20, 20), my, randomDrop('miniboss'));
    }
  }
  if (boss) {
    const dmg = max(1, floor(boss.maxHp * 0.25));
    applyBossDamage(boss, dmg);
    spawnExplosion(boss.x, boss.y, color(255, 150, 80), 25);
    if (boss.hp <= 0) {
      const bx = boss.x, by = boss.y, bscore = boss.score;
      hitStopUntil = frameCount + BOSS_HIT_STOP_FRAMES;
      shake = 28;
      score += bscore;
      boss = null;
      spawnBigExplosion(bx, by, color(180, 100, 255));
      for (let k = 0; k < 3; k++) spawnPowerUp(bx + random(-30, 30), by, randomDrop('boss'));
    }
  }
  // Clear asteroids in center area
  for (let i = asteroids.length - 1; i >= 0; i--) {
    if (dist(asteroids[i].x, asteroids[i].y, W/2, H/2) < 250) {
      spawnExplosion(asteroids[i].x, asteroids[i].y, color(180, 160, 120), 8);
      asteroids.splice(i, 1);
    }
  }
}

// ========== Boss ==========
class Boss {
  constructor() {
    this.w = 120;
    this.h = 80;
    this.x = W / 2;
    this.y = -this.h - 20;
    this.vy = 0.4;
    this.hp = 120 + wave * 32;
    this.maxHp = this.hp;
    this.shieldHp = floor(this.maxHp * 0.3);
    this.maxShieldHp = this.shieldHp;
    this.score = 1500 + wave * 500;
    this.phase = 0;
    this.shootCooldown = 0;
    this.entered = false;
    this.hitFlashUntil = 0;
    // First boss (wave 10): red, huge lasers 5s on / 7s cooldown
    this.isFirstBoss = (wave === BOSS_WAVE_INTERVAL);
    this.laserFiringEnd = 0;
    this.laserChargeEnd = 0; // 1s charge before beams fire
    this.laserCooldownUntil = this.isFirstBoss ? frameCount + 120 : 0; // 2s before first laser
    // Mid-boss force field at 50% HP: no damage, no attacks until adds are cleared
    this.forceFieldOn = false;
    this.forceFieldTriggered = false;
    this.forceFieldAddCount = 0;
  }
  update() {
    if (!this.entered) {
      this.y += this.vy;
      if (this.y > 90) {
        this.y = 90;
        this.entered = true;
      }
    } else {
      this.phase += 0.02;
      this.x = W / 2 + 120 * sin(this.phase);
      this.x = constrain(this.x, this.w / 2 + 15, W - this.w / 2 - 15);
      this.y = 90 + 18 * sin(this.phase * 1.3);
      this.y = constrain(this.y, 55, 125);
    }
    // During force field: boss does not shoot or use laser
    if (!this.forceFieldOn) {
      // First boss: charge (1s) then laser (5s), then cooldown (7s); no main cannon during charge or laser
      if (this.isFirstBoss && this.entered) {
        if (this.laserFiringEnd > 0 && frameCount >= this.laserFiringEnd) {
          this.laserFiringEnd = 0;
          this.laserChargeEnd = 0;
          this.laserCooldownUntil = frameCount + BOSS_LASER_COOLDOWN;
        }
        if (this.laserChargeEnd > 0 && frameCount >= this.laserChargeEnd) {
          this.laserChargeEnd = 0;
          this.laserFiringEnd = frameCount + BOSS_LASER_DURATION;
        }
        if (this.laserFiringEnd === 0 && this.laserChargeEnd === 0 && frameCount >= this.laserCooldownUntil) {
          this.laserChargeEnd = frameCount + BOSS_LASER_CHARGE; // 1s telegraph
        }
      }
      const laserCharging = this.isFirstBoss && this.laserChargeEnd > 0 && frameCount < this.laserChargeEnd;
      const laserActive = this.isFirstBoss && this.laserFiringEnd > 0 && frameCount < this.laserFiringEnd;
      this.shootCooldown--;
      if (this.entered && this.shootCooldown <= 0 && !laserActive && !laserCharging) {
        this.shootCooldown = 25;
        enemyBullets.push(new Bullet(this.x - 25, this.y + 20, -0.5, ENEMY_BULLET_SPEED, false, 1, false, false, 'boss'));
        enemyBullets.push(new Bullet(this.x + 25, this.y + 20, 0.5, ENEMY_BULLET_SPEED, false, 1, false, false, 'boss'));
        enemyBullets.push(new Bullet(this.x, this.y + this.h / 2, 0, ENEMY_BULLET_SPEED * 1.2, false, 1, false, false, 'boss'));
      }
    }
  }
  draw() {
    const sx = this.x + random(-shake, shake);
    const sy = this.y + random(-shake, shake);
    const w2 = this.w / 2, h2 = this.h / 2;
    const pulse = 0.7 + 0.3 * sin(frameCount * 0.08 + this.phase * 2);
    const cannonGlow = 0.6 + 0.4 * sin(frameCount * 0.15);
    const redBoss = this.isFirstBoss;
    const hitFlash = this.hitFlashUntil > 0 && frameCount < this.hitFlashUntil;
    push();
    translate(sx, sy);
    noStroke();
    // Rear glow — warm (red boss) or cyan (later bosses)
    if (redBoss) {
      fill(255, 100, 50, 35);
      ellipse(0, 0, this.w + 50, this.h + 40);
      fill(255, 160, 80, 22);
      ellipse(0, 0, this.w + 30, this.h + 24);
    } else {
      fill(60, 160, 255, 40);
      ellipse(0, 0, this.w + 50, this.h + 40);
      fill(120, 200, 255, 28);
      ellipse(0, 0, this.w + 30, this.h + 24);
    }
    // Shadow hull — blue-gray or red-gray base
    fill(redBoss ? 72 : 38, redBoss ? 40 : 48, redBoss ? 48 : 72);
    beginShape();
    vertex(0, -h2 + 8);
    vertex(w2 - 8, 4);
    vertex(w2 / 2.5, h2 - 4);
    vertex(0, h2 + 2);
    vertex(-w2 / 2.5, h2 - 4);
    vertex(-w2 + 8, 4);
    endShape(CLOSE);
    // Armor plates — brighter layer
    fill(redBoss ? 100 : 52, redBoss ? 55 : 62, redBoss ? 65 : 88);
    beginShape();
    vertex(0, -h2 + 10);
    vertex(w2 - 10, 0);
    vertex(w2 / 3, h2 - 5);
    vertex(0, h2);
    vertex(-w2 / 3, h2 - 5);
    vertex(-w2 + 10, 0);
    endShape(CLOSE);
    // Mid hull — top layer
    fill(redBoss ? 140 : 68, redBoss ? 70 : 82, redBoss ? 85 : 110);
    beginShape();
    vertex(0, -h2 + 12);
    vertex(w2 - 14, 2);
    vertex(w2 / 3 - 4, h2 - 8);
    vertex(0, h2 - 2);
    vertex(-w2 / 3 + 4, h2 - 8);
    vertex(-w2 + 14, 2);
    endShape(CLOSE);
    // Center deck
    fill(redBoss ? 160 : 85, redBoss ? 90 : 110, redBoss ? 100 : 160);
    rect(-w2 / 2.2, -h2 / 2.2, w2 * 1.1, h2 * 1.1, 6);
    // Core housing — bright with teal outer ring (non-red) or red-pink (red boss)
    fill(redBoss ? 180 : 100, redBoss ? 80 : 70, redBoss ? 100 : 120);
    ellipse(0, 0, 32, 36);
    fill(redBoss ? 240 : 140, redBoss ? 100 : 100, redBoss ? 130 : 150);
    ellipse(0, 0, 26, 30);
    fill(redBoss ? 255 : 200, redBoss ? 140 : 150, redBoss ? 160 : 255, 200 + 55 * pulse);
    ellipse(0, 0, 18, 22);
    fill(redBoss ? 255 : 255, redBoss ? 200 : 220, redBoss ? 210 : 255, 150 + 80 * pulse);
    ellipse(0, 0, 10, 12);
    noFill();
    stroke(redBoss ? 255 : 120, redBoss ? 120 : 200, redBoss ? 140 : 255, 70);
    strokeWeight(2);
    ellipse(0, 0, 30, 34);
    noStroke();
    // Vent lines — with subtle glow
    fill(redBoss ? 90 : 55, redBoss ? 50 : 65, redBoss ? 60 : 95);
    for (let i = -1; i <= 1; i += 2) {
      rect(i * (w2 / 2 + 4), -h2 / 2, 4, h2);
      rect(i * (w2 / 2 - 8), -h2 / 3, 3, h2 * 0.6);
    }
    fill(redBoss ? 255 : 80, redBoss ? 100 : 180, redBoss ? 120 : 220, 45);
    for (let i = -1; i <= 1; i += 2) {
      rect(i * (w2 / 2 + 5), -h2 / 2 + 2, 2, h2 - 4);
      rect(i * (w2 / 2 - 7), -h2 / 3 + 2, 1, h2 * 0.6 - 4);
    }
    // Cannon housings — distinct launcher color (amber/red) + bright barrel
    fill(redBoss ? 200 : 220, redBoss ? 100 : 140, redBoss ? 80 : 80);
    rect(-w2 - 8, -14, 18, 32);
    rect(w2 - 10, -14, 18, 32);
    fill(redBoss ? 255 : 255, redBoss ? 160 : 200, redBoss ? 120 : 120);
    rect(-w2 - 5, -12, 14, 28);
    rect(w2 - 7, -12, 14, 28);
    fill(redBoss ? 255 : 255, redBoss ? 80 : 180, redBoss ? 100 : 200, 180 + 75 * cannonGlow);
    rect(-w2 - 2, 2, 8, 16);
    rect(w2 - 4, 2, 8, 16);
    fill(redBoss ? 255 : 255, redBoss ? 180 : 220, redBoss ? 200 : 240, 140);
    rect(-w2, 4, 4, 12);
    rect(w2 - 2, 4, 4, 12);
    // Wing tips — brighter with small light
    fill(redBoss ? 110 : 78, redBoss ? 65 : 95, redBoss ? 75 : 130);
    beginShape();
    vertex(-w2 + 6, -h2 + 4);
    vertex(-w2 + 18, -8);
    vertex(-w2 + 10, h2 - 6);
    vertex(-w2 + 2, h2 - 2);
    endShape(CLOSE);
    beginShape();
    vertex(w2 - 6, -h2 + 4);
    vertex(w2 - 18, -8);
    vertex(w2 - 10, h2 - 6);
    vertex(w2 - 2, h2 - 2);
    endShape(CLOSE);
    fill(redBoss ? 255 : 140, redBoss ? 180 : 200, redBoss ? 200 : 255, 120 + 60 * pulse);
    ellipse(-w2 + 10, 0, 6, 6);
    ellipse(w2 - 10, 0, 6, 6);
    // Outline — brighter edge
    stroke(redBoss ? 200 : 100, redBoss ? 100 : 140, redBoss ? 120 : 200, 100);
    strokeWeight(2);
    noFill();
    beginShape();
    vertex(0, -h2 + 10);
    vertex(w2 - 10, 0);
    vertex(w2 / 3, h2 - 5);
    vertex(0, h2);
    vertex(-w2 / 3, h2 - 5);
    vertex(-w2 + 10, 0);
    endShape(CLOSE);
    noStroke();
    if (hitFlash) {
      fill(255, 255, 255, 90);
      ellipse(0, 0, this.w * 0.9, this.h * 0.9);
    }
    if (this.shieldHp > 0) {
      const shieldAlpha = 70 + 50 * sin(frameCount * 0.1);
      noFill();
      stroke(redBoss ? 255 : 100, redBoss ? 150 : 200, redBoss ? 180 : 255, shieldAlpha);
      strokeWeight(3);
      ellipse(0, 0, this.w + 25, this.h + 20);
      stroke(redBoss ? 255 : 160, redBoss ? 200 : 230, redBoss ? 210 : 255, shieldAlpha * 0.7);
      strokeWeight(1);
      ellipse(0, 0, this.w + 28, this.h + 23);
      noStroke();
    }
    if (this.forceFieldOn) {
      noStroke();
      fill(60, 180, 255, 50 + 30 * sin(frameCount * 0.12));
      ellipse(0, 0, this.w + 55, this.h + 45);
      fill(100, 210, 255, 30 + 20 * sin(frameCount * 0.1));
      ellipse(0, 0, this.w + 45, this.h + 35);
      noFill();
      stroke(120, 230, 255, 100 + 55 * sin(frameCount * 0.08));
      strokeWeight(2);
      ellipse(0, 0, this.w + 50, this.h + 40);
      noStroke();
    }
    pop();
    // First boss: laser charge-up (1s telegraph) — warm red, not during force field
    const laserCharging = !this.forceFieldOn && this.isFirstBoss && this.laserChargeEnd > 0 && frameCount < this.laserChargeEnd;
    if (laserCharging) {
      const topY = this.y + this.h / 2;
      const t = 1 - (this.laserChargeEnd - frameCount) / BOSS_LASER_CHARGE; // 0 -> 1 over charge
      noStroke();
      for (let side = -1; side <= 1; side += 2) {
        const cx = this.x + side * 32;
        fill(255, 45, 50, 35 + 45 * t);
        rect(cx - 14, topY, 28, (H - topY + 20) * t);
        fill(255, 80, 60, 50 + 70 * t * (0.7 + 0.3 * sin(frameCount * 0.25)));
        rect(cx - 6, topY, 12, (H - topY + 20) * t * 0.8);
      }
    }
    // First boss: full laser beams — intense red-orange, bright glow
    const laserOn = !this.forceFieldOn && this.isFirstBoss && this.laserFiringEnd > 0 && frameCount < this.laserFiringEnd;
    if (laserOn) {
      const beamW = 28;
      const topY = this.y + this.h / 2;
      const leftX = this.x - 32;
      const rightX = this.x + 32;
      noStroke();
      for (let side = -1; side <= 1; side += 2) {
        const cx = side < 0 ? leftX : rightX;
        fill(255, 50, 30, 70);
        rect(cx - beamW / 2, topY, beamW, H - topY + 20);
        fill(255, 90, 40, 130);
        rect(cx - beamW / 4, topY, beamW / 2, H - topY + 20);
        fill(255, 180, 100, 180 + 75 * sin(frameCount * 0.2));
        rect(cx - 4, topY, 8, H - topY + 20);
        fill(255, 220, 160, 120 + 80 * sin(frameCount * 0.15));
        rect(cx - 2, topY, 4, H - topY + 20);
      }
    }
    // HP bar — commercial style
    const barW = 220;
    const barY = 24;
    fill(0, 0, 0, 180);
    rect(W / 2 - barW / 2 - 4, barY - 4, barW + 8, 22, 6);
    fill(40, 35, 50);
    rect(W / 2 - barW / 2, barY, barW, 14, 4);
    fill(180, 50, 70);
    rect(W / 2 - barW / 2, barY, barW * (this.hp / this.maxHp), 14, 4);
    fill(255, 100, 120);
    rect(W / 2 - barW / 2, barY, barW * (this.hp / this.maxHp) * 0.85, 10, 2);
    fill(255);
    textSize(16);
    textStyle(BOLD);
    text('BOSS', W / 2, barY - 14);
    textStyle(NORMAL);
  }
  hitbox() {
    return { x: this.x - this.w / 2 + 15, y: this.y - this.h / 2 + 10, w: this.w - 30, h: this.h - 20 };
  }
}

// ========== Boss 2 (Leviathan: 3x size, sits back, rocket launchers, phased fight) ==========
class Boss2 {
  constructor() {
    this.isBoss2 = true;
    this.w = 360;   // 3x boss 1 (120)
    this.h = 240;   // 3x boss 1 (80)
    this.x = W / 2;
    this.y = 130;   // sits back in upper third of screen
    this.phase = 0;
    this.entered = true;
    this.score = 5000;
    this.hitFlashUntil = 0;
    this.shootCooldown = 0;
    this.leftRocketCooldown = 0;
    this.rightRocketCooldown = 0;
    this.mainCannonCooldown = 0;
    this.shieldHp = 400;
    this.maxShieldHp = 400;
    this.shieldUp = true;
    this.leftRocketHp = 80;
    this.leftRocketMaxHp = 80;
    this.rightRocketHp = 80;
    this.rightRocketMaxHp = 80;
    this.leftRocketDead = false;
    this.rightRocketDead = false;
    this.leftRocketFlashUntil = 0;
    this.rightRocketFlashUntil = 0;
    this.hp = 750;
    this.maxHp = 750;
    this.forceFieldOn = false;
    this.forceFieldTriggered = false;
    this.forceFieldAddCount = 0;
    this.boss2AddPhaseEnd = 0;
    this.boss2AddLastSpawn = 0;
    this.boss2FlyingOff = false;
    this.boss2FlyingBack = false;
    this.laserChargeEnd = 0;
    this.laserFiringEnd = 0;
    this.laserCooldownUntil = 0;
  }
  leftRocketHitbox() {
    const rx = this.x - this.w / 2 + 54;
    const ry = this.y - 12;
    return { x: rx - 27, y: ry - 15, w: 54, h: 48 };
  }
  rightRocketHitbox() {
    const rx = this.x + this.w / 2 - 54;
    const ry = this.y - 12;
    return { x: rx - 27, y: ry - 15, w: 54, h: 48 };
  }
  mainHitbox() {
    return { x: this.x - 72, y: this.y - this.h / 2 + 24, w: 144, h: this.h - 72 };
  }
  hitbox() {
    return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h };
  }
  getHitTarget(bullet) {
    // Invulnerable during assault (boss has flown off screen)
    if (this.forceFieldOn && this.y < -this.h - 5) return null;
    const bh = bullet.hitbox();
    if (this.shieldUp) {
      if (hitTest(bh, this.hitbox())) return 'shield';
      return null;
    }
    if (!this.leftRocketDead && hitTest(bh, this.leftRocketHitbox())) return 'leftRocket';
    if (!this.rightRocketDead && hitTest(bh, this.rightRocketHitbox())) return 'rightRocket';
    if (this.leftRocketDead && this.rightRocketDead && hitTest(bh, this.mainHitbox())) return 'main';
    return null;
  }
  applyDamage(target, d) {
    this.hitFlashUntil = frameCount + BOSS_HIT_FLASH_DURATION;
    if (target === 'shield') {
      this.shieldHp -= d;
      if (this.shieldHp <= 0) {
        this.shieldHp = 0;
        this.shieldUp = false;
        bossMessageText = 'Shield down! Destroy the rocket launchers!';
        bossMessageUntil = frameCount + BOSS_MESSAGE_DURATION_DOWN;
        sfxBarrierDown();
      }
    } else if (target === 'leftRocket') {
      this.leftRocketFlashUntil = frameCount + BOSS_HIT_FLASH_DURATION;
      this.leftRocketHp -= d;
      if (this.leftRocketHp <= 0) {
        this.leftRocketHp = 0;
        this.leftRocketDead = true;
        spawnBigExplosion(this.x - this.w / 2 + 54, this.y - 12, color(255, 80, 60));
        if (!this.rightRocketDead) {
          this.shieldUp = true;
          this.shieldHp = this.maxShieldHp;
          bossMessageText = 'Barrier active!';
          bossMessageUntil = frameCount + BOSS_MESSAGE_DURATION;
          sfxBarrierUp();
        }
      }
    } else if (target === 'rightRocket') {
      this.rightRocketFlashUntil = frameCount + BOSS_HIT_FLASH_DURATION;
      this.rightRocketHp -= d;
      if (this.rightRocketHp <= 0) {
        this.rightRocketHp = 0;
        this.rightRocketDead = true;
        spawnBigExplosion(this.x + this.w / 2 - 54, this.y - 12, color(255, 80, 60));
        if (!this.leftRocketDead) {
          this.shieldUp = true;
          this.shieldHp = this.maxShieldHp;
          bossMessageText = 'Barrier active!';
          bossMessageUntil = frameCount + BOSS_MESSAGE_DURATION;
          sfxBarrierUp();
        }
      }
    } else if (target === 'main') {
      this.hp -= d;
      for (let i = 0; i < 6; i++) {
        const a = random(TWO_PI);
        particles.push(new Particle(this.x + random(-50, 50), this.y + random(-40, 40), cos(a) * 2, sin(a) * 2, color(255, 100, 80), 20 + floor(random(12)), 4));
      }
      if (this.hp <= this.maxHp * 0.5 && !this.forceFieldTriggered) {
        this.forceFieldTriggered = true;
        this.forceFieldOn = true;
        this.boss2AddPhaseEnd = frameCount + BOSS2_ADD_PHASE_DURATION;
        this.boss2AddLastSpawn = frameCount - BOSS2_ADD_SPAWN_INTERVAL;
        this.boss2FlyingOff = true;
        this.forceFieldAddCount = 0;
        bossMessageText = 'Barrier active! Survive the assault!';
        bossMessageUntil = frameCount + BOSS_MESSAGE_DURATION;
        sfxBarrierUp();
      }
    }
  }
  isDead() {
    return this.leftRocketDead && this.rightRocketDead && this.hp <= 0;
  }
  update() {
    const onScreen = this.y > -this.h - 20;

    if (this.boss2FlyingOff) {
      this.y -= 2.2;
      if (this.y <= -this.h - 50) this.boss2FlyingOff = false;
    } else if (this.boss2FlyingBack) {
      this.y += 1.8;
      if (this.y >= 128) {
        this.y = 130;
        this.boss2FlyingBack = false;
        bossMessageText = 'Barrier down!';
        bossMessageUntil = frameCount + BOSS_MESSAGE_DURATION_DOWN;
        sfxBarrierDown();
      }
    } else {
      this.phase += 0.012;
      this.x = W / 2 + 50 * sin(this.phase);
      this.x = constrain(this.x, this.w / 2, W - this.w / 2);
      this.y = 130 + 12 * sin(this.phase * 1.2);
      this.y = constrain(this.y, 100, 165);
    }

    if (this.forceFieldOn && !this.boss2FlyingOff && frameCount >= this.boss2AddLastSpawn + BOSS2_ADD_SPAWN_INTERVAL && frameCount < this.boss2AddPhaseEnd) {
      this.boss2AddLastSpawn = frameCount;
      const template = WAVE_TEMPLATES[floor(random(WAVE_TEMPLATES.length))];
      const chunk = template.chunks[floor(random(template.chunks.length))];
      const BOSS2_ASSAULT_SPEED = 2.5;
      for (const f of chunk.formations) {
        const count = min(f.count, 5 + floor(random(3)));
        const group = buildFormation(f.shape, f.type, count, 0, f.spacing || 4);
        const baseMult = (f.speedMult != null) ? f.speedMult : (1.2 + random(0.6));
        const speedOverride = baseMult * BOSS2_ASSAULT_SPEED;
        for (const e of group) {
          enemies.push(new Enemy(e.type, e.x, -40 - random(30), speedOverride, true));
          this.forceFieldAddCount++;
        }
      }
    }
    // Boss returns only after assault timer is over AND all assault ships are destroyed
    if (this.forceFieldOn && this.forceFieldAddCount <= 0 && frameCount >= this.boss2AddPhaseEnd) {
      this.forceFieldOn = false;
      this.boss2FlyingBack = true;
    }

    if (this.leftRocketCooldown > 0) this.leftRocketCooldown--;
    if (this.rightRocketCooldown > 0) this.rightRocketCooldown--;
    if (this.mainCannonCooldown > 0) this.mainCannonCooldown--;

    if (!this.forceFieldOn && onScreen) {
      const bothRocketsDead = this.leftRocketDead && this.rightRocketDead;
      const beamCharging = bothRocketsDead && this.laserChargeEnd > 0 && frameCount < this.laserChargeEnd;
      const beamFiring = bothRocketsDead && this.laserFiringEnd > 0 && frameCount < this.laserFiringEnd;

      if (bothRocketsDead) {
        if (this.laserFiringEnd > 0 && frameCount >= this.laserFiringEnd) {
          this.laserFiringEnd = 0;
          this.laserChargeEnd = 0;
          this.laserCooldownUntil = frameCount + BOSS2_BEAM_COOLDOWN;
        }
        if (this.laserChargeEnd > 0 && frameCount >= this.laserChargeEnd) {
          this.laserChargeEnd = 0;
          this.laserFiringEnd = frameCount + BOSS2_BEAM_DURATION;
        }
        if (this.laserFiringEnd === 0 && this.laserChargeEnd === 0 && frameCount >= this.laserCooldownUntil) {
          this.laserChargeEnd = frameCount + BOSS2_BEAM_CHARGE;
        }
      }

      if (!beamCharging && !beamFiring) {
        if (this.shieldUp || (!this.leftRocketDead || !this.rightRocketDead)) {
          if (!this.leftRocketDead && this.leftRocketCooldown <= 0) {
            this.leftRocketCooldown = 50 + floor(random(30));
            const lx = this.x - this.w / 2 + 54;
            const ly = this.y - 12;
            const dx = (player ? player.x - lx : 0) + random(-40, 40);
            const dy = (player ? player.y - ly : H) + random(-30, 30);
            const mag = sqrt(dx * dx + dy * dy) || 1;
            enemyBullets.push(new Bullet(lx, ly, (dx / mag) * 2, (dy / mag) * 2, false, 1, false, true, 'boss'));
          }
          if (!this.rightRocketDead && this.rightRocketCooldown <= 0) {
            this.rightRocketCooldown = 50 + floor(random(30));
            const rx = this.x + this.w / 2 - 54;
            const ry = this.y - 12;
            const dx = (player ? player.x - rx : 0) + random(-40, 40);
            const dy = (player ? player.y - ry : H) + random(-30, 30);
            const mag = sqrt(dx * dx + dy * dy) || 1;
            enemyBullets.push(new Bullet(rx, ry, (dx / mag) * 2, (dy / mag) * 2, false, 1, false, true, 'boss'));
          }
        }
        if (bothRocketsDead && this.mainCannonCooldown <= 0) {
          this.mainCannonCooldown = 35;
          const cy = this.y + this.h / 2 - 24;
          enemyBullets.push(new Bullet(this.x - 36, cy, -0.6, ENEMY_BULLET_SPEED, false, 1, false, false, 'boss'));
          enemyBullets.push(new Bullet(this.x + 36, cy, 0.6, ENEMY_BULLET_SPEED, false, 1, false, false, 'boss'));
          enemyBullets.push(new Bullet(this.x, cy, 0, ENEMY_BULLET_SPEED * 1.1, false, 1, false, false, 'boss'));
        }
      }
    }
  }
  draw() {
    if (this.y < -this.h - 10) return;
    const sx = this.x + random(-shake, shake);
    const sy = this.y + random(-shake, shake);
    const w2 = this.w / 2;
    const h2 = this.h / 2;
    const t = frameCount * 0.04 + this.phase;
    const pulse = 0.75 + 0.25 * sin(t);
    const hitFlash = this.hitFlashUntil > 0 && frameCount < this.hitFlashUntil;
    const beamCharging = this.leftRocketDead && this.rightRocketDead && this.laserChargeEnd > 0 && frameCount < this.laserChargeEnd;
    const beamFiring = this.leftRocketDead && this.rightRocketDead && this.laserFiringEnd > 0 && frameCount < this.laserFiringEnd;

    const beamBottom = this.y - h2;
    const beamH = beamBottom;
    if (beamCharging) {
      const chargeT = 1 - (this.laserChargeEnd - frameCount) / BOSS2_BEAM_CHARGE;
      noStroke();
      fill(255, 80, 60, 30 + 40 * chargeT);
      rect(this.x - 14, 0, 28, beamH * chargeT);
      fill(255, 120, 90, 50 + 60 * chargeT * (0.8 + 0.2 * sin(frameCount * 0.2)));
      rect(this.x - 8, 0, 16, beamH * chargeT * 0.95);
    }
    if (beamFiring) {
      noStroke();
      fill(255, 60, 80, 50);
      rect(this.x - 14, 0, 28, beamH);
      fill(255, 100, 120, 90);
      rect(this.x - 8, 0, 16, beamH);
      fill(255, 180, 140, 140 + 80 * sin(frameCount * 0.15));
      rect(this.x - 4, 0, 8, beamH);
    }

    push();
    translate(sx, sy);
    noStroke();

    // ——— Shield: bright cyan-blue glow ———
    if (this.shieldUp) {
      const ow = this.w + 48;
      const oh = this.h + 36;
      for (let i = 5; i >= 0; i--) {
        const a = 25 + 50 * (1 - i / 5) + 30 * sin(frameCount * 0.06 + i * 0.5);
        fill(60, 180, 255, a);
        ellipse(0, 0, ow + i * 12, oh + i * 10);
      }
      fill(100, 200, 255, 45 + 25 * sin(frameCount * 0.08));
      ellipse(0, 0, ow, oh);
      fill(160, 230, 255, 35 + 20 * sin(frameCount * 0.1));
      ellipse(0, 0, ow - 20, oh - 16);
    }

    // ——— Rear glow: warm engine wash (amber/orange) ———
    fill(255, 120, 50, 35);
    ellipse(0, h2 + 15, this.w + 50, 70);
    fill(255, 180, 80, 25);
    ellipse(0, h2 + 8, this.w + 28, 45);
    fill(255, 220, 140, 12);
    ellipse(0, h2 + 5, this.w, 30);

    // ——— Primary hull: dark blue-gray base with subtle teal tint ———
    fill(38, 48, 72);
    beginShape();
    vertex(0, -h2 + 18);
    vertex(w2 - 24, 12);
    vertex(w2 - 58, h2 - 22);
    vertex(0, h2 + 6);
    vertex(-w2 + 58, h2 - 22);
    vertex(-w2 + 24, 12);
    endShape(CLOSE);
    // Secondary armor — lighter blue-gray
    fill(52, 62, 88);
    beginShape();
    vertex(0, -h2 + 24);
    vertex(w2 - 34, 8);
    vertex(w2 - 48, h2 - 38);
    vertex(0, h2 - 4);
    vertex(-w2 + 48, h2 - 38);
    vertex(-w2 + 34, 8);
    endShape(CLOSE);
    // Tertiary / raised plates — brighter edge
    fill(68, 82, 110);
    beginShape();
    vertex(0, -h2 + 30);
    vertex(w2 - 42, 2);
    vertex(w2 - 38, h2 - 50);
    vertex(0, h2 - 12);
    vertex(-w2 + 38, h2 - 50);
    vertex(-w2 + 42, 2);
    endShape(CLOSE);
    // Hull edge highlight (thin bright line)
    noFill();
    stroke(100, 140, 200, 80);
    strokeWeight(1);
    beginShape();
    vertex(0, -h2 + 18);
    vertex(w2 - 24, 12);
    vertex(w2 - 58, h2 - 22);
    vertex(0, h2 + 6);
    vertex(-w2 + 58, h2 - 22);
    vertex(-w2 + 24, 12);
    endShape(CLOSE);
    noStroke();

    // ——— Center spine / keel: teal accent strip ———
    fill(45, 58, 82);
    rect(-18, -h2 + 20, 36, this.h - 20);
    fill(55, 75, 105);
    rect(-12, -h2 + 28, 24, this.h - 36);
    fill(70, 160, 200, 60 + 40 * sin(t * 0.5));
    rect(-8, -h2 + 32, 16, this.h - 44);
    // Deck plating strips
    for (let i = -1; i <= 1; i += 2) {
      fill(58, 70, 95);
      beginShape();
      vertex(i * 22, -h2 + 35);
      vertex(i * (w2 - 20), 0);
      vertex(i * (w2 - 35), h2 - 25);
      vertex(i * 18, h2 - 15);
      endShape(CLOSE);
    }

    // ——— Command tower / bridge: bright viewport and panels ———
    fill(50, 65, 95);
    rect(-28, -h2 + 8, 56, 42, 6);
    fill(65, 82, 118);
    rect(-24, -h2 + 14, 48, 32, 4);
    fill(85, 110, 160, 220);
    rect(-20, -h2 + 18, 40, 24, 3);
    fill(120, 180, 255, 120 + 80 * pulse);
    rect(-14, -h2 + 22, 28, 16, 2);
    fill(180, 220, 255, 200);
    rect(-8, -h2 + 25, 16, 10);
    fill(220, 245, 255, 180 + 60 * sin(t * 0.8));
    rect(-5, -h2 + 26, 10, 6);

    // ——— Nose / bow: sensor glow and bright tip ———
    fill(55, 70, 100);
    beginShape();
    vertex(0, -h2 + 30);
    vertex(35, -h2 + 18);
    vertex(28, -h2 + 8);
    vertex(0, -h2 + 4);
    vertex(-28, -h2 + 8);
    vertex(-35, -h2 + 18);
    endShape(CLOSE);
    fill(75, 95, 130);
    ellipse(0, -h2 + 14, 32, 22);
    fill(100, 140, 200, 200);
    ellipse(0, -h2 + 12, 20, 14);
    fill(160, 220, 255, 150 + 80 * sin(t * 0.6));
    ellipse(0, -h2 + 11, 10, 6);

    // ——— Wing roots and nacelles: engine glow and bright caps ———
    for (let side = -1; side <= 1; side += 2) {
      const sx_ = side;
      fill(48, 62, 88);
      beginShape();
      vertex(sx_ * 50, -20);
      vertex(sx_ * (w2 - 8), -8);
      vertex(sx_ * (w2 - 6), 25);
      vertex(sx_ * 45, 18);
      endShape(CLOSE);
      fill(62, 80, 115);
      ellipse(sx_ * (w2 - 28), 4, 28, 36);
      fill(80, 110, 160, 220);
      ellipse(sx_ * (w2 - 28), 4, 20, 26);
      fill(140, 200, 255, 80 + 60 * sin(t + sx_ * 0.5));
      ellipse(sx_ * (w2 - 28), 4, 14, 18);
      // Nacelle cap — bright
      fill(90, 120, 170);
      ellipse(sx_ * (w2 - 28), -6, 16, 14);
      fill(160, 220, 255, 200 + 55 * sin(t + sx_));
      ellipse(sx_ * (w2 - 28), -6, 10, 8);
    }

    // ——— Rocket launcher pods: target amber + edge highlight + hit flash ———
    for (let side = -1; side <= 1; side += 2) {
      const rx = side * (w2 - 54);
      const dead = side < 0 ? this.leftRocketDead : this.rightRocketDead;
      const launcherFlash = frameCount < (side < 0 ? this.leftRocketFlashUntil : this.rightRocketFlashUntil);
      if (dead) {
        fill(40, 38, 50);
      } else {
        fill(255, 200, 80);
        rect(rx - 28, -h2 + 8, 56, 52, 6);
        fill(255, 220, 120, 200);
      }
      rect(rx - 28, -h2 + 8, 56, 52, 6);
      fill(dead ? 50 : 255, dead ? 45 : 240, dead ? 55 : 150);
      rect(rx - 24, -h2 + 14, 48, 42, 5);
      fill(dead ? 35 : 80, dead ? 32 : 60, dead ? 40 : 40);
      rect(rx - 20, -h2 + 20, 40, 34, 4);
      if (!dead) {
        fill(255, 80, 50, 100 + 70 * sin(frameCount * 0.12 + rx * 0.02));
        rect(rx - 14, -h2 + 28, 28, 22, 3);
        fill(255, 140, 90, 140 + 80 * sin(frameCount * 0.1 + rx * 0.02));
        rect(rx - 10, -h2 + 32, 20, 14, 2);
        fill(255, 200, 150);
        rect(rx - 6, -h2 + 35, 12, 8);
        fill(90, 75, 85);
        rect(rx - 8, -h2 + 18, 16, 6, 2);
        fill(120, 100, 110);
        rect(rx - 6, -h2 + 17, 12, 4);
        if (launcherFlash) {
          fill(255, 255, 255, 180);
          rect(rx - 24, -h2 + 14, 48, 42, 5);
        }
      } else {
        fill(30, 28, 38);
        rect(rx - 12, -h2 + 26, 24, 20, 3);
      }
      fill(60, 55, 75);
      rect(rx - 30, -h2 + 12, 6, 44, 2);
      rect(rx + 24, -h2 + 12, 6, 44, 2);
    }

    // ——— Main engine block: dark housing + bright exhausts ———
    fill(45, 50, 72);
    rect(-42, h2 - 35, 84, 38, 4);
    fill(58, 68, 95);
    rect(-36, h2 - 30, 72, 30, 3);
    for (let i = -1; i <= 1; i += 2) {
      fill(65, 72, 100);
      rect(i * 28 - 12, h2 - 28, 24, 24, 3);
      fill(80, 88, 120);
      rect(i * 28 - 8, h2 - 24, 16, 18, 2);
      fill(255, 100, 80, 120 + 90 * sin(t + i));
      rect(i * 28 - 6, h2 - 20, 12, 12, 2);
      fill(255, 180, 140, 150 + 80 * pulse);
      rect(i * 28 - 4, h2 - 16, 8, 8);
      fill(255, 220, 200, 180 + 60 * sin(t * 1.2));
      rect(i * 28 - 2, h2 - 14, 4, 5);
    }
    fill(55, 62, 88);
    rect(-14, h2 - 28, 28, 22, 2);
    fill(255, 120, 100, 110 + 60 * sin(t));
    rect(-10, h2 - 24, 20, 14, 2);
    fill(255, 200, 180, 140 + 50 * pulse);
    rect(-6, h2 - 22, 12, 8, 1);

    // ——— Vent lines and panel detail: subtle cyan glow ———
    for (let i = -1; i <= 1; i += 2) {
      for (let k = 0; k < 4; k++) {
        const py = -h2 + 50 + k * 28;
        fill(45, 55, 75);
        rect(i * (w2 - 8), py, 4, 18);
        fill(80, 160, 200, 40 + 25 * sin(t + k * 0.3));
        rect(i * (w2 - 8) + 1, py + 2, 2, 14);
      }
      fill(48, 58, 80);
      rect(i * (w2 - 35), -h2 + 40, 3, 50);
      fill(70, 180, 220, 35);
      rect(i * (w2 - 35), -h2 + 42, 1, 46);
    }
    fill(65, 78, 105);
    rect(-w2 + 42, -h2 + 55, 24, 4);
    rect(w2 - 66, -h2 + 55, 24, 4);
    rect(-12, h2 - 55, 24, 4);
    fill(100, 180, 220, 50);
    rect(-w2 + 44, -h2 + 56, 20, 2);
    rect(w2 - 64, -h2 + 56, 20, 2);

    // ——— Core / reactor: bright magenta-pink with teal outer ring ———
    fill(hitFlash ? 255 : 100, hitFlash ? 120 : 70, hitFlash ? 140 : 120);
    ellipse(0, 8, 52, 58);
    fill(hitFlash ? 255 : 140, hitFlash ? 150 : 100, hitFlash ? 180 : 150);
    ellipse(0, 8, 38, 44);
    fill(255, 120, 160, 200 + 60 * pulse);
    ellipse(0, 8, 26, 32);
    fill(255, 180, 210, 200);
    ellipse(0, 8, 14, 18);
    fill(255, 220, 240, 180 + 70 * sin(t * 1.3));
    ellipse(0, 8, 6, 8);
    noFill();
    stroke(120, 200, 255, 60);
    strokeWeight(2);
    ellipse(0, 8, 48, 54);
    noStroke();

    // ——— Wing tips: bright caps and edge light ———
    fill(62, 78, 110);
    beginShape();
    vertex(w2 - 58, h2 - 22);
    vertex(w2 - 42, h2 - 18);
    vertex(w2 - 48, h2 - 8);
    vertex(w2 - 62, h2 - 14);
    endShape(CLOSE);
    beginShape();
    vertex(-w2 + 58, h2 - 22);
    vertex(-w2 + 42, h2 - 18);
    vertex(-w2 + 48, h2 - 8);
    vertex(-w2 + 62, h2 - 14);
    endShape(CLOSE);
    fill(90, 120, 170);
    ellipse(w2 - 50, h2 - 14, 14, 12);
    ellipse(-w2 + 50, h2 - 14, 14, 12);
    fill(140, 200, 255, 120 + 60 * sin(t));
    ellipse(w2 - 50, h2 - 14, 6, 5);
    ellipse(-w2 + 50, h2 - 14, 6, 5);

    pop();
    // HP bars (top of screen)
    const barY = 24;
    const barH = 12;
    if (this.shieldUp) {
      const barW = 200;
      fill(0, 0, 0, 200);
      rect(W / 2 - barW / 2 - 4, barY - 4, barW + 8, barH + 8, 6);
      fill(60, 40, 50);
      rect(W / 2 - barW / 2, barY, barW, barH, 4);
      fill(255, 80, 120);
      rect(W / 2 - barW / 2, barY, barW * (this.shieldHp / this.maxShieldHp), barH, 4);
      fill(255);
      textSize(11);
      text('SHIELD', W / 2, barY - 14);
    }
    if (!this.leftRocketDead || !this.rightRocketDead) {
      const lx = W / 2 - 120, rx = W / 2 + 120;
      for (let side = -1; side <= 1; side += 2) {
        const x = side < 0 ? lx : rx;
        const hp = side < 0 ? this.leftRocketHp : this.rightRocketHp;
        const maxHp = side < 0 ? this.leftRocketMaxHp : this.rightRocketMaxHp;
        const dead = side < 0 ? this.leftRocketDead : this.rightRocketDead;
        if (dead) continue;
        fill(0, 0, 0, 200);
        rect(x - 52, barY + 22, 104, barH + 6, 4);
        fill(50, 40, 40);
        rect(x - 50, barY + 24, 100, barH, 3);
        fill(255, 90, 60);
        rect(x - 50, barY + 24, 100 * (hp / maxHp), barH, 3);
        fill(255);
        textSize(9);
        text((side < 0 ? 'L' : 'R') + ' ROCKET', x, barY + 18);
      }
    }
    if (this.leftRocketDead && this.rightRocketDead) {
      const barW = 280;
      fill(0, 0, 0, 200);
      rect(W / 2 - barW / 2 - 4, barY - 4, barW + 8, barH + 8, 6);
      fill(50, 35, 45);
      rect(W / 2 - barW / 2, barY, barW, barH, 4);
      fill(200, 50, 60);
      rect(W / 2 - barW / 2, barY, barW * (this.hp / this.maxHp), barH, 4);
      fill(255, 100, 120);
      rect(W / 2 - barW / 2, barY, barW * (this.hp / this.maxHp) * 0.9, barH - 2, 3);
      fill(255);
      textSize(12);
      textStyle(BOLD);
      text('LEVIATHAN CORE', W / 2, barY - 14);
      textStyle(NORMAL);
    }
  }
}

// ========== Boss 3 (Lightning Wing: blue glow, yellow core, 4 cannons, lightning bolts + blast) ==========
const BOSS3_LIGHTNING_COOLDOWN = 6 * 60;   // 6 seconds after each volley of 6 attacks
const BOSS3_LIGHTNING_BURST_INTERVAL = 2 * 60; // 2 seconds between each bolt attack (3x faster than 6s)
const BOSS3_LIGHTNING_VOLLEY_COUNT = 6;    // fire 6 bolt attacks then cooldown
const BOSS3_BLAST_WARN = 3 * 60;           // 3 second yellow flash
const BOSS3_BLAST_COOLDOWN = 18 * 60;      // 18 seconds
const BOSS3_BLAST_RADIUS = 220;
const BOSS3_BOLTS_PER_CANNON = 8;
const BOSS3_LIGHTNING_SPEED = 16.5;        // 1.5x previous 11
const BOSS3_LIGHTNING_SPREAD = 0.2;       // 20% of previous width (tight cluster)

class Boss3 {
  constructor() {
    this.isBoss3 = true;
    this.w = 140;
    this.h = 88;
    this.x = W / 2;
    this.y = -this.h - 20;
    this.vy = 0.45;
    this.hp = 800;
    this.maxHp = 800;
    this.score = 4000;
    this.entered = false;
    this.phase = 0;
    this.hitFlashUntil = 0;
    this.forceFieldOn = false;
    this.forceFieldTriggered = true; // no adds, so never trigger force field logic in applyBossDamage
    this.lightningCooldown = 0;
    this.lightningVolleyCount = 0;  // 0..5 = next attack is 1..6, then cooldown
    this.blastWarningUntil = 0;     // when set, boss flashes yellow until this frame, then blast fires
    this.blastCooldownUntil = frameCount + BOSS3_BLAST_COOLDOWN;
  }

  cannonPositions() {
    const w2 = this.w / 2;
    const h2 = this.h / 2;
    return [
      { x: this.x - w2 + 28, y: this.y - h2 + 18 },
      { x: this.x - w2 + 52, y: this.y - h2 + 14 },
      { x: this.x + w2 - 52, y: this.y - h2 + 14 },
      { x: this.x + w2 - 28, y: this.y - h2 + 18 }
    ];
  }

  update() {
    if (!this.entered) {
      this.y += this.vy;
      if (this.y > 92) {
        this.y = 92;
        this.entered = true;
      }
    } else {
      this.phase += 0.02;
      this.x = W / 2 + 100 * sin(this.phase);
      this.x = constrain(this.x, this.w / 2 + 20, W - this.w / 2 - 20);
      this.y = 92 + 16 * sin(this.phase * 1.2);
      this.y = constrain(this.y, 60, 124);
    }

    if (!this.entered) return;

    // Lightning blast: after warning ends, deal AOE damage
    if (this.blastWarningUntil > 0 && frameCount >= this.blastWarningUntil) {
      this.blastWarningUntil = 0;
      this.blastCooldownUntil = frameCount + BOSS3_BLAST_COOLDOWN;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TWO_PI + random(0.5);
        const r = 40 + random(BOSS3_BLAST_RADIUS - 40);
        spawnExplosion(this.x + cos(a) * r, this.y + sin(a) * r, color(255, 240, 120), 20);
      }
      if (player && !cheatMode) {
        const d = dist(player.x, player.y, this.x, this.y);
        if (d < BOSS3_BLAST_RADIUS) {
          const dmg = max(1, floor(3 - (d / BOSS3_BLAST_RADIUS) * 2));
          player.health -= dmg;
          shake = 25;
          invincibleUntil = frameCount + INVINCIBLE_FRAMES;
          spawnExplosion(player.x, player.y, color(255, 220, 100), 18);
          if (player.health <= 0) {
            lives--;
            player.health = player.maxHealth;
            if (lives <= 0) {
              if (continues > 0) {
                gameState = 'continue';
                continueTimer = 420;
              } else {
                gameState = 'gameover';
              }
              spawnExplosion(player.x, player.y, color(255, 150, 80), 30);
            }
          }
        }
      }
    }

    this.lightningCooldown--;
    const inBlastWarning = this.blastWarningUntil > 0 && frameCount < this.blastWarningUntil;

    if (!inBlastWarning && this.blastWarningUntil === 0 && frameCount >= this.blastCooldownUntil) {
      this.blastWarningUntil = frameCount + BOSS3_BLAST_WARN;
    }

    if (!inBlastWarning && this.lightningCooldown <= 0) {
      const positions = this.cannonPositions();
      const sp = BOSS3_LIGHTNING_SPEED;
      const tx = player ? player.x : W / 2;
      const ty = player ? player.y : H * 0.6;
      const spreadScale = BOSS3_LIGHTNING_SPREAD;
      for (const pos of positions) {
        let dx = tx - pos.x;
        let dy = (ty - pos.y) || 0.01;
        const baseMag = sqrt(dx * dx + dy * dy) || 1;
        dx /= baseMag;
        dy /= baseMag;
        for (let i = 0; i < BOSS3_BOLTS_PER_CANNON; i++) {
          const spread = ((i / (BOSS3_BOLTS_PER_CANNON - 1 || 1)) * 0.24 - 0.12) * spreadScale;
          const perpX = -dy;
          const perpY = dx;
          const vx = dx + perpX * spread + (random(1) - 0.5) * 0.06 * spreadScale;
          const vy = dy + perpY * spread + (random(1) - 0.5) * 0.06 * spreadScale;
          const mag = sqrt(vx * vx + vy * vy) || 1;
          const b = new Bullet(pos.x, pos.y, (vx / mag) * sp, (vy / mag) * sp, false, 1, false, false, 'boss3');
          b.isLightning = true;
          b.boltLength = 200;
          b.w = 6;
          b.h = 18;
          enemyBullets.push(b);
        }
      }
      this.lightningVolleyCount++;
      if (this.lightningVolleyCount >= BOSS3_LIGHTNING_VOLLEY_COUNT) {
        this.lightningVolleyCount = 0;
        this.lightningCooldown = BOSS3_LIGHTNING_COOLDOWN;
      } else {
        this.lightningCooldown = BOSS3_LIGHTNING_BURST_INTERVAL;
      }
    }
  }

  draw() {
    const sx = this.x + random(-shake, shake);
    const sy = this.y + random(-shake, shake);
    const w2 = this.w / 2;
    const h2 = this.h / 2;
    const pulse = 0.75 + 0.25 * sin(frameCount * 0.08);
    const hitFlash = this.hitFlashUntil > 0 && frameCount < this.hitFlashUntil;
    const blastWarning = this.blastWarningUntil > 0 && frameCount < this.blastWarningUntil;

    push();
    translate(sx, sy);
    noStroke();

    // Glowing blue outer aura — brighter
    fill(80, 160, 255, 45 + 30 * sin(frameCount * 0.1));
    ellipse(0, 0, this.w + 55, this.h + 45);
    fill(120, 200, 255, 35 + 22 * sin(frameCount * 0.12));
    ellipse(0, 0, this.w + 38, this.h + 30);

    // Angular winged hull — blue-gray layers + edge highlight
    fill(38, 72, 130);
    beginShape();
    vertex(0, -h2 + 10);
    vertex(w2 - 12, 4);
    vertex(w2 - 8, h2 - 6);
    vertex(0, h2 + 4);
    vertex(-w2 + 8, h2 - 6);
    vertex(-w2 + 12, 4);
    endShape(CLOSE);
    fill(55, 100, 190);
    beginShape();
    vertex(0, -h2 + 14);
    vertex(w2 - 18, 2);
    vertex(w2 - 12, h2 - 12);
    vertex(0, h2);
    vertex(-w2 + 12, h2 - 12);
    vertex(-w2 + 18, 2);
    endShape(CLOSE);
    fill(75, 140, 230);
    beginShape();
    vertex(0, -h2 + 18);
    vertex(w2 - 24, 0);
    vertex(w2 - 16, h2 - 18);
    vertex(0, h2 - 4);
    vertex(-w2 + 16, h2 - 18);
    vertex(-w2 + 24, 0);
    endShape(CLOSE);
    noFill();
    stroke(100, 170, 255, 85);
    strokeWeight(1);
    beginShape();
    vertex(0, -h2 + 10);
    vertex(w2 - 12, 4);
    vertex(w2 - 8, h2 - 6);
    vertex(0, h2 + 4);
    vertex(-w2 + 8, h2 - 6);
    vertex(-w2 + 12, 4);
    endShape(CLOSE);
    noStroke();

    // Sharp wings — brighter blue, distinct from hull
    fill(60, 115, 210);
    beginShape();
    vertex(-w2 + 24, 0);
    vertex(-w2 - 8, -h2 + 20);
    vertex(-w2 + 8, 4);
    vertex(-w2 + 20, h2 - 16);
    endShape(CLOSE);
    beginShape();
    vertex(w2 - 24, 0);
    vertex(w2 + 8, -h2 + 20);
    vertex(w2 - 8, 4);
    vertex(w2 - 20, h2 - 16);
    endShape(CLOSE);

    // Cannon housings — distinct launcher color (bright cyan/amber) + bright barrel
    const cannonX = [ -w2 + 28, -w2 + 52, w2 - 52, w2 - 28 ];
    for (const cx of cannonX) {
      fill(255, 220, 100);
      rect(cx - 6, -h2 + 10, 12, 22);
      fill(255, 240, 150, 220);
      rect(cx - 5, -h2 + 12, 10, 18);
      fill(180, 230, 255, 180 + 80 * pulse);
      rect(cx - 4, -h2 + 14, 8, 16);
      fill(220, 248, 255);
      rect(cx - 2, -h2 + 16, 4, 12);
    }

    // Glowing yellow circle in the middle — brighter core + teal ring
    noFill();
    stroke(120, 220, 255, 60);
    strokeWeight(2);
    ellipse(0, 4, 40, 40);
    noStroke();
    fill(255, 230, 90, 220 + 50 * pulse);
    ellipse(0, 4, 36, 36);
    fill(255, 248, 140, 200 + 70 * sin(frameCount * 0.15));
    ellipse(0, 4, 26, 26);
    fill(255, 255, 200, 180);
    ellipse(0, 4, 14, 14);
    fill(255, 255, 235);
    ellipse(0, 4, 6, 6);

    if (hitFlash) {
      fill(255, 255, 255, 90);
      ellipse(0, 0, this.w * 0.85, this.h * 0.85);
    }

    if (blastWarning) {
      const t = 0.6 + 0.4 * sin(frameCount * 0.2);
      fill(255, 255, 100, 70 * t);
      ellipse(0, 0, this.w + 30, this.h + 24);
      fill(255, 255, 180, 50 * t);
      ellipse(0, 0, this.w + 10, this.h + 8);
    }

    pop();

    const barW = 240;
    const barY = 24;
    fill(0, 0, 0, 200);
    rect(W / 2 - barW / 2 - 4, barY - 4, barW + 8, 18, 6);
    fill(40, 50, 80);
    rect(W / 2 - barW / 2, barY, barW, 12, 4);
    fill(80, 160, 255);
    rect(W / 2 - barW / 2, barY, barW * (this.hp / this.maxHp), 12, 4);
    fill(120, 200, 255);
    rect(W / 2 - barW / 2, barY, barW * (this.hp / this.maxHp) * 0.9, 10, 3);
    fill(255);
    textSize(12);
    textStyle(BOLD);
    text('LIGHTNING WING', W / 2, barY - 14);
    textStyle(NORMAL);
  }

  hitbox() {
    return { x: this.x - this.w / 2 + 18, y: this.y - this.h / 2 + 10, w: this.w - 36, h: this.h - 24 };
  }
}

// ========== Boss 4 (Fire Starter: glowing orange, two flamethrower cannons, main cannon when both destroyed, spawns Flamers) ==========
const BOSS4_FLAMETHROWER_DURATION = 6 * 60;   // 6 seconds
const BOSS4_FLAMETHROWER_COOLDOWN = 3 * 60;   // 3 seconds
const BOSS4_FLAMER_SPAWN_INTERVAL = 11 * 60;  // 11 seconds
const BOSS4_FLAME_BEAM_WIDTH = 44;
const BOSS4_MAIN_BEAM_COOLDOWN = 4 * 60;      // 4 seconds between main cannon shots
const BOSS4_MAIN_BEAM_DURATION = 2 * 60;      // 2 seconds

class Boss4 {
  constructor() {
    this.isBoss4 = true;
    this.w = 200;
    this.h = 140;
    this.x = W / 2;
    this.y = 100;
    this.phase = 0;
    this.score = 6000;
    this.hitFlashUntil = 0;
    this.leftCannonHp = 100;
    this.leftCannonMaxHp = 100;
    this.rightCannonHp = 100;
    this.rightCannonMaxHp = 100;
    this.leftCannonDead = false;
    this.rightCannonDead = false;
    this.leftCannonFlashUntil = 0;
    this.rightCannonFlashUntil = 0;
    this.leftFlamethrowerOnUntil = 0;
    this.rightFlamethrowerOnUntil = 0;
    this.leftFlamethrowerCooldownUntil = frameCount + 60;
    this.rightFlamethrowerCooldownUntil = frameCount + 90;
    this.hp = 600;
    this.maxHp = 600;
    this.flamerSpawnUntil = frameCount + BOSS4_FLAMER_SPAWN_INTERVAL;
    this.mainCannonCooldownUntil = 0;
    this.mainCannonFiringUntil = 0;
  }

  leftCannonHitbox() {
    return { x: this.x - 58, y: this.y + 18, w: 36, h: 40 };
  }
  rightCannonHitbox() {
    return { x: this.x + 22, y: this.y + 18, w: 36, h: 40 };
  }
  mainHitbox() {
    return { x: this.x - 35, y: this.y - this.h / 2 + 20, w: 70, h: this.h - 50 };
  }

  getHitTarget(bullet) {
    const bh = bullet.hitbox();
    if (!this.leftCannonDead && hitTest(bh, this.leftCannonHitbox())) return 'leftCannon';
    if (!this.rightCannonDead && hitTest(bh, this.rightCannonHitbox())) return 'rightCannon';
    if (this.leftCannonDead && this.rightCannonDead && hitTest(bh, this.mainHitbox())) return 'main';
    return null;
  }

  applyDamage(target, d) {
    this.hitFlashUntil = frameCount + BOSS_HIT_FLASH_DURATION;
    if (target === 'leftCannon') {
      this.leftCannonFlashUntil = frameCount + BOSS_HIT_FLASH_DURATION;
      this.leftCannonHp -= d;
      if (this.leftCannonHp <= 0) {
        this.leftCannonHp = 0;
        this.leftCannonDead = true;
        spawnBigExplosion(this.x - 38, this.y + 38, color(255, 120, 40));
      }
    } else if (target === 'rightCannon') {
      this.rightCannonFlashUntil = frameCount + BOSS_HIT_FLASH_DURATION;
      this.rightCannonHp -= d;
      if (this.rightCannonHp <= 0) {
        this.rightCannonHp = 0;
        this.rightCannonDead = true;
        spawnBigExplosion(this.x + 38, this.y + 38, color(255, 120, 40));
      }
    } else if (target === 'main') {
      this.hp -= d;
      for (let i = 0; i < 6; i++) {
        const a = random(TWO_PI);
        particles.push(new Particle(this.x + random(-40, 40), this.y + random(-30, 30), cos(a) * 2, sin(a) * 2, color(255, 150, 80), 18 + floor(random(10)), 4));
      }
    }
  }

  isDead() {
    return this.leftCannonDead && this.rightCannonDead && this.hp <= 0;
  }

  update() {
    this.phase += 0.015;
    this.x = W / 2 + 45 * sin(this.phase);
    this.x = constrain(this.x, this.w / 2 + 20, W - this.w / 2 - 20);
    this.y = 100 + 10 * sin(this.phase * 1.2);

    const beamBottom = H + 30;
    const flameDamageInterval = 8;

    // Left flamethrower: 6s on, 3s cooldown
    if (!this.leftCannonDead) {
      if (frameCount < this.leftFlamethrowerOnUntil) {
        if (frameCount % flameDamageInterval === 0 && player && frameCount > invincibleUntil) {
          const lx = this.x - 40;
          const beam = { x: lx - BOSS4_FLAME_BEAM_WIDTH / 2, y: this.y + 35, w: BOSS4_FLAME_BEAM_WIDTH, h: beamBottom - (this.y + 35) };
          if (hitTest(player.hitbox(), beam) && !cheatMode) {
            player.health--;
            shake = 10;
            invincibleUntil = frameCount + INVINCIBLE_FRAMES;
            spawnExplosion(player.x, player.y, color(255, 160, 80), 12);
            if (player.health <= 0) {
              lives--;
              player.health = player.maxHealth;
              if (lives <= 0) {} else { invincibleUntil = frameCount + 120; }
            }
          }
        }
      } else if (frameCount >= this.leftFlamethrowerCooldownUntil) {
        this.leftFlamethrowerOnUntil = frameCount + BOSS4_FLAMETHROWER_DURATION;
        this.leftFlamethrowerCooldownUntil = frameCount + BOSS4_FLAMETHROWER_DURATION + BOSS4_FLAMETHROWER_COOLDOWN;
      }
    }
    // Right flamethrower
    if (!this.rightCannonDead) {
      if (frameCount < this.rightFlamethrowerOnUntil) {
        if (frameCount % flameDamageInterval === 0 && player && frameCount > invincibleUntil) {
          const rx = this.x + 40;
          const beam = { x: rx - BOSS4_FLAME_BEAM_WIDTH / 2, y: this.y + 35, w: BOSS4_FLAME_BEAM_WIDTH, h: beamBottom - (this.y + 35) };
          if (hitTest(player.hitbox(), beam) && !cheatMode) {
            player.health--;
            shake = 10;
            invincibleUntil = frameCount + INVINCIBLE_FRAMES;
            spawnExplosion(player.x, player.y, color(255, 160, 80), 12);
            if (player.health <= 0) {
              lives--;
              player.health = player.maxHealth;
              if (lives <= 0) {} else { invincibleUntil = frameCount + 120; }
            }
          }
        }
      } else if (frameCount >= this.rightFlamethrowerCooldownUntil) {
        this.rightFlamethrowerOnUntil = frameCount + BOSS4_FLAMETHROWER_DURATION;
        this.rightFlamethrowerCooldownUntil = frameCount + BOSS4_FLAMETHROWER_DURATION + BOSS4_FLAMETHROWER_COOLDOWN;
      }
    }

    // Main cannon (glowing blue fire) when both cannons destroyed
    if (this.leftCannonDead && this.rightCannonDead) {
      if (frameCount < this.mainCannonFiringUntil) {
        if (frameCount % 5 === 0 && player && frameCount > invincibleUntil) {
          const beamW = 36;
          const beam = { x: this.x - beamW / 2, y: this.y - this.h / 2 + 20, w: beamW, h: H + 20 };
          if (hitTest(player.hitbox(), beam) && !cheatMode) {
            player.health--;
            shake = 12;
            invincibleUntil = frameCount + INVINCIBLE_FRAMES;
            spawnExplosion(player.x, player.y, color(100, 180, 255), 12);
            if (player.health <= 0) {
              lives--;
              player.health = player.maxHealth;
              if (lives <= 0) {} else { invincibleUntil = frameCount + 120; }
            }
          }
        }
      } else if (frameCount >= this.mainCannonCooldownUntil) {
        this.mainCannonFiringUntil = frameCount + BOSS4_MAIN_BEAM_DURATION;
        this.mainCannonCooldownUntil = frameCount + BOSS4_MAIN_BEAM_DURATION + BOSS4_MAIN_BEAM_COOLDOWN;
      }
    }

    // Spawn 2 Flamers every 20 seconds
    if (frameCount >= this.flamerSpawnUntil) {
      this.flamerSpawnUntil = frameCount + BOSS4_FLAMER_SPAWN_INTERVAL;
      for (let i = 0; i < 5; i++) {
        const dx = (i - 2) * 32 + random(-12, 12);
        enemies.push(new Enemy('flamer', this.x + dx, this.y + 20, 0.9, true));
      }
    }
  }

  draw() {
    const sx = this.x + random(-shake, shake);
    const sy = this.y + random(-shake, shake);
    const w2 = this.w / 2;
    const h2 = this.h / 2;
    const t = frameCount * 0.04 + this.phase;
    const pulse = 0.75 + 0.25 * sin(t);
    const hitFlash = this.hitFlashUntil > 0 && frameCount < this.hitFlashUntil;
    const leftFlameOn = !this.leftCannonDead && frameCount < this.leftFlamethrowerOnUntil;
    const rightFlameOn = !this.rightCannonDead && frameCount < this.rightFlamethrowerOnUntil;
    const mainBeamOn = this.leftCannonDead && this.rightCannonDead && frameCount < this.mainCannonFiringUntil;

    // Thruster flames — reference style: white-yellow core at nozzle, orange mid, reddish-orange edges, voluminous & tapering
    const drawThrusterFlame = (cx, topY, stripH, w, isBlue) => {
      noStroke();
      const seed = cx * 0.1;
      for (let row = 0; row < stripH; row += 10) {
        const t = row / stripH;
        const taper = 1 - t * 0.5;
        const wNow = w * taper + sin(frameCount * 0.15 + row * 0.05 + seed) * 8;
        const jitter = sin(frameCount * 0.2 + row * 0.08) * 6;
        if (isBlue) {
          fill(80, 140, 255, 40 + 80 * (1 - t) + 30 * sin(frameCount * 0.1 + row));
          rect(cx - wNow / 2 + jitter, topY + row, wNow, 14);
          fill(140, 190, 255, 80 + 100 * (1 - t));
          rect(cx - wNow / 3 + jitter * 0.5, topY + row + 2, wNow * 0.66, 10);
          fill(200, 230, 255, 120 * (1 - t * 0.7));
          rect(cx - 6 + jitter * 0.3, topY + row + 4, 12, 6);
        } else {
          fill(180, 60, 20, 50 + 60 * (1 - t) + 25 * sin(frameCount * 0.12 + row));
          ellipse(cx + jitter, topY + row, wNow * 1.2, 18);
          fill(255, 100, 30, 80 + 90 * (1 - t));
          ellipse(cx + jitter, topY + row, wNow, 14);
          fill(255, 180, 50, 120 + 80 * (1 - t));
          ellipse(cx + jitter, topY + row - 2, wNow * 0.6, 10);
          fill(255, 255, 200, 180 * (1 - t * 0.8));
          ellipse(cx + jitter, topY + row - 4, wNow * 0.25, 6);
        }
      }
    };
    if (leftFlameOn) {
      const lx = this.x - 40;
      const stripH = H - sy - 35 + 20;
      drawThrusterFlame(lx, sy + 35, stripH, BOSS4_FLAME_BEAM_WIDTH, false);
    }
    if (rightFlameOn) {
      const rx = this.x + 40;
      const stripH = H - sy - 35 + 20;
      drawThrusterFlame(rx, sy + 35, stripH, BOSS4_FLAME_BEAM_WIDTH, false);
    }
    if (mainBeamOn) {
      const beamTop = sy - h2 + 20;
      const beamH = H - sy + h2 - 20 + 20;
      drawThrusterFlame(sx, beamTop, beamH, 36, true);
    }

    push();
    translate(sx, sy);
    noStroke();

    // ——— Reference: angular hull, hex core, blocky wings, orange neon outline, 3 thrusters at bottom ———

    // Soft glow behind ship
    fill(255, 100, 40, 30 + 20 * sin(frameCount * 0.08));
    ellipse(0, 0, this.w + 50, this.h + 40);

    // Dark gray hull base — main hexagonal body (wider than long, pointed front)
    fill(45, 48, 55);
    beginShape();
    vertex(0, -h2 - 5);
    vertex(w2 * 0.7, -h2 + 25);
    vertex(w2 - 8, 15);
    vertex(w2 - 5, h2 - 15);
    vertex(w2 * 0.4, h2 + 5);
    vertex(0, h2 + 8);
    vertex(-w2 * 0.4, h2 + 5);
    vertex(-w2 + 5, h2 - 15);
    vertex(-w2 + 8, 15);
    vertex(-w2 * 0.7, -h2 + 25);
    endShape(CLOSE);

    // Lighter gray panels / depth
    fill(55, 58, 65);
    beginShape();
    vertex(0, -h2 + 5);
    vertex(w2 * 0.55, -h2 + 28);
    vertex(w2 - 18, 8);
    vertex(w2 - 12, h2 - 22);
    vertex(w2 * 0.3, h2 - 5);
    vertex(0, h2);
    vertex(-w2 * 0.3, h2 - 5);
    vertex(-w2 + 12, h2 - 22);
    vertex(-w2 + 18, 8);
    vertex(-w2 * 0.55, -h2 + 28);
    endShape(CLOSE);

    // Blocky side wings (extend out and slightly back)
    fill(50, 52, 58);
    beginShape();
    vertex(-w2 + 15, -10);
    vertex(-w2 - 25, 20);
    vertex(-w2 - 20, h2 - 8);
    vertex(-w2 + 5, h2 - 5);
    vertex(-w2 + 12, 25);
    endShape(CLOSE);
    beginShape();
    vertex(w2 - 15, -10);
    vertex(w2 + 25, 20);
    vertex(w2 + 20, h2 - 8);
    vertex(w2 - 5, h2 - 5);
    vertex(w2 - 12, 25);
    endShape(CLOSE);

    // Orange-red neon outline (perimeter glow)
    noFill();
    stroke(255, 90, 40, 200 + 55 * pulse);
    strokeWeight(3);
    beginShape();
    vertex(0, -h2 - 5);
    vertex(w2 * 0.7, -h2 + 25);
    vertex(w2 - 8, 15);
    vertex(w2 - 5, h2 - 15);
    vertex(w2 * 0.4, h2 + 5);
    vertex(0, h2 + 8);
    vertex(-w2 * 0.4, h2 + 5);
    vertex(-w2 + 5, h2 - 15);
    vertex(-w2 + 8, 15);
    vertex(-w2 * 0.7, -h2 + 25);
    endShape(CLOSE);
    stroke(255, 120, 50, 160);
    strokeWeight(1.5);
    beginShape();
    vertex(-w2 + 15, -10);
    vertex(-w2 - 25, 20);
    vertex(-w2 - 20, h2 - 8);
    vertex(-w2 + 5, h2 - 5);
    endShape(CLOSE);
    beginShape();
    vertex(w2 - 15, -10);
    vertex(w2 + 25, 20);
    vertex(w2 + 20, h2 - 8);
    vertex(w2 - 5, h2 - 5);
    endShape(CLOSE);
    noStroke();

    // Raised hexagonal core (center) — glows orange
    fill(80, 45, 30);
    ellipse(0, 0, 72, 58);
    fill(255, 100, 40, 80 + 40 * sin(frameCount * 0.1));
    ellipse(0, 0, 64, 52);
    fill(255, 160, 60, 180 + 50 * pulse);
    ellipse(0, 0, 48, 40);
    fill(255, 220, 120, 220);
    ellipse(0, 0, 28, 24);
    fill(255, 255, 200, 200);
    ellipse(0, 0, 12, 10);
    if (hitFlash) {
      fill(255, 255, 255, 100);
      ellipse(0, 0, 56, 46);
    }

    // Three thruster nozzles at bottom — left at -40, center at 0, right at +40 (align with flames)
    const leftFlash = frameCount < this.leftCannonFlashUntil;
    const rightFlash = frameCount < this.rightCannonFlashUntil;
    // Left thruster (flamethrower cannon)
    fill(this.leftCannonDead ? 40 : 38, this.leftCannonDead ? 38 : 40, 42);
    rect(-40 - 22, h2 - 18, 44, 32);
    fill(this.leftCannonDead ? 35 : 32, this.leftCannonDead ? 35 : 34, 38);
    rect(-40 - 18, h2 - 14, 36, 24);
    if (!this.leftCannonDead) {
      fill(255, 140, 50, 120 + 60 * pulse);
      rect(-40 - 10, h2 - 10, 20, 16);
      if (leftFlash) fill(255, 255, 220, 200);
      else fill(255, 200, 100, 180);
      rect(-40 - 6, h2 - 8, 12, 12);
    }
    // Center thruster (main cannon — blue when both side cannons dead)
    fill(36, 38, 42);
    rect(-18, h2 - 14, 36, 26);
    fill(32, 34, 38);
    rect(-14, h2 - 10, 28, 18);
    if (this.leftCannonDead && this.rightCannonDead) {
      fill(80, 140, 255, 160 + 60 * pulse);
      rect(-10, h2 - 8, 20, 14);
      fill(160, 210, 255);
      rect(-5, h2 - 6, 10, 8);
    } else {
      fill(60, 55, 50);
      rect(-10, h2 - 8, 20, 14);
      fill(80, 75, 70);
      rect(-5, h2 - 6, 10, 8);
    }
    // Right thruster (flamethrower cannon)
    fill(this.rightCannonDead ? 40 : 38, this.rightCannonDead ? 38 : 40, 42);
    rect(40 - 22, h2 - 18, 44, 32);
    fill(this.rightCannonDead ? 35 : 32, this.rightCannonDead ? 35 : 34, 38);
    rect(40 - 18, h2 - 14, 36, 24);
    if (!this.rightCannonDead) {
      fill(255, 140, 50, 120 + 60 * pulse);
      rect(40 - 10, h2 - 10, 20, 16);
      if (rightFlash) fill(255, 255, 220, 200);
      else fill(255, 200, 100, 180);
      rect(40 - 6, h2 - 8, 12, 12);
    }

    // Panel lines / vents on wings
    stroke(70, 72, 78);
    strokeWeight(1);
    noFill();
    line(-w2 - 18, 10, -w2 - 8, h2 - 12);
    line(w2 + 18, 10, w2 + 8, h2 - 12);
    noStroke();

    pop();

    // HP bars
    const barY = 24;
    const barH = 12;
    if (!this.leftCannonDead || !this.rightCannonDead) {
      const lx = W / 2 - 100, rx = W / 2 + 100;
      for (const side of [-1, 1]) {
        const x = side < 0 ? lx : rx;
        const hp = side < 0 ? this.leftCannonHp : this.rightCannonHp;
        const maxHp = side < 0 ? this.leftCannonMaxHp : this.rightCannonMaxHp;
        const dead = side < 0 ? this.leftCannonDead : this.rightCannonDead;
        if (dead) continue;
        fill(0, 0, 0, 200);
        rect(x - 42, barY + 22, 84, barH + 6, 4);
        fill(80, 50, 30);
        rect(x - 40, barY + 24, 80, barH, 3);
        fill(255, 140, 60);
        rect(x - 40, barY + 24, 80 * (hp / maxHp), barH, 3);
        fill(255);
        textSize(9);
        text((side < 0 ? 'L' : 'R') + ' FLAME', x, barY + 18);
      }
    }
    if (this.leftCannonDead && this.rightCannonDead) {
      const barW = 260;
      fill(0, 0, 0, 200);
      rect(W / 2 - barW / 2 - 4, barY - 4, barW + 8, barH + 8, 6);
      fill(60, 45, 50);
      rect(W / 2 - barW / 2, barY, barW, barH, 4);
      fill(200, 80, 40);
      rect(W / 2 - barW / 2, barY, barW * (this.hp / this.maxHp), barH, 4);
      fill(255, 140, 80);
      rect(W / 2 - barW / 2, barY, barW * (this.hp / this.maxHp) * 0.9, barH - 2, 3);
      fill(255);
      textSize(12);
      textStyle(BOLD);
      text('FIRE STARTER CORE', W / 2, barY - 14);
      textStyle(NORMAL);
    }
  }

  hitbox() {
    return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h };
  }
}

// ========== Mini-boss ==========
const MINI_BOSS_VARIANTS = [
  { name: 'Reaper', color: [80, 90, 120], accent: [180, 80, 100], core: [255, 140, 160] },
  { name: 'Hammer', color: [60, 100, 80], accent: [100, 220, 140], core: [180, 255, 200] },
  { name: 'Spider', color: [90, 70, 100], accent: [200, 120, 255], core: [240, 180, 255] },
  { name: 'Cruiser', color: [70, 80, 110], accent: [100, 180, 255], core: [160, 220, 255] },
  { name: 'Jaw', color: [110, 70, 60], accent: [255, 150, 80], core: [255, 200, 140] },
  { name: 'Hive', color: [80, 100, 70], accent: [180, 255, 100], core: [220, 255, 180] }
];

class MiniBoss {
  constructor() {
    const idx = MINI_BOSS_WAVES.indexOf(wave);
    this.variant = idx >= 0 ? idx % MINI_BOSS_VARIANTS.length : 0;
    this.w = 72;
    this.h = 52;
    this.x = W / 2;
    this.y = -this.h - 20;
    this.vy = 0.5;
    this.hp = 42 + wave * 12;
    this.maxHp = this.hp;
    const hasShield = [0, 2, 4].includes(this.variant);
    this.shieldHp = hasShield ? 10 + wave * 3 : 0;
    this.maxShieldHp = this.shieldHp;
    this.score = 600 + wave * 150;
    this.phase = 0;
    this.shootCooldown = 0;
    this.entered = false;
    this.attackPattern = 0;
    this.patternTicker = 0;
    this.lastDropThreshold = 1;
    this.hitFlashUntil = 0;
  }
  update() {
    if (!this.entered) {
      this.y += this.vy;
      if (this.y > 100) {
        this.y = 100;
        this.entered = true;
      }
    } else {
      this.phase += 0.025;
      this.x = W / 2 + 78 * sin(this.phase);
      this.x = constrain(this.x, this.w / 2 + 10, W - this.w / 2 - 10);
      this.y = 100 + 14 * sin(this.phase * 1.2);
      this.y = constrain(this.y, 70, 130);
      this.patternTicker++;
      if (this.patternTicker > 90) {
        this.patternTicker = 0;
        this.attackPattern = (this.attackPattern + 1) % 4;
      }
    }
    this.shootCooldown--;
    if (this.entered && this.shootCooldown <= 0) {
      const sp = ENEMY_BULLET_SPEED;
      const sp2 = ENEMY_BULLET_SPEED * 1.1;
      if (this.attackPattern === 0) {
        this.shootCooldown = 18;
        enemyBullets.push(new Bullet(this.x - 20, this.y + 14, -0.4, sp, false, 1, false, false, 'miniboss'));
        enemyBullets.push(new Bullet(this.x + 20, this.y + 14, 0.4, sp, false, 1, false, false, 'miniboss'));
        enemyBullets.push(new Bullet(this.x, this.y + this.h / 2, 0, sp2, false, 1, false, false, 'miniboss'));
      } else if (this.attackPattern === 1) {
        this.shootCooldown = 22;
        for (let i = -2; i <= 2; i++) {
          const dx = i * 0.35;
          enemyBullets.push(new Bullet(this.x + i * 15, this.y + 12, dx, sp, false, 1, false, false, 'miniboss'));
        }
      } else if (this.attackPattern === 2 && player) {
        this.shootCooldown = 20;
        const dx = (player.x - this.x) / max(1, dist(player.x, player.y, this.x, this.y)) * sp;
        const dy = (player.y - (this.y + this.h / 2)) / max(1, dist(player.x, player.y, this.x, this.y)) * sp;
        enemyBullets.push(new Bullet(this.x - 12, this.y + 12, dx * 0.9, dy * 0.9, false, 1, false, false, 'miniboss'));
        enemyBullets.push(new Bullet(this.x + 12, this.y + 12, dx * 0.9, dy * 0.9, false, 1, false, false, 'miniboss'));
      } else {
        this.shootCooldown = 24;
        const t = frameCount * 0.12;
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TWO_PI * 0.6 - 0.5 + sin(t) * 0.2;
          enemyBullets.push(new Bullet(this.x + 15 * cos(a), this.y + 12, sin(a) * 0.5, sp * 0.9, false, 1, false, false, 'miniboss'));
        }
      }
    }
  }
  draw() {
    const v = MINI_BOSS_VARIANTS[this.variant];
    const [r, g, b] = v.color;
    const [ar, ag, ab] = v.accent;
    const [cr, cg, cb] = v.core;
    const sx = this.x + random(-shake, shake);
    const sy = this.y + random(-shake, shake);
    const pulse = 0.6 + 0.4 * sin(frameCount * 0.12);
    push();
    translate(sx, sy);
    noStroke();
    const w2 = this.w / 2, h2 = this.h / 2;
    if (this.shieldHp > 0) {
      const sa = 55 + 35 * sin(frameCount * 0.12);
      noFill();
      stroke(80, 200, 255, sa);
      strokeWeight(2);
      ellipse(0, 0, this.w + 20, this.h + 16);
      stroke(140, 220, 255, sa * 0.7);
      strokeWeight(1);
      ellipse(0, 0, this.w + 24, this.h + 20);
      noStroke();
    }
    fill(r, g, b, 40);
    ellipse(0, 0, this.w + 28, this.h + 22);
    fill(r, g, b, 25);
    ellipse(0, 0, this.w + 18, this.h + 14);
    if (this.variant === 0) {
      // Reaper — angular narrow hull, twin nacelles
      fill(r, g, b);
      beginShape();
      vertex(0, -h2 + 4);
      vertex(w2 - 6, 6);
      vertex(w2 - 12, h2 - 2);
      vertex(0, h2);
      vertex(-w2 + 12, h2 - 2);
      vertex(-w2 + 6, 6);
      endShape(CLOSE);
      fill(ar, ag, ab);
      ellipse(-w2/2, 0, 14, 18);
      ellipse(w2/2, 0, 14, 18);
      fill(cr, cg, cb, 200 + 55 * pulse);
      ellipse(0, 0, 12, 14);
      rect(-3, h2/2, 6, 10);
      stroke(50, 55, 70);
      strokeWeight(1);
      noFill();
      beginShape();
      vertex(0, -h2 + 4);
      vertex(w2 - 6, 6);
      vertex(w2 - 12, h2 - 2);
      vertex(0, h2);
      vertex(-w2 + 12, h2 - 2);
      vertex(-w2 + 6, 6);
      endShape(CLOSE);
      noStroke();
    } else if (this.variant === 1) {
      // Hammer — wide flat front, narrow body
      fill(r, g, b);
      beginShape();
      vertex(-w2, -8);
      vertex(w2, -8);
      vertex(w2 * 0.6, h2 - 4);
      vertex(w2 * 0.2, h2);
      vertex(-w2 * 0.2, h2);
      vertex(-w2 * 0.6, h2 - 4);
      endShape(CLOSE);
      fill(ar, ag, ab);
      rect(-w2 * 0.7, -12, w2 * 1.4, 10, 2);
      fill(cr, cg, cb, 200 + 55 * pulse);
      ellipse(0, 0, 16, 12);
      rect(-4, h2/2, 8, 8);
      stroke(40, 60, 50);
      strokeWeight(1);
      noFill();
      beginShape();
      vertex(-w2, -8);
      vertex(w2, -8);
      vertex(w2 * 0.6, h2 - 4);
      vertex(w2 * 0.2, h2);
      vertex(-w2 * 0.2, h2);
      vertex(-w2 * 0.6, h2 - 4);
      endShape(CLOSE);
      noStroke();
    } else if (this.variant === 2) {
      // Spider — central body, four prongs
      fill(r, g, b);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TWO_PI + 0.4;
        const x1 = 18 * cos(a), y1 = 18 * sin(a);
        const x2 = w2 * cos(a), y2 = h2 * 0.6 * sin(a);
        beginShape();
        vertex(0, 0);
        vertex(x1, y1);
        vertex(x2, y2);
        vertex(x2 * 0.7, y2 * 0.7);
        endShape(CLOSE);
      }
      fill(ar, ag, ab);
      ellipse(0, 0, 28, 24);
      fill(cr, cg, cb);
      ellipse(0, 0, 14, 12);
      fill(cr, cg, cb, 200 + 55 * pulse);
      rect(-3, h2 * 0.4, 6, 10);
      stroke(55, 45, 65);
      strokeWeight(1);
      noFill();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TWO_PI + 0.4;
        beginShape();
        vertex(0, 0);
        vertex(18 * cos(a), 18 * sin(a));
        vertex(w2 * cos(a), h2 * 0.6 * sin(a));
        endShape(CLOSE);
      }
      noStroke();
    } else if (this.variant === 3) {
      // Cruiser — long hull, cockpit bulge, wings
      fill(r, g, b);
      beginShape();
      vertex(-w2 + 4, h2);
      vertex(-w2 + 10, 0);
      vertex(-w2 + 6, -h2 + 6);
      vertex(w2 - 6, -h2 + 6);
      vertex(w2 - 10, 0);
      vertex(w2 - 4, h2);
      vertex(0, h2 - 4);
      endShape(CLOSE);
      fill(ar, ag, ab);
      ellipse(0, -4, 22, 18);
      rect(-w2/2, -h2 + 2, 8, 12);
      rect(w2/2 - 8, -h2 + 2, 8, 12);
      fill(cr, cg, cb, 200 + 55 * pulse);
      ellipse(0, -4, 12, 10);
      rect(-2, h2/2, 4, 8);
      stroke(45, 50, 65);
      strokeWeight(1);
      noFill();
      beginShape();
      vertex(-w2 + 4, h2);
      vertex(-w2 + 10, 0);
      vertex(-w2 + 6, -h2 + 6);
      vertex(w2 - 6, -h2 + 6);
      vertex(w2 - 10, 0);
      vertex(w2 - 4, h2);
      vertex(0, h2 - 4);
      endShape(CLOSE);
      noStroke();
    } else if (this.variant === 4) {
      // Jaw — split bow, teeth-like segments
      fill(r, g, b);
      beginShape();
      vertex(0, -h2 + 2);
      vertex(w2, 4);
      vertex(w2 * 0.5, h2 - 4);
      vertex(12, h2);
      vertex(0, h2 - 8);
      vertex(-12, h2);
      vertex(-w2 * 0.5, h2 - 4);
      vertex(-w2, 4);
      endShape(CLOSE);
      fill(ar, ag, ab);
      for (let i = -1; i <= 1; i++) {
        rect(i * 12 - 4, h2 - 6, 8, 6);
      }
      fill(cr, cg, cb, 200 + 55 * pulse);
      ellipse(0, 0, 14, 16);
      rect(-4, h2/2, 8, 10);
      stroke(65, 50, 40);
      strokeWeight(1);
      noFill();
      beginShape();
      vertex(0, -h2 + 2);
      vertex(w2, 4);
      vertex(w2 * 0.5, h2 - 4);
      vertex(12, h2);
      vertex(0, h2 - 8);
      vertex(-12, h2);
      vertex(-w2 * 0.5, h2 - 4);
      vertex(-w2, 4);
      endShape(CLOSE);
      noStroke();
    } else {
      // Hive — hexagonal core, rounded pods
      fill(r, g, b);
      beginShape();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TWO_PI - HALF_PI;
        vertex(20 * cos(a), 20 * sin(a));
      }
      endShape(CLOSE);
      fill(ar, ag, ab);
      ellipse(-16, -6, 14, 14);
      ellipse(16, -6, 14, 14);
      ellipse(0, 14, 14, 14);
      fill(cr, cg, cb, 200 + 55 * pulse);
      ellipse(0, 0, 16, 16);
      rect(-3, 12, 6, 8);
      stroke(50, 60, 45);
      strokeWeight(1);
      noFill();
      beginShape();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TWO_PI - HALF_PI;
        vertex(20 * cos(a), 20 * sin(a));
      }
      endShape(CLOSE);
      noStroke();
    }
    if (this.hitFlashUntil > 0 && frameCount < this.hitFlashUntil) {
      fill(255, 255, 255, 90);
      ellipse(0, 0, this.w * 0.9, this.h * 0.9);
    }
    pop();
    const barW = 130;
    fill(0, 0, 0, 160);
    rect(this.x - barW / 2 - 3, this.y - this.h / 2 - 14, barW + 6, 14);
    fill(45, 45, 55);
    rect(this.x - barW / 2, this.y - this.h / 2 - 11, barW, 8);
    fill(200, 60, 80);
    rect(this.x - barW / 2, this.y - this.h / 2 - 11, barW * (this.hp / this.maxHp), 8);
    fill(255, 120, 140);
    rect(this.x - barW / 2, this.y - this.h / 2 - 10, barW * (this.hp / this.maxHp) * 0.8, 5);
    fill(255);
    textSize(11);
    textStyle(BOLD);
    text('MINI BOSS · ' + (v.name || '').toUpperCase(), this.x, this.y - this.h / 2 - 22);
    textStyle(NORMAL);
  }
  hitbox() {
    return { x: this.x - this.w / 2 + 10, y: this.y - this.h / 2 + 6, w: this.w - 20, h: this.h - 14 };
  }
}

// ========== Asteroids & effects ==========
class Asteroid {
  constructor(x, y, hasCannon = false) {
    this.x = x;
    this.y = y;
    this.r = 18 + random(14);
    this.vx = random(-0.8, 0.8);
    this.vy = 0.6 + random(0.8);
    this.hasCannon = hasCannon;
    this.shootCooldown = hasCannon ? 90 + floor(random(60)) : 0;
    this.verts = [];
    const n = 6 + floor(random(5));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TWO_PI + random(0.5);
      this.verts.push({ a, r: this.r * (0.6 + random(0.4)) });
    }
  }
  update() {
    this.x += this.vx;
    this.y += this.vy;
    if (this.hasCannon && this.y > 30 && this.y < H - 20) {
      this.shootCooldown--;
      if (this.shootCooldown <= 0) {
        this.shootCooldown = 70 + floor(random(40));
        enemyBullets.push(new Bullet(this.x, this.y + this.r, 0, ENEMY_BULLET_SPEED * 0.9, false, 1, false, false, 'asteroid'));
      }
    }
  }
  draw() {
    push();
    translate(this.x + random(-shake, shake), this.y + random(-shake, shake));
    noStroke();
    fill(100, 95, 85);
    beginShape();
    this.verts.forEach(v => {
      vertex(v.r * cos(v.a), v.r * sin(v.a));
    });
    endShape(CLOSE);
    fill(120, 110, 95);
    beginShape();
    this.verts.forEach((v, i) => {
      if (i % 2 === 0) vertex(v.r * 0.7 * cos(v.a), v.r * 0.7 * sin(v.a));
    });
    endShape(CLOSE);
    if (this.hasCannon) {
      fill(80, 70, 60);
      rect(-4, this.r - 2, 8, 10);
      fill(180, 140, 100);
      rect(-2, this.r + 2, 4, 6);
    }
    pop();
  }
}

function spawnExplosion(x, y, col, count = 16) {
  const c = (col != null && typeof col !== 'number') ? col : color(255, 200, 150);
  const px = typeof x === 'number' ? x : 0;
  const py = typeof y === 'number' ? y : 0;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TWO_PI + random(0.5);
    const sp = 2.5 + random(5);
    particles.push(new Particle(px, py, cos(a) * sp, sin(a) * sp, c, 28 + random(18), 5));
  }
}

function spawnBigExplosion(x, y, col) {
  const c = (col != null && typeof col !== 'number') ? col : color(180, 100, 255);
  const px = typeof x === 'number' ? x : 0;
  const py = typeof y === 'number' ? y : 0;
  const n = 48 + floor(random(24));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TWO_PI + random(0.8);
    const sp = 4 + random(8);
    particles.push(new Particle(px, py, cos(a) * sp, sin(a) * sp, c, 35 + random(25), 6 + random(4)));
  }
  for (let i = 0; i < 20; i++) {
    const a = random(TWO_PI);
    const sp = 2 + random(4);
    particles.push(new Particle(px, py, cos(a) * sp, sin(a) * sp, color(255, 255, 200), 20 + random(15), 3));
  }
}

function spawnNukeExplosion(x, y) {
  const px = typeof x === 'number' ? x : W / 2;
  const py = typeof y === 'number' ? y : H / 2;
  // White-hot core
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TWO_PI + random(0.5);
    const sp = 6 + random(10);
    particles.push(new Particle(px, py, cos(a) * sp, sin(a) * sp, color(255, 255, 255), 25 + random(20), 8 + random(6)));
  }
  // Orange/yellow fireball
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TWO_PI + random(0.8);
    const sp = 3 + random(12);
    const col = random(1) < 0.5 ? color(255, 200, 80) : color(255, 120, 40);
    particles.push(new Particle(px, py, cos(a) * sp, sin(a) * sp, col, 35 + random(30), 6 + random(5)));
  }
  // Blue outer ring (nuke signature)
  for (let i = 0; i < 50; i++) {
    const a = (i / 50) * TWO_PI + random(0.6);
    const sp = 2 + random(8);
    particles.push(new Particle(px, py, cos(a) * sp, sin(a) * sp, color(100, 180, 255), 40 + random(25), 5 + random(4)));
  }
  // Mushroom stem — upward burst
  for (let i = 0; i < 30; i++) {
    const a = random(TWO_PI);
    const sp = 1 + random(6);
    const vy = -8 - random(6);
    particles.push(new Particle(px + cos(a) * 20, py, cos(a) * sp, vy + sin(a) * 2, color(200, 220, 255), 30 + random(20), 6));
  }
}

function hitTest(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function applyBossDamage(boss, d) {
  if (boss.forceFieldOn) return; // no damage while force field is up
  if (boss.shieldHp > 0) {
    boss.shieldHp -= d;
    if (boss.shieldHp < 0) { boss.hp += boss.shieldHp; boss.shieldHp = 0; }
  } else boss.hp -= d;
  if (boss.hp <= boss.maxHp * 0.5 && !boss.forceFieldTriggered) {
    boss.forceFieldTriggered = true;
    boss.forceFieldOn = true;
    bossMessageText = 'Barrier active! Clear the generators!';
    bossMessageUntil = frameCount + BOSS_MESSAGE_DURATION;
    sfxBarrierUp();
    spawnBossAdds(boss);
  }
  boss.hitFlashUntil = frameCount + BOSS_HIT_FLASH_DURATION;
  for (let i = 0; i < 5; i++) {
    const a = random(TWO_PI);
    const sp = 1.5 + random(3);
    particles.push(new Particle(boss.x + random(-30, 30), boss.y + random(-20, 20), cos(a) * sp, sin(a) * sp, color(255, 200, 150), 12 + floor(random(8)), 3));
  }
}

function spawnBossAdds(boss) {
  const pad = 80;
  const types = ['scout', 'fighter', 'zigzag', 'drone', 'interceptor'];
  const n = 6 + floor(random(3));
  boss.forceFieldAddCount = n;
  const spawnW = W - pad * 2;
  const spawnStep = max(MIN_ENEMY_SPACING, spawnW / max(1, n));
  for (let i = 0; i < n; i++) {
    const type = types[floor(random(types.length))];
    const x = pad + spawnStep * 0.5 + i * spawnStep + random(-spawnStep * 0.2, spawnStep * 0.2);
    enemies.push(new Enemy(type, constrain(x, pad, W - pad), -40 - i * 25, null, true));
  }
}
function applyMiniBossDamage(mb, d) {
  if (mb.shieldHp > 0) {
    mb.shieldHp -= d;
    if (mb.shieldHp < 0) { mb.hp += mb.shieldHp; mb.shieldHp = 0; }
  } else mb.hp -= d;
  mb.hitFlashUntil = frameCount + BOSS_HIT_FLASH_DURATION;
}

// ========== HUD helpers ==========
function drawWeaponIcon(x, y, type, size) {
  const [r, g, b] = WEAPON_CONFIG[type] ? WEAPON_CONFIG[type].color : [150, 150, 180];
  const s = size || 20;
  noStroke();
  // Square background — color changes with weapon
  fill(r, g, b, 230);
  rect(x - s/2, y - s/2, s, s, 4);
  // Turret in center: barrel (rect) + base (ellipse)
  fill(255, 255, 255);
  const scale = s / 22;
  const bw = 3 * scale, bh = 8 * scale;
  rect(x - bw/2, y - bh, bw, bh);
  fill(220, 220, 230);
  ellipse(x, y - bh * 0.2, bw * 1.8, bh * 0.5);
}

function drawBombIcon(x, y, count, size) {
  const s = size || 22;
  noStroke();
  // Square background — yellow/green (radioactive hazard)
  fill(220, 255, 80, 230);
  rect(x - s/2, y - s/2, s, s, 4);
  // Radioactive symbol: center circle + 3 blades (trefoil) at 120°
  fill(0, 0, 0);
  const cr = s * 0.08;
  circle(x, y, cr * 2);
  const bladeR = s * 0.2;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TWO_PI - HALF_PI;
    circle(x + cos(a) * bladeR, y + sin(a) * bladeR, cr * 2.2);
  }
  if (count > 0) {
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(max(9, s * 0.45));
    text(cheatMode ? '∞' : count, x, y + s * 0.02);
  }
  textAlign(CENTER, CENTER);
}

function drawWeaponHUD() {
  if (useTouchUI()) return; // mobile touch uses drawOnScreenControls() for weapon/bomb/boost
  const x0 = 24;
  const y0 = H - 42;
  noStroke();
  fill(0, 0, 0, 140);
  rect(x0 - 6, y0 - 18, 88, 44, 8);
  stroke(80, 120, 180, 120);
  strokeWeight(1);
  noFill();
  rect(x0 - 6, y0 - 18, 88, 44, 8);
  noStroke();
  drawWeaponIcon(x0 + 22, y0, player.weapon, 28);
  if (player.weapon !== 'default') {
    const ammo = player.ammo[player.weapon] || 0;
    fill(ammo > 10 ? 200 : 255, ammo > 10 ? 200 : 100, 100);
    textSize(11);
    text(cheatMode ? '∞' : ammo, x0 + 22, y0 + 18);
  }
  drawBombIcon(x0 + 66, y0, player.bombs);
}

// ========== Waves ==========
// Templates: each chunk has { at: frameOffset, formations: [{ shape, type, count, baseDelay, spacing, speedMult? }] }.
// Add new waves by appending to WAVE_TEMPLATES; use buildFormation() shapes: row, v, block, line_left, line_right.
const WAVE_TEMPLATES = [
  // Teach + lane pressure (scout row, then fighters from side) — doubled
  { chunks: [
    { at: 0,   formations: [{ shape: 'row', type: 'scout', count: 12, baseDelay: 5, spacing: 4 }] },
    { at: 40,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 75,  formations: [{ shape: 'line_left', type: 'fighter', count: 8, baseDelay: 0, spacing: 5 }] },
    { at: 150, formations: [{ shape: 'line_right', type: 'scout', count: 6, baseDelay: 0, spacing: 4 }] }
  ]},
  // V + blocker — doubled
  { chunks: [
    { at: 0,   formations: [{ shape: 'v', type: 'scout', count: 10, baseDelay: 5, spacing: 3 }] },
    { at: 35,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 60,  formations: [{ shape: 'v', type: 'fighter', count: 8, baseDelay: 0, spacing: 4 }] },
    { at: 130, formations: [{ shape: 'block', type: 'tank', count: 4, baseDelay: 0, spacing: 10 }] }
  ]},
  // Diver + disruptor — doubled
  { chunks: [
    { at: 0,   formations: [{ shape: 'row', type: 'zigzag', count: 8, baseDelay: 5, spacing: 6 }] },
    { at: 50,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 90,  formations: [{ shape: 'row', type: 'sniper', count: 6, baseDelay: 0, spacing: 12 }] },
    { at: 165, formations: [{ shape: 'v', type: 'zigzag', count: 6, baseDelay: 0, spacing: 5 }] }
  ]},
  // Fast wave — faster than player ship (speedMult 3 ≈ 5.4–6 px/frame)
  { chunks: [
    { at: 0,   formations: [{ shape: 'row', type: 'scout', count: 10, baseDelay: 3, spacing: 3, speedMult: 3.2 }] },
    { at: 30,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 50,  formations: [{ shape: 'v', type: 'interceptor', count: 8, baseDelay: 0, spacing: 4, speedMult: 3 }] },
    { at: 110, formations: [{ shape: 'line_left', type: 'fighter', count: 6, baseDelay: 0, spacing: 4, speedMult: 3.2 }] },
    { at: 160, formations: [{ shape: 'line_right', type: 'scout', count: 6, baseDelay: 0, spacing: 3, speedMult: 3.2 }] }
  ]},
  // Dense remix — doubled
  { chunks: [
    { at: 0,   formations: [{ shape: 'row', type: 'scout', count: 12, baseDelay: 5, spacing: 3 }, { shape: 'row', type: 'drone', count: 8, baseDelay: 20, spacing: 4 }] },
    { at: 45,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 70,  formations: [{ shape: 'line_left', type: 'zigzag', count: 6, baseDelay: 0, spacing: 8 }] },
    { at: 140, formations: [{ shape: 'block', type: 'tank', count: 2, baseDelay: 0, spacing: 6 }] }
  ]},
  // Cross-fire — doubled
  { chunks: [
    { at: 0,   formations: [{ shape: 'line_left', type: 'scout', count: 8, baseDelay: 5, spacing: 3 }, { shape: 'line_right', type: 'fighter', count: 8, baseDelay: 6, spacing: 3 }] },
    { at: 45,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 80,  formations: [{ shape: 'v', type: 'interceptor', count: 8, baseDelay: 0, spacing: 5 }] },
    { at: 155, formations: [{ shape: 'row', type: 'sniper', count: 4, baseDelay: 0, spacing: 16 }] }
  ]},
  // Hot diver rush — 20 ships, extremely fast (speedMult 6.5)
  { chunks: [
    { at: 0,   formations: [{ shape: 'row', type: 'zigzag', count: 20, baseDelay: 0, spacing: 2, speedMult: 6.5 }] },
    { at: 60,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] }
  ]},
  // Area denial + pusher — doubled
  { chunks: [
    { at: 0,   formations: [{ shape: 'row', type: 'scout', count: 10, baseDelay: 5, spacing: 4 }] },
    { at: 35,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 65,  formations: [{ shape: 'row', type: 'bomber', count: 4, baseDelay: 0, spacing: 20 }] },
    { at: 135, formations: [{ shape: 'v', type: 'fighter', count: 8, baseDelay: 0, spacing: 4 }] }
  ]},
  // Peak chaos — doubled
  { chunks: [
    { at: 0,   formations: [{ shape: 'row', type: 'scout', count: 10, baseDelay: 5, spacing: 3 }] },
    { at: 30,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 55,  formations: [{ shape: 'row', type: 'drone', count: 8, baseDelay: 0, spacing: 4 }] },
    { at: 115, formations: [{ shape: 'v', type: 'zigzag', count: 6, baseDelay: 0, spacing: 6 }] },
    { at: 175, formations: [{ shape: 'row', type: 'fighter', count: 6, baseDelay: 0, spacing: 5 }] }
  ]},
  // Second fast wave — different mix, still faster than player
  { chunks: [
    { at: 0,   formations: [{ shape: 'v', type: 'scout', count: 12, baseDelay: 2, spacing: 2, speedMult: 3.5 }] },
    { at: 40,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 55,  formations: [{ shape: 'row', type: 'zigzag', count: 8, baseDelay: 0, spacing: 4, speedMult: 3.5 }] },
    { at: 115, formations: [{ shape: 'line_left', type: 'fighter', count: 5, baseDelay: 0, spacing: 3, speedMult: 3.2 }, { shape: 'line_right', type: 'fighter', count: 5, baseDelay: 2, spacing: 3, speedMult: 3.2 }] }
  ]},
  // Pre-boss spike — doubled
  { chunks: [
    { at: 0,   formations: [{ shape: 'row', type: 'fighter', count: 12, baseDelay: 5, spacing: 4 }] },
    { at: 40,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 60,  formations: [{ shape: 'block', type: 'cruiser', count: 2, baseDelay: 0, spacing: 12 }] },
    { at: 120, formations: [{ shape: 'line_left', type: 'zigzag', count: 6, baseDelay: 0, spacing: 6 }, { shape: 'line_right', type: 'zigzag', count: 6, baseDelay: 4, spacing: 6 }] }
  ]}
];

// Wave-test launcher: swarm shooter (Alien Shooter style), 2.5× base speed.
const WAVE_TEST_SPEED_MULT = 2.5;
const WAVE_TEST_PAD = 60;
const WAVE_TEST_SEPARATION_RADIUS = 42;
const WAVE_TEST_SEPARATION_STRENGTH = 1.8;
const WAVE_TEST_SEEK_STRENGTH = 0.22;
const WAVE_TEST_STANDOFF_DIST = 180;
const WAVE_TEST_RUSHER = ['zigzag', 'interceptor', 'scout'];
const WAVE_TEST_FLANKER = ['scout', 'fighter'];
const WAVE_TEST_RANGED = ['sniper', 'bomber'];
const WAVE_TEST_TANK = ['tank', 'cruiser'];
const WAVE_TEST_TEMPLATES = (() => {
  const build = (chunks) => ({ chunks });
  const r = (n, d) => ({ shape: 'row', type: 'scout', count: n, baseDelay: 5, spacing: d || 4 });
  const v = (type, n, d) => ({ shape: 'v', type, count: n, baseDelay: 5, spacing: d || 4 });
  const bl = (type, n, d) => ({ shape: 'block', type, count: n, baseDelay: 0, spacing: d || 8 });
  const ll = (type, n, d) => ({ shape: 'line_left', type, count: n, baseDelay: 0, spacing: d || 5 });
  const lr = (type, n, d) => ({ shape: 'line_right', type, count: n, baseDelay: 0, spacing: d || 5 });
  const at = (t, ...f) => ({ at: t, formations: f });
  return [
    build([at(0, r(8)), at(60, ll('fighter', 6)), at(120, lr('scout', 5))]),
    build([at(0, v('scout', 8)), at(55, v('fighter', 6)), at(110, bl('tank', 3))]),
    build([at(0, { shape: 'row', type: 'zigzag', count: 6, baseDelay: 5, spacing: 6 }), at(70, { shape: 'row', type: 'sniper', count: 4, baseDelay: 0, spacing: 14 })]),
    build([at(0, r(10)), at(50, ll('scout', 6)), at(100, lr('fighter', 6))]),
    build([at(0, v('interceptor', 8)), at(60, r(10, 3))]),
    build([at(0, r(8), { shape: 'row', type: 'drone', count: 6, baseDelay: 15, spacing: 4 }), at(80, ll('zigzag', 5))]),
    build([at(0, ll('scout', 6)), at(0, lr('fighter', 6)), at(75, v('interceptor', 6))]),
    build([at(0, r(10)), at(60, { shape: 'row', type: 'bomber', count: 3, baseDelay: 0, spacing: 22 }), at(120, v('fighter', 6))]),
    build([at(0, r(10, 3)), at(50, v('zigzag', 6)), at(110, bl('tank', 2))]),
    build([at(0, v('scout', 10)), at(55, ll('fighter', 5)), at(55, lr('scout', 5))]),
    build([at(0, r(12)), at(65, ll('zigzag', 6)), at(130, lr('sniper', 4, 16))]),
    build([at(0, bl('fighter', 4)), at(50, r(8, 3)), at(110, v('drone', 8))]),
    build([at(0, ll('scout', 8)), at(70, lr('zigzag', 6)), at(140, r('bomber', 3, 24))]),
    build([at(0, v('scout', 10)), at(50, r(8)), at(100, bl('cruiser', 2, 14))]),
    build([at(0, r(10)), at(55, v('interceptor', 8)), at(115, ll('fighter', 5), lr('fighter', 5))]),
    build([at(0, r(12, 3)), at(60, v('tank', 3)), at(120, r('sniper', 5, 14))]),
    build([at(0, ll('scout', 7)), at(0, lr('drone', 7)), at(80, v('fighter', 8))]),
    build([at(0, r(8)), at(50, bl('zigzag', 6)), at(110, ll('bomber', 3), lr('bomber', 3))]),
    build([at(0, v('fighter', 8)), at(60, r(10)), at(120, v('sniper', 4, 14))]),
    build([at(0, r(12)), at(65, ll('interceptor', 6)), at(130, lr('scout', 6))]),
    build([at(0, r(10)), at(50, r(8, 3)), at(100, v('cruiser', 2, 20)), at(160, ll('zigzag', 5))]),
    build([at(0, v('scout', 10)), at(55, bl('fighter', 4)), at(115, lr('zigzag', 6))]),
    build([at(0, ll('fighter', 8)), at(70, lr('scout', 8)), at(140, r('drone', 8))]),
    build([at(0, r(10)), at(60, v('bomber', 4)), at(120, ll('sniper', 4), lr('sniper', 4))]),
    build([at(0, bl('scout', 6)), at(50, r(10)), at(110, v('interceptor', 8))]),
    build([at(0, r(12)), at(60, ll('fighter', 7)), at(120, v('tank', 3)), at(180, lr('zigzag', 5))]),
    build([at(0, v('zigzag', 10)), at(55, r(8)), at(115, bl('bomber', 3))]),
    build([at(0, ll('scout', 8)), at(0, lr('fighter', 8)), at(80, v('drone', 8)), at(150, r('sniper', 4))]),
    build([at(0, r(10)), at(50, v('fighter', 8)), at(110, ll('cruiser', 2), lr('cruiser', 2))]),
    build([at(0, r(12, 3)), at(60, v('interceptor', 8)), at(120, bl('tank', 4))]),
    build([at(0, v('scout', 12)), at(55, r(10)), at(115, ll('zigzag', 6), lr('zigzag', 6))]),
    build([at(0, r(10)), at(50, bl('fighter', 4)), at(100, v('bomber', 4)), at(160, r('sniper', 5))]),
    build([at(0, ll('interceptor', 7)), at(65, lr('scout', 7)), at(130, v('tank', 3))]),
    build([at(0, r(12)), at(60, v('drone', 10)), at(120, ll('fighter', 6)), at(120, lr('fighter', 6))]),
    build([at(0, v('fighter', 8)), at(55, r(10, 3)), at(115, bl('zigzag', 6)), at(175, r('bomber', 3))]),
    build([at(0, r(10)), at(50, ll('sniper', 5)), at(100, lr('sniper', 5)), at(150, v('cruiser', 2))]),
    build([at(0, bl('scout', 8)), at(60, r(12)), at(120, v('interceptor', 8)), at(180, ll('bomber', 3))]),
    build([at(0, r(10)), at(55, v('zigzag', 8)), at(115, ll('fighter', 7)), at(115, lr('fighter', 7))]),
    build([at(0, ll('scout', 8)), at(0, lr('fighter', 8)), at(70, v('tank', 4)), at(140, r('drone', 8))]),
    build([at(0, r(12)), at(60, v('bomber', 5)), at(120, bl('fighter', 4)), at(180, lr('zigzag', 6))]),
    build([at(0, v('scout', 12)), at(50, r(10)), at(100, ll('interceptor', 6)), at(100, lr('interceptor', 6))]),
    build([at(0, r(10)), at(55, bl('tank', 4)), at(115, v('sniper', 6)), at(175, ll('cruiser', 2), lr('cruiser', 2))]),
    build([at(0, r(12, 3)), at(60, v('fighter', 10)), at(120, r(8)), at(180, v('zigzag', 6))]),
    build([at(0, ll('zigzag', 8)), at(65, lr('scout', 8)), at(130, r('bomber', 4)), at(190, v('drone', 8))]),
    build([at(0, r(10)), at(50, v('interceptor', 10)), at(110, bl('scout', 6)), at(170, r('sniper', 5))]),
    build([at(0, v('fighter', 10)), at(55, r(12)), at(115, ll('tank', 3), lr('tank', 3)), at(175, r(8))]),
    build([at(0, r(12)), at(60, ll('fighter', 8)), at(120, v('bomber', 5)), at(180, lr('zigzag', 7))]),
    build([at(0, bl('interceptor', 6)), at(50, r(10)), at(100, v('cruiser', 3)), at(160, ll('sniper', 5), lr('sniper', 5))]),
    build([at(0, v('scout', 12)), at(55, r(10, 3)), at(115, v('fighter', 8)), at(175, r('drone', 8))]),
    build([at(0, r(10)), at(50, ll('bomber', 4)), at(100, lr('bomber', 4)), at(150, v('zigzag', 8)), at(210, bl('tank', 3))]),
    build([at(0, ll('scout', 8)), at(0, lr('interceptor', 8)), at(70, r(12)), at(130, v('sniper', 6)), at(190, r('fighter', 8))]),
    build([at(0, r(12)), at(60, v('tank', 4)), at(120, bl('zigzag', 8)), at(180, ll('cruiser', 2), lr('cruiser', 2))]),
    build([at(0, v('drone', 12)), at(55, r(10)), at(115, ll('fighter', 8)), at(115, lr('fighter', 8)), at(175, r('bomber', 4))]),
    build([at(0, r(10)), at(50, v('interceptor', 10)), at(110, r(8)), at(170, v('sniper', 6)), at(230, bl('fighter', 4))]),
    build([at(0, bl('scout', 8)), at(55, ll('zigzag', 8)), at(115, lr('zigzag', 8)), at(175, r('cruiser', 3))]),
    build([at(0, r(12)), at(60, v('fighter', 10)), at(120, ll('bomber', 5)), at(120, lr('bomber', 5)), at(180, v('tank', 3))]),
    build([at(0, v('scout', 14)), at(55, r(12, 3)), at(115, bl('interceptor', 6)), at(175, ll('sniper', 6), lr('sniper', 6))]),
    build([at(0, r(10)), at(50, ll('fighter', 8)), at(100, lr('fighter', 8)), at(150, v('drone', 10)), at(210, r('zigzag', 8))]),
    build([at(0, ll('cruiser', 3)), at(60, lr('cruiser', 3)), at(120, r(12)), at(180, v('bomber', 6)), at(240, bl('tank', 4))])
  ];
})();

const MIN_ENEMY_SPACING = 26;
function buildFormation(shape, type, count, baseDelay, spacing) {
  const out = [];
  const pad = 40;
  const centerX = W / 2;
  const xMin = pad;
  const xMax = W - pad;
  const width = xMax - xMin;
  const clampX = (x) => constrain(x, xMin, xMax);
  if (shape === 'row') {
    const maxSpread = width * 0.9;
    const reqSpread = max(0, count - 1) * MIN_ENEMY_SPACING;
    const spread = min(maxSpread, reqSpread);
    const step = count > 1 ? spread / (count - 1) : 0;
    for (let i = 0; i < count; i++) {
      const x = count === 1 ? centerX : centerX - spread / 2 + i * step;
      out.push({ type, x: clampX(x), delay: baseDelay + i * (spacing || 6) });
    }
  } else if (shape === 'v') {
    const vSpacing = max(MIN_ENEMY_SPACING, min(55, width / max(1, count)));
    for (let i = 0; i < count; i++) {
      const t = (i - (count - 1) / 2);
      out.push({ type, x: clampX(centerX + t * vSpacing), delay: baseDelay + abs(t) * 4 });
    }
  } else if (shape === 'block') {
    const cols = ceil(sqrt(count));
    const blockSpacing = max(MIN_ENEMY_SPACING, min(42, width / max(1, cols)));
    for (let i = 0; i < count; i++) {
      const col = i % cols, row = floor(i / cols);
      out.push({ type, x: clampX(centerX + (col - (cols - 1) / 2) * blockSpacing), delay: baseDelay + row * 5 });
    }
  } else if (shape === 'line_left') {
    const lineSpacing = max(MIN_ENEMY_SPACING, min(45, (width - 60) / max(1, count - 1)));
    for (let i = 0; i < count; i++) {
      out.push({ type, x: clampX(pad + 30 + i * lineSpacing), delay: baseDelay + i * 5 });
    }
  } else if (shape === 'line_right') {
    const lineSpacing = max(MIN_ENEMY_SPACING, min(45, (width - 60) / max(1, count - 1)));
    for (let i = 0; i < count; i++) {
      out.push({ type, x: clampX(W - pad - 30 - i * lineSpacing), delay: baseDelay + i * 5 });
    }
  } else {
    const step = (width - MIN_ENEMY_SPACING) / max(1, count);
    for (let i = 0; i < count; i++) {
      const baseX = xMin + MIN_ENEMY_SPACING / 2 + i * step;
      out.push({ type, x: clampX(baseX + random(-step * 0.15, step * 0.15)), delay: baseDelay + i * (spacing || 8) });
    }
  }
  return out;
}

function nextWave() {
  wave++;
  waveSpawned = 0;
  waveTimer = 0;
  const safeW = max(80, W);
  if (waveTestMode) {
    boss = null;
    miniBoss = null;
    waveEnemies = [];
    const w = wave;
    waveTestSpawnBudget = 12 + w * 4 + floor(w * w * 0.08);
    waveTestSpawnTimer = max(5, 38 - floor(w * 0.6));
    waveTestBurstUntil = 0;
    waveTestIntensity = min(1, w / 45);
    waveTitleUntil = frameCount + WAVE_TITLE_FRAMES;
    return;
  }
  if (wave % BOSS_WAVE_INTERVAL === 0) {
    const levelIndex = (wave / BOSS_WAVE_INTERVAL - 1) % 3;
    if (levelIndex === 0) boss = new Boss();
    else if (levelIndex === 1) boss = new Boss2();
    else boss = new Boss3();
    miniBoss = null;
    waveEnemies = [];
    enemies = [];
    enemyBullets = [];
    bossSpawned = true;
    waveTitleUntil = frameCount + WAVE_TITLE_FRAMES;
    return;
  }
  if (MINI_BOSS_WAVES.includes(wave)) {
    miniBoss = new MiniBoss();
    boss = null;
    waveEnemies = [];
    enemies = [];
    enemyBullets = [];
    waveTitleUntil = frameCount + WAVE_TITLE_FRAMES;
    return;
  }
  miniBoss = null;
  bossSpawned = false;
  waveTitleUntil = frameCount + WAVE_TITLE_FRAMES;
  waveEnemies = [];
  // Use predefined wave template (cycle by wave index for variety)
  const template = WAVE_TEMPLATES[wave % WAVE_TEMPLATES.length];
  if (!template || !Array.isArray(template.chunks)) {
    for (let i = 0; i < ASTEROIDS_PER_WAVE; i++) asteroids.push(new Asteroid(random(40, safeW - 40), -30 - random(80)));
    return;
  }
  const countMult = isMobileOrCapacitor() ? max(0.5, W / 800) : 1;
  for (const chunk of template.chunks) {
    for (const f of chunk.formations) {
      const n = countMult < 1 ? max(1, floor(f.count * countMult)) : f.count;
      const group = buildFormation(f.shape, f.type, n, f.baseDelay, f.spacing);
      group.forEach(e => {
        e.delay += chunk.at;
        if (f.speedMult != null) e.speedMult = f.speedMult;
        waveEnemies.push(e);
      });
    }
  }
  for (let i = 0; i < ASTEROIDS_PER_WAVE; i++) {
    asteroids.push(new Asteroid(random(40, safeW - 40), -30 - random(80)));
  }
  const cannonCount = wave >= 2 ? (random(1) < 0.4 ? 1 : 0) + (wave >= 5 && random(1) < 0.3 ? 1 : 0) : 0;
  for (let i = 0; i < cannonCount; i++) {
    asteroids.push(new Asteroid(random(120, safeW - 120), -40 - random(100), true));
  }
}

function updateWaveTestDirector() {
  if (!waveTestMode || waveTestSpawnBudget <= 0) return;
  waveTestSpawnTimer--;
  const doBurst = waveTestBurstUntil > 0 || (waveTestSpawnTimer <= 0 && random(1) < 0.2 + waveTestIntensity * 0.25);
  let toSpawn = doBurst ? (waveTestBurstUntil > 0 ? waveTestBurstUntil : 2 + floor(random(2) + waveTestIntensity * 2)) : (waveTestSpawnTimer <= 0 ? 1 : 0);
  toSpawn = min(toSpawn, waveTestSpawnBudget);
  if (toSpawn <= 0) return;
  const pad = WAVE_TEST_PAD;
  const intensity = waveTestIntensity;
  const roleWeights = [
    { role: 'rusher', w: 1.4 - intensity * 0.6 },
    { role: 'flanker', w: 0.5 + intensity * 0.4 },
    { role: 'ranged', w: 0.25 + intensity * 0.7 },
    { role: 'tank', w: 0.15 + intensity * 0.5 }
  ];
  const totalW = roleWeights.reduce((s, r) => s + r.w, 0);
  const zones = [
    () => ({ x: W / 2 + random(-100, 100), y: -25 - random(35) }),
    () => ({ x: pad + random(80), y: -20 - random(50) }),
    () => ({ x: W - pad - random(80), y: -20 - random(50) }),
    () => ({ x: -15 - random(25), y: random(80, H * 0.5) }),
    () => ({ x: W + 15 + random(25), y: random(80, H * 0.5) })
  ];
  const zoneWeights = [1.2, 0.8 + intensity * 0.4, 0.8 + intensity * 0.4, 0.4 + intensity * 0.5, 0.4 + intensity * 0.5];
  const zoneTotal = zoneWeights.reduce((a, b) => a + b, 0);
  for (let s = 0; s < toSpawn && waveTestSpawnBudget > 0; s++) {
    let r = random(totalW);
    let role = 'rusher';
    for (const rw of roleWeights) {
      r -= rw.w;
      if (r <= 0) { role = rw.role; break; }
    }
    const roleTypes = { rusher: WAVE_TEST_RUSHER, flanker: WAVE_TEST_FLANKER, ranged: WAVE_TEST_RANGED, tank: WAVE_TEST_TANK };
    const types = roleTypes[role] || WAVE_TEST_RUSHER;
    let type = types[floor(random(types.length))];
    if (random(1) < 0.09) type = 'elite_purple';
    r = random(zoneTotal);
    let zi = 0;
    for (let i = 0; i < zoneWeights.length; i++) {
      r -= zoneWeights[i];
      if (r <= 0) { zi = i; break; }
    }
    const pos = zones[zi]();
    const speedOverride = ENEMY_TYPES[type].speed * WAVE_TEST_SPEED_MULT;
    const e = new Enemy(type, pos.x, pos.y, speedOverride, false, role);
    enemies.push(e);
    waveTestSpawnBudget--;
  }
  if (waveTestSpawnTimer <= 0) {
    waveTestSpawnTimer = max(5, 28 - floor(wave * 0.55) + floor(random(-4, 8)));
  }
  waveTestBurstUntil = 0;
}

// ========== Audio (ZzFX) ==========
function playSfx(params) {
  if (typeof zzfx === 'undefined' || typeof zzfxX === 'undefined') return;
  try {
    zzfxX.resume();
    zzfx(...params);
  } catch (e) {}
}

function sfxBomb() {
  // Big nuke explosion: deep bass, long sustain, rumbling decay
  playSfx([0.9, 0.05, 35, 0.02, 0.15, 0.6, 3, 0.7, -30, 0.2, 0, 0, 0, 0, 0.4, 0.5, 1, 0, 0, 0, 0.12]);
}

function sfxShoot(weapon) {
  const heavy = weapon === 'heavy' || weapon === 'heavy_missile';
  if (heavy) {
    playSfx([0.32, 0.05, 180, 0.02, 0.06, 0.15, 1, 0.3, -20, 0.1, 0, 0, 0, 0, 0.2, 0.2, 1, 0.5, 0, 0, 0]);
  } else if (weapon === 'laser') {
    playSfx([0.26, 0.02, 1200, 0.005, 0.03, 0.04, 2, 0.2, -100, 0.05, 0, 0, 0, 0, 0, 0, 1, 0.8, 0, 0, 0]);
  } else if (weapon === 'missile') {
    playSfx([0.28, 0.08, 220, 0.01, 0.05, 0.12, 1, 0.25, 15, 0.05, 0, 0, 0, 0, 0, 0.1, 1, 0.6, 0, 0, 0]);
  } else {
    playSfx([0.26, 0.03, 520 + random(160), 0.008, 0.02, 0.06, 1, 0.15, 0, 0, 0, 0, 0, 0, 0, 0.1, 1, 0.7, 0, 0, 0]);
  }
}

function sfxWeaponSwitch() {
  playSfx([0.24, 0, 880, 0.01, 0.02, 0.06, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0.8, 0, 0, 0]);
}

function sfxBarrierUp() {
  playSfx([0.3, 0.05, 200, 0.02, 0.15, 0.4, 0, 0.2, 0, 0, 0, 0, 0, 0, 0, 0, 0.6, 0.4, 0, 0, 0.05]);
}

function sfxBarrierDown() {
  playSfx([0.25, 0.02, 400, 0.01, 0.08, 0.2, 0, 0.15, 0, 0, 0, 0, 0, 0, 0, 0, 0.8, 0.5, 0, 0, 0.03]);
}

// ZzFXM music: Cuddly = level 1, Depp = boss, I Am Back = level 2, Sanxion = level 3
// Mobile: bundled in js/songs/ (no network). Desktop: fetch from GitHub or use bundled.
const MUSIC_BASE = 'js/songs/';
function initMusic() {
  if (typeof zzfxX === 'undefined') return;
  try { zzfxX.resume(); } catch (e) {}
  if (musicReady) return;
  Promise.all([
    fetch(MUSIC_BASE + 'cuddly.js').then(r => r.text()),
    fetch(MUSIC_BASE + 'depp.js').then(r => r.text()),
    fetch(MUSIC_BASE + 'iamback.js').then(r => r.text()),
    fetch(MUSIC_BASE + 'sanxion.js').then(r => r.text())
  ]).then(([cuddlyText, deppText, iambackText, sanxionText]) => {
    try {
      const parse = (txt) => {
        let s = (new Function('return (' + txt + ')'))();
        if (s && s.length > 4 && typeof s[4] === 'object') s = s.slice(0, 4);
        return s;
      };
      SONG_NORMAL = parse(cuddlyText);
      SONG_BOSS = parse(deppText);
      SONG_LEVEL2 = parse(iambackText);
      SONG_LEVEL3 = parse(sanxionText);
      musicReady = true;
      if (gameState === 'play') {
        try { if (typeof zzfxX !== 'undefined' && zzfxX.resume) zzfxX.resume(); } catch (e) {}
        musicStartedThisSession = true;
        setTimeout(() => playMusicLoop(musicBossMode), 0);
      }
    } catch (e) { console.warn('Music load failed', e); }
  }).catch((e) => { console.warn('Music fetch failed', e); });
}

function playMusicLoop(isBoss) {
  if (typeof zzfxM === 'undefined' || typeof zzfxX === 'undefined') return;
  let song;
  if (isBoss && bossTest4Mode && SONG_LEVEL3) {
    song = SONG_LEVEL3; // Boss 4 tester: use one of the newer level tracks (Sanxion)
  } else if (isBoss) {
    song = SONG_BOSS;
  } else {
    const levelIndex = min(2, floor(wave / BOSS_WAVE_INTERVAL));
    song = [SONG_NORMAL, SONG_LEVEL2, SONG_LEVEL3][levelIndex] || SONG_NORMAL;
  }
  if (!song || song.length < 3) return;
  const bpm = song[3] != null ? song[3] : 120;
  try {
    if (musicNode) try { musicNode.stop(); } catch (e) {}
    const [left, right] = zzfxM(song[0], song[1], song[2], bpm);
    const ctx = zzfxX;
    const sampleRate = typeof zzfxR !== 'undefined' ? zzfxR : ctx.sampleRate;
    const buf = ctx.createBuffer(2, left.length, sampleRate);
    buf.getChannelData(0).set(left);
    buf.getChannelData(1).set(right);
    musicNode = ctx.createBufferSource();
    musicNode.buffer = buf;
    musicNode.loop = true;
    musicNode.connect(ctx.destination);
    musicNode.start(0);
  } catch (e) { console.warn('Music play failed', e); }
}

function setBossMusic(isBoss) {
  if (musicBossMode === isBoss) return;
  musicBossMode = isBoss;
  if (musicReady && gameState === 'play') playMusicLoop(isBoss);
}

function isMobileOrCapacitor() {
  if (typeof window === 'undefined') return false;
  if (window.Capacitor && (window.Capacitor.isNativePlatform ? window.Capacitor.isNativePlatform() : true))
    return true;
  return 'ontouchstart' in window && window.innerWidth <= 1024;
}

// True when we should show mobile touch UI (on mobile/capacitor but NOT using keyboard)
function useTouchUI() {
  return isMobileOrCapacitor() && !usingKeyboard;
}

function getMobileScale() {
  if (!useTouchUI()) return 1;
  return min(W, H) / 600;
}

// Mobile: fill the entire screen (no letterboxing). Works naturally on Samsung
// Note/Galaxy/Tab and all modern phones (19.5:9, 20:9, etc).
function getMobileCanvasSize() {
  const sw = window.innerWidth || 800;
  const sh = window.innerHeight || 600;
  return { w: sw, h: sh };
}

function resizeGameCanvas() {
  const c = document.querySelector('main canvas');
  if (!c) return;
  const el = document.fullscreenElement || document.webkitFullscreenElement;
  if (el) {
    const w = el.clientWidth || 800;
    const h = el.clientHeight || 600;
    resizeCanvas(w, h);
    W = width;
    H = height;
    setTimeout(function recheckFullscreenSize() {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        const el2 = document.fullscreenElement || document.webkitFullscreenElement;
        const w2 = el2.clientWidth || W;
        const h2 = el2.clientHeight || H;
        if (w2 !== W || h2 !== H) {
          resizeCanvas(w2, h2);
          W = width;
          H = height;
        }
      }
    }, 150);
  } else if (isMobileOrCapacitor()) {
    const { w, h } = getMobileCanvasSize();
    resizeCanvas(w, h);
    W = width;
    H = height;
  } else {
    resizeCanvas(800, 600);
    W = width;
    H = height;
  }
}

function setup() {
  if (isMobileOrCapacitor()) {
    const { w, h } = getMobileCanvasSize();
    createCanvas(w, h);
    W = width;
    H = height;
  } else {
    createCanvas(800, 600);
    W = 800;
    H = 600;
  }
  frameRate(60);
  highScore = parseInt(localStorage.getItem('nebulaStrikeHigh') || '0', 10);
  for (let l = 0; l < STAR_LAYERS; l++) {
    for (let i = 0; i < 80; i++) stars.push(new Star(l));
  }
  player = new Player();
  textAlign(CENTER, CENTER);
  textFont('Georgia');
  document.addEventListener('fullscreenchange', resizeGameCanvas);
  document.addEventListener('webkitfullscreenchange', resizeGameCanvas);
  window.addEventListener('resize', function onWindowResize() {
    if (!(document.fullscreenElement || document.webkitFullscreenElement)) {
      resizeGameCanvas();
    }
  });

  // Boss test launcher: skip to boss fight (open boss-test.html)
  if (typeof window !== 'undefined' && window.BOSS_TEST) {
    gameState = 'play';
    score = 0;
    lives = 3;
    wave = BOSS_WAVE_INTERVAL - 1; // next nextWave() will be wave 10 = boss
    waveEnemies = [];
    bullets = [];
    enemyBullets = [];
    enemies = [];
    powerups = [];
    particles = [];
    asteroids = [];
    boss = null;
    miniBoss = null;
    waveTitleUntil = 0;
    waveCompleteUntil = 0;
    hitStopUntil = 0;
    bossMessageText = '';
    bossMessageUntil = 0;
    comboCount = 0;
    comboUntil = 0;
    bombCooldown = 0;
    bombFlashUntil = 0;
    musicStartedThisSession = false;
    musicBossMode = false;
    nextWave(); // spawns boss (wave 10)
    player = new Player();
    // Boss test: all weapons, unlimited ammo
    player.weapons = [...WEAPON_IDS];
    player.weaponIndex = 1;
    player.weapon = 'spread';
    PICKUP_WEAPON_IDS.forEach(w => { player.ammo[w] = 9999; });
    invincibleUntil = frameCount + 90;
    shieldUntil = 0;
    waveTitleUntil = frameCount + WAVE_TITLE_FRAMES;
    window.BOSS_TEST = false; // only once
    bossTestMode = true;
  }
  if (typeof window !== 'undefined' && window.BOSS_TEST_2) {
    gameState = 'play';
    score = 0;
    lives = 3;
    wave = 99;
    waveEnemies = [];
    bullets = [];
    enemyBullets = [];
    enemies = [];
    powerups = [];
    particles = [];
    asteroids = [];
    boss = null;
    miniBoss = null;
    waveTitleUntil = 0;
    waveCompleteUntil = 0;
    hitStopUntil = 0;
    bossMessageText = '';
    bossMessageUntil = 0;
    comboCount = 0;
    comboUntil = 0;
    bombCooldown = 0;
    bombFlashUntil = 0;
    musicStartedThisSession = false;
    musicBossMode = false;
    boss = new Boss2();
    player = new Player();
    player.weapons = [...WEAPON_IDS];
    player.weaponIndex = 1;
    player.weapon = 'spread';
    PICKUP_WEAPON_IDS.forEach(w => { player.ammo[w] = 9999; });
    invincibleUntil = frameCount + 90;
    shieldUntil = 0;
    waveTitleUntil = frameCount + WAVE_TITLE_FRAMES;
    window.BOSS_TEST_2 = false;
    bossTestMode = true;
    bossTest2Mode = true;
  }
  if (typeof window !== 'undefined' && window.BOSS_TEST_3) {
    gameState = 'play';
    score = 0;
    lives = 3;
    wave = 99;
    waveEnemies = [];
    bullets = [];
    enemyBullets = [];
    enemies = [];
    powerups = [];
    particles = [];
    asteroids = [];
    boss = null;
    miniBoss = null;
    waveTitleUntil = 0;
    waveCompleteUntil = 0;
    hitStopUntil = 0;
    bossMessageText = '';
    bossMessageUntil = 0;
    comboCount = 0;
    comboUntil = 0;
    bombCooldown = 0;
    bombFlashUntil = 0;
    musicStartedThisSession = false;
    musicBossMode = false;
    boss = new Boss3();
    player = new Player();
    player.weapons = [...WEAPON_IDS];
    player.weaponIndex = 1;
    player.weapon = 'spread';
    PICKUP_WEAPON_IDS.forEach(w => { player.ammo[w] = 9999; });
    invincibleUntil = frameCount + 90;
    shieldUntil = 0;
    waveTitleUntil = frameCount + WAVE_TITLE_FRAMES;
    window.BOSS_TEST_3 = false;
    bossTestMode = true;
    bossTest3Mode = true;
  }
  if (typeof window !== 'undefined' && window.BOSS_TEST_4) {
    gameState = 'play';
    score = 0;
    lives = 3;
    wave = 99;
    waveEnemies = [];
    bullets = [];
    enemyBullets = [];
    enemies = [];
    powerups = [];
    particles = [];
    asteroids = [];
    boss = null;
    miniBoss = null;
    waveTitleUntil = 0;
    waveCompleteUntil = 0;
    hitStopUntil = 0;
    bossMessageText = '';
    bossMessageUntil = 0;
    comboCount = 0;
    comboUntil = 0;
    bombCooldown = 0;
    bombFlashUntil = 0;
    musicStartedThisSession = false;
    musicBossMode = false;
    boss = new Boss4();
    player = new Player();
    player.weapons = [...WEAPON_IDS];
    player.weaponIndex = 1;
    player.weapon = 'spread';
    PICKUP_WEAPON_IDS.forEach(w => { player.ammo[w] = 9999; });
    invincibleUntil = frameCount + 90;
    shieldUntil = 0;
    waveTitleUntil = frameCount + WAVE_TITLE_FRAMES;
    window.BOSS_TEST_4 = false;
    bossTestMode = true;
    bossTest4Mode = true;
  }
  if (typeof window !== 'undefined' && window.WAVE_TEST) {
    gameState = 'play';
    score = 0;
    lives = 3;
    wave = 0;
    waveEnemies = [];
    bullets = [];
    enemyBullets = [];
    enemies = [];
    powerups = [];
    particles = [];
    asteroids = [];
    boss = null;
    miniBoss = null;
    waveTitleUntil = 0;
    waveCompleteUntil = 0;
    hitStopUntil = 0;
    bossMessageText = '';
    bossMessageUntil = 0;
    comboCount = 0;
    comboUntil = 0;
    bombCooldown = 0;
    musicStartedThisSession = false;
    musicBossMode = false;
    waveTestMode = true;
    nextWave(); // wave becomes 1, first of 50
    invincibleUntil = frameCount + 90;
    shieldUntil = 0;
    window.WAVE_TEST = false;
  }
  if (typeof window !== 'undefined' && window.ASTEROID_RUN_TEST) {
    window.ASTEROID_RUN_TEST = false;
    startAsteroidRun();
  }
}

function draw() {
  try {
  // Ensure canvas dimensions are sane (avoid NaN/freeze if WebView reports 0 initially)
  const cw = typeof width !== 'undefined' ? width : W;
  const ch = typeof height !== 'undefined' ? height : H;
  if (cw >= 100 && ch >= 100) {
    W = cw;
    H = ch;
  } else if (W < 100 || H < 100) {
    W = max(800, W);
    H = max(600, H);
  }
  background(8, 8, 22);
  const starSpeedMult = asteroidRunMode ? asteroidRunStarSpeedMult : 1;
  stars.forEach(s => {
    const origSpeed = s.speed;
    s.speed *= starSpeedMult;
    s.update();
    s.speed = origSpeed;
    s.draw();
  });
  if (shake > 0) shake *= SHAKE_DECAY;
  // Gamepad: menu selection (up/down) and Start
  const gpad = getGamepadState();
  if (gameState === 'menu' && !showHowToPlay) {
    const maxSel = (menuScreen === 'bossSelect') ? 4 : 3;
    if (gpad.up && !lastGpUp) menuSelection = max(0, menuSelection - 1);
    if (gpad.down && !lastGpDown) menuSelection = min(maxSel, menuSelection + 1);
  }
  lastGpUp = gpad.up;
  lastGpDown = gpad.down;
  if (gpad.start && !lastGpStart) {
    initMusic();
    if (gameState === 'menu' && showHowToPlay) {
      showHowToPlay = false;
    } else if (gameState === 'continue' && continues > 0) {
      continues--;
      lives = 1;
      player.health = player.maxHealth;
      invincibleUntil = frameCount + 120;
      enemyBullets = [];
      bullets = [];
      gameState = 'play';
    } else if (gameState === 'menu') {
      if (menuScreen === 'bossSelect') {
        if (menuSelection === 4) {
          menuScreen = 'main';
          menuSelection = 2;
        } else {
          startGameFromMenu(false, menuSelection + 1);
        }
      } else {
        if (menuSelection === 2) {
          menuScreen = 'bossSelect';
          menuSelection = 0;
        } else if (menuSelection === 3) {
          startAsteroidRun();
        } else {
          startGameFromMenu(menuSelection === 1, null);
        }
      }
    } else if (gameState === 'gameover') {
      gameState = 'play';
      score = 0; lives = 3; wave = 0; waveEnemies = []; bullets = []; enemyBullets = []; enemies = []; powerups = []; particles = []; asteroids = []; boss = null; miniBoss = null; waveTitleUntil = 0;
      hitStopUntil = 0; bossMessageText = ''; bossMessageUntil = 0;
      nextWave(); player = new Player();
      if (cheatMode) {
        player.weapons = [...WEAPON_IDS];
        PICKUP_WEAPON_IDS.forEach(w => { player.ammo[w] = 9999; });
        player.bombs = 99;
      }
      invincibleUntil = frameCount + 60; shieldUntil = 0; waveCompleteUntil = 0; comboCount = 0; comboUntil = 0; bombCooldown = 0; bombFlashUntil = 0; musicStartedThisSession = false; musicBossMode = false;
      if (musicNode) { try { musicNode.stop(); } catch (e) {} musicNode = null; }
    } else if (gameState === 'play') gameState = 'paused';
    else if (gameState === 'paused') gameState = 'play';
  }
  lastGpStart = gpad.start;
  if (gameState === 'menu') drawMenu();
  else if (gameState === 'play') {
    initMusic(); // start loading music when in play (e.g. boss-test-4 opened directly)
    if (boss && !musicBossMode) setBossMusic(true);
    if (!boss && musicBossMode) setBossMusic(false);
    if (musicReady && !musicStartedThisSession) {
      musicStartedThisSession = true;
      setTimeout(() => playMusicLoop(musicBossMode), 0);
    }
    drawPlay();
  } else if (gameState === 'paused') drawPlay(true);
  else if (gameState === 'continue') drawContinue();
  else drawGameOver();
  } catch (e) {
    console.error('draw error', e);
  }
}

function startGameFromMenu(cheat, bossId) {
  cheatMode = !!cheat;
  bossBattleMode = (bossId != null);
  gameState = 'play';
  score = 0;
  lives = 3;
  wave = bossId ? 99 : 0;
  waveEnemies = [];
  bullets = [];
  enemyBullets = [];
  enemies = [];
  powerups = [];
  particles = [];
  asteroids = [];
  boss = null;
  miniBoss = null;
  waveTitleUntil = 0;
  hitStopUntil = 0;
  bossMessageText = '';
  bossMessageUntil = 0;
  comboCount = 0;
  comboUntil = 0;
  bombCooldown = 0;
  bombFlashUntil = 0;
  musicStartedThisSession = false;
  musicBossMode = false;
  bossTestMode = false;
  bossTest2Mode = false;
  bossTest3Mode = false;
  bossTest4Mode = false;
  waveTestMode = false;
  if (bossId != null) {
    if (bossId === 1) {
      nextWave();
      bossTestMode = true;
    } else if (bossId === 2) {
      boss = new Boss2();
      bossTest2Mode = true;
    } else if (bossId === 3) {
      boss = new Boss3();
      bossTest3Mode = true;
    } else if (bossId === 4) {
      boss = new Boss4();
      bossTest4Mode = true;
    }
    player = new Player();
    player.weapons = [...WEAPON_IDS];
    player.weaponIndex = 1;
    player.weapon = 'spread';
    PICKUP_WEAPON_IDS.forEach(w => { player.ammo[w] = 9999; });
    invincibleUntil = frameCount + 90;
    shieldUntil = 0;
    waveTitleUntil = frameCount + WAVE_TITLE_FRAMES;
  } else {
    nextWave();
    player = new Player();
    if (cheatMode) {
      player.weapons = [...WEAPON_IDS];
      PICKUP_WEAPON_IDS.forEach(w => { player.ammo[w] = 9999; });
      player.bombs = 99;
    }
    invincibleUntil = frameCount + 60;
    shieldUntil = 0;
  }
  if (musicNode) { try { musicNode.stop(); } catch (e) {} musicNode = null; }
}

class WingmanShip {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.targetX = x;
    this.targetY = y;
    this.w = 28;
    this.h = 32;
    this.enginePhase = random(TWO_PI);
    this.alive = true;
    this.health = 3;
    this.invincibleUntil = 0;
    this.bankAngle = 0;
  }
  update(corridorX, corridorW) {
    if (!this.alive) return;
    this.enginePhase += 0.2;

    // Independent AI: full-screen 2D danger grid — sees entire visible field
    const halfGap = corridorW / 2;
    this.wanderPhase = (this.wanderPhase || 0) + 0.012;
    const leftEdge = corridorX - halfGap + 20;
    const rightEdge = corridorX + halfGap - 20;
    const safeR = this.w / 2 + 6;

    // Fine 2D grid: full corridor width, full vertical play area
    const gCols = 16;
    const gRows = 10;
    const yMin = H * 0.2, yMax = H * 0.9;
    const cellW = (rightEdge - leftEdge) / gCols;
    const cellH = (yMax - yMin) / gRows;
    const grid = [];
    for (let r = 0; r < gRows; r++) {
      grid[r] = new Array(gCols).fill(0);
    }

    // Project EVERY asteroid on screen forward in time — full visible field
    for (let i = 0; i < asteroids.length; i++) {
      const a = asteroids[i];
      for (let t = 0; t <= 90; t += 5) {
        const futX = a.x + a.vx * t;
        const futY = a.y + a.vy * t;
        if (futY < yMin - 100 || futY > yMax + 100) continue;
        if (futX < leftEdge - 100 || futX > rightEdge + 100) continue;
        const dangerR = a.r + safeR;
        const timeWeight = 1 - (t / 95) * 0.4;
        for (let r = 0; r < gRows; r++) {
          const cy = yMin + (r + 0.5) * cellH;
          const dyAbs = abs(cy - futY);
          if (dyAbs > dangerR + cellH) continue;
          for (let c = 0; c < gCols; c++) {
            const cx = leftEdge + (c + 0.5) * cellW;
            const dxv = cx - futX;
            const dist = sqrt(dxv * dxv + (cy - futY) * (cy - futY));
            if (dist < dangerR) {
              grid[r][c] -= 800 * timeWeight;
            } else if (dist < dangerR + 50) {
              grid[r][c] -= (dangerR + 50 - dist) * 8 * timeWeight;
            }
          }
        }
      }
    }

    // Bonuses/penalties
    for (let r = 0; r < gRows; r++) {
      const cy = yMin + (r + 0.5) * cellH;
      for (let c = 0; c < gCols; c++) {
        const cx = leftEdge + (c + 0.5) * cellW;
        // Hard avoid the player
        const pDist = sqrt((cx - player.x) ** 2 + (cy - player.y) ** 2);
        if (pDist < 70) grid[r][c] -= (70 - pDist) * 4;
        // Prefer corridor center (gentle)
        grid[r][c] += (halfGap - abs(cx - corridorX)) * 0.1;
      }
    }

    // Find the best cell
    let bestScore = -Infinity, bestR = 0, bestC = 0;
    for (let r = 0; r < gRows; r++) {
      for (let c = 0; c < gCols; c++) {
        if (grid[r][c] > bestScore) {
          bestScore = grid[r][c];
          bestR = r;
          bestC = c;
        }
      }
    }
    let goalX = leftEdge + (bestC + 0.5) * cellW + sin(this.wanderPhase) * 5;
    let goalY = yMin + (bestR + 0.5) * cellH + sin(this.wanderPhase * 0.7) * 3;
    goalX = constrain(goalX, leftEdge, rightEdge);
    goalY = constrain(goalY, yMin, yMax);

    // Move toward safest cell — same speed as the player
    const dx = goalX - this.x;
    const dy = goalY - this.y;
    const d = sqrt(dx * dx + dy * dy);
    const speed = PLAYER_SPEED;
    if (d > 1) {
      this.x += (dx / d) * min(speed, d);
      this.y += (dy / d) * min(speed, d);
    }
    this.x = constrain(this.x, this.w / 2, W - this.w / 2);
    this.y = constrain(this.y, this.h / 2, H - this.h / 2);

    // Bank angle based on horizontal movement
    this.bankAngle = constrain(dx * 0.04, -0.3, 0.3);

    // Collision with asteroids
    if (frameCount > this.invincibleUntil) {
      for (let i = asteroids.length - 1; i >= 0; i--) {
        const a = asteroids[i];
        const adx = this.x - a.x;
        const ady = this.y - a.y;
        if (sqrt(adx * adx + ady * ady) < a.r + this.w / 2 - 6) {
          this.health--;
          this.invincibleUntil = frameCount + 40;
          shake = max(shake, 8);
          particles.push(...Array.from({ length: 8 }, () =>
            new Particle(this.x, this.y, random(-3, 3), random(-3, 3), [255, 140, 60], 18)
          ));
          asteroids.splice(i, 1);
          if (this.health <= 0) {
            this.alive = false;
            particles.push(...Array.from({ length: 20 }, () =>
              new Particle(this.x, this.y, random(-4, 4), random(-4, 4), [255, 200, 80], 30)
            ));
          }
          break;
        }
      }
    }
  }
  draw() {
    if (!this.alive) return;
    const sx = this.x + random(-shake, shake);
    const sy = this.y + random(-shake, shake);
    const inv = frameCount < this.invincibleUntil ? (sin(frameCount * 0.3) > 0 ? 255 : 100) : 255;
    push();
    translate(sx, sy);
    rotate(this.bankAngle);

    // Engine glow
    const flicker = 0.8 + 0.2 * sin(this.enginePhase);
    noStroke();
    fill(80, 200, 255, 60 * flicker);
    ellipse(0, this.h / 2 + 6, 14, 18 + 4 * sin(this.enginePhase * 0.7));
    fill(140, 230, 255, 120 * flicker);
    ellipse(0, this.h / 2 + 4, 8, 12);

    // Hull — green-tinted sister ship
    noStroke();
    fill(60, 200, 140, inv);
    beginShape();
    vertex(0, -this.h / 2 + 4);
    vertex(this.w / 2 - 2, this.h / 4);
    vertex(this.w / 4, this.h / 2);
    vertex(0, this.h / 2 - 4);
    vertex(-this.w / 4, this.h / 2);
    vertex(-this.w / 2 + 2, this.h / 4);
    endShape(CLOSE);

    // Outline glow
    noFill();
    stroke(80, 255, 180, 60);
    strokeWeight(1.5);
    beginShape();
    vertex(0, -this.h / 2 + 4);
    vertex(this.w / 2 - 2, this.h / 4);
    vertex(this.w / 4, this.h / 2);
    vertex(0, this.h / 2 - 4);
    vertex(-this.w / 4, this.h / 2);
    vertex(-this.w / 2 + 2, this.h / 4);
    endShape(CLOSE);
    noStroke();

    // Cockpit
    fill(100, 255, 200, inv);
    ellipse(0, -4, 12, 16);

    // Wing accents
    fill(40, 160, 120, inv);
    triangle(-this.w / 2, this.h / 4, -this.w / 2 - 4, this.h / 4 + 6, -this.w / 4, this.h / 2);
    triangle(this.w / 2, this.h / 4, this.w / 2 + 4, this.h / 4 + 6, this.w / 4, this.h / 2);

    pop();

    // Callsign label
    if (inv > 200) {
      fill(80, 255, 180, 80);
      noStroke();
      textSize(8);
      textAlign(CENTER, CENTER);
      text('WING-2', sx, sy - this.h / 2 - 8);
    }
  }
}

function startAsteroidRun() {
  gameState = 'play';
  asteroidRunMode = true;
  asteroidRunTimer = 0;
  asteroidRunScore = 0;
  asteroidRunCorridorY = H / 2;
  asteroidRunCorridorVY = 0;
  asteroidRunStarSpeedMult = 1;
  cheatMode = false;
  bossBattleMode = false;
  bossTestMode = false;
  bossTest2Mode = false;
  bossTest3Mode = false;
  bossTest4Mode = false;
  waveTestMode = false;
  score = 0;
  lives = 1;
  wave = 0;
  waveEnemies = [];
  bullets = [];
  enemyBullets = [];
  enemies = [];
  powerups = [];
  particles = [];
  asteroids = [];
  boss = null;
  miniBoss = null;
  waveTitleUntil = 0;
  hitStopUntil = 0;
  bombCooldown = 0;
  bombFlashUntil = 0;
  comboCount = 0;
  comboUntil = 0;
  musicStartedThisSession = false;
  musicBossMode = false;
  player = new Player();
  player.x = W / 2;
  player.y = H * 0.8;
  player.bombs = 0;
  invincibleUntil = frameCount + 90;
  shieldUntil = 0;
  wingman = new WingmanShip(W / 2 + 80, H * 0.7);
  wingman.invincibleUntil = frameCount + 90;
  if (musicNode) { try { musicNode.stop(); } catch (e) {} musicNode = null; }
}

function updateAsteroidRun() {
  if (!asteroidRunMode) return;
  asteroidRunTimer++;
  const progress = asteroidRunTimer / ASTEROID_RUN_DURATION;
  // Ease-in curve; freezes for the last 20 seconds so difficulty plateaus
  const cappedProgress = min(progress, 40 / 60);
  const rawDiff = pow(cappedProgress, 1.6);
  const difficulty = min(0.88, rawDiff < 0.65 ? rawDiff : 0.65 + (rawDiff - 0.65) * 0.66);

  asteroidRunStarSpeedMult = 1 + difficulty * 2.5;
  const baseSpeed = 1.2 + difficulty * 4.8;

  const waveAmplitude = difficulty * difficulty * 140;
  const waveFreq = 0.006 + difficulty * 0.012;
  asteroidRunCorridorY = W / 2 + sin(asteroidRunTimer * waveFreq) * waveAmplitude
    + sin(asteroidRunTimer * waveFreq * 2.3 + 1.5) * waveAmplitude * 0.35;
  asteroidRunCorridorY = constrain(asteroidRunCorridorY, 80, W - 80);

  // Corridor: wide open (280) → tight but survivable (110) over the run
  const corridorW = max(110, ASTEROID_RUN_CORRIDOR_W - difficulty * 190);

  // Spawn rate: sparse early (every 6 frames) → dense late (every 1)
  const spawnRate = max(1, floor(6 - difficulty * 5));
  if (frameCount % spawnRate === 0) {
    const gap = corridorW / 2;
    const corridorLeft = asteroidRunCorridorY - gap;
    const corridorRight = asteroidRunCorridorY + gap;
    const count = 1 + floor(difficulty * 3.5);
    for (let i = 0; i < count; i++) {
      let ax;
      if (random(1) < 0.5) {
        ax = random(0, max(0, corridorLeft - 20));
      } else {
        ax = random(min(W, corridorRight + 20), W);
      }
      const ay = -random(30);
      const a = new Asteroid(ax, ay, false);
      a.vx = random(-0.5, 0.5);
      a.vy = baseSpeed + random(1.5);
      // Varied sizes: tiny, normal, large — bigger ones more common later
      const sizeRoll = random(1);
      if (sizeRoll < 0.15) {
        a.r = 8 + random(6);
      } else if (sizeRoll < 0.75 + difficulty * 0.1) {
        a.r = 16 + random(16);
      } else {
        a.r = 34 + random(18);
      }
      a.verts = [];
      const n = 6 + floor(random(5));
      for (let j = 0; j < n; j++) {
        const ang = (j / n) * TWO_PI + random(0.5);
        a.verts.push({ a: ang, r: a.r * (0.6 + random(0.4)) });
      }
      asteroids.push(a);
    }

    // Huge scenic asteroids along corridor edges — always present for atmosphere
    if (frameCount % max(4, 12 - floor(difficulty * 8)) === 0) {
      const side = random(1) < 0.5 ? 0 : 1;
      let hx;
      if (side === 0) {
        hx = random(0, max(10, corridorLeft - 40));
      } else {
        hx = random(min(W - 10, corridorRight + 40), W);
      }
      const ha = new Asteroid(hx, -80, false);
      ha.r = 50 + random(40);
      ha.vx = random(-0.3, 0.3);
      ha.vy = baseSpeed * 0.5 + random(0.8);
      ha.verts = [];
      const hn = 8 + floor(random(5));
      for (let j = 0; j < hn; j++) {
        const ang = (j / hn) * TWO_PI + random(0.5);
        ha.verts.push({ a: ang, r: ha.r * (0.55 + random(0.45)) });
      }
      asteroids.push(ha);
    }

    // Rogue asteroids inside the corridor — rare, only after 50% difficulty
    if (difficulty > 0.5 && random(1) < min(0.1, (difficulty - 0.5) * 0.2)) {
      const rx = asteroidRunCorridorY + random(-gap * 0.6, gap * 0.6);
      const ra = new Asteroid(rx, -20, false);
      ra.vx = random(-1.5, 1.5);
      ra.vy = baseSpeed * 1.4 + random(2);
      const rogueRoll = random(1);
      ra.r = rogueRoll < 0.4 ? (8 + random(6)) : (12 + random(14));
      ra.verts = [];
      const n = 5 + floor(random(4));
      for (let j = 0; j < n; j++) {
        const ang = (j / n) * TWO_PI + random(0.5);
        ra.verts.push({ a: ang, r: ra.r * (0.6 + random(0.4)) });
      }
      asteroids.push(ra);
    }
  }

  // Move asteroids downward
  asteroids = asteroids.filter(a => {
    a.x += a.vx;
    a.y += a.vy;
    return a.y < H + 60;
  });

  // Collision with player
  if (frameCount > invincibleUntil && frameCount > shieldUntil) {
    for (let i = asteroids.length - 1; i >= 0; i--) {
      const a = asteroids[i];
      const dx = player.x - a.x;
      const dy = player.y - a.y;
      if (sqrt(dx * dx + dy * dy) < a.r + player.w / 2 - 4) {
        if (!cheatMode) {
          player.health -= 1;
          shake = 15;
          particles.push(...Array.from({ length: 12 }, () =>
            new Particle(player.x, player.y, random(-3, 3), random(-3, 3), [255, 180, 80], 20)
          ));
          if (player.health <= 0) {
            lives = 0;
            gameState = 'gameover';
            asteroidRunScore = floor(asteroidRunTimer / 60 * 100);
            if (asteroidRunScore > asteroidRunBest) asteroidRunBest = asteroidRunScore;
          }
          invincibleUntil = frameCount + 30;
        }
        asteroids.splice(i, 1);
        break;
      }
    }
  }

  // Update wingman
  if (wingman && wingman.alive) {
    wingman.update(asteroidRunCorridorY, corridorW);
  }

  // Score = time survived
  asteroidRunScore = floor(asteroidRunTimer / 60 * 100);

  // Win condition: survived the full duration
  if (asteroidRunTimer >= ASTEROID_RUN_DURATION) {
    if (asteroidRunScore > asteroidRunBest) asteroidRunBest = asteroidRunScore;
    gameState = 'gameover';
  }
}

function drawAsteroidRunHUD() {
  if (!asteroidRunMode) return;
  const progress = min(1, asteroidRunTimer / ASTEROID_RUN_DURATION);
  const timeLeft = max(0, (ASTEROID_RUN_DURATION - asteroidRunTimer) / 60);
  const ms = getMobileScale();

  // Timer bar at top
  noStroke();
  fill(30, 40, 60, 180);
  rect(W * 0.1, 12, W * 0.8, 14, 7);
  fill(80, 180, 255, 220);
  rect(W * 0.1, 12, W * 0.8 * progress, 14, 7);

  // Time text
  fill(255);
  textSize(16 * ms);
  textAlign(CENTER, CENTER);
  text(timeLeft.toFixed(1) + 's', W / 2, 36);

  // Mode label
  fill(255, 200, 80);
  textSize(12 * ms);
  text('ASTEROID RUN', W / 2, 52);

  // Draw corridor guide lines (subtle vertical dotted lines showing the safe path ahead)
  const rawD = pow(asteroidRunTimer / ASTEROID_RUN_DURATION, 1.6);
  const d = min(0.88, rawD < 0.65 ? rawD : 0.65 + (rawD - 0.65) * 0.66);
  const corridorW = max(110, ASTEROID_RUN_CORRIDOR_W - d * 190);
  const gap = corridorW / 2;
  stroke(80, 160, 255, 40);
  strokeWeight(1);
  for (let sy = 0; sy < H; sy += 30) {
    const futureT = asteroidRunTimer + sy * 0.3;
    const difficulty = d;
    const waveAmplitude = difficulty * difficulty * 140;
    const waveFreq = 0.006 + difficulty * 0.012;
    const cx = W / 2 + sin(futureT * waveFreq) * waveAmplitude
      + sin(futureT * waveFreq * 2.3 + 1.5) * waveAmplitude * 0.4;
    const cxClamped = constrain(cx, 60, W - 60);
    point(cxClamped - gap, sy);
    point(cxClamped + gap, sy);
  }
  noStroke();

  // Health bar — player
  const hw = 70 * ms;
  fill(60, 60, 70);
  rect(14, 60, hw, 8 * ms, 4);
  fill(255, 100, 100);
  rect(14, 60, hw * max(0, player.health / player.maxHealth), 8 * ms, 4);
  fill(255);
  textSize(10 * ms);
  textAlign(LEFT, CENTER);
  text('YOU', 14 + hw + 6, 64);

  // Health bar — wingman
  if (wingman) {
    const wy = 76;
    fill(60, 60, 70);
    rect(14, wy, hw, 8 * ms, 4);
    if (wingman.alive) {
      fill(80, 255, 160);
      rect(14, wy, hw * max(0, wingman.health / 3), 8 * ms, 4);
    }
    fill(wingman.alive ? 80 : 120, wingman.alive ? 255 : 120, wingman.alive ? 180 : 120);
    textSize(10 * ms);
    text(wingman.alive ? 'WING-2' : 'WING-2 LOST', 14 + hw + 6, wy + 4);
  }

  textAlign(CENTER, CENTER);
}

function drawMenuShip(cx, cy, pulse, t) {
  push();
  translate(cx, cy);
  const bob = 3 * sin(t * 1.2);
  translate(0, bob);
  scale(2.2 * pulse);
  noStroke();

  // Hull shadow / depth
  fill(18, 25, 45);
  beginShape();
  vertex(0, -28);
  vertex(22, 8);
  vertex(12, 32);
  vertex(0, 26);
  vertex(-12, 32);
  vertex(-22, 8);
  endShape(CLOSE);

  // Main hull — dark blue-grey
  fill(28, 42, 75);
  beginShape();
  vertex(0, -26);
  vertex(20, 6);
  vertex(10, 30);
  vertex(0, 24);
  vertex(-10, 30);
  vertex(-20, 6);
  endShape(CLOSE);

  // Mid hull — armour
  fill(42, 62, 110);
  beginShape();
  vertex(0, -22);
  vertex(16, 2);
  vertex(8, 24);
  vertex(0, 20);
  vertex(-8, 24);
  vertex(-16, 2);
  endShape(CLOSE);

  // Nose / cockpit strip
  fill(55, 85, 150);
  beginShape();
  vertex(0, -20);
  vertex(12, 0);
  vertex(0, 18);
  vertex(-12, 0);
  endShape(CLOSE);

  // Cockpit canopy — bright
  fill(100, 200, 255, 220);
  ellipse(0, -2, 18, 22);
  fill(160, 230, 255, 180);
  ellipse(0, -2, 12, 16);
  fill(220, 248, 255, 140);
  ellipse(0, -3, 6, 10);

  // Wing panels (swept, battle-ready)
  fill(35, 52, 95);
  beginShape();
  vertex(-20, 4);
  vertex(-38, -4);
  vertex(-24, 20);
  vertex(-14, 14);
  endShape(CLOSE);
  beginShape();
  vertex(20, 4);
  vertex(38, -4);
  vertex(24, 20);
  vertex(14, 14);
  endShape(CLOSE);
  fill(50, 75, 130);
  beginShape();
  vertex(-18, 6);
  vertex(-34, -2);
  vertex(-22, 16);
  vertex(-12, 12);
  endShape(CLOSE);
  beginShape();
  vertex(18, 6);
  vertex(34, -2);
  vertex(22, 16);
  vertex(12, 12);
  endShape(CLOSE);

  // Dual cannons (under nose)
  fill(40, 50, 70);
  rect(-14, -8, 10, 20);
  rect(4, -8, 10, 20);
  fill(80, 180, 255, 200);
  rect(-12, -10, 6, 14);
  rect(6, -10, 6, 14);
  fill(140, 220, 255, 180 + 60 * sin(t * 3));
  rect(-11, -12, 4, 10);
  rect(7, -12, 4, 10);

  // Wing tip hardpoints (missile/weapon look)
  fill(60, 80, 120);
  ellipse(-32, 0, 12, 8);
  ellipse(32, 0, 12, 8);
  fill(90, 140, 200);
  ellipse(-32, 0, 6, 4);
  ellipse(32, 0, 6, 4);

  // Engine nacelles
  fill(25, 38, 65);
  ellipse(-10, 28, 16, 20);
  ellipse(10, 28, 16, 20);
  fill(40, 65, 110);
  ellipse(-10, 28, 12, 16);
  ellipse(10, 28, 12, 16);
  const engineGlow = 140 + 80 * sin(t * 4);
  fill(80, 200, 255, engineGlow);
  ellipse(-10, 32, 14, 18);
  ellipse(10, 32, 14, 18);
  fill(150, 230, 255, engineGlow * 0.9);
  ellipse(-10, 34, 8, 12);
  ellipse(10, 34, 8, 12);
  fill(220, 248, 255, 160 + 60 * sin(t * 5));
  ellipse(-10, 36, 4, 8);
  ellipse(10, 36, 4, 8);

  // Hull accent lines
  stroke(70, 120, 200, 120);
  strokeWeight(1.5);
  noFill();
  line(-12, 8, 12, 8);
  line(-8, -14, 0, -20);
  line(8, -14, 0, -20);
  noStroke();

  // Outer glow (ship ready for battle)
  noFill();
  stroke(100, 180, 255, 25 + 15 * sin(t * 2));
  strokeWeight(2);
  beginShape();
  vertex(0, -30);
  vertex(24, 10);
  vertex(14, 34);
  vertex(0, 28);
  vertex(-14, 34);
  vertex(-24, 10);
  endShape(CLOSE);
  noStroke();

  pop();
}

function drawMenu() {
  if (showHowToPlay) {
    drawHowToPlay();
    return;
  }
  const t = frameCount * 0.02;
  const titlePulse = 1 + 0.025 * sin(frameCount * 0.06);
  const ms = getMobileScale();
  const btnW = min(W - 80, 280) * ms;
  const btnH = max(48, 44 * ms);
  const gap = 12 * ms;
  const pad = 24 * ms;

  // Subtle vignette
  noStroke();
  fill(0, 0, 12, 70);
  rect(0, 0, W, 60);
  rect(0, H - 60, W, 60);
  rect(0, 0, 80, H);
  rect(W - 80, 0, 80, H);
  if (typeof drawingContext !== 'undefined') drawingContext.shadowBlur = 0;

  // Ambient drift particles
  for (let i = 0; i < 18; i++) {
    const seed = i * 1.7;
    const px = W * (0.15 + 0.7 * (sin(t + seed) * 0.5 + 0.5));
    const py = H * (0.1 + 0.8 * (sin(t * 0.8 + seed * 1.2) * 0.5 + 0.5));
    const size = 1.2 + sin(t * 0.4 + i) * 0.6;
    fill(100, 140, 220, 35 + 25 * sin(t + i * 0.3));
    ellipse(px, py, size * 2, size * 2);
  }

  if (menuScreen === 'bossSelect') {
    // Boss select submenu
    textAlign(CENTER, CENTER);
    fill(255, 255, 255);
    textSize(28 * ms);
    textStyle(BOLD);
    text('Choose Boss', W / 2, pad + 28 * ms);
    textStyle(NORMAL);
    const bosses = [
      { id: 1, label: 'Boss 1 — First Boss' },
      { id: 2, label: 'Boss 2 — Leviathan' },
      { id: 3, label: 'Boss 3 — Lightning Wing' },
      { id: 4, label: 'Boss 4 — Fire Starter' }
    ];
    let y = pad + 70 * ms;
    window._menuButtonBounds = [];
    for (let i = 0; i < bosses.length; i++) {
      const left = W / 2 - btnW / 2;
      const top = y;
      window._menuButtonBounds.push({ id: 'boss' + bosses[i].id, left, top, right: left + btnW, bottom: top + btnH });
      fill(60, 80, 140, 220);
      rect(left, top, btnW, btnH, 10 * ms);
      fill(255, 255, 255);
      textSize(16 * ms);
      text(bosses[i].label, W / 2, top + btnH / 2);
      y += btnH + gap;
    }
    // Back button
    const backLeft = W / 2 - btnW / 2;
    const backTop = y;
    window._menuButtonBounds.push({ id: 'back', left: backLeft, top: backTop, right: backLeft + btnW, bottom: backTop + btnH });
    fill(80, 60, 100, 200);
    rect(backLeft, backTop, btnW, btnH, 10 * ms);
    fill(200, 180, 220);
    textSize(16 * ms);
    text('← Back', W / 2, backTop + btnH / 2);
  } else {
    // Main menu
    drawMenuShip(W / 2, H / 2 - 50, titlePulse, t);
    push();
    translate(W / 2, H / 2 - 60);
    scale(titlePulse);
    textAlign(CENTER, CENTER);
    textFont('Georgia');
    if (typeof drawingContext !== 'undefined') {
      drawingContext.shadowColor = 'rgba(80, 130, 220, 0.85)';
      drawingContext.shadowBlur = 28;
    }
    fill(255, 255, 255);
    textSize(42 * ms);
    textStyle(BOLD);
    text('NEBULA STRIKE', 0, 0);
    if (typeof drawingContext !== 'undefined') drawingContext.shadowBlur = 0;
    textStyle(NORMAL);
    pop();

    fill(150, 180, 230, 200);
    textSize(14 * ms);
    text('Destroy the swarm. Survive the waves.', W / 2, H / 2 - 30);

    // Buttons: Start, Cheat, Boss Battle, Asteroid Run
    const buttons = [
      { id: 'start', label: 'Start Game' },
      { id: 'cheat', label: 'Cheat — Unlimited ammo & no damage' },
      { id: 'boss', label: 'Boss Battle' },
      { id: 'asteroidRun', label: 'Asteroid Run — Survive the field' }
    ];
    let y = H / 2 + 8;
    window._menuButtonBounds = [];
    for (let i = 0; i < buttons.length; i++) {
      const left = W / 2 - btnW / 2;
      const top = y;
      window._menuButtonBounds.push({ id: buttons[i].id, left, top, right: left + btnW, bottom: top + btnH });
      const selected = (i === menuSelection);
      fill(selected ? 80 : 50, selected ? 120 : 80, 180, 230);
      rect(left, top, btnW, btnH, 10 * ms);
      stroke(120, 160, 255, 180);
      strokeWeight(selected ? 2 : 1);
      noFill();
      rect(left, top, btnW, btnH, 10 * ms);
      noStroke();
      fill(255, 255, 255);
      textSize(16 * ms);
      textAlign(CENTER, CENTER);
      text(buttons[i].label, W / 2, top + btnH / 2);
      y += btnH + gap;
    }
  }

  // Footer: How to play, High score
  fill(120, 150, 200, 220);
  textSize(12 * ms);
  text('H — How to play    F — Fullscreen', W / 2, H - 30);
  if (highScore > 0) {
    fill(160, 190, 240);
    textSize(14 * ms);
    text('High score: ' + highScore, W / 2, H - 12);
  }
}

function drawHowToPlay() {
  noStroke();
  fill(0, 0, 15, 230);
  rect(0, 0, W, H);
  fill(40, 50, 80, 200);
  const panelW = min(W - 80, 520);
  const panelH = 320;
  rect(W / 2 - panelW / 2 - 4, H / 2 - panelH / 2 - 4, panelW + 8, panelH + 8, 16);
  fill(25, 32, 55);
  rect(W / 2 - panelW / 2, H / 2 - panelH / 2, panelW, panelH, 12);
  stroke(90, 130, 200, 120);
  strokeWeight(2);
  noFill();
  rect(W / 2 - panelW / 2, H / 2 - panelH / 2, panelW, panelH, 12);
  noStroke();
  textAlign(CENTER, CENTER);
  fill(255, 255, 255);
  textSize(24);
  textStyle(BOLD);
  text('How to play', W / 2, H / 2 - panelH / 2 + 32);
  textStyle(NORMAL);
  fill(200, 215, 255);
  textSize(15);
  const lines = [
    'Move: Arrow keys / WASD / Left stick',
    'Fire: Space / Z / A    Weapon: Tab / Y    Bomb: G / R1 or B',
    'Afterburner (2× speed): Shift / L2    Pause: P / Start    Fullscreen: F',
    'Bombs drop from mini-bosses only. Weapon ammo is limited.',
    'Destroy waves, avoid bullets, collect power-ups.'
  ];
  for (let i = 0; i < lines.length; i++) {
    text(lines[i], W / 2, H / 2 - 70 + i * 32);
  }
  fill(255, 220, 120);
  textSize(16);
  text('Press H or Escape to close', W / 2, H / 2 + panelH / 2 - 40);
}

function drawPlay(paused = false) {
  const inHitStop = !paused && hitStopUntil > 0 && frameCount <= hitStopUntil;
  if (!paused && !inHitStop && asteroidRunMode) {
    updateAsteroidRun();
  }
  if (!paused && !inHitStop) {
  if (!asteroidRunMode) {
  // Wave spawn; short "Wave complete!" delay between waves (not on first wave)
  waveTimer++;
  if (waveEnemies.length === 0 && !boss && !miniBoss) {
    if (wave === 0) {
      nextWave();
    } else if (enemies.length === 0) {
      if (bossTestMode || bossTest2Mode || bossTest3Mode || bossTest4Mode) {
        if (bossBattleMode) {
          // Boss defeated — switch to random waves until quit
          bossTestMode = false;
          bossTest2Mode = false;
          bossTest3Mode = false;
          bossTest4Mode = false;
          waveTestMode = true;
          wave = max(1, wave);
          waveTestSpawnBudget = 20 + wave * 6 + floor(wave * wave * 0.1);
          waveTestSpawnTimer = max(5, 30 - floor(wave * 0.5));
          waveCompleteUntil = 0;
        } else {
          waveCompleteUntil = 0;
        }
      } else if (waveTestMode) {
        if (waveTestSpawnBudget <= 0) {
          if (waveCompleteUntil === 0) waveCompleteUntil = frameCount + 90;
          if (frameCount >= waveCompleteUntil) {
            nextWave();
            waveCompleteUntil = 0;
          }
        }
      } else {
        if (waveCompleteUntil === 0) waveCompleteUntil = frameCount + 90;
        if (frameCount >= waveCompleteUntil) {
          nextWave();
          waveCompleteUntil = 0;
        }
      }
    }
  }
  if (waveTestMode) {
    updateWaveTestDirector();
  } else {
    waveEnemies = waveEnemies.filter(e => {
      if (e.delay > waveTimer) return true;
      let speedOverride = (typeof e.speedMult === 'number' && e.speedMult > 0) ? e.speedMult : undefined;
      enemies.push(new Enemy(e.type, e.x, -40, speedOverride, false, roleFromType(e.type)));
      return false;
    });
  }
  } // end if (!asteroidRunMode)
  if (!asteroidRunMode) {
    asteroids = asteroids.filter(a => {
      a.update();
      return a.y < H + 40;
    });
  }
  // Update
  player.update();
  bullets.forEach(b => b.update());
  enemyBullets.forEach(b => b.update());
  enemies.forEach(e => e.update());
  powerups.forEach(p => p.update());
  if (boss) boss.update();
  if (miniBoss) miniBoss.update();
  particles.forEach(p => p.update());
  particles = particles.filter(p => p.life > 0);
  // Player bullets vs asteroids
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    if (!b.isPlayer) continue;
    for (let j = asteroids.length - 1; j >= 0; j--) {
      const a = asteroids[j];
      if (dist(b.x, b.y, a.x, a.y) < a.r + 8) {
        score += 25;
        spawnExplosion(a.x, a.y, color(180, 160, 120), 12);
        asteroids.splice(j, 1);
        bullets.splice(i, 1);
        break;
      }
    }
  }
  // Player bullets vs enemies
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    if (!b.isPlayer) continue;
    const bh = b.hitbox();
    for (let j = enemies.length - 1; j >= 0; j--) {
      const e = enemies[j];
      if (hitTest(bh, e.hitbox())) {
        e.hp -= b.damage;
        if (e.hp <= 0) {
          if (boss && boss.forceFieldOn && e.isBossAdd) {
            boss.forceFieldAddCount--;
            if (boss.forceFieldAddCount <= 0 && !boss.isBoss2) {
              boss.forceFieldOn = false;
              bossMessageText = 'Barrier down!';
              bossMessageUntil = frameCount + BOSS_MESSAGE_DURATION_DOWN;
              sfxBarrierDown();
            }
          }
          if (frameCount > comboUntil) comboCount = 0;
          comboCount++;
          comboUntil = frameCount + COMBO_TIMEOUT;
          const bonus = (comboCount > 1) ? (comboCount - 1) * COMBO_BONUS_PER : 0;
          score += e.score + bonus;
          spawnExplosion(e.x, e.y, color(e.color[0], e.color[1], e.color[2]));
          enemies.splice(j, 1);
          if (random(1) < POWERUP_DROP_CHANCE) spawnPowerUp(e.x, e.y, randomDrop('enemy'));
        }
        if (b.pierceCount !== undefined && b.pierceCount > 0) {
          b.pierceCount--;
          if (b.pierceCount <= 0) bullets.splice(i, 1);
        } else {
          bullets.splice(i, 1);
        }
        break;
      }
    }
  }
  // Player bullets vs mini-boss (only source of bombs); floating drops at 75%, 50%, 25% HP
  if (miniBoss) {
    const bhit = miniBoss.hitbox();
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      if (!b.isPlayer) continue;
      if (hitTest(b.hitbox(), bhit)) {
        applyMiniBossDamage(miniBoss, b.damage);
        bullets.splice(i, 1);
        const ratio = miniBoss.hp / miniBoss.maxHp;
        if (ratio <= 0.75 && miniBoss.lastDropThreshold > 0.75) {
          miniBoss.lastDropThreshold = 0.75;
          spawnPowerUp(miniBoss.x + random(-25, 25), miniBoss.y - 20, randomDrop('miniboss75'));
        } else if (ratio <= 0.5 && miniBoss.lastDropThreshold > 0.5) {
          miniBoss.lastDropThreshold = 0.5;
          spawnPowerUp(miniBoss.x + random(-25, 25), miniBoss.y - 20, randomDrop('miniboss50'));
        } else if (ratio <= 0.25 && miniBoss.lastDropThreshold > 0.25) {
          miniBoss.lastDropThreshold = 0.25;
          spawnPowerUp(miniBoss.x + random(-25, 25), miniBoss.y - 20, randomDrop('miniboss25'));
        }
        if (miniBoss.hp <= 0) {
          const mx = miniBoss.x, my = miniBoss.y;
          score += miniBoss.score;
          player.bombs = min(MAX_BOMBS, player.bombs + 1);
          miniBoss = null;
          spawnBigExplosion(mx, my, color(255, 100, 120));
          spawnPowerUp(mx + random(-20, 20), my, randomDrop('miniboss'));
        }
        break;
      }
    }
  }
  // Player bullets vs boss
  if (boss) {
    if (boss.isBoss2) {
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        if (!b.isPlayer) continue;
        const target = boss.getHitTarget(b);
        if (target) {
          boss.applyDamage(target, b.damage);
          bullets.splice(i, 1);
          if (boss.isDead()) {
            if (frameCount > comboUntil) comboCount = 0;
            comboCount++;
            comboUntil = frameCount + COMBO_TIMEOUT;
            const bonus = (comboCount > 1) ? (comboCount - 1) * COMBO_BONUS_PER : 0;
            const bx = boss.x, by = boss.y, bscore = boss.score;
            hitStopUntil = frameCount + BOSS_HIT_STOP_FRAMES;
            shake = 35;
            score += bscore + bonus;
            boss = null;
            spawnBigExplosion(bx, by, color(200, 50, 60));
            for (let k = 0; k < 5; k++) spawnPowerUp(bx + random(-50, 50), by, randomDrop('boss'));
          }
        }
      }
    } else if (boss.isBoss4) {
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        if (!b.isPlayer) continue;
        const target = boss.getHitTarget(b);
        if (target) {
          boss.applyDamage(target, b.damage);
          bullets.splice(i, 1);
          if (boss.isDead()) {
            if (frameCount > comboUntil) comboCount = 0;
            comboCount++;
            comboUntil = frameCount + COMBO_TIMEOUT;
            const bonus = (comboCount > 1) ? (comboCount - 1) * COMBO_BONUS_PER : 0;
            const bx = boss.x, by = boss.y, bscore = boss.score;
            hitStopUntil = frameCount + BOSS_HIT_STOP_FRAMES;
            shake = 35;
            score += bscore + bonus;
            boss = null;
            spawnBigExplosion(bx, by, color(255, 120, 60));
            for (let k = 0; k < 5; k++) spawnPowerUp(bx + random(-50, 50), by, randomDrop('boss'));
          }
        }
      }
    } else {
      const bhit = boss.hitbox();
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        if (!b.isPlayer) continue;
        if (hitTest(b.hitbox(), bhit)) {
          applyBossDamage(boss, b.damage);
          bullets.splice(i, 1);
          if (boss.hp <= 0) {
            if (frameCount > comboUntil) comboCount = 0;
            comboCount++;
            comboUntil = frameCount + COMBO_TIMEOUT;
            const bonus = (comboCount > 1) ? (comboCount - 1) * COMBO_BONUS_PER : 0;
            const bx = boss.x, by = boss.y, bscore = boss.score;
            hitStopUntil = frameCount + BOSS_HIT_STOP_FRAMES;
            shake = 28;
            score += bscore + bonus;
            boss = null;
            spawnBigExplosion(bx, by, color(180, 100, 255));
            for (let k = 0; k < 3; k++) spawnPowerUp(bx + random(-30, 30), by, randomDrop('boss'));
          }
          break;
        }
      }
    }
  }
  // Power-up collection
  const ph = player.hitbox();
  for (let i = powerups.length - 1; i >= 0; i--) {
    const pu = powerups[i];
    if (hitTest(ph, pu.hitbox())) {
      if (pu.type === 'life') { lives++; player.health = player.maxHealth; }
      else if (pu.type === 'shield') shieldUntil = frameCount + 300;
      else if (pu.type === 'bomb') player.bombs = min(MAX_BOMBS, player.bombs + 1);
      else if (isWeaponPickup(pu.type)) player.addWeapon(pu.type);
      powerups.splice(i, 1);
    }
  }
  powerups = powerups.filter(pu => pu.y < H + 30);
  // Bomb (G key)
  bombCooldown = max(0, bombCooldown - 1);
  const gp = getGamepadState();
  if (!paused && (keys['g'] || gp.bomb) && player.bombs > 0 && bombCooldown <= 0) {
    useBomb();
  }
  // Laser beam damage (while firing and heat allows)
  if (player.weapon === 'laser' && (keys[' '] || keys['z'] || gp.fire) && player.laserHeat > 0) {
    const beamLeft = player.x - 18;
    const beamW = 36;
    const beamTop = 0;
    const beamBottom = player.y - player.h / 2;
    if (frameCount % 3 === 0) {
      for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        const eh = e.hitbox();
        if (eh.x + eh.w > beamLeft && eh.x < beamLeft + beamW && eh.y + eh.h > beamTop && eh.y < beamBottom) {
          e.hp -= 1;
          if (e.hp <= 0) {
            if (boss && boss.forceFieldOn && e.isBossAdd) {
              boss.forceFieldAddCount--;
              if (boss.forceFieldAddCount <= 0 && !boss.isBoss2) {
                boss.forceFieldOn = false;
                bossMessageText = 'Barrier down!';
                bossMessageUntil = frameCount + BOSS_MESSAGE_DURATION_DOWN;
                sfxBarrierDown();
              }
            }
            score += e.score;
            spawnExplosion(e.x, e.y, color(e.color[0], e.color[1], e.color[2]));
            enemies.splice(j, 1);
            if (random(1) < POWERUP_DROP_CHANCE) {
              spawnPowerUp(e.x, e.y, randomDrop('enemy'));
            }
          }
        }
      }
      if (boss) {
        // Don't damage Boss2 during assault (flown off screen)
        const bossInAssault = boss.isBoss2 && boss.forceFieldOn && boss.y < -boss.h - 5;
        if (bossInAssault) { /* skip damage */ } else {
        const beamRect = { x: beamLeft, y: beamTop, w: beamW, h: beamBottom - beamTop };
        const bhit = boss.hitbox();
        if (bhit.x + bhit.w > beamRect.x && bhit.x < beamRect.x + beamRect.w && bhit.y + bhit.h > beamRect.y && bhit.y < beamRect.y + beamRect.h) {
          if (boss.isBoss2) {
            if (boss.shieldUp) boss.applyDamage('shield', 1);
            else if (boss.leftRocketDead && boss.rightRocketDead) boss.applyDamage('main', 1);
            if (boss.isDead()) {
              const bx = boss.x, by = boss.y, bscore = boss.score;
              hitStopUntil = frameCount + BOSS_HIT_STOP_FRAMES;
              shake = 35;
              score += bscore;
              boss = null;
              spawnBigExplosion(bx, by, color(200, 50, 60));
              for (let k = 0; k < 5; k++) spawnPowerUp(bx + random(-50, 50), by, randomDrop('boss'));
            }
          } else if (boss.isBoss4) {
            const fakeBullet = { hitbox: () => beamRect };
            const target = boss.getHitTarget(fakeBullet);
            if (target) boss.applyDamage(target, 1);
            if (boss.isDead()) {
              const bx = boss.x, by = boss.y, bscore = boss.score;
              hitStopUntil = frameCount + BOSS_HIT_STOP_FRAMES;
              shake = 35;
              score += bscore;
              boss = null;
              spawnBigExplosion(bx, by, color(255, 120, 60));
              for (let k = 0; k < 5; k++) spawnPowerUp(bx + random(-50, 50), by, randomDrop('boss'));
            }
          } else {
            applyBossDamage(boss, 1);
            if (boss.hp <= 0) {
              const bx = boss.x, by = boss.y, bscore = boss.score;
              hitStopUntil = frameCount + BOSS_HIT_STOP_FRAMES;
              shake = 28;
              score += bscore;
              boss = null;
              spawnBigExplosion(bx, by, color(180, 100, 255));
              for (let k = 0; k < 3; k++) spawnPowerUp(bx + random(-30, 30), by, randomDrop('boss'));
            }
          }
        }
        }
      }
    }
  }
  // Enemy bullets vs player (shield or health) — cheat mode: no damage
  if (frameCount >= invincibleUntil && !cheatMode) {
    const ph = player.hitbox();
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const b = enemyBullets[i];
      if (hitTest(ph, b.hitbox())) {
        enemyBullets.splice(i, 1);
        if (frameCount < shieldUntil) {
          shieldUntil = 0;
          spawnExplosion(player.x, player.y, color(100, 200, 255), 8);
        } else {
          player.health--;
          shake = 12;
          invincibleUntil = frameCount + INVINCIBLE_FRAMES;
          spawnExplosion(player.x, player.y, color(255, 200, 100), 12);
          if (player.health <= 0) {
            lives--;
            player.health = player.maxHealth;
            if (lives <= 0) {
              if (continues > 0) {
                gameState = 'continue';
                continueTimer = 420;
              } else {
                gameState = 'gameover';
              }
              spawnExplosion(player.x, player.y, color(255, 150, 80), 30);
            }
          }
        }
        break;
      }
    }
    // Boss 2 nose beam vs player (when both rockets dead)
    if (boss && boss.isBoss2 && !boss.forceFieldOn && boss.laserFiringEnd > 0 && frameCount < boss.laserFiringEnd) {
      const beamW = 24;
      const beamBox = { x: boss.x - beamW / 2, y: 0, w: beamW, h: boss.y - boss.h / 2 };
      if (hitTest(ph, beamBox)) {
        if (frameCount < shieldUntil) {
          shieldUntil = 0;
          spawnExplosion(player.x, player.y, color(100, 200, 255), 8);
        } else {
          player.health--;
          shake = 14;
          invincibleUntil = frameCount + INVINCIBLE_FRAMES;
          spawnExplosion(player.x, player.y, color(255, 120, 100), 14);
          if (player.health <= 0) {
            lives--;
            player.health = player.maxHealth;
            if (lives <= 0) {
              if (continues > 0) {
                gameState = 'continue';
                continueTimer = 420;
              } else {
                gameState = 'gameover';
              }
              spawnExplosion(player.x, player.y, color(255, 150, 80), 30);
            }
          }
        }
      }
    }
    // First boss huge lasers vs player (not during force field)
    if (boss && !boss.forceFieldOn && boss.isFirstBoss && boss.laserFiringEnd > 0 && frameCount < boss.laserFiringEnd) {
      const beamW = 28;
      const topY = boss.y + boss.h / 2;
      const leftBox = { x: boss.x - 32 - beamW / 2, y: topY, w: beamW, h: H - topY + 20 };
      const rightBox = { x: boss.x + 32 - beamW / 2, y: topY, w: beamW, h: H - topY + 20 };
      if (hitTest(ph, leftBox) || hitTest(ph, rightBox)) {
        if (frameCount < shieldUntil) {
          shieldUntil = 0;
          spawnExplosion(player.x, player.y, color(100, 200, 255), 8);
        } else {
          player.health--;
          shake = 14;
          invincibleUntil = frameCount + INVINCIBLE_FRAMES;
          spawnExplosion(player.x, player.y, color(255, 150, 100), 14);
          if (player.health <= 0) {
            lives--;
            player.health = player.maxHealth;
            if (lives <= 0) {
              if (continues > 0) {
                gameState = 'continue';
                continueTimer = 420;
              } else {
                gameState = 'gameover';
              }
              spawnExplosion(player.x, player.y, color(255, 150, 80), 30);
            }
          }
        }
      }
    }
  }
  // Player vs asteroids (collision damage) — cheat mode: no damage (skip in asteroid run — handled separately)
  if (!asteroidRunMode && frameCount >= invincibleUntil && !cheatMode) {
    const ph = player.hitbox();
    for (let i = asteroids.length - 1; i >= 0; i--) {
      const a = asteroids[i];
      if (dist(player.x, player.y, a.x, a.y) < a.r + player.w / 2) {
        player.health--;
        shake = 10;
        invincibleUntil = frameCount + INVINCIBLE_FRAMES;
        spawnExplosion(a.x, a.y, color(140, 120, 90), 14);
        asteroids.splice(i, 1);
        if (player.health <= 0) {
          lives--;
          player.health = player.maxHealth;
          if (lives <= 0) {
            if (continues > 0) {
              gameState = 'continue';
              continueTimer = 420;
            } else {
              gameState = 'gameover';
            }
            spawnExplosion(player.x, player.y, color(255, 150, 80), 30);
          }
        }
        break;
      }
    }
  }
  // Use actual canvas size so fullscreen/resize (e.g. 4K TV) never leaves us with stale W/H
  const cw = (typeof width !== 'undefined' ? width : W);
  const ch = (typeof height !== 'undefined' ? height : H);
  if (cw !== W || ch !== H) {
    W = cw;
    H = ch;
  }

  // Keep enemies in visible play area — move any that drift off-screen back to top (staggered to avoid clustering)
  const VISIBLE_X_MIN = 30;
  const VISIBLE_X_MAX = cw - 30;
  const VISIBLE_Y_MIN = -120;
  const VISIBLE_Y_MAX = ch + 40;
  const toMove = enemies.filter(e => e.x < VISIBLE_X_MIN || e.x > VISIBLE_X_MAX || e.y < VISIBLE_Y_MIN || e.y > VISIBLE_Y_MAX);
  if (toMove.length > 0) {
    const moveW = cw - 80;
    const moveStep = max(MIN_ENEMY_SPACING, moveW / toMove.length);
    toMove.forEach((e, i) => {
      e.x = 40 + moveStep * 0.5 + i * moveStep + random(-moveStep * 0.2, moveStep * 0.2);
      e.x = constrain(e.x, 40, cw - 40);
      e.y = -40 - random(50) - i * 8;
    });
  }

  // During boss fights or wave test: loop enemies back from bottom; otherwise remove
  const pad = 80;
  const isBoss2Assault = boss && boss.isBoss2 && boss.forceFieldOn;
  const loopBackFromBottom = waveTestMode || (boss != null) || isBoss2Assault;
  const toLoop = [];
  enemies = enemies.filter(e => {
    if (e.y <= ch + 50) return true;
    if (loopBackFromBottom) {
      toLoop.push(e);
      return true;
    }
    return false;
  });
  if (toLoop.length > 0) {
    const loopW = cw - pad * 2;
    const loopStep = max(MIN_ENEMY_SPACING, loopW / toLoop.length);
    toLoop.forEach((e, i) => {
      e.y = -40 - random(30) - i * 10;
      e.x = pad + loopStep * 0.5 + i * loopStep + random(-loopStep * 0.2, loopStep * 0.2);
      e.x = constrain(e.x, pad, cw - pad);
    });
  }
  bullets = bullets.filter(b => b.y > -20 && b.y < ch + 20 && b.x > -30 && b.x < cw + 30);
  enemyBullets = enemyBullets.filter(b => b.y < ch + 20);
  } // end !paused
  // Draw
  asteroids.forEach(a => a.draw());
  // Asteroid run: vertical speed lines effect
  if (asteroidRunMode) {
    const d = min(1, asteroidRunTimer / ASTEROID_RUN_DURATION * 1.2);
    const lineCount = floor(d * 20);
    stroke(120, 180, 255, 30 + d * 40);
    strokeWeight(1);
    for (let i = 0; i < lineCount; i++) {
      const lx = (noise(i * 100 + frameCount * 0.01) * W);
      const ly = (frameCount * (3 + d * 8) + i * 137) % (H + 80) - 40;
      line(lx, ly, lx, ly - 20 - d * 30);
    }
    noStroke();
  }
  if (boss) boss.draw();
  // Boss phase messages (barrier active / barrier down)
  if (bossMessageUntil > 0 && frameCount < bossMessageUntil) {
    const t = min(1, (bossMessageUntil - frameCount) / 60);
    textAlign(CENTER, CENTER);
    textSize(20);
    fill(100, 200, 255, 255 * t);
    textStyle(BOLD);
    text(bossMessageText, W / 2, 52);
    textStyle(NORMAL);
  }
  if (miniBoss) miniBoss.draw();
  enemies.forEach(e => e.draw());
  powerups.forEach(pu => pu.draw());
  enemyBullets.forEach(b => b.draw());
  bullets.forEach(b => b.draw());
  // Laser beam (behind player when active) — glowing
  if (player.weapon === 'laser' && player.laserHeat > 0 && (keys[' '] || keys['z'] || getGamepadState().fire)) {
    noStroke();
    const beamTop = 0;
    const beamBottom = player.y - player.h/2;
    const beamH = beamBottom - beamTop;
    // Outer glow
    for (let i = 5; i >= 1; i--) {
      const w = 16 + i * 12;
      fill(80, 200, 255, 25 - i * 4);
      rect(player.x - w/2, beamTop, w, beamH);
    }
    fill(100, 220, 255, 70);
    rect(player.x - 20, beamTop, 40, beamH);
    fill(120, 235, 255, 100);
    rect(player.x - 14, beamTop, 28, beamH);
    fill(180, 248, 255, 140);
    rect(player.x - 8, beamTop, 16, beamH);
    fill(220, 252, 255);
    rect(player.x - 4, beamTop, 8, beamH);
  }
  // Bomb orb: spinning indicator when player has bombs
  if (player.bombs > 0) {
    const orbAngle = frameCount * 0.07;
    const orbR = 34;
    const ox = player.x + orbR * cos(orbAngle);
    const oy = player.y + orbR * sin(orbAngle);
    const pulse = 0.85 + 0.2 * sin(frameCount * 0.15);
    push();
    translate(ox, oy);
    noStroke();
    fill(255, 100, 80, 50);
    ellipse(0, 0, 24 * pulse, 24 * pulse);
    fill(255, 140, 100, 120);
    ellipse(0, 0, 16 * pulse, 16 * pulse);
    fill(255, 180, 140);
    ellipse(0, 0, 10 * pulse, 10 * pulse);
    fill(255, 220, 200);
    ellipse(0, 0, 5 * pulse, 5 * pulse);
    pop();
  }
  if (asteroidRunMode && wingman) wingman.draw();
  player.draw();
  particles.forEach(p => p.draw());
  // UI (mobile: scale by getMobileScale(), respect safe top; desktop: unchanged)
  const ms = getMobileScale();
  const topY = useTouchUI() ? H * SAFE_TOP_FRAC : 8;
  if (asteroidRunMode) {
    drawAsteroidRunHUD();
  } else {
  fill(255);
  noStroke();
  textSize(22 * ms);
  text('Score: ' + score, 70 * ms, topY + 20 * ms);
  text('Wave ' + wave, W / 2, topY + 20 * ms);
  if (bossTestMode || bossTest2Mode || bossTest3Mode || bossTest4Mode) {
    fill(255, 200, 100);
    textSize(12 * ms);
    const label = bossTest4Mode ? 'BOSS 4' : bossTest3Mode ? 'BOSS 3' : bossTest2Mode ? 'BOSS 2' : 'BOSS 1';
    text(label, W - 60 * ms, topY + 20 * ms);
  }
  // Quit to menu (boss battle mode, random waves phase)
  if (bossBattleMode && waveTestMode) {
    const qw = 90 * ms, qh = 36 * ms;
    const qx = W - qw - 16 * ms, qy = topY;
    window._quitButtonBounds = { left: qx, top: qy, right: qx + qw, bottom: qy + qh };
    fill(120, 60, 80, 220);
    rect(qx, qy, qw, qh, 8 * ms);
    fill(255, 200, 200);
    textSize(14 * ms);
    textAlign(CENTER, CENTER);
    text('Quit', qx + qw / 2, qy + qh / 2);
  } else {
    window._quitButtonBounds = null;
  }
  if (waveTestMode && !bossBattleMode) {
    fill(255, 220, 120);
    textSize(12 * ms);
    text('WAVE TEST 1–50', W - 95 * ms, topY + 20 * ms);
  }
  textSize(22 * ms);
  fill(180, 220, 255);
  textSize(12 * ms);
  const hw = 80 * ms;
  fill(60, 60, 70);
  rect(70 * ms, topY + 34 * ms, hw, 10 * ms);
  fill(255, 100, 100);
  rect(70 * ms, topY + 34 * ms, hw * (player.health / player.maxHealth), 10 * ms);
  fill(255);
  textSize(10 * ms);
  text(player.health + '/' + player.maxHealth, 70 * ms + hw / 2, topY + 41 * ms);
  const lifeSz = 24 * ms;
  for (let i = 0; i < lives; i++) {
    fill(100, 200, 255);
    triangle(W - 60 * ms - i * lifeSz, topY + 12 * ms, W - 48 * ms - i * lifeSz, topY + 28 * ms, W - 36 * ms - i * lifeSz, topY + 12 * ms);
  }
  if (frameCount < weaponNotifyUntil) {
    const t = (weaponNotifyUntil - frameCount) / WEAPON_NOTIFY_DURATION;
    const alpha = 200 + 55 * t;
    const pad = 12 * ms;
    textSize(14 * ms);
    const tw = textWidth(weaponNotifyText);
    const boxW = tw + pad * 2, boxH = 28 * ms;
    fill(0, 0, 0, 160 * t);
    noStroke();
    rect(16 * ms, topY, boxW, boxH, 6 * ms);
    stroke(100, 180, 255, alpha * t);
    strokeWeight(1);
    noFill();
    rect(16 * ms, topY, boxW, boxH, 6 * ms);
    noStroke();
    fill(200, 230, 255, alpha);
    textAlign(LEFT, CENTER);
    text(weaponNotifyText, 16 * ms + pad, topY + boxH / 2);
    textAlign(CENTER, CENTER);
  }
  } // end asteroidRunMode HUD else
  if (!asteroidRunMode) drawWeaponHUD();
  if (frameCount < shieldUntil) {
    fill(100, 200, 255, 180);
    textSize(12 * ms);
    text('SHIELD', W / 2, topY + 44 * ms);
  }
  if (frameCount < invincibleUntil && sin(frameCount * 0.15) > 0) {
    fill(255, 200, 80, 180);
    textSize(14 * ms);
    text('INVINCIBLE', W / 2, H - 30 * ms);
  }
  if (comboCount > 1 && frameCount < comboUntil) {
    const alpha = 255 * (1 - (frameCount - (comboUntil - COMBO_TIMEOUT)) / COMBO_TIMEOUT);
    fill(255, 220, 100, alpha);
    textSize(28 * ms);
    text('x' + comboCount + ' COMBO!', W / 2, H / 2 - 30 * ms);
    fill(255, 255, 200, alpha);
    textSize(14 * ms);
    text('+' + (comboCount - 1) * COMBO_BONUS_PER + ' bonus', W / 2, H / 2 + 5 * ms);
  }
  if (waveTitleUntil && frameCount < waveTitleUntil) {
    const t = min(1, (waveTitleUntil - frameCount) / 30);
    fill(255, 255, 200, 255 * t);
    let title;
    if (bossTest4Mode) title = 'BOSS 4 — FIRE STARTER';
    else if (bossTest3Mode) title = 'BOSS 3 — LIGHTNING WING';
    else if (bossTest2Mode) title = 'BOSS 2 — LEVIATHAN';
    else if (wave % BOSS_WAVE_INTERVAL === 0 && boss) {
      if (boss.isBoss4) title = 'LEVEL 4 — FIRE STARTER';
      else if (boss.isBoss3) title = 'LEVEL 3 — LIGHTNING WING';
      else if (boss.isBoss2) title = 'LEVEL 2 — LEVIATHAN';
      else title = 'LEVEL 1 — BOSS';
    } else title = (wave % BOSS_WAVE_INTERVAL === 0 ? 'BOSS WAVE' : MINI_BOSS_WAVES.includes(wave) ? 'MINI BOSS' : 'WAVE ' + wave);
    const isBossTitle = bossTest4Mode || bossTest3Mode || bossTest2Mode || (wave % BOSS_WAVE_INTERVAL === 0 && boss);
    textSize((isBossTitle ? 38 : (wave % BOSS_WAVE_INTERVAL === 0 ? 42 : MINI_BOSS_WAVES.includes(wave) ? 32 : 34)) * ms);
    text(title, W / 2, 120 * ms);
  }
  if (waveCompleteUntil && frameCount < waveCompleteUntil) {
    const t = (waveCompleteUntil - frameCount) / 90;
    fill(150, 255, 180, 255 * t);
    textSize(36 * ms);
    text('Wave complete!', W / 2, H / 2 - 20 * ms);
    fill(200, 255, 220, 200 * t);
    textSize(16 * ms);
    text('Next wave in ' + ceil((waveCompleteUntil - frameCount) / 60) + '...', W / 2, H / 2 + 25 * ms);
  }
  // Bomb nuke flash — bright blue screen flash that fades
  if (frameCount < bombFlashUntil) {
    const elapsed = bombFlashUntil - frameCount;
    const alpha = min(255, 180 + 75 * (1 - elapsed / 35));
    noStroke();
    fill(120, 200, 255, alpha);
    rect(0, 0, W, H);
  }
  if (paused) {
    fill(0, 0, 0, 180);
    rect(0, 0, W, H);
    fill(255);
    textSize(48 * ms);
    text('PAUSED', W / 2, H / 2 - 50 * ms);
    if (useTouchUI()) {
      const btnW = 180 * ms, btnH = 52 * ms;
      const btnLeft = W / 2 - btnW / 2, btnTop = H / 2 - 10;
      fill(80, 140, 220, 220);
      rect(btnLeft, btnTop, btnW, btnH, 12 * ms);
      fill(255);
      textSize(22 * ms);
      text('Resume', W / 2, btnTop + btnH / 2);
      window._pauseResumeBounds = { left: btnLeft, right: btnLeft + btnW, top: btnTop, bottom: btnTop + btnH };
    } else {
      fill(200, 220, 255);
      textSize(18 * ms);
      text('P or Escape — resume', W / 2, H / 2 + 30 * ms);
      window._pauseResumeBounds = null;
    }
  } else {
    window._pauseResumeBounds = null;
  }
  // On-screen touch controls (mobile / APK only)
  if (useTouchUI() && (gameState === 'play' || gameState === 'paused')) {
    drawOnScreenControls();
  }
}

// Mobile HUD only: move/fire invisible. Top-left: weapon (tap = cycle), bomb (tap = use), vertical stack.
function drawOnScreenControls() {
  noStroke();
  const weapon = getWeaponIconBounds();
  const bomb = getBombIconBounds();
  const iconR = weapon.r;
  const iconSize = iconR * 2;

  // Weapon icon — square with turret, color changes with weapon
  drawWeaponIcon(weapon.cx, weapon.cy, player.weapon, iconSize);
  if (player.weapon !== 'default') {
    const ammo = player.ammo[player.weapon] || 0;
    fill(ammo > 10 ? 200 : 255, ammo > 10 ? 200 : 100, 100);
    textSize(max(9, iconR * 0.5));
    textAlign(CENTER, CENTER);
    text(cheatMode ? '∞' : ammo, weapon.cx, weapon.cy + iconR * 0.9);
  }

  // Bomb icon — square with radioactive symbol
  drawBombIcon(bomb.cx, bomb.cy, player.bombs, iconSize);
  textAlign(CENTER, CENTER);
}

function drawContinue() {
  continueTimer--;
  if (continueTimer <= 0) {
    gameState = 'gameover';
    return;
  }
  particles.forEach(p => { p.update(); p.draw(); });
  particles = particles.filter(p => p.life > 0);
  push();
  translate(W / 2, H / 2);
  fill(255, 100, 80);
  textSize(42);
  text('GAME OVER', 0, -60);
  fill(255, 220, 100);
  textSize(26);
  text('Continue?', 0, -15);
  fill(200, 220, 255);
  textSize(20);
  text(continues + ' continue' + (continues !== 1 ? 's' : '') + ' left', 0, 25);
  text('SPACE or Start = Yes', 0, 55);
  text('Wait ' + ceil(continueTimer / 60) + ' sec to quit', 0, 85);
  fill(150, 170, 200);
  textSize(14);
  text('Score: ' + score, 0, 115);
  pop();
}

function drawGameOver() {
  particles.forEach(p => { p.update(); p.draw(); });
  particles = particles.filter(p => p.life > 0);
  if (asteroidRunMode) {
    push();
    translate(W / 2, H / 2);
    const survived = asteroidRunTimer >= ASTEROID_RUN_DURATION;
    if (survived) {
      fill(80, 255, 150);
      textSize(42);
      text('RUN COMPLETE!', 0, -50);
    } else {
      fill(255, 100, 80);
      textSize(42);
      text('DESTROYED', 0, -50);
    }
    fill(255);
    textSize(24);
    const timeSurvived = (min(asteroidRunTimer, ASTEROID_RUN_DURATION) / 60).toFixed(1);
    text('Time: ' + timeSurvived + 's / 60s', 0, 0);
    fill(200, 220, 255);
    textSize(20);
    text('Score: ' + asteroidRunScore, 0, 35);
    if (wingman) {
      fill(wingman.alive ? 80 : 200, wingman.alive ? 255 : 120, wingman.alive ? 160 : 120);
      textSize(16);
      text(wingman.alive ? 'Wingman survived!' : 'Wingman lost', 0, 60);
    }
    if (asteroidRunBest > 0) {
      fill(255, 220, 100);
      textSize(16);
      text('Best: ' + asteroidRunBest, 0, 82);
    }
    fill(150, 180, 230);
    textSize(18);
    text('Press SPACE to return to menu', 0, 115);
    pop();
    return;
  }
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('nebulaStrikeHigh', String(highScore));
  }
  push();
  translate(W / 2, H / 2);
  fill(255, 100, 80);
  textSize(42);
  text('GAME OVER', 0, -40);
  fill(255);
  textSize(24);
  text('Score: ' + score, 0, 20);
  if (highScore === score) {
    fill(255, 220, 100);
    text('New high score!', 0, 55);
  } else {
    fill(180, 200, 255);
    text('High score: ' + highScore, 0, 55);
  }
  fill(200, 220, 255);
  textSize(20);
  text('Press SPACE to play again', 0, 100);
  pop();
}

function keyPressed() {
  keys[key.toLowerCase()] = true;
  usingKeyboard = true;
  if (gameState === 'play' && typeof zzfxX !== 'undefined' && zzfxX.resume) {
    try { zzfxX.resume(); } catch (e) {}
  }
  // Fullscreen toggle (F or F11)
  if (key === 'f' || key === 'F' || keyCode === 122) {
    const main = document.querySelector('main');
    if (main && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (main && main.requestFullscreen) {
      main.requestFullscreen().then(() => setTimeout(resizeGameCanvas, 50)).catch(() => {});
    } else if (main && main.webkitRequestFullscreen) {
      main.webkitRequestFullscreen();
      setTimeout(resizeGameCanvas, 50);
    }
    return false;
  }
  // Pause toggle (P or Escape)
  if (gameState === 'play' && (key.toLowerCase() === 'p' || key === 'Escape')) {
    gameState = 'paused';
    return false;
  }
  if (gameState === 'paused' && (key.toLowerCase() === 'p' || key === 'Escape')) {
    gameState = 'play';
    return false;
  }
  if (gameState === 'menu' && (key.toLowerCase() === 'h' || key === 'Escape')) {
    showHowToPlay = !showHowToPlay;
    return false;
  }
  if (gameState === 'menu' && !showHowToPlay) {
    const maxSel = (menuScreen === 'bossSelect') ? 4 : 3;
    if (keyCode === UP_ARROW || key.toLowerCase() === 'w') {
      menuSelection = max(0, menuSelection - 1);
      return false;
    }
    if (keyCode === DOWN_ARROW || key.toLowerCase() === 's') {
      menuSelection = min(maxSel, menuSelection + 1);
      return false;
    }
  }
  if (key === ' ' || key === 'Enter' || key === 'Return') {
    initMusic();
    showHowToPlay = false;
    if (gameState === 'continue' && continues > 0) {
      continues--;
      lives = 1;
      player.health = player.maxHealth;
      invincibleUntil = frameCount + 120;
      enemyBullets = [];
      bullets = [];
      gameState = 'play';
      return false;
    }
    if (gameState === 'menu') {
      if (menuScreen === 'bossSelect') {
        if (menuSelection === 4) {
          menuScreen = 'main';
          menuSelection = 2;
        } else {
          startGameFromMenu(false, menuSelection + 1);
        }
      } else {
        if (menuSelection === 2) {
          menuScreen = 'bossSelect';
          menuSelection = 0;
        } else if (menuSelection === 3) {
          startAsteroidRun();
        } else {
          startGameFromMenu(menuSelection === 1, null);
        }
      }
    } else if (gameState === 'gameover') {
      if (asteroidRunMode) { gameState = 'menu'; menuScreen = 'main'; menuSelection = 0; asteroidRunMode = false; return false; }
      gameState = 'play';
      continues = 1;
      score = 0;
      lives = 3;
      wave = 0;
      waveEnemies = [];
      bullets = [];
      enemyBullets = [];
      enemies = [];
      powerups = [];
      particles = [];
      asteroids = [];
      boss = null;
      miniBoss = null;
      waveTitleUntil = 0;
      nextWave();
      player = new Player();
      if (cheatMode) {
        player.weapons = [...WEAPON_IDS];
        PICKUP_WEAPON_IDS.forEach(w => { player.ammo[w] = 9999; });
        player.bombs = 99;
      }
      invincibleUntil = frameCount + 60;
      shieldUntil = 0;
      waveCompleteUntil = 0;
      comboCount = 0;
      comboUntil = 0;
      bombCooldown = 0;
      musicStartedThisSession = false;
      musicBossMode = false;
      if (musicNode) { try { musicNode.stop(); } catch (e) {} musicNode = null; }
    }
  }
  return false;
}

function keyReleased() {
  keys[key.toLowerCase()] = false;
  return false;
}

// ——— Touch (mobile): left half = move ship to finger, right half = fire ———
// On menu/gameover/continue, tap starts or continues. Pass (x,y) for button hit-test.
function triggerMenuTapAction(tapX, tapY) {
  initMusic();
  if (gameState === 'menu' && showHowToPlay) {
    showHowToPlay = false;
    return;
  }
  showHowToPlay = false;
  if (gameState === 'continue' && continues > 0) {
    continues--;
    lives = 1;
    player.health = player.maxHealth;
    invincibleUntil = frameCount + 120;
    enemyBullets = [];
    bullets = [];
    gameState = 'play';
    return;
  }
  if (gameState === 'menu') {
    const bounds = window._menuButtonBounds;
    if (bounds && tapX != null && tapY != null) {
      for (let i = 0; i < bounds.length; i++) {
        const b = bounds[i];
        if (tapX >= b.left && tapX <= b.right && tapY >= b.top && tapY <= b.bottom) {
          if (menuScreen === 'bossSelect') {
            if (b.id === 'back') {
              menuScreen = 'main';
              menuSelection = 2;
            } else {
              const bossId = parseInt(b.id.replace('boss', ''), 10);
              startGameFromMenu(false, bossId);
            }
          } else {
            if (b.id === 'start') startGameFromMenu(false, null);
            else if (b.id === 'cheat') startGameFromMenu(true, null);
            else if (b.id === 'boss') { menuScreen = 'bossSelect'; menuSelection = 0; }
            else if (b.id === 'asteroidRun') startAsteroidRun();
          }
          return;
        }
      }
    }
    if (menuScreen === 'bossSelect') {
      if (menuSelection === 4) { menuScreen = 'main'; menuSelection = 2; }
      else startGameFromMenu(false, menuSelection + 1);
    } else {
      if (menuSelection === 2) { menuScreen = 'bossSelect'; menuSelection = 0; }
      else if (menuSelection === 3) { startAsteroidRun(); }
      else startGameFromMenu(menuSelection === 1, null);
    }
    return;
  }
  if (gameState === 'gameover') {
    gameState = 'play';
    continues = 1;
    score = 0;
    lives = 3;
    wave = 0;
    waveEnemies = [];
    bullets = [];
    enemyBullets = [];
    enemies = [];
    powerups = [];
    particles = [];
    asteroids = [];
    boss = null;
    miniBoss = null;
    waveTitleUntil = 0;
    nextWave();
    player = new Player();
    if (cheatMode) {
      player.weapons = [...WEAPON_IDS];
      PICKUP_WEAPON_IDS.forEach(w => { player.ammo[w] = 9999; });
      player.bombs = 99;
    }
    invincibleUntil = frameCount + 60;
    shieldUntil = 0;
    waveCompleteUntil = 0;
    comboCount = 0;
    comboUntil = 0;
    bombCooldown = 0;
    musicStartedThisSession = false;
    musicBossMode = false;
    if (musicNode) { try { musicNode.stop(); } catch (e) {} musicNode = null; }
  }
}

function touchStarted() {
  usingKeyboard = false;
  if (gameState === 'paused' && window._pauseResumeBounds) {
    const b = window._pauseResumeBounds;
    const tx = touches.length > 0 ? touches[0].x : touchX;
    const ty = touches.length > 0 ? touches[0].y : touchY;
    if (tx >= b.left && tx <= b.right && ty >= b.top && ty <= b.bottom) {
      gameState = 'play';
      return false;
    }
  }
  if (gameState === 'menu' || gameState === 'gameover' || gameState === 'continue') {
    const tx = touches.length > 0 ? touches[0].x : touchX;
    const ty = touches.length > 0 ? touches[0].y : touchY;
    triggerMenuTapAction(tx, ty);
    return false;
  }
  if (isMobileOrCapacitor() && (gameState === 'play' || gameState === 'paused')) {
    for (let i = 0; i < touches.length; i++) {
      const t = touches[i];
      const tx = t.x != null ? t.x : touchX;
      const ty = t.y != null ? t.y : touchY;
      if (window._quitButtonBounds) {
        const b = window._quitButtonBounds;
        if (tx >= b.left && tx <= b.right && ty >= b.top && ty <= b.bottom) {
          gameState = 'menu';
          menuScreen = 'main';
          menuSelection = 0;
          bossBattleMode = false;
          waveTestMode = false;
          asteroidRunMode = false;
          bossTestMode = false;
          bossTest2Mode = false;
          bossTest3Mode = false;
          bossTest4Mode = false;
          return false;
        }
      }
      if (isInBombIcon(tx, ty)) {
        if (player && player.bombs > 0 && bombCooldown <= 0) useBomb();
      } else if (isInWeaponIcon(tx, ty)) {
        cycleWeaponFromTouch();
      } else if (isInMovePad(tx, ty)) {
        moveTouchId = t.identifier != null ? t.identifier : t.id;
        touchMoveX = tx;
        touchMoveY = ty;
      } else if (isInFireButton(tx, ty)) {
        fireTouchId = t.identifier != null ? t.identifier : t.id;
        touchFire = true;
      }
    }
  } else {
    if (touchX < width / 2) {
      touchMoveX = touchX;
      touchMoveY = touchY;
    } else {
      touchFire = true;
    }
  }
  return false;
}
function touchMoved() {
  if (isMobileOrCapacitor() && (gameState === 'play' || gameState === 'paused')) {
    let fireTouchStillDown = false;
    for (let i = 0; i < touches.length; i++) {
      const t = touches[i];
      const tx = t.x != null ? t.x : touchX;
      const ty = t.y != null ? t.y : touchY;
      const tid = t.identifier != null ? t.identifier : t.id;
      if (tid === moveTouchId) {
        touchMoveX = tx;
        touchMoveY = ty;
      } else if (tid === fireTouchId) {
        fireTouchStillDown = true;
      }
    }
    touchFire = fireTouchStillDown || (fireTouchId != null && touchFire);
  } else {
    if (touchX < width / 2) {
      touchMoveX = touchX;
      touchMoveY = touchY;
    } else {
      touchFire = true;
    }
  }
  return false;
}
function touchEnded(e) {
  if (e && e.changedTouches && isMobileOrCapacitor() && (gameState === 'play' || gameState === 'paused')) {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      const id = t.identifier != null ? t.identifier : t.id;
      if (id === moveTouchId) {
        moveTouchId = null;
        touchMoveX = null;
        touchMoveY = null;
      }
      if (id === fireTouchId) {
        fireTouchId = null;
        touchFire = false;
      }
    }
  } else {
    touchMoveX = null;
    touchMoveY = null;
    touchFire = false;
  }
  return false;
}
