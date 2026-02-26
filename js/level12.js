// ========== Level 1-2 Experiment ==========
// Dialog system, voice playback, and flow control for the experimental story level.

// ── Dialog System ──

function showLevel12Dialog(speaker, text, durationFrames, audioId) {
  stopLevel12Voice();
  level12Dialog = { speaker: speaker, text: text, endFrame: frameCount + durationFrames };
  if (audioId) playLevel12VoiceFromFile(audioId, text);
}

function updateLevel12Dialog() {
  if (level12Dialog && frameCount >= level12Dialog.endFrame) {
    level12Dialog = null;
  }
}

function drawLevel12Dialog() {
  if (!level12Dialog) return;
  push();
  const boxW = W * 0.7;
  const boxH = 70;
  const boxX = (W - boxW) / 2;
  const boxY = H - boxH - 30;
  noStroke();
  fill(0, 0, 0, 180);
  rect(boxX, boxY, boxW, boxH, 8);
  stroke(80, 160, 255, 100);
  strokeWeight(1);
  noFill();
  rect(boxX, boxY, boxW, boxH, 8);
  noStroke();
  fill(255, 220, 100);
  textSize(14);
  textAlign(LEFT, TOP);
  text(level12Dialog.speaker.toUpperCase(), boxX + 14, boxY + 10);
  fill(255);
  textSize(13);
  text(level12Dialog.text, boxX + 14, boxY + 30, boxW - 28, boxH - 40);
  pop();
}

// ── Voice (local MP3 files with browser TTS fallback) ──

function initLevel12Voices() {
  level12VoiceFiles = {};
  for (const id of LEVEL12_VOICE_IDS) {
    const a = new Audio('level12-voices/' + id + '.mp3');
    a.preload = 'auto';
    level12VoiceFiles[id] = a;
  }
}

function playLevel12VoiceFromFile(audioId, fallbackText) {
  const a = level12VoiceFiles[audioId];
  if (a) {
    a.currentTime = 0;
    level12CurrentVoiceAudio = a;
    a.play().catch(() => {
      const u = new SpeechSynthesisUtterance(fallbackText);
      const voices = speechSynthesis.getVoices();
      const fem = voices.find(v => /female/i.test(v.name));
      if (fem) u.voice = fem;
      speechSynthesis.speak(u);
    });
  }
}

function stopLevel12Voice() {
  if (level12CurrentVoiceAudio) {
    level12CurrentVoiceAudio.pause();
    level12CurrentVoiceAudio.currentTime = 0;
    level12CurrentVoiceAudio = null;
  }
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}

// ── Flow Control ──

function startLevel1_2() {
  level1_2Mode = 'level1';
  level12WingmanHitDone = false;
  level12Boss1DoneTransition = false;
  level12Boss2WingDestroyedDone = false;
  level12WingmanEscapePodPhase = false;
  level12MinibossSpawnFrame = 0;
  level12Boss2SpawnFrame = 0;
  scriptedMissile = null;
  level12Dialog = null;

  gameState = 'play';
  wave = 0;
  score = 0;
  lives = 3;
  enemies = [];
  bullets = [];
  enemyBullets = [];
  powerups = [];
  particles = [];
  spriteExplosions = [];
  asteroids = [];
  boss = null;
  miniBoss = null;
  bossDeathAnim = null;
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
  cheatMode = false;
  bossBattleMode = false;
  bossTestMode = false;
  bossTest2Mode = false;
  bossTest3Mode = false;
  bossTest4Mode = false;
  waveTestMode = false;
  asteroidRunMode = false;

  player = new Player();
  player.weapons = [...WEAPON_IDS];
  PICKUP_WEAPON_IDS.forEach(w => { player.ammo[w] = 9999; });
  player.bombs = 3;

  wingman = new WingmanShip(player.x + 70, player.y - 15);
  wingman.alive = true;
  wingman.waveMode = true;
  wingman.level12Invincible = true;
  wingman.displayHealth = 3;

  initLevel12Voices();
  invincibleUntil = frameCount + 90;
  shieldUntil = 0;
  nextWave();
}

function onBossKilledLevel12() {
  if (!level1_2Mode) return;
  if (level1_2Mode === 'level1' && !level12Boss1DoneTransition) {
    level12Boss1DoneTransition = true;
    showLevel12Dialog('Wing-2',
      "I'm back. Let's push through the belt \u2014 I'll cover you.",
      240, 'wing2_back');
    // Wingman returns after delay, then transition to asteroid run
    setTimeout(() => { transitionLevel12ToAsteroid(); }, 4000);
  }
}

function transitionLevel12ToAsteroid() {
  level1_2Mode = 'level2_asteroid';
  enemies = [];
  bullets = [];
  enemyBullets = [];
  powerups = [];
  boss = null;
  miniBoss = null;
  bossDeathAnim = null;

  // Re-create wingman for asteroid run
  wingman = new WingmanShip(player.x + 80, player.y - 20);
  wingman.alive = true;
  wingman.waveMode = false;
  wingman.level12Invincible = false;
  wingman.invincibleUntil = frameCount + 90;

  // Start asteroid run using existing system
  asteroidRunMode = true;
  asteroidRunTimer = 0;
  asteroidRunScore = 0;
  asteroidRunCorridorY = W / 2;
  asteroidRunCorridorVY = 0;
  asteroidRunStarSpeedMult = 1;
  asteroids = [];
  particles = [];
  spriteExplosions = [];

  player.x = W / 2;
  player.y = H * 0.8;
  player.bombs = 0;
  invincibleUntil = frameCount + 90;

  if (musicNode) { try { musicNode.stop(); } catch (e) {} musicNode = null; }
  musicStartedThisSession = false;
}

function transitionLevel12ToCruise() {
  level1_2Mode = 'level2_cruise';
  asteroidRunMode = false;
  enemies = [];
  bullets = [];
  enemyBullets = [];
  powerups = [];
  asteroids = [];
  boss = null;
  miniBoss = null;
  bossDeathAnim = null;

  // Wingman flies alongside
  wingman = new WingmanShip(player.x + 70, player.y - 15);
  wingman.alive = true;
  wingman.waveMode = true;
  wingman.level12Invincible = true;
  wingman.displayHealth = 3;

  if (musicNode) { try { musicNode.stop(); } catch (e) {} musicNode = null; }
  musicStartedThisSession = false;

  showLevel12Dialog('Wing-2',
    "That was insane! I thought we were done for in there. What's that on the scope?",
    380, null);
}

function transitionLevel12ToBoss2() {
  level1_2Mode = 'level2_boss';
  enemies = [];
  bullets = [];
  enemyBullets = [];
  powerups = [];
  asteroids = [];
  asteroidRunMode = false;

  boss = new Boss2();
  boss.entered = false;
  boss.y = -boss.h - 80;
  boss.vy = 0.35;
  level12Boss2SpawnFrame = frameCount;

  // Wingman present for boss fight
  wingman.waveMode = true;
  wingman.level12Invincible = true;
  wingman.displayHealth = 3;

  player.bombs = 3;
  PICKUP_WEAPON_IDS.forEach(w => { player.ammo[w] = 9999; });

  waveTitleUntil = frameCount + 180;
  bossMessageText = '';
  bossMessageUntil = 0;
}
