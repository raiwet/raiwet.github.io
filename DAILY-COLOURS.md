# Daily colour schemes for raiwet.ca and raiwet.ca/resume

Twelve colour schemes rotate daily: violet, prairie, ocean, ember, forest, dusk,
coral, graphite, canola, midnight, clay, aurora. Everyone sees the same scheme on
a given day, switching at their local midnight. The resume always matches the
main site because both load the same two shared files.

## Upload order
1. raiwet.github.io (this folder) FIRST. Replace/add, keeping the folders:
   - assets/css/schemes.css   NEW: all twelve schemes (the only file to edit for colours)
   - assets/js/scheme.js      NEW: picks today's scheme
   - assets/css/main.css      now uses the scheme colours
   - assets/js/nav.js, assets/css/nav.css   shared top navigation (see CHANGES.md)
   - assets/vcard/…, assets/png/michael-raiwet-vcard.png, ICONS.md
   - index.html, qr-code.html load the two shared files; logo is built in so it changes colour
2. resume repo SECOND (from the resume zip):
   - index.html, assets/css/main.css, assets/js/script.js, assets/js/resume.js (new), RESUME-GUIDE.md, CHANGES.md
   The resume loads /assets/css/schemes.css and /assets/js/scheme.js from the
   main site, so upload the main site first or the resume will lose its colours.

## Previewing a scheme
Add ?scheme=NAME to either address:
  https://raiwet.ca/?scheme=coral
  https://raiwet.ca/resume/?scheme=graphite

## Changing schemes
- Edit colours: assets/css/schemes.css. Each scheme has a light block near the top
  and a dark block in the dark-mode section below.
- Add or remove a scheme: add/remove both of its blocks in schemes.css AND its
  name in the list in scheme.js.
- Turn rotation off: delete the scheme.js line from the pages. Everything falls
  back to violet.

The original logo files in assets/svg are untouched (still used for link previews).

## Favicon

The little icon in the browser tab is redrawn each day in that scheme's
`--logo-1` and `--logo-2` colours (by `assets/js/scheme.js`), so it follows the
schemes automatically, including any you add. `assets/ico/favicon.ico` is
still used if JavaScript is off, and for the icon a phone saves to its home
screen, which can't change.

