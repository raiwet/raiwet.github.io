# Compare

Shows whether a clean-up changed anything you can see. It opens an old and a new version of
each tool in the same browser, takes both through the same screens, and compares the pictures.
No pictures are kept, so there's nothing to update when you change a tool on purpose.

**From GitHub:** Actions → Compare tools → Run workflow. Give it a date (or leave it at
yesterday) and it compares every tool as it was then with how it is now. A red cross means
something looks different; the pictures are in the run's `differences` download.

**On a computer:** put the old repos in one folder and the new ones in another, then
`npm install` here and `node compare.mjs <old folder> <new folder> [tool …]`.

- `screens.mjs` lists the screens for each tool. Add a line for a new tool or screen.
- `compare.mjs` does the comparing. On every screen it also points at the buttons, moves to
  them with the keyboard and greys them out. It checks that what's saved is the same, too.
