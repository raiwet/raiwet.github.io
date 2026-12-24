// Proves a clean-up changed nothing you can see
// ---------------------------------------------
// Opens an old and a new version of each tool in the same browser, takes both through the
// same screens (screens.mjs), and compares the pictures, dot by dot. It also points at every
// button, moves to it with the keyboard and greys it out, and compares what's saved.
//
//   node compare.mjs <folder with the old repos> <folder with the new ones> [tool …]
//
// Each folder holds the repos side by side: raiwet.github.io, journal, link-cleaner…
// A guide is named with its repo and folder: guides/geology
//   --all     four ways (computer and phone, own look and the site's), not just two
//   --out=…   where the pictures that differ go (differences/ if you don't say)
// The clock, the colours of the day and anything random are held still, and nothing is
// fetched from other sites. It ends with an error if anything differs.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { screens, closing } from './screens.mjs';

const words = process.argv.slice(2).filter(a => !a.startsWith('--'));
const flag = name => (process.argv.find(a => a.startsWith(`--${name}`)) || '').split('=')[1];
const [oldFolder, newFolder, ...only] = words;
if (!newFolder) { console.log('node compare.mjs <old repos> <new repos> [tool …]'); process.exit(2); }
const docs = tool => { const [repo, ...inside] = tool.split('/'); return path.join(repo, 'docs', ...inside); };  // guides/geology is docs/geology/ in the guides repo
const repos = new Set(Object.keys(screens).map(tool => tool.split('/')[0]));
const isNew = tool => !fs.existsSync(path.join(oldFolder, docs(tool), 'index.html'));  // wasn't made yet
const asked = only.length ? only : Object.keys(screens), tools = asked.filter(tool => !isNew(tool));
if (asked.some(isNew)) console.log(`Too new to compare: ${asked.filter(isNew).join(', ')}`);
const OUT = flag('out') || 'differences';
const A_HAIR = 80;  // dots: the soft edge of a letter or a curve can land a hair differently
const LOOKS = Number(process.env.LOOKS || 4);
const PORT = Number(process.env.PORT || 9001);
const WAYS = [{ width: 1280, dark: false, fromSite: false }, { width: 390, dark: true, fromSite: true }];
if (process.argv.includes('--all')) WAYS.push({ width: 1280, dark: false, fromSite: true }, { width: 390, dark: false, fromSite: false });

// Laid out like raiwet.ca: each tool at /<name>/, everything else from the main site
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
function serve(folder, port) {
	return http.createServer((request, response) => {
		const url = decodeURIComponent(new URL(request.url, 'http://x').pathname), name = url.split('/')[1];
		let file = repos.has(name) ? path.join(folder, name, 'docs', url.slice(name.length + 1)) : path.join(folder, 'raiwet.github.io/docs', url);
		if (file.endsWith('/')) file += 'index.html';
		fs.readFile(file, (error, data) => { response.writeHead(error ? 404 : 200, { 'content-type': TYPES[path.extname(file)] || 'text/plain' }); response.end(error ? '' : data); });
	}).listen(port);
}
serve(oldFolder, PORT);
serve(newFolder, PORT + 1);

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const BOOKS = { docs: [{ key: '/works/1', title: 'Book 0', author_name: ['A. Writer'], first_publish_year: 2000, number_of_pages_median: 200, cover_i: 5 }, { key: '/works/2', title: 'Dune', author_name: ['F. Herbert'], cover_i: 6 }] };

