// All interface text. Values are strings or functions of their parameters.
const en = {
  appName: 'Daily Prayer',
  today: 'Today', people: 'People', journal: 'Journal', settings: 'Settings', settingsOld: 'Settings, your backup is old',
  cancel: 'Cancel', save: 'Save', close: 'Close', done: 'Done', back: 'Back', delete: 'Delete', edit: 'Edit', change: 'Change',
  saved: 'Saved', undo: 'Undo', moreBelow: 'More below',

  welcomeTitle: 'A small part of your list each morning',
  welcomeBody: 'Keep everyone you pray for here. Each morning starts with worship, forgiveness and thanksgiving, and then gives you a few people. Everyone gets a turn, and a missed day never piles up.',
  welcomePrivate: 'Your list stays on this device. Nobody else can see it.',
  welcomeIos: 'On iPhone or iPad: first add this page to your Home Screen (Share, then Add to Home Screen) and open it there. The installed app keeps its own separate list.',
  importList: 'Import a list', startEmpty: 'Start empty', restoreBackup: 'Restore a backup',
  notLasting: 'This browser does not let the app keep anything. What you enter is gone when you close this page.',

  blockedUnreadable: 'Your saved list could not be read',
  blockedUnreadableBody: 'Nothing has been changed or deleted. Save a copy of what is stored first. Then restore a backup, or start again.',
  blockedNewer: 'Your list was saved by a newer version of this app',
  blockedNewerBody: 'Nothing has been changed or deleted. Close the app and open it again to get the newest version.',
  saveStored: 'Save what is stored', startAgain: 'Start again', startAgainBody: 'You start with an empty list. What is stored now is set aside on this device.',
  reload: 'Open again',

  openingLabel: 'Opening of prayer',
  cardOf: (p) => `Card ${p.n} of ${p.total}`, countOf: (p) => `${p.n} of ${p.total}`,
  more: 'More', notToday: 'Not today', next: 'Next',
  buttonAmen: 'Amen', buttonPrayed: 'Prayed', buttonNext: 'Next', marksAndMoves: (p) => `${p.label}, marks as prayed for and goes on`,
  prayedState: 'Prayed for today', skippedState: 'Left for another day',
  shorter: 'Shorter today', usual: 'Usual length after all', shorterNote: 'Three people from your list today.',
  nothingPiled: 'Nothing has piled up.', nothingKept: 'Nothing is kept here.',
  answeredPrayer: (p) => `${p.name}: ${p.text}`, answeredOn: (p) => `Answered on ${p.date}`,
  addBlessing: 'Add a blessing', blessing: 'Blessing',
  allRequests: 'All requests', todaysRequests: 'Only today’s requests',
  addNote: 'Add a note', note: 'Note',
  answered: 'Answered', dropped: 'No longer needed', addHow: 'Add how it was answered', editHow: 'Edit how it was answered', how: 'How it was answered',
  markAnswered: 'Mark as answered', markDropped: 'No longer needed', whichAnswered: 'Which one was answered?', whichDropped: 'Which one is no longer needed?',
  star: 'Star, to come up more often', unstar: 'Remove the star', openPerson: 'Open person page', openText: 'Open this text',
  enough: 'Enough for today', toPlaces: 'Go to People and Journal',

  amenTitle: 'Amen.', prayedFor: (p) => `You prayed for ${p.names}.`, enoughLine: 'That is enough for today.',
  fewMore: 'A few more', lookBack: 'Look back', continueAfterAll: 'Continue after all', firstPerson: 'Add someone to your list',

  roundSentence: (p) => (p.n === 1 ? 'Everyone comes round every day.' : `Everyone comes round about every ${p.n} days.`),
  add: 'Add', search: 'Search', searchPlaceholder: 'Name or request', noResults: 'Nothing found.', emptyList: 'Nobody here yet. Add someone, or import a list in Settings.',
  order: 'Order', myOrder: 'My order', longestAgo: 'Longest ago', everyDay: 'Every day', archived: 'Archived', starredLabel: 'starred',
  never: 'Not yet', todayDate: 'Today', yesterday: 'Yesterday',
  categories: 'Categories', addCategory: 'Add category', categoryName: 'Category name', rename: 'Rename', moveUp: 'Move up', moveDown: 'Move down',
  deleteCategory: (p) => `Delete ${p.name}?`,
  deleteCategoryBody: (p) => (p.n === 0 ? 'The category is empty.' : p.n === 1 ? 'The one name in it is deleted too, with its requests and notes.' : `The ${p.n} names in it are deleted too, with their requests and notes.`),

  addTitle: 'Add someone', name: 'Name', request: 'Request', requestOptional: 'Request (optional)', alreadyThere: 'Already on your list:',
  addTo: (p) => `Add to ${p.name}`, addingTo: (p) => `This request is added to ${p.name}.`, someoneNew: 'Someone new instead', requestNeeded: 'Write a request.',
  comesTomorrow: 'Comes up tomorrow.', prayNow: 'Pray now', moreOptions: 'More options', nameNeeded: 'Write a name.',

  lastPrayed: (p) => `Last prayed for: ${p.when}`, notFound: 'This page is no longer on your list.', toPeople: 'To People',
  requests: 'Requests', text: 'Text', noRequests: 'No requests. Praying for the name is enough.', addRequest: 'Add a request', editRequest: 'Edit request', editText: 'Edit text',
  pin: 'Show every time', unpin: 'No longer show every time', pinned: 'Shown every time', changeWhat: (p) => `Change: ${p.text}`,
  notesAndAnswers: 'Notes and answered prayers', nothingYet: 'Nothing here yet.', prayAgain: 'Pray for this again', editNote: 'Edit note',
  archive: 'Archive', unarchive: 'Bring back from the archive', isArchived: 'In the archive. Not part of your mornings.',
  deleteItem: (p) => `Delete ${p.name}?`, deleteItemBody: 'The requests, notes and answers are deleted too. If you may want them back, archive instead.',
  deleteRequest: 'Delete this request?', deleteNote: 'Delete this note?', deleteBlessing: 'Delete this blessing?',

  category: 'Category', newCategory: 'New category', unsortedName: 'Unsorted', kind: 'Kind', kindPerson: 'Person or group', kindText: 'Prayer or text',
  everyDayHelp: 'Part of every morning.', moreOften: 'More often (star)', moreOftenHelp: 'Comes back after about three days.',
  alwaysLast: 'Always last', alwaysLastHelp: 'Comes at the end of the morning.',
  perTime: 'Requests per day', perTimeHelp: 'They take turns. Leave empty to show all.', all: 'All',
  requestsLines: 'Requests, one per line', textLines: 'Text, one paragraph per line', place: 'Place in the category',
  discardTitle: 'Discard your changes?', discard: 'Discard',

  answeredAndBlessings: 'Answered prayers and blessings', journalEmpty: 'Answered prayers and blessings are kept here.',
  editBlessing: 'Edit blessing', daysPrayed: 'Days', earlier: 'Earlier', later: 'Later', dayPrayed: 'prayed',
  prayedThisMonth: (p) => `Prayed on ${p.n} ${p.n === 1 ? 'day' : 'days'} this month.`,
  prayedInMonth: (p) => `Prayed on ${p.n} ${p.n === 1 ? 'day' : 'days'} in ${p.month}.`,
  noLongerListed: 'someone no longer on your list',

  language: 'Language', theme: 'Theme', themeAuto: 'Automatic', themeLight: 'Light', themeDark: 'Dark',
  textSize: 'Text size', size0: 'Normal', size1: 'Large', size2: 'Larger', size3: 'Largest',
  perDay: 'Cards from your list each day', perDayHelp: 'On top of those for every day.', fewer: 'Fewer', moreCards: 'More', fromTomorrow: 'You already started today, so this applies from tomorrow.',
  button: 'Main button', showCount: 'Show card count', showCountHelp: 'For example “4 of 13” above the card.',
  openingHelp: 'Every prayer starts with these steps. Nothing about them is kept.', editStep: 'Edit step', stepTitle: 'Title', stepLine: 'Quiet line',
  stepOwn: 'Your own lines, one per line', stepOwnHelp: 'Names of God, a verse, a line from a song. They take turns and replace the quiet line.',
  addStep: 'Add a step', switchOff: 'Switch off', switchOn: 'Switch on', isOff: 'Switched off', restoreDefaults: 'Restore the three defaults',
  restoreDefaultsBody: 'Praise, forgiveness and thanksgiving get their first wording and place back. Your own lines and added steps stay.', restore: 'Restore',
  deleteStep: (p) => `Delete ${p.name}?`,
  backup: 'Backup', backupHelp: 'Your list exists only on this device. A backup file holds everything.', backupOld: 'Your last copy is more than 30 days old, and things have changed since.',
  lastBackup: (p) => `Last backup: ${p.date}`, exportBackup: 'Save a backup', backupSaved: 'Backup saved',
  askBackup: 'Keep a copy of your list', askBackupBody: 'It exists only on this device. Save a backup file somewhere safe.', notNow: 'Not now',
  asText: 'List as text', importText: 'Import list from text', exportText: 'Export list as text', exportTextHelp: 'The text holds names and open requests. Everything else is only in the backup.',
  erase: 'Erase all data', eraseTitle: 'Erase all data?', eraseBody: 'This deletes your list, notes, answers, blessings and history from this device.',
  erase2Title: 'Are you sure?', erase2Body: 'Without a backup file there is no way to get it back.', eraseContinue: 'Continue', eraseFinal: 'Erase everything', erased: 'All data erased',

  restoreTitle: 'Restore this backup?', restoreSummary: (p) => `It holds ${p.items} names and ${p.requests} requests.`,
  restoreHow: 'Replace swaps everything on this device for the backup. Merge adds the backup to what you have; where both have the same record, the newest is kept.',
  replace: 'Replace', merge: 'Merge', restored: 'Backup restored',
  badBackup: 'This file is not a backup from this app.', newerBackup: 'This backup comes from a newer version of the app. Close the app and open it again first.',

  importTitle: 'Import a list', importHelp: 'Paste your list, or choose a text file. Use # for a category, ## for a name and - for a request.',
  importFormat: 'See the format', chooseFile: 'Choose a file', listText: 'List', preview: 'Preview',
  importNothing: 'No names found. Start each name on its own line with ##.',
  importCounts: (p) => `${p.categories} ${p.categories === 1 ? 'category' : 'categories'}, ${p.items} ${p.items === 1 ? 'name' : 'names'}, ${p.requests} ${p.requests === 1 ? 'request' : 'requests'}`,
  importDuplicates: (p) => `${p.n} of these names are already on your list and will appear twice.`,
  importIgnored: (p) => `${p.n} ${p.n === 1 ? 'line comes' : 'lines come'} before any name and will be left out:`,
  importConfirm: (p) => (p.n === 1 ? 'Import 1 name' : `Import ${p.n} names`), importAppend: 'These are added to the list you have.',
  flagDaily: 'every day', flagPick: (p) => `${p.n} a day`, flagFocus: 'starred', flagLast: 'always last', flagText: 'text',
  sampleFormat: '# Family\n## Sample person {daily}\n- Strength for today\n- A good conversation\n## Sample group {pick=2}\n- First request\n- Second request\n- Third request\n## Another sample person {focus}\n# Closing\n## Sample closing prayer {text, daily, last}\nThe words of the prayer.',

  saveFailed: 'Could not save. The storage on this device may be full.',
  updateReady: 'A new version is ready.', refresh: 'Use it now',
};

