// The morning itself: one screen at a time, then "Amen."
import {
  ensureDay, current, sequence, liveEntries, cardRequests, openRequests, goOn, notToday, undo, move, setShort, isUntouched,
  enoughForToday, continueAfterAll, somethingLeft, moreAvailable, addMore, prayedFor, stepLines, thanksToday,
  addBlessing, newNote, localDate, toDate, FORGIVENESS, THANKSGIVING,
} from './logic.js';
import { store, save } from './store.js';
import { h, own, button, icon, menu, inlineField } from './ui.js';
import { t, formatDate, sentence, langOf } from './i18n.js';
import { update, now, go } from './app.js';
import { editItem, quickAdd, toggleStar } from './person.js';

const GUARD_MS = 400;
let shownId = null;
let shownAt = 0;
let showAll = null; // the item whose full list of requests is unfolded
let session = false;
export const inSession = () => session;
let arrival = false;
/** True once after a new card came up: then the page starts at its top, with focus on its name. */
export function justArrived() {
  const was = arrival;
  arrival = false;
  return was;
}

export function todayView() {
  const s = store.state;
  const day = ensureDay(s, now());
  const here = current(s, day, now());
  session = !!here;
  const arrived = (here?.item.id ?? 'end') !== shownId;
  if (arrived) {
    arrival = shownId !== null;
    shownId = here?.item.id ?? 'end';
    shownAt = performance.now();
    showAll = null;
  }
  const view = here ? cardView(s, day, here, arrived) : endingView(s, day);
  save(); // the set itself, and what was chosen to show, must survive a reload
  return view;
}

/* ---------- one card ---------- */

/** Every way of leaving a card goes through here: nothing happens in the first moment. */
const leaving = (fn) => () => {
  if (performance.now() - shownAt < GUARD_MS) return;
  update((s) => {
    const day = ensureDay(s, now());
    const here = current(s, day, now());
    if (here) fn(s, day, here, now());
  });
};
const onward = leaving(goOn);
const backward = leaving((s, day, _, at) => move(s, day, -1, at));

function cardView(s, day, here, arrived) {
  const { item, entry, done } = here;
  const seq = sequence(s, day, now());
  const at = seq.findIndex((x) => x.item.id === item.id);
  const cards = liveEntries(s, day);
  const n = cards.indexOf(entry) + 1;
  const first = at === 0 && isUntouched(day);
  const label = entry ? t('cardOf', { n, total: cards.length }) : t('openingLabel');

  const body = !entry ? stepBody(s, item) : item.type === 'text' ? textBody(item) : personBody(s, day, item, entry);
  const requests = entry ? cardRequests(item, entry, day.date) : [];
  const short = entry && item.type === 'person' && requests.length <= 2 && requests.reduce((sum, r) => sum + r.text.length, 0) <= 90;
  const layout = !entry ? 'step' : item.type === 'text' ? 'prose' : short ? 'brief' : 'full';

  const main = s.settings.button;
  const marks = entry && item.type === 'person' && !done;
  const mainLabel = marks ? t({ amen: 'buttonAmen', prayed: 'buttonPrayed', next: 'buttonNext' }[main]) : t('next');
  const undoable = entry && done && item.type === 'person';

  const view = h('section', { class: `session ${layout}${arrived ? ' arrive' : ''}` },
    h('div', { class: 'marker', id: 'position', role: 'img', 'aria-label': label },
      h('i', { style: `left:${(100 * (at + 0.5)) / seq.length}%` })),
    h('article', { class: 'card' },
      s.settings.showCount && entry && h('p', { class: 'count', 'aria-hidden': 'true' }, t('countOf', { n, total: cards.length })),
      entry && own('p', s.categories.find((c) => c.id === item.categoryId)?.name ?? '', { class: 'category' }),
      own('h1', item.name, { tabindex: '-1', 'aria-describedby': 'position' }),
      undoable && h('p', { class: 'state' }, t(entry.prayedAt ? 'prayedState' : 'skippedState')),
      body,
      first && day.away && h('p', { class: 'small' }, t('nothingPiled')),
      first && day.short && h('p', { class: 'small', role: 'status' }, t('shorterNote'))),
    h('button', { type: 'button', class: 'more-below', hidden: true, onclick: () => scrollBy({ top: innerHeight * 0.6, behavior: 'smooth' }) },
      t('moreBelow'), icon('down')),
    h('footer', { class: 'session-foot' },
      h('div', { class: 'aside' },
        button(t('back'), backward, 'link', { icon: 'back', disabled: at === 0, 'data-k': 'back' }),
        button(t('more'), () => moreMenu(s, day, here), 'link', { icon: 'more', 'data-k': 'more' }),
        undoable
          ? button(t('undo'), leaving((state, d, x, when) => undo(state, d, x.entry, when)), 'link', { icon: 'undo', 'data-k': 'aside' })
          : button(t('notToday'), leaving(done ? goOn : notToday), 'link', { 'data-k': 'aside' })),
      first && button(t(day.short ? 'usual' : 'shorter'), () => update(() => setShort(s, day, !day.short, now())), 'quiet', { 'data-k': 'shorter' }),
      button(mainLabel, onward, 'primary', { 'data-k': 'main', 'aria-label': marks ? t('marksAndMoves', { label: mainLabel }) : null })));
  addSwipe(view);
  watchLength(view);
  return view;
}

