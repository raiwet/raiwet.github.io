// The rules for saving, checked without a browser: node --test tests/shared/*.mjs
// They're written twice, in sheet-script.gs (for a Google Sheet) and in Tables in sync.js (for a
// file). Every check here runs against both, so they can't drift apart.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const RELEASE = new URL('../../docs/projects/assets/js/2026-12-25-2/', import.meta.url).pathname;
const { sheets, props, ctx } = createRequire(import.meta.url)('../kit/fakesheet.cjs');
ctx.load(RELEASE + 'sheet-script.gs');
const page = { window: {} };
vm.runInNewContext(fs.readFileSync(RELEASE + 'sync.js', 'utf8'), page);
const { Tables } = page.window.ToolSync;

const send = (ops, more = {}) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ key: 'test-key-123', now: new Date().toISOString(), ops, pull: [], ...more }) } }).text);
const plain = value => JSON.parse(JSON.stringify(value));
// Each place to save: empty it, send changes, read a table (blank rows and columns at the end aside), type in a cell
const places = {
	Sheet: () => {
		for (const name of Object.keys(sheets)) delete sheets[name];
		for (const name of Object.keys(props)) if (name !== 'KEY') delete props[name];
		return {
			send: (...ops) => { const answer = send(ops); assert.equal(answer.ok, true, answer.error); return answer.late; },
			read: name => { const { headers, rows } = send([], { pull: [name] }).tables[name]; return { headers, rows }; },
			type: (name, row, column, value) => sheets[name].getRange(row + 1, column + 1).setValue(value),
		};
	},
	file: () => {
		const tables = {};
		return {
			send: (...ops) => { const late = []; for (const op of ops) Tables.run(tables, op, late); return plain(late); },
			read: name => { const { headers, rows } = plain(Tables.read(tables, name)); return { headers, rows }; },
			type: (name, row, column, value) => { const table = tables[name]; if (row === 0) table.headers[column] = value; else table.rows[row - 1][column] = value; },
		};
	},
};
const at = minute => `2026-12-01T10:${String(minute).padStart(2, '0')}:00.000Z`;
const save = (minute, ...rows) => ({ action: 'save', table: 'Journal', headers: ['ID', 'Entry', 'Changed'], formats: ['@', '@', '@'], rows: rows.map(row => [...row, at(minute)]) });
const remove = (minute, ...ids) => ({ action: 'delete', table: 'Journal', id: 'ID', ids, at: ids.map(() => at(minute)) });
const replace = (minute, ...rows) => ({ action: 'replace', table: 'Categories', headers: ['Name', 'Emoji'], formats: ['@', '@'], rows, at: at(minute) });
const both = (name, check) => { for (const [where, make] of Object.entries(places)) test(`${where}: ${name}`, () => check(make())); };
const entries = place => Object.fromEntries(place.read('Journal').rows.map(row => [row[0], row[1]]));

both('a newer change wins, whichever arrives first', place => {
	place.send(save(1, ['a', 'first']));
	assert.deepEqual(place.send(save(5, ['a', 'newest'])), []);
	assert.deepEqual(place.send(save(3, ['a', 'made offline'])), [{ table: 'Journal', id: 'a' }]);
	assert.deepEqual(entries(place), { a: 'newest' });
});

both('a change that came too late is kept in Older changes', place => {
	place.send(save(5, ['a', 'newest']));
	place.send(save(3, ['a', 'made offline']));
	const { headers, rows } = place.read('Older changes');
	assert.deepEqual(headers, ['When', 'Tab', 'Record', 'What it said']);
	assert.equal(rows.length, 1);
	assert.deepEqual(rows[0].slice(1, 3), ['Journal', 'a']);
	assert.match(rows[0][3], /Entry: made offline/);
});

both('sending the same change again does nothing', place => {
	place.send(save(5, ['a', 'once']));
	assert.deepEqual(place.send(save(5, ['a', 'once'])), []);
	assert.deepEqual(place.send(save(4, ['a', 'once'])), []);  // says the same thing: nothing to tell anyone
	assert.equal(place.read('Journal').rows.length, 1);
	assert.equal(place.read('Older changes').rows.length, 0);
});

both('something changed since isn\u2019t deleted, and something that wasn\u2019t is', place => {
	place.send(save(5, ['a', 'changed since'], ['b', 'not']));
	assert.deepEqual(place.send(remove(3, 'a')), [{ table: 'Journal', id: 'a', deleting: true }]);
	assert.deepEqual(place.send(remove(6, 'b')), []);
	assert.deepEqual(entries(place), { a: 'changed since' });
});

both('your own columns stay, and rows stay where they are', place => {
	place.send(save(1, ['a', 'one'], ['b', 'two'], ['c', 'three']));
	place.type('Journal', 0, 3, 'Mine');
	place.type('Journal', 1, 3, 'about a');
	place.type('Journal', 3, 3, 'about c');
	place.send(save(2, ['a', 'changed'], ['d', 'new']), remove(2, 'b'));
	assert.deepEqual(place.read('Journal').rows.map(row => [row[0], row[1], row[3]]), [['a', 'changed', 'about a'], ['c', 'three', 'about c'], ['d', 'new', '']]);
});

both('a tab saved whole keeps its order, your columns, and the newest version', place => {
	place.send(replace(1, ['Food', 'F'], ['Fuel', 'G'], ['Fun', 'H']));
	place.type('Categories', 0, 2, 'Budget');
	place.type('Categories', 1, 2, 'five');
	place.type('Categories', 2, 2, 'six');
	place.send(replace(3, ['Fuel', 'G'], ['Food', 'F']));
	assert.deepEqual(place.read('Categories').rows, [['Fuel', 'G', 'six'], ['Food', 'F', 'five']]);
	assert.deepEqual(place.send(replace(2, ['Old', 'O'])), [{ table: 'Categories', id: '' }]);
	assert.deepEqual(place.read('Categories').rows.map(row => row[0]), ['Fuel', 'Food']);
});

