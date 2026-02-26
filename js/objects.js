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
    // Pick asteroid sprite variant based on hash of radius
    const astSprites = [sprAsteroid1, sprAsteroid2, sprAsteroid3];
    const sprIdx = floor(this.r * 7) % 3;
    const spr = astSprites[sprIdx];
    if (spr) {
      imageMode(CENTER);
      rotate(this.r * 0.1 + frameCount * 0.003);
      const sz = this.r * 2.2;
      tint(255);
      image(spr, 0, 0, sz, sz);
      noTint();
      imageMode(CORNER);
    } else {
      noStroke();
      fill(100, 95, 85);
      beginShape();
      this.verts.forEach(v => vertex(v.r*cos(v.a), v.r*sin(v.a)));
      endShape(CLOSE);
    }
    if (this.hasCannon) {
      noStroke();
      fill(180, 140, 100, 200);
      rect(-3, this.r-2, 6, 8);
      fill(255, 200, 120, 160+60*sin(frameCount*0.1));
      ellipse(0, this.r+6, 4, 4);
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
  if (sprExplosion.length > 0) {
    spriteExplosions.push({ x: px, y: py, frame: 0, size: 40 + random(20), speed: 0.18 + random(0.08) });
  }
}

function spawnTurretDeathCascade(cx, cy, tw, th, col) {
  const c = col || color(255, 80, 60);
  spawnBigExplosion(cx, cy, c);
  if (sprExplosion.length > 0) {
    spriteExplosions.push({ x: cx, y: cy, frame: 0, size: 50 + random(20), speed: 0.15 + random(0.06) });
  }
  for (let i = 0; i < 6; i++) {
    const delay = 4 + floor(random(18));
    const ex = cx + random(-tw * 0.4, tw * 0.4);
    const ey = cy + random(-th * 0.4, th * 0.4);
    setTimeout(() => {
      for (let j = 0; j < 10; j++) {
        const a = random(TWO_PI);
        const sp = 2 + random(4);
        particles.push(new Particle(ex, ey, cos(a) * sp, sin(a) * sp, c, 18 + random(14), 3 + random(3)));
      }
      if (sprExplosion.length > 0) {
        spriteExplosions.push({ x: ex, y: ey, frame: 0, size: 30 + random(25), speed: 0.16 + random(0.08) });
      }
    }, delay * 16);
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

function getBossSprite(bossRef) {
  if (bossRef.isBoss2) return sprBoss2;
  if (bossRef.isBoss3) return sprBoss3;
  if (bossRef.isBoss4) return sprBoss4;
  return sprBoss1;
}

function triggerBossDeathSequence(bossRef, bx, by, explosionColor, dropCount) {
  const sprite = getBossSprite(bossRef);
  const sw = bossRef.w + 30;
  const sh = sprite ? sw * (sprite.height / sprite.width) : bossRef.h;
  bossDeathAnim = {
    x: bx, y: by, w: sw, h: sh,
    sprite: sprite,
    color: explosionColor,
    startFrame: frameCount,
    duration: 210,
    nextMiniExplosion: frameCount + 8,
    flashAlpha: 0,
    climaxFrame: frameCount + 150,
    dropCount: dropCount || 3,
    dropsSpawned: false,
    shakeBase: 8,
    rumblePhase: 0,
  };
  hitStopUntil = frameCount + 12;
  setBossMusic(false);
}

function updateBossDeathAnim() {
  if (!bossDeathAnim) return;
  const da = bossDeathAnim;
  const elapsed = frameCount - da.startFrame;
  const progress = elapsed / da.duration;

  if (elapsed >= da.duration + 60) {
    bossDeathAnim = null;
    return;
  }

  da.rumblePhase += 0.3;
  const preClimax = frameCount < da.climaxFrame;

  if (preClimax) {
    const cascadeProgress = (frameCount - da.startFrame) / (da.climaxFrame - da.startFrame);
    da.shakeBase = 6 + cascadeProgress * 30;
    shake = max(shake, da.shakeBase);

    if (frameCount >= da.nextMiniExplosion) {
      const ex = da.x + random(-da.w * 0.5, da.w * 0.5);
      const ey = da.y + random(-da.h * 0.4, da.h * 0.4);
      const count = 6 + floor(random(8));
      for (let i = 0; i < count; i++) {
        const a = random(TWO_PI);
        const sp = 2 + random(5);
        const c = random(1) < 0.4 ? color(255, 255, 255) :
                  random(1) < 0.5 ? color(255, 200, 80) : da.color;
        particles.push(new Particle(ex, ey, cos(a) * sp, sin(a) * sp, c, 20 + random(15), 4 + random(3)));
      }
      if (sprExplosion.length > 0) {
        spriteExplosions.push({
          x: ex, y: ey,
          frame: 0,
          size: 30 + random(40) + cascadeProgress * 30,
          speed: 0.15 + random(0.1)
        });
      }
      const interval = max(3, 12 - floor(cascadeProgress * 10));
      da.nextMiniExplosion = frameCount + interval;
    }
  }

  if (frameCount === da.climaxFrame) {
    shake = 50;
    da.flashAlpha = 255;
    spawnNukeExplosion(da.x, da.y);
    for (let ring = 0; ring < 3; ring++) {
      const n = 30 + ring * 15;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TWO_PI + random(0.5);
        const sp = 3 + random(6) + ring * 3;
        const c = random(1) < 0.3 ? color(255, 255, 255) :
                  random(1) < 0.5 ? color(255, 220, 100) : da.color;
        particles.push(new Particle(da.x, da.y, cos(a) * sp, sin(a) * sp, c, 30 + random(25), 5 + random(4)));
      }
    }
    for (let i = 0; i < 8; i++) {
      const ox = random(-da.w * 0.6, da.w * 0.6);
      const oy = random(-da.h * 0.5, da.h * 0.5);
      if (sprExplosion.length > 0) {
        spriteExplosions.push({
          x: da.x + ox, y: da.y + oy,
          frame: 0,
          size: 60 + random(50),
          speed: 0.12 + random(0.06)
        });
      }
    }
    if (!da.dropsSpawned) {
      da.dropsSpawned = true;
      for (let k = 0; k < da.dropCount; k++) {
        spawnPowerUp(da.x + random(-50, 50), da.y, randomDrop('boss'));
      }
    }
    bossMessageText = 'BOSS DESTROYED!';
    bossMessageUntil = frameCount + 240;
  }

  if (frameCount > da.climaxFrame) {
    da.flashAlpha = max(0, da.flashAlpha - 4);
  }
}

function drawBossDeathAnim() {
  if (!bossDeathAnim) return;
  const da = bossDeathAnim;
  const elapsed = frameCount - da.startFrame;
  const preClimax = frameCount < da.climaxFrame;
  const postClimax = frameCount >= da.climaxFrame;

  if (preClimax && da.sprite) {
    push();
    const ox = sin(da.rumblePhase * 3) * 3;
    const oy = cos(da.rumblePhase * 2.3) * 2;
    translate(da.x + ox + random(-shake, shake), da.y + oy + random(-shake, shake));
    imageMode(CENTER);

    const flickerRate = max(2, 8 - floor(elapsed / 20));
    const showSprite = (floor(elapsed / flickerRate) % 2 === 0);

    if (showSprite) {
      const cascadeProgress = elapsed / (da.climaxFrame - da.startFrame);
      const whiteness = floor(cascadeProgress * 200);
      tint(255, 255, 255, 200);
      if (whiteness > 60) {
        drawingContext.globalCompositeOperation = 'lighter';
        tint(255, 255, 255, whiteness);
        image(da.sprite, 0, 0, da.w, da.h);
        drawingContext.globalCompositeOperation = 'source-over';
      }
      tint(255);
      image(da.sprite, 0, 0, da.w, da.h);
      noTint();
    }

    imageMode(CORNER);
    pop();
  }

  if (da.flashAlpha > 0) {
    noStroke();
    fill(255, 255, 255, da.flashAlpha);
    rect(0, 0, W, H);
    if (da.flashAlpha > 100) {
      const tintAlpha = (da.flashAlpha - 100) * 0.5;
      const r = red(da.color), g = green(da.color), b = blue(da.color);
      fill(r, g, b, tintAlpha);
      rect(0, 0, W, H);
    }
  }

  if (postClimax && elapsed < da.duration + 60) {
    const fadeProgress = (elapsed - (da.climaxFrame - da.startFrame)) / 60;
    const textAlpha = fadeProgress < 0.3 ? floor(fadeProgress / 0.3 * 255) : 255;
    const textScale = fadeProgress < 0.2 ? 1.5 - fadeProgress * 2.5 : 1.0;

    push();
    translate(W / 2, H / 2 - 40);
    scale(textScale);
    textAlign(CENTER, CENTER);
    textSize(38);
    textStyle(BOLD);
    if (typeof drawingContext !== 'undefined') {
      drawingContext.shadowColor = 'rgba(255, 200, 100, 0.9)';
      drawingContext.shadowBlur = 20;
    }
    fill(255, 255, 255, textAlpha);
    text('BOSS DESTROYED!', 0, 0);
    if (typeof drawingContext !== 'undefined') drawingContext.shadowBlur = 0;
    textStyle(NORMAL);
    pop();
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
