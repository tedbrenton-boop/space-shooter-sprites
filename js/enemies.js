// ========== Enemies ==========
const ENEMY_TYPES = {
  scout: { hp: 1, score: 100, w: 28, h: 24, shootRate: 0.008, speed: 1.8, color: [100, 220, 255], aim: false },
  fighter: { hp: 2, score: 200, w: 40, h: 32, shootRate: 0.012, speed: 1.2, color: [255, 180, 80], aim: false },
  tank: { hp: 4, score: 400, w: 48, h: 40, shootRate: 0.02, speed: 0.6, color: [255, 100, 100], aim: false },
  zigzag: { hp: 1, score: 150, w: 22, h: 22, shootRate: 0.01, speed: 1.5, color: [255, 255, 120], aim: false },
  sniper: { hp: 1, score: 250, w: 26, h: 26, shootRate: 0.018, speed: 0.9, color: [200, 100, 255], aim: true },
  bomber: { hp: 3, score: 300, w: 44, h: 36, shootRate: 0.025, speed: 0.8, color: [140, 100, 80], aim: false },
  interceptor: { hp: 1, score: 180, w: 24, h: 30, shootRate: 0.014, speed: 2, color: [100, 255, 180], aim: true },
  drone: { hp: 1, score: 120, w: 20, h: 20, shootRate: 0.006, speed: 1.4, color: [180, 180, 255], aim: false },
  cruiser: { hp: 3, score: 350, w: 52, h: 38, shootRate: 0.015, speed: 0.7, color: [120, 140, 200], aim: false },
  elite_purple: { hp: 12, score: 450, w: 36, h: 30, shootRate: 0, speed: 1, color: [180, 80, 220], aim: false, orbCooldownFrames: 240, orbCount: 3 },
  flamer: { hp: 11, score: 300, w: 24, h: 28, shootRate: 0, speed: 0.8, color: [255, 140, 60], aim: false, flamerCooldownFrames: 300 }
};

function roleFromType(type) {
  if (['zigzag', 'interceptor', 'scout'].includes(type)) return 'rusher';
  if (type === 'fighter') return 'flanker';
  if (['sniper', 'bomber', 'flamer'].includes(type)) return 'ranged';
  if (['tank', 'cruiser', 'elite_purple'].includes(type)) return 'tank';
  return 'rusher';
}

