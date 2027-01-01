// node --test tests/logic.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../js/logic.js';
import { parseList, countParsed, addParsed, toText } from '../js/text.js';

const on = (n, hour = 8) => new Date(2030, 0, 1 + n, hour);
const json = (x) => JSON.parse(JSON.stringify(x));
const build = (text, lang) => {
  const s = L.emptyState(on(0), lang);
  addParsed(s, parseList(text), on(0));
  s.onboarded = true;
  return s;
};
const group = (name, n, flags = () => '', request = (i) => `Request ${i}`) =>
  `# ${name}\n` + Array.from({ length: n }, (_, i) => `## ${name} ${i + 1}${flags(i + 1)}\n- ${request(i + 1)} for ${name}`).join('\n') + '\n';
const names = (s, day) => day.entries.map((e) => L.findItem(s, e.itemId).name);
function prayAll(s, n, each = () => {}) {
  const day = L.ensureDay(s, on(n));
  for (let here, k = 0; (here = L.current(s, day, on(n))) && k < 200; k++) {
    each(here);
    L.goOn(s, day, here, on(n));
  }
  return day;
}
const passOpening = (s, n) => {
  const day = L.ensureDay(s, on(n));
  for (let here; (here = L.current(s, day, on(n))) && !here.entry;) L.goOn(s, day, here, on(n));
  return day;
};
const byName = (s, name) => s.items.find((i) => i.name === name);

test('parses the format, old flags and new', () => {
  const p = parseList(`## Early\n# One\r\n## A {daily}\n- r1\n* r2\n• r3\nplain line\n\n## B {daily, pick=3, last}\n## C { Focus , pick = 2 }\n## D {not a flag}\n## T {text, last}\nA paragraph.\n#Two\nstray\n## E\n# one\n## F\n- # hash`);
  assert.deepEqual(p.categories.map((c) => [c.name, c.items.map((i) => i.name)]),
    [['General', ['Early']], ['One', ['A', 'B', 'C', 'D {not a flag}', 'T', 'F']], ['Two', ['E']]]);
  const [a, b, c, , t, f] = p.categories[1].items;
  assert.deepEqual(a, { name: 'A', type: 'person', daily: true, pick: null, focus: false, last: false, requests: ['r1', 'r2', 'r3', 'plain line'] });
  assert.deepEqual([b.daily, b.pick, b.last, b.requests], [true, 3, true, []]);
  assert.deepEqual([c.focus, c.pick], [true, 2]);
  assert.deepEqual([t.type, t.last, t.daily, t.requests], ['text', true, false, ['A paragraph.']]);
  assert.deepEqual(f.requests, ['# hash']);
  assert.deepEqual(p.ignored, ['stray']);
  assert.deepEqual(countParsed(p), { categories: 3, items: 8, requests: 6 });
});

