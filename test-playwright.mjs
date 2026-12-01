// Playtest + screenshot script for Dewdrop Garden (Node, Playwright).
// Serves game/ with the kit's serve.ts, plays a real session through the
// mouse/keyboard, checks state at each step, and takes the 4 staged shots.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire('/home/hatch/workspace/makefun/playtest/node_modules/');
const { chromium } = require('playwright');

const BASE = 'http://localhost:8901';
const OUT = new URL('./screenshots/', import.meta.url).pathname;
const ROOT = new URL('.', import.meta.url).pathname;

const server = spawn('node', ['serve.ts', '--port', '8901'], { cwd: ROOT, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 4000));

const errors = [];
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('requestfailed', (r) => errors.push('requestfailed: ' + r.url()));

const st = async () => page.evaluate(() => {
  const s = window.__dewdrop.state;
  return { screen: s.screen, day: s.day, coins: s.coins, tool: s.tool, plots: s.plots.filter((p) => p.tilled).length, planted: s.plots.filter((p) => p.crop).length, watered: s.plots.filter((p) => p.watered).length, seeds: s.seeds, harvest: s.harvest, orders: s.orders.length, weather: s.weather, over: s.over, won: s.won };
});
const check = (name, cond, extra = '') => console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);

try {
  // ---- live playtest ----
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  let s = await st();
  check('title screen shows', s.screen === 'title', JSON.stringify(s.screen));

  await page.mouse.click(640, 502); // Start Gardening
  await page.waitForTimeout(400);
  s = await st();
  check('play screen after Start', s.screen === 'play');

  await page.mouse.click(106, 119); // Hoe
  await page.waitForTimeout(150);
  s = await st();
  check('hoe selected', s.tool === 'hoe');
  await page.mouse.click(323, 142); // till plot 0
  await page.waitForTimeout(150);
  s = await st();
  check('plot tilled', s.plots === 1, `tilled=${s.plots}`);

  await page.mouse.click(106, 181); // Seeds tool
  await page.mouse.click(100, 384); // strawberry row (select)
  await page.waitForTimeout(150);
  await page.mouse.click(323, 142); // plant
  await page.waitForTimeout(150);
  s = await st();
  check('seed planted', s.planted === 1 && s.seeds.strawberry === 3, `planted=${s.planted} seeds=${JSON.stringify(s.seeds)}`);

  await page.keyboard.press('3'); // watering can via keyboard
  await page.waitForTimeout(150);
  s = await st();
  check('watering can via key 3', s.tool === 'water');
  await page.mouse.click(323, 142); // water
  await page.waitForTimeout(150);
  s = await st();
  check('plot watered', s.watered === 1, `watered=${s.watered}`);

  // buy a seed via +1 button (tomato row, y=372+2*26=424..448, buy x=168..200, y=426..446)
  const coinsBefore = s.coins;
  await page.mouse.click(184, 436);
  await page.waitForTimeout(150);
  s = await st();
  check('seed bought', s.seeds.tomato === 3 && s.coins === coinsBefore - 8, `tomato=${s.seeds.tomato} coins=${s.coins}`);

  await page.keyboard.press(' '); // End Day via Space
  await page.waitForTimeout(300);
  s = await st();
  check('day advanced', s.day === 2, `day=${s.day}`);
  check('orders present', s.orders === 3, `orders=${s.orders}`);

  await page.keyboard.press('p'); // pause
  await page.waitForTimeout(200);
  s = await st();
  check('pause works', s.screen === 'pause');
  await page.mouse.click(640, 428); // Resume
  await page.waitForTimeout(200);
  s = await st();
  check('resume works', s.screen === 'play');

  // out-of-season plant must be refused: select pumpkin (autumn) in spring
  await page.mouse.click(100, 488); // pumpkin row y=372+4*26=476 center 488
  await page.mouse.click(531, 142); // plot 1 (grass) — need tilled first
  await page.mouse.click(106, 119); // hoe
  await page.mouse.click(531, 142); // till plot 1
  await page.mouse.click(100, 488); // pumpkin row again (select)
  await page.mouse.click(531, 142); // try plant pumpkin in spring
  await page.waitForTimeout(150);
  s = await st();
  check('out-of-season planting refused', s.planted === 1, `planted=${s.planted}`);

  // ---- full growth cycle in the real game: plant, water 3 days, harvest ----
  await page.keyboard.press('1'); // hoe
  await page.mouse.click(739, 142); // till plot 2
  await page.mouse.click(100, 384); // strawberry row (select seed tool + crop)
  await page.mouse.click(739, 142); // plant strawberry
  for (let d = 0; d < 3; d += 1) {
    await page.keyboard.press('3'); // watering can
    await page.mouse.click(739, 142); // water
    await page.keyboard.press(' '); // end day
    await page.waitForTimeout(200);
  }
  s = await st();
  check('strawberry ripe after 3 watered days', s.day === 5, `day=${s.day}`);
  await page.keyboard.press('4'); // harvest basket
  await page.mouse.click(739, 142); // harvest
  await page.waitForTimeout(150);
  s = await st();
  check('harvest yields 3 strawberries', (s.harvest.strawberry || 0) === 3, `harvest=${JSON.stringify(s.harvest)}`);
  // sell all -> coins rise
  await page.mouse.click(106, 694); // Sell all harvest
  await page.waitForTimeout(150);
  s = await st();
  check('selling pays coins', s.coins > 32, `coins=${s.coins}`);

  // ---- year-end: jump to day 28 and sleep -> game over screen ----
  await page.evaluate(() => { window.__dewdrop.state.day = 28; window.__dewdrop.state.coins = 650; });
  await page.keyboard.press(' ');
  await page.waitForTimeout(300);
  s = await st();
  check('year ends with win screen', s.over === true && s.won === true && s.screen === 'over', `over=${s.over} won=${s.won} screen=${s.screen}`);
  await page.screenshot({ path: '/tmp/dewdrop-win-check.jpg', type: 'jpeg', quality: 80 });

  // ---- staged screenshots ----
  const shots = [
    ['spring', '1-spring.jpg'],
    ['summer', '2-summer.jpg'],
    ['autumn', '3-autumn.jpg'],
    ['winter', '4-winter.jpg'],
  ];
  for (const [name, file] of shots) {
    await page.goto(`${BASE}/?shot=${name}&seed=1`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 10000 });
    await page.waitForTimeout(700); // let particles settle into a natural frame
    await page.screenshot({ path: OUT + file, type: 'jpeg', quality: 82 });
    const ss = await st();
    console.log(`SHOT  ${name}: day=${ss.day} coins=${ss.coins} planted=${ss.planted} tool=${ss.tool} weather=${ss.weather}`);
  }

  console.log(errors.length === 0 ? 'ERRORS: none' : 'ERRORS:\n' + errors.join('\n'));
} finally {
  await browser.close();
  server.kill();
}