async function open(port, tool, way) {
	const context = await browser.newContext({ viewport: { width: way.width, height: 900 }, colorScheme: way.dark ? 'dark' : 'light', reducedMotion: 'reduce', serviceWorkers: 'block', timezoneId: 'America/Regina' });
	await context.route(url => url.hostname !== 'localhost', route => {
		const url = route.request().url();
		if (url.includes('search.json')) return route.fulfill({ json: BOOKS, headers: { 'access-control-allow-origin': '*' } });
		if (/covers|books\.google/.test(url)) return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="200" height="300" fill="teal"/></svg>' });
		return route.abort();
	});
	await context.addInitScript(() => {
		let seed = 1;
		Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
		crypto.getRandomValues = list => { for (let i = 0; i < list.length; i++) list[i] = Math.random() * 4294967296; return list; };
		crypto.randomUUID = () => 'id' + Math.floor(Math.random() * 1e12);
		// Nothing slides or fades
		addEventListener('DOMContentLoaded', () => { const still = document.createElement('style'); still.textContent = '*, ::before, ::after { transition: none !important; animation: none !important; scroll-behavior: auto !important; }'; document.head.append(still); });
	});
	const page = await context.newPage();
	page.setDefaultTimeout(8000);
	const problems = [];
	page.on('pageerror', e => problems.push(e.message));
	await page.clock.setFixedTime(new Date('2026-12-22T19:00:00-06:00'));
	await page.goto(`http://localhost:${port}/${tool}/`, way.fromSite ? { referer: `http://localhost:${port}/projects/` } : {});
	await page.waitForTimeout(300);
	const cdp = await context.newCDPSession(page);
	await cdp.send('DOM.enable');
	await cdp.send('CSS.enable');
	return { page, context, problems, cdp };
}

// Both versions, from the top of the page and of its pop-ups. If they differ, looks again a
// moment later: something may have been half drawn.
async function pictures(sides) {
	for (let look = 1; ; look++) {
		const both = await Promise.all(sides.map(async ({ page }) => {
			await page.evaluate(() => new Promise(done => { for (const e of [document.scrollingElement, ...document.querySelectorAll('dialog, .dialog-body, .guide-toc')]) e.scrollTop = 0; requestAnimationFrame(() => requestAnimationFrame(done)); }));
			return page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' });
		}));
		const count = both[0].equals(both[1]) ? 0 : await dots(...both);
		if (count <= A_HAIR || look === LOOKS) return { both, count: count <= A_HAIR ? 0 : count };
		await sides[0].page.waitForTimeout(150 * look);
	}
}

// Holds every button, link and box in a state: pointed at, or reached with the keyboard
async function force(side, states) {
	const { root } = await side.cdp.send('DOM.getDocument', { depth: 0 });
	const { nodeIds } = await side.cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: 'main :is(button, a, label, summary, input, select, textarea, .copy-wrap)' });
	for (const nodeId of nodeIds) await side.cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: states }).catch(() => {});
}
// Lets go, and has the browser work every style out afresh so none of it lingers
async function release(side) {
	await side.cdp.send('CSS.disable');
	await side.cdp.send('CSS.enable');
	await side.page.evaluate(() => { const all = document.createElement('style'); all.textContent = '*, ::before, ::after { --afresh: 1; }'; document.head.append(all); document.body.offsetHeight; getComputedStyle(document.body).color; all.remove(); });
}
const STATES = {
	'pointed at': [side => force(side, ['hover']), release],
	'by keyboard': [side => force(side, ['focus', 'focus-visible']), release],
	'greyed out': [
		side => side.page.evaluate(() => { window.wereOn = [...document.querySelectorAll('main :is(input, select, textarea, button.main, .row > button):not(:disabled, .quiet, .posted *)')]; window.wereOn.forEach(e => { e.disabled = true; }); }),
		side => side.page.evaluate(() => { window.wereOn.forEach(e => { e.disabled = false; }); }),
	],
};

