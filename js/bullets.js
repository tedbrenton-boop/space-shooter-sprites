// ========== Bullets ==========
const ENEMY_BULLET_COLORS = {
  scout: [[100, 200, 255], [150, 220, 255], [200, 240, 255]],
  fighter: [[255, 160, 80], [255, 190, 120], [255, 220, 180]],
  tank: [[255, 80, 80], [255, 120, 120], [255, 180, 180]],
  zigzag: [[255, 255, 100], [255, 255, 160], [255, 255, 220]],
  sniper: [[200, 100, 255], [220, 150, 255], [255, 200, 255]],
  bomber: [[180, 120, 80], [220, 160, 120], [255, 200, 160]],
  interceptor: [[100, 255, 180], [140, 255, 220], [200, 255, 240]],
  drone: [[180, 180, 255], [210, 210, 255], [240, 240, 255]],
  cruiser: [[100, 140, 220], [140, 180, 255], [200, 220, 255]],
  elite_purple: [[140, 80, 220], [180, 120, 255], [220, 160, 255]],
  boss: [[255, 80, 120], [255, 120, 160], [255, 180, 220]],
  boss3: [[80, 160, 255], [120, 200, 255], [180, 230, 255]],
  flamer: [[255, 120, 40], [255, 160, 60], [255, 200, 100]],
  miniboss: [[255, 100, 140], [255, 140, 180], [255, 200, 220]],
  asteroid: [[140, 100, 80], [180, 140, 100], [220, 180, 140]]
};

