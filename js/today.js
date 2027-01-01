import {
  ensureDay, currentEntry, liveEntries, cardRequests, isResolved, markPrayed, markSkipped, undoEntry, move,
  moreAvailable, addMore, cycleProgress, streaks, findItem, localDate, toDate, uid, daysSince,
} from './logic.js';
import { store, save } from './store.js';
import { h, button, iconButton, icon, autosize, ask } from './ui.js';
import { t, formatDate } from './i18n.js';
import { update, now, setRibbon } from './app.js';
import { editItem } from './editor.js';
import { backUp, openImport } from './settings.js';

// A note being typed: { itemId, text }. Kept here so a redraw doesn't lose it.
let draft = null;
export const todayHasDraft = () => !!draft?.text.trim();
let lastShown = null;

export function todayView() {
  const s = store.state;
  const day = ensureDay(s, now());
  if (!day || !s.items.some((i) => !i.archived)) return emptyView();
  const entry = currentEntry(s, day);
  const view = entry ? cardView(s, day, entry) : doneView(s, day);
  save(); // the set and any topped-up requests must survive a reload
  return view;
}

function emptyView() {
  return h('section', { class: 'message' },
    h('h1', {}, t('emptyTitle')), h('p', {}, t('emptyBody')),
    h('div', { class: 'stack' },
      button(t('addFirst'), () => editItem(null), { kind: 'primary', 'data-k': 'first' }),
      button(t('importList'), openImport, { kind: 'quiet' })));
}

function commitDraft(now) {
  const text = draft?.text.trim();
  const item = draft && findItem(store.state, draft.itemId);
  draft = null;
  if (!text || !item) return false;
  item.notes.push({ id: uid(), date: localDate(now), text, updatedAt: now.toISOString() });
  item.updatedAt = now.toISOString();
  return true;
}

/** Ask about, and then record, an answered request. Returns whether it was. */
export async function askAnswered(request) {
  const note = autosize(h('textarea', { rows: 2, value: request.answerNote, 'aria-label': t('answerNote'), placeholder: t('answerNote') }));
  const yes = await ask(t('answerTitle'), request.text, [[t('markAnswered'), true]], note);
  if (!yes) return false;
  const iso = now().toISOString();
  Object.assign(request, { answeredAt: iso, answerNote: note.value.trim(), updatedAt: iso });
  return true;
}
/** The note is kept, and offered again if the request is answered later. */
export function unanswer(request) {
  Object.assign(request, { answeredAt: null, updatedAt: now().toISOString() });
}

function requestRow(item, r) {
  const toggle = async () => {
    if (r.answeredAt) unanswer(r);
    else if (!await askAnswered(r)) return;
    item.updatedAt = now().toISOString();
    update();
  };
  return h('li', {}, h('button', { type: 'button', class: r.answeredAt ? 'request is-answered' : 'request', onclick: toggle, 'data-k': r.id },
    h('span', {}, r.text),
    r.answeredAt && h('span', { class: 'answer-mark' }, icon('answered'), t('answeredMark'))));
}

