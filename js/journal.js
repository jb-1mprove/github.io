// Answered prayers and blessings first; the calendar after that.
import { prayedDates, prayedFor, localDate, toDate, addBlessing } from './logic.js';
import { store, save } from './store.js';
import { h, own, button, menu, askText, confirmDelete, inlineField } from './ui.js';
import { t, formatDate, sentence } from './i18n.js';
import { update, now, go, releaseNotice } from './app.js';
import { answeredChange } from './person.js';
import { backupPrompt, settingsLink } from './settings.js';

const dated = (date) => h('p', { class: 'small' }, h('time', { datetime: localDate(date) }, formatDate(date)));

function answeredEntry(item, r) {
  return h('li', {}, dated(new Date(r.closedAt)),
    own('p', t('answeredPrayer', { name: item.name, text: r.text }), { class: 'request' }),
    r.answerNote && own('p', r.answerNote, { class: 'remark' }),
    answeredChange(item, r, [t('openPerson'), () => go('person', item.id), 'person']));
}
function blessingEntry(b) {
  const s = store.state;
  return h('li', {}, dated(new Date(b.createdAt)), own('p', b.text, { class: 'request' }),
    button(t('change'), () => menu(b.text, [
      [t('edit'), async () => {
        const text = await askText(t('editBlessing'), t('blessing'), b.text, 2);
        if (text) update(() => Object.assign(b, { text, updatedAt: now().toISOString() }));
      }, 'edit'],
      [t('delete'), async () => {
        if (await confirmDelete(t('deleteBlessing'), b.text)) update(() => { s.blessings = s.blessings.filter((x) => x !== b); });
      }, 'delete', 'link danger-text'],
    ]), 'link', { 'aria-label': t('changeWhat', { text: b.text }), 'data-k': `change-${b.id}` }));
}

let month = null; // 'YYYY-MM'
let selected = null; // 'YYYY-MM-DD'

function calendar(s) {
  const today = localDate(now());
  const thisMonth = today.slice(0, 7);
  month ??= thisMonth;
  const first = toDate(`${month}-01`);
  const shift = (by) => () => {
    month = localDate(new Date(first.getFullYear(), first.getMonth() + by, 1, 12)).slice(0, 7);
    selected = null;
    update();
  };
  const prayed = new Set(prayedDates(s).filter((d) => d.startsWith(month)));
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7; // weeks start on Monday
  const cells = Array.from({ length }, (_, n) => {
    const date = `${month}-${String(n + 1).padStart(2, '0')}`;
    const props = { class: `day${date === today ? ' is-today' : ''}`, style: n === 0 ? `grid-column:${offset + 1}` : null };
    return prayed.has(date)
      ? h('button', {
        ...props, class: `${props.class} prayed`, type: 'button', 'aria-pressed': String(date === selected), 'data-k': `day-${date}`,
        'aria-label': `${formatDate(toDate(date))}, ${t('dayPrayed')}`, onclick: () => { selected = date; update(); },
      }, String(n + 1))
      : h('span', props, String(n + 1));
  });
  const monthName = formatDate(first, { month: 'long' });
  const day = selected && s.days[selected];
  const gone = day && day.entries.some((e) => e.prayedAt && !s.items.some((i) => i.id === e.itemId));
  const names = day ? [...prayedFor(s, day).map((i) => i.name), ...(gone ? [t('noLongerListed')] : [])] : [];
  return [
    h('header', { class: 'month' }, button(t('earlier'), shift(-1), 'link', { icon: 'back', 'data-k': 'earlier' }),
      h('h3', {}, formatDate(first, { month: 'long', year: 'numeric' })),
      button(t('later'), shift(1), 'link', { iconAfter: 'forward', disabled: month >= thisMonth, 'data-k': 'later' })),
    h('div', { class: 'grid' },
      Array.from({ length: 7 }, (_, n) => h('span', { class: 'weekday' }, formatDate(new Date(2024, 0, n + 1), { weekday: 'short' }))), cells),
    prayed.size > 0 && h('p', {}, month === thisMonth ? t('prayedThisMonth', { n: prayed.size }) : t('prayedInMonth', { n: prayed.size, month: monthName })),
    h('div', { 'aria-live': 'polite' }, day && [
      h('h3', {}, formatDate(toDate(selected), { weekday: 'long', day: 'numeric', month: 'long' })), h('p', {}, sentence(names))]),
  ];
}

export function journalView() {
  const s = store.state;
  const entries = [
    ...s.items.flatMap((item) => item.requests.filter((r) => r.closed === 'answered').map((r) => ({ at: r.closedAt, el: () => answeredEntry(item, r) }))),
    ...s.blessings.map((b) => ({ at: b.createdAt, el: () => blessingEntry(b) })),
  ].reverse().sort((a, b) => b.at.localeCompare(a.at));
  const list = h('ul', { class: 'kept dated' }, entries.map((e) => e.el()));
  const empty = h('p', { hidden: entries.length > 0 }, t('journalEmpty'));
  return [
    h('header', { class: 'page-head' }, h('h1', { tabindex: '-1' }, t('journal')), settingsLink()),
    releaseNotice(), backupPrompt(),
    h('section', {}, h('h2', {}, t('answeredAndBlessings')),
      inlineField({
        key: 'blessing', link: t('addBlessing'), label: t('blessing'),
        commit: (text) => {
          const b = addBlessing(s, text, now());
          save();
          list.prepend(blessingEntry(b));
          empty.hidden = true;
        },
        render: () => '',
      }),
      empty, list),
    h('section', {}, h('h2', {}, t('daysPrayed')), calendar(s)),
  ];
}
