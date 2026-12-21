// Dates as yyyy-mm-dd
// -------------------
// A date box shows its date the way the device likes, which on many is 12/21/2026.
// While you type a date with the keyboard, the box's own text shows instead.
// This lays the date over it as 2026-12-21, so dates in numbers always read the
// same way. The box underneath still opens the calendar, and the page reads and
// sets its value as usual. Load it before the page's own code, so a date the page
// sets when it starts shows too.
(function () {
	const value = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');

	const style = document.createElement('style');
	style.textContent = `
		.iso-date { position: relative; display: block; }
		.iso-date > input[type="date"], .iso-date > input[type="date"]:focus { color: transparent; }
		.iso-date > input[type="date"]::-webkit-datetime-edit,
		.iso-date > input[type="date"]::-webkit-date-and-time-value { color: transparent; }
		.iso-date > input[type="date"]::-webkit-datetime-edit-year-field:focus,
		.iso-date > input[type="date"]::-webkit-datetime-edit-month-field:focus,
		.iso-date > input[type="date"]::-webkit-datetime-edit-day-field:focus { background: none; color: transparent; }
		.iso-face { position: absolute; inset: 0 auto 0 0; display: flex; align-items: center; padding-left: calc(1.1rem + 2px); color: var(--text); font-variant-numeric: tabular-nums; pointer-events: none; }
		.iso-face.empty { color: var(--text-muted); }
		/* Typing a date with the keyboard: show the box's own text, so you see what you type */
		.iso-date.typing > input[type="date"], .iso-date.typing > input[type="date"]:focus,
		.iso-date.typing > input[type="date"]::-webkit-datetime-edit,
		.iso-date.typing > input[type="date"]::-webkit-date-and-time-value { color: var(--text); }
		.iso-date.typing > input[type="date"]::-webkit-datetime-edit-year-field:focus,
		.iso-date.typing > input[type="date"]::-webkit-datetime-edit-month-field:focus,
		.iso-date.typing > input[type="date"]::-webkit-datetime-edit-day-field:focus { background: Highlight; color: HighlightText; }
		.iso-date.typing > .iso-face { display: none; }
	`;
	document.head.append(style);

	function enhance(input) {
		if (input.dataset.iso) return;
		input.dataset.iso = '1';
		// A four-digit year, so typing moves on to the month after four digits (browsers allow six)
		if (!input.max) input.max = '9999-12-31';
		const wrap = document.createElement('span'), face = document.createElement('span');
		wrap.className = 'iso-date';
		face.className = 'iso-face';
		face.setAttribute('aria-hidden', 'true');  // screen readers read the box itself
		input.parentNode.insertBefore(wrap, input);
		wrap.append(input, face);
		const font = () => { const c = getComputedStyle(input); face.style.font = c.font; face.style.letterSpacing = c.letterSpacing; };  // the same size and weight as the box's own text
		const show = () => {
			const v = value.get.call(input);
			face.textContent = v || 'yyyy-mm-dd';
			face.classList.toggle('empty', !v);
		};
		// The page setting the date shows too, not just picking one
		Object.defineProperty(input, 'value', { configurable: true, get() { return value.get.call(this); }, set(v) { value.set.call(this, v); show(); } });
		input.addEventListener('input', show);
		// Typing into it (on a computer): the overlay steps aside until you leave the box
		input.addEventListener('keydown', e => { if (!['Tab', 'Escape', 'Shift', 'Enter'].includes(e.key)) wrap.classList.add('typing'); });
		input.addEventListener('blur', () => { wrap.classList.remove('typing'); show(); });
		input.addEventListener('change', show);
		font();
		addEventListener('load', font);  // once the page's fonts and styles are in
		show();
	}

	const within = root => root.querySelectorAll && root.querySelectorAll('input[type="date"]').forEach(enhance);
	within(document);
	// Date boxes the page adds later
	new MutationObserver(changes => changes.forEach(c => c.addedNodes.forEach(n => {
		if (n.nodeType !== 1) return;
		if (n.matches('input[type="date"]')) enhance(n);
		within(n);
	}))).observe(document.documentElement, { childList: true, subtree: true });
})();
