// One person (or text): the page, the short edit form, and adding someone.
import {
  sortedCategories, itemsIn, findItem, newItem, newRequest, newCategory, nextOrder, openRequests, prayNow, tomorrow, cleanPick, sameName,
  toDate, localDate, unsortedCategory, UNSORTED,
} from './logic.js';
import { store } from './store.js';
import { h, own, button, arrows, field, toggle, choice, autosize, sheet, menu, ask, askText, confirmDelete } from './ui.js';
import { t, formatDate, language } from './i18n.js';
import { update, now, go, goBack } from './app.js';
import { closeRequest, noteField } from './session.js';
import { whenPrayed, swapOrder } from './people.js';

const stamp = (...records) => records.forEach((r) => { r.updatedAt = now().toISOString(); });
export const toggleStar = (item) => update(() => {
  item.focus = !item.focus;
  stamp(item);
});
function pray(item) {
  update((s) => prayNow(s, item, now()));
  go('today');
}

/* ---------- the page ---------- */

export function personView(id) {
  const s = store.state;
  const item = findItem(s, id);
  if (!item || item.type === 'opening') {
    return [h('h1', { tabindex: '-1' }, t('notFound')), button(t('toPeople'), () => go('people'), 'quiet')];
  }
  const text = item.type === 'text';
  return [
    h('header', { class: 'page-head' }, button(t('back'), goBack, 'link', { icon: 'back', 'data-k': 'page-back' }),
      button(t('edit'), () => editItem(item), 'link', { icon: 'edit', 'data-k': 'page-edit' })),
    own('p', s.categories.find((c) => c.id === item.categoryId)?.name ?? '', { class: 'category' }),
    own('h1', item.name, { tabindex: '-1' }),
    !text && h('p', { class: 'small' }, t('lastPrayed', { when: whenPrayed(item) })),
    item.archived && h('p', {}, t('isArchived')),
    !item.archived && h('div', { class: 'actions' },
      button(t('prayNow'), () => pray(item), 'quiet', { 'data-k': 'pray-now' }),
      !text && !item.daily && button(t(item.focus ? 'unstar' : 'star'), () => toggleStar(item), 'link', { icon: item.focus ? 'unstar' : 'star', 'data-k': 'star' })),
    h('section', {}, h('h2', {}, t(text ? 'text' : 'requests')), requestList(item, text)),
    !text && h('section', {}, h('h2', {}, t('notesAndAnswers')), timeline(item)),
    h('section', { class: 'page-end' },
      button(t(item.archived ? 'unarchive' : 'archive'), () => update(() => {
        item.archived = !item.archived;
        stamp(item);
      }, { list: true }), 'link', { icon: 'archive', 'data-k': 'archive' }),
      button(t('delete'), async () => {
        if (!await confirmDelete(t('deleteItem', item), t('deleteItemBody'))) return;
        update(() => { s.items = s.items.filter((i) => i !== item); }, { list: true });
        go('people');
      }, 'link danger-text', { icon: 'delete' })),
  ];
}

const changeButton = (text, k, actions) =>
  button(t('change'), () => menu(text, actions), 'link', { 'aria-label': t('changeWhat', { text }), 'data-k': k });

function requestList(item, isText) {
  const open = openRequests(item);
  const edit = (r) => async () => {
    const text = await askText(t(isText ? 'editText' : 'editRequest'), t(isText ? 'text' : 'request'), r.text, 3);
    if (text) update(() => { r.text = text; stamp(r, item); }, { list: true });
  };
  const close = (r, how) => () => update(() => closeRequest(item, r, how));
  return [
    open.length ? h('ul', { class: isText ? 'kept paragraphs' : 'kept' }, open.map((r) => h('li', {},
      own('p', r.text, { class: 'request' }), r.pinned && item.pick && h('p', { class: 'small' }, t('pinned')),
      changeButton(r.text, `change-${r.id}`, [
        [t('edit'), edit(r), 'edit'],
        !isText && [t('answered'), close(r, 'answered'), 'answered'],
        !isText && [t('dropped'), close(r, 'dropped'), 'dropped'],
        !isText && [t(r.pinned ? 'unpin' : 'pin'), () => update(() => { r.pinned = !r.pinned; stamp(r, item); }), r.pinned ? 'unpin' : 'pin'],
        [t('delete'), async () => {
          if (await confirmDelete(t('deleteRequest'), r.text)) update(() => { item.requests = item.requests.filter((x) => x !== r); stamp(item); }, { list: true });
        }, 'delete', 'link danger-text'],
      ]))))
      : !isText && h('p', { class: 'small' }, t('noRequests')),
    button(t(isText ? 'editText' : 'addRequest'), async () => {
      if (isText) return editItem(item);
      const text = await askText(t('addRequest'), t('request'), '', 2);
      if (text) update(() => { item.requests.push(newRequest(text, now())); stamp(item); }, { list: true });
    }, 'link', { icon: isText ? 'edit' : 'add', 'data-k': 'add-request' }),
  ];
}

