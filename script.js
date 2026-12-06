(() => {
'use strict';
const $ = s => document.querySelector(s), R = (a, b) => a + Math.random() * (b - a), pickOf = a => a[Math.random() * a.length | 0];
const ITEMS = [['slipper','🩴'],['egg','🥚'],['tomato','🍅'],['ball','⚽'],['chair','🪑'],['camera','📷'],['axe','🪓'],['notebook','📓'],['drum','🥁'],['yoyo','🪀']];
const SEQ = ['camera','axe','notebook','drum','yoyo'];
const L = {
  dodge: ["Too slow.","Try again. I'm bored.","Your aim needs medical attention."],
  moh: ["By the way, Mohsin sent you here. Blame him.","You know who to blame.","Go ask Mohsin how to kill me.","I'm not the problem here."],
  idle: ["I'm getting bored.","Are you still trying?","Take your time.","This is taking forever."],
  hint: ["I wonder if there's a way to distract me...","Is that a can... nvm"]
};
const ACH = [
  ['nice','s','Nice Try!','Miss 10 attacks',()=>S.misses>=10],
  ['pro','s','Professional Miss','Miss 25 attacks',()=>S.misses>=25],
  ['bro','s',"Bro Can't Aim",'Miss 50 attacks',()=>S.misses>=50],
  ['anger','s','Anger Issues','Throw 20 objects',()=>S.throws>=20],
  ['waste','s','Waste of Resources','Throw 10 objects',()=>S.throws>=10],
  ['still','s','Still Trying?','Spend 5 minutes in the game',()=>S.secs>=300],
  ['cant','s',"Can't Touch This",'Stickman dodges 50 attacks',()=>S.dodges>=50],
  ['mission','s','Mission Failed Successfully','Attempt to leave the game',()=>false],
  ['help','s','You Need Help','Throw 100 objects',()=>S.throws>=100],
  ['wasted','s','YOU WASTED YOUR TIME TRYING TO DEFEAT ME.','Actually leave the game',()=>false],
  ['fame','f','THE UNBEATABLE ONE... DEFEATED!','Find his weakness.',()=>false]
];
const S = {throws:0, misses:0, dodges:0, candyHits:0, secs:0, seq:0, candy:false, score:0};
let saved = {}; try { saved = JSON.parse(localStorage.getItem('tuo_ach') || '{}'); } catch (e) {}
const man = $('#man'), fig = $('#fig'), bub = $('#bubble'), stage = $('#stage'), inv = $('#inv');
let busy = false, hold = 0, lastSay = 0, lastLine = '', lastAct = Date.now(), lastIdle = 0, x = .5, sound = false, bt, AC;

/* ---------- sound (off until toggled) ---------- */
function tone(f, d = .1, t = 'square', v = .05, s = 0) {
  if (!sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime + s;
    o.type = t; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(f * .5, n + d);
    g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + d);
    o.connect(g); g.connect(AC.destination); o.start(n); o.stop(n + d);
  } catch (e) {}
}

/* ---------- stickman ---------- */
const FREE = ['scratch','yawn','stretch','dance','eat','wave','faint','stagger'];
function pose(p) {
  [...fig.classList].filter(c => c.startsWith('p-') || c === 'free').forEach(c => fig.classList.remove(c));
  fig.classList.add('p-' + p); if (FREE.includes(p)) fig.classList.add('free');
}
function setX(v, dur, fast) {
  x = Math.max(.02, Math.min(.98, v));
  man.style.setProperty('--dur', dur + 's'); man.classList.toggle('fast', !!fast); man.style.setProperty('--x', x);
}
function say(t, ms = 2800, force) {
  const n = Date.now();
  if (!force && (busy || n - lastSay < 4500)) return false;
  lastSay = n; lastLine = t; bub.textContent = t; bub.style.setProperty('--bx', '0px'); bub.classList.add('on');
  const w = bub.offsetWidth, mr = man.getBoundingClientRect(), s = stage.getBoundingClientRect(), cx = mr.left + mr.width / 2;
  let d = 0; if (cx - w / 2 < s.left + 6) d = s.left + 6 - (cx - w / 2); else if (cx + w / 2 > s.right - 6) d = s.right - 6 - (cx + w / 2);
  bub.style.setProperty('--bx', d + 'px');
  clearTimeout(bt); bt = setTimeout(() => bub.classList.remove('on'), ms); return true;
}
const line = a => pickOf(a.filter(l => l !== lastLine));
function afterDodge() { const r = Math.random(); if (r < .16) say(line(L.dodge)); else if (r < .26) say(line(L.moh)); else if (r < .29) say(line(L.hint)); }
function wake() { if (fig.classList.contains('p-sleep')) { pose('hips'); man.classList.add('surp'); setTimeout(() => man.classList.remove('surp'), 700); } }

function auto() {
  setTimeout(auto, R(1800, 4200));
  if (busy || Date.now() < hold) return;
  if (Date.now() - lastAct > 30000) { if (!fig.classList.contains('p-sleep')) pose('sleep'); return; }
  if (fig.classList.contains('p-sleep')) return;
  const a = pickOf(['walk','walk','walk','cross','scratch','yawn','stretch','sit','dance','look','hips']);
  if (Math.random() < .07) say(line(L.moh));
  if (a === 'walk') {
    let nx = x + (Math.random() < .5 ? -1 : 1) * R(.2, .55); if (nx < .05 || nx > .95) nx = 1 - nx;
    const dur = Math.abs(nx - x) * 3.4 + .4; pose('walk'); setX(nx, dur); hold = Date.now() + dur * 1000;
    setTimeout(() => { if (!busy) pose('hips'); }, dur * 1000);
  } else {
    const len = a === 'sit' ? 4500 : a === 'dance' ? 3200 : 2200; pose(a === 'look' ? 'hips' : a); hold = Date.now() + len;
    if (a === 'look') { man.classList.add('surp'); setTimeout(() => man.classList.remove('surp'), 600); }
    setTimeout(() => { if (!busy && !fig.classList.contains('p-sleep')) pose('hips'); }, len);
  }
}

const DODGES = ['step','jump','duck','spin','casual'];
function dodge() {
  const kind = pickOf(DODGES); let dir = Math.random() < .5 ? 1 : -1;
  if (x + dir * .42 > .98 || x + dir * .42 < .02) dir = -dir;
  hold = Date.now() + 900; pose('hips');
  setX(x + dir * R(.28, .42), kind === 'casual' ? .16 : .11, true);
  DODGES.forEach(k => fig.classList.remove('d-' + k)); void fig.offsetWidth; fig.classList.add('d-' + kind);
  setTimeout(() => fig.classList.remove('d-' + kind), 520);
  S.misses++; S.dodges++; tone(900, .08, 'sine'); check(); afterDodge();
}

/* ---------- FX ---------- */
function burst(px, py, em, n) {
  for (let i = 0; i < n; i++) {
    const p = document.createElement('span'), a = R(0, 6.28), d = R(40, 110);
    p.className = 'part'; p.textContent = pickOf(em); p.style.cssText = `left:${px}px;top:${py}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px`;
    document.body.appendChild(p); setTimeout(() => p.remove(), 950);
  }
}
function ring(px, py) { const r = document.createElement('div'); r.className = 'fx'; r.style.left = px + 'px'; r.style.top = py + 'px'; document.body.appendChild(r); setTimeout(() => r.remove(), 650); }
const manPt = () => { const r = man.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height * .45}; };

