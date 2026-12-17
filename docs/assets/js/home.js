// The homepage's byline (the • separated list under your name) and social
// icons. Edit the two lists below; nothing else in this file needs changing.
//
// BYLINE: one line per item, shown in this order. To hide one without
// deleting it, put // at the start of the line.
//   Only the first word is capitalized (plus names like Duolingo).
//   { duolingo: "2022-07-20" } shows your exact Duolingo streak, worked out
//   from the day it started, e.g. "1,610-day Duolingo streak". Each day's
//   count goes up at 3 pm Regina time. If the streak ever breaks, change the
//   date to the new first day.
//
// SOCIAL: one line per link, in the order shown. To hide one, put // at the
// start of the line; remove the // to show it again.
//   me: true    adds rel="me", which some sites use to confirm this page is
//               yours. Mastodon only checks the page's HTML, so when you turn
//               Mastodon on, also uncomment its <link rel="me"> line near the
//               top of index.html.
//   A new site needs an icon in the `icons` list at the bottom (see guides/icons.md).

const byline = [
	"2× uncle",
	"Novice web developer",
	"Geologist",
	"Political junkie",
	{ duolingo: "2022-07-20" },
	"Music connoisseur",
	"Technology enthusiast",
	"Automotive curious",
	"Generally affable person",
];

const social = [
	{ name: "Apple Music", href: "https://music.apple.com/profile/michaelraiwet", icon: "apple-music", me: true },
	{ name: "Bandcamp",    href: "https://bandcamp.com/michaelraiwet", icon: "bandcamp", me: true },
	// { name: "Bluesky",     href: "https://bsky.app/profile/raiwet.ca", icon: "bluesky" },
	// { name: "Facebook",    href: "https://facebook.com/michaelraiwet", icon: "facebook" },
	{ name: "GitHub",      href: "https://github.com/raiwet", icon: "github" },
	// { name: "Instagram",   href: "https://instagram.com/_u/michaelraiwet", icon: "instagram" },
	{ name: "LinkedIn",    href: "https://linkedin.com/in/raiwet", icon: "linkedin" },
	// { name: "Mastodon",    href: "https://saskatchedon.ca/@michael", icon: "mastodon", me: true },
	// { name: "Messenger",   href: "https://m.me/michaelraiwet", icon: "messenger" },
	// { name: "Pixelfed",    href: "https://pixelfed.social/@YOUR-NAME", icon: "pixelfed" },
	// { name: "Threads",     href: "https://threads.net/@michaelraiwet", icon: "threads", me: true },
	{ name: "YouTube",     href: "https://youtube.com/michaelraiwet", icon: "youtube" },
];


// ── Nothing below needs editing (except to add an icon) ──────────

