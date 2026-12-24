/**
 * Browser smoke test for the no-key state (no Google Maps key needed).
 *
 * Usage:
 *   bun run dev            # terminal 1 (http://127.0.0.1:5174)
 *   bun run smoke          # terminal 2
 *
 * Set CHROME_PATH if Chromium is not in the Playwright cache.
 */
import { chromium } from 'playwright-core';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const baseUrl = process.env.SMOKE_URL || 'http://127.0.0.1:5174/';

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const cache = join(homedir(), '.cache', 'ms-playwright');
  if (existsSync(cache)) {
    for (const dir of readdirSync(cache).filter((d) => d.startsWith('chromium-')).sort().reverse()) {
      const candidate = join(cache, dir, 'chrome-linux64', 'chrome');
      if (existsSync(candidate)) return candidate;
    }
  }
  return undefined; // playwright-core will use its own resolution / channel
}

const browser = await chromium.launch({
  executablePath: findChrome(),
  args: ['--no-sandbox'],
});
const failures = [];
const check = (name, ok) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  if (!ok) failures.push(name);
};

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const consoleErrors = [];
  const badResponses = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('response', (res) => {
    if (res.status() >= 400) badResponses.push(`${res.status()} ${res.url()}`);
  });

  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  check('no-key badge visible', await page.getByText('بدون مفتاح خرائط').first().isVisible());
  check('map-unavailable empty state visible', await page.getByTestId('map-unavailable').isVisible());
  check('empty state explains key', (await page.getByTestId('map-unavailable').innerText()).includes('الخريطة تحتاج مفتاح Google Maps'));
  check('no illustrative pins', (await page.getByRole('button', { name: /عيادة تجريبية — الشمال/ }).count()) === 0);
  check('selected clinic card visible', await page.getByTestId('clinic-flat-card').isVisible());
  check(
    'no horizontal overflow (desktop)',
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  );

  // Default: only the selected clinic. Show-all reveals the rest.
  check('show-all toggle visible', await page.getByTestId('show-all-toggle').isVisible());
  await page.getByTestId('show-all-toggle').click();
  await page.waitForTimeout(300);
  check('all places list appears', await page.getByTestId('all-places-list').isVisible());
  await page.locator('[data-testid="all-places-list"] button', { hasText: 'الشمال' }).click();
  await page.waitForTimeout(300);
  check(
    'list selection updates card',
    (await page.getByTestId('clinic-flat-card').innerText()).includes('عيادة تجريبية — الشمال')
  );
  await page.getByTestId('show-all-toggle').click();
  await page.waitForTimeout(300);
  check(
    'clinic-only hides the rest again',
    (await page.getByTestId('all-places-list').count()) === 0
  );

  // Open route panel and use a quick start (works offline).
  await page.getByRole('button', { name: 'الطريق', exact: true }).first().click();
  await page.getByRole('button', { name: 'وسط المنزلة' }).click();
  await page.waitForTimeout(400);
  const bodyText = await page.locator('body').innerText();
  check('estimated route shown', bodyText.includes('مسافة تقديرية'));
  check('distance shown', /كم|م\b/.test(bodyText));

  // Clinic search filters the list.
  await page.getByLabel('بحث في العيادات').fill('الجنوب');
  await page.waitForTimeout(300);
  const listButtons = await page.locator('aside ul button').allInnerTexts();
  check(
    'clinic search filters',
    listButtons.length === 1 && listButtons[0].includes('الجنوب')
  );

  // Escape closes the drawer.
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // Language toggle switches direction.
  await page.getByRole('button', { name: 'Switch to English' }).click();
  await page.waitForTimeout(300);
  check(
    'english LTR',
    await page.evaluate(() => document.documentElement.dir === 'ltr')
  );
  check('english no-key badge', await page.getByText('No maps key').first().isVisible());

  // Mobile viewport.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  check(
    'no horizontal overflow (mobile)',
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  );

  const realErrors = consoleErrors.filter(
    (e) => !e.includes('favicon') && !e.includes('net::ERR')
  );
  check(`no console errors (${realErrors.length})`, realErrors.length === 0);
  if (realErrors.length) console.log(realErrors.join('\n'));
  check(`no bad responses (${badResponses.length})`, badResponses.length === 0);
  if (badResponses.length) console.log(badResponses.join('\n'));
} finally {
  await browser.close();
}

if (failures.length > 0) {
  console.error(`\nSmoke failed: ${failures.join(', ')}`);
  process.exit(1);
}
console.log('\nSmoke passed.');
