// ─────────────────────────────────────────────
// PLAYLISTS: everything on raiwet.ca/playlists comes from this list
// ─────────────────────────────────────────────
// The playlists home page shows one category at a time (picked with the
// pills at the top), in the order listed below. Each playlist also gets its
// own page at raiwet.ca/playlists/?p=ID
//
//   id          short name used in the page address, e.g. "2026"
//   category    which pill it appears under: an id from `categories` below
//   title       name shown on the artwork and the playlist page
//   artwork     image file in the artwork folder, in the sub-folder for its
//               category (e.g. "artwork/annual/2026.jpg"; square, about 800 × 800 px)
//   updated     date the playlist last changed, as "YYYY-MM-DD"
//   links       the full playlist on each service (leave "" to hide a button)
//   favourites  optional: links to the shorter favourites playlists. When this
//               is here, the page shows a Complete / Favourites toggle.
//   about       optional: a short write-up shown above the songs, written
//               between `backticks` so it can span lines. A blank line starts
//               a new paragraph. Leave it as `` to hide it.
//   tracks      one line per song: ["Song title", "Artist"].
//               Add "fav" if the song is also on the favourites playlist:
//               ["Song title", "Artist", "fav"].
//
// The quickest way to fill in tracks is the import tool:
// raiwet.ca/playlists/tools/import.html (see _docs/playlists.md in the main repo).
//
// Song text goes in "double quotes", so apostrophes are fine (Don't Stop).
// If a title contains a double quote, type \" instead. Every entry ends
// with a comma.

// The pills on the playlists home page, in order. The first one is shown
// when someone opens raiwet.ca/playlists. Rename them freely; the id is what
// each playlist's `category` refers to. `icon` is one of the icons listed at
// the top of assets/js/app.js (_docs/playlists.md explains adding another).
const categories = [
	{ id: "annual",     name: "Annual",     icon: "calendar-days" },
	{ id: "activities", name: "Activities", icon: "person-hiking" },
	{ id: "genres",     name: "Genres",     icon: "guitar" },
];

