import {
  normalise, merge, daysSinceBackup, localDate, findItem, isResolved, SCHEMA,
} from './logic.js';
import { parseList, countParsed, addParsed, toText } from './text.js';
import { store, erase } from './store.js';
import { h, button, iconButton, field, sheet, ask, toast, pickFile, saveFile } from './ui.js';
import { t, language, formatDate } from './i18n.js';
import { update, now, go } from './app.js';

const LONG = { day: 'numeric', month: 'long', year: 'numeric' };

/* ---------- files ---------- */

export async function backUp() {
  const at = now();
  const file = { app: 'daily-prayer', schema: SCHEMA, exportedAt: at.toISOString(), data: store.state };
  if (!await saveFile(`prayer-backup-${localDate(at)}.json`, 'application/json', JSON.stringify(file, null, 1))) return;
  update((s) => { s.settings.lastBackupAt = at.toISOString(); });
  toast(t('backupSaved'));
}

async function restore() {
  const text = await pickFile('.json,application/json');
  if (text === null) return;
  let incoming;
  try {
    const raw = JSON.parse(text);
    if (raw?.app !== 'daily-prayer') throw new Error('invalid');
    incoming = normalise(raw.data, now());
  } catch (e) {
    toast(t(e.message === 'newer' ? 'newerBackup' : 'badBackup'));
    return;
  }
  const empty = store.state.items.length === 0;
  const summary = t('restoreSummary', { items: incoming.items.length, requests: incoming.items.reduce((n, i) => n + i.requests.length, 0) });
  const how = await ask(t('restoreTitle'), empty ? summary : `${summary} ${t('restoreHow')}`,
    empty ? [[t('restoreBackup'), 'replace']] : [[t('merge'), 'merge', 'soft'], [t('replace'), 'replace', 'danger']]);
  if (!how) return;
  if (how === 'replace') store.state = incoming;
  else merge(store.state, incoming);
  window.applyTheme(store.state.settings.theme);
  update(null, { list: true });
  toast(t('restored'));
}

function importPreview(d, text) {
  const s = store.state;
  const parsed = parseList(text);
  const counts = countParsed(parsed);
  const known = new Set(s.items.map((i) => i.name.toLowerCase()));
  const twice = parsed.categories.flatMap((c) => c.items).filter((i) => known.has(i.name.toLowerCase())).length;
  const flags = (i) => [i.daily && t('daily'), i.pick && t('pickBadge', { n: i.pick }), i.focus && t('starred')].filter(Boolean);
  d.body.replaceChildren(...[
    h('p', { class: 'lead', id: 'import-counts' }, t('importCounts', counts)),
    s.items.length > 0 && h('p', { class: 'help' }, t('importAppend')),
    twice > 0 && h('p', { class: 'nudge' }, t('importDuplicates', { n: twice })),
    parsed.ignored.length > 0 && h('div', { class: 'nudge' }, h('p', {}, t('importIgnored', { n: parsed.ignored.length })),
      h('ul', {}, parsed.ignored.slice(0, 8).map((l) => h('li', {}, l)))),
    h('div', { class: 'tree' }, parsed.categories.map((c) => h('details', { open: parsed.categories.length < 4 },
      h('summary', {}, `${c.name} (${c.items.length})`),
      h('ul', {}, c.items.map((i) => h('li', {}, h('strong', {}, i.name), flags(i).map((f) => h('span', { class: 'tag' }, f)),
        i.requests.length > 0 && h('ul', {}, i.requests.map((r) => h('li', {}, r))))))))),
  ].filter(Boolean));
  d.foot.replaceChildren(button(t('back'), () => importInput(d, text), { kind: 'quiet' }),
    button(t('importConfirm', { n: counts.items }), () => {
      d.close();
      update((state) => {
        addParsed(state, parsed, now());
        state.onboarded = true;
      }, { list: true });
      navigator.storage?.persist?.();
      toast(t('imported'));
      go('today');
    }, { kind: 'primary' }));
  d.body.scrollTop = 0;
}

function importInput(d, text = '') {
  const error = h('p', { class: 'error', role: 'alert' });
  const area = h('textarea', { rows: 9, class: 'mono', value: text, spellcheck: 'false', autocapitalize: 'off' });
  d.body.replaceChildren(
    h('p', {}, t('importHelp')),
    h('details', {}, h('summary', {}, t('importFormat')), h('pre', {}, t('sampleFormat'))),
    button(t('chooseFile'), async () => {
      const content = await pickFile('.txt,.md,text/plain,text/markdown');
      if (content !== null) area.value = content;
    }, { kind: 'soft' }),
    field(t('listText'), area), error);
  d.foot.replaceChildren(button(t('cancel'), d.close, { kind: 'quiet' }),
    button(t('preview'), () => {
      if (countParsed(parseList(area.value)).items) importPreview(d, area.value);
      else error.textContent = t('importNothing');
    }, { kind: 'primary' }));
}

