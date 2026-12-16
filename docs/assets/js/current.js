// The Current page (raiwet.ca/current/): what you're up to right now.
//
// HOW TO UPDATE IT
//   1. Change `updated` to today's date.
//   2. Edit the lines in each section. One line = one bullet.
//   3. A section with no lines is hidden automatically, so you only fill in
//      what you have something to say about. (Work starts empty, for example.)
//
// In a line you can use:
//   [link text](https://…)    a link
//   **bold**                  bold, e.g. "**Watching:** Severance"
//   { duolingo: true }        your Duolingo streak, counted the same way as on
//                             the homepage (the start date lives in home.js)
//
// To add, remove or reorder sections, edit the `sections` list. Each needs a
// title, an icon from the list at the bottom, and its lines.

const updated = "2026-12-15";

const sections = [
	{ title: "Life", icon: "house", lines: [
		"[Something from everyday life: a trip, a project at home, being an uncle twice over…]",
	]},
	{ title: "Work", icon: "briefcase", lines: [
		// "Geologist in Regina, Saskatchewan",
	]},
	{ title: "Listening", icon: "headphones", lines: [
		"Finishing my [2026 playlist](/playlists/?p=2026) before the year wraps up",
		"[An album on repeat]",
	]},
	{ title: "Reading", icon: "book-open", lines: [
		"[A book you're reading]",
	]},
	{ title: "Enjoying", icon: "popcorn", lines: [
		"**Watching:** [a show or movie]",
		"**Playing:** [a video game]",
	]},
	{ title: "Learning", icon: "graduation-cap", lines: [
		{ duolingo: true },
		"[Something else you're learning]",
	]},
	{ title: "Making", icon: "hammer", lines: [
		"Launching [Dischorus](https://dischorus.com), a blog for album (and maybe movie) reviews",
		"Rebuilt this website, with a new colour scheme every day",
	]},
];


// ── Nothing below needs editing (except to add an icon) ──────────

