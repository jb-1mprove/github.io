// Pure rules: no DOM, no storage. Everything takes the state and a Date, so it
// can be tested without a browser.

export const SCHEMA = 2;
export const STAR_REST_DAYS = 3;
export const CATEGORY_CAP = 3;
export const SHORT_DAY = 3;
export const UNSORTED = 'category-unsorted';
const EPOCH = '1970-01-01T00:00:00.000Z'; // "never edited": any real edit wins a merge

export const PRAISE = 'opening-praise';
export const FORGIVENESS = 'opening-forgiveness';
export const THANKSGIVING = 'opening-thanksgiving';

/** Built-in names and lines, written into the data once in the language of that moment. */
export const BUILT_IN = {
  en: {
    steps: {
      [PRAISE]: ['Praise & worship', 'Praise Him for who He is.'],
      [FORGIVENESS]: ['Forgiveness', 'Ask Him for forgiveness.'],
      [THANKSGIVING]: ['Thanksgiving', 'Thank Him for all He has done.'],
    },
    general: 'General',
    unsorted: 'Unsorted',
  },
  nl: {
    steps: {
      [PRAISE]: ['Lof en aanbidding', 'Prijs Hem om wie Hij is.'],
      [FORGIVENESS]: ['Vergeving', 'Vraag Hem om vergeving.'],
      [THANKSGIVING]: ['Dank', 'Dank Hem voor alles wat Hij heeft gedaan.'],
    },
    general: 'Algemeen',
    unsorted: 'Nog indelen',
  },
};

export const uid = () =>
  globalThis.crypto?.randomUUID?.() ??
  'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));

/* ---------- dates ---------- */

export function localDate(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
const dayNumber = (ymd) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 864e5);
};
export const daysBetween = (a, b) => dayNumber(b) - dayNumber(a);
export const toDate = (ymd) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};
export const daysSince = (iso, now) => (iso ? daysBetween(localDate(new Date(iso)), localDate(now)) : Infinity);
export const tomorrow = (now) => localDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12));

