// Small DOM helpers. Text is always set as text nodes, never as HTML.
import { t, langOf } from './i18n.js';
import { drafts } from './store.js';

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value' || k === 'checked' || k === 'selected') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat(Infinity).filter((c) => c != null && c !== false));
  return el;
}
/** An element holding something he wrote, with its language where we can tell. */
export const own = (tag, text, props = {}) => h(tag, { lang: langOf(text), ...props }, text);

const PATHS = {
  today: 'M12 6.5C10 5 7 4.5 3.5 4.5v13c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-13c-3.5 0-6.5.5-8.5 2ZM12 6.5v13',
  people: 'M6 3.5h12.5v17H6a1.5 1.5 0 0 1 0-3h12.5M6 3.5A1.5 1.5 0 0 0 4.5 5v14M9 8h6M9 11.5h6',
  journal: 'M6 3.5h8.5L19 8v12.5H6ZM14.5 3.5V8H19M9 12h7M9 16h7',
  star: 'M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8Z',
  down: 'M6 9l6 6 6-6',
  // Beside a word. A full arrow moves something, a chevron goes back or on, a plus always adds.
  moveUp: 'M12 19.5V5M6 11l6-6 6 6',
  moveDown: 'M12 4.5V19M6 13l6 6 6-6',
  back: 'M14.5 5.5 8 12l6.5 6.5',
  forward: 'M9.5 5.5 16 12l-6.5 6.5',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  add: 'M12 5v14M5 12h14',
  search: 'M10.5 4.5a6 6 0 1 1 0 12 6 6 0 0 1 0-12M15 15l5 5',
  settings: 'M4 8h8M17 8h3M4 16h3M12 16h8M14.5 5.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5M9.5 13.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5',
  edit: 'M4.5 19.5l1-4L16 5a2.1 2.1 0 0 1 3 3L8.5 18.5zM14 7l3 3',
  answered: 'M5 12.5l4.5 4.5L19 7.5',
  dropped: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16M8.5 12h7',
  unstar: 'M8.7 9.3l-4.5.6 3.9 3.8-.9 5.4 4.8-2.6 4.8 2.6-.4-2.5M11 6.2l1-2 2.4 4.9 5.4.8-3.3 3.2M4 4l16 16',
  pin: 'M9 4.5h6M10 4.5v5.5L7 13.5v1h10v-1L14 10V4.5M12 14.5v5',
  unpin: 'M9 4.5h6M10 6v4L7 13.5v1h7.5M14 4.5V10l2 2.3M12 14.5v5M4 4l16 16',
  undo: 'M8.5 5 4.5 9l4 4M5 9h9a5 5 0 0 1 0 10H9.5',
  delete: 'M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7M10.5 11v5M13.5 11v5',
  archive: 'M4 5h16v4H4zM5.5 9v10.5h13V9M10 13h4',
  person: 'M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8M4.5 20c.6-3.4 3.5-5 7.5-5s6.9 1.6 7.5 5',
  enough: 'M19.5 14A8 8 0 1 1 10 4.5 6.5 6.5 0 0 0 19.5 14Z',
  leave: 'M10 4.5H5v15h5M10 12h10M16 8l4 4-4 4',
  switchOn: 'M8 7h8a5 5 0 0 1 0 10H8A5 5 0 0 1 8 7M16 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4',
  switchOff: 'M8 7h8a5 5 0 0 1 0 10H8A5 5 0 0 1 8 7M8 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4',
};
export function icon(name, filled = false) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', filled ? `icon ${name} filled` : `icon ${name}`);
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', PATHS[name]);
  svg.append(p);
  return svg;
}

/** kind: primary (one per screen), quiet (outlined), link, danger. `icon` puts one before the word, `iconAfter` after it. */
export const button = (label, onclick, kind = 'link', { icon: before, iconAfter: after, ...props } = {}) =>
  h('button', { type: 'button', class: `btn ${kind}${before || after ? ' with-icon' : ''}`, onclick, ...props },
    before && icon(before), before || after ? h('span', {}, label) : label, after && icon(after));

