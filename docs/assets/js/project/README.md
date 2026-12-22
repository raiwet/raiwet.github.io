# Shared files for the tools

Each tool (raiwet.ca/cpd-tracker, raiwet.ca/journal, …) lives in its own repo and loads
files shared by all of them from the main site: scripts from here, styles from
`/assets/css/project/`.

    <link rel="stylesheet" href="/assets/css/project/tool.css">
    <script src="/assets/js/project/store.js"></script>

## Styles (`/assets/css/project/`)

| File | What it is |
| --- | --- |
| `tool.css` | The base look: colours, boxes, buttons, tabs, the saving choice, the desktop width |
| `scroll.css` | The scroll bars |
| `popup.css` | The Guide pop-up, for the simple tools |

## Scripts (`/assets/js/project/`)

| File | What it is | Used by |
| --- | --- | --- |
| `look.js` | The site's look when a tool is opened from raiwet.ca, or the tool's own | Every tool |
| `remember.js` | After a refresh: the same tab, view and place on the page | Every tool |
| `guide.js` | The Guide: contents on the left, topics on the right | Every tool |
| `install.js`, `sw-core.js` | Works offline, and can be installed as an app | Every tool |
| `popup.js` | The Guide pop-up, for the simple tools | Simple tools |
| `dates.js` | Dates as yyyy-mm-dd, with its own calendar on computers | Tools with dates |
| `choices.js` | Pill buttons that un-pick on a second tap | Where wanted |
| `store.js` | A second copy of what's saved on the device | Trackers |
| `safety.js` | Backups, earlier copies, and warnings when something isn't saved | Trackers |
| `sync.js` | Saving and syncing: a Google Sheet, or a file on this computer | Trackers |
| `sheet-script.gs` | The Google Apps Script each tracker's Sheet runs | Trackers |

## Changing a shared file

A change here reaches every tool at once, so:

- **Small fixes** (something clearly broken or off) go straight in.
- **Anything that could change how a tool looks or works**: make a copy with a new name
  (`sync-2.js`, say), move one tool to it and check it, then the rest. Delete the old one
  once nothing uses it.
- **The tests** re-run every tracker whenever a file in either folder changes
  (`.github/workflows/tools.yml`), so a change that breaks one shows up as a failed run.
