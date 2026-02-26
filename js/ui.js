function drawMenuShip(cx, cy, pulse, t) {
  push();
  translate(cx, cy);
  const bob = 3 * sin(t * 1.2);
  translate(0, bob);
  scale(2.2 * pulse);
  noStroke();

  // Hull shadow / depth
  fill(18, 25, 45);
  beginShape();
  vertex(0, -28);
  vertex(22, 8);
  vertex(12, 32);
  vertex(0, 26);
  vertex(-12, 32);
  vertex(-22, 8);
  endShape(CLOSE);

  // Main hull — dark blue-grey
  fill(28, 42, 75);
  beginShape();
  vertex(0, -26);
  vertex(20, 6);
  vertex(10, 30);
  vertex(0, 24);
  vertex(-10, 30);
  vertex(-20, 6);
  endShape(CLOSE);

  // Mid hull — armour
  fill(42, 62, 110);
  beginShape();
  vertex(0, -22);
  vertex(16, 2);
  vertex(8, 24);
  vertex(0, 20);
  vertex(-8, 24);
  vertex(-16, 2);
  endShape(CLOSE);

  // Nose / cockpit strip
  fill(55, 85, 150);
  beginShape();
  vertex(0, -20);
  vertex(12, 0);
  vertex(0, 18);
  vertex(-12, 0);
  endShape(CLOSE);

  // Cockpit canopy — bright
  fill(100, 200, 255, 220);
  ellipse(0, -2, 18, 22);
  fill(160, 230, 255, 180);
  ellipse(0, -2, 12, 16);
  fill(220, 248, 255, 140);
  ellipse(0, -3, 6, 10);

  // Wing panels (swept, battle-ready)
  fill(35, 52, 95);
  beginShape();
  vertex(-20, 4);
  vertex(-38, -4);
  vertex(-24, 20);
  vertex(-14, 14);
  endShape(CLOSE);
  beginShape();
  vertex(20, 4);
  vertex(38, -4);
  vertex(24, 20);
  vertex(14, 14);
  endShape(CLOSE);
  fill(50, 75, 130);
  beginShape();
  vertex(-18, 6);
  vertex(-34, -2);
  vertex(-22, 16);
  vertex(-12, 12);
  endShape(CLOSE);
  beginShape();
  vertex(18, 6);
  vertex(34, -2);
  vertex(22, 16);
  vertex(12, 12);
  endShape(CLOSE);

  // Dual cannons (under nose)
  fill(40, 50, 70);
  rect(-14, -8, 10, 20);
  rect(4, -8, 10, 20);
  fill(80, 180, 255, 200);
  rect(-12, -10, 6, 14);
  rect(6, -10, 6, 14);
  fill(140, 220, 255, 180 + 60 * sin(t * 3));
  rect(-11, -12, 4, 10);
  rect(7, -12, 4, 10);

  // Wing tip hardpoints (missile/weapon look)
  fill(60, 80, 120);
  ellipse(-32, 0, 12, 8);
  ellipse(32, 0, 12, 8);
  fill(90, 140, 200);
  ellipse(-32, 0, 6, 4);
  ellipse(32, 0, 6, 4);

  // Engine nacelles
  fill(25, 38, 65);
  ellipse(-10, 28, 16, 20);
  ellipse(10, 28, 16, 20);
  fill(40, 65, 110);
  ellipse(-10, 28, 12, 16);
  ellipse(10, 28, 12, 16);
  const engineGlow = 140 + 80 * sin(t * 4);
  fill(80, 200, 255, engineGlow);
  ellipse(-10, 32, 14, 18);
  ellipse(10, 32, 14, 18);
  fill(150, 230, 255, engineGlow * 0.9);
  ellipse(-10, 34, 8, 12);
  ellipse(10, 34, 8, 12);
  fill(220, 248, 255, 160 + 60 * sin(t * 5));
  ellipse(-10, 36, 4, 8);
  ellipse(10, 36, 4, 8);

  // Hull accent lines
  stroke(70, 120, 200, 120);
  strokeWeight(1.5);
  noFill();
  line(-12, 8, 12, 8);
  line(-8, -14, 0, -20);
  line(8, -14, 0, -20);
  noStroke();

  // Outer glow (ship ready for battle)
  noFill();
  stroke(100, 180, 255, 25 + 15 * sin(t * 2));
  strokeWeight(2);
  beginShape();
  vertex(0, -30);
  vertex(24, 10);
  vertex(14, 34);
  vertex(0, 28);
  vertex(-14, 34);
  vertex(-24, 10);
  endShape(CLOSE);
  noStroke();

  pop();
}

