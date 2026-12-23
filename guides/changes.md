# Cleanup notes: raiwet.ca

## December 23, 2026: the tools' shared files move into projects/
- What was in `assets/js/projects/` and `assets/css/projects/` is now in
  `projects/assets/js/` and `projects/assets/css/`, so Projects has its own assets
  folder like each tool does. The Projects page's list (`projects.js`) and its three
  pictures moved in with them.

## December 23, 2026: easier to read
- `--brand` in light mode is a little darker in prairie, coral and aurora, so white
  words on it are easy to read. The logos keep their own colours.

## December 23, 2026: folders
- `assets/vcard` is now `assets/vcf`, named for the file type like the folders beside it.
- Every tool's repo is laid out like this one: `docs/assets/css`, `js`, `png` and `svg`,
  and everything for testing in `tests/`. A tool's picture is `assets/svg/icon.svg`.

## December 17, 2026: hidden wrench link
- The footer's wrench can quietly link somewhere: add `data-wrench-link`
  to a page's `<footer>`. Playlists uses it to reach the import tool. It
  looks and behaves like the other icons, isn't reachable with Tab, and is
  hidden from screen readers like the rest of the icons.
## December 17, 2026: Share moves to the playlists
- Share is no longer in the nav (the line is commented out in `nav.js`, so
  it's easy to bring back). Each playlist page has its own share button
  over the cover instead.
## December 17, 2026: tinted grey text
- The quieter grey text (Current's "updated" line and footnote, Contact's
  intro line, and on Playlists the dates, song counts and artists) now has a
  tint of the day's colour. It's one variable, `--text-muted` in
  `schemes.css`, so every page shares it.
- It's also easier to read than the old grey: at least 4.5:1 contrast in
  every scheme, light and dark (the old light grey was as low as 3.7:1).
## December 17, 2026: Contact page
- New Contact page at raiwet.ca/contact: email (with a Copy address button),
  the contact card download and the QR code, all in one place.
- The nav's Contact, Email and QR buttons became one Contact button, so the
  nav is now Current, Playlists, Dischorus, Resume, Tools, Contact, Share.
- raiwet.ca/qr/ now forwards to the Contact page, so old links still work.
  The QR code itself still points to the contact card file, so printed
  codes are unaffected.
- The QR code is now an SVG (`assets/svg/michael-raiwet-vcard.svg`, 5 KB
  instead of a 28 KB PNG), so it stays sharp at any size and prints cleanly.
  It holds exactly the same contact details as the old PNG, so it scans the
  same as printed copies.
- The Contact page's text is written straight in `contact/index.html`; its
  look is the "Contact page" section of `main.css`; `assets/js/contact.js`
  runs the Copy address button.
## December 17, 2026: Scroll bars
- Every page now leaves room for the scroll bar, so the nav stays put when you
  go between short and long pages.
- Scroll bars are thin and rounded with no arrows, like the playlist import
  tool's. Both are at the end of `assets/css/schemes.css`, which every page
  loads, including the resume, playlists and tools.

## December 17, 2026: Tools
- New "Tools" button in the nav (`assets/js/nav.js`), linking to
  raiwet.ca/tools, which lives in its own repo, `tools`.

## December 17, 2026 cleanup
- Footer: now built by `assets/js/footer.js`, like the nav, with its styles
  in `assets/css/footer.css`, so it's written once for the homepage, Current
  and Playlists. Pages just have
  `<footer class="container" id="site-footer"></footer>`.
- Current page: its styles moved from the top of the page into `main.css`
  (the "Current page" section). Also added the footer and home-screen icon.
- Logo colours: the logo's shapes use classes (`fill-logo-1` to `fill-logo-4`,
  in `schemes.css`) instead of `style=""` on each shape.
- Deleted unused files: the `assets/font-awesome` folder (14 MB, and the
  Pro files shouldn't be public anyway), `assets/js/script.js`,
  `assets/svg/pixel-logo.svg` and `assets/png/mr-logo-twitter.png`.
- Removed the phone number from the commented-out Message button in
  `nav.js` (it was visible in the page source).
- Homepage links to its own files now all start with `/`, like the other pages.
- QR page: added a description and home-screen icon.
- Removed two unused CSS variables (`--icon-space`, `--button-text`) and
  updated comments that listed the wrong pages.

## December 16, 2026 update
- Playlists moved back to its own repo, `playlists` (same address). Its
  guide and change notes are there now.
- Playlist pages: Complete / Favourites is now a "Favourites" switch,
  below the streaming buttons, which light up in each service's own colour on
  hover.
- Playlist import tool: reads YouTube Music exports and any CSV/JSON with
  title and artist columns; picks playlists out of whole-library files.
- The import tool moved to raiwet.ca/playlists/import/ and now builds a whole
  playlist entry: details, links, songs with tappable favourites, and
  800 × 800 artwork. It can also load and update an existing playlist.

## December 15, 2026 update
- Playlists moved into this repo, in the `playlists/` folder (same address,
  raiwet.ca/playlists). Its guide is guides/playlists.md.
- The QR code page moved to raiwet.ca/qr/ ("QR" in the nav).
- New Current page (raiwet.ca/current/), edited in `assets/js/current.js`.
  Linked in the nav before Playlists.
- The nav row now spans the full window width, so when it has to scroll
  sideways nothing is cut off in the middle of the page.
- Dischorus link turned on in the nav (opens dischorus.com in a new tab).
- Icons, bullets, buttons, hovers and pills use the logo's colours
  (`--brand` variables in schemes.css). Visited nav links keep their colour.
- Footer icons and text use the nav buttons' background colour.
- Dark mode pills: text in a brightened lighter logo colour; hovered and
  current pills filled with the darker logo colour, white text.
- New Lagoon scheme (deep teal and sea glass) replaces Canola.
- The byline and social icons now come from `assets/js/home.js`, like the
  nav. The Duolingo streak shows the exact count, going up at 3 pm Regina time daily
  (from 2022-07-20). Byline items are capitalized like sentences.
  Bluesky and Pixelfed icons are included, ready to switch on.
- Nav buttons use a darker shade of the day's colour in light mode (still
  white on hover). Dark mode is unchanged.

