# Daily colour schemes for raiwet.ca and raiwet.ca/resume

Twelve colour schemes rotate daily: violet, prairie, ocean, ember, forest, dusk,
coral, graphite, aurora, midnight, clay, lagoon. Everyone sees the same scheme on
a given day, switching at their local midnight. The resume always matches the
main site because both load the same two shared files.

## Upload order
1. raiwet.github.io (this folder) FIRST. Replace/add, keeping the folders:
   - assets/css/schemes.css   NEW: all twelve schemes (the only file to edit for colours)
   - assets/js/scheme.js      NEW: picks today's scheme
   - assets/css/main.css      now uses the scheme colours
   - assets/js/nav.js, assets/css/nav.css   shared top navigation (see guides/changes.md)
   - assets/vcf/…, assets/svg/michael-raiwet-vcard.svg, guides/icons.md
   - index.html, current/ and contact/ load the two shared files; logo is built in so it changes colour
2. resume repo SECOND (from the resume zip):
   - index.html, assets/css/main.css, assets/js/script.js, assets/js/resume.js (new), guides/resume.md, guides/changes.md
   The resume loads /assets/css/schemes.css and /assets/js/scheme.js from the
   main site, so upload the main site first or the resume will lose its colours.

## Previewing a scheme
Add ?scheme=NAME to either address:
  https://raiwet.ca/?scheme=coral
  https://raiwet.ca/resume/?scheme=graphite

## Changing schemes
- Edit colours: assets/css/schemes.css. Each scheme has a light block near the top
  and a dark block in the dark-mode section below.
  The blocks are A to Z, to make one easy to find.
- Change the order the days cycle in: reorder the list in scheme.js. The order of
  the blocks in schemes.css makes no difference.
- Add or remove a scheme: add/remove both of its blocks in schemes.css AND its
  name in the list in scheme.js.
- Turn rotation off: delete the scheme.js line from the pages. Everything falls
  back to violet.

The original logo files are in assets/svg. Link previews use assets/png/mr-logo-og.png.

## Favicon

The little icon in the browser tab is redrawn each day in that scheme's
`--logo-1` and `--logo-2` colours (by `assets/js/scheme.js`), so it follows the
schemes automatically, including any you add. `assets/ico/favicon.ico` is
still used if JavaScript is off, and for the icon a phone saves to its home
screen, which can't change.

## Logo colours in the interface

Most coloured details use the two colours of the logo, through variables at
the bottom of `assets/css/schemes.css`:

- `--brand`: the darker logo colour (`--logo-1`): icons, job titles,
  bullets, lines, buttons, hovers, scroll bars.
- `--brand-soft`: the lighter logo colour (`--logo-2`): the resume's
  timeline boxes.
- `--brand-soft-text`: the lighter colour, used for small text.
- `--brand-ink` / `--brand-soft-ink`: the text colour on top of those.

Where a logo colour is too pale to read on the page (a yellow, for
example), `--brand` is nudged a little darker (lighter in dark mode) just
enough to stay readable, with white words on it too: a contrast of at least
4.5. The tools' tests check every scheme. When you add a scheme, add a block there too:
copy one and set the colours from the new scheme's logo.

