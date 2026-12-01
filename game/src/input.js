// Input is state, not events — with one exception that matters: ORDER.
// A keydown and a mousedown that land in the same frame must be handled in
// the order they arrived (water-then-sleep must water first; a tool-switch
// key must apply before the click that follows it). So both go into one
// timestamped queue, drained in order by the update step.
import { FIELD } from './config.js';
import { layout } from './render.js';

export function createInput() {
  return {
    mouse: { x: 0, y: 0, inside: false },
    events: [], // {type:'key', key} | {type:'click', x, y} in arrival order
  };
}

function inside(r, x, y) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function handleClickAt(state, x, y, actions) {
  const L = layout(state);

  // Overlay screens first.
  if (state.screen === 'title') {
    if (inside(L.buttons.play, x, y)) actions.start();
    return;
  }
  if (state.screen === 'pause' || state.screen === 'help') {
    if (inside(L.buttons.resume, x, y)) actions.resume();
    return;
  }
  if (state.screen === 'over') {
    if (inside(L.buttons.again, x, y)) actions.again();
    if (inside(L.buttons.menu, x, y)) actions.menu();
    return;
  }

  // Top-right buttons.
  if (inside(L.buttons.mute, x, y)) { actions.toggleMute(); return; }
  if (inside(L.buttons.help, x, y)) { actions.help(); return; }

  // Tool belt.
  for (const t of L.tools) {
    if (inside(t, x, y)) { actions.selectTool(t.id); return; }
  }
  // Seed rows: buy button, or select the crop.
  for (const row of L.seedRows) {
    if (inside(row.buy, x, y)) { actions.buySeed(row.id); return; }
    if (inside(row, x, y)) { actions.selectCrop(row.id); return; }
  }
  // Sell all harvest.
  if (inside(L.buttons.sellAll, x, y)) { actions.sellAll(); return; }
  // Market orders.
  for (const o of L.orderFills) {
    if (inside(o, x, y)) { actions.fillOrder(o.index); return; }
  }
  // End Day.
  if (inside(L.buttons.endDay, x, y)) { actions.endDay(); return; }
  // Garden plots: the active tool acts; pests clear with any tool.
  for (const p of L.plots) {
    if (inside(p, x, y)) { actions.useTool(p.index); return; }
  }
}

export function handleKeyPress(state, key, actions) {
  if (key === '1') actions.selectTool('hoe');
  if (key === '2') actions.selectTool('seed');
  if (key === '3') actions.selectTool('water');
  if (key === '4') actions.selectTool('harvest');
  if (key === ' ') {
    if (state.screen === 'play') actions.endDay();
    else if (state.screen === 'title') actions.start();
  }
  if (key === 'p' || key === 'P' || key === 'Escape') {
    if (state.screen === 'play') actions.pause();
    else if (state.screen === 'pause') actions.resume();
  }
  if (key === 'm' || key === 'M') actions.toggleMute();
  if (key === 'h' || key === 'H') {
    if (state.screen === 'play') actions.help();
    else if (state.screen === 'help') actions.resume();
  }
  if (key === 'Enter') {
    if (state.screen === 'title') actions.start();
    else if (state.screen === 'over') actions.again();
  }
}
