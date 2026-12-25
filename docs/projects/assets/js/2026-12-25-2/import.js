// Importing from a file, for the trackers that can. Load it after tracker.js:
//   <script src="/projects/assets/js/2026-12-25-2/import.js"></script>
//
// The page has a button, #import-pick, and a file box, #import-file. With a #drop-zone, files can
// be dropped anywhere on the page too. The pop-up is made here.
//
//   const showImport = Tracker.importer(take);         take(files) gets what was picked or dropped
//   showImport('That isn’t a CSV file.')               says something
//   showImport('Found 12.', { more, run, yes, skip })  asks first: run() on Import (or yes), and skip()
//                                                      on Keep mine, where there's a choice
//
//   Tracker.importDays({ … })                          the whole job, for a tracker with one record a day:
//     one: 'entry', many: 'entries', done: 'written'   the words for it
//     read: async (file, showImport) => ({ entries, notes, from, note })     what's in the file; throw an Error to say why not
//     missing: notes => ['3 with no entry']            other reasons lines were skipped
//     leftOff: notes => ['2 ratings weren’t …']        other things to know
//     onDate, save(entry), after(), connected          finding a day's record, keeping one, and what's next
(function () {
	'use strict';
	const { $, el, newId, niceDate, dropFiles } = window.Tracker;

	function importer(take) {
		let now = {};
		const text = el('p', { id: 'import-text' }), more = el('p', { className: 'muted', id: 'import-more' }), done = el('button', { type: 'button', textContent: 'Done' });
		const button = (id, words, action) => el('button', { type: 'button', id, textContent: words, onclick: action });
		const go = button('import-go', 'Import', () => now.run()), skip = button('import-skip', 'Keep mine', () => now.skip()), cancel = button('import-cancel', 'Cancel', () => popup.close());
		const popup = el('dialog', { id: 'import-dialog' },
			el('div', { className: 'dialog-head' }, el('h2', { id: 'import-title', textContent: 'Import' }), done),
			el('div', { className: 'dialog-body' }, text, more, el('div', { className: 'row' }, go, skip, cancel)));
		popup.setAttribute('aria-labelledby', 'import-title');
		text.setAttribute('role', 'status');
		done.dataset.close = '';  // popup.js closes it
		go.className = 'main';
		document.querySelector('main').append(popup);

		$('import-pick').addEventListener('click', () => $('import-file').click());
		$('import-file').addEventListener('change', () => { const files = [...$('import-file').files]; $('import-file').value = ''; if (files.length) take(files); });
		if ($('drop-zone')) dropFiles(files => take([...files]));

		return (message, next = {}) => {
			now = next;
			text.textContent = message;
			more.textContent = next.more || '';
			go.hidden = !next.run;
			go.textContent = next.yes || 'Import';
			skip.hidden = !next.skip;
			cancel.textContent = next.run ? 'Cancel' : 'Done';
			if (!popup.open) popup.showModal();
		};
	}

	function importDays({ one, many, done, read, missing = () => [], leftOff = () => [], onDate, save, after, connected }) {
		const count = (n, single, plural) => `${n.toLocaleString('en-CA')} ${n === 1 ? single : plural}`;
		const about = notes => {
			const skipped = [notes.noDate && `${notes.noDate} without a date I could read`, notes.future && `${notes.future} dated in the future`, ...missing(notes)].filter(Boolean);
			return [skipped.length && `Skipping ${skipped.join(', ')}.`, ...leftOff(notes), notes.repeats && `${count(notes.repeats, 'day was', 'days were')} in the file more than once, so the last one is used.`].filter(Boolean).join(' ');
		};
		let reading = false;
		const showImport = importer(async ([file]) => {
			if (reading) return;
			reading = true;
			let found;
			try { found = await read(file, showImport); } catch (e) {
				return showImport(e.message && !/^(TypeError|RangeError|NotReadableError)/.test(e.name) ? e.message : 'Couldn\u2019t read that file.');
			} finally { reading = false; }
			const { entries, notes, from = file.name, note } = found, n = entries.length;
			if (!n) return showImport('Nothing to import. ' + (about(notes) || `No ${many} were in that file.`));
			const overlap = entries.filter(e => onDate(e.date)).length;
			showImport(`Found ${count(n, one, many)} in ${from}${n > 1 ? `, from ${niceDate(entries[0].date)} to ${niceDate(entries[n - 1].date)}` : ''}.` +
				(overlap ? ` ${count(overlap, 'is for a day', 'are for days')} you've already ${done}.` : ''), {
				more: [note, about(notes)].filter(Boolean).join(' '),
				yes: overlap ? 'Replace' : 'Import',
				run: () => bringIn(entries, true),
				skip: overlap ? () => bringIn(entries, false) : null,
			});
		});
		function bringIn(entries, replace) {
			let added = 0, replaced = 0, kept = 0;
			for (const entry of entries) {
				const old = onDate(entry.date);
				if (old && !replace) { kept++; continue; }
				save({ id: old ? old.id : newId(), logged: old ? old.logged : new Date().toISOString(), ...entry });
				old ? replaced++ : added++;
			}
			showImport([`Imported ${count(added + replaced, one, many)}.`,
				replaced && `${replaced.toLocaleString('en-CA')} replaced what you'd ${done}.`,
				kept && `Kept what you'd already ${done} for ${count(kept, 'day', 'days')}.`].filter(Boolean).join(' '),
			{ more: connected() ? 'They\u2019re syncing now.' : 'They\u2019re on this device. Turn on sync in Settings to have them on your other devices too.' });
			after();
		}
	}

	Object.assign(window.Tracker, { importer, importDays });
})();