test('text export reads back the same and leaves the opening out', () => {
  const s = build('# One\n## A {daily, pick=2, focus, last}\n- x\n- y\n## B {text}\nProse\n# Two\n## C');
  const text = toText(s);
  assert.equal(toText(build(text)), text);
  assert.match(text, /## A \{daily, pick=2, focus, last\}/);
  assert.doesNotMatch(text, /Praise/);
  addParsed(s, parseList('# ONE\n## New'), on(0));
  assert.equal(s.categories.length, 2);
});

test('session order: opening, daily, rotating, always last', () => {
  const s = build('# A\n## Day walk {daily}\n## Me {daily, last}\n## Spouse {daily}\n# B\n## P1\n## P2\n# C\n## Closing {text, last, daily}');
  const seen = [];
  prayAll(s, 0, (x) => seen.push(x.item.name));
  assert.deepEqual(seen.slice(0, 5), ['Praise & worship', 'Forgiveness', 'Thanksgiving', 'Day walk', 'Spouse']);
  assert.deepEqual(seen.slice(5, 7).sort(), ['P1', 'P2']);
  assert.deepEqual(seen.slice(7), ['Me', 'Closing']);
});

test('the opening leaves no trace in days, history or the next day', () => {
  const s = build(group('G', 2));
  const before = json([s.items, s.days]);
  const day = passOpening(s, 0);
  assert.deepEqual(json(s.items), before[0], 'nothing written on the steps or people');
  assert.ok(day.entries.every((e) => !L.isResolved(e)));
  assert.deepEqual(L.prayedDates(s), []);
  L.enoughForToday(day, on(0));
  assert.deepEqual(L.prayedDates(s), []);
  assert.doesNotMatch(JSON.stringify(s.days), /opening-/);
  L.ensureDay(s, on(1));
  assert.deepEqual(L.openingOf(s, on(1)), { date: '2030-01-02', done: [], thanks: null });
});

test('no category above the cap while others can fill the day; it relaxes when they cannot', () => {
  const s = build(group('Big', 15) + group('Mid', 12) + group('Small', 6) + group('One', 1) + group('Two', 2));
  for (let n = 0; n < 30; n++) {
    const counts = {};
    for (const x of names(s, prayAll(s, n))) counts[x.split(' ')[0]] = (counts[x.split(' ')[0]] ?? 0) + 1;
    assert.ok(Math.max(...Object.values(counts)) <= 3, `day ${n} ${JSON.stringify(counts)}`);
    assert.equal(Object.values(counts).reduce((a, b) => a + b), 9);
  }
  const only = build(group('Only', 20) + group('Other', 1));
  assert.equal(L.ensureDay(only, on(0)).entries.length, 9);
});

test('everyone comes round, about as often as the People screen says', () => {
  const s = build(group('Big', 15) + group('Mid', 12) + group('Small', 6) + group('One', 1) + group('Two', 2) + group('Five', 15));
  const promise = L.daysToComeRound(s);
  const turns = {};
  for (let n = 0; n < 60; n++) for (const x of names(s, prayAll(s, n))) (turns[x] ??= []).push(n);
  assert.equal(Object.keys(turns).length, 51);
  const longest = Math.max(...Object.values(turns).flatMap((t) => t.slice(1).map((d, k) => d - t[k])));
  assert.ok(longest <= promise + 2, `${longest} days against ${promise}`);
});

test('ties differ by day but a rebuild on the same day gives the same set', () => {
  const s = build(group('A', 20) + group('B', 20) + group('C', 20));
  const first = names(s, L.ensureDay(s, on(0)));
  L.refreshUntouchedDay(s, on(0));
  assert.deepEqual(names(s, s.days['2030-01-01']), first);
  const other = json(s);
  other.days = {};
  assert.notDeepEqual(names(other, L.ensureDay(other, on(1))), first);
});

test('identical requests are kept apart where possible', () => {
  const same = () => 'The same words';
  const s = build(group('A', 3, undefined, same).replaceAll(' for A', '') + group('B', 3, undefined, same).replaceAll(' for B', '') + group('C', 3) + group('D', 3));
  for (let n = 0; n < 12; n++) {
    const texts = prayAll(s, n).entries.map((e) => L.findItem(s, e.itemId).requests[0].text);
    const need = texts.filter((t) => t === 'The same words').length;
    if (need <= 5) for (let k = 1; k < texts.length; k++) assert.notEqual(texts[k], texts[k - 1], `day ${n}`);
  }
});

test('starred items return every three or four days, within a third of the places', () => {
  const s = build(group('S', 5, () => ' {focus}') + group('A', 20) + group('B', 20) + group('C', 20));
  const turns = {};
  for (let n = 0; n < 24; n++) {
    const day = names(s, prayAll(s, n));
    assert.ok(day.filter((x) => x.startsWith('S')).length <= 3);
    for (const x of day) (turns[x] ??= []).push(n);
  }
  for (let i = 1; i <= 5; i++) turns[`S ${i}`].forEach((d, k, t) => k && assert.ok([3, 4].includes(d - t[k - 1])));
});

test('missed days do not pile up; one quiet line after more than three days', () => {
  const s = build(group('A', 15) + group('B', 15) + group('C', 15));
  assert.equal(L.ensureDay(s, on(0)).away, false);
  assert.equal(L.ensureDay(s, on(3)).away, false);
  const day = L.ensureDay(s, on(40));
  assert.equal(day.entries.length, 9);
  assert.equal(day.away, true);
  assert.equal(L.ensureDay(s, on(41)).away, false);
});

test('a quick-added person is not in today’s set, is in tomorrow’s, and stays promised until prayed for', () => {
  const s = build(group('A', 15) + group('B', 15) + group('C', 15));
  L.ensureDay(s, on(0));
  const cat = L.unsortedCategory(s, on(0), 'nl');
  assert.equal(cat.name, 'Nog indelen');
  for (let i = 0; i < 5; i++) s.items.push(L.newItem({ name: `New ${i}`, categoryId: cat.id, order: i, next: L.tomorrow(on(0)) }, on(0)));
  L.refreshUntouchedDay(s, on(0));
  assert.ok(!names(s, s.days['2030-01-01']).some((x) => x.startsWith('New')));
  const isNew = (x) => x.startsWith('New');
  const day = L.ensureDay(s, on(1));
  assert.equal(names(s, day).filter(isNew).length, 5, 'even above the cap');
  L.refreshUntouchedDay(s, on(1));
  L.setShort(s, day, true, on(1));
  assert.equal(names(s, day).filter(isNew).length, 5, 'even on a short day');
  const copy = L.normalise(json(s), on(1));
  const device = L.emptyState(on(1));
  L.merge(device, copy);
  assert.equal(byName(device, 'New 0').next, '2030-01-02');
  passOpening(s, 1);
  L.notToday(s, day, L.current(s, day, on(1)), on(1));
  while (L.current(s, day, on(1))) L.goOn(s, day, L.current(s, day, on(1)), on(1));
  assert.deepEqual(s.items.filter((i) => i.next).length, 1, 'only the one set aside is still promised');
  assert.equal(names(s, L.ensureDay(s, on(2))).filter(isNew).length, 1);
});

test('shorter today keeps opening and daily, three from the list, and locks once people start', () => {
  const s = build(`# D\n## Daily {daily}\n## End {daily, last}\n${group('A', 15)}${group('B', 15)}`);
  const day = L.ensureDay(s, on(0));
  assert.equal(day.entries.length, 11);
  L.setShort(s, day, true, on(0));
  assert.equal(day.entries.length, 5);
  assert.equal(names(s, day).at(-1), 'End');
  assert.equal(L.sequence(s, day, on(0)).length, 8);
  L.setShort(s, day, false, on(0));
  assert.equal(day.entries.length, 11);
  passOpening(s, 0);
  L.goOn(s, day, L.current(s, day, on(0)), on(0));
  L.setShort(s, day, true, on(0));
  assert.equal(day.entries.length, 11);
});

test('enough for today: same ending, unreached people stay due, and it can continue', () => {
  const s = build(group('A', 15) + group('B', 15));
  const day = passOpening(s, 0);
  L.goOn(s, day, L.current(s, day, on(0)), on(0));
  L.enoughForToday(day, on(0));
  assert.equal(L.current(s, day, on(0)), null);
  assert.equal(L.prayedFor(s, day).length, 1);
  assert.ok(L.somethingLeft(s, day, on(0)));
  assert.equal(s.items.filter((i) => i.lastPrayedAt).length, 1);
  // Looking back stays within what was reached.
  L.move(s, day, -1, on(0));
  assert.equal(L.current(s, day, on(0)).item.id, day.entries[0].itemId);
  L.move(s, day, 1, on(0));
  assert.equal(L.current(s, day, on(0)), null);
  L.continueAfterAll(day, on(0));
  assert.equal(L.current(s, day, on(0)).item.id, day.entries[1].itemId);
});

test('undo restores the item and the day exactly', () => {
  const s = build('# A\n## P {daily, pick=2}\n- 1\n- 2\n- 3\n## Q {daily}\n- x');
  prayAll(s, 0);
  const day = passOpening(s, 1);
  s.items.find((i) => i.name === 'P').next = '2030-01-02';
  for (const act of [L.goOn, L.notToday]) {
    const here = L.current(s, day, on(1));
    const before = json([s.items, day.entries]);
    act(s, day, here, on(1, 9));
    assert.notDeepEqual(json([s.items, day.entries]), before);
    L.undo(s, day, here.entry, on(1, 10));
    assert.deepEqual(json([s.items, day.entries]), before);
  }
  // Also when it was the one that ended the day.
  while (L.current(s, day, on(1))) L.goOn(s, day, L.current(s, day, on(1)), on(1));
  assert.ok(day.endedAt);
  L.undo(s, day, day.entries.at(-1), on(1));
  assert.equal(day.endedAt, null);
});

test('requests per day rotate; pinned ones are always there; looking at all changes nothing', () => {
  const s = build('## A {daily, pick=2}\n- 1\n- 2\n- 3\n- 4\n- 5\n- 6');
  const item = byName(s, 'A');
  item.requests[5].pinned = true;
  const shown = [];
  for (let n = 0; n < 3; n++) {
    const day = L.ensureDay(s, on(n));
    shown.push(L.cardRequests(item, day.entries[0], day.date).map((r) => r.text).join(''));
    prayAll(s, n);
  }
  assert.deepEqual(shown, ['126', '346', '156']);
  const day = L.ensureDay(s, on(3));
  const first = L.cardRequests(item, day.entries[0], day.date)[0];
  Object.assign(first, { closed: 'dropped', closedAt: on(3).toISOString() });
  assert.equal(L.cardRequests(item, day.entries[0], day.date).length, 3, 'a request closed today stays in view');
});

test('texts are moved past, never prayed for, but still take turns', () => {
  const s = build('## T {text}\nProse\n## P');
  const day = prayAll(s, 0);
  assert.deepEqual(L.prayedFor(s, day).map((i) => i.name), ['P']);
  assert.ok(byName(s, 'T').lastPrayedAt);
  assert.ok(day.endedAt);
});

test('thanksgiving: up to three, longest unseen first, stable in a day', () => {
  const s = build('## P\n- asked');
  const r = byName(s, 'P').requests[0];
  Object.assign(r, { closed: 'answered', closedAt: on(-5).toISOString() });
  for (let i = 0; i < 4; i++) L.addBlessing(s, `Blessing ${i}`, on(-1));
  const ids = (n) => L.thanksToday(s, on(n)).map((x) => x.record.id);
  const a = ids(0);
  assert.equal(a.length, 3);
  assert.deepEqual(ids(0), a);
  L.addBlessing(s, 'Added during the step', on(0));
  assert.equal(ids(0).length, 4);
  const b = ids(1);
  assert.ok(b.filter((x) => a.includes(x)).length <= 1);
  assert.deepEqual(L.thanksToday(build('## P'), on(0)), []);
});

test('own lines for a step take turns without being recorded', () => {
  const s = build('## P');
  const step = L.findItem(s, L.PRAISE);
  assert.deepEqual(L.stepLines(step, on(0)), ['Praise Him for who He is.']);
  step.requests = ['a', 'b', 'c'].map((x) => L.newRequest(x, on(0)));
  const before = json(step);
  assert.equal(new Set([0, 1, 2].flatMap((n) => L.stepLines(step, on(n)))).size, 3);
  assert.deepEqual(json(step), before);
});

test('mid-day: archive, delete, add more, pray now', () => {
  const s = build(group('A', 10) + group('B', 10));
  const day = passOpening(s, 0);
  L.findItem(s, day.entries[1].itemId).archived = true;
  s.items = s.items.filter((i) => i.id !== day.entries[2].itemId);
  L.goOn(s, day, L.current(s, day, on(0)), on(0));
  assert.equal(L.current(s, day, on(0)).entry, day.entries[3]);
  prayAll(s, 0);
  assert.ok(day.endedAt);
  L.addMore(s, day, on(0));
  assert.equal(L.liveEntries(s, day).filter((e) => !L.isResolved(e)).length, 3);
  L.enoughForToday(day, on(0));
  const target = L.activeItems(s).find((i) => !day.entries.some((e) => e.itemId === i.id));
  L.prayNow(s, target, on(0));
  assert.equal(L.current(s, day, on(0)).item, target);
  L.goOn(s, day, L.current(s, day, on(0)), on(0));
  assert.equal(L.current(s, day, on(0)), null, 'back to the ending');
});

test('day arithmetic survives a clock change', () => {
  assert.equal(L.daysBetween('2030-03-30', '2030-04-01'), 2);
  assert.equal(L.daysBetween('2030-10-26', '2030-10-28'), 2);
});

/* ---------- saved data ---------- */

const v1 = () => JSON.parse(readFileSync(new URL('./schema1.json', import.meta.url), 'utf8'));

test('schema 1 moves to schema 2 without losing anything', () => {
  const old = v1();
  const copy = json(old);
  const day = new Date(Object.keys(old.days).sort().at(-1) + 'T12:00:00');
  const s = L.normalise(old, day, 'nl');
  assert.deepEqual(old, copy, 'the input is left alone');
  assert.equal(s.schema, 2);
  const people = s.items.filter((i) => i.type === 'person');
  assert.deepEqual(people.map((i) => [i.id, i.name, i.daily, i.pick, i.focus, i.archived, i.lastPrayedAt, i.notes.length]),
    old.items.map((i) => [i.id, i.name, i.daily, i.pick, i.focus, i.archived, i.lastPrayedAt, i.notes.length]));
  const answered = old.items.flatMap((i) => i.requests).filter((r) => r.answeredAt);
  assert.ok(answered.length > 0);
  for (const r of answered) {
    const now = people.flatMap((i) => i.requests).find((x) => x.id === r.id);
    assert.deepEqual([now.closed, now.closedAt, now.answerNote], ['answered', r.answeredAt, r.answerNote]);
  }
  assert.deepEqual(Object.keys(s.days), Object.keys(old.days));
  assert.deepEqual(L.allSteps(s).map((i) => i.name), ['Lof en aanbidding', 'Vergeving', 'Dank']);
  assert.deepEqual(L.normalise(json(s), day), s, 'loading again changes nothing');
  // The fixture's last day was under way: it carries on with people, not with the opening.
  assert.ok(L.current(s, L.ensureDay(s, day), day).entry);
  // A day that was built but not begun starts with the opening.
  const fresh = v1();
  for (const e of Object.values(fresh.days).at(-1).entries) e.prayedAt = e.skippedAt = null;
  const f = L.normalise(fresh, day, 'en');
  assert.equal(L.current(f, L.ensureDay(f, day), day).item.id, L.PRAISE);
});

test('newer and unusable data are refused', () => {
  assert.throws(() => L.normalise({ ...L.emptyState(), schema: 3 }), /newer/);
  assert.throws(() => L.normalise({ hello: 1 }), /invalid/);
  assert.throws(() => L.normalise(null), /invalid/);
});

function full() {
  const s = build('# A\n## P {daily, pick=2}\n- 1\n- 2\n- 3\n## Q\n## T {text, last}\nProse');
  prayAll(s, 0);
  const p = byName(s, 'P');
  p.notes.push(L.newNote('Note', on(0)));
  p.requests[0].pinned = true;
  Object.assign(p.requests[1], { closed: 'answered', closedAt: on(0).toISOString(), answerNote: 'How' });
  Object.assign(p.requests[2], { closed: 'dropped', closedAt: on(0).toISOString() });
  byName(s, 'Q').next = '2030-01-09';
  L.addBlessing(s, 'A blessing', on(0));
  L.addBlessing(s, 'Another', on(0));
  L.thanksToday(s, on(1));
  L.findItem(s, L.PRAISE).name = 'Reworded';
  L.findItem(s, L.PRAISE).updatedAt = on(1).toISOString();
  L.findItem(s, L.PRAISE).requests.push(L.newRequest('My line', on(1)));
  L.findItem(s, L.FORGIVENESS).archived = true;
  s.items.push(L.newItem({ type: 'opening', name: 'My own step', order: 3 }, on(1)));
  Object.assign(s.settings, { textSize: 2, button: 'next', showCount: true, sort: 'longest', folded: { x: true }, language: 'nl', askBackup: true });
  return s;
}

test('a backup holds every field', () => {
  const s = full();
  assert.deepEqual(L.normalise(json(s), on(1)), s);
});

test('merging: same backup changes nothing, steps are not doubled, edits win over defaults', () => {
  const s = full();
  const before = json(s);
  L.merge(s, L.normalise(json(s), on(2)));
  assert.deepEqual(json(s), before);

  const device = L.emptyState(on(2), 'nl');
  L.merge(device, L.normalise(json(s), on(2)));
  assert.equal(L.allSteps(device).length, 4);
  assert.equal(L.findItem(device, L.PRAISE).name, 'Reworded');
  assert.equal(L.findItem(device, L.PRAISE).requests.length, 1);
  assert.equal(device.blessings.length, 2);

  L.merge(s, L.normalise(v1(), on(3), 'en'));
  assert.equal(L.allSteps(s).length, 4);
  assert.equal(L.findItem(s, L.PRAISE).name, 'Reworded', 'an old backup does not undo the wording');
});

test('built-in names follow the language only while untouched; defaults can be restored', () => {
  const s = full();
  L.translateBuiltIns(s, 'nl');
  assert.deepEqual(L.allSteps(s).map((i) => i.name), ['Reworded', 'Vergeving', 'Dank', 'My own step']);
  L.restoreDefaultSteps(s, on(2), 'nl');
  assert.deepEqual(L.allSteps(s).map((i) => [i.name, i.archived]),
    [['Lof en aanbidding', false], ['Vergeving', false], ['Dank', false], ['My own step', false]]);
  assert.equal(L.findItem(s, L.PRAISE).requests.length, 1, 'his own lines are kept');
});

test('the old-backup sign needs a month and a change', () => {
  const s = build('## P');
  assert.equal(L.backupIsOld(s, on(40)), false);
  prayAll(s, 20);
  assert.equal(L.backupIsOld(s, on(25)), false);
  assert.equal(L.backupIsOld(s, on(40)), true);
  s.settings.lastBackupAt = on(21).toISOString();
  assert.equal(L.backupIsOld(s, on(80)), false);
});