/* ---------- throwing ---------- */
function fly(o) {
  const p = document.createElement('div'); p.className = 'proj'; p.textContent = o.e; document.body.appendChild(p);
  const t0 = performance.now(), tD = R(.42, .74); let dodged = false, hit = false;
  (function step(now) {
    const el = now - t0; let px, py, rot;
    if (o.toward) {
      const t = el / o.T; px = o.from.x + (o.to.x - o.from.x) * t; py = o.from.y + (o.to.y - o.from.y) * t - 280 * t * (1 - t); rot = t * 540;
      if (o.candy && t >= 1 && !hit) { hit = true; p.remove(); o.onHit(); return; }
      if (!o.candy && !dodged && t >= tD) { dodged = true; dodge(); }
      if (t > 1.9) { p.remove(); return; }
    } else {
      px = o.from.x + o.v.x * el; py = o.from.y + o.v.y * el + .0007 * el * el; rot = el * .6;
      if (el > 1500 || px < -50 || px > innerWidth + 50 || py > innerHeight + 50) { p.remove(); return; }
    }
    p.style.transform = `translate(${px - 18}px,${py - 18}px) rotate(${rot}deg)`; requestAnimationFrame(step);
  })(t0);
}

function launch(id, em, fx, fy, vx, vy, speed) {
  lastAct = Date.now(); wake();
  const tg = manPt(), dx = tg.x - fx, dy = tg.y - fy, dist = Math.hypot(dx, dy) || 1;
  const toward = speed < .35 ? true : (vx * dx + vy * dy) / (speed * dist) > Math.cos(.65), candy = id === 'candy';
  const v = {x: vx * 1.1, y: vy * 1.1};
  if (candy && !toward) { fly({e: em, from: {x: fx, y: fy}, toward: false, v}); tone(300, .15, 'triangle'); return false; }
  S.throws++; tone(500, .12, 'triangle');
  const T = candy ? 780 : R(520, 680);
  if (!toward) { fly({e: em, from: {x: fx, y: fy}, toward: false, v}); check(); return true; }
  if (candy) { candyThrow(); fly({e: em, from: {x: fx, y: fy}, to: tg, toward: true, candy: true, T, onHit: candyHit}); return true; }
  if (!S.candy) {
    if (id === SEQ[S.seq]) {
      S.seq++; setTimeout(() => { const m = manPt(); ring(m.x, m.y); man.classList.add('blink'); setTimeout(() => man.classList.remove('blink'), 520); }, T);
      if (S.seq === SEQ.length) setTimeout(unlockCandy, T + 700);
    } else S.seq = id === SEQ[0] ? 1 : 0;
  }
  fly({e: em, from: {x: fx, y: fy}, to: tg, toward: true, T}); check(); return true;
}

