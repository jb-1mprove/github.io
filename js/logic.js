// Pure rules: no DOM, no storage. Everything takes the state and a Date, so it
// can be tested without a browser.

export const SCHEMA = 1;
export const FOCUS_REST_DAYS = 3;

export const uid = () =>
  globalThis.crypto?.randomUUID?.() ??
  'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));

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

export function emptyState(now = new Date()) {
  return {
    schema: SCHEMA,
    createdAt: now.toISOString(),
    onboarded: false,
    categories: [],
    items: [],
    days: {},
    cycle: { startedAt: now.toISOString() },
    settings: { language: null, perDay: 9, theme: 'auto', lastBackupAt: null, updatedAt: now.toISOString() },
  };
}

export const newCategory = (name, order, now) => ({ id: uid(), name, order, updatedAt: now.toISOString() });
export const newRequest = (text, now) => ({
  id: uid(), text, answeredAt: null, answerNote: '', lastShownAt: null, updatedAt: now.toISOString(),
});
export const newItem = (props, now) => ({
  id: uid(), categoryId: null, name: '', order: 0, requests: [], daily: false, pick: null,
  focus: false, archived: false, lastPrayedAt: null, notes: [], updatedAt: now.toISOString(), ...props,
});

/* ---------- lookups ---------- */

export const sortedCategories = (s) => [...s.categories].sort((a, b) => a.order - b.order);
export const itemsIn = (s, categoryId) =>
  s.items.filter((i) => i.categoryId === categoryId).sort((a, b) => a.order - b.order);
/** All items in list order: by category, then by position in it. */
export const sortedItems = (s) => sortedCategories(s).flatMap((c) => itemsIn(s, c.id));
export const findItem = (s, id) => s.items.find((i) => i.id === id);
export const openRequests = (item) => item.requests.filter((r) => !r.answeredAt);
const active = (s) => sortedItems(s).filter((i) => !i.archived);
const byOldest = (key) => (a, b) => (a[key] ?? '').localeCompare(b[key] ?? '');

/* ---------- choosing ---------- */

/**
 * Choose n items from the rotation, longest-waiting first. Starred items that
 * have rested FOCUS_REST_DAYS get up to a third of the places ahead of the
 * rest. Other starred items queue normally (losing ties), so that starring many
 * items can never make them come round *less* often than unstarred ones.
 */
export function chooseRotating(s, n, now, exclude = new Set()) {
  const pool = active(s).filter((i) => !i.daily && !exclude.has(i.id));
  const cap = Math.max(1, Math.round(n / 3));
  const first = pool
    .filter((i) => i.focus && daysSince(i.lastPrayedAt, now) >= FOCUS_REST_DAYS)
    .sort(byOldest('lastPrayedAt'))
    .slice(0, cap);
  const taken = new Set(first);
  const rest = pool
    .filter((i) => !taken.has(i))
    .sort((a, b) => byOldest('lastPrayedAt')(a, b) || a.focus - b.focus);
  return [...first, ...rest].slice(0, n);
}

/** Today's requests for a `pick` item, kept in the order they have in the list. */
export function chooseRequests(item, n, exclude = []) {
  const chosen = new Set(
    openRequests(item).filter((r) => !exclude.includes(r.id)).sort(byOldest('lastShownAt')).slice(0, n).map((r) => r.id),
  );
  return item.requests.filter((r) => chosen.has(r.id)).map((r) => r.id);
}

const makeEntry = (item, extra = false) => ({
  itemId: item.id,
  ...(item.pick ? { requestIds: chooseRequests(item, item.pick) } : {}),
  prayedAt: null,
  skippedAt: null,
  extra,
});

export const isResolved = (e) => !!(e.prayedAt || e.skippedAt);
const untouched = (day) => !day.entries.some(isResolved);

