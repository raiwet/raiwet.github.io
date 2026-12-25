// Installable and offline
// -----------------------
// Starts the tool's offline worker (the sw.js beside its page) and hands it the files this
// page loaded, so it can open with no connection next time. With the manifest beside the
// page, the browser can then offer "Install" or "Add to Home Screen".
//   <link rel="manifest" href="manifest.webmanifest">
//   <script src="/projects/assets/js/2026-12-25-2/install.js" defer></script>
(function () {
	if (!('serviceWorker' in navigator) || location.protocol !== 'https:' && location.hostname !== 'localhost') return;
	addEventListener('load', () => {
		navigator.serviceWorker.register('sw.js', { scope: './' }).then(() => navigator.serviceWorker.ready).then(reg => {
			const urls = [location.href.split(/[?#]/)[0]].concat(performance.getEntriesByType('resource').map(r => r.name)).filter(u => u.startsWith(location.origin));
			if (reg.active) reg.active.postMessage({ type: 'keep', urls: [...new Set(urls)] });
		}).catch(() => {});  // an older browser, or a private window: the tool works as before, just not offline
	});
})();