function stepBody(s, step) {
  const thanks = step.id === THANKSGIVING ? thanksToday(s, now()) : [];
  const entry = (text, detail, note) => h('li', {}, own('p', text, { class: 'line' }), note && own('p', note, { class: 'remark' }), detail && h('p', { class: 'small' }, detail));
  const list = h('ul', { class: 'thanks', hidden: !thanks.length }, thanks.map(({ blessing, item, request }) => (blessing
    ? entry(blessing.text)
    : entry(t('answeredPrayer', { name: item.name, text: request.text }), t('answeredOn', { date: formatDate(new Date(request.closedAt)) }), request.answerNote))));
  return [
    h('div', { class: 'lines' }, stepLines(step, now()).map((l) => own('p', l))),
    step.id === FORGIVENESS && h('p', { class: 'small' }, t('nothingKept')),
    step.id === THANKSGIVING && [list, inlineField({
      key: 'blessing', link: t('addBlessing'), label: t('blessing'),
      commit: (text) => {
        addBlessing(store.state, text, now());
        save();
      },
      render: (text) => {
        list.append(entry(text));
        list.hidden = false;
        return '';
      },
    })],
  ];
}

const textBody = (item) => h('div', { class: 'paragraphs' }, openRequests(item).map((r) => own('p', r.text)));

function personBody(s, day, item, entry) {
  const turn = cardRequests(item, entry, day.date);
  const everything = item.requests.filter((r) => !r.closed || turn.includes(r));
  const unfolded = showAll === item.id;
  const note = item.notes.at(-1);
  const noteLine = (date, text) => h('p', { class: 'note' }, h('time', { datetime: date }, formatDate(toDate(date), { day: 'numeric', month: 'long' })), own('span', text));
  return [
    turn.length > 0 && h('ul', { class: 'requests' }, (unfolded ? everything : turn).map((r) => h('li', { class: r.closed ? 'closed' : null },
      own('span', r.text, { class: 'request' }),
      r.closed && h('span', { class: 'small' }, t(r.closed)),
      r.closed === 'answered' && answerField(item, r)))),
    everything.length > turn.length && button(t(unfolded ? 'todaysRequests' : 'allRequests'), () => {
      showAll = unfolded ? null : item.id;
      update();
    }, 'link', { 'data-k': 'all' }),
    note && noteLine(note.date, note.text),
    noteField(item, (text) => noteLine(localDate(now()), text)),
  ];
}

export const noteField = (item, render) => inlineField({
  key: `note.${item.id}`, link: t('addNote'), label: t('note'), lines: 2, render,
  commit: (text) => {
    item.notes.push(newNote(text, now()));
    item.updatedAt = now().toISOString();
    save();
  },
});
export const answerField = (item, r) => inlineField({
  key: `answer.${r.id}`, link: t(r.answerNote ? 'editHow' : 'addHow'), icon: r.answerNote ? 'edit' : 'add', label: t('how'), lines: 2, value: r.answerNote,
  commit: (text) => {
    Object.assign(r, { answerNote: text, updatedAt: now().toISOString() });
    item.updatedAt = r.updatedAt;
    save();
  },
});

/* ---------- "More" ---------- */