/** A fixed pseudo-random number for a string: ties fall differently each day, but the same all day. */
function seeded(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

/* ---------- records ---------- */

export const newCategory = (name, order, now, id = uid()) => ({ id, name, order, updatedAt: now.toISOString() });
export const newRequest = (text, now) => ({
  id: uid(), text, pinned: false, closed: null, closedAt: null, answerNote: '', lastShownAt: null, updatedAt: now.toISOString(),
});
/** type: 'person' (or group), 'text' (prose, moved past rather than prayed for) or 'opening' (a step). */
export const newItem = (props, now) => ({
  id: uid(), type: 'person', categoryId: null, name: '', line: '', order: 0, requests: [], daily: false, last: false,
  pick: null, focus: false, archived: false, next: null, lastPrayedAt: null, notes: [], updatedAt: now.toISOString(), ...props,
});
export const newNote = (text, now, date = localDate(now)) => ({ id: uid(), date, text, updatedAt: now.toISOString() });
export const newBlessing = (text, now) => ({
  id: uid(), text, createdAt: now.toISOString(), lastShownAt: null, updatedAt: now.toISOString(),
});
export const defaultSteps = (lang) => Object.entries(BUILT_IN[lang].steps).map(([id, [name, line]], order) =>
  newItem({ id, type: 'opening', name, line, order, updatedAt: EPOCH }, new Date(EPOCH)));

export function emptyState(now = new Date(), lang = 'en') {
  return {
    schema: SCHEMA,
    createdAt: now.toISOString(),
    onboarded: false,
    categories: [],
    items: defaultSteps(lang),
    blessings: [],
    days: {},
    openingToday: null,
    settings: {
      language: null, perDay: 9, theme: 'auto', textSize: 0, button: 'amen', showCount: false, sort: 'mine', folded: {},
      askBackup: false, lastBackupAt: null, updatedAt: now.toISOString(),
    },
  };
}

/* ---------- lookups ---------- */

const byOrder = (a, b) => a.order - b.order;
export const sortedCategories = (s) => [...s.categories].sort(byOrder);
export const itemsIn = (s, categoryId) =>
  s.items.filter((i) => i.type !== 'opening' && i.categoryId === categoryId).sort(byOrder);
/** Everything on the list in list order; opening steps are not part of the list. */
export const sortedItems = (s) => sortedCategories(s).flatMap((c) => itemsIn(s, c.id));
export const activeItems = (s) => sortedItems(s).filter((i) => !i.archived);
export const allSteps = (s) => s.items.filter((i) => i.type === 'opening').sort(byOrder);
export const findItem = (s, id) => s.items.find((i) => i.id === id);
export const openRequests = (item) => item.requests.filter((r) => !r.closed);
export const nextOrder = (records) => Math.max(-1, ...records.map((r) => r.order)) + 1;
export const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function unsortedCategory(s, now, lang) {
  let c = s.categories.find((x) => x.id === UNSORTED);
  if (!c) s.categories.push((c = newCategory(BUILT_IN[lang].unsorted, nextOrder(s.categories), now, UNSORTED)));
  return c;
}

/** Names and lines he never reworded follow the interface language. */
export function translateBuiltIns(s, to) {
  const from = BUILT_IN[to === 'nl' ? 'en' : 'nl'];
  const words = BUILT_IN[to];
  for (const i of s.items) {
    if (!from.steps[i.id] || i.type !== 'opening') continue;
    if (i.name === from.steps[i.id][0]) [i.name] = words.steps[i.id];
    if (i.line === from.steps[i.id][1]) [, i.line] = words.steps[i.id];
  }
  for (const c of s.categories) {
    if (c.name === from.general) c.name = words.general;
    if (c.name === from.unsorted) c.name = words.unsorted;
  }
}

export function restoreDefaultSteps(s, now, lang) {
  const own = allSteps(s).filter((i) => !BUILT_IN.en.steps[i.id]);
  defaultSteps(lang).forEach((d) => {
    const mine = findItem(s, d.id);
    if (mine) Object.assign(mine, { name: d.name, line: d.line, order: d.order, archived: false, updatedAt: now.toISOString() });
    else s.items.push(d);
  });
  own.forEach((i, n) => { i.order = 3 + n; });
}

/* ---------- choosing who ---------- */

/**
 * Longest wait first, in whole days. Equal waits are spread over the
 * categories, then decided by the day's seed. No category gets more than
 * CATEGORY_CAP places in a day unless the day could not be filled otherwise.
 */
function pickFairly(pool, n, now, counts) {
  const seed = localDate(now);
  const queue = pool.map((i) => ({
    i, wait: daysSince(i.lastPrayedAt, now), cat: seeded(seed + i.categoryId), tie: seeded(seed + i.id),
  }));
  const chosen = [];
  const count = (q) => counts.get(q.i.categoryId) ?? 0;
  while (chosen.length < n && queue.length) {
    const under = queue.filter((q) => count(q) < CATEGORY_CAP);
    const [best] = (under.length ? under : queue).sort((a, b) =>
      (a.wait === b.wait ? 0 : b.wait - a.wait) || a.i.focus - b.i.focus || count(a) - count(b) || a.cat - b.cat || a.tie - b.tie);
    queue.splice(queue.indexOf(best), 1);
    counts.set(best.i.categoryId, count(best) + 1);
    chosen.push(best.i);
  }
  return chosen;
}

/**
 * n items from the rotation. People added since last time come first and
 * always get a place; then up to a third for starred items that have rested
 * STAR_REST_DAYS; then everyone by how long they have waited.
 */
export function chooseRotating(s, n, now, exclude = new Set()) {
  const today = localDate(now);
  const counts = new Map();
  for (const i of s.items) if (exclude.has(i.id) && !i.daily) counts.set(i.categoryId, (counts.get(i.categoryId) ?? 0) + 1);
  let pool = activeItems(s).filter((i) => !i.daily && !exclude.has(i.id) && !(i.next > today));
  const take = (from, max) => {
    const got = pickFairly(from, max, now, counts);
    pool = pool.filter((i) => !got.includes(i));
    return got;
  };
  const added = take(pool.filter((i) => i.next), Infinity);
  const room = () => Math.max(0, n - added.length);
  const starred = take(pool.filter((i) => i.focus && daysSince(i.lastPrayedAt, now) >= STAR_REST_DAYS),
    Math.min(room(), Math.max(1, Math.round(n / 3))));
  return [...added, ...starred, ...take(pool, room() - starred.length)];
}

const plain = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const shareRequest = (a, b) => {
  if (!a || !b) return false;
  const mine = new Set(openRequests(a).map((r) => plain(r.text)));
  return openRequests(b).some((r) => mine.has(plain(r.text)));
};
/** Keep two cards with the same request apart where the day allows it. */
function arrange(items, before, after) {
  const left = [...items];
  const out = [];
  while (left.length) {
    const at = left.findIndex((i) => !shareRequest(out.at(-1) ?? before, i));
    if (at < 0) break;
    out.push(...left.splice(at, 1));
  }
  for (const i of left) {
    const fits = [...out.keys(), out.length].find((n) =>
      !shareRequest(n ? out[n - 1] : before, i) && !shareRequest(i, out[n] ?? after));
    out.splice(fits ?? out.length, 0, i);
  }
  return out;
}

/** About how many days until everyone in the rotation has had a turn; 0 when nobody rotates. */
export function daysToComeRound(s) {
  const rotating = activeItems(s).filter((i) => !i.daily);
  if (!rotating.length) return 0;
  const n = s.settings.perDay;
  const starred = rotating.filter((i) => i.focus).length;
  const places = n - Math.min(Math.max(1, Math.round(n / 3)), starred / STAR_REST_DAYS);
  const largest = Math.max(...s.categories.map((c) => rotating.filter((i) => i.categoryId === c.id).length));
  const capped = rotating.length - largest >= n - CATEGORY_CAP ? largest / CATEGORY_CAP : 0;
  return Math.max(1, Math.ceil((rotating.length - starred) / places), Math.ceil(capped));
}

/* ---------- choosing which requests ---------- */

/** Today's turn for an item with "requests per day". Pinned requests come on top of these. */
export function chooseRequests(item, n, exclude = []) {
  return openRequests(item)
    .filter((r) => !r.pinned && !exclude.includes(r.id))
    .sort((a, b) => (a.lastShownAt ?? '').localeCompare(b.lastShownAt ?? ''))
    .slice(0, n).map((r) => r.id);
}

/** Requests to show on a card, in list order. Ones closed today stay visible for the day. */
export function cardRequests(item, entry, date) {
  const visible = item.requests.filter((r) => !r.closed || localDate(new Date(r.closedAt)) === date);
  if (!item.pick || item.type === 'text') return visible;
  const keep = (entry.requestIds ?? []).filter((id) => visible.some((r) => r.id === id));
  if (keep.length < item.pick) keep.push(...chooseRequests(item, item.pick - keep.length, keep));
  entry.requestIds = keep.slice(0, item.pick);
  return visible.filter((r) => r.pinned || entry.requestIds.includes(r.id));
}

/* ---------- the day ---------- */

const makeEntry = (item, extra = false) => ({
  itemId: item.id,
  ...(item.pick ? { requestIds: chooseRequests(item, item.pick) } : {}),
  prayedAt: null, readAt: null, skippedAt: null, extra,
});
export const isResolved = (e) => !!(e.prayedAt || e.readAt || e.skippedAt);
/** Nobody on the list has had a turn yet, so the set may still change. */
export const isUntouched = (day) => !day.endedAt && !day.entries.some(isResolved);

function buildEntries(s, day, now) {
  const extras = day.entries.filter((e) => e.extra && findItem(s, e.itemId));
  const dailies = activeItems(s).filter((i) => i.daily);
  const rotating = chooseRotating(s, day.short ? SHORT_DAY : s.settings.perDay, now);
  const chosen = new Set([...dailies, ...rotating]);
  const last = activeItems(s).filter((i) => i.last && chosen.has(i));
  const first = dailies.filter((i) => !i.last);
  day.entries = [
    ...first.map((i) => makeEntry(i)),
    ...extras.filter((e) => !chosen.has(findItem(s, e.itemId))),
    ...arrange(rotating.filter((i) => !i.last), first.at(-1), last[0]).map((i) => makeEntry(i)),
    ...last.map((i) => makeEntry(i)),
  ];
}

/** Today's set. Built on first use, then stable. */
export function ensureDay(s, now) {
  const date = localDate(now);
  if (s.days[date]) return s.days[date];
  // Past days only need who was in the set and what happened.
  for (const d of Object.values(s.days)) {
    d.cursor = null;
    for (const e of d.entries) {
      delete e.requestIds;
      delete e.before;
    }
  }
  const previous = Object.keys(s.days).filter((d) => d < date).sort().at(-1);
  const day = {
    date, entries: [], cursor: null, short: false, endedAt: null,
    away: !!previous && daysBetween(previous, date) > 3,
    updatedAt: now.toISOString(),
  };
  buildEntries(s, day, now);
  s.days[date] = day;
  return day;
}

/** After the list changed: as long as nobody had a turn, today's set is simply redone. */
export function refreshUntouchedDay(s, now) {
  const day = s.days[localDate(now)];
  if (day && isUntouched(day)) buildEntries(s, day, now);
}

export function setShort(s, day, short, now) {
  if (!isUntouched(day)) return;
  day.short = short;
  buildEntries(s, day, now);
}

/** Entries whose item still exists and is not archived. */
export const liveEntries = (s, day) =>
  day.entries.filter((e) => {
    const i = findItem(s, e.itemId);
    return i && !i.archived;
  });

/* ---------- the opening: kept apart from the day, and forgotten the next ---------- */

export function openingOf(s, now) {
  const date = localDate(now);
  if (s.openingToday?.date !== date) s.openingToday = { date, done: [], thanks: null };
  return s.openingToday;
}

/** His own lines for a step, one or two a day in a fixed order; otherwise its quiet line. */
export function stepLines(step, now) {
  const own = openRequests(step).map((r) => r.text);
  if (!own.length) return step.line ? [step.line] : [];
  const n = own.length >= 4 ? 2 : 1;
  const from = dayNumber(localDate(now)) * n;
  return Array.from({ length: n }, (_, k) => own[(from + k) % own.length]);
}

/** Up to three things to give thanks for: blessings and answered prayers, longest unseen first. */
export function thanksToday(s, now) {
  const opening = openingOf(s, now);
  const all = new Map();
  for (const b of s.blessings) all.set(b.id, { blessing: b, record: b });
  for (const item of s.items) {
    for (const r of item.requests) if (r.closed === 'answered') all.set(r.id, { item, request: r, record: r, key: 'thankedAt' });
  }
  if (!opening.thanks) {
    const shown = ([, x]) => x.record[x.key ?? 'lastShownAt'] ?? '';
    const picked = [...all].sort((a, b) =>
      shown(a).localeCompare(shown(b)) || seeded(opening.date + a[0]) - seeded(opening.date + b[0])).slice(0, 3);
    for (const [, x] of picked) x.record[x.key ?? 'lastShownAt'] = now.toISOString();
    opening.thanks = picked.map(([id]) => id);
  }
  return opening.thanks.map((id) => all.get(id)).filter(Boolean);
}

export function addBlessing(s, text, now) {
  const b = newBlessing(text, now);
  s.blessings.push(b);
  if (s.openingToday?.date === localDate(now) && s.openingToday.thanks) {
    b.lastShownAt = now.toISOString();
    s.openingToday.thanks.push(b.id);
  }
  return b;
}

/* ---------- moving through the session ---------- */

/** Every screen of the session: { item, entry? , done }. Once ended, only what was reached. */
export function sequence(s, day, now) {
  const { done } = openingOf(s, now);
  const steps = allSteps(s).filter((i) => !i.archived).map((item) => ({ item, done: done.includes(item.id) }));
  const cards = liveEntries(s, day).map((entry) => ({ item: findItem(s, entry.itemId), entry, done: isResolved(entry) }));
  return [...steps, ...cards].filter((x) => !day.endedAt || x.done || x.item.id === day.cursor);
}

/** What is on screen, or null for the ending. */
export function current(s, day, now) {
  const seq = sequence(s, day, now);
  return seq.find((x) => x.item.id === day.cursor) ?? (day.endedAt ? null : seq.find((x) => !x.done) ?? null);
}

function settle(s, day, now) {
  const live = liveEntries(s, day);
  if (!day.endedAt && live.length && live.every(isResolved)) day.endedAt = now.toISOString();
  day.cursor = null;
  day.updatedAt = now.toISOString();
}

/** Back (-1) or on (+1) without marking anything. */
export function move(s, day, by, now) {
  const seq = sequence(s, day, now);
  const at = seq.findIndex((x) => x === seq.find((y) => y.item.id === current(s, day, now)?.item.id));
  const target = seq[(at < 0 ? seq.length : at) + by];
  if (target || by > 0) day.cursor = target?.item.id ?? null;
}

/** The one button. Marks a person as prayed for; steps and texts are only moved past. */
export function goOn(s, day, here, now) {
  if (here.done) move(s, day, 1, now);
  else if (here.entry) resolve(s, day, here, now, here.item.type === 'text' ? 'readAt' : 'prayedAt');
  else passStep(s, day, here, now);
}
/** "Not today": nothing is recorded about a step, and a person simply stays due. */
export function notToday(s, day, here, now) {
  if (here.entry) {
    here.entry.skippedAt = now.toISOString();
    settle(s, day, now);
  } else passStep(s, day, here, now);
}
function passStep(s, day, here, now) {
  openingOf(s, now).done.push(here.item.id);
  day.cursor = null;
}

function resolve(s, day, { item, entry }, now, mark) {
  const iso = now.toISOString();
  cardRequests(item, entry, day.date);
  const turn = item.requests.filter((r) => (item.pick ? entry.requestIds.includes(r.id) : !r.closed));
  entry.before = {
    lastPrayedAt: item.lastPrayedAt, next: item.next, updatedAt: item.updatedAt,
    shown: Object.fromEntries(turn.map((r) => [r.id, r.lastShownAt])),
  };
  for (const r of turn) r.lastShownAt = iso;
  Object.assign(item, { lastPrayedAt: iso, next: null, updatedAt: iso });
  entry[mark] = iso;
  settle(s, day, now);
}

/** Take back "prayed" or "not today": the item and the day are exactly as before. */
export function undo(s, day, entry, now) {
  const item = findItem(s, entry.itemId);
  const at = entry.prayedAt ?? entry.readAt;
  if (at && entry.before) {
    const { shown, updatedAt, ...was } = entry.before;
    // Something else may have been edited since; then the item did change.
    Object.assign(item, was, { updatedAt: item.updatedAt === at ? updatedAt : now.toISOString() });
    for (const r of item.requests) if (r.id in shown) r.lastShownAt = shown[r.id];
  }
  if (day.endedAt === (at ?? entry.skippedAt)) day.endedAt = null;
  Object.assign(entry, { prayedAt: null, readAt: null, skippedAt: null });
  delete entry.before;
  day.cursor = entry.itemId;
  day.updatedAt = now.toISOString();
}

export function enoughForToday(day, now) {
  day.endedAt = now.toISOString();
  day.cursor = null;
  day.updatedAt = day.endedAt;
}
export function continueAfterAll(day, now) {
  day.endedAt = null;
  day.cursor = null;
  day.updatedAt = now.toISOString();
}
export const somethingLeft = (s, day, now) =>
  liveEntries(s, day).some((e) => !isResolved(e)) || allSteps(s).some((i) => !i.archived && !openingOf(s, now).done.includes(i.id));

const inDay = (day) => new Set(day.entries.map((e) => e.itemId));
export const moreAvailable = (s, day, now) => chooseRotating(s, 3, now, inDay(day)).length > 0;
export function addMore(s, day, now) {
  const added = chooseRotating(s, 3, now, inDay(day)).slice(0, 3).map((i) => makeEntry(i, true));
  const at = day.entries.findIndex((e) => !isResolved(e) && findItem(s, e.itemId)?.last);
  day.entries.splice(at < 0 ? day.entries.length : at, 0, ...added);
  continueAfterAll(day, now);
}

export function prayNow(s, item, now) {
  const day = ensureDay(s, now);
  if (!inDay(day).has(item.id)) {
    const at = day.entries.findIndex((e) => !isResolved(e));
    day.entries.splice(at < 0 ? day.entries.length : at, 0, makeEntry(item, true));
  }
  day.entries.find((e) => e.itemId === item.id).skippedAt = null;
  day.cursor = item.id;
  day.updatedAt = now.toISOString();
}

/* ---------- looking back ---------- */

export const prayedFor = (s, day) => day.entries.filter((e) => e.prayedAt).map((e) => findItem(s, e.itemId)).filter(Boolean);
export const prayedDates = (s) =>
  Object.values(s.days).filter((d) => d.entries.some((e) => e.prayedAt)).map((d) => d.date).sort();

/** A backup is worth mentioning when it is a month old and something changed since. */
export function backupIsOld(s, now) {
  const last = s.settings.lastBackupAt ?? s.createdAt;
  const changed = [...s.items, ...s.blessings, ...Object.values(s.days)].some((x) => x.updatedAt > last);
  return s.items.some((i) => i.type !== 'opening') && changed && daysSince(last, now) > 30;
}

/* ---------- saved data: versions, validation, merging ---------- */

/** Schema 1 → 2. Pure: returns a new object. */
function migrate1(old, now, lang) {
  const today = localDate(now);
  const s = structuredClone(old);
  s.schema = 2;
  s.blessings = [];
  s.items = (Array.isArray(s.items) ? s.items : []).map((i) => ({
    ...i,
    type: 'person',
    requests: (Array.isArray(i?.requests) ? i.requests : []).map(({ answeredAt, ...r }) => ({
      ...r, closed: answeredAt ? 'answered' : null, closedAt: answeredAt ?? null,
    })),
  }));
  s.items.unshift(...defaultSteps(lang));
  for (const d of Object.values(s.days ?? {})) if (d) d.endedAt = d.completedAt ?? null;
  const day = s.days?.[today];
  const begun = day?.entries?.some((e) => e.prayedAt || e.skippedAt);
  // A morning that was already under way is not sent back to the opening.
  s.openingToday = begun ? { date: today, done: Object.keys(BUILT_IN.en.steps), thanks: null } : null;
  if (day && !begun) day.cursor = null;
  return s;
}

const str = (v, max = 20000) => (typeof v === 'string' ? v.slice(0, max) : '');
const isoOf = (v) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);
const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
const oneOf = (v, options) => (options.includes(v) ? v : options[0]);
const YMD = /^\d{4}-\d\d-\d\d$/;
const ymd = (v) => (YMD.test(v) ? v : null);
export const clampPerDay = (n) => Math.min(15, Math.max(3, Math.round(Number(n)) || 9));
export const cleanPick = (n) => (Number.isInteger(Number(n)) && Number(n) > 0 ? Number(n) : null);

