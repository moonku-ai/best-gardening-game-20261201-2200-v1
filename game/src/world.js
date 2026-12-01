// Dewdrop Garden — world state and rules. Pure logic, no drawing.
// A plot: { tilled, crop (id|null), stage 0-4, progress (0..1 within stage),
//   watered, dryDays, weed, aphids, plantedSeason }
import { CROPS, ECONOMY, GRID, SEASONS, YEAR_DAYS, cropById } from './config.js';
import { createRandom, clamp } from './random.js';

export const WEATHER = { SUN: 'sun', CLOUD: 'cloud', RAIN: 'rain' };

export function seasonOfDay(day) {
  return Math.min(3, Math.floor((day - 1) / 7));
}
export function dayInSeason(day) {
  return ((day - 1) % 7) + 1;
}

export function newWorld(seed) {
  const rand = createRandom(seed);
  const plots = [];
  for (let i = 0; i < GRID.cols * GRID.rows; i += 1) {
    plots.push({ tilled: false, crop: null, stage: 0, progress: 0, watered: false, dryDays: 0, weed: false, aphids: false, plantedSeason: -1 });
  }
  const seeds = {};
  for (const c of CROPS) seeds[c.id] = ECONOMY.startSeeds[c.id] || 0;
  return {
    seed,
    rand,
    day: 1,
    coins: ECONOMY.startCoins,
    seeds,
    harvest: {},
    plots,
    tool: 'water',
    selectedCrop: 'strawberry',
    weather: WEATHER.SUN,
    orders: [],
    message: 'Welcome to Dewdrop Garden! Till a bed, plant a seed, water it daily.',
    messageT: 0,
    harvestedTotal: 0,
    earnedTotal: 0,
    plantedTotal: 0,
    wateredTotal: 0,
    daysPlayed: 0,
    over: false,
    won: false,
    bees: [],
    particles: [],
    shake: 0,
    stats: { tilled: 0, planted: 0, watered: 0, harvested: 0, sold: 0, ordersDone: 0 },
  };
}

export function weatherForDay(rand) {
  const r = rand();
  if (r < ECONOMY.rainChance) return WEATHER.RAIN;
  if (r < ECONOMY.rainChance + ECONOMY.cloudChance) return WEATHER.CLOUD;
  return WEATHER.SUN;
}

function rollWeather(state) {
  state.weather = weatherForDay(state.rand);
  if (state.weather === WEATHER.RAIN) {
    for (const p of state.plots) if (p.crop) p.watered = true;
    state.message = 'Rain fell overnight. Every planted bed is watered!';
  }
}

function spawnPests(state) {
  const rand = state.rand;
  for (const p of state.plots) {
    if (p.tilled && !p.weed && rand() < ECONOMY.weedChance * 0.5) p.weed = true;
    if (p.crop && p.stage >= 2 && !p.aphids && rand() < ECONOMY.aphidChance * 0.5) p.aphids = true;
  }
}

function makeOrder(state) {
  const season = seasonOfDay(state.day);
  const inSeason = CROPS.filter((c) => c.season === season);
  const pool = inSeason.length ? inSeason : CROPS;
  const crop = pool[Math.floor(state.rand() * pool.length)];
  const qty = 2 + Math.floor(state.rand() * 4); // 2..5
  return { crop: crop.id, qty, reward: Math.round(crop.sell * qty * ECONOMY.orderRewardBonus) };
}

export function refreshOrders(state) {
  while (state.orders.length < ECONOMY.orderSlots) state.orders.push(makeOrder(state));
}

// ---- player actions (return true when the action did something) ----

export function tillPlot(state, i) {
  const p = state.plots[i];
  if (!p || p.tilled) return false;
  p.tilled = true;
  p.weed = false;
  state.stats.tilled += 1;
  return true;
}

export function plantSeed(state, i) {
  const p = state.plots[i];
  const crop = cropById(state.selectedCrop);
  if (!p || !p.tilled || p.crop || !crop) return false;
  if ((state.seeds[crop.id] || 0) < 1) {
    state.message = `No ${crop.name} seeds left. Buy more below.`;
    return false;
  }
  if (crop.season !== seasonOfDay(state.day)) {
    state.message = `${crop.name} only grows in ${SEASONS[crop.season].name}. It would wither now.`;
    return false;
  }
  state.seeds[crop.id] -= 1;
  p.crop = crop.id;
  p.stage = 0;
  p.progress = 0;
  p.watered = false;
  p.dryDays = 0;
  p.plantedSeason = seasonOfDay(state.day);
  state.stats.planted += 1;
  state.plantedTotal += 1;
  state.message = `Planted ${crop.name}. Water it every day!`;
  return true;
}

export function waterPlot(state, i) {
  const p = state.plots[i];
  if (!p || !p.crop || p.watered) return false;
  p.watered = true;
  p.dryDays = 0;
  state.stats.watered += 1;
  state.wateredTotal += 1;
  return true;
}