/* ---------- candy ---------- */
function unlockCandy() {
  S.candy = true; $('#flash').classList.remove('on'); void $('#flash').offsetWidth; $('#flash').classList.add('on');
  const m = $('#seqmsg'); m.textContent = 'YOU SUMMONED THE CANDY!'; m.classList.remove('on'); void m.offsetWidth; m.classList.add('on');
  const b = document.createElement('button'); b.className = 'slot candy'; b.dataset.id = 'candy'; b.textContent = '🍬'; inv.appendChild(b); b.scrollIntoView({inline: 'end', behavior: 'smooth'});
  const mp = manPt(); burst(mp.x, mp.y, ['✨','🍬','⭐'], 16); [523, 659, 784, 1047].forEach((f, i) => tone(f, .25, 'sine', .06, i * .12));
}
function candyThrow() {
  S.candy = false; S.seq = 0; const c = inv.querySelector('.candy'); if (c) c.remove();
  busy = true; inv.classList.add('locked'); pose('hips'); man.classList.add('surp'); say('Wait... is that candy?', 1700, true);
}
function candyHit() {
  man.classList.remove('surp'); pose('eat'); const mp = manPt();
  burst(mp.x, mp.y, ['🍬','✨','💖'], 14); S.score += 1000; S.candyHits++;
  const sv = $('#scoreVal'); sv.textContent = S.score; sv.classList.remove('pop'); void sv.offsetWidth; sv.classList.add('pop');
  const pl = document.createElement('div'); pl.className = 'plus'; pl.textContent = '+1000'; pl.style.cssText = `left:${mp.x - 30}px;top:${mp.y - 60}px`; document.body.appendChild(pl); setTimeout(() => pl.remove(), 1250);
  const T = (ms, f) => setTimeout(f, ms);
  [[0,'For me?'],[1400,"Ow! I'm eating!"],[2800,'Can you wait?!'],[4200,'LET ME FINISH MY CANDY!'],[5600,'WHAT IS WRONG WITH YOU?!'],[7000,'Just one more bite...']]
    .forEach(([ms, t]) => T(ms, () => { say(t, 1300, true); tone(400 + ms / 20, .12, 'square'); }));
  T(8400, () => pose('stagger'));
  T(9400, () => { pose('faint'); tone(300, .7, 'sawtooth', .07); unlock('fame'); say('YOU USED CANDY AGAINST ME?!', 3400, true); });
  T(13200, () => { pose('sit'); man.classList.add('surp'); });
  T(14200, () => { man.classList.remove('surp'); pose('hips'); busy = false; inv.classList.remove('locked'); lastAct = Date.now(); hold = 0; });
}

/* ---------- achievements ---------- */
function unlock(id) {
  if (saved[id]) return; saved[id] = 1; try { localStorage.setItem('tuo_ach', JSON.stringify(saved)); } catch (e) {}
  const a = ACH.find(a => a[0] === id), t = document.createElement('div'); t.className = 'toast'; t.textContent = '🏆 ' + a[2]; $('#toasts').appendChild(t); setTimeout(() => t.remove(), 4000);
  tone(880, .2, 'sine', .06); tone(1320, .3, 'sine', .06, .12);
}
function check() { ACH.forEach(a => { if (a[4]()) unlock(a[0]); }); }
function achPanel() {
  const row = a => `<div class="ach ${saved[a[0]] ? 'got' : ''}"><span>${saved[a[0]] ? '🏆' : '🔒'}</span><div>${a[2]}<small>${a[3]}</small></div></div>`;
  modal(`<h2>Achievements</h2><h3>Hall of Fame</h3>${ACH.filter(a => a[1] === 'f').map(row).join('')}<h3>Hall of Shame</h3>${ACH.filter(a => a[1] === 's').map(row).join('')}<div class="row"><button data-a="stay">Close</button></div>`);
}

