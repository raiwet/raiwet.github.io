// Builds the playlists pages from assets/js/playlists.js.
// No need to edit this file: update playlists.js instead.
//
//   raiwet.ca/playlists/                     the artwork grid (first category)
//   raiwet.ca/playlists/?c=activities        the artwork grid for one category
//   raiwet.ca/playlists/?p=2026              one playlist (complete list)
//   raiwet.ca/playlists/?p=2026&favourites   one playlist (favourites)

(function () {
	const icons = {
		'calendar-days': '<svg class="fa fa-calendar-days" viewBox="0 0 448 512" aria-hidden="true"><path d="M128 0Q142 0 151 9Q160 18 160 32V64H288V32Q288 18 297 9Q306 0 320 0Q334 0 343 9Q352 18 352 32V64H400Q420 65 434 78Q447 92 448 112V160H0V112Q1 92 14 78Q28 65 48 64H96V32Q96 18 105 9Q114 0 128 0ZM0 192H448V464Q447 484 434 498Q420 511 400 512H48Q28 511 14 498Q1 484 0 464V192ZM64 272V304Q65 319 80 320H112Q127 319 128 304V272Q127 257 112 256H80Q65 257 64 272ZM192 272V304Q193 319 208 320H240Q255 319 256 304V272Q255 257 240 256H208Q193 257 192 272ZM336 256Q321 257 320 272V304Q321 319 336 320H368Q383 319 384 304V272Q383 257 368 256H336ZM64 400V432Q65 447 80 448H112Q127 447 128 432V400Q127 385 112 384H80Q65 385 64 400ZM208 384Q193 385 192 400V432Q193 447 208 448H240Q255 447 256 432V400Q255 385 240 384H208ZM320 400V432Q321 447 336 448H368Q383 447 384 432V400Q383 385 368 384H336Q321 385 320 400Z"/></svg>',
		'person-hiking': '<svg class="fa fa-person-hiking" viewBox="0 0 384 512" aria-hidden="true"><path d="M192 48Q193 21 216 6Q240 -6 264 6Q287 21 288 48Q287 75 264 90Q240 102 216 90Q193 75 192 48ZM243 231 224 307 274 357Q288 371 288 391V480Q288 494 279 503Q270 512 256 512Q242 512 233 503Q224 494 224 480V397L150 323Q126 298 133 263L154 179Q161 153 182 140Q204 127 230 133Q260 140 277 165L305 208H336V184Q338 162 360 160Q382 162 384 184V240Q384 240 384 240Q384 240 384 240Q384 240 384 240Q384 240 384 240V488Q382 510 360 512Q338 510 336 488V272H297Q271 271 257 251L243 231ZM81 472 117 334Q122 340 127 346L169 388L143 488Q139 501 128 508Q117 514 104 511Q91 507 84 496Q78 485 81 472ZM137 126 101 267Q95 286 74 284L26 276Q16 274 10 266Q5 257 7 246L32 155Q40 128 61 112Q81 96 109 96H113Q125 96 132 105Q139 114 137 126Z"/></svg>',
		'guitar': '<svg class="fa fa-guitar" viewBox="0 0 512 512" aria-hidden="true"><path d="M465 7Q448 -7 431 7L383 55Q379 59 378 64L362 105L285 182Q250 160 214 160Q178 160 154 184Q137 201 132 223Q129 236 119 245Q109 254 96 255Q57 257 29 284Q-5 319 1 370Q6 421 48 465Q91 506 142 511Q193 517 228 483Q255 455 257 416Q258 403 267 393Q276 383 289 380Q311 375 328 358Q352 334 352 298Q352 262 330 227L407 150L448 134Q453 133 457 129L505 81Q519 64 505 47L465 7ZM208 256Q235 257 250 280Q262 304 250 328Q235 351 208 352Q181 351 166 328Q154 304 166 280Q181 257 208 256Z"/></svg>',
		// YouTube Music logo from Simple Icons (simpleicons.org, CC0)
		'youtube-music': '<svg class="fa fa-youtube-music" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0C5.376 0 0 5.376 0 12s5.376 12 12 12 12-5.376 12-12S18.624 0 12 0zm0 19.104c-3.924 0-7.104-3.18-7.104-7.104S8.076 4.896 12 4.896s7.104 3.18 7.104 7.104-3.18 7.104-7.104 7.104zm0-13.332c-3.432 0-6.228 2.796-6.228 6.228S8.568 18.228 12 18.228s6.228-2.796 6.228-6.228S15.432 5.772 12 5.772zM9.684 15.54V8.46L15.816 12l-6.132 3.54z"/></svg>',
		"list-music": '<svg class="fa fa-list-music" viewBox="0 0 512 512" aria-hidden="true"><path d="M499 6Q512 16 512 32V96Q511 118 490 126L416 151V432Q415 466 383 489Q352 511 304 512Q256 511 225 489Q193 466 192 432Q193 398 225 375Q256 353 304 352Q330 352 352 360V128V64Q353 42 374 34L470 2Q485 -3 499 6ZM32 64H256Q270 64 279 73Q288 82 288 96Q288 110 279 119Q270 128 256 128H32Q18 128 9 119Q0 110 0 96Q0 82 9 73Q18 64 32 64ZM32 192H256Q270 192 279 201Q288 210 288 224Q288 238 279 247Q270 256 256 256H32Q18 256 9 247Q0 238 0 224Q0 210 9 201Q18 192 32 192ZM32 320H128Q142 320 151 329Q160 338 160 352Q160 366 151 375Q142 384 128 384H32Q18 384 9 375Q0 366 0 352Q0 338 9 329Q18 320 32 320Z"/></svg>',
		"chevron-left": '<svg class="fa fa-chevron-left" viewBox="0 0 320 512" aria-hidden="true"><path d="M9 233Q0 243 0 256Q0 269 9 279L201 471Q211 480 224 480Q237 480 247 471Q256 461 256 448Q256 435 247 425L77 256L247 87Q256 77 256 64Q256 51 247 41Q237 32 224 32Q211 32 201 41L9 233Z"/></svg>',
		"heart": '<svg class="fa fa-heart" viewBox="0 0 512 512" aria-hidden="true"><path d="M48 300 228 469Q240 480 256 480Q272 480 284 469L464 300Q511 256 512 191V185Q511 131 478 93Q445 54 393 44Q358 39 325 49Q293 59 268 84L256 96L244 84Q219 59 187 49Q154 39 119 44Q67 54 34 93Q1 131 0 185V191Q1 256 48 300Z"/></svg>',
		"spotify": '<svg class="fa fa-spotify" viewBox="0 0 496 512" aria-hidden="true"><path d="M248 8Q179 9 123 42Q67 75 34 131Q1 187 0 256Q1 325 34 381Q67 437 123 470Q179 503 248 504Q317 503 373 470Q429 437 462 381Q495 325 496 256Q495 187 462 131Q429 75 373 42Q317 9 248 8ZM349 373Q343 373 338 369Q291 342 238 337Q185 333 131 345Q130 345 129 346Q123 347 119 347Q104 346 104 332Q105 317 117 315Q179 301 240 305Q300 310 354 341Q364 345 364 358Q362 372 349 373ZM376 307Q369 307 365 304Q364 303 363 303Q315 275 252 266Q188 257 125 274Q123 274 121 275Q117 276 113 276Q95 275 93 257Q93 241 109 236Q129 230 153 226Q176 223 207 223Q307 223 384 268Q395 275 395 288Q393 306 376 307ZM407 231Q400 231 394 227Q337 195 257 188Q178 180 113 198Q112 198 111 198Q106 200 100 200Q78 198 77 177Q79 156 94 153Q147 137 212 137Q267 137 321 149Q374 161 417 185Q429 191 430 208Q427 230 407 231Z"/></svg>',
		"youtube": '<svg class="fa fa-youtube" viewBox="0 0 576 512" aria-hidden="true"><path d="M550 124Q538 87 501 75Q477 70 427 67Q377 65 334 64Q291 64 288 64Q285 64 242 64Q199 65 149 67Q99 70 75 75Q38 87 26 124Q21 147 18 177Q16 208 15 232Q15 255 15 256Q15 258 15 281Q16 305 18 335Q21 366 26 389Q38 426 75 437Q99 442 149 445Q199 447 242 448Q285 448 288 448Q288 448 288 448Q291 448 334 448Q377 447 427 445Q477 442 501 437Q538 426 550 389Q555 366 558 335Q560 305 561 281Q561 258 561 256Q561 255 561 232Q560 208 558 177Q555 147 550 124ZM232 338V175L375 256L232 338Z"/></svg>',
		"itunes-note": '<svg class="fa fa-itunes-note" viewBox="0 0 384 512" aria-hidden="true"><path d="M382 388Q370 429 327 436Q309 440 293 439Q277 437 262 426Q244 410 244 389Q243 368 260 352Q271 341 289 336Q306 331 330 327Q333 326 336 326Q345 325 352 318Q352 318 352 318Q355 316 356 308Q357 300 357 266Q356 233 356 155Q357 139 339 143Q332 144 288 152Q245 161 202 169Q159 177 154 177Q154 178 154 178Q139 179 140 194Q140 276 140 323Q141 373 140 394Q140 416 140 422Q139 429 138 434Q131 461 108 473Q94 480 76 483Q57 486 44 484Q11 476 2 448Q-6 420 15 397Q27 386 44 381Q61 376 85 372Q89 372 92 371Q101 370 107 364Q111 359 112 330Q113 301 113 260Q113 220 112 180Q112 146 112 122Q112 98 113 94Q114 86 120 81Q128 75 133 75Q211 61 258 52Q324 39 345 36Q366 32 366 32Q383 32 384 50Q384 173 384 241Q384 312 384 342Q384 372 383 378Q383 385 382 388Z"/></svg>',
	};

	const services = [
		{ key: 'apple',   name: 'Apple Music',   icon: 'itunes-note' },
		{ key: 'spotify', name: 'Spotify',       icon: 'spotify' },
		{ key: 'youtube', name: 'YouTube Music', icon: 'youtube-music' },
	];

	const app = document.getElementById('app');
	const params = new URLSearchParams(location.search);

	const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

	const longDate = iso => {
		const [y, m, d] = String(iso).split('-').map(Number);
		if (!y) return '';
		return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' });
	};

	const playlist = playlists.find(p => p.id === params.get('p'));
	if (playlist) showPlaylist(playlist, params.has('favourites') && !!playlist.favourites);
	else showGrid();

	// ── The artwork grid, one category at a time ──
	function showGrid() {
		const cats = (typeof categories !== 'undefined' && categories.length) ? categories : [{ id: '', name: '' }];
		const first = cats[0].id;
		let current = cats.some(c => c.id === params.get('c')) ? params.get('c') : first;

		app.innerHTML = `
			<h1 class="page-title">Playlists</h1>
			${cats.length > 1 ? `<div class="toggle categories" role="group" aria-label="Category">
				${cats.map(c => `<button type="button" class="pill" data-category="${esc(c.id)}">${icons[c.icon] || ''}${esc(c.name)}</button>`).join('')}
			</div>` : ''}
			<div class="grid" id="grid"></div>`;

		const render = id => {
			current = id;
			const list = playlists.filter(p => !first || (p.category || first) === id);
			document.getElementById('grid').innerHTML = list.length ? list.map(p => `
				<a class="tile" href="?p=${encodeURIComponent(p.id)}">
					<img src="${esc(p.artwork)}" alt="" width="800" height="800" loading="lazy">
					<span class="tile-name">${esc(p.title)}</span>
				</a>`).join('') : '<p class="empty">No playlists here yet.</p>';

			app.querySelectorAll('.categories .pill').forEach(b => {
				const on = b.dataset.category === id;
				b.classList.toggle('active', on);
				b.setAttribute('aria-pressed', on);
			});

			// Keep the choice in the address (the first category needs no ?c=)
			const url = new URL(location.href);
			id === first ? url.searchParams.delete('c') : url.searchParams.set('c', id);
			history.replaceState(null, '', url);
		};

		app.querySelectorAll('.categories .pill').forEach(b =>
			b.addEventListener('click', () => render(b.dataset.category)));
		render(current);
	}

	// ── One playlist ──
	function showPlaylist(p, favourites) {
		document.body.classList.add('single-playlist');  // hides the footer
		document.title = `${p.title} • Playlists • Michael Raiwet`;

		const about = String(p.about || '').trim();
		app.innerHTML = `
			<a class="pill back" href="./${p.category && typeof categories !== 'undefined' && categories[0] && p.category !== categories[0].id ? '?c=' + encodeURIComponent(p.category) : ''}">${icons['chevron-left']}All playlists</a>
			<section class="playlist-header">
				<img class="artwork" src="${esc(p.artwork)}" alt="${esc(p.title)} playlist artwork" width="800" height="800">
				<div class="playlist-info">
					<h1>${esc(p.title)}</h1>
					<ul class="dots meta" id="meta"></ul>
					${p.favourites ? `
					<div class="toggle" role="group" aria-label="Which list">
						<button type="button" class="pill" data-view="full">${icons['list-music']}Complete</button>
						<button type="button" class="pill" data-view="favourites">${icons.heart}Favourites</button>
					</div>` : ''}
					<div class="services" id="services"></div>
				</div>
			</section>
			${about ? `<section class="about">${about.split(/\n\s*\n/).map(par => `<p>${esc(par.trim())}</p>`).join('')}</section>` : ''}
			<ol class="tracks" id="tracks"></ol>`;

		const render = fav => {
			const tracks = fav ? p.tracks.filter(t => t[2]) : p.tracks;
			const links = (fav ? p.favourites : p.links) || {};

			document.getElementById('meta').innerHTML =
				(p.updated ? `<li>Updated ${longDate(p.updated)}</li>` : '') +
				`<li>${tracks.length} ${tracks.length === 1 ? 'song' : 'songs'}</li>`;

			document.getElementById('services').innerHTML = services
				.filter(s => links[s.key])
				.map(s => `<a class="pill" href="${esc(links[s.key])}" target="_blank" rel="noopener">${icons[s.icon]}${s.name}</a>`)
				.join('');
			// (Sharing is done with the Share button in the top navigation)

			document.getElementById('tracks').innerHTML = tracks.map(([title, artist, mark]) => `
				<li>
					<span class="track-title">${esc(title)}${mark && !fav && p.favourites ? `<span class="track-fav" title="On the favourites list">${icons.heart}</span>` : ''}</span>
					<span class="track-artist">${esc(artist)}</span>
				</li>`).join('');

			app.querySelectorAll('.toggle .pill').forEach(b => {
				const on = (b.dataset.view === 'favourites') === fav;
				b.classList.toggle('active', on);
				b.setAttribute('aria-pressed', on);
			});

			const url = new URL(location.href);
			fav ? url.searchParams.set('favourites', '') : url.searchParams.delete('favourites');
			history.replaceState(null, '', url.toString().replace('favourites=', 'favourites'));
		};

		app.querySelectorAll('.toggle .pill').forEach(b =>
			b.addEventListener('click', () => render(b.dataset.view === 'favourites')));
		render(favourites);
	}
})();
