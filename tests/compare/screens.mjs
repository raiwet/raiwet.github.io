// The screens compare.mjs looks at in each tool: a name, and what to do to get there.
// Each step carries on from the one before. A new tool (or a new screen) gets a line here.

// ── What a step can do ──
const inPage = (run, ...args) => page => page.evaluate(run, args.length > 1 ? args : args[0]);
const all = (...steps) => async page => { for (const step of steps) await step(page); };
const click = selector => inPage(s => { const e = document.querySelector(s); if (!e) throw new Error(`nothing matches ${s}`); e.click(); }, selector);
const clickAt = (selector, i) => inPage(([s, i]) => { const e = document.querySelectorAll(s)[i]; if (!e) throw new Error(`no ${s} number ${i}`); e.click(); }, selector, i);
const maybeClick = selector => inPage(s => { document.querySelector(s)?.click(); }, selector);
const fill = (id, value) => inPage(([id, value]) => {
	const e = document.getElementById(id);
	if (!e) throw new Error(`no #${id}`);
	if (e.type === 'checkbox') e.checked = value; else e.value = value;
	for (const type of ['input', 'change']) e.dispatchEvent(new Event(type, { bubbles: true }));
}, id, value);
const pick = (name, i) => inPage(([name, i]) => { const list = name === 'tool' && document.querySelector('select#tool-names'); if (list) { list.selectedIndex = i; list.dispatchEvent(new Event('change', { bubbles: true })); return; } const e = document.querySelectorAll(`[name="${name}"]`)[i]; if (!e) throw new Error(`no ${name} number ${i}`); e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); }, name, i);
const view = name => inPage(v => { const e = document.querySelector(`[name=view][value=${v}]`); e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); }, name);
const close = inPage(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
const show = id => inPage(id => { document.getElementById(id).hidden = false; }, id);
const wait = ms => page => page.waitForTimeout(ms);
const print = on => page => page.emulateMedia({ media: on ? 'print' : 'screen' });
const choose = (id, i) => inPage(([id, i]) => { const e = document.getElementById(id), o = [...e.options].filter(o => o.value); e.value = o[Math.floor(i * (o.length - 1))].value; e.dispatchEvent(new Event('change', { bubbles: true })); }, id, i);

const activity = ([date, title, category, hours, ethics], i) => [`activity ${i + 1}`, all(view('log'), fill('date', date), fill('title', title), fill('organizer', 'APEGS'), fill('location', 'Regina'), fill('notes', 'One\nTwo'), pick('category', category), fill('hours', hours), fill('ethics', ethics), ...(i === 0 ? [fill('end-date', '2026-03-04')] : []), ...(i === 1 ? [fill('evidence', 'Certificate')] : []), click('#save'))];
const year = y => [`year ${y}`, inPage(y => { const s = [...document.querySelectorAll('select')].find(s => [...s.options].some(o => o.value === y)); s.value = y; s.dispatchEvent(new Event('change', { bubbles: true })); }, y)];

// A picture drawn on the spot and put in a file box, so no real one is needed here
const addPicture = (id, name) => inPage(async ([id, name]) => {
	const canvas = Object.assign(document.createElement('canvas'), { width: 300, height: 200 }), pen = canvas.getContext('2d'), files = new DataTransfer(), box = document.getElementById(id);
	pen.fillStyle = 'teal';
	pen.fillRect(0, 0, 300, 100);
	files.items.add(new File([await new Promise(done => canvas.toBlob(done))], name));
	box.files = files.files;
	box.dispatchEvent(new Event('change', { bubbles: true }));
}, id, name);

// The same for a PDF, made with the PDF Toolkit's own library
const addPdf = (id, name, count) => inPage(async ([id, name, count]) => {
	const made = await window.PDFLib.PDFDocument.create(), files = new DataTransfer(), box = document.getElementById(id);
	for (let i = 0; i < count; i++) made.addPage([300, 400]).drawRectangle({ x: 20, y: 20, width: 60 + 40 * i, height: 60 });
	files.items.add(new File([await made.save()], name, { type: 'application/pdf' }));
	box.files = files.files;
	box.dispatchEvent(new Event('change', { bubbles: true }));
}, id, name, count);

export const screens = {
	'cpd-tracker': [
		['details', all(click('#open-user'), fill('member-joined', '2021-09-14'), click('#add-designation'))],
		['details saved', all(click('#save-details'), close)],
		...[['2026-03-02', 'Ethics course', 0, '3', true], ['2026-05-02', 'A talk', 2, '2', false], ['2025-05-02', 'Older', 1, '20', false], ['2022-05-02', 'Oldest', 1, '9', false]].map(activity),
		['nothing filled in', click('#save')],
		['list', all(view('history'), pick('layout', 0))], ['table', pick('layout', 1)],
		['filtered', all(pick('layout', 0), click('article button.tag'))], ['filter cleared', maybeClick('.clear-filter')],
		['years', view('years')], ...['2025', '2022', '2024', '2026'].map(year),
		['requirement', click('button.adjust')], ['requirement closed', close],
		['printed', all(inPage(() => { window.print = () => {}; }), click('#print'), print(true))], ['evidence printed', all(print(false), click('#year-evidence'), print(true))], ['back on screen', print(false)],
		['editing', all(view('history'), click('article .icon-btn'))], ['deleting', all(view('history'), pick('layout', 1), click('[aria-label^="Delete"]'))],
		['dropping a file', all(close, show('drop-zone'))],
	],
	'certificate-tracker': [
		...[['Never', ''], ['Fine', '2099-05-25'], ['Soon', '2027-01-20'], ['Late', '2025-01-25']].map(([name, date]) => [`certificate ${name}`, all(view('add'), fill('name', name), fill('issuer', 'A company'), fill('number', '123'), fill('expires', date), click('#save'))]),
		['add', view('add')], ['no name', click('#save')], ['renewing', all(view('list'), clickAt('.certificate .item-buttons button:first-child', 0))], ['renewed', all(fill('expires', '2030-01-25'), click('#save'))],
		['editing', click('.certificate [aria-label^="Edit"]')], ['dropping a file', show('drop-zone')],
	],
	'contacts-organizer': [
		...[['Ann', 'Roy'], ['Ann', 'Roy'], ['Zed', 'Ng']].map(([first, last], i) => [`contact ${i + 1}`, all(view('add'), fill('first', first), fill('last', last), fill('organization', `Company ${i}`), inPage(i => { document.querySelector('#phones input').value = `306 555 010${i}`; document.querySelector('#groups .new-label').value = 'Crew'; }, i), click('#save'))]),
		['one contact', click('.contact-name')], ['selecting', all(close, click('#select-start'), click('.contact input'))], ['a group for them', click('#selected-group')],
		['editing', all(close, click('#select-done'), click('.contact .icon-btn'))], ['more details', inPage(() => { document.getElementById('more-details').open = true; })], ['organize', view('organize')], ['dropping a file', show('drop-zone')],
	],
	'workout-tracker': [
		['a set', all(view('log'), fill('exercise', 'Bench press'), inPage(() => { const boxes = document.querySelectorAll('#sets input'); boxes[0].value = '40'; boxes[1].value = '8'; boxes.forEach(b => b.dispatchEvent(new Event('input', { bubbles: true }))); }), fill('notes', 'Felt good'))],
		['saved', click('#save')], ...[0, 0.25, 0.5, 0.75, 1].map(i => [`exercise ${i}`, choose('exercise', i)]),
		['bodyweight', inPage(() => { const e = document.getElementById('exercise'), o = [...e.options].find(o => /push|plank|sit/i.test(o.text)); if (o) { e.value = o.value; e.dispatchEvent(new Event('change', { bubbles: true })); } })],
		['history', view('history')], ['progress', view('progress')],
		['new exercise', all(click('#open-settings'), click('#add-exercise'))], ['new exercise, not filled in', inPage(() => document.getElementById('new-form').requestSubmit())],
		['editing', all(close, view('history'), click('.entry .icon-btn, .entry button'))],
	],
	'task-planner': [
		['empty', wait(0)],
		['added', all(fill('add-task', 'Ask about the lease'), click('#add-form .main'), fill('add-task', 'Look for a new place'), click('#add-form .main'))],
		['a step', all(view('plan'), click('.task-buttons button'), fill('new-step', ''), wait(100))],
		['details', all(click('.task-name'), wait(100))],
		['filter', all(close, click('#open-filter'))],
		['settings', all(close, click('#open-settings'), wait(600))],
		['finished', all(close, view('finished'))],
	],
	'weight-tracker': [
		...['2026-10-01', '2026-11-05', '2026-12-10'].map((date, i) => [`weight ${i + 1}`, all(view('log'), fill('date', date), fill('weight', String(82 - i)), fill('notes', 'Before breakfast'), fill('waist', '90'), click('#save'))]),
		['more details', inPage(() => { document.getElementById('more-details').open = true; })], ['history', view('history')], ['progress', view('progress')], ['a shorter time', pick('range', 0)],
		['height', all(click('#open-settings'), fill('height-cm', '180'), maybeClick('#save-height'))], ['goal', all(fill('goal', '75'), maybeClick('#save-goal, #set-goal'))], ['feet and inches', pick('height-unit', 1)],
		['log with a goal', all(close, view('log'))], ['progress with a goal', view('progress')], ['dropping a file', show('drop-zone')],
	],
	'journal': [
		...['2025-12-22', '2026-11-05', '2026-12-10', '2026-12-22'].map((date, i) => [`entry ${i + 1}`, all(view('log'), fill('date', date), fill('title', `Day ${i + 1}`), fill('text', 'Some words\nand more. '.repeat(20)), fill('location', 'Regina'), clickAt('#emojis input', i), clickAt('#stars button', i), click('#save'))]),
		['new', fill('date', '2026-12-20')], ['draft', fill('text', 'Half a thought')], ['draft picked up', all(fill('date', '2026-12-21'), fill('date', '2026-12-20'))],
		['history', view('history')], ['progress', view('progress')], ['reading one', all(view('log'), fill('date', '2026-12-22'), maybeClick('.memory'))],
		['not an emoji', all(close, fill('date', '2026-12-19'), inPage(() => { const e = document.querySelector('[aria-describedby=emoji-error]'); e.value = 'abc'; for (const type of ['input', 'change']) e.dispatchEvent(new Event(type, { bubbles: true })); }))],
		['dropping a file', show('drop-zone')],
	],
	'reading-tracker': [
		...[0, 1, 2].map(i => [`book ${i + 1}`, all(view('next'), click('#add-book'), click('#add-by-hand'), fill('title', `Book ${i}`), fill('authors', 'A. Writer, B. Other'), fill('pages', '300'), pick('status', i), clickAt('.star', 3), click('#book-save'))]),
		['up next', view('next')], ['read', view('read')], ['authors', view('authors')], ['an author', click('button.author-row')],
		['editing', all(close, view('next'), click('.book .icon-btn'))], ['covers', all(click('#change-cover'), wait(500))],
		['search', all(close, click('#add-book'), fill('find-text', 'dune'), click('#find-search'), wait(500))], ['a result', all(clickAt('#search-results button', 1), wait(700))], ['its covers', all(click('#change-cover'), wait(500))],
	],
	'subscription-tracker': [
		...[['Netflix', '2026-12-22'], ['Spotify', '2026-11-05'], ['Zed', '2026-01-10']].map(([service, date], i) => [`subscription ${i + 1}`, all(view('list'), click('#add-subscription'), fill('service', service), fill('amount', '9.99'), fill('next-renewal', date), ...(i === 1 ? [fill('currency', 'USD')] : []), click('#subscription-save'))]),
		['list', view('list')], ['calendar', view('calendar')], ['a day', click('#calendar button.day.hot, #calendar button.day.today')],
		['a payment', click('#calendar-day .icon-btn')], ['a payment, wrong amount', all(fill('payment-amount', 'x'), click('#payment-save'))], ['a payment changed', all(fill('payment-amount', '5'), click('#payment-save'))],
		['editing', all(close, view('list'), click('#active-list .icon-btn'))], ['custom cycle', pick('cycle', 3)], ['new category', click('#new-category')], ['archived one', all(close, click('#active-list .icon-btn'), click('#archive'))], ['archive', all(close, view('archived'))],
	],
	'spending-tracker': [
		...['2026-12-22', '2026-12-10', '2026-12-10', '2026-10-01'].map((date, i) => [`purchase ${i + 1}`, all(view('log'), fill('date', date), fill('amount', String(5 + i * 20)), fill('item', `Thing ${i}`), fill('about', 'What it was for'), fill('location', 'Regina'), clickAt('[name=category]', i), click('#save'))]),
		['nothing filled in', click('#save')], ['every category', maybeClick('.all-categories')], ['list', all(view('history'), pick('history-view', 0))], ['calendar', pick('history-view', 1)], ['a day', click('#calendar button.day.hot')],
		['totals', view('totals')], ['the year', pick('period', 1)], ['a category', all(click('#open-settings'), maybeClick('#settings .list-item .icon-btn'))], ['editing', all(close, view('log'), click('#day-summary .icon-btn'))],
	],
	'coordinate-converter': [
		['converted', all(fill('location', '50.4452, -104.6189'), inPage(() => document.getElementById('form').requestSubmit()), wait(300))], ['land location', all(fill('location', '04-12-017-20W2'), inPage(() => document.getElementById('form').requestSubmit()), wait(300))], ['not a place', all(fill('location', 'zzz'), inPage(() => document.getElementById('form').requestSubmit()), wait(300))],
	],
	'password-generator': [['own separator', click('.own-separator input')], ['three words', click('[name=words][value="3"]')]],
	'text-cleaner': [['cleaned', all(fill('text', '  a  b\n\nc'), click('#quick-clean'))], ['found', all(fill('find-text', 'a'), fill('replace-with', 'z'))]],
	'qr-code-maker': [['a code', inPage(() => { const e = document.querySelector('[data-kind=text] textarea, [data-kind=text] input'); e.value = 'hello'; e.dispatchEvent(new Event('input', { bubbles: true })); })], ...[1, 2, 3].map(i => [`kind ${i + 1}`, pick('kind', i)]), ['options', inPage(() => document.querySelectorAll('[type=checkbox]').forEach(c => c.click()))]],
	'date-calculator': [['between', all(fill('from', '2026-12-01'), fill('to', '2027-03-15'))], ['weekdays only', click('#weekdays-only')], ['plus', all(view('add'), fill('start', '2027-01-31'), fill('amount', '1'), pick('unit', 2))], ['not a number', fill('amount', 'x')], ['countdown', all(view('countdown'), fill('target', '2099-12-25'), fill('target-name', 'Christmas'))]],
	'text-compare': [['by word', all(fill('before', 'Dear Ann,\nThe rig moves Monday.\nThanks'), fill('after', 'Dear Ann,\nThe rig moves on Tuesday.\nThanks'), wait(300))], ['by line', view('line')], ['what is the same hidden', click('#hide-same')]],
	'unit-converter': [['a depth', fill('field-0-0', '3000')], ...['length', 'weight', 'volume', 'temperature', 'speed', 'area', 'time'].map(kind => [kind, view(kind)]), ['too cold', all(view('temperature'), fill('temperature-0-0', '-300'))]],
	'rock-classifier': [['a granite', all(fill('plutonic-quartz', '30'), fill('plutonic-alkali', '35'), fill('plutonic-plagioclase', '35'))], ['a gabbro', all(fill('plutonic-quartz', ''), fill('plutonic-alkali', ''), fill('plutonic-plagioclase', '60'), fill('plutonic-olivine', '40'), pick('plagioclase-type', 1))], ['a lava', all(view('volcanic'), fill('volcanic-plagioclase', '80'))], ['a sandstone', all(view('sandstone'), fill('sandstone-quartz', '60'), fill('sandstone-chert', '40'))], ['by Dott', pick('convention-sandstone', 1)], ['a limestone', all(view('limestone'), fill('limestone-small', '60'), fill('limestone-mud', '40'), pick('texture', 1))], ['a schist', all(view('metamorphic'), pick('foliation', 2), fill('metamorphic-quartz', '60'), fill('metamorphic-biotite', '30'))], ['by the BGS', all(pick('convention-metamorphic', 1), pick('protolith', 0))], ['an analysis', all(view('chemistry'), fill('chemistry-paste', 'SiO2,TiO2,Al2O3,Fe2O3,MgO,CaO,Na2O,K2O,Zr,Y\n49.9,2.73,13.5,12.3,7.23,11.4,2.22,0.52,172,26'))], ['a granite analysis', pick('convention-chemistry', 1)], ['rocks', click('#open-rocks')], ['rocks closed', close]],
	'guides/biology': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['cross', 'dna', 'pool', 'growth', 'variety', 'scale'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/chemistry': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['mass', 'balance', 'ph', 'solution', 'gas', 'elements'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/math': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['percents', 'equation', 'triangle', 'growth', 'numbers', 'graph', 'derivative', 'matrix'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/physics': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['motion', 'throw', 'slope', 'fluid', 'waves', 'circuit', 'decay'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/canada': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['places', 'rank', 'far', 'leaders', 'house', 'amend'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/computer-science': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['number', 'bits', 'text', 'size', 'sort', 'growth', 'guess'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/history': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['between', 'around', 'day', 'carbon', 'crowds'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/logic': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['table', 'argument', 'same', 'groups', 'evidence'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/philosophy': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['look', 'alive', 'dilemma', 'argue'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/political-science': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['seats', 'ranked', 'coalition', 'poll', 'game'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/commodity': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['find', 'compare', 'convert', 'oxide', 'concentrate', 'paid', 'equal', 'later'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/geologic-units': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ['the name reader', all(view('tools'), maybeClick('#tool-fields .example'))]],
	'guides/geology': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['time', 'date', 'rate', 'layers', 'canada', 'events', 'rock', 'grain', 'plates', 'latitude', 'heat', 'float', 'quake', 'moment', 'chance', 'waves', 'eruption', 'slope', 'impact', 'thickness', 'flow', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/geologic-time': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['name', 'compare', 'chart', 'shrink', 'spikes', 'clocks', 'here'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/fossils': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['clues', 'look', 'date', 'deaths', 'heat', 'found'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/dinosaurs': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['look', 'beside', 'met', 'speed', 'weight', 'here'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/statistics': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['list', 'groups', 'counts', 'line', 'many', 'curves', 'after', 'pairs'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/literature': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['poem', 'level', 'device', 'form', 'when', 'next'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/igneous': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['rocks', 'melting', 'cooling', 'fraction', 'mixing', 'zircon', 'mantle', 'melts', 'norm', 'granites', 'gas', 'settling', 'source', 'taking', 'isotopes', 'warmth', 'environments', 'setting', 'thickness', 'textures', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/sedimentary': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['where', 'signs', 'burrows', 'sieve', 'flow', 'burial', 'drying', 'settling', 'moving', 'dunes', 'currents', 'weathering', 'sandcount', 'ages', 'perm', 'maturity', 'backstrip', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/metamorphic': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['facies', 'become', 'minerals', 'bake', 'garnet', 'assemblage', 'reactions', 'protolith', 'trace', 'pressure', 'route', 'closure', 'water', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/sequence-stratigraphy': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['build', 'room', 'surfaces', 'fischer', 'beats', 'big'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/geomorphology': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['find', 'slope', 'stable', 'river', 'grains', 'floods', 'waves'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/deposit': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['deposits', 'commodities', 'which', 'compare', 'metal', 'kinds', 'near', 'alteration', 'textures', 'next', 'size', 'rank', 'written', 'blanket', 'brine', 'helium', 'diamonds', 'when', 'home', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i))])],
	'guides/geochemistry': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['intercepts', 'convert', 'rock', 'pattern', 'enrich', 'alteration', 'molar', 'gains', 'clays', 'sulphur', 'salt', 'checks', 'background', 'level', 'together', 'catchment', 'grains', 'equivalent', 'tenor', 'brine', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i))])],
	'guides/geophysics': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['choose', 'body', 'rocks', 'seismic', 'logs', 'lag', 'gravity', 'profile', 'lines', 'array', 'emdepth', 'conductor', 'radar', 'ratios', 'probe', 'refraction', 'stiffness', 'avo', 'water', 'imagedip', 'tools', 'province', 'checklist', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/mineralogy': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['slide', 'colours', 'stripes', 'analysis', 'xray', 'cell', 'classes', 'axes', 'contents', 'density', 'together', 'coordination', 'clay', 'zone', 'mode', 'assay', 'count', 'quantify', 'swir', 'thermometer', 'dose', 'indicator', 'methods', 'hazards', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/western-basin': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['town', 'when', 'layers', 'names', 'products', 'gap', 'predict', 'eroded', 'head', 'brine', 'lithium', 'storage', 'uses', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/mining-development': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['stage', 'approvals', 'timeline', 'odds', 'estimate', 'value', 'access', 'rampup', 'tailings', 'cover', 'pitlake', 'care', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/mining-finance': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['terms', 'ways', 'raise', 'rounds', 'unit', 'flow', 'runway', 'value', 'joint'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/petroleum-geology': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['volume', 'source', 'heat', 'column', 'faults', 'tilted', 'layers', 'height', 'api', 'fluid', 'prospect', 'contact', 'pressure', 'pay', 'steer', 'inflow', 'balance', 'decline', 'money', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/economics': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['market', 'elastic', 'prices', 'trade', 'loan', 'share'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/engineering': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['beam', 'stress', 'column', 'gears', 'pipe', 'wire', 'heat'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/chess': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['play', 'read', 'look', 'elo'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/indigenous-history': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['land', 'nations', 'years', 'courts', 'words'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/structure': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['stereonet', 'convert', 'core', 'rings', 'plan', 'planes', 'limbs', 'apparent', 'rake', 'points', 'ground', 'untilt', 'slip', 'riedel', 'stress', 'mohr', 'shear', 'slope', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/tectonics': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['speed', 'stages', 'belt', 'ocean', 'stretch', 'height', 'shortening', 'wedge', 'basin', 'exhumation', 'magnetism', 'orogenies', 'oceans', 'when', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/trans-hudson': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['domains', 'when', 'date', 'sand', 'depth', 'ores', 'steps', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/weather': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['feels', 'damp', 'clouds', 'which', 'house', 'pressure', 'wind', 'isobars', 'chinook', 'storms', 'thunder', 'hail', 'tornado', 'snow', 'rain', 'frost', 'degrees', 'normals', 'chance', 'decide', 'score', 'metar', 'safe', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/web-development': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['play', 'translate', 'errors', 'regex', 'html', 'head', 'tags', 'winner', 'box', 'layout', 'contrast', 'colours', 'fluid', 'json', 'url', 'load', 'csp', 'cron', 'git', 'codes', 'ready', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))]).filter(([name]) => name !== 'cron')],  // cron shows the next few dates, so it's different every day
	'guides/well-site': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['write', 'read', 'lag', 'when', 'tops', 'survey', 'land', 'steer', 'gas', 'pressure', 'tally', 'carbide', 'exponent', 'normal', 'dips', 'horner', 'waiting', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/personal-finance': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['pay', 'offer', 'budget', 'worth', 'grow', 'debt', 'debts', 'lease', 'mortgage', 'home', 'penalty', 'rental', 'shelter', 'room', 'fees', 'options', 'life', 'ei', 'severance', 'early', 'cpp', 'last', 'rrif', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/machine-learning': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['compare', 'train', 'lookup', 'choose', 'split', 'weights', 'groups', 'components', 'report', 'errors', 'critic', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/prospectivity': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['choose', 'train', 'scores', 'matrix', 'cutoff', 'tied', 'fuzzy', 'chance', 'pairs', 'belief', 'rating', 'critic', 'sources', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/qaqc': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['plan', 'standard', 'blank', 'pairs', 'labs', 'batch', 'fail', 'protocol', 'stages', 'screen', 'table', 'write', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/reporting': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['check', 'interval', 'when', 'clock', 'year', 'qp', 'certificate', 'old', 'items', 'work', 'split', 'contents', 'papers', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/databases': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['sql', 'recipes', 'check', 'drill', 'match', 'compare', 'shape', 'create', 'dates', 'backup', 'pick', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/ancient-civilizations': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['places', 'around', 'compare', 'numbers', 'latin', 'maya', 'journey', 'pyramid', 'earth', 'fields', 'measures', 'name', 'cipher', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/astronomy': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...[['eclipses', 4], ['weight', 7], ['orbits', 8], ['light', 9], ['star', 11], ['transit', 13], ['hole', 14], ['redshift', 15], ['impact', 16], ['scope', 18], ['rocket', 20], ['terms', 21]].map(([name, i]) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],  // the ones that don't change with the date
	'guides/environmental-science': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['air', 'radon', 'footprint', 'lake', 'oxygen', 'erosion', 'soil', 'risk', 'fade', 'acid', 'variety', 'bottles', 'convert', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/markets': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['order', 'trade', 'returns', 'base', 'ratios', 'worth', 'bond', 'margin', 'short', 'option', 'size', 'edge', 'prices', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/small-business': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['runway', 'compare', 'real', 'rate', 'even', 'discount', 'invoice', 'cash', 'quick', 'aside', 'late', 'share', 'cca', 'mix', 'payroll', 'loan', 'worth', 'dates', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/resource-estimation': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['size', 'compare', 'sections', 'mesh', 'surface', 'fault', 'width', 'contact', 'composite', 'probability', 'cap', 'cluster', 'variogram', 'krige', 'cross', 'swath', 'cutoff', 'curve', 'spacing', 'match', 'change', 'review', 'uranium', 'potash', 'brine', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/drill-planning': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['aim', 'landing', 'dipfrom', 'plane', 'project', 'fan', 'fence', 'lines', 'grid', 'chain', 'worth', 'weigh', 'survey', 'stages', 'portfolio', 'rank', 'miss', 'calib', 'budget', 'bids', 'schedule', 'assays', 'land', 'track', 'claim', 'ready', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/mineral-systems': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['system', 'compare', 'setting', 'table', 'chain', 'play', 'metal', 'source', 'water', 'fertile', 'worn', 'when', 'weights', 'update', 'test', 'belts', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/core-logging': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['rqd', 'blocks', 'spacing', 'mass', 'point', 'describe', 'metal', 'veins', 'samples', 'weight', 'rcweight', 'density', 'path', 'shift', 'dose', 'agree', 'speed', 'done', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/hydrogeology': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['darcy', 'three', 'drawdown', 'test', 'slug', 'yield', 'capture', 'water', 'pit', 'convert', 'own', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/land-survey': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['location', 'between', 'roads', 'jog', 'owners', 'units', 'ways', 'systems', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/utm': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['read', 'zone', 'neighbour', 'distance', 'project', 'area', 'factor', 'norths', 'mismatch', 'grids', 'systems', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/geodesy': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['datum', 'mismatch', 'height', 'degree', 'xyz', 'path', 'horizon', 'gravity', 'plate', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/geostatistics': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['variogram', 'estimate', 'map', 'crosscheck', 'simulate', 'decluster', 'describe', 'scores', 'model', 'spacing', 'block', 'odds', 'logs', 'moran', 'method', 'cases', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'guides/maps': [['the first lesson', click('.lesson-row')], ['a problem', view('practice')], ...['scale', 'utm', 'distance', 'compass', 'township', 'area', 'fit', 'picture', 'classes', 'exact', 'guess', 'check', 'terms'].map((name, i) => [name, all(view('tools'), pick('tool', i), maybeClick('#tool-fields .example'))])],
	'geology/domains': [['the whole province', pick('extent', 1)], ['compared', view('compare')], ['the timeline', view('timeline')], ['look up', view('look')]],
	'geology/provinces': [['the West', pick('extent', 1)], ['the North', pick('extent', 3)], ['compared', view('compare')], ['the timeline', view('timeline')], ['look up', view('look')]],
	'geology/timescale': [['one period', click('#chart [data-unit=devonian]')], ['an age', all(close, view('look'), fill('find', '66 ± 0.5'))], ['timelines', view('timelines')], ['the golden spikes', all(view('learn'), pick('learn', 2))]],
	'geology/stratigraphy/alberta': [['members', pick('detail', 1)], ['Northeast', pick('area', 6)], ['Central mountains', pick('area', 8)], ['the Shield', pick('area', 10)], ['compared', view('compare')], ['mountains compared', all(view('compare'), pick('side', 4))], ['look up', view('look')], ['a well', all(view('well'), click('#well-example'))]],
	'geology/stratigraphy/british-columbia': [['members', pick('detail', 1)], ['Horn River', pick('area', 2)], ['Northern Rockies', pick('area', 6)], ['the Elk Valley', pick('area', 7)], ['the Georgia Basin', pick('area', 8)], ['the Bowser Basin', pick('area', 9)], ['the terranes', pick('area', 11)], ['compared', view('compare')], ['north compared', all(view('compare'), pick('side', 2))], ['look up', view('look')], ['a well', all(view('well'), click('#well-example'))]],
	'geology/stratigraphy/manitoba': [['members', pick('detail', 1)], ['Hudson Bay', pick('area', 2)], ['the Shield', pick('area', 3)], ['compared', view('compare')], ['look up', view('look')], ['a well', all(view('well'), click('#well-example'))]],
	'geology/stratigraphy/new-brunswick': [['members', pick('detail', 1)], ['Restigouche', pick('area', 3)], ['Bathurst', pick('area', 4)], ['Saint John', pick('area', 5)], ['the old belts', pick('area', 7)], ['compared', view('compare')], ['north to south', all(view('compare'), pick('side', 3))], ['look up', view('look')], ['a well', all(view('well'), click('#well-example'))]],
	'geology/stratigraphy/newfoundland-and-labrador': [['Gros Morne', pick('area', 1)], ['the middle', pick('area', 4)], ['St. John’s', pick('area', 6)], ['the Grand Banks', pick('area', 7)], ['Labrador West', pick('area', 9)], ['the Shield', pick('area', 11)], ['compared', view('compare')], ['offshore compared', all(view('compare'), pick('side', 3))], ['look up', view('look')], ['a well', all(view('well'), click('#well-example'))]],
	'geology/stratigraphy/northwest-territories': [['Norman Wells', pick('area', 2)], ['the Nahanni', pick('area', 3)], ['Pine Point', pick('area', 5)], ['Banks Island', pick('area', 6)], ['the East Arm', pick('area', 9)], ['Yellowknife', pick('area', 10)], ['the Shield', pick('area', 11)], ['compared', view('compare')], ['the south compared', all(view('compare'), pick('side', 1))], ['look up', view('look')], ['a well', all(view('well'), click('#well-example'))]],
	'geology/stratigraphy/nova-scotia': [['Pictou, with members', all(pick('area', 1), pick('detail', 1))], ['Windsor', pick('area', 5)], ['South Shore', pick('area', 7)], ['Sable Island', pick('area', 8)], ['the old belts', pick('area', 9)], ['compared', view('compare')], ['salt compared', all(view('compare'), pick('side', 1))], ['look up', view('look')], ['a well', all(view('well'), click('#well-example'))]],
	'geology/stratigraphy/nunavut': [['Cornwallis', pick('area', 2)], ['Hudson Bay', pick('area', 6)], ['the Borden Basin', pick('area', 7)], ['Baker Lake', pick('area', 8)], ['Bathurst Inlet', pick('area', 11)], ['the Shield', pick('area', 12)], ['compared', view('compare')], ['the old shelf compared', all(view('compare'), pick('side', 1))], ['look up', view('look')], ['a well', all(view('well'), click('#well-example'))]],
	'geology/stratigraphy/ontario': [['members', pick('detail', 1)], ['Niagara', pick('area', 3)], ['Toronto', pick('area', 4)], ['the Moose River Basin', pick('area', 7)], ['the Huronian', pick('area', 9)], ['the Shield', pick('area', 11)], ['compared', view('compare')], ['escarpment compared', all(view('compare'), pick('side', 1))], ['look up', view('look')], ['a well', all(view('well'), click('#well-example'))]],
	'geology/stratigraphy/prince-edward-island': [['members', pick('detail', 1)], ['the east', pick('area', 2)], ['compared', view('compare')], ['look up', view('look')], ['a well', all(view('well'), click('#well-example'))]],
	'geology/stratigraphy/quebec': [['Anticosti', pick('area', 2)], ['northeast Gaspé', pick('area', 3)], ['Sherbrooke', pick('area', 7)], ['the Abitibi', pick('area', 9)], ['the Labrador Trough', pick('area', 11)], ['the Shield', pick('area', 12)], ['compared', view('compare')], ['right across', all(view('compare'), pick('side', 3))], ['look up', view('look')], ['a well', all(view('well'), click('#well-example'))]],
	'geology/stratigraphy/canada': [['Precambrian', pick('side', 4)], ['through time', view('time')], ['look up', view('look')]],
	'geology/stratigraphy/saskatchewan': [['members', pick('detail', 1)], ['the Athabasca', pick('area', 4)], ['the Shield', pick('area', 5)], ['compared', view('compare')], ['look up', view('look')], ['a well', all(view('well'), click('#well-example'))]],
	'geology/stratigraphy/yukon': [['the North Slope', pick('area', 2)], ['the Selwyn Basin', pick('area', 3)], ['Whitehorse', pick('area', 5)], ['the Wernecke Mountains', pick('area', 6)], ['the terranes', pick('area', 7)], ['compared', view('compare')], ['shelf and deep sea compared', all(view('compare'), pick('side', 1))], ['look up', view('look')], ['a well', all(view('well'), click('#well-example'))]],
	'mineral-identifier': [['a brassy metal', all(pick('test-lustre', 0), pick('test-colour', 4))], ['its matches', view('matches')], ['one of them', click('#fits-list button')], ['every mineral', all(close, view('all'))]],
	'guides/glacial': [...[...Array(14).keys()].map(i => [`mix ${i + 1}`, all(inPage(i => { const e = document.getElementById('feature-jump'); e.value = String(i); e.dispatchEvent(new Event('change', { bubbles: true })); }, i), click(i ? '.look input' : '.look input[value="mix"]'))]), ['mix, weighed', view('weigh')], ['mix, described', view('describe')], ['back to look mix', view('look')], ...[...Array(10).keys()].map(i => [`sorted ${i + 1}`, all(inPage(i => { const e = document.getElementById('feature-jump'); e.value = String(i); e.dispatchEvent(new Event('change', { bubbles: true })); }, i), click(i ? '.look input' : '.look input[value="sorted"]'))]), ['sorted, weighed', view('weigh')], ['sorted, described', view('describe')], ['back to look sorted', view('look')], ['a practice case', view('practice')]],
	'pdf-toolkit': [['a PDF', all(addPdf('files', 'one.pdf', 3), wait(1500))], ['picked and turned', all(clickAt('.page button', 1), click('#turn-right'))], ['split', pick('save', 2)], ['every few', pick('save', 3)], ['another', all(addPdf('files', 'two.pdf', 2), wait(1200))], ['one removed', click('#remove')]],
	'photo-cleaner': [['a photo', all(addPicture('files', 'one.png'), wait(500))], ['own size', pick('size', 4)], ['cleaned', all(fill('own-size', '100'), click('#clean'), wait(500))], ['another', all(addPicture('files', 'two.png'), wait(500))]],
	'library': [['contents', all(click('.work a[href*=meditations]'), wait(500))], ['reading', all(click('.start'), wait(300))], ['a note', click('.note-number')]],
	'link-cleaner': [['cleaned', all(fill('original', 'https://example.com/page?utm_source=a&id=2'), wait(200))]],
};

// Every tool ends with these: its pop-ups, then everything that's usually hidden, all at once
export const closing = [
	['the calendar for a date', maybeClick('.iso-date.has-cal .iso-cal-btn')],
	['settings', all(close, print(false), maybeClick('#open-settings'), wait(100))],
	['connected look', all(close, inPage(() => document.querySelectorAll('.sheet-state').forEach(e => e.classList.add('on'))))],
	['things to fix', inPage(() => {
		document.querySelectorAll('form :is(input:not([type=radio], [type=checkbox]), select, textarea)').forEach(e => e.classList.add('bad'));
		document.querySelectorAll('form .status').forEach(e => { e.classList.add('error'); e.textContent = 'Something to fix'; });
	})],
	['every pop-up', inPage(() => document.querySelectorAll('dialog').forEach(d => d.show()))],
	['everything hidden', inPage(() => { document.querySelectorAll('main [hidden]').forEach(e => { e.hidden = false; }); document.getElementById('toast')?.classList.add('show'); })],
	['after a refresh', all(page => page.reload(), wait(900))],
	['guide', all(close, click('#open-guide'), wait(1200))],
	['guide on its own topic', all(maybeClick('.guide-menu'), wait(400))],
];
