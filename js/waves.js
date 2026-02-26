// ========== Waves ==========
// Templates: each chunk has { at: frameOffset, formations: [{ shape, type, count, baseDelay, spacing, speedMult? }] }.
// Add new waves by appending to WAVE_TEMPLATES; use buildFormation() shapes: row, v, block, line_left, line_right.
const WAVE_TEMPLATES = [
  // Teach + lane pressure (scout row, then fighters from side) — doubled
  { chunks: [
    { at: 0,   formations: [{ shape: 'row', type: 'scout', count: 12, baseDelay: 5, spacing: 4 }] },
    { at: 40,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 75,  formations: [{ shape: 'line_left', type: 'fighter', count: 8, baseDelay: 0, spacing: 5 }] },
    { at: 150, formations: [{ shape: 'line_right', type: 'scout', count: 6, baseDelay: 0, spacing: 4 }] }
  ]},
  // V + blocker — doubled
  { chunks: [
    { at: 0,   formations: [{ shape: 'v', type: 'scout', count: 10, baseDelay: 5, spacing: 3 }] },
    { at: 35,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 60,  formations: [{ shape: 'v', type: 'fighter', count: 8, baseDelay: 0, spacing: 4 }] },
    { at: 130, formations: [{ shape: 'block', type: 'tank', count: 4, baseDelay: 0, spacing: 10 }] }
  ]},
  // Diver + disruptor — doubled
  { chunks: [
    { at: 0,   formations: [{ shape: 'row', type: 'zigzag', count: 8, baseDelay: 5, spacing: 6 }] },
    { at: 50,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 90,  formations: [{ shape: 'row', type: 'sniper', count: 6, baseDelay: 0, spacing: 12 }] },
    { at: 165, formations: [{ shape: 'v', type: 'zigzag', count: 6, baseDelay: 0, spacing: 5 }] }
  ]},
  // Fast wave — faster than player ship (speedMult 3 ≈ 5.4–6 px/frame)
  { chunks: [
    { at: 0,   formations: [{ shape: 'row', type: 'scout', count: 10, baseDelay: 3, spacing: 3, speedMult: 3.2 }] },
    { at: 30,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 50,  formations: [{ shape: 'v', type: 'interceptor', count: 8, baseDelay: 0, spacing: 4, speedMult: 3 }] },
    { at: 110, formations: [{ shape: 'line_left', type: 'fighter', count: 6, baseDelay: 0, spacing: 4, speedMult: 3.2 }] },
    { at: 160, formations: [{ shape: 'line_right', type: 'scout', count: 6, baseDelay: 0, spacing: 3, speedMult: 3.2 }] }
  ]},
  // Dense remix — doubled
  { chunks: [
    { at: 0,   formations: [{ shape: 'row', type: 'scout', count: 12, baseDelay: 5, spacing: 3 }, { shape: 'row', type: 'drone', count: 8, baseDelay: 20, spacing: 4 }] },
    { at: 45,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 70,  formations: [{ shape: 'line_left', type: 'zigzag', count: 6, baseDelay: 0, spacing: 8 }] },
    { at: 140, formations: [{ shape: 'block', type: 'tank', count: 2, baseDelay: 0, spacing: 6 }] }
  ]},
  // Cross-fire — doubled
  { chunks: [
    { at: 0,   formations: [{ shape: 'line_left', type: 'scout', count: 8, baseDelay: 5, spacing: 3 }, { shape: 'line_right', type: 'fighter', count: 8, baseDelay: 6, spacing: 3 }] },
    { at: 45,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 80,  formations: [{ shape: 'v', type: 'interceptor', count: 8, baseDelay: 0, spacing: 5 }] },
    { at: 155, formations: [{ shape: 'row', type: 'sniper', count: 4, baseDelay: 0, spacing: 16 }] }
  ]},
  // Hot diver rush — 20 ships, extremely fast (speedMult 6.5)
  { chunks: [
    { at: 0,   formations: [{ shape: 'row', type: 'zigzag', count: 20, baseDelay: 0, spacing: 2, speedMult: 6.5 }] },
    { at: 60,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] }
  ]},
  // Area denial + pusher — doubled
  { chunks: [
    { at: 0,   formations: [{ shape: 'row', type: 'scout', count: 10, baseDelay: 5, spacing: 4 }] },
    { at: 35,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 65,  formations: [{ shape: 'row', type: 'bomber', count: 4, baseDelay: 0, spacing: 20 }] },
    { at: 135, formations: [{ shape: 'v', type: 'fighter', count: 8, baseDelay: 0, spacing: 4 }] }
  ]},
  // Peak chaos — doubled
  { chunks: [
    { at: 0,   formations: [{ shape: 'row', type: 'scout', count: 10, baseDelay: 5, spacing: 3 }] },
    { at: 30,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 55,  formations: [{ shape: 'row', type: 'drone', count: 8, baseDelay: 0, spacing: 4 }] },
    { at: 115, formations: [{ shape: 'v', type: 'zigzag', count: 6, baseDelay: 0, spacing: 6 }] },
    { at: 175, formations: [{ shape: 'row', type: 'fighter', count: 6, baseDelay: 0, spacing: 5 }] }
  ]},
  // Second fast wave — different mix, still faster than player
  { chunks: [
    { at: 0,   formations: [{ shape: 'v', type: 'scout', count: 12, baseDelay: 2, spacing: 2, speedMult: 3.5 }] },
    { at: 40,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 55,  formations: [{ shape: 'row', type: 'zigzag', count: 8, baseDelay: 0, spacing: 4, speedMult: 3.5 }] },
    { at: 115, formations: [{ shape: 'line_left', type: 'fighter', count: 5, baseDelay: 0, spacing: 3, speedMult: 3.2 }, { shape: 'line_right', type: 'fighter', count: 5, baseDelay: 2, spacing: 3, speedMult: 3.2 }] }
  ]},
  // Pre-boss spike — doubled
  { chunks: [
    { at: 0,   formations: [{ shape: 'row', type: 'fighter', count: 12, baseDelay: 5, spacing: 4 }] },
    { at: 40,  formations: [{ shape: 'row', type: 'elite_purple', count: 1, baseDelay: 0, spacing: 0 }] },
    { at: 60,  formations: [{ shape: 'block', type: 'cruiser', count: 2, baseDelay: 0, spacing: 12 }] },
    { at: 120, formations: [{ shape: 'line_left', type: 'zigzag', count: 6, baseDelay: 0, spacing: 6 }, { shape: 'line_right', type: 'zigzag', count: 6, baseDelay: 4, spacing: 6 }] }
  ]}
];