// What each part of the page looks like, to say which one changed
const parts = page => page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => !['SCRIPT', 'STYLE', 'LINK'].includes(e.tagName) && !e.closest('svg *') && e.getClientRects().length).map(e => {
	const style = getComputedStyle(e), box = e.getBoundingClientRect(), look = {};
	for (const name of style) if (!name.startsWith('--') && !/-(inline|block)|(inline|block)-|origin$/.test(name)) look[name] = style.getPropertyValue(name);
	return { name: `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${[...e.classList].map(c => '.' + c).join('')}`, box: [box.x, box.y, box.width, box.height].map(Math.round).join(' '), look };
}));
function whatChanged(before, after) {
	if (before.length !== after.length) return [`${before.length} parts before, ${after.length} now`];
	const lines = before.flatMap((a, i) => {
		const b = after[i], changed = Object.keys(a.look).filter(k => a.look[k] !== b.look[k] && !(k === 'height' || k === 'width' || k.startsWith('grid-template')));
		return changed.length || a.box !== b.box ? [`${b.name}  ${a.box === b.box ? '' : `box ${a.box} → ${b.box}  `}${changed.slice(0, 6).map(k => `${k}: ${a.look[k]} → ${b.look[k]}`).join('; ')}`] : [];
	});
	return lines.sort((a, b) => (b.includes(':') ? 1 : 0) - (a.includes(':') ? 1 : 0)).slice(0, Number(process.env.LINES || 5));
}
const blank = await (await browser.newContext()).newPage();
// How many dots differ by more than a hair
const dots = (a, b) => blank.evaluate(async ([a, b]) => {
	const read = async data => { const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob()), canvas = new OffscreenCanvas(image.width, image.height), draw = canvas.getContext('2d'); draw.drawImage(image, 0, 0); return draw.getImageData(0, 0, image.width, image.height); };
	const [x, y] = [await read(a), await read(b)];
	if (x.width !== y.width || x.height !== y.height) return Infinity;
	let count = 0;
	for (let i = 0; i < x.data.length; i += 4) if (Math.abs(x.data[i] - y.data[i]) + Math.abs(x.data[i + 1] - y.data[i + 1]) + Math.abs(x.data[i + 2] - y.data[i + 2]) > 6) count++;
	return count;
}, [a.toString('base64'), b.toString('base64')]);

let different = 0, looked = 0;
const say = line => console.log(line);
for (const tool of tools) for (const way of WAYS) {
	const label = `${tool}, ${way.width === 390 ? 'phone' : 'computer'}, ${way.dark ? 'dark' : 'light'}, ${way.fromSite ? "the site's look" : 'its own look'}`;
	const sides = await Promise.all([open(PORT, tool, way), open(PORT + 1, tool, way)]);
	const before = different;
	const compare = async name => {
		looked++;
		const { both, count } = await pictures(sides);
		if (!count) return;
		different++;
		const file = path.join(OUT, `${tool.replace('/', '-')}-${way.width}-${way.fromSite ? 'site' : 'own'}-${name.replace(/[^a-z0-9]+/gi, '-')}`);
		fs.mkdirSync(OUT, { recursive: true });
		['old', 'new'].forEach((which, i) => fs.writeFileSync(`${file}-${which}.png`, both[i]));
		say(`DIFFERENT  ${label}: ${name} (${count === Infinity ? 'a different size' : `${count} dots`})`);
		for (const line of whatChanged(...await Promise.all(sides.map(s => parts(s.page))))) say(`             ${line}`);
	};
	for (const [name, go] of [['opened', async () => {}], ...screens[tool], ...closing]) {
		await Promise.all(sides.map(s => go(s.page).catch(e => s.problems.push(`${name}: ${e.message.split('\n')[0]}`))));
		await Promise.all(sides.map(s => s.page.waitForTimeout(120)));
		await compare(name);
		for (const [state, [on, off]] of Object.entries(STATES)) {
			await Promise.all(sides.map(on));
			await compare(`${name}, ${state}`);
			await Promise.all(sides.map(off));
		}
	}
	const saved = await Promise.all(sides.map(s => s.page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))));
	if (saved[0] !== saved[1]) { different++; say(`DIFFERENT  ${label}: what's saved on the device`); }
	const problems = sides.map(s => s.problems.join(' | '));
	if (problems[0] !== problems[1]) { different++; say(`DIFFERENT  ${label}: errors\n             old: ${problems[0] || 'none'}\n             new: ${problems[1] || 'none'}`); } else if (problems[0]) say(`note  ${label}: both had errors: ${problems[0]}`);
	if (different === before) say(`the same   ${label}`);
	for (const s of sides) await s.context.close();
}
say(`${looked} pictures compared, ${different} different.`);
await browser.close();
process.exit(different ? 1 : 0);
