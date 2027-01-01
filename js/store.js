// The whole state is one JSON document in localStorage, on this device only.
import { emptyState, normalise } from './logic.js';

const KEY = 'prayer.state';
export const store = { state: emptyState(), onError: () => {} };

export function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) {
    store.state = emptyState();
    return;
  }
  try {
    const parsed = JSON.parse(raw);
    store.state = { ...normalise(parsed), onboarded: !!parsed.onboarded };
  } catch {
    // Never overwrite something we could not read.
    localStorage.setItem(`${KEY}.unreadable`, raw);
    store.state = emptyState();
  }
}

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(store.state));
  } catch {
    store.onError();
  }
}

export function erase() {
  localStorage.removeItem(KEY);
  localStorage.removeItem(`${KEY}.unreadable`);
  store.state = emptyState();
}

export const onOtherTab = (fn) =>
  addEventListener('storage', (e) => {
    if (e.key === KEY || e.key === null) {
      load();
      fn();
    }
  });
