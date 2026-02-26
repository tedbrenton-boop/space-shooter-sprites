// Move = bottom-left half (invisible). Fire = bottom-right half (invisible). 1.5x bigger zone for reliability.
function getMoveFireZoneTop() {
  if (!useTouchUI()) return 0.65;
  return 0.5;
}
function isInMovePad(px, py) {
  const zoneTop = getMoveFireZoneTop();
  return py >= H * zoneTop && px < W / 2;
}
function isInFireButton(px, py) {
  const zoneTop = getMoveFireZoneTop();
  return py >= H * zoneTop && px >= W / 2;
}
// Top-left HUD (mobile): weapon + bomb only, vertical stack below notifications, 1.25x size
const MOBILE_ICON_HIT_MULT = 1.2;
const MOBILE_ICON_SIZE_MULT = 1.25;
function getMobileHUDIconSize() {
  return min(48, 0.1 * min(W, H)) * MOBILE_ICON_SIZE_MULT;
}
function getWeaponIconBounds() {
  const s = getMobileHUDIconSize();
  const cx = 28 + s * 0.5;
  const cy = H * SAFE_TOP_FRAC + 88;
  return { cx, cy, r: s * 0.55 };
}
function getBombIconBounds() {
  const s = getMobileHUDIconSize();
  const weapon = getWeaponIconBounds();
  return { cx: weapon.cx, cy: weapon.cy + weapon.r * 2 + 18, r: s * 0.55 };
}
function isInWeaponIcon(px, py) {
  const b = getWeaponIconBounds();
  return dist(px, py, b.cx, b.cy) <= b.r * MOBILE_ICON_HIT_MULT;
}
function isInBombIcon(px, py) {
  const b = getBombIconBounds();
  return dist(px, py, b.cx, b.cy) <= b.r * MOBILE_ICON_HIT_MULT;
}

function cycleWeaponFromTouch() {
  if (!player) return;
  let next = (player.weaponIndex + 1) % player.weapons.length;
  for (let i = 0; i < player.weapons.length; i++) {
    const w = player.weapons[next];
    if (w === 'default' || (player.ammo[w] || 0) > 0) break;
    next = (next + 1) % player.weapons.length;
  }
  player.weaponIndex = next;
  player.weapon = player.weapons[player.weaponIndex];
  weaponNotifyText = WEAPON_LABELS[player.weapon] || player.weapon;
  weaponNotifyUntil = frameCount + WEAPON_NOTIFY_DURATION;
  sfxWeaponSwitch();
}

function getGamepadState() {
  const pad = navigator.getGamepads ? navigator.getGamepads()[0] : null;
  if (!pad || !pad.connected) return { left: false, right: false, up: false, down: false, fire: false, bomb: false, cycleWeapon: false, start: false };
  const ax = pad.axes;
  const bt = pad.buttons;
  const btn = (i) => (bt[i] && bt[i].pressed) || (bt[i] && bt[i].value > 0.5);
  return {
    left:  ax[0] < -GPAD_DEAD,
    right: ax[0] >  GPAD_DEAD,
    up:    ax[1] < -GPAD_DEAD,
    down:  ax[1] >  GPAD_DEAD,
    fire:  btn(0) || btn(7),   // A or R2
    bomb:  btn(5) || btn(1),   // R1 or B
    cycleWeapon: btn(3) || btn(4), // Y or L1
    boost: btn(6),              // L2 / left trigger — afterburner
    start: btn(9)              // Start
  };
}