/* ---------- modal / exit ---------- */
function modal(h) { $('#modalCard').innerHTML = h; $('#modal').classList.remove('hidden'); }
function exitStep(n) {
  unlock('mission');
  modal(`<h2>${['Leaving already? We just started!',"You haven't even managed to hit me properly."][n]}</h2><div class="row"><button data-a="stay">Stay</button><button data-a="leave" data-n="${n}">Leave</button></div>`);
}
$('#modal').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  $('#modal').classList.add('hidden');
  if (b.dataset.a === 'leave') {
    if (b.dataset.n === '0') return exitStep(1);
    busy = true; pose('wave'); say('Finally. Some peace and quiet.', 3200, true); unlock('wasted');
    setTimeout(() => { $('#bye').classList.remove('hidden'); try { window.close(); } catch (e) {} }, 3300);
  }
});
$('#again').onclick = () => { $('#bye').classList.add('hidden'); busy = false; pose('hips'); lastAct = Date.now(); };

/* ---------- HUD ---------- */
$('#bAch').onclick = achPanel;
$('#bExit').onclick = () => exitStep(0);
$('#bSnd').onclick = e => { sound = !sound; e.target.textContent = sound ? '🔊' : '🔇'; tone(600, .1, 'sine'); };
const fsb = $('#bFs'), de = document.documentElement;
if (!(de.requestFullscreen || de.webkitRequestFullscreen)) fsb.style.display = 'none';
fsb.onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : (de.requestFullscreen || de.webkitRequestFullscreen).call(de); } catch (e) {} };

/* ---------- inventory & drag ---------- */
ITEMS.forEach(([id, em]) => { const b = document.createElement('button'); b.className = 'slot'; b.dataset.id = id; b.textContent = em; inv.appendChild(b); });
let drag = null;
inv.addEventListener('pointerdown', e => {
  const s = e.target.closest('.slot'); if (!s || busy) return; lastAct = Date.now(); wake();
  drag = {s, id: s.dataset.id, em: s.textContent, x0: e.clientX, y0: e.clientY, pid: e.pointerId, on: false, h: []};
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pid) return;
  const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
  if (!drag.on) {
    if (dy < -10 && Math.abs(dy) > Math.abs(dx) * .8) { drag.on = true; drag.g = document.createElement('div'); drag.g.className = 'ghost'; drag.g.textContent = drag.em; document.body.appendChild(drag.g); drag.s.style.opacity = .35; }
    else return;
  }
  e.preventDefault(); drag.h.push({x: e.clientX, y: e.clientY, t: performance.now()}); if (drag.h.length > 12) drag.h.shift();
  drag.g.style.transform = `translate(${e.clientX - 24}px,${e.clientY - 70}px)`;
}, {passive: false});
function endDrag(e, cancel) {
  if (!drag || (e && e.pointerId !== drag.pid)) return;
  const d = drag; drag = null; if (!d.on) return;
  d.g.remove(); d.s.style.opacity = '';
  const h = d.h, last = h[h.length - 1]; if (cancel || !last) return;
  const old = h.find(p => last.t - p.t <= 110) || h[0], dt = Math.max(last.t - old.t, 16);
  let vx = (last.x - old.x) / dt, vy = (last.y - old.y) / dt, sp = Math.hypot(vx, vy);
  if (sp > 3) { vx *= 3 / sp; vy *= 3 / sp; sp = 3; }
  const fx = last.x, fy = last.y - 46;
  if (last.y > inv.getBoundingClientRect().top - 6) return;
  launch(d.id, d.em, fx, fy, vx, vy, sp);
}
addEventListener('pointerup', e => endDrag(e, false));
addEventListener('pointercancel', e => endDrag(e, true));

/* ---------- boot ---------- */
setX(.5, 0); pose('hips');
setInterval(() => {
  if (document.hidden) return; S.secs++; check();
  const idle = Date.now() - lastAct;
  if (!busy && idle > 11000 && idle < 30000 && Date.now() - lastIdle > 15000 && Math.random() < .25) { lastIdle = Date.now(); say(line(L.idle)); }
}, 1000);
setTimeout(auto, 2500);
})();
