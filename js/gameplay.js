function drawPlay(paused = false) {
  const inHitStop = !paused && hitStopUntil > 0 && frameCount <= hitStopUntil;
  if (!paused && !inHitStop && asteroidRunMode) {
    updateAsteroidRun();
  }
  if (!paused && !inHitStop) {
  if (!asteroidRunMode && level1_2Mode !== 'level2_cruise') {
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
  } // end if (!asteroidRunMode && not cruise)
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
  updateBossDeathAnim();
  // Level 1-2: update wingman in wave/boss mode
  if (level1_2Mode && wingman && wingman.alive && wingman.waveMode) {
    wingman.updateWaveMode();
  }
  // Level 1-2: update dialog
  if (level1_2Mode) updateLevel12Dialog();
  // Level 1-2: scripted missile (wave 6 miniboss hit on wingman)
  if (level1_2Mode === 'level1' && !level12WingmanHitDone && miniBoss && level12MinibossSpawnFrame > 0
      && frameCount - level12MinibossSpawnFrame >= 210 && wingman && wingman.alive && !wingman.flyingOffSmoking) {
    scriptedMissile = { x: W / 2 + random(-80, 80), y: -20, vx: 0, vy: 3 };
    level12WingmanHitDone = true;
  }
  // Level 1-2: update scripted missile (homes on wingman)
  if (scriptedMissile && wingman && wingman.alive) {
    const mdx = wingman.x - scriptedMissile.x;
    const mdy = wingman.y - scriptedMissile.y;
    const md = sqrt(mdx * mdx + mdy * mdy) || 1;
    scriptedMissile.vx += (mdx / md) * 0.15;
    scriptedMissile.vy += (mdy / md) * 0.15;
    const mspd = sqrt(scriptedMissile.vx ** 2 + scriptedMissile.vy ** 2);
    if (mspd > 4) { scriptedMissile.vx *= 4 / mspd; scriptedMissile.vy *= 4 / mspd; }
    scriptedMissile.x += scriptedMissile.vx;
    scriptedMissile.y += scriptedMissile.vy;
    if (dist(scriptedMissile.x, scriptedMissile.y, wingman.x, wingman.y) < 25) {
      spawnBigExplosion(wingman.x, wingman.y, color(255, 120, 60));
      wingman.flyingOffSmoking = true;
      wingman.flyOffVx = random(-0.8, 0.8);
      wingman.flyOffVy = 1.8;
      wingman.flyOffWobble = 0;
      scriptedMissile = null;
      showLevel12Dialog('Wing-2',
        "That one got me \u2014 I've got to pull out for repairs. Finish the mini-boss; I'll catch up after you clear the big one.",
        300, 'wing2_repairs');
    }
    if (scriptedMissile && scriptedMissile.y > H + 50) scriptedMissile = null;
  }
  // Level 1-2: track miniboss spawn for scripted missile timing
  if (level1_2Mode === 'level1' && miniBoss && level12MinibossSpawnFrame === 0) {
    level12MinibossSpawnFrame = frameCount;
  }
  // Level 1-2: escape pod trigger ~7s into Boss2 fight
  if (level1_2Mode === 'level2_boss' && wingman && wingman.alive && !wingman.escapePodMode
      && !level12Boss2WingDestroyedDone && level12Boss2SpawnFrame > 0
      && frameCount - level12Boss2SpawnFrame >= 420) {
    level12Boss2WingDestroyedDone = true;
    level12WingmanEscapePodPhase = true;
    spawnBigExplosion(wingman.x, wingman.y, color(255, 80, 60));
    wingman.escapePodMode = true;
    wingman.escapePodVy = 5;
    wingman.escapePodVx = random(-1.5, 1.5);
    wingman.waveMode = true;
    showLevel12Dialog('Wing-2',
      "I'm hit! Ejecting \u2014 I'll meet you back at the rendezvous. Don't wait up!",
      400, 'wing2_eject');
  }
  // Level 1-2: cruise phase — skip wave spawning, wait for dialog to end then start boss
  if (level1_2Mode === 'level2_cruise' && !level12Dialog) {
    transitionLevel12ToBoss2();
  }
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
        e.hitFlash = 4;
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
          if (level12WingmanEscapePodPhase) { bullets.splice(i, 1); continue; }
          boss.applyDamage(target, b.damage);
          bullets.splice(i, 1);
          if (boss.isDead()) {
            if (frameCount > comboUntil) comboCount = 0;
            comboCount++;
            comboUntil = frameCount + COMBO_TIMEOUT;
            const bonus = (comboCount > 1) ? (comboCount - 1) * COMBO_BONUS_PER : 0;
            score += boss.score + bonus;
            onBossKilledLevel12();
            triggerBossDeathSequence(boss, boss.x, boss.y, color(200, 50, 60), 5);
            boss = null;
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
            score += boss.score + bonus;
            onBossKilledLevel12();
            triggerBossDeathSequence(boss, boss.x, boss.y, color(255, 120, 60), 5);
            boss = null;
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
            score += boss.score + bonus;
            onBossKilledLevel12();
            triggerBossDeathSequence(boss, boss.x, boss.y, color(180, 100, 255), 3);
            boss = null;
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
          e.hitFlash = 4;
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
            if (!level12WingmanEscapePodPhase) {
              if (boss.shieldUp) boss.applyDamage('shield', 1);
              else if (boss.leftRocketDead && boss.rightRocketDead) boss.applyDamage('main', 1);
            }
            if (boss.isDead()) {
              score += boss.score;
              onBossKilledLevel12();
              triggerBossDeathSequence(boss, boss.x, boss.y, color(200, 50, 60), 5);
              boss = null;
            }
          } else if (boss.isBoss4) {
            const fakeBullet = { hitbox: () => beamRect };
            const target = boss.getHitTarget(fakeBullet);
            if (target) boss.applyDamage(target, 1);
            if (boss.isDead()) {
              score += boss.score;
              onBossKilledLevel12();
              triggerBossDeathSequence(boss, boss.x, boss.y, color(255, 120, 60), 5);
              boss = null;
            }
          } else {
            applyBossDamage(boss, 1);
            if (boss.hp <= 0) {
              score += boss.score;
              onBossKilledLevel12();
              triggerBossDeathSequence(boss, boss.x, boss.y, color(180, 100, 255), 3);
              boss = null;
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
  drawBossDeathAnim();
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
  if ((asteroidRunMode || level1_2Mode) && wingman) wingman.draw();
  // Level 1-2: draw scripted missile
  if (scriptedMissile) {
    push();
    translate(scriptedMissile.x, scriptedMissile.y);
    noStroke();
    fill(255, 60, 30, 140);
    ellipse(0, 0, 18, 18);
    fill(255, 120, 40, 200);
    ellipse(0, 0, 10, 10);
    fill(255, 200, 100);
    ellipse(0, 0, 5, 5);
    // Trail
    fill(255, 80, 30, 80);
    ellipse(-scriptedMissile.vx * 3, -scriptedMissile.vy * 3, 12, 12);
    fill(255, 60, 20, 40);
    ellipse(-scriptedMissile.vx * 6, -scriptedMissile.vy * 6, 8, 8);
    pop();
  }
  player.draw();
  particles.forEach(p => p.draw());
  // Sprite explosions
  for (let i = spriteExplosions.length - 1; i >= 0; i--) {
    const se = spriteExplosions[i];
    const fi = floor(se.frame);
    if (fi < sprExplosion.length && sprExplosion[fi] && sprExplosion[fi].width > 0) {
      push();
      imageMode(CENTER);
      tint(255, 255 - fi * 20);
      image(sprExplosion[fi], se.x, se.y, se.size, se.size);
      noTint();
      imageMode(CORNER);
      pop();
    }
    se.frame += se.speed;
    if (se.frame >= sprExplosion.length) spriteExplosions.splice(i, 1);
  }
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
    textAlign(CENTER, CENTER);
    fill(255);
    textSize(48 * ms);
    text('PAUSED', W / 2, H / 2 - 100 * ms);

    const pBtnW = 220 * ms, pBtnH = 48 * ms, pGap = 12 * ms;
    const pauseItems = ['Resume', 'Save Game', 'Main Menu'];
    if (typeof window._pauseSelection === 'undefined') window._pauseSelection = 0;
    window._pauseButtonBounds = [];

    for (let i = 0; i < pauseItems.length; i++) {
      const bx = W / 2 - pBtnW / 2;
      const by = H / 2 - 40 * ms + i * (pBtnH + pGap);
      const sel = (window._pauseSelection === i);
      fill(sel ? 80 : 40, sel ? 140 : 80, sel ? 220 : 160, 220);
      rect(bx, by, pBtnW, pBtnH, 10 * ms);
      stroke(120, 180, 255, sel ? 200 : 80);
      strokeWeight(sel ? 2 : 1);
      noFill();
      rect(bx, by, pBtnW, pBtnH, 10 * ms);
      noStroke();
      fill(255);
      textSize(20 * ms);
      text(pauseItems[i], W / 2, by + pBtnH / 2);
      window._pauseButtonBounds.push({ left: bx, right: bx + pBtnW, top: by, bottom: by + pBtnH });
    }

    fill(150, 180, 220, 150);
    textSize(13 * ms);
    text('↑/↓ to select · Enter to confirm · P/Esc to resume', W / 2, H / 2 - 40 * ms + 3 * (pBtnH + pGap) + 16 * ms);

    if (window._saveFlashUntil && frameCount < window._saveFlashUntil) {
      const alpha = map(window._saveFlashUntil - frameCount, 0, 60, 0, 255);
      fill(100, 255, 150, alpha);
      textSize(18 * ms);
      text('Game Saved!', W / 2, H / 2 - 40 * ms + 3 * (pBtnH + pGap) + 40 * ms);
    }
    window._pauseResumeBounds = window._pauseButtonBounds[0] || null;
  } else {
    window._pauseResumeBounds = null;
    window._pauseButtonBounds = null;
    window._pauseSelection = 0;
  }
  // Level 1-2: dialog overlay (drawn on top of everything)
  if (level1_2Mode) drawLevel12Dialog();
  // On-screen touch controls (mobile / APK only)
  if (useTouchUI() && (gameState === 'play' || gameState === 'paused')) {
    drawOnScreenControls();
  }
}

// Mobile HUD only: move/fire invisible. Top-left: weapon (tap = cycle), bomb (tap = use), vertical stack.
