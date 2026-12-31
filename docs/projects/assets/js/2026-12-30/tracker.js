// What every tracker's page does the same way. Load it just before the tracker's own app.js:
//   <script src="/projects/assets/js/2026-12-30/tracker.js"></script>
// and take what's needed from it at the top of app.js:
//   const { $, el, newId, today, say } = Tracker;
//
// Small helpers
//   $('id')                              the element with that ID
//   el('p', { className: 'muted' }, …)   makes an element, with what goes inside it
//   newId()                              an ID for a new record
//   today()  niceDate(date, { weekday, alwaysYear })  monthName('2026-12')
//   growToFit(textarea)                  as tall as what's typed in it
//   pencilButton(label, action)  binButton(label, action)     round Edit and Remove buttons
// What's kept on this device
//   const { data, keep } = saved('journal', { entries: {}, queue: [] })     what's kept, and keep() after a change
//        The page can be open in two tabs: what the other one saves is taken in by itself, and shown (sync.js)
//   catchUp(data)                        takes it in right now, before changing something in an old tab
//        It's in the browser's database (store.js), so the page starts once that's been read: put all of
//        app.js inside Tracker.start(function () { … })
//   const connection = savedConnection('journal-sheet')                     the Sheet's address and key: get(), set()
// Changes, as rows for the Sheet (what a tracker's toOps gives sync.js). columns is [[header, format], …]
//   saveRows(table, columns, rows)  replaceRows(table, columns, rows)  deleteRows(table, idHeader, ids)
// The page
//   view()                               which tab is showing
// Messages
//   say('Saved.')   say('Deleted.', undo)                     with an Undo button
// Asking first, in a pop-up
//   ask('Clear the form?', action, { text, yes: 'Clear', no: 'Keep typing' })     look: 'main' if yes takes nothing away
//   askDelete('book', { name, details, remove, restore })
//                                        asks, deletes, says so, and offers Undo. Add text or done only
//                                        where the usual words don't fit
//   formProblem('book', otherwise)       gives showProblem(text, box): what's wrong, in #book-status, and
//                                        marks the box in #book-form
// Settings
//   connectionSettings({ … })            the Google Sheet part of Settings, and the bubble above it
//   downloadCsv(rows, name)              Export
//   fileName('Zoé Ng', 'certificates')   zoe-ng-certificates, for naming a download; blanks are left out
//   parseCSV(text)                       a CSV file's rows, each a list of cells (commas, semicolons or tabs)
//   dropFiles(take)                      dropping files anywhere on the page: take(files)
//   keepSyncing(syncer, lastSync)        syncs again when you're back online, or back on the page
// Location
//   locationBox({ found, changed })      the pin beside #location
//   mapLink(record, props)               a link to a record's place on a map
(function () {
	'use strict';
	const HERE = document.currentScript.src;  // the Sheet's script is beside this file, in the same release

	const $ = id => document.getElementById(id);
	// Anything inside that's null, undefined or false is left out, so a part can be optional
	const el = (tag, props = {}, ...inside) => {
		const made = Object.assign(document.createElement(tag), props);
		made.append(...inside.filter(part => part !== null && part !== undefined && part !== false));
		return made;
	};
	const newId = () => crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map(byte => byte.toString(16).padStart(2, '0')).join('');

	// ── Dates: kept as yyyy-mm-dd, in this device's time zone ──
	const today = () => new Date().toLocaleDateString('en-CA');
	// "Dec 22", or "Tue, Dec 22" with weekday; the year only when it isn't this one, unless alwaysYear
	const niceDate = (date, { weekday, alwaysYear } = {}) => new Date(date + 'T12:00').toLocaleDateString('en-CA', {
		weekday: weekday ? 'short' : undefined, month: 'short', day: 'numeric',
		year: !alwaysYear && date.slice(0, 4) === today().slice(0, 4) ? undefined : 'numeric',
	});
	const monthName = month => new Date(month + '-15T12:00').toLocaleDateString('en-CA', { month: 'long', year: 'numeric' });

	const growToFit = box => { box.style.height = 'auto'; box.style.height = box.scrollHeight + 4 + 'px'; };

	const PENCIL_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
	const BIN_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v5.5M14 11v5.5"/></svg>';
	function iconButton(icon, label, action) {
		const button = el('button', { type: 'button', className: 'icon-btn', innerHTML: icon });
		button.setAttribute('aria-label', label);
		button.addEventListener('click', action);
		return button;
	}
	const pencilButton = (label, action) => iconButton(PENCIL_ICON, label, action);
	const binButton = (label, action) => iconButton(BIN_ICON, label, action);

	// ── Starting: once what's kept on this device has been read ──
	const start = page => ToolStore.opened.then(() => { page(); ToolStore.start(); }, () => {});  // if it can't be read, store.js says so

	// ── What's kept on this device ───────────────
	// `blank` is how it starts. What's saved has a version, data.v. When its shape changes, add a step
	// to `upgrades`: the first takes version 1 to 2, the next 2 to 3, so nothing saved is lost.
	function saved(key, blank, upgrades = []) {
		let found;
		try { found = JSON.parse(ToolStore.get(key)); } catch (e) {}
		const data = Object.assign(blank, found || {});
		if (!(data.v >= 1)) data.v = 1;  // new, or saved before versions were added
		while (data.v <= upgrades.length) { upgrades[data.v - 1](data); data.v++; }
		if (data.v > upgrades.length + 1) console.warn('Saved by a newer version of this tool; it may not all show here.');
		let last = ToolStore.get(key);  // as this tab last read or saved it
		const keep = () => {
			const text = JSON.stringify(data);
			try { ToolStore.set(key, text); last = text; return true; } catch (e) { say('This device is out of room, so this wasn\u2019t saved.'); return false; }
		};
		// A change already on its way stays the same object, for sync.js; one made again since doesn't
		catchUps.set(data, () => {
			const text = ToolStore.get(key);
			if (text === null || text === last) return false;
			let now;
			try { now = JSON.parse(text); } catch (e) { return false; }
			if (!now || (now.v || 1) !== data.v) return false;  // saved by another version of this tool
			last = text;
			now.queue = (now.queue || []).map(op => (data.queue || []).find(mine => mine.type === op.type && mine.id === op.id && mine.at === op.at) || op);
			Object.assign(data, now);
			return true;
		});
		const look = () => { if (catchUp(data)) dispatchEvent(new CustomEvent('saved-elsewhere')); };
		addEventListener('store-changed', e => { if (e.detail === key) look(); });
		addEventListener('store-failed', e => { if (e.detail === key) say('That couldn\u2019t be saved on this device. It may be out of room.'); });
		return { data, keep };
	}
	const catchUps = new WeakMap();
	const catchUp = data => catchUps.has(data) && catchUps.get(data)();
	function savedConnection(key) {
		let connection = { url: '', key: '' };
		const read = () => { try { connection = Object.assign({ url: '', key: '' }, JSON.parse(localStorage.getItem(key))); } catch (e) {} };
		read();
		addEventListener('storage', e => { if (e.key === key) { read(); dispatchEvent(new CustomEvent('saved-elsewhere')); } });
		return {
			get: () => connection,
			set(changed) { connection = changed; try { localStorage.setItem(key, JSON.stringify(connection)); } catch (e) {} },
		};
	}

	// ── Changes, as rows for the Sheet ───────────
	const rowsFor = action => (table, columns, rows) => ({ action, table, headers: columns.map(column => column[0]), formats: columns.map(column => column[1]), rows });
	const saveRows = rowsFor('save'), replaceRows = rowsFor('replace');
	const deleteRows = (table, id, ids) => ({ action: 'delete', table, id, ids });

	const view = () => document.querySelector('[name=view]:checked').value;

	// ── Messages ─────────────────────────────────
	// They pop up at the bottom for a few seconds, longer if there's more to read; a deletion offers Undo.
	let toastTimer;
	function say(text, undo) {
		if (!text) return;  // nothing to say: let any message finish on its own
		const toast = $('toast');
		const hide = () => toast.classList.remove('show');
		clearTimeout(toastTimer);
		$('toast-text').textContent = text;
		$('toast-undo').hidden = !undo;
		$('toast-undo').onclick = () => { hide(); undo(); };
		// An open pop-up blocks taps outside it, so the message goes inside the top one (or back under the page)
		const host = [...document.querySelectorAll('dialog[open]')].pop() || $('toast-home');
		if (toast.parentElement !== host) { hide(); host.append(toast); }
		requestAnimationFrame(() => requestAnimationFrame(() => toast.classList.add('show')));
		toastTimer = setTimeout(hide, Math.min(8000, (undo ? 6000 : 3000) + text.length * 30));
	}

	// ── Asking first ─────────────────────────────
	// One pop-up for every "are you sure?". The tool gives the question and what to do; the rest
	// has words that suit most. The button that changes nothing is ready to press, so Enter is safe.
	const askTitle = el('h2', { id: 'ask-title' }), askBody = el('div', { className: 'dialog-body' }), askCancel = el('button', { type: 'button', textContent: 'Cancel' });
	const askPopup = el('dialog', { id: 'ask', className: 'small-dialog' }, el('div', { className: 'dialog-head' }, askTitle, askCancel), askBody);
	askPopup.setAttribute('aria-labelledby', 'ask-title');
	askCancel.dataset.close = '';  // popup.js closes it, here and with a tap outside
	document.querySelector('main').append(askPopup);
	function ask(question, action, { name, details, text, yes = 'Delete', no = 'Keep it', look = 'danger' } = {}) {
		const keep = el('button', { type: 'button', id: 'ask-no', textContent: no, onclick: () => askPopup.close() });
		askTitle.textContent = question;
		askBody.replaceChildren(...[
			name && el('p', {}, el('b', { textContent: name }), ...(details ? [el('br'), details] : [])),
			text && el('p', { className: 'muted', textContent: text }),
			el('div', { className: 'row' }, el('button', { type: 'button', id: 'ask-yes', className: look, textContent: yes, onclick: () => { askPopup.close(); action(); } }), keep),
		].filter(Boolean));
		askPopup.showModal();
		keep.focus();
	}
	// Deleting works the same way everywhere. remove() takes it away; restore() puts it back.
	function askDelete(thing, { name, details, text = 'It\u2019s removed from this device, and from your Google Sheet or file if you use one.', remove, restore, done = `Deleted ${name}.` }) {
		ask(`Delete this ${thing}?`, () => {
			remove();
			say(done, () => { restore(); say('It\u2019s back.'); });
		}, { name, details, text: `${text} You can undo it for a few seconds afterwards.` });
	}

	// A problem in a pop-up's form is said there, beside the box it's about. With no text, it's
	// cleared, or says what's in `otherwise`.
	const formProblem = (name, otherwise = '') => (text, box) => {
		const status = $(name + '-status');
		status.textContent = text || otherwise;
		status.classList.toggle('error', !!text);
		document.querySelectorAll(`#${name}-form .bad`).forEach(marked => marked.classList.remove('bad'));
		if (box) { box.classList.add('bad'); box.focus(); }
	};

	// The script to paste into the Sheet
	async function copyScript(button) {
		const address = new URL('sheet-script.gs', HERE).href;
		try {
			// Safari only allows copying straight from a tap, so it's given the script while that's still arriving
			const script = fetch(address).then(answer => { if (!answer.ok) throw new Error(); return answer.text(); })
				.then(text => text.replace("const TOOL = '';", `const TOOL = '${location.pathname.split('/')[1]}';`));  // so its Connect tab links back here
			if (window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': script.then(text => new Blob([text], { type: 'text/plain' })) })]);
			else await navigator.clipboard.writeText(await script);
			button.textContent = 'Copied';
		} catch (e) {
			button.textContent = 'Couldn\u2019t copy';
			open(address, '_blank', 'noopener');
		}
		setTimeout(() => { button.textContent = 'Copy the script'; }, 2000);
	}

	// ── The Google Sheet connection, in Settings ──
	// A device connects with one link, or with the address and key that are in it, typed separately.
	// Once connected, it offers its own link to copy for the next device; Edit brings the boxes back.
	// The page has the boxes for the address and key, and the buttons; the link's parts are made here.
	//   syncer          from ToolSync (sync.js)
	//   get, set        the address and key kept on this device: get() gives { url, key }, set({ url, key }) keeps them
	//   syncing         "Your entries are syncing"        said once it's connected
	//   staying         "Your entries stay here"          said once it's disconnected
	//   shown           anything else to update with it (optional)
	// Gives back: fill() before opening Settings; connect(url, key, words) to connect from somewhere
	// else; showNudge() for the bubble, from ToolSync's shown.
	function connectionSettings({ syncer, get, set, syncing, staying, shown }) {
		let editing = false, nudgeClosed = false;

		// Shown when the Sheet has an older version of the script
		const step = (...inside) => el('li', {}, ...inside), bold = words => el('b', { textContent: words });
		const copyUpdate = el('button', { type: 'button', className: 'main', textContent: 'Copy the script', onclick: () => copyScript(copyUpdate) });
		const update = el('div', { className: 'script-update', id: 'script-update', hidden: true },
			bold('Your Sheet\u2019s script has an update.'), ' It stops an older change from replacing a newer one, and leaves any columns you\u2019ve added alone. It takes a minute, on a computer, and once is enough for all your devices.',
			el('ol', {},
				step('Copy the script. ', copyUpdate),
				step('In your Sheet, choose ', bold('Extensions \u2192 Apps Script'), '. Select everything there, paste over it, and save.'),
				step('Choose ', bold('Deploy \u2192 Manage deployments'), ', click the pencil, set ', bold('Version'), ' to ', bold('New version'), ', and click ', bold('Deploy'), '.')),
			'Your address and key stay the same. Do it this way rather than with New deployment, which would give you a new address.');

		// A connection link has the address and key in it: …/journal/#connect=<id>.<key>. The Sheet's
		// Connect tab makes one, and so does Settings on a device that's connected
		const fromLink = text => { const found = text.trim().match(/#connect=([\w-]+)\.([\w-]+)$/); return found && { url: `https://script.google.com/macros/s/${found[1]}/exec`, key: found[2] }; };
		const home = `${/^http/.test(location.protocol) ? location.origin : 'https://raiwet.ca'}/${location.pathname.split('/')[1]}/`;
		const toLink = ({ url, key }) => { const id = (url.match(/\/macros\/s\/([\w-]+)\/exec$/) || [])[1]; return id && key ? `${home}#connect=${id}.${key}` : ''; };
		const wayTo = (value, words) => el('label', {}, el('input', { type: 'radio', name: 'sheet-by', value, checked: value === 'link' }), el('span', { textContent: words }));
		const ways = el('div', { className: 'choices views sync-store', id: 'sheet-ways' }, wayTo('link', 'Connection link'), wayTo('key', 'Address and key'));
		ways.setAttribute('role', 'radiogroup');
		ways.setAttribute('aria-label', 'How to connect');
		const linkBox = el('input', { id: 'sheet-link', type: 'text', placeholder: `${home}#connect=\u2026`, autocomplete: 'off', spellcheck: false });
		linkBox.setAttribute('autocapitalize', 'off');
		linkBox.setAttribute('autocorrect', 'off');
		const linkField = el('div', {}, el('label', { htmlFor: 'sheet-link', textContent: 'Connection link' }), linkBox);
		const copyLink = el('button', { type: 'button', className: 'main', id: 'copy-link', textContent: 'Copy connection link' });
		const linkNote = el('p', { className: 'muted', id: 'link-note', textContent: 'To connect another device, open this link there. In an app on an iPhone\u2019s Home Screen, paste it into Settings instead. Keep it to yourself: anyone with it can read and change what\u2019s in the Sheet.' });
		const keyFields = ['sheet-url', 'sheet-key'].map(id => document.querySelector(`label[for=${id}]`).parentNode);
		keyFields[0].before(ways, linkField);
		$('connect').before(copyLink);
		$('connect-status').after(linkNote);
		$('sheet-state').after(update);
		const byLink = () => ways.querySelector('input').checked;
		function fillBoxes({ url, key }) {
			$('sheet-url').value = url;
			$('sheet-key').value = key;
			linkBox.value = toLink({ url, key });
		}

		function show(message) {
			const connected = syncer.sheetOn(), locked = connected && !editing;  // the Sheet itself, whichever place is chosen
			const problem = syncer.problem, trouble = problem && problem !== 'offline';
			ways.hidden = locked;
			linkField.hidden = locked || !byLink();
			for (const field of keyFields) field.hidden = locked || byLink();
			$('connect').hidden = locked;
			$('connect').textContent = connected ? 'Save' : 'Connect';
			copyLink.hidden = linkNote.hidden = !locked || !toLink(get());
			$('edit-sheet').hidden = !connected;
			$('edit-sheet').textContent = editing ? 'Cancel' : 'Edit';
			$('disconnect').hidden = !(connected && editing);
			$('sheet-state').className = 'sheet-state' + (connected ? ' on' : '') + (connected && trouble ? ' trouble' : '');
			$('sheet-state-text').textContent = !connected ? 'Not connected'
				: problem === 'key' ? 'Key not accepted'
				: trouble ? 'Connected, but not syncing'
				: problem === 'offline' ? 'Connected, offline for now'
				: 'Sync is on';
			$('connect-status').textContent = message !== undefined ? message
				: connected ? $('sync-status').textContent
				: byLink() ? 'One link with the address and key already in it. Copy it from Settings on a device that\u2019s connected, or from your Sheet\u2019s Connect tab.'
				: 'The same details as the link, entered separately.';
			update.hidden = !syncer.outdated;
			if (shown) shown();
		}
		function fill() {
			fillBoxes(get());
			editing = false;
			show();
		}
		async function connect(url, key, words) {
			set({ url, key });
			fillBoxes({ url, key });
			syncer.moveIn(url);  // a Sheet it hasn't used before gets what's on this device
			editing = false;
			show('Connecting…');
			await syncer.run();
			show(syncer.problem ? $('sync-status').textContent : words);
		}

		$('edit-sheet').addEventListener('click', () => {
			if (editing) return fill();  // Cancel puts back what was there
			editing = true;
			show('Change it, then tap Save.');
			$(byLink() ? 'sheet-link' : 'sheet-url').focus();
		});
		ways.addEventListener('change', () => show());
		copyLink.addEventListener('click', async () => {
			try {
				await navigator.clipboard.writeText(toLink(get()));
				show('Link copied.');
			} catch (e) {  // the browser won't copy: show it, ready to be copied by hand
				$('edit-sheet').click();
				ways.querySelector('input').checked = true;
				show('Your browser didn\u2019t allow copying. The link is selected: copy it from the box.');
				linkBox.focus();
				linkBox.select();
			}
		});
		async function save() {
			const link = byLink() && fromLink(linkBox.value);
			if (byLink() && !link) return show(linkBox.value.trim() ? 'That doesn\u2019t look like a connection link. It has #connect= in it.' : 'Paste in the link first.');
			if (link) fillBoxes(link);
			const url = $('sheet-url').value.trim(), key = $('sheet-key').value.trim();
			if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) return show('That address doesn\u2019t look right. It starts with https://script.google.com/macros/s/ and ends with /exec.');
			if (!key) return show('Paste in the key too.');
			show('Checking the Sheet…');
			if (!(await syncer.checkSheet(url, key))) return show('Not connected. Nothing was changed in that Sheet.');  // another tracker's Sheet, and you said no
			connect(url, key, `Connected. ${syncing}.`);
		}
		$('connect').addEventListener('click', save);

		// Pasted in either box, it fills in both
		for (const id of ['sheet-url', 'sheet-key']) $(id).addEventListener('input', () => {
			const link = fromLink($(id).value);
			if (!link) return;
			fillBoxes(link);
			show('That link has the address and key in it. Tap ' + $('connect').textContent + ' to use it.');
		});
		// Opened, it asks first: anyone could send you a link to a Sheet of theirs
		function openLink() {
			const link = fromLink(location.hash);
			if (!link) return;
			history.replaceState(history.state, '', location.pathname + location.search);  // the key doesn't stay in the address
			const { url, key } = get();
			if (url === link.url && key === link.key) return ToolStore.afterStart(() => say('This device is already connected to that Sheet.'));
			ToolStore.afterStart(() => ask(url ? 'Switch to another Sheet?' : 'Connect this device?', () => {
				$('open-settings').click();
				const sheetChoice = document.querySelector('[name=sync-store][value=sheet]');
				if (sheetChoice && !sheetChoice.checked) sheetChoice.click();  // it was saving to a file
				ways.querySelector('input').checked = true;
				fillBoxes(link);
				save();
			}, { text: `Only do this if the link came from your own Sheet. What\u2019s on this device goes to that Sheet, and what\u2019s in the Sheet comes here.`, yes: 'Connect', no: 'Not now', look: 'main' }));
		}
		openLink();
		addEventListener('hashchange', openLink);
		$('disconnect').addEventListener('click', () => {
			set({ url: '', key: '' });
			syncer.problem = '';
			fill();
			show(`Sync is off on this device. ${staying}, and in what was already synced.`);
			syncer.show();
		});

		// In the Guide's steps
		$('copy-script').addEventListener('click', () => copyScript($('copy-script')));

		// The bubble above Settings, until somewhere to save is connected. Closing it hides it until
		// the page is opened again.
		const showNudge = () => { $('nudge').hidden = syncer.connected() || nudgeClosed; };
		$('nudge-close').addEventListener('click', () => { nudgeClosed = true; showNudge(); });
		$('nudge-settings').addEventListener('click', () => $('open-settings').click());

		return { fill, connect, showNudge };
	}

	// ── Export ───────────────────────────────────
	// Plain letters, since some browsers drop a name with accents in it
	const fileName = (...parts) => parts.map(part => String(part).normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase()).filter(Boolean).join('-');
	function download(content, type, name) {
		const link = el('a', { href: URL.createObjectURL(new Blob([content], { type })), download: name });
		link.click();
		setTimeout(() => URL.revokeObjectURL(link.href), 60000);
	}
	// rows: lists of cells, the headings first. The mark at the start (\ufeff) tells Excel the file
	// is Unicode, so accents and emoji come out right.
	function downloadCsv(rows, name) {
		const cell = value => /[",\n\r]/.test(String(value)) ? `"${String(value).replace(/"/g, '""')}"` : String(value);
		download('\ufeff' + rows.map(row => row.map(cell).join(',')).join('\r\n'), 'text/csv', name);
	}

	// ── Staying up to date ───────────────────────
	// lastSync: gives when it last synced. Coming back to the page syncs if that was over a minute ago.
	function keepSyncing(syncer, lastSync) {
		addEventListener('online', () => syncer.run());
		document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastSync() > 60000) syncer.run(); });
	}

	// ── Location ─────────────────────────────────
	// Type a place in #location, or tap the pin (#locate) to fill in where you are.
	//   found(latitude, longitude)   what the pin found; both '' once a different place is typed
	//   changed()                    after either (optional)
	function locationBox({ found, changed = () => {} }) {
		const box = $('location'), pin = $('locate'), status = $('locate-status');
		let typedFrom = '';
		box.addEventListener('focus', () => { typedFrom = box.value; });
		box.addEventListener('input', () => {
			if (box.value.trim() !== typedFrom.trim()) found('', '');  // a different place than the pin found
			status.textContent = '';
			changed();
		});
		pin.addEventListener('click', () => {
			if (!navigator.geolocation) { status.textContent = 'This browser can\u2019t find your location. Type a place instead.'; return; }
			pin.disabled = true;
			status.textContent = 'Finding where you are…';
			navigator.geolocation.getCurrentPosition(async position => {
				const rounded = degrees => Math.round(degrees * 1e4) / 1e4;
				const latitude = rounded(position.coords.latitude), longitude = rounded(position.coords.longitude);
				let name = '';
				try { name = await placeName(latitude, longitude); } catch (e) {}
				pin.disabled = false;
				box.value = name || `${latitude}, ${longitude}`;
				typedFrom = box.value;
				found(latitude, longitude);
				status.textContent = name ? 'Filled in from where you are. You can change the wording.' : 'Couldn\u2019t look up the place name, so the coordinates are filled in. You can type a name over them.';
				changed();
			}, error => {
				pin.disabled = false;
				status.textContent = error.code === 1 ? 'Location is off for this site. Allow it in your browser or phone settings, or type a place.' : 'Couldn\u2019t find where you are just now. Type a place instead.';
			}, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
		});
	}
	// A town or city name from OpenStreetMap; only asked when you tap the pin
	async function placeName(latitude, longitude) {
		const answer = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&addressdetails=1&lat=${latitude}&lon=${longitude}`, { referrerPolicy: 'origin', headers: { 'Accept-Language': navigator.language || 'en' } });
		if (!answer.ok) return '';
		const address = (await answer.json()).address || {};
		const town = address.city || address.town || address.village || address.hamlet || address.municipality || address.county || '';
		const region = address.state || address.province || address.region || '';
		return [town, region && region !== town ? region : (town ? '' : address.country)].filter(Boolean).join(', ') || address.country || '';
	}
	// Apple Maps on Apple devices, Google Maps elsewhere. null when the place was typed, not found by the pin.
	const onApple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
	function mapLink({ location, lat, lng }, props = { textContent: location }) {
		const known = value => value !== '' && value !== undefined;
		if (!known(lat) || !known(lng)) return null;
		const href = onApple ? `https://maps.apple.com/?ll=${lat},${lng}&q=${encodeURIComponent(location)}` : `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
		return el('a', { href, target: '_blank', rel: 'noopener', ...props });
	}

	// A CSV file's rows. It works out whether commas, semicolons or tabs are between the cells.
	function parseCSV(text) {
		text = text.replace(/^\ufeff/, '');
		const first = text.split(/\r?\n/, 1)[0];
		const count = ch => first.split(ch).length;
		const separator = [',', ';', '\t'].reduce((a, b) => count(b) > count(a) ? b : a);
		const rows = [];
		let cells = [], cell = '', quoted = false;
		for (let i = 0; i < text.length; i++) {
			const char = text[i];
			if (quoted) {
				if (char === '"' && text[i + 1] === '"') { cell += '"'; i++; }
				else if (char === '"') quoted = false;
				else cell += char;
			} else if (char === '"' && cell === '') quoted = true;
			else if (char === separator) { cells.push(cell); cell = ''; }
			else if (char === '\n' || char === '\r') {
				if (char === '\r' && text[i + 1] === '\n') i++;
				cells.push(cell); rows.push(cells); cells = []; cell = '';
			} else cell += char;
		}
		if (cell !== '' || cells.length) { cells.push(cell); rows.push(cells); }
		return rows.filter(r => r.some(c => c.trim() !== ''));
	}

	// Dropping files anywhere on the page. #drop-zone covers it while they're held over it.
	function dropFiles(take) {
		let held = 0;
		const hasFiles = e => [...(e.dataTransfer && e.dataTransfer.types || [])].includes('Files');
		const cover = on => { $('drop-zone').hidden = !on; };
		addEventListener('dragenter', e => {
			if (!hasFiles(e)) return;
			e.preventDefault();
			held++;
			document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());  // pop-ups would cover the drop area
			cover(true);
		});
		addEventListener('dragover', e => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
		addEventListener('dragleave', e => { if (hasFiles(e) && --held <= 0) { held = 0; cover(false); } });
		addEventListener('drop', e => {
			if (!hasFiles(e)) return;
			e.preventDefault();
			held = 0;
			cover(false);
			take(e.dataTransfer.files);
		});
	}

	window.Tracker = { $, el, newId, today, niceDate, monthName, growToFit, pencilButton, binButton, start, saved, catchUp, savedConnection, saveRows, replaceRows, deleteRows, view, say, ask, askDelete, formProblem, connectionSettings, download, downloadCsv, fileName, parseCSV, dropFiles, keepSyncing, locationBox, mapLink };
})();