const nl = {
  appName: 'Dagelijks gebed',
  today: 'Vandaag', people: 'Mensen', journal: 'Dagboek', settings: 'Instellingen', settingsOld: 'Instellingen, je back-up is oud',
  cancel: 'Annuleren', save: 'Opslaan', close: 'Sluiten', done: 'Klaar', back: 'Terug', delete: 'Verwijderen', edit: 'Bewerken', change: 'Wijzigen',
  saved: 'Bewaard', undo: 'Ongedaan maken', moreBelow: 'Meer hieronder',

  welcomeTitle: 'Elke ochtend een klein deel van je lijst',
  welcomeBody: 'Bewaar hier iedereen voor wie je bidt. Elke ochtend begint met aanbidding, vergeving en dank, en geeft je daarna een paar mensen. Iedereen komt aan de beurt, en een gemiste dag stapelt nooit op.',
  welcomePrivate: 'Je lijst blijft op dit apparaat. Niemand anders kan hem zien.',
  welcomeIos: 'Op iPhone of iPad: zet deze pagina eerst op je beginscherm (Deel, dan Zet op beginscherm) en open hem daar. De geïnstalleerde app heeft een eigen, aparte lijst.',
  importList: 'Lijst importeren', startEmpty: 'Leeg beginnen', restoreBackup: 'Back-up terugzetten',
  notLasting: 'In deze browser kan de app niets bewaren. Wat je invoert is weg als je deze pagina sluit.',

  blockedUnreadable: 'Je bewaarde lijst kon niet worden gelezen',
  blockedUnreadableBody: 'Er is niets gewijzigd of verwijderd. Sla eerst een kopie op van wat er bewaard is. Zet daarna een back-up terug, of begin opnieuw.',
  blockedNewer: 'Je lijst is bewaard door een nieuwere versie van deze app',
  blockedNewerBody: 'Er is niets gewijzigd of verwijderd. Sluit de app en open hem opnieuw om de nieuwste versie te krijgen.',
  saveStored: 'Opslaan wat er bewaard is', startAgain: 'Opnieuw beginnen', startAgainBody: 'Je begint met een lege lijst. Wat er nu bewaard is, wordt op dit apparaat apart gezet.',
  reload: 'Opnieuw openen',

  openingLabel: 'Begin van het gebed',
  cardOf: (p) => `Kaart ${p.n} van ${p.total}`, countOf: (p) => `${p.n} van ${p.total}`,
  more: 'Meer', notToday: 'Vandaag niet', next: 'Volgende',
  buttonAmen: 'Amen', buttonPrayed: 'Gebeden', buttonNext: 'Volgende', marksAndMoves: (p) => `${p.label}, markeert als gebeden en gaat verder`,
  prayedState: 'Vandaag voor gebeden', skippedState: 'Bewaard voor een andere dag',
  shorter: 'Korter vandaag', usual: 'Toch de gewone lengte', shorterNote: 'Vandaag drie mensen van je lijst.',
  nothingPiled: 'Er is niets opgestapeld.', nothingKept: 'Hier wordt niets bewaard.',
  answeredPrayer: (p) => `${p.name}: ${p.text}`, answeredOn: (p) => `Verhoord op ${p.date}`,
  addBlessing: 'Zegen toevoegen', blessing: 'Zegen',
  allRequests: 'Alle verzoeken', todaysRequests: 'Alleen de verzoeken van vandaag',
  addNote: 'Notitie toevoegen', note: 'Notitie',
  answered: 'Verhoord', dropped: 'Niet meer nodig', addHow: 'Toevoegen hoe het verhoord is', editHow: 'Bewerken hoe het verhoord is', how: 'Hoe het verhoord is',
  markAnswered: 'Markeren als verhoord', markDropped: 'Niet meer nodig', whichAnswered: 'Welk verzoek is verhoord?', whichDropped: 'Welk verzoek is niet meer nodig?',
  star: 'Ster geven, komt dan vaker langs', unstar: 'Ster weghalen', openPerson: 'Pagina van deze persoon', openText: 'Pagina van deze tekst',
  enough: 'Genoeg voor vandaag', toPlaces: 'Naar Mensen en Dagboek',

  amenTitle: 'Amen.', prayedFor: (p) => `Je hebt gebeden voor ${p.names}.`, enoughLine: 'Dat is genoeg voor vandaag.',
  fewMore: 'Nog een paar', lookBack: 'Terugkijken', continueAfterAll: 'Toch verder', firstPerson: 'Iemand op je lijst zetten',

  roundSentence: (p) => (p.n === 1 ? 'Iedereen komt elke dag langs.' : `Iedereen komt ongeveer elke ${p.n} dagen langs.`),
  add: 'Toevoegen', search: 'Zoeken', searchPlaceholder: 'Naam of verzoek', noResults: 'Niets gevonden.', emptyList: 'Hier staat nog niemand. Voeg iemand toe, of importeer een lijst bij Instellingen.',
  order: 'Volgorde', myOrder: 'Mijn volgorde', longestAgo: 'Langst geleden', everyDay: 'Elke dag', archived: 'Gearchiveerd', starredLabel: 'met ster',
  never: 'Nog niet', todayDate: 'Vandaag', yesterday: 'Gisteren',
  categories: 'Categorieën', addCategory: 'Categorie toevoegen', categoryName: 'Naam van de categorie', rename: 'Hernoemen', moveUp: 'Omhoog', moveDown: 'Omlaag',
  deleteCategory: (p) => `${p.name} verwijderen?`,
  deleteCategoryBody: (p) => (p.n === 0 ? 'De categorie is leeg.' : p.n === 1 ? 'De ene naam die erin staat verdwijnt ook, met verzoeken en notities.' : `De ${p.n} namen die erin staan verdwijnen ook, met verzoeken en notities.`),

  addTitle: 'Iemand toevoegen', name: 'Naam', request: 'Verzoek', requestOptional: 'Verzoek (mag leeg blijven)', alreadyThere: 'Staat al op je lijst:',
  addTo: (p) => `Toevoegen bij ${p.name}`, addingTo: (p) => `Dit verzoek komt bij ${p.name}.`, someoneNew: 'Toch iemand nieuw', requestNeeded: 'Schrijf een verzoek.',
  comesTomorrow: 'Komt morgen langs.', prayNow: 'Nu bidden', moreOptions: 'Meer opties', nameNeeded: 'Schrijf een naam.',

  lastPrayed: (p) => `Laatst gebeden: ${p.when}`, notFound: 'Deze pagina staat niet meer op je lijst.', toPeople: 'Naar Mensen',
  requests: 'Verzoeken', text: 'Tekst', noRequests: 'Geen verzoeken. Bidden voor de naam is genoeg.', addRequest: 'Verzoek toevoegen', editRequest: 'Verzoek bewerken', editText: 'Tekst bewerken',
  pin: 'Elke keer tonen', unpin: 'Niet meer elke keer tonen', pinned: 'Wordt elke keer getoond', changeWhat: (p) => `Wijzigen: ${p.text}`,
  notesAndAnswers: 'Notities en verhoorde gebeden', nothingYet: 'Hier staat nog niets.', prayAgain: 'Hier weer voor bidden', editNote: 'Notitie bewerken',
  archive: 'Archiveren', unarchive: 'Terughalen uit het archief', isArchived: 'In het archief. Komt ’s ochtends niet langs.',
  deleteItem: (p) => `${p.name} verwijderen?`, deleteItemBody: 'De verzoeken, notities en verhoringen verdwijnen ook. Wil je ze misschien terug, archiveer dan liever.',
  deleteRequest: 'Dit verzoek verwijderen?', deleteNote: 'Deze notitie verwijderen?', deleteBlessing: 'Deze zegen verwijderen?',

  category: 'Categorie', newCategory: 'Nieuwe categorie', unsortedName: 'Nog indelen', kind: 'Soort', kindPerson: 'Persoon of groep', kindText: 'Gebed of tekst',
  everyDayHelp: 'Hoort bij elke ochtend.', moreOften: 'Vaker (ster)', moreOftenHelp: 'Komt na ongeveer drie dagen terug.',
  alwaysLast: 'Altijd als laatste', alwaysLastHelp: 'Komt aan het eind van de ochtend.',
  perTime: 'Verzoeken per dag', perTimeHelp: 'Ze wisselen elkaar af. Laat leeg om alles te tonen.', all: 'Alle',
  requestsLines: 'Verzoeken, één per regel', textLines: 'Tekst, één alinea per regel', place: 'Plaats in de categorie',
  discardTitle: 'Wijzigingen weggooien?', discard: 'Weggooien',

  answeredAndBlessings: 'Verhoorde gebeden en zegeningen', journalEmpty: 'Verhoorde gebeden en zegeningen worden hier bewaard.',
  editBlessing: 'Zegen bewerken', daysPrayed: 'Dagen', earlier: 'Eerder', later: 'Later', dayPrayed: 'gebeden',
  prayedThisMonth: (p) => `Deze maand op ${p.n} ${p.n === 1 ? 'dag' : 'dagen'} gebeden.`,
  prayedInMonth: (p) => `In ${p.month} op ${p.n} ${p.n === 1 ? 'dag' : 'dagen'} gebeden.`,
  noLongerListed: 'iemand die niet meer op je lijst staat',

  language: 'Taal', theme: 'Thema', themeAuto: 'Automatisch', themeLight: 'Licht', themeDark: 'Donker',
  textSize: 'Tekstgrootte', size0: 'Normaal', size1: 'Groot', size2: 'Groter', size3: 'Grootst',
  perDay: 'Kaarten van je lijst per dag', perDayHelp: 'Naast die voor elke dag.', fewer: 'Minder', moreCards: 'Meer', fromTomorrow: 'Je bent vandaag al begonnen, dus dit geldt vanaf morgen.',
  button: 'Hoofdknop', showCount: 'Aantal kaarten tonen', showCountHelp: 'Bijvoorbeeld “4 van 13” boven de kaart.',
  openingHelp: 'Elk gebed begint met deze stappen. Er wordt niets over bewaard.', editStep: 'Stap bewerken', stepTitle: 'Titel', stepLine: 'Stille regel',
  stepOwn: 'Je eigen regels, één per regel', stepOwnHelp: 'Namen van God, een vers, een regel uit een lied. Ze wisselen elkaar af en komen in plaats van de stille regel.',
  addStep: 'Stap toevoegen', switchOff: 'Uitzetten', switchOn: 'Aanzetten', isOff: 'Staat uit', restoreDefaults: 'De drie standaardstappen terugzetten',
  restoreDefaultsBody: 'Aanbidding, vergeving en dank krijgen hun eerste woorden en plaats terug. Je eigen regels en toegevoegde stappen blijven.', restore: 'Terugzetten',
  deleteStep: (p) => `${p.name} verwijderen?`,
  backup: 'Back-up', backupHelp: 'Je lijst staat alleen op dit apparaat. In een back-upbestand zit alles.', backupOld: 'Je laatste kopie is meer dan 30 dagen oud, en er is sindsdien iets veranderd.',
  lastBackup: (p) => `Laatste back-up: ${p.date}`, exportBackup: 'Back-up opslaan', backupSaved: 'Back-up opgeslagen',
  askBackup: 'Bewaar een kopie van je lijst', askBackupBody: 'Hij staat alleen op dit apparaat. Sla een back-upbestand op een veilige plek op.', notNow: 'Nu niet',
  asText: 'Lijst als tekst', importText: 'Lijst uit tekst importeren', exportText: 'Lijst als tekst exporteren', exportTextHelp: 'De tekst bevat namen en open verzoeken. Al het andere zit alleen in de back-up.',
  erase: 'Alle gegevens wissen', eraseTitle: 'Alle gegevens wissen?', eraseBody: 'Je lijst, notities, verhoringen, zegeningen en terugblik worden van dit apparaat verwijderd.',
  erase2Title: 'Weet je het zeker?', erase2Body: 'Zonder back-upbestand kun je dit niet meer terughalen.', eraseContinue: 'Doorgaan', eraseFinal: 'Alles wissen', erased: 'Alle gegevens gewist',

  restoreTitle: 'Deze back-up terugzetten?', restoreSummary: (p) => `Er zitten ${p.items} namen en ${p.requests} verzoeken in.`,
  restoreHow: 'Vervangen zet de back-up in de plaats van alles op dit apparaat. Samenvoegen voegt de back-up toe aan wat je hebt; staat iets in allebei, dan blijft het nieuwste.',
  replace: 'Vervangen', merge: 'Samenvoegen', restored: 'Back-up teruggezet',
  badBackup: 'Dit bestand is geen back-up van deze app.', newerBackup: 'Deze back-up komt uit een nieuwere versie van de app. Sluit de app en open hem eerst opnieuw.',

  importTitle: 'Lijst importeren', importHelp: 'Plak je lijst, of kies een tekstbestand. Gebruik # voor een categorie, ## voor een naam en - voor een verzoek.',
  importFormat: 'Bekijk de opmaak', chooseFile: 'Kies een bestand', listText: 'Lijst', preview: 'Voorbeeld bekijken',
  importNothing: 'Geen namen gevonden. Begin elke naam op een eigen regel met ##.',
  importCounts: (p) => `${p.categories} ${p.categories === 1 ? 'categorie' : 'categorieën'}, ${p.items} ${p.items === 1 ? 'naam' : 'namen'}, ${p.requests} ${p.requests === 1 ? 'verzoek' : 'verzoeken'}`,
  importDuplicates: (p) => `${p.n} van deze namen staan al op je lijst en komen er dan dubbel in.`,
  importIgnored: (p) => `${p.n} ${p.n === 1 ? 'regel staat' : 'regels staan'} vóór de eerste naam en ${p.n === 1 ? 'wordt' : 'worden'} overgeslagen:`,
  importConfirm: (p) => (p.n === 1 ? '1 naam importeren' : `${p.n} namen importeren`), importAppend: 'Deze komen bij de lijst die je al hebt.',
  flagDaily: 'elke dag', flagPick: (p) => `${p.n} per dag`, flagFocus: 'met ster', flagLast: 'altijd als laatste', flagText: 'tekst',
  sampleFormat: '# Familie\n## Voorbeeldpersoon {daily}\n- Kracht voor vandaag\n- Een goed gesprek\n## Voorbeeldgroep {pick=2}\n- Eerste verzoek\n- Tweede verzoek\n- Derde verzoek\n## Nog een voorbeeldpersoon {focus}\n# Afsluiting\n## Voorbeeld van een slotgebed {text, daily, last}\nDe woorden van het gebed.',

  saveFailed: 'Opslaan is niet gelukt. Misschien is de opslag van dit apparaat vol.',
  updateReady: 'Er is een nieuwe versie.', refresh: 'Nu gebruiken',
};

