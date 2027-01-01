import {
  normalise, merge, backupIsOld, localDate, isUntouched, SCHEMA, allSteps, newItem, nextOrder, openRequests, translateBuiltIns,
  restoreDefaultSteps, BUILT_IN, FORGIVENESS,
} from './logic.js';
import { parseList, countParsed, addParsed, toText } from './text.js';
import { store, erase, keepData } from './store.js';
import { h, own, button, arrows, field, toggle, choice, autosize, sheet, menu, ask, confirmDelete, say, pickFile, saveFile } from './ui.js';
import { t, language, formatDate, browserLanguage } from './i18n.js';
import { update, now, go, goBack, releaseNotice } from './app.js';
import { swapOrder } from './people.js';
import { rewriteLines } from './person.js';

const set = (key, value) => {
  update((s) => Object.assign(s.settings, { [key]: value, updatedAt: now().toISOString() }), { list: key === 'perDay' });
  window.applyLook(store.state.settings);
};
const setLanguageTo = (lang) => {
  translateBuiltIns(store.state, lang);
  set('language', lang);
};

/* ---------- pieces other pages show ---------- */

export function settingsLink() {
  const old = backupIsOld(store.state, now());
  return button(t('settings'), () => go('settings'), old ? 'link has-dot' : 'link', { icon: 'settings', 'data-k': 'settings', 'aria-label': old ? t('settingsOld') : null });
}
/** Shown once, after the first import, until he saves a backup or says not now. */
export const backupPrompt = () => store.state.settings.askBackup && h('section', { class: 'notice' },
  h('h2', {}, t('askBackup')), h('p', {}, t('askBackupBody')),
  h('div', { class: 'actions' }, button(t('exportBackup'), backUp, 'quiet', { 'data-k': 'ask-backup' }),
    button(t('notNow'), () => set('askBackup', false), 'link')));

/* ---------- files ---------- */

async function backUp() {
  const at = now();
  const file = { app: 'daily-prayer', schema: SCHEMA, exportedAt: at.toISOString(), data: store.state };
  if (!await saveFile(`prayer-backup-${localDate(at)}.json`, 'application/json', JSON.stringify(file, null, 1))) return;
  update((s) => Object.assign(s.settings, { lastBackupAt: at.toISOString(), askBackup: false }));
  say(t('backupSaved'));
}

/** `first` runs once he has confirmed, before anything is replaced. */
export async function restore(first) {
  const text = await pickFile('.json,application/json');
  if (text === null) return;
  let incoming;
  try {
    const raw = JSON.parse(text);
    if (raw?.app !== 'daily-prayer') throw new Error('invalid');
    incoming = normalise({ ...raw.data, onboarded: true }, now(), language());
  } catch (e) {
    say(t(e.message === 'newer' ? 'newerBackup' : 'badBackup'));
    return;
  }
  const people = incoming.items.filter((i) => i.type !== 'opening');
  const empty = !store.state.onboarded || !store.state.items.some((i) => i.type !== 'opening');
  const summary = t('restoreSummary', { items: people.length, requests: people.reduce((n, i) => n + i.requests.length, 0) });
  const how = await ask(t('restoreTitle'), empty ? summary : `${summary} ${t('restoreHow')}`,
    empty ? [[t('restoreBackup'), 'replace']] : [[t('merge'), 'merge', 'quiet'], [t('replace'), 'replace', 'danger']]);
  if (!how) return;
  first?.();
  if (how === 'replace') store.state = incoming;
  else merge(store.state, incoming);
  window.applyLook(store.state.settings);
  update(null, { list: true });
  keepData();
  say(t('restored'));
}

const flagWords = (i) => [i.type === 'text' && t('flagText'), i.daily && t('flagDaily'), i.pick && t('flagPick', { n: i.pick }),
  i.focus && t('flagFocus'), i.last && t('flagLast')].filter(Boolean).join(', ');