function cardView(s, day, entry) {
  const item = findItem(s, entry.itemId);
  const live = liveEntries(s, day);
  const at = live.indexOf(entry);
  const requests = cardRequests(item, entry, day.date);
  const act = (fn) => () => update((state) => {
    commitDraft(now());
    fn(state, day, entry, now());
  });
  const step = (n) => act((state) => move(state, day, n));

  const noteForm = () => {
    const input = autosize(h('textarea', {
      rows: 2, value: draft.text, placeholder: t('notePlaceholder'), 'aria-label': t('addNote'), 'data-k': 'note-input',
      oninput: (e) => { draft.text = e.target.value; },
    }));
    return h('div', { class: 'note-form' }, input, h('div', { class: 'row' },
      button(t('cancel'), () => { draft = null; update(); }, { kind: 'quiet' }),
      button(t('saveNote'), () => {
        commitDraft(now());
        update();
      }, { kind: 'soft' })));
  };
  if (draft && draft.itemId !== item.id) commitDraft(now());

  const heading = h('h1', { tabindex: '-1' }, item.name);
  const notes = item.notes.slice(-2);
  const anyAnswered = s.items.some((i) => i.requests.some((r) => r.answeredAt));
  const card = h('article', { class: lastShown === item.id ? 'card' : 'card enter' },
    h('p', { class: 'category' }, s.categories.find((c) => c.id === item.categoryId)?.name),
    heading,
    requests.length > 0 && h('ul', { class: 'requests' }, requests.map((r) => requestRow(item, r))),
    requests.length > 0 && !anyAnswered && h('p', { class: 'hint' }, t('tapAnswered')),
    notes.length > 0 && h('ul', { class: 'card-notes', 'aria-label': t('notes') }, notes.map((n) =>
      h('li', {}, h('time', { datetime: n.date }, formatDate(toDate(n.date))), h('span', {}, n.text)))),
    draft?.itemId === item.id && noteForm());
  addSwipe(card, () => at > 0 && step(-1)(), step(1));

  const settled = isResolved(entry);
  const view = h('section', { class: 'session' },
    h('header', { class: 'session-head' },
      iconButton('back', t('previous'), step(-1), { disabled: at === 0, 'data-k': 'back' }),
      h('p', { class: 'position', 'aria-label': t('positionLabel', { n: at + 1, total: live.length }) },
        t('position', { n: at + 1, total: live.length }))),
    card,
    h('footer', { class: 'session-foot' },
      h('div', { class: 'tools' },
        button(t('note'), () => {
          draft ??= { itemId: item.id, text: '' };
          update();
          const input = document.querySelector('[data-k="note-input"]');
          input.focus();
          input.scrollIntoView({ block: 'center' });
        }, { kind: 'tool', iconName: 'note', 'aria-label': t('addNote'), 'data-k': 'note' }),
        starButton(item),
        button(t('edit'), () => editItem(item), { kind: 'tool', iconName: 'edit', 'data-k': 'edit' })),
      h('div', { class: 'decide' },
        settled
          ? [button(entry.prayedAt ? t('undoPrayed') : t('undoSkip'), act(undoEntry), { kind: 'quiet', 'data-k': 'skip' }),
            button(t('next'), step(1), { kind: 'primary', 'data-k': 'prayed' })]
          : [button(t('skip'), act(markSkipped), { kind: 'quiet', 'data-k': 'skip' }),
            button(t('prayed'), act(markPrayed), { kind: 'primary', 'data-k': 'prayed' })])));
  setRibbon(live.filter(isResolved).length / live.length);
  if (lastShown !== item.id) {
    const first = lastShown === null;
    lastShown = item.id;
    requestAnimationFrame(() => {
      scrollTo(0, 0);
      if (!first && !document.querySelector('dialog')) heading.focus({ preventScroll: true });
    });
  }
  return view;
}

function starButton(item) {
  return h('button', {
    type: 'button', class: 'btn tool star', 'aria-pressed': String(item.focus), 'data-k': 'star',
    onclick: () => toggleFocus(item),
  }, icon('star', item.focus), h('span', {}, t(item.focus ? 'starred' : 'star')));
}
export function toggleFocus(item) {
  update(() => {
    item.focus = !item.focus;
    item.updatedAt = now().toISOString();
  });
}

function doneView(s, day) {
  lastShown = 'done';
  const live = liveEntries(s, day);
  const prayed = live.filter((e) => e.prayedAt).length;
  const round = cycleProgress(s);
  const { current } = streaks(s, now());
  const sinceBackup = Math.min(daysSince(s.settings.lastBackupAt, now()), daysSince(s.createdAt, now()));
  setRibbon(1);
  return h('section', { class: 'message done' },
    h('h1', {}, t('doneTitle')),
    h('p', {}, prayed ? t('doneCount', { n: prayed }) : t('doneNone')),
    round.total > 0 && h('div', { class: 'round' },
      h('progress', { max: round.total, value: round.done, 'aria-hidden': 'true' }),
      h('p', {}, t(round.done === round.total ? 'roundDone' : 'round', round))),
    current > 0 && h('p', { class: 'streak' }, t('streak', { n: current })),
    h('div', { class: 'stack' },
      moreAvailable(s, day, now()) > 0 &&
        button(t('more'), () => update(() => addMore(s, day, now())), { kind: 'soft', 'data-k': 'more' }),
      live.length > 0 && button(t('lookBack'), () => update(() => { day.cursor = live.at(-1).itemId; }), { kind: 'quiet' })),
    sinceBackup > 30 && h('p', { class: 'nudge' }, t('backupOld'), ' ', h('button', { type: 'button', class: 'link', onclick: backUp }, t('backupNow'))));
}

function addSwipe(el, onRight, onLeft) {
  let start = null;
  el.addEventListener('touchstart', (e) => {
    const p = e.touches[0];
    // Leave the screen edges to the browser's own back gesture, and text fields alone.
    const edge = p.clientX < 28 || p.clientX > innerWidth - 28;
    start = e.touches.length === 1 && !edge && !e.target.closest('textarea') ? { x: p.clientX, y: p.clientY } : null;
  }, { passive: true });
  el.addEventListener('touchend', (e) => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    start = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) (dx > 0 ? onRight : onLeft)();
  }, { passive: true });
}