## December 13, 2026 update
- The footer wrench turns steel grey on hover (the heart still turns red).
- Resume and Playlists open in the same tab.
- The browser-tab icon (favicon) now matches the day's colours on every page
  (homepage, QR code, resume, playlists). favicon.ico stays as the fallback.
- The QR Code page text stays on one line unless the screen is too narrow.


Nothing looks different: every page was checked against screenshots taken
before the cleanup (phone and desktop, light and dark, two colour schemes).
All commented-out sections (Dischorus link, extra social icons) are kept.

## Fixes
- Added `<!DOCTYPE html>`, `lang="en"` and `<meta charset>`. Without the doctype,
  browsers drew the pages in old "quirks mode". The footer used to rely on that
  to sit at the bottom of the screen; a `min-height` rule now does it properly.
- Share button: the script loaded with `async`, so it could run before the
  button existed and fail. It now loads with `defer`. Where a browser can't
  open a share sheet (most desktops), it copies the link instead.
- Removed a stray `</a>` inside the Share button.
- Removed duplicated link-preview tags (og:url, og:title, og:description,
  og:image were each listed twice; the second set was ignored).
- twitter:creator was "chaelraiwet" with no @; now "@michaelraiwet".
- Email, phone and contact-card links no longer open an empty new tab.
- Footer wheat icon used the "regular" style, which this site doesn't load;
  switched to the solid style, which is what was already being shown.

## Tidying
- Uses Font Awesome's minified stylesheets (smaller downloads).
- The QR page no longer loads the brand-icon stylesheet (it has no brand icons).
- main.css reorganized into labelled sections. Removed unused rules
  (.biog with its test colours, .content, .content-item), invalid values
  (`align-items: top`, `margin-right: 0 0.2rem`, `box-shadow: 0`),
  an old Internet Explorer setting, and repeated transitions.
- Logo SVGs: removed leftover editor attributes and duplicate ids.
- Added labels for screen readers on the icon-only social links, and hid
  decorative icons from them. Added alt text to the QR code image.

## Round 2
- LinkedIn link updated to linkedin.com/in/raiwet (matches the resume).
- Removed all Twitter/X tags and the commented-out Twitter link.
- Link previews: added og:site_name, og:locale and og:image:alt (used by
  iMessage, Facebook, LinkedIn, Threads, Mastodon, Bluesky, Discord, Slack).
- Added a commented-out Mastodon `fediverse:creator` tag, ready to switch on
  with the Mastodon link.
- QR page: "add it into your Contact List" -> "add it to your contacts".

## Round 3: privacy
- Phone ("Message") button commented out, so it's easy to bring back.
- Contact card (assets/vcard/michael-raiwet.vcf): removed phone number and
  birthday.
- QR code (assets/png/michael-raiwet-vcard.png): regenerated with the same
  contact details minus phone number and birthday. Tested: it scans.

## Round 4
- Icons are now inline SVGs instead of Font Awesome fonts: about 18 KB
  instead of about 590 KB per visit, and they look the same. See icons.md
  for adding new ones. The whole assets/font-awesome folder can be deleted.
- Google Analytics removed (script tag and tracking code).
- Contact card and QR code: removed the inactive Michael Raiwet Consulting
  name, email and website, and added your LinkedIn. The QR code is
  regenerated and tested.

## Round 5
- schemes.css: dark-mode colours now apply on screen only, so printed pages
  (like the resume PDF) always use the light version of the day's scheme.

## Round 6
- schemes.css: new --accent-color-shade in every scheme (a deeper shade of
  the accent; a lighter one in dark mode). The resume uses it for its second
  colour, so upload this before the resume update.

## Round 7
- The top navigation now lives in one place: assets/js/nav.js (the buttons)
  and assets/css/nav.css (the look). The homepage and raiwet.ca/playlists both
  use it, so a change there updates both. The QR page uses nav.css too.
- The Share button moved into nav.js and shares whichever page you're on.
  assets/js/script.js is no longer used and can be deleted.

## Tools became Projects (Dec 2026)

- The nav button is now **Projects** (rocket icon), going to raiwet.ca/projects.
- The `tools` repo was renamed `projects`. Its pages are grouped into Personal,
  Work and Tools, at raiwet.ca/projects/personal/, /work/ and /tools/. Old
  raiwet.ca/tools addresses no longer work.

## Projects: one page, one list (December 22, 2026)

- raiwet.ca/projects is one page now. A group is raiwet.ca/projects/?p=work
  (or `personal`, `tools`), the way playlists work. The separate pages for
  each group are gone, and so are their addresses.
- Every group and project is in one list, `assets/js/projects.js`. Projects
  show A to Z by themselves. An Archive group is there, commented out.
- The styles moved from each page into `assets/css/main.css`.
- Deleted: `projects/groups.js`, the `qr/` page that forwarded to Contact, and
  the shared tool files' releases 2026-12 and 2026-12b, which no tool uses.
