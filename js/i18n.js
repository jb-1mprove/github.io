// All interface text. Values are strings or functions of their parameters.
const en = {
  appName: 'Daily Prayer',
  today: 'Today', list: 'List', answered: 'Answered', history: 'History', settings: 'Settings',
  cancel: 'Cancel', save: 'Save', close: 'Close', delete: 'Delete',

  welcomeTitle: 'A few names each morning',
  welcomeBody: 'Keep your whole prayer list here. Each day you get a small part of it, and everyone gets a turn. Miss a day and nothing piles up.',
  welcomePrivate: 'Your list stays on this device. Nobody else can see it.',
  welcomeIos: 'On iPhone or iPad: first add this page to your Home Screen (Share, then Add to Home Screen) and open it there. The installed app keeps its own separate list.',
  importList: 'Import a list', startEmpty: 'Start empty', restoreBackup: 'Restore a backup',

  position: (p) => `${p.n} / ${p.total}`,
  positionLabel: (p) => `Card ${p.n} of ${p.total}`,
  previous: 'Previous card', next: 'Next',
  prayed: 'Prayed', skip: 'Skip today', undoPrayed: 'Undo prayed', undoSkip: 'Undo skip',
  note: 'Note', star: 'Star', starred: 'Starred', edit: 'Edit',
  starName: (p) => `Star ${p.name}`, unstarName: (p) => `Remove star from ${p.name}`,
  notePlaceholder: 'Something to remember', addNote: 'Add note', saveNote: 'Save note',
  tapAnswered: 'Tap a request when it has been answered.',
  answeredMark: 'Answered',
  emptyTitle: 'Your list is empty', emptyBody: 'Add a few names, or import a list you already have.',
  addFirst: 'Add a name',

  doneTitle: 'Done for today',
  doneCount: (p) => (p.n === 1 ? 'You prayed for one name on your list.' : `You prayed for ${p.n} names on your list.`),
  doneNone: 'Everything was skipped today. It will come round again.',
  streak: (p) => (p.n === 1 ? '1 day in a row' : `${p.n} days in a row`),
  round: (p) => `${p.done} of ${p.total} prayed for in this round of the list`,
  roundDone: (p) => `You have been through the whole list (${p.total}). A new round starts next time.`,
  more: 'Pray for a few more', lookBack: 'Look back at today’s cards',
  backupOld: 'It has been a while since your last backup.', backupNow: 'Make a backup',

  search: 'Search names and requests', noResults: 'Nothing found.',
  addItem: 'Add name', addCategory: 'Add category', editCategory: 'Edit category', newCategory: 'New category',
  categoryName: 'Category name', moveUp: 'Move up', moveDown: 'Move down',
  editCategoryName: (p) => `Edit category ${p.name}`, addTo: (p) => `Add a name to ${p.name}`,
  noItems: 'No names here yet.', archivedGroup: (p) => `Archived (${p.n})`,
  never: 'Not yet prayed for', prayedToday: 'Prayed for today', prayedYesterday: 'Prayed for yesterday',
  prayedOn: (p) => `Last prayed for ${p.date}`,
  daily: 'Daily', pickBadge: (p) => `${p.n} a day`,

  newItem: 'New name', editItem: 'Edit', name: 'Name', namePlaceholder: 'Person, couple, group or reading',
  category: 'Category', requests: 'Requests', request: 'Request', addRequest: 'Add request',
  dailyToggle: 'Every day', dailyHelp: 'Always part of the day, outside the rotation.',
  focusToggle: 'Star', focusHelp: 'Comes up again after about three days.',
  pickLabel: 'Requests shown per day', pickHelp: 'Leave empty to show all. Otherwise they take turns.', pickAll: 'All',
  notes: 'Notes', prayNow: 'Pray for this now', archive: 'Archive', unarchive: 'Bring back from archive',
  archivedToast: 'Archived', markAnswered: 'Mark as answered', deleteRequest: 'Delete request', deleteNote: 'Delete note',
  nameNeeded: 'Enter a name.', reorder: 'Place in the category',
  confirmDeleteItem: (p) => `Delete ${p.name}?`, confirmDeleteItemBody: 'Its requests, notes and answers are deleted too. Archive it instead if you may want it back.',
  confirmDeleteCategory: (p) => `Delete ${p.name}?`,
  confirmDeleteCategoryBody: (p) => (p.n === 0 ? 'The category is empty.' : p.n === 1 ? 'The name in it is deleted too, with its requests and notes.' : `The ${p.n} names in it are deleted too, with their requests and notes.`),
  confirmDeleteRequest: 'Delete this request?', confirmDeleteNote: 'Delete this note?',
  discardTitle: 'Discard your changes?', discard: 'Discard',

  answerTitle: 'Has this been answered?', answerNote: 'How was it answered? (optional)',
  answeredEmpty: 'Answered requests will be kept here, with the date and your note.',
  unanswer: 'Not answered yet', unanswerToast: 'Back on the list',
  unanswerName: (p) => `Not answered yet: ${p.text}`,

  currentStreak: 'Current streak', longestStreak: 'Longest streak', days: (p) => (p.n === 1 ? '1 day' : `${p.n} days`),
  previousMonth: 'Previous month', nextMonth: 'Next month', dayPrayed: 'prayed', lastPrayed: 'Last prayed for',
  pickDay: 'Tap a marked day to see who you prayed for.', removedItem: 'Removed from the list',

  language: 'Language', perDay: 'Names per day', perDayHelp: 'On top of the ones you pray for every day.',
  fewer: 'Fewer', moreOnes: 'More', perDayTomorrow: 'You have already started today, so this applies from tomorrow.',
  theme: 'Theme', themeAuto: 'Automatic', themeLight: 'Light', themeDark: 'Dark',
  backup: 'Backup', backupHelp: 'Your list exists only on this device. A backup file holds everything, including notes and history.',
  lastBackup: (p) => `Last backup: ${p.date}`,
  nudgeNever: 'You have no backup yet. If this device is lost, your list is too.',
  nudgeOld: 'Your last backup is more than 30 days old.',
  exportBackup: 'Save a backup', importBackup: 'Restore a backup', backupSaved: 'Backup saved',
  asText: 'List as text', importText: 'Import list from text', exportText: 'Export list as text',
  exportTextHelp: 'The text has names and open requests only. Notes, answers and history are in the backup.',
  erase: 'Erase all data', eraseTitle: 'Erase all data?', eraseBody: 'This deletes your list, notes, answers and history from this device.',
  erase2Title: 'Are you sure?', erase2Body: 'There is no way to get it back without a backup file.', eraseContinue: 'Continue', eraseFinal: 'Erase everything',
  erased: 'All data erased',

  restoreTitle: 'Restore this backup?', restoreSummary: (p) => `It holds ${p.items} names and ${p.requests} requests.`,
  restoreHow: 'Replace swaps everything on this device for the backup. Merge adds the backup to what you have; where both have the same record, the newest is kept.',
  replace: 'Replace', merge: 'Merge', restored: 'Backup restored',
  badBackup: 'This file is not a backup from this app.', newerBackup: 'This backup comes from a newer version of the app. Refresh the app first.',

  importTitle: 'Import a list', importHelp: 'Paste your list, or choose a text file. Use # for a category, ## for a name and - for a request.',
  importFormat: 'See the format', chooseFile: 'Choose a file', listText: 'List', preview: 'Preview',
  importNothing: 'No names found. Start each name on its own line with ##.',
  importCounts: (p) => `${p.categories} ${p.categories === 1 ? 'category' : 'categories'}, ${p.items} ${p.items === 1 ? 'name' : 'names'}, ${p.requests} ${p.requests === 1 ? 'request' : 'requests'}`,
  importDuplicates: (p) => `${p.n} of these names are already on your list and will appear twice.`,
  importIgnored: (p) => `${p.n} ${p.n === 1 ? 'line comes' : 'lines come'} before any name and will be left out:`,
  importConfirm: (p) => (p.n === 1 ? 'Import 1 name' : `Import ${p.n} names`), importAppend: 'These are added to the list you have.',
  imported: 'List imported', back: 'Back',
  sampleFormat: '# Family\n## Sample person {daily}\n- Strength for today\n- A good conversation\n## Sample group {pick=2}\n- First request\n- Second request\n- Third request\n## Another sample person {focus}',

  saveFailed: 'Could not save. The storage on this device may be full.',
  updateReady: 'A new version is ready.', refresh: 'Refresh',
};