// Wave-test launcher: swarm shooter (Alien Shooter style), 2.5× base speed.
const WAVE_TEST_SPEED_MULT = 2.5;
const WAVE_TEST_PAD = 60;
const WAVE_TEST_SEPARATION_RADIUS = 42;
const WAVE_TEST_SEPARATION_STRENGTH = 1.8;
const WAVE_TEST_SEEK_STRENGTH = 0.22;
const WAVE_TEST_STANDOFF_DIST = 180;
const WAVE_TEST_RUSHER = ['zigzag', 'interceptor', 'scout'];
const WAVE_TEST_FLANKER = ['scout', 'fighter'];
const WAVE_TEST_RANGED = ['sniper', 'bomber'];
const WAVE_TEST_TANK = ['tank', 'cruiser'];
const WAVE_TEST_TEMPLATES = (() => {
  const build = (chunks) => ({ chunks });
  const r = (n, d) => ({ shape: 'row', type: 'scout', count: n, baseDelay: 5, spacing: d || 4 });
  const v = (type, n, d) => ({ shape: 'v', type, count: n, baseDelay: 5, spacing: d || 4 });
  const bl = (type, n, d) => ({ shape: 'block', type, count: n, baseDelay: 0, spacing: d || 8 });
  const ll = (type, n, d) => ({ shape: 'line_left', type, count: n, baseDelay: 0, spacing: d || 5 });
  const lr = (type, n, d) => ({ shape: 'line_right', type, count: n, baseDelay: 0, spacing: d || 5 });
  const at = (t, ...f) => ({ at: t, formations: f });
  return [
    build([at(0, r(8)), at(60, ll('fighter', 6)), at(120, lr('scout', 5))]),
    build([at(0, v('scout', 8)), at(55, v('fighter', 6)), at(110, bl('tank', 3))]),
    build([at(0, { shape: 'row', type: 'zigzag', count: 6, baseDelay: 5, spacing: 6 }), at(70, { shape: 'row', type: 'sniper', count: 4, baseDelay: 0, spacing: 14 })]),
    build([at(0, r(10)), at(50, ll('scout', 6)), at(100, lr('fighter', 6))]),
    build([at(0, v('interceptor', 8)), at(60, r(10, 3))]),
    build([at(0, r(8), { shape: 'row', type: 'drone', count: 6, baseDelay: 15, spacing: 4 }), at(80, ll('zigzag', 5))]),
    build([at(0, ll('scout', 6)), at(0, lr('fighter', 6)), at(75, v('interceptor', 6))]),
    build([at(0, r(10)), at(60, { shape: 'row', type: 'bomber', count: 3, baseDelay: 0, spacing: 22 }), at(120, v('fighter', 6))]),
    build([at(0, r(10, 3)), at(50, v('zigzag', 6)), at(110, bl('tank', 2))]),
    build([at(0, v('scout', 10)), at(55, ll('fighter', 5)), at(55, lr('scout', 5))]),
    build([at(0, r(12)), at(65, ll('zigzag', 6)), at(130, lr('sniper', 4, 16))]),
    build([at(0, bl('fighter', 4)), at(50, r(8, 3)), at(110, v('drone', 8))]),
    build([at(0, ll('scout', 8)), at(70, lr('zigzag', 6)), at(140, r('bomber', 3, 24))]),
    build([at(0, v('scout', 10)), at(50, r(8)), at(100, bl('cruiser', 2, 14))]),
    build([at(0, r(10)), at(55, v('interceptor', 8)), at(115, ll('fighter', 5), lr('fighter', 5))]),
    build([at(0, r(12, 3)), at(60, v('tank', 3)), at(120, r('sniper', 5, 14))]),
    build([at(0, ll('scout', 7)), at(0, lr('drone', 7)), at(80, v('fighter', 8))]),
    build([at(0, r(8)), at(50, bl('zigzag', 6)), at(110, ll('bomber', 3), lr('bomber', 3))]),
    build([at(0, v('fighter', 8)), at(60, r(10)), at(120, v('sniper', 4, 14))]),
    build([at(0, r(12)), at(65, ll('interceptor', 6)), at(130, lr('scout', 6))]),
    build([at(0, r(10)), at(50, r(8, 3)), at(100, v('cruiser', 2, 20)), at(160, ll('zigzag', 5))]),
    build([at(0, v('scout', 10)), at(55, bl('fighter', 4)), at(115, lr('zigzag', 6))]),
    build([at(0, ll('fighter', 8)), at(70, lr('scout', 8)), at(140, r('drone', 8))]),
    build([at(0, r(10)), at(60, v('bomber', 4)), at(120, ll('sniper', 4), lr('sniper', 4))]),
    build([at(0, bl('scout', 6)), at(50, r(10)), at(110, v('interceptor', 8))]),
    build([at(0, r(12)), at(60, ll('fighter', 7)), at(120, v('tank', 3)), at(180, lr('zigzag', 5))]),
    build([at(0, v('zigzag', 10)), at(55, r(8)), at(115, bl('bomber', 3))]),
    build([at(0, ll('scout', 8)), at(0, lr('fighter', 8)), at(80, v('drone', 8)), at(150, r('sniper', 4))]),
    build([at(0, r(10)), at(50, v('fighter', 8)), at(110, ll('cruiser', 2), lr('cruiser', 2))]),
    build([at(0, r(12, 3)), at(60, v('interceptor', 8)), at(120, bl('tank', 4))]),
    build([at(0, v('scout', 12)), at(55, r(10)), at(115, ll('zigzag', 6), lr('zigzag', 6))]),
    build([at(0, r(10)), at(50, bl('fighter', 4)), at(100, v('bomber', 4)), at(160, r('sniper', 5))]),
    build([at(0, ll('interceptor', 7)), at(65, lr('scout', 7)), at(130, v('tank', 3))]),
    build([at(0, r(12)), at(60, v('drone', 10)), at(120, ll('fighter', 6)), at(120, lr('fighter', 6))]),
    build([at(0, v('fighter', 8)), at(55, r(10, 3)), at(115, bl('zigzag', 6)), at(175, r('bomber', 3))]),
    build([at(0, r(10)), at(50, ll('sniper', 5)), at(100, lr('sniper', 5)), at(150, v('cruiser', 2))]),
    build([at(0, bl('scout', 8)), at(60, r(12)), at(120, v('interceptor', 8)), at(180, ll('bomber', 3))]),
    build([at(0, r(10)), at(55, v('zigzag', 8)), at(115, ll('fighter', 7)), at(115, lr('fighter', 7))]),
    build([at(0, ll('scout', 8)), at(0, lr('fighter', 8)), at(70, v('tank', 4)), at(140, r('drone', 8))]),
    build([at(0, r(12)), at(60, v('bomber', 5)), at(120, bl('fighter', 4)), at(180, lr('zigzag', 6))]),
    build([at(0, v('scout', 12)), at(50, r(10)), at(100, ll('interceptor', 6)), at(100, lr('interceptor', 6))]),
    build([at(0, r(10)), at(55, bl('tank', 4)), at(115, v('sniper', 6)), at(175, ll('cruiser', 2), lr('cruiser', 2))]),
    build([at(0, r(12, 3)), at(60, v('fighter', 10)), at(120, r(8)), at(180, v('zigzag', 6))]),
    build([at(0, ll('zigzag', 8)), at(65, lr('scout', 8)), at(130, r('bomber', 4)), at(190, v('drone', 8))]),
    build([at(0, r(10)), at(50, v('interceptor', 10)), at(110, bl('scout', 6)), at(170, r('sniper', 5))]),
    build([at(0, v('fighter', 10)), at(55, r(12)), at(115, ll('tank', 3), lr('tank', 3)), at(175, r(8))]),
    build([at(0, r(12)), at(60, ll('fighter', 8)), at(120, v('bomber', 5)), at(180, lr('zigzag', 7))]),
    build([at(0, bl('interceptor', 6)), at(50, r(10)), at(100, v('cruiser', 3)), at(160, ll('sniper', 5), lr('sniper', 5))]),
    build([at(0, v('scout', 12)), at(55, r(10, 3)), at(115, v('fighter', 8)), at(175, r('drone', 8))]),
    build([at(0, r(10)), at(50, ll('bomber', 4)), at(100, lr('bomber', 4)), at(150, v('zigzag', 8)), at(210, bl('tank', 3))]),
    build([at(0, ll('scout', 8)), at(0, lr('interceptor', 8)), at(70, r(12)), at(130, v('sniper', 6)), at(190, r('fighter', 8))]),
    build([at(0, r(12)), at(60, v('tank', 4)), at(120, bl('zigzag', 8)), at(180, ll('cruiser', 2), lr('cruiser', 2))]),
    build([at(0, v('drone', 12)), at(55, r(10)), at(115, ll('fighter', 8)), at(115, lr('fighter', 8)), at(175, r('bomber', 4))]),
    build([at(0, r(10)), at(50, v('interceptor', 10)), at(110, r(8)), at(170, v('sniper', 6)), at(230, bl('fighter', 4))]),
    build([at(0, bl('scout', 8)), at(55, ll('zigzag', 8)), at(115, lr('zigzag', 8)), at(175, r('cruiser', 3))]),
    build([at(0, r(12)), at(60, v('fighter', 10)), at(120, ll('bomber', 5)), at(120, lr('bomber', 5)), at(180, v('tank', 3))]),
    build([at(0, v('scout', 14)), at(55, r(12, 3)), at(115, bl('interceptor', 6)), at(175, ll('sniper', 6), lr('sniper', 6))]),
    build([at(0, r(10)), at(50, ll('fighter', 8)), at(100, lr('fighter', 8)), at(150, v('drone', 10)), at(210, r('zigzag', 8))]),
    build([at(0, ll('cruiser', 3)), at(60, lr('cruiser', 3)), at(120, r(12)), at(180, v('bomber', 6)), at(240, bl('tank', 4))])
  ];
})();

