// Nebula Strike — p5.js space shooter (SPRITE EDITION)

// ========== Sprite assets (loaded in preload) ==========
let sprPlayer, sprWingman;
let sprEnemyScout, sprEnemyFighter, sprEnemyTank, sprEnemyZigzag;
let sprEnemySniper, sprEnemyBomber, sprEnemyInterceptor, sprEnemyDrone;
let sprEnemyCruiser, sprEnemyElite, sprEnemyFlamer;
let sprBoss1, sprBoss2, sprBoss3, sprBoss4;
let sprBoss2Main = null, sprBoss2Turret = null;
let sprMinibossReaper, sprMinibossHammer, sprMinibossSpider;
let sprMinibossCruiser, sprMinibossJaw, sprMinibossHive;
let sprAsteroid1, sprAsteroid2, sprAsteroid3;
let sprPowerup, sprMissile, sprShield;
let sprBulletDefault = [], sprBulletHeavy = [], sprBulletPierce = [];
let sprBulletPlasma = [], sprBulletEnemy = [], sprBulletSpread = [];
let sprExplosion = [];
const ENEMY_SPRITES = {};
const MINIBOSS_SPRITES = {};



// ========== Game state ==========
let stars = [];
let player;
let bullets = [];
let enemyBullets = [];
let enemies = [];
let powerups = [];
let particles = [];
let spriteExplosions = [];
let boss = null;
let miniBoss = null;
let bossDeathAnim = null;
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

// ========== Level 1-2 Experiment ==========
let level1_2Mode = false;           // false | 'level1' | 'level2_asteroid' | 'level2_cruise' | 'level2_boss'
let level12Dialog = null;           // { speaker, text, endFrame }
let level12WingmanEscapePodPhase = false;
let level12WingmanHitDone = false;
let level12Boss1DoneTransition = false;
let level12Boss2WingDestroyedDone = false;
let scriptedMissile = null;
let level12MinibossSpawnFrame = 0;
let level12Boss2SpawnFrame = 0;
let level12VoiceFiles = {};
let level12CurrentVoiceAudio = null;
const LEVEL12_VOICE_IDS = ['wing2_repairs', 'wing2_back', 'wing2_eject'];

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
