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
	  Reading Tracker: "Books" and "Reading settings"
	  Certificate Tracker: "Certificates" and "Certificate settings"
	  Contacts Organizer: "Contacts"

	You can add columns of your own to any tab, and reorder the columns: rows are matched
	by their headers, and what's in your own columns is never touched. "Changed" is the
	tools' own: when each record last changed, so an older change arriving late (from a
	phone that was offline, say) can't replace a newer one. One that arrives too late is
	kept in the "Older changes" tab instead.

	Pictures you upload (like book covers) are saved as files in your Google Drive,
	in a folder the tool names, such as reading-tracker/covers. That's why setup asks
	for Drive too. The folder is remembered once it's made, so you can move or rename
	it in Drive afterward.

	How to set it up is in each tool's Guide. To update it, paste the new version over the old
	one, save, then Deploy > Manage deployments > Edit > Version: New version > Deploy. The
	address and key stay the same.
*/

const VERSION = '2026-12-25-2';  // the tools offer the update when this is older than what they need
const TOOL = '';  // which tool this was copied from: its Copy button fills this in

// Run this once from the editor. It makes your key, shows it in the Execution log, and adds the Connect tab.
function setup() {
	const props = PropertiesService.getScriptProperties(), sheet = SpreadsheetApp.getActiveSpreadsheet().getId();
	const copied = props.getProperty('SHEET') && props.getProperty('SHEET') !== sheet;  // a copy never shares a key with the Sheet it came from
	let key = copied ? '' : props.getProperty('KEY');
	if (!key) {
		key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40);
		props.setProperty('KEY', key);
	}
	props.setProperty('SHEET', sheet);
	connectTab(key, copied);
	Logger.log('Your key: ' + key);
}

// Run this if your key got out. Then paste the new one into Settings on each device.
function newKey() {
	PropertiesService.getScriptProperties().deleteProperty('KEY');
	setup();
}

// ── The Connect tab ──────────────────────────────
// Paste the web app's address there and it makes one link with the address and key in it. Opening
// the link on a device connects that device. (Google can't be relied on to tell a script its own
// address, so it has to be pasted, once.) The key is in this tab, so only share the Sheet with
// someone who may read and change everything in it.
const CONNECT = 'Connect', ADDRESS_CELL = 'B3', KEY_CELL = 'B4', LINK_ROW = 5;

function connectTab(key, copied) {
	const book = SpreadsheetApp.getActiveSpreadsheet();
	const sheet = book.getSheetByName(CONNECT) || book.insertSheet(CONNECT);
	sheet.getRange('A1').setValue('Connect your devices').setFontWeight('bold');
	sheet.getRange('A2').setValue('Deploy the script as a web app, then paste its address in the box beside "Web app address".');
	sheet.getRange('A3').setValue('Web app address').setFontWeight('bold');
	sheet.getRange('A4').setValue('Key').setFontWeight('bold');
	sheet.getRange(ADDRESS_CELL).setNumberFormat('@').setBackground('#fff2cc');
	if (copied) sheet.getRange(ADDRESS_CELL).setValue('');  // the other Sheet's
	sheet.getRange(KEY_CELL).setNumberFormat('@').setValue(key);
	sheet.setColumnWidth(1, 170);
	sheet.setColumnWidth(2, 620);
	showLink(sheet);
}

// Google runs this by itself whenever you type in the Sheet
function onEdit(e) {
	const sheet = e.range.getSheet();
	if (sheet.getName() === CONNECT && e.range.getA1Notation() === ADDRESS_CELL) showLink(sheet);
}

function showLink(sheet) {
	const address = String(sheet.getRange(ADDRESS_CELL).getValue()).trim(), key = String(sheet.getRange(KEY_CELL).getValue());
	const id = (address.match(/^https:\/\/script\.google\.com\/macros\/s\/([\w-]+)\/exec$/) || [])[1];
	const tools = TOOL === 'spending-tracker' || TOOL === 'subscription-tracker' ? ['spending-tracker', 'subscription-tracker'] : [TOOL];  // these two share a Sheet
	tools.forEach(function (tool, i) {
		const label = sheet.getRange(LINK_ROW + i, 1), cell = sheet.getRange(LINK_ROW + i, 2);
		label.setValue(tools.length > 1 ? (i ? 'Link for Subscriptions' : 'Link for Spending') : 'Connection link').setFontWeight('bold');
		if (!id) return cell.setValue(address ? 'That address doesn\'t look right. It starts with https://script.google.com/macros/s/ and ends with /exec.' : 'Appears here once the address is in.');
		const link = 'https://raiwet.ca/' + (tool || 'projects') + '/#connect=' + id + '.' + key;
		cell.setRichTextValue(SpreadsheetApp.newRichTextValue().setText(link).setLinkUrl(link).build());
	});
	sheet.getRange(LINK_ROW + tools.length + 1, 1).setValue('Open the link on each device, or paste it into the tool\'s Settings. Keep it to yourself: anyone with it can read and change what\'s in this Sheet.');
}

