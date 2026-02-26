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
    const hitFlash = this.hitFlashUntil > 0 && frameCount < this.hitFlashUntil;
    const pulse = 0.7 + 0.3 * sin(frameCount * 0.08 + this.phase * 2);
    push();
    translate(sx, sy);
    noStroke();

    // Engine glow behind boss (top = behind since boss faces down)
    const ep = 0.6 + 0.4 * sin(frameCount * 0.05);
    fill(255, 100, 80, 50*ep);
    ellipse(-this.w*0.3, -this.h/2-4, 20, 24+6*sin(frameCount*0.08));
    ellipse(this.w*0.3, -this.h/2-4, 20, 24+6*sin(frameCount*0.08));
    fill(255, 160, 100, 90*ep);
    ellipse(-this.w*0.3, -this.h/2-8, 12, 16);
    ellipse(this.w*0.3, -this.h/2-8, 12, 16);

    // Draw boss1 sprite
    imageMode(CENTER);
    tint(255);
    const sw = this.w + 30;
    const sh = sw * (sprBoss1.height / sprBoss1.width);
    image(sprBoss1, 0, 0, sw, sh);
    noTint();
    imageMode(CORNER);

    // Core pulse overlay
    fill(255, 140, 160, 60 + 40*sin(frameCount*0.06));
    ellipse(0, 0, 22+6*pulse, 26+6*pulse);

    if (hitFlash) {
      const t = (this.hitFlashUntil - frameCount) / BOSS_HIT_FLASH_DURATION;
      const flashAlpha = t > 0.6 ? 255 : map(t, 0, 0.6, 40, 255);
      imageMode(CENTER);
      tint(255, 255, 255, flashAlpha);
      image(sprBoss1, 0, 0, sw, sh);
      noTint();
      imageMode(CORNER);
      if (t > 0.5) {
        fill(255, 255, 255, flashAlpha * 0.5);
        ellipse(0, 0, sw * 1.05, sh * 1.05);
      }
    }

    // Shield
    if (this.shieldHp > 0) {
      const shieldAlpha = 70 + 50 * sin(frameCount * 0.1);
      noFill();
      stroke(255, 150, 180, shieldAlpha);
      strokeWeight(3);
      ellipse(0, 0, this.w + 25, this.h + 20);
      noStroke();
    }
    // Force field
    if (this.forceFieldOn) {
      noStroke();
      fill(60, 180, 255, 50 + 30 * sin(frameCount * 0.12));
      ellipse(0, 0, this.w + 55, this.h + 45);
      noFill();
      stroke(120, 230, 255, 100 + 55 * sin(frameCount * 0.08));
      strokeWeight(2);
      ellipse(0, 0, this.w + 50, this.h + 40);
      noStroke();
    }
    pop();

    // Laser charge-up
    const laserCharging = !this.forceFieldOn && this.isFirstBoss && this.laserChargeEnd > 0 && frameCount < this.laserChargeEnd;
    if (laserCharging) {
      const topY = this.y + this.h / 2;
      const t = 1 - (this.laserChargeEnd - frameCount) / BOSS_LASER_CHARGE;
      noStroke();
      for (let side = -1; side <= 1; side += 2) {
        const cx = this.x + side * 32;
        fill(255, 45, 50, 35 + 45 * t);
        rect(cx - 14, topY, 28, (H - topY + 20) * t);
        fill(255, 80, 60, 50 + 70 * t * (0.7 + 0.3 * sin(frameCount * 0.25)));
        rect(cx - 6, topY, 12, (H - topY + 20) * t * 0.8);
      }
    }
    // Laser beams
    const laserOn = !this.forceFieldOn && this.isFirstBoss && this.laserFiringEnd > 0 && frameCount < this.laserFiringEnd;
    if (laserOn) {
      const beamW = 28;
      const topY = this.y + this.h / 2;
      noStroke();
      for (let side = -1; side <= 1; side += 2) {
        const cx = this.x + side * 32;
        fill(255, 50, 30, 70);
        rect(cx - beamW/2, topY, beamW, H - topY + 20);
        fill(255, 180, 100, 180 + 75 * sin(frameCount * 0.2));
        rect(cx - 4, topY, 8, H - topY + 20);
        fill(255, 220, 160, 120 + 80 * sin(frameCount * 0.15));
        rect(cx - 2, topY, 4, H - topY + 20);
      }
    }

    // HP bar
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
const BOSS2_TURRET_W = 100;
const BOSS2_TURRET_H = 88;
const BOSS2_TURRET_OFFSET = 70;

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
        spawnTurretDeathCascade(this.x - this.w / 2 + BOSS2_TURRET_OFFSET, this.y - 12, BOSS2_TURRET_W, BOSS2_TURRET_H, color(255, 80, 60));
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
        spawnTurretDeathCascade(this.x + this.w / 2 - BOSS2_TURRET_OFFSET, this.y - 12, BOSS2_TURRET_W, BOSS2_TURRET_H, color(255, 80, 60));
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

    if (!this.forceFieldOn && onScreen && !level12WingmanEscapePodPhase) {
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
    if (this.hp <= 0) return;
    const sx = this.x + random(-shake, shake);
    const sy = this.y + random(-shake, shake);
    push();
    translate(sx, sy);
    noStroke();

    // Shield aura
    if (this.shieldUp) {
      const sp = 0.5 + 0.3 * sin(frameCount * 0.03);
      fill(60, 180, 255, 15*sp);
      ellipse(0, 0, this.w+80, this.h+60);
      noFill();
      stroke(60, 180, 255, 40*sp);
      strokeWeight(3);
      ellipse(0, 0, this.w+60, this.h+40);
      noStroke();
    }

    // Engine wash (top = behind since boss faces down)
    const ep = 0.6 + 0.4 * sin(frameCount * 0.04);
    fill(255, 120, 50, 40*ep);
    ellipse(-this.w*0.35, -this.h/2-4, 30, 36+10*sin(frameCount*0.06));
    ellipse(0, -this.h/2-8, 24, 30+8*sin(frameCount*0.07));
    ellipse(this.w*0.35, -this.h/2-4, 30, 36+10*sin(frameCount*0.06));
    fill(255, 160, 80, 80*ep);
    ellipse(-this.w*0.35, -this.h/2-8, 18, 22);
    ellipse(0, -this.h/2-12, 14, 18);
    ellipse(this.w*0.35, -this.h/2-8, 18, 22);

    // Leviathan: main body + two turrets; nose and barrels face south (down at player)
    // Sprite art: nose/turrets pointing UP in PNG; rotate 180° so they face south
    imageMode(CENTER);
    tint(255);
    const sw = this.w + 40;
    const mainSprite = (sprBoss2Main && sprBoss2Main.width > 0) ? sprBoss2Main : sprBoss2;
    const sh = sw * (mainSprite.height / (mainSprite.width || 1));
    push();
    rotate(PI);
    image(mainSprite, 0, 0, sw, sh);
    pop();
    noTint();
    const tw = BOSS2_TURRET_W;
    const th = BOSS2_TURRET_H;
    const lx = -this.w / 2 + BOSS2_TURRET_OFFSET;
    const ly = -12;
    const rx = this.w / 2 - BOSS2_TURRET_OFFSET;
    if (!this.leftRocketDead) {
      if (sprBoss2Turret && sprBoss2Turret.width > 0) {
        push();
        translate(lx, ly);
        rotate(PI);
        image(sprBoss2Turret, 0, 0, tw, th);
        pop();
      } else {
        fill(80, 90, 110);
        rect(lx - tw/2, ly - th/2, tw, th, 6);
        fill(255, 120, 80, 80 + 40*sin(frameCount*0.08));
        ellipse(lx, ly + 4, 14, 18);
      }
      if (this.leftRocketFlashUntil > 0 && frameCount < this.leftRocketFlashUntil) {
        const t = (this.leftRocketFlashUntil - frameCount) / BOSS_HIT_FLASH_DURATION;
        fill(255, 80, 60, 220 * t);
        noStroke();
        rect(lx - tw/2, ly - th/2, tw, th, 8);
      }
    }
    if (!this.rightRocketDead) {
      if (sprBoss2Turret && sprBoss2Turret.width > 0) {
        push();
        translate(rx, ly);
        rotate(PI);
        scale(-1, 1);
        imageMode(CENTER);
        image(sprBoss2Turret, 0, 0, tw, th);
        imageMode(CORNER);
        pop();
      } else {
        fill(80, 90, 110);
        rect(rx - tw/2, ly - th/2, tw, th, 6);
        fill(255, 120, 80, 80 + 40*sin(frameCount*0.08));
        ellipse(rx, ly + 4, 14, 18);
      }
      if (this.rightRocketFlashUntil > 0 && frameCount < this.rightRocketFlashUntil) {
        const t = (this.rightRocketFlashUntil - frameCount) / BOSS_HIT_FLASH_DURATION;
        fill(255, 80, 60, 220 * t);
        noStroke();
        rect(rx - tw/2, ly - th/2, tw, th, 8);
      }
    }
    noTint();
    imageMode(CORNER);

    // Core pulse (main body only)
    fill(255, 120, 160, 50 + 30*sin(frameCount*0.05));
    ellipse(0, 0, 56+10*sin(frameCount*0.07), 62+10*sin(frameCount*0.07));

    // Hit flash (main body)
    if (this.hitFlashUntil > 0 && frameCount < this.hitFlashUntil) {
      const t = (this.hitFlashUntil - frameCount) / BOSS_HIT_FLASH_DURATION;
      const flashAlpha = t > 0.6 ? 255 : map(t, 0, 0.6, 40, 255);
      imageMode(CENTER);
      tint(255, 255, 255, flashAlpha);
      push();
      rotate(PI);
      image(mainSprite, 0, 0, sw, sh);
      pop();
      noTint();
      imageMode(CORNER);
      if (t > 0.5) {
        fill(255, 255, 255, flashAlpha * 0.5);
        ellipse(0, 0, sw * 1.05, sh * 1.05);
      }
    }

    pop();

    // Main beam (procedural)
    if (this.laserFiringEnd > 0 && frameCount < this.laserFiringEnd) {
      const bx = sx;
      const by2 = sy + this.h / 2;
      const bw = 28;
      noStroke();
      fill(255, 60, 80, 50);
      rect(bx - bw/2 - 8, by2, bw + 16, H - by2);
      fill(255, 60, 80, 120);
      rect(bx - bw/2, by2, bw, H - by2);
      fill(255, 180, 140, 180);
      rect(bx - bw/4, by2, bw/2, H - by2);
      fill(255, 220, 200, 220);
      rect(bx - bw/8, by2, bw/4, H - by2);
    }

    // HP bar
    const barW = this.w + 40;
    const barX = sx - barW / 2;
    const barY = sy - this.h / 2 - 20;
    noStroke();
    fill(30, 30, 35, 220);
    rect(barX - 2, barY - 2, barW + 4, 16, 4);
    fill(60, 60, 70);
    rect(barX, barY, barW, 14, 3);
    const frac = this.hp / this.maxHp;
    fill(lerp(255, 80, frac), lerp(60, 200, frac), lerp(80, 255, frac));
    rect(barX, barY, barW * frac, 14, 3);
    fill(255, 255, 255, 50);
    rect(barX, barY, barW * frac, 6, 3);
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
    if (this.hp <= 0) return;
    const sx = this.x + random(-shake, shake);
    const sy = this.y + random(-shake, shake);
    push();
    translate(sx, sy);
    noStroke();

    // Blue aura
    const ap = 0.5 + 0.3 * sin(frameCount * 0.04);
    fill(80, 160, 255, 20*ap);
    ellipse(0, 0, this.w+60, this.h+50);

    // Engine glow
    fill(80, 140, 255, 50*ap);
    ellipse(-20, this.h/2, 16, 20+6*sin(frameCount*0.08));
    ellipse(20, this.h/2, 16, 20+6*sin(frameCount*0.08));

    // Draw boss3 sprite (Lightning Wing)
    imageMode(CENTER);
    tint(255);
    const sw = this.w + 40;
    const sh = sw * (sprBoss3.height / sprBoss3.width);
    image(sprBoss3, 0, 0, sw, sh);
    noTint();
    imageMode(CORNER);

    // Yellow core pulse
    fill(255, 230, 90, 60 + 40*sin(frameCount*0.06));
    ellipse(0, 0, 40+8*sin(frameCount*0.08), 40+8*sin(frameCount*0.08));

    // Hit flash
    if (this.hitFlashUntil > 0 && frameCount < this.hitFlashUntil) {
      const t = (this.hitFlashUntil - frameCount) / BOSS_HIT_FLASH_DURATION;
      const flashAlpha = t > 0.6 ? 255 : map(t, 0, 0.6, 40, 255);
      imageMode(CENTER);
      tint(255, 255, 255, flashAlpha);
      image(sprBoss3, 0, 0, sw, sh);
      noTint();
      imageMode(CORNER);
      if (t > 0.5) {
        fill(255, 255, 255, flashAlpha * 0.5);
        ellipse(0, 0, sw * 1.05, sh * 1.05);
      }
    }

    pop();

    // Lightning bolts are rendered via Bullet class (lightning bolt projectiles)

    // HP bar
    const barW = this.w + 20;
    const barX = sx - barW / 2;
    const barY = sy - this.h / 2 - 18;
    noStroke();
    fill(30, 30, 35, 220);
    rect(barX - 2, barY - 2, barW + 4, 14 + 4, 4);
    fill(60, 60, 70);
    rect(barX, barY, barW, 14, 3);
    const frac = this.hp / this.maxHp;
    fill(lerp(255, 80, frac), lerp(60, 200, frac), lerp(80, 255, frac));
    rect(barX, barY, barW * frac, 14, 3);
    fill(255, 255, 255, 50);
    rect(barX, barY, barW * frac, 6, 3);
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
    if (this.hp <= 0) return;
    const sx = this.x + random(-shake, shake);
    const sy = this.y + random(-shake, shake);
    push();
    translate(sx, sy);
    noStroke();

    // Orange neon aura
    const ap = 0.5 + 0.3 * sin(frameCount * 0.05);
    fill(255, 90, 40, 15*ap);
    ellipse(0, 0, this.w+50, this.h+40);

    // Thruster glow (top = behind since boss faces down)
    fill(255, 140, 50, 60*ap);
    ellipse(-this.w*0.3, -this.h/2-4, 22, 28+8*sin(frameCount*0.07));
    ellipse(this.w*0.3, -this.h/2-4, 22, 28+8*sin(frameCount*0.07));
    fill(80, 140, 255, 50*ap);
    ellipse(0, -this.h/2-8, 18, 22+6*sin(frameCount*0.09));

    // Draw boss4 sprite (Fire Starter)
    imageMode(CENTER);
    tint(255);
    const sw = this.w + 30;
    const sh = sw * (sprBoss4.height / sprBoss4.width);
    image(sprBoss4, 0, 0, sw, sh);
    noTint();
    imageMode(CORNER);

    // Core pulse
    fill(255, 100, 40, 50 + 30*sin(frameCount*0.06));
    ellipse(0, 0, 76+12*sin(frameCount*0.08), 62+12*sin(frameCount*0.08));

    // Hit flash
    if (this.hitFlashUntil > 0 && frameCount < this.hitFlashUntil) {
      const t = (this.hitFlashUntil - frameCount) / BOSS_HIT_FLASH_DURATION;
      const flashAlpha = t > 0.6 ? 255 : map(t, 0, 0.6, 40, 255);
      imageMode(CENTER);
      tint(255, 255, 255, flashAlpha);
      image(sprBoss4, 0, 0, sw, sh);
      noTint();
      imageMode(CORNER);
      if (t > 0.5) {
        fill(255, 255, 255, flashAlpha * 0.5);
        ellipse(0, 0, sw * 1.05, sh * 1.05);
      }
    }

    pop();

    // Flame beams (procedural)
    const leftFlameOn = frameCount < this.leftFlamethrowerOnUntil;
    const rightFlameOn = frameCount < this.rightFlamethrowerOnUntil;
    if (leftFlameOn || rightFlameOn) {
      noStroke();
      const flamePositions = [];
      if (leftFlameOn) flamePositions.push(sx - this.w*0.3);
      if (rightFlameOn) flamePositions.push(sx + this.w*0.3);
      for (const bx of flamePositions) {
        const by = sy + this.h/2;
        const bw = 22;
        fill(180, 60, 20, 60);
        rect(bx-bw/2-6, by, bw+12, H-by);
        fill(255, 100, 30, 120);
        rect(bx-bw/2, by, bw, H-by);
        fill(255, 180, 50, 170);
        rect(bx-bw/4, by, bw/2, H-by);
        fill(255, 255, 200, 200);
        rect(bx-bw/8, by, bw/4, H-by);
      }
    }
    if (frameCount < this.mainCannonFiringUntil) {
      const bx = sx;
      const by = sy + this.h/2;
      const bw = 36;
      noStroke();
      fill(80, 140, 255, 50);
      rect(bx-bw/2-8, by, bw+16, H-by);
      fill(80, 140, 255, 120);
      rect(bx-bw/2, by, bw, H-by);
      fill(200, 230, 255, 180);
      rect(bx-bw/4, by, bw/2, H-by);
      fill(255, 255, 255, 220);
      rect(bx-bw/8, by, bw/4, H-by);
    }

    // HP bar
    const barW = this.w + 30;
    const barX = sx - barW / 2;
    const barY = sy - this.h / 2 - 18;
    noStroke();
    fill(30, 30, 35, 220);
    rect(barX - 2, barY - 2, barW + 4, 14 + 4, 4);
    fill(60, 60, 70);
    rect(barX, barY, barW, 14, 3);
    const frac = this.hp / this.maxHp;
    fill(lerp(255, 80, frac), lerp(60, 200, frac), lerp(80, 255, frac));
    rect(barX, barY, barW * frac, 14, 3);
    fill(255, 255, 255, 50);
    rect(barX, barY, barW * frac, 6, 3);
  }

  hitbox() {
    return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h };
  }
}