(function () {
	const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

	const icons = {
		'apple-music': '<svg class="fa fa-itunes-note" viewBox="0 0 384 512" aria-hidden="true"><path d="M382 388Q370 429 327 436Q309 440 293 439Q277 437 262 426Q244 410 244 389Q243 368 260 352Q271 341 289 336Q306 331 330 327Q333 326 336 326Q345 325 352 318Q352 318 352 318Q355 316 356 308Q357 300 357 266Q356 233 356 155Q357 139 339 143Q332 144 288 152Q245 161 202 169Q159 177 154 177Q154 178 154 178Q139 179 140 194Q140 276 140 323Q141 373 140 394Q140 416 140 422Q139 429 138 434Q131 461 108 473Q94 480 76 483Q57 486 44 484Q11 476 2 448Q-6 420 15 397Q27 386 44 381Q61 376 85 372Q89 372 92 371Q101 370 107 364Q111 359 112 330Q113 301 113 260Q113 220 112 180Q112 146 112 122Q112 98 113 94Q114 86 120 81Q128 75 133 75Q211 61 258 52Q324 39 345 36Q366 32 366 32Q383 32 384 50Q384 173 384 241Q384 312 384 342Q384 372 383 378Q383 385 382 388Z"/></svg>',
		'bandcamp': '<svg class="fa fa-bandcamp" viewBox="0 0 512 512" aria-hidden="true"><path d="M256 8Q187 9 131 42Q75 75 42 131Q9 187 8 256Q9 325 42 381Q75 437 131 470Q187 503 256 504Q325 503 381 470Q437 437 470 381Q503 325 504 256Q503 187 470 131Q437 75 381 42Q325 9 256 8ZM304 334H123L208 178H389Z"/></svg>',
		'bluesky': '<svg class="fa fa-bluesky" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.202 2.857C7.954 4.922 10.913 9.11 12 11.358c1.087-2.247 4.046-6.436 6.798-8.501C20.783 1.366 24 .213 24 3.883c0 .732-.42 6.156-.667 7.037-.856 3.061-3.978 3.842-6.755 3.37 4.854.826 6.089 3.562 3.422 6.299-5.065 5.196-7.28-1.304-7.847-2.97-.104-.305-.152-.448-.153-.327 0-.121-.05.022-.153.327-.568 1.666-2.782 8.166-7.847 2.97-2.667-2.737-1.432-5.473 3.422-6.3-2.777.473-5.899-.308-6.755-3.369C.42 10.04 0 4.615 0 3.883c0-3.67 3.217-2.517 5.202-1.026"/></svg>',
		'facebook': '<svg class="fa fa-square-facebook" viewBox="0 0 448 512" aria-hidden="true"><path d="M400 32H48Q28 32 14 46Q0 60 0 80V432Q0 452 14 466Q28 480 48 480H185V328H122V256H185V201Q186 155 211 130Q236 105 279 105Q300 105 317 107Q333 109 334 110Q334 110 334 110V171H303Q280 171 271 183Q262 194 263 209V256H332L321 328H263V480H400Q420 480 434 466Q448 452 448 432V80Q448 60 434 46Q420 32 400 32Z"/></svg>',
		'github': '<svg class="fa fa-github" viewBox="0 0 496 512" aria-hidden="true"><path d="M166 397Q165 401 161 401Q155 401 155 397Q156 394 160 394Q165 394 166 397ZM135 393Q134 396 139 398Q144 399 145 396Q146 392 141 391Q136 390 135 393ZM179 391Q174 392 174 396Q175 399 180 399Q185 397 185 394Q184 391 179 391ZM245 8Q138 10 70 78Q2 146 0 252Q1 337 47 401Q93 465 170 491Q188 492 187 479Q187 475 187 464Q187 441 187 418Q185 418 168 420Q150 421 130 416Q110 410 102 388Q102 386 94 372Q86 359 74 351Q72 350 66 343Q59 337 76 336Q77 335 90 340Q103 344 114 362Q132 389 153 389Q175 389 187 383Q191 359 203 349Q159 347 126 327Q93 308 91 238Q91 218 97 205Q102 192 114 180Q112 174 110 156Q108 138 117 112Q135 109 159 123Q184 136 186 139Q186 139 186 139Q216 130 249 130Q281 130 312 139Q312 138 325 130Q337 122 353 116Q369 109 381 112Q390 138 388 156Q386 174 383 180Q395 192 402 205Q409 218 409 238Q408 286 392 309Q375 331 349 339Q323 347 294 349Q310 360 311 395Q311 432 311 461Q311 474 311 479Q310 492 328 491Q404 465 450 401Q495 337 496 252Q495 182 462 127Q428 72 372 40Q315 9 245 8ZM97 353Q95 355 98 358Q101 361 103 359Q105 357 102 354Q100 351 97 353ZM86 345Q86 347 89 349Q92 350 93 348Q94 346 91 344Q88 343 86 345ZM119 380Q117 383 120 387Q124 390 127 388Q128 385 125 381Q121 378 119 380ZM107 366Q105 368 107 372Q110 375 113 374Q115 372 113 368Q110 364 107 366Z"/></svg>',
		'instagram': '<svg class="fa fa-instagram" viewBox="0 0 448 512" aria-hidden="true"><path d="M224 141Q175 142 143 175Q110 207 109 256Q110 305 143 337Q175 370 224 371Q273 370 305 337Q338 305 339 256Q338 207 305 175Q273 142 224 141ZM224 331Q192 330 171 309Q150 288 149 256Q150 224 171 203Q192 182 224 181Q256 182 277 203Q298 224 299 256Q298 288 277 309Q256 330 224 331ZM371 136Q368 161 344 163Q319 161 317 136Q317 125 325 117Q332 110 344 110Q355 110 363 117Q370 125 371 136ZM447 164Q447 109 410 70Q371 33 317 33Q297 32 260 32Q224 32 188 32Q151 32 132 33Q78 33 38 70Q1 109 2 163Q0 183 0 220Q0 256 0 292Q0 328 2 348Q1 403 38 442Q77 479 132 478Q151 479 188 480Q224 480 260 480Q297 479 317 478Q371 479 410 442Q447 403 447 348Q448 328 448 292Q448 256 448 220Q448 183 447 163ZM399 388Q386 418 356 431Q336 438 302 439Q268 440 240 440Q231 440 224 440Q217 440 208 440Q180 440 146 439Q113 438 92 431Q62 418 49 388Q42 367 41 334Q40 300 40 272Q40 263 40 256Q40 249 40 240Q40 212 41 178Q42 144 49 124Q62 94 92 81Q113 74 146 73Q180 71 208 72Q217 72 224 72Q231 72 240 72Q268 72 302 73Q336 74 356 81Q386 94 399 124Q406 144 407 178Q409 212 408 240Q408 249 408 256Q408 263 408 272Q409 300 407 334Q406 368 399 388Z"/></svg>',
		'linkedin': '<svg class="fa fa-linkedin" viewBox="0 0 448 512" aria-hidden="true"><path d="M416 32H32Q18 32 9 41Q0 51 0 64V448Q0 461 9 471Q18 480 32 480H416Q430 480 439 471Q448 461 448 448V64Q448 51 439 41Q430 32 416 32ZM135 416H69V202H136V416ZM102 173Q86 173 75 162Q64 151 64 135Q64 118 75 107Q86 96 102 96Q119 96 129 107Q140 118 141 135Q140 151 129 162Q119 173 102 173ZM384 416H318V312Q319 292 313 274Q308 257 283 255Q258 256 250 272Q243 288 244 310V416H177V202H241V231H242Q248 218 264 208Q280 197 305 197Q354 198 370 226Q386 255 384 299V416Z"/></svg>',
		'mastodon': '<svg class="fa fa-mastodon" viewBox="0 0 448 512" aria-hidden="true"><path d="M433 179Q432 131 416 103Q401 76 386 64Q370 53 369 53Q369 53 369 53Q336 39 280 34Q224 30 168 34Q112 39 79 53Q78 53 62 64Q47 76 32 103Q16 131 15 179Q15 188 15 197Q14 255 19 311Q23 368 46 410Q69 453 121 468Q182 483 224 480Q262 477 283 470Q303 462 303 462Q303 462 303 462L302 425Q301 425 278 430Q256 435 225 435Q193 435 167 426Q141 417 135 381Q134 374 134 367Q195 380 241 379Q288 378 308 374Q311 374 313 374Q356 368 387 346Q418 325 424 301Q431 260 432 221Q433 182 433 179ZM358 304H311V190Q310 165 295 157Q279 148 264 158Q248 168 247 197V260H201V197Q200 168 184 158Q169 148 154 157Q138 165 137 190V304H90Q90 273 90 249Q89 194 92 169Q95 144 109 129Q130 107 161 108Q193 108 212 135L224 155L236 135Q256 108 287 108Q318 107 339 129Q354 144 356 169Q359 194 358 249Q358 272 358 304Z"/></svg>',
		'messenger': '<svg class="fa fa-facebook-messenger" viewBox="0 0 512 512" aria-hidden="true"><path d="M257 8Q149 10 80 76Q10 143 8 249Q8 303 29 348Q49 394 86 427Q91 430 92 437Q93 444 94 463Q94 472 94 485Q95 495 103 501Q112 506 122 502Q137 496 147 491Q167 482 174 480Q180 478 185 480Q263 500 336 477Q408 455 455 396Q502 337 504 249Q502 143 433 76Q364 10 257 8ZM406 193 333 309Q324 322 308 325Q292 328 279 319L221 275Q212 269 203 275L124 335Q116 340 109 334Q103 328 107 319L180 203Q189 190 205 187Q221 184 234 193L292 237Q301 243 310 237L389 178Q397 172 404 178Q410 184 406 193Z"/></svg>',
		'pixelfed': '<svg class="fa fa-pixelfed" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 24C5.3726 24 0 18.6274 0 12S5.3726 0 12 0s12 5.3726 12 12-5.3726 12-12 12m-.9526-9.3802h2.2014c2.0738 0 3.7549-1.6366 3.7549-3.6554S15.3226 7.309 13.2488 7.309h-3.1772c-1.1964 0-2.1663.9442-2.1663 2.1089v8.208z"/></svg>',
		'threads': '<svg class="fa fa-threads" viewBox="0 0 448 512" aria-hidden="true"><path d="M332 236Q333 236 335 237Q336 238 338 239Q382 260 400 300Q412 328 408 367Q404 406 369 443Q318 496 227 496H226Q121 495 66 426Q17 364 16 256Q17 148 66 86Q121 17 226 16H227Q333 17 389 86Q417 120 430 168L389 178Q379 140 357 113Q313 59 227 58Q141 59 98 113Q59 163 58 256Q59 349 98 399Q141 453 227 454Q301 454 340 413Q364 388 367 362Q370 336 362 317Q352 295 330 282Q324 322 305 347Q279 380 232 382Q196 384 168 366Q137 344 134 307Q133 270 158 247Q184 224 229 220Q261 219 289 223Q285 201 274 188Q259 170 228 170H227Q214 170 199 175Q185 181 174 197L139 173Q169 129 227 128H228Q324 131 332 236H331ZM176 305Q177 323 193 332Q210 341 230 340Q250 340 268 326Q285 312 290 267Q270 262 246 262Q239 262 232 263Q200 265 187 277Q174 290 176 304Z"/></svg>',
		'youtube': '<svg class="fa fa-youtube" viewBox="0 0 576 512" aria-hidden="true"><path d="M550 124Q538 87 501 75Q477 70 427 67Q377 65 334 64Q291 64 288 64Q285 64 242 64Q199 65 149 67Q99 70 75 75Q38 87 26 124Q21 147 18 177Q16 208 15 232Q15 255 15 256Q15 258 15 281Q16 305 18 335Q21 366 26 389Q38 426 75 437Q99 442 149 445Q199 447 242 448Q285 448 288 448Q288 448 288 448Q291 448 334 448Q377 447 427 445Q477 442 501 437Q538 426 550 389Q555 366 558 335Q560 305 561 281Q561 258 561 256Q561 255 561 232Q560 208 558 177Q555 147 550 124ZM232 338V175L375 256L232 338Z"/></svg>',
	};

	// Streak length on Regina time. Today's day is added from 3 pm, around when
	// you've usually done that day's lesson (change DONE_BY_HOUR to adjust).
	const DONE_BY_HOUR = 15;
	const streak = start => {
		const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
			timeZone: 'America/Regina', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23',
		}).formatToParts(new Date()).map(p => [p.type, Number(p.value)]));
		const [y, m, d] = start.split('-').map(Number);
		const daysBeforeToday = Math.round((Date.UTC(parts.year, parts.month - 1, parts.day) - Date.UTC(y, m - 1, d)) / 86400000);
		const days = daysBeforeToday + (parts.hour >= DONE_BY_HOUR ? 1 : 0);
		return `${days.toLocaleString('en-CA')}-day Duolingo streak`;
	};

	const list = document.getElementById('byline');
	if (list) {
		list.innerHTML = byline
			.map(item => `<li>${esc(typeof item === 'string' ? item : streak(item.duolingo))}</li>`)
			.join('\n');  // spaces between items, as in plain HTML, so lines wrap between them
	}

	const links = document.getElementById('social');
	if (links) {
		links.innerHTML = social
			.filter(s => icons[s.icon])
			.map(s => `<div class="flex-item"><a href="${esc(s.href)}" target="_blank" rel="${s.me ? 'me ' : ''}noopener" aria-label="${esc(s.name)}">${icons[s.icon]}</a></div>`)
			.join('\n');
	}
})();