both('a record with several rows can gain and lose some', place => {
	place.send(save(1, ['w', 'set 1'], ['w', 'set 2'], ['w', 'set 3'], ['x', 'other']));
	place.send(save(2, ['w', 'only set']));
	assert.deepEqual(place.read('Journal').rows.map(row => row[1]).sort(), ['only set', 'other']);
	place.send(save(3, ['w', 'set 1'], ['w', 'set 2']));
	assert.deepEqual(place.read('Journal').rows.map(row => row[1]).sort(), ['other', 'set 1', 'set 2']);
});

both('a record brought from another place doesn\u2019t replace a newer one, or bother you about it', place => {
	place.send(save(5, ['a', 'newer here']));
	assert.deepEqual(place.send({ ...save(2, ['a', 'brought along'], ['b', 'only there']), moved: true }), []);
	assert.deepEqual(entries(place), { a: 'newer here', b: 'only there' });
	assert.equal(place.read('Older changes').rows.length, 0);
});

both('a tool from before changes had times still saves', place => {
	const old = text => ({ action: 'save', table: 'Journal', headers: ['ID', 'Entry'], formats: ['@', '@'], rows: [['a', text]] });
	place.send(save(5, ['a', 'new tool']));
	assert.deepEqual(place.send(old('old tool')), []);
	assert.deepEqual(entries(place), { a: 'old tool' });
	assert.deepEqual(place.send({ action: 'delete', table: 'Journal', id: 'ID', ids: ['a'] }), []);
	assert.deepEqual(entries(place), {});
});

// ── The Sheet only ──

test('Sheet: the Connect tab makes a link from the address and key, and a copy gets its own key', () => {
	places.Sheet();
	const tab = () => sheets.Connect.getRange(1, 1, 8, 2).getValues();
	const paste = address => { const range = sheets.Connect.getRange('B3'); range.setValue(address); ctx.onEdit({ range }); };
	ctx.setup();
	const key = props.KEY;
	assert.equal(tab()[3][1], key);
	assert.match(tab()[4][1], /once the address is in/);
	paste('https://script.google.com/macros/s/AKfy_c-1/dev');
	assert.match(tab()[4][1], /doesn't look right/);
	paste(' https://script.google.com/macros/s/AKfy_c-1/exec ');
	assert.equal(tab()[4][1], `https://raiwet.ca/projects/#connect=AKfy_c-1.${key}`);
	ctx.setup();  // again: nothing changes
	assert.equal(props.KEY, key);
	assert.match(tab()[4][1], /AKfy_c-1/);
	ctx.sheetId = 'a-copy';  // as if the properties had come along with a copy
	ctx.setup();
	assert.notEqual(props.KEY, key);
	assert.equal(tab()[2][1], '');
	assert.match(tab()[4][1], /once the address is in/);
	delete ctx.sheetId;
	delete props.SHEET;
	props.KEY = 'test-key-123';
	delete sheets.Connect;
});

test('Sheet: a save cut short loses nothing that was there', () => {
	for (let after = 0; after < 4; after++) {
		const place = places.Sheet();
		place.send(save(1, ['a', 'one'], ['b', 'two'], ['c', 'three']));
		sheets.Journal.failAfter = after;
		send([save(2, ['b', 'changed'], ['d', 'new']), remove(2, 'c')]);
		delete sheets.Journal.failAfter;
		const left = entries(place);
		assert.equal(left.a, 'one');
		assert.ok(left.b === 'two' || left.b === 'changed');
	}
});

test('Sheet: a full or emptied tab grows as needed', () => {
	const place = places.Sheet();
	place.send(save(1, ...Array.from({ length: 1500 }, (_, i) => [`r${i}`, 'x'])));
	assert.equal(place.read('Journal').rows.length, 1500);
	place.send(remove(2, ...Array.from({ length: 1500 }, (_, i) => `r${i}`)));
	assert.equal(place.read('Journal').rows.length, 0);
	place.send(save(3, ['a', 'back']));
	assert.deepEqual(entries(place), { a: 'back' });
	const wide = { action: 'save', table: 'Wide', headers: Array.from({ length: 30 }, (_, i) => `Column ${i}`), formats: [], rows: [Array.from({ length: 30 }, (_, i) => `v${i}`)] };
	place.send(wide);
	assert.equal(place.read('Wide').rows[0][29], 'v29');
});

test('Sheet: a device whose clock is wrong is put right', () => {
	const place = places.Sheet(), hour = 36e5, now = Date.now();
	const change = (when, text) => ({ action: 'save', table: 'Journal', headers: ['ID', 'Entry', 'Changed'], formats: ['@', '@', '@'], rows: [['a', text, new Date(when).toISOString()]] });
	// An hour fast: its change was really made just now, not in the future
	send([change(now + hour, 'fast clock')], { now: new Date(now + hour).toISOString() });
	assert.ok(place.read('Journal').rows[0][2] <= new Date().toISOString());
	// An hour slow: its change is newer, though its clock says otherwise
	assert.deepEqual(send([change(now - hour + 5000, 'slow clock')], { now: new Date(now - hour).toISOString() }).late, []);
	assert.deepEqual(entries(place), { a: 'slow clock' });
});
