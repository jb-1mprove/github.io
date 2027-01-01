# Daily Prayer

A small web app for a long prayer list. Each morning opens with praise, forgiveness and thanksgiving, and then gives you a short set of names: the ones you pray for every day, plus a few from a rotation in which everyone gets a turn. Missed days never pile up, and nothing is scored. In English and Dutch.

- **Today** is the session: one thing at a time and one main button. "Shorter today" and "Enough for today" are always a whole morning.
- **People** is the list, with a page per person.
- **Journal** holds answered prayers, blessings and the days you prayed. The opening steps are never recorded.

Ideas that wait, and things this app will never do, are in [BACKLOG.md](BACKLOG.md).

## Your data stays on your device

There is no account and no server. The list, notes and history live in the browser storage of the device you use, and nothing is sent anywhere. That also means you need to make a backup now and then: Settings, Save a backup.

If you used version 1, your list is carried over, and the old data stays untouched in the browser under its old key.

Never commit a real list or a backup file to this repository. It is public.

## Put it online with GitHub Pages

1. On GitHub, open Settings, then Pages.
2. Under Build and deployment, choose Deploy from a branch.
3. Pick the branch (for example `main`) and the folder `/ (root)`, and save.

After a minute the page shows the address. Open it on your phone and add it to the Home Screen. On iPhone, do that before importing your list, because the installed app has its own storage, separate from Safari.

## Import format

Paste this kind of text, or choose a `.txt` or `.md` file:

```
# Category name
## Sample person {daily}
- A request
- Another request
## Sample group {daily, pick=3}
- ...
## Sample person without requests
```

- `#` starts a category, `##` a name, and `-`, `*` or `•` a request.
- `{daily}`: every day. `{pick=3}`: show three of the requests per day, in turn. `{focus}`: starred, so it returns after about three days.
- `{last}`: always at the end of the session. `{text}`: a prayer or reflection, shown as running text, one paragraph per line.
- Flags can be combined: `{text, daily, last}`.
- Other lines under a name become requests too. Names before the first category go into "General".
- Importing adds to the list you have. Categories with the same name are joined.
- The text export leaves out notes, history and pinned requests. Use a backup to keep everything.

## Changing the app

Plain HTML, CSS and JavaScript, with no build step. To try it, run `python3 -m http.server` and open `http://localhost:8000`.

After any change, run `node tests/version.mjs --write`. It updates the version in `sw.js`, which is how phones notice a new release.

```
node --test tests/logic.test.mjs   # rules, import format, backups
node tests/e2e.cjs                 # the whole app in Chromium, needs Playwright
node tools/bundle.mjs preview.html # one self-contained file, for a preview
```

The typeface is Literata, under the SIL Open Font License (`fonts/LITERATA-LICENSE.txt`).
