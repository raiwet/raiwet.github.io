// Saving and syncing, shared by every tracker.
//
// Everything is saved on the device first. Changes wait in a queue (D.queue) until they reach
// where else the tracker saves: a Google Sheet, or a file on this computer. Each of those is a
// "backend" that answers one question: here are the changes, now send back these tables. So a
// tracker only says how its data becomes rows (toOps) and how rows become its data (apply),
// and works the same whichever backend is chosen. A new place to save (a NAS, say) is one more
// backend here, and every tracker gets it.
//
//   const SY = ToolSync({
//     tool: 'spending-tracker', name: 'Spending Tracker',
//     data: () => D, keep,                     // what's saved on this device, and how to save it
//     conn: { get: () => ({ url, key }), set: c => … },   // the Sheet's address and key
//     toOps: op => ({ action: 'save', table, headers, formats, rows }),   // a queued change, as rows
//     pull: () => ['Spending', 'Categories'],  // the tables to send back
//     apply: (tables, how) => { … },          // what came back, merged in (how.merging: just switched)
//     everything: () => [ops…],                // every record, for bringing it all to a new place
//     render, shown,                           // after a sync; after the status line changes
//     formats: { xlsx: { label: 'Excel', … } } // other kinds of file (the CPD Tracker's Excel)
//   });
//   SY.queue(op, later)  SY.run()  SY.connected()  SY.kind()  SY.problem  SY.syncing
//   await SY.checkSheet(url, key)  before connecting: false if it's another tracker's Sheet and you said no
//
// A file on this computer needs Chrome or Edge on a computer (the File System Access API). Kept
// in a Koofr, OneDrive or Google Drive folder, the file reaches your other computers too, and
// before every save the tracker reads it, so changes made on another computer are kept.

