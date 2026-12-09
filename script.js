
(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);

  const scoreEl = $('score');
  const speech = $('speech');
  const hint = $('hint');
  const toast = $('toast');

  const items = ['camera', 'axe', 'notebook', 'drum', 'yoyo', 'candy'];

  const icons = {
    drum: '🥁',
    axe: '🪓',
    yoyo: '🪀',
    notebook: '📓',
    camera: '📷',
    candy: '🍬'
  };

  const recipe = ['camera', 'axe', 'notebook', 'drum', 'yoyo'];

  // Approved dialogues
  const lines = [
    'Too slow.',
    'Try again. I’m bored.',
    'Your aim needs medical attention.',
    'I’m not the problem here.',
    'You know who to blame.',
    'Go ask Mohsin how to kill me.',
    'By the way, Mohsin sent you here. Blame him.'
  ];

  const achievementData = [
    ['📷', 'First Impression', 'You threw the camera. Bold choice.'],
    ['🪓', 'Overreacting', 'You brought an axe to a dodge contest.'],
    ['📓', 'Academic Weapon', 'The notebook has been deployed.'],
    ['🥁', 'Making Noise', 'You tried to solve it with percussion.'],
    ['🪀', 'String Theory', 'The yoyo joined the chaos.'],
    ['🍬', 'Hall of Fame', 'You discovered the one thing he cannot dodge.']
  ];

  let W = 0;
  let H = 0;
  let dpr = 1;

  let started = false;
  let defeated = false;
  let score = 0;
  let recipeStep = 0;

  let throws = [];
  let particles = [];

  let last = 0;
  let dialogueTimer = 0;
  let toastTimer = 0;

  let achievements = new Set();

  const dude = {
    x: 0.5,
    y: 0.69,
    pose: 0,
    poseFrom: 0,
    poseTo: 0,
    poseTime: 0,
    poseDuration: 0.42,
    blink: 0,
    breath: 0,
    fall: 0
  };

  function resize() {
    const r = canvas.getBoundingClientRect();

    dpr = Math.min(devicePixelRatio || 1, 2);

    W = r.width;
    H = r.height;

    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  new ResizeObserver(resize).observe(canvas);
  resize();

  function showSpeech(text, duration = 1900) {
    speech.textContent = text;
    speech.classList.add('show');

    clearTimeout(dialogueTimer);

    dialogueTimer = setTimeout(
      () => speech.classList.remove('show'),
      duration
    );
  }

  function showToast(text) {
    toast.textContent = text;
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

    showToast(
      '🏆 ACHIEVEMENT UNLOCKED · ' +
      achievementData[id][1]
    );
  }

  function renderAchievements() {
    $('achievementList').innerHTML =
      achievementData.map((a, i) => `
        <div class="achievement ${achievements.has(i) ? '' : 'locked-ach'}">
          <span class="badge">
            ${achievements.has(i) ? a[0] : '🔒'}
          </span>

          <div>
            <b>${a[1]}</b>
            <small>
              ${achievements.has(i) ? a[2] : 'Not unlocked yet'}
            </small>
          </div>
        </div>
      `).join('');
  }

  function updateInventory() {
    document.querySelectorAll('.item').forEach(btn => {
      const id = btn.dataset.item;

      btn.classList.toggle(
        'used',
        recipe.includes(id) &&
        recipe.indexOf(id) < recipeStep
      );

      if (id === 'candy') {
        const open = recipeStep >= 5;

        btn.disabled = !open;

        btn.classList.toggle('locked', !open);
        btn.classList.toggle('unlocked', open);

        btn.querySelector('.item-icon').textContent =
          open ? '🍬' : '🔒';

        btn.querySelector('b').textContent =
          open ? 'Candy' : '???';

        btn.querySelector('small').textContent =
          open ? 'SECRET' : 'LOCKED';
      }
    });

    document.querySelectorAll('.seq-dots i')
      .forEach((dot, i) => {
        dot.classList.toggle('done', i < recipeStep);
      });
  }

  function throwItem(id) {
    if (!started || defeated) return;

    if (id === 'candy' && recipeStep < 5) return;

    const index = items.indexOf(id);

    if (id !== 'candy') {
      if (recipeStep < 5 && id === recipe[recipeStep]) {
        recipeStep++;

        unlockAch(index);
        updateInventory();

        if (recipeStep === 5) {
          showSpeech(
            'Wait... is that a can... nvm.',
            2500
          );

          showToast('✨ SECRET UNLOCKED · CANDY');

          hint.textContent =
            'Something sweet might finally work.';
        }
      } else {
        showSpeech(
          lines[Math.floor(Math.random() * lines.length)]
        );
      }
    } else {
      unlockAch(5);
    }

    // Objects launch from the bottom-centre.
    const startX = W * 0.5;
    const startY = H * 0.84;

    const targetX = W * 0.5;
    const targetY = H * 0.66;

    throws.push({
      id,
      x: startX,
      y: startY,
      sx: startX,
      sy: startY,
      tx: targetX,
      ty: targetY,
      t: 0,
      duration: id === 'candy' ? 1.0 : 0.95,
      spin: Math.random() * 6.28,
      hit: false
    });

    if (id !== 'candy' && Math.random() < 0.2) {
      showSpeech(
        lines[Math.floor(Math.random() * lines.length)]
      );
    }
  }

  document.querySelectorAll('.item').forEach(btn => {
    btn.addEventListener('click', () => {
      throwItem(btn.dataset.item);
    });
  });

  $('startBtn').addEventListener('click', () => {
    started = true;

    $('startOverlay').classList.add('hidden');

    showSpeech('I’m not the problem here.', 1800);

    hint.textContent =
      'Tap the objects. Watch him dodge.';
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
    particles = [];

    achievements.clear();

    dude.fall = 0;
    dude.pose = 0;

    scoreEl.textContent = '000';

    $('faintOverlay').classList.add('hidden');

    updateInventory();
    renderAchievements();

    hint.textContent =
      'Tap an item below to throw it.';

    showSpeech('Try again. I’m bored.', 1800);
  }

  function dodge() {
    dude.poseFrom = dude.pose;

    dude.poseTo =
      (Math.random() * 2 - 1) *
      (0.65 + Math.random() * 0.4);

    dude.poseTime = 0;

    dude.poseDuration =
      0.34 + Math.random() * 0.24;
  }

  function burst(x, y) {
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 35 + Math.random() * 150;

      particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 35,
        life: 0.7 + Math.random() * 0.5,
        max: 0.7 + Math.random() * 0.5,
        r: 2 + Math.random() * 3
      });
    }
  }

  function update(dt) {
    dude.breath += dt;

    dude.blink = Math.max(0, dude.blink - dt);

    if (Math.random() < 0.006) {
      dude.blink = 0.13;
    }

    if (dude.poseTime < dude.poseDuration) {
      dude.poseTime += dt;

      const t = Math.min(
        1,
        dude.poseTime / dude.poseDuration
      );

      dude.pose =
        dude.poseFrom +
        (dude.poseTo - dude.poseFrom) *
        (1 - Math.pow(1 - t, 3));
    } else {
      dude.pose *= Math.pow(0.04, dt);
    }

    for (const o of throws) {
      if (o.hit) continue;

      o.t += dt / o.duration;

      const t = Math.min(1, o.t);

      const ease = t < 0.65
        ? (0.5 * (t / 0.65))
        : (
            0.5 +
            0.5 * (
              1 -
              Math.pow(
                1 - (t - 0.65) / 0.35,
                3
              )
            )
          );

      o.x = o.sx + (o.tx - o.sx) * ease;

      o.y =
        o.sy +
        (o.ty - o.sy) * ease -
        Math.sin(t * Math.PI) * H * 0.12;

      if (t > 0.62 && !o.dodged && o.id !== 'candy') {
        o.dodged = true;
        dodge();
      }

      if (t >= 1) {
        o.hit = true;

        if (o.id === 'candy') {
          defeated = true;
          dude.fall = 0;

          burst(o.tx, o.ty);

          score += 100;

          scoreEl.textContent =
            String(score).padStart(3, '0');

          hint.textContent =
            'The impossible just happened.';

          setTimeout(() => {
            $('faintOverlay').classList.remove('hidden');
          }, 1050);
        } else {
          burst(o.tx, o.ty);
        }
      }
    }

    throws = throws.filter(o => !o.hit);

    for (const p of particles) {
      p.life -= dt;

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      p.vy += 210 * dt;
    }

    particles = particles.filter(p => p.life > 0);
  }

  function line(x1, y1, x2, y2, width = 5) {
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#f5f5ff';

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function drawDude() {
    const cx = W * dude.x;
    const base = H * dude.y;

    const scale = Math.min(W / 520, H / 500) * 1.25;

    const lean = dude.pose * 0.24;
    const duck = Math.abs(dude.pose) * 7;

    ctx.save();

    ctx.translate(cx, base);
    ctx.scale(scale, scale);
    ctx.rotate(lean * 0.45);

    ctx.shadowColor = '#a5cfff';
    ctx.shadowBlur = 12;

    const bob = Math.sin(dude.breath * 2.5) * 2;
    const headY = -104 + bob + duck * 0.25;

    ctx.fillStyle = '#f6f7ff';

    ctx.beginPath();
    ctx.arc(0, headY, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;

    // Face
    ctx.fillStyle = '#18213e';

    if (dude.blink > 0) {
      ctx.fillRect(-6, headY - 1, 4, 1.5);
      ctx.fillRect(3, headY - 1, 4, 1.5);
    } else {
      ctx.beginPath();
      ctx.arc(-4, headY - 2, 1.5, 0, Math.PI * 2);
      ctx.arc(4, headY - 2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(0, headY + 4, 3, 0, Math.PI);

    ctx.strokeStyle = '#18213e';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const shoulderY = -82 + bob + duck * 0.35;
    const hipY = -43 + duck * 0.55;
    const shift = dude.pose * 17;

    line(0, headY + 14, shift, shoulderY, 5.5);
    line(shift, shoulderY, shift * 0.5, hipY, 6);

    line(
      shift * 0.5,
      hipY,
      -13 + shift * 0.2,
      0,
      5.5
    );

    line(
      shift * 0.5,
      hipY,
      15 + shift * 0.2,
      0,
      5.5
    );

    // Arms
    const armSwing = Math.sin(dude.breath * 3) * 3;

    line(
      shift,
      shoulderY,
      shift - 19 - dude.pose * 8,
      shoulderY + 20 + armSwing,
      4.8
    );

    line(
      shift - 19 - dude.pose * 8,
      shoulderY + 20 + armSwing,
      shift - 24 - dude.pose * 10,
      shoulderY + 34,
      4.2
    );

    line(
      shift,
      shoulderY,
      shift + 18 - dude.pose * 8,
      shoulderY + 16 - armSwing,
      4.8
    );

    line(
      shift + 18 - dude.pose * 8,
      shoulderY + 16 - armSwing,
      shift + 24 - dude.pose * 9,
      shoulderY + 30,
      4.2
    );

    ctx.restore();
  }

  function drawObject(o) {
    ctx.save();

    ctx.translate(o.x, o.y);
    ctx.rotate(o.spin + o.t * 8);

    ctx.font = '29px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.shadowColor =
      o.id === 'candy' ? '#ffd66b' : '#91caff';

    ctx.shadowBlur =
      o.id === 'candy' ? 22 : 10;

    ctx.fillText(icons[o.id], 0, 0);

    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, W, H);

    // Arena lighting
    const glow = ctx.createRadialGradient(
      W * 0.5,
      H * 0.68,
      5,
      W * 0.5,
      H * 0.68,
      H * 0.4
    );

    glow.addColorStop(0, 'rgba(126,157,255,.12)');
    glow.addColorStop(1, 'rgba(126,157,255,0)');

    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Target shadow
    ctx.fillStyle = '#080d20aa';

    ctx.beginPath();

    ctx.ellipse(
      W * 0.5,
      H * 0.72,
      31,
      8,
      0,
      0,
      Math.PI * 2
    );

    ctx.fill();

    if (!defeated) {
      drawDude();
    } else {
      ctx.save();

      ctx.translate(W * 0.5, H * 0.69);
      ctx.rotate(1.25);

      ctx.strokeStyle = '#f5f5ff';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';

      ctx.beginPath();

      ctx.arc(0, -10, 12, 0, Math.PI * 2);

      ctx.moveTo(0, 2);
      ctx.lineTo(0, 32);

      ctx.moveTo(0, 10);
      ctx.lineTo(-22, 23);

      ctx.moveTo(0, 10);
      ctx.lineTo(21, 22);

      ctx.moveTo(0, 32);
      ctx.lineTo(-20, 50);

      ctx.moveTo(0, 32);
      ctx.lineTo(20, 50);

      ctx.stroke();

      ctx.restore();
    }

    throws.forEach(drawObject);

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);

      ctx.fillStyle = '#ffe49b';

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  function loop(now) {
    const dt = Math.min(
      0.033,
      (now - last) / 1000 || 0
    );

    last = now;

    if (started && !defeated) {
      update(dt);
    }

    render();

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);

  updateInventory();
  renderAchievements();

})();