function drawMenu() {
  if (showHowToPlay) {
    drawHowToPlay();
    return;
  }
  const t = frameCount * 0.02;
  const titlePulse = 1 + 0.025 * sin(frameCount * 0.06);
  const ms = getMobileScale();
  const btnW = min(W - 80, 280) * ms;
  const btnH = max(48, 44 * ms);
  const gap = 12 * ms;
  const pad = 24 * ms;

  // Subtle vignette
  noStroke();
  fill(0, 0, 12, 70);
  rect(0, 0, W, 60);
  rect(0, H - 60, W, 60);
  rect(0, 0, 80, H);
  rect(W - 80, 0, 80, H);
  if (typeof drawingContext !== 'undefined') drawingContext.shadowBlur = 0;

  // Ambient drift particles
  for (let i = 0; i < 18; i++) {
    const seed = i * 1.7;
    const px = W * (0.15 + 0.7 * (sin(t + seed) * 0.5 + 0.5));
    const py = H * (0.1 + 0.8 * (sin(t * 0.8 + seed * 1.2) * 0.5 + 0.5));
    const size = 1.2 + sin(t * 0.4 + i) * 0.6;
    fill(100, 140, 220, 35 + 25 * sin(t + i * 0.3));
    ellipse(px, py, size * 2, size * 2);
  }

  if (menuScreen === 'bossSelect') {
    // Boss select submenu
    textAlign(CENTER, CENTER);
    fill(255, 255, 255);
    textSize(28 * ms);
    textStyle(BOLD);
    text('Choose Boss', W / 2, pad + 28 * ms);
    textStyle(NORMAL);
    const bosses = [
      { id: 1, label: 'Boss 1 — First Boss' },
      { id: 2, label: 'Boss 2 — Leviathan' },
      { id: 3, label: 'Boss 3 — Lightning Wing' },
      { id: 4, label: 'Boss 4 — Fire Starter' }
    ];
    let y = pad + 70 * ms;
    window._menuButtonBounds = [];
    for (let i = 0; i < bosses.length; i++) {
      const left = W / 2 - btnW / 2;
      const top = y;
      window._menuButtonBounds.push({ id: 'boss' + bosses[i].id, left, top, right: left + btnW, bottom: top + btnH });
      const selected = (i === menuSelection);
      fill(selected ? 80 : 50, selected ? 120 : 80, 180, 230);
      rect(left, top, btnW, btnH, 10 * ms);
      stroke(120, 160, 255, 180);
      strokeWeight(selected ? 2 : 1);
      noFill();
      rect(left, top, btnW, btnH, 10 * ms);
      noStroke();
      fill(255, 255, 255);
      textSize(16 * ms);
      text(bosses[i].label, W / 2, top + btnH / 2);
      y += btnH + gap;
    }
    // Back button
    const backLeft = W / 2 - btnW / 2;
    const backTop = y;
    window._menuButtonBounds.push({ id: 'back', left: backLeft, top: backTop, right: backLeft + btnW, bottom: backTop + btnH });
    const backSel = (menuSelection === 4);
    fill(backSel ? 100 : 80, backSel ? 80 : 60, backSel ? 140 : 100, 200);
    rect(backLeft, backTop, btnW, btnH, 10 * ms);
    stroke(120, 160, 255, 180);
    strokeWeight(backSel ? 2 : 1);
    noFill();
    rect(backLeft, backTop, btnW, btnH, 10 * ms);
    noStroke();
    fill(200, 180, 220);
    textSize(16 * ms);
    text('← Back', W / 2, backTop + btnH / 2);
  } else {
    // Main menu
    drawMenuShip(W / 2, H / 2 - 50, titlePulse, t);
    push();
    translate(W / 2, H / 2 - 60);
    scale(titlePulse);
    textAlign(CENTER, CENTER);
    textFont('Georgia');
    if (typeof drawingContext !== 'undefined') {
      drawingContext.shadowColor = 'rgba(80, 130, 220, 0.85)';
      drawingContext.shadowBlur = 28;
    }
    fill(255, 255, 255);
    textSize(42 * ms);
    textStyle(BOLD);
    text('NEBULA STRIKE', 0, 0);
    if (typeof drawingContext !== 'undefined') drawingContext.shadowBlur = 0;
    textStyle(NORMAL);
    pop();

    fill(150, 180, 230, 200);
    textSize(14 * ms);
    text('Destroy the swarm. Survive the waves.', W / 2, H / 2 - 30);

    const buttons = [
      { id: 'start', label: 'Start Game' },
      { id: 'cheat', label: 'Cheat — Unlimited ammo & no damage' },
      { id: 'boss', label: 'Boss Battle' },
      { id: 'asteroidRun', label: 'Asteroid Run — Survive the field' },
      { id: 'level12', label: 'Level 1-2 — Experimental Story' }
    ];
    let y = H / 2 + 8;
    window._menuButtonBounds = [];
    for (let i = 0; i < buttons.length; i++) {
      const left = W / 2 - btnW / 2;
      const top = y;
      window._menuButtonBounds.push({ id: buttons[i].id, left, top, right: left + btnW, bottom: top + btnH });
      const selected = (i === menuSelection);
      fill(selected ? 80 : 50, selected ? 120 : 80, 180, 230);
      rect(left, top, btnW, btnH, 10 * ms);
      stroke(120, 160, 255, 180);
      strokeWeight(selected ? 2 : 1);
      noFill();
      rect(left, top, btnW, btnH, 10 * ms);
      noStroke();
      fill(255, 255, 255);
      textSize(16 * ms);
      textAlign(CENTER, CENTER);
      text(buttons[i].label, W / 2, top + btnH / 2);
      y += btnH + gap;
    }
  }

  // Footer: How to play, High score
  fill(120, 150, 200, 220);
  textSize(12 * ms);
  text('H — How to play    F — Fullscreen', W / 2, H - 30);
  if (highScore > 0) {
    fill(160, 190, 240);
    textSize(14 * ms);
    text('High score: ' + highScore, W / 2, H - 12);
  }
}

