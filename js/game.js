function preload() {
  sprPlayer = loadImage('sprites/player/spr_player.png');
  sprWingman = loadImage('sprites/player/spr_wingman.png');
  sprEnemyScout = loadImage('sprites/enemies/spr_enemy_scout.png');
  sprEnemyFighter = loadImage('sprites/enemies/spr_enemy_fighter.png');
  sprEnemyTank = loadImage('sprites/enemies/spr_enemy_tank.png');
  sprEnemyZigzag = loadImage('sprites/enemies/spr_enemy_zigzag.png');
  sprEnemySniper = loadImage('sprites/enemies/spr_enemy_sniper.png');
  sprEnemyBomber = loadImage('sprites/enemies/spr_enemy_bomber.png');
  sprEnemyInterceptor = loadImage('sprites/enemies/spr_enemy_interceptor.png');
  sprEnemyDrone = loadImage('sprites/enemies/spr_enemy_drone.png');
  sprEnemyCruiser = loadImage('sprites/enemies/spr_enemy_cruiser.png');
  sprEnemyElite = loadImage('sprites/enemies/spr_enemy_elite.png');
  sprEnemyFlamer = loadImage('sprites/enemies/spr_enemy_flamer.png');
  sprBoss1 = loadImage('sprites/bosses/spr_boss1.png');
  sprBoss2 = loadImage('sprites/bosses/spr_boss2.png');
  sprBoss3 = loadImage('sprites/bosses/spr_boss3.png');
  // Load Leviathan parts with callbacks to avoid blocking if files are missing/corrupt
  sprBoss2Main = loadImage('sprites/bosses/spr_boss2_main.png', img => {}, err => { console.log('spr_boss2_main load failed'); sprBoss2Main = null; });
  sprBoss2Turret = loadImage('sprites/bosses/spr_boss2_turret.png', img => {}, err => { console.log('spr_boss2_turret load failed'); sprBoss2Turret = null; });
  sprBoss4 = loadImage('sprites/bosses/spr_boss4.png');
  sprMinibossReaper = loadImage('sprites/minibosses/spr_miniboss_reaper.png');
  sprMinibossHammer = loadImage('sprites/minibosses/spr_miniboss_hammer.png');
  sprMinibossSpider = loadImage('sprites/minibosses/spr_miniboss_spider.png');
  sprMinibossCruiser = loadImage('sprites/minibosses/spr_miniboss_cruiser.png');
  sprMinibossJaw = loadImage('sprites/minibosses/spr_miniboss_jaw.png');
  sprMinibossHive = loadImage('sprites/minibosses/spr_miniboss_hive.png');
  sprAsteroid1 = loadImage('sprites/asteroids/spr_asteroid1.png');
  sprAsteroid2 = loadImage('sprites/asteroids/spr_asteroid2.png');
  sprAsteroid3 = loadImage('sprites/asteroids/spr_asteroid3.png');
  sprPowerup = loadImage('sprites/effects/spr_powerup.png');
  sprMissile = loadImage('sprites/bullets/spr_missile.png');
  sprShield = loadImage('sprites/effects/spr_shield.png');
  for (let i = 0; i < 4; i++) {
    sprBulletDefault[i] = loadImage('sprites/bullets/spr_bullet_default_f' + i + '.png');
    sprBulletHeavy[i] = loadImage('sprites/bullets/spr_bullet_heavy_f' + i + '.png');
    sprBulletPierce[i] = loadImage('sprites/bullets/spr_bullet_pierce_f' + i + '.png');
    sprBulletPlasma[i] = loadImage('sprites/bullets/spr_bullet_plasma_f' + i + '.png');
    sprBulletEnemy[i] = loadImage('sprites/bullets/spr_bullet_enemy_f' + i + '.png');
    sprBulletSpread[i] = loadImage('sprites/bullets/spr_bullet_spread_f' + i + '.png');
  }
  for (let i = 0; i < 6; i++) {
    sprExplosion[i] = loadImage('sprites/effects/spr_explosion_f' + i + '.png');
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
  // Initialize sprite maps
  ENEMY_SPRITES['scout'] = sprEnemyScout;
  ENEMY_SPRITES['fighter'] = sprEnemyFighter;
  ENEMY_SPRITES['tank'] = sprEnemyTank;
  ENEMY_SPRITES['zigzag'] = sprEnemyZigzag;
  ENEMY_SPRITES['sniper'] = sprEnemySniper;
  ENEMY_SPRITES['bomber'] = sprEnemyBomber;
  ENEMY_SPRITES['interceptor'] = sprEnemyInterceptor;
  ENEMY_SPRITES['drone'] = sprEnemyDrone;
  ENEMY_SPRITES['cruiser'] = sprEnemyCruiser;
  ENEMY_SPRITES['elite_purple'] = sprEnemyElite;
  ENEMY_SPRITES['flamer'] = sprEnemyFlamer;
  MINIBOSS_SPRITES[0] = sprMinibossReaper;
  MINIBOSS_SPRITES[1] = sprMinibossHammer;
  MINIBOSS_SPRITES[2] = sprMinibossSpider;
  MINIBOSS_SPRITES[3] = sprMinibossCruiser;
  MINIBOSS_SPRITES[4] = sprMinibossJaw;
  MINIBOSS_SPRITES[5] = sprMinibossHive;
  textAlign(CENTER, CENTER);
  textFont('Georgia');
  document.addEventListener('fullscreenchange', resizeGameCanvas);
  document.addEventListener('webkitfullscreenchange', resizeGameCanvas);
  window.addEventListener('resize', function onWindowResize() {
    if (!(document.fullscreenElement || document.webkitFullscreenElement)) {
      resizeGameCanvas();
    }
  });

  // Level 1-2 launcher (open level1-2.html)
  if (typeof window !== 'undefined' && window.LEVEL_1_2_EXPERIMENT) {
    window.LEVEL_1_2_EXPERIMENT = false;
    startLevel1_2();
  }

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
    const maxSel = (menuScreen === 'bossSelect') ? 4 : 4;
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
        } else if (menuSelection === 4) {
          startLevel1_2();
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

function saveGame() {
  try {
    const data = {
      score, wave, lives, continues,
      weapon: player.weapon,
      weapons: player.weapons,
      ammo: player.ammo,
      bombs: player.bombs,
      health: player.health,
      maxHealth: player.maxHealth,
      cheatMode,
      bossBattleMode,
      timestamp: Date.now()
    };
    localStorage.setItem('nebulaStrikeSave', JSON.stringify(data));
    window._saveFlashUntil = frameCount + 60;
  } catch (e) {}
}

function loadGame() {
  try {
    const raw = localStorage.getItem('nebulaStrikeSave');
    if (!raw) return false;
    const d = JSON.parse(raw);
    score = d.score || 0;
    wave = d.wave || 0;
    lives = d.lives || 3;
    continues = d.continues != null ? d.continues : 1;
    cheatMode = !!d.cheatMode;
    bossBattleMode = !!d.bossBattleMode;
    gameState = 'play';
    waveEnemies = [];
    bullets = [];
    enemyBullets = [];
    enemies = [];
    powerups = [];
    particles = [];
    asteroids = [];
    boss = null;
    miniBoss = null;
    nextWave();
    player = new Player();
    player.weapon = d.weapon || 'default';
    player.weapons = d.weapons || ['default'];
    player.ammo = d.ammo || {};
    player.bombs = d.bombs || 3;
    player.health = d.health || 100;
    player.maxHealth = d.maxHealth || 100;
    invincibleUntil = frameCount + 60;
    shieldUntil = 0;
    return true;
  } catch (e) { return false; }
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