export function harvestPlot(state, i) {
  const p = state.plots[i];
  if (!p || !p.crop || p.stage < 4) return false;
  const crop = cropById(p.crop);
  const n = crop.yield;
  state.harvest[crop.id] = (state.harvest[crop.id] || 0) + n;
  state.harvestedTotal += n;
  state.stats.harvested += n;
  state.message = `Harvested ${n} ${crop.name}! Sell them or fill a market order.`;
  p.crop = null;
  p.stage = 0;
  p.progress = 0;
  p.watered = false;
  p.dryDays = 0;
  return true;
}

export function clearPest(state, i) {
  const p = state.plots[i];
  if (!p) return false;
  if (p.weed) { p.weed = false; state.message = 'Weed pulled out.'; return true; }
  if (p.aphids) { p.aphids = false; state.message = 'Aphids shooed away.'; return true; }
  return false;
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (state.coins < crop.seedCost) {
    state.message = `Not enough coins for ${crop.name} seeds (${crop.seedCost}c).`;
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  return true;
}

export function sellHarvest(state, cropId, all) {
  const crop = cropById(cropId);
  const have = state.harvest[cropId] || 0;
  if (!crop || have < 1) return false;
  const n = all ? have : 1;
  state.harvest[cropId] = have - n;
  const gain = n * crop.sell;
  state.coins += gain;
  state.earnedTotal += gain;
  state.stats.sold += n;
  state.message = `Sold ${n} ${crop.name} for ${gain} coins.`;
  return true;
}

export function sellAllHarvest(state) {
  let gain = 0;
  let n = 0;
  for (const c of CROPS) {
    const have = state.harvest[c.id] || 0;
    if (have > 0) { gain += have * c.sell; n += have; state.harvest[c.id] = 0; }
  }
  if (n === 0) { state.message = 'Nothing to sell yet. Harvest something ripe first.'; return false; }
  state.coins += gain;
  state.earnedTotal += gain;
  state.stats.sold += n;
  state.message = `Sold the whole harvest basket for ${gain} coins!`;
  return true;
}

export function fulfillOrder(state, index) {
  const order = state.orders[index];
  if (!order) return false;
  const have = state.harvest[order.crop] || 0;
  if (have < order.qty) {
    const crop = cropById(order.crop);
    state.message = `Need ${order.qty} ${crop.name} (have ${have}).`;
    return false;
  }
  state.harvest[order.crop] = have - order.qty;
  state.coins += order.reward;
  state.earnedTotal += order.reward;
  state.stats.ordersDone += 1;
  const crop = cropById(order.crop);
  state.message = `Order filled: ${order.qty} ${crop.name}, ${order.reward} coins!`;
  state.orders.splice(index, 1);
  refreshOrders(state);
  return true;
}

// ---- day advance ----

export function endDay(state) {
  if (state.over) return;
  state.daysPlayed += 1;
  const newDay = state.day + 1;
  const seasonChanged = seasonOfDay(newDay) !== seasonOfDay(state.day);

  for (const p of state.plots) {
    if (!p.crop) continue;
    const crop = cropById(p.crop);
    // Out-of-season crops wither when the season turns.
    if (seasonChanged && crop.season !== seasonOfDay(newDay)) {
      p.crop = null; p.stage = 0; p.progress = 0; p.watered = false;
      state.message = `The season turned. Out-of-season crops withered.`;
      continue;
    }
    if (p.weed || p.aphids) { p.dryDays += 1; continue; } // pests stall growth
    if (p.watered) {
      // growDays = TOTAL watered days from seed to ripe; each watered day
      // moves progress by 1/growDays and the stage follows (5 stages).
      p.progress += 1 / crop.growDays;
      p.watered = false;
      p.dryDays = 0;
      p.stage = Math.min(4, Math.floor(p.progress * 5));
      if (p.stage >= 4) p.progress = 1;
    } else {
      p.dryDays += 1;
      if (p.dryDays >= 2) { // two dry days in a row: withers
        p.crop = null; p.stage = 0; p.progress = 0; p.watered = false; p.dryDays = 0;
        state.message = 'A thirsty crop withered. Water every day!';
      }
    }
  }

  state.day = newDay;
  if (state.day > YEAR_DAYS) {
    state.over = true;
    state.won = state.coins >= ECONOMY.goalCoins;
    state.message = state.won
      ? 'A year of harvests. The garden fed the whole village!'
      : 'The year is over. The garden will wait for next spring.';
    return;
  }
  rollWeather(state);
  if (state.weather !== WEATHER.RAIN) state.message = `${SEASONS[seasonOfDay(state.day)].name}, day ${dayInSeason(state.day)}. ${state.weather === WEATHER.CLOUD ? 'Cloudy' : 'Sunny'}.`;
  spawnPests(state);
  refreshOrders(state);
  // Bees wake up each morning.
  state.bees = [];
  for (let i = 0; i < 3; i += 1) {
    state.bees.push({ x: 300 + state.rand() * 900, y: 120 + state.rand() * 450, t: state.rand() * 6.28, speed: 0.4 + state.rand() * 0.5 });
  }
}

export function resetWorld(state) {
  const fresh = newWorld(state.seed);
  Object.assign(state, fresh);
}

export function totalHarvestValue(state) {
  let v = 0;
  for (const c of CROPS) v += (state.harvest[c.id] || 0) * c.sell;
  return v;
}