function drawHowToPlay() {
  noStroke();
  fill(0, 0, 15, 230);
  rect(0, 0, W, H);
  fill(40, 50, 80, 200);
  const panelW = min(W - 80, 520);
  const panelH = 320;
  rect(W / 2 - panelW / 2 - 4, H / 2 - panelH / 2 - 4, panelW + 8, panelH + 8, 16);
  fill(25, 32, 55);
  rect(W / 2 - panelW / 2, H / 2 - panelH / 2, panelW, panelH, 12);
  stroke(90, 130, 200, 120);
  strokeWeight(2);
  noFill();
  rect(W / 2 - panelW / 2, H / 2 - panelH / 2, panelW, panelH, 12);
  noStroke();
  textAlign(CENTER, CENTER);
  fill(255, 255, 255);
  textSize(24);
  textStyle(BOLD);
  text('How to play', W / 2, H / 2 - panelH / 2 + 32);
  textStyle(NORMAL);
  fill(200, 215, 255);
  textSize(15);
  const lines = [
    'Move: Arrow keys / WASD / Left stick',
    'Fire: Space / Z / A    Weapon: Tab / Y    Bomb: G / R1 or B',
    'Afterburner (2× speed): Shift / L2    Pause: P / Start    Fullscreen: F',
    'Bombs drop from mini-bosses only. Weapon ammo is limited.',
    'Destroy waves, avoid bullets, collect power-ups.'
  ];
  for (let i = 0; i < lines.length; i++) {
    text(lines[i], W / 2, H / 2 - 70 + i * 32);
  }
  fill(255, 220, 120);
  textSize(16);
  text('Press H or Escape to close', W / 2, H / 2 + panelH / 2 - 40);
}