function doGet() {
	return ContentService.createTextOutput("It's working. Now paste the web app's address, the one ending in /exec, into your Sheet's Connect tab.");
}

function doPost(e) {
	let answer;
	try {
		const request = JSON.parse(e.postData.contents);
		const key = PropertiesService.getScriptProperties().getProperty('KEY');
		if (!key || request.key !== key) {
			answer = { ok: false, error: 'key' };
		} else if (request.upload) {
			answer = { ok: true, file: upload(request.upload) };
		} else {
			const lock = LockService.getScriptLock();
			lock.waitLock(20000);  // one change at a time, if two devices sync at once
			try {
				answer = run(request);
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
const CHANGED = 'Changed', OLDER = 'Older changes';

// Makes the changes, then sends back the tabs asked for, and which changes came too late
function run(request) {
	const book = SpreadsheetApp.getActiveSpreadsheet(), late = [];
	const clock = clockError(request.now);
	(request.ops || []).forEach(function (op) {
		if (!TAB_NAME.test(op.table)) throw new Error('Bad tab name');
		if (op.action === 'save') save(book, op, clock, late);
		else if (op.action === 'delete') remove(book, op, clock, late);
		else if (op.action === 'replace') replace(book, op, clock, late);
	});
	const tables = {};
	(request.pull || []).forEach(function (name) {
		if (TAB_NAME.test(name)) tables[name] = read(book, name);
	});
	return { ok: true, version: VERSION, tables: tables, late: late };
}

// ── When things changed ──────────────────────────
// Times are text like 2026-12-25T06:30:00.000Z, so the later one is the greater one.

// How far off the device's clock is, to the nearest minute (less than that is the time the
// request took to get here)
function clockError(now) {
	const there = Date.parse(now);
	return isNaN(there) ? 0 : Math.round((Date.now() - there) / 60000) * 60000;
}

// A device's time, put right by the clock here, and never in the future
function corrected(time, clock) {
	const at = Date.parse(time);
	return isNaN(at) ? '' : new Date(Math.min(Date.now(), at + clock)).toISOString();
}

const timeIn = function (cell) { return /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(cell) ? cell : ''; };

// A tab that's saved whole (categories, settings) has one time for all of it, kept with the script
const wholeTime = function (name) { return PropertiesService.getScriptProperties().getProperty('CHANGED ' + name) || ''; };

// A change that came too late: what it said is kept, rather than lost
function keepOlder(book, op, id, rows) {
	const headers = ['When', 'Tab', 'Record', 'What it said'];
	const said = rows.map(function (row) {
		return op.headers.map(function (name, i) { return name + ': ' + text(row[i]); }).filter(function (line) { return !/: $/.test(line); }).join('\n');
	}).join('\n\n');
	const sheet = tab(book, OLDER);
	write(sheet, columns(sheet, headers), { headers: headers, formats: ['@', '@', '@', '@'] }, sheet.getLastRow() + 1, [[new Date().toISOString(), op.table, id, said.slice(0, 45000)]]);
}

// ── Changes ──────────────────────────────────────
// Nothing is ever cleared to be written again: rows are written over where they are, added
// at the end, or deleted. So a save that's cut short can't lose what was there.

// Adds rows. Rows already there with the same ID (the first column) are written over.
function save(book, op, clock, late) {
	const sheet = tab(book, op.table), headers = columns(sheet, op.headers);
	const there = rowsOf(sheet, headers.length), places = placesOf(there, headers.indexOf(op.headers[0]));
	const timeThere = headers.indexOf(CHANGED), timeHere = op.headers.indexOf(CHANGED);
	const over = [], added = [], extra = [];
	groupById(op.rows).forEach(function (record) {
		const at = places[record.id] || [], was = at.length && timeThere >= 0 ? timeIn(there[at[0]][timeThere]) : '';
		if (timeHere >= 0) {
			record.rows = record.rows.map(function (row) { row = row.slice(); row[timeHere] = corrected(row[timeHere], clock); return row; });
			if (was && record.rows[0][timeHere] < was) {
				if (!op.moved && !sameRows(op.headers, record.rows, headers, at.map(function (i) { return there[i]; }))) {
					late.push({ table: op.table, id: record.id });
					keepOlder(book, op, record.id, record.rows);
				}
				return;
			}
		}
		record.rows.forEach(function (row, i) { if (i < at.length) over.push({ at: at[i], row: row }); else added.push(row); });
		at.slice(record.rows.length).forEach(function (i) { extra.push(i); });  // it had more rows before
	});
	inRuns(over.sort(function (a, b) { return a.at - b.at; }), function (thing) { return thing.at; }).forEach(function (run) {
		write(sheet, headers, op, run[0].at + 2, run.map(function (thing) { return thing.row; }));
	});
	write(sheet, headers, op, sheet.getLastRow() + 1, added);
	deleteRows(sheet, extra);
}

function remove(book, op, clock, late) {
	const sheet = book.getSheetByName(op.table);
	if (!sheet || sheet.getLastRow() < 2) return;
	const headers = columns(sheet, []), there = rowsOf(sheet, headers.length), places = placesOf(there, headers.indexOf(op.id));
	const timeThere = headers.indexOf(CHANGED);
	let gone = [];
	op.ids.forEach(function (id, i) {
		const at = places[String(id)] || [], was = at.length && timeThere >= 0 ? timeIn(there[at[0]][timeThere]) : '';
		if (was && op.at && corrected(op.at[i], clock) < was) { late.push({ table: op.table, id: String(id), deleting: true }); return; }  // changed since: it stays
		gone = gone.concat(at);
	});
	deleteRows(sheet, gone);
}

// Swaps all the rows for new ones, in the order given. Your own columns follow their row's first cell.
function replace(book, op, clock, late) {
	const sheet = tab(book, op.table), headers = columns(sheet, op.headers), there = rowsOf(sheet, headers.length);
	const first = headers.indexOf(op.headers[0]), was = there.length ? wholeTime(op.table) : '', at = op.at === undefined ? '' : corrected(op.at, clock);
	if (was && op.at !== undefined && at < was) {
		if (!op.moved && !sameRows(op.headers, op.rows, headers, there)) { late.push({ table: op.table, id: '' }); keepOlder(book, op, '', op.rows); }
		return;
	}
	const own = headers.filter(function (name) { return name && op.headers.indexOf(name) < 0; });
	const moved = op.rows.some(function (row, i) { return !there[i] || text(there[i][first]) !== text(row[0]); });
	write(sheet, headers, op, 2, op.rows);
	if (own.length && moved && there.length) {
		const places = placesOf(there, first);
		write(sheet, headers, { headers: own }, 2, op.rows.map(function (row) {
			const from = there[(places[text(row[0])] || []).shift()];
			return own.map(function (name) { return from ? from[headers.indexOf(name)] : ''; });
		}));
	}
	deleteRows(sheet, there.map(function (row, i) { return i; }).slice(op.rows.length));
	if (at) PropertiesService.getScriptProperties().setProperty('CHANGED ' + op.table, at);
}

// ── Rows and columns ─────────────────────────────

const text = function (cell) { return cell === null || cell === undefined ? '' : String(cell); };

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
			makeRoom(sheet, 1, have.length);
			sheet.getRange(1, have.length).setValue(name).setFontWeight('bold');
		}
	});
	if (!width && wanted.length) sheet.setFrozenRows(1);
	return have;
}

