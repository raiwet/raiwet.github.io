# Shared files for the tools

Each tool (raiwet.ca/cpd-tracker, raiwet.ca/journal, …) lives in its own repo and loads
files shared by all of them from the main site, by dated release: scripts from
`/projects/assets/js/<release>/`, styles from `/projects/assets/css/<release>/`.
(`js/projects.js` and `svg/` here belong to the Projects page itself.)

    <link rel="stylesheet" href="/projects/assets/css/2026-12-23/tool.css">
    <script src="/projects/assets/js/2026-12-23/store.js"></script>

The current release is **2026-12-30**, which the trackers (and the Library and the Mineral
Identifier, which save the same way) are on. So are the guides, since 2026-12-27, when their progress
started syncing. Tools that save nothing to a Sheet, and the Glacial Guide, are still on **2026-12-23**.
They differ only in saving, so there's no hurry to move them. The files that guides and the geology
references use (`learn.js`, `learn-parts.js`, `learn.css`, `learn-parts.css`) are in 2026-12-23 alone,
so there's one copy to look after: a guide loads those from there and the rest from 2026-12-30. The Pebble Counter
is still on 2026-12-25-2: it has its own Settings, and uses only `install.js`, `sw-core.js` and the Sheet's script. A
small fix to any other shared file goes in both.

## Styles (`/projects/assets/css/2026-12-23/`)

| File | What it is |
| --- | --- |
| `tool.css` | The base look: colours, boxes, buttons, tabs, the saving choice, the desktop width. Its second half is what the trackers share: lists, numbers, bars, charts, calendars, messages, the Sheet connection |
| `popup.css` | Pop-ups (Guide, Settings and the rest) and the buttons under each tool that open them. There’s always room for a scroll bar in one, so nothing moves when it comes or goes |
| `scroll.css` | The scroll bars |
| `learn.css` | Lessons, practice and tools, for the guides that teach something. Goes with `learn.js` |
| `learn-parts.css` | The drawings in a guide. Goes with `learn-parts.js`, and loads after `learn.css` |

A tool loads all three, then its own `style.css`, which holds only what's different there. A tracker's page is `<main class="tool tracker">`.

**The styles are in layers**, set out at the top of `tool.css`: `defaults`, `site`, `base`,
`parts`, `tool`, `states`. A later layer always wins, however short its selectors. A tool's
own `style.css` is wrapped in `@layer tool { … }`, so it wins over the shared parts. `states`
comes last and holds the few rules that must beat even the tool's own styles, like `[hidden]`
(hidden means hidden). So a rule never needs `!important` or a doubled class (`.card.card`) to
win. The tests fail if one appears without a comment saying why.

A new tool's `style.css` starts with `@layer tool {` and ends with `}`. Styles outside any layer
would beat `states`, and something marked hidden could show.

## Scripts (`/projects/assets/js/2026-12-23/`)

