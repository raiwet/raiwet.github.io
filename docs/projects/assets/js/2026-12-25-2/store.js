// What the tools keep on this device
// ----------------------------------
// A tool's records are kept in the browser's IndexedDB database, which holds far more than
// localStorage (that's about 5 MB, shared by everything on raiwet.ca). Name what a tool keeps there
// in data-main, its own first, and load this in the <head>, before the tool's other scripts:
//   <script src="/projects/assets/js/2026-12-25-2/store.js" data-main="journal"></script>
//
// IndexedDB answers a moment later rather than straight away. So this reads it all into memory as the
// page opens, and the tool starts once it's there (Tracker.start, in tracker.js). After that, reading
// is instant, and each save goes to the database as it's made.
//   ToolStore.opened               a promise: it's all in memory
//   ToolStore.get(key)             the text kept under that name, or null
//   ToolStore.set(key, text)       keeps it
//   ToolStore.remove(key)
//   ToolStore.settled()            a promise: every save so far has reached the database
//   ToolStore.afterStart(run)      runs it once the tool has started (or, with no data-main, once the page is there)
//   ToolStore.stray                what an old version of the tool saved after this one took over, for safety.js
// The page hears 'store-changed' (detail: the key) when another tab saves, and 'store-failed' if a save didn't work.
//
// Small things (settings, the Sheet's address, where you were) stay in localStorage. They're copied to
// IndexedDB as well, and put back if localStorage is ever found empty.
//
// Clearing site data in the browser clears all of it, on purpose: that's your choice. What's off this
// device (your Google Sheet, a file, a downloaded backup) is what keeps your data safe from that.
(function () {
	const MAIN = ((document.currentScript && document.currentScript.dataset.main) || '').split(/\s+/).filter(Boolean);
	const OWN = MAIN[0];
	let local = null;
	try { local = window.localStorage; } catch (e) {}  // storage turned off
	const proto = Storage.prototype, set = proto.setItem, remove = proto.removeItem, wipe = proto.clear;

	function database(name, table) {
		let opening = null;
		const open = () => opening || (opening = new Promise((ok, no) => {
			if (!window.indexedDB) return no(new Error('no IndexedDB'));
			const late = setTimeout(() => no(new Error('IndexedDB didn\u2019t answer')), 6000);
			const request = indexedDB.open(name, 1);
			request.onupgradeneeded = () => request.result.createObjectStore(table);
			request.onsuccess = () => { clearTimeout(late); request.result.onclose = () => { opening = null; }; ok(request.result); };
			request.onerror = () => { clearTimeout(late); no(request.error); };
		}).catch(err => { opening = null; throw err; }));
		const once = (mode, work) => open().then(db => new Promise((ok, no) => {
			const job = db.transaction(table, mode), out = work(job.objectStore(table));
			job.oncomplete = () => ok(out && out.result);
			job.onerror = job.onabort = () => no(job.error || new Error('not saved'));
		}));
		// An iPhone can drop the connection while the page is in the background, so try once more with a new one
		return (mode, work) => once(mode, work).catch(err => { if (err && err.name === 'QuotaExceededError') throw err; opening = null; return once(mode, work); });
	}

	// ── The records ──────────────────────────────
	const records = database('raiwet-saved', 'saved');  // key -> { text, saved: when, in milliseconds }
	const memory = new Map(), inDatabase = new Set(), unsaved = new Map(), stray = {};
	const channel = window.BroadcastChannel && MAIN.length ? new BroadcastChannel('raiwet-saved') : null;
	const say = (event, key) => dispatchEvent(new CustomEvent(event, { detail: key }));
	const read = key => { try { return local && local.getItem(key); } catch (e) { return null; } };

	// The page can close before a save has finished. So a save still on its way as the page is put away
	// also goes in localStorage, which is done at once, and is taken from there next time.
	let away = false;
	const spareKey = key => 'saving:' + key, keptKey = key => 'kept:' + key;  // kept: this device's copy is in the database
	const spareOf = key => { try { return JSON.parse(read(spareKey(key))); } catch (e) { return null; } };
	const keepSpare = (key, record) => { try { set.call(local, spareKey(key), JSON.stringify(record)); } catch (e) {} };
	const dropSpare = (key, record) => { const spare = spareOf(key); if (spare && spare.saved <= record.saved) remove.call(local, spareKey(key)); };
	const putAway = () => unsaved.forEach((record, key) => keepSpare(key, record));
	addEventListener('pagehide', () => { away = true; putAway(); });
	addEventListener('pageshow', () => { away = false; });

	function write(key, record) {
		unsaved.set(key, record);
		if (away || document.hidden) keepSpare(key, record);
		return records('readwrite', table => {
			const request = table.put(record, key);
			if (table.transaction.commit) table.transaction.commit();  // finish now, rather than when the page is next idle
			return request;
		}).then(() => dropSpare(key, record), () => { keepSpare(key, record); say('store-failed', key); })
			.then(() => { if (unsaved.get(key) === record) unsaved.delete(key); });
	}
	const get = key => memory.has(key) ? memory.get(key).text : read(key);
	function keep(key, text) {
		if (!inDatabase.has(key)) return local.setItem(key, text);  // another tool's that hasn't moved yet, or no database here
		const record = { text, saved: Math.max(Date.now(), (memory.get(key) || { saved: 0 }).saved + 1) };
		memory.set(key, record);
		write(key, record);
		if (channel) channel.postMessage({ key, record });
	}
	function forget(key) {
		if (!inDatabase.has(key)) return local && local.removeItem(key);
		memory.delete(key);
		const gone = records('readwrite', table => table.delete(key)).catch(() => {}).then(() => { if (unsaved.get(key) === gone) unsaved.delete(key); });
		unsaved.set(key, gone);
		remove.call(local, spareKey(key));
	}
	const settled = () => new Promise(ok => { const look = () => unsaved.size ? setTimeout(look, 10) : ok(); look(); });

	// From another tab, or from the database after this one was asleep
	function take(key, record) {
		inDatabase.add(key);
		if (memory.has(key) && memory.get(key).saved >= record.saved) return;
		memory.set(key, record);
		say('store-changed', key);
	}
	if (channel) channel.onmessage = e => { if (MAIN.includes(e.data.key)) take(e.data.key, e.data.record); };
	if (MAIN.length) {
		addEventListener('storage', e => { if (MAIN.includes(e.key) && !inDatabase.has(e.key)) say('store-changed', e.key); });
		document.addEventListener('visibilitychange', () => {
			if (document.hidden) return putAway();
			for (const key of inDatabase) records('readonly', table => table.get(key)).then(record => { if (record) take(key, record); }).catch(() => {});
		});
	}

	async function open() {
		if (!MAIN.length || !local) return;
		let failed = false;
		for (const key of MAIN) {
			const before = read(key), spare = spareOf(key);
			let record;
			try {
				// What was in localStorage before moves in, the first time (this tool's own: another tool moves its own).
				// Looking and adding in one step, so two tabs opening at once can't undo each other.
				await records('readwrite', table => {
					const look = table.get(key);
					look.onsuccess = () => {
						record = look.result;
						if (spare && (!record || spare.saved > record.saved)) table.put(record = spare, key);
						if (!record && key === OWN && before !== null) table.put(record = { text: before, saved: Date.now() }, key);
					};
				});
			} catch (err) {
				if (read(keptKey(key)) !== null) throw err;  // it's in there and can't be read: starting empty would look like it's gone
				failed = true;  // no database here (some private windows): localStorage, as before
				continue;
			}
			if (failed || (!record && key !== OWN)) continue;
			inDatabase.add(key);
			if (record) memory.set(key, record);
			if (record && spare) dropSpare(key, record);
			if (key !== OWN) continue;
			try { set.call(local, keptKey(key), '1'); } catch (e) {}
			if (before === null) continue;
			if (before !== record.text) { stray[key] = before; continue; }  // saved since by an old version, still open somewhere
			remove.call(local, key);
			copies('readwrite', table => table.delete(key)).catch(() => {});  // its old second copy would only go stale
			if (channel) channel.postMessage({ key, record });
		}
	}

	// ── The small things' second copy ────────────
	const MARK = 'store:copied';  // in localStorage while it's intact; gone if it was wiped
	const NOT_COPIED = /^(store:copied|saving:|kept:)/;
	const copies = database('raiwet-tools', 'copies');
	let ready = false, timer = 0, cleared = false;
	const waiting = new Map();  // key -> text, or null to remove
	function flush() {
		timer = 0;
		if (!ready) return;
		const batch = [...waiting], wipeAll = cleared;
		waiting.clear();
		cleared = false;
		if (!batch.length && !wipeAll) return;
		const saved = new Date().toISOString();
		copies('readwrite', table => {
			if (wipeAll) table.clear();
			for (const [key, text] of batch) { if (text === null) table.delete(key); else table.put({ text, saved }, key); }
		}).catch(() => {});  // the copy is a spare: never let it get in the tool's way
	}
	const later = () => { if (!timer) timer = setTimeout(flush, 250); };

	function copySmallThings() {
		// Every save, removal or clear also goes to the copy
		proto.setItem = function (key, value) {
			if (this === local && !NOT_COPIED.test(key)) { waiting.set(String(key), String(value)); later(); }
			return set.call(this, key, value);  // if this one fails (full), the copy still has it
		};
		proto.removeItem = function (key) {
			if (this === local && !NOT_COPIED.test(key)) { waiting.set(String(key), null); later(); }
			return remove.call(this, key);
		};
		proto.clear = function () {
			if (this === local) { waiting.clear(); cleared = true; later(); }
			return wipe.call(this);
		};
		addEventListener('pagehide', flush);
		document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

		// On opening: is localStorage intact?
		const intact = local.getItem(MARK) !== null;
		let keys = [], values = [];
		return copies('readonly', table => {
			table.getAllKeys().onsuccess = e => { keys = e.target.result; };
			table.getAll().onsuccess = e => { values = e.target.result; };
		}).then(() => {
			let again = false;
			try { again = sessionStorage.getItem('store:restored') === '1'; } catch (e) {}
			if (!intact && keys.length && !again) {
				// It was emptied but the copy survived: put it back, and start the tool again with it
				try {
					keys.forEach((key, i) => set.call(local, key, values[i].text));
					set.call(local, MARK, new Date().toISOString());
					try { sessionStorage.setItem('store:restored', '1'); } catch (e) {}
					location.reload();
					return;
				} catch (e) { /* no room to put it back: carry on, and keep the copy as it is */ waiting.clear(); return; }
			}
			try { sessionStorage.removeItem('store:restored'); } catch (e) {}
			// Bring the copy up to date with what's here now: the first time, or after a save the
			// page closed too soon to copy (anything that differs, or that the copy doesn't have)
			const had = new Map(keys.map((key, i) => [key, values[i] && values[i].text]));
			for (let i = 0; i < local.length; i++) { const key = local.key(i); if (!NOT_COPIED.test(key) && !MAIN.includes(key) && !waiting.has(key) && had.get(key) !== local.getItem(key)) waiting.set(key, local.getItem(key)); }
			if (!intact) { try { set.call(local, MARK, new Date().toISOString()); } catch (e) {} }
			ready = true;
			flush();
		}).catch(() => {});  // no IndexedDB (a private window, say): the tools work as before
	}
	if (local && window.indexedDB) copySmallThings();

	// ── Ask the browser not to clear it when space is low ──
	// Firefox asks the person first, so there it's left alone rather than interrupting.
	if (navigator.storage && navigator.storage.persist && !/Firefox\//.test(navigator.userAgent)) {
		navigator.storage.persisted().then(yes => yes || navigator.storage.persist()).catch(() => {});
	}

	// ── Starting ─────────────────────────────────
	const page = new Promise(ok => { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => ok()); else ok(); });
	let start;
	const started = new Promise(ok => { start = ok; });
	const opened = open();
	opened.catch(err => page.then(() => {
		console.error(err);
		const box = document.createElement('div'), words = document.createElement('p'), again = document.createElement('button');
		box.className = 'script-update';
		box.id = 'store-problem';
		box.setAttribute('role', 'alert');
		words.textContent = 'What you\u2019ve saved couldn\u2019t be opened just now. It\u2019s still on this device, and nothing has been changed. Close any other tabs with this tool, then try again.';
		again.type = 'button';
		again.textContent = 'Try again';
		again.addEventListener('click', () => location.reload());
		box.append(words, again);
		(document.querySelector('main') || document.body).prepend(box);
		document.documentElement.classList.remove('remembering');  // remember.js keeps the page hidden until the tool starts
	}));
	const run = then => then.then(() => page);

	window.ToolStore = {
		opened, get, set: keep, remove: forget, settled, stray,
		start: () => { start(); page.then(() => { document.documentElement.dataset.started = ''; }); },
		afterStart: work => { run(MAIN.length ? started : Promise.resolve()).then(() => work()); },
		// For a tool that wants to show it: { copy, persistent }
		status: () => Promise.all([
			copies('readonly', table => table.count()).then(() => true, () => false),
			navigator.storage && navigator.storage.persisted ? navigator.storage.persisted().catch(() => false) : false,
		]).then(([copy, persistent]) => ({ copy, persistent })),
	};
})();
