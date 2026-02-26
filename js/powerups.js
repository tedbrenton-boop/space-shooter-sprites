// ========== Power-ups ==========
// POWERUP_TYPES is defined in config section above.

class PowerUp {
  constructor(x, y, type) {
    this.x = x;
    this.y = y;
    this.type = type;
    this.vy = 1.2;
    this.w = 28;
    this.h = 28;
    this.bob = random(TWO_PI);
  }
  update() {
    this.y += this.vy;
    this.bob += 0.06;
  }
  draw() {
    const [r, g, b] = POWERUP_TYPES[this.type] ? POWERUP_TYPES[this.type].color : [200, 200, 200];
    const sy = this.y + 4 * sin(this.bob);
    const pulse = 1 + 0.08 * sin(this.bob * 2);
    const glowAlpha = 80 + 50 * sin(this.bob * 1.5);
    const rot = this.bob * 0.4;
    push();
    translate(this.x, sy);
    noStroke();
    // Outer glow layers
    for (let layer = 4; layer >= 1; layer--) {
      const size = (this.w/2 + layer*12) * pulse;
      fill(r, g, b, glowAlpha / (layer*1.2));
      ellipse(0, 0, size*2, size*2);
    }
    // Draw powerup sprite with color tint
    imageMode(CENTER);
    tint(r, g, b);
    rotate(rot);
    const sw = 36 * pulse;
    image(sprPowerup, 0, 0, sw, sw);
    noTint();
    imageMode(CORNER);
    // Icon overlay
    resetMatrix();
    translate(this.x, sy);
    fill(255, 255, 255, 220);
    noStroke();
    textSize(8);
    textAlign(CENTER, CENTER);
    const label = WEAPON_LABELS[this.type] || this.type;
    if (label) text(label.substring(0,3).toUpperCase(), 0, 0);
    pop();
  }
  hitbox() {
    return { x: this.x - this.w / 2 + 4, y: this.y - this.h / 2 + 4, w: this.w - 8, h: this.h - 8 };
  }
}

function spawnPowerUp(x, y, typeOverride) {
  const type = typeOverride || PICKUP_TYPES_ALL[floor(random(PICKUP_TYPES_ALL.length))];
  powerups.push(new PowerUp(x, y, type));
}

function useBomb() {
  if (!player || player.bombs <= 0) return;
  if (!cheatMode) player.bombs--;
  bombCooldown = 45;
  bombFlashUntil = frameCount + 35;
  shake = 38;
  sfxBomb();
  // Big nuke explosion in center
  spawnNukeExplosion(W / 2, H / 2);
  // Secondary explosions across screen
  for (let i = 0; i < 18; i++) {
    spawnExplosion(
      W / 2 + random(-W * 0.4, W * 0.4),
      H / 2 + random(-H * 0.3, H * 0.3),
      color(255, 200, 120),
      10 + floor(random(6))
    );
  }
  // Kill all enemies, give score, and drop power-ups where they died
  let bossAddsKilled = 0;
  enemies.forEach(e => {
    if (e.isBossAdd) bossAddsKilled++;
    score += e.score;
    spawnExplosion(e.x, e.y, color(e.color[0], e.color[1], e.color[2]), 14);
    if (random(1) < 0.85) spawnPowerUp(e.x + random(-12, 12), e.y, randomDrop('enemy'));
  });
  if (boss && boss.forceFieldOn && bossAddsKilled > 0) {
    boss.forceFieldAddCount = max(0, boss.forceFieldAddCount - bossAddsKilled);
    if (boss.forceFieldAddCount <= 0 && !boss.isBoss2) {
      boss.forceFieldOn = false;
      bossMessageText = 'Barrier down!';
      bossMessageUntil = frameCount + BOSS_MESSAGE_DURATION_DOWN;
      sfxBarrierDown();
    }
  }
  enemies = [];
  enemyBullets = [];
  // Damage boss and mini-boss
  if (miniBoss) {
    applyMiniBossDamage(miniBoss, 25);
    spawnExplosion(miniBoss.x, miniBoss.y, color(255, 120, 100), 20);
    if (miniBoss.hp <= 0) {
      const mx = miniBoss.x, my = miniBoss.y;
      score += miniBoss.score;
      player.bombs = min(MAX_BOMBS, player.bombs + 1);
      miniBoss = null;
      spawnBigExplosion(mx, my, color(255, 100, 120));
      spawnPowerUp(mx + random(-20, 20), my, randomDrop('miniboss'));
    }
  }
  if (boss) {
    const dmg = max(1, floor(boss.maxHp * 0.25));
    applyBossDamage(boss, dmg);
    spawnExplosion(boss.x, boss.y, color(255, 150, 80), 25);
    if (boss.hp <= 0) {
      score += boss.score;
      onBossKilledLevel12();
      triggerBossDeathSequence(boss, boss.x, boss.y, color(180, 100, 255), 3);
      boss = null;
    }
  }
  // Clear asteroids in center area
  for (let i = asteroids.length - 1; i >= 0; i--) {
    if (dist(asteroids[i].x, asteroids[i].y, W/2, H/2) < 250) {
      spawnExplosion(asteroids[i].x, asteroids[i].y, color(180, 160, 120), 8);
      asteroids.splice(i, 1);
    }
  }
}