/** Move up and down: the only buttons without a visible word. `move` gets -1 or 1 and redraws. */
export function arrows(name, k, at, count, move) {
  const arrow = (kind, by, disabled) => h('button', {
    type: 'button', class: 'btn arrow', disabled, 'aria-label': `${t(kind)}: ${name}`, 'data-k': `${kind}-${k}`,
    onclick: () => {
      move(by);
      // The row was drawn again; stay on the same arrow, or on the other one at the end of the list.
      const [same, other] = [kind, kind === 'moveUp' ? 'moveDown' : 'moveUp'].map((x) => document.querySelector(`[data-k="${CSS.escape(`${x}-${k}`)}"]`));
      (same?.disabled ? other : same)?.focus();
    },
  }, icon(kind));
  return h('div', { class: 'arrows' }, arrow('moveUp', -1, at === 0), arrow('moveDown', 1, at === count - 1));
}

let ids = 0;
/** Label + control, optionally with help text. */
export function field(label, control, help) {
  const id = `f${++ids}`;
  control.id = id;
  if (help) control.setAttribute('aria-describedby', `${id}h`);
  return h('div', { class: 'field' }, h('label', { for: id }, label), control, help && h('p', { class: 'help', id: `${id}h` }, help));
}
export function toggle(label, checked, help, onchange, k) {
  return h('label', { class: 'toggle' }, h('span', {}, label, help && h('small', {}, help)),
    h('input', { type: 'checkbox', role: 'switch', checked, 'data-k': k, onchange: (e) => onchange(e.target.checked) }));
}
export function choice(name, label, options, value, onchange) {
  return h('fieldset', { class: 'choice' }, h('legend', {}, label), h('div', { class: 'options' }, options.map(([v, text, lang]) =>
    h('label', { lang }, h('input', { type: 'radio', name, value: v, checked: v === value, 'data-k': `${name}-${v}`, onchange: () => onchange(v) }), h('span', {}, text)))));
}
export function autosize(textarea) {
  const fit = () => {
    textarea.style.height = 'auto';
    textarea.style.height = `${textarea.scrollHeight + 2}px`;
  };
  textarea.addEventListener('input', fit);
  requestAnimationFrame(fit);
  return textarea;
}

/**
 * A worded link that opens a field in place. Every keystroke is kept as a
 * draft; leaving the field commits it. The rest of the page is not redrawn, so
 * the tap that left the field still lands on its button.
 */
export function inlineField({ key, link, icon: linkIcon = 'add', label, value = '', lines = 1, commit, render }) {
  const box = h('div', { class: 'inline-field' });
  const open = (text, focus) => {
    const input = lines > 1
      ? autosize(h('textarea', { rows: lines, value: text }))
      : h('input', { type: 'text', value: text, enterkeyhint: 'done' });
    input.dataset.draft = key;
    input.addEventListener('input', () => drafts.set(key, input.value, new Date().toISOString()));
    if (lines === 1) input.addEventListener('keydown', (e) => e.key === 'Enter' && input.blur());
    let left = false;
    input.leave = () => {
      if (left) return;
      left = true;
      const typed = input.value.trim();
      drafts.remove(key);
      const changed = typed !== value.trim() && (typed || value);
      if (changed) commit(typed);
      if (!box.isConnected) return;
      if (changed && render) {
        box.before(render(typed));
        shut(true);
      } else {
        value = typed;
        shut(changed);
      }
    };
    // Switching apps also blurs; then the draft is kept and the field stays open.
    input.addEventListener('blur', () => !document.hidden && input.leave());
    box.replaceChildren(field(label, input));
    if (!focus) return;
    input.focus();
    input.scrollIntoView({ block: 'center' });
  };
  const shut = (saved) => box.replaceChildren(...[
    saved && h('span', { class: 'saved', role: 'status' }, t('saved')),
    button(link, () => open(value, true), 'link', { icon: linkIcon, 'data-open': key }),
  ].filter(Boolean));
  const draft = drafts.get(key);
  if (draft?.text) open(draft.text, false);
  else shut(false);
  return box;
}
/** Commit whatever is being typed, before the page is redrawn. */
export const leaveFields = () => document.querySelectorAll('[data-draft]').forEach((input) => input.leave());
export const fieldIsOpen = () => !!document.querySelector('[data-draft]');