/** Notes and closed requests in one line of time, newest first. */
function timeline(item) {
  const events = [
    ...item.notes.map((n) => ({ date: n.date, n })),
    ...item.requests.filter((r) => r.closed).map((r) => ({ date: localDate(new Date(r.closedAt)), r })),
  ].reverse().sort((a, b) => b.date.localeCompare(a.date));
  return [
    noteField(item, (text) => own('p', text, { class: 'note' })),
    events.length ? h('ul', { class: 'kept dated' }, events.map(({ date, n, r }) => h('li', {},
      h('p', { class: 'small' }, h('time', { datetime: date }, formatDate(toDate(date))), r && `, ${t(r.closed).toLowerCase()}`),
      own('p', (n ?? r).text, { class: 'request' }),
      r?.answerNote && own('p', r.answerNote, { class: 'remark' }),
      r ? answeredChange(item, r)
        : changeButton(n.text, `change-${n.id}`, [
          [t('edit'), async () => {
            const text = await askText(t('editNote'), t('note'), n.text, 3);
            if (text) update(() => { n.text = text; stamp(n, item); });
          }, 'edit'],
          [t('delete'), async () => {
            if (await confirmDelete(t('deleteNote'), n.text)) update(() => { item.notes = item.notes.filter((x) => x !== n); stamp(item); });
          }, 'delete', 'link danger-text'],
        ]))))
      : h('p', { class: 'small' }, t('nothingYet')),
  ];
}
/** What can still be done with a closed request. */
export const answeredChange = (item, r, ...others) => changeButton(r.text, `change-${r.id}`, [
  r.closed === 'answered' && [t(r.answerNote ? 'editHow' : 'addHow'), async () => {
    const text = await askText(t('how'), r.text, r.answerNote, 3);
    if (text) update(() => { r.answerNote = text; stamp(r, item); });
  }, r.answerNote ? 'edit' : 'add'],
  // The note on how it was answered is kept, in case it is closed again.
  [t('prayAgain'), () => update(() => {
    Object.assign(r, { closed: null, closedAt: null });
    stamp(r, item);
  }, { list: true }), 'undo'],
  ...others,
]);

/* ---------- the form ---------- */

/** Edit an item, or create one when `original` is null (`start` prefills it). Works on a copy until saved. */
export function editItem(original, start = {}, requestLines = '') {
  const s = store.state;
  const categories = sortedCategories(s);
  const draft = original ? structuredClone(original) : newItem({ categoryId: categories.find((c) => c.id === UNSORTED)?.id ?? null, ...start }, now());
  const extra = { category: '', lines: original ? openRequests(original).map((r) => r.text).join('\n') : requestLines };
  const siblings = () => itemsIn(s, original.categoryId).filter((i) => !i.archived);
  const snapshot = () => JSON.stringify([draft, extra]);
  const before = snapshot();
  const d = sheet(t(original ? 'edit' : 'addTitle'), {
    mayClose: async () => snapshot() === before || await ask(t('discardTitle'), '', [[t('discard'), true, 'danger']]) === true,
  });

  const draw = () => {
    const text = draft.type === 'text';
    const NEW = '+';
    const newCat = field(t('categoryName'), h('input', { type: 'text', value: extra.category, oninput: (e) => { extra.category = e.target.value; } }));
    newCat.hidden = draft.categoryId !== NEW;
    // A new person without a category goes to "Unsorted", which may not exist yet.
    const unsorted = !categories.some((c) => c.id === UNSORTED) && !original;
    d.body.replaceChildren(...[
      field(t('name'), h('input', { type: 'text', value: draft.name, oninput: (e) => { draft.name = e.target.value; } })),
      h('p', { class: 'error', role: 'alert' }),
      field(t('category'), h('select', {
        onchange: (e) => {
          draft.categoryId = e.target.value || null;
          newCat.hidden = draft.categoryId !== NEW;
          if (!newCat.hidden) newCat.querySelector('input').focus();
        },
      }, unsorted && h('option', { value: '', selected: draft.categoryId === null }, t('unsortedName')),
      categories.map((c) => h('option', { value: c.id, selected: c.id === draft.categoryId }, c.name)),
      h('option', { value: NEW, selected: draft.categoryId === NEW }, t('newCategory')))),
      newCat,
      choice('kind', t('kind'), [['person', t('kindPerson')], ['text', t('kindText')]], draft.type, (v) => {
        draft.type = v;
        draw();
      }),
      (!original || text) && field(t(text ? 'textLines' : 'requestsLines'),
        autosize(h('textarea', { rows: 3, value: extra.lines, oninput: (e) => { extra.lines = e.target.value; } }))),
      toggle(t('everyDay'), draft.daily, t('everyDayHelp'), (v) => { draft.daily = v; draw(); }, 'form-daily'),
      !draft.daily && toggle(t('moreOften'), draft.focus, t('moreOftenHelp'), (v) => { draft.focus = v; }, 'form-star'),
      toggle(t('alwaysLast'), draft.last, t('alwaysLastHelp'), (v) => { draft.last = v; }, 'form-last'),
      !text && (openRequests(draft).length > 3 || draft.pick) && field(t('perTime'), h('input', {
        type: 'number', min: 1, max: 99, inputmode: 'numeric', class: 'narrow', value: draft.pick ?? '', placeholder: t('all'),
        oninput: (e) => { draft.pick = cleanPick(e.target.value); },
      }), t('perTimeHelp')),
      original && h('fieldset', {}, h('legend', {}, t('place')), arrows(original.name, 'form', siblings().indexOf(original), siblings().length, (by) => {
        update(() => swapOrder(siblings(), original, by), { list: true });
        draw();
      })),
    ].filter(Boolean));
  };
  draw();

  const commit = () => {
    draft.name = draft.name.trim();
    const wanted = extra.category.trim();
    if (!draft.name || (draft.categoryId === '+' && !wanted)) {
      d.body.querySelector('.error').textContent = t('nameNeeded');
      d.body.querySelectorAll('input[type="text"]')[draft.name ? 1 : 0].focus();
      return;
    }
    d.close();
    update((state) => {
      const at = now();
      if (draft.categoryId === null) draft.categoryId = unsortedCategory(state, at, language()).id;
      if (draft.categoryId === '+') {
        let c = state.categories.find((x) => sameName(x.name, wanted));
        if (!c) state.categories.push((c = newCategory(wanted, nextOrder(state.categories), at)));
        draft.categoryId = c.id;
      }
      if (!original || draft.type === 'text') rewriteLines(draft, extra.lines, at);
      const item = findItem(state, draft.id);
      draft.order = item && item.categoryId === draft.categoryId ? item.order : nextOrder(itemsIn(state, draft.categoryId));
      stamp(draft);
      if (item) Object.assign(item, draft);
      else state.items.push(draft);
    }, { list: true });
    if (!original) added(findItem(s, draft.id));
  };
  d.foot.append(button(t('cancel'), d.tryClose, 'quiet'), button(t('save'), commit, 'primary'));
}

