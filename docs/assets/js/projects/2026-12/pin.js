// Tab bars that stay at the top of the screen while scrolling.
//
//   <div class="pin"> …the tabs… </div>             stays at the top
//   <div class="pin pin-2"> …more tabs… </div>      stays just under the first (a second row)
//   <div class="pin-hide"> … </div>                 inside a pin: hidden while it's held at the top
//                                                   on a phone or narrow window
//
// The bar gets the class "stuck" while it's held at the top, for its shadow. When hiding
// something makes the bar shorter, the space it took is kept below the bar, so the page
// doesn't jump. The height of the top bar is shared as --pin-h, so a second row sits under
// it and scrolling to something leaves it clear of the bars.
//   <script src="/assets/js/projects/2026-12/pin.js" defer></script>

(function () {
	'use strict';
	const root = document.documentElement;
	let pins = [], ticking = false;

	const shown = el => el.getClientRects().length > 0;  // not in a hidden tab
	const offset = el => el.classList.contains('pin-2') ? parseFloat(getComputedStyle(root).getPropertyValue('--pin-h')) || 0 : 0;

	function check() {
		ticking = false;
		for (const el of pins) {
			const stuck = shown(el) && window.scrollY > 0 && el.getBoundingClientRect().top <= offset(el) + 0.5;
			if (stuck === el.classList.contains('stuck')) continue;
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
		const top = pins.find(el => !el.classList.contains('pin-2') && shown(el));
		root.style.setProperty('--pin-h', top ? top.offsetHeight + 'px' : '0px');
		root.classList.toggle('pin-2-stuck', pins.some(el => el.classList.contains('pin-2') && el.classList.contains('stuck')));
	}
	const soon = () => { if (!ticking) { ticking = true; requestAnimationFrame(check); } };

	function start() {
		pins = [...document.querySelectorAll('.pin')];
		if (!pins.length) return;
		addEventListener('scroll', soon, { passive: true });
		addEventListener('resize', soon);
		// A tab change shows a different second row, or none
		document.addEventListener('change', soon);
		document.addEventListener('click', soon);
		if (window.ResizeObserver) { const ro = new ResizeObserver(soon); pins.forEach(el => ro.observe(el)); }
		check();
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
