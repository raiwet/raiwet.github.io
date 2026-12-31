// The offline worker for each tool (loaded by the tool's own sw.js)
// ------------------------------------------------------------------
// Online: always asks the server for the newest version of each file (a quick "has it
// changed?" check), shows it, and keeps a copy. Offline, or if the server doesn't answer
// within a few seconds: shows the copy kept last time. So a tool opens with no connection,
// and an update shows on the next visit instead of after the browser's 10-minute cache.
//
// Only this site's own files go through it. Anything sent elsewhere (your Google Sheet,
// map lookups, book covers) and anything that isn't a plain fetch (saving) goes straight
// to the network, untouched.
const CACHE = 'raiwet-tools-1';
const WAIT = 4000;  // ms to wait for the server before showing the copy

self.addEventListener('install', e => {
	// Keep the tool's page from the start; the rest is kept as the page asks for it
	e.waitUntil(caches.open(CACHE).then(c => c.add(new Request(self.registration.scope, { cache: 'no-cache' }))).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
	e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('raiwet-tools-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// The page lists what it loaded before the worker was there, so those are kept too
self.addEventListener('message', e => {
	if (!e.data || e.data.type !== 'keep' || !Array.isArray(e.data.urls)) return;
	const mine = e.data.urls.filter(u => { try { return new URL(u).origin === self.location.origin; } catch (err) { return false; } });
	e.waitUntil(caches.open(CACHE).then(c => Promise.all(mine.map(u => c.match(u).then(hit => hit || fetch(u, { cache: 'no-cache' }).then(r => { if (r.ok && r.type === 'basic') return c.put(u, r); }).catch(() => {}))))));
});

self.addEventListener('fetch', e => {
	const req = e.request;
	if (req.method !== 'GET') return;
	const url = new URL(req.url);
	if (url.origin !== self.location.origin) return;
	e.respondWith(fresh(req));
});

async function fresh(req) {
	const cache = await caches.open(CACHE);
	const nav = req.mode === 'navigate';
	// A page load can't be re-sent with new options, so ask for its address afresh
	const fromNet = (nav ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req, { cache: 'no-cache' })).then(r => {
		if (r.ok && r.type === 'basic') cache.put(nav ? stripQuery(req) : req, r.clone()).catch(() => {});
		// A saved page can ask for a file the site has since replaced: use the copy saved with it
		if (r.status === 404 && !nav) return kept().then(hit => hit || r);
		return r;
	});
	const kept = () => cache.match(nav ? stripQuery(req) : req, { ignoreSearch: nav }).then(hit => hit || (nav ? cache.match(self.registration.scope) : undefined));
	// The network, unless it fails or takes too long and there's a copy to show
	return new Promise(resolve => {
		let done = false;
		const timer = setTimeout(() => kept().then(hit => { if (hit && !done) { done = true; resolve(hit); } }), WAIT);
		fromNet.then(r => { if (!done) { done = true; clearTimeout(timer); resolve(r); } }).catch(() => kept().then(hit => {
			if (done) return;
			done = true;
			clearTimeout(timer);
			resolve(hit || new Response('You\u2019re offline, and this page hasn\u2019t been opened here before.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
		}));
	});
}
// A page is kept once, whatever its address asks (a Shortcut link adding a purchase, say)
function stripQuery(req) { const u = new URL(req.url); u.search = ''; u.hash = ''; return u.href; }
