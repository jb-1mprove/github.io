import { store, load, save, drafts, keepData, onOtherTab, storedText, setAside } from './store.js';
import { refreshUntouchedDay, localDate, findItem, newNote, newRequest, addBlessing } from './logic.js';
import { h, icon, button, ask, say, saveFile, leaveFields, fieldIsOpen } from './ui.js';
import { t, setLanguage, browserLanguage } from './i18n.js';
import { todayView, inSession, justArrived } from './session.js';
import { peopleView } from './people.js';
import { personView } from './person.js';
import { journalView } from './journal.js';
import { settingsView, welcomeView, restore } from './settings.js';

const VIEWS = { today: todayView, people: peopleView, journal: journalView, settings: settingsView, person: personView };
const TABS = ['today', 'people', 'journal'];
const ALIASES = { list: 'people', answered: 'journal', history: 'journal' };
const view = document.getElementById('view');
const tabs = document.getElementById('tabs');

export const now = () => new Date();

/* ---------- where we are ---------- */

/** '#people', '#person-<id>', or an old name → { name, id } */
function parseRoute(hash) {
  const raw = hash.replace(/^#/, '');
  if (raw.startsWith('person-')) return { name: 'person', id: raw.slice(7) };
  const name = ALIASES[raw] ?? raw;
  return { name: name in VIEWS && name !== 'person' ? name : 'today', id: null };
}
const hashOf = ({ name, id }) => `#${name}${id ? `-${id}` : ''}`;
let route = parseRoute(location.hash);
let cameFrom = null;
const scrolls = new Map();

function enter(next) {
  if (hashOf(next) === hashOf(route)) return render();
  leaveFields();
  scrolls.set(hashOf(route), scrollY);
  cameFrom = route;
  route = next;
  document.querySelectorAll('dialog').forEach((d) => d.close());
  render();
  scrollTo(0, scrolls.get(hashOf(route)) ?? 0);
  if (route.name !== 'today') view.querySelector('h1')?.focus({ preventScroll: true });
}
export function go(name, id = null) {
  const next = { name, id };
  // Some previews do not allow changing the address; then we only keep it here.
  try {
    if (location.hash !== hashOf(next)) history.pushState(null, '', hashOf(next));
  } catch { /* stays in `route` */ }
  enter(next);
}
/** "Back" on a page that can be reached from several places. */
export const goBack = () => (cameFrom && cameFrom.name !== 'person' ? go(cameFrom.name, cameFrom.id) : go('people'));
addEventListener('hashchange', () => enter(parseRoute(location.hash)));

/* ---------- drawing ---------- */

/** Change the state, save it, redraw. `list: true` when the list itself changed. */
export function update(change, { list = false } = {}) {
  leaveFields();
  change?.(store.state);
  if (list) refreshUntouchedDay(store.state, now());
  save();
  render();
}

let shownDate = localDate(now());
export function render() {
  leaveFields();
  shownDate = localDate(now());
  setLanguage(store.state.settings.language);
  const name = store.blocked ? 'blocked' : store.state.onboarded ? route.name : 'welcome';
  const focused = document.activeElement?.dataset?.k;
  const content = name === 'blocked' ? blockedView() : name === 'welcome' ? welcomeView() : VIEWS[name](route.id);
  const turned = view.className !== `view-${name}`;
  view.className = `view-${name}`;
  view.replaceChildren(...[!store.lasting && name !== 'today' && h('p', { class: 'notice' }, t('notLasting')), content].flat(2).filter(Boolean));
  const session = name === 'today' && inSession();
  document.documentElement.classList.toggle('in-session', session);
  tabs.hidden = session || name === 'blocked' || name === 'welcome';
  tabs.setAttribute('aria-label', t('appName'));
  tabs.replaceChildren(...TABS.map((v) => h('a', {
    href: `#${v}`, 'aria-current': v === name ? 'page' : null, 'data-k': `tab-${v}`,
    onclick: (e) => {
      e.preventDefault();
      go(v);
    },
  }, icon(v), h('span', {}, t(v)))));
  if (turned) scrollTo(0, 0);
  if (name === 'today' && justArrived()) {
    scrollTo(0, 0);
    // Moving focus is what makes a screen reader announce the new card.
    view.querySelector('h1').focus({ preventScroll: true });
  } else if (focused) document.querySelector(`[data-k="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
  keepAwake(session);
}

function blockedView() {
  const newer = store.blocked === 'newer';
  return h('section', { class: 'message' },
    h('h1', {}, t(newer ? 'blockedNewer' : 'blockedUnreadable')),
    h('p', {}, t(newer ? 'blockedNewerBody' : 'blockedUnreadableBody')),
    h('div', { class: 'stack' },
      newer && button(t('reload'), () => location.reload(), 'primary'),
      button(t('saveStored'), () => saveFile(`prayer-stored-${localDate(now())}.json`, 'application/json', storedText()), newer ? 'quiet' : 'primary'),
      !newer && button(t('restoreBackup'), () => restore(setAside), 'quiet'),
      !newer && button(t('startAgain'), async () => {
        if (!await ask(t('startAgain'), t('startAgainBody'), [[t('startAgain'), true, 'danger']])) return;
        setAside();
        render();
      }, 'quiet')));
}

/* ---------- keeping the screen on while praying ---------- */

let lock = null;
async function keepAwake(wanted) {
  try {
    if (wanted && !document.hidden && (!lock || lock.released)) {
      lock = 'pending';
      lock = await navigator.wakeLock.request('screen');
    } else if (!wanted && lock?.release) {
      await lock.release();
      lock = null;
    }
  } catch {
    lock = null; // not supported, or refused to save power
  }
}

/* ---------- a new release, offered only outside the session ---------- */

let release = null;
export const releaseNotice = () =>
  release && h('p', { class: 'notice' }, t('updateReady'), ' ', button(t('refresh'), release, 'link'));
addEventListener('prayer:release', (e) => {
  release = e.detail;
  if (!busy() && !inSession()) render();
});

/* ---------- starting up, coming back ---------- */

/** Text that was being typed when the app was closed, on a page that is no longer open. */
function settleDrafts() {
  for (const key of drafts.keys()) {
    if (document.querySelector(`[data-draft="${CSS.escape(key)}"]`)) continue;
    const draft = drafts.get(key);
    const text = draft?.text?.trim();
    const dot = key.indexOf('.');
    const [kind, id] = dot < 0 ? [key] : [key.slice(0, dot), key.slice(dot + 1)];
    const s = store.state;
    const at = new Date(draft?.date ?? now());
    if (text && kind === 'note') findItem(s, id)?.notes.push(newNote(text, now(), localDate(at)));
    if (text && kind === 'request') findItem(s, id)?.requests.push(newRequest(text, now()));
    if (text && kind === 'blessing') addBlessing(s, text, now());
    if (text && kind === 'answer') {
      const r = s.items.flatMap((i) => i.requests).find((x) => x.id === id);
      if (r) Object.assign(r, { answerNote: text, updatedAt: now().toISOString() });
    }
    drafts.remove(key);
  }
  save();
}

const busy = () => document.querySelector('dialog') || fieldIsOpen();
function comeBack() {
  if (document.hidden) return;
  if (localDate(now()) !== shownDate && !busy()) render();
  else keepAwake(document.documentElement.classList.contains('in-session'));
}

store.onError = () => say(t('saveFailed'));
load(browserLanguage());
window.applyLook(store.state.settings);
render();
if (!store.blocked && store.state.onboarded) {
  settleDrafts();
  save();
  keepData();
}
document.addEventListener('visibilitychange', comeBack);
addEventListener('pageshow', comeBack);
addEventListener('focus', comeBack);
onOtherTab(() => {
  if (busy()) return;
  load(browserLanguage());
  render();
});
