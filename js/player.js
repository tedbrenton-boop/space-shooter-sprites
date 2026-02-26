// ========== Player ==========
class Player {
  constructor() {
    this.x = W / 2;
    this.y = H - 80;
    this.w = 36;
    this.h = 44;
    this.shootCooldown = 0;
    this.enginePhase = 0;
    this.weapons = ['default'];
    this.weaponIndex = 0;
    this.weapon = 'default';
    this.ammo = {};
    this.health = PLAYER_MAX_HEALTH;
    this.maxHealth = PLAYER_MAX_HEALTH;
    this.bombs = 0;
    this.laserHeat = 0;
  }
  update() {
    const gp = getGamepadState();
    const margin = this.w / 2 + 4;
    if (touchMoveX != null && touchMoveY != null) {
      this.x = constrain(touchMoveX, margin, W - margin);
      this.y = constrain(touchMoveY, margin, H - margin);
      this.afterburner = false;
    } else {
      const left = keys['arrowleft'] || keys['a'] || gp.left;
      const right = keys['arrowright'] || keys['d'] || gp.right;
      const up = keys['arrowup'] || keys['w'] || gp.up;
      const down = keys['arrowdown'] || keys['s'] || gp.down;
      this.afterburner = keys['shift'] || gp.boost || false;
      const speed = this.afterburner ? PLAYER_SPEED * PLAYER_AFTERBURNER_MULT : PLAYER_SPEED;
      if (left) this.x -= speed;
      if (right) this.x += speed;
      if (up) this.y -= speed;
      if (down) this.y += speed;
      if (asteroidRunMode) {
        this.x = constrain(this.x, margin, W - margin);
      } else {
        if (this.x < margin) this.x = W - margin;
        if (this.x > W - margin) this.x = margin;
      }
      this.y = constrain(this.y, margin, H - margin);
    }
    this.shootCooldown = max(0, this.shootCooldown - 1);
    this.enginePhase += 0.2;
    // Tab / gamepad Y or L1 to cycle weapons (only to weapons that have ammo or default)
    const cycleNow = keys['tab'] || (gp.cycleWeapon && !lastGpCycleWeapon);
    if (cycleNow) {
      keys['tab'] = false;
      let next = (this.weaponIndex + 1) % this.weapons.length;
      for (let i = 0; i < this.weapons.length; i++) {
        const w = this.weapons[next];
        if (w === 'default' || (this.ammo[w] || 0) > 0) break;
        next = (next + 1) % this.weapons.length;
      }
      this.weaponIndex = next;
      this.weapon = this.weapons[this.weaponIndex];
      weaponNotifyText = WEAPON_LABELS[this.weapon] || this.weapon;
      weaponNotifyUntil = frameCount + WEAPON_NOTIFY_DURATION;
      sfxWeaponSwitch();
    }
    lastGpCycleWeapon = gp.cycleWeapon;
    const firing = asteroidRunMode ? false : (keys[' '] || keys['z'] || gp.fire || touchFire);
    if (this.weapon === 'laser') {
      if (firing && this.laserHeat < LASER_MAX_HEAT && (this.ammo['laser'] || 0) > 0) {
        this.laserHeat = min(LASER_MAX_HEAT, this.laserHeat + LASER_HEAT_RATE);
        if (frameCount % 4 === 0) this.consumeAmmo('laser');
        if (frameCount % 8 === 0) sfxShoot('laser');
      } else {
        this.laserHeat = max(0, this.laserHeat - LASER_COOL_RATE);
      }
    } else if (firing && this.shootCooldown <= 0) {
      if (this.weapon !== 'default' && (this.ammo[this.weapon] || 0) <= 0) {
        this.switchToDefault();
      } else {
        this.shoot();
        if (this.weapon !== 'default') this.consumeAmmo(this.weapon);
        this.shootCooldown = WEAPON_FIRE_RATES[this.weapon] ?? 3;
      }
    }
  }
  consumeAmmo(name) {
    if (name === 'default') return;
    if (cheatMode) return;
    this.ammo[name] = (this.ammo[name] || 0) - 1;
    if (this.ammo[name] <= 0) {
      this.ammo[name] = 0;
      if (this.weapon === name) this.switchToDefault();
    }
  }
  switchToDefault() {
    const idx = this.weapons.indexOf('default');
    this.weaponIndex = idx >= 0 ? idx : 0;
    this.weapon = this.weapons[this.weaponIndex];
  }
  addWeapon(name) {
    if (name === 'default') return;
    const hadWeapon = this.weapons.includes(name);
    if (!hadWeapon) this.weapons.push(name);
    this.ammo[name] = (this.ammo[name] || 0) + WEAPON_AMMO_PICKUP;
    this.weaponIndex = this.weapons.indexOf(name);
    this.weapon = name;
    weaponNotifyText = hadWeapon ? (WEAPON_LABELS[name] || name) + ' +' + WEAPON_AMMO_PICKUP : (WEAPON_LABELS[name] || name);
    weaponNotifyUntil = frameCount + WEAPON_NOTIFY_DURATION;
  }
  shoot() {
    sfxShoot(this.weapon);
    const cy = this.y - this.h / 2;
    const sp = BULLET_SPEED;
    const d = (w) => (WEAPON_CONFIG[w] && WEAPON_CONFIG[w].damage) || 1;
    if (this.weapon === 'spread') {
      // Wide cone — clear formations in front
      const spread = 1.6;
      for (let i = -2; i <= 2; i++) {
        bullets.push(new Bullet(this.x + i * 10, cy, i * spread * 0.5, sp, true, d('spread')));
      }
      bullets.push(new Bullet(this.x - 6, cy - 3, -spread, sp * 0.95, true, d('spread')));
      bullets.push(new Bullet(this.x + 6, cy - 3, spread, sp * 0.95, true, d('spread')));
    } else if (this.weapon === 'scatter') {
      // Buckshot — many pellets, wide spray, close-range crowd control
      for (let i = 0; i < 14; i++) {
        const angle = -0.9 + random(1.8);
        const vx = angle * 2.5;
        const vy = sp * (0.7 + random(0.3));
        bullets.push(new Bullet(this.x + random(-8, 8), cy, vx, vy, true, d('scatter')));
      }
    } else if (this.weapon === 'rapid') {
      bullets.push(new Bullet(this.x - 4, cy, -0.15, sp, true, d('rapid')));
      bullets.push(new Bullet(this.x + 4, cy, 0.15, sp, true, d('rapid')));
    } else if (this.weapon === 'heavy') {
      bullets.push(new Bullet(this.x - 8, cy, -0.2, sp * 0.9, true, d('heavy'), true));
      bullets.push(new Bullet(this.x + 8, cy, 0.2, sp * 0.9, true, d('heavy'), true));
    } else if (this.weapon === 'heavy_missile') {
      bullets.push(new Bullet(this.x - 8, cy, -0.2, sp * 0.9, true, d('heavy_missile'), true));
      bullets.push(new Bullet(this.x + 8, cy, 0.2, sp * 0.9, true, d('heavy_missile'), true));
      bullets.push(new Bullet(this.x - 6, cy, 0, sp * 0.6, true, 3, false, true));
      bullets.push(new Bullet(this.x + 6, cy, 0, sp * 0.6, true, 3, false, true));
    } else if (this.weapon === 'laser') {
      return;
    } else if (this.weapon === 'missile') {
      bullets.push(new Bullet(this.x, cy, 0, sp * 0.65, true, d('missile'), false, true));
    } else if (this.weapon === 'pierce') {
      bullets.push(new Bullet(this.x, cy, 0, sp * 1.1, true, d('pierce'), false, false, null, 4));
    } else if (this.weapon === 'plasma') {
      bullets.push(new Bullet(this.x, cy, 0, sp * 0.4, true, d('plasma'), false, false, null, 0, true));
    } else if (this.weapon === 'broadside') {
      // Horizontal flank — enemies from sides
      bullets.push(new Bullet(this.x - 14, cy, -8, 0, true, d('broadside')));
      bullets.push(new Bullet(this.x + 14, cy, 8, 0, true, d('broadside')));
      bullets.push(new Bullet(this.x, cy, 0, sp * 0.9, true, d('broadside')));
    } else {
      bullets.push(new Bullet(this.x - 5, cy, -0.08, sp, true, d('default')));
      bullets.push(new Bullet(this.x + 5, cy, 0.08, sp, true, d('default')));
    }
  }
  draw() {
    const sx = this.x + random(-shake, shake);
    const sy = this.y + random(-shake, shake);
    push();
    translate(sx, sy);
    const inv = frameCount < invincibleUntil ? (sin(frameCount * 0.3) > 0 ? 255 : 120) : 255;
    const upgraded = this.weapon !== 'default';
    const tintC = WEAPON_TINTS[this.weapon] || [80, 180, 255];
    noStroke();

    // Afterburner jet
    if (this.afterburner) {
      const flicker = 0.85 + 0.15 * sin(frameCount * 0.5);
      const len = 28 + 8 * sin(frameCount * 0.2);
      fill(255, 80, 40, 90 * flicker);
      beginShape(); vertex(-14, this.h/2+4); vertex(0, this.h/2+len); vertex(14, this.h/2+4); endShape(CLOSE);
      fill(255, 160, 50, 180 * flicker);
      beginShape(); vertex(-10, this.h/2+6); vertex(0, this.h/2+len*0.75); vertex(10, this.h/2+6); endShape(CLOSE);
      fill(255, 240, 120, 220 * flicker);
      beginShape(); vertex(-5, this.h/2+8); vertex(0, this.h/2+len*0.5); vertex(5, this.h/2+8); endShape(CLOSE);
      fill(255, 255, 200, 200 * flicker);
      ellipse(0, this.h/2+12, 8, 14+4*sin(frameCount*0.3));
    }

    // Engine glow (always visible)
    const glow = 120 + 80 * sin(this.enginePhase);
    fill(100, 200, 255, glow);
    ellipse(-8, this.h/2-2, 10, 14);
    ellipse(8, this.h/2-2, 10, 14);
    fill(180, 230, 255, glow*0.8);
    ellipse(-8, this.h/2+4, 6, 10);
    ellipse(8, this.h/2+4, 6, 10);

    // Draw player sprite
    imageMode(CENTER);
    if (upgraded) tint(tintC[0], tintC[1], tintC[2], inv);
    else tint(255, inv);
    const sprW = this.w + 20;
    const sprH = sprW * (sprPlayer.height / sprPlayer.width);
    image(sprPlayer, 0, 0, sprW, sprH);
    noTint();
    imageMode(CORNER);

    // Weapon-specific overlays
    noStroke();
    if (this.weapon === 'spread') {
      fill(255, 200, 100, 180);
      rect(-this.w/2-4, 0, 6, 12); rect(this.w/2-2, 0, 6, 12);
    } else if (this.weapon === 'missile' || this.weapon === 'heavy_missile') {
      fill(255, 200, 80, 180);
      ellipse(-this.w/2-6, 4, 10, 14); ellipse(this.w/2+6, 4, 10, 14);
    } else if (this.weapon === 'laser') {
      fill(80, 220, 255, 150+60*sin(this.enginePhase));
      rect(-3, -this.h/2-2, 6, 14);
    } else if (this.weapon === 'plasma') {
      fill(255, 150, 220, 140+40*sin(this.enginePhase));
      ellipse(0, -this.h/2-4, 14, 14);
    }

    // Exhaust particles
    if (frameCount % 2 === 0) {
      const vy = this.afterburner ? random(2, 5) : random(1, 2.5);
      const life = this.afterburner ? 8 : 12;
      const size = this.afterburner ? 4 : 3;
      const c = this.afterburner ? color(255, 180+random(60), 80) : color(150, 220, 255);
      particles.push(new Particle(this.x+random(-6,6), this.y+this.h/2+6, random(-0.5,0.5), vy, c, life, size));
    }
    pop();
  }
  hitbox() {
    return { x: this.x - this.w / 3, y: this.y - this.h / 3, w: this.w * 0.66, h: this.h * 0.66 };
  }
}
