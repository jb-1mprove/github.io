// Looking back: answered requests, and the days you prayed.
import { streaks, prayedDates, localDate, toDate, findItem } from './logic.js';
import { store } from './store.js';
import { h, button, iconButton, toast } from './ui.js';
import { t, formatDate } from './i18n.js';
import { update, now } from './app.js';
import { unanswer } from './today.js';
import { lastPrayedText } from './list.js';

const LONG = { day: 'numeric', month: 'long', year: 'numeric' };

export function answeredView() {
  const all = store.state.items
    .flatMap((item) => item.requests.filter((r) => r.answeredAt).map((r) => ({ item, r })))
    .sort((a, b) => b.r.answeredAt.localeCompare(a.r.answeredAt));
  return [
    h('h1', {}, t('answered')),
    all.length === 0 && h('p', { class: 'lead' }, t('answeredEmpty')),
    all.length > 0 && h('ul', { class: 'answers' }, all.map(({ item, r }) => h('li', {},
      h('p', { class: 'help' }, h('time', { datetime: localDate(new Date(r.answeredAt)) }, formatDate(new Date(r.answeredAt), LONG))),
      h('h2', {}, item.name),
      h('p', { class: 'answer-text' }, r.text),
      r.answerNote && h('p', { class: 'answer-note' }, r.answerNote),
      button(t('unanswer'), () => {
        update(() => {
          unanswer(r);
          item.updatedAt = now().toISOString();
        });
        toast(t('unanswerToast'));
      }, { kind: 'quiet flush', 'aria-label': t('unanswerName', { text: r.text }) })))),
  ];
}

let month = null; // 'YYYY-MM' being shown
let selected = null; // 'YYYY-MM-DD'

function calendar(s) {
  const today = localDate(now());
  month ??= today.slice(0, 7);
  const first = toDate(`${month}-01`);
  const shift = (by) => {
    month = localDate(new Date(first.getFullYear(), first.getMonth() + by, 1, 12)).slice(0, 7);
    selected = null;
    update();
  };
  const prayed = new Set(prayedDates(s));
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7; // weeks start on Monday
  const cells = Array.from({ length }, (_, n) => {
    const date = `${month}-${String(n + 1).padStart(2, '0')}`;
    const mark = prayed.has(date);
    const props = { class: `day${mark ? ' prayed' : ''}${date === today ? ' is-today' : ''}`, style: n === 0 ? `grid-column:${offset + 1}` : null };
    return mark
      ? h('button', {
        ...props, type: 'button', 'aria-pressed': String(date === selected), 'data-k': `day-${date}`,
        'aria-label': `${formatDate(toDate(date))}, ${t('dayPrayed')}`, onclick: () => { selected = date; update(); },
      }, String(n + 1))
      : h('span', props, String(n + 1));
  });
  return h('section', { class: 'calendar' },
    h('header', {}, iconButton('back', t('previousMonth'), () => shift(-1), { 'data-k': 'month-back' }),
      h('h2', { 'aria-live': 'polite' }, formatDate(first, { month: 'long', year: 'numeric' })),
      iconButton('forward', t('nextMonth'), () => shift(1), { disabled: month >= today.slice(0, 7), 'data-k': 'month-next' })),
    h('div', { class: 'grid' },
      Array.from({ length: 7 }, (_, n) => h('span', { class: 'weekday' }, formatDate(new Date(2024, 0, n + 1), { weekday: 'short' }))),
      cells));
}

export function historyView() {
  const s = store.state;
  const { current, longest } = streaks(s, now());
  const day = selected && s.days[selected];
  const items = s.items.filter((i) => !i.archived)
    .sort((a, b) => (b.lastPrayedAt ?? '').localeCompare(a.lastPrayedAt ?? ''));
  return [
    h('h1', {}, t('history')),
    h('dl', { class: 'streaks' },
      h('div', {}, h('dt', {}, t('currentStreak')), h('dd', {}, t('days', { n: current }))),
      h('div', {}, h('dt', {}, t('longestStreak')), h('dd', {}, t('days', { n: longest })))),
    calendar(s),
    h('div', { class: 'day-detail', 'aria-live': 'polite' },
      day ? [h('h3', {}, formatDate(toDate(selected), { weekday: 'long', day: 'numeric', month: 'long' })),
        h('ul', {}, day.entries.filter((e) => e.prayedAt).map((e) => h('li', {}, findItem(s, e.itemId)?.name ?? t('removedItem'))))]
        : h('p', { class: 'help' }, t('pickDay'))),
    items.length > 0 && h('section', { class: 'group' }, h('header', {}, h('h2', {}, t('lastPrayed'))),
      h('ul', { class: 'rows plain' }, items.map((i) => h('li', {}, h('span', { class: 'item-name' }, i.name),
        h('span', { class: 'item-meta' }, i.lastPrayedAt ? formatDate(new Date(i.lastPrayedAt), LONG) : t('never')))))),
  ];
}
