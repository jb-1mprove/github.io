// Drives the real app in Chromium, served from a subpath like GitHub Pages.
// Needs Playwright: NODE_PATH=<where it is installed> node tests/e2e.cjs [screenshot dir]
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const shots = process.argv[2];
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'prayer-'));
const site = path.join(root, 'github.io');
fs.cpSync(path.join(__dirname, '..'), site, { recursive: true, filter: (f) => !f.includes('.git/') });
const PORT = 8765;
const URL = `http://localhost:${PORT}/github.io/`;
const server = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: root, stdio: 'ignore' });

const LIST = `# Family
## Sample person A {daily}
- Strength for today
- A good conversation
## Sample person B {daily, pick=2}
- First request
- Second request
- Third request
- Fourth request
- Fifth request
# Friends
${Array.from({ length: 24 }, (_, i) => `## Sample friend ${i + 1}${i === 20 ? ' {focus}' : ''}\n- Peace and rest in a full week\n- Wisdom for a decision about work`).join('\n')}
# Groups
## Sample group without requests
## Sample reading {daily}
A line of plain text that is part of a reading.
`;
const day = (n) => new Date(2030, 2, 1 + n, 7, 0, 0);
const passed = [];
const ok = (name) => { passed.push(name); console.log('ok  ', name); };

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'en-GB', acceptDownloads: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const shot = async (name) => shots && (await page.waitForTimeout(800), await page.screenshot({ path: path.join(shots, `${name}.png`) }));
  const btn = (name) => page.getByRole('button', { name, exact: true });
  const tab = (name) => page.locator('#tabs').getByText(name, { exact: true }).click();
  const title = () => page.locator('.card h1').textContent();
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('prayer.state')));
  const setDay = async (n) => { await page.clock.setFixedTime(day(n)); await page.goto(`${URL}#today`); await page.reload(); };
  const prayAll = async () => {
    const seen = [];
    while (await page.locator('.card').count()) {
      const name = await title();
      seen.push({ name, requests: await page.locator('.request').allTextContents() });
      await btn('Prayed').click();
    }
    return seen;
  };
  const rotating = (seen) => seen.slice(3).map((x) => x.name);

  for (let i = 0; i < 50; i++) { try { await fetch(URL); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
  await page.clock.setFixedTime(day(0));

  // First run and import
  await page.goto(URL);
  await shot('welcome');
  await btn('Import a list').click();
  await page.getByLabel('List', { exact: true }).fill('# Nothing here');
  await btn('Preview').click();
  await page.getByText('No names found').waitFor();
  await page.getByLabel('List', { exact: true }).fill(LIST);
  await btn('Preview').click();
  assert.equal(await page.locator('#import-counts').textContent(), '3 categories, 28 names, 56 requests');
  await shot('import-preview');
  await btn('Import 28 names').click();
  assert.equal(await page.locator('.position').textContent(), '1 / 12');
  ok('first-run import with preview; set is 3 daily + 9 rotating');

  // The card
  await shot('today');
  await btn('Prayed').click();
  assert.equal(await title(), 'Sample person B');
  assert.deepEqual(await page.locator('.request').allTextContents(), ['First request', 'Second request']);
  await btn('Add note').click();
  await page.keyboard.type('A small sample note');
  await btn('Save note').click();
  await page.locator('.card-notes').getByText('A small sample note').waitFor();
  await page.getByText('Second request').click();
  await page.locator('dialog textarea').fill('It went well');
  await shot('answer');
  await btn('Mark as answered').click();
  await page.locator('.request.is-answered').waitFor();
  await shot('today-note');
  ok('quick note and answered request on the card');

  await page.reload();
  assert.equal(await title(), 'Sample person B');
  await btn('Previous card').click();
  assert.equal(await title(), 'Sample person A');
  await btn('Undo prayed').click();
  assert.equal((await state()).items[0].lastPrayedAt, null);
  ok('resumes after reload; back and undo');

  const first = await prayAll();
  assert.equal(first.length, 12);
  assert.equal(first[3].name, 'Sample friend 21', 'starred first');
  await page.getByText('Done for today').waitFor();
  await page.getByText('1 day in a row').waitFor();
  await page.getByText('9 of 25 prayed for').waitFor();
  await shot('done');
  await btn('Pray for a few more').click();
  assert.equal(await page.locator('.position').textContent(), '13 / 15');
  await btn('Skip today').click();
  const extra = await prayAll();
  assert.equal(extra.length, 2);
  ok('pray through all, done screen, a few more, skip');

  // Following days
  await setDay(1);
  const second = await prayAll();
  const before = new Set([...rotating(first), ...extra.map((x) => x.name)]);
  assert.ok(rotating(second).every((x) => !before.has(x)), 'nobody repeats on day 2');
  assert.equal(rotating(second)[0], 'Sample friend 9', 'the skipped one is first in line');
  assert.deepEqual(second[1].requests, ['Third request', 'Fourth request']);
  ok('next day: different, longest-waiting set; pick rotates; skipped item is next');
  await setDay(2);
  await page.evaluate(() => document.querySelector('.card h1').textContent);
  const third = await prayAll();
  assert.ok(!rotating(third).includes('Sample friend 21'));
  assert.deepEqual(third[1].requests, ['First request', 'Fifth request']);
  await setDay(3);
  assert.equal(await page.locator('.position').textContent(), '1 / 12');
  const fourth = await prayAll();
  assert.equal(rotating(fourth)[0], 'Sample friend 21');
  ok('starred item returns on day 4, others wait for the round');

  // List
  await tab('List');
  await shot('list');
  await page.getByRole('searchbox').fill('friend 2');
  assert.equal(await page.locator('.item-row').count(), 6);
  await page.getByRole('searchbox').fill('');
  await btn('Add name').click();
  await page.getByLabel('Name', { exact: true }).fill('Sample newcomer');
  await page.getByLabel('Category', { exact: true }).selectOption('+');
  await page.getByLabel('Category name').fill('New sample category');
  await btn('Add request').click();
  await page.keyboard.type('A typed request');
  await shot('editor');
  await btn('Save').click();
  await page.getByRole('heading', { name: 'New sample category' }).waitFor();
  await btn('Edit category New sample category').click();
  await btn('Move up').click();
  await btn('Cancel').click();
  assert.deepEqual(await page.locator('.group h2').allTextContents(), ['Family', 'Friends', 'New sample category', 'Groups']);
  await page.locator('.item-open', { hasText: 'Sample newcomer' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Changed');
  await page.keyboard.press('Escape');
  await btn('Discard').click();
  await page.waitForFunction(() => !document.querySelector('dialog'));
  await page.locator('.item-open', { hasText: 'Sample newcomer' }).click();
  await btn('Pray for this now').click();
  assert.equal(await title(), 'Sample newcomer');
  await btn('Prayed').click();
  await tab('List');
  await page.locator('.item-open', { hasText: 'Sample newcomer' }).click();
  await btn('Archive').click();
  await page.getByText('Archived (1)').waitFor();
  await btn('Edit category New sample category').click();
  await btn('Delete').click();
  await page.locator('dialog').last().getByRole('button', { name: 'Delete' }).click();
  await page.getByText('Archived (1)').waitFor({ state: 'detached' });
  ok('list: search, add, reorder, discard, pray now, archive, delete category');

  // Answered and history
  await tab('Answered');
  await page.getByText('It went well').waitFor();
  await shot('answered');
  await tab('History');
  await page.locator('.day.prayed').first().waitFor();
  assert.equal(await page.locator('.day.prayed').count(), 4);
  await page.locator('.day.prayed').first().click();
  assert.ok(await page.locator('.day-detail li').count() >= 12);
  await shot('history');
  ok('answered list and history calendar');

  // Backup round trip
  await tab('Settings');
  await page.locator('#backup-nudge').waitFor();
  await shot('settings');
  const [download] = await Promise.all([page.waitForEvent('download'), btn('Save a backup').click()]);
  const file = path.join(root, 'backup.json');
  await download.saveAs(file);
  await page.locator('#backup-nudge').waitFor({ state: 'detached' });
  const full = await state();
  const [txt] = await Promise.all([page.waitForEvent('download'), btn('Export list as text').click()]);
  const text = fs.readFileSync(await txt.path(), 'utf8');
  assert.match(text, /## Sample person B \{daily, pick=2\}\n- First request\n- Third request/);
  await btn('Erase all data').click();
  await btn('Continue').click();
  await btn('Erase everything').click();
  await page.getByText('A few names each morning').waitFor();
  assert.equal((await state()).items.length, 0);
  const restore = async (f) => {
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), btn('Restore a backup').click()]);
    await chooser.setFiles(f);
  };
  fs.writeFileSync(path.join(root, 'bad.json'), '{"a":1}');
  await restore(path.join(root, 'bad.json'));
  await page.getByText('not a backup').waitFor();
  await restore(file);
  await page.locator('dialog').getByRole('button', { name: 'Restore a backup' }).click();
  await page.locator('#tabs').waitFor();
  const back = await state();
  for (const key of ['categories', 'items', 'days', 'cycle']) assert.deepEqual(back[key], full[key], key);
  ok('export, erase, restore gives identical data; bad file refused; text export');

  await tab('Settings');
  await restore(file);
  await btn('Merge').click();
  await page.getByText('Backup restored').waitFor();
  assert.equal((await state()).items.length, full.items.length);
  ok('merging the same backup changes nothing');

  // Settings
  await btn('More').click();
  await page.getByText('applies from tomorrow').waitFor();
  await page.locator('label', { hasText: 'Dark' }).click();
  await page.locator('label', { hasText: 'Nederlands' }).click();
  await page.getByRole('heading', { name: 'Instellingen' }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'nl');
  await shot('settings-dark-nl');
  await setDay(4);
  assert.equal(await page.locator('.position').textContent(), '1 / 13');
  await shot('today-dark-nl');
  ok('language, theme and names per day persist');

  // Offline
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  server.kill();
  await new Promise((r) => setTimeout(r, 300));
  await page.goto(`${URL}?fresh=1`);
  await page.locator('.card h1').waitFor();
  ok('opens offline with the server stopped');
  await context.setOffline(false);

  // New release
  const again = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: root, stdio: 'ignore' });
  try {
    for (let i = 0; i < 50; i++) { try { await fetch(URL); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
    const html = path.join(site, 'index.html');
    fs.writeFileSync(html, fs.readFileSync(html, 'utf8').replace('</body>', '<!-- next release --></body>'));
    const sw = path.join(site, 'sw.js');
    fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace(/const VERSION = '.*';/, "const VERSION = 'next';"));
    await page.goto(URL);
    await Promise.all([page.waitForEvent('load'), btn('Vernieuwen').click()]);
    assert.match(await page.content(), /next release/);
    assert.deepEqual(await page.evaluate(() => caches.keys()), ['prayer-shell-next']);
    ok('a new release is offered and applied');
  } finally { again.kill(); }

  // Layout checks at a small phone, in both languages
  await page.setViewportSize({ width: 320, height: 568 });
  for (const lang of ['Nederlands', 'English']) {
    await page.goto(`${URL}#settings`);
    await page.locator('label', { hasText: lang }).click();
    for (const r of ['today', 'list', 'answered', 'history', 'settings']) {
      await page.goto(`${URL}#${r}`);
      await page.waitForTimeout(50);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(wide <= 0, `${lang} ${r} overflows by ${wide}`);
      const small = await page.evaluate(() => [...document.querySelectorAll('button:not(.day), #tabs a, summary')]
        .filter((b) => b.offsetParent && b.getBoundingClientRect().height < 44).map((b) => b.textContent));
      assert.deepEqual(small, [], `${lang} ${r}`);
    }
  }
  await shot('small-settings');
  ok('no sideways overflow at 320px; buttons at least 44px high');

  assert.deepEqual(errors.filter((e) => !/Failed to load resource|ERR_/.test(e)), []);
  ok('no console errors');
  await browser.close();
  console.log(`\n${passed.length} checks passed`);
})().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => {
  server.kill();
  fs.rmSync(root, { recursive: true, force: true });
  setTimeout(() => process.exit(), 500).unref();
  if (process.exitCode) process.exit();
});