/** Turn anything that claims to be our data into a valid current state, or throw 'invalid' / 'newer'. */
export function normalise(input, now = new Date(), lang = 'en') {
  let raw = input;
  if (!raw || typeof raw !== 'object' || !(raw.schema >= 1)) throw new Error('invalid');
  if (raw.schema > SCHEMA) throw new Error('newer');
  if (!Array.isArray(raw.items) || !Array.isArray(raw.categories)) throw new Error('invalid');
  if (raw.schema < 2) raw = migrate1(raw, now, lang);

  const at = (v) => isoOf(v) ?? now.toISOString();
  const s = { ...emptyState(now, lang), createdAt: at(raw.createdAt), onboarded: raw.onboarded !== false };
  s.categories = list(raw.categories).map((c, n) => ({
    id: str(c.id, 80) || uid(), name: str(c.name) || BUILT_IN[lang].general, order: Number.isFinite(c.order) ? c.order : n, updatedAt: at(c.updatedAt),
  }));
  let lost = null;
  const fallback = () => {
    const c = newCategory(BUILT_IN[lang].general, nextOrder(s.categories), now);
    s.categories.push(c);
    return c.id;
  };
  s.items = list(raw.items).map((i, n) => {
    const type = oneOf(i.type, ['person', 'text', 'opening']);
    return {
      id: str(i.id, 80) || uid(),
      type,
      categoryId: type === 'opening' ? null : s.categories.some((c) => c.id === i.categoryId) ? i.categoryId : (lost ??= fallback()),
      name: str(i.name),
      line: str(i.line),
      order: Number.isFinite(i.order) ? i.order : n,
      requests: list(i.requests).map((r) => {
        const closed = oneOf(r.closed, [null, 'answered', 'dropped']);
        return {
          id: str(r.id, 80) || uid(), text: str(r.text), pinned: !!r.pinned, closed, closedAt: closed ? at(r.closedAt) : null,
          answerNote: str(r.answerNote), lastShownAt: isoOf(r.lastShownAt),
          ...(isoOf(r.thankedAt) ? { thankedAt: isoOf(r.thankedAt) } : {}), updatedAt: at(r.updatedAt),
        };
      }),
      daily: !!i.daily, last: !!i.last, pick: cleanPick(i.pick), focus: !!i.focus, archived: !!i.archived, next: ymd(i.next),
      lastPrayedAt: isoOf(i.lastPrayedAt),
      notes: list(i.notes).map((x) => ({
        id: str(x.id, 80) || uid(), date: ymd(x.date) ?? localDate(now), text: str(x.text), updatedAt: at(x.updatedAt),
      })),
      updatedAt: at(i.updatedAt),
    };
  });
  s.blessings = list(raw.blessings).map((b) => ({
    id: str(b.id, 80) || uid(), text: str(b.text), createdAt: at(b.createdAt), lastShownAt: isoOf(b.lastShownAt), updatedAt: at(b.updatedAt),
  }));
  for (const [date, d] of Object.entries(raw.days ?? {})) {
    if (!YMD.test(date) || !d) continue;
    s.days[date] = {
      date,
      entries: list(d.entries).map((e) => ({
        itemId: str(e.itemId, 80),
        ...(Array.isArray(e.requestIds) ? { requestIds: e.requestIds.filter((x) => typeof x === 'string') } : {}),
        prayedAt: isoOf(e.prayedAt), readAt: isoOf(e.readAt), skippedAt: isoOf(e.skippedAt), extra: !!e.extra,
        // `before` of schema 1 named its first field differently.
        ...(e.before && typeof e.before === 'object' ? {
          before: {
            lastPrayedAt: isoOf(e.before.lastPrayedAt ?? e.before.prayedAt), next: ymd(e.before.next),
            updatedAt: at(e.before.updatedAt), shown: { ...e.before.shown },
          },
        } : {}),
      })),
      cursor: typeof d.cursor === 'string' ? d.cursor : null,
      short: !!d.short,
      endedAt: isoOf(d.endedAt),
      away: !!d.away,
      updatedAt: at(d.updatedAt),
    };
  }
  const o = raw.openingToday;
  const ids = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : null);
  s.openingToday = o && ymd(o.date) ? { date: o.date, done: ids(o.done) ?? [], thanks: ids(o.thanks) } : null;
  const p = raw.settings ?? {};
  s.settings = {
    language: oneOf(p.language, [null, 'en', 'nl']),
    perDay: clampPerDay(p.perDay),
    theme: oneOf(p.theme, ['auto', 'light', 'dark']),
    textSize: oneOf(p.textSize, [0, 1, 2, 3]),
    button: oneOf(p.button, ['amen', 'prayed', 'next']),
    showCount: !!p.showCount,
    sort: oneOf(p.sort, ['mine', 'longest']),
    folded: Object.fromEntries(Object.entries(p.folded ?? {}).map(([k, v]) => [k, !!v])),
    askBackup: !!p.askBackup,
    lastBackupAt: isoOf(p.lastBackupAt),
    updatedAt: at(p.updatedAt),
  };
  return s;
}

