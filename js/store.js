// The whole state is one JSON document in localStorage, on this device only.
//
// Schema 2 has its own key. The schema 1 document stays where it was, untouched:
// it is the copy from before the upgrade, and an old tab cannot write over new data.
import { emptyState, normalise } from './logic.js';

const KEY = 'prayer.state.v2';
const OLD_KEY = 'prayer.state';
const SET_ASIDE = 'prayer.set-aside';
const DRAFT = 'prayer.draft.';

export const store = {
  state: null,
  /** 'unreadable' | 'newer': something is stored that we must not write over. */
  blocked: null,
  /** False when nothing can be kept after this page closes. */
  lasting: true,
  onError: () => {},
};

/** localStorage, or memory where the browser refuses it. */
const disk = (() => {
  try {
    const probe = 'prayer.probe';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    store.lasting = false;
    const map = new Map();
    return {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, v),
      removeItem: (k) => map.delete(k),
      key: (n) => [...map.keys()][n] ?? null,
      get length() { return map.size; },
    };
  }
})();

const stored = () => disk.getItem(KEY) ?? disk.getItem(OLD_KEY);

export function load(lang) {
  store.blocked = null;
  store.state = emptyState(new Date(), lang);
  const raw = stored();
  if (raw === null) return;
  try {
    store.state = normalise(JSON.parse(raw), new Date(), lang);
  } catch (e) {
    store.blocked = e.message === 'newer' ? 'newer' : 'unreadable';
  }
}

export function save() {
  if (store.blocked || !store.state.onboarded) return;
  try {
    disk.setItem(KEY, JSON.stringify(store.state));
  } catch {
    store.onError();
  }
}

/** What is stored, as text, for when we cannot read it ourselves. */
export const storedText = () => stored() ?? '';

/** Put data we cannot read to one side (never delete it) so the app can be used again. */
export function setAside() {
  const raw = stored();
  if (raw) disk.setItem(SET_ASIDE, raw);
  disk.removeItem(KEY);
  disk.removeItem(OLD_KEY);
  store.blocked = null;
}

const draftKeys = () => Array.from({ length: disk.length }, (_, n) => disk.key(n)).filter((k) => k?.startsWith(DRAFT));

export function erase(lang) {
  for (const k of [KEY, OLD_KEY, SET_ASIDE, 'prayer.state.unreadable', ...draftKeys()]) disk.removeItem(k);
  store.blocked = null;
  store.state = emptyState(new Date(), lang);
}

/** Half-typed text, kept apart from the state so every keystroke is cheap to save. */
export const drafts = {
  get(key) {
    try {
      return JSON.parse(disk.getItem(DRAFT + key));
    } catch {
      return null;
    }
  },
  set(key, text, date) {
    try {
      disk.setItem(DRAFT + key, JSON.stringify({ text, date }));
    } catch {
      store.onError();
    }
  },
  remove: (key) => disk.removeItem(DRAFT + key),
  keys: () => draftKeys().map((k) => k.slice(DRAFT.length)),
};

export const keepData = () => {
  try {
    navigator.storage?.persist?.()?.catch?.(() => {});
  } catch { /* not available here */ }
};

export const onOtherTab = (fn) =>
  addEventListener('storage', (e) => (e.key === KEY || e.key === null) && fn());
