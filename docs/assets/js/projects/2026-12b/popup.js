// Pop-ups: the Guide button opens #guide; Done, or a tap outside, closes it.
// Loaded with defer, so it runs once the page (and the Password Generator's template) is in place.
(function () {
	// Opening a pop-up focuses the pop-up itself, so Done isn't highlighted
	const showModal = HTMLDialogElement.prototype.showModal;
	HTMLDialogElement.prototype.showModal = function () {
		showModal.call(this);
		this.tabIndex = -1;
		this.focus({ preventScroll: true });
	};

	// iPhone: keep pop-ups above the keyboard, and their header (with Done) in view
	const vv = window.visualViewport;
	if (vv) {
		const fit = () => document.documentElement.style.setProperty('--vh', vv.height + 'px');
		vv.addEventListener('resize', fit);
		fit();
	}
	document.querySelectorAll('dialog').forEach(d => {
		d.addEventListener('scroll', () => { if (d.scrollTop) d.scrollTop = 0; });
		const close = d.querySelector('[data-close]');
		if (close) close.addEventListener('click', () => d.close());
		d.addEventListener('click', e => { if (e.target === d) d.close(); });  // tapping outside
	});
	document.querySelectorAll('[data-open-guide], #open-guide').forEach(b => b.addEventListener('click', () => {
		const guide = document.getElementById('guide');
		if (guide && !guide.open) guide.showModal();
	}));
})();