const playlists = [
	{
		id: "2026",
		category: "annual",
		title: "2026",
		artwork: "artwork/annual/2026.jpg",
		updated: "2026-12-01",
		links: {
			apple: "https://music.apple.com/",
			spotify: "https://open.spotify.com/",
			youtube: "https://music.youtube.com/",
		},
		favourites: {
			apple: "",
			spotify: "",
			youtube: "",
		},
		about: ``,
		tracks: [
			["Song title 1", "Artist name"],
			["Song title 2", "Artist name", "fav"],
			["Song title 3", "Artist name"],
			["Song title 4", "Artist name"],
			["Song title 5", "Artist name", "fav"],
			["Song title 6", "Artist name"],
			["Song title 7", "Artist name"],
			["Song title 8", "Artist name"],
			["Song title 9", "Artist name", "fav"],
			["Song title 10", "Artist name"],
			["Song title 11", "Artist name"],
			["Song title 12", "Artist name", "fav"],
			["Song title 13", "Artist name"],
			["Song title 14", "Artist name"],
		],
	},
	{
		id: "2025",
		category: "annual",
		title: "2025",
		artwork: "artwork/annual/2025.jpg",
		updated: "2025-12-01",
		links: {
			apple: "https://music.apple.com/",
			spotify: "https://open.spotify.com/",
			youtube: "https://music.youtube.com/",
		},
		favourites: {
			apple: "",
			spotify: "",
			youtube: "",
		},
		about: `This is an example of the optional write-up. Use it to say what the year sounded like, or leave it empty to hide this section.

A blank line starts a new paragraph.`,
		tracks: [
			["Song title 1", "Artist name", "fav"],
			["Song title 2", "Artist name"],
			["Song title 3", "Artist name"],
			["Song title 4", "Artist name", "fav"],
			["Song title 5", "Artist name"],
			["Song title 6", "Artist name"],
			["Song title 7", "Artist name", "fav"],
			["Song title 8", "Artist name", "fav"],
			["Song title 9", "Artist name"],
			["Song title 10", "Artist name"],
			["Song title 11", "Artist name"],
			["Song title 12", "Artist name"],
			["Song title 13", "Artist name", "fav"],
			["Song title 14", "Artist name"],
			["Song title 15", "Artist name"],
			["Song title 16", "Artist name"],
			["Song title 17", "Artist name", "fav"],
			["Song title 18", "Artist name"],
		],
	},
	{
		id: "2024",
		category: "annual",
		title: "2024",
		artwork: "artwork/annual/2024.jpg",
		updated: "2024-12-01",
		links: {
			apple: "https://music.apple.com/",
			spotify: "https://open.spotify.com/",
			youtube: "https://music.youtube.com/",
		},
		favourites: {
			apple: "",
			spotify: "",
			youtube: "",
		},
		about: ``,
		tracks: [
			["Song title 1", "Artist name"],
			["Song title 2", "Artist name"],
			["Song title 3", "Artist name", "fav"],
			["Song title 4", "Artist name"],
			["Song title 5", "Artist name"],
			["Song title 6", "Artist name", "fav"],
			["Song title 7", "Artist name"],
			["Song title 8", "Artist name"],
			["Song title 9", "Artist name"],
			["Song title 10", "Artist name", "fav"],
			["Song title 11", "Artist name"],
			["Song title 12", "Artist name"],
		],
	},
	{
		id: "2023",
		category: "annual",
		title: "2023",
		artwork: "artwork/annual/2023.jpg",
		updated: "2023-12-01",
		links: {
			apple: "https://music.apple.com/",
			spotify: "https://open.spotify.com/",
			youtube: "https://music.youtube.com/",
		},
		about: ``,
		tracks: [
			["Song title 1", "Artist name"],
			["Song title 2", "Artist name"],
			["Song title 3", "Artist name"],
			["Song title 4", "Artist name"],
			["Song title 5", "Artist name"],
			["Song title 6", "Artist name"],
			["Song title 7", "Artist name"],
			["Song title 8", "Artist name"],
			["Song title 9", "Artist name"],
			["Song title 10", "Artist name"],
		],
	},
	{
		id: "road-trip",
		category: "activities",
		title: "Road Trip",
		artwork: "artwork/activities/road-trip.jpg",
		updated: "2026-11-15",
		links: {
			apple: "https://music.apple.com/",
			spotify: "https://open.spotify.com/",
			youtube: "https://music.youtube.com/",
		},
		about: ``,
		tracks: [
			["Song title 1", "Artist name"],
			["Song title 2", "Artist name"],
			["Song title 3", "Artist name"],
			["Song title 4", "Artist name"],
			["Song title 5", "Artist name"],
			["Song title 6", "Artist name"],
			["Song title 7", "Artist name"],
			["Song title 8", "Artist name"],
			["Song title 9", "Artist name"],
			["Song title 10", "Artist name"],
			["Song title 11", "Artist name"],
			["Song title 12", "Artist name"],
			["Song title 13", "Artist name"],
			["Song title 14", "Artist name"],
			["Song title 15", "Artist name"],
			["Song title 16", "Artist name"],
		],
	},
	{
		id: "focus",
		category: "activities",
		title: "Focus",
		artwork: "artwork/activities/focus.jpg",
		updated: "2026-11-15",
		links: {
			apple: "https://music.apple.com/",
			spotify: "https://open.spotify.com/",
			youtube: "https://music.youtube.com/",
		},
		about: ``,
		tracks: [
			["Song title 1", "Artist name"],
			["Song title 2", "Artist name"],
			["Song title 3", "Artist name"],
			["Song title 4", "Artist name"],
			["Song title 5", "Artist name"],
			["Song title 6", "Artist name"],
			["Song title 7", "Artist name"],
			["Song title 8", "Artist name"],
			["Song title 9", "Artist name"],
			["Song title 10", "Artist name"],
			["Song title 11", "Artist name"],
			["Song title 12", "Artist name"],
		],
	},
	{
		id: "workout",
		category: "activities",
		title: "Workout",
		artwork: "artwork/activities/workout.jpg",
		updated: "2026-11-15",
		links: {
			apple: "https://music.apple.com/",
			spotify: "https://open.spotify.com/",
			youtube: "https://music.youtube.com/",
		},
		about: ``,
		tracks: [
			["Song title 1", "Artist name"],
			["Song title 2", "Artist name"],
			["Song title 3", "Artist name"],
			["Song title 4", "Artist name"],
			["Song title 5", "Artist name"],
			["Song title 6", "Artist name"],
			["Song title 7", "Artist name"],
			["Song title 8", "Artist name"],
			["Song title 9", "Artist name"],
			["Song title 10", "Artist name"],
			["Song title 11", "Artist name"],
			["Song title 12", "Artist name"],
			["Song title 13", "Artist name"],
			["Song title 14", "Artist name"],
		],
	},
	{
		id: "indie-rock",
		category: "genres",
		title: "Indie Rock",
		artwork: "artwork/genres/indie-rock.jpg",
		updated: "2026-11-15",
		links: {
			apple: "https://music.apple.com/",
			spotify: "https://open.spotify.com/",
			youtube: "https://music.youtube.com/",
		},
		about: ``,
		tracks: [
			["Song title 1", "Artist name"],
			["Song title 2", "Artist name"],
			["Song title 3", "Artist name"],
			["Song title 4", "Artist name"],
			["Song title 5", "Artist name"],
			["Song title 6", "Artist name"],
			["Song title 7", "Artist name"],
			["Song title 8", "Artist name"],
			["Song title 9", "Artist name"],
			["Song title 10", "Artist name"],
			["Song title 11", "Artist name"],
			["Song title 12", "Artist name"],
			["Song title 13", "Artist name"],
			["Song title 14", "Artist name"],
			["Song title 15", "Artist name"],
		],
	},
	{
		id: "jazz",
		category: "genres",
		title: "Jazz",
		artwork: "artwork/genres/jazz.jpg",
		updated: "2026-11-15",
		links: {
			apple: "https://music.apple.com/",
			spotify: "https://open.spotify.com/",
			youtube: "https://music.youtube.com/",
		},
		about: ``,
		tracks: [
			["Song title 1", "Artist name"],
			["Song title 2", "Artist name"],
			["Song title 3", "Artist name"],
			["Song title 4", "Artist name"],
			["Song title 5", "Artist name"],
			["Song title 6", "Artist name"],
			["Song title 7", "Artist name"],
			["Song title 8", "Artist name"],
			["Song title 9", "Artist name"],
			["Song title 10", "Artist name"],
			["Song title 11", "Artist name"],
		],
	},
];