/** Today's set. Built on first use, then stable. */
export function ensureDay(s, now) {
  const date = localDate(now);
  if (s.days[date]) return s.days[date];
  if (!s.items.some((i) => !i.archived)) return null;
  for (const d of Object.values(s.days)) compact(d);
  const round = cycleProgress(s);
  if (round.total && round.done === round.total) s.cycle = { startedAt: now.toISOString() };
  s.days[date] = {
    date,
    entries: [...active(s).filter((i) => i.daily), ...chooseRotating(s, s.settings.perDay, now)].map((i) => makeEntry(i)),
    cursor: null,
    completedAt: null,
    updatedAt: now.toISOString(),
  };
  return s.days[date];
}

/** After the list changed: nobody prayed for yet means the set can simply be redone. */
export function refreshUntouchedDay(s, now) {
  const day = s.days[localDate(now)];
  if (day && untouched(day) && !day.entries.some((e) => e.extra)) {
    delete s.days[day.date];
    const fresh = ensureDay(s, now);
    if (fresh?.entries.some((e) => e.itemId === day.cursor)) fresh.cursor = day.cursor;
  }
}

// Past days only need who was in the set and what happened.
function compact(day) {
  for (const e of day.entries) {
    delete e.requestIds;
    delete e.before;
  }
  day.cursor = null;
}

/** Entries whose item still exists and is not archived. */
export const liveEntries = (s, day) =>
  day.entries.filter((e) => {
    const i = findItem(s, e.itemId);
    return i && !i.archived;
  });

/** The entry on screen, or null when the day is done. */
export function currentEntry(s, day) {
  const live = liveEntries(s, day);
  return live.find((e) => e.itemId === day.cursor) ?? live.find((e) => !isResolved(e)) ?? null;
}

/** Requests to show on a card; ones answered today stay visible for the day. */
export function cardRequests(item, entry, date) {
  const answeredToday = (r) => r.answeredAt && localDate(new Date(r.answeredAt)) === date;
  if (!item.pick) return item.requests.filter((r) => !r.answeredAt || answeredToday(r));
  const keep = (entry.requestIds ?? []).filter((id) =>
    item.requests.some((r) => r.id === id && (!r.answeredAt || answeredToday(r))));
  if (keep.length < item.pick) keep.push(...chooseRequests(item, item.pick - keep.length, keep));
  entry.requestIds = keep.slice(0, item.pick);
  return item.requests.filter((r) => entry.requestIds.includes(r.id));
}

/* ---------- acting on the day ---------- */

function stepOn(s, day, entry) {
  const live = liveEntries(s, day);
  const at = live.indexOf(entry);
  const next = live.slice(at + 1).find((e) => !isResolved(e)) ?? live.find((e) => !isResolved(e));
  day.cursor = next?.itemId ?? null;
}

function settle(s, day, now) {
  const live = liveEntries(s, day);
  if (!day.completedAt && live.every(isResolved) && live.some((e) => e.prayedAt)) day.completedAt = now.toISOString();
  day.updatedAt = now.toISOString();
}

export function markPrayed(s, day, entry, now) {
  const item = findItem(s, entry.itemId);
  const iso = now.toISOString();
  const shown = cardRequests(item, entry, day.date);
  entry.before = { prayedAt: item.lastPrayedAt, shown: Object.fromEntries(shown.map((r) => [r.id, r.lastShownAt])) };
  for (const r of shown) r.lastShownAt = iso;
  item.lastPrayedAt = iso;
  item.updatedAt = iso;
  entry.prayedAt = iso;
  entry.skippedAt = null;
  stepOn(s, day, entry);
  settle(s, day, now);
}

export function markSkipped(s, day, entry, now) {
  entry.skippedAt = now.toISOString();
  stepOn(s, day, entry);
  settle(s, day, now);
}

export function undoEntry(s, day, entry, now) {
  const item = findItem(s, entry.itemId);
  if (entry.prayedAt && entry.before) {
    item.lastPrayedAt = entry.before.prayedAt;
    for (const r of item.requests) if (r.id in entry.before.shown) r.lastShownAt = entry.before.shown[r.id];
    item.updatedAt = now.toISOString();
  }
  entry.prayedAt = entry.skippedAt = null;
  delete entry.before;
  day.completedAt = null;
  day.cursor = entry.itemId;
  day.updatedAt = now.toISOString();
}

