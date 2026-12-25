// Pop-ups, for every tool: opening the Guide, closing any pop-up (Done, or a tap outside), and
// keeping them in view on phones.
//   #open-guide                          opens the Guide
//   data-open-guide="guide-import"       opens the Guide at that topic, from Settings, say
//                                        (with no topic named: at the Google Sheet setup)
//   data-close                           inside a pop-up: closes it
// Loaded with defer, so it runs once the page (and the Password Generator's template) is in place.
(function () {
	'use strict';
	// Opening a pop-up focuses the pop-up itself, so Done isn't highlighted
	const showModal = HTMLDialogElement.prototype.showModal;
	HTMLDialogElement.prototype.showModal = function () {
		showModal.call(this);
		this.tabIndex = -1;
		this.focus({ preventScroll: true });
	};

	// iPhone: with the keyboard up, Safari shifts the page. An open pop-up is placed in what's
	// actually on screen, above the keyboard, so its header (with Done) and the box you're
	// typing in both stay visible.
	const viewport = window.visualViewport;
	if (viewport) {
		const fitDialogs = () => {
			document.documentElement.style.setProperty('--vh', viewport.height + 'px');
			const keyboard = viewport.height < innerHeight - 80;
			document.querySelectorAll('dialog[open]').forEach(dialog => {
				if (keyboard) Object.assign(dialog.style, { top: viewport.offsetTop + 8 + 'px', bottom: 'auto', margin: '0 auto', maxHeight: viewport.height - 16 + 'px' });
				else Object.assign(dialog.style, { top: '', bottom: '', margin: '', maxHeight: '' });
				const focused = dialog.querySelector(':focus');
				if (keyboard && focused && focused.matches('input, textarea, select')) { dialog.scrollTop = 0; focused.scrollIntoView({ block: 'nearest' }); }
			});
		};
		viewport.addEventListener('resize', fitDialogs);
		viewport.addEventListener('scroll', fitDialogs);
		fitDialogs();
	}

	// Once the tool has started, so pop-ups it makes itself are there too
	function start() {
		document.querySelectorAll('dialog').forEach(dialog => {
			const close = dialog.querySelector('[data-close]');
			if (close) close.addEventListener('click', () => dialog.close());
			dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });  // tapping outside
			// Only the body scrolls, never the pop-up around it
			dialog.addEventListener('scroll', () => { if (dialog.scrollTop) dialog.scrollTop = 0; });
			dialog.addEventListener('focusin', e => {
				const body = dialog.querySelector('.dialog-body');
				if (body && body.contains(e.target)) setTimeout(() => { dialog.scrollTop = 0; e.target.scrollIntoView({ block: 'nearest' }); }, 300);
			});
		});

		document.querySelectorAll('#open-guide, [data-open-guide]').forEach(button => button.addEventListener('click', () => {
			const guide = document.getElementById('guide'), settings = document.getElementById('settings');
			if (!guide) return;
			if (settings && settings.open) settings.close();
			if (!guide.open) guide.showModal();
			if (button.id === 'open-guide') return;
			const topic = document.getElementById(button.dataset.openGuide || 'guide-setup');
			if (topic) topic.scrollIntoView({ block: 'start' });
		}));
	}
	if (window.ToolStore) ToolStore.afterStart(start); else start();
})();