export function closeRequest(item, r, how) {
  Object.assign(r, { closed: how, closedAt: now().toISOString(), updatedAt: now().toISOString() });
  item.updatedAt = r.updatedAt;
}
function pickAndClose(item, how) {
  const open = openRequests(item);
  const act = (r) => update(() => closeRequest(item, r, how));
  if (open.length === 1) act(open[0]);
  else menu(t(how === 'answered' ? 'whichAnswered' : 'whichDropped'), open.map((r) => [r.text, () => act(r)]));
}

function moreMenu(s, day, { item, entry }) {
  const person = entry && item.type === 'person';
  const open = openRequests(item).length > 0;
  menu(t('more'), [
    person && [t('addNote'), () => document.querySelector('[data-open^="note."]')?.click(), 'add'],
    person && open && [t('markAnswered'), () => pickAndClose(item, 'answered'), 'answered'],
    person && open && [t('markDropped'), () => pickAndClose(item, 'dropped'), 'dropped'],
    person && !item.daily && [t(item.focus ? 'unstar' : 'star'), () => toggleStar(item), item.focus ? 'unstar' : 'star'],
    entry && [t('edit'), () => editItem(item), 'edit'],
    entry && [t(person ? 'openPerson' : 'openText'), () => go('person', item.id), person ? 'person' : 'journal'],
    [t('enough'), () => update(() => enoughForToday(day, now())), 'enough'],
    [t('toPlaces'), () => go('people'), 'leave'],
  ]);
}

/* ---------- the ending, also shown when he comes back later ---------- */

function endingView(s, day) {
  const names = prayedFor(s, day).filter((i) => i.type !== 'text').map((i) => i.name);
  const left = somethingLeft(s, day, now());
  const empty = !s.items.some((i) => i.type !== 'opening');
  const reached = sequence(s, { ...day, endedAt: day.endedAt ?? 'x' }, now());
  return h('section', { class: 'ending arrive' },
    h('h1', { tabindex: '-1' }, t('amenTitle')),
    names.length > 0 && h('p', { class: 'names', lang: langOf(names.join(' ')) }, t('prayedFor', { names: sentence(names) })),
    h('p', {}, t('enoughLine')),
    h('div', { class: 'stack' },
      left && button(t('continueAfterAll'), () => update(() => continueAfterAll(day, now())), 'quiet', { 'data-k': 'continue' }),
      !left && moreAvailable(s, day, now()) && button(t('fewMore'), () => update(() => addMore(s, day, now())), 'quiet', { 'data-k': 'few' }),
      empty && button(t('firstPerson'), quickAdd, 'quiet', { icon: 'add', 'data-k': 'first' }),
      reached.length > 0 && button(t('lookBack'), () => update(() => { day.cursor = reached.at(-1).item.id; }), 'quiet', { 'data-k': 'look' })));
}

/* ---------- touch and length ---------- */

/** Left does exactly what the main button does, right goes back. */
function addSwipe(el) {
  let start = null;
  el.addEventListener('touchstart', (e) => {
    const p = e.touches[0];
    // Leave the screen edges to the phone's own back gesture, and text fields alone.
    const edge = p.clientX < 28 || p.clientX > innerWidth - 28;
    start = e.touches.length === 1 && !edge && !e.target.closest('input, textarea') ? { x: p.clientX, y: p.clientY } : null;
  }, { passive: true });
  el.addEventListener('touchend', (e) => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    start = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) (dx > 0 ? backward : onward)();
  }, { passive: true });
}

/** Say so when there is more text under the fold, and keep the footer from taking over at large text. */
function watchLength(view) {
  const card = view.querySelector('.card');
  const cue = view.querySelector('.more-below');
  const foot = view.querySelector('.session-foot');
  const check = () => {
    if (!view.isConnected) {
      removeEventListener('scroll', check);
      removeEventListener('resize', check);
      sized.disconnect();
      return;
    }
    const height = [...foot.children].reduce((sum, el) => sum + el.offsetHeight + 8, 20);
    foot.classList.toggle('tall', height > innerHeight * 0.42);
    const line = foot.classList.contains('tall') ? foot.querySelector('.primary') : foot;
    cue.style.bottom = `${innerHeight - line.getBoundingClientRect().top}px`;
    const content = card.lastElementChild.getBoundingClientRect().bottom;
    cue.hidden = content <= line.getBoundingClientRect().top + 8;
  };
  const sized = new ResizeObserver(check);
  sized.observe(card);
  addEventListener('scroll', check, { passive: true });
  addEventListener('resize', check);
  requestAnimationFrame(check);
}