/** Look at the previous (-1) or next (+1) card without marking anything. */
export function move(s, day, step) {
  const live = liveEntries(s, day);
  const cur = currentEntry(s, day);
  const at = cur ? live.indexOf(cur) : live.length;
  const target = live[at + step];
  if (target) day.cursor = target.itemId;
  else if (step > 0) day.cursor = live.find((e) => !isResolved(e))?.itemId ?? null;
}

const inDay = (day) => new Set(day.entries.map((e) => e.itemId));
export const moreAvailable = (s, day, now) => chooseRotating(s, 3, now, inDay(day)).length;
export function addMore(s, day, now, n = 3) {
  const items = chooseRotating(s, n, now, inDay(day));
  day.entries.push(...items.map((i) => makeEntry(i, true)));
  day.cursor = items[0]?.itemId ?? null;
  day.updatedAt = now.toISOString();
}

export function prayNow(s, item, now) {
  const day = ensureDay(s, now);
  let entry = day.entries.find((e) => e.itemId === item.id);
  if (!entry) {
    entry = makeEntry(item, true);
    const cur = currentEntry(s, day);
    day.entries.splice(cur ? day.entries.indexOf(cur) : day.entries.length, 0, entry);
  }
  entry.skippedAt = null;
  day.cursor = item.id;
  day.updatedAt = now.toISOString();
}

/* ---------- looking back ---------- */

/** How much of the rotation has been prayed for since this round began. */
export function cycleProgress(s) {
  const items = s.items.filter((i) => !i.archived && !i.daily);
  return {
    total: items.length,
    done: items.filter((i) => i.lastPrayedAt && i.lastPrayedAt >= s.cycle.startedAt).length,
  };
}

export const prayedDates = (s) =>
  Object.values(s.days).filter((d) => d.entries.some((e) => e.prayedAt)).map((d) => d.date).sort();

export function streaks(s, now) {
  const dates = prayedDates(s);
  let longest = 0, run = 0, prev = null;
  for (const d of dates) {
    run = prev && daysBetween(prev, d) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  // A day that isn't over yet doesn't break a streak.
  const current = prev && daysBetween(prev, localDate(now)) <= 1 ? run : 0;
  return { current, longest };
}

export const daysSinceBackup = (s, now) => daysSince(s.settings.lastBackupAt, now);

/* ---------- backups ---------- */

const str = (v, max = 20000) => (typeof v === 'string' ? v.slice(0, max) : '');
const iso = (v) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);
const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
const YMD = /^\d{4}-\d\d-\d\d$/;
export const clampPerDay = (n) => Math.min(15, Math.max(3, Math.round(Number(n)) || 9));
export const cleanPick = (n) => (Number.isInteger(Number(n)) && Number(n) > 0 ? Number(n) : null);

