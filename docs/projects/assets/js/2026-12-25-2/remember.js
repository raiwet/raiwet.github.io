// Where you were
// --------------
// After a refresh, a tool opens on the same tab and view, scrolled to the same place.
// It remembers the tabs (radio buttons) named in data-remember, for this browser tab
// only: opening the tool fresh starts at the top as usual. Load it in the <head>: after
// a refresh it keeps the page out of sight for the moment until the tab is switched back
// (once the tool's own code has run), so the first tab never flashes up first.
//   <script src="/projects/assets/js/2026-12-25-2/remember.js" data-remember="view hist"></script>
(function () {
	const thisScript = document.currentScript;
	const tabNames = ((thisScript && thisScript.dataset.remember) || 'view').split(/\s+/).filter(Boolean);
	const storageKey = 'where:' + location.pathname;
	let saved = {};
	try { saved = JSON.parse(sessionStorage.getItem(storageKey)) || {}; } catch (e) {}
	const save = () => { try { sessionStorage.setItem(storageKey, JSON.stringify(saved)); } catch (e) {} };

	// The tool puts the page back itself, after its tab is switched back
	if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

	// Not when the address asks for something (a Shortcut adding a purchase, say): that decides where it opens
	const restoring = !location.search && tabNames.some(n => saved[n] !== undefined);
	const root = document.documentElement;
	if (restoring && document.readyState === 'loading') {
		const hide = document.createElement('style');
		hide.textContent = 'html.remembering main { visibility: hidden; }';
		document.head.append(hide);
		root.classList.add('remembering');
		setTimeout(() => root.classList.remove('remembering'), 1500);  // never hidden for long, whatever happens
	}
	if (window.ToolStore) ToolStore.afterStart(start); else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

	function start() {
	// Switch each remembered tab back, the same way tapping it would
	if (restoring) for (const name of tabNames) {
		const value = saved[name];
		if (value === undefined) continue;
		const r = [...document.querySelectorAll(`input[type="radio"][name="${name}"]`)].find(x => x.value === value);
		if (r && !r.checked && !r.disabled) {
			r.checked = true;
			r.dispatchEvent(new Event('input', { bubbles: true }));
			r.dispatchEvent(new Event('change', { bubbles: true }));
		}
	}
	root.classList.remove('remembering');

	// Remember a tab when it's switched, by tapping or by the tool itself
	document.addEventListener('change', e => {
		const t = e.target;
		if (t.type === 'radio' && t.checked && tabNames.includes(t.name)) { saved[t.name] = t.value; save(); }
	}, true);
	const remember = () => {
		for (const name of tabNames) { const r = document.querySelector(`input[type="radio"][name="${name}"]:checked`); if (r) saved[name] = r.value; else delete saved[name]; }  // none picked: a choice that can be unpicked
		saved.y = Math.round(scrollY);
		save();
	};
	addEventListener('pagehide', remember);
	addEventListener('beforeunload', remember);
	document.addEventListener('visibilitychange', () => { if (document.hidden) remember(); });

	// Back to the same place once the page has drawn (lists can take a moment)
	if (saved.y > 0) {
		const y = saved.y;
		let tries = 0;
		const go = () => {
			if (document.documentElement.scrollHeight - innerHeight >= y || ++tries > 20) return scrollTo(0, y);
			setTimeout(go, 50);
		};
		requestAnimationFrame(go);
	}
	}
})();