// Everything under the headers
function rowsOf(sheet, width) {
	const last = sheet.getLastRow();
	return last < 2 || !width ? [] : sheet.getRange(2, 1, last - 1, width).getValues();
}

// Where each ID's rows are
function placesOf(rows, column) {
	const places = Object.create(null);
	if (column >= 0) rows.forEach(function (row, i) { const id = text(row[column]); (places[id] = places[id] || []).push(i); });
	return places;
}

function groupById(rows) {
	const found = Object.create(null), list = [];
	rows.forEach(function (row) {
		const id = text(row[0]);
		if (!found[id]) list.push(found[id] = { id: id, rows: [] });
		found[id].rows.push(row);
	});
	return list;
}

// Do these rows say what's in the Sheet already, apart from when they changed?
function sameRows(names, rows, headers, there) {
	const zone = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
	const plain = function (cell) { return cell instanceof Date ? Utilities.formatDate(cell, zone, 'yyyy-MM-dd') : text(cell); };
	return rows.length === there.length && rows.every(function (row, i) {
		return names.every(function (name, j) { return name === CHANGED || plain(row[j]) === plain(there[i][headers.indexOf(name)]); });
	});
}

// Splits a sorted list wherever there's a gap, so each run can be written or deleted at once
function inRuns(list, placeOf) {
	const runs = [];
	list.forEach(function (thing) {
		const run = runs[runs.length - 1];
		if (run && placeOf(thing) === placeOf(run[run.length - 1]) + 1) run.push(thing); else runs.push([thing]);
	});
	return runs;
}

