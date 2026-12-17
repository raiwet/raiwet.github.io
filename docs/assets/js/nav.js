// ─────────────────────────────────────────────
// Site navigation: the row of buttons at the top of raiwet.ca, Current,
// raiwet.ca/playlists, raiwet.ca/tools and raiwet.ca/resume. Edit the list below once and
// every page updates.
// ─────────────────────────────────────────────
//
//   text     the button label
//   href     where it goes. Start with / for pages on this site.
//   icon     an icon name from the icons list further down
//   newTab   true = open in a new tab
//
// To hide a button, put // at the start of its line (like
// Message below). Remove the // to bring it back.
//
// A page shows the small logo at the left by using
// <nav class="nav" id="site-nav" data-logo></nav>

const navLinks = [
	{ text: 'Current',   href: '/current/', icon: 'clock' },
	{ text: 'Playlists', href: '/playlists/', icon: 'list-music' },
	{ text: 'Dischorus', href: 'https://dischorus.com', icon: 'compact-disc', newTab: true },
	{ text: 'Contact',   href: '/assets/vcard/michael-raiwet.vcf', icon: 'address-card' },
	{ text: 'Email',     href: 'mailto:michael@raiwet.ca', icon: 'envelope' },
	// { text: 'Message', href: 'tel:PHONE-NUMBER', icon: 'phone' },
	{ text: 'QR',        href: '/qr/', icon: 'qrcode' },
	{ text: 'Resume',    href: '/resume/', icon: 'memo' },
	{ text: 'Tools',     href: '/tools/', icon: 'wrench' },
	{ text: 'Share',     share: true, icon: 'share' },
];


// ── Builds the navigation (no need to edit below) ──

