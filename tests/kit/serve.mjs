// A small web server for the tests, laid out like raiwet.ca: the tool under test at
// /<slug>/, everything else (the shared files in /assets) from the site.
//   SITE=<raiwet.github.io/docs> TOOL=<tool's docs folder> SLUG=<cpd-tracker> PORT=8174 node serve.mjs
// A tool that borrows from another (the Subscription Tracker uses the Spending Tracker's
// categories) names it too: ALSO="spending-tracker=.spending/docs" (several, space-separated).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const SITE = path.resolve(process.env.SITE || '.site/docs');
const TOOL = path.resolve(process.env.TOOL || '../docs');
const SLUG = process.env.SLUG || path.basename(process.cwd());
const MOUNTS = [[SLUG, TOOL]].concat((process.env.ALSO || '').split(/\s+/).filter(Boolean).map(m => { const [s, d] = m.split('='); return [s, path.resolve(d)]; }));
const PORT = Number(process.env.PORT || 8174);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.gs': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.vcf': 'text/vcard' };

http.createServer((req, res) => {
	const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
	const mount = MOUNTS.find(([s]) => url === `/${s}` || url.startsWith(`/${s}/`));
	if (mount && url === `/${mount[0]}`) { res.writeHead(301, { Location: `/${mount[0]}/` }); return res.end(); }
	const root = mount ? mount[1] : SITE;
	let file = path.join(root, mount ? url.slice(mount[0].length + 1) : url);
	if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
	if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
	fs.readFile(file, (err, data) => {
		if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
		res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
		res.end(data);
	});
}).listen(PORT, () => console.log(`serving /${SLUG}/ from ${TOOL} and the rest from ${SITE} on ${PORT}`));