function importPreview(d, text) {
  const s = store.state;
  const parsed = parseList(text, BUILT_IN[language()].general);
  const counts = countParsed(parsed);
  const mine = s.items.filter((i) => i.type !== 'opening');
  const known = new Set(mine.map((i) => i.name.toLowerCase()));
  const twice = parsed.categories.flatMap((c) => c.items).filter((i) => known.has(i.name.toLowerCase())).length;
  d.body.replaceChildren(...[
    h('p', { id: 'import-counts' }, t('importCounts', counts)),
    mine.length > 0 && h('p', {}, t('importAppend')),
    twice > 0 && h('p', {}, t('importDuplicates', { n: twice })),
    parsed.ignored.length > 0 && h('div', {}, h('p', {}, t('importIgnored', { n: parsed.ignored.length })),
      h('ul', { class: 'bullets' }, parsed.ignored.slice(0, 8).map((l) => own('li', l)))),
    ...parsed.categories.map((c) => h('details', { class: 'fold' },
      h('summary', {}, own('span', c.name), h('span', { class: 'small' }, String(c.items.length))),
      h('ul', { class: 'preview' }, c.items.map((i) => h('li', {}, own('strong', i.name), flagWords(i) && h('span', { class: 'small' }, ` (${flagWords(i)})`),
        i.requests.length > 0 && h('ul', { class: 'bullets' }, i.requests.map((r) => own('li', r)))))))),
  ].filter(Boolean));
  d.foot.replaceChildren(button(t('back'), () => importInput(d, text), 'quiet'),
    button(t('importConfirm', { n: counts.items }), () => {
      d.close();
      update((state) => {
        if (!mine.length && !state.settings.lastBackupAt) state.settings.askBackup = true;
        addParsed(state, parsed, now());
        state.onboarded = true;
      }, { list: true });
      keepData();
      go('today');
    }, 'primary'));
  d.body.scrollTop = 0;
}

function importInput(d, text = '') {
  const error = h('p', { class: 'error', role: 'alert' });
  const area = h('textarea', { rows: 8, class: 'mono', value: text, spellcheck: 'false', autocapitalize: 'off' });
  d.body.replaceChildren(
    h('p', {}, t('importHelp')),
    h('details', { class: 'fold' }, h('summary', {}, t('importFormat')), h('pre', {}, t('sampleFormat'))),
    button(t('chooseFile'), async () => {
      const content = await pickFile('.txt,.md,text/plain,text/markdown');
      if (content !== null) area.value = content;
    }, 'quiet'),
    field(t('listText'), area), error);
  d.foot.replaceChildren(button(t('cancel'), d.close, 'quiet'),
    button(t('preview'), () => {
      if (countParsed(parseList(area.value)).items) importPreview(d, area.value);
      else error.textContent = t('importNothing');
    }, 'primary'));
}
const openImport = () => importInput(sheet(t('importTitle')));

async function eraseAll() {
  if (!await ask(t('eraseTitle'), t('eraseBody'), [[t('eraseContinue'), true, 'danger']])) return;
  if (!await ask(t('erase2Title'), t('erase2Body'), [[t('eraseFinal'), true, 'danger']])) return;
  const message = t('erased');
  erase(browserLanguage());
  window.applyLook(store.state.settings);
  go('today');
  say(message);
}

/* ---------- first run ---------- */

export function welcomeView() {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  return h('section', { class: 'message' },
    h('h1', { tabindex: '-1' }, t('welcomeTitle')),
    h('p', {}, t('welcomeBody')), h('p', {}, t('welcomePrivate')),
    ios && !installed && h('p', { class: 'notice' }, t('welcomeIos')),
    h('div', { class: 'stack' },
      button(t('importList'), openImport, 'primary', { 'data-k': 'welcome-import' }),
      button(t('startEmpty'), () => {
        update((s) => { s.onboarded = true; });
        keepData();
        go('people');
      }, 'quiet'),
      button(t('restoreBackup'), () => restore(), 'quiet')),
    languagePicker());
}
const languagePicker = () => choice('language', t('language'), [['en', 'English', 'en'], ['nl', 'Nederlands', 'nl']], language(), setLanguageTo);

/* ---------- the opening ---------- */

function editStep(step) {
  const s = store.state;
  const draft = { name: step?.name ?? '', line: step?.line ?? '', own: step ? openRequests(step).map((r) => r.text).join('\n') : '' };
  const before = JSON.stringify(draft);
  const d = sheet(t(step ? 'editStep' : 'addStep'), {
    mayClose: async () => JSON.stringify(draft) === before || await ask(t('discardTitle'), '', [[t('discard'), true, 'danger']]) === true,
  });
  const error = h('p', { class: 'error', role: 'alert' });
  const bind = (key) => ({ value: draft[key], oninput: (e) => { draft[key] = e.target.value; } });
  d.body.append(
    field(t('stepTitle'), h('input', { type: 'text', ...bind('name') })), error,
    field(t('stepLine'), h('input', { type: 'text', ...bind('line') })),
    field(t('stepOwn'), autosize(h('textarea', { rows: 4, ...bind('own') })), t('stepOwnHelp')));
  d.foot.append(button(t('cancel'), d.tryClose, 'quiet'), button(t('save'), () => {
    if (!draft.name.trim()) {
      error.textContent = t('nameNeeded');
      return;
    }
    d.close();
    update(() => {
      const item = step ?? newItem({ type: 'opening', order: nextOrder(allSteps(s)) }, now());
      Object.assign(item, { name: draft.name.trim(), line: draft.line.trim(), updatedAt: now().toISOString() });
      rewriteLines(item, draft.own, now());
      if (!step) s.items.push(item);
    });
  }, 'primary'));
}

