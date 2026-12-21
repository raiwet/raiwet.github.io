# Shared files for the tools

Each tool (raiwet.ca/cpd-tracker, raiwet.ca/journal, …) lives in its own repo and
loads a few shared files from here, by dated release:

    <link rel="stylesheet" href="/assets/tools/2026-12/tool.css">

| File | What it is |
| --- | --- |
| `tool.css` | The base look: colours, boxes, buttons, tabs, the desktop width |
| `scroll.css` | The scroll bars |
| `popup.css`, `popup.js` | The Guide pop-up, for the simple tools (the trackers carry their own) |
| `look.js` | The two looks: the site's, when a tool is opened from raiwet.ca, or the tool's own |
| `dates.js` | Shows the trackers' date boxes as yyyy-mm-dd, whatever the device prefers |
| `sheet-script.gs` | The Google Apps Script that each tracker's Sheet runs |

## Releases

A tool only uses the release it names, so a change here can only reach the tools on
that release.

- **Small fixes** (something clearly broken or off) go into the current release, and
  every tool on it picks them up.
- **Anything that could change how a tool looks or works** goes in a new folder named
  for the month, like `2027-06/`. Move one tool to it and check it, then the rest
  whenever it suits. Each tool's README says which release it uses.
- **Old releases** can be deleted once no tool uses them.
