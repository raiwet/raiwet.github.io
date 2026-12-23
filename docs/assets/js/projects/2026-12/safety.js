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
//     backup in 30 days.
// The tool tells it how syncing is going by calling Safety.report({...}) from showSync,
// and has an empty <section class="part" data-safety> in Settings for the backup part
// (data-safety="copies" shows only the earlier copies, for a tool with its own backup).
//   <script src="/assets/js/projects/2026-12/safety.js" data-keys="journal journal-sheet" data-name="Journal" defer></script>
(function () {
	const me = document.currentScript;
	const KEYS = ((me && me.dataset.keys) || '').split(/\s+/).filter(Boolean);
	const NAME = (me && me.dataset.name) || document.title;
	const TOOL = KEYS[0];
	if (!TOOL) return;
	const KEEP = 10, DAY = 864e5;
	const local = window.localStorage;
	const own = k => 'safety:' + TOOL + ':' + k;
	const get = k => { try { return local.getItem(own(k)); } catch (e) { return null; } };
	const put = (k, v) => { try { if (v === null) local.removeItem(own(k)); else local.setItem(own(k), v); } catch (e) {} };
	const today = () => new Date().toLocaleDateString('en-CA');
	const when = iso => { const d = new Date(iso); return `${d.toLocaleDateString('en-CA')} ${d.toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' })}`; };

	// Everything the tool keeps, as text, key by key
	const take = () => { const out = {}; for (const k of KEYS) { const v = local.getItem(k); if (v !== null) out[k] = v; } return out; };
	const size = data => Object.values(data).reduce((n, v) => n + v.length, 0);
	function putBack(data) {
		for (const k of KEYS) { if (k in data) local.setItem(k, data[k]); else local.removeItem(k); }
		location.reload();
	}

	// ── Earlier copies, in their own IndexedDB database ──
	let opening = null;
	const db = () => opening || (opening = new Promise((ok, no) => {
		const r = indexedDB.open('raiwet-copies', 1);
		r.onupgradeneeded = () => r.result.createObjectStore('copies', { keyPath: 'id' }).createIndex('tool', 'tool');
		r.onsuccess = () => ok(r.result);
		r.onerror = () => no(r.error);
	}));
	const tx = (mode, work) => db().then(d => new Promise((ok, no) => {
		const t = d.transaction('copies', mode), s = t.objectStore('copies'), out = work(s);
		t.oncomplete = () => ok(out && out.result);
		t.onerror = () => no(t.error);
	}));
	const copies = () => tx('readonly', s => s.index('tool').getAll(TOOL)).then(list => (list || []).sort((a, b) => b.saved.localeCompare(a.saved)));
	function keepCopy(why) {
		const data = take();
		if (!size(data)) return Promise.resolve();
		const saved = new Date().toISOString();
		return tx('readwrite', s => s.put({ id: TOOL + '@' + saved, tool: TOOL, saved, why, data }))
			.then(copies).then(list => tx('readwrite', s => list.slice(KEEP).forEach(c => s.delete(c.id))));
	}
	// Once a day, a little after the tool has loaded
	setTimeout(() => copies().then(list => { if (!list.length || Date.now() - new Date(list[0].saved) > DAY * 0.9) return keepCopy('Daily copy'); }).then(drawCopies).catch(() => {}), 3000);

	// ── A pop-up to confirm, in the tools' own style ──
	function ask(title, text, yes, then) {
		const d = document.createElement('dialog');
		d.className = 'small-dialog';
		d.innerHTML = '<div class="dialog-head"><h2></h2><button type="button" data-no>Cancel</button></div><div class="dialog-body"><p></p><div class="row"><button type="button" class="main" data-yes></button><button type="button" data-no>Keep what\u2019s here</button></div></div>';
		d.querySelector('h2').textContent = title;
		d.querySelector('p').textContent = text;
		d.querySelector('[data-yes]').textContent = yes;
		d.querySelectorAll('[data-no]').forEach(b => b.addEventListener('click', () => d.close()));
		d.querySelector('[data-yes]').addEventListener('click', () => { d.close(); then(); });
		d.addEventListener('close', () => d.remove());
		(document.querySelector('main') || document.body).append(d);
		d.showModal();
	}

	// ── Backup file ──────────────────────────────
	function download() {
		const file = { app: 'raiwet-tools', tool: TOOL, name: NAME, saved: new Date().toISOString(), data: take() };
		const a = document.createElement('a');
		a.href = URL.createObjectURL(new Blob([JSON.stringify(file, null, 1)], { type: 'application/json' }));
		a.download = `${TOOL}-backup-${today()}.json`;
		document.body.append(a);
		a.click();
		a.remove();
		setTimeout(() => URL.revokeObjectURL(a.href), 60000);
		put('backup', new Date().toISOString());
		put('remind', null);
		draw();
	}
	function restoreFile(f, status) {
		f.text().then(text => {
			let b = null;
			try { b = JSON.parse(text); } catch (e) {}
			if (!b || b.app !== 'raiwet-tools' || typeof b.data !== 'object' || !b.data) return status(`${f.name} isn\u2019t a backup from these tools.`);
			if (b.tool !== TOOL) return status(`${f.name} is a backup of ${b.name || b.tool}, not ${NAME}.`);
			for (const [k, v] of Object.entries(b.data)) { if (!KEYS.includes(k) || typeof v !== 'string') return status(`${f.name} has something this tool doesn\u2019t keep, so it wasn\u2019t used.`); if (k === TOOL) { try { JSON.parse(v); } catch (e) { return status(`${f.name} is damaged, so it wasn\u2019t used.`); } } }
			ask('Restore this backup?', `Everything ${NAME} keeps on this device will be replaced with the backup from ${when(b.saved)}. A copy of what\u2019s here now is kept first, under Earlier copies, so you can go back.`, 'Restore', () => keepCopy('Before restoring a backup').then(() => putBack(b.data)));
		});
	}

	// ── Settings: the backup part ────────────────
	const parts = () => [...document.querySelectorAll('[data-safety]')];
	function drawSettings() {
		for (const box of parts()) {
			if (box.dataset.drawn) continue;
			box.dataset.drawn = '1';
			const copiesOnly = box.dataset.safety === 'copies';
			const status = document.createElement('p');
			status.className = 'muted';
			status.setAttribute('role', 'status');
			if (!copiesOnly) {
				const h = document.createElement('h3'), p = document.createElement('p'), row = document.createElement('div'), dl = document.createElement('button'), up = document.createElement('button'), file = document.createElement('input');
				h.textContent = 'Backup';
				p.className = 'muted';
				p.textContent = `Download backup saves everything ${NAME} keeps on this device, as one file: your records, settings and Sheet connection. Restore it here or on another device.`;
				row.className = 'row';
				dl.type = up.type = 'button';
				dl.className = 'main';
				dl.textContent = 'Download backup';
				up.textContent = 'Restore from a file';
				file.type = 'file';
				file.accept = '.json,application/json';
				file.hidden = true;
				dl.addEventListener('click', download);
				up.addEventListener('click', () => file.click());
				file.addEventListener('change', () => { if (file.files[0]) restoreFile(file.files[0], t => { status.textContent = t; }); file.value = ''; });
				row.append(dl, up, file);
				box.append(h, p, row, status);
			}
			const h2 = document.createElement('h4'), p2 = document.createElement('p'), list = document.createElement('ul');
			h2.className = 'safety-h';
			h2.textContent = 'Earlier copies on this device';
			p2.className = 'muted small';
			p2.textContent = 'A copy is kept automatically once a day (the last 10). If something here goes wrong, put one back. With a Google Sheet, the Sheet\u2019s copy still comes back in when it syncs.';
			list.className = 'safety-copies';
			box.append(h2, p2, list);
			if (copiesOnly) box.append(status);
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
	function report(s) {
		state = Object.assign(state, s);
		if (state.waiting > 0) { if (!get('waiting')) put('waiting', new Date().toISOString()); } else put('waiting', null);
		if (state.problem && state.problem !== 'offline') { if (!get('problem')) put('problem', new Date().toISOString()); } else put('problem', null);
		draw();
	}
	let banner = null;
	function draw() {
		const main = document.querySelector('main.tool') || document.querySelector('main');
		if (!main) return;
		const now = Date.now(), waitSince = get('waiting'), probSince = get('problem'), backup = get('backup'), remind = get('remind');
		let text = '', actions = [];
		if (state.connected && state.waiting > 0 && waitSince && (now - new Date(waitSince) > DAY || (probSince && now - new Date(probSince) > 36e5))) {
			const n = state.waiting === 1 ? '1 change hasn\u2019t' : `${state.waiting} changes haven\u2019t`;
			const why = state.problem === 'key' ? ' The key isn\u2019t accepted: check it in Settings.' : state.problem && state.problem !== 'offline' ? ' Your Sheet isn\u2019t answering.' : '';
			text = `${n} reached your Google Sheet since ${new Date(waitSince).toLocaleDateString('en-CA')}.${why} ${state.waiting === 1 ? 'It\u2019s' : 'They\u2019re'} safe on this device.`;
			if (state.retry) actions.push(['Try again', () => { put('problem', null); state.retry(); }]);
		} else if (!state.connected && size(take()) > 400 && (!backup || now - new Date(backup) > 30 * DAY) && (!remind || now > Number(remind))) {
			text = backup ? `Your last backup was on ${new Date(backup).toLocaleDateString('en-CA')}. Everything is only on this device.` : 'Everything is only on this device. A backup, or a Google Sheet in Settings, keeps it safe if this device is lost or cleared.';
			actions.push(['Download backup', download], ['Remind me in a week', () => { put('remind', String(now + 7 * DAY)); draw(); }]);
		}
		if (!text) { if (banner) { banner.remove(); banner = null; } return; }
		if (!banner) {
			banner = document.createElement('div');
			banner.className = 'safety-banner';
			banner.setAttribute('role', 'status');
			const bar = main.querySelector('.sync-bar, .bar');
			if (bar) bar.after(banner); else main.prepend(banner);
		}
		const p = document.createElement('p'), row = document.createElement('div');
		p.textContent = text;
		row.className = 'safety-actions';
		for (const [label, fn] of actions) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', fn); row.append(b); }
		banner.replaceChildren(p, row);
	}

	const style = document.createElement('style');
	style.textContent = `
		.safety-banner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.6rem 1rem; margin: -0.4rem 0 1.4rem; padding: 0.8rem 1rem; border: 2px solid var(--brand); border-radius: 16px; background: color-mix(in srgb, var(--brand) 8%, var(--bg)); }
		.safety-banner p { flex: 1 1 18rem; margin: 0; font-size: 0.95rem; line-height: 1.45; }
		.safety-actions { display: flex; flex-wrap: wrap; gap: 0.5rem; }
		.tool .safety-actions button { min-height: 38px; padding: 0.2rem 1rem; }
		.tool .safety-actions button:first-child { background: var(--brand); border-color: var(--brand); color: var(--brand-ink); }
		.safety-h { margin: 1.2rem 0 0.3rem; font-size: 1rem; }
		.safety-copies { margin: 0.4rem 0 0; padding: 0 !important; list-style: none; }
		.safety-copies li { display: flex; align-items: center; justify-content: space-between; gap: 0.8rem; padding: 0.3rem 0; border-bottom: 1px solid var(--pill-bg); font-size: 0.95rem; }
		.safety-copies li::marker { content: none; }
		.tool .safety-copies button { min-height: 34px; padding: 0.1rem 0.9rem; font-weight: 400; }
	`;
	document.head.append(style);

	window.Safety = { report, download, keepCopy };
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { drawSettings(); draw(); }); else { drawSettings(); draw(); }
})();