(function () {
	'use strict';
	const TAB_NAME = /^[A-Za-z][A-Za-z0-9 ()-]{0,40}$/;  // the same rule as the Sheet's script
	const canFile = () => typeof window.showSaveFilePicker === 'function' && typeof window.showOpenFilePicker === 'function';
	const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

	// ── Tables: the Sheet script's rules, for a file ──
	// A table is { headers: [...], rows: [[...], ...] }. Rows match columns by header, the first
	// column is each row's ID, and headers that aren't there yet are added at the end.
	const Tables = {
		run(tables, op) {
			if (!TAB_NAME.test(op.table)) throw new Error('Bad tab name');
			if (op.action === 'delete') {
				const t = tables[op.table], col = t ? t.headers.indexOf(op.id) : -1;
				if (col < 0) return;
				const ids = new Set(op.ids.map(String));
				t.rows = t.rows.filter(r => !ids.has(String(r[col] ?? '')));
				return;
			}
			const t = tables[op.table] || (tables[op.table] = { headers: [], rows: [] });
			for (const h of op.headers) if (!t.headers.includes(h)) t.headers.push(h);
			const was = {};  // a row being replaced keeps what's in columns this save doesn't mention
			if (op.action === 'replace') t.rows = [];
			else if (op.action === 'save') {
				const col = t.headers.indexOf(op.headers[0]), ids = new Set(op.rows.map(r => String(r[0] ?? '')));
				t.rows = t.rows.filter(r => { const id = String(r[col] ?? ''); if (!ids.has(id)) return true; was[id] = r; return false; });
			} else return;
			for (const row of op.rows) {
				const old = was[String(row[0] ?? '')] || [];
				t.rows.push(t.headers.map((h, c) => { const i = op.headers.indexOf(h); return i < 0 ? old[c] ?? '' : row[i] === null || row[i] === undefined ? '' : row[i]; }));
			}
		},
		read(tables, name) {
			const t = tables[name];
			if (!t) return { headers: [], rows: [] };
			const width = t.headers.length;
			return { headers: t.headers.slice(), rows: t.rows.filter(r => r.some(c => c !== '' && c !== null && c !== undefined)).map(r => Array.from({ length: width }, (_, i) => r[i] ?? '')) };
		},
	};

	// The file, laid out to read easily: one row per line
	function pretty(doc) {
		const head = Object.entries(doc).filter(([k]) => k !== 'tables').map(([k, v]) => `\t${JSON.stringify(k)}: ${JSON.stringify(v)}`);
		const tables = Object.entries(doc.tables).map(([name, t]) => {
			const rows = t.rows.length ? '\n' + t.rows.map(r => '\t\t\t\t' + JSON.stringify(r)).join(',\n') + '\n\t\t\t' : '';
			return `\t\t${JSON.stringify(name)}: {\n\t\t\t"headers": ${JSON.stringify(t.headers)},\n\t\t\t"rows": [${rows}]\n\t\t}`;
		});
		return `{\n${head.join(',\n')},\n\t"tables": {${tables.length ? '\n' + tables.join(',\n') + '\n\t' : ''}}\n}\n`;
	}

	// ── Remembering the chosen file (the browser keeps the permission with it, in IndexedDB) ──
	const db = () => new Promise((ok, no) => { const r = indexedDB.open('raiwet-files', 1); r.onupgradeneeded = () => r.result.createObjectStore('handles'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
	async function handles(mode, fn) { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('handles', mode), r = fn(t.objectStore('handles')); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }); }

	const problemError = code => Object.assign(new Error(code), { code });

	// Which tracker keeps which tab, so connecting to another tracker's Sheet by mistake is caught.
	// A new tracker adds its tabs here. (CPD's "Settings" is left out: too general a name to go by.)
	const TABS = {
		'Activities': 'CPD Tracker', 'Claims': 'CPD Tracker', 'Plans': 'CPD Tracker', 'Requirements': 'CPD Tracker',
		'Spending': 'Spending Tracker', 'Categories': 'Spending Tracker',
		'Subscriptions': 'Subscription Tracker', 'Subscription charges': 'Subscription Tracker',
		'Journal': 'Journal',
		'Books': 'Reading Tracker', 'Reading settings': 'Reading Tracker',
		'Body weight': 'Weight Tracker', 'Weight settings': 'Weight Tracker',
		'Sets': 'Workout Tracker', 'Exercises': 'Workout Tracker', 'Workout settings': 'Workout Tracker',
	};

	window.ToolSync = function (o) {
		const D = () => o.data();
		const STORE_KEY = 'sync-store:' + o.tool;  // where this device saves: sheet, file:json, file:xlsx
		// Kinds of file: JSON for every tracker, and any the tracker adds (in its order; it may relabel JSON)
		const JSON_FILE = { label: 'File', ext: '.json', type: 'application/json', what: 'JSON file' };
		const formats = {};
		for (const [k, f] of Object.entries(o.formats || {})) formats[k] = k === 'json' ? Object.assign({}, JSON_FILE, f) : f;
		if (!formats.json) formats.json = JSON_FILE;
		const st = { syncing: false, again: false, applying: false, problem: '', handle: null, handleFor: '', retry: 0 };
		const $ = id => document.getElementById(id);

		// Which backend: the Sheet unless a file was chosen on this device
		const store = () => { try { return localStorage.getItem(STORE_KEY) || o.defaultStore || 'sheet'; } catch (e) { return 'sheet'; } };
		const kind = () => store().split(':')[0];
		const format = () => formats[store().split(':')[1] || 'json'] ? store().split(':')[1] || 'json' : 'json';
		const sheetOn = () => { const c = o.conn.get() || {}; return !!(c.url && c.key); };
		const connected = () => kind() === 'file' ? !!st.handle : sheetOn();

		function queue(op, later) {
			const q = D().queue;
			D().queue = q.filter(x => op.id ? x.id !== op.id : x.type !== op.type);  // a newer change to the same thing replaces the older one
			D().queue.push(op);
			if (st.applying) st.again = true;  // queued while merging: send it straight after
			if (!later) o.keep();
		}

		// Saves to the same table go in one batch, so bringing everything along is one quick request
		function opsFor(sent) {
			const ops = sent.map(o.toOps).filter(Boolean), out = [], saves = {};
			for (const op of ops) {
				if (op.action !== 'save') { out.push(op); continue; }
				const k = op.table + '\n' + op.headers.join('\t');
				if (saves[k]) saves[k].rows = saves[k].rows.concat(op.rows);
				else out.push(saves[k] = Object.assign({}, op, { rows: op.rows.slice() }));
			}
			return out;
		}

		// ── The Sheet ──
		const reach = (url, options) => fetch(url, options).catch(() => { throw problemError(navigator.onLine ? 'unreachable' : 'offline'); });
		async function sheetExchange(ops, pull) {
			const c = o.conn.get();
			const answer = await reach(c.url, { method: 'POST', body: JSON.stringify({ key: c.key, ops, pull }) }).then(r => r.json());  // plain text, which Google accepts from any site
			if (!answer.ok) throw problemError(answer.error === 'key' ? 'key' : 'sheet: ' + answer.error);
			return answer.tables || {};
		}

		// ── Before connecting to a Sheet: is it another tracker's? ──
		// Reads this tracker's tabs and every other tracker's (a tab that isn't there comes back
		// empty; nothing is changed). If the Sheet has another tracker's data and none of this one's,
		// asks first. Tabs this tracker reads anyway (Spending and Subscriptions share) count as its own.
		// Answers true to go ahead. If the Sheet can't be reached, it goes ahead and connecting says why.
		async function checkSheet(url, key) {
			const mine = new Set(o.pull()), theirs = Object.keys(TABS).filter(tab => !mine.has(tab) && TABS[tab] !== o.name);
			let tables;
			try {
				const answer = await fetch(url, { method: 'POST', body: JSON.stringify({ key, ops: [], pull: [...mine, ...theirs] }) }).then(r => r.json());
				if (!answer.ok) return true;
				tables = answer.tables || {};
			} catch (e) { return true; }
			const has = tab => !!(tables[tab] && tables[tab].rows && tables[tab].rows.length);
			if ([...mine].some(has)) return true;
			const others = [...new Set(theirs.filter(has).map(tab => TABS[tab]))];
			if (!others.length) return true;
			const names = others.map((n, i) => (i && i === others.length - 1 ? 'and ' : '') + 'the ' + n).join(others.length > 2 ? ', ' : ' ');
			return confirmUse(`This Sheet already has ${names}\u2019s data, and nothing from the ${o.name} yet. Use it for the ${o.name} too? It would add tabs of its own, and nothing already there would change.`);
		}
		function confirmUse(text) {
			return new Promise(done => {
				const d = document.createElement('dialog');
				d.className = 'small-dialog sync-check';
				d.innerHTML = '<div class="dialog-head"><h2>Use this Sheet?</h2><button type="button" data-no>Cancel</button></div><div class="dialog-body"><p></p><div class="row"><button type="button" class="main" data-yes>Use this Sheet</button><button type="button" data-no>Don\u2019t connect</button></div></div>';
				d.querySelector('p').textContent = text;
				let yes = false;
				d.querySelector('[data-yes]').addEventListener('click', () => { yes = true; d.close(); });
				d.querySelectorAll('[data-no]').forEach(b => b.addEventListener('click', () => d.close()));
				d.addEventListener('close', () => { d.remove(); done(yes); });
				(document.querySelector('main') || document.body).append(d);
				d.showModal();
			});
		}

		// ── A file on this computer ──
		// The file chosen for this place, looked up once (everything asking at startup shares the answer)
		let lookup = null;
		function handle() {
			if (st.handleFor === store() && lookup) return lookup;
			st.handleFor = store();
			const at = store();
			return lookup = (async () => {
				let h = null;
				try { h = await handles('readonly', s => s.get(at + ':' + o.tool)) || null; } catch (e) {}
				if (!h && o.recallFile) try { h = await o.recallFile(format()) || null; } catch (e) {}  // chosen before this layer existed
				if (store() === at) st.handle = h;
				return h;
			})();
		}
		async function permitted(ask) {
			if (!st.handle) return false;
			try {
				if (await st.handle.queryPermission({ mode: 'readwrite' }) === 'granted') return true;
				return !!ask && await st.handle.requestPermission({ mode: 'readwrite' }) === 'granted';
			} catch (e) { return false; }
		}
		// One save at a time, even with the tracker open in two tabs
		const locked = fn => navigator.locks ? navigator.locks.request('raiwet-file:' + o.tool, fn) : fn();
		async function readFile() {
			try { return await st.handle.getFile(); } catch (e) { throw problemError(e && e.name === 'NotFoundError' ? 'missing' : 'locked'); }
		}
		async function write(data) {
			try { const w = await st.handle.createWritable(); await w.write(data); await w.close(); } catch (e) { throw problemError(e && e.name === 'NotFoundError' ? 'missing' : 'locked'); }
		}
		// JSON: what's in the file, the changes applied, written back; then the tables, as the Sheet would send them
		async function jsonExchange(ops, pull) {
			return locked(async () => {
				const f = await readFile(), text = f.size ? await f.text() : '';
				let doc = { app: 'raiwet-tools', tool: o.tool, about: `Saved by the ${o.name} at raiwet.ca/${o.tool}. Open it there; it reads this file before every save.`, saved: '', tables: {} };
				if (text.trim()) {
					try { doc = JSON.parse(text); } catch (e) { throw problemError('other'); }
					if (!doc || doc.app !== 'raiwet-tools' || doc.tool !== o.tool || !doc.tables || typeof doc.tables !== 'object') throw problemError('other');
				}
				if (ops.length || !text.trim()) {
					for (const op of ops) Tables.run(doc.tables, op);
					doc.saved = new Date().toISOString();
					await write(pretty(doc));
				}
				const out = {};
				for (const name of pull) out[name] = Tables.read(doc.tables, name);
				return out;
			});
		}
		// Other kinds of file save everything at once: read what's there (fmt.read, null if it isn't
		// this tracker's), merge it in (fmt.merge), then write it all (fmt.write)
		let seen = null;  // when the file last changed, as we last read or wrote it
		async function wholeFile(fmt) {
			return locked(async () => {
				const f = await readFile();
				if (f.size && f.lastModified !== seen) {
					let got = null;
					try { got = await fmt.read(await f.arrayBuffer()); } catch (e) {}
					if (!got) throw problemError('other');
					st.applying = true;  // anything it queues is saved straight after
					try { fmt.merge(got, f.name); } finally { st.applying = false; }
				}
				await write(await fmt.write());
				try { seen = (await st.handle.getFile()).lastModified; } catch (e) {}
			});
		}

		// ── Syncing ──
		async function run() {
			if (st.syncing) { st.again = true; return; }
			const k = kind();
			if (k === 'file' && !canFile()) return show();
			if (k === 'file' ? !(await handle()) : !sheetOn()) return show();
			if (k === 'file' && !(await permitted(false))) { st.problem = 'allow'; return show(); }
			st.syncing = true;
			st.problem = '';
			clearTimeout(st.retry);
			show();
			const sent = D().queue.slice();
			try {
				const fmt = formats[format()];
				if (k === 'file' && fmt.write) {
					await wholeFile(fmt);
					D().queue = D().queue.filter(op => !sent.includes(op));
				} else {
					const tables = await (k === 'file' ? jsonExchange : sheetExchange)(opsFor(sent), o.pull());
					D().queue = D().queue.filter(op => !sent.includes(op));
					st.applying = true;
					try { o.apply(tables, { merging: !!D().mergeNext, kind: k }); } finally { st.applying = false; }
				}
				D().mergeNext = false;
				D().lastSync = Date.now();
				o.keep();
				if (o.render) o.render();
			} catch (err) {
				st.problem = err instanceof SyntaxError ? 'not data' : err.code || err.message || 'something went wrong';  // SyntaxError: a web page came back, not data
				if (!err.code && !(err instanceof SyntaxError)) console.error(err);
				if (st.problem === 'locked') st.retry = setTimeout(run, 30000);  // try again, in case it was open in another program
			} finally {
				st.syncing = false;
				show();
				if (st.again && !st.problem) { st.again = false; run(); }
				st.again = false;
			}
		}

		// ── What it says ──
		function text() {
			const q = D().queue.length, changes = q === 1 ? '1 change' : `${q} changes`, p = st.problem;
			if (kind() === 'file') {
				const name = st.handle ? st.handle.name : '';
				if (!canFile()) return 'Saving to a file needs Chrome or Edge on a computer. Saved on this device only.';
				if (!st.handle) return 'Saved on this device only. Choose the file to save to in Settings.';
				if (st.syncing) return 'Saving…';
				if (p === 'allow') return `To keep saving to ${name}, tap Allow.`;
				if (p === 'locked') return `Couldn\u2019t save to ${name}. If it\u2019s open in another program, close it; it\u2019ll try again.`;
				if (p === 'missing') return `${name} has been moved or deleted. Reconnect the ${formats[format()].ext} in the Settings.`;
				if (p === 'other') return `${name} isn\u2019t a file this tracker saved, so it was left alone. Choose another in the Settings.`;
				if (p) return `Couldn\u2019t save to ${name}: ${p}.`;
				return q ? `${changes} waiting to save to ${name}.` : `Saved to ${name}.`;
			}
			if (!sheetOn()) return 'Saved on this device only. Turn on sync in Settings.';
			if (st.syncing) return 'Syncing…';
			if (p === 'key') return 'Not syncing: the key is wrong. Check it in Settings.';
			if (p === 'not data') return 'Not syncing: the address sent back a web page, not data. Check that it ends in /exec and the script is deployed with access for Anyone.';
			if (p === 'unreachable') return 'Couldn\u2019t sync. Check the address in Settings, and that the script is deployed with access for Anyone.';
			if (p === 'offline') return q ? `Offline. ${changes} will sync when you're back online.` : 'Offline. Showing what\u2019s on this device.';
			if (p) return `Couldn't sync: ${p}.`;
			return q ? `${changes} waiting to sync.` : 'Synced.';
		}
		function show() {
			const file = kind() === 'file';
			// Warns at the top if changes are stuck. A file saves in one go, so nothing waits once it's chosen.
			if (window.Safety) Safety.report({ connected: file ? !!st.handle && !st.problem : sheetOn(), waiting: file ? (st.problem && st.problem !== 'allow' ? D().queue.length : 0) : D().queue.length, problem: file ? (st.problem === 'allow' ? '' : st.problem) : st.problem, retry: run });
			const line = $('sync-status');
			if (line) {
				// A file that's gone or isn't ours: "Settings" opens Settings at the file choice
				const words = text(), at = words.lastIndexOf('Settings.');
				if (file && (st.problem === 'missing' || st.problem === 'other') && at > 0) {
					const go = document.createElement('button');
					Object.assign(go, { type: 'button', className: 'link', textContent: 'Settings' });
					go.addEventListener('click', openSaving);
					line.replaceChildren(words.slice(0, at), go, '.');
				} else line.textContent = words;
			}
			if (allow) allow.hidden = !(file && st.problem === 'allow');
			showChoice();
			if (o.shown) o.shown();
		}

		// ── Settings: where it saves ──
		// Builds a choice above the Sheet's fields in the Sync section: Google Sheet, or a file.
		let allow = null, box = null;
		function build() {
			const line = $('sync-status');
			if (line) {
				allow = document.createElement('button');
				Object.assign(allow, { type: 'button', className: 'sync-allow', textContent: 'Allow', hidden: true });
				line.after(allow);
				allow.addEventListener('click', async () => { if (await permitted(true)) { st.problem = ''; run(); } });
			}
			const sheetState = $('sheet-state');
			const section = sheetState && sheetState.closest('section');
			if (!section) return;
			const h3 = section.querySelector('h3');
			if (h3 && /^sync$/i.test(h3.textContent.trim())) h3.textContent = 'Saving';
			const sheet = document.createElement('div');
			sheet.className = 'sync-sheet';
			const intro = document.createElement('p');
			intro.className = 'muted';
			intro.textContent = 'Everything saves on this device as you go. Choose where else it goes.';
			const choice = document.createElement('div');
			choice.className = 'choices views sync-store';
			choice.setAttribute('role', 'radiogroup');
			choice.setAttribute('aria-label', 'Save to');
			const options = [['sheet', 'Google Sheet']].concat(Object.entries(formats).map(([k, f]) => ['file:' + k, f.label]));
			choice.style.setProperty('--n', options.length);
			for (const [value, label] of options) {
				const l = document.createElement('label');
				l.innerHTML = `<input type="radio" name="sync-store" value="${value}"><span></span>`;
				l.querySelector('span').textContent = label;
				choice.append(l);
			}
			// Everything after the heading is the Sheet's
			const kids = [...section.children].filter(el => el !== h3);
			sheet.append(...kids);
			box = document.createElement('div');
			box.className = 'sync-file';
			box.hidden = true;
			box.innerHTML = `<div class="sync-alert" role="alert" hidden><b></b> <span></span></div><p class="sheet-state">${CHECK}<span></span></p><p class="muted sync-file-about"></p><div class="row"><button type="button" class="main" data-file="new">Create a new file</button><button type="button" data-file="open">Use an existing file</button></div><p class="muted" role="status" data-file-status></p>`;
			if (h3) h3.after(intro, choice, box, sheet); else section.prepend(intro, choice, box, sheet);
			choice.addEventListener('change', e => { if (e.target.name === 'sync-store') choose(e.target.value); });
			box.querySelector('[data-file=new]').addEventListener('click', () => pick(false));
			box.querySelector('[data-file=open]').addEventListener('click', () => pick(true));
		}
		function showChoice(message) {
			if (!box) return;
			const section = box.closest('section'), value = store(), file = kind() === 'file', fmt = formats[format()];
			section.querySelectorAll('[name=sync-store]').forEach(r => { r.checked = r.value === value; });
			box.hidden = !file;
			section.querySelector('.sync-sheet').hidden = file;
			if (!file) return;
			const ok = !!st.handle && !st.problem;
			box.querySelector('.sheet-state').className = 'sheet-state' + (ok ? ' on' : '') + (st.handle && st.problem && st.problem !== 'allow' ? ' trouble' : '');
			box.querySelector('.sheet-state span').textContent = !canFile() ? 'Needs Chrome or Edge on a computer' : !st.handle ? 'No file chosen' : ok ? `Saving to ${st.handle.name}` : st.handle.name;
			box.querySelector('.sync-file-about').textContent = fmt.about || `A ${fmt.what || 'file'} on this computer, saved after every change. Before each save the tracker reads it, so nothing in it is lost. Keep it in a Koofr, OneDrive or Google Drive folder and it reaches your other computers too. Works in Chrome or Edge on a computer.`;
			box.querySelectorAll('[data-file]').forEach(b => { b.disabled = !canFile(); });
			// The file's gone missing, or isn't this tracker's: say so at the top, and what to do
			const alert = box.querySelector('.sync-alert'), gone = st.problem === 'missing', other = st.problem === 'other';
			alert.hidden = !(st.handle && (gone || other));
			if (!alert.hidden) {
				alert.querySelector('b').textContent = gone ? `${st.handle.name} has been moved or deleted.` : `${st.handle.name} isn\u2019t a file this tracker saved, so it was left alone.`;
				// The button names are links that do what the buttons below do
				const act = (words, existing) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'link'; b.append(Object.assign(document.createElement('b'), { textContent: words })); b.addEventListener('click', () => pick(existing)); return b; };
				alert.querySelector('span').replaceChildren(gone ? 'Everything is still saved on this device. Find the file again with ' : 'Choose one it made with ', act('Use an existing file', true), ', or start a fresh one with ', act('Create a new file', false), '.');
			}
			if (message !== undefined) box.querySelector('[data-file-status]').textContent = message;
		}
		function openSaving() {
			const open = document.getElementById('open-settings');
			if (open) open.click();
			setTimeout(() => { if (box) box.closest('section').scrollIntoView({ block: 'start' }); }, 50);
		}
		// Switching brings everything on this device along to the new place
		function bringAlong() {
			if (o.onSwitch) return o.onSwitch();
			for (const op of (o.everything ? o.everything() : [])) queue(op, true);
			o.keep();
		}
		async function choose(value) {
			const was = store();
			if (value === was) return;
			try { localStorage.setItem(STORE_KEY, value); } catch (e) {}
			st.problem = '';
			st.handleFor = '';
			seen = null;
			clearTimeout(st.retry);
			if (kind() === 'file') await handle();
			if (connected()) bringAlong();
			show();
			run();
		}
		async function pick(existing) {
			const fmt = formats[format()], types = [{ description: fmt.what || fmt.label, accept: { [fmt.type]: [fmt.ext] } }];
			let h;
			try { h = existing ? (await showOpenFilePicker({ types }))[0] : await showSaveFilePicker({ suggestedName: o.tool + fmt.ext, types }); } catch (e) { return; }  // cancelled
			st.handle = h;
			st.handleFor = store();
			lookup = Promise.resolve(h);
			seen = null;
			if (!(await permitted(true))) { st.problem = 'allow'; show(); return showChoice('The browser didn\u2019t allow changing that file.'); }
			// A file of the wrong kind, chosen to open, is left alone; one chosen to save over is replaced
			if (existing && !(await ours(h, fmt))) { st.handle = null; st.handleFor = ''; lookup = null; show(); return showChoice('That isn\u2019t a file this tracker saved. Choose one it made, or make a new one.'); }
			if (!existing) await write(fmt.write ? await fmt.write() : '').catch(() => {});
			try { await handles('readwrite', s => s.put(h, store() + ':' + o.tool)); } catch (e) {}
			st.problem = '';
			bringAlong();
			await run();
			showChoice(st.problem ? text() : '');  // the state above already says it's saving
		}
		async function ours(h, fmt) {
			try {
				const f = await h.getFile();
				if (!f.size) return true;
				if (fmt.read) return !!(await fmt.read(await f.arrayBuffer()));
				const doc = JSON.parse(await f.text());
				return !!doc && doc.app === 'raiwet-tools' && doc.tool === o.tool && !!doc.tables;
			} catch (e) { return false; }
		}

		if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
		// A file is quick to read, so another computer's changes come in whenever the tracker is looked at again
		document.addEventListener('visibilitychange', () => { if (!document.hidden && kind() === 'file') run(); });
		handle().then(show);  // the file chosen before, if any

		return {
			queue, run, show, text, connected, sheetOn, kind, Tables, checkSheet,
			get problem() { return st.problem; }, set problem(v) { st.problem = v; },
			get syncing() { return st.syncing; },
			fileName: () => st.handle ? st.handle.name : '',
		};
	};
	window.ToolSync.Tables = Tables;
})();
