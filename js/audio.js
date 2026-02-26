// ========== Audio (ZzFX) ==========
function playSfx(params) {
  if (typeof zzfx === 'undefined' || typeof zzfxX === 'undefined') return;
  try {
    zzfxX.resume();
    zzfx(...params);
  } catch (e) {}
}

function sfxBomb() {
  // Big nuke explosion: deep bass, long sustain, rumbling decay
  playSfx([0.9, 0.05, 35, 0.02, 0.15, 0.6, 3, 0.7, -30, 0.2, 0, 0, 0, 0, 0.4, 0.5, 1, 0, 0, 0, 0.12]);
}

function sfxShoot(weapon) {
  const heavy = weapon === 'heavy' || weapon === 'heavy_missile';
  if (heavy) {
    playSfx([0.32, 0.05, 180, 0.02, 0.06, 0.15, 1, 0.3, -20, 0.1, 0, 0, 0, 0, 0.2, 0.2, 1, 0.5, 0, 0, 0]);
  } else if (weapon === 'laser') {
    playSfx([0.26, 0.02, 1200, 0.005, 0.03, 0.04, 2, 0.2, -100, 0.05, 0, 0, 0, 0, 0, 0, 1, 0.8, 0, 0, 0]);
  } else if (weapon === 'missile') {
    playSfx([0.28, 0.08, 220, 0.01, 0.05, 0.12, 1, 0.25, 15, 0.05, 0, 0, 0, 0, 0, 0.1, 1, 0.6, 0, 0, 0]);
  } else {
    playSfx([0.26, 0.03, 520 + random(160), 0.008, 0.02, 0.06, 1, 0.15, 0, 0, 0, 0, 0, 0, 0, 0.1, 1, 0.7, 0, 0, 0]);
  }
}

function sfxWeaponSwitch() {
  playSfx([0.24, 0, 880, 0.01, 0.02, 0.06, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0.8, 0, 0, 0]);
}

function sfxBarrierUp() {
  playSfx([0.3, 0.05, 200, 0.02, 0.15, 0.4, 0, 0.2, 0, 0, 0, 0, 0, 0, 0, 0, 0.6, 0.4, 0, 0, 0.05]);
}

function sfxBarrierDown() {
  playSfx([0.25, 0.02, 400, 0.01, 0.08, 0.2, 0, 0.15, 0, 0, 0, 0, 0, 0, 0, 0, 0.8, 0.5, 0, 0, 0.03]);
}

// ZzFXM music: Cuddly = level 1, Depp = boss, I Am Back = level 2, Sanxion = level 3
// Mobile: bundled in js/songs/ (no network). Desktop: fetch from GitHub or use bundled.
const MUSIC_BASE = 'js/songs/';
function initMusic() {
  if (typeof zzfxX === 'undefined') return;
  try { zzfxX.resume(); } catch (e) {}
  if (musicReady) return;
  Promise.all([
    fetch(MUSIC_BASE + 'cuddly.js').then(r => r.text()),
    fetch(MUSIC_BASE + 'depp.js').then(r => r.text()),
    fetch(MUSIC_BASE + 'iamback.js').then(r => r.text()),
    fetch(MUSIC_BASE + 'sanxion.js').then(r => r.text())
  ]).then(([cuddlyText, deppText, iambackText, sanxionText]) => {
    try {
      const parse = (txt) => {
        let s = (new Function('return (' + txt + ')'))();
        if (s && s.length > 4 && typeof s[4] === 'object') s = s.slice(0, 4);
        return s;
      };
      SONG_NORMAL = parse(cuddlyText);
      SONG_BOSS = parse(deppText);
      SONG_LEVEL2 = parse(iambackText);
      SONG_LEVEL3 = parse(sanxionText);
      musicReady = true;
      if (gameState === 'play') {
        try { if (typeof zzfxX !== 'undefined' && zzfxX.resume) zzfxX.resume(); } catch (e) {}
        musicStartedThisSession = true;
        setTimeout(() => playMusicLoop(musicBossMode), 0);
      }
    } catch (e) { console.warn('Music load failed', e); }
  }).catch((e) => { console.warn('Music fetch failed', e); });
}

function playMusicLoop(isBoss) {
  if (typeof zzfxM === 'undefined' || typeof zzfxX === 'undefined') return;
  let song;
  if (isBoss && bossTest4Mode && SONG_LEVEL3) {
    song = SONG_LEVEL3; // Boss 4 tester: use one of the newer level tracks (Sanxion)
  } else if (isBoss) {
    song = SONG_BOSS;
  } else {
    const levelIndex = min(2, floor(wave / BOSS_WAVE_INTERVAL));
    song = [SONG_NORMAL, SONG_LEVEL2, SONG_LEVEL3][levelIndex] || SONG_NORMAL;
  }
  if (!song || song.length < 3) return;
  const bpm = song[3] != null ? song[3] : 120;
  try {
    if (musicNode) try { musicNode.stop(); } catch (e) {}
    const [left, right] = zzfxM(song[0], song[1], song[2], bpm);
    const ctx = zzfxX;
    const sampleRate = typeof zzfxR !== 'undefined' ? zzfxR : ctx.sampleRate;
    const buf = ctx.createBuffer(2, left.length, sampleRate);
    buf.getChannelData(0).set(left);
    buf.getChannelData(1).set(right);
    musicNode = ctx.createBufferSource();
    musicNode.buffer = buf;
    musicNode.loop = true;
    musicNode.connect(ctx.destination);
    musicNode.start(0);
  } catch (e) { console.warn('Music play failed', e); }
}

function setBossMusic(isBoss) {
  if (musicBossMode === isBoss) return;
  musicBossMode = isBoss;
  if (musicReady && gameState === 'play') playMusicLoop(isBoss);
}

function isMobileOrCapacitor() {
  if (typeof window === 'undefined') return false;
  if (window.Capacitor && (window.Capacitor.isNativePlatform ? window.Capacitor.isNativePlatform() : true))
    return true;
  return 'ontouchstart' in window && window.innerWidth <= 1024;
}

// True when we should show mobile touch UI (on mobile/capacitor but NOT using keyboard)
function useTouchUI() {
  return isMobileOrCapacitor() && !usingKeyboard;
}

function getMobileScale() {
  if (!useTouchUI()) return 1;
  return min(W, H) / 600;
}

// Mobile: fill the entire screen (no letterboxing). Works naturally on Samsung
// Note/Galaxy/Tab and all modern phones (19.5:9, 20:9, etc).
function getMobileCanvasSize() {
  const sw = window.innerWidth || 800;
  const sh = window.innerHeight || 600;
  return { w: sw, h: sh };
}

function resizeGameCanvas() {
  const c = document.querySelector('main canvas');
  if (!c) return;
  const el = document.fullscreenElement || document.webkitFullscreenElement;
  if (el) {
    const w = el.clientWidth || 800;
    const h = el.clientHeight || 600;
    resizeCanvas(w, h);
    W = width;
    H = height;
    setTimeout(function recheckFullscreenSize() {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        const el2 = document.fullscreenElement || document.webkitFullscreenElement;
        const w2 = el2.clientWidth || W;
        const h2 = el2.clientHeight || H;
        if (w2 !== W || h2 !== H) {
          resizeCanvas(w2, h2);
          W = width;
          H = height;
        }
      }
    }, 150);
  } else if (isMobileOrCapacitor()) {
    const { w, h } = getMobileCanvasSize();
    resizeCanvas(w, h);
    W = width;
    H = height;
  } else {
    resizeCanvas(800, 600);
    W = width;
    H = height;
  }
}