function drawOnScreenControls() {
  noStroke();
  const weapon = getWeaponIconBounds();
  const bomb = getBombIconBounds();
  const iconR = weapon.r;
  const iconSize = iconR * 2;

  // Weapon icon — square with turret, color changes with weapon
  drawWeaponIcon(weapon.cx, weapon.cy, player.weapon, iconSize);
  if (player.weapon !== 'default') {
    const ammo = player.ammo[player.weapon] || 0;
    fill(ammo > 10 ? 200 : 255, ammo > 10 ? 200 : 100, 100);
    textSize(max(9, iconR * 0.5));
    textAlign(CENTER, CENTER);
    text(cheatMode ? '∞' : ammo, weapon.cx, weapon.cy + iconR * 0.9);
  }

  // Bomb icon — square with radioactive symbol
  drawBombIcon(bomb.cx, bomb.cy, player.bombs, iconSize);
  textAlign(CENTER, CENTER);
}

function drawContinue() {
  continueTimer--;
  if (continueTimer <= 0) {
    gameState = 'gameover';
    return;
  }
  particles.forEach(p => { p.update(); p.draw(); });
  particles = particles.filter(p => p.life > 0);
  push();
  translate(W / 2, H / 2);
  fill(255, 100, 80);
  textSize(42);
  text('GAME OVER', 0, -60);
  fill(255, 220, 100);
  textSize(26);
  text('Continue?', 0, -15);
  fill(200, 220, 255);
  textSize(20);
  text(continues + ' continue' + (continues !== 1 ? 's' : '') + ' left', 0, 25);
  text('SPACE or Start = Yes', 0, 55);
  text('Wait ' + ceil(continueTimer / 60) + ' sec to quit', 0, 85);
  fill(150, 170, 200);
  textSize(14);
  text('Score: ' + score, 0, 115);
  pop();
}

function drawGameOver() {
  particles.forEach(p => { p.update(); p.draw(); });
  particles = particles.filter(p => p.life > 0);
  if (asteroidRunMode) {
    push();
    translate(W / 2, H / 2);
    const survived = asteroidRunTimer >= ASTEROID_RUN_DURATION;
    if (survived) {
      fill(80, 255, 150);
      textSize(42);
      text('RUN COMPLETE!', 0, -50);
    } else {
      fill(255, 100, 80);
      textSize(42);
      text('DESTROYED', 0, -50);
    }
    fill(255);
    textSize(24);
    const timeSurvived = (min(asteroidRunTimer, ASTEROID_RUN_DURATION) / 60).toFixed(1);
    text('Time: ' + timeSurvived + 's / 60s', 0, 0);
    fill(200, 220, 255);
    textSize(20);
    text('Score: ' + asteroidRunScore, 0, 35);
    if (wingman) {
      fill(wingman.alive ? 80 : 200, wingman.alive ? 255 : 120, wingman.alive ? 160 : 120);
      textSize(16);
      text(wingman.alive ? 'Wingman survived!' : 'Wingman lost', 0, 60);
    }
    if (asteroidRunBest > 0) {
      fill(255, 220, 100);
      textSize(16);
      text('Best: ' + asteroidRunBest, 0, 82);
    }
    fill(150, 180, 230);
    textSize(18);
    text('Press SPACE to return to menu', 0, 115);
    pop();
    return;
  }
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('nebulaStrikeHigh', String(highScore));
  }
  push();
  translate(W / 2, H / 2);
  fill(255, 100, 80);
  textSize(42);
  text('GAME OVER', 0, -40);
  fill(255);
  textSize(24);
  text('Score: ' + score, 0, 20);
  if (highScore === score) {
    fill(255, 220, 100);
    text('New high score!', 0, 55);
  } else {
    fill(180, 200, 255);
    text('High score: ' + highScore, 0, 55);
  }
  fill(200, 220, 255);
  textSize(20);
  text('Press SPACE to play again', 0, 100);
  pop();
}