function makeRoom(sheet, rows, width) {
	const tall = sheet.getMaxRows(), wide = sheet.getMaxColumns();
	if (rows > tall) sheet.insertRowsAfter(tall, rows - tall);
	if (width > wide) sheet.insertColumnsAfter(wide, width - wide);
}

// Writes rows from this one down, in the change's own columns only
function write(sheet, headers, op, start, rows) {
	if (!rows.length) return;
	makeRoom(sheet, start + rows.length - 1, headers.length);
	const cells = op.headers.map(function (name, i) { return { column: headers.indexOf(name), from: i }; }).sort(function (a, b) { return a.column - b.column; });
	// Formats go on first, so text like notes stays text and dates become dates
	(op.formats || []).forEach(function (format, i) {
		if (format) sheet.getRange(start, headers.indexOf(op.headers[i]) + 1, rows.length, 1).setNumberFormat(format);
	});
	inRuns(cells, function (cell) { return cell.column; }).forEach(function (run) {
		sheet.getRange(start, run[0].column + 1, rows.length, run.length).setValues(rows.map(function (row) {
			return run.map(function (cell) { const value = row[cell.from]; return value === null || value === undefined ? '' : value; });
		}));
	});
}

// From the bottom up, so the rows still to go don't move
function deleteRows(sheet, places) {
	if (!places.length) return;
	if (sheet.getMaxRows() - places.length < 2) makeRoom(sheet, sheet.getMaxRows() + 1, 1);  // Google won't delete every row under the headers
	inRuns(places.slice().sort(function (a, b) { return a - b; }), function (place) { return place; }).reverse().forEach(function (run) {
		sheet.deleteRows(run[0] + 2, run.length);
	});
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
	return { headers: values[0].map(String), rows: rows, changed: wholeTime(name) };
}

// ── Pictures ─────────────────────────────────────
// Saves a picture as a file in your Drive, in the folder the tool names (made if it
// isn't there), shared so anyone with its link can see it: that's how the page shows
// it. Links are long and random, so nobody finds them without being given one.

function upload(up) {
	const path = String(up.folder || 'raiwet-tools').split('/').map(function (s) { return s.trim(); }).filter(String);
	if (!path.length || path.some(function (s) { return s.length > 60; })) throw new Error('Bad folder name');
	const type = String(up.type || '');
	if (!/^image\/(jpeg|png|webp)$/.test(type)) throw new Error('Not a picture');
	const bytes = Utilities.base64Decode(String(up.data || ''));
	if (!bytes.length || bytes.length > 8000000) throw new Error('Picture too big');
	const file = folderFor(path).createFile(Utilities.newBlob(bytes, type, String(up.name || 'picture').slice(0, 100)));
	file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
	return { id: file.getId() };
}

// The folder for a path like reading-tracker/covers. Once made, it's found by its ID,
// so moving or renaming it in Drive doesn't matter.
function folderFor(path) {
	const props = PropertiesService.getScriptProperties(), key = 'FOLDER ' + path.join('/');
	const known = props.getProperty(key);
	if (known) {
		try {
			const f = DriveApp.getFolderById(known);
			if (!f.isTrashed()) return f;
		} catch (err) {}
	}
	let folder = DriveApp.getRootFolder();
	path.forEach(function (name) {
		const found = folder.getFoldersByName(name);
		folder = found.hasNext() ? found.next() : folder.createFolder(name);
	});
	props.setProperty(key, folder.getId());
	return folder;
}

