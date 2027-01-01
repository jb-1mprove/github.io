// Drives the real app in Chromium, served from a subpath like GitHub Pages.
// Needs Playwright: NODE_PATH=<where it is installed> node tests/e2e.cjs [screenshot dir]
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('node:child_process');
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
const serve = async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: root, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { await fetch(URL); break; } catch { await sleep(100); } }
  return server;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const LIST = `# My days
## Walk through the day {daily}
- The meetings and tasks of today
# Family
## Sample person A {daily}
- Strength for today
- A good conversation this week
- Rest in a busy season
- Joy in the work that is waiting
## Sample myself {daily, last, pick=2}
- First request
- Second request
- Third request
- Fourth request
- Fifth request
# Friends
${Array.from({ length: 14 }, (_, i) => `## Sample friend ${i + 1}${i === 4 ? ' {focus}' : ''}\n- Peace and rest in a full week`).join('\n')}
# Church
${Array.from({ length: 10 }, (_, i) => `## Sample leader ${i + 1}\n- Faithful in the work`).join('\n')}
# Neighbours
## Sample neighbours
## Sample colleague
- Recovery
- A way to talk about faith
# Closing
## Sample closing prayer {text, daily, last}
This is a sample paragraph that stands in for the words of a prayer. It is long enough to run over several lines, so that the prose layout can be seen as it would be read in the morning.
A second sample paragraph follows, a little shorter than the first.
`;
const OPENING = { en: ['Praise & worship', 'Forgiveness', 'Thanksgiving'], nl: ['Lof en aanbidding', 'Vergeving', 'Dank'] };
const day = (n) => new Date(2030, 2, 1 + n, 7, 0, 0);
let passed = 0;
const ok = (name) => { passed++; console.log('ok  ', name); };
const processes = [];

async function open(browser, options = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'en-GB', acceptDownloads: true, ...options,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
  const p = {
    context, page, errors,
    shot: async (name) => shots && (await sleep(500), await page.screenshot({ path: path.join(shots, `${name}.png`) })),
    btn: (name) => page.getByRole('button', { name, exact: true }),
    key: (k) => page.locator(`[data-k="${k}"]`),
    title: () => page.locator('#view h1').textContent(),
    state: () => page.evaluate(() => JSON.parse(localStorage.getItem('prayer.state.v2'))),
    requests: () => page.locator('.card .request').allTextContents(),
    setDay: async (n) => { await page.clock.setFixedTime(day(n)); await page.goto(`${URL}#today`); await page.reload(); },
    press: async (k) => { await sleep(420); await page.locator(`[data-k="${k}"]`).click(); },
    menu: async (name) => { await page.locator('[data-k="more"]').click(); await page.locator('dialog').getByRole('button', { name, exact: true }).click(); },
    /** Press the main button until the ending (or until `stop` is on screen). */
    through: async (stop) => {
      const seen = [];
      while (await page.locator('.session').count()) {
        const name = await p.title();
        if (name === stop) break;
        seen.push({ name, requests: await p.requests() });
        await p.press('main');
      }
      return seen;
    },
    importList: async (text, words = ['Import a list', 'List', 'Preview', /^Import \d+ names$/]) => {
      await p.btn(words[0]).click();
      await page.getByLabel(words[1], { exact: true }).fill(text);
      await p.btn(words[2]).click();
      await page.getByRole('button', { name: words[3] }).click();
    },
  };
  return p;
}