class Enemy {
  constructor(type, x, y, speedOverride = null, isBossAdd = false, swarmRole = null) {
    const t = ENEMY_TYPES[type];
    this.type = type;
    this.x = x;
    this.y = y;
    this.hp = t.hp;
    this.maxHp = t.hp;
    this.w = t.w;
    this.h = t.h;
    this.shootRate = t.shootRate;
    this.speed = speedOverride != null ? speedOverride : t.speed;
    this.color = t.color;
    this.score = t.score;
    this.phase = random(TWO_PI);
    this.aim = t.aim || false;
    this.isBossAdd = isBossAdd;
    this.swarmRole = swarmRole;
    this.orbShootCooldown = (t.orbCooldownFrames != null) ? 0 : null;
    this.orbCount = t.orbCount || 0;
    this.orbCooldownFrames = t.orbCooldownFrames || 240;
    this.flamerShootCooldown = (t.flamerCooldownFrames != null) ? t.flamerCooldownFrames : null;
    this.flamerCooldownFrames = t.flamerCooldownFrames || 300;
    this.hitFlash = 0;
  }
  update() {
    if (this.swarmRole != null) {
      const pad = WAVE_TEST_PAD;
      const sepR = WAVE_TEST_SEPARATION_RADIUS;
      const sepStr = WAVE_TEST_SEPARATION_STRENGTH;
      const seekStr = WAVE_TEST_SEEK_STRENGTH;
      const standoff = WAVE_TEST_STANDOFF_DIST;
      let vx = 0, vy = 0;
      for (let i = 0; i < enemies.length; i++) {
        if (enemies[i] === this) continue;
        const o = enemies[i];
        const d = dist(this.x, this.y, o.x, o.y);
        if (d < sepR && d > 0) {
          const f = (1 - d / sepR) * sepStr;
          vx -= ((this.x - o.x) / d) * f;
          vy -= ((this.y - o.y) / d) * f;
        }
      }
      const tx = player ? player.x : W / 2;
      const ty = player ? player.y : H / 2;
      const dx = tx - this.x;
      const dy = (ty - this.y) || 0.01;
      const distToPlayer = sqrt(dx * dx + dy * dy) || 1;
      if (this.swarmRole === 'rusher') {
        vx += (dx / distToPlayer) * seekStr * 1.4;
        vy += (dy / distToPlayer) * seekStr * 1.4;
      } else if (this.swarmRole === 'flanker') {
        const side = this.x < W / 2 ? 1 : -1;
        const fx = tx + side * 90 - this.x;
        const fy = ty - 30 - this.y;
        const fmag = sqrt(fx * fx + fy * fy) || 1;
        vx += (fx / fmag) * seekStr * 1.1;
        vy += (fy / fmag) * seekStr * 1.1;
      } else if (this.swarmRole === 'ranged') {
        if (distToPlayer < standoff * 0.6) {
          vx -= (dx / distToPlayer) * seekStr;
          vy -= (dy / distToPlayer) * seekStr;
        } else if (distToPlayer > standoff * 1.2) {
          vx += (dx / distToPlayer) * seekStr * 0.8;
          vy += (dy / distToPlayer) * seekStr * 0.8;
        }
      } else {
        vx += (dx / distToPlayer) * seekStr * 0.65;
        vy += (dy / distToPlayer) * seekStr * 0.65;
      }
      const vmag = sqrt(vx * vx + vy * vy) || 1;
      const cap = this.speed * 0.5;
      if (vmag > cap) {
        vx = (vx / vmag) * cap;
        vy = (vy / vmag) * cap;
      }
      this.x += vx;
      this.y += vy;
      this.x = constrain(this.x, pad, W - pad);
      if (waveTestMode && this.y > H + 50) {
        this.y = -40 - random(30);
        this.x = pad + random(W - pad * 2);
      }
      if (this.y < -60) this.y = -60;
    } else {
      this.y += this.speed;
      if (this.type === 'zigzag') {
        this.x += 2.5 * sin(this.phase + frameCount * 0.08);
        this.phase += 0.02;
      }
      this.x = constrain(this.x, 20, W - 20);
    }
    if (this.orbShootCooldown != null) {
      this.orbShootCooldown--;
      if (this.orbShootCooldown <= 0) {
        this.orbShootCooldown = this.orbCooldownFrames;
        const sp = ENEMY_BULLET_SPEED * 0.9;
        for (let i = 0; i < this.orbCount; i++) {
          const offset = (i - (this.orbCount - 1) / 2) * 6;
          enemyBullets.push(new Bullet(this.x + offset, this.y + this.h / 2, 0, sp, false, 1, false, false, this.type));
        }
      }
    } else if (this.flamerShootCooldown != null) {
      this.flamerShootCooldown--;
      if (this.flamerShootCooldown <= 0) {
        this.flamerShootCooldown = this.flamerCooldownFrames;
        const sp = 11;
        if (player) {
          const dx = player.x - this.x;
          const dy = (player.y - (this.y + this.h / 2)) || 0.01;
          const mag = sqrt(dx * dx + dy * dy) || 1;
          enemyBullets.push(new Bullet(this.x, this.y + this.h / 2, (dx / mag) * sp, (dy / mag) * sp, false, 1, false, false, 'flamer', 0, false, true));
        } else {
          enemyBullets.push(new Bullet(this.x, this.y + this.h / 2, 0, sp, false, 1, false, false, 'flamer', 0, false, true));
        }
      }
    } else if (random(1) < this.shootRate) {
      if (this.aim && player) {
        const dx = player.x - this.x;
        const dy = (player.y - this.y - this.h / 2) || 0.1;
        const mag = sqrt(dx * dx + dy * dy) || 1;
        const sp = ENEMY_BULLET_SPEED;
        enemyBullets.push(new Bullet(this.x, this.y + this.h / 2, (dx / mag) * sp, (dy / mag) * sp, false, 1, false, false, this.type));
      } else {
        enemyBullets.push(new Bullet(this.x, this.y + this.h / 2, 0, ENEMY_BULLET_SPEED, false, 1, false, false, this.type));
      }
    }
  }
  draw() {
    const sx = this.x + random(-shake, shake);
    const sy = this.y + random(-shake, shake);
    push();
    translate(sx, sy);
    noStroke();

    // Engine glow behind sprite
    const ep = 0.5 + 0.25 * sin(frameCount * 0.1 + this.phase);
    const [r, g, b] = this.color;
    fill(r, g, b, 40 * ep);
    ellipse(0, 0, this.w + 16, this.h + 14);

    // Animated engine trail (top = behind enemy since they fly downward)
    fill(r*0.8, g*0.8, b, 100 + 50*ep);
    const flameH = 8 + 4*sin(frameCount*0.15 + this.phase);
    ellipse(0, -this.h/2-4, 8, flameH);
    fill(r*0.6, g*0.6, b*0.8, 60 + 30*ep);
    ellipse(-6, -this.h/2-2, 5, flameH*0.7);
    ellipse(6, -this.h/2-2, 5, flameH*0.7);

    // Draw the enemy sprite
    const spr = ENEMY_SPRITES[this.type];
    if (spr) {
      imageMode(CENTER);
      tint(255);
      const sw = this.w + 12;
      const sh = sw * (spr.height / spr.width);
      image(spr, 0, 0, sw, sh);
      noTint();
      imageMode(CORNER);
    } else {
      fill(r, g, b);
      ellipse(0, 0, this.w, this.h);
    }

    // Hit flash overlay
    if (this.hitFlash > 0) {
      imageMode(CENTER);
      tint(255, 255, 255, 180);
      if (spr) {
        const sw2 = this.w + 12;
        const sh2 = sw2 * (spr.height / spr.width);
        image(spr, 0, 0, sw2, sh2);
      }
      noTint();
      imageMode(CORNER);
      this.hitFlash--;
    }

    pop();

    // HP bar for enemies with > 1 max HP
    if (this.maxHp > 1 && this.hp < this.maxHp) {
      const bw = this.w + 4;
      const bx = sx - bw/2;
      const by = sy - this.h/2 - 8;
      noStroke();
      fill(30, 30, 35, 200);
      rect(bx-1, by-1, bw+2, 6, 2);
      fill(80, 80, 90);
      rect(bx, by, bw, 4, 1);
      const frac = this.hp / this.maxHp;
      fill(lerp(255, 100, frac), lerp(60, 255, frac), lerp(60, 100, frac));
      rect(bx, by, bw*frac, 4, 1);
    }
  }
  hitbox() {
    return { x: this.x - this.w / 2 + 4, y: this.y - this.h / 2 + 4, w: this.w - 8, h: this.h - 8 };
  }
}