const MIN_ENEMY_SPACING = 26;
function buildFormation(shape, type, count, baseDelay, spacing) {
  const out = [];
  const pad = 40;
  const centerX = W / 2;
  const xMin = pad;
  const xMax = W - pad;
  const width = xMax - xMin;
  const clampX = (x) => constrain(x, xMin, xMax);
  if (shape === 'row') {
    const maxSpread = width * 0.9;
    const reqSpread = max(0, count - 1) * MIN_ENEMY_SPACING;
    const spread = min(maxSpread, reqSpread);
    const step = count > 1 ? spread / (count - 1) : 0;
    for (let i = 0; i < count; i++) {
      const x = count === 1 ? centerX : centerX - spread / 2 + i * step;
      out.push({ type, x: clampX(x), delay: baseDelay + i * (spacing || 6) });
    }
  } else if (shape === 'v') {
    const vSpacing = max(MIN_ENEMY_SPACING, min(55, width / max(1, count)));
    for (let i = 0; i < count; i++) {
      const t = (i - (count - 1) / 2);
      out.push({ type, x: clampX(centerX + t * vSpacing), delay: baseDelay + abs(t) * 4 });
    }
  } else if (shape === 'block') {
    const cols = ceil(sqrt(count));
    const blockSpacing = max(MIN_ENEMY_SPACING, min(42, width / max(1, cols)));
    for (let i = 0; i < count; i++) {
      const col = i % cols, row = floor(i / cols);
      out.push({ type, x: clampX(centerX + (col - (cols - 1) / 2) * blockSpacing), delay: baseDelay + row * 5 });
    }
  } else if (shape === 'line_left') {
    const lineSpacing = max(MIN_ENEMY_SPACING, min(45, (width - 60) / max(1, count - 1)));
    for (let i = 0; i < count; i++) {
      out.push({ type, x: clampX(pad + 30 + i * lineSpacing), delay: baseDelay + i * 5 });
    }
  } else if (shape === 'line_right') {
    const lineSpacing = max(MIN_ENEMY_SPACING, min(45, (width - 60) / max(1, count - 1)));
    for (let i = 0; i < count; i++) {
      out.push({ type, x: clampX(W - pad - 30 - i * lineSpacing), delay: baseDelay + i * 5 });
    }
  } else {
    const step = (width - MIN_ENEMY_SPACING) / max(1, count);
    for (let i = 0; i < count; i++) {
      const baseX = xMin + MIN_ENEMY_SPACING / 2 + i * step;
      out.push({ type, x: clampX(baseX + random(-step * 0.15, step * 0.15)), delay: baseDelay + i * (spacing || 8) });
    }
  }
  return out;
}

