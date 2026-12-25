# Test kit

Shared by every tool's tests, so there's one copy to keep up to date.

- `serve.mjs` serves a tool the way raiwet.ca does: the tool at `/<slug>/`, the shared files from this site.
- `fakesheet.cjs` stands in for Google: it runs the real `sheet-script.gs` against an in-memory spreadsheet.
- `common.mjs` holds the checks every tool shares (opens cleanly and installs, opens its Guide, works offline, no unexplained workarounds in its styles) and the ones every tracker shares (opens cleanly and installs, saves with a second copy, carries a data version, syncs to a Sheet and a second device, saves to a file another computer can share, refuses a file it didn’t make, backup and earlier copies, works offline), plus the helpers.
- `guide.mjs` holds the checks every guide built with `learn-parts.js` shares: every problem has one right answer and a reason for each wrong one, nothing you can play with breaks, lessons are remembered, every example works, and nothing is too wide for a phone.
- `styles.mjs` looks for `!important` and doubled classes with no comment saying why.

A simple tool's `tests/` folder calls `toolTests({ name })`. Each tracker's `tests/` folder calls `trackerTests({...})` with how to add a record there, then adds its own checks. The rules for saving are checked apart from any tool, in `tests/shared`: `node --test tests/shared/*.mjs`. The workflow in `.github/workflows/tools.yml` re-runs them all when anything in `docs/projects/assets/js`, `docs/projects/assets/css` or here changes.

A tool keeps everything for testing in its `tests/` folder: its checks (`<repo-name>.spec.mjs`), `playwright.config.mjs` and `package.json`. The commands run from there.
