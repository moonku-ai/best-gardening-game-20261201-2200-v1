// Screenshot scenes behind ?shot=spring|summer|autumn|winter. Each one sets
// the real world to a fixed, deterministic state (seeded RNG, no wall-clock
// input), so the same seed always gives the same frame — the frame is what a
// real game looks like at that point in the year. Every scene shows all four
// required elements: beds with crops at several growth stages, the watering
// can in hand, the seed + harvest inventory, and the season calendar.
import { CROPS, ECONOMY, SEASONS } from './config.js';
import { endDay, newWorld, refreshOrders, seasonOfDay } from './world.js';

function plantAt(state, i, cropId, stage, watered) {
  const p = state.plots[i];
  p.tilled = true;
  p.crop = cropId;
  p.stage = stage;
  p.progress = stage >= 4 ? 1 : 0.4;
  p.watered = watered;
  p.plantedSeason = seasonOfDay(state.day);
}

// A mixed bed: stages 0..4 across the 20 plots, in-season crops only.
function fillMixedBeds(state, cropIds) {
  const stages = [0, 1, 2, 3, 4, 2, 3, 4, 1, 3, 4, 2, 0, 4, 3, 1, 2, 4, 3, 2];
  for (let i = 0; i < state.plots.length; i += 1) {
    plantAt(state, i, cropIds[i % cropIds.length], stages[i], i % 3 !== 0);
  }
}

function baseState(day, coins, seeds, harvest) {
  const state = newWorld(1);
  state.day = day;
  state.coins = coins;
  state.seeds = { ...state.seeds, ...seeds };
  state.harvest = { ...harvest };
  state.tool = 'water'; // the watering can is always in hand for the shots
  state.message = '';
  state.messageT = 0;
  state.screen = 'play';
  refreshOrders(state);
  return state;
}

export function stageShot(name, state) {
  const season = name === 'summer' ? 1 : name === 'autumn' ? 2 : name === 'winter' ? 3 : 0;
  if (name === 'spring') {
    const s = baseState(3, 86, { strawberry: 3, lettuce: 5, tomato: 2, sunflower: 1 }, { strawberry: 2, lettuce: 1 });
    fillMixedBeds(s, ['strawberry', 'lettuce', 'strawberry', 'lettuce']);
    s.plots[7].weed = true;
    s.message = 'Spring, day 3. Water every bed, every day.';
    s.messageT = 0; // staged shot: no transient toast over the beds
    return s;
  }
  if (name === 'summer') {
    const s = baseState(11, 214, { tomato: 4, sunflower: 3, strawberry: 1 }, { tomato: 6, sunflower: 4, strawberry: 3 });
    fillMixedBeds(s, ['tomato', 'sunflower', 'tomato', 'sunflower']);
    s.plots[4].aphids = true;
    s.plots[4].stage = 3;
    s.weather = 'sun';
    s.message = 'Summer, day 4. Tomatoes are ripe! Fill the market orders.';
    s.messageT = 0; // staged shot: no transient toast over the beds
    return s;
  }
  if (name === 'autumn') {
    const s = baseState(19, 431, { pumpkin: 2, carrot: 4, tomato: 1 }, { pumpkin: 4, carrot: 9, tomato: 2, sunflower: 3 });
    fillMixedBeds(s, ['pumpkin', 'carrot', 'pumpkin', 'carrot']);
    s.weather = 'cloud';
    s.message = 'Autumn, day 5. The harvest basket is full. Sell or fill orders!';
    s.messageT = 0; // staged shot: no transient toast over the beds
    return s;
  }
  if (name === 'winter') {
    const s = baseState(24, 512, { cabbage: 3, kale: 4 }, { cabbage: 5, kale: 6, pumpkin: 2 });
    fillMixedBeds(s, ['cabbage', 'kale', 'cabbage', 'kale']);
    s.weather = 'sun';
    s.message = 'Winter, day 3. Hardy greens keep growing under the snow.';
    s.messageT = 0; // staged shot: no transient toast over the beds
    return s;
  }
  // default: spring
  return stageShot('spring', state);
}
