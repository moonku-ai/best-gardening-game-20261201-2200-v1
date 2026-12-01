// Dewdrop Garden — boot, fixed-timestep loop, state machine, actions.
// ?shot=<spring|summer|autumn|winter>&seed=N stages a deterministic scene
// and renders it once, for screenshots; otherwise the title screen opens.
import { BEST_KEY, ECONOMY, FIELD, GRID, PALETTE, PLOT, SEASONS, STEP } from './config.js';
import { createRandom, clamp } from './random.js';
import { buySeed, clearPest, endDay, fulfillOrder, harvestPlot, newWorld, plantSeed, refreshOrders, resetWorld, sellAllHarvest, seasonOfDay, tillPlot, waterPlot } from './world.js';
import { render } from './render.js';
import { createInput, handleClickAt, handleKeyPress } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const input = createInput();
const audio = createAudio();
let state = newWorld(seed);
state.screen = 'title';
state.muted = false;
state.best = 0;
try {
  state.best = Number(localStorage.getItem(BEST_KEY) || '0') || 0;
} catch { state.best = 0; }

if (shotName) {
  state = stageShot(shotName, state);
  state.screen = 'play';
  state.muted = true;
  state.best = 0;
} else {
  refreshOrders(state);
  // Bees for the opening garden.
  for (let i = 0; i < 3; i += 1) {
    state.bees.push({ x: 300 + state.rand() * 900, y: 120 + state.rand() * 450, t: state.rand() * 6.28, speed: 0.4 + state.rand() * 0.5 });
  }
}

// Season particles: deterministic per shot (seeded), ambient in play.
function initParticles() {
  const rand = createRandom(seed * 7919 + seasonOfDay(state.day));
  const season = SEASONS[seasonOfDay(state.day)];
  state.particles = [];
  for (let i = 0; i < 42; i += 1) {
    state.particles.push({
      x: 220 + rand() * 1050,
      y: 70 + rand() * 640,
      r: 2 + rand() * 3.5,
      vy: 6 + rand() * 14,
      vx: (rand() - 0.5) * 12,
      alpha: 0.35 + rand() * 0.5,
      color: season.particleColor,
      sway: rand() * 6.28,
    });
  }
}
initParticles();

let scale = 1;
let offsetX = 0;
let offsetY = 0;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  scale = Math.min(w / FIELD.width, h / FIELD.height);
  offsetX = (w - FIELD.width * scale) / 2;
  offsetY = (h - FIELD.height * scale) / 2;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function toLogical(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left - offsetX) / scale,
    y: (clientY - rect.top - offsetY) / scale,
  };
}

function setStatus(msg) {
  if (statusEl) statusEl.textContent = msg;
}

function burst(x, y, color, n) {
  for (let i = 0; i < n; i += 1) {
    state.particles.push({
      x, y, r: 2 + Math.random() * 3, vy: -20 - Math.random() * 30, vx: (Math.random() - 0.5) * 60,
      alpha: 0.9, color, sway: Math.random() * 6.28, burst: true, life: 0.8,
    });
  }
}

const actions = {
  start() {
    audio.ensure();
    audio.play('click');
    state.screen = 'play';
    audio.startMusic();
    setStatus('Gardening. Use tools 1 to 4, click a bed to work it, Space ends the day.');
  },
  pause() { state.screen = 'pause'; },
  resume() { audio.play('click'); state.screen = 'play'; },
  help() { state.screen = 'help'; },
  again() {
    audio.play('click');
    const seedNow = seed;
    state = newWorld(seedNow);
    state.screen = 'play';
    state.muted = audio.muted;
    try { state.best = Number(localStorage.getItem(BEST_KEY) || '0') || 0; } catch { state.best = 0; }
    refreshOrders(state);
    initParticles();
  },
  menu() {
    audio.play('click');
    const seedNow = seed;
    state = newWorld(seedNow);
    state.screen = 'title';
    state.muted = audio.muted;
    try { state.best = Number(localStorage.getItem(BEST_KEY) || '0') || 0; } catch { state.best = 0; }
    refreshOrders(state);
  },
  selectTool(id) {
    audio.ensure();
    audio.play('click');
    state.tool = id;
    if (id === 'water') state.message = 'Watering can in hand. Click a planted bed to water it.';
    else if (id === 'hoe') state.message = 'Hoe in hand. Click grass to till a new bed.';
    else if (id === 'seed') state.message = 'Seeds in hand. Click a tilled bed to plant.';
    else state.message = 'Harvest basket in hand. Click a ripe crop to pick it.';
    state.messageT = 4;
  },
  selectCrop(id) {
    state.selectedCrop = id;
    state.tool = 'seed';
    audio.ensure();
    audio.play('click');
    state.message = `Planting ${id}. Click a tilled bed.`;
    state.messageT = 3;
  },
  buySeed(id) {
    audio.ensure();
    if (buySeed(state, id)) { audio.play('coin'); state.messageT = 2; }
    else audio.play('click');
  },
  sellAll() {
    audio.ensure();
    if (sellAllHarvest(state)) audio.play('coin');
    state.messageT = 3;
  },
  fillOrder(index) {
    audio.ensure();
    if (fulfillOrder(state, index)) audio.play('coin');
    state.messageT = 3;
  },
  endDay() {
    if (state.screen !== 'play') return;
    audio.ensure();
    audio.play('click');
    const before = seasonOfDay(state.day);
    endDay(state);
    if (seasonOfDay(state.day) !== before) initParticles();
    state.messageT = 4;
    if (state.over) {
      state.screen = 'over';
      audio.stopMusic();
      audio.play(state.won ? 'win' : 'click');
      const best = Math.max(state.best, state.coins);
      try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* ignore */ }
      state.best = best;
      setStatus(state.won ? 'You won! A bountiful year.' : 'The year is over.');
    }
  },
  useTool(i) {
    if (state.screen !== 'play') return;
    audio.ensure();
    const p = state.plots[i];
    // Pests clear with any tool first.
    if (p.weed || p.aphids) {
      if (clearPest(state, i)) { audio.play('weed'); state.messageT = 3; }
      return;
    }
    let did = false;
    let sfx = 'click';
    if (state.tool === 'hoe') { did = tillPlot(state, i); sfx = 'dig'; }
    else if (state.tool === 'seed') { did = plantSeed(state, i); sfx = 'plant'; }
    else if (state.tool === 'water') { did = waterPlot(state, i); sfx = 'water'; }
    else if (state.tool === 'harvest') { did = harvestPlot(state, i); sfx = 'harvest'; }
    if (did) {
      audio.play(sfx);
      state.messageT = 2.5;
      // a little juice: burst of droplets / leaves at the plot
      const col = i % GRID.cols;
      const row = Math.floor(i / GRID.cols);
      const px = GRID.x + col * (PLOT.w + GRID.gap) + PLOT.w / 2;
      const py = GRID.y + row * (PLOT.h + GRID.gap) + PLOT.h / 2;
      burst(px, py, state.tool === 'water' ? '#4aa8dd' : state.tool === 'harvest' ? '#f2b705' : '#7fb069', 10);
    }
  },
  toggleMute() {
    audio.ensure();
    audio.setMuted(!audio.muted);
    state.muted = audio.muted;
  },
};

