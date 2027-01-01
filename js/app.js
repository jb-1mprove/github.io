import { store, load, save, onOtherTab } from './store.js';
import { refreshUntouchedDay, localDate } from './logic.js';
import { h, icon, toast } from './ui.js';
import { t, setLanguage } from './i18n.js';
import { todayView, todayHasDraft } from './today.js';
import { listView } from './list.js';
import { answeredView, historyView } from './records.js';
import { settingsView, welcomeView } from './settings.js';

const VIEWS = { today: todayView, list: listView, answered: answeredView, history: historyView, settings: settingsView };
const view = document.getElementById('view');
const tabs = document.getElementById('tabs');
const ribbon = document.getElementById('ribbon');

export const now = () => new Date();
const route = () => (location.hash.slice(1) in VIEWS ? location.hash.slice(1) : 'today');
export function go(name) {
  if (route() === name) render();
  else location.hash = name;
}

/** Change the state, save it, redraw. `list: true` when the list itself changed. */
export function update(change, { list = false } = {}) {
  change?.(store.state);
  if (list) refreshUntouchedDay(store.state, now());
  save();
  render();
}

let shownRoute = null;
let shownDate = localDate(now());
export function render() {
  shownDate = localDate(now());
  setLanguage(store.state.settings.language);
  const name = store.state.onboarded ? route() : 'welcome';
  const focused = document.activeElement?.dataset?.k;
  view.className = `view-${name}`;
  ribbon.hidden = true;
  tabs.hidden = name === 'welcome';
  tabs.setAttribute('aria-label', t('appName'));
  tabs.replaceChildren(...Object.keys(VIEWS).map((v) =>
    h('a', { href: `#${v}`, 'aria-current': v === name ? 'page' : null }, icon(v), h('span', {}, t(v)))));
  view.replaceChildren(...[name === 'welcome' ? welcomeView() : VIEWS[name]()].flat().filter(Boolean));
  if (name !== shownRoute) scrollTo(0, 0);
  else if (focused) document.querySelector(`[data-k="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
  shownRoute = name;
}

/** The ribbon hangs further down the page as the day progresses (0–1). */
export function setRibbon(progress) {
  ribbon.hidden = false;
  ribbon.style.setProperty('--progress', progress);
}

const busy = () => document.querySelector('dialog') || todayHasDraft();
function newDayCheck() {
  if (!document.hidden && localDate(now()) !== shownDate && !busy()) render();
}

store.onError = () => toast(t('saveFailed'));
load();
render();
addEventListener('hashchange', () => {
  document.querySelectorAll('dialog').forEach((d) => d.close());
  render();
});
document.addEventListener('visibilitychange', newDayCheck);
addEventListener('pageshow', newDayCheck);
addEventListener('focus', newDayCheck);
onOtherTab(() => !busy() && render());

if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    const offer = (worker) => {
      if (!worker || !navigator.serviceWorker.controller) return;
      toast(t('updateReady'), { label: t('refresh'), sticky: true, run: () => worker.postMessage('activate') });
    };
    offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing;
      worker.addEventListener('statechange', () => worker.state === 'installed' && offer(worker));
    });
    document.addEventListener('visibilitychange', () => !document.hidden && reg.update().catch(() => {}));
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => hadController && location.reload());
}
