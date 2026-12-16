# raiwet.ca/playlists

A grid of playlist artwork, plus a page for each playlist with a Full /
Favourites toggle, links to each music service and a numbered song list.
It uses raiwet.ca's daily colour scheme, so it always matches the homepage
and resume. It lives in the `playlists/` folder of the main site's repo
(raiwet.github.io); file paths below are inside that `playlists/` folder.
This guide lives in the main repo's `_docs/` folder with the other guides.

## Files

| File | What it is |
|---|---|
| `assets/js/playlists.js` | **The only file you normally edit**: every playlist and its songs |
| `artwork/annual/`, `artwork/activities/`, `artwork/genres/` | Square cover images, about 800 × 800 px, JPG or PNG, one folder per category |
| `tools/import.html` | Turns an exported playlist into song lines |
| `assets/js/app.js` | Builds the pages from `playlists.js` (no need to edit) |
| `assets/css/main.css` | The look |
| `index.html` | The page itself |

The top navigation is the main site's (`/assets/js/nav.js`), so changing it
there updates this page too.

Addresses:
- raiwet.ca/playlists shows the grid.
- raiwet.ca/playlists/?p=2026 shows the 2026 playlist.
- raiwet.ca/playlists/?p=2026&favourites opens straight to the favourites.

## Categories

The home page has a pill for each category: Annual, Activities and Genres.
They're the `categories` list at the top of `playlists.js`, where you can
rename, reorder or add one. Each playlist has a `category` line naming one of
them.

- raiwet.ca/playlists opens on the first category, Annual.
- raiwet.ca/playlists/?c=activities opens straight to Activities.
- Favourites are optional for any playlist. Leave out the `favourites` block
  and that playlist simply has no toggle.
- Each category has an icon: Annual has a calendar, Activities a hiker, Genres
  a guitar. To use a different one, get its SVG as described in raiwet.ca's
  icons.md, add it to the `icons` list at the top of `assets/js/app.js` as
  `'name': '<svg …>…</svg>',`, then put that name in the category's `icon`.

## Sharing

Every playlist page has a Share button, which works like the one in the top
navigation. On phones it opens the share sheet; elsewhere it copies the link.
It shares that playlist, opening on Complete or Favourites, whichever was
showing.

## Adding a new playlist

1. Put the cover image in its category's folder, e.g. `artwork/annual/2027.jpg`
   or `artwork/activities/hiking.jpg`. (If you add a new category, make a new
   folder for it the same way.)
2. In `playlists.js`, copy a playlist block, paste it where it should appear
   (playlists show in list order within their category), and change `id`,
   `category`, `title`, `artwork`, `updated` and the `links`.
3. Fill in `tracks` with the import tool (below).
4. Upload the changed files to GitHub. The site updates in a minute or two.

## Updating songs with the import tool

1. **Export the playlist.**
   - **Apple Music (Mac or Windows):** select the playlist, then
     **File → Library → Export Playlist…** and save as a text file.
   - **Spotify:** export it as a CSV with a free tool like Exportify.
   - Or type lines like `Song title - Artist`.
2. Open **raiwet.ca/playlists/tools/import.html**. Load or paste the full
   playlist on the left. If there's a favourites playlist, export it the same
   way and load it on the right.
3. Click **Make song lines**, then **Copy result**.
4. In `playlists.js`, replace everything between `tracks: [` and `],` with
   the result. Update the `updated` date.

The tool runs entirely in your browser; nothing is uploaded anywhere.

## The optional write-up

Each playlist has an `about` line. Leave it as `` about: ``,`` `` (empty
backticks) to hide the section, or write between the backticks:

    about: `What this year sounded like…

    A blank line starts a new paragraph.`,

## Keeping Apple Music, Spotify and YouTube Music in sync

The simplest routine:

1. **Pick one home service**, probably Apple Music, and only ever edit your
   playlists there.
2. **Let a sync service mirror them to Spotify and YouTube Music**:
   Soundiiz, TuneMyMusic or SongShift. Each needs one sync per playlist per
   destination. Only the current year's two playlists (full and favourites)
   usually change, so that's four syncs. Older years can be copied once and
   left alone.
3. **Update the website** with the import tool whenever you've made changes,
   or once a month.

Check each playlist after its first sync. Matching isn't perfect, and the
odd song can end up as a different version or go missing.

## Notes
- The footer (wrench, heart, wheat, maple leaf, "Crafted with Love…") shows on
  the playlists home page only, not on individual playlists.
- The YouTube Music button uses the real YouTube Music logo, from Simple Icons
  (simpleicons.org, free to use, CC0). An Apple Music logo is available there
  too if you'd like to swap the music-note icon later.
- In light mode, the pills' text is a darker shade of the day's colour, matching
  the top navigation (set in `assets/css/main.css` under "Pill buttons").
