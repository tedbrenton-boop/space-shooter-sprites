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
const BOSS_HIT_FLASH_DURATION = 18;
const BOSS2_ADD_PHASE_DURATION = 1800;   // 30 seconds of waves
const BOSS2_ADD_SPAWN_INTERVAL = 200;    // new wave every ~3.3 sec
const BOSS2_BEAM_CHARGE = 60;
const BOSS2_BEAM_DURATION = 180;
const BOSS2_BEAM_COOLDOWN = 420;
const WEAPON_NOTIFY_DURATION = 120;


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
