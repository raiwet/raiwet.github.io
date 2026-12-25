// Files in and out
// ----------------
// For the tools that work on files you give them (the Photo Cleaner and PDF Toolkit). Everything
// stays on the device: files are read by the page, and saved by the browser's own download.
//   <script src="/projects/assets/js/2026-12-25-2/files.js"></script>
//
//   Files.choose(button, input, take)  a button opens the file box; take gets the files picked
//   Files.drop(take)                   files dropped anywhere on the page. Needs <div class="drop-zone" id="drop-zone" hidden>
//   Files.save(blob, name)             downloads one file
//   Files.saveAll(files, zipName)      one file as it is, or several together in a .zip. files: [{ name, blob }]
//   Files.canShare(files)              whether this device can share or save them from its own share sheet
//   Files.share(files)                 opens it (on an iPhone, that's how pictures get into Photos)
//   Files.size(bytes)                  "340 KB", "2.4 MB"
//   Files.ownNames(names)              the same names, with (2), (3)… on any that repeat
//
// tracker.js has its own drop and download, from before this. At the next release they can use these.
(function () {
	const $ = id => document.getElementById(id);

	// ── In ───────────────────────────────────────
	function choose(button, input, take) {
		button.addEventListener('click', () => input.click());
		input.addEventListener('change', () => {
			const files = [...input.files];
			input.value = '';  // so the same file can be picked again
			if (files.length) take(files);
		});
	}

	function drop(take) {
		let held = 0;
		const hasFiles = e => [...(e.dataTransfer && e.dataTransfer.types || [])].includes('Files');
		const cover = on => { $('drop-zone').hidden = !on; };
		addEventListener('dragenter', e => {
			if (!hasFiles(e)) return;
			e.preventDefault();
			held++;
			document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());  // pop-ups would cover the drop area
			cover(true);
		});
		addEventListener('dragover', e => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
		addEventListener('dragleave', e => { if (hasFiles(e) && --held <= 0) { held = 0; cover(false); } });
		addEventListener('drop', e => {
			if (!hasFiles(e)) return;
			e.preventDefault();
			held = 0;
			cover(false);
			take([...e.dataTransfer.files]);
		});
	}

	// ── Out ──────────────────────────────────────
	function save(blob, name) {
		const link = document.createElement('a');
		link.href = URL.createObjectURL(blob);
		link.download = name;
		document.body.append(link);  // some browsers ignore a link that isn't on the page
		link.click();
		link.remove();
		setTimeout(() => URL.revokeObjectURL(link.href), 60000);  // after the browser has had time to read it
	}
	async function saveAll(files, zipName) {
		if (files.length === 1) save(files[0].blob, files[0].name);
		else save(await zip(files), zipName);
	}

	const asFiles = files => files.map(({ blob, name }) => new File([blob], name, { type: blob.type }));
	function canShare(files) {
		// Phones and tablets only: on a computer a download is quicker, and share sheets there are patchy
		try { return matchMedia('(pointer: coarse)').matches && !!navigator.canShare && navigator.canShare({ files: asFiles(files) }); } catch (e) { return false; }
	}
	const share = files => navigator.share({ files: asFiles(files) }).catch(e => { if (e.name !== 'AbortError') throw e; });  // closing the sheet isn't a problem

	// ── Several files in one .zip ────────────────
	// Photos and PDFs are already squeezed, so they go in as they are. That keeps this short.
	const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
	function checksum(bytes) {
		let crc = -1;
		for (let i = 0; i < bytes.length; i++) crc = CRC[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
		return ~crc >>> 0;
	}
	async function zip(files) {
		const now = new Date(), parts = [], list = [];
		const time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, date = (now.getFullYear() - 1980) << 9 | (now.getMonth() + 1) << 5 | now.getDate();
		let at = 0, listSize = 0;
		// A record: numbers of 2 or 4 bytes, smallest part first
		const record = (...fields) => {
			const view = new DataView(new ArrayBuffer(fields.reduce((total, [size]) => total + size, 0)));
			let place = 0;
			for (const [size, value] of fields) { if (size === 2) view.setUint16(place, value, true); else view.setUint32(place, value, true); place += size; }
			return view.buffer;
		};
		for (const { name, blob } of files) {
			const title = new TextEncoder().encode(name), crc = checksum(new Uint8Array(await blob.arrayBuffer()));
			if (at + blob.size > 0xffffffff) throw new Error('Too big for one zip file');
			const shared = [[2, 20], [2, 0x0800], [2, 0], [2, time], [2, date], [4, crc], [4, blob.size], [4, blob.size], [2, title.length], [2, 0]];  // 0x0800: names can have any letters in them
			parts.push(record([4, 0x04034b50], ...shared), title, blob);
			list.push(record([4, 0x02014b50], [2, 20], ...shared, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]), title);
			at += 30 + title.length + blob.size;
			listSize += 46 + title.length;
		}
		return new Blob([...parts, ...list, record([4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, listSize], [4, at], [2, 0])], { type: 'application/zip' });
	}

	// ── Words ────────────────────────────────────
	const size = bytes => bytes < 1000 ? `${bytes} bytes` : bytes < 999500 ? `${Math.round(bytes / 1000)} KB` : `${(bytes / 1000000).toFixed(bytes < 99950000 ? 1 : 0)} MB`;
	function ownNames(names) {
		const used = new Set();
		return names.map(name => {
			const dot = name.lastIndexOf('.'), base = dot > 0 ? name.slice(0, dot) : name, ending = dot > 0 ? name.slice(dot) : '';
			let own = name;
			for (let i = 2; used.has(own.toLowerCase()); i++) own = `${base} (${i})${ending}`;
			used.add(own.toLowerCase());
			return own;
		});
	}

	window.Files = { choose, drop, save, saveAll, canShare, share, size, ownNames };
})();
