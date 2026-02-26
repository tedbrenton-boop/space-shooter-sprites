// ========== Visual: starfield & particles ==========
class Star {
  constructor(layer) {
    this.layer = layer;
    this.x = random(-W, W);
    this.y = random(-H, H);
    this.speed = 0.5 + layer * 0.4;
    this.size = 0.5 + layer * 0.5;
    this.brightness = 100 + layer * 50;
  }
  update() {
    this.y += this.speed;
    if (this.y > H + 10) {
      this.y = -10;
      this.x = random(W);
    }
  }
  draw() {
    const sx = this.x + (shake * (4 - this.layer));
    const sy = this.y + (shake * 0.5);
    noStroke();
    // Light motion blur: short trail behind star (stars move down, so trail is above)
    const trailLen = 2 + this.speed * 2;
    fill(255, 255, 255, this.brightness * 0.08);
    ellipse(sx, sy - trailLen * 0.6, this.size * 2, trailLen * 1.2);
    fill(255, 255, 255, this.brightness * 0.2);
    ellipse(sx, sy - trailLen * 0.3, this.size * 1.4, trailLen * 0.6);
    fill(255, 255, 255, this.brightness * 0.5);
    ellipse(sx, sy - trailLen * 0.1, this.size * 1.1, this.size * 1.2);
    fill(255, 255, 255, this.brightness);
    circle(sx, sy, this.size);
  }
}

class Particle {
  constructor(x, y, vx, vy, color, life, size = 4) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.life = life;
    this.maxLife = life;
    this.size = size;
  }
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vx *= 0.98;
    this.vy *= 0.98;
    this.life--;
  }
  draw() {
    if (this.maxLife <= 0) return;
    const t = this.life / this.maxLife;
    let r = 255, g = 255, b = 255;
    try {
      if (this.color != null && typeof this.color !== 'number') {
        r = red(this.color);
        g = green(this.color);
        b = blue(this.color);
      }
    } catch (e) { /* use default white */ }
    fill(r, g, b, 255 * t);
    noStroke();
    circle(this.x, this.y, this.size * t);
  }
}
