// Dewdrop Garden — every tuning number and colour in one place.
// Logical playfield is a fixed 1280x720; the renderer scales it to the window.
export const FIELD = { width: 1280, height: 720 };

// Fixed simulation step (60 Hz) — deterministic, same on every display.
export const STEP = 1 / 60;

// ---- palette: a warm, earthy garden morning (deliberate direction:
// deep leaf green + warm soil + cream paper, terracotta accent) ----
export const PALETTE = {
  skySpring: '#bfe3c0', skySummer: '#a8d8e8', skyAutumn: '#f2c98a', skyWinter: '#cfdce8',
  grass: '#7fb069', grassDark: '#5e9151', grassLight: '#93c47d',
  soil: '#7a5638', soilDark: '#5d4023', soilLight: '#96714a',
  bedEdge: '#4c3a26',
  cream: '#fdf6e3', paper: '#fffaf0', ink: '#2e2a24', muted: '#6f6a5e',
  leaf: '#4e9a51', leafDark: '#357a38', accent: '#d95f33', accentDark: '#b34a24',
  gold: '#f2b705', coin: '#f6c453', water: '#4aa8dd', waterDark: '#2b7fb8',
  panel: '#fbf3df', panelEdge: '#d9c9a3', danger: '#c0392b',
  winter: '#e8f0f5',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';

// ---- seasons: 4 seasons x 7 days = a 28-day year ----
export const SEASONS = [
  { id: 'spring', name: 'Spring', days: 7, sky: '#bfe3c0', ground: '#7fb069', particle: 'petal', particleColor: '#f7c6d3' },
  { id: 'summer', name: 'Summer', days: 7, sky: '#a8d8e8', ground: '#69a84f', particle: 'pollen', particleColor: '#fff3a0' },
  { id: 'autumn', name: 'Autumn', days: 7, sky: '#f2c98a', ground: '#a8873f', particle: 'leaf', particleColor: '#e08a3c' },
  { id: 'winter', name: 'Winter', days: 7, sky: '#cfdce8', ground: '#9db3a4', particle: 'snow', particleColor: '#ffffff' },
];
export const DAYS_PER_SEASON = 7;
export const YEAR_DAYS = 28;

// ---- crops: id, name, season affinity, grow days (watered days), yield, seed cost, sell price, colours ----
export const CROPS = [
  { id: 'strawberry', name: 'Strawberry', season: 0, growDays: 3, yield: 3, seedCost: 6, sell: 5, sprout: '#5fae4e', fruit: '#e23b3b', flower: '#ffffff' },
  { id: 'lettuce', name: 'Lettuce', season: 0, growDays: 2, yield: 2, seedCost: 4, sell: 4, sprout: '#7cc24a', fruit: '#a8d94e', flower: '#d8f79a' },
  { id: 'tomato', name: 'Tomato', season: 1, growDays: 4, yield: 4, seedCost: 8, sell: 6, sprout: '#4e9a51', fruit: '#e8542f', flower: '#ffd94d' },
  { id: 'sunflower', name: 'Sunflower', season: 1, growDays: 3, yield: 2, seedCost: 5, sell: 8, sprout: '#5fae4e', fruit: '#f2b705', flower: '#f2b705' },
  { id: 'pumpkin', name: 'Pumpkin', season: 2, growDays: 5, yield: 2, seedCost: 10, sell: 12, sprout: '#4e9a51', fruit: '#e8862f', flower: '#ffd94d' },
  { id: 'carrot', name: 'Carrot', season: 2, growDays: 3, yield: 3, seedCost: 5, sell: 5, sprout: '#6db35a', fruit: '#e8732f', flower: '#ffffff' },
  { id: 'cabbage', name: 'Cabbage', season: 3, growDays: 4, yield: 2, seedCost: 6, sell: 7, sprout: '#7fb069', fruit: '#b8d97a', flower: '#e8f0d8' },
  { id: 'kale', name: 'Kale', season: 3, growDays: 3, yield: 3, seedCost: 5, sell: 5, sprout: '#3f7d44', fruit: '#5e9151', flower: '#cfe8b0' },
];
export const cropById = (id) => CROPS.find((c) => c.id === id);

// Growth stages: 0 seed, 1 sprout, 2 growing, 3 flowering, 4 ripe.
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Flowering', 'Ripe'];

// ---- garden grid ----
export const GRID = { cols: 5, rows: 4, x: 224, y: 74, w: 1032, h: 576, gap: 10 };
export const PLOT = { w: (GRID.w - (GRID.cols - 1) * GRID.gap) / GRID.cols, h: (GRID.h - (GRID.rows - 1) * GRID.gap) / GRID.rows };

// ---- tools ----
export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', hint: 'Till grass into soil' },
  { id: 'seed', name: 'Seeds', key: '2', hint: 'Plant the chosen seed' },
  { id: 'water', name: 'Watering Can', key: '3', hint: 'Water a planted bed' },
  { id: 'harvest', name: 'Harvest Basket', key: '4', hint: 'Pick ripe crops' },
];

// ---- economy / goals ----
export const ECONOMY = {
  startCoins: 40,
  goalCoins: 600,
  startSeeds: { strawberry: 4, lettuce: 4, tomato: 2, sunflower: 2, pumpkin: 0, carrot: 0, cabbage: 0, kale: 0 },
  weedChance: 0.16,
  aphidChance: 0.12,
  rainChance: 0.25,
  cloudChance: 0.20,
  orderRewardBonus: 1.5, // orders pay sell price x this, rounded
  orderSlots: 3,
};

// ---- UI geometry (canvas coordinates) ----
export const UI = {
  topBar: { x: 0, y: 0, w: 1280, h: 62 },
  leftPanel: { x: 0, y: 62, w: 212, h: 658 },
  bottomBar: { x: 212, y: 650, w: 1068, h: 70 },
};

export const BEST_KEY = 'dewdrop-garden.best';
export const SAVE_KEY = 'dewdrop-garden.save.v1';