(function () {
	const icons = {
		'list-music': '<svg class="fa fa-list-music" viewBox="0 0 512 512" aria-hidden="true"><path d="M499 6Q512 16 512 32V96Q511 118 490 126L416 151V432Q415 466 383 489Q352 511 304 512Q256 511 225 489Q193 466 192 432Q193 398 225 375Q256 353 304 352Q330 352 352 360V128V64Q353 42 374 34L470 2Q485 -3 499 6ZM32 64H256Q270 64 279 73Q288 82 288 96Q288 110 279 119Q270 128 256 128H32Q18 128 9 119Q0 110 0 96Q0 82 9 73Q18 64 32 64ZM32 192H256Q270 192 279 201Q288 210 288 224Q288 238 279 247Q270 256 256 256H32Q18 256 9 247Q0 238 0 224Q0 210 9 201Q18 192 32 192ZM32 320H128Q142 320 151 329Q160 338 160 352Q160 366 151 375Q142 384 128 384H32Q18 384 9 375Q0 366 0 352Q0 338 9 329Q18 320 32 320Z"/></svg>',
		'address-card': '<svg class="fa fa-address-card" viewBox="0 0 576 512" aria-hidden="true"><path d="M64 32Q37 33 19 51Q1 69 0 96V416Q1 443 19 461Q37 479 64 480H512Q539 479 557 461Q575 443 576 416V96Q575 69 557 51Q539 33 512 32H64ZM144 288H208Q242 289 265 311Q287 334 288 368Q287 383 272 384H80Q65 383 64 368Q65 334 87 311Q110 289 144 288ZM112 192Q113 156 144 137Q176 119 208 137Q239 156 240 192Q239 228 208 247Q176 265 144 247Q113 228 112 192ZM368 160H496Q511 161 512 176Q511 191 496 192H368Q353 191 352 176Q353 161 368 160ZM368 224H496Q511 225 512 240Q511 255 496 256H368Q353 255 352 240Q353 225 368 224ZM368 288H496Q511 289 512 304Q511 319 496 320H368Q353 319 352 304Q353 289 368 288Z"/></svg>',
		'clock': '<svg class="fa fa-clock" viewBox="0 0 512 512" aria-hidden="true"><path d="M256 0Q326 1 384 34Q442 68 478 128Q512 189 512 256Q512 323 478 384Q442 444 384 478Q326 511 256 512Q186 511 128 478Q70 444 34 384Q0 323 0 256Q0 189 34 128Q70 68 128 34Q186 1 256 0ZM232 120V256Q232 269 243 276L339 340Q358 351 372 333Q383 314 365 300L280 243V120Q278 98 256 96Q234 98 232 120Z"/></svg>',
		'compact-disc': '<svg class="fa fa-compact-disc" viewBox="0 0 512 512" aria-hidden="true"><path d="M0 256Q1 186 34 128Q68 70 128 34Q189 0 256 0Q323 0 384 34Q444 70 478 128Q511 186 512 256Q511 326 478 384Q444 442 384 478Q323 512 256 512Q189 512 128 478Q68 442 34 384Q1 326 0 256ZM256 288Q242 288 233 279Q224 270 224 256Q224 242 233 233Q242 224 256 224Q270 224 279 233Q288 242 288 256Q288 270 279 279Q270 288 256 288ZM160 256Q160 282 173 304Q186 326 208 339Q231 352 256 352Q281 352 304 339Q326 326 339 304Q352 282 352 256Q352 230 339 208Q326 186 304 173Q281 160 256 160Q231 160 208 173Q186 186 173 208Q160 230 160 256ZM96 240Q98 185 141 141Q185 98 240 96Q255 95 256 80Q255 65 240 64Q206 64 174 79Q143 94 119 119Q94 143 79 174Q64 206 64 240Q65 255 80 256Q95 255 96 240Z"/></svg>',
		'envelope': '<svg class="fa fa-envelope" viewBox="0 0 512 512" aria-hidden="true"><path d="M48 64Q28 65 14 78Q1 92 0 112Q1 136 19 150L237 314Q256 326 275 314L493 150Q511 136 512 112Q511 92 498 78Q484 65 464 64H48ZM0 176V384Q1 411 19 429Q37 447 64 448H448Q475 447 493 429Q511 411 512 384V176L294 339Q277 352 256 352Q235 352 218 339L0 176Z"/></svg>',
		'phone': '<svg class="fa fa-phone" viewBox="0 0 512 512" aria-hidden="true"><path d="M165 25Q159 10 146 4Q132 -2 117 1L29 25Q2 35 0 64Q1 189 61 290Q121 391 222 451Q323 511 448 512Q477 510 487 483L511 395Q514 380 508 366Q502 353 487 347L391 307Q364 298 345 319L305 368Q252 343 210 302Q169 260 144 207L193 167Q214 148 205 121L165 25Z"/></svg>',
		'qrcode': '<svg class="fa fa-qrcode" viewBox="0 0 448 512" aria-hidden="true"><path d="M0 80Q1 60 14 46Q28 33 48 32H144Q164 33 178 46Q191 60 192 80V176Q191 196 178 210Q164 223 144 224H48Q28 223 14 210Q1 196 0 176V80ZM64 96V160H128V96H64ZM0 336Q1 316 14 302Q28 289 48 288H144Q164 289 178 302Q191 316 192 336V432Q191 452 178 466Q164 479 144 480H48Q28 479 14 466Q1 452 0 432V336ZM64 352V416H128V352H64ZM304 32H400Q420 33 434 46Q447 60 448 80V176Q447 196 434 210Q420 223 400 224H304Q284 223 270 210Q257 196 256 176V80Q257 60 270 46Q284 33 304 32ZM384 96H320V160H384V96ZM256 304Q257 289 272 288H336Q351 289 352 304Q353 319 368 320H400Q415 319 416 304Q417 289 432 288Q447 289 448 304V400Q447 415 432 416H368Q353 415 352 400Q351 385 336 384Q321 385 320 400V464Q319 479 304 480H272Q257 479 256 464V304ZM368 480Q353 479 352 464Q353 449 368 448Q383 449 384 464Q383 479 368 480ZM432 480Q417 479 416 464Q417 449 432 448Q447 449 448 464Q447 479 432 480Z"/></svg>',
		'memo': '<svg class="fa fa-memo" viewBox="0 0 384 512" aria-hidden="true"><path d="M0 64Q1 37 19 19Q37 1 64 0H320Q347 1 365 19Q383 37 384 64V448Q383 475 365 493Q347 511 320 512H64Q37 511 19 493Q1 475 0 448V64ZM64 144Q65 159 80 160H304Q319 159 320 144Q319 129 304 128H80Q65 129 64 144ZM80 224Q65 225 64 240Q65 255 80 256H304Q319 255 320 240Q319 225 304 224H80ZM80 320Q65 321 64 336Q65 351 80 352H208Q223 351 224 336Q223 321 208 320H80Z"/></svg>',
		'share': '<svg class="fa fa-share" viewBox="0 0 512 512" aria-hidden="true"><path d="M307 35Q289 44 288 64V128H176Q101 130 52 180Q2 229 0 304Q1 360 22 397Q42 434 66 454Q90 473 100 478Q104 480 108 480Q126 478 128 460Q127 449 118 441Q111 434 104 420Q97 407 96 384Q97 343 124 316Q151 289 192 288H288V352Q289 372 307 381Q326 389 341 376L501 232Q512 222 512 208Q512 194 501 184L341 40Q326 27 307 35Z"/></svg>',
		'wrench': '<svg class="fa fa-wrench" viewBox="0 0 512 512" aria-hidden="true"><path d="M352 320Q420 318 465 273Q510 228 512 160Q512 137 506 116Q503 108 495 106Q488 105 482 111L405 187Q400 192 393 192H336Q321 191 320 176V119Q320 112 325 107L402 30Q407 24 406 17Q404 9 396 6Q375 0 352 0Q284 2 239 47Q194 92 192 160Q192 189 202 215L20 396Q0 416 0 444Q1 473 20 492Q39 511 68 512Q96 512 116 492L298 311Q323 320 352 320ZM80 408Q102 410 104 432Q102 454 80 456Q58 454 56 432Q58 410 80 408Z"/></svg>',
	};

	const logo = '<svg class="nav-logo-svg" aria-hidden="true" viewBox="0 0 800 278" xmlns="http://www.w3.org/2000/svg" fill-rule="evenodd" clip-rule="evenodd"><g transform="matrix(2.00992,1.1244e-31,1.1244e-31,2.00992,353.117,-399.886)"><g transform="matrix(2.92558e-16,1.03276,-1.03276,2.92558e-16,484.115,99.0637)"><g transform="matrix(1,0,0,0.919082,0,190.029)"><path d="M201.133,74.589C206.261,69.462 213.689,68.118 220.065,71.165C226.442,74.211 230.559,81.071 230.559,88.648C230.559,120.827 230.559,163.102 230.559,187.238C230.559,192.302 228.71,197.159 225.419,200.74C222.128,204.321 217.664,206.333 213.009,206.333L114.42,206.333C107.187,206.333 100.695,201.504 98.068,194.172C95.442,186.839 97.219,178.504 102.544,173.179C131.552,144.171 173.289,102.433 201.133,74.589Z" class="fill-logo-3"/></g><g transform="matrix(-1,1.47911e-31,0,0.919082,327.343,190.029)"><path d="M201.133,74.589C206.261,69.462 213.689,68.118 220.065,71.165C226.442,74.211 230.559,81.071 230.559,88.648C230.559,120.827 230.559,163.102 230.559,187.238C230.559,192.302 228.71,197.159 225.419,200.74C222.128,204.321 217.664,206.333 213.009,206.333L114.42,206.333C107.187,206.333 100.695,201.504 98.068,194.172C95.442,186.839 97.219,178.504 102.544,173.179C131.552,144.171 173.289,102.433 201.133,74.589Z" class="fill-logo-4"/></g></g><g transform="matrix(1.09092,-5.73724e-32,-4.69029e-32,0.983324,-264.258,134.285)"><g transform="matrix(1,0,0,1,76.1883,0)"><path d="M134.628,75.857C137.721,69.67 143.597,65.832 149.975,65.832C156.352,65.832 162.228,69.67 165.321,75.857C179.941,105.097 201.784,148.783 216.102,177.418C219.117,183.449 219.032,190.799 215.878,196.742C212.724,202.684 206.971,206.333 200.755,206.333L69.39,206.333C69.39,206.333 111.247,122.619 134.628,75.857Z" class="fill-logo-3"/></g><path d="M134.628,75.857C137.721,69.67 143.597,65.832 149.975,65.832C156.352,65.832 162.228,69.67 165.321,75.857C179.941,105.097 201.784,148.783 216.102,177.418C219.117,183.449 219.032,190.799 215.878,196.742C212.724,202.684 206.971,206.333 200.755,206.333L99.194,206.333C92.978,206.333 87.226,202.684 84.072,196.742C80.917,190.799 80.832,183.449 83.848,177.418C98.165,148.783 120.008,105.097 134.628,75.857Z" class="fill-logo-4"/></g></g><g transform="matrix(2.00992,1.1244e-31,1.1244e-31,2.00992,353.117,-399.886)"><g transform="matrix(2.92558e-16,1.03276,-1.03276,2.92558e-16,484.115,99.0637)"><g transform="matrix(2.99229e-16,-1.05631,0.952129,2.69716e-16,34.1038,644.153)"><path d="M134.628,75.857C137.721,69.67 143.597,65.832 149.975,65.832C156.352,65.832 162.228,69.67 165.321,75.857C179.941,105.097 201.784,148.783 216.102,177.418C219.117,183.449 219.032,190.799 215.878,196.742C212.724,202.684 206.971,206.333 200.755,206.333L69.39,206.333C69.39,206.333 111.247,122.619 134.628,75.857Z" class="fill-logo-1"/></g><g transform="matrix(1,0,0,0.919082,0,190.029)"><path d="M201.133,74.589C206.261,69.462 213.689,68.118 220.065,71.165C226.442,74.211 230.559,81.071 230.559,88.648C230.559,120.827 230.559,163.102 230.559,187.238C230.559,192.302 228.71,197.159 225.419,200.74C222.128,204.321 217.664,206.333 213.009,206.333L114.42,206.333C107.187,206.333 100.695,201.504 98.068,194.172C95.442,186.839 97.219,178.504 102.544,173.179C131.552,144.171 173.289,102.433 201.133,74.589Z" class="fill-logo-1"/></g></g><g transform="matrix(1.09092,-5.73724e-32,-4.69029e-32,0.983324,-264.258,134.285)"><g transform="matrix(-2.68175e-16,-1.05028,-0.870084,2.73445e-16,506.102,307.983)"><path d="M201.133,74.589C206.261,69.462 213.689,68.118 220.065,71.165C226.442,74.211 230.559,81.071 230.559,88.648C230.559,120.827 230.559,163.102 230.559,187.238C230.559,192.302 228.71,197.159 225.419,200.74C222.128,204.321 217.664,206.333 213.009,206.333L114.42,206.333C107.187,206.333 100.695,201.504 98.068,194.172C95.442,186.839 97.219,178.504 102.544,173.179C131.552,144.171 173.289,102.433 201.133,74.589Z" class="fill-logo-2"/></g><path d="M134.628,75.857C137.721,69.67 143.597,65.832 149.975,65.832C156.352,65.832 162.228,69.67 165.321,75.857C179.941,105.097 201.784,148.783 216.102,177.418C219.117,183.449 219.032,190.799 215.878,196.742C212.724,202.684 206.971,206.333 200.755,206.333L99.194,206.333C92.978,206.333 87.226,202.684 84.072,196.742C80.917,190.799 80.832,183.449 83.848,177.418C98.165,148.783 120.008,105.097 134.628,75.857Z" class="fill-logo-2"/></g></g></svg>';

	const nav = document.getElementById('site-nav');
	if (!nav) return;

	// The current section (e.g. /playlists/) opens in the same tab and is marked as current
	const here = location.pathname;
	const isCurrent = href => href.startsWith('/') && href.length > 1 && href.endsWith('/') && here.startsWith(href);

	const items = navLinks.map(link => {
		const icon = icons[link.icon] || '';
		if (link.share) {
			return `<div class="flex-item"><button type="button" class="share-button">${icon}${link.text}</button></div>`;
		}
		const current = isCurrent(link.href);
		const attrs = current ? ' aria-current="page"' : (link.newTab ? ' target="_blank"' : '');
		return `<div class="flex-item"><a href="${link.href}"${attrs}>${icon}${link.text}</a></div>`;
	});

	if (nav.hasAttribute('data-logo')) {
		items.unshift(`<div class="flex-item nav-logo"><a href="/" aria-label="Michael Raiwet: home">${logo}</a></div>`);
	}

	nav.innerHTML = `<div class="nav-bar bio">${items.join('')}</div>`;

	// Centred when everything fits; left-aligned (and scrollable) when it doesn't.
	// Re-checked whenever the window or the row changes size.
	const bar = nav.querySelector('.nav-bar');
	const fit = () => bar.classList.toggle('overflowing', bar.scrollWidth > bar.clientWidth + 1);
	new ResizeObserver(fit).observe(bar);
	window.addEventListener('resize', fit);
	if (document.fonts) document.fonts.ready.then(fit);
	fit();

	// Share button: the phone's share sheet, or copy the link where that isn't available
	const share = nav.querySelector('.share-button');
	if (share) {
		share.addEventListener('click', async () => {
			const url = new URL(location.href);
			url.searchParams.delete('scheme');
			const data = { title: document.title, url: url.toString().replace(/=(?=&|$)/g, '') };  // ?favourites= → ?favourites
			try {
				if (navigator.share) {
					await navigator.share(data);
				} else {
					await navigator.clipboard.writeText(data.url);
					share.lastChild.textContent = 'Link copied';
				}
			} catch (err) {
				// Share sheet closed without sharing
			}
		});
	}
})();
