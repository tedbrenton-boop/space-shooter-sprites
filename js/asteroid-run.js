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
    if (level1_2Mode === 'level2_asteroid') {
      transitionLevel12ToCruise();
    } else {
      if (asteroidRunScore > asteroidRunBest) asteroidRunBest = asteroidRunScore;
      gameState = 'gameover';
    }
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
