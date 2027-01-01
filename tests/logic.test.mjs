// node --test tests/logic.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
import { parseList, countParsed, addParsed, toText } from '../js/text.js';

const on = (n, hour = 8) => new Date(2030, 0, 1 + n, hour);
const build = (text) => {
  const s = L.emptyState(on(0));
  addParsed(s, parseList(text), on(0));
  return s;
};
const people = (n, flags = () => '') =>
  '# Group\n' + Array.from({ length: n }, (_, i) => `## Sample ${i + 1}${flags(i + 1)}\n- Request`).join('\n');
const names = (s, day) => day.entries.map((e) => L.findItem(s, e.itemId).name);
function prayAll(s, n) {
  const day = L.ensureDay(s, on(n));
  let i = 0;
  for (let e; (e = L.currentEntry(s, day));) L.markPrayed(s, day, e, new Date(+on(n) + 1000 * i++));
  return day;
}

test('parses the documented format', () => {
  const p = parseList(`## Early item\n# One\r\n## A {daily}\n- r1\n* r2\n• r3\nplain line\n\n## B {daily, pick=3}\n## C { Focus , pick = 2 }\n## D {not a flag}\n#Two\nstray\n## E\n# one\n## F\n- # hash`);
  assert.deepEqual(p.categories.map((c) => [c.name, c.items.map((i) => i.name)]),
    [['General', ['Early item']], ['One', ['A', 'B', 'C', 'D {not a flag}', 'F']], ['Two', ['E']]]);
  const [a, b, c, , f] = p.categories[1].items;
  assert.deepEqual(a, { name: 'A', daily: true, pick: null, focus: false, requests: ['r1', 'r2', 'r3', 'plain line'] });
  assert.deepEqual([b.daily, b.pick, b.requests], [true, 3, []]);
  assert.deepEqual([c.focus, c.pick], [true, 2]);
  assert.deepEqual(f.requests, ['# hash']);
  assert.deepEqual(p.ignored, ['stray']);
  assert.deepEqual(countParsed(p), { categories: 3, items: 7, requests: 5 });
});

test('text export reads back the same, and import appends by category name', () => {
  const s = build('# One\n## A {daily, pick=2, focus}\n- x\n- y\n- z\n## B\n# Two\n## C\n- q');
  const text = toText(s);
  assert.equal(toText(build(text)), text);
  addParsed(s, parseList('# ONE\n## New'), on(0));
  assert.equal(s.categories.length, 2);
  assert.deepEqual(L.itemsIn(s, s.categories[0].id).map((i) => i.name), ['A', 'B', 'New']);
});

test('dailies first, then the longest-waiting; everyone has a turn before anyone repeats', () => {
  const s = build(people(25, (i) => (i > 23 ? ' {daily}' : '')));
  const seen = [];
  for (let n = 0; n < 2; n++) {
    const day = prayAll(s, n);
    assert.deepEqual(names(s, day).slice(0, 2), ['Sample 24', 'Sample 25']);
    assert.equal(day.entries.length, 11);
    assert.ok(day.completedAt);
    seen.push(...names(s, day).slice(2));
  }
  assert.equal(new Set(seen).size, 18);
  assert.deepEqual(names(s, L.ensureDay(s, on(2))).slice(2),
    [19, 20, 21, 22, 23, 1, 2, 3, 4].map((i) => `Sample ${i}`));
});

test('the set is stable within a day, and missed days do not pile up', () => {
  const s = build(people(30));
  const day = L.ensureDay(s, on(0));
  assert.equal(L.ensureDay(s, on(0, 22)), day);
  assert.equal(L.ensureDay(s, on(40)).entries.length, 9);
});

test('unprayed and skipped items stay due', () => {
  const s = build(people(30));
  const day = L.ensureDay(s, on(0));
  L.markSkipped(s, day, day.entries[0], on(0));
  L.markPrayed(s, day, day.entries[1], on(0));
  const next = names(s, L.ensureDay(s, on(1)));
  assert.equal(next[0], 'Sample 1');
  assert.ok(!next.includes('Sample 2'));
});

test('starred items return after three days, within a third of the places', () => {
  const s = build(people(60, (i) => (i <= 5 ? ' {focus}' : '')));
  const turns = {};
  for (let n = 0; n < 24; n++) {
    const list = names(s, prayAll(s, n));
    const starred = list.filter((x) => +x.split(' ')[1] <= 5);
    assert.ok(starred.length <= 3, `day ${n}: ${starred}`);
    for (const x of list) (turns[x] ??= []).push(n);
  }
  for (let i = 1; i <= 5; i++) {
    const t = turns[`Sample ${i}`];
    for (let k = 1; k < t.length; k++) assert.ok(t[k] - t[k - 1] >= 3 && t[k] - t[k - 1] <= 4);
  }
  assert.equal(Object.keys(turns).length, 60);
});

test('starring most of the list never starves or slows the starred ones', () => {
  const s = build(people(40, (i) => (i <= 30 ? ' {focus}' : '')));
  const count = {};
  for (let n = 0; n < 60; n++) for (const x of names(s, prayAll(s, n))) count[x] = (count[x] ?? 0) + 1;
  const avg = (from, to) => { let t = 0; for (let i = from; i <= to; i++) t += count[`Sample ${i}`]; return t / (to - from + 1); };
  assert.ok(avg(1, 30) >= avg(31, 40) - 1, `${avg(1, 30)} vs ${avg(31, 40)}`);
});

