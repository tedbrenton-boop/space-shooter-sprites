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
    if (this.hp <= 0) return;
    const sx = this.x + random(-shake, shake);
    const sy = this.y + random(-shake, shake);
    push();
    translate(sx, sy);
    noStroke();

    const v = MINI_BOSS_VARIANTS[this.variant] || MINI_BOSS_VARIANTS[0];
    // Aura glow
    const ap = 0.5 + 0.25 * sin(frameCount * 0.06 + this.phase);
    fill(v.accent[0], v.accent[1], v.accent[2], 25*ap);
    ellipse(0, 0, this.w+30, this.h+25);

    // Engine glow
    fill(v.accent[0], v.accent[1], v.accent[2], 60*ap);
    ellipse(0, -this.h/2-4, 12, 16+4*sin(frameCount*0.1));

    // Draw miniboss sprite
    const spr = MINIBOSS_SPRITES[this.variant];
    if (spr) {
      imageMode(CENTER);
      tint(255);
      const sw = this.w + 16;
      const sh = sw * (spr.height / spr.width);
      image(spr, 0, 0, sw, sh);
      noTint();
      imageMode(CORNER);
    } else {
      fill(v.color[0], v.color[1], v.color[2]);
      ellipse(0, 0, this.w, this.h);
    }

    // Core pulse
    fill(v.core[0], v.core[1], v.core[2], 50+30*sin(frameCount*0.08));
    ellipse(0, 0, 16+4*sin(frameCount*0.1), 16+4*sin(frameCount*0.1));

    // Hit flash
    const hitFlash = this.hitFlashUntil > 0 && frameCount < this.hitFlashUntil;
    if (hitFlash) {
      const t = (this.hitFlashUntil - frameCount) / BOSS_HIT_FLASH_DURATION;
      const flashAlpha = t > 0.6 ? 255 : map(t, 0, 0.6, 40, 255);
      imageMode(CENTER);
      tint(255, 255, 255, flashAlpha);
      if (spr) {
        const sw2 = this.w + 16;
        const sh2 = sw2 * (spr.height / spr.width);
        image(spr, 0, 0, sw2, sh2);
      }
      noTint();
      imageMode(CORNER);
      if (t > 0.5) {
        fill(255, 255, 255, flashAlpha * 0.5);
        ellipse(0, 0, this.w * 1.05, this.h * 1.05);
      }
    }

    pop();

    // HP bar
    const barW = this.w + 10;
    const barX = sx - barW / 2;
    const barY = sy - this.h / 2 - 14;
    noStroke();
    fill(30, 30, 35, 200);
    rect(barX-1, barY-1, barW+2, 10, 2);
    fill(60, 60, 70);
    rect(barX, barY, barW, 8, 2);
    const frac = this.hp / this.maxHp;
    fill(lerp(255, 100, frac), lerp(60, 255, frac), lerp(60, 100, frac));
    rect(barX, barY, barW*frac, 8, 2);
  }
  hitbox() {
    return { x: this.x - this.w / 2 + 10, y: this.y - this.h / 2 + 6, w: this.w - 20, h: this.h - 14 };
  }
}
