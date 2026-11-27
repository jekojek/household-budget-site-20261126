// Take the site's screenshots with headless Chromium: serve app/ locally,
// open each route from shots.json at its viewport, wait for the app to
// signal it rendered, and save a JPEG. Usage:
//   node tools/shots.mjs [port]
// Screenshots land in screenshots/ (names and routes from shots.json).
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const port = Number(process.argv[2] || 8903);
const shots = JSON.parse(readFileSync(join(repo, 'shots.json'), 'utf8'));
mkdirSync(join(repo, 'screenshots'), { recursive: true });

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
  for (const shot of shots) {
    const page = await browser.newPage({ viewport: shot.viewport });
    page.on('pageerror', (err) => console.error('PAGE ERROR:', shot.file, err.message));
    page.on('console', (msg) => { if (msg.type() === 'error') console.error('CONSOLE ERROR:', shot.file, msg.text()); });
    await page.goto(`http://127.0.0.1:${port}/index.html${shot.path}`, { waitUntil: 'load' });
    try {
      await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });
    } catch {
      console.error(`TIMEOUT waiting for render of ${shot.file}; saving anyway`);
    }
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(repo, 'screenshots', shot.file), type: 'jpeg', quality: 82 });
    console.log('saved', shot.file);
    await page.close();
  }
} finally {
  await browser.close();
  server.kill();
}
console.log('done');
