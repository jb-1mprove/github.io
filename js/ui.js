// Small DOM helpers. Text is always set as text nodes, never as HTML.
import { t } from './i18n.js';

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

const PATHS = {
  today: 'M12 4v3M5.2 7.2l2 2M18.8 7.2l-2 2M3 17h18M6.5 17a5.5 5.5 0 0 1 11 0M8 21h8',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  answered: 'M20 6 9.5 17 4 11.5',
  history: 'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM4 10h16M8 3v4M16 3v4',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4ZM9 14.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4Z',
  back: 'M15 5l-7 7 7 7', forward: 'M9 5l7 7-7 7', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6',
  star: 'M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8Z',
  note: 'M5 4h14v11l-5 5H5ZM14 20v-5h5M8.5 8.5h7M8.5 12h4',
  edit: 'M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19ZM13.5 7l3.5 3.5',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', close: 'M6 6l12 12M18 6L6 18',
  trash: 'M5 7h14M10 4h4M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5',
};
export function icon(name, filled = false) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', filled ? 'icon filled' : 'icon');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', PATHS[name]);
  svg.append(p);
  return svg;
}

export const button = (label, onclick, { kind = 'plain', iconName, ...props } = {}) =>
  h('button', { type: 'button', class: `btn ${kind}`, onclick, ...props }, iconName && icon(iconName), h('span', {}, label));
export const iconButton = (name, label, onclick, props = {}) =>
  h('button', { type: 'button', class: 'icon-btn', 'aria-label': label, title: label, onclick, ...props }, icon(name, props['aria-pressed'] === 'true'));

let ids = 0;
/** Label + control, optionally with help text. */
export function field(label, control, help) {
  const id = `f${++ids}`;
  control.id = id;
  if (help) control.setAttribute('aria-describedby', `${id}h`);
  return h('div', { class: 'field' }, h('label', { for: id }, label), control, help && h('p', { class: 'help', id: `${id}h` }, help));
}
export function toggle(label, checked, help, onchange) {
  const input = h('input', { type: 'checkbox', role: 'switch', checked, onchange: (e) => onchange(e.target.checked) });
  return h('label', { class: 'toggle' }, h('span', {}, label, help && h('small', {}, help)), input);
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
 * A modal sheet. `mayClose` may return false (or a promise of it) to refuse
 * Escape, the backdrop and the close button.
 */
export function sheet(title, { mayClose = () => true, small = false } = {}) {
  const body = h('div', { class: 'sheet-body' });
  const foot = h('div', { class: 'sheet-foot' });
  const opener = document.activeElement?.dataset?.k;
  const el = h('dialog', { class: small ? 'small' : '', 'aria-label': title },
    h('div', { class: 'sheet-head' }, h('h2', { tabindex: '-1', autofocus: true }, title),
      !small && iconButton('close', t('close'), () => tryClose())),
    body, foot);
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
    if (opener) document.querySelector(`[data-k="${CSS.escape(opener)}"]`)?.focus();
  });
  document.body.append(el);
  el.showModal();
  return { el, body, foot, close, tryClose };
}

/** Resolves to the chosen action's value, or null when dismissed. */
export function ask(title, text, actions, extra) {
  return new Promise((resolve) => {
    const s = sheet(title, { small: true });
    let answer = null;
    s.el.addEventListener('close', (e) => e.target === s.el && resolve(answer));
    if (text) s.body.append(h('p', {}, text));
    if (extra) s.body.append(extra);
    s.foot.append(button(t('cancel'), s.close, { kind: 'quiet' }),
      ...actions.map(([label, value, kind = 'primary']) => button(label, () => {
        answer = value;
        s.close();
      }, { kind })));
  });
}
export const confirmDelete = (title, text) => ask(title, text, [[t('delete'), true, 'danger']]);

export function toast(text, action) {
  const el = h('div', { class: 'toast' }, h('span', {}, text),
    action && h('button', { type: 'button', onclick: () => { el.remove(); action.run(); } }, action.label));
  const box = document.getElementById('toasts');
  if (!action?.sticky) {
    box.replaceChildren(el);
    setTimeout(() => el.remove(), action ? 7000 : 3000);
  } else box.append(el);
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