const latest = (a, b) => ((a ?? '') > (b ?? '') ? a : b);
function unionById(mine, theirs, combine = (a, b) => (b.updatedAt > a.updatedAt ? b : a)) {
  const out = new Map(mine.map((x) => [x.id, x]));
  for (const x of theirs) out.set(x.id, out.has(x.id) ? combine(out.get(x.id), x) : x);
  return [...out.values()];
}

/** Merge a backup into the current state. The newest version of each record wins; settings stay. */
export function merge(s, other) {
  const remap = new Map();
  for (const c of other.categories) {
    const twin = s.categories.find((x) => x.id === c.id) ?? s.categories.find((x) => sameName(x.name, c.name));
    if (!twin) s.categories.push({ ...c, order: nextOrder(s.categories) });
    else if (twin.id !== c.id) remap.set(c.id, twin.id);
    else if (c.updatedAt > twin.updatedAt) Object.assign(twin, { name: c.name, updatedAt: c.updatedAt });
  }
  const theirs = other.items.map((i) => ({ ...i, categoryId: remap.get(i.categoryId) ?? i.categoryId }));
  s.items = unionById(s.items, theirs, (a, b) => {
    const [newest, older] = b.updatedAt > a.updatedAt ? [b, a] : [a, b];
    return {
      ...newest,
      requests: unionById(a.requests, b.requests),
      notes: unionById(a.notes, b.notes),
      // A promised place survives unless the newer side already prayed.
      next: newest.next ?? (newest.lastPrayedAt ? null : older.next),
      lastPrayedAt: latest(a.lastPrayedAt, b.lastPrayedAt),
    };
  });
  s.blessings = unionById(s.blessings, other.blessings);
  for (const [date, d] of Object.entries(other.days)) {
    const mine = s.days[date];
    if (!mine) {
      s.days[date] = d;
      continue;
    }
    for (const e of d.entries) {
      const twin = mine.entries.find((x) => x.itemId === e.itemId);
      if (!twin) mine.entries.push(e);
      else twin.prayedAt ??= e.prayedAt;
    }
    mine.endedAt ??= d.endedAt;
  }
}