| File | What it is | Used by |
| --- | --- | --- |
| `look.js` | The site's look when a tool is opened from raiwet.ca, or the tool's own | Every tool |
| `remember.js` | After a refresh: the same tab, view and place on the page | Every tool |
| `guide.js` | The Guide and Settings pop-ups: contents on the left, sections on the right | Every tool |
| `copy.js` | A copy button at the right end of a box marked `data-copy`, shown on hover (always on touch screens) | Trackers |
| `pin.js` | Tab bars and headings that stay at the top while scrolling (`class="pin"`; a second row `pin pin-2`; a heading that holds until its section passes `pin pin-3`; `pin-hide` hidden while pinned on phones; `pin-keyboard` stays in view with an iPhone's keyboard up) | Trackers, Rock Classifier |
| `install.js`, `sw-core.js` | Works offline, and can be installed as an app | Every tool |
| `popup.js` | Opens and closes the pop-ups, opens the Guide (at a topic, with `data-open-guide`), and keeps pop-ups above a phone's keyboard | Every tool |
| `dates.js` | Dates as yyyy-mm-dd, with its own calendar on computers | Tools with dates |
| `choices.js` | Pill buttons that un-pick on a second tap | Where wanted |
| `store.js` | What's saved on the device: a tracker's records in IndexedDB (`data-main`), and a second copy of the small things in localStorage | Trackers |
| `safety.js` | Backups, earlier copies, and warnings when something isn't saved, or when an iPhone's browser could erase it | Trackers |
| `sync.js` | Saving and syncing: a Google Sheet, or a file on this computer | Trackers |
| `tracker.js` | What every tracker's page does the same way: messages with Undo, what's kept on the device, changes as rows for the Sheet, the Sheet connection in Settings, Export, reading a CSV, dropping a file on the page, location, edit and remove buttons, dates. Its top comment lists it all | Trackers |
| `import.js` | Importing from a file: the pop-up, picking or dropping a file, and (`importDays`) the whole job for a tracker with one record a day | CPD, Journal, Spending, Weight |
| `files.js` | Files in and out: picking or dropping several, saving one, or several together in a .zip, and a phone's share sheet. Its top comment lists it all | Photo Cleaner, PDF Toolkit |
| `calendar.js` | A month as a heat map, with a day's details when you tap it | Spending, Subscription |
| `learn.js` | A guide with lessons, practice problems and tools: the three tabs, scores, what’s typed, and where you were in each tab and in the list of lessons. The guide brings the lessons, problems and drawings. Its top comment says how | Every guide with lessons |
| `learn-parts.js` | What a guide's drawings, problems and tools have in common: SVG pieces, and drawings for numbers (a graph, bars, a ladder of sizes) and for facts (a timeline, boxes in a row, a small table, a crowd of dots, seats in a parliament) (`Draw`), wrong answers that never repeat and banks of questions (`Problems`), and tables, lists and examples for the tools (`ToolParts`). Its top comment lists it all | Biology, Canada, Chemistry, Commodity, Computer Science, Geology, Geomorphology, History, Logic, Math, Philosophy, Physics and Political Science Guides. The older geology guides (Deposit, Geochemistry, Geophysics, Mineralogy, Structure) still have copies of their own from before this |
| `sheet-script.gs` | The Google Apps Script each tracker's Sheet runs | Trackers |

## Releases

A tool only uses the release it names, so a change here can only reach the tools on
that release. A release is named for the date it was made (yyyy-mm-dd), and lives in two
folders with the same name: one in `js/`, one in `css/`.

- **Small fixes** (something clearly broken or off) go into the current release, and
  every tool on it picks them up.
- **Anything that could change how a tool looks or works** goes in a new release, like
  `2027-06-15/`: copy both folders, make the change, move one tool to it and check it,
  then the rest whenever it suits. `tests/compare` shows whether anything looks different. Each tool's README says which release it uses.
- **Old releases** can be deleted (both folders) once no tool uses them.
- **The tests** re-run every tool's checks whenever a shared file changes
  (`.github/workflows/tools.yml`), so a change that breaks one shows up as a failed run.

## How saving works

- **On the device first**, in the browser's IndexedDB database (`store.js`, which explains how).
  localStorage holds only small things, like settings and the Sheet's address: everything on
  raiwet.ca shares its 5 MB or so. Then to the person's own Google Sheet or file. Nothing goes through a
  server of ours, and nobody's data is kept here.
- **The newest change wins.** Each change carries when it was made, and each row has when it last
  changed (the `Changed` column). One that arrives after a newer one goes in a tab called
  `Older changes` instead, and the person's told. The Sheet's script allows for a device whose
  clock is wrong.
- **Nothing is cleared to be written again.** Rows are written over in place, added at the end, or
  deleted, so a save that's cut short can't lose what was there. People's own columns stay.
- **Open in two tabs,** each takes in what the other saves (`saved` in `tracker.js`).
- **The rules are written twice:** in `sheet-script.gs`, and in `Tables` in `sync.js` for files.
  `tests/shared` runs the same checks against both.
- **Connecting a device** takes one link: `raiwet.ca/<tool>/#connect=<id>.<key>`. The first comes from
  the Sheet's `Connect` tab (`connectTab` in the script). After that, any connected device gives it out:
  Settings, Copy connection link. Opening the link asks first, then connects. In an app on an iPhone's
  Home Screen it's pasted into Settings, which asks for the link first and has the address and key as
  the other choice (`connectionSettings` in `tracker.js`). What's after the `#` never goes to a server,
  and it's taken out of the address straight away.
- **Changing `sheet-script.gs`** means everyone has to paste it into their Sheets again. So do it
  rarely, keep the tools working with the old one, change `VERSION` there, and change `SCRIPT_VERSION`
  in `sync.js` only if people need the new one: that's what makes the tools offer it in Settings.

## What changed in each release

- **2026-12-30**: Settings asks for a connection link first, and a connected device has a button that
  copies its link for the next one, whatever version of the script its Sheet has. The address and key
  aren't on show once it's connected, until you tap Edit. Nothing about saving changed.
- **2026-12-25-2**: records are kept in IndexedDB rather than localStorage. What's there moves in
  the first time each tool opens. A tool names what it keeps in `store.js`'s `data-main`, and all of
  its `app.js` goes inside `Tracker.start(function () { … })`, which waits until that's been read.
  A device with a slow clock no longer has its own second edit taken for an older one.
- **2026-12-25**: a change made offline no longer replaces a newer one, a save that's cut short can't
  empty a tab, columns people add to a Sheet are left alone, and a tracker can be open in two
  tabs. See "How saving works". Needs the new `sheet-script.gs` for the Sheet's part.
- **2026-12-23**: the styles are in cascade layers, so about 110 `!important` and every doubled
  class are gone. Tick boxes, the − and + stepper and the "+ New" button are in `tool.css`;
  reading a CSV and dropping a file are in `tracker.js`. A saved page opened on a slow
  connection no longer breaks if its release has been deleted (`sw-core.js`).
  Every tracker's messages look the same, with an Undo that's easy to read; the date picker
  looks the same in pop-ups as on the page. Every deletion asks first, in one shared pop-up
  (`ask` and `askDelete` in `tracker.js`).
  The shared files moved here, from `/assets/js/projects/` and `/assets/css/projects/`.
  Importing (`import.js`), the month calendar (`calendar.js`), and setting up what's saved and
  synced (`saved`, `savedConnection` and `saveRows` in `tracker.js`, `merge` in `sync.js`) are
  shared instead of copied.
  On 2026-12-31, `learn.js` in it began moving a lesson's right answer, which used to be the first button in every guide.
- **2026-12c**: the JavaScript each tracker carried a copy of is in `tracker.js` and `popup.js`
  once. Fixes a fault in four trackers: connecting a new, empty Sheet emptied the device
  (`moveIn` in `sync.js`). Every Export now opens properly in Excel, accents and emoji included.
- **2026-12b**: the CSS the trackers each carried a copy of is in `tool.css` and `popup.css`
  once, and unused rules are gone. Trackers are `class="tool tracker"`, load `popup.css`, and
  their status line is `#sync-status` (it was `#sync`). `.two-col` is gone: `guide.js` lays
  out the Guide and Settings. Clearer variable names in the shared scripts.
- **2026-12**: the first release.
