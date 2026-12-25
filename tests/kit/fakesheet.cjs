// A stand-in for your Google Sheet, for the tests: runs the real sheet-script.gs against an
// in-memory spreadsheet that behaves like Google Sheets.
//   node fakesheet.cjs <path to sheet-script.gs>   (port: FAKESHEET_PORT, 8171 by default)
// GET /setup runs setup() and returns its log (with the key); /dump returns every tab; /reset empties them.
// POST /type { tab, row, column, value } types in a cell, as you would in the Sheet.
// As a module, it gives { sheets, ctx }, with a script loaded by ctx.load(path), for tests/shared.
const fs = require('fs'), http = require('http'), vm = require('vm');
const sheets = {};
function Sheet(name) {
	const s = { name, cells: [], fmt: {}, frozen: 0, rows: 1000, columns: 26 };
	const lastRow = () => { for (let r = s.cells.length; r > 0; r--) if ((s.cells[r - 1] || []).some(v => v !== '' && v !== undefined)) return r; return 0; };
	const lastCol = () => Math.max(0, ...s.cells.filter(Boolean).map(row => { let c = row.length; while (c && (row[c - 1] === '' || row[c - 1] === undefined)) c--; return c; }));
	const range = (r, c, nr = 1, nc = 1) => {
		if (typeof r === 'string') { c = r.charCodeAt(0) - 64; r = Number(r.slice(1)); }  // like B3
		if (r < 1 || c < 1 || nr < 1 || nc < 1 || r + nr - 1 > s.rows || c + nc - 1 > s.columns) throw new Error('The coordinates of the range are outside the dimensions of the sheet.');
		return {
		getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const v = (s.cells[r - 1 + i] || [])[c - 1 + j]; return v === undefined ? '' : v; })),
		setValues(v) {
			if (s.failAfter !== undefined && s.failAfter-- <= 0) throw new Error('Exceeded maximum execution time');  // cut short, for a test
			if (v.length !== nr || v.some(row => row.length !== nc)) throw new Error('size mismatch');
			v.forEach((row, i) => row.forEach((x, j) => {
				const rr = r - 1 + i, cc = c - 1 + j, f = s.fmt[cc + 1];
				if (typeof x === 'string' && f !== '@' && /^\d{4}-\d\d-\d\d$/.test(x)) x = new (vm.runInContext('Date', ctx))(x + 'T00:00:00-06:00');  // Sheets reads it as a date
				else if (typeof x === 'string' && f !== '@' && x !== '' && !isNaN(x)) x = Number(x);
				(s.cells[rr] = s.cells[rr] || [])[cc] = x;
			}));
			return this;
		},
		setValue(x) { return this.setValues([[x]]); },
		clearContent() { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) if (s.cells[r - 1 + i]) s.cells[r - 1 + i][c - 1 + j] = ''; return this; },
		setNumberFormat(f) { for (let j = 0; j < nc; j++) s.fmt[c + j] = f; return this; },
		setFontWeight() { return this; }, setBackground() { return this; },
		getValue() { return this.getValues()[0][0]; }, setRichTextValue(rich) { return this.setValue(rich.text); },
		getSheet: () => s, getA1Notation: () => String.fromCharCode(64 + c) + r,
	}; };
	return Object.assign(s, { getName: () => name, setColumnWidth() {}, getLastRow: lastRow, getLastColumn: lastCol, getRange: range, getMaxRows: () => s.rows, getMaxColumns: () => s.columns, insertRowsAfter(at, n) { s.rows += n; }, insertColumnsAfter(at, n) { s.columns += n; },
		deleteRows(r, n) { if (s.rows - n <= s.frozen) throw new Error('Sorry, it is not possible to delete all non-frozen rows.'); s.cells.splice(r - 1, n); s.rows -= n; }, setFrozenRows(n) { s.frozen = n; }, getDataRange: () => range(1, 1, lastRow() || 1, lastCol() || 1) });
}
const props = { KEY: 'test-key-123' }, logs = [], drive = { folders: {}, files: {} };
const ctx = {
	SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = Sheet(n)), getSpreadsheetTimeZone: () => 'America/Regina', getId: () => ctx.sheetId || 'sheet-1' }),
		newRichTextValue: () => ({ setText(text) { this.text = text; return this; }, setLinkUrl(link) { this.link = link; return this; }, build() { return this; } }) },
	PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; } }) },
	LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
	Utilities: { base64Decode: s => [...Buffer.from(s, 'base64')], newBlob: (bytes, type, name) => ({ bytes, type, name }), getUuid: () => require('crypto').randomUUID(), formatDate: (d, tz, f) => d.toLocaleDateString('en-CA', { timeZone: tz }) },
	ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ text: t, setMimeType() { return this; } }) },
	Logger: { log: m => logs.push(m) },
	// Drive, for uploaded pictures: folders and files kept in memory
	DriveApp: (() => {
		const mk = (name, parent) => { const f = { id: 'fold' + Object.keys(drive.folders).length, name, parent, trashed: false };
			drive.folders[f.id] = f;
			return Object.assign(f, {
				getId: () => f.id, isTrashed: () => f.trashed,
				getFoldersByName: n => { const l = Object.values(drive.folders).filter(x => x.parent === f.id && x.name === n); let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; },
				createFolder: n => mk(n, f.id),
				createFile: blob => { const id = 'file' + Object.keys(drive.files).length; drive.files[id] = { id, folder: f.id, name: blob.name, type: blob.type, size: blob.bytes.length }; return { getId: () => id, setSharing: (a, p) => { drive.files[id].shared = a + '/' + p; } }; },
			}); };
		const root = mk('My Drive', null);
		return { getRootFolder: () => root, getFolderById: id => { if (!drive.folders[id]) throw new Error('no folder'); return drive.folders[id]; }, Access: { ANYONE_WITH_LINK: 'anyone-with-link' }, Permission: { VIEW: 'view' } };
	})(),
};
vm.createContext(ctx);
ctx.load = path => vm.runInContext(fs.readFileSync(path, 'utf8'), ctx);
module.exports = { sheets, props, ctx };
if (require.main === module) serve(process.argv[2]);

function serve(script) {
	ctx.load(script);
	http.createServer((req, res) => {
		let body = '';
		req.on('data', d => { body += d; });
		req.on('end', () => {
			if (req.url === '/drive') { res.end(JSON.stringify(drive.files ? { folders: Object.values(drive.folders).map(f => ({ id: f.id, name: f.name, parent: f.parent })), files: drive.files, props } : {})); return; }
			if (req.url === '/dump') { res.end(JSON.stringify(Object.fromEntries(Object.entries(sheets).map(([k, v]) => [k, v.getDataRange().getValues()])))); return; }
			if (req.url === '/type') { const { tab, row, column, value } = JSON.parse(body); const range = sheets[tab].getRange(row, column); range.setValue(value); if (ctx.onEdit) ctx.onEdit({ range }); res.end('{}'); return; }
			if (req.url === '/reset') { for (const k of Object.keys(sheets)) delete sheets[k]; res.end('{}'); return; }
			if (req.url === '/setup') { delete props.KEY; logs.length = 0; ctx.setup(); res.end(logs.join('\n')); return; }  // this setup's log only, so it shows the new key
			const out = req.method === 'GET' ? ctx.doGet() : ctx.doPost({ postData: { contents: body } });
			res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' });
			res.end(out.text);
		});
	}).listen(Number(process.env.FAKESHEET_PORT || 8171), () => console.log('fake sheet ready'));
}