class Bullet {
  constructor(x, y, vx, vy, isPlayer, damage = 1, isHeavy = false, isHoming = false, enemyType = null, pierceCount = 0, isPlasma = false, isFlame = false) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.isPlayer = isPlayer;
    this.damage = damage;
    this.isHeavy = isHeavy;
    this.isHoming = isHoming;
    this.enemyType = enemyType || 'scout';
    this.pierceCount = pierceCount || 0;
    this.isPlasma = isPlasma;
    this.isFlame = isFlame;
    this.isLightning = false;
    if (isPlasma) {
      this.w = 20;
      this.h = 20;
    } else if (isFlame) {
      this.w = 14;
      this.h = 48;
    } else if (isHeavy) {
      this.w = 14;
      this.h = 22;
    } else if (isHoming) {
      this.w = 10;
      this.h = 16;
    } else if (pierceCount > 0) {
      this.w = 4;
      this.h = 24;
    } else {
      this.w = isPlayer ? 4 : 6;
      this.h = isPlayer ? 14 : 10;
    }
  }
  update() {
    if (this.isHoming && this.isPlayer) {
      let tx = null, ty = null, best = 1e9;
      enemies.forEach(e => {
        const d = dist(this.x, this.y, e.x, e.y);
        if (d < best && e.y > 0) { best = d; tx = e.x; ty = e.y; }
      });
      if (boss && boss.hp > 0) {
        const d = dist(this.x, this.y, boss.x, boss.y);
        if (d < best) { best = d; tx = boss.x; ty = boss.y; }
      }
      if (tx != null) {
        const dx = tx - this.x;
        const dy = ty - this.y;
        const mag = sqrt(dx * dx + dy * dy) || 1;
        const sp = 4;
        this.vx += (dx / mag) * 0.4;
        this.vy += (dy / mag) * 0.4;
        const vmag = sqrt(this.vx * this.vx + this.vy * this.vy) || 1;
        if (vmag > sp) {
          this.vx = (this.vx / vmag) * sp;
          this.vy = (this.vy / vmag) * sp;
        }
      }
    }
    // Enemy heat-seeking: steer toward player with limited turn rate (fast player can dodge)
    if (this.isHoming && !this.isPlayer && player) {
      const dx = player.x - this.x;
      const dy = (player.y - this.y) || 0.01;
      const mag = sqrt(dx * dx + dy * dy) || 1;
      const sp = 4.2;
      const turn = 0.12;
      this.vx += (dx / mag) * turn;
      this.vy += (dy / mag) * turn;
      const vmag = sqrt(this.vx * this.vx + this.vy * this.vy) || 1;
      if (vmag > sp) {
        this.vx = (this.vx / vmag) * sp;
        this.vy = (this.vy / vmag) * sp;
      }
    }
    // Boss3 lightning: arc inward toward player so bolts from left curve right, right curve left (converging strike)
    if (this.isLightning && this.enemyType === 'boss3' && player) {
      const dx = player.x - this.x;
      const dy = (player.y - this.y) || 0.01;
      const mag = sqrt(dx * dx + dy * dy) || 1;
      const curve = 0.065;
      this.vx += (dx / mag) * curve;
      this.vy += (dy / mag) * curve;
      const vmag = sqrt(this.vx * this.vx + this.vy * this.vy) || 1;
      const sp = BOSS3_LIGHTNING_SPEED;
      if (vmag > sp) {
        this.vx = (this.vx / vmag) * sp;
        this.vy = (this.vy / vmag) * sp;
      }
    }
    this.x += this.vx;
    this.y += this.vy;
  }
  draw() {
    noStroke();
    const animFrame = floor(frameCount * 0.2) % 4;
    if (this.isPlayer) {
      if (this.pierceCount > 0) {
        // Pierce beam sprite
        const spr = sprBulletPierce[animFrame];
        if (spr && spr.width > 0) {
          push(); translate(this.x, this.y - this.h/2);
          imageMode(CENTER);
          tint(100, 255, 220);
          image(spr, 0, 0, this.w + 6, this.h + 8);
          noTint(); imageMode(CORNER);
          pop();
        }
        fill(100, 255, 220, 40);
        rect(this.x - this.w/2 - 3, this.y - this.h/2, this.w + 6, this.h + 6);
      } else if (this.isPlasma) {
        // Plasma orb sprite
        const spr = sprBulletPlasma[animFrame];
        if (spr && spr.width > 0) {
          push(); translate(this.x, this.y);
          imageMode(CENTER);
          rotate(frameCount * 0.08);
          image(spr, 0, 0, this.w + 8, this.h + 8);
          imageMode(CORNER);
          pop();
        }
        fill(255, 120, 200, 30);
        ellipse(this.x, this.y, this.w + 16, this.h + 16);
      } else if (this.isHoming) {
        const angle = atan2(this.vy, this.vx) - HALF_PI;
        const auraPulse = 0.6 + 0.4 * sin(frameCount * 0.2 + this.x * 0.1);
        noStroke();
        fill(60, 140, 255, 25 * auraPulse);
        ellipse(this.x, this.y, this.w + 22, this.h + 24);
        fill(80, 180, 255, 40 * auraPulse);
        ellipse(this.x, this.y, this.w + 14, this.h + 16);
        fill(120, 200, 255, 55 * auraPulse);
        ellipse(this.x, this.y, this.w + 8, this.h + 10);
        push(); translate(this.x, this.y);
        rotate(angle);
        imageMode(CENTER);
        tint(80, 160, 255);
        image(sprMissile, 0, 0, this.w + 4, this.h + 6);
        noTint(); imageMode(CORNER);
        pop();
        fill(180, 220, 255, 60 + 30 * auraPulse);
        ellipse(this.x + this.vx * -0.3, this.y + this.vy * -0.3, 5 + 3 * auraPulse, 5 + 3 * auraPulse);
        fill(100, 180, 255, 30);
        ellipse(this.x + this.vx * -0.6, this.y + this.vy * -0.6, 4, 4);
      } else if (this.isHeavy) {
        // Heavy shot sprite
        const spr = sprBulletHeavy[animFrame];
        if (spr && spr.width > 0) {
          push(); translate(this.x, this.y + this.h/2);
          imageMode(CENTER);
          tint(180, 200, 255);
          image(spr, 0, 0, this.w + 8, this.h + 8);
          noTint(); imageMode(CORNER);
          pop();
        }
        fill(180, 200, 255, 30);
        rect(this.x - this.w/2 - 4, this.y - 2, this.w + 8, this.h + 8, 4);
      } else {
        // Default bullet sprite
        const spr = sprBulletDefault[animFrame];
        if (spr && spr.width > 0) {
          push(); translate(this.x, this.y + this.h/2);
          imageMode(CENTER);
          rotate(-HALF_PI);
          tint(100, 220, 255);
          image(spr, 0, 0, this.h + 4, this.w + 6);
          noTint(); imageMode(CORNER);
          pop();
        }
        fill(100, 220, 255, 30);
        rect(this.x - this.w/2 - 2, this.y - 1, this.w + 4, this.h + 4);
      }
    } else if (this.isLightning) {
      const cols = ENEMY_BULLET_COLORS[this.enemyType] || ENEMY_BULLET_COLORS.boss3;
      const [r, g, b] = cols[2];
      const len = (this.boltLength != null && this.boltLength > 0) ? this.boltLength : 52;
      const segs = max(14, floor(len / 3.5));
      const mag = sqrt(this.vx * this.vx + this.vy * this.vy) || 1;
      const dx = -this.vx / mag;
      const dy = -this.vy / mag;
      const perpX = -this.vy / mag;
      const perpY = this.vx / mag;
      const seed = this.x * 0.17 + this.y * 0.13 + frameCount * 0.35;
      const points = [{ x: this.x, y: this.y }];
      for (let i = 1; i <= segs; i++) {
        const jitter = 7 * sin(seed + i * 2.9) + 3 * sin(seed * 1.3 + i * 5.1);
        points.push({
          x: points[i - 1].x + dx * (len / segs) + perpX * jitter,
          y: points[i - 1].y + dy * (len / segs) + perpY * jitter
        });
      }
      noFill();
      strokeWeight(12);
      stroke(r, g, b, 45);
      beginShape();
      for (let i = 0; i < points.length; i++) vertex(points[i].x, points[i].y);
      endShape();
      strokeWeight(5);
      stroke(r, g, b, 120);
      beginShape();
      for (let i = 0; i < points.length; i++) vertex(points[i].x, points[i].y);
      endShape();
      strokeWeight(2);
      stroke(180, 220, 255);
      beginShape();
      for (let i = 0; i < points.length; i++) vertex(points[i].x, points[i].y);
      endShape();
      strokeWeight(1);
      stroke(220, 240, 255);
      beginShape();
      for (let i = 0; i < points.length; i++) vertex(points[i].x, points[i].y);
      endShape();
      noStroke();
      fill(220, 240, 255);
      ellipse(this.x, this.y, 4, 4);
      for (let branch = 0; branch < 2; branch++) {
        const idx = max(1, min(points.length - 2, 3 + branch * 5 + floor(2 * sin(seed + branch * 7))));
        if (idx >= points.length - 1) continue;
        const p0 = points[idx];
        const side = sin(seed + branch * 11) > 0 ? 1 : -1;
        const b1x = p0.x + perpX * side * (8 + 4 * sin(seed + 1));
        const b1y = p0.y + perpY * side * (8 + 4 * sin(seed + 1));
        const b2x = b1x + perpX * side * (6 + 3 * sin(seed + 2)) + dx * 4;
        const b2y = b1y + perpY * side * (6 + 3 * sin(seed + 2)) + dy * 4;
        strokeWeight(4);
        stroke(r, g, b, 80);
        line(p0.x, p0.y, b1x, b1y);
        line(b1x, b1y, b2x, b2y);
        strokeWeight(1.5);
        stroke(200, 230, 255, 150);
        line(p0.x, p0.y, b1x, b1y);
        line(b1x, b1y, b2x, b2y);
        noStroke();
      }
    } else if (this.isFlame) {
      noStroke();
      // Sprite-like flame: multiple flickering blobs so it reads as fire, not a laser
      const t = frameCount * 0.2 + this.x * 0.02;
      const h = this.h / 2;
      const hw = this.w / 2;
      push();
      translate(this.x, this.y);
      // Outer glow
      fill(255, 80, 20, 40 + 25 * sin(t));
      ellipse(0, 0, this.w + 24, this.h + 20);
      // 3–4 flame lobes with wobble
      for (let lobe = 0; lobe < 4; lobe++) {
        const a = (lobe / 4) * TWO_PI + sin(t + lobe) * 0.4;
        const wx = (hw + 4 + sin(t + lobe * 2) * 3) * cos(a);
        const wy = (h * 0.3 + sin(t + lobe * 1.5) * 2) * sin(a);
        const r = 255; const g = 140 + lobe * 15; const b = 40 + lobe * 10;
        fill(r, g, b, 90 + 50 * sin(t + lobe));
        beginShape();
        vertex(0, -h + 4);
        vertex(wx + sin(t * 1.3) * 2, wy);
        vertex(wx * 0.6 + cos(t + lobe) * 2, wy + h * 0.5);
        vertex(0, h - 4);
        vertex(-wx * 0.6 - cos(t + lobe) * 2, wy + h * 0.5);
        vertex(-wx - sin(t * 1.3) * 2, wy);
        endShape(CLOSE);
      }
      fill(255, 200, 80, 160 + 60 * sin(t * 1.1));
      ellipse(0, -h * 0.2, this.w * 0.7, h * 0.8);
      fill(255, 240, 160, 180);
      ellipse(0, -h * 0.3, this.w * 0.4, h * 0.4);
      pop();
    } else {
      // Enemy bullet sprite with color tint
      const cols = ENEMY_BULLET_COLORS[this.enemyType] || ENEMY_BULLET_COLORS.scout;
      const [o, m, c] = [cols[0], cols[1], cols[2]];
      const spr = sprBulletEnemy[animFrame];
      if (spr && spr.width > 0) {
        push(); translate(this.x, this.y);
        imageMode(CENTER);
        tint(c[0], c[1], c[2]);
        image(spr, 0, 0, this.w + 8, this.h + 8);
        noTint(); imageMode(CORNER);
        pop();
      }
      fill(o[0], o[1], o[2], 35);
      ellipse(this.x, this.y, this.w + 10, this.h + 10);
    }
  }
  hitbox() {
    if (this.isPlayer) {
      return { x: this.x - this.w / 2, y: this.y, w: this.w, h: this.h };
    }
    return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h };
  }
}
