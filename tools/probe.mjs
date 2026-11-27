// Interaction probe: drives the site in headless Chromium and checks the
// budget math end to end — add/delete a transaction, edit a plan, add to
// a goal, create a goal, switch months, reload (persistence) — and saves
// screenshots of the two pages not covered by shots.json.
// Usage: node tools/probe.mjs [port]
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const port = Number(process.argv[1 + 1] || 8904);
let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failures++;
}

const server = spawn(process.execPath, ['serve.ts', '--port', String(port)], {
  cwd: repo, stdio: ['ignore', 'pipe', 'pipe'],
});
await new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('server did not start')), 10000);
  server.stdout.on('data', () => { clearTimeout(timer); resolve(); });
  server.stderr.on('data', (d) => process.stderr.write(d));
});

const browser = await chromium.launch({
  executablePath: `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`,
  args: ['--no-sandbox', '--disable-gpu'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

  const text = async (sel) => (await page.locator(sel).first().innerText().catch(() => '')).trim();

  // 1. Dashboard seed totals
  await page.goto(`http://127.0.0.1:${port}/index.html#/`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true);
  const cards = await page.locator('.card-value').allInnerTexts();
  check('dashboard income $5,400.00', cards[0] === '$5,400.00', cards[0]);
  check('dashboard spent $3,429.12', cards[1] === '$3,429.12', cards[1]);
  check('dashboard saved $1,220.00', cards[2] === '$1,220.00', cards[2]);
  check('dashboard left $750.88', cards[3] === '$750.88', cards[3]);

  // 2. Month switch to October
  await page.locator('[data-action="month"][data-month="2026-10"]').click();
  await page.waitForTimeout(200);
  const octCards = await page.locator('.card-value').allInnerTexts();
  check('october spent $3,543.37', octCards[1] === '$3,543.37', octCards[1]);
  check('october left $636.63', octCards[3] === '$636.63', octCards[3]);
  await page.locator('[data-action="month"][data-month="2026-11"]').click();
  await page.waitForTimeout(200);

  // 3. Add a transaction: $50 groceries on Nov 27
  await page.goto(`http://127.0.0.1:${port}/index.html#/transactions`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true);
  await page.screenshot({ path: join(repo, 'screenshots', '_probe-transactions.jpg'), type: 'jpeg', quality: 80 });
  await page.fill('form[data-form="add-tx"] input[name="desc"]', 'Probe market run');
  await page.selectOption('form[data-form="add-tx"] select[name="category"]', 'groceries');
  await page.fill('form[data-form="add-tx"] input[name="amount"]', '50');
  await page.locator('form[data-form="add-tx"] button[type="submit"]').click();
  await page.waitForTimeout(300);
  const rowCount = await page.locator('.tx-table tbody tr').count();
  check('tx count grows to 44', rowCount === 44, String(rowCount));
  await page.goto(`http://127.0.0.1:${port}/index.html#/`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true);
  const afterAdd = await page.locator('.card-value').allInnerTexts();
  check('spent rises $50 to $3,479.12', afterAdd[1] === '$3,479.12', afterAdd[1]);
  check('left falls $50 to $700.88', afterAdd[3] === '$700.88', afterAdd[3]);

  // 4. Delete that transaction again
  await page.goto(`http://127.0.0.1:${port}/index.html#/transactions`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true);
  await page.fill('[data-filter="q"]', 'Probe market run');
  await page.waitForTimeout(300);
  await page.locator('[data-action="delete-tx"]').first().click();
  await page.waitForTimeout(300);
  await page.goto(`http://127.0.0.1:${port}/index.html#/`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true);
  const afterDel = await page.locator('.card-value').allInnerTexts();
  check('spent back to $3,429.12 after delete', afterDel[1] === '$3,429.12', afterDel[1]);

  // 5. Edit a plan: Groceries 620 -> 700
  await page.goto(`http://127.0.0.1:${port}/index.html#/budgets`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true);
  await page.fill('[data-budget="groceries"]', '700');
  await page.locator('[data-budget="groceries"]').press('Enter');
  await page.waitForTimeout(300);
  const planCards = await page.locator('.card-value').allInnerTexts();
  check('planned total $5,480.00', planCards[1] === '$5,480.00', planCards[1]);
  check('unallocated -$80.00', planCards[2] === '-$80.00', planCards[2]);
  // restore
  await page.fill('[data-budget="groceries"]', '620');
  await page.locator('[data-budget="groceries"]').press('Enter');
  await page.waitForTimeout(300);

  // 6. Add $100 to the emergency fund
  await page.goto(`http://127.0.0.1:${port}/index.html#/goals`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true);
  await page.fill('.goal-card >> nth=0 >> form[data-form="add-to-goal"] input[name="amount"]', '100');
  await page.locator('.goal-card >> nth=0 >> form[data-form="add-to-goal"] button[type="submit"]').click();
  await page.waitForTimeout(300);
  const goalBig = await text('.goal-big');
  check('emergency fund $6,500 of $10,000 · 65%', goalBig.includes('$6,500') && goalBig.includes('65%'), goalBig);
  // 7. Create a new goal
  await page.fill('form[data-form="new-goal"] input[name="name"]', 'New washing machine');
  await page.fill('form[data-form="new-goal"] input[name="target"]', '800');
  await page.locator('form[data-form="new-goal"] button[type="submit"]').click();
  await page.waitForTimeout(300);
  const goalNames = await page.locator('.goal-card h3').allInnerTexts();
  check('new goal appears', goalNames.includes('New washing machine'), goalNames.join(', '));

  // 8. Persistence across reload
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true);
  const goalBig2 = await text('.goal-big');
  check('goal change survives reload', goalBig2.includes('$6,500'), goalBig2);
  const goalNames2 = await page.locator('.goal-card h3').allInnerTexts();
  check('new goal survives reload', goalNames2.includes('New washing machine'));

  // 9. Reports page renders with chart + insights
  await page.goto(`http://127.0.0.1:${port}/index.html#/reports`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true);
  await page.screenshot({ path: join(repo, 'screenshots', '_probe-reports.jpg'), type: 'jpeg', quality: 80 });
  const insights = await page.locator('.insights li').count();
  check('reports has 4 insights', insights === 4, String(insights));
  const svgCount = await page.locator('section.panel svg').count();
  check('trend chart svg present', svgCount >= 1, String(svgCount));
  const insightText = await page.locator('.insights li').nth(1).innerText();
  check('insight: only utilities over', insightText.includes('Utilities'), insightText.slice(0, 120));

  check('no page/console errors', errors.length === 0, errors.join(' | '));
} finally {
  await browser.close();
  server.kill();
}
console.log(failures === 0 ? 'ALL PROBES PASSED' : `${failures} PROBE(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