function nextWave() {
  wave++;
  waveSpawned = 0;
  waveTimer = 0;
  const safeW = max(80, W);
  if (waveTestMode) {
    boss = null;
    miniBoss = null;
    waveEnemies = [];
    const w = wave;
    waveTestSpawnBudget = 12 + w * 4 + floor(w * w * 0.08);
    waveTestSpawnTimer = max(5, 38 - floor(w * 0.6));
    waveTestBurstUntil = 0;
    waveTestIntensity = min(1, w / 45);
    waveTitleUntil = frameCount + WAVE_TITLE_FRAMES;
    return;
  }
  if (wave % BOSS_WAVE_INTERVAL === 0) {
    const levelIndex = (wave / BOSS_WAVE_INTERVAL - 1) % 3;
    if (levelIndex === 0) boss = new Boss();
    else if (levelIndex === 1) boss = new Boss2();
    else boss = new Boss3();
    miniBoss = null;
    waveEnemies = [];
    enemies = [];
    enemyBullets = [];
    bossSpawned = true;
    waveTitleUntil = frameCount + WAVE_TITLE_FRAMES;
    return;
  }
  if (MINI_BOSS_WAVES.includes(wave)) {
    miniBoss = new MiniBoss();
    boss = null;
    waveEnemies = [];
    enemies = [];
    enemyBullets = [];
    waveTitleUntil = frameCount + WAVE_TITLE_FRAMES;
    return;
  }
  miniBoss = null;
  bossSpawned = false;
  waveTitleUntil = frameCount + WAVE_TITLE_FRAMES;
  waveEnemies = [];
  // Use predefined wave template (cycle by wave index for variety)
  const template = WAVE_TEMPLATES[wave % WAVE_TEMPLATES.length];
  if (!template || !Array.isArray(template.chunks)) {
    for (let i = 0; i < ASTEROIDS_PER_WAVE; i++) asteroids.push(new Asteroid(random(40, safeW - 40), -30 - random(80)));
    return;
  }
  const countMult = isMobileOrCapacitor() ? max(0.5, W / 800) : 1;
  for (const chunk of template.chunks) {
    for (const f of chunk.formations) {
      const n = countMult < 1 ? max(1, floor(f.count * countMult)) : f.count;
      const group = buildFormation(f.shape, f.type, n, f.baseDelay, f.spacing);
      group.forEach(e => {
        e.delay += chunk.at;
        if (f.speedMult != null) e.speedMult = f.speedMult;
        waveEnemies.push(e);
      });
    }
  }
  for (let i = 0; i < ASTEROIDS_PER_WAVE; i++) {
    asteroids.push(new Asteroid(random(40, safeW - 40), -30 - random(80)));
  }
  const cannonCount = wave >= 2 ? (random(1) < 0.4 ? 1 : 0) + (wave >= 5 && random(1) < 0.3 ? 1 : 0) : 0;
  for (let i = 0; i < cannonCount; i++) {
    asteroids.push(new Asteroid(random(120, safeW - 120), -40 - random(100), true));
  }
}