export const openImport = () => importInput(sheet(t('importTitle')));

async function eraseAll() {
  if (!await ask(t('eraseTitle'), t('eraseBody'), [[t('eraseContinue'), true, 'danger']])) return;
  if (!await ask(t('erase2Title'), t('erase2Body'), [[t('eraseFinal'), true, 'danger']])) return;
  const message = t('erased');
  erase();
  window.applyTheme('auto');
  history.replaceState(null, '', '#today');
  update();
  toast(message);
}

/* ---------- screens ---------- */

export function welcomeView() {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  return h('section', { class: 'message welcome' },
    h('h1', {}, t('welcomeTitle')),
    h('p', {}, t('welcomeBody')),
    h('p', {}, t('welcomePrivate')),
    ios && !installed && h('p', { class: 'nudge' }, t('welcomeIos')),
    h('div', { class: 'stack' },
      button(t('importList'), openImport, { kind: 'primary', 'data-k': 'welcome-import' }),
      button(t('startEmpty'), () => {
        navigator.storage?.persist?.();
        update((s) => { s.onboarded = true; });
        go('list');
      }, { kind: 'soft' }),
      button(t('restoreBackup'), restore, { kind: 'quiet' })),
    languagePicker());
}

function choice(name, label, options, value, onchange) {
  return h('fieldset', { class: 'choice' }, h('legend', {}, label), h('div', { class: 'segments' }, options.map(([v, text, lang]) =>
    h('label', { lang }, h('input', { type: 'radio', name, value: v, checked: v === value, 'data-k': `${name}-${v}`, onchange: () => onchange(v) }), h('span', {}, text)))));
}
const set = (key, value) => update((s) => Object.assign(s.settings, { [key]: value, updatedAt: now().toISOString() }), { list: key === 'perDay' });
const languagePicker = () =>
  choice('language', t('language'), [['en', 'English', 'en'], ['nl', 'Nederlands', 'nl']], language(), (v) => set('language', v));

export function settingsView() {
  const s = store.state;
  const { perDay, theme, lastBackupAt } = s.settings;
  const started = s.days[localDate(now())]?.entries.some((e) => isResolved(e) && findItem(s, e.itemId));
  const since = daysSinceBackup(s, now());
  const step = (by) => set('perDay', perDay + by);
  return [
    h('h1', {}, t('settings')),
    h('section', { class: 'settings-group' },
      languagePicker(),
      choice('theme', t('theme'), [['auto', t('themeAuto')], ['light', t('themeLight')], ['dark', t('themeDark')]], theme, (v) => {
        window.applyTheme(v);
        set('theme', v);
      }),
      h('div', { class: 'stepper-row' },
        h('div', {}, h('h2', { id: 'per-day' }, t('perDay')), h('p', { class: 'help' }, t('perDayHelp'))),
        h('div', { class: 'stepper', role: 'group', 'aria-labelledby': 'per-day' },
          iconButton('minus', t('fewer'), () => step(-1), { disabled: perDay <= 3, 'data-k': 'fewer' }),
          h('output', { 'aria-live': 'polite' }, String(perDay)),
          iconButton('plus', t('moreOnes'), () => step(1), { disabled: perDay >= 15, 'data-k': 'more-items' }))),
      started && h('p', { class: 'help' }, t('perDayTomorrow'))),
    h('section', { class: 'settings-group' },
      h('h2', {}, t('backup')),
      s.items.length > 0 && since > 30
        ? h('p', { class: 'nudge', id: 'backup-nudge' }, t(lastBackupAt ? 'nudgeOld' : 'nudgeNever'))
        : h('p', { class: 'help' }, t('backupHelp')),
      lastBackupAt && h('p', { class: 'help' }, t('lastBackup', { date: formatDate(new Date(lastBackupAt), LONG) })),
      h('div', { class: 'stack' },
        button(t('exportBackup'), backUp, { kind: 'soft', 'data-k': 'export' }),
        button(t('importBackup'), restore, { kind: 'quiet', 'data-k': 'restore' }))),
    h('section', { class: 'settings-group' },
      h('h2', {}, t('asText')), h('p', { class: 'help' }, t('exportTextHelp')),
      h('div', { class: 'stack' },
        button(t('importText'), openImport, { kind: 'soft', 'data-k': 'import-text' }),
        button(t('exportText'), () => saveFile(`prayer-list-${localDate(now())}.txt`, 'text/plain', toText(store.state)), { kind: 'quiet', 'data-k': 'export-text' }))),
    h('section', { class: 'settings-group' }, button(t('erase'), eraseAll, { kind: 'danger-quiet', 'data-k': 'erase' })),
  ];
}
