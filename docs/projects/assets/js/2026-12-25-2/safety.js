// Making loss hard
// ----------------
// For the trackers. Three things, all about the tool's own storage keys (data-keys):
//  1. Backup: one file with everything the tool keeps on this device (records, settings,
//     its Sheet connection), and a way to restore it, checked to be this tool's first.
//  2. Earlier copies: once a day, a copy of it all is kept on this device (the last 10),
//     and any can be put back from Settings. Putting one back keeps a copy of what was
//     there first, so it can be undone.
//  3. Warnings at the top of the page: changes that haven't reached the Sheet for a day
//     (or it stops answering), with Try again; and data only on this device, with no
//     backup in 30 days. In an iPhone's or iPad's browser, a note first: it can erase what a
//     site saves after a week without a visit, unless the tool's on the Home Screen.
// The tool tells it how syncing is going by calling Safety.report({...}) from showSync,
// and has an empty <section class="part" data-safety> in Settings for the backup part
// (data-safety="copies" shows only the earlier copies, for a tool with its own backup).
//   <script src="/projects/assets/js/2026-12-25-2/safety.js" data-keys="journal journal-sheet" data-name="Journal" defer></script>
(function () {
	const thisScript = document.currentScript;
	const STORAGE_KEYS = ((thisScript && thisScript.dataset.keys) || '').split(/\s+/).filter(Boolean);
	const NAME = (thisScript && thisScript.dataset.name) || document.title;
	const TOOL = STORAGE_KEYS[0];
	if (!TOOL) return;
	const COPIES_KEPT = 10, DAY = 864e5;
	const local = window.localStorage;
	const ownKey = k => 'safety:' + TOOL + ':' + k;
	const get = k => { try { return local.getItem(ownKey(k)); } catch (e) { return null; } };
	const put = (k, v) => { try { if (v === null) local.removeItem(ownKey(k)); else local.setItem(ownKey(k), v); } catch (e) {} };
	const today = () => new Date().toLocaleDateString('en-CA');
	const when = iso => { const d = new Date(iso); return `${d.toLocaleDateString('en-CA')} ${d.toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' })}`; };

	// Everything the tool keeps, as text, key by key
	const take = () => { const out = {}; for (const k of STORAGE_KEYS) { const v = ToolStore.get(k); if (v !== null) out[k] = v; } return out; };
	const size = data => Object.values(data).reduce((n, v) => n + v.length, 0);
	function putBack(data) {
		for (const k of STORAGE_KEYS) { if (k in data) ToolStore.set(k, data[k]); else ToolStore.remove(k); }
		ToolStore.settled().then(() => location.reload());
	}

	// ── Earlier copies, in their own IndexedDB database ──
	let opening = null;
	const db = () => opening || (opening = new Promise((ok, no) => {
		const r = indexedDB.open('raiwet-copies', 1);
		r.onupgradeneeded = () => r.result.createObjectStore('copies', { keyPath: 'id' }).createIndex('tool', 'tool');
		r.onsuccess = () => ok(r.result);
		r.onerror = () => no(r.error);
	}));
	const transaction = (mode, work) => db().then(d => new Promise((ok, no) => {
		const t = d.transaction('copies', mode), s = t.objectStore('copies'), out = work(s);
		t.oncomplete = () => ok(out && out.result);
		t.onerror = () => no(t.error);
	}));
	const copies = () => transaction('readonly', s => s.index('tool').getAll(TOOL)).then(list => (list || []).sort((a, b) => b.saved.localeCompare(a.saved)));
	function keepCopy(why) {
		const data = take();
		if (!size(data)) return Promise.resolve();
		const saved = new Date().toISOString();
		return transaction('readwrite', s => s.put({ id: TOOL + '@' + saved, tool: TOOL, saved, why, data }))
			.then(copies).then(list => transaction('readwrite', s => list.slice(COPIES_KEPT).forEach(c => s.delete(c.id))));
	}
	// Once a day, a little after the tool has loaded
	const daily = () => copies().then(list => { if (!list.length || Date.now() - new Date(list[0].saved) > DAY * 0.9) return keepCopy('Daily copy'); }).then(drawCopies).catch(() => {});
	ToolStore.opened.then(async () => {
		// Something saved by an old version of the tool, open in another tab after this one took over: kept as a copy
		if (ToolStore.stray[TOOL]) {
			const saved = new Date().toISOString();
			await transaction('readwrite', s => s.put({ id: TOOL + '@' + saved, tool: TOOL, saved, why: 'From a tab that was still on the old version', data: { [TOOL]: ToolStore.stray[TOOL] } }));
			local.removeItem(TOOL);
		}
	}).catch(() => {}).then(() => setTimeout(daily, 3000));

	// ── A pop-up to confirm, in the tools' own style ──
	function ask(title, text, confirmLabel, onConfirm) {
		const dialog = document.createElement('dialog');
		dialog.className = 'small-dialog';
		dialog.innerHTML = '<div class="dialog-head"><h2></h2><button type="button" data-no>Cancel</button></div><div class="dialog-body"><p></p><div class="row"><button type="button" class="main" data-yes></button><button type="button" data-no>Keep what\u2019s here</button></div></div>';
		dialog.querySelector('h2').textContent = title;
		dialog.querySelector('p').textContent = text;
		dialog.querySelector('[data-yes]').textContent = confirmLabel;
		dialog.querySelectorAll('[data-no]').forEach(b => b.addEventListener('click', () => dialog.close()));
		dialog.querySelector('[data-yes]').addEventListener('click', () => { dialog.close(); onConfirm(); });
		dialog.addEventListener('close', () => dialog.remove());
		(document.querySelector('main') || document.body).append(dialog);
		dialog.showModal();
	}

	// ── Backup file ──────────────────────────────
	function download() {
		const backup = { app: 'raiwet-tools', tool: TOOL, name: NAME, saved: new Date().toISOString(), data: take() };
		const link = document.createElement('a');
		link.href = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 1)], { type: 'application/json' }));
		link.download = `${TOOL}-backup-${today()}.json`;
		document.body.append(link);
		link.click();
		link.remove();
		setTimeout(() => URL.revokeObjectURL(link.href), 60000);
		put('backup', new Date().toISOString());
		put('remind', null);
		drawBanner();
	}
	function restoreFile(file, status) {
		file.text().then(text => {
			let backup = null;
			try { backup = JSON.parse(text); } catch (e) {}
			if (!backup || backup.app !== 'raiwet-tools' || typeof backup.data !== 'object' || !backup.data) return status(`${file.name} isn\u2019t a backup from these tools.`);
			if (backup.tool !== TOOL) return status(`${file.name} is a backup of ${backup.name || backup.tool}, not ${NAME}.`);
			for (const [k, v] of Object.entries(backup.data)) { if (!STORAGE_KEYS.includes(k) || typeof v !== 'string') return status(`${file.name} has something this tool doesn\u2019t keep, so it wasn\u2019t used.`); if (k === TOOL) { try { JSON.parse(v); } catch (e) { return status(`${file.name} is damaged, so it wasn\u2019t used.`); } } }
			ask('Restore this backup?', `Everything ${NAME} keeps on this device will be replaced with the backup from ${when(backup.saved)}. A copy of what\u2019s here now is kept first, under Earlier copies, so you can go back.`, 'Restore', () => keepCopy('Before restoring a backup').then(() => putBack(backup.data)));
		});
	}

	// ── Settings: the backup part ────────────────
	const parts = () => [...document.querySelectorAll('[data-safety]')];
	function drawSettings() {
		for (const section of parts()) {
			if (section.dataset.drawn) continue;
			section.dataset.drawn = '1';
			const copiesOnly = section.dataset.safety === 'copies';
			const status = document.createElement('p');
			status.className = 'muted';
			status.setAttribute('role', 'status');
			if (!copiesOnly) {
				const heading = document.createElement('h3'), about = document.createElement('p'), buttons = document.createElement('div'), downloadButton = document.createElement('button'), restoreButton = document.createElement('button'), fileInput = document.createElement('input');
				heading.textContent = 'Backup';
				about.className = 'muted';
				about.textContent = `Download backup saves everything ${NAME} keeps on this device, as one file: your records, settings and Sheet connection. Restore it here or on another device.`;
				buttons.className = 'row';
				downloadButton.type = restoreButton.type = 'button';
				downloadButton.className = 'main';
				downloadButton.textContent = 'Download backup';
				restoreButton.textContent = 'Restore from a file';
				fileInput.type = 'file';
				fileInput.accept = '.json,application/json';
				fileInput.hidden = true;
				downloadButton.addEventListener('click', download);
				restoreButton.addEventListener('click', () => fileInput.click());
				fileInput.addEventListener('change', () => { if (fileInput.files[0]) restoreFile(fileInput.files[0], t => { status.textContent = t; }); fileInput.value = ''; });
				buttons.append(downloadButton, restoreButton, fileInput);
				section.append(heading, about, buttons, status);
			}
			const copiesHeading = document.createElement('h4'), copiesAbout = document.createElement('p'), copiesList = document.createElement('ul');
			copiesHeading.className = 'safety-h';
			copiesHeading.textContent = 'Earlier copies on this device';
			copiesAbout.className = 'muted small';
			copiesAbout.textContent = 'A copy is kept automatically once a day (the last 10). If something here goes wrong, put one back. With a Google Sheet, the Sheet\u2019s copy still comes back in when it syncs.';
			copiesList.className = 'safety-copies';
			section.append(copiesHeading, copiesAbout, copiesList);
			if (copiesOnly) section.append(status);
		}
		drawCopies();
	}
	function drawCopies() {
		const lists = document.querySelectorAll('.safety-copies');
		if (!lists.length) return;
		copies().then(list => lists.forEach(ul => {
			ul.replaceChildren(...(list.length ? list.map(c => {
				const li = document.createElement('li'), span = document.createElement('span'), b = document.createElement('button');
				span.textContent = `${when(c.saved)} \u00b7 ${c.why}`;
				b.type = 'button';
				b.textContent = 'Put back';
				b.addEventListener('click', () => ask('Put this copy back?', `Everything ${NAME} keeps on this device goes back to how it was on ${when(c.saved)}. A copy of what\u2019s here now is kept first, so you can undo this.`, 'Put it back', () => keepCopy('Before putting back an earlier copy').then(() => putBack(c.data))));
				li.append(span, b);
				return li;
			}) : [Object.assign(document.createElement('li'), { className: 'muted', textContent: 'None yet. The first is kept a few seconds after you open the tool with something saved.' })]));
		})).catch(() => lists.forEach(ul => { ul.replaceChildren(Object.assign(document.createElement('li'), { className: 'muted', textContent: 'This browser can\u2019t keep copies here (a private window, say).' })); }));
	}

	// ── Warnings at the top ──────────────────────
	let state = { connected: false, waiting: 0, problem: '', retry: null };
	function report(update) {
		state = Object.assign(state, update);
		if (state.waiting > 0) { if (!get('waiting')) put('waiting', new Date().toISOString()); } else put('waiting', null);
		if (state.problem && state.problem !== 'offline') { if (!get('problem')) put('problem', new Date().toISOString()); } else put('problem', null);
		drawBanner();
	}
	// true only in an iPhone's or iPad's browser: opened from the Home Screen it's standalone, and elsewhere there's no such thing (a Mac has it, but no touch)
	const canBeErased = navigator.standalone === false && navigator.maxTouchPoints > 1;
	let banner = null;
	function drawBanner() {
		const main = document.querySelector('main.tool') || document.querySelector('main');
		if (!main) return;
		const now = Date.now(), waitSince = get('waiting'), problemSince = get('problem'), backup = get('backup'), remind = get('remind');
		let text = '', actions = [];
		if (state.connected && state.waiting > 0 && waitSince && (now - new Date(waitSince) > DAY || (problemSince && now - new Date(problemSince) > 36e5))) {
			const n = state.waiting === 1 ? '1 change hasn\u2019t' : `${state.waiting} changes haven\u2019t`;
			const why = state.problem === 'key' ? ' The key isn\u2019t accepted: check it in Settings.' : state.problem && state.problem !== 'offline' ? ' Your Sheet isn\u2019t answering.' : '';
			text = `${n} reached your Google Sheet since ${new Date(waitSince).toLocaleDateString('en-CA')}.${why} ${state.waiting === 1 ? 'It\u2019s' : 'They\u2019re'} safe on this device.`;
			if (state.retry) actions.push(['Try again', () => { put('problem', null); state.retry(); }]);
		} else if (!state.connected && canBeErased && !get('home') && (size(take()) > 400 || !main.querySelector('.sync-bar[hidden]'))) {  // early, as the Home Screen's copy starts empty; a page that hides its sync line waits until there's something to lose
			const some = size(take()) > 0;
			text = 'Your iPhone or iPad can erase what\u2019s saved here if you don\u2019t visit for a week. It\u2019s safer on your Home Screen: tap Share, then Add to Home Screen.' + (some ? ' It starts empty there, so download a backup first, then restore it there in Settings.' : '');
			actions.push(['Got it', () => { put('home', '1'); drawBanner(); }]);
			if (some) actions.push(['Download backup', download]);
		} else if (!state.connected && size(take()) > 400 && (!backup || now - new Date(backup) > 30 * DAY) && (!remind || now > Number(remind))) {
			text = backup ? `Your last backup was on ${new Date(backup).toLocaleDateString('en-CA')}. Everything is only on this device.` : 'Everything is only on this device. A backup, or a Google Sheet in Settings, keeps it safe if this device is lost or cleared.';
			actions.push(['Download backup', download], ['Remind me in a week', () => { put('remind', String(now + 7 * DAY)); drawBanner(); }]);
		}
		if (!text) { if (banner) { banner.remove(); banner = null; } return; }
		if (!banner) {
			banner = document.createElement('div');
			banner.className = 'safety-banner';
			banner.setAttribute('role', 'status');
			const bar = main.querySelector('.sync-bar');
			if (bar) bar.after(banner); else main.prepend(banner);
		}
		const p = document.createElement('p'), row = document.createElement('div');
		p.textContent = text;
		row.className = 'safety-actions';
		for (const [label, fn] of actions) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', fn); row.append(b); }
		row.firstChild?.classList.add('main');
		banner.replaceChildren(p, row);
	}

	const style = document.createElement('style');
	style.textContent = `@layer base { .safety-h { margin: 1.2rem 0 0.3rem; } }
		@layer parts {  /* see tool.css */
		.safety-banner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.6rem 1rem; margin: -0.4rem 0 1.4rem; padding: 0.8rem 1rem; border: 2px solid var(--brand); border-radius: 16px; background: color-mix(in srgb, var(--brand) 8%, var(--bg)); }
		.safety-banner p { flex: 1 1 18rem; margin: 0; font-size: 0.95rem; line-height: 1.45; }
		.safety-actions { display: flex; flex-wrap: wrap; gap: 0.5rem; }
		.tool .safety-actions button { min-height: 38px; padding: 0.2rem 1rem; }
		.safety-h { font-size: 1rem; }
		.safety-copies { margin: 0.4rem 0; padding: 0; list-style: none; }
		.safety-copies li { display: flex; align-items: center; justify-content: space-between; gap: 0.8rem; padding: 0.3rem 0; border-bottom: 1px solid var(--pill-bg); font-size: 0.95rem; }
		.safety-copies li::marker { content: none; }
		.tool .safety-copies button { min-height: 34px; padding: 0.1rem 0.9rem; font-weight: 400; }
		}
	`;
	document.head.append(style);

	window.Safety = { report, download, keepCopy };
	ToolStore.afterStart(() => { drawSettings(); drawBanner(); });
})();