/** Replace the open lines, keeping the records of lines that did not change. */
export function rewriteLines(item, text, at) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const old = openRequests(item);
  item.requests = [
    ...lines.map((l) => {
      const same = old.findIndex((r) => r.text === l);
      return same < 0 ? newRequest(l, at) : old.splice(same, 1)[0];
    }),
    ...item.requests.filter((r) => r.closed),
  ];
}

/* ---------- adding someone ---------- */

export function quickAdd() {
  const s = store.state;
  const d = sheet(t('addTitle'), { small: true });
  let target = null;
  const name = h('input', { type: 'text', autocomplete: 'off', oninput: () => match() });
  const request = h('input', { type: 'text' });
  const error = h('p', { class: 'error', role: 'alert' });
  const matches = h('div', { class: 'matches', 'aria-live': 'polite' });
  const aim = (item) => {
    target = item;
    nameField.hidden = !!item;
    match();
    if (item) request.focus();
    else name.focus();
  };
  const match = () => {
    const q = name.value.trim().toLowerCase();
    const found = target || q.length < 2 ? [] : s.items.filter((i) => i.type === 'person' && i.name.toLowerCase().includes(q)).slice(0, 4);
    matches.replaceChildren(...(target
      ? [h('p', {}, t('addingTo', target)), button(t('someoneNew'), () => aim(null))]
      : found.length ? [h('p', { class: 'small' }, t('alreadyThere')), ...found.map((i) => button(t('addTo', i), () => aim(i), 'quiet'))] : []));
  };
  const save = () => {
    const text = request.value.trim();
    if (target ? !text : !name.value.trim()) {
      error.textContent = t(target ? 'requestNeeded' : 'nameNeeded');
      (target ? request : name).focus();
      return;
    }
    d.close();
    let item = target;
    update((state) => {
      const at = now();
      if (!item) {
        const c = unsortedCategory(state, at, language());
        item = newItem({ name: name.value.trim(), categoryId: c.id, order: nextOrder(itemsIn(state, c.id)) }, at);
        state.items.push(item);
      }
      if (text) item.requests.push(newRequest(text, at));
      item.next = tomorrow(at);
      item.archived = false;
      stamp(item);
    }, { list: true });
    added(item);
  };
  for (const input of [name, request]) input.addEventListener('keydown', (e) => e.key === 'Enter' && save());
  const nameField = field(t('name'), name);
  d.body.append(nameField, matches, field(t('requestOptional'), request), error,
    button(t('moreOptions'), () => {
      const typed = { name: name.value.trim(), next: tomorrow(now()) };
      d.close();
      if (target) editItem(target);
      else editItem(null, typed, request.value.trim());
    }));
  d.foot.append(button(t('cancel'), d.close, 'quiet'), button(t('add'), save, 'primary'));
  name.focus();
}

function added(item) {
  const d = sheet(item.name, { small: true });
  d.body.append(h('p', { role: 'status' }, t('comesTomorrow')), button(t('prayNow'), () => {
    d.close();
    pray(item);
  }));
  d.foot.append(button(t('done'), d.close, 'primary'));
}
