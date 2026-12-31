// Tests every tracker shares. A tool's own test file describes the tool and calls
// trackerTests({...}); this runs the same checks against it:
//   opens with no errors, and is installable    saves, and keeps a second copy
//   syncs to the Sheet and to a second device    a backup file restores elsewhere
//   an earlier copy can be put back              works offline after the first visit
//   its data carries a version number         moving to another Sheet loses nothing
import fs from 'node:fs/promises';
import { workarounds } from './styles.mjs';
import { test as base, expect } from '@playwright/test';
export { expect };

// Tests run from the tool's tests/ folder, beside its docs/. A repo with many tools in it (guides)
// says where each one is instead: toolTests({ name, docs: '../docs/geology' })
export const DOCS = '../docs';
const SHEET = `http://localhost:${process.env.FAKESHEET_PORT || 8171}`;
export const sheet = {
	key: async () => (await (await fetch(SHEET + '/setup')).text()).match(/Your key: (\S+)/)[1],
	dump: async () => (await fetch(SHEET + '/dump')).json(),
	reset: () => fetch(SHEET + '/reset'),
	type: (tab, row, column, value) => fetch(SHEET + '/type', { method: 'POST', body: JSON.stringify({ tab, row, column, value }) }),  // in a cell, as you would
};

// Requests to Google Apps Script go to the stand-in Sheet instead
async function toFakeSheet(context) {
	await context.route('https://script.google.com/**', async route => {
		const req = route.request();
		const r = await fetch(SHEET + '/', { method: req.method(), body: req.method() === 'POST' ? req.postData() : undefined });
		await route.fulfill({ status: 200, body: await r.text(), headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' } });
	});
}
// Errors on the page fail the test
function watch(page, problems) {
	page.on('pageerror', e => problems.push(String(e)));
	page.on('console', m => { if (m.type() === 'error' && /Content Security|Refused to|Uncaught/.test(m.text())) problems.push(m.text()); });
}

// A tracker starts a moment after its page has loaded, once what it kept has been read
function waitForStart(page) {
	for (const move of ['goto', 'reload']) {
		const go = page[move].bind(page);
		page[move] = async (...where) => {
			const answer = await go(...where);
			await page.waitForFunction(() => !document.querySelector('script[data-main]') || 'started' in document.documentElement.dataset || document.getElementById('store-problem'));
			return answer;
		};
	}
}

export const test = base.extend({
	context: async ({ context }, use) => { context.on('page', waitForStart); await toFakeSheet(context); await use(context); },
	problems: async ({}, use) => { const list = []; await use(list); expect(list, 'errors on the page').toEqual([]); },
	page: async ({ page, problems }, use) => { watch(page, problems); await use(page); },
	// Another device: its own browser storage, same Sheet
	device: async ({ browser, problems }, use) => {
		const made = [];
		await use(async () => {
			const c = await browser.newContext({ baseURL: test.info().project.use.baseURL, acceptDownloads: true });
			c.on('page', waitForStart);
			await toFakeSheet(c);
			const p = await c.newPage();
			watch(p, problems);
			made.push(c);
			return p;
		});
		for (const c of made) await c.close();
	},
});

// Settings asks for one link first, since 2026-12-30: this goes to the boxes for the address and key
export async function byKey(page) {
	if (await page.locator('#sheet-ways').isVisible()) await page.click('#sheet-ways [value=key]');
}
export async function connect(page, key, which = 'test') {
	await page.click('#open-settings');
	await byKey(page);
	await page.fill('#sheet-url, #url', `https://script.google.com/macros/s/${which}/exec`);
	await page.fill('#sheet-key, #key', key);
	await page.click('#connect');
	await expect(page.locator('#sync-status, #sync')).toContainText(/Synced|Sync is on/i, { timeout: 15000 });
	await page.click('#settings [data-close]');
}
// What a tool keeps on this device, read from where it's really kept: the browser's database, or
// localStorage for one that isn't there (a release before 2026-12-25-2)
const inDatabase = (page, key) => page.evaluate(async key => {
	if (!window.ToolStore || !ToolStore.settled) return null;
	await ToolStore.settled();
	return new Promise(ok => {
		const open = indexedDB.open('raiwet-saved', 1);
		open.onupgradeneeded = () => open.transaction.abort();  // not made yet: leave it that way
		open.onerror = () => ok(null);
		open.onsuccess = () => {
			const ask = open.result.transaction('saved', 'readonly').objectStore('saved').get(key);
			ask.onsuccess = () => { open.result.close(); ok(ask.result ? ask.result.text : null); };
		};
	});
}, key);
export const stored = async (page, key) => JSON.parse(await inDatabase(page, key) ?? await page.evaluate(key => localStorage.getItem(key), key) ?? 'null');
// Changes it, as if the tool had
export const putStored = (page, key, value) => page.evaluate(async ([key, text]) => { ToolStore.set(key, text); await ToolStore.settled(); }, [key, JSON.stringify(value)]);

// ── A file on this computer ──
// Browsers under test can't show a file picker, so these stand in: files live in the page's
// private storage (each test device has its own), and tests copy them between devices.
export const PICKERS = `
window.showSaveFilePicker = async o => (await navigator.storage.getDirectory()).getFileHandle(o.suggestedName, { create: true });
window.showOpenFilePicker = async () => { const d = await navigator.storage.getDirectory(); for await (const [name, h] of d.entries()) if (!name.startsWith('.') && !name.endsWith('.crswap')) return [h]; throw new Error('no file'); };
`;
export const fileBytes = page => page.evaluate(async () => {
	const d = await navigator.storage.getDirectory();
	for (let tries = 0; ; tries++) {
		try {
			for await (const [name, h] of d.entries()) if (!name.startsWith('.') && !name.endsWith('.crswap')) { const b = new Uint8Array(await (await h.getFile()).arrayBuffer()); return { name, data: Array.from(b) }; }
			return null;
		} catch (e) {  // caught mid-save: try again in a moment
			if (tries > 20) throw e;
			await new Promise(ok => setTimeout(ok, 100));
		}
	}
});
export const putFile = (page, f) => page.evaluate(async f => {
	const w = await (await (await navigator.storage.getDirectory()).getFileHandle(f.name, { create: true })).createWritable();
	await w.write(new Uint8Array(f.data));
	await w.close();
}, f);
export const fileText = async page => { const f = await fileBytes(page); return f ? Buffer.from(f.data).toString('utf8') : ''; };
// Chooses where it saves in Settings ('sheet', 'file:json', …); new: make a file, or use the one there
export async function saveTo(page, value, how) {
	await page.click('#open-settings');
	await page.click(`label:has(input[name=sync-store][value="${value}"])`);
	if (how) await page.click(`#settings [data-file=${how}]`);
	await page.waitForTimeout(300);
	await page.click('#settings [data-close]');
}

// How far the words stand out from what's behind them, from 1 to 21 (4.5 or more is best, 3 the least for bold words)
export const contrast = (page, id) => page.evaluate(id => {
	const style = getComputedStyle(document.getElementById(id)), draw = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
	const light = colour => {
		draw.fillStyle = colour;
		draw.fillRect(0, 0, 1, 1);
		const [r, g, b] = [...draw.getImageData(0, 0, 1, 1).data].map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	};
	const [low, high] = [light(style.color), light(style.backgroundColor)].sort((a, b) => a - b);
	return (high + 0.05) / (low + 0.05);
}, id);

// Tests every tool shares, trackers included.
// T: { name, button: the button at the bottom that every page has, docs: its folder }
function toolChecks({ name, button = '#open-guide', docs = DOCS }) {
	test('opens with no errors, and is installable', async ({ page, request }) => {
		await page.goto('./');
		await expect(page).toHaveTitle(new RegExp(name));
		await expect(page.locator(button)).toBeVisible();
		const address = await page.locator('link[rel=manifest]').evaluate(e => e.href);
		const manifest = await (await request.get(address)).json();
		expect(manifest.name).toBe(name);
		expect(manifest.display).toBe('standalone');
		for (const icon of manifest.icons) expect((await request.get(new URL(icon.src, address).href)).ok(), icon.src).toBeTruthy();
		for (const icon of await page.locator('link[rel*=icon]').evaluateAll(all => all.map(e => e.href))) expect((await request.get(icon)).ok(), icon).toBeTruthy();
	});

	test('its styles have no unexplained workarounds', async () => {
		// The shared files this tool loads.
		const shared = [...(await fs.readFile(`${docs}/index.html`, 'utf8')).matchAll(/"\/(projects\/assets\/(?:css|js)\/[^/]+)\//g)].map(found => `.site/docs/${found[1]}`);
		expect(shared.length).toBeGreaterThan(0);
		expect([docs, ...new Set(shared)].flatMap(workarounds), 'use the layers in tool.css, or say why in a comment').toEqual([]);
	});

	test('nothing moves sideways when a scroll bar comes or goes', async ({ page }) => {
		await page.goto('./');
		const room = selector => page.locator(selector).first().evaluate(element => getComputedStyle(element).scrollbarGutter);
		expect(await room('html'), 'the page').toBe('stable');
		for (const id of await page.locator('dialog.with-toc').evaluateAll(all => all.map(({ id }) => id))) for (const part of ['.dialog-body', '.guide-toc']) expect(await room(`#${id} ${part}`), `#${id} ${part}`).toBe('stable');
	});
	test('the Guide opens and closes', async ({ page }) => {
		await page.goto('./');
		await page.click('#open-guide');
		await expect(page.locator('#guide')).toBeVisible();
		await page.click('#guide [data-close]');
		await expect(page.locator('#guide')).toBeHidden();
	});

	test('on a phone, every pop-up fits the screen and only scrolls up and down', async ({ page }) => {
		await page.setViewportSize({ width: 360, height: 740 });
		await page.goto('./');
		const wide = await page.evaluate(() => [...document.querySelectorAll('dialog')].flatMap(dialog => {
			dialog.showModal();
			const body = dialog.querySelector('.dialog-body') || dialog;
			// Its content fits; only something wide inside it (a table, a code box) scrolls sideways, on its own
			const problem = body.scrollWidth > body.clientWidth + 1 || getComputedStyle(body).overflowX !== 'hidden' ? [`#${dialog.id}: ${body.scrollWidth} wide in ${body.clientWidth}, overflow-x ${getComputedStyle(body).overflowX}`] : [];
			dialog.close();
			return problem;
		}));
		expect(wide).toEqual([]);
	});

	test('works offline after the first visit', async ({ page, context }) => {
		await page.goto('./');
		await expect.poll(() => page.evaluate(() => navigator.serviceWorker.ready.then(r => !!r.active)), { timeout: 10000 }).toBe(true);
		await page.reload();
		await context.setOffline(true);
		await page.reload();
		await expect(page.locator(button)).toBeVisible();
		await context.setOffline(false);
	});
}
// The simple tools: toolTests({ name: 'Link Cleaner' }), then the tool's own checks
export function toolTests(T) {
	test.describe(`${T.name}: shared checks`, () => toolChecks(T));
}

// T: { name, store (main storage key), backup ('safety' | 'own'),
//      add(page, label): add one record named label, labels(page): the labels of what's kept,
//      open(page): opens the record just added, if that isn't the first Edit button on the page }
export function trackerTests(T) {
	test.describe(`${T.name}: shared checks`, () => {
		toolChecks({ name: T.name, button: '#open-settings' });

		test('saves on this device', async ({ page }) => {
			await page.goto('./');
			await T.add(page, 'Saved alpha');
			expect(await T.labels(page)).toContain('Saved alpha');
			await page.reload();
			expect(await T.labels(page)).toContain('Saved alpha');
		});

		test.describe('in the browser\u2019s database', () => {
			test.beforeEach(async () => { test.skip(!/data-main/.test(await fs.readFile(`${DOCS}/index.html`, 'utf8')), 'a release before 2026-12-25-2'); });
			const small = (page, key) => page.evaluate(key => localStorage.getItem(key), key);
			// As the release before left it: in localStorage, with nothing in the database
			const before = (page, data) => page.evaluate(async ([key, text]) => {
				await ToolStore.settled();
				await new Promise(ok => { const open = indexedDB.open('raiwet-saved', 1); open.onsuccess = () => { const job = open.result.transaction('saved', 'readwrite'); job.objectStore('saved').clear(); job.oncomplete = () => { open.result.close(); ok(); }; }; });
				localStorage.removeItem('kept:' + key);
				localStorage.setItem(key, text);
			}, [T.store, JSON.stringify(data)]);

			test('on a phone or a computer, what was saved before moves in, and nothing is lost', async ({ page, context }) => {
				await page.goto('./');
				await T.add(page, 'From before');
				const data = await stored(page, T.store);
				await before(page, data);
				const second = await context.newPage();
				await Promise.all([page.reload(), second.goto('./')]);  // two tabs at once
				for (const tab of [page, second]) expect(await T.labels(tab)).toContain('From before');
				expect(await stored(page, T.store)).toEqual(data);
				await expect.poll(() => small(page, T.store)).toBe(null);  // the room it took is free again
				await T.add(page, 'And after');
				await page.reload();
				expect(await T.labels(page)).toEqual(expect.arrayContaining(['From before', 'And after']));
			});

			test('something saved by an old version still open in a tab is kept as an earlier copy', async ({ page }) => {
				await page.goto('./');
				await T.add(page, 'The real one');
				const old = await stored(page, T.store);
				await page.evaluate(([key, text]) => localStorage.setItem(key, text), [T.store, JSON.stringify({ ...old, lastSync: 5 })]);
				await page.reload();
				expect(await T.labels(page)).toContain('The real one');
				await page.click('#open-settings');
				await page.waitForTimeout(500);
				await page.click('#settings [data-close]');
				await expect.poll(() => small(page, T.store)).toBe(null);
				await page.reload();
				await page.click('#open-settings');
				await expect(page.locator('#settings .safety-copies')).toContainText('old version');
			});

			test('on a phone or a computer, a save survives the page closing straight after', async ({ page, context }) => {
				await page.goto('./');
				await T.add(page, 'Here already');
				const data = await stored(page, T.store);
				for (const [i, leave] of [() => page.close(), async () => {}].entries()) {
					if (i) page = await context.newPage();
					if (i) await page.goto('./');
					// Saved, then gone in the same breath: closed, or sent to another page
					await page.evaluate(([key, text, go]) => { ToolStore.set(key, text); if (go) location.href = 'about:blank'; }, [T.store, JSON.stringify({ ...data, marked: i + 1 }), i === 1]).catch(() => {});
					await leave();
					const next = await context.newPage();
					await next.goto('./');
					expect((await stored(next, T.store)).marked).toBe(i + 1);
					await next.close();
				}
			});

			test('holds more than localStorage can', async ({ page }) => {
				await page.goto('./');
				await T.add(page, 'Beside a lot');
				await putStored(page, T.store, { ...await stored(page, T.store), padding: 'x'.repeat(12e6) });
				await page.reload();
				expect(await T.labels(page)).toContain('Beside a lot');
				await T.add(page, 'And one more');
				await page.reload();
				expect(await T.labels(page)).toEqual(expect.arrayContaining(['Beside a lot', 'And one more']));
			});

			test('if it can\u2019t be opened, the tool says so rather than starting empty', async ({ page }) => {
				await page.goto('./');
				await T.add(page, 'Still here');
				await stored(page, T.store);
				await page.addInitScript(() => { if (sessionStorage.getItem('broken')) { const open = indexedDB.open.bind(indexedDB); IDBFactory.prototype.open = (name, version) => { if (name === 'raiwet-saved') throw new Error('broken'); return open(name, version); }; } });
				await page.evaluate(() => sessionStorage.setItem('broken', '1'));
				await page.reload();
				await expect(page.locator('#store-problem')).toContainText('still on this device');
				await expect(page.locator('#store-problem')).toBeInViewport();
				await page.screenshot({ path: 'test-results/store-problem.png' });
				await page.evaluate(() => sessionStorage.removeItem('broken'));
				await page.click('#store-problem button');
				await expect.poll(() => T.labels(page).catch(() => [])).toContain('Still here');
			});

			test('with no database at all, it saves as it used to', async ({ page }) => {
				await page.addInitScript(() => { Object.defineProperty(window, 'indexedDB', { value: undefined }); });
				await page.goto('./');
				await T.add(page, 'No database');
				await page.reload();
				expect(await small(page, T.store)).toContain('No database');
			});
		});

		// One message for every tracker (say, in tracker.js), so none has a style of its own
		test('its messages are the shared ones, and easy to read', async ({ page }) => {
			expect(await fs.readFile(`${DOCS}/assets/css/style.css`, 'utf8'), 'messages are styled in tool.css, for every tracker').not.toContain('toast');
			for (const colorScheme of ['light', 'dark']) {
				await page.emulateMedia({ colorScheme });
				await page.goto('./');
				await page.evaluate(() => window.Tracker.say('Deleted it.', () => {}));
				await expect(page.locator('#toast')).toHaveClass(/show/);
				const message = await contrast(page, 'toast'), undo = await contrast(page, 'toast-undo');
				expect(message, `the message, ${colorScheme}`).toBeGreaterThanOrEqual(4.5);
				expect(undo, `Undo, ${colorScheme}`).toBeGreaterThanOrEqual(4.5);
			}
		});

		// The main button and messages use the same two colours, so checking a message checks both
		test('words are easy to read in every colour of the day', async ({ page }) => {
			const address = test.info().project.use.baseURL;
			await page.goto('./', { referer: new URL('/projects/', address).href });  // from the site, so it has the site's look
			await expect(page.locator('html')).toHaveAttribute('data-scheme', /./);
			const schemes = [...new Set([...(await fs.readFile('.site/docs/assets/css/schemes.css', 'utf8')).matchAll(/data-scheme="([\w-]+)"/g)].map(match => match[1]))];
			await page.evaluate(() => window.Tracker.say('Deleted it.', () => {}));
			for (const colorScheme of ['light', 'dark']) {
				await page.emulateMedia({ colorScheme });
				for (const scheme of schemes) {
					await page.evaluate(scheme => { document.documentElement.dataset.scheme = scheme; }, scheme);
					expect(await contrast(page, 'toast'), `${scheme}, ${colorScheme}`).toBeGreaterThanOrEqual(4.5);
				}
			}
		});

		// One pop-up for every tracker (askDelete, in tracker.js)
		test('deleting asks first, and can be undone', async ({ page }) => {
			const scripts = (await fs.readdir(`${DOCS}/assets/js`)).filter(name => name.endsWith('.js'));
			for (const name of scripts) expect(await fs.readFile(`${DOCS}/assets/js/${name}`, 'utf8'), `${name}: use ask, not the browser\u2019s own box`).not.toMatch(/[^.\w](confirm|alert|prompt)\(/);
			await page.goto('./');
			await T.add(page, 'Delete me');
			const openIt = T.open || (page => page.locator('main button[aria-label^="Edit "]:visible').first().click());
			await openIt(page);
			await page.click('#delete');
			await expect(page.locator('#ask-no')).toBeFocused();
			await page.keyboard.press('Enter');  // the button that changes nothing
			await expect(page.locator('#ask')).toBeHidden();
			expect(await T.labels(page)).toContain('Delete me');
			await page.click('#delete');
			await page.click('#ask-yes');
			await expect.poll(() => T.labels(page)).not.toContain('Delete me');
			await page.click('#toast-undo');
			await expect.poll(() => T.labels(page)).toContain('Delete me');
		});

		test('its data carries a version number', async ({ page }) => {
			await page.goto('./');
			await T.add(page, 'Versioned');
			expect((await stored(page, T.store)).v).toBeGreaterThanOrEqual(1);
		});

		// The records here were already in the first Sheet, so nothing is waiting to be sent: the new
		// Sheet has to be given them, or what comes back from it (nothing) would replace them
		test('a connection link connects a device, and asks first', async ({ page, device }) => {
			test.skip(!/data-main/.test(await fs.readFile(`${DOCS}/index.html`, 'utf8')), 'an earlier release');
			await sheet.reset();
			const key = await sheet.key();
			await sheet.type('Connect', 3, 2, 'https://script.google.com/macros/s/test_1-a/exec');
			const link = (await sheet.dump()).Connect[4][1];
			expect(link).toContain(`#connect=test_1-a.${key}`);
			await page.goto('./');
			await T.add(page, 'Here first');
			await page.goto('about:blank');
			await page.goto('./' + new URL(link).hash);
			expect(page.url()).not.toContain('connect');  // the key's gone from the address
			await page.click('#ask-no');
			await expect(page.locator('#sync-status, #sync')).toContainText(/this device only/i);
			await page.goto('about:blank');
			await page.goto('./' + new URL(link).hash);
			await page.click('#ask-yes');
			await expect(page.locator('#connect-status')).toContainText('Connected', { timeout: 15000 });
			await expect.poll(async () => JSON.stringify(await sheet.dump()), { timeout: 15000 }).toContain('Here first');
			// Pasted into Settings, as on an iPhone's Home Screen, where a link opens in Safari instead
			const other = await device();
			await other.goto('./');
			await other.click('#open-settings');
			await byKey(other);
			await other.fill('#sheet-url', link);
			await expect(other.locator('#sheet-key')).toHaveValue(key);
			await other.click('#connect');
			await expect.poll(() => T.labels(other), { timeout: 15000 }).toContain('Here first');
		});

		test('a connected device gives its link to the next one', async ({ page, device }) => {
			test.skip(!/2026-12-30/.test(await fs.readFile(`${DOCS}/index.html`, 'utf8')), 'an earlier release');
			await sheet.reset();
			const key = await sheet.key();
			await page.goto('./');
			await T.add(page, 'Handed on');
			await connect(page, key);
			await page.click('#open-settings');
			await expect(page.locator('#sheet-link')).toBeHidden();  // nothing private on show until it's asked for
			await expect(page.locator('#sheet-key')).toBeHidden();
			await page.evaluate(() => { navigator.clipboard.writeText = async text => { window.copied = text; }; });
			await page.click('#copy-link');
			await expect(page.locator('#connect-status')).toHaveText('Link copied.');
			const link = await page.evaluate(() => window.copied);
			expect(new URL(link).hash).toBe(`#connect=test.${key}`);
			expect(new URL(link).pathname).toMatch(new RegExp(`^/${new URL(page.url()).pathname.split('/')[1]}/$`));
			const other = await device();
			await other.goto('./');
			await other.click('#open-settings');
			await other.fill('#sheet-link', 'https://raiwet.ca/');
			await other.click('#connect');
			await expect(other.locator('#connect-status')).toContainText('#connect=');  // says what's wrong
			await other.fill('#sheet-link', link);
			await other.click('#connect');
			await expect(other.locator('#connect-status')).toContainText('Connected', { timeout: 15000 });
			await expect.poll(() => T.labels(other), { timeout: 15000 }).toContain('Handed on');
			// Edit brings the boxes back, filled in, and Cancel puts them away
			await other.click('#edit-sheet');
			await expect(other.locator('#sheet-link')).toHaveValue(link);
			await other.click('#edit-sheet');
			await expect(other.locator('#sheet-link')).toBeHidden();
			await expect(other.locator('#copy-link')).toBeVisible();
		});

		test('moving to another Sheet brings everything along', async ({ page }) => {
			await sheet.reset();
			await page.goto('./');
			await connect(page, await sheet.key());
			await T.add(page, 'Moved gamma');
			await expect.poll(async () => JSON.stringify(await sheet.dump()), { timeout: 15000 }).toContain('Moved gamma');
			await expect.poll(async () => (await stored(page, T.store)).queue.length).toBe(0);
			await page.click('#open-settings');
			await page.click('#edit-sheet');
			await page.click('#disconnect');
			await page.click('#settings [data-close]');
			await sheet.reset();  // a new Sheet, with nothing in it
			await connect(page, await sheet.key(), 'another');
			expect(await T.labels(page)).toContain('Moved gamma');
			await expect.poll(async () => JSON.stringify(await sheet.dump()), { timeout: 15000 }).toContain('Moved gamma');
		});

		test('connecting a device that has its own records keeps both', async ({ page, device }) => {
			await sheet.reset();
			const key = await sheet.key();
			await page.goto('./');
			await connect(page, key);
			await T.add(page, 'From the Sheet');
			await expect.poll(async () => JSON.stringify(await sheet.dump()), { timeout: 15000 }).toContain('From the Sheet');
			const other = await device();
			await other.goto('./');
			await T.add(other, 'From this device');
			await connect(other, key);
			await expect.poll(() => T.labels(other), { timeout: 15000 }).toEqual(expect.arrayContaining(['From the Sheet', 'From this device']));
			await expect.poll(async () => JSON.stringify(await sheet.dump()), { timeout: 15000 }).toContain('From this device');
		});

		// Each tab has its own copy of the data in memory, so without this the older tab's next save
		// would undo what the other one did
		test('open in two tabs, each keeps what the other saves', async ({ page, context }) => {
			await page.goto('./');
			const second = await context.newPage();
			await second.goto('./');
			await T.add(page, 'From tab one');
			await T.add(second, 'From tab two');
			for (const tab of [page, second]) await expect.poll(() => T.labels(tab)).toEqual(expect.arrayContaining(['From tab one', 'From tab two']));
			await T.add(page, 'And tab one again');
			await second.reload();
			expect(await T.labels(second)).toEqual(expect.arrayContaining(['From tab one', 'From tab two', 'And tab one again']));
		});

		test('Export makes a file Excel reads properly', async ({ page }) => {
			await page.goto('./');
			await T.add(page, 'Café, "quoted"');
			await page.click('#open-settings');
			const [file] = await Promise.all([page.waitForEvent('download'), page.click('#export')]);
			const text = (await fs.readFile(await file.path())).toString();
			expect(text.startsWith('\ufeff'), 'marked as Unicode').toBeTruthy();
			expect(text).toContain('"Café, ""quoted"""');
		});

		test('syncs to the Sheet, and to a second device', async ({ page, device }) => {
			await sheet.reset();
			const key = await sheet.key();
			await page.goto('./');
			await connect(page, key);
			await T.add(page, 'Synced beta');
			await expect.poll(async () => JSON.stringify(await sheet.dump()), { timeout: 15000 }).toContain('Synced beta');
			const other = await device();
			await other.goto('./');
			await connect(other, key);
			await expect.poll(() => T.labels(other), { timeout: 15000 }).toContain('Synced beta');
		});

		test('asks before using another tracker\u2019s Sheet', async ({ page }) => {
			await sheet.reset();
			const key = await sheet.key();
			// Another tracker's data already in the Sheet
			const tab = T.store === 'journal' ? 'Body weight' : 'Journal', owner = T.store === 'journal' ? 'Weight Tracker' : 'Journal';
			await fetch(SHEET + '/', { method: 'POST', body: JSON.stringify({ key, ops: [{ action: 'save', table: tab, headers: ['ID', 'Note'], formats: ['@', '@'], rows: [['x1', 'theirs']] }], pull: [] }) });
			await page.goto('./');
			await page.click('#open-settings');
			await byKey(page);
			await page.fill('#sheet-url, #url', 'https://script.google.com/macros/s/test/exec');
			await page.fill('#sheet-key, #key', key);
			await page.click('#connect');
			await expect(page.locator('dialog.sync-check')).toContainText(owner);
			await page.click('dialog.sync-check [data-no] >> nth=1');
			await expect(page.locator('#connect-status')).toContainText('Not connected');
			await expect(page.locator('#sync-status, #sync')).toContainText(/this device only/i);
			await page.click('#connect');
			await page.click('dialog.sync-check [data-yes]');
			await expect(page.locator('#sync-status, #sync')).toContainText(/Synced/i, { timeout: 15000 });
			expect(JSON.stringify((await sheet.dump())[tab])).toContain('theirs');  // left as it was
		});

		test('an iPhone\u2019s browser says what it can erase, and the Home Screen doesn\u2019t', async ({ device }) => {
			test.skip(!/data-main/.test(await fs.readFile(`${DOCS}/index.html`, 'utf8')), 'an earlier release');
			const as = async standalone => {
				const page = await device();
				await page.addInitScript(standalone => {
					Object.defineProperty(navigator, 'standalone', { get: () => standalone });
					Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 });
				}, standalone);
				await page.setViewportSize({ width: 390, height: 844 });
				await page.goto('./');
				await T.add(page, 'On a phone');
				return page;
			};
			const note = page => page.locator('.safety-banner', { hasText: 'Add to Home Screen' });
			const browser = await as(false);
			if (await browser.locator('.sync-bar').isVisible()) {  // the Library and the Mineral Identifier wait until there's more to lose
				await expect(note(browser)).toBeVisible();
				expect(await browser.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
				await note(browser).getByRole('button', { name: 'Got it' }).click();
				await expect(note(browser)).toHaveCount(0);
				await browser.reload();
				await T.labels(browser);
				await expect(note(browser)).toHaveCount(0);
			}
			const home = await as(true);
			await expect(note(home)).toHaveCount(0);
		});

		if (T.backup !== 'own') test('a backup file restores on another device', async ({ page, device }) => {
			await page.goto('./');
			await T.add(page, 'Backed gamma');
			await page.click('#open-settings');
			const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#settings [data-safety] button:has-text("Download backup")')]);
			const file = await dl.path();
			const other = await device();
			await other.goto('./');
			await other.click('#open-settings');
			await other.setInputFiles('#settings [data-safety] input[type=file]', file);
			await other.click('dialog[open] [data-yes]');
			await expect.poll(() => T.labels(other), { timeout: 10000 }).toContain('Backed gamma');
		});

		test('an earlier copy can be put back', async ({ page }) => {
			await page.goto('./');
			await T.add(page, 'Kept delta');
			await page.reload();  // the day's copy is kept a few seconds after opening
			await page.click('#open-settings');
			await expect(page.locator('#settings .safety-copies button').first()).toBeVisible({ timeout: 8000 });
			await page.click('#settings [data-close]');
			await T.add(page, 'Mistake epsilon');
			await page.click('#open-settings');
			await page.locator('#settings .safety-copies button').last().click();
			await page.click('dialog[open] [data-yes]');
			// Putting it back reloads the page; a read caught mid-reload just tries again
			const back = async () => { const l = await T.labels(page); return l.includes('Kept delta') && !l.includes('Mistake epsilon'); };
			await expect.poll(() => back().catch(() => false), { timeout: 10000 }).toBe(true);
		});

		test('saves to a file on this computer, which another computer can share', async ({ page, device }) => {
			await page.context().addInitScript(PICKERS);
			await page.goto('./');
			await T.add(page, 'Before file');  // already here: comes along to the new file
			await saveTo(page, 'file:json', 'new');
			await expect(page.locator('#sync-status, #sync')).toContainText(/Saved to .*\.json/);
			await T.add(page, 'Filed zeta');
			await expect.poll(() => fileText(page)).toContain('Filed zeta');
			expect(await fileText(page)).toContain('Before file');
			const doc = JSON.parse(await fileText(page));
			expect(doc.app).toBe('raiwet-tools');

			// The other computer: the same file (as a synced folder would bring it) and its own record
			const other = await device();
			await other.context().addInitScript(PICKERS);
			await other.goto('./');
			await putFile(other, await fileBytes(page));
			await saveTo(other, 'file:json', 'open');
			await expect.poll(() => T.labels(other)).toContain('Filed zeta');
			await T.add(other, 'From eta');
			await expect.poll(() => fileText(other)).toContain('From eta');

			// Back on the first: opening it again brings in the other computer's record
			await putFile(page, await fileBytes(other));
			await page.reload();
			await expect.poll(() => T.labels(page)).toContain('From eta');
			expect(await T.labels(page)).toContain('Filed zeta');
		});

		test('a file that\u2019s moved or deleted says so, and can be reconnected', async ({ page }) => {
			await page.context().addInitScript(PICKERS);
			await page.goto('./');
			await saveTo(page, 'file:json', 'new');
			await T.add(page, 'Before moving');
			await expect.poll(() => fileText(page)).toContain('Before moving');
			const saved = await fileBytes(page);
			// The file goes away (moved, or deleted)
			await page.evaluate(async name => (await navigator.storage.getDirectory()).removeEntry(name), saved.name);
			await page.reload();
			await expect(page.locator('#sync-status, #sync')).toContainText('Reconnect the .json in the Settings');
			await page.click(':is(#sync-status, #sync) button.link');
			await expect(page.locator('#settings .sync-alert')).toBeVisible();
			await expect(page.locator('#settings .sync-alert')).toContainText('moved or deleted');
			// Put back where it can be found, and chosen again
			await putFile(page, saved);
			await page.click('#settings [data-file=open]');
			await expect(page.locator('#settings .sync-alert')).toBeHidden();
			await expect(page.locator('#sync-status, #sync')).toContainText(/Saved to .*\.json/);
		});

		test('a file it didn\u2019t save is left alone', async ({ page }) => {
			await page.context().addInitScript(PICKERS);
			await page.goto('./');
			await putFile(page, { name: 'notes.json', data: Array.from(Buffer.from('{"hello": "there"}')) });
			await page.click('#open-settings');
			await page.click('label:has(input[name=sync-store][value="file:json"])');
			await page.click('#settings [data-file=open]');
			await expect(page.locator('#settings [data-file-status]')).toContainText('isn\u2019t a file this tracker saved');
			expect(await fileText(page)).toBe('{"hello": "there"}');
		});
	});
}