function keyPressed() {
  keys[key.toLowerCase()] = true;
  usingKeyboard = true;
  if (gameState === 'play' && typeof zzfxX !== 'undefined' && zzfxX.resume) {
    try { zzfxX.resume(); } catch (e) {}
  }
  // Fullscreen toggle (F or F11)
  if (key === 'f' || key === 'F' || keyCode === 122) {
    const main = document.querySelector('main');
    if (main && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (main && main.requestFullscreen) {
      main.requestFullscreen().then(() => setTimeout(resizeGameCanvas, 50)).catch(() => {});
    } else if (main && main.webkitRequestFullscreen) {
      main.webkitRequestFullscreen();
      setTimeout(resizeGameCanvas, 50);
    }
    return false;
  }
  // Pause toggle (P or Escape)
  if (gameState === 'play' && (key.toLowerCase() === 'p' || key === 'Escape')) {
    gameState = 'paused';
    window._pauseSelection = 0;
    return false;
  }
  if (gameState === 'paused') {
    if (key.toLowerCase() === 'p' || key === 'Escape') {
      gameState = 'play';
      return false;
    }
    if (keyCode === UP_ARROW || key.toLowerCase() === 'w') {
      window._pauseSelection = max(0, (window._pauseSelection || 0) - 1);
      return false;
    }
    if (keyCode === DOWN_ARROW || key.toLowerCase() === 's') {
      window._pauseSelection = min(2, (window._pauseSelection || 0) + 1);
      return false;
    }
    if (key === ' ' || key === 'Enter' || key === 'Return') {
      const sel = window._pauseSelection || 0;
      if (sel === 0) { gameState = 'play'; }
      else if (sel === 1) { saveGame(); }
      else if (sel === 2) {
        gameState = 'menu';
        menuScreen = 'main';
        menuSelection = 0;
      }
      return false;
    }
    return false;
  }
  if (gameState === 'menu' && (key.toLowerCase() === 'h' || key === 'Escape')) {
    showHowToPlay = !showHowToPlay;
    return false;
  }
  if (gameState === 'menu' && !showHowToPlay) {
    const maxSel = (menuScreen === 'bossSelect') ? 4 : 4;
    if (keyCode === UP_ARROW || key.toLowerCase() === 'w') {
      menuSelection = max(0, menuSelection - 1);
      return false;
    }
    if (keyCode === DOWN_ARROW || key.toLowerCase() === 's') {
      menuSelection = min(maxSel, menuSelection + 1);
      return false;
    }
  }
  if (key === ' ' || key === 'Enter' || key === 'Return') {
    initMusic();
    showHowToPlay = false;
    if (gameState === 'continue' && continues > 0) {
      continues--;
      lives = 1;
      player.health = player.maxHealth;
      invincibleUntil = frameCount + 120;
      enemyBullets = [];
      bullets = [];
      gameState = 'play';
      return false;
    }
    if (gameState === 'menu') {
      if (menuScreen === 'bossSelect') {
        if (menuSelection === 4) {
          menuScreen = 'main';
          menuSelection = 2;
        } else {
          startGameFromMenu(false, menuSelection + 1);
        }
      } else {
        if (menuSelection === 2) {
          menuScreen = 'bossSelect';
          menuSelection = 0;
        } else if (menuSelection === 3) {
          startAsteroidRun();
        } else if (menuSelection === 4) {
          startLevel1_2();
        } else {
          startGameFromMenu(menuSelection === 1, null);
        }
      }
    } else if (gameState === 'gameover') {
      if (asteroidRunMode || level1_2Mode) { gameState = 'menu'; menuScreen = 'main'; menuSelection = 0; asteroidRunMode = false; level1_2Mode = false; return false; }
      gameState = 'play';
      continues = 1;
      score = 0;
      lives = 3;
      wave = 0;
      waveEnemies = [];
      bullets = [];
      enemyBullets = [];
      enemies = [];
      powerups = [];
      particles = [];
      asteroids = [];
      boss = null;
      miniBoss = null;
      waveTitleUntil = 0;
      nextWave();
      player = new Player();
      if (cheatMode) {
        player.weapons = [...WEAPON_IDS];
        PICKUP_WEAPON_IDS.forEach(w => { player.ammo[w] = 9999; });
        player.bombs = 99;
      }
      invincibleUntil = frameCount + 60;
      shieldUntil = 0;
      waveCompleteUntil = 0;
      comboCount = 0;
      comboUntil = 0;
      bombCooldown = 0;
      musicStartedThisSession = false;
      musicBossMode = false;
      if (musicNode) { try { musicNode.stop(); } catch (e) {} musicNode = null; }
    }
  }
  return false;
}

function keyReleased() {
  keys[key.toLowerCase()] = false;
  return false;
}

// ——— Touch (mobile): left half = move ship to finger, right half = fire ———
// On menu/gameover/continue, tap starts or continues. Pass (x,y) for button hit-test.
function triggerMenuTapAction(tapX, tapY) {
  initMusic();
  if (gameState === 'menu' && showHowToPlay) {
    showHowToPlay = false;
    return;
  }
  showHowToPlay = false;
  if (gameState === 'continue' && continues > 0) {
    continues--;
    lives = 1;
    player.health = player.maxHealth;
    invincibleUntil = frameCount + 120;
    enemyBullets = [];
    bullets = [];
    gameState = 'play';
    return;
  }
  if (gameState === 'menu') {
    const bounds = window._menuButtonBounds;
    if (bounds && tapX != null && tapY != null) {
      for (let i = 0; i < bounds.length; i++) {
        const b = bounds[i];
        if (tapX >= b.left && tapX <= b.right && tapY >= b.top && tapY <= b.bottom) {
          if (menuScreen === 'bossSelect') {
            if (b.id === 'back') {
              menuScreen = 'main';
              menuSelection = 2;
            } else {
              const bossId = parseInt(b.id.replace('boss', ''), 10);
              startGameFromMenu(false, bossId);
            }
          } else {
            if (b.id === 'start') startGameFromMenu(false, null);
            else if (b.id === 'cheat') startGameFromMenu(true, null);
            else if (b.id === 'boss') { menuScreen = 'bossSelect'; menuSelection = 0; }
            else if (b.id === 'asteroidRun') startAsteroidRun();
            else if (b.id === 'level12') startLevel1_2();
          }
          return;
        }
      }
    }
    if (menuScreen === 'bossSelect') {
      if (menuSelection === 4) { menuScreen = 'main'; menuSelection = 2; }
      else startGameFromMenu(false, menuSelection + 1);
    } else {
      if (menuSelection === 2) { menuScreen = 'bossSelect'; menuSelection = 0; }
      else if (menuSelection === 3) { startAsteroidRun(); }
      else if (menuSelection === 4) { startLevel1_2(); }
      else startGameFromMenu(menuSelection === 1, null);
    }
    return;
  }
  if (gameState === 'gameover') {
    gameState = 'play';
    continues = 1;
    score = 0;
    lives = 3;
    wave = 0;
    waveEnemies = [];
    bullets = [];
    enemyBullets = [];
    enemies = [];
    powerups = [];
    particles = [];
    asteroids = [];
    boss = null;
    miniBoss = null;
    waveTitleUntil = 0;
    nextWave();
    player = new Player();
    if (cheatMode) {
      player.weapons = [...WEAPON_IDS];
      PICKUP_WEAPON_IDS.forEach(w => { player.ammo[w] = 9999; });
      player.bombs = 99;
    }
    invincibleUntil = frameCount + 60;
    shieldUntil = 0;
    waveCompleteUntil = 0;
    comboCount = 0;
    comboUntil = 0;
    bombCooldown = 0;
    musicStartedThisSession = false;
    musicBossMode = false;
    if (musicNode) { try { musicNode.stop(); } catch (e) {} musicNode = null; }
  }
}

function touchStarted() {
  usingKeyboard = false;
  if (gameState === 'paused' && window._pauseButtonBounds) {
    const tx = touches.length > 0 ? touches[0].x : touchX;
    const ty = touches.length > 0 ? touches[0].y : touchY;
    for (let i = 0; i < window._pauseButtonBounds.length; i++) {
      const b = window._pauseButtonBounds[i];
      if (tx >= b.left && tx <= b.right && ty >= b.top && ty <= b.bottom) {
        if (i === 0) { gameState = 'play'; }
        else if (i === 1) { saveGame(); }
        else if (i === 2) { gameState = 'menu'; menuScreen = 'main'; menuSelection = 0; }
        return false;
      }
    }
  }
  if (gameState === 'menu' || gameState === 'gameover' || gameState === 'continue') {
    const tx = touches.length > 0 ? touches[0].x : touchX;
    const ty = touches.length > 0 ? touches[0].y : touchY;
    triggerMenuTapAction(tx, ty);
    return false;
  }
  if (isMobileOrCapacitor() && (gameState === 'play' || gameState === 'paused')) {
    for (let i = 0; i < touches.length; i++) {
      const t = touches[i];
      const tx = t.x != null ? t.x : touchX;
      const ty = t.y != null ? t.y : touchY;
      if (window._quitButtonBounds) {
        const b = window._quitButtonBounds;
        if (tx >= b.left && tx <= b.right && ty >= b.top && ty <= b.bottom) {
          gameState = 'menu';
          menuScreen = 'main';
          menuSelection = 0;
          bossBattleMode = false;
          waveTestMode = false;
          asteroidRunMode = false;
          bossTestMode = false;
          bossTest2Mode = false;
          bossTest3Mode = false;
          bossTest4Mode = false;
          return false;
        }
      }
      if (isInBombIcon(tx, ty)) {
        if (player && player.bombs > 0 && bombCooldown <= 0) useBomb();
      } else if (isInWeaponIcon(tx, ty)) {
        cycleWeaponFromTouch();
      } else if (isInMovePad(tx, ty)) {
        moveTouchId = t.identifier != null ? t.identifier : t.id;
        touchMoveX = tx;
        touchMoveY = ty;
      } else if (isInFireButton(tx, ty)) {
        fireTouchId = t.identifier != null ? t.identifier : t.id;
        touchFire = true;
      }
    }
  } else {
    if (touchX < width / 2) {
      touchMoveX = touchX;
      touchMoveY = touchY;
    } else {
      touchFire = true;
    }
  }
  return false;
}
function touchMoved() {
  if (isMobileOrCapacitor() && (gameState === 'play' || gameState === 'paused')) {
    let fireTouchStillDown = false;
    for (let i = 0; i < touches.length; i++) {
      const t = touches[i];
      const tx = t.x != null ? t.x : touchX;
      const ty = t.y != null ? t.y : touchY;
      const tid = t.identifier != null ? t.identifier : t.id;
      if (tid === moveTouchId) {
        touchMoveX = tx;
        touchMoveY = ty;
      } else if (tid === fireTouchId) {
        fireTouchStillDown = true;
      }
    }
    touchFire = fireTouchStillDown || (fireTouchId != null && touchFire);
  } else {
    if (touchX < width / 2) {
      touchMoveX = touchX;
      touchMoveY = touchY;
    } else {
      touchFire = true;
    }
  }
  return false;
}
function touchEnded(e) {
  if (e && e.changedTouches && isMobileOrCapacitor() && (gameState === 'play' || gameState === 'paused')) {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      const id = t.identifier != null ? t.identifier : t.id;
      if (id === moveTouchId) {
        moveTouchId = null;
        touchMoveX = null;
        touchMoveY = null;
      }
      if (id === fireTouchId) {
        fireTouchId = null;
        touchFire = false;
      }
    }
  } else {
    touchMoveX = null;
    touchMoveY = null;
    touchFire = false;
  }
  return false;
}