const nl = {
  appName: 'Dagelijks gebed',
  today: 'Vandaag', list: 'Lijst', answered: 'Verhoord', history: 'Terugblik', settings: 'Instellingen',
  cancel: 'Annuleren', save: 'Opslaan', close: 'Sluiten', delete: 'Verwijderen',

  welcomeTitle: 'Elke ochtend een paar namen',
  welcomeBody: 'Bewaar hier je hele gebedslijst. Elke dag krijg je er een klein deel van, en iedereen komt aan de beurt. Sla je een dag over, dan stapelt er niets op.',
  welcomePrivate: 'Je lijst blijft op dit apparaat. Niemand anders kan hem zien.',
  welcomeIos: 'Op iPhone of iPad: zet deze pagina eerst op je beginscherm (Deel, dan Zet op beginscherm) en open hem daar. De geïnstalleerde app heeft een eigen, aparte lijst.',
  importList: 'Lijst importeren', startEmpty: 'Leeg beginnen', restoreBackup: 'Back-up terugzetten',

  position: (p) => `${p.n} / ${p.total}`,
  positionLabel: (p) => `Kaart ${p.n} van ${p.total}`,
  previous: 'Vorige kaart', next: 'Volgende',
  prayed: 'Gebeden', skip: 'Sla over', undoPrayed: 'Toch niet gebeden', undoSkip: 'Toch niet overslaan',
  note: 'Notitie', star: 'Ster', starred: 'Met ster', edit: 'Bewerken',
  starName: (p) => `Geef ${p.name} een ster`, unstarName: (p) => `Haal de ster weg bij ${p.name}`,
  notePlaceholder: 'Iets om te onthouden', addNote: 'Notitie toevoegen', saveNote: 'Notitie opslaan',
  tapAnswered: 'Tik op een gebedspunt als het verhoord is.',
  answeredMark: 'Verhoord',
  emptyTitle: 'Je lijst is leeg', emptyBody: 'Voeg een paar namen toe, of importeer een lijst die je al hebt.',
  addFirst: 'Naam toevoegen',

  doneTitle: 'Klaar voor vandaag',
  doneCount: (p) => (p.n === 1 ? 'Je hebt voor één naam van je lijst gebeden.' : `Je hebt voor ${p.n} namen van je lijst gebeden.`),
  doneNone: 'Alles is vandaag overgeslagen. Het komt vanzelf weer langs.',
  streak: (p) => (p.n === 1 ? '1 dag op rij' : `${p.n} dagen op rij`),
  round: (p) => `${p.done} van ${p.total} gehad in deze ronde door de lijst`,
  roundDone: (p) => `Je hebt de hele lijst gehad (${p.total}). De volgende keer begint een nieuwe ronde.`,
  more: 'Bid voor nog een paar', lookBack: 'Kaarten van vandaag terugkijken',
  backupOld: 'Je laatste back-up is alweer een tijdje geleden.', backupNow: 'Back-up maken',

  search: 'Zoek namen en gebedspunten', noResults: 'Niets gevonden.',
  addItem: 'Naam toevoegen', addCategory: 'Categorie toevoegen', editCategory: 'Categorie bewerken', newCategory: 'Nieuwe categorie',
  categoryName: 'Naam van de categorie', moveUp: 'Omhoog', moveDown: 'Omlaag',
  editCategoryName: (p) => `Categorie ${p.name} bewerken`, addTo: (p) => `Naam toevoegen aan ${p.name}`,
  noItems: 'Hier staan nog geen namen.', archivedGroup: (p) => `Gearchiveerd (${p.n})`,
  never: 'Nog niet voor gebeden', prayedToday: 'Vandaag voor gebeden', prayedYesterday: 'Gisteren voor gebeden',
  prayedOn: (p) => `Laatst gebeden op ${p.date}`,
  daily: 'Dagelijks', pickBadge: (p) => `${p.n} per dag`,

  newItem: 'Nieuwe naam', editItem: 'Bewerken', name: 'Naam', namePlaceholder: 'Persoon, stel, groep of tekst',
  category: 'Categorie', requests: 'Gebedspunten', request: 'Gebedspunt', addRequest: 'Gebedspunt toevoegen',
  dailyToggle: 'Elke dag', dailyHelp: 'Hoort altijd bij de dag, buiten de roulatie om.',
  focusToggle: 'Ster', focusHelp: 'Komt na ongeveer drie dagen weer langs.',
  pickLabel: 'Gebedspunten per dag', pickHelp: 'Laat leeg om alles te tonen. Anders wisselen ze elkaar af.', pickAll: 'Alle',
  notes: 'Notities', prayNow: 'Bid hier nu voor', archive: 'Archiveren', unarchive: 'Terughalen uit archief',
  archivedToast: 'Gearchiveerd', markAnswered: 'Markeer als verhoord', deleteRequest: 'Gebedspunt verwijderen', deleteNote: 'Notitie verwijderen',
  nameNeeded: 'Vul een naam in.', reorder: 'Plaats in de categorie',
  confirmDeleteItem: (p) => `${p.name} verwijderen?`, confirmDeleteItemBody: 'De gebedspunten, notities en verhoringen verdwijnen ook. Archiveer liever als je dit misschien terug wilt.',
  confirmDeleteCategory: (p) => `${p.name} verwijderen?`,
  confirmDeleteCategoryBody: (p) => (p.n === 0 ? 'De categorie is leeg.' : p.n === 1 ? 'De naam die erin staat verdwijnt ook, met gebedspunten en notities.' : `De ${p.n} namen die erin staan verdwijnen ook, met gebedspunten en notities.`),
  confirmDeleteRequest: 'Dit gebedspunt verwijderen?', confirmDeleteNote: 'Deze notitie verwijderen?',
  discardTitle: 'Wijzigingen weggooien?', discard: 'Weggooien',

  answerTitle: 'Is dit verhoord?', answerNote: 'Hoe is het verhoord? (mag leeg blijven)',
  answeredEmpty: 'Verhoorde gebeden worden hier bewaard, met de datum en je notitie.',
  unanswer: 'Nog niet verhoord', unanswerToast: 'Staat weer op de lijst',
  unanswerName: (p) => `Nog niet verhoord: ${p.text}`,

  currentStreak: 'Huidige reeks', longestStreak: 'Langste reeks', days: (p) => (p.n === 1 ? '1 dag' : `${p.n} dagen`),
  previousMonth: 'Vorige maand', nextMonth: 'Volgende maand', dayPrayed: 'gebeden', lastPrayed: 'Laatst voor gebeden',
  pickDay: 'Tik op een gemarkeerde dag om te zien voor wie je hebt gebeden.', removedItem: 'Van de lijst verwijderd',

  language: 'Taal', perDay: 'Namen per dag', perDayHelp: 'Naast degenen voor wie je elke dag bidt.',
  fewer: 'Minder', moreOnes: 'Meer', perDayTomorrow: 'Je bent vandaag al begonnen, dus dit geldt vanaf morgen.',
  theme: 'Thema', themeAuto: 'Automatisch', themeLight: 'Licht', themeDark: 'Donker',
  backup: 'Back-up', backupHelp: 'Je lijst staat alleen op dit apparaat. In een back-upbestand zit alles, ook je notities en terugblik.',
  lastBackup: (p) => `Laatste back-up: ${p.date}`,
  nudgeNever: 'Je hebt nog geen back-up. Raak je dit apparaat kwijt, dan ben je ook je lijst kwijt.',
  nudgeOld: 'Je laatste back-up is meer dan 30 dagen oud.',
  exportBackup: 'Back-up opslaan', importBackup: 'Back-up terugzetten', backupSaved: 'Back-up opgeslagen',
  asText: 'Lijst als tekst', importText: 'Lijst uit tekst importeren', exportText: 'Lijst als tekst exporteren',
  exportTextHelp: 'De tekst bevat alleen namen en open gebedspunten. Notities, verhoringen en terugblik zitten in de back-up.',
  erase: 'Alle gegevens wissen', eraseTitle: 'Alle gegevens wissen?', eraseBody: 'Je lijst, notities, verhoringen en terugblik worden van dit apparaat verwijderd.',
  erase2Title: 'Weet je het zeker?', erase2Body: 'Zonder back-upbestand kun je dit niet meer terughalen.', eraseContinue: 'Doorgaan', eraseFinal: 'Alles wissen',
  erased: 'Alle gegevens gewist',

  restoreTitle: 'Deze back-up terugzetten?', restoreSummary: (p) => `Er zitten ${p.items} namen en ${p.requests} gebedspunten in.`,
  restoreHow: 'Vervangen zet de back-up in de plaats van alles op dit apparaat. Samenvoegen voegt de back-up toe aan wat je hebt; staat iets in allebei, dan blijft het nieuwste.',
  replace: 'Vervangen', merge: 'Samenvoegen', restored: 'Back-up teruggezet',
  badBackup: 'Dit bestand is geen back-up van deze app.', newerBackup: 'Deze back-up komt uit een nieuwere versie van de app. Ververs eerst de app.',

  importTitle: 'Lijst importeren', importHelp: 'Plak je lijst, of kies een tekstbestand. Gebruik # voor een categorie, ## voor een naam en - voor een gebedspunt.',
  importFormat: 'Bekijk de opmaak', chooseFile: 'Kies een bestand', listText: 'Lijst', preview: 'Voorbeeld bekijken',
  importNothing: 'Geen namen gevonden. Begin elke naam op een eigen regel met ##.',
  importCounts: (p) => `${p.categories} ${p.categories === 1 ? 'categorie' : 'categorieën'}, ${p.items} ${p.items === 1 ? 'naam' : 'namen'}, ${p.requests} ${p.requests === 1 ? 'gebedspunt' : 'gebedspunten'}`,
  importDuplicates: (p) => `${p.n} van deze namen staan al op je lijst en komen er dan dubbel in.`,
  importIgnored: (p) => `${p.n} ${p.n === 1 ? 'regel staat' : 'regels staan'} vóór de eerste naam en ${p.n === 1 ? 'wordt' : 'worden'} overgeslagen:`,
  importConfirm: (p) => (p.n === 1 ? '1 naam importeren' : `${p.n} namen importeren`), importAppend: 'Deze komen bij de lijst die je al hebt.',
  imported: 'Lijst geïmporteerd', back: 'Terug',
  sampleFormat: '# Familie\n## Voorbeeldpersoon {daily}\n- Kracht voor vandaag\n- Een goed gesprek\n## Voorbeeldgroep {pick=2}\n- Eerste punt\n- Tweede punt\n- Derde punt\n## Nog een voorbeeldpersoon {focus}',

  saveFailed: 'Opslaan is niet gelukt. Misschien is de opslag van dit apparaat vol.',
  updateReady: 'Er is een nieuwe versie.', refresh: 'Vernieuwen',
};

export const dictionaries = { en, nl };
let lang = 'en';
export function setLanguage(choice) {
  const browser = (navigator.languages ?? [navigator.language]).map((l) => l.slice(0, 2)).find((l) => l in dictionaries);
  lang = choice ?? browser ?? 'en';
  document.documentElement.lang = lang;
  document.title = t('appName');
}
export const language = () => lang;
export function t(key, params = {}) {
  const v = dictionaries[lang][key];
  return typeof v === 'function' ? v(params) : v;
}
export function formatDate(date, options = { day: 'numeric', month: 'long' }) {
  return new Intl.DateTimeFormat(lang === 'nl' ? 'nl-NL' : 'en-GB', options).format(date);
}
