# Test kit

Shared by every tracker's tests, so there's one copy to keep up to date.

- `serve.mjs` serves a tool the way raiwet.ca does: the tool at `/<slug>/`, the shared files from this site.
- `fakesheet.cjs` stands in for Google: it runs the real `sheet-script.gs` against an in-memory spreadsheet.
- `common.mjs` holds the checks every tracker shares (opens cleanly and installs, saves with a second copy, carries a data version, syncs to a Sheet and a second device, saves to a file another computer can share, refuses a file it didn’t make, backup and earlier copies, works offline), plus the helpers.

Each tracker's `tests/` folder calls `trackerTests({...})` with how to add a record there, then adds its own checks. The workflow in `.github/workflows/tools.yml` re-runs them all when anything in `docs/assets/js/projects`, `docs/assets/css/projects` or here changes.
