// Tab bars (and headings) that stay at the top of the screen while scrolling.
//
//   <div class="pin"> …the tabs… </div>             stays at the top
//   <div class="pin pin-2"> …more tabs… </div>      stays just under the first (a second row)
//   <div class="pin pin-3"> …a heading… </div>      stays under those, until its section has
//                                                   scrolled past (a table's title and headings)
//   <div class="pin-hide"> … </div>                 inside a pin: hidden while it's held at the top
//                                                   on a phone or narrow window
//   <div class="pin pin-keyboard"> … </div>         also stays in view while an iPhone's keyboard is
//                                                   up. Only for a first row, and only where it
//                                                   helps with the typing: it takes up room
//
// A bar gets the class "stuck" while it's held at the top, and only the lowest one shows a
// shadow. When hiding something makes a bar shorter, the space it took is kept below the bar,
// so the page doesn't jump. The heights are shared as --pin-h (the first row) and --pin-h2
// (the first two), so lower rows sit under them and scrolling to something leaves it clear.
//   <script src="/projects/assets/js/2026-12-25-2/pin.js" defer></script>

(function () {
	'use strict';
	const root = document.documentElement;
	let pins = [], ticking = false;

	const shown = el => el.getClientRects().length > 0;  // not in a hidden tab
	const level = el => el.classList.contains('pin-3') ? 3 : el.classList.contains('pin-2') ? 2 : 1;
	// With the keyboard up, Safari slides the page up under the top of the screen, and a bar at the
	// top goes with it. This is how far, or 0 (and when the page is pinched bigger, which slides it too).
	const viewport = window.visualViewport;
	let leaving = false;  // the keyboard is on its way out
	const slid = () => !leaving && viewport && viewport.height < innerHeight - 80 && Math.abs(viewport.scale - 1) < 0.01 ? Math.max(0, Math.round(viewport.offsetTop)) : 0;
	const height = n => { const el = pins.find(p => level(p) === n && shown(p)); return el ? el.offsetHeight : 0; };

	function check() {
		// Scrolled down, the page doesn't bounce past its end (tool.css): on an iPhone the bounce drags
		// the pinned bars off the top. At the top it can, so pulling down to refresh still works.
		document.documentElement.classList.toggle('scrolled-down', window.scrollY > 0);
		ticking = false;
		// The rows' heights first, so each knows where it holds
		const h1 = height(1), h2 = h1 + height(2);
		root.style.setProperty('--pin-h', h1 + 'px');
		root.style.setProperty('--pin-h2', h2 + 'px');
		const at = [0, 0, h1, h2], shift = slid();
		let lowest = 0;
		for (const el of pins) {
			const follows = el.classList.contains('pin-keyboard');
			if (follows) {
				// Safari only says how far once the page has finished sliding, so the bar fades in there instead of popping up
				if (shift && !el.style.top && el.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
				el.style.top = shift ? shift + 'px' : '';
			}
			const top = el.getBoundingClientRect().top;
			// Held at its place. The tab rows count as held when they're above it too: on an iPhone the
			// page bounces past its end and carries them up a little, and that isn't letting go. A
			// heading only counts at its place, since it slides away with its section when that ends.
			const place = at[level(el)] + (follows ? shift : 0);
			const stuck = shown(el) && window.scrollY > 0 && (level(el) < 3 ? top < place + 1 : Math.abs(top - place) < 1);
			if (stuck !== el.classList.contains('stuck')) {
				if (stuck) {
					// Keep the space whatever is hidden took, so nothing below moves
					const before = el.offsetHeight, margin = parseFloat(getComputedStyle(el).marginBottom) || 0;
					el.classList.add('stuck');
					const lost = before - el.offsetHeight;
					if (lost > 0) el.style.marginBottom = margin + lost + 'px';
				} else {
					el.classList.remove('stuck');
					el.style.marginBottom = '';
				}
			}
			if (stuck) lowest = Math.max(lowest, level(el));
		}
		// One shadow, under the lowest row held at the top
		for (const el of pins) el.classList.toggle('under', el.classList.contains('stuck') && level(el) < lowest);
	}
	const soon = () => { if (!ticking) { ticking = true; requestAnimationFrame(check); } };

	// Once the keyboard is up, the box being typed in shouldn't be behind the bar
	function uncover() {
		const bar = pins.find(el => el.classList.contains('pin-keyboard') && shown(el)), box = document.activeElement;
		if (!bar || !slid() || !box || !box.matches('input, textarea') || bar.contains(box) || box.closest('dialog')) return;
		const hidden = bar.getBoundingClientRect().bottom + 8 - box.getBoundingClientRect().top;
		if (hidden > 0) scrollBy(0, -hidden);
	}

	function start() {
		pins = [...document.querySelectorAll('.pin')];
		addEventListener('scroll', soon, { passive: true });
		addEventListener('resize', soon);
		if (viewport) {
			// Leaving a box puts the keyboard away. The bar lets go right then and slides back with the
			// page; waiting for Safari to say so would leave it too low for a moment.
			const typing = () => document.activeElement && document.activeElement.matches('input:not([type="radio"], [type="checkbox"]), textarea');
			document.addEventListener('focusout', () => setTimeout(() => { if (!typing() && slid()) { leaving = true; check(); } }, 0));  // after a tap on another box has moved there
			document.addEventListener('focusin', () => { if (typing()) { leaving = false; soon(); } });
			viewport.addEventListener('scroll', soon);
			let settled = 0;
			viewport.addEventListener('resize', () => { soon(); clearTimeout(settled); settled = setTimeout(uncover, 250); });
		}
		// A tab change shows a different second row, or none; a redrawn table brings new headings
		document.addEventListener('change', soon);
		document.addEventListener('click', soon);
		const ro = window.ResizeObserver ? new ResizeObserver(soon) : null;
		if (ro) pins.forEach(el => ro.observe(el));
		new MutationObserver(() => {
			const now = [...document.querySelectorAll('.pin')];
			if (now.length !== pins.length || now.some((el, i) => el !== pins[i])) { pins = now; if (ro) pins.forEach(el => ro.observe(el)); soon(); }
		}).observe(document.body, { childList: true, subtree: true });
		check();
	}
	if (window.ToolStore) ToolStore.afterStart(start); else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
