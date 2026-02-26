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

    // Level 1-2 autonomous mode
    this.waveMode = false;
    this.level12Invincible = false;
    this.displayHealth = 3;
    this.displayHealthRegenTimer = 0;
    this.awayForRepairs = false;
    this.shootCooldown = 0;

    // Smooth movement
    this.smoothTargetX = x;
    this.smoothTargetY = y;
    this.velX = 0;
    this.velY = 0;

    // Flying-off-smoking (scripted missile hit)
    this.flyingOffSmoking = false;
    this.flyOffVx = 0;
    this.flyOffVy = 0;
    this.flyOffWobble = 0;

    // Escape pod (Boss2 scripted hit)
    this.escapePodMode = false;
    this.escapePodVx = 0;
    this.escapePodVy = 5;
  }

  hitbox() {
    return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h };
  }

  updateWaveMode() {
    if (this.awayForRepairs) return;

    if (this.escapePodMode) {
      this.x += this.escapePodVx;
      this.y += this.escapePodVy;
      if (this.y > H + 60) {
        this.alive = false;
        level12WingmanEscapePodPhase = false;
      }
      return;
    }

    if (this.flyingOffSmoking) {
      this.x += this.flyOffVx;
      this.y += this.flyOffVy;
      this.flyOffVx *= 0.99;
      this.flyOffVy *= 0.995;
      this.flyOffWobble += 0.08;
      this.x += sin(this.flyOffWobble) * 0.5;
      if (frameCount % 3 === 0) {
        particles.push(new Particle(
          this.x + random(-8, 8), this.y + this.h / 2,
          random(-0.5, 0.5), random(1, 2.5),
          color(120, 120, 120), 20 + random(15), 3 + random(2)
        ));
      }
      if (frameCount % 6 === 0) {
        particles.push(new Particle(
          this.x + random(-4, 4), this.y + this.h / 2 - 4,
          random(-0.3, 0.3), random(0.5, 1.5),
          color(255, 120, 40), 12 + random(8), 2
        ));
      }
      if (this.y > H + 80) {
        this.awayForRepairs = true;
      }
      return;
    }

    this.enginePhase += 0.2;

    const bottomHalfMinY = H * 0.5 + this.h / 2 + 15;
    const bottomHalfMaxY = H - this.h / 2 - 20;

    // Target selection: pick best enemy above us
    let target = null;
    let bestScore = -Infinity;
    for (const e of enemies) {
      if (!e.alive && e.alive !== undefined) continue;
      if (e.y > this.y) continue;
      const d = dist(this.x, this.y, e.x, e.y);
      const threat = (e.hp || 1) + (d < 100 ? 2 : 0);
      const s = threat - d * 0.01;
      if (s > bestScore) { bestScore = s; target = e; }
    }

    let goalX, goalY;
    if (target) {
      goalX = target.x + (this.x > target.x ? 40 : -40);
      goalY = target.y + 60;
    } else {
      goalX = player.x + 70;
      goalY = player.y - 15;
    }

    goalY = constrain(goalY, bottomHalfMinY, bottomHalfMaxY);
    goalX = constrain(goalX, this.w / 2 + 10, W - this.w / 2 - 10);

    // Dodge enemy bullets
    for (const b of enemyBullets) {
      const bd = dist(this.x, this.y, b.x, b.y);
      if (bd < 120 && b.y < this.y + 40) {
        const dx = this.x - b.x;
        const push = (130 - bd) * 0.015;
        goalX += (dx > 0 ? 1 : -1) * push * 20;
        goalY -= push * 8;
      }
    }
    goalX = constrain(goalX, this.w / 2 + 10, W - this.w / 2 - 10);
    goalY = constrain(goalY, bottomHalfMinY, bottomHalfMaxY);

    // Smooth lerped movement
    this.smoothTargetX = lerp(this.smoothTargetX, goalX, 0.028);
    this.smoothTargetY = lerp(this.smoothTargetY, goalY, 0.028);
    const ax = (this.smoothTargetX - this.x) * 0.012;
    const ay = (this.smoothTargetY - this.y) * 0.012;
    this.velX = (this.velX + ax) * 0.92;
    this.velY = (this.velY + ay) * 0.92;
    this.x += this.velX;
    this.y += this.velY;
    this.x = constrain(this.x, this.w / 2, W - this.w / 2);
    this.y = constrain(this.y, bottomHalfMinY, bottomHalfMaxY);

    this.bankAngle = constrain(this.velX * 0.15, -0.3, 0.3);

    // Shoot at nearest enemy
    this.shootCooldown--;
    if (this.shootCooldown <= 0 && target) {
      bullets.push(new Bullet(this.x - 6, this.y - this.h / 2, 0, -7, true, 1));
      bullets.push(new Bullet(this.x + 6, this.y - this.h / 2, 0, -7, true, 1));
      this.shootCooldown = 10;
    }

    // Cosmetic health regen
    if (this.displayHealth < 3) {
      this.displayHealthRegenTimer++;
      if (this.displayHealthRegenTimer >= 90) {
        this.displayHealth = min(3, this.displayHealth + 1);
        this.displayHealthRegenTimer = 0;
      }
    }
  }

  update(corridorX, corridorW) {
    if (!this.alive) return;

    // Level 1-2 wave mode: autonomous AI
    if (this.waveMode) {
      this.updateWaveMode();
      return;
    }

    // Asteroid-run corridor AI (original behavior)
    this.enginePhase += 0.2;
    const halfGap = corridorW / 2;
    this.wanderPhase = (this.wanderPhase || 0) + 0.012;
    const leftEdge = corridorX - halfGap + 20;
    const rightEdge = corridorX + halfGap - 20;
    const safeR = this.w / 2 + 6;

    const gCols = 16;
    const gRows = 10;
    const yMin = H * 0.2, yMax = H * 0.9;
    const cellW = (rightEdge - leftEdge) / gCols;
    const cellH = (yMax - yMin) / gRows;
    const grid = [];
    for (let r = 0; r < gRows; r++) {
      grid[r] = new Array(gCols).fill(0);
    }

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
            const dv = sqrt(dxv * dxv + (cy - futY) * (cy - futY));
            if (dv < dangerR) {
              grid[r][c] -= 800 * timeWeight;
            } else if (dv < dangerR + 50) {
              grid[r][c] -= (dangerR + 50 - dv) * 8 * timeWeight;
            }
          }
        }
      }
    }

    for (let r = 0; r < gRows; r++) {
      const cy = yMin + (r + 0.5) * cellH;
      for (let c = 0; c < gCols; c++) {
        const cx = leftEdge + (c + 0.5) * cellW;
        const pDist = sqrt((cx - player.x) ** 2 + (cy - player.y) ** 2);
        if (pDist < 70) grid[r][c] -= (70 - pDist) * 4;
        grid[r][c] += (halfGap - abs(cx - corridorX)) * 0.1;
      }
    }

    let bestSc = -Infinity, bestR = 0, bestC = 0;
    for (let r = 0; r < gRows; r++) {
      for (let c = 0; c < gCols; c++) {
        if (grid[r][c] > bestSc) { bestSc = grid[r][c]; bestR = r; bestC = c; }
      }
    }
    let goalX = leftEdge + (bestC + 0.5) * cellW + sin(this.wanderPhase) * 5;
    let goalY = yMin + (bestR + 0.5) * cellH + sin(this.wanderPhase * 0.7) * 3;
    goalX = constrain(goalX, leftEdge, rightEdge);
    goalY = constrain(goalY, yMin, yMax);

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
    if (!this.alive || this.awayForRepairs) return;
    if (this.flyingOffSmoking && this.y > H + 30) return;

    const sx = this.x + random(-shake, shake);
    const sy = this.y + random(-shake, shake);

    if (this.escapePodMode) {
      push();
      translate(sx, sy);
      noStroke();
      fill(160, 160, 170);
      ellipse(0, 0, 14, 20);
      fill(80, 150, 255, 180);
      ellipse(0, 12, 6, 8);
      pop();
      return;
    }

    const inv = frameCount < this.invincibleUntil ? (sin(frameCount * 0.3) > 0 ? 255 : 100) : 255;
    push();
    translate(sx, sy);
    rotate(this.bankAngle);
    noStroke();

    if (this.flyingOffSmoking) {
      // Damaged engine glow (orange/red)
      const flicker = 0.5 + 0.3 * sin(this.enginePhase);
      fill(255, 100, 40, 80 * flicker);
      ellipse(0, this.h / 2 + 6, 12, 14);
      fill(255, 60, 20, 140 * flicker);
      ellipse(0, this.h / 2 + 4, 6, 8);
    } else {
      // Normal engine glow
      const flicker = 0.8 + 0.2 * sin(this.enginePhase);
      fill(80, 200, 255, 60 * flicker);
      ellipse(0, this.h / 2 + 6, 14, 18 + 4 * sin(this.enginePhase * 0.7));
      fill(140, 230, 255, 120 * flicker);
      ellipse(0, this.h / 2 + 4, 8, 12);
    }

    imageMode(CENTER);
    if (this.flyingOffSmoking) {
      tint(180, 160, 160, inv);
    } else {
      tint(255, inv);
    }
    const sw = this.w + 16;
    const sh = sw * (sprWingman.height / sprWingman.width);
    image(sprWingman, 0, 0, sw, sh);
    noTint();
    imageMode(CORNER);
    pop();

    // Cosmetic health bar (only in level12 invincible mode)
    if (this.level12Invincible && this.displayHealth < 3 && !this.flyingOffSmoking && !this.escapePodMode) {
      push();
      const barW = 24;
      const segW = barW / 3;
      noStroke();
      for (let i = 0; i < 3; i++) {
        fill(i < this.displayHealth ? color(0, 255, 0) : color(80, 0, 0));
        rect(sx - barW / 2 + i * segW, sy - this.h / 2 - 8, segW - 1, 4);
      }
      pop();
    }

    // Callsign label
    if (inv > 200 && !this.flyingOffSmoking) {
      fill(80, 255, 180, 80);
      noStroke();
      textSize(8);
      textAlign(CENTER, CENTER);
      text('WING-2', sx, sy - this.h / 2 - (this.level12Invincible && this.displayHealth < 3 ? 14 : 8));
    }
  }
}
