# Icons on raiwet.ca and raiwet.ca/resume

Icons are small SVG drawings written straight into the page, instead of the
Font Awesome icon fonts the sites used before. Pages now load about 18 KB of
icons instead of about 590 KB. They size and colour themselves from the text
around them, so they follow the daily colour scheme automatically.

You can delete the whole `assets/font-awesome` folder from both repos.
Nothing uses it anymore.

## Adding a new icon

1. **Find the icon.**
   - On fontawesome.com: search for it and open its page.
   - Or, in the Font Awesome folder you downloaded (Pro 6.4.2), open
     `svgs/solid/` (or `svgs/brands/` for logos) and find `NAME.svg`.

2. **Copy its SVG code.**
   - On fontawesome.com: click the "SVG" option on the icon's page and copy it.
   - From the downloaded folder: open the `.svg` file in a text editor and
     copy everything.

   It looks something like this:

       <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><!--! Font Awesome Pro 6.4.2 … --><path d="M48 64C21.5 64 …"/></svg>

3. **Tidy the opening tag.** Replace `xmlns="http://www.w3.org/2000/svg"`
   with `class="fa fa-NAME" aria-hidden="true"`, and delete the
   `<!--! Font Awesome … -->` comment (one licence note in each page's
   `<head>` covers every icon):

       <svg class="fa fa-envelope" aria-hidden="true" viewBox="0 0 512 512"><path d="M48 64C21.5 64 …"/></svg>

   Keep the `viewBox` exactly as it was. It sets the icon's shape and width.

4. **Paste it where the icon should appear**, in the same spot the old
   `<i class="fa-solid fa-…"></i>` tags used to go. For example, a new
   button in the top bar of the homepage:

       <div class="flex-item"><a href="…"><svg class="fa fa-envelope" aria-hidden="true" viewBox="0 0 512 512"><path d="…"/></svg>Email</a></div>

That's it: no files to rebuild and nothing to upload except the page.

## Notes
- `aria-hidden="true"` tells screen readers to skip the icon because the text
  next to it says the same thing. For an icon with no text beside it (like
  the social icons), give the link a label instead:
  `<a href="…" aria-label="YouTube">`.
- Bluesky and Pixelfed aren't in Font Awesome 6.4.2, so their icons come
  from Simple Icons (simpleicons.org, free to use, CC0). They're already in
  `home.js`, ready to switch on.

## Social icons on the homepage

The social links and the byline are listed in `assets/js/home.js`. To show
or hide a site, add or remove the `//` at the start of its line. For a new
site, get its SVG as in steps 1–3 above (or from simpleicons.org), add it to
the `icons` list at the bottom of `home.js` as one line in single quotes,
then add a line for the link in the `social` list using that icon's name.

## Icons in the top navigation

The navigation buttons are listed in `assets/js/nav.js`, shared by the
homepage and the playlists page. To give a new button an icon:

1. Get the icon's SVG as in steps 1–3 above.
2. In `nav.js`, add it to the `icons` list as one line, in single quotes:
   `'star': '<svg class="fa fa-star" aria-hidden="true" viewBox="0 0 576 512"><path d="…"/></svg>',`
3. Use that name in the button's line: `{ text: 'Favourites', href: '/favourites/', icon: 'star' },`