// ---- events: state, not handlers doing work ----
canvas.addEventListener('mousemove', (e) => {
  const p = toLogical(e.clientX, e.clientY);
  input.mouse.x = p.x;
  input.mouse.y = p.y;
  input.mouse.inside = p.x >= 0 && p.x < FIELD.width && p.y >= 0 && p.y < FIELD.height;
});
canvas.addEventListener('mouseleave', () => { input.mouse.inside = false; });
canvas.addEventListener('mousedown', (e) => {
  const p = toLogical(e.clientX, e.clientY);
  input.mouse.x = p.x;
  input.mouse.y = p.y;
  input.mouse.inside = true;
  input.events.push({ type: 'click', x: p.x, y: p.y });
  audio.ensure();
});
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  input.events.push({ type: 'key', key: e.key });
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
  audio.ensure();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.screen === 'play') state.screen = 'pause';
});

// ---- fixed-timestep loop ----
// Honor reduced-motion: ambient drift/sway freeze, the game stays playable.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let last = performance.now();
let acc = 0;
let elapsed = 0;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  acc += dt;

  while (acc >= STEP) {
    acc -= STEP;
    elapsed += STEP;
    if (state.screen === 'play') {
      // Drain the event queue in arrival order: water-then-sleep waters
      // first, a tool-switch key applies before the click that follows.
      while (input.events.length > 0) {
        const e = input.events.shift();
        if (e.type === 'key') handleKeyPress(state, e.key, actions);
        else handleClickAt(state, e.x, e.y, actions);
        if (state.screen !== 'play') break; // e.g. sleeping ended the year
      }
      if (state.messageT > 0) state.messageT -= STEP;
      // particles drift (frozen under reduced-motion)
      if (!reducedMotion) for (const pt of state.particles) {
        pt.y += pt.vy * STEP;
        pt.x += pt.vx * STEP + Math.sin(elapsed + pt.sway) * 8 * STEP;
        if (pt.burst) { pt.life -= STEP; pt.alpha = Math.max(0, pt.life); }
        if (pt.y > 720) { pt.y = 66; pt.x = 220 + Math.random() * 1050; }
        if (pt.x < 210) pt.x = 1270;
        if (pt.x > 1280) pt.x = 220;
      }
      state.particles = state.particles.filter((pt) => !pt.burst || pt.life > 0);
    } else {
      while (input.events.length > 0) {
        const e = input.events.shift();
        if (e.type === 'key') handleKeyPress(state, e.key, actions);
        else handleClickAt(state, e.x, e.y, actions);
      }
      // ambient particles keep drifting behind overlays
      if (!reducedMotion) for (const pt of state.particles) {
        pt.y += pt.vy * STEP;
        if (pt.y > 720) { pt.y = 66; pt.x = 220 + Math.random() * 1050; }
      }
    }
  }

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#2e2a24';
  ctx.fillRect(-offsetX / scale, -offsetY / scale, FIELD.width + (offsetX * 2) / scale, FIELD.height + (offsetY * 2) / scale);
  render(ctx, state, reducedMotion ? 0 : elapsed, input.mouse);
  ctx.restore();

  if (shotName && !window.__shotReady) {
    window.__shotReady = true;
    document.title = `shot:${shotName}`;
  }
}

// Debug hook for playtests (read-only state access).
window.__dewdrop = { get state() { return state; }, get audio() { return audio; } };

requestAnimationFrame(frame);
