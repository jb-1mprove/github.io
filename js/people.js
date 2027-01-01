import {
  sortedCategories, itemsIn, activeItems, openRequests, newCategory, nextOrder, sameName, daysToComeRound, daysSince, sortedItems,
} from './logic.js';
import { store, save } from './store.js';
import { h, own, button, arrows, icon, field, choice, sheet, askText, confirmDelete } from './ui.js';
import { t, formatDate } from './i18n.js';
import { update, now, go, releaseNotice } from './app.js';
import { quickAdd } from './person.js';
import { backupPrompt, settingsLink } from './settings.js';

const SMALL_LIST = 20;
let query = '';

export function whenPrayed(item) {
  const n = daysSince(item.lastPrayedAt, now());
  if (n === Infinity) return t('never');
  if (n <= 0) return t('todayDate');
  if (n === 1) return t('yesterday');
  return formatDate(new Date(item.lastPrayedAt), { day: 'numeric', month: 'long', ...(n > 300 ? { year: 'numeric' } : {}) });
}

const row = (item, dated = false) => h('li', {}, h('a', {
  href: `#person-${item.id}`, class: 'person-row', 'data-k': `row-${item.id}`,
  onclick: (e) => {
    e.preventDefault();
    go('person', item.id);
  },
}, own('span', item.name, { class: 'person-name' }),
item.focus && !item.daily && h('span', { class: 'starred' }, icon('star', true), h('span', { class: 'sr' }, t('starredLabel'))),
dated && h('span', { class: 'small' }, whenPrayed(item))));
const rows = (items, dated) => h('ul', { class: 'rows' }, items.map((i) => row(i, dated)));

function section(key, title, items, open) {
  return h('details', {
    class: 'fold', open,
    ontoggle: (e) => {
      const { folded } = store.state.settings;
      if (query || e.target.open === open) return;
      folded[key] = !e.target.open;
      open = e.target.open;
      save();
    },
  }, h('summary', { 'data-k': `fold-${key}` }, own('span', title), h('span', { class: 'small' }, String(items.length))), rows(items));
}

function results() {
  const s = store.state;
  const q = query.trim().toLowerCase();
  if (q) {
    const hits = sortedItems(s).filter((i) => i.name.toLowerCase().includes(q) || openRequests(i).some((r) => r.text.toLowerCase().includes(q)));
    return hits.length ? [rows(hits)] : [h('p', { class: 'small' }, t('noResults'))];
  }
  const all = activeItems(s);
  const archived = sortedItems(s).filter((i) => i.archived);
  if (!all.length && !archived.length) return [h('p', {}, t('emptyList'))];
  const small = all.length <= SMALL_LIST;
  const isOpen = (key, otherwise) => (key in s.settings.folded ? !s.settings.folded[key] : otherwise);
  const parts = s.settings.sort === 'longest'
    ? [rows(all.filter((i) => i.type === 'person').sort((a, b) => (a.lastPrayedAt ?? '').localeCompare(b.lastPrayedAt ?? '')), true)]
    : [
      all.some((i) => i.daily) && h('section', { class: 'every-day' }, h('h2', {}, t('everyDay')), rows(all.filter((i) => i.daily))),
      ...sortedCategories(s).map((c) => {
        const items = itemsIn(s, c.id).filter((i) => !i.archived && !i.daily);
        return items.length > 0 && section(c.id, c.name, items, isOpen(c.id, small));
      }),
    ];
  return [...parts, archived.length > 0 && section('archived', t('archived'), archived, isOpen('archived', false))].filter(Boolean);
}

/** The search icon sits inside the field, next to its visible label. */
function searchField(input) {
  const el = field(t('search'), input);
  const box = h('div', { class: 'search-box' }, icon('search'));
  input.replaceWith(box);
  box.append(input);
  return el;
}

export function peopleView() {
  const s = store.state;
  const box = h('div', {}, results());
  const round = daysToComeRound(s);
  return [
    h('header', { class: 'page-head' }, h('h1', { tabindex: '-1' }, t('people')), settingsLink()),
    releaseNotice(), backupPrompt(),
    round > 0 && h('p', {}, t('roundSentence', { n: round })),
    searchField(h('input', {
      type: 'search', value: query, placeholder: t('searchPlaceholder'), 'data-k': 'search',
      oninput: (e) => {
        query = e.target.value;
        box.replaceChildren(...results());
      },
    })),
    choice('sort', t('order'), [['mine', t('myOrder')], ['longest', t('longestAgo')]], s.settings.sort, (v) => update(() => { s.settings.sort = v; })),
    box,
    button(t('categories'), manageCategories, 'link', { 'data-k': 'categories' }),
    h('div', { class: 'add-bar' }, button(t('add'), quickAdd, 'primary', { icon: 'add', 'data-k': 'add' })),
  ];
}

function manageCategories() {
  const s = store.state;
  const d = sheet(t('categories'));
  const change = (fn) => {
    update(fn, { list: true });
    draw();
  };
  const draw = () => d.body.replaceChildren(
    ...sortedCategories(s).map((c, n, all) => h('div', { class: 'managed' },
      h('div', { class: 'with-arrows' }, own('h3', c.name),
        arrows(c.name, c.id, n, all.length, (by) => change(() => swapOrder(sortedCategories(s), c, by)))),
      h('div', { class: 'actions' },
        button(t('rename'), async () => {
          const name = await askText(t('rename'), t('categoryName'), c.name, 1);
          if (name) change(() => Object.assign(c, { name, updatedAt: now().toISOString() }));
        }, 'link', { icon: 'edit' }),
        button(t('delete'), async () => {
          if (!await confirmDelete(t('deleteCategory', c), t('deleteCategoryBody', { n: itemsIn(s, c.id).length }))) return;
          change(() => {
            s.items = s.items.filter((i) => i.categoryId !== c.id);
            s.categories = s.categories.filter((x) => x !== c);
          });
        }, 'link danger-text', { icon: 'delete' })))),
    button(t('addCategory'), async () => {
      const name = await askText(t('addCategory'), t('categoryName'), '', 1);
      if (name && !s.categories.some((c) => sameName(c.name, name))) change(() => s.categories.push(newCategory(name, nextOrder(s.categories), now())));
    }, 'quiet', { icon: 'add' }));
  draw();
  d.foot.append(button(t('done'), d.close, 'primary'));
}

/** Move one record up or down among its sorted siblings. */
export function swapOrder(siblings, record, by) {
  const at = siblings.indexOf(record);
  if (!siblings[at + by]) return;
  siblings.splice(at, 1);
  siblings.splice(at + by, 0, record);
  siblings.forEach((x, n) => {
    if (x.order !== n) Object.assign(x, { order: n, updatedAt: now().toISOString() });
  });
}
