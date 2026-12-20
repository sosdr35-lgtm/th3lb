/* FOX NINJA — endless rooftop runner rendered in 10 visual styles */
(() => {
'use strict';
let W = 800; const H = 450, PX = 150;
const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const screenEl = document.getElementById('screen'), chip = document.getElementById('chip');
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const store = {
  get(k, d) { try { const v = localStorage.getItem('fox_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('fox_' + k, JSON.stringify(v)); } catch (e) {} }
};

/* ---------- audio ---------- */
let AC = null, muted = store.get('mute', false);
function tone(f1, f2, dur, type = 'square', vol = .06, delay = 0) {
  if (muted) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  } catch (e) {}
}
const sfx = {
  jump: () => tone(300, 700, .16), jump2: () => tone(450, 950, .14, 'triangle', .07),
  coin: () => { tone(880, 1320, .08, 'square', .05); tone(1320, 1760, .1, 'square', .05, .07); },
  hit: () => tone(220, 50, .35, 'sawtooth', .09), dash: () => tone(900, 200, .22, 'sawtooth', .05),
  kill: () => tone(500, 120, .18, 'square', .07), over: () => { tone(400, 100, .6, 'sawtooth', .08); tone(200, 60, .8, 'triangle', .08, .3); },
  slam: () => { tone(110, 35, .7, 'sawtooth', .16); tone(800, 100, .25, 'square', .05); }, thunder: () => tone(90, 30, 1.2, 'sawtooth', .1),
  start: () => { tone(500, 800, .1); tone(800, 1200, .15, 'square', .06, .1); }
};

/* ---------- state ---------- */
let si = store.get('style', 2), st = STYLES[si];
const imgs = {};
STYLES.forEach(s => { const i = new Image(); i.src = 'assets/' + s.bg; imgs[s.id] = i; });
let snap = null, wipe = 1, auto = false, autoT = 0, chipT = 0, rainD = [], flies = [];
const G = { mode: 'menu', mt: 0, sp: 240, combo: 0, comboT: 0, freeze: 0, t: 0, dist: 0, speed: 160, score: 0, coins: 0, hearts: 3, roof: 0, time: 0, best: store.get('best', 0), anim: 0, shake: 0, flash: 0, overT: 0, pT: 0 };
const P = { sq: 1, hold: false, y: 340, prevY: 340, vy: 0, onGround: true, jumps: 0, coyote: 0, inv: 0, dash: 0, dashCd: 0 };
let plats = [], coinsA = [], crates = [], guards = [], stars = [], parts = [], debris = [], roofCount = 0;

function resetWorld(calm) {
  plats = []; coinsA = []; crates = []; guards = []; stars = []; parts = []; debris = []; roofCount = 0;
  genPlat(null, true);
  while (plats[plats.length - 1].x + plats[plats.length - 1].w < W + 300) genPlat(plats[plats.length - 1], calm);
  Object.assign(P, { y: plats[0].y, prevY: plats[0].y, vy: 0, onGround: true, jumps: 0, coyote: 0, inv: 0, dash: 0, dashCd: 0 });
}
function genPlat(prev, calm) {
  const first = !prev, easy = first || roofCount < 2;
  const gap = first ? 0 : calm ? 0 : rnd(55, 75 + clamp((G.speed - 240) * .35, 0, 60));
  const w = first ? 700 : rnd(230, 420);
  const x = first ? -40 : prev.x + prev.w + gap;
  const y = first ? 340 : clamp(prev.y + (calm ? 0 : rnd(-36, 36)), 280, 385);
  const p = { x, y, w, id: ++roofCount, passed: false };
  plats.push(p);
  if (calm || easy) {
    if (!first && !calm) for (let i = 0; i < 4; i++) coinsA.push({ x: x + 40 + i * 28, y: y - 34, ph: i });
    return;
  }
  let lastObs = x + 40;
  const lvl = Math.min(8, p.id / 6);
  if (prev && gap > 0) for (let i = 0; i < 4; i++) { const t = i / 3; coinsA.push({ x: prev.x + prev.w - 10 + t * (gap + 30), y: Math.min(prev.y, y) - 38 - Math.sin(t * Math.PI) * 70, ph: i }); }
  let cx = x + rnd(70, 110);
  while (cx < x + w - 70) {
    const r = Math.random();
    if (r < .38 + lvl * .02) { crates.push({ x: cx, y }); arc(cx + 14, y - 30, 62); cx += rnd(140, 190); }
    else if (r < .62 + lvl * .02) { guards.push({ x: cx, y, vx: -30, dead: false, ph: Math.random() * 6 }); arc(cx, y - 40, 66); cx += rnd(150, 200); }
    else if (r < .78 + lvl * .02) { stars.push({ x: cx, y: y - rnd(48, 80), rot: 0 }); cx += rnd(110, 160); }
    else { for (let i = 0; i < 5; i++) coinsA.push({ x: cx + i * 26, y: y - 32, ph: i }); cx += rnd(150, 200); }
  }
}
function arc(cx, y, span) { for (let i = 0; i < 5; i++) { const t = i / 4; coinsA.push({ x: cx - span / 2 + t * span, y: y - 32 - Math.sin(t * Math.PI) * 38, ph: i }); } }

function fit() { W = innerWidth > 0 && innerHeight > 0 ? clamp(Math.round(H * innerWidth / innerHeight), 640, 1000) : 800; cv.width = Math.round(W * st.s); cv.height = Math.round(H * st.s); }
/* ---------- style ---------- */
function applyStyle(i, animate) {
  if (animate && cv.width > 0) { snap = document.createElement('canvas'); snap.width = cv.width; snap.height = cv.height; snap.getContext('2d').drawImage(cv, 0, 0); wipe = 0; }
  si = (i + STYLES.length) % STYLES.length; st = STYLES[si]; store.set('style', si);
  fit();
  cv.style.imageRendering = st.s < .6 ? 'pixelated' : 'auto';
  screenEl.className = 'screen ' + (st.cls || '');
  document.documentElement.style.setProperty('--glow', st.ui);
  document.querySelectorAll('#list li').forEach((li, k) => li.classList.toggle('on', k === si));
  chip.textContent = (si + 1) + ' · ' + st.name.toUpperCase(); chip.classList.add('show'); chipT = 1.6;
  rainD = []; if (st.rain) for (let k = 0; k < 110; k++) rainD.push({ x: rnd(0, W), y: rnd(0, H), l: rnd(10, 22) });
  flies = []; if (st.fire) for (let k = 0; k < 22; k++) flies.push({ x: rnd(0, W), y: rnd(40, 330), ph: rnd(0, 6), s: rnd(8, 22) });
}
const col = k => st.pal[k] || '#f0f';

/* ---------- drawing primitives ---------- */
let sil = false;
function grad(c, b) {
  if (c.length !== 7) return c;
  const n = parseInt(c.slice(1), 16), l = f => 'rgb(' + [16, 8, 0].map(a => Math.min(255, Math.round(((n >> a) & 255) * f))).join(',') + ')';
  const g = ctx.createLinearGradient(0, b[1], 0, b[1] + (b[3] || 1)); g.addColorStop(0, l(1.25)); g.addColorStop(1, l(.66)); return g;
}
function fillStroke(k, b) {
  if (sil) { ctx.fillStyle = '#06030d'; ctx.fill(); return; }
  if (st.neon) {
    const c = NEON[k] || '#fff';
    ctx.save(); ctx.globalAlpha = .16; ctx.fillStyle = c; ctx.fill(); ctx.restore();
    ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.shadowColor = c; ctx.shadowBlur = 12; ctx.lineJoin = 'round'; ctx.stroke(); ctx.shadowBlur = 0; return;
  }
  ctx.fillStyle = st.shadow && b ? grad(col(k), b) : col(k); ctx.fill();
  if (st.vox && b) { ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(b[0], b[1], b[2], Math.max(3, b[3] * .18)); ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(b[0], b[1] + b[3] * .78, b[2], b[3]); ctx.restore(); }
  if (st.outline > 0) { ctx.lineWidth = st.outline; ctx.strokeStyle = col('line'); ctx.lineJoin = 'round'; ctx.stroke(); }
}
function R(x, y, w, h, k, r = 0) {
  ctx.beginPath();
  if (r && !st.blocky && ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  fillStroke(k, [x, y, w, h]);
}
function E(cx, cy, rx, ry, k, rot = 0) {
  ctx.beginPath();
  if (st.blocky) ctx.rect(cx - rx, cy - ry, rx * 2, ry * 2); else ctx.ellipse(cx, cy, rx, ry, rot, 0, 6.2832);
  fillStroke(k, [cx - rx, cy - ry, rx * 2, ry * 2]);
}
function PL(pts, k) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath();
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
  fillStroke(k, [x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0]);
}
function T(s, x, y, size, k, al = 'left') {
  ctx.font = 'bold ' + size + 'px ' + st.font; ctx.textAlign = al; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  if (!st.neon) { ctx.lineWidth = Math.max(st.s < .6 ? 4 : 2, size * .2); ctx.strokeStyle = col('textLine'); ctx.strokeText(s, x, y); }
  else { ctx.shadowColor = NEON[k] || '#fff'; ctx.shadowBlur = 10; }
  ctx.fillStyle = col(k); ctx.fillText(s, x, y); ctx.shadowBlur = 0;
}
function heart(x, y, sz, k) {
  ctx.beginPath(); ctx.moveTo(x, y + sz * .35);
  ctx.bezierCurveTo(x - sz, y - sz * .4, x - sz * .4, y - sz * .9, x, y - sz * .35);
  ctx.bezierCurveTo(x + sz * .4, y - sz * .9, x + sz, y - sz * .4, x, y + sz * .35);
  if (k) fillStroke(k, null); else { ctx.lineWidth = Math.max(2, st.outline || 2); ctx.strokeStyle = col('heart'); ctx.stroke(); }
}
function dump(x, y, sc, k = 'gold') { E(x, y, 7 * sc, 6 * sc, k); PL([[x - 2 * sc, y - 5 * sc], [x, y - 9 * sc], [x + 2 * sc, y - 5 * sc]], k); }

/* ---------- fox ---------- */
function drawFox(x = PX, y = P.y, sc = 1.25, silh = false, tt = G.anim) {
  const t = tt, air = !P.onGround && !silh, sw = air ? 0 : Math.sin(t * 16) * 8, bob = air ? 0 : Math.abs(Math.sin(t * 16)) * 2, Q = silh ? 1 : P.sq;
  sil = silh; ctx.save(); ctx.translate(x, y); ctx.scale(sc * (1 + (1 - Q) * .6), sc * Q);
  if (!silh && P.inv > 0 && Math.floor(G.t * 20) % 2) ctx.globalAlpha = .4;
  if (P.dash > 0 && !silh) { ctx.globalAlpha *= .5; for (let i = 1; i < 4; i++) { ctx.save(); ctx.translate(-i * 14, 0); ctx.globalAlpha *= .6; E(0, -30, 10, 18, 'scarf'); ctx.restore(); } ctx.globalAlpha = 1; }
  ctx.save(); ctx.translate(-8, -26 - bob); ctx.rotate(.45 + Math.sin(t * 9) * .14); E(-18, 0, 22, 10, 'fur'); E(-36, -1, 9, 8, 'white'); ctx.restore();
  const lx1 = air ? -9 : -7 + sw, lx2 = air ? 1 : 1 - sw, lh = air ? 12 : 18;
  R(lx1, -18, 7, lh, 'suit2'); R(lx2, -18, 7, lh, 'suit2');
  R(lx1, air ? -8 : -4, 9, 4, 'line'); R(lx2, air ? -10 : -4, 9, 4, 'line');
  R(-9, -38 - bob, 18, 22, 'suit', 5); R(-9, -25 - bob, 18, 3, 'scarf');
  const w = i => Math.sin(t * 12 - i * .9) * 3;
  PL([[-2, -40 - bob], [-14, -38 + w(1) - bob], [-30, -42 + w(2) - bob], [-46, -37 + w(3) - bob], [-30, -34 + w(2) - bob], [-14, -33 + w(1) - bob], [0, -34 - bob]], 'scarf');
  E(12, -30 - bob, 5, 4, 'suit'); dump(21, -32 - bob, 1, 'gold');
  PL([[-8, -54 - bob], [-6, -68 - bob], [3, -57 - bob]], 'fur'); PL([[2, -57 - bob], [11, -68 - bob], [13, -53 - bob]], 'fur');
  E(3, -49 - bob, 13, 11, 'fur'); E(9, -44 - bob, 7, 5, 'white'); E(-2, -43 - bob, 5, 3.5, 'white');
  E(16, -46 - bob, 1.8, 1.4, 'line'); E(8, -51 - bob, 1.8, 2.6, 'line');
  R(-10, -55 - bob, 26, 4.5, 'band');
  PL([[-10, -54 - bob], [-22, -52 + w(1) - bob], [-18, -48 - bob]], 'band');
  if (silh) { ctx.fillStyle = '#ffd060'; ctx.shadowColor = '#ff9a20'; ctx.shadowBlur = 14; ctx.fillRect(14.2, -47.6, 4, 3); ctx.fillRect(6.2, -53.8, 3, 5); ctx.shadowBlur = 0; }
  ctx.restore(); sil = false;
}

/* ---------- world drawing ---------- */
function drawBG() {
  const im = imgs[st.id], tw = 512 * H / 640;
  if (im.complete && im.naturalWidth) {
    const o = G.dist * st.par, n0 = Math.floor(o / tw), fr = o - n0 * tw;
    for (let i = 0, x = -fr; x < W; i++, x += tw) {
      if ((n0 + i) & 1) { ctx.save(); ctx.translate(x + tw, 0); ctx.scale(-1, 1); ctx.drawImage(im, 0, 0, tw + 1, H); ctx.restore(); }
      else ctx.drawImage(im, x, 0, tw + 1, H);
    }
  } else { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a1a55'); g.addColorStop(1, '#ff9a5a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  if (st.shadow) skyline(G.dist, 1);
}
function drawPlat(p) {
  if (p.x > W || p.x + p.w < 0) return;
  const x0 = Math.max(p.x, -20), x1 = Math.min(p.x + p.w, W + 20);
  if (st.neon) {
    const c = NEON.roofLine; ctx.strokeStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 10; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x, H + 5); ctx.lineTo(p.x, p.y); ctx.lineTo(p.x + p.w, p.y); ctx.lineTo(p.x + p.w, H + 5); ctx.stroke();
    ctx.strokeStyle = NEON.roofTop; ctx.shadowColor = NEON.roofTop; for (let y = p.y + 20; y < H; y += 24) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); }
    ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(4,2,14,.85)'; ctx.fillRect(p.x, p.y + 1, p.w, H); return;
  }
  ctx.fillStyle = col('roofSide'); ctx.fillRect(p.x, p.y + 12, p.w, H);
  ctx.fillStyle = col('roofTop'); ctx.fillRect(p.x, p.y, p.w, 14);
  ctx.strokeStyle = col('roofLine'); ctx.lineWidth = st.s < .6 ? 3 : 1.6;
  const step = st.s < .6 ? 24 : 22;
  for (let row = 0, y = p.y + 14; y < H + 10 && row < 14; row++, y += 16) {
    const off = row % 2 ? step / 2 : 0;
    ctx.beginPath();
    for (let x = p.x + off; x < x1 + step; x += step) { if (x + step < x0) continue; ctx.moveTo(x, y); ctx.arc(x + step / 2 - 0, y, step / 2, Math.PI, 0, true); }
    ctx.stroke();
  }
  ctx.fillStyle = col('roofLine'); ctx.fillRect(p.x, p.y, p.w, st.s < .6 ? 4 : 2.2);
  for (let x = p.x + 16; x < p.x + p.w - 8; x += 44) ctx.fillRect(x, p.y - 7, 3, 7);
  if (st.shadow) { const g = ctx.createLinearGradient(0, p.y, 0, H); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(.12, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.6)'); ctx.fillStyle = g; ctx.fillRect(p.x, p.y, p.w, H); ctx.fillStyle = 'rgba(190,215,255,.35)'; ctx.fillRect(p.x, p.y, p.w, 1.5); }
}
function drawEntities() {
  const tt = G.t;
  coinsA.forEach(c => { if (c.x < -20 || c.x > W + 20) return; const yb = c.y + Math.sin(tt * 5 + c.ph) * 2.5; dump(c.x, yb, 1.05, 'gold'); });
  crates.forEach(c => { R(c.x, c.y - 34, 34, 34, 'crate'); R(c.x + 3, c.y - 31, 28, 3, 'crate2'); R(c.x + 3, c.y - 6, 28, 3, 'crate2'); R(c.x + 15, c.y - 31, 4, 28, 'crate2'); });
  guards.forEach(g => {
    if (g.dead) return; const b = Math.abs(Math.sin(tt * 8 + g.ph)) * 2;
    ctx.save(); ctx.translate(g.x, g.y); ctx.scale(1.15, 1.15);
    R(-8, -14, 6, 14, 'enemy2'); R(2, -14, 6, 14, 'enemy2'); R(-10, -36 - b, 20, 24, 'enemy', 4); E(0, -43 - b, 9, 9, 'enemy2'); R(-8, -46 - b, 16, 5, 'white'); E(-3, -44 - b, 1.2, 1.4, 'line'); E(3, -44 - b, 1.2, 1.4, 'line');
    R(-16, -32 - b, 7, 3, 'star'); ctx.restore();
  });
  stars.forEach(s => {
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot); const pts = [];
    for (let i = 0; i < 8; i++) { const r = i % 2 ? 5 : 15, a = i * Math.PI / 4; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    PL(pts, 'star'); ctx.restore();
  });
  debris.forEach(d => { ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot); R(-d.w / 2, -d.h / 2, d.w, d.h, d.k); ctx.restore(); });
}
function drawParts() {
  parts.forEach(p => {
    const a = clamp(p.life / p.max, 0, 1); ctx.globalAlpha = a; ctx.fillStyle = st.neon ? (NEON[p.k] || '#fff') : col(p.k);
    if (st.cubes && p.cube) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.r, -p.r, p.r * 2, p.r * 2); ctx.restore(); }
    else if (st.blocky) ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.3); ctx.fill(); }
  });
  ctx.globalAlpha = 1;
}
function burst(x, y, n, k, spd = 140, cube = false) {
  for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), s = rnd(.3, 1) * spd; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: rnd(.3, .7), max: .7, r: rnd(1.5, 3.5), k, cube: cube || st.cubes, rot: rnd(0, 6), vr: rnd(-6, 6) }); }
}
function fx() {
  if (G.mode === 'play' && (G.sp > 300 || P.dash > 0)) {
    ctx.strokeStyle = 'rgba(255,255,255,' + (P.dash > 0 ? .35 : .12) + ')'; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i < 14; i++) { const x = ((i * 211 - G.dist * (1.4 + i % 3 * .4)) % (W + 200) + W + 200) % (W + 200) - 100, y = i * 67 % H; ctx.moveTo(x, y); ctx.lineTo(x + 40 + i % 4 * 30, y); }
    ctx.stroke();
  }
  if (st.glowC) {
    const gx = PX + 21, gy = P.y - 32, g = ctx.createRadialGradient(gx, gy, 2, gx, gy, st.glowR);
    g.addColorStop(0, st.glowC); g.addColorStop(1, 'rgba(255,160,60,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  if (st.fire) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; flies.forEach(f => { const x = (f.x - G.dist * .05 * (f.s / 15) + Math.sin(G.t + f.ph) * 12 + W * 4) % W, y = f.y + Math.sin(G.t * 1.3 + f.ph) * 14; ctx.fillStyle = 'rgba(255,200,100,.8)'; ctx.fillRect(x, y, 3, 3); ctx.fillStyle = 'rgba(255,160,60,.18)'; ctx.fillRect(x - 3, y - 3, 9, 9); }); ctx.restore(); }
  if (st.rain) { ctx.strokeStyle = 'rgba(190,210,235,.4)'; ctx.lineWidth = 1; ctx.beginPath(); rainD.forEach(d => { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 3, d.y + d.l); }); ctx.stroke(); }
  if (st.vig) { const g = ctx.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + st.vig + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  if (G.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (G.flash * .6) + ')'; ctx.fillRect(0, 0, W, H); }
}

/* ---------- HUD ---------- */
const pad = (n, l) => String(Math.floor(n)).padStart(l, '0');
function hearts(x, y, sz, gap) { for (let i = 0; i < 3; i++) heart(x + i * gap, y, sz, i < G.hearts ? 'heart' : null); }
function hud0() {
  const sc = pad(G.score, 6), goal = Math.ceil((Math.max(1, G.roof + 1)) / 20) * 20;
  if (st.hud === '8bit') {
    T('SCORE', 10, 22, 14, 'text'); T(sc, 10, 40, 14, 'text'); T('ROOF', W / 2, 22, 14, 'text', 'center'); T(String(G.roof), W / 2, 40, 14, 'text', 'center');
    T('TIME', W - 10, 22, 14, 'text', 'right'); T(pad(G.time, 3), W - 10, 40, 14, 'text', 'right'); hearts(24, 64, 9, 24);
  } else if (st.hud === 'lcd') {
    hearts(20, 24, 10, 26); dump(W - 60, 22, 1.2, 'white'); T('×' + G.coins, W - 14, 30, 22, 'text', 'right');
  } else if (st.hud === 'strategy') {
    R(8, 8, W - 16, 38, 'roofSide', 10); heart(34, 28, 11, 'heart'); T(String(G.hearts), 52, 35, 20, 'text');
    dump(150, 28, 1.3, 'gold'); T(String(G.coins * 10), 168, 35, 20, 'text'); R(250, 16, 22, 22, 'band', 4); T(G.roof + '/' + goal, 280, 35, 20, 'text');
    T(sc, W / 2, 80, 28, 'text', 'center');
  } else {
    T(sc, W / 2, 46, 32, 'text', 'center'); hearts(26, 30, 11, 28); dump(W - 70, 28, 1.3, 'gold'); T('×' + G.coins, W - 16, 36, 22, 'text', 'right'); T('ROOF ' + G.roof, 12, 70, 14, 'hudDim');
  }
}
function hud() { hud0(); if (G.combo > 2 && st.hud !== 'strategy') T('COMBO ' + G.combo + '  ×' + (1 + (G.combo / 6 | 0)), W / 2, 74, 15, 'hudDim', 'center'); }
function overlay(a) { if (st.id === 'lcd') return; ctx.fillStyle = 'rgba(0,0,0,' + a + ')'; ctx.fillRect(0, 0, W, H); }

/* ---------- update ---------- */
function shift(dx) { plats.forEach(p => p.x -= dx); coinsA.forEach(c => c.x -= dx); crates.forEach(c => c.x -= dx); guards.forEach(c => c.x -= dx); stars.forEach(c => c.x -= dx); debris.forEach(c => c.x -= dx); }
function hurt() {
  if (P.inv > 0 || P.dash > 0 || G.mode !== 'play') return;
  G.hearts--; P.inv = 1.6; G.shake = .4; G.flash = .6; G.sp *= .55; G.freeze = .09; G.combo = 0; sfx.hit(); burst(PX, P.y - 30, 14, 'scarf', 160);
  if (G.hearts <= 0) { G.mode = 'over'; G.overT = G.t; sfx.over(); if (G.score > G.best) { G.best = Math.floor(G.score); store.set('best', G.best); } }
}
function jump() {
  if (AC && AC.state === 'suspended') AC.resume();
  if (G.mode === 'menu') { if (G.mt < 3) G.mt = 3; else if (G.mt > 3.6) start(); return; }
  if (G.mode === 'over') { if (G.t - G.overT > .6) start(); return; }
  if (G.mode !== 'play') return;
  P.hold = true;
  if (P.onGround || P.coyote > 0) { P.vy = -650; P.onGround = false; P.coyote = 0; P.jumps = 1; P.sq = 1.28; sfx.jump(); burst(PX, P.y, 6, 'white', 70); }
  else if (P.jumps < 2) { P.vy = -590; P.jumps = 2; P.sq = 1.2; sfx.jump2(); burst(PX, P.y - 10, 8, 'gold', 90); }
}
function dash() {
  if (G.mode !== 'play' || P.dashCd > 0) return;
  P.dash = .3; P.dashCd = .9; P.inv = Math.max(P.inv, .3); sfx.dash(); burst(PX - 10, P.y - 25, 10, 'white', 120);
}
function start() {
  Object.assign(G, { mode: 'play', dist: 0, speed: 240, sp: 240, combo: 0, comboT: 0, freeze: 0, score: 0, coins: 0, hearts: 3, roof: 0, time: 0, shake: 0, flash: 0 }); resetWorld(false);
  P.inv = 1; sfx.start();
}
function gain(n) { G.combo++; G.comboT = 2.2; G.score += n * (1 + (G.combo / 6 | 0)); }
function shatter(x, y, k, n, spd) { for (let i = 0; i < n; i++) debris.push({ x: x + rnd(-8, 8), y: y + rnd(-8, 8), vx: rnd(.2, 1) * spd, vy: -rnd(.3, 1) * spd * 1.2, rot: rnd(0, 6), vr: rnd(-12, 12), w: rnd(5, 11), h: rnd(4, 9), k, life: 3 }); }
function update(dt) {
  G.t += dt; G.anim += dt * (G.mode === 'over' ? 0 : 1);
  if (G.mode === 'menu') { const o = G.mt; G.mt += dt; if (o < 1.5 && G.mt >= 1.5) sfx.thunder(); if (o < 3 && G.mt >= 3) sfx.slam(); }
  if (G.shake > 0) G.shake -= dt; if (G.flash > 0) G.flash -= dt * 2; if (chipT > 0) { chipT -= dt; if (chipT <= 0) chip.classList.remove('show'); }
  if (G.freeze > 0) { G.freeze -= dt; return; }
  if (auto && G.mode !== 'pause') { autoT += dt; if (autoT > 8) { autoT = 0; applyStyle(si + 1, true); } }
  if (st.rain && G.mode === 'play' && Math.random() < dt * .1) { G.flash = .45; sfx.thunder(); }
  rainD.forEach(d => { d.y += 700 * dt; d.x -= 90 * dt; if (d.y > H) { d.y = -20; d.x = rnd(0, W + 80); } });
  parts.forEach(p => { p.x += p.vx * dt - 60 * dt; p.y += p.vy * dt; p.vy += 380 * dt; p.life -= dt; p.rot += (p.vr || 0) * dt; }); parts = parts.filter(p => p.life > 0);
  if (G.mode === 'pause' || G.mode === 'over') return;
  const play = G.mode === 'play';
  const tgt = play ? 240 + Math.min(190, G.dist * .012) : 150;
  G.sp += (tgt - G.sp) * Math.min(1, dt * (G.sp < tgt ? 1.4 : 6)); G.speed = G.sp;
  const sp = G.speed + (P.dash > 0 ? 320 : 0), dx = sp * dt;
  shift(dx); G.dist += dx;
  while (plats[0] && plats[0].x + plats[0].w < -60) plats.shift();
  coinsA = coinsA.filter(c => c.x > -30); crates = crates.filter(c => c.x > -50); guards = guards.filter(g => g.x > -50 && !g.dead); stars = stars.filter(s => s.x > -50);
  while (plats[plats.length - 1].x + plats[plats.length - 1].w < W + 260) genPlat(plats[plats.length - 1], !play);
  guards.forEach(g => g.x += g.vx * dt); stars.forEach(s => { s.x -= 70 * dt; s.rot += 12 * dt; });
  debris.forEach(d => {
    d.vy += 1500 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt; d.life -= dt;
    const q = plats.find(q => d.x > q.x && d.x < q.x + q.w && d.y + d.h / 2 >= q.y && d.y - d.vy * dt + d.h / 2 <= q.y + 4);
    if (q && d.vy > 0) { d.y = q.y - d.h / 2; d.vy *= -.38; d.vx *= .72; d.vr *= .6; if (Math.abs(d.vy) < 35) d.vy = 0; }
  });
  debris = debris.filter(d => d.life > 0 && d.x > -40 && d.y < H + 60);
  P.prevY = P.y; P.dash = Math.max(0, P.dash - dt); P.dashCd = Math.max(0, P.dashCd - dt); P.inv = Math.max(0, P.inv - dt); P.coyote = Math.max(0, P.coyote - dt);
  P.sq += ((P.onGround ? 1 : clamp(1 + Math.abs(P.vy) / 4500, 1, 1.15)) - P.sq) * Math.min(1, dt * 14);
  P.vy += 1750 * (P.dash > 0 ? .25 : P.vy > 0 ? 1.45 : P.hold ? 1 : 1.9) * dt; P.y += P.vy * dt;
  let landed = false;
  for (const p of plats) {
    if (PX + 9 < p.x || PX - 9 > p.x + p.w) continue;
    if (P.vy >= 0 && P.prevY <= p.y + 8 && P.y >= p.y) { const iv = P.vy; P.y = p.y; P.vy = 0; landed = true; if (!P.onGround) { burst(PX, P.y, 5 + (iv / 150 | 0), 'white', 60 + iv * .1); P.sq = clamp(1 - iv / 2200, .6, 1); if (iv > 900) G.shake = Math.max(G.shake, .18); } P.onGround = true; P.jumps = 0; }
    else if (P.y > p.y + 14 && P.prevY > p.y + 14 && P.y < p.y + 200 && !landed) { hurt(); P.y = p.y; P.vy = 0; P.onGround = true; P.jumps = 0; landed = true; }
  }
  if (!landed) { if (P.onGround) { P.onGround = false; if (P.jumps === 0) P.coyote = .09; } }
  if (P.y > H + 60) { hurt(); const n = plats.find(p => p.x + p.w > PX + 40); if (n) { shift(n.x - (PX - 20)); P.y = n.y; P.vy = 0; P.onGround = true; P.jumps = 0; } P.inv = 1.6; }
  if (P.onGround && play && Math.random() < dt * 14) burst(PX - 4, P.y, 1, 'white', 40);
  if (!play) return;
  G.time += dt; G.score += dx * .1; if ((G.comboT -= dt) <= 0) G.combo = 0;
  plats.forEach(p => { if (!p.passed && p.x + p.w < PX - 10) { p.passed = true; G.roof++; } });
  const bx0 = PX - 12, bx1 = PX + 12, by0 = P.y - 64, by1 = P.y - 1;
  coinsA = coinsA.filter(c => { if (Math.abs(c.x - PX) < 26 && c.y > by0 - 6 && c.y < by1 + 8) { G.coins++; gain(10); sfx.coin(); burst(c.x, c.y, 6, 'gold', 90); return false; } return true; });
  crates = crates.filter(c => {
    if (bx1 > c.x + 2 && bx0 < c.x + 32 && by1 > c.y - 34 && by0 < c.y) { if (P.dash > 0) { gain(15); sfx.kill(); burst(c.x + 14, c.y - 14, 12, 'crate', 160); shatter(c.x + 17, c.y - 17, 'crate', 9, 260); return false; } hurt(); }
    return true;
  });
  guards.forEach(g => {
    if (g.dead) return;
    if (bx1 > g.x - 12 && bx0 < g.x + 12 && by1 > g.y - 52 && by0 < g.y) {
      if (P.dash > 0 || (P.vy > 80 && P.prevY <= g.y - 34)) { g.dead = true; gain(50); G.freeze = .07; sfx.kill(); burst(g.x, g.y - 20, 14, 'enemy', 170); shatter(g.x, g.y - 24, 'enemy', 7, 280); if (P.dash <= 0) { P.vy = -430; P.jumps = 1; } }
      else hurt();
    }
  });
  stars = stars.filter(s => { if (Math.hypot(s.x - PX, s.y - (P.y - 34)) < 26) { if (P.dash > 0) { gain(20); sfx.kill(); burst(s.x, s.y, 8, 'star', 120); return false; } hurt(); } return true; });
}

/* ---------- scenery, shadow, intro ---------- */
function skyline(o0, a) {
  ctx.save(); ctx.globalAlpha = a;
  for (let L = 0; L < 2; L++) {
    const bw = 64 + L * 26, o = o0 * (.16 + L * .16), base = H - 40 - L * 18, dark = L ? 'rgba(10,14,28,.62)' : 'rgba(22,28,52,.4)';
    ctx.fillStyle = dark;
    for (let i = Math.floor(o / bw) - 1, x; (x = i * bw - o) < W; i++) {
      const hh = (Math.imul(i + L * 977, 2654435761) >>> 0) % 100 / 100, h = 70 + hh * 150;
      ctx.fillRect(x, base - h, bw - 5, h + 60);
      if (L && hh > .45) { ctx.fillStyle = 'rgba(255,200,110,.5)'; for (let k = 0; k < 3; k++) ctx.fillRect(x + 8 + k * 16, base - h + 14 + ((hh * 97 | 0) % 5) * 22, 6, 8); ctx.fillStyle = dark; }
    }
  }
  ctx.restore();
}
function dropShadow() {
  if (!st.shadow) return;
  const p = plats.find(q => q.x <= PX && q.x + q.w >= PX && q.y >= P.y - 4); if (!p) return;
  const h = clamp((p.y - P.y) / 220, 0, 1), k = 1 - h * .5;
  ctx.fillStyle = 'rgba(0,0,0,' + .4 * (1 - h) + ')'; ctx.beginPath(); ctx.ellipse(PX, p.y + 2, 26 * k, 5 * k, 0, 0, 6.3); ctx.fill();
}
function intro() {
  const t = G.mt, roofY = H - 78;
  if (t < 3.2) {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#04020c'); g.addColorStop(.65, '#1c1240'); g.addColorStop(1, '#4a2040'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const a = clamp((t - .3) / .6, 0, 1);
    ctx.fillStyle = 'rgba(255,240,205,' + a + ')'; ctx.shadowColor = '#ffe9b0'; ctx.shadowBlur = 40; ctx.beginPath(); ctx.arc(W * .78, 86, 34, 0, 6.3); ctx.fill(); ctx.shadowBlur = 0;
    skyline(t * 140, a);
    ctx.fillStyle = '#07040f'; ctx.fillRect(0, roofY, W, H); ctx.fillStyle = '#2a1f4a'; ctx.fillRect(0, roofY, W, 2);
    ctx.strokeStyle = 'rgba(190,210,235,.3)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i < 70; i++) { const x = ((i * 97 - t * 90) % W + W) % W, y = (i * 53 + t * 700) % H; ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 16); }
    ctx.stroke();
    if (t < 1.1) { ctx.globalAlpha = Math.sin(Math.PI * t / 1.1); T('SOSDR GAMES', W / 2, H / 2, 26, 'text', 'center'); ctx.globalAlpha = 1; }
    if (t > .6 && t < 2.4) { const p = (t - .6) / 1.8; drawFox(-70 + p * (W * .55 + 70), roofY, 1.5, true, t); }
    else if (t >= 2.4) { const p = (t - 2.4) / .8; drawFox(W * (.55 + p * .1), roofY - Math.sin(p * Math.PI) * 110, 1.5 + p * p * 8, true, 2.4); }
    if (t > 1.5 && t < 1.65) { ctx.fillStyle = 'rgba(200,220,255,.45)'; ctx.fillRect(0, 0, W, H); }
  } else overlay(.4);
  if (t >= 3) {
    ctx.save(); ctx.fillStyle = 'rgba(255,170,70,.7)'; for (let i = 0; i < 26; i++) ctx.fillRect((i * 83 + Math.sin(t + i) * 20) % W, H - (t * 40 + i * 37) % H, 2, 2); ctx.restore();
    const e = Math.min(1, (t - 3) / .35), sc = 1 + (1 - e) * (1 - e) * 2.2, cy = H * .38;
    ctx.save(); ctx.translate(W / 2, cy); ctx.scale(sc, sc); ctx.globalAlpha = e; T('FOX NINJA', 0, 0, 68, 'text', 'center'); ctx.restore();
    if (t > 3.3 && t < 3.9) { ctx.strokeStyle = 'rgba(255,200,120,' + (1 - (t - 3.3) / .6) + ')'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(W / 2, cy - 22, (t - 3.3) * 900, 0, 6.3); ctx.stroke(); }
    if (t > 3.6) { T(st.name.toUpperCase(), W / 2, cy + 36, 16, 'hudDim', 'center'); T('10 STYLES · ENDLESS ROOFTOPS', W / 2, cy + 62, 13, 'text', 'center'); }
    if (t > 3.9) { if (Math.floor(t * 2) % 2) T('TAP TO START', W / 2, H * .74, 22, 'text', 'center'); T('BEST ' + pad(G.best, 6), W / 2, H * .74 + 32, 14, 'hudDim', 'center'); }
  }
  const f = t < 3.2 ? clamp((t - 2.95) / .25, 0, 1) : clamp(1 - (t - 3.2) / .4, 0, 1);
  if (f > 0) { ctx.fillStyle = 'rgba(255,255,255,' + f + ')'; ctx.fillRect(0, 0, W, H); }
}
/* ---------- render ---------- */
function render() {
  ctx.setTransform(st.s, 0, 0, st.s, 0, 0); ctx.imageSmoothingEnabled = true; ctx.globalAlpha = 1;
  const sh = G.shake > 0 ? G.shake * 14 : 0; ctx.save(); if (sh) ctx.translate(rnd(-sh, sh), rnd(-sh, sh));
  drawBG(); plats.forEach(drawPlat); drawEntities(); dropShadow(); drawFox(); drawParts(); ctx.restore();
  fx();
  if (G.mode === 'menu') intro();
  else {
    hud();
    if (G.mode === 'over') {
      overlay(.5); T('GAME', W / 2, 170, 56, 'text', 'center'); T('OVER', W / 2, 226, 56, 'text', 'center');
      T('SCORE ' + pad(G.score, 6), W / 2, 275, 18, 'text', 'center'); T('BEST ' + pad(G.best, 6), W / 2, 302, 16, 'hudDim', 'center');
      if (G.t - G.overT > .6 && Math.floor(G.t * 2) % 2) T('TAP TO RESTART', W / 2, 360, 18, 'text', 'center');
    }
    if (G.mode === 'pause') { overlay(.5); T('PAUSED', W / 2, H / 2 + 14, 40, 'text', 'center'); }
  }
  if (snap && wipe < 1) {
    wipe += .033 / .5; const x = Math.round(Math.min(1, wipe) * cv.width);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.save(); ctx.beginPath(); ctx.rect(x, 0, cv.width - x, cv.height); ctx.clip(); ctx.drawImage(snap, 0, 0, cv.width, cv.height); ctx.restore();
    ctx.fillStyle = '#fff'; ctx.shadowColor = '#ffd27a'; ctx.shadowBlur = 18; ctx.fillRect(x - 1, 0, 2, cv.height); ctx.shadowBlur = 0; if (wipe >= 1) snap = null;
  }
}

/* ---------- input & ui ---------- */
const list = document.getElementById('list');
STYLES.forEach((s, i) => { const li = document.createElement('li'); li.innerHTML = '<b>' + (i + 1) + '</b><span>' + s.name + '</span>'; li.onclick = () => applyStyle(i, true); list.appendChild(li); });
const bAuto = document.getElementById('tAuto'), bMute = document.getElementById('tMute'), bPause = document.getElementById('tPause');
function setAuto(v) { auto = v; autoT = 0; bAuto.classList.toggle('on', auto); }
function setMute(v) { muted = v; store.set('mute', v); bMute.textContent = muted ? 'SOUND OFF' : 'SOUND ON'; bMute.classList.toggle('on', muted); }
function togglePause() { if (G.mode === 'play') G.mode = 'pause'; else if (G.mode === 'pause') G.mode = 'play'; bPause.classList.toggle('on', G.mode === 'pause'); }
bAuto.onclick = () => setAuto(!auto); bMute.onclick = () => setMute(!muted); bPause.onclick = togglePause; setMute(muted);
let gx = null, gdone = false;
cv.addEventListener('pointerdown', e => { e.preventDefault(); gx = e.clientX; gdone = false; jump(); });
cv.addEventListener('pointermove', e => { if (gx !== null && !gdone && e.clientX - gx > 45) { gdone = true; dash(); } });
window.addEventListener('pointerup', () => { gx = null; P.hold = false; });
addEventListener('keyup', e => { if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) P.hold = false; });
const bind = (id, fn) => { const b = document.getElementById(id); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); }); };
bind('bJump', jump); bind('bDash', dash);
document.getElementById('bMenu').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const o = document.body.classList.toggle('open'); if (o === (G.mode === 'play')) togglePause(); });
addEventListener('keydown', e => {
  if (e.repeat) return; const k = e.key;
  if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); jump(); }
  else if (k === 'x' || k === 'X' || k === 'ArrowRight' || k === 'd' || k === 'D' || k === 'Shift') dash();
  else if (k === 'Enter') { if (G.mode !== 'play') start(); }
  else if (k === 'p' || k === 'P') togglePause(); else if (k === 'm' || k === 'M') setMute(!muted); else if (k === 'a' || k === 'A') setAuto(!auto);
  else if (k >= '0' && k <= '9') applyStyle(k === '0' ? 9 : +k - 1, true);
});
document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play') togglePause(); });

/* ---------- loop ---------- */
let last = performance.now();
function loop(now) { const dt = Math.min(.033, (now - last) / 1000); last = now; update(dt); render(); requestAnimationFrame(loop); }
addEventListener('resize', fit);
applyStyle(si, false); resetWorld(true);
window.__fox = { G, P, applyStyle, start, jump, dash, STYLES, pause() { if (G.mode === 'play') togglePause(); } };
requestAnimationFrame(loop);
})();