/** A modal sheet. `mayClose` may resolve to false to refuse Escape and the backdrop. */
export function sheet(title, { mayClose = () => true, small = false } = {}) {
  const body = h('div', { class: 'sheet-body' });
  const foot = h('div', { class: 'sheet-foot' });
  const opener = document.activeElement?.dataset?.k;
  const el = h('dialog', { class: small ? 'small' : null, 'aria-label': title },
    h('div', { class: 'sheet-head' }, h('h2', { tabindex: '-1' }, title)), body, foot);
  const close = () => el.close();
  const tryClose = async () => (await mayClose()) && close();
  el.addEventListener('cancel', (e) => {
    if (e.target !== el) return;
    e.preventDefault();
    tryClose();
  });
  el.addEventListener('mousedown', (e) => e.target === el && tryClose());
  el.addEventListener('close', (e) => {
    if (e.target !== el) return;
    el.remove();
    // Only when the redraw left focus nowhere: a new card or page has already taken it.
    if (opener && document.activeElement === document.body) document.querySelector(`[data-k="${CSS.escape(opener)}"]`)?.focus();
  });
  document.body.append(el);
  el.showModal();
  el.querySelector('h2').focus();
  return { el, body, foot, close, tryClose };
}

/** A sheet with nothing but actions: [label, run, icon?, kind?]. Give every row an icon, or none. */
export function menu(title, actions) {
  const d = sheet(title, { small: true });
  d.body.append(h('div', { class: 'menu' }, actions.filter(Boolean).map(([label, run, rowIcon, kind = 'link']) => button(label, () => {
    d.close();
    run();
  }, kind, { icon: rowIcon }))));
  d.foot.append(button(t('close'), d.close, 'quiet'));
}

/** Resolves to the chosen action's value, or null when dismissed. */
export function ask(title, text, actions) {
  return new Promise((resolve) => {
    const d = sheet(title, { small: true });
    let answer = null;
    d.el.addEventListener('close', (e) => e.target === d.el && resolve(answer));
    if (text) d.body.append(h('p', {}, text));
    d.foot.append(button(t('cancel'), d.close, 'quiet'), ...actions.map(([label, value, kind = 'primary']) => button(label, () => {
      answer = value;
      d.close();
    }, kind)));
  });
}
export const confirmDelete = (title, text) => ask(title, text, [[t('delete'), true, 'danger']]);

/** Ask for one piece of text. Resolves to null when cancelled or empty. */
export function askText(title, label, value = '', lines = 2) {
  return new Promise((resolve) => {
    const d = sheet(title, { small: true });
    let answer = null;
    const input = lines > 1 ? autosize(h('textarea', { rows: lines, value })) : h('input', { type: 'text', value });
    const done = () => {
      answer = input.value.trim() || null;
      d.close();
    };
    if (lines === 1) input.addEventListener('keydown', (e) => e.key === 'Enter' && done());
    d.el.addEventListener('close', (e) => e.target === d.el && resolve(answer));
    d.body.append(field(label, input));
    d.foot.append(button(t('cancel'), d.close, 'quiet'), button(t('save'), done, 'primary'));
    input.focus();
  });
}

/** A short status line. Never used during a session. */
export function say(text) {
  const el = h('p', { class: 'status-line' }, text);
  document.getElementById('status').replaceChildren(el);
  setTimeout(() => el.remove(), 4000);
}

export function pickFile(accept) {
  return new Promise((resolve) => {
    const input = h('input', { type: 'file', accept, hidden: true });
    input.addEventListener('change', async () => {
      resolve(input.files[0] ? await input.files[0].text() : null);
      input.remove();
    });
    input.addEventListener('cancel', () => input.remove());
    document.body.append(input);
    input.click();
  });
}

/** Save a file. iOS home-screen apps have no downloads, so those get the share sheet. */
export async function saveFile(name, type, text) {
  const file = new File([text], name, { type });
  if (navigator.standalone && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if (e.name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(file);
  const a = h('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return true;
}
