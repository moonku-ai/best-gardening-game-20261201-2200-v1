// Dewdrop Garden — all drawing on one canvas (1280x720 logical).
// Layout is computed once here and shared with input handling via layout().
import { CROPS, FIELD, FONT, FONT_DISPLAY, GRID, PALETTE, PLOT, SEASONS, TOOLS, UI, YEAR_DAYS, cropById } from './config.js';
import { dayInSeason, seasonOfDay, totalHarvestValue } from './world.js';
import { clamp } from './random.js';

const TAU = Math.PI * 2;

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = '400', font = FONT, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function leaf(ctx, x, y, s, color, angle = -0.6) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.quadraticCurveTo(s * 0.9, -s * 0.2, 0, s);
  ctx.quadraticCurveTo(-s * 0.9, -s * 0.2, 0, -s);
  ctx.fill();
  ctx.restore();
}

function coinIcon(ctx, x, y, r) {
  ctx.fillStyle = PALETTE.coin;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#8a6d1a';
  ctx.font = `700 ${Math.round(r * 1.1)}px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('c', x, y + 1);
}

function droplet(ctx, x, y, s, color = PALETTE.water) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x + s * 0.85, y + s * 0.2, x, y + s * 0.85);
  ctx.quadraticCurveTo(x - s * 0.85, y + s * 0.2, x, y - s);
  ctx.fill();
}

// Small tool icons, drawn (never emoji).
export function drawToolIcon(ctx, id, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.12);
  ctx.lineCap = 'round';
  if (id === 'hoe') {
    ctx.beginPath(); ctx.moveTo(-s * 0.5, s * 0.55); ctx.lineTo(s * 0.35, -s * 0.35); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.35, -s * 0.35); ctx.lineTo(s * 0.85, -s * 0.05); ctx.lineTo(s * 0.55, s * 0.3); ctx.closePath(); ctx.fill();
  } else if (id === 'seed') {
    ctx.beginPath(); ctx.ellipse(0, s * 0.15, s * 0.45, s * 0.6, 0.5, 0, TAU); ctx.fill();
    leaf(ctx, -s * 0.1, -s * 0.45, s * 0.4, PALETTE.leaf);
  } else if (id === 'water') {
    // watering can: body + spout + handle, tipped forward
    ctx.beginPath(); ctx.moveTo(-s * 0.55, -s * 0.1); ctx.lineTo(s * 0.15, -s * 0.1); ctx.lineTo(s * 0.35, s * 0.45); ctx.lineTo(-s * 0.35, s * 0.45); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(s * 0.15, -s * 0.05); ctx.lineTo(s * 0.75, -s * 0.45); ctx.stroke();
    ctx.beginPath(); ctx.arc(s * 0.78, -s * 0.48, s * 0.14, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s * 0.55, -s * 0.05); ctx.quadraticCurveTo(-s * 0.95, -s * 0.1, -s * 0.85, -s * 0.5); ctx.stroke();
    droplet(ctx, s * 0.85, -s * 0.1, s * 0.16, PALETTE.waterDark);
    droplet(ctx, s * 0.65, s * 0.15, s * 0.12, PALETTE.waterDark);
  } else if (id === 'harvest') {
    ctx.beginPath(); ctx.moveTo(-s * 0.6, -s * 0.1); ctx.lineTo(s * 0.6, -s * 0.1); ctx.lineTo(s * 0.45, s * 0.55); ctx.lineTo(-s * 0.45, s * 0.55); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s * 0.55, -s * 0.15); ctx.quadraticCurveTo(0, -s * 0.85, s * 0.55, -s * 0.15); ctx.stroke();
    ctx.fillStyle = '#e23b3b'; ctx.beginPath(); ctx.arc(-s * 0.15, -s * 0.2, s * 0.22, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f2b705'; ctx.beginPath(); ctx.arc(s * 0.25, -s * 0.25, s * 0.2, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function weatherIcon(ctx, kind, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'sun') {
    ctx.fillStyle = '#f2b705';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.7, Math.sin(a) * s * 0.7);
      ctx.lineTo(Math.cos(a) * s * 0.95, Math.sin(a) * s * 0.95);
      ctx.stroke();
    }
  } else if (kind === 'cloud') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-s * 0.3, s * 0.1, s * 0.35, 0, TAU); ctx.arc(s * 0.2, -s * 0.05, s * 0.45, 0, TAU); ctx.arc(s * 0.45, s * 0.15, s * 0.3, 0, TAU); ctx.fill();
  } else {
    ctx.fillStyle = '#8fa8bf';
    ctx.beginPath(); ctx.arc(-s * 0.3, -s * 0.1, s * 0.35, 0, TAU); ctx.arc(s * 0.2, -s * 0.25, s * 0.45, 0, TAU); ctx.arc(s * 0.45, -s * 0.05, s * 0.3, 0, TAU); ctx.fill();
    droplet(ctx, -s * 0.25, s * 0.45, s * 0.18);
    droplet(ctx, s * 0.2, s * 0.55, s * 0.18);
    droplet(ctx, s * 0.55, s * 0.4, s * 0.18);
  }
  ctx.restore();
}

// Deterministic per-plot jitter from the plot index.
function jitter(i, k) {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function drawPlant(ctx, crop, stage, cx, cy, s, t, plotIndex) {
  const j1 = jitter(plotIndex, 1) - 0.5;
  const j2 = jitter(plotIndex, 2) - 0.5;
  ctx.save();
  ctx.translate(cx + j1 * 8, cy + j2 * 4);
  if (stage === 0) {
    ctx.fillStyle = '#3a2c1c';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath(); ctx.arc(i * s * 0.28, Math.sin(i * 2.1) * s * 0.12, s * 0.09, 0, TAU); ctx.fill();
    }
  } else {
    const leaves = stage === 1 ? 2 : stage === 2 ? 4 : 5;
    const sway = Math.sin(t * 1.2 + plotIndex) * 0.05;
    for (let i = 0; i < leaves; i += 1) {
      const a = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.55 + sway;
      leaf(ctx, Math.cos(a) * s * 0.25, Math.sin(a) * s * 0.3 - s * 0.1, s * (stage >= 3 ? 0.42 : 0.34), stage === 1 ? crop.sprout : PALETTE.leaf, a + Math.PI / 2);
    }
    if (stage >= 3) {
      // flowers
      ctx.fillStyle = crop.flower;
      for (let i = 0; i < 3; i += 1) {
        const fx = (jitter(plotIndex, 10 + i) - 0.5) * s * 1.1;
        const fy = -s * 0.55 - jitter(plotIndex, 20 + i) * s * 0.3;
        ctx.beginPath(); ctx.arc(fx, fy, s * 0.14, 0, TAU); ctx.fill();
        ctx.fillStyle = '#f2b705';
        ctx.beginPath(); ctx.arc(fx, fy, s * 0.06, 0, TAU); ctx.fill();
        ctx.fillStyle = crop.flower;
      }
    }
    if (stage >= 4) {
      // fruit, generous and visible
      const n = crop.id === 'pumpkin' ? 1 : 3;
      for (let i = 0; i < n; i += 1) {
        const fx = (jitter(plotIndex, 30 + i) - 0.5) * s * 1.2;
        const fy = -s * 0.15 - jitter(plotIndex, 40 + i) * s * 0.45;
        const fr = crop.id === 'pumpkin' ? s * 0.55 : s * 0.26;
        ctx.fillStyle = crop.fruit;
        ctx.beginPath(); ctx.arc(fx, fy, fr, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.arc(fx - fr * 0.3, fy - fr * 0.35, fr * 0.28, 0, TAU); ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawPlot(ctx, state, i, t) {
  const col = i % GRID.cols;
  const row = Math.floor(i / GRID.cols);
  const x = GRID.x + col * (PLOT.w + GRID.gap);
  const y = GRID.y + row * (PLOT.h + GRID.gap);
  const p = state.plots[i];
  const season = SEASONS[seasonOfDay(state.day)];

  // Bed
  ctx.fillStyle = p.tilled ? PALETTE.soil : season.ground;
  rr(ctx, x, y, PLOT.w, PLOT.h, 12);
  ctx.fill();
  ctx.strokeStyle = p.tilled ? PALETTE.bedEdge : 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (p.tilled) {
    // soil furrows
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (let f = 1; f <= 3; f += 1) {
      const fy = y + (f / 4) * PLOT.h;
      ctx.beginPath(); ctx.moveTo(x + 12, fy); ctx.lineTo(x + PLOT.w - 12, fy); ctx.stroke();
    }
  } else {
    // grass tufts
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let g = 0; g < 5; g += 1) {
      const gx = x + 16 + jitter(i, 50 + g) * (PLOT.w - 32);
      const gy = y + 20 + jitter(i, 60 + g) * (PLOT.h - 40);
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 9); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 10); ctx.stroke();
    }
  }

  if (p.crop) {
    const crop = cropById(p.crop);
    const cx = x + PLOT.w / 2;
    const cy = y + PLOT.h - 26;
    const s = 26;
    drawPlant(ctx, crop, p.stage, cx - 52, cy, s * 0.9, t, i * 3 + 1);
    drawPlant(ctx, crop, p.stage, cx, cy - 4, s, t, i * 3 + 2);
    drawPlant(ctx, crop, p.stage, cx + 52, cy, s * 0.9, t, i * 3 + 3);
    // growth stage dots
    for (let d = 0; d < 5; d += 1) {
      ctx.fillStyle = d < p.stage || (d === p.stage && p.progress > 0.5) ? crop.fruit : 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.arc(x + PLOT.w / 2 - 28 + d * 14, y + PLOT.h - 12, 4, 0, TAU); ctx.fill();
    }
    // crop label
    text(ctx, crop.name, x + 10, y + 20, 13, p.stage >= 4 ? '#fff8e0' : 'rgba(255,255,255,0.85)', '700');
    if (p.stage >= 4) {
      const pulse = 1 + Math.sin(t * 3 + i) * 0.06;
      ctx.save();
      ctx.translate(x + PLOT.w - 26, y + 24);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      for (let k = 0; k < 5; k += 1) {
        const a = -Math.PI / 2 + (k / 5) * TAU;
        const a2 = a + TAU / 10;
        ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
        ctx.lineTo(Math.cos(a2) * 5, Math.sin(a2) * 5);
      }
      ctx.closePath(); ctx.fill();
      ctx.restore();
      text(ctx, 'READY', x + PLOT.w - 58, y + PLOT.h - 12, 11, '#ffe9a8', '800');
    }
    if (p.watered) {
      ctx.fillStyle = 'rgba(74,168,221,0.25)';
      rr(ctx, x + 3, y + 3, PLOT.w - 6, PLOT.h - 6, 10);
      ctx.fill();
      droplet(ctx, x + PLOT.w - 16, y + PLOT.h - 30, 9);
    }
  }

  if (p.weed) {
    // tuft in the top-right corner, clear of the crop label
    ctx.strokeStyle = '#2f7d32';
    ctx.lineWidth = 3;
    for (let w = 0; w < 4; w += 1) {
      const wx = x + PLOT.w - 52 + w * 12 + jitter(i, 70 + w) * 6;
      ctx.beginPath(); ctx.moveTo(wx, y + 36); ctx.lineTo(wx - 4, y + 14); ctx.moveTo(wx, y + 36); ctx.lineTo(wx + 4, y + 12); ctx.stroke();
    }
    text(ctx, 'Weed! Hoe it!', x + PLOT.w / 2, y + 48, 12, '#e8f5d8', '800', FONT, 'center');
  }
  if (p.aphids) {
    ctx.fillStyle = '#2b2b2b';
    for (let a = 0; a < 6; a += 1) {
      ctx.beginPath(); ctx.arc(x + 24 + jitter(i, 80 + a) * (PLOT.w - 48), y + 40 + jitter(i, 90 + a) * 30, 3, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = PALETTE.danger;
    ctx.beginPath(); ctx.arc(x + PLOT.w - 18, y + 18, 11, 0, TAU); ctx.fill();
    text(ctx, '!', x + PLOT.w - 18, y + 22, 14, '#fff', '800', FONT, 'center');
  }
  return { x, y, w: PLOT.w, h: PLOT.h };
}

// ---- layout: every clickable rect, shared with input.js ----
export function layout(state) {
  const L = { plots: [], tools: [], seedRows: [], orderFills: [], buttons: {} };
  for (let i = 0; i < state.plots.length; i += 1) {
    const col = i % GRID.cols;
    const row = Math.floor(i / GRID.cols);
    L.plots.push({ x: GRID.x + col * (PLOT.w + GRID.gap), y: GRID.y + row * (PLOT.h + GRID.gap), w: PLOT.w, h: PLOT.h, index: i });
  }
  TOOLS.forEach((tool, k) => {
    L.tools.push({ id: tool.id, x: 12, y: 92 + k * 62, w: 188, h: 54 });
  });
  CROPS.forEach((crop, k) => {
    L.seedRows.push({ id: crop.id, x: 12, y: 372 + k * 26, w: 188, h: 24, buy: { x: 168, y: 374 + k * 26, w: 32, h: 20 } });
  });
  state.orders.forEach((o, k) => {
    L.orderFills.push({ index: k, x: 340 + k * 214, y: 662, w: 200, h: 52 });
  });
  L.buttons.endDay = { x: 1000, y: 660, w: 264, h: 52 };
  L.buttons.sellAll = { x: 12, y: 676, w: 188, h: 36 };
  L.buttons.play = { x: 490, y: 470, w: 300, h: 64 };
  L.buttons.help = { x: 1160, y: 14, w: 104, h: 34 };
  L.buttons.mute = { x: 1050, y: 14, w: 92, h: 34 };
  L.buttons.resume = { x: 490, y: 400, w: 300, h: 56 };
  L.buttons.again = { x: 490, y: 500, w: 300, h: 56 };
  L.buttons.menu = { x: 490, y: 570, w: 300, h: 48 };
  return L;
}

function drawTopBar(ctx, state) {
  const season = SEASONS[seasonOfDay(state.day)];
  ctx.fillStyle = '#2e2a24';
  ctx.fillRect(0, 0, FIELD.width, UI.topBar.h);
  // title
  leaf(ctx, 30, 32, 12, PALETTE.leaf);
  text(ctx, 'Dewdrop Garden', 48, 38, 26, '#fdf6e3', '700', FONT_DISPLAY);
  // season calendar: 4 seasons x 7 days
  const calX = 250;
  SEASONS.forEach((s, si) => {
    const bx = calX + si * 118;
    const active = si === seasonOfDay(state.day);
    ctx.fillStyle = active ? 'rgba(242,183,5,0.25)' : 'rgba(255,255,255,0.05)';
    rr(ctx, bx, 8, 112, 46, 8);
    ctx.fill();
    text(ctx, s.name, bx + 56, 24, 12, active ? '#f2b705' : '#cfc8b8', '700', FONT, 'center');
    for (let d = 0; d < 7; d += 1) {
      const dx = bx + 12 + d * 15;
      const isToday = active && d === dayInSeason(state.day) - 1;
      const isPast = si < seasonOfDay(state.day) || (active && d < dayInSeason(state.day) - 1);
      ctx.fillStyle = isToday ? '#f2b705' : isPast ? '#7fb069' : 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(dx, 40, isToday ? 7 : 5, 0, TAU); ctx.fill();
      if (isToday) {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      }
    }
  });
  // weather
  weatherIcon(ctx, state.weather, 745, 31, 26);
  text(ctx, state.weather === 'rain' ? 'Rain' : state.weather === 'cloud' ? 'Cloudy' : 'Sunny', 770, 36, 13, '#fdf6e3', '600');
  // coins (icon + number only — the word would collide with the day block)
  coinIcon(ctx, 848, 31, 13);
  text(ctx, `${state.coins}`, 868, 38, 20, '#f6c453', '800');
  // day + goal
  text(ctx, `Day ${Math.min(state.day, YEAR_DAYS)} / ${YEAR_DAYS}`, 938, 30, 15, '#fdf6e3', '700');
  text(ctx, `Goal ${600}c`, 938, 50, 12, state.coins >= 600 ? '#7fb069' : '#cfc8b8', '600');
}

function drawLeftPanel(ctx, state, L) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, UI.topBar.h, UI.leftPanel.w, FIELD.height - UI.topBar.h);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(UI.leftPanel.w - 2, UI.topBar.h, 2, FIELD.height - UI.topBar.h);

  text(ctx, 'TOOLS', 12, 84, 12, PALETTE.muted, '800');
  TOOLS.forEach((tool, k) => {
    const r = L.tools[k];
    const selected = state.tool === tool.id;
    ctx.fillStyle = selected ? '#fff3d6' : '#ffffff';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.accent : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    drawToolIcon(ctx, tool.id, r.x + 28, r.y + 27, 20, selected ? PALETTE.accentDark : '#5a5344');
    text(ctx, tool.name, r.x + 54, r.y + 24, 15, PALETTE.ink, '700');
    text(ctx, `key ${tool.key}`, r.x + 54, r.y + 42, 11, PALETTE.muted, '400');
    if (selected) {
      // pill sits under the key hint so the name never truncates
      ctx.fillStyle = PALETTE.accent;
      rr(ctx, r.x + r.w - 62, r.y + r.h - 22, 54, 16, 8);
      ctx.fill();
      text(ctx, 'IN HAND', r.x + r.w - 35, r.y + r.h - 10, 9, '#fff', '800', FONT, 'center');
    }
  });
  // chosen seed shown under the seed tool
  if (state.tool === 'seed') {
    const crop = cropById(state.selectedCrop);
    text(ctx, `Planting: ${crop.name} (${crop.season === seasonOfDay(state.day) ? 'in season' : 'OUT OF SEASON'})`, 12, 348, 11, crop.season === seasonOfDay(state.day) ? PALETTE.leafDark : PALETTE.danger, '700');
  } else {
    text(ctx, 'Click a seed row to choose it', 12, 348, 11, PALETTE.muted, '400');
  }

  text(ctx, 'SEED INVENTORY: +1 BUYS A SEED', 12, 366, 12, PALETTE.muted, '800');
  CROPS.forEach((crop, k) => {
    const r = L.seedRows[k];
    const have = state.seeds[crop.id] || 0;
    const inSeason = crop.season === seasonOfDay(state.day);
    ctx.fillStyle = state.selectedCrop === crop.id ? '#eaf3dc' : 'rgba(255,255,255,0.55)';
    rr(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fill();
    ctx.fillStyle = crop.sprout;
    ctx.beginPath(); ctx.arc(r.x + 12, r.y + 12, 6, 0, TAU); ctx.fill();
    text(ctx, crop.name, r.x + 24, r.y + 17, 12, inSeason ? PALETTE.ink : '#9a948a', '600');
    text(ctx, `x${have}`, r.x + 108, r.y + 17, 12, have > 0 ? PALETTE.ink : '#c0392b', '700');
    text(ctx, `${crop.seedCost}c`, r.x + 140, r.y + 17, 11, PALETTE.muted, '400');
    ctx.fillStyle = state.coins >= crop.seedCost ? PALETTE.leaf : '#b9b2a4';
    rr(ctx, r.buy.x, r.buy.y, r.buy.w, r.buy.h, 5);
    ctx.fill();
    text(ctx, '+1', r.buy.x + 16, r.buy.y + 14, 11, '#fff', '800', FONT, 'center');
  });

  text(ctx, 'HARVEST BASKET', 12, 592, 12, PALETTE.muted, '800');
  const stocked = CROPS.filter((c) => (state.harvest[c.id] || 0) > 0);
  if (stocked.length === 0) {
    text(ctx, 'Empty. Harvest ripe crops!', 12, 616, 12, PALETTE.muted, '400');
  } else {
    stocked.slice(0, 3).forEach((crop, k) => {
      const y = 604 + k * 22;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(22, y + 6, 6, 0, TAU); ctx.fill();
      text(ctx, `${crop.name} x${state.harvest[crop.id]}`, 36, y + 10, 12, PALETTE.ink, '600');
      text(ctx, `${crop.sell}c each`, 140, y + 10, 11, PALETTE.muted, '400');
    });
    if (stocked.length > 3) text(ctx, `+ ${stocked.length - 3} more kinds`, 12, 672, 11, PALETTE.muted, '400');
  }
  const value = totalHarvestValue(state);
  ctx.fillStyle = value > 0 ? PALETTE.accent : '#b9b2a4';
  rr(ctx, L.buttons.sellAll.x, L.buttons.sellAll.y, L.buttons.sellAll.w, L.buttons.sellAll.h, 9);
  ctx.fill();
  text(ctx, value > 0 ? `Sell all harvest (${value}c)` : 'Sell all harvest', 106, L.buttons.sellAll.y + 23, 13, '#fff', '700', FONT, 'center');
}

function drawBottomBar(ctx, state, L) {
  ctx.fillStyle = '#2e2a24';
  ctx.fillRect(UI.bottomBar.x, UI.bottomBar.y, UI.bottomBar.w, UI.bottomBar.h);
  text(ctx, 'MARKET ORDERS', 224, 668, 11, '#cfc8b8', '800');
  state.orders.forEach((o, k) => {
    const r = L.orderFills[k];
    const crop = cropById(o.crop);
    const have = state.harvest[o.crop] || 0;
    const ready = have >= o.qty;
    ctx.fillStyle = ready ? '#3d5a34' : '#3a352c';
    rr(ctx, r.x, r.y, r.w, r.h, 9);
    ctx.fill();
    ctx.strokeStyle = ready ? PALETTE.gold : '#5a5344';
    ctx.lineWidth = ready ? 2 : 1;
    ctx.stroke();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(r.x + 18, r.y + 26, 8, 0, TAU); ctx.fill();
    text(ctx, `${o.qty}x ${crop.name}`, r.x + 34, r.y + 22, 13, '#fdf6e3', '700');
    text(ctx, `have ${have}, pays ${o.reward}c`, r.x + 34, r.y + 40, 11, ready ? '#ffe9a8' : '#b9b2a4', '600');
    if (ready) {
      ctx.fillStyle = PALETTE.gold;
      rr(ctx, r.x + r.w - 52, r.y + 12, 42, 28, 7);
      ctx.fill();
      text(ctx, 'FILL', r.x + r.w - 31, r.y + 30, 12, '#2e2a24', '800', FONT, 'center');
    }
  });
  // End Day button
  const b = L.buttons.endDay;
  ctx.fillStyle = PALETTE.accent;
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, `End Day ${state.day}`, b.x + b.w / 2, b.y + 33, 18, '#fff', '800', FONT, 'center');
}

function drawGarden(ctx, state, t) {
  const season = SEASONS[seasonOfDay(state.day)];
  // sky + ground
  ctx.fillStyle = season.sky;
  ctx.fillRect(UI.leftPanel.w, UI.topBar.h, FIELD.width - UI.leftPanel.w, FIELD.height - UI.topBar.h);
  // soft sun / clouds
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(420, 110, 70, 18, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(900, 96, 90, 20, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = season.ground;
  ctx.fillRect(UI.leftPanel.w, GRID.y - 8, FIELD.width - UI.leftPanel.w, FIELD.height - GRID.y - 60);
  // garden fence top edge
  ctx.fillStyle = '#8a6a45';
  ctx.fillRect(UI.leftPanel.w, GRID.y - 8, FIELD.width - UI.leftPanel.w, 6);
  for (let i = 0; i < state.plots.length; i += 1) drawPlot(ctx, state, i, t);
  // bees
  for (const bee of state.bees) {
    const bx = bee.x + Math.sin(t * bee.speed + bee.t) * 40;
    const by = bee.y + Math.cos(t * bee.speed * 1.3 + bee.t) * 24;
    ctx.fillStyle = '#f2b705';
    ctx.beginPath(); ctx.ellipse(bx, by, 7, 5, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2e2a24'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx - 2, by - 4); ctx.lineTo(bx - 2, by + 4); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.ellipse(bx - 2, by - 7, 5, 3, -0.5, 0, TAU); ctx.fill();
  }
  // season particles
  for (const pt of state.particles) {
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = pt.alpha;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawToast(ctx, state, t) {
  if (!state.message || state.messageT <= 0) return;
  const alpha = clamp(state.messageT / 1.5, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  const w = Math.min(900, 40 + state.message.length * 7.2);
  const x = GRID.x + (GRID.w - w) / 2;
  ctx.fillStyle = 'rgba(46,42,36,0.92)';
  rr(ctx, x, 76, w, 34, 17);
  ctx.fill();
  text(ctx, state.message, x + w / 2, 98, 14, '#fdf6e3', '600', FONT, 'center');
  ctx.restore();
}

function drawCursorTool(ctx, state, mouse) {
  if (!mouse.inside || state.screen !== 'play') return;
  const s = 22;
  ctx.save();
  ctx.globalAlpha = 0.95;
  drawToolIcon(ctx, state.tool, mouse.x, mouse.y - 8, s, state.tool === 'water' ? PALETTE.waterDark : '#2e2a24');
  if (state.tool === 'water') {
    droplet(ctx, mouse.x + 14, mouse.y + 14, 5);
    droplet(ctx, mouse.x + 4, mouse.y + 22, 4);
  }
  ctx.restore();
}

function overlay(ctx, title, lines, buttons) {
  ctx.fillStyle = 'rgba(30,28,22,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.paper;
  rr(ctx, 340, 110, 600, 500, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  leaf(ctx, 640, 160, 22, PALETTE.leaf);
  text(ctx, title, 640, 205, 34, PALETTE.ink, '800', FONT_DISPLAY, 'center');
  let y = 245;
  for (const line of lines) {
    text(ctx, line, 640, y, 15, '#4a4438', '400', FONT, 'center');
    y += 26;
  }
  return y;
}

export function render(ctx, state, t, mouse) {
  const L = layout(state);
  const season = SEASONS[seasonOfDay(state.day)];
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawGarden(ctx, state, t);
  drawTopBar(ctx, state);
  drawLeftPanel(ctx, state, L);
  drawBottomBar(ctx, state, L);
  drawToast(ctx, state, t);

  // top-right small buttons (fillStyle must be set before each fill:
  // text() changes it)
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  rr(ctx, L.buttons.mute.x, L.buttons.mute.y, L.buttons.mute.w, L.buttons.mute.h, 8); ctx.fill();
  text(ctx, state.muted ? 'Sound: Off' : 'Sound: On', L.buttons.mute.x + 46, L.buttons.mute.y + 22, 12, '#fdf6e3', '600', FONT, 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  rr(ctx, L.buttons.help.x, L.buttons.help.y, L.buttons.help.w, L.buttons.help.h, 8); ctx.fill();
  text(ctx, 'How to play', L.buttons.help.x + 52, L.buttons.help.y + 22, 12, '#fdf6e3', '600', FONT, 'center');

  if (state.screen === 'title') {
    const y = overlay(ctx, 'Dewdrop Garden', [
      'A year in four seasons. Till the beds, plant by the season,',
      'water every day, chase away weeds and aphids, and fill',
      'market orders to earn 600 coins before winter ends.',
      '',
      'Click a tool, then click a bed. Keys 1-4 switch tools.',
      'Space ends the day. Crops only grow in their own season.',
    ]);
    const b = L.buttons.play;
    ctx.fillStyle = PALETTE.accent;
    rr(ctx, b.x, b.y, b.w, b.h, 14);
    ctx.fill();
    text(ctx, 'Start Gardening', b.x + b.w / 2, b.y + 41, 22, '#fff', '800', FONT, 'center');
    if (state.best) text(ctx, `Best harvest so far: ${state.best} coins`, 640, b.y + 96, 14, PALETTE.muted, '600', FONT, 'center');
    text(ctx, 'An original game: art, sounds and names made for this garden.', 640, 580, 12, '#8a8378', '400', FONT, 'center');
  } else if (state.screen === 'pause') {
    const y = overlay(ctx, 'Paused', ['The garden waits for you.', '', 'Press P or click Resume to keep gardening.']);
    const b = L.buttons.resume;
    ctx.fillStyle = PALETTE.accent;
    rr(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    text(ctx, 'Resume', b.x + b.w / 2, b.y + 36, 20, '#fff', '800', FONT, 'center');
  } else if (state.screen === 'help') {
    const y = overlay(ctx, 'How to play', [
      '1  Hoe: till grass into a soil bed (click grass).',
      '2  Seeds: pick a seed row, then click a tilled bed.',
      '3  Watering Can: water every planted bed, every day.',
      '4  Harvest Basket: pick crops when they are RIPE.',
      '',
      'Click a weed or aphids with any tool to clear them.',
      'Buy seeds with the +1 button. Sell harvest with Sell All.',
      'Fill market orders for bonus coins. Rain waters for free.',
      'Crops wither if dry two days, or when their season ends.',
      'Earn 600 coins by the end of Day 28 to win.',
    ]);
    const b = L.buttons.resume;
    ctx.fillStyle = PALETTE.accent;
    rr(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    text(ctx, 'Back to the garden', b.x + b.w / 2, b.y + 36, 20, '#fff', '800', FONT, 'center');
  } else if (state.screen === 'over') {
    const lines = state.won
      ? ['You earned 600 coins. The village feasts all winter!', '', `Coins: ${state.coins}   Harvested: ${state.harvestedTotal} crops`, `Orders filled: ${state.stats.ordersDone}   Beds tilled: ${state.stats.tilled}`]
      : ['The year ended before the goal was reached.', '', `Coins: ${state.coins} / 600   Harvested: ${state.harvestedTotal} crops`, `Orders filled: ${state.stats.ordersDone}   Beds tilled: ${state.stats.tilled}`];
    const y = overlay(ctx, state.won ? 'A Bountiful Year!' : 'The Year Is Over', lines);
    const b = L.buttons.again;
    ctx.fillStyle = PALETTE.accent;
    rr(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    text(ctx, 'Play again', b.x + b.w / 2, b.y + 36, 20, '#fff', '800', FONT, 'center');
    const m = L.buttons.menu;
    ctx.fillStyle = '#fff';
    rr(ctx, m.x, m.y, m.w, m.h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    text(ctx, 'Back to title', m.x + m.w / 2, m.y + 31, 15, PALETTE.ink, '700', FONT, 'center');
  }

  drawCursorTool(ctx, state, mouse);
  return L;
}
