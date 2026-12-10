
(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);

  const scoreEl = $('score');
  const speech = $('speech');
  const hint = $('hint');
  const toast = $('toast');

  const items = ['chair', 'axe', 'notebook', 'donut', 'yarn', 'tomato', 'candy'];

  const icons = {
    chair: '🪑',
    axe: '🪓',
    notebook: '📓',
    donut: '🍩',
    yarn: '🧶',
    tomato: '🍅',
    candy: '🍬'
  };

  const recipe = ['chair', 'axe', 'notebook', 'donut', 'yarn'];

  const lines = [
    'Too slow.',
    'Try again. I’m bored.',
    'Your aim needs medical attention.',
    'I’m not the problem here.',
    'You know who to blame.',
    'Go ask Mohsin how to kill me.',
    'By the way, Mohsin sent you here. Blame him.'
  ];

  // Hall of Shame: misses and consecutive throws.
  // Hall of Fame: defeating the stickman with Candy.
  const achievementData = [
    {
      icon: '🎯',
      name: 'Nice Try!',
      description: 'Missed 10 objects.',
      group: 'shame'
    },
    {
      icon: '🥴',
      name: 'Professional Miss',
      description: 'Missed 25 objects.',
      group: 'shame'
    },
    {
      icon: '💀',
      name: 'Bro Can’t Aim',
      description: 'Missed 50 objects.',
      group: 'shame'
    },
    {
      icon: '🔥',
      name: 'No Breaks',
      description: 'Threw 10 objects consecutively.',
      group: 'shame'
    },
    {
      icon: '😤',
      name: 'Anger Issues',
      description: 'Threw 20 objects consecutively.',
      group: 'shame'
    },
    {
      icon: '🍬',
      name: 'The Unbeatable One',
      description: 'Finally defeated him with Candy.',
      group: 'fame'
    }
  ];

  let W = 0;
  let H = 0;
  let dpr = 1;

  let started = false;
  let defeated = false;
  let score = 0;
  let recipeStep = 0;

  let throws = [];

  let last = 0;
  let dialogueTimer = 0;
  let toastTimer = 0;

  let achievements = new Set();
  let missedObjects = 0;
  let consecutiveThrows = 0;

  const dude = {
    x: 0.5,
    y: 0.70,
    breath: 0,
    blink: 0,
    fall: 0
  };

  let lastZone = '';

  function resize() {
    const r = canvas.getBoundingClientRect();

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;

    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  new ResizeObserver(resize).observe(canvas);
  resize();

  function showSpeech(message, duration = 1900) {
    speech.textContent = message;
    speech.classList.add('show');

    clearTimeout(dialogueTimer);
    dialogueTimer = setTimeout(
      () => speech.classList.remove('show'),
      duration
    );
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');

    clearTimeout(toastTimer);
    toastTimer = setTimeout(
      () => toast.classList.remove('show'),
      2600
    );
  }

  function unlockAch(id) {
    if (achievements.has(id)) return;

    achievements.add(id);
    renderAchievements();

    showToast('🏆 ACHIEVEMENT UNLOCKED · ' + achievementData[id].name);
  }

  function renderAchievements() {
    const list = $('achievementList');

    const renderGroup = (title, group) => {
      const entries = achievementData
        .map((a, i) => ({ ...a, id: i }))
        .filter(a => a.group === group);

      return `
        <div style="font:700 11px 'DM Mono';letter-spacing:1.5px;color:#9baddd;margin:8px 0 2px">
          ${title}
        </div>
        ${entries.map(a => `
          <div class="achievement ${achievements.has(a.id) ? '' : 'locked-ach'}">
            <span class="badge">${achievements.has(a.id) ? a.icon : '🔒'}</span>
            <div>
              <b>${a.name}</b>
              <small>${achievements.has(a.id) ? a.description : 'Not unlocked yet'}</small>
            </div>
          </div>
        `).join('')}
      `;
    };

    list.innerHTML =
      renderGroup('HALL OF SHAME', 'shame') +
      renderGroup('HALL OF FAME', 'fame');
  }

  function checkMissAchievements() {
    if (missedObjects >= 10) unlockAch(0);
    if (missedObjects >= 25) unlockAch(1);
    if (missedObjects >= 50) unlockAch(2);
  }

  function checkThrowAchievements() {
    if (consecutiveThrows >= 10) unlockAch(3);
    if (consecutiveThrows >= 20) unlockAch(4);
  }

  function updateInventory() {
    document.querySelectorAll('.item').forEach(btn => {
      const id = btn.dataset.item;

      btn.classList.toggle(
        'used',
        recipe.includes(id) && recipe.indexOf(id) < recipeStep
      );

      if (id === 'candy') {
        const open = recipeStep >= 5;

        btn.disabled = !open;
        btn.classList.toggle('locked', !open);
        btn.classList.toggle('unlocked', open);

        btn.querySelector('.item-icon').textContent = open ? '🍬' : '🔒';
        btn.querySelector('b').textContent = open ? 'Candy' : '???';
        btn.querySelector('small').textContent = open ? 'SECRET' : 'LOCKED';
      }
    });

    document.querySelectorAll('.seq-dots i').forEach((dot, i) => {
      dot.classList.toggle('done', i < recipeStep);
    });
  }

  function throwItem(id) {
    if (!started || defeated) return;
    if (!items.includes(id)) return;
    if (id === 'candy' && recipeStep < 5) return;

    if (id !== 'candy') {
      consecutiveThrows++;
      checkThrowAchievements();

      // Only the next correct recipe item advances the sequence.
      // Wrong items receive no message, hint, toast or warning.
      if (recipeStep < 5 && id === recipe[recipeStep]) {
        recipeStep++;
        updateInventory();

        if (recipeStep === 5) {
          showSpeech('Wait... is that a can... nvm.', 2500);
          showToast('✨ SECRET UNLOCKED · CANDY');
          hint.textContent = 'Something sweet might finally work.';
        }
      }
    }

    const startX = W * 0.5;
    const startY = H * 0.84;

    const heights = { high: 100, mid: 70, low: 24 };
    const zones = Object.keys(heights).filter(z => z !== lastZone);
    const zone = id === 'candy'
      ? 'high'
      : zones[Math.floor(Math.random() * zones.length)];

    lastZone = zone;

    const aimX = W * 0.5;
    const aimY = H * dude.y - heights[zone] * charScale();

    throws.push({
      id,
      x: startX,
      y: startY,
      sx: startX,
      sy: startY,
      tx: aimX,
      ty: aimY,
      zone,
      t: 0,
      duration: id === 'candy' ? 1.0 : 0.95,
      spin: Math.random() * Math.PI * 2,
      dodged: false,
      hit: false
    });
  }

  document.querySelectorAll('.item').forEach(btn => {
    btn.addEventListener('click', () => throwItem(btn.dataset.item));
  });

  $('startBtn').addEventListener('click', () => {
    started = true;
    $('startOverlay').classList.add('hidden');

    showSpeech('I’m not the problem here.', 1800);
    hint.textContent = 'Tap the objects. Watch him dodge.';
  });

  $('againBtn').addEventListener('click', resetGame);

  $('achBtn').addEventListener('click', () => {
    $('achModal').classList.remove('hidden');
    renderAchievements();
  });

  $('closeAch').addEventListener('click', () => {
    $('achModal').classList.add('hidden');
  });

  $('achModal').addEventListener('click', e => {
    if (e.target === $('achModal')) {
      $('achModal').classList.add('hidden');
    }
  });

  function resetGame() {
    started = true;
    defeated = false;
    score = 0;
    recipeStep = 0;

    throws = [];
    achievements.clear();

    missedObjects = 0;
    consecutiveThrows = 0;

    dude.fall = 0;
    resetCharacter();

    scoreEl.textContent = '000';
    $('faintOverlay').classList.add('hidden');

    updateInventory();
    renderAchievements();

    hint.textContent = 'Tap an item below to throw it.';
    showSpeech('Try again. I’m bored.', 1800);
  }

  function update(dt) {
    updateCharacter(dt);

    for (const o of throws) {
      if (o.hit) continue;

      o.t += dt / o.duration;
      const t = Math.min(1, o.t);

      const ease = t < 0.65
        ? 0.5 * (t / 0.65)
        : 0.5 + 0.5 * (1 - Math.pow(1 - (t - 0.65) / 0.35, 3));

      o.x = o.sx + (o.tx - o.sx) * ease;
      o.y = o.sy + (o.ty - o.sy) * ease - Math.sin(t * Math.PI) * H * 0.12;

      if (t > 0.62 && !o.dodged && o.id !== 'candy') {
        o.dodged = true;
        dodge(o);
      }

      if (t >= 1) {
        o.hit = true;

        if (o.id === 'candy') {
          defeated = true;
          dude.fall = 0;

          score += 100;
          scoreEl.textContent = String(score).padStart(3, '0');

          unlockAch(5);

          hint.textContent = 'The impossible just happened.';

          setTimeout(() => {
            if (defeated) $('faintOverlay').classList.remove('hidden');
          }, 1050);
        } else {
          missedObjects++;
          checkMissAchievements();
        }
      }
    }

    throws = throws.filter(o => !o.hit);
  }

  // ---------- STICKMAN ----------
  // Existing spring-driven skeleton and dodge animations preserved.

  const INK = '#08090d';
  const INK_FAR = '#08090d';
  const RIM = '#08090d';

  const IDLE = {
    hx: 0, hy: 0, jump: 0, lean: 0, curve: 0, tilt: 0, twist: 0, pitch: 0,
    lfx: -17, lfy: 0, rfx: 17, rfy: 0,
    lhx: -15, lhy: 36, rhx: 15, rhy: 36
  };

  const SPRING = {
    hx: [23, 0.78], hy: [24, 0.75], jump: [21, 0.72],
    lean: [22, 0.7], curve: [19, 0.62], tilt: [15, 0.5],
    twist: [22, 0.7], pitch: [21, 0.72],
    lfx: [25, 0.8], lfy: [24, 0.75], rfx: [22, 0.8], rfy: [21, 0.75],
    lhx: [17, 0.55], lhy: [17, 0.55], rhx: [14, 0.52], rhy: [14, 0.52]
  };

  const rig = { pos: {}, vel: {}, scarf: [] };
  const anim = {
    frames: null, time: 0, recent: [], lastDir: 1,
    idle: {}, idleTimer: 0, effort: 0
  };

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const charScale = () => Math.min(W / 440, H / 520) * 1.25;

  function resetCharacter() {
    for (const k in IDLE) {
      rig.pos[k] = IDLE[k];
      rig.vel[k] = 0;
    }

    rig.scarf = Array.from({ length: 7 }, (_, i) => ({
      x: i * 3, y: -88 + i * 3, px: i * 3, py: -88 + i * 3
    }));

    Object.assign(anim, {
      frames: null, time: 0, recent: [], idle: {}, idleTimer: 1.5, effort: 0
    });
  }

  const MOVES = {
    sideLean: { zones: ['high', 'mid'], make: (d, a) => ({
      wind: { hx: 7 * d, lean: 0.12 * d, hy: 4 },
      peak: { hx: -14 * d * a, lean: 0.62 * d * a, curve: 0.25 * d, tilt: -0.3 * d,
        lfx: -23, rfx: 23, lhx: -36, lhy: d > 0 ? 8 : 28, rhx: 36, rhy: d > 0 ? 28 : 8 }
    }) },
    deepDuck: { zones: ['high'], make: (d, a) => ({
      wind: { hy: -6, lhy: 24, rhy: 24 },
      peak: { hy: 31 * a, hx: 5 * d, lean: 0.2 * d, curve: 0.2 * d, pitch: 0.7, tilt: -0.2 * d,
        lfx: -27, rfx: 27, lhx: -37, lhy: 6, rhx: 37, rhy: 12 }
    }) },
    splitDrop: { zones: ['high'], make: (d, a) => ({
      wind: { hy: -5, jump: 3 },
      peak: { hy: 33 * a, hx: 15 * d, lean: -0.15 * d, curve: 0.35 * d, tilt: 0.2 * d,
        lfx: d > 0 ? -43 : -21, rfx: d > 0 ? 21 : 43,
        lhx: -34, lhy: -4, rhx: 30, rhy: 24 }
    }) },
    backBend: { zones: ['high', 'mid'], make: (d, a) => ({
      wind: { pitch: 0.35, hy: 7, lean: -0.1 * d },
      peak: { hx: -12 * d, hy: 17, lean: 0.55 * d * a, curve: 0.95 * d * a, tilt: 0.35 * d,
        pitch: -0.5, lfx: -28, rfx: 28,
        lhx: -31, lhy: -18, rhx: 34, rhy: -6 }
    }) },
    forwardBow: { zones: ['high'], make: (d, a) => ({
      wind: { pitch: -0.3, hy: -4 },
      peak: { hy: 18, hx: -9 * d, lean: 0.75 * d * a, curve: 0.85 * d, tilt: 0.45 * d,
        pitch: 0.9, lfx: -23, rfx: 23,
        lhx: -34, lhy: -12, rhx: 34, rhy: -16 }
    }) },
    corkscrew: { zones: ['mid'], make: (d, a) => ({
      wind: { twist: -0.45 * d, hx: 6 * d, hy: 6 },
      peak: { twist: 0.95 * d, hx: -29 * d * a, lean: -0.18 * d, curve: 0.3 * d, tilt: -0.25 * d,
        lfx: -24 - 12 * d, rfx: 24 - 12 * d, lfy: d > 0 ? 0 : -9, rfy: d > 0 ? -9 : 0,
        lhx: -7 - 27 * d, lhy: 10, rhx: 7 - 27 * d, rhy: 22 }
    }) },
    banana: { zones: ['mid'], make: (d, a) => ({
      wind: { hx: -9 * d, curve: 0.15 * d },
      peak: { hx: 33 * d * a, hy: 5, lean: -0.42 * d, curve: 1.0 * d, tilt: 0.2 * d,
        lfx: -17 + 9 * d, rfx: 17 + 9 * d,
        lhx: -30, lhy: -12, rhx: 30, rhy: -16 }
    }) },
    oneLegTilt: { zones: ['mid', 'low'], make: (d, a) => ({
      wind: { hx: -5 * d, hy: 7 },
      peak: { hx: 27 * d * a, lean: 0.52 * d, curve: 0.12 * d, tilt: -0.3 * d,
        lfx: d > 0 ? 6 : -45, lfy: d > 0 ? -33 : 0,
        rfx: d > 0 ? 45 : -6, rfy: d > 0 ? 0 : -33,
        lhx: -38, lhy: 2, rhx: 38, rhy: -2 }
    }) },
    skipAside: { zones: ['mid', 'low'], make: (d, a) => ({
      wind: { hy: 13, hx: 6 * d, lhx: -22, rhx: 22 },
      peak: { hx: -40 * d * a, jump: 17, lean: 0.25 * d, curve: -0.2 * d,
        lfx: -17 - 40 * d, rfx: 17 - 40 * d, lfy: -7, rfy: -13,
        lhx: -22 + 14 * d, lhy: 12, rhx: 22 + 14 * d, rhy: 12 }
    }) },
    tuckJump: { zones: ['low'], make: (d, a) => ({
      wind: { hy: 19, lhx: -20, lhy: 38, rhx: 20, rhy: 38, pitch: 0.3 },
      peak: { jump: 48 * a, hx: 10 * d, lean: 0.16 * d, tilt: -0.15 * d,
        lfx: -22 + 8 * d, rfx: 22 + 8 * d, lfy: -23, rfy: -19,
        lhx: -30, lhy: -23, rhx: 30, rhy: -20 }
    }) },
    straddle: { zones: ['low'], make: (d, a) => ({
      wind: { hy: 17, lean: 0.08 * d },
      peak: { jump: 38 * a, lean: -0.12 * d, curve: 0.2 * d, twist: 0.3 * d,
        lfx: -42, rfx: 42, lfy: -8, rfy: -12,
        lhx: -34, lhy: -18, rhx: 34, rhy: -18 }
    }) }
  };

  function dodge(o) {
    const zone = o && o.zone ? o.zone : 'mid';
    let pool = Object.keys(MOVES).filter(n => MOVES[n].zones.includes(zone));
    const fresh = pool.filter(n => !anim.recent.includes(n));
    if (fresh.length) pool = fresh;

    const name = pool[Math.floor(Math.random() * pool.length)];
    anim.recent = [name, ...anim.recent].slice(0, 3);

    const d = Math.random() < 0.7 ? -anim.lastDir : anim.lastDir;
    anim.lastDir = d;

    const { wind, peak } = MOVES[name].make(d, rand(0.9, 1.12));

    for (const k of ['lhx', 'lhy', 'rhx', 'rhy']) {
      if (k in peak) peak[k] += rand(-5, 5);
    }

    const follow = {
      ...peak,
      tilt: (peak.tilt || 0) * 0.4,
      jump: (peak.jump || 0) * 0.75
    };

    const settle = {
      hy: peak.jump ? 13 : 5,
      hx: (peak.hx || 0) * 0.2,
      lhx: -24, rhx: 24, lhy: 28, rhy: 28
    };

    anim.frames = [
      { until: 0.055, pose: wind },
      { until: 0.27, pose: peak },
      { until: 0.45, pose: follow },
      { until: 0.62, pose: settle }
    ];

    anim.time = 0;
  }

  function newIdlePosture() {
    const s = Math.random() < 0.5 ? -1 : 1;

    const options = [
      {},
      { hx: 5 * s, lean: -0.05 * s, tilt: 0.1 * s },
      { hx: -4 * s, tilt: -0.14 * s, lhx: -19, lhy: 20 },
      { hy: 2, twist: 0.18 * s, rhx: 20, rhy: 21 },
      { tilt: 0.08 * s, lhx: -11, lhy: 38, rhx: 11, rhy: 38, lfx: -19, rfx: 19 }
    ];

    anim.idle = options[Math.floor(Math.random() * options.length)];
    anim.idleTimer = rand(1.8, 4);
  }

  function updateCharacter(dt) {
    dude.breath += dt;

    let target = anim.idle;

    if (anim.frames) {
      anim.time += dt;
      const frame = anim.frames.find(f => anim.time < f.until);

      if (frame) target = frame.pose;
      else {
        anim.frames = null;
        newIdlePosture();
      }
    } else {
      anim.idleTimer -= dt;
      if (anim.idleTimer <= 0) newIdlePosture();
    }

    anim.effort += ((anim.frames ? 1 : 0) - anim.effort) * Math.min(1, dt * 9);

    const steps = Math.max(1, Math.ceil(dt * 120));
    const h = dt / steps;

    for (let i = 0; i < steps; i++) {
      for (const k in IDLE) {
        const [w, z] = SPRING[k];
        const goal = k in target ? target[k] : IDLE[k];

        rig.vel[k] += (
          w * w * (goal - rig.pos[k]) -
          2 * z * w * rig.vel[k]
        ) * h;

        rig.pos[k] += rig.vel[k] * h;
      }
    }

    const neck = buildSkeleton().neck;
    const c = rig.scarf;

    c[0].x = neck.x;
    c[0].y = neck.y + 2;

    for (let i = 1; i < c.length; i++) {
      const q = c[i];
      const vx = (q.x - q.px) * 0.9;
      const vy = (q.y - q.py) * 0.9;

      q.px = q.x;
      q.py = q.y;

      q.x += vx + (45 + Math.sin(dude.breath * 5 + i) * 35) * dt * dt;
      q.y += vy + 260 * dt * dt;

      const dx = q.x - c[i - 1].x;
      const dy = q.y - c[i - 1].y;
      const len = Math.hypot(dx, dy) || 1;

      q.x = c[i - 1].x + dx / len * 5;
      q.y = c[i - 1].y + dy / len * 5;
    }
  }

  function solveLimb(root, goal, l1, l2, bend) {
    const dx = goal.x - root.x;
    const dy = goal.y - root.y;
    const raw = Math.hypot(dx, dy) || 0.001;
    const d = clamp(raw, Math.abs(l1 - l2) + 7, l1 + l2 - 0.4);
    const base = Math.atan2(dy, dx);

    const a = base + bend * Math.acos(
      clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)
    );

    return {
      mid: {
        x: root.x + Math.cos(a) * l1,
        y: root.y + Math.sin(a) * l1
      },
      end: {
        x: root.x + Math.cos(base) * d,
        y: root.y + Math.sin(base) * d
      }
    };
  }

  function buildSkeleton() {
    const p = rig.pos;
    const breath = Math.sin(dude.breath * 2.3);
    const spine = 1 - clamp(Math.abs(p.pitch), 0, 1) * 0.28;

    const step = (from, angle, len) => ({
      x: from.x + Math.sin(angle) * len,
      y: from.y - Math.cos(angle) * len
    });

    const hip = {
      x: p.hx,
      y: -54 + p.hy - p.jump + breath * 0.5
    };

    const upper = p.lean + p.curve;
    const mid = step(hip, p.lean, 17 * spine);
    const chest = step(mid, upper, (17 + breath * 0.7) * spine);
    const neck = step(chest, upper, 5);
    const head = step(neck, upper * 0.65 + p.tilt, 13);

    head.y += p.pitch * 5;

    const half = 10 * (1 - Math.min(0.75, Math.abs(p.twist) * 0.75));

    const shoulder = side => ({
      x: chest.x + Math.cos(upper) * half * side,
      y: chest.y + Math.sin(upper) * half * side + 2 - breath * 0.8 - side * p.twist * 3
    });

    const arm = (side, hx, hy) => {
      const root = shoulder(side);
      const c = Math.cos(upper * 0.5);
      const s = Math.sin(upper * 0.5);

      const goal = {
        x: root.x + hx * c - hy * s,
        y: root.y + hx * s + hy * c
      };

      goal.y = Math.min(goal.y, -3);

      return { root, ...solveLimb(root, goal, 21, 20, -side) };
    };

    const leg = (side, fx, fy) => {
      const root = { x: hip.x + side * 5, y: hip.y };
      const goal = { x: fx, y: Math.min(-4, -4 + fy - p.jump) };

      return { root, ...solveLimb(root, goal, 28, 27, -side) };
    };

    return {
      hip, mid, chest, neck, head,
      headAngle: upper * 0.4 + p.tilt,
      armL: arm(-1, p.lhx, p.lhy + breath * 1.2),
      armR: arm(1, p.rhx, p.rhy + breath * 1.2),
      legL: leg(-1, p.lfx, p.lfy),
      legR: leg(1, p.rfx, p.rfy)
    };
  }

  function ribbon(a, b, c, w1, w2, color) {
    const lerp = (p, q, t) => ({
      x: p.x + (q.x - p.x) * t,
      y: p.y + (q.y - p.y) * t
    });

    const s = lerp(a, b, 0.55);
    const e = lerp(b, c, 0.45);
    const pts = [a];

    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      pts.push(lerp(lerp(s, b, t), lerp(b, e, t), t));
    }

    pts.push(c);
    ctx.lineCap = 'round';

    for (const [stroke, extra] of [[RIM, 2.4], [color, 0]]) {
      ctx.strokeStyle = stroke;

      for (let i = 1; i < pts.length; i++) {
        ctx.lineWidth = w1 + (w2 - w1) * (i / (pts.length - 1));
        ctx.lineWidth += extra;

        ctx.beginPath();
        ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
        ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      }
    }
  }

  function oval(x, y, rx, ry, angle, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawArm(arm, color) {
    ribbon(arm.root, arm.mid, arm.end, 6.4, 4, color);

    const a = Math.atan2(
      arm.end.y - arm.mid.y,
      arm.end.x - arm.mid.x
    );

    oval(
      arm.end.x + Math.cos(a) * 2,
      arm.end.y + Math.sin(a) * 2,
      4.3, 3.2, a, color
    );
  }

  function drawLeg(leg, side, color) {
    ribbon(leg.root, leg.mid, leg.end, 8, 5, color);

    const air = clamp((-4 - leg.end.y) / 30, 0, 1);
    const angle = side * air * 0.6;

    oval(
      leg.end.x + side * 4,
      leg.end.y + 1.5,
      8.2, 4.1, angle, color
    );

    oval(
      leg.end.x + side * 6,
      leg.end.y,
      3, 1.2, angle, color
    );
  }

  // Cold, emotionless face. Solid black head, no glow or changing expression.
  function drawFace(sk) {
    ctx.save();
    ctx.translate(sk.head.x, sk.head.y);
    ctx.rotate(sk.headAngle);

    ctx.shadowBlur = 0;
    oval(0, 0, 13, 14, 0, INK);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 14, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Simple black hair silhouette.
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.moveTo(-3, -12);
    ctx.quadraticCurveTo(0, -22, 8, -18);
    ctx.moveTo(0, -13);
    ctx.quadraticCurveTo(-5, -20, -9, -18);
    ctx.stroke();

    // Narrow, still eyes.
    ctx.strokeStyle = '#f1f1f1';
    ctx.lineWidth = 1.8;

    ctx.beginPath();
    ctx.moveTo(-7, -2);
    ctx.lineTo(-3, -2);
    ctx.moveTo(3, -2);
    ctx.lineTo(7, -2);
    ctx.stroke();

    // Flat, emotionless mouth.
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-3, 6);
    ctx.lineTo(3, 6);
    ctx.stroke();

    ctx.restore();
  }

  function drawScarf() {
    const c = rig.scarf;

    ctx.lineCap = 'round';
    ctx.strokeStyle = '#e8485f';

    for (let i = 1; i < c.length; i++) {
      ctx.lineWidth = 7 - i * 0.7;

      ctx.beginPath();
      ctx.moveTo(c[i - 1].x, c[i - 1].y);
      ctx.lineTo(c[i].x, c[i].y);
      ctx.stroke();
    }
  }

  function drawBody(sk) {
    const turned = rig.pos.twist > 0;
    const back = turned ? sk.armR : sk.armL;
    const front = turned ? sk.armL : sk.armR;

    drawLeg(sk.legL, -1, INK);
    drawLeg(sk.legR, 1, INK);
    drawArm(back, INK);

    drawScarf();

    ribbon(sk.hip, sk.mid, sk.chest, 11, 15, INK);
    ribbon(sk.armL.root, sk.chest, sk.armR.root, 7, 7, INK);

    oval(sk.hip.x, sk.hip.y, 7.5, 6, rig.pos.lean, INK);
    ribbon(sk.chest, sk.neck, sk.head, 6, 5, INK);

    oval(
      sk.neck.x,
      sk.neck.y + 1,
      7, 3.6,
      rig.pos.lean + rig.pos.curve,
      '#e8485f'
    );

    drawFace(sk);
    drawArm(front, INK);
  }

  function drawShadow(x, spread, lift) {
    const k = 1 - clamp(lift / 90, 0, 0.55);
    oval(x, 3, spread * k, 7 * k, 0, `rgba(22,67,35,${0.28 * k})`);
  }

  function drawDude() {
    const cx = W * dude.x;
    const base = H * dude.y;
    const scale = charScale();
    const sk = buildSkeleton();

    ctx.save();
    ctx.translate(cx, base);
    ctx.scale(scale, scale);

    drawShadow(
      (sk.legL.end.x + sk.legR.end.x) / 2,
      18 + Math.abs(sk.legR.end.x - sk.legL.end.x) * 0.4,
      rig.pos.jump
    );

    drawBody(sk);
    ctx.restore();
  }

  function drawFaintedDude() {
    const t = Math.min(1, dude.fall / 0.85);
    const k = t * t * (3 - 2 * t);
    const scale = charScale();
    const sk = buildSkeleton();
    const bounce = t < 1
      ? 0
      : Math.max(0, 1 - (dude.fall - 0.85) * 4) * 3;

    ctx.save();
    ctx.translate(W * dude.x, H * dude.y);
    ctx.scale(scale, scale);

    drawShadow(0, 30 + 40 * k, 0);

    ctx.translate(55 * k, -11 * k - bounce);
    ctx.rotate(-1.53 * k * k);

    drawBody(sk);
    ctx.restore();
  }

  function drawObject(o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.spin + o.t * 8);

    ctx.font = '20px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.shadowColor = o.id === 'candy' ? '#ffd66b' : '#ffffff';
    ctx.shadowBlur = o.id === 'candy' ? 22 : 10;

    ctx.fillText(icons[o.id], 0, 0);
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, W, H);

    // Keep the HTML/CSS bedroom visible behind the transparent canvas.
    if (!defeated) {
      drawDude();
    } else {
      drawFaintedDude();
    }

    throws.forEach(drawObject);
  }

  function loop(now) {
    const dt = Math.min(0.033, (now - last) / 1000 || 0);
    last = now;

    if (started && !defeated) update(dt);
    else if (!defeated) updateCharacter(dt);
    else dude.fall += dt;

    render();
    requestAnimationFrame(loop);
  }

  resetCharacter();
  requestAnimationFrame(loop);

  updateInventory();
  renderAchievements();

})();
