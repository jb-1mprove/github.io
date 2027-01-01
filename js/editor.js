import {
  sortedCategories, itemsIn, newItem, newRequest, newCategory, findItem, prayNow, cleanPick, sameName, toDate, localDate, uid,
} from './logic.js';
import { store } from './store.js';
import { h, button, iconButton, field, toggle, autosize, sheet, ask, confirmDelete, toast } from './ui.js';
import { t, formatDate } from './i18n.js';
import { update, now, go } from './app.js';
import { askAnswered, unanswer } from './today.js';
import { lastPrayedText, swapOrder } from './list.js';

/** Edit an item, or create one when `original` is null. Works on a copy until saved. */
export function editItem(original, categoryId) {
  const s = store.state;
  const categories = sortedCategories(s);
  const draft = original ? structuredClone(original) : newItem({ categoryId: categoryId ?? categories[0]?.id ?? null }, now());
  let newCategoryName = '';
  let newNote = '';
  const snapshot = () => JSON.stringify([draft, newCategoryName, newNote]);
  const before = snapshot();

  const d = sheet(t(original ? 'editItem' : 'newItem'), {
    mayClose: async () => snapshot() === before ||
      await ask(t('discardTitle'), '', [[t('discard'), true, 'danger']]) === true,
  });

  /* name and category */
  const error = h('p', { class: 'error', role: 'alert' });
  const name = h('input', { type: 'text', value: draft.name, placeholder: t('namePlaceholder'), oninput: (e) => { draft.name = e.target.value; } });
  const NEW = '+';
  const catName = field(t('categoryName'), h('input', { type: 'text', oninput: (e) => { newCategoryName = e.target.value; } }));
  catName.hidden = categories.length > 0;
  const select = h('select', {
    onchange: (e) => {
      draft.categoryId = e.target.value === NEW ? null : e.target.value;
      catName.hidden = draft.categoryId !== null;
      if (!catName.hidden) catName.querySelector('input').focus();
    },
  }, categories.map((c) => h('option', { value: c.id, selected: c.id === draft.categoryId }, c.name)),
  h('option', { value: NEW, selected: draft.categoryId === null }, t('newCategory')));

  /* requests */
  const requests = h('div', { class: 'edit-list' });
  const drawRequests = () => {
    const open = draft.requests.filter((r) => !r.answeredAt);
    const answered = draft.requests.filter((r) => r.answeredAt);
    const remove = async (r) => {
      if (r.text.trim() && !await confirmDelete(t('confirmDeleteRequest'), r.text)) return;
      draft.requests = draft.requests.filter((x) => x !== r);
      drawRequests();
    };
    requests.replaceChildren(
      ...open.map((r) => h('div', { class: 'edit-row' },
        autosize(h('textarea', {
          rows: 1, value: r.text, 'aria-label': t('request'),
          oninput: (e) => Object.assign(r, { text: e.target.value, updatedAt: now().toISOString() }),
        })),
        iconButton('answered', t('markAnswered'), async () => {
          if (r.text.trim() && await askAnswered(r)) drawRequests();
        }),
        iconButton('trash', t('deleteRequest'), () => remove(r)))),
      button(t('addRequest'), () => {
        draft.requests.push(newRequest('', now()));
        drawRequests();
        [...requests.querySelectorAll('textarea')].at(-1).focus();
      }, { kind: 'soft', iconName: 'plus' }),
      ...(answered.length ? [h('details', {}, h('summary', {}, `${t('answered')} (${answered.length})`),
        answered.map((r) => h('div', { class: 'edit-row' }, h('p', {}, r.text),
          button(t('unanswer'), () => { unanswer(r); drawRequests(); }, { kind: 'quiet' }),
          iconButton('trash', t('deleteRequest'), () => remove(r)))))] : []));
  };
  drawRequests();

  /* notes */
  const notes = h('div', { class: 'edit-list' });
  const drawNotes = () => notes.replaceChildren(
    ...[...draft.notes].reverse().map((n) => h('div', { class: 'edit-row' },
      h('p', {}, h('time', { datetime: n.date }, formatDate(toDate(n.date), { day: 'numeric', month: 'long', year: 'numeric' })), n.text),
      iconButton('trash', t('deleteNote'), async () => {
        if (!await confirmDelete(t('confirmDeleteNote'), n.text)) return;
        draft.notes = draft.notes.filter((x) => x !== n);
        drawNotes();
      }))),
    autosize(h('textarea', {
      rows: 1, value: newNote, placeholder: t('notePlaceholder'), 'aria-label': t('addNote'), oninput: (e) => { newNote = e.target.value; },
    })));
  drawNotes();

  /* saving */
  const commit = (after) => {
    draft.name = draft.name.trim();
    const newCat = newCategoryName.trim();
    if (!draft.name || (draft.categoryId === null && !newCat)) {
      error.textContent = t('nameNeeded');
      (draft.name ? catName.querySelector('input') : name).focus();
      return;
    }
    d.close();
    update((state) => {
      const at = now();
      if (draft.categoryId === null) {
        let c = state.categories.find((x) => sameName(x.name, newCat));
        if (!c) state.categories.push((c = newCategory(newCat, Math.max(-1, ...state.categories.map((x) => x.order)) + 1, at)));
        draft.categoryId = c.id;
      }
      draft.requests = draft.requests.filter((r) => r.text.trim());
      for (const r of draft.requests) r.text = r.text.trim();
      if (newNote.trim()) draft.notes.push({ id: uid(), date: localDate(at), text: newNote.trim(), updatedAt: at.toISOString() });
      draft.updatedAt = at.toISOString();
      const item = findItem(state, draft.id);
      if (!item || item.categoryId !== draft.categoryId) {
        draft.order = Math.max(-1, ...itemsIn(state, draft.categoryId).map((i) => i.order)) + 1;
      } else draft.order = item.order;
      if (item) Object.assign(item, draft);
      else state.items.push(draft);
      after?.(state, findItem(state, draft.id), at);
    }, { list: true });
  };

  d.body.append(...[
    original && h('p', { class: 'help' }, lastPrayedText(original)),
    original && !original.archived && button(t('prayNow'), () => {
      commit((state, item, at) => prayNow(state, item, at));
      if (!d.el.open) go('today');
    }, { kind: 'soft' }),
    field(t('name'), name), error,
    field(t('category'), select), catName,
    h('fieldset', {}, h('legend', {}, t('requests')), requests),
    toggle(t('dailyToggle'), draft.daily, t('dailyHelp'), (v) => { draft.daily = v; }),
    toggle(t('focusToggle'), draft.focus, t('focusHelp'), (v) => { draft.focus = v; }),
    field(t('pickLabel'), h('input', {
      type: 'number', min: 1, max: 99, inputmode: 'numeric', class: 'narrow', value: draft.pick ?? '', placeholder: t('pickAll'),
      oninput: (e) => { draft.pick = cleanPick(e.target.value); },
    }), t('pickHelp')),
    h('fieldset', {}, h('legend', {}, t('notes')), notes),
    original && !original.archived && h('fieldset', {}, h('legend', {}, t('reorder')), h('div', { class: 'row' },
      [['moveUp', 'up', -1], ['moveDown', 'down', 1]].map(([label, ic, by]) => button(t(label), () =>
        update(() => swapOrder(itemsIn(s, original.categoryId).filter((i) => !i.archived), original, by), { list: true }),
      { kind: 'soft', iconName: ic })))),
    original && h('div', { class: 'row end-actions' },
      button(t(original.archived ? 'unarchive' : 'archive'), () => {
        draft.archived = !draft.archived;
        commit();
        if (!d.el.open && draft.archived) toast(t('archivedToast'));
      }, { kind: 'quiet' }),
      button(t('delete'), async () => {
        if (!await confirmDelete(t('confirmDeleteItem', original), t('confirmDeleteItemBody'))) return;
        d.close();
        update((state) => { state.items = state.items.filter((i) => i.id !== original.id); }, { list: true });
      }, { kind: 'danger-quiet' })),
  ].filter(Boolean));
  d.foot.append(button(t('cancel'), d.tryClose, { kind: 'quiet' }), button(t('save'), () => commit(), { kind: 'primary' }));
  if (!original) name.focus();
}
