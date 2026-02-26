// ========== HUD helpers ==========
function drawWeaponIcon(x, y, type, size) {
  const [r, g, b] = WEAPON_CONFIG[type] ? WEAPON_CONFIG[type].color : [150, 150, 180];
  const s = size || 20;
  noStroke();
  // Square background — color changes with weapon
  fill(r, g, b, 230);
  rect(x - s/2, y - s/2, s, s, 4);
  // Turret in center: barrel (rect) + base (ellipse)
  fill(255, 255, 255);
  const scale = s / 22;
  const bw = 3 * scale, bh = 8 * scale;
  rect(x - bw/2, y - bh, bw, bh);
  fill(220, 220, 230);
  ellipse(x, y - bh * 0.2, bw * 1.8, bh * 0.5);
}

function drawBombIcon(x, y, count, size) {
  const s = size || 22;
  noStroke();
  // Square background — yellow/green (radioactive hazard)
  fill(220, 255, 80, 230);
  rect(x - s/2, y - s/2, s, s, 4);
  // Radioactive symbol: center circle + 3 blades (trefoil) at 120°
  fill(0, 0, 0);
  const cr = s * 0.08;
  circle(x, y, cr * 2);
  const bladeR = s * 0.2;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TWO_PI - HALF_PI;
    circle(x + cos(a) * bladeR, y + sin(a) * bladeR, cr * 2.2);
  }
  if (count > 0) {
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(max(9, s * 0.45));
    text(cheatMode ? '∞' : count, x, y + s * 0.02);
  }
  textAlign(CENTER, CENTER);
}

function drawWeaponHUD() {
  if (useTouchUI()) return; // mobile touch uses drawOnScreenControls() for weapon/bomb/boost
  const x0 = 24;
  const y0 = H - 42;
  noStroke();
  fill(0, 0, 0, 140);
  rect(x0 - 6, y0 - 18, 88, 44, 8);
  stroke(80, 120, 180, 120);
  strokeWeight(1);
  noFill();
  rect(x0 - 6, y0 - 18, 88, 44, 8);
  noStroke();
  drawWeaponIcon(x0 + 22, y0, player.weapon, 28);
  if (player.weapon !== 'default') {
    const ammo = player.ammo[player.weapon] || 0;
    fill(ammo > 10 ? 200 : 255, ammo > 10 ? 200 : 100, 100);
    textSize(11);
    text(cheatMode ? '∞' : ammo, x0 + 22, y0 + 18);
  }
  drawBombIcon(x0 + 66, y0, player.bombs);
}