/** Turn anything that claims to be our data into a valid current-schema state, or throw. */
export function normalise(raw, now = new Date()) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.items) || !Array.isArray(raw.categories)) throw new Error('invalid');
  if (!(raw.schema >= 1)) throw new Error('invalid');
  if (raw.schema > SCHEMA) throw new Error('newer');
  // Future migrations go here: if (raw.schema < 2) { ... }
  const base = emptyState(now);
  const at = (v) => iso(v) ?? now.toISOString();
  const s = {
    ...base,
    createdAt: at(raw.createdAt),
    onboarded: true,
    cycle: { startedAt: at(raw.cycle?.startedAt) },
  };
  s.categories = list(raw.categories).map((c, n) => ({
    id: str(c.id, 80) || uid(), name: str(c.name) || 'General', order: Number(c.order) || n, updatedAt: at(c.updatedAt),
  }));
  const known = new Set(s.categories.map((c) => c.id));
  const fallback = () => {
    const c = newCategory('General', s.categories.length, now);
    s.categories.push(c);
    known.add(c.id);
    return c.id;
  };
  let lost = null;
  s.items = list(raw.items).map((i, n) => ({
    id: str(i.id, 80) || uid(),
    categoryId: known.has(i.categoryId) ? i.categoryId : (lost ??= fallback()),
    name: str(i.name),
    order: Number.isFinite(i.order) ? i.order : n,
    requests: list(i.requests).map((r) => ({
      id: str(r.id, 80) || uid(), text: str(r.text), answeredAt: iso(r.answeredAt), answerNote: str(r.answerNote),
      lastShownAt: iso(r.lastShownAt), updatedAt: at(r.updatedAt),
    })),
    daily: !!i.daily, pick: cleanPick(i.pick), focus: !!i.focus, archived: !!i.archived,
    lastPrayedAt: iso(i.lastPrayedAt),
    notes: list(i.notes).map((x) => ({
      id: str(x.id, 80) || uid(), date: YMD.test(x.date) ? x.date : localDate(now), text: str(x.text), updatedAt: at(x.updatedAt),
    })),
    updatedAt: at(i.updatedAt),
  }));
  for (const [date, d] of Object.entries(raw.days ?? {})) {
    if (!YMD.test(date) || !d) continue;
    s.days[date] = {
      date,
      entries: list(d.entries).map((e) => ({
        itemId: str(e.itemId, 80), prayedAt: iso(e.prayedAt), skippedAt: iso(e.skippedAt), extra: !!e.extra,
        ...(Array.isArray(e.requestIds) ? { requestIds: e.requestIds.filter((x) => typeof x === 'string') } : {}),
        ...(e.before && typeof e.before === 'object'
          ? { before: { prayedAt: iso(e.before.prayedAt), shown: { ...e.before.shown } } } : {}),
      })),
      cursor: typeof d.cursor === 'string' ? d.cursor : null,
      completedAt: iso(d.completedAt),
      updatedAt: at(d.updatedAt),
    };
  }
  const o = raw.settings ?? {};
  s.settings = {
    language: ['en', 'nl'].includes(o.language) ? o.language : null,
    perDay: clampPerDay(o.perDay),
    theme: ['auto', 'light', 'dark'].includes(o.theme) ? o.theme : 'auto',
    lastBackupAt: iso(o.lastBackupAt),
    updatedAt: at(o.updatedAt),
  };
  return s;
}

const latest = (a, b) => ((a ?? '') > (b ?? '') ? a : b);
function unionById(mine, theirs, combine = (a, b) => (b.updatedAt > a.updatedAt ? b : a)) {
  const out = new Map(mine.map((x) => [x.id, x]));
  for (const x of theirs) out.set(x.id, out.has(x.id) ? combine(out.get(x.id), x) : x);
  return [...out.values()];
}
export const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Merge a backup into the current state. The newest version of each record wins; settings stay. */
export function merge(s, other) {
  const remap = new Map();
  for (const c of other.categories) {
    const twin = s.categories.find((x) => x.id === c.id) ?? s.categories.find((x) => sameName(x.name, c.name));
    if (!twin) s.categories.push({ ...c, order: Math.max(-1, ...s.categories.map((x) => x.order)) + 1 });
    else if (twin.id !== c.id) remap.set(c.id, twin.id);
    else if (c.updatedAt > twin.updatedAt) twin.name = c.name;
  }
  const theirs = other.items.map((i) => ({ ...i, categoryId: remap.get(i.categoryId) ?? i.categoryId }));
  s.items = unionById(s.items, theirs, (a, b) => ({
    ...(b.updatedAt > a.updatedAt ? b : a),
    requests: unionById(a.requests, b.requests),
    notes: unionById(a.notes, b.notes),
    lastPrayedAt: latest(a.lastPrayedAt, b.lastPrayedAt),
  }));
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
    mine.completedAt ??= d.completedAt;
  }
  if (other.cycle.startedAt > s.cycle.startedAt) s.cycle = other.cycle;
}
