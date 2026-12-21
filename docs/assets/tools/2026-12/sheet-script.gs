/*
	Google Sheet script for raiwet.ca/projects

	Lets a tool save to and read from this Sheet. Each tool gets a Sheet of its
	own, with this same script (the Spending and Subscription Trackers share one),
	and keeps its data in these tabs:
	  Spending Tracker: "Spending" and "Categories"
	  Subscription Tracker: "Subscriptions" and "Subscription charges"
	  Workout Tracker: "Sets", "Exercises" and "Workout settings"
	  Weight Tracker: "Body weight" and "Weight settings"
	  Journal: "Journal"
	  CPD Tracker: "Activities", "Claims", "Plans", "Settings" and "Requirements"

	How to set it up is in each tool's Guide.
*/

// Run this once from the editor. It makes your key and shows it in the Execution log.
function setup() {
	const props = PropertiesService.getScriptProperties();
	let key = props.getProperty('KEY');
	if (!key) {
		key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40);
		props.setProperty('KEY', key);
	}
	Logger.log('Your key: ' + key);
}

// Run this if your key got out. Then paste the new one into Settings on each device.
function newKey() {
	PropertiesService.getScriptProperties().deleteProperty('KEY');
	setup();
}

function doGet() {
	return ContentService.createTextOutput("It's working. Paste this page's address into the tool's Settings.");
}

function doPost(e) {
	let answer;
	try {
		const request = JSON.parse(e.postData.contents);
		const key = PropertiesService.getScriptProperties().getProperty('KEY');
		if (!key || request.key !== key) {
			answer = { ok: false, error: 'key' };
		} else {
			const lock = LockService.getScriptLock();
			lock.waitLock(20000);  // one change at a time, if two devices sync at once
			try {
				answer = { ok: true, tables: run(request) };
			} finally {
				lock.releaseLock();
			}
		}
	} catch (err) {
		answer = { ok: false, error: String((err && err.message) || err) };
	}
	return ContentService.createTextOutput(JSON.stringify(answer)).setMimeType(ContentService.MimeType.JSON);
}

const TAB_NAME = /^[A-Za-z][A-Za-z0-9 ()-]{0,40}$/;

function run(request) {
	const book = SpreadsheetApp.getActiveSpreadsheet();
	(request.ops || []).forEach(function (op) {
		if (!TAB_NAME.test(op.table)) throw new Error('Bad tab name');
		if (op.action === 'save') save(book, op);
		else if (op.action === 'delete') remove(book, op);
		else if (op.action === 'replace') replace(book, op);
	});
	const out = {};
	(request.pull || []).forEach(function (name) {
		if (TAB_NAME.test(name)) out[name] = read(book, name);
	});
	return out;
}

// ── Changes ──────────────────────────────────────
// Rows are matched to columns by their headers, so you can reorder columns or
// add your own in the Sheet.

// Adds rows. Rows already there with the same ID (the first column) are replaced.
function save(book, op) {
	const sheet = tab(book, op.table), headers = columns(sheet, op.headers), ids = {};
	op.rows.forEach(function (row) { ids[String(row[0])] = true; });
	drop(sheet, headers.indexOf(op.headers[0]), ids);
	append(sheet, headers, op, op.rows);
}

function remove(book, op) {
	const sheet = book.getSheetByName(op.table);
	if (!sheet || sheet.getLastRow() < 2) return;
	const headers = columns(sheet, []), ids = {};
	op.ids.forEach(function (id) { ids[String(id)] = true; });
	drop(sheet, headers.indexOf(op.id), ids);
}

// Swaps all the rows for new ones
function replace(book, op) {
	const sheet = tab(book, op.table), headers = columns(sheet, op.headers);
	if (sheet.getLastRow() > 1) sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).clearContent();
	append(sheet, headers, op, op.rows);
}

function tab(book, name) {
	return book.getSheetByName(name) || book.insertSheet(name);
}

// The header row, adding any headers that are missing
function columns(sheet, wanted) {
	const width = sheet.getLastColumn();
	const have = width ? sheet.getRange(1, 1, 1, width).getValues()[0].map(String) : [];
	wanted.forEach(function (name) {
		if (have.indexOf(name) < 0) {
			have.push(name);
			sheet.getRange(1, have.length).setValue(name).setFontWeight('bold');
		}
	});
	if (!width && wanted.length) sheet.setFrozenRows(1);
	return have;
}

function drop(sheet, column, ids) {
	const last = sheet.getLastRow(), width = sheet.getLastColumn();
	if (column < 0 || last < 2) return;
	const data = sheet.getRange(2, 1, last - 1, width).getValues();
	const keep = data.filter(function (row) { return !ids[String(row[column])]; });
	if (keep.length === data.length) return;
	sheet.getRange(2, 1, last - 1, width).clearContent();
	if (keep.length) sheet.getRange(2, 1, keep.length, width).setValues(keep);
}

function append(sheet, headers, op, rows) {
	if (!rows.length) return;
	const start = sheet.getLastRow() + 1;
	const full = rows.map(function (row) {
		return headers.map(function (name) {
			const i = op.headers.indexOf(name);
			return i < 0 || row[i] === null || row[i] === undefined ? '' : row[i];
		});
	});
	// Formats go on first, so text like notes stays text and dates become dates
	(op.formats || []).forEach(function (format, i) {
		const column = headers.indexOf(op.headers[i]);
		if (format && column >= 0) sheet.getRange(start, column + 1, rows.length, 1).setNumberFormat(format);
	});
	sheet.getRange(start, 1, rows.length, headers.length).setValues(full);
}

// ── Reading ──────────────────────────────────────

function read(book, name) {
	const sheet = book.getSheetByName(name);
	if (!sheet || sheet.getLastRow() === 0) return { headers: [], rows: [] };
	const zone = book.getSpreadsheetTimeZone();
	const values = sheet.getDataRange().getValues();
	const rows = values.slice(1)
		.filter(function (row) { return row.some(function (cell) { return cell !== ''; }); })
		.map(function (row) {
			return row.map(function (cell) { return cell instanceof Date ? Utilities.formatDate(cell, zone, 'yyyy-MM-dd') : cell; });
		});
	return { headers: values[0].map(String), rows: rows };
}