(async () => {
  let server = await serve();
  processes.push(() => server.kill());
  const browser = await chromium.launch();
  processes.push(() => browser.close());

  /* ---------- a few mornings ---------- */
  const a = await open(browser);
  const { page } = a;
  await page.clock.setFixedTime(day(0));
  await page.goto(URL);
  await a.shot('welcome');
  await a.btn('Import a list').click();
  await page.getByLabel('List', { exact: true }).fill('# Nothing here');
  await a.btn('Preview').click();
  await page.getByText('No names found').waitFor();
  await page.getByLabel('List', { exact: true }).fill(LIST);
  await a.btn('Preview').click();
  assert.equal(await page.locator('#import-counts').textContent(), '6 categories, 30 names, 38 requests');
  await a.shot('import-preview');
  await a.btn('Import 30 names').click();

  assert.equal(await a.title(), OPENING.en[0]);
  assert.ok(await page.locator('#tabs').isHidden());
  assert.equal(await page.locator('input, textarea').count(), 0, 'nothing to fill in');
  await a.shot('opening-praise');
  await page.locator('[data-k="main"]').dblclick();
  assert.equal(await a.title(), OPENING.en[1], 'a double tap moves one step');
  await page.getByText('Nothing is kept here.').waitFor();
  assert.equal(await page.locator('.card button, .card input').count(), 0, 'forgiveness has no input');
  await a.shot('opening-forgiveness');
  await a.press('main');
  assert.equal(await a.title(), OPENING.en[2]);
  await a.btn('Add a blessing').click();
  await page.keyboard.type('A sample blessing');
  await page.keyboard.press('Enter');
  await page.locator('.thanks').getByText('A sample blessing').waitFor();
  assert.equal((await a.state()).blessings.length, 1);
  await a.press('main');
  ok('first-run import; opening comes first, asks nothing; double tap is harmless; blessing saved');

  assert.equal(await a.title(), 'Walk through the day');
  await a.press('main');
  assert.equal(await a.title(), 'Sample person A');
  assert.equal(await page.locator('.marker').getAttribute('aria-label'), 'Card 2 of 13');
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'H1');
  await a.shot('card-full');

  // Notes: a draft survives a reload, leaving the field keeps it, and the tap still lands.
  await a.btn('Add a note').click();
  await page.keyboard.type('A half-typed note');
  await page.reload();
  assert.equal(await a.title(), 'Sample person A');
  assert.equal(await page.locator('[data-draft]').inputValue(), 'A half-typed note');
  await page.locator('[data-draft]').click();
  await page.keyboard.press('End');
  await page.keyboard.type(', finished');
  await a.shot('card-note');
  await a.press('main');
  assert.notEqual(await a.title(), 'Sample person A');
  let s = await a.state();
  const personA = s.items.find((i) => i.name === 'Sample person A');
  assert.deepEqual(personA.notes.map((n) => n.text), ['A half-typed note, finished']);
  assert.ok(personA.lastPrayedAt);

  await a.press('back');
  await page.getByText('Prayed for today').waitFor();
  await a.shot('card-prayed');
  await a.press('aside');
  s = await a.state();
  assert.equal(s.items.find((i) => i.name === 'Sample person A').lastPrayedAt, null);
  await a.menu('Mark as answered');
  await page.locator('dialog').getByRole('button', { name: 'A good conversation this week' }).click();
  await page.locator('.requests').getByText('Answered', { exact: true }).waitFor();
  await a.btn('Add how it was answered').click();
  await page.keyboard.type('It was a good evening');
  await a.press('main');
  assert.equal((await a.state()).items.find((i) => i.name === 'Sample person A').requests[1].answerNote, 'It was a good evening');
  ok('note draft survives a reload and is kept on leaving; back and undo; answered from More');

  await a.menu('Open person page');
  await page.getByText('Notes and answered prayers').waitFor();
  await a.btn('Back').click();
  await a.shot('card-brief');
  const first = await a.through();
  assert.deepEqual(first.slice(-2).map((x) => x.name), ['Sample myself', 'Sample closing prayer']);
  assert.equal(first.length, 11);
  assert.deepEqual(first.at(-2).requests, ['First request', 'Second request']);
  const people1 = first.slice(0, 9).map((x) => x.name);
  for (const g of ['friend', 'leader']) assert.ok(people1.filter((x) => x.includes(g)).length <= 4);
  for (let k = 1; k < 9; k++) assert.notDeepEqual([first[k].requests, k], [first[k - 1].requests.length ? first[k - 1].requests : null, k]);
  await page.getByText('That is enough for today.').waitFor();
  assert.doesNotMatch((await page.locator('.ending').textContent()).replace(/Sample \w+ \d+/g, ''), /\d/, 'the ending counts nothing');
  assert.ok(await page.locator('#tabs').isVisible());
  await a.shot('ending');
  await page.reload();
  assert.equal(await a.title(), 'Amen.');
  ok('the morning ends with the marked-last cards and "Amen."; reopening rests there');

  await a.btn('Look back').click();
  assert.equal(await a.title(), 'Sample closing prayer');
  await a.press('main');
  assert.equal(await a.title(), 'Amen.');
  await a.btn('A few more').click();
  assert.equal((await a.through()).length, 3);
  ok('look back; a few more');

  // Quick add, person page
  await a.key('tab-people').click();
  await page.getByText('Keep a copy of your list').waitFor();
  await a.shot('people');
  await a.key('add').click();
  await page.getByLabel('Name', { exact: true }).fill('sample neigh');
  await a.btn('Add to Sample neighbours').waitFor();
  await page.getByLabel('Name', { exact: true }).fill('Sample newcomer');
  await page.getByLabel('Request (optional)').fill('A first request');
  await a.shot('quick-add');
  await a.btn('Add').last().click();
  await page.getByText('Comes up tomorrow.').waitFor();
  await a.btn('Done').click();
  await page.locator('summary', { hasText: 'Unsorted' }).click();
  await page.locator('.person-row', { hasText: 'Sample newcomer' }).click();
  assert.match(page.url(), /#person-/);
  await a.btn('Add a request').click();
  await page.keyboard.type('A second request');
  await a.btn('Save').click();
  await a.btn('Change: A second request').click();
  await a.btn('No longer needed').click();
  await page.getByText('2030, no longer needed').waitFor();
  await a.btn('Change: A second request').click();
  await a.btn('Pray for this again').click();
  assert.equal(await page.locator('.kept .request').count(), 2);
  await a.key('page-edit').click();
  await page.getByLabel('Name', { exact: true }).fill('Changed');
  await page.keyboard.press('Escape');
  await a.btn('Discard').click();
  await page.waitForFunction(() => !document.querySelector('dialog'));
  await page.goto(`${URL}#person-missing`);
  await page.getByText('no longer on your list').waitFor();
  ok('quick add with matches; person page actions; unsaved form asks; unknown person handled');

  await page.goto(`${URL}#people`);
  await page.getByRole('searchbox').fill('recovery');
  assert.equal(await page.locator('.person-row').count(), 1);
  await page.getByRole('searchbox').fill('');
  await page.getByLabel('Longest ago').check();
  await page.locator('.rows').getByText('Not yet').first().waitFor();
  await a.shot('people-longest');
  await page.getByLabel('My order').check();
  await a.key('categories').click();
  const order = () => page.locator('.managed h3').allTextContents();
  assert.deepEqual((await order()).slice(0, 2), ['My days', 'Family']);
  await a.btn('Move up: Family').click();
  assert.deepEqual((await order()).slice(0, 2), ['Family', 'My days']);
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Move down: Family', 'focus stays with the row');
  await a.btn('Move down: Family').click();
  assert.deepEqual((await order()).slice(0, 2), ['My days', 'Family']);
  await a.shot('categories');
  await a.btn('Done').click();
  ok('search, sort, categories');

  // Next day
  await a.setDay(1);
  assert.equal(await a.title(), OPENING.en[0]);
  await a.through('Thanksgiving');
  await page.getByText('It was a good evening').waitFor();
  await page.getByText('Answered on 1 March 2030').waitFor();
  await a.shot('opening-thanks');
  const second = await a.through();
  const people2 = second.slice(3, -2).map((x) => x.name);
  assert.ok(people2.includes('Sample newcomer'));
  assert.equal(people2.length, 9);
  assert.ok(people2.filter((x) => /friend|leader/.test(x)).every((x) => !people1.includes(x)), 'the large categories move on');
  assert.deepEqual(second.at(-2).requests, ['Third request', 'Fourth request']);
  ok('next day: thanks for what was answered; newcomer included; different people; requests take turns');

  // Shorter, enough, swipe
  await a.setDay(2);
  await a.btn('Shorter today').click();
  await page.getByText('Three people from your list today.').waitFor();
  await a.shot('shorter');
  await page.reload();
  await a.through('Walk through the day');
  assert.equal(await page.locator('.marker').getAttribute('aria-label'), 'Card 1 of 7');
  const swipe = (from, to) => page.evaluate(([x0, x1]) => {
    const el = document.querySelector('.card');
    const touch = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: 300 });
    el.dispatchEvent(new TouchEvent('touchstart', { touches: [touch(x0)], changedTouches: [touch(x0)], bubbles: true }));
    el.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [touch(x1)], bubbles: true }));
  }, [from, to]);
  await sleep(420);
  await swipe(300, 120);
  assert.equal(await a.title(), 'Sample person A');
  assert.equal((await a.state()).items.find((i) => i.name === 'Walk through the day').lastPrayedAt, day(2).toISOString());
  await sleep(420);
  await swipe(120, 300);
  assert.equal(await a.title(), 'Walk through the day');
  await sleep(420);
  await swipe(10, 300);
  assert.equal(await a.title(), 'Walk through the day', 'screen edge is left alone');
  await a.menu('Enough for today');
  assert.equal(await a.title(), 'Amen.');
  assert.equal(await page.locator('.names').textContent(), 'You prayed for Walk through the day.');
  await a.btn('Continue after all').click();
  assert.equal(await a.title(), 'Sample person A');
  await a.press('aside');
  await a.menu('Enough for today');
  ok('shorter today; swipes do what the buttons do; enough for today and continue');

  await a.setDay(9);
  await page.getByText('Nothing has piled up.').waitFor();
  await a.menu('Go to People and Journal');
  await a.key('tab-journal').click();
  await page.getByText('Prayed on 3 days this month.').waitFor();
  await a.shot('journal');
  await page.locator('.day.prayed').first().click();
  await page.evaluate(() => scrollTo(0, 9e5));
  await a.shot('journal-days');
  assert.doesNotMatch(await page.locator('main').textContent(), /streak|%/);
  await a.btn('Change: A sample blessing').click();
  await a.btn('Edit').click();
  await page.keyboard.press('End');
  await page.keyboard.type(', edited');
  await a.btn('Save').click();
  await page.getByText('A sample blessing, edited').waitFor();
  ok('away for a week: one quiet line; journal with one plain sentence; blessings can change');

  // Settings
  await a.key('settings').click();
  await a.shot('settings');
  await a.key('step-opening-praise').click();
  await a.btn('Edit step').click();
  await page.getByLabel('Your own lines, one per line').fill('My first line\nMy second line');
  await a.btn('Save').click();
  await a.key('add-step').click();
  await page.getByLabel('Title').fill('A step of my own');
  await a.btn('Save').click();
  await a.btn('Move up: Forgiveness').click();
  assert.match(await page.locator('#opening li').first().textContent(), /Forgiveness/);
  await a.btn('Move down: Forgiveness').click();
  assert.match(await page.locator('#opening li').first().textContent(), /Praise/);
  await a.key('step-opening-forgiveness').click();
  await a.btn('Switch off').click();
  await page.getByText('Switched off').waitFor();
  await page.locator('#opening').scrollIntoViewIfNeeded();
  await a.shot('settings-opening');
  await page.getByLabel('Prayed', { exact: true }).check();
  await a.key('show-count').check();
  await a.key('tab-today').click();
  assert.match(await page.locator('.lines').textContent(), /My (first|second) line/);
  await a.press('main');
  assert.equal(await a.title(), OPENING.en[2]);
  await a.press('main');
  assert.equal(await a.title(), 'A step of my own');
  await a.press('main');
  await page.getByText('1 of 13').waitFor();
  assert.equal(await page.locator('[data-k="main"]').textContent(), 'Prayed');
  await page.goto(`${URL}#settings`);
  await a.key('restore-steps').click();
  await a.btn('Restore').click();
  await page.getByText('Switched off').waitFor({ state: 'detached' });
  ok('opening steps: own lines, added, switched off, restored; button label and count');

  // Backup
  const [download] = await Promise.all([page.waitForEvent('download'), a.key('export').click()]);
  const file = path.join(root, 'backup.json');
  await download.saveAs(file);
  const before = await a.state();
  const [txt] = await Promise.all([page.waitForEvent('download'), a.key('export-text').click()]);
  const text = fs.readFileSync(await txt.path(), 'utf8');
  assert.match(text, /## Sample myself \{daily, pick=2, last\}/);
  assert.match(text, /## Sample closing prayer \{daily, last, text\}/);
  await a.key('erase').click();
  await a.btn('Continue').click();
  await a.btn('Erase everything').click();
  await page.getByText('A small part of your list each morning').waitFor();
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), []);
  const restore = async (f) => {
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), a.btn('Restore a backup').click()]);
    await chooser.setFiles(f);
  };
  fs.writeFileSync(path.join(root, 'bad.json'), '{"a":1}');
  await restore(path.join(root, 'bad.json'));
  await page.getByText('not a backup').waitFor();
  await restore(file);
  await page.locator('dialog').getByRole('button', { name: 'Restore a backup' }).click();
  await page.waitForFunction(() => localStorage.getItem('prayer.state.v2'));
  const after = await a.state();
  for (const k of ['categories', 'items', 'blessings', 'days', 'openingToday']) assert.deepEqual(after[k], before[k], k);
  await page.goto(`${URL}#settings`);
  await restore(file);
  await a.btn('Merge').click();
  await page.getByText('Backup restored').waitFor();
  assert.deepEqual((await a.state()).items, before.items);
  ok('backup, erase, restore is identical; merging it again changes nothing');

  // Offline, then a new release
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await a.context.setOffline(true);
  server.kill();
  await sleep(300);
  await page.goto(`${URL}?fresh=1`);
  await page.locator('#view h1').waitFor();
  assert.ok(await page.evaluate(async () => { await document.fonts.load('400 20px Literata'); return document.fonts.check('400 20px Literata'); }));
  ok('opens offline with the server stopped, font included');
  await a.context.setOffline(false);
  server = await serve();
  const html = path.join(site, 'index.html');
  fs.writeFileSync(html, fs.readFileSync(html, 'utf8').replace('</body>', '<!-- next release --></body>'));
  const sw = path.join(site, 'sw.js');
  fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace(/const VERSION = '.*';/, "const VERSION = 'next';"));
  await page.goto(`${URL}#people`);
  await Promise.all([page.waitForEvent('load'), a.btn('Use it now').click()]);
  assert.match(await page.content(), /next release/);
  ok('a new release is offered outside the session and applied');
  assert.deepEqual(a.errors, []);
  await a.context.close();

  /* ---------- upgrade from schema 1 ---------- */
  const old = fs.readFileSync(path.join(__dirname, 'schema1.json'), 'utf8');
  const b = await open(browser, { locale: 'nl-NL', colorScheme: 'dark' });
  await b.page.clock.setFixedTime(day(3));
  await b.page.goto(`${URL}manifest.webmanifest`);
  await b.page.evaluate((v) => localStorage.setItem('prayer.state', v), old);
  await b.page.goto(URL);
  assert.equal(await b.title(), OPENING.nl[0]);
  await b.shot('nl-dark-praise');
  assert.equal(await b.page.evaluate(() => localStorage.getItem('prayer.state')), old, 'the old data is kept as it was');
  assert.equal((await b.state()).items.length, JSON.parse(old).items.length + 3);
  await b.through('Dank');
  await b.page.getByText('It went well').waitFor();
  await b.press('main');
  await b.shot('nl-dark-card');
  await b.through();
  await b.shot('nl-dark-ending');
  for (const old2 of ['list', 'history']) {
    await b.page.goto(`${URL}#${old2}`);
    await b.page.locator(`[data-k="tab-${old2 === 'list' ? 'people' : 'journal'}"][aria-current]`).waitFor();
  }
  await b.shot('nl-dark-journal');
  ok('upgrade from schema 1 in Dutch and dark; old copy kept; old addresses work');

  // Data we cannot read is never written over
  for (const [value, message] of [['{"schema":99,"items":[]}', 'nieuwere versie'], ['not json', 'kon niet worden gelezen']]) {
    await b.page.evaluate((v) => localStorage.setItem('prayer.state.v2', v), value);
    await b.page.goto(`${URL}#people`);
    await b.page.reload();
    await b.page.getByText(message).first().waitFor();
    await b.page.evaluate(() => dispatchEvent(new Event('focus')));
    assert.equal(await b.page.evaluate(() => localStorage.getItem('prayer.state.v2')), value);
  }
  await b.shot('nl-dark-blocked');
  await b.btn('Opnieuw beginnen').click();
  await b.page.locator('dialog').getByRole('button', { name: 'Opnieuw beginnen' }).click();
  await b.page.getByText('Elke ochtend een klein deel').waitFor();
  assert.equal(await b.page.evaluate(() => localStorage.getItem('prayer.set-aside')), 'not json');
  assert.deepEqual(b.errors, []);
  await b.context.close();
  ok('newer or unreadable data blocks writing; starting again sets it aside');

  /* ---------- small screens, large text, both languages and themes ---------- */
  for (const [lang, scheme, size, width, height] of [
    ['en', 'light', 100, 320, 568], ['nl', 'dark', 100, 320, 568], ['nl', 'light', 200, 390, 844], ['en', 'dark', 200, 320, 568], ['nl', 'light', 200, 320, 568]]) {
    const c = await open(browser, { locale: lang, colorScheme: scheme, viewport: { width, height } });
    const tag = `${lang}-${scheme}-${size}-${width}`;
    await c.page.clock.setFixedTime(day(0));
    if (size !== 100) await c.page.addInitScript((pct) => {
      addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = `${pct}%`; });
    }, size);
    await c.page.goto(URL);
    await c.importList(LIST, lang === 'nl' ? ['Lijst importeren', 'Lijst', 'Voorbeeld bekijken', /^\d+ namen importeren$/] : undefined);
    const check = async (where) => {
      await sleep(60);
      const r = await c.page.evaluate((screen) => {
        const shown = (el) => el.checkVisibility() && !el.closest('.sr');
        const all = [...document.querySelectorAll('button, #tabs a, summary, a.person-row, .options label, .toggle')].filter(shown);
        const texts = [...document.querySelectorAll('#view *, #tabs *, dialog *')].filter((el) => shown(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()));
        const main = document.querySelector('.session .primary')?.getBoundingClientRect();
        return {
          wide: Math.max(innerWidth, document.documentElement.scrollWidth,
            ...[...all, ...texts, ...document.querySelectorAll('input, select, textarea')].filter(shown).map((el) => el.getBoundingClientRect().right)) - screen,
          small: all.filter((el) => el.getBoundingClientRect().height < 43.9).map((el) => el.textContent),
          tiny: texts.filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16).map((el) => el.textContent),
          // Within one menu every row has an icon or none has; only the arrows go without a word.
          mixed: [...document.querySelectorAll('.menu')].some((m) => new Set([...m.children].map((b) => !!b.querySelector('.icon'))).size > 1),
          wordless: all.filter((el) => !el.textContent.trim() && !(el.matches('.arrow') && el.getAttribute('aria-label') && el.offsetWidth >= 44)).length,
          icons: all.flatMap((el) => [...el.querySelectorAll(':scope > .icon')]).every((i) => i.closest('#tabs, .more-below') || i.getBoundingClientRect().width >= 1.1 * parseFloat(getComputedStyle(i.parentNode).fontSize)),
          reach: !main || (main.top >= 0 && main.bottom <= innerHeight + 1),
        };
      }, width);
      assert.ok(r.wide <= 0.5, `${tag} ${where}: ${r.wide}px too wide`);
      assert.deepEqual([r.small, r.tiny, r.reach, r.mixed, r.wordless, r.icons], [[], [], true, false, 0, true], `${tag} ${where}`);
    };
    await c.shot(`${tag}-praise`);
    const sheet = async (where) => {
      await c.page.locator('dialog').waitFor();
      await check(where);
      await c.shot(`${tag}-${where}`);
      await c.page.keyboard.press('Escape');
      await c.page.locator('dialog').waitFor({ state: 'detached' });
    };
    while (await c.page.locator('.session').count()) {
      const name = await c.title();
      await check(name);
      if (name === 'Sample person A' || name === 'Sample closing prayer') await c.shot(`${tag}-${name.split(' ')[1]}`);
      if (name.startsWith('Sample friend')) {
        await c.key('more').click();
        await sheet('more');
      }
      await c.press('main');
    }
    await check('ending');
    await c.shot(`${tag}-ending`);
    for (const r of ['people', 'journal', 'settings']) {
      await c.page.goto(`${URL}#${r}`);
      await check(r);
      await c.shot(`${tag}-${r}`);
    }
    await c.page.locator('#opening').evaluate((el) => el.scrollIntoView());
    await c.shot(`${tag}-opening`);
    await c.key('step-opening-praise').click();
    await sheet('step-menu');
    await c.page.goto(`${URL}#people`);
    await c.key('categories').click();
    await sheet('categories');
    await c.page.locator('.person-row').nth(1).click();
    await c.page.locator('.kept .btn').first().click();
    await sheet('request');
    await check('person');
    await c.shot(`${tag}-person`);
    await c.key('page-edit').click();
    await check('form');
    await c.shot(`${tag}-form`);
    assert.deepEqual(c.errors, []);
    await c.context.close();
    ok(`${tag}: no overflow, targets ≥44px, text ≥16px, main button in reach`);
  }

  /* ---------- nothing allowed: no storage, no service worker; then the single-file preview ---------- */
  const d = await open(browser);
  await d.page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } });
    Object.defineProperty(navigator, 'serviceWorker', { get() { throw new DOMException('denied', 'SecurityError'); } });
  });
  await d.page.goto(URL);
  await d.page.getByText('does not let the app keep anything').waitFor();
  await d.importList(LIST);
  assert.equal((await d.through()).length, 16);
  assert.equal(await d.title(), 'Amen.');
  await d.key('tab-people').click();
  await d.page.getByText('does not let the app keep anything').waitFor();
  assert.deepEqual(d.errors, []);
  await d.context.close();
  ok('works without storage and service worker, and says so');

  const bundle = path.join(root, 'bundle.html');
  execFileSync('node', [path.join(__dirname, '../tools/bundle.mjs'), bundle]);
  const e = await open(browser);
  const outside = [];
  e.page.on('request', (r) => /^https?:/.test(r.url()) && outside.push(r.url()));
  await e.page.setContent('<style>body{margin:0}iframe{border:0;width:100%;height:100vh}</style><iframe sandbox="allow-scripts"></iframe>');
  await e.page.locator('iframe').evaluate((el, doc) => { el.srcdoc = doc; }, fs.readFileSync(bundle, 'utf8'));
  const frame = e.page.frameLocator('iframe');
  await frame.getByRole('button', { name: 'Import a list' }).click();
  await frame.getByLabel('List', { exact: true }).fill(LIST);
  await frame.getByRole('button', { name: 'Preview' }).click();
  await frame.getByRole('button', { name: 'Import 30 names' }).click();
  for (let k = 0; k < 16; k++) { await sleep(450); await frame.locator('[data-k="main"]').click(); }
  await frame.getByText('Amen.').waitFor();
  await frame.locator('[data-k="tab-people"]').click();
  await frame.locator('.person-row').first().click();
  await frame.getByText('Notes and answered prayers').waitFor();
  assert.ok(await e.page.frames()[1].evaluate(async () => (await document.fonts.load('400 20px Literata')).length > 0));
  assert.deepEqual([outside, e.errors], [[], []]);
  await e.page.goto(`file://${bundle}`);
  await e.importList(LIST);
  assert.equal(await e.title(), OPENING.en[0]);
  ok('single-file preview runs in a sandboxed frame and on its own, without requests');

  console.log(`\n${passed} checks passed`);
})().catch((e) => { console.error(e); process.exitCode = 1; }).finally(async () => {
  for (const stop of processes) await Promise.resolve(stop()).catch(() => {});
  fs.rmSync(root, { recursive: true, force: true });
  process.exit();
});
