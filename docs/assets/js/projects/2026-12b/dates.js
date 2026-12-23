// Dates as yyyy-mm-dd
// -------------------
// A date box shows its date the way the device likes, which on many is 12/21/2026.
// While you type a date with the keyboard, the box's own text shows instead.
// This lays the date over it as 2026-12-21, so dates in numbers always read the
// same way. The box underneath still opens the calendar, and the page reads and
// sets its value as usual. Load it before the page's own code, so a date the page
// sets when it starts shows too.
//
// On a computer (a mouse or trackpad), the calendar is ours, in the tools' own look: the
// button at the right of the box opens it, and so do Alt+Down and F4 in the box. Arrow keys
// move between days, Page Up and Page Down between months, Enter picks, Escape closes.
// Phones and tablets keep their own date wheel, which suits a thumb better.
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
		.iso-date > input.locked ~ .iso-face, .iso-date > input:disabled ~ .iso-face { color: var(--text-muted); }  /* a saved, locked date: the same colour as the boxes beside it */
		/* Typing a date with the keyboard: show the box's own text, so you see what you type */
		.iso-date.typing > input[type="date"], .iso-date.typing > input[type="date"]:focus,
		.iso-date.typing > input[type="date"]::-webkit-datetime-edit,
		.iso-date.typing > input[type="date"]::-webkit-date-and-time-value { color: var(--text); }
		.iso-date.typing > input[type="date"]::-webkit-datetime-edit-year-field:focus,
		.iso-date.typing > input[type="date"]::-webkit-datetime-edit-month-field:focus,
		.iso-date.typing > input[type="date"]::-webkit-datetime-edit-day-field:focus { background: Highlight; color: HighlightText; }
		.iso-date.typing > .iso-face { display: none; }

		/* Our calendar, on a computer */
		.iso-date.has-cal > input[type="date"] { padding-right: 3rem !important; }
		.iso-date.has-cal > input[type="date"]::-webkit-calendar-picker-indicator { display: none; }
		.iso-cal-btn { position: absolute !important; top: 50% !important; right: 6px !important; transform: translateY(-50%); display: inline-flex !important; align-items: center; justify-content: center; width: 36px !important; height: 36px !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 10px !important; background: transparent !important; color: var(--brand) !important; cursor: pointer; }
		.iso-cal-btn:hover { background: color-mix(in srgb, var(--brand) 12%, transparent) !important; }
		.iso-cal-btn:focus-visible { outline: 2px solid var(--brand); outline-offset: 0; }
		.iso-cal-btn svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
		.iso-date.locked-cal .iso-cal-btn { display: none !important; }
		.iso-cal { position: fixed; z-index: 1000; box-sizing: border-box; width: 18.5rem; padding: 0.75rem; border-radius: 18px; background: var(--bg); color: var(--text); box-shadow: 0 14px 40px rgb(0 0 0 / 0.25), 0 0 0 1px color-mix(in srgb, var(--text) 8%, transparent); font-family: inherit; font-size: 0.95rem; font-weight: 400; line-height: 1.2; }
		.iso-cal[hidden] { display: none; }
		.iso-cal button { box-sizing: border-box; min-height: 0 !important; margin: 0; padding: 0; border: 0 !important; border-radius: 10px; background: transparent; color: inherit; font: inherit; cursor: pointer; }
		.iso-cal button:focus-visible { outline: 2px solid var(--brand); outline-offset: 1px; }
		.iso-cal-head { display: flex; align-items: center; justify-content: space-between; gap: 0.3rem; margin-bottom: 0.5rem; }
		.iso-cal-head .iso-cal-title { flex: 1; height: 36px; padding: 0 0.6rem; font-weight: 600; text-align: center; }
		.iso-cal-head .iso-cal-title:hover, .iso-cal-nav:hover { background: var(--pill-bg); }
		.iso-cal-nav { width: 36px; height: 36px; display: inline-flex !important; align-items: center; justify-content: center; }
		.iso-cal-nav svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
		.iso-cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; }
		.iso-cal-grid.months { grid-template-columns: repeat(3, 1fr); gap: 6px; }
		.iso-cal-dow { padding: 0.3rem 0; color: var(--text-muted); font-size: 0.8rem; font-weight: 600; text-align: center; }
		.iso-cal-day { height: 36px; font-variant-numeric: tabular-nums; }
		.iso-cal-grid.months button { height: 44px; }
		.iso-cal-day:hover:not(:disabled), .iso-cal-grid.months button:hover { background: var(--pill-bg); }
		.iso-cal-day.other { color: var(--text-muted); opacity: 0.6; }
		.iso-cal-day.today, .iso-cal-grid.months button.today { box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--brand) 55%, transparent); }
		.iso-cal-day.chosen, .iso-cal-grid.months button.chosen { background: var(--brand) !important; color: var(--brand-ink); font-weight: 700; }
		.iso-cal-day:disabled { opacity: 0.3; cursor: default; }
		.iso-cal-foot { display: flex; justify-content: space-between; gap: 0.5rem; margin-top: 0.6rem; padding-top: 0.6rem; border-top: 2px solid var(--pill-bg); }
		.iso-cal-foot button { height: 34px; padding: 0 0.9rem; border-radius: 17px; background: var(--pill-bg); font-weight: 600; }
		.iso-cal-foot button:hover { background: color-mix(in srgb, var(--brand) 18%, var(--pill-bg)); }
		.iso-cal-foot .iso-cal-clear { background: transparent; color: var(--text-muted); font-weight: 600; }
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
		if (fine.matches) addCalendar(input, wrap);
	}

	// ── Our calendar, on a computer ─────────────
	const fine = matchMedia('(hover: hover) and (pointer: fine)');
	const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
	const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
	const pad = n => String(n).padStart(2, '0');
	const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
	const parse = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) : null;
	const todayIso = () => iso(new Date());
	const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
	let calendar = null, owner = null, shown = null, focusDay = null, mode = 'days';

	function addCalendar(input, wrap) {
		wrap.classList.add('has-cal');
		const button = document.createElement('button');
		button.type = 'button';
		button.className = 'iso-cal-btn';
		button.setAttribute('aria-label', 'Choose a date');
		button.setAttribute('aria-haspopup', 'dialog');
		button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
		button.addEventListener('click', e => { e.preventDefault(); owner === input && calendar && !calendar.hidden ? close() : open(input); });
		wrap.append(button);
		input.addEventListener('keydown', e => {
			if ((e.altKey && e.key === 'ArrowDown') || e.key === 'F4') { e.preventDefault(); open(input); }
			if (e.key === 'Escape' && owner === input && calendar && !calendar.hidden) { e.preventDefault(); e.stopPropagation(); close(); }
		});
		// A locked box (read-only) has no calendar button
		const lock = () => wrap.classList.toggle('locked-cal', input.readOnly || input.disabled);
		new MutationObserver(lock).observe(input, { attributes: true, attributeFilter: ['readonly', 'disabled'] });
		lock();
	}

	function build() {
		calendar = document.createElement('div');
		calendar.className = 'iso-cal';
		calendar.setAttribute('role', 'dialog');
		calendar.setAttribute('aria-label', 'Choose a date');
		calendar.hidden = true;
		calendar.addEventListener('keydown', key);
		calendar.addEventListener('mousedown', e => e.preventDefault());  // keep focus where it is while clicking around
		document.addEventListener('mousedown', e => { if (calendar && !calendar.hidden && !calendar.contains(e.target) && !(owner && owner.parentNode.contains(e.target))) close(); }, true);
		addEventListener('resize', () => { if (calendar && !calendar.hidden) place(); });
		document.addEventListener('scroll', e => { if (calendar && !calendar.hidden && !calendar.contains(e.target)) place(); }, true);
	}

	function open(input) {
		if (input.readOnly || input.disabled) return;
		if (!calendar) build();
		owner = input;
		const v = parse(input.value) || parse(todayIso());
		shown = new Date(v.getFullYear(), v.getMonth(), 1);
		focusDay = iso(v);
		mode = 'days';
		// Inside a pop-up, it has to live in that pop-up to show above it
		const host = input.closest('dialog[open]') || document.body;
		if (calendar.parentNode !== host) host.append(calendar);
		calendar.hidden = false;
		draw();
		place();
		const f = calendar.querySelector('.iso-cal-day[tabindex="0"]');
		if (f) f.focus();
	}
	function close(refocus) {
		if (!calendar || calendar.hidden) return;
		calendar.hidden = true;
		if (refocus !== false && owner) owner.focus();
	}
	function place() {
		const r = owner.getBoundingClientRect(), w = calendar.offsetWidth, h = calendar.offsetHeight;
		let left = Math.min(Math.max(8, r.left), innerWidth - w - 8);
		let top = r.bottom + 6;
		if (top + h > innerHeight - 8 && r.top - h - 6 > 8) top = r.top - h - 6;  // no room below: above it
		calendar.style.left = left + 'px';
		calendar.style.top = Math.max(8, top) + 'px';
	}
	const inRange = s => (!owner.min || s >= owner.min) && (!owner.max || s <= owner.max);

	function draw() {
		const year = shown.getFullYear(), month = shown.getMonth(), chosen = owner.value, todayText = todayIso();
		const head = document.createElement('div');
		head.className = 'iso-cal-head';
		const buttons = (dir, label) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'iso-cal-nav'; b.setAttribute('aria-label', label); b.innerHTML = svg(dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'); b.addEventListener('click', () => step(dir)); return b; };
		const title = document.createElement('button');
		title.type = 'button';
		title.className = 'iso-cal-title';
		title.textContent = mode === 'days' ? `${MONTHS[month]} ${year}` : String(year);
		title.setAttribute('aria-label', mode === 'days' ? `${MONTHS[month]} ${year}: pick a month` : `${year}: back to the days`);
		title.addEventListener('click', () => { mode = mode === 'days' ? 'months' : 'days'; draw(); (calendar.querySelector('.chosen, .today, [tabindex="0"]') || title).focus(); });
		head.append(buttons(-1, mode === 'days' ? 'Previous month' : 'Previous year'), title, buttons(1, mode === 'days' ? 'Next month' : 'Next year'));
		const grid = document.createElement('div');
		if (mode === 'months') {
			grid.className = 'iso-cal-grid months';
			MONTHS.forEach((name, i) => {
				const b = document.createElement('button');
				b.type = 'button';
				b.textContent = name.slice(0, 3);
				b.setAttribute('aria-label', `${name} ${year}`);
				const key = `${year}-${pad(i + 1)}`;
				if (chosen && chosen.slice(0, 7) === key) b.classList.add('chosen');
				if (todayText.slice(0, 7) === key) b.classList.add('today');
				b.addEventListener('click', () => { shown = new Date(year, i, 1); const d = parse(focusDay); focusDay = iso(new Date(year, i, Math.min(d ? d.getDate() : 1, new Date(year, i + 1, 0).getDate()))); mode = 'days'; draw(); const f = calendar.querySelector('.iso-cal-day[tabindex="0"]'); if (f) f.focus(); });
				grid.append(b);
			});
		} else {
			grid.className = 'iso-cal-grid';
			grid.setAttribute('role', 'grid');
			WEEKDAYS.forEach(d => { const s = document.createElement('span'); s.className = 'iso-cal-dow'; s.textContent = d; s.setAttribute('aria-hidden', 'true'); grid.append(s); });
			const first = new Date(year, month, 1), start = new Date(year, month, 1 - first.getDay());
			if (!parse(focusDay) || focusDay.slice(0, 7) !== `${year}-${pad(month + 1)}`) focusDay = iso(first);
			for (let i = 0; i < 42; i++) {
				const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), s = iso(d);
				if (i === 35 && d.getMonth() !== month) break;  // five weeks is enough this month
				const b = document.createElement('button');
				b.type = 'button';
				b.className = 'iso-cal-day' + (d.getMonth() !== month ? ' other' : '') + (s === todayText ? ' today' : '') + (s === chosen ? ' chosen' : '');
				b.textContent = d.getDate();
				b.dataset.date = s;
				b.tabIndex = s === focusDay ? 0 : -1;
				b.setAttribute('aria-label', `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}${s === todayText ? ', today' : ''}`);
				if (s === chosen) b.setAttribute('aria-pressed', 'true');
				b.disabled = !inRange(s);
				b.addEventListener('click', () => pick(s));
				grid.append(b);
			}
		}
		const foot = document.createElement('div');
		foot.className = 'iso-cal-foot';
		const today = document.createElement('button');
		today.type = 'button';
		today.textContent = 'Today';
		today.disabled = !inRange(todayText);
		today.addEventListener('click', () => pick(todayText));
		foot.append(today);
		if (!owner.required) {
			const clear = document.createElement('button');
			clear.type = 'button';
			clear.className = 'iso-cal-clear';
			clear.textContent = 'Clear';
			clear.addEventListener('click', () => pick(''));
			foot.append(clear);
		}
		calendar.replaceChildren(head, grid, foot);
	}
	function step(dir) {
		shown = mode === 'days' ? new Date(shown.getFullYear(), shown.getMonth() + dir, 1) : new Date(shown.getFullYear() + dir, shown.getMonth(), 1);
		if (mode === 'days') { const d = parse(focusDay); focusDay = iso(new Date(shown.getFullYear(), shown.getMonth(), Math.min(d ? d.getDate() : 1, new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate()))); }
		const had = calendar.contains(document.activeElement) && document.activeElement.className;
		draw();
		const again = had && calendar.querySelector('.' + had.split(' ')[0]);
		if (again) again.focus();
	}
	function pick(s) {
		const input = owner;
		value.set.call(input, s);
		input.value = s;  // shows it in the box (yyyy-mm-dd)
		input.dispatchEvent(new Event('input', { bubbles: true }));
		input.dispatchEvent(new Event('change', { bubbles: true }));
		close();
	}
	function key(e) {
		if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }  // not the pop-up underneath
		if (e.key === 'Tab') { close(false); return; }
		const day = e.target.closest && e.target.closest('.iso-cal-day');
		if (!day) return;
		const d = parse(day.dataset.date), moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
		let next = null;
		if (moves[e.key]) next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + moves[e.key]);
		else if (e.key === 'PageUp' || e.key === 'PageDown') { const n = e.key === 'PageUp' ? -1 : 1; next = e.shiftKey ? new Date(d.getFullYear() + n, d.getMonth(), d.getDate()) : new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate())); }
		else if (e.key === 'Home') next = new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay());
		else if (e.key === 'End') next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 6 - d.getDay());
		if (!next) return;
		e.preventDefault();
		focusDay = iso(next);
		if (next.getMonth() !== shown.getMonth() || next.getFullYear() !== shown.getFullYear()) { shown = new Date(next.getFullYear(), next.getMonth(), 1); draw(); }
		else calendar.querySelectorAll('.iso-cal-day').forEach(b => { b.tabIndex = b.dataset.date === focusDay ? 0 : -1; });
		const f = calendar.querySelector(`.iso-cal-day[data-date="${focusDay}"]`);
		if (f) f.focus();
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
