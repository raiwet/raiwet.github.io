// A second copy of what the tools keep on this device
// ---------------------------------------------------
// The tools save to the browser's localStorage. This keeps a copy of every save in the
// browser's IndexedDB database too, which holds far more and is sturdier. If localStorage
// is ever found empty while that copy survives, the copy is put back and the page reloads,
// so the tool opens with your data. It also asks the browser not to clear the site's
// storage when space runs low ("persistent" storage).
//
// It sits underneath the tools: they go on saving to localStorage as before. Load it in
// the <head>, before the tool's own code, so it sees every save.
//   <script src="/projects/assets/js/2026-12-25/store.js"></script>
//
// Clearing site data in the browser clears both copies, on purpose: that is your choice.
// The copies off this device (your Google Sheet, an Excel file, a downloaded backup) are
// what keep your data safe from that.
(function () {
	let local;
	try { local = window.localStorage; } catch (e) { return; }  // storage turned off: nothing to copy
	if (!local || !window.indexedDB) return;

	const MARK = 'store:copied';  // in localStorage while it's intact; gone if it was wiped
	const proto = Storage.prototype, set = proto.setItem, remove = proto.removeItem, wipe = proto.clear;
	let ready = false, timer = 0, cleared = false;
	const waiting = new Map();  // key -> text, or null to remove

	// ── The copy, in IndexedDB ───────────────────
	let opening = null;
	const db = () => opening || (opening = new Promise((ok, no) => {
		const r = indexedDB.open('raiwet-tools', 1);
		r.onupgradeneeded = () => r.result.createObjectStore('copies');
		r.onsuccess = () => ok(r.result);
		r.onerror = () => no(r.error);
		r.onblocked = () => no(new Error('blocked'));
	}));
	const run = (mode, work) => db().then(d => new Promise((ok, no) => {
		const t = d.transaction('copies', mode), s = t.objectStore('copies'), out = work(s);
		t.oncomplete = () => ok(out && out.result);
		t.onerror = () => no(t.error);
		t.onabort = () => no(t.error);
	}));
	function flush() {
		timer = 0;
		if (!ready) return;
		const batch = [...waiting], wipeAll = cleared;
		waiting.clear();
		cleared = false;
		if (!batch.length && !wipeAll) return;
		const saved = new Date().toISOString();
		run('readwrite', s => {
			if (wipeAll) s.clear();
			for (const [k, v] of batch) { if (v === null) s.delete(k); else s.put({ text: v, saved }, k); }
		}).catch(() => {});  // the copy is a spare: never let it get in the tool's way
	}
	const later = () => { if (!timer) timer = setTimeout(flush, 250); };

	// ── Every save, removal or clear also goes to the copy ──
	proto.setItem = function (key, value) {
		if (this === local && key !== MARK) { waiting.set(String(key), String(value)); later(); }
		return set.call(this, key, value);  // if this one fails (full), the copy still has it
	};
	proto.removeItem = function (key) {
		if (this === local && key !== MARK) { waiting.set(String(key), null); later(); }
		return remove.call(this, key);
	};
	proto.clear = function () {
		if (this === local) { waiting.clear(); cleared = true; later(); }
		return wipe.call(this);
	};
	addEventListener('pagehide', flush);
	document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

	// ── On opening: is localStorage intact? ──────
	const intact = local.getItem(MARK) !== null;
	db().then(d => new Promise(ok => {
		const t = d.transaction('copies', 'readonly'), s = t.objectStore('copies'), keys = s.getAllKeys(), values = s.getAll();
		t.oncomplete = () => ok({ keys: keys.result || [], values: values.result || [] });
		t.onerror = () => ok({ keys: [], values: [] });
	})).then(({ keys, values }) => {
		let again = false;
		try { again = sessionStorage.getItem('store:restored') === '1'; } catch (e) {}
		if (!intact && keys.length && !again) {
			// localStorage was emptied but the copy survived: put it back, and start the tool again with it
			try {
				keys.forEach((k, i) => set.call(local, k, values[i].text));
				set.call(local, MARK, new Date().toISOString());
				try { sessionStorage.setItem('store:restored', '1'); } catch (e) {}
				location.reload();
				return;
			} catch (e) { /* no room to put it back: carry on, and keep the copy as it is */ waiting.clear(); return; }
		}
		try { sessionStorage.removeItem('store:restored'); } catch (e) {}
		// Bring the copy up to date with what's here now: the first time, or after a save the
		// page closed too soon to copy (anything that differs, or that the copy doesn't have)
		const had = new Map(keys.map((k, i) => [k, values[i] && values[i].text]));
		for (let i = 0; i < local.length; i++) { const k = local.key(i); if (k !== MARK && !waiting.has(k) && had.get(k) !== local.getItem(k)) waiting.set(k, local.getItem(k)); }
		if (!intact) { try { set.call(local, MARK, new Date().toISOString()); } catch (e) {} }
		ready = true;
		flush();
	}).catch(() => {});  // no IndexedDB (a private window, say): the tools work as before

	// ── Ask the browser not to clear it when space is low ──
	// Firefox asks the person first, so there it's left alone rather than interrupting.
	if (navigator.storage && navigator.storage.persist && !/Firefox\//.test(navigator.userAgent)) {
		navigator.storage.persisted().then(yes => yes || navigator.storage.persist()).catch(() => {});
	}

	// For a tool that wants to show it: ToolStore.status() gives { copy, persistent }
	window.ToolStore = {
		status: () => Promise.all([
			db().then(() => true, () => false),
			navigator.storage && navigator.storage.persisted ? navigator.storage.persisted().catch(() => false) : Promise.resolve(false),
		]).then(([copy, persistent]) => ({ copy, persistent })),
	};
})();
