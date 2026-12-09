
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
    camera: '📷',
    axe: '🪓',
    notebook: '📓',
    drum: '🥁',
    yoyo: '🪀',
    candy: '🍬'
  };

  const recipe = ['camera', 'axe', 'notebook', 'drum', 'yoyo'];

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
    y: 0.70,
    pose: 0,
    poseFrom: 0,
    poseTo: 0,
    poseTime: 0,
    poseDuration: 0.5,
    style: 0,
    breath: 0,
    blink: 0,
    fall: 0
  };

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

    showToast('🏆 ACHIEVEMENT UNLOCKED · ' + achievementData[id][1]);
  }

  function renderAchievements() {
    $('achievementList').innerHTML = achievementData.map((a, i) => `
      <div class="achievement ${achievements.has(i) ? '' : 'locked-ach'}">
        <span class="badge">${achievements.has(i) ? a[0] : '🔒'}</span>
        <div>
          <b>${a[1]}</b>
          <small>${achievements.has(i) ? a[2] : 'Not unlocked yet'}</small>
        </div>
      </div>
    `).join('');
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
    if (id === 'candy' && recipeStep < 5) return;

    const index = items.indexOf(id);

    if (id !== 'candy') {
      if (recipeStep < 5 && id === recipe[recipeStep]) {
        recipeStep++;

        unlockAch(index);
        updateInventory();

        if (recipeStep === 5) {
          showSpeech('Wait... is that a can... nvm.', 2500);
          showToast('✨ SECRET UNLOCKED · CANDY');
          hint.textContent = 'Something sweet might finally work.';
        }
      } else {
        showSpeech(lines[Math.floor(Math.random() * lines.length)]);
      }
    } else {
      unlockAch(5);
    }

    const startX = W * 0.5;
    const startY = H * 0.84;

    throws.push({
      id,
      x: startX,
      y: startY,
      sx: startX,
      sy: startY,
      tx: W * 0.5,
      ty: H * 0.66,
      t: 0,
      duration: id === 'candy' ? 1.0 : 0.95,
      spin: Math.random() * Math.PI * 2,
      dodged: false,
      hit: false
    });

    if (id !== 'candy' && Math.random() < 0.16) {
      showSpeech(lines[Math.floor(Math.random() * lines.length)]);
    }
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
    particles = [];
    achievements.clear();

    dude.fall = 0;
    dude.pose = 0;
    dude.poseFrom = 0;
    dude.poseTo = 0;

    scoreEl.textContent = '000';
    $('faintOverlay').classList.add('hidden');

    updateInventory();
    renderAchievements();

    hint.textContent = 'Tap an item below to throw it.';
    showSpeech('Try again. I’m bored.', 1800);
  }

  function dodge() {
    dude.poseFrom = dude.pose;
    dude.poseTo = (Math.random() * 2 - 1) * (0.8 + Math.random() * 0.55);
    dude.poseTime = 0;
    dude.poseDuration = 0.34 + Math.random() * 0.28;
    dude.style = Math.floor(Math.random() * 5);
  }

  function burst(x, y) {
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 35 + Math.random() * 150;
      const life = 0.7 + Math.random() * 0.5;

      particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 35,
        life,
        max: life,
        r: 2 + Math.random() * 3
      });
    }
  }

  function update(dt) {
    dude.breath += dt;
    dude.blink = Math.max(0, dude.blink - dt);

    if (Math.random() < 0.006) dude.blink = 0.13;

    if (dude.poseTime < dude.poseDuration) {
      dude.poseTime += dt;

      const t = Math.min(1, dude.poseTime / dude.poseDuration);
      const eased = 1 - Math.pow(1 - t, 3);

      dude.pose = dude.poseFrom + (dude.poseTo - dude.poseFrom) * eased;
    } else {
      dude.pose *= Math.pow(0.035, dt);
    }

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
        dodge();
      }

      if (t >= 1) {
        o.hit = true;

        if (o.id === 'candy') {
          defeated = true;
          dude.fall = 0;

          burst(o.tx, o.ty);
          score += 100;
          scoreEl.textContent = String(score).padStart(3, '0');

          hint.textContent = 'The impossible just happened.';

          setTimeout(() => {
            if (defeated) $('faintOverlay').classList.remove('hidden');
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

  // ---------- GARDEN BACKGROUND ----------

  function drawCloud(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(255,255,255,0.78)';

    ctx.beginPath();
    ctx.arc(-25, 5, 17, 0, Math.PI * 2);
    ctx.arc(-5, -5, 23, 0, Math.PI * 2);
    ctx.arc(18, 3, 18, 0, Math.PI * 2);
    ctx.arc(0, 12, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawTree(x, ground, s) {
    ctx.save();
    ctx.translate(x, ground);
    ctx.scale(s, s);

    ctx.fillStyle = '#795039';
    ctx.fillRect(-9, -100, 18, 100);

    ctx.fillStyle = '#388b4d';
    ctx.beginPath();
    ctx.arc(0, -120, 43, 0, Math.PI * 2);
    ctx.arc(-29, -94, 31, 0, Math.PI * 2);
    ctx.arc(29, -95, 32, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#58a95c';
    ctx.beginPath();
    ctx.arc(-15, -137, 23, 0, Math.PI * 2);
    ctx.arc(19, -124, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawBush(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    ctx.fillStyle = '#31834a';
    ctx.beginPath();
    ctx.arc(-20, 0, 22, 0, Math.PI * 2);
    ctx.arc(0, -12, 27, 0, Math.PI * 2);
    ctx.arc(23, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#59ad61';
    ctx.beginPath();
    ctx.arc(-7, -17, 12, 0, Math.PI * 2);
    ctx.arc(20, -7, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawFlower(x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    ctx.strokeStyle = '#287b3d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -17);
    ctx.stroke();

    ctx.fillStyle = color;
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 5, -21 + Math.sin(a) * 5, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ffd64d';
    ctx.beginPath();
    ctx.arc(0, -21, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawGarden() {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#77c8f5');
    sky.addColorStop(0.62, '#d0edff');
    sky.addColorStop(1, '#b5e7a0');

    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Sun
    ctx.fillStyle = 'rgba(255,238,150,0.28)';
    ctx.beginPath();
    ctx.arc(W * 0.82, H * 0.15, 48, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff0a8';
    ctx.beginPath();
    ctx.arc(W * 0.82, H * 0.15, 27, 0, Math.PI * 2);
    ctx.fill();

    // Clouds
    drawCloud(W * 0.18, H * 0.17, 0.8);
    drawCloud(W * 0.54, H * 0.11, 0.62);
    drawCloud(W * 0.98, H * 0.27, 0.75);

    // Distant hills
    ctx.fillStyle = '#9edb9a';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.51);
    ctx.quadraticCurveTo(W * 0.25, H * 0.35, W * 0.48, H * 0.51);
    ctx.quadraticCurveTo(W * 0.76, H * 0.36, W, H * 0.49);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();

    // Far trees
    drawTree(W * 0.08, H * 0.62, 0.75);
    drawTree(W * 0.92, H * 0.61, 0.85);

    // Grass
    const grass = ctx.createLinearGradient(0, H * 0.53, 0, H);
    grass.addColorStop(0, '#76c85d');
    grass.addColorStop(1, '#3c9c50');

    ctx.fillStyle = grass;
    ctx.fillRect(0, H * 0.53, W, H * 0.47);

    // Ground path
    ctx.fillStyle = 'rgba(226,202,143,0.42)';
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.89, W * 0.43, H * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bushes
    drawBush(W * 0.16, H * 0.63, 0.9);
    drawBush(W * 0.82, H * 0.62, 1.0);
    drawBush(W * 0.04, H * 0.76, 0.65);
    drawBush(W * 0.96, H * 0.75, 0.7);

    // Foreground flowers
    const colors = ['#ff8db0', '#fff1a3', '#ffffff', '#c8a2ff'];

    for (let i = 0; i < 13; i++) {
      const x = (i / 12) * W + (i % 2 ? 8 : -5);
      const y = H * (0.72 + (i % 3) * 0.065);
      drawFlower(x, y, 0.7 + (i % 3) * 0.12, colors[i % colors.length]);
    }

    // Grass blades
    ctx.strokeStyle = 'rgba(34,119,53,0.55)';
    ctx.lineWidth = 2;

    for (let i = 0; i < 65; i++) {
      const x = (i * 73) % W;
      const y = H * (0.59 + ((i * 17) % 35) / 100);

      ctx.beginPath();
      ctx.moveTo(x, y + 8);
      ctx.lineTo(x - 3, y);
      ctx.moveTo(x + 2, y + 8);
      ctx.lineTo(x + 6, y + 1);
      ctx.stroke();
    }
  }

  // ---------- STICKMAN ----------

  function limb(a, b, width = 5) {
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#20263b';

    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  function joint(p, r = 3.5) {
    ctx.fillStyle = '#20263b';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawDude() {
    const cx = W * dude.x;
    const base = H * dude.y;
    const scale = Math.min(W / 440, H / 520) * 1.25;

    const p = dude.pose;
    const amount = Math.abs(p);
    const bob = Math.sin(dude.breath * 2.5) * 2;

    const lean = p * 0.28;
    const duck = amount * 10;
    const shift = p * 13;

    ctx.save();
    ctx.translate(cx, base);
    ctx.scale(scale, scale);
    ctx.rotate(lean * 0.35);

    // Shadow
    ctx.fillStyle = 'rgba(22,67,35,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 5, 31, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const head = { x: shift * 0.75, y: -108 + bob + duck * 0.35 };
    const neck = { x: shift * 0.5, y: -88 + bob + duck * 0.35 };
    const shoulder = { x: shift, y: -81 + bob + duck * 0.5 };
    const hip = { x: shift * 0.45, y: -42 + duck * 0.8 };

    // Knees and feet vary by dodge style
    let leftKnee = { x: -14 + shift * 0.2, y: -20 };
    let rightKnee = { x: 15 + shift * 0.2, y: -19 };
    let leftFoot = { x: -21 + shift * 0.2, y: 0 };
    let rightFoot = { x: 22 + shift * 0.2, y: 0 };

    if (dude.style === 0) {
      leftKnee.x -= p * 5;
      rightKnee.x -= p * 3;
      leftFoot.x -= p * 8;
    } else if (dude.style === 1) {
      leftKnee.y -= amount * 9;
      rightKnee.y -= amount * 3;
      leftFoot.y -= amount * 5;
    } else if (dude.style === 2) {
      rightKnee.x += p * 9;
      leftKnee.x -= p * 5;
      rightFoot.x += p * 10;
    } else if (dude.style === 3) {
      leftKnee.y -= amount * 13;
      rightKnee.y -= amount * 8;
      leftFoot.y -= amount * 12;
      rightFoot.y -= amount * 6;
    } else {
      leftKnee.x -= p * 9;
      rightKnee.x += p * 7;
      leftFoot.x -= p * 12;
      rightFoot.x += p * 10;
    }

    // Legs
    limb(hip, leftKnee, 5.5);
    limb(leftKnee, leftFoot, 5);
    limb(hip, rightKnee, 5.5);
    limb(rightKnee, rightFoot, 5);

    // Feet
    limb(leftFoot, { x: leftFoot.x + 9, y: leftFoot.y }, 4.5);
    limb(rightFoot, { x: rightFoot.x + 9, y: rightFoot.y }, 4.5);

    // Torso
    limb(neck, shoulder, 5.5);
    limb(shoulder, hip, 6);

    // Arms: elbows move independently
    const swing = Math.sin(dude.breath * 3) * 4;

    const leftElbow = {
      x: shoulder.x - 19 - p * 7,
      y: shoulder.y + 17 + swing - duck * 0.2
    };

    const rightElbow = {
      x: shoulder.x + 19 - p * 5,
      y: shoulder.y + 17 - swing - duck * 0.2
    };

    const leftHand = {
      x: leftElbow.x - 6 - p * 6,
      y: leftElbow.y + 15 + (dude.style === 3 ? -10 : 0)
    };

    const rightHand = {
      x: rightElbow.x + 7 - p * 5,
      y: rightElbow.y + 14 + (dude.style === 1 ? -10 : 0)
    };

    if (dude.style === 2) {
      leftElbow.y -= amount * 10;
      leftHand.y -= amount * 14;
    }

    if (dude.style === 4) {
      rightElbow.y -= amount * 12;
      rightHand.y -= amount * 18;
    }

    limb(shoulder, leftElbow, 4.8);
    limb(leftElbow, leftHand, 4.2);
    limb(shoulder, rightElbow, 4.8);
    limb(rightElbow, rightHand, 4.2);

    joint(leftElbow, 3);
    joint(rightElbow, 3);

    // Neck
    limb(neck, head, 4);

    // Head
    ctx.fillStyle = '#f5f5ff';
    ctx.shadowColor = '#b9d9ff';
    ctx.shadowBlur = 10;

    ctx.beginPath();
    ctx.arc(head.x, head.y, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;

    // Face
    ctx.fillStyle = '#20263b';

    if (dude.blink > 0) {
      ctx.fillRect(head.x - 6, head.y - 1, 4, 1.5);
      ctx.fillRect(head.x + 3, head.y - 1, 4, 1.5);
    } else {
      ctx.beginPath();
      ctx.arc(head.x - 4, head.y - 2, 1.6, 0, Math.PI * 2);
      ctx.arc(head.x + 4, head.y - 2, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(head.x, head.y + 4, 3, 0, Math.PI);
    ctx.strokeStyle = '#20263b';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
  }

  function drawFaintedDude() {
    ctx.save();
    ctx.translate(W * 0.5, H * 0.72);
    ctx.rotate(0.12);

    ctx.strokeStyle = '#20263b';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Body lying on the ground
    ctx.beginPath();
    ctx.arc(-48, -10, 12, 0, Math.PI * 2);
    ctx.moveTo(-36, -7);
    ctx.lineTo(5, 0);

    ctx.moveTo(-10, -1);
    ctx.lineTo(-27, -24);
    ctx.moveTo(-27, -24);
    ctx.lineTo(-42, -30);

    ctx.moveTo(-5, 0);
    ctx.lineTo(12, -21);
    ctx.moveTo(12, -21);
    ctx.lineTo(28, -25);

    ctx.moveTo(5, 0);
    ctx.lineTo(35, 13);
    ctx.moveTo(35, 13);
    ctx.lineTo(50, 8);

    ctx.moveTo(5, 0);
    ctx.lineTo(29, 23);
    ctx.moveTo(29, 23);
    ctx.lineTo(43, 28);

    ctx.stroke();

    // Closed eyes
    ctx.strokeStyle = '#20263b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-54, -12);
    ctx.lineTo(-49, -9);
    ctx.moveTo(-45, -12);
    ctx.lineTo(-40, -9);
    ctx.stroke();

    ctx.restore();
  }

  function drawObject(o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.spin + o.t * 8);

    ctx.font = '29px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = o.id === 'candy' ? '#ffd66b' : '#ffffff';
    ctx.shadowBlur = o.id === 'candy' ? 22 : 10;

    ctx.fillText(icons[o.id], 0, 0);
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, W, H);

    drawGarden();

    if (!defeated) {
      drawDude();
    } else {
      drawFaintedDude();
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
    const dt = Math.min(0.033, (now - last) / 1000 || 0);
    last = now;

    if (started && !defeated) update(dt);

    render();
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);

  updateInventory();
  renderAchievements();

})();