(function () {
	const icons = {
		'house': '<svg class="fa" viewBox="0 0 576 512" aria-hidden="true"><path d="M576 256Q575 269 566 278Q557 287 544 288H512L513 448Q512 452 512 456V472Q512 489 500 500Q489 512 472 512H456Q454 512 453 512Q451 512 449 512H416H392Q375 512 364 500Q352 489 352 472V448V384Q352 370 343 361Q334 352 320 352H256Q242 352 233 361Q224 370 224 384V448V472Q224 489 212 500Q201 512 184 512H160H128Q127 512 126 512Q125 512 124 512Q122 512 120 512H104Q87 512 76 500Q64 489 64 472V360Q64 359 64 357V288H32Q18 287 9 278Q0 269 0 256Q0 242 10 232L266 8Q277 -1 288 0Q300 0 309 7L565 232Q577 242 576 256Z"/></svg>',
		'briefcase': '<svg class="fa" viewBox="0 0 512 512" aria-hidden="true"><path d="M184 48H328Q335 49 336 56V96H176V56Q177 49 184 48ZM128 56V96H64Q37 97 19 115Q1 133 0 160V256H192H320H512V160Q511 133 493 115Q475 97 448 96H384V56Q383 32 368 16Q352 1 328 0H184Q160 1 144 16Q129 32 128 56ZM512 288H320V320Q320 334 311 343Q302 352 288 352H224Q210 352 201 343Q192 334 192 320V288H0V416Q1 443 19 461Q37 479 64 480H448Q475 479 493 461Q511 443 512 416V288Z"/></svg>',
		'headphones': '<svg class="fa" viewBox="0 0 512 512" aria-hidden="true"><path d="M256 80Q175 82 118 133Q61 183 50 262Q64 256 80 256Q100 257 114 270Q127 284 128 304V432Q127 452 114 466Q100 479 80 480Q46 479 23 457Q1 434 0 400V384V336V288Q1 216 35 159Q69 101 127 67Q184 33 256 32Q328 33 385 67Q443 101 477 159Q511 216 512 288V336V384V400Q511 434 489 457Q466 479 432 480Q412 479 398 466Q385 452 384 432V304Q385 284 398 270Q412 257 432 256Q448 256 462 262Q451 183 394 133Q337 82 256 80Z"/></svg>',
		'book-open': '<svg class="fa" viewBox="0 0 576 512" aria-hidden="true"><path d="M250 472Q258 474 265 469Q272 465 272 456V79Q272 72 267 68Q252 55 220 44Q188 33 144 32Q106 32 73 40Q40 48 18 56Q1 64 0 84V454Q0 463 8 468Q15 473 24 471Q49 462 81 455Q114 448 144 448Q170 449 200 456Q229 464 250 472ZM326 472Q347 464 376 456Q406 449 432 448Q462 448 495 455Q527 462 552 471Q561 473 568 468Q576 463 576 454V84Q575 64 558 56Q536 48 503 40Q470 32 432 32Q388 33 356 44Q324 55 309 68Q304 72 304 79V456Q304 465 311 469Q318 474 326 472Z"/></svg>',
		'popcorn': '<svg class="fa" viewBox="0 0 448 512" aria-hidden="true"><path d="M32 160Q32 158 32 156Q32 140 42 128Q51 117 66 113Q64 107 64 100Q64 81 77 69Q89 56 108 56Q111 56 114 56Q123 26 156 24Q169 24 179 31Q192 2 224 0Q256 2 269 31Q279 24 292 24Q325 26 334 56Q337 56 340 56Q359 56 371 69Q384 81 384 100Q384 107 382 113Q397 117 406 128Q416 140 416 156Q416 158 416 160H328H120H32ZM28 192H98L128 450Q131 464 146 464Q160 461 160 446L130 192H208V448Q209 463 224 464Q239 463 240 448V192H318L288 446Q288 461 302 464Q317 464 320 450L350 192H420Q432 192 440 200Q448 208 448 220Q448 224 447 228L378 477Q373 493 361 502Q348 512 332 512H117Q100 512 87 502Q75 493 70 477L1 228Q0 224 0 220Q0 208 8 200Q16 192 28 192Z"/></svg>',
		'graduation-cap': '<svg class="fa" viewBox="0 0 640 512" aria-hidden="true"><path d="M320 32Q308 32 296 36L16 137Q1 144 0 160Q1 176 16 183L74 204Q49 243 48 292V320Q45 364 26 401Q16 420 3 438Q-2 445 1 453Q4 461 12 464L76 480Q83 481 89 478Q94 474 96 467Q106 401 94 359Q89 337 80 317V292Q81 246 108 210Q127 187 157 175L314 113Q328 109 335 122Q339 136 326 143L169 204Q150 212 137 226L296 284Q308 288 320 288Q332 288 344 284L624 183Q639 176 640 160Q639 144 624 137L344 36Q332 32 320 32ZM128 408Q130 436 184 457Q238 479 320 480Q402 479 456 457Q510 436 512 408L497 263L355 314Q338 320 320 320Q302 320 286 314L143 263L128 408Z"/></svg>',
		'hammer': '<svg class="fa" viewBox="0 0 576 512" aria-hidden="true"><path d="M414 238Q369 245 334 212L295 174Q272 150 272 118V106L192 62Q184 57 184 47Q185 38 194 33L241 12Q269 0 299 0H317Q374 1 416 39L461 81Q497 118 487 167L503 183L511 175Q528 161 545 175L569 199Q583 216 569 233L481 321Q464 335 447 321L423 297Q409 280 423 263L431 255L414 238ZM27 377 261 183Q266 190 273 197L311 235Q320 244 330 250L135 485Q112 511 76 512Q44 511 22 490Q1 468 0 436Q1 400 27 377Z"/></svg>',
	};

	const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
	// [text](url) and **bold**, nothing else
	const inline = s => esc(s)
		.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, text, url) => {
			const external = /^https?:/.test(url) && !url.includes('raiwet.ca');
			return `<a href="${url}"${external ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
		})
		.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');

	// Duolingo streak from the homepage's settings in home.js (same 3 pm rollover)
	const duolingo = () => {
		const item = typeof byline !== 'undefined' && byline.find(i => i && i.duolingo);
		if (!item) return '';
		const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
			timeZone: 'America/Regina', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23',
		}).formatToParts(new Date()).map(p => [p.type, Number(p.value)]));
		const [y, m, d] = item.duolingo.split('-').map(Number);
		const days = Math.round((Date.UTC(parts.year, parts.month - 1, parts.day) - Date.UTC(y, m - 1, d)) / 86400000) + (parts.hour >= 15 ? 1 : 0);
		return `Duolingo: a ${days.toLocaleString('en-CA')}-day streak and counting`;
	};

	const [y, m, d] = updated.split('-').map(Number);
	document.getElementById('current-updated').textContent =
		new Date(y, m - 1, d).toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' });

	document.getElementById('current-sections').innerHTML = sections
		.map(sec => ({ ...sec, lines: sec.lines.map(l => (l && l.duolingo) ? esc(duolingo()) : inline(l)).filter(Boolean) }))
		.filter(sec => sec.lines.length)
		.map(sec => `
			<section>
				<h2>${icons[sec.icon] || ''}${esc(sec.title)}</h2>
				<ul>${sec.lines.map(l => `<li>${l}</li>`).join('')}</ul>
			</section>`)
		.join('');
})();