test('pick shows N and rotates; answering one does not pull in another', () => {
  const s = build('## A {daily, pick=2}\n- 1\n- 2\n- 3\n- 4\n- 5');
  const shown = [];
  for (let n = 0; n < 3; n++) {
    const day = L.ensureDay(s, on(n));
    const item = s.items[0];
    shown.push(L.cardRequests(item, day.entries[0], day.date).map((r) => r.text).join());
    if (n === 2) {
      item.requests[0].answeredAt = on(2).toISOString();
      assert.equal(L.cardRequests(item, day.entries[0], day.date).length, 2);
    }
    prayAll(s, n);
  }
  assert.deepEqual(shown, ['1,2', '3,4', '1,5']);
});

test('undo restores what praying changed', () => {
  const s = build(people(12));
  prayAll(s, 0);
  const before = JSON.stringify(s.items.map((i) => [i.lastPrayedAt, i.requests.map((r) => r.lastShownAt)]));
  const day = L.ensureDay(s, on(1));
  const e = day.entries[0];
  L.markPrayed(s, day, e, on(1));
  L.undoEntry(s, day, e, on(1));
  assert.equal(JSON.stringify(s.items.map((i) => [i.lastPrayedAt, i.requests.map((r) => r.lastShownAt)])), before);
});

test('archiving and deleting mid-day, adding more, praying now', () => {
  const s = build(people(20));
  const day = L.ensureDay(s, on(0));
  L.markPrayed(s, day, day.entries[0], on(0));
  const [, second, third] = day.entries;
  L.findItem(s, second.itemId).archived = true;
  s.items = s.items.filter((i) => i.id !== third.itemId);
  assert.equal(L.liveEntries(s, day).length, 7);
  assert.equal(L.findItem(s, L.currentEntry(s, day).itemId).name, 'Sample 4');
  prayAll(s, 0);
  L.addMore(s, day, on(0));
  assert.deepEqual(names({ ...s }, { entries: day.entries.slice(-3) }), ['Sample 10', 'Sample 11', 'Sample 12']);
  L.prayNow(s, s.items.at(-1), on(0));
  assert.equal(L.findItem(s, L.currentEntry(s, day).itemId).name, 'Sample 20');
});

test('an untouched day follows list changes; a started one does not', () => {
  const s = build(people(3));
  L.ensureDay(s, on(0));
  addParsed(s, parseList('## Extra'), on(0));
  L.refreshUntouchedDay(s, on(0));
  assert.equal(s.days['2030-01-01'].entries.length, 4);
  L.markPrayed(s, s.days['2030-01-01'], s.days['2030-01-01'].entries[0], on(0));
  s.settings.perDay = 3;
  L.refreshUntouchedDay(s, on(0));
  assert.equal(s.days['2030-01-01'].entries.length, 4);
});

test('rounds and streaks', () => {
  const s = build(people(12));
  prayAll(s, 0);
  assert.deepEqual(L.cycleProgress(s), { total: 12, done: 9 });
  prayAll(s, 1);
  assert.deepEqual(L.cycleProgress(s), { total: 12, done: 12 });
  L.ensureDay(s, on(2));
  assert.deepEqual(L.cycleProgress(s), { total: 12, done: 0 });
  assert.deepEqual(L.streaks(s, on(2)), { current: 2, longest: 2 });
  prayAll(s, 5);
  assert.deepEqual(L.streaks(s, on(5)), { current: 1, longest: 2 });
  assert.deepEqual(L.streaks(s, on(8)), { current: 0, longest: 2 });
});

test('day arithmetic survives a clock change', () => {
  assert.equal(L.daysBetween('2030-03-30', '2030-04-01'), 2);
  assert.equal(L.daysBetween('2030-10-26', '2030-10-28'), 2);
});

test('backups: round trip, rejection, merge', () => {
  const s = build(people(5));
  prayAll(s, 0);
  s.items[0].notes.push({ id: 'n1', date: '2030-01-01', text: 'Note', updatedAt: on(0).toISOString() });
  s.onboarded = true;
  const copy = L.normalise(JSON.parse(JSON.stringify(s)), on(1));
  assert.deepEqual(copy, s);
  assert.throws(() => L.normalise({ hello: 1 }), /invalid/);
  assert.throws(() => L.normalise({ ...s, schema: 99 }), /newer/);

  copy.items[1].name = 'Renamed';
  copy.items[1].updatedAt = on(3).toISOString();
  s.items[2].requests.push(L.newRequest('Only here', on(2)));
  L.merge(s, copy);
  assert.equal(s.items.length, 5);
  assert.equal(s.categories.length, 1);
  assert.equal(s.items[1].name, 'Renamed');
  assert.equal(s.items[2].requests.length, 2);

  const other = build(people(2));
  L.merge(s, other);
  assert.equal(s.categories.length, 1, 'same-named categories are joined');
  assert.equal(L.sortedItems(s).length, 7);
});
