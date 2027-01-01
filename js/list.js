import {
  sortedCategories, itemsIn, newCategory, daysSince, sameName, openRequests,
} from './logic.js';
import { store } from './store.js';
import { h, button, iconButton, field, sheet, confirmDelete } from './ui.js';
import { t, formatDate } from './i18n.js';
import { update, now } from './app.js';
import { editItem } from './editor.js';
import { toggleFocus } from './today.js';

let query = '';
let archiveOpen = false;

export function lastPrayedText(item) {
  const n = daysSince(item.lastPrayedAt, now());
  if (n === Infinity) return t('never');
  if (n <= 0) return t('prayedToday');
  if (n === 1) return t('prayedYesterday');
  return t('prayedOn', { date: formatDate(new Date(item.lastPrayedAt), { day: 'numeric', month: 'long', ...(n > 300 ? { year: 'numeric' } : {}) }) });
}

function row(item) {
  const star = iconButton('star', t(item.focus ? 'unstarName' : 'starName', { name: item.name }), () => toggleFocus(item),
    { 'aria-pressed': String(item.focus), 'data-k': `star-${item.id}` });
  star.classList.add('star');
  return h('li', { class: 'item-row' },
    h('button', { type: 'button', class: 'item-open', 'data-k': `open-${item.id}`, onclick: () => editItem(item) },
      h('span', { class: 'item-name' }, item.name),
      h('span', { class: 'item-meta' }, lastPrayedText(item),
        item.daily && h('span', { class: 'tag' }, t('daily')),
        item.pick && h('span', { class: 'tag' }, t('pickBadge', { n: item.pick })))),
    star);
}

function results() {
  const s = store.state;
  const q = query.trim().toLowerCase();
  const hit = (i) => !q || i.name.toLowerCase().includes(q) || openRequests(i).some((r) => r.text.toLowerCase().includes(q));
  const groups = sortedCategories(s).map((c) => {
    const items = itemsIn(s, c.id).filter((i) => !i.archived && hit(i));
    if (q && !items.length) return null;
    return h('section', { class: 'group' },
      h('header', {}, h('h2', {}, c.name),
        iconButton('plus', t('addTo', { name: c.name }), () => editItem(null, c.id), { 'data-k': `add-${c.id}` }),
        iconButton('edit', t('editCategoryName', { name: c.name }), () => editCategory(c), { 'data-k': `cat-${c.id}` })),
      items.length ? h('ul', { class: 'rows' }, items.map(row)) : h('p', { class: 'help' }, t('noItems')));
  }).filter(Boolean);
  const archived = s.items.filter((i) => i.archived && hit(i));
  if (archived.length) {
    groups.push(h('details', { class: 'group', open: archiveOpen || !!q, ontoggle: (e) => { if (!q) archiveOpen = e.target.open; } },
      h('summary', {}, t('archivedGroup', { n: archived.length })), h('ul', { class: 'rows' }, archived.map(row))));
  }
  return groups.length ? groups : [h('p', { class: 'help' }, t(q ? 'noResults' : 'emptyBody'))];
}

export function listView() {
  const box = h('div', {}, results());
  return [
    h('h1', {}, t('list')),
    h('input', {
      type: 'search', class: 'search', value: query, placeholder: t('search'), 'aria-label': t('search'), 'data-k': 'search',
      oninput: (e) => {
        query = e.target.value;
        box.replaceChildren(...results());
      },
    }),
    h('div', { class: 'row list-actions' },
      button(t('addItem'), () => editItem(null), { kind: 'soft', iconName: 'plus', 'data-k': 'add-item' }),
      button(t('addCategory'), () => editCategory(null), { kind: 'quiet', 'data-k': 'add-category' })),
    box,
  ];
}

function editCategory(category) {
  const s = store.state;
  const d = sheet(t(category ? 'editCategory' : 'newCategory'), { small: true });
  const input = h('input', { type: 'text', value: category?.name ?? '', maxlength: 200 });
  const error = h('p', { class: 'error', role: 'alert' });
  const done = () => {
    const name = input.value.trim();
    if (!name) {
      error.textContent = t('nameNeeded');
      input.focus();
      return;
    }
    d.close();
    update(() => {
      if (category) Object.assign(category, { name, updatedAt: now().toISOString() });
      else if (!s.categories.some((c) => sameName(c.name, name))) {
        s.categories.push(newCategory(name, Math.max(-1, ...s.categories.map((c) => c.order)) + 1, now()));
      }
    });
  };
  input.addEventListener('keydown', (e) => e.key === 'Enter' && done());
  d.body.append(field(t('categoryName'), input), error);
  if (category) {
    const shift = (by) => update(() => swapOrder(sortedCategories(s), category, by), { list: true });
    d.body.append(h('div', { class: 'row' },
      button(t('moveUp'), () => shift(-1), { kind: 'soft', iconName: 'up' }),
      button(t('moveDown'), () => shift(1), { kind: 'soft', iconName: 'down' }),
      button(t('delete'), async () => {
        const inside = itemsIn(s, category.id).length;
        if (!await confirmDelete(t('confirmDeleteCategory', category), t('confirmDeleteCategoryBody', { n: inside }))) return;
        d.close();
        update(() => {
          s.items = s.items.filter((i) => i.categoryId !== category.id);
          s.categories = s.categories.filter((c) => c !== category);
        }, { list: true });
      }, { kind: 'danger-quiet' })));
  }
  d.foot.append(button(t('cancel'), d.close, { kind: 'quiet' }), button(t('save'), done, { kind: 'primary' }));
  if (!category) input.focus();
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