export const dictionaries = { en, nl };
let lang = 'en';
export const browserLanguage = () =>
  (navigator.languages ?? [navigator.language]).map((l) => l.slice(0, 2)).find((l) => l in dictionaries) ?? 'en';
export function setLanguage(choice) {
  lang = choice ?? browserLanguage();
  document.documentElement.lang = lang;
  document.title = t('appName');
}
export const language = () => lang;
export function t(key, params = {}) {
  const v = dictionaries[lang][key];
  return typeof v === 'function' ? v(params) : v;
}

const locale = () => (lang === 'nl' ? 'nl-NL' : 'en-GB');
export const LONG_DATE = { day: 'numeric', month: 'long', year: 'numeric' };
export const formatDate = (date, options = LONG_DATE) => new Intl.DateTimeFormat(locale(), options).format(date);
export const sentence = (names) => new Intl.ListFormat(locale(), { type: 'conjunction' }).format(names);

// His own text may be in either language, whatever the interface is in. Enough
// to let a screen reader pick the right voice.
const COMMON = {
  en: /\b(the|and|for|with|his|her|their|our|of|to|that|this|in|is|be|my|god|good|new|help|peace|strength)\b/gi,
  nl: /\b(de|het|een|en|voor|met|zijn|haar|hun|ons|onze|van|dat|dit|niet|mijn|heer|god|goed|nieuw|hulp|vrede|kracht)\b/gi,
};
export function langOf(text) {
  const [e, n] = [COMMON.en, COMMON.nl].map((re) => text.match(re)?.length ?? 0);
  return e === n ? null : e > n ? 'en' : 'nl';
}