function updateWaveTestDirector() {
  if (!waveTestMode || waveTestSpawnBudget <= 0) return;
  waveTestSpawnTimer--;
  const doBurst = waveTestBurstUntil > 0 || (waveTestSpawnTimer <= 0 && random(1) < 0.2 + waveTestIntensity * 0.25);
  let toSpawn = doBurst ? (waveTestBurstUntil > 0 ? waveTestBurstUntil : 2 + floor(random(2) + waveTestIntensity * 2)) : (waveTestSpawnTimer <= 0 ? 1 : 0);
  toSpawn = min(toSpawn, waveTestSpawnBudget);
  if (toSpawn <= 0) return;
  const pad = WAVE_TEST_PAD;
  const intensity = waveTestIntensity;
  const roleWeights = [
    { role: 'rusher', w: 1.4 - intensity * 0.6 },
    { role: 'flanker', w: 0.5 + intensity * 0.4 },
    { role: 'ranged', w: 0.25 + intensity * 0.7 },
    { role: 'tank', w: 0.15 + intensity * 0.5 }
  ];
  const totalW = roleWeights.reduce((s, r) => s + r.w, 0);
  const zones = [
    () => ({ x: W / 2 + random(-100, 100), y: -25 - random(35) }),
    () => ({ x: pad + random(80), y: -20 - random(50) }),
    () => ({ x: W - pad - random(80), y: -20 - random(50) }),
    () => ({ x: -15 - random(25), y: random(80, H * 0.5) }),
    () => ({ x: W + 15 + random(25), y: random(80, H * 0.5) })
  ];
  const zoneWeights = [1.2, 0.8 + intensity * 0.4, 0.8 + intensity * 0.4, 0.4 + intensity * 0.5, 0.4 + intensity * 0.5];
  const zoneTotal = zoneWeights.reduce((a, b) => a + b, 0);
  for (let s = 0; s < toSpawn && waveTestSpawnBudget > 0; s++) {
    let r = random(totalW);
    let role = 'rusher';
    for (const rw of roleWeights) {
      r -= rw.w;
      if (r <= 0) { role = rw.role; break; }
    }
    const roleTypes = { rusher: WAVE_TEST_RUSHER, flanker: WAVE_TEST_FLANKER, ranged: WAVE_TEST_RANGED, tank: WAVE_TEST_TANK };
    const types = roleTypes[role] || WAVE_TEST_RUSHER;
    let type = types[floor(random(types.length))];
    if (random(1) < 0.09) type = 'elite_purple';
    r = random(zoneTotal);
    let zi = 0;
    for (let i = 0; i < zoneWeights.length; i++) {
      r -= zoneWeights[i];
      if (r <= 0) { zi = i; break; }
    }
    const pos = zones[zi]();
    const speedOverride = ENEMY_TYPES[type].speed * WAVE_TEST_SPEED_MULT;
    const e = new Enemy(type, pos.x, pos.y, speedOverride, false, role);
    enemies.push(e);
    waveTestSpawnBudget--;
  }
  if (waveTestSpawnTimer <= 0) {
    waveTestSpawnTimer = max(5, 28 - floor(wave * 0.55) + floor(random(-4, 8)));
  }
  waveTestBurstUntil = 0;
}