function openingSection(s) {
  const steps = allSteps(s);
  const shift = (step, by) => update(() => swapOrder(allSteps(s), step, by));
  return h('section', { id: 'opening' }, h('h2', {}, t('openingLabel')), h('p', { class: 'small' }, t('openingHelp')),
    h('ul', { class: 'kept' }, steps.map((step, n) => h('li', { class: 'with-arrows' }, h('div', {}, own('p', step.name, { class: 'request' }),
      step.archived ? h('p', { class: 'small' }, t('isOff')) : own('p', step.line, { class: 'small' }),
      button(t('change'), () => menu(step.name, [
        [t('editStep'), () => editStep(step), 'edit'],
        [t(step.archived ? 'switchOn' : 'switchOff'), () => update(() => Object.assign(step, { archived: !step.archived, updatedAt: now().toISOString() })), step.archived ? 'switchOn' : 'switchOff'],
        !BUILT_IN.en.steps[step.id] && [t('delete'), async () => {
          if (await confirmDelete(t('deleteStep', step))) update(() => { s.items = s.items.filter((i) => i !== step); });
        }, 'delete', 'link danger-text'],
      ]), 'link', { 'aria-label': t('changeWhat', { text: step.name }), 'data-k': `step-${step.id}` })),
      arrows(step.name, step.id, n, steps.length, (by) => shift(step, by))))),
    h('div', { class: 'actions' },
      button(t('addStep'), () => editStep(null), 'quiet', { icon: 'add', 'data-k': 'add-step' }),
      button(t('restoreDefaults'), async () => {
        if (await ask(t('restoreDefaults'), t('restoreDefaultsBody'), [[t('restore'), true]])) update(() => restoreDefaultSteps(s, now(), language()));
      }, 'link', { 'data-k': 'restore-steps' })));
}

/* ---------- the page ---------- */

export function settingsView() {
  const s = store.state;
  const { perDay, theme, textSize, button: main, showCount, lastBackupAt } = s.settings;
  const day = s.days[localDate(now())];
  const count = (by, label, k) => button(t(label), () => set('perDay', perDay + by), 'quiet', { disabled: perDay + by < 3 || perDay + by > 15, 'data-k': k });
  return [
    h('header', { class: 'page-head' }, button(t('back'), goBack, 'link', { icon: 'back', 'data-k': 'page-back' })),
    h('h1', { tabindex: '-1' }, t('settings')),
    releaseNotice(),
    h('section', {},
      languagePicker(),
      choice('theme', t('theme'), [['auto', t('themeAuto')], ['light', t('themeLight')], ['dark', t('themeDark')]], theme, (v) => set('theme', v)),
      choice('size', t('textSize'), [0, 1, 2, 3].map((n) => [n, t(`size${n}`)]), textSize, (v) => set('textSize', v))),
    h('section', {},
      h('div', { role: 'group', 'aria-labelledby': 'per-day' }, h('h2', { id: 'per-day' }, t('perDay')), h('p', { class: 'small' }, t('perDayHelp')),
        h('div', { class: 'stepper' }, count(-1, 'fewer', 'fewer'), h('output', { 'aria-live': 'polite' }, String(perDay)), count(1, 'moreCards', 'more-cards'))),
      day && !isUntouched(day) && h('p', { class: 'small' }, t('fromTomorrow')),
      choice('button', t('button'), [['amen', t('buttonAmen')], ['prayed', t('buttonPrayed')], ['next', t('buttonNext')]], main, (v) => set('button', v)),
      toggle(t('showCount'), showCount, t('showCountHelp'), (v) => set('showCount', v), 'show-count')),
    openingSection(s),
    h('section', {}, h('h2', {}, t('backup')), h('p', {}, t(backupIsOld(s, now()) ? 'backupOld' : 'backupHelp')),
      lastBackupAt && h('p', { class: 'small' }, t('lastBackup', { date: formatDate(new Date(lastBackupAt)) })),
      h('div', { class: 'actions' }, button(t('exportBackup'), backUp, 'quiet', { 'data-k': 'export' }),
        button(t('restoreBackup'), () => restore(), 'quiet', { 'data-k': 'restore' }))),
    h('section', {}, h('h2', {}, t('asText')), h('p', { class: 'small' }, t('exportTextHelp')),
      h('div', { class: 'actions' }, button(t('importText'), openImport, 'quiet', { 'data-k': 'import-text' }),
        button(t('exportText'), () => saveFile(`prayer-list-${localDate(now())}.txt`, 'text/plain', toText(s)), 'quiet', { 'data-k': 'export-text' }))),
    h('section', {}, button(t('erase'), eraseAll, 'link danger-text', { 'data-k': 'erase' })),
  ];
}
