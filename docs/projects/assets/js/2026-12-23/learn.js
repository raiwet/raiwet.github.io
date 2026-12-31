// A guide that teaches something, with three tabs: Learn, Practice and Tools (raiwet.ca/guides/structure,
// raiwet.ca/guides/geochemistry). The guide brings what it teaches, and this does the rest.
//
// The page has the tabs (#tabs, radios named view: learn, practice, tools) and these empty places:
//   #view-learn with #lesson-list and #lesson; #view-practice with #practice-kind and #problem;
//   #view-tools with #tool-names (a select), #tool-about, #tool-fields and #tool-answer. Styles are in learn.css.
//
// The guide loads these before it (none of them touch the page):
//   Lessons     PARTS: [{ title, lessons }], LIST and find(id). A lesson: { id, title, about, parts, check, practice, tool }.
//               A part is { text }, { heading }, { list } or { explore, start }. check is { ask, choices: [[text, isRight, why]] },
//               with the right one first: the page moves it
//   Practice    KINDS: [{ id, name, lesson, make(random) }]. make gives { ask, figure, choices: [{ text, right, why }], worked, after }
//   Explorers   by name: { controls, show(values) }. A control is a slider { id, name, from, to, step, show } or a choice
//               { id, name, options: [[value, label]] }. show is how a value is written: degrees, if not given. show gives { figures, words }
//   Figures     by name: a function that takes what's drawn and gives back SVG. A figure is written { name: what's drawn }
//
// Learn({ key, more, drawings }) gives back what the guide's tools need, and start(TOOLS) opens the page.
//   key         where it's kept on this device (localStorage)
//   more        anything else to keep, with its starting value
//   drawings    optional: (figures, memory) => elements, if a drawing is more than a picture. memory is an
//               object that lasts as long as the thing being played with, like which way a block is turned
//   If the guides' progress.js is loaded, lessons done and scores are kept the same on every device (GuideProgress)
// Before any lesson's done, the list starts with the page's own description (its meta tag), the same words as in the list of guides
//   TOOLS       by id: { name, about, fields(), answer(), after() }. fields and answer give back elements
function Learn({ key, more = {}, drawings }) {
	const $ = id => document.getElementById(id);
	const el = (tag, set, ...inside) => { const made = Object.assign(document.createElement(tag), set); made.append(...inside); return made; };
	const html = (tag, className, words) => el(tag, { className, innerHTML: words });  // only ever the guide's own words

	// ── What's kept on this device: lessons done, problems tried, and what's typed into the tools ──
	const START = { v: 1, lesson: '', done: {}, tried: {}, kind: '', typed: {}, ...more };
	let data = { ...START }, TOOLS = {}, names = $('tool-names');
	if (names.tagName !== 'SELECT') { const made = el('select', { id: 'tool-names' }); names.replaceWith(el('label', { htmlFor: 'tool-names', textContent: 'Tool' }), made); names = made; }  // a page saved on a phone from before 2026-12-25 has a row of buttons here
	try { data = { ...START, ...JSON.parse(localStorage.getItem(key)) }; } catch (e) {}
	const keep = () => { try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) {} };

	drawings ??= figures => figures.map(figure => { const [name] = Object.keys(figure); return el('figure', { className: 'figure', innerHTML: Figures[name](figure[name]) }); });

	// ── Something to play with, in a lesson ──────
	let explorers = 0;
	function explorer({ explore, start }) {
		const { controls, show } = Explorers[explore], values = Object.fromEntries(controls.map(({ id, options, from }) => [id, start[id] ?? (options ? options[0][0] : from)])), number = ++explorers;
		const pictures = el('div', { className: 'explorer-figures' }), words = el('p', { className: 'explorer-words' }), memory = {};
		words.setAttribute('role', 'status');
		const draw = () => { const made = show(values); pictures.replaceChildren(...drawings(made.figures, memory)); words.innerHTML = made.words; };
		const boxes = controls.map(({ id, name, from, to, step, options, show = value => `${value}\u00b0` }) => {
			if (options) return el('div', { className: 'explorer-pick' }, el('b', { textContent: name }), el('div', { className: 'choices' }, ...options.map(([value, label]) => el('label', {}, el('input', { type: 'radio', name: `explorer-${number}-${id}`, value, checked: values[id] === value, onchange: () => { values[id] = value; draw(); } }), el('span', { textContent: label })))));
			const said = el('output', { textContent: show(values[id]) }), slider = el('input', { type: 'range', min: from, max: to, step, value: values[id] });
			slider.addEventListener('input', () => { values[id] = Number(slider.value); said.textContent = show(values[id]); draw(); });
			return el('label', { className: 'slider' }, el('span', {}, name, said), slider);
		});
		draw();
		return el('div', { className: 'explorer' }, pictures, words, el('div', { className: 'sliders' }, ...boxes));
	}

	// A lesson's right answer is written first. This moves it, so it isn't always first on the page. It goes by the lesson's id,
	// so it's in the same place every time
	function placed(choices, id) {
		const [first, ...others] = choices;
		if (!first[1]) return choices;
		others.splice([...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7) % choices.length, 0, first);
		return others;
	}

	// ── A question with answers to pick from. done(right) is called once, for the first pick ──
	function question(choices, done, after = () => []) {
		const answer = el('div', { className: 'answer' });
		answer.setAttribute('aria-live', 'polite');
		const buttons = choices.map(({ text, right, why }) => el('button', { type: 'button', className: 'answer-choice', textContent: text, onclick() {
			buttons.forEach((button, i) => { button.disabled = true; if (choices[i].right) button.classList.add('answer-right'); });
			if (!right) this.classList.add('answer-wrong');
			answer.replaceChildren(el('p', {}, el('b', { textContent: right ? 'Yes. ' : 'Not quite. ' }), why), ...after(right));
			done(right);
		} }));
		return [el('div', { className: 'answer-choices' }, ...buttons), answer];
	}

	// ── Where you were: how far down each tab, and the list of lessons, for as long as this browser tab's open ──
	// Leaving a place notes it. Tapping a tab, or All lessons, goes back to it. A new lesson or problem starts at the top.
	// remember.js does the same for a refresh
	const PLACES = `places:${key}`;
	let places = {};
	try { places = JSON.parse(sessionStorage.getItem(PLACES)) || {}; } catch (e) {}
	const placeOf = view => view === 'learn' && !data.lesson ? 'list' : view;
	let view = 'learn';
	const leave = () => { places[placeOf(view)] = Math.round(scrollY); try { sessionStorage.setItem(PLACES, JSON.stringify(places)); } catch (e) {} };
	const goBack = () => scrollTo(0, places[placeOf(view)] ?? 0);

	// ── Learn ────────────────────────────────────
	function showLessons() {
		const lesson = Lessons.find(data.lesson);
		$('lesson-list').hidden = Boolean(lesson);
		$('lesson').hidden = !lesson;
		if (lesson) return showLesson(lesson);
		const count = Lessons.LIST.filter(({ id }) => data.done[id]).length, next = Lessons.LIST.find(({ id }) => !data.done[id]);
		$('lesson-list').replaceChildren(el('p', { textContent: count === 0 ? document.querySelector('meta[name="description"]').content : count === Lessons.LIST.length ? 'That\u2019s all of them. Keep them fresh with Practice.' : `${count} of ${Lessons.LIST.length} done.` }),
			...(next && count ? [el('button', { type: 'button', className: 'main', textContent: `Next: ${next.title}`, onclick: () => openLesson(next.id) })] : []),
			...Lessons.PARTS.map(({ title, lessons }) => el('section', {}, el('h2', { textContent: title }), el('ol', { className: 'lessons' }, ...lessons.map(({ id, title, about }) => el('li', {}, el('button', { type: 'button', id: `lesson-row-${id}`, className: `lesson-row${data.done[id] ? ' lesson-done' : ''}`, onclick: () => openLesson(id) }, el('b', { textContent: title }), el('span', { className: 'muted', textContent: about })), ...(data.done[id] ? [tick(id, title)] : [])))))));
	}
	// The tick beside a lesson that's done. Tapping it marks the lesson not done, and it can be undone for a few seconds
	function tick(id, title) {
		const made = el('button', { type: 'button', className: 'lesson-tick', title: 'Mark as not done', onclick: () => {
			setDone(id, false);
			window.Tracker?.say(`\u201c${title}\u201d is marked not done.`, () => setDone(id, true));
			$(`lesson-row-${id}`)?.focus({ preventScroll: true });
		} }, el('span', { textContent: '\u2713' }));
		made.setAttribute('aria-label', `${title}: done. Mark as not done`);
		return made;
	}
	function setDone(id, done) { const top = scrollY; data.done[id] = done; keep(); progress?.noticed(id); showLessons(); if (view === 'learn' && !data.lesson) scrollTo(0, top); }
	function openLesson(id) { leave(); data.lesson = id; keep(); showView('learn'); showLessons(); scrollTo(0, 0); }
	// Back to the list where you left it. If you've gone on to a lesson that's out of sight from there, to that one
	function allLessons(from) {
		data.lesson = ''; keep(); showLessons(); goBack();
		const row = $(`lesson-row-${from}`), { top, bottom } = row.getBoundingClientRect(), bar = document.querySelector('.pin')?.offsetHeight ?? 0;
		if (top < bar || bottom > innerHeight) row.scrollIntoView({ block: 'center' });
	}
	function showLesson(lesson) {
		const { title, parts, check, practice = [], tool } = lesson, at = Lessons.LIST.indexOf(lesson), last = Lessons.LIST[at - 1], next = Lessons.LIST[at + 1];
		const piece = part => part.explore ? explorer(part) : part.heading ? el('h3', { textContent: part.heading }) : part.list ? el('ul', {}, ...part.list.map(words => html('li', '', words))) : html('p', '', part.text);
		const more = [...practice.map(id => el('button', { type: 'button', textContent: `Practise: ${Practice.KINDS.find(kind => kind.id === id).name}`, onclick: () => { data.kind = id; keep(); newProblem(); showView('practice'); scrollTo(0, 0); } })), ...(tool ? [el('button', { type: 'button', textContent: 'Open the tool', onclick: () => { showTool(tool); showView('tools'); scrollTo(0, 0); } })] : [])];
		$('lesson').replaceChildren(el('button', { type: 'button', className: 'link', textContent: '\u2190 All lessons', onclick: () => allLessons(lesson.id) }), el('h2', { className: 'lesson-title', textContent: title }), ...parts.map(piece),
			el('section', { className: 'panel' }, el('h3', { textContent: 'Check yourself' }), el('p', { textContent: check.ask }), ...question(placed(check.choices, lesson.id).map(([text, right, why]) => ({ text, right, why })), right => { if (right) { data.done[lesson.id] = true; keep(); progress?.noticed(lesson.id); } }, right => right ? [] : [el('button', { type: 'button', textContent: 'Try again', onclick: () => { const top = scrollY; showLesson(lesson); scrollTo(0, top); } })])),
			el('div', { className: 'row lesson-more' }, ...more), el('div', { className: 'row lesson-turn' }, ...(last ? [el('button', { type: 'button', id: 'lesson-previous', textContent: `Previous: ${last.title}`, onclick: () => openLesson(last.id) })] : []), ...(next ? [el('button', { type: 'button', className: 'main', id: 'lesson-next', textContent: `Next: ${next.title}`, onclick: () => openLesson(next.id) })] : [])));
	}

	// ── Practice ─────────────────────────────────
	const { KINDS } = Practice, triedOf = id => data.tried[id] || (data.tried[id] = { right: 0, tried: 0 });
	// With what's been tried on other devices, if they're synced
	const totalOf = id => { const here = triedOf(id), there = progress?.elsewhere(id) ?? { right: 0, tried: 0 }; return { right: here.right + there.right, tried: here.tried + there.tried }; };
	function showKinds() {
		$('practice-kind').replaceChildren(el('option', { value: '', textContent: 'A mix of everything' }), ...KINDS.map(({ id, name }) => { const { right, tried } = totalOf(id); return el('option', { value: id, textContent: tried ? `${name} (${right} of ${tried})` : name }); }));
		$('practice-kind').value = data.kind;
	}
	function newProblem() {
		// In a mix, what you've tried least or got wrong most comes up more often
		const weight = ({ id }) => { const { right, tried } = totalOf(id); return 1 + 3 * (tried ? (tried - right) / tried : 0.6); };
		let at = Math.random() * KINDS.reduce((sum, kind) => sum + weight(kind), 0);
		const kind = KINDS.find(({ id }) => id === data.kind) || KINDS.find(kind => (at -= weight(kind)) <= 0) || KINDS[0];
		const made = kind.make(Math.random), again = () => el('button', { type: 'button', className: 'main', id: 'practice-next', textContent: 'Next problem', onclick: () => { newProblem(); scrollTo(0, 0); } });
		$('problem').replaceChildren(el('p', { className: 'problem-ask', textContent: made.ask }), ...(made.figure ? drawings([made.figure]) : []),
			...question(made.choices, right => { const count = triedOf(kind.id); count.tried++; if (right) count.right++; keep(); progress?.noticed(); showKinds(); }, () => [el('p', { textContent: made.worked }), ...(made.after ? drawings([made.after]) : []), el('div', { className: 'row' }, again(), el('button', { type: 'button', textContent: 'Read the lesson', onclick: () => openLesson(kind.lesson) }))]));
		showKinds();
	}
	$('practice-kind').addEventListener('change', () => { data.kind = $('practice-kind').value; keep(); newProblem(); });

	// ── Tools: what's typed, and what comes of it ──
	// A number that's been typed. A comma works as a decimal point, and a long minus as a minus
	const number = id => { const text = String(data.typed[id] ?? '').trim().replace(',', '.').replace('\u2212', '-'); return text === '' ? null : Number(text); };
	const isIn = (value, from, to) => value !== null && value >= from && value <= to;
	const box = (id, name, place = '', inputMode = 'decimal') => el('div', {}, el('label', { htmlFor: `box-${id}`, textContent: name }), Object.assign(el('input', { type: 'text', id: `box-${id}`, inputMode, autocomplete: 'off', placeholder: place, value: data.typed[id] ?? '' }), { oninput() { data.typed[id] = this.value; keep(); showAnswer(); } }));
	// A bigger box, to paste into
	const pasteBox = (id, name, place = '', rows = 6) => el('div', {}, el('label', { htmlFor: `box-${id}`, textContent: name }), Object.assign(el('textarea', { id: `box-${id}`, rows, spellcheck: false, autocomplete: 'off', placeholder: place, value: data.typed[id] ?? '' }), { oninput() { data.typed[id] = this.value; keep(); showAnswer(); } }));
	const pills = (id, name, options, changed = showAnswer) => el('div', { className: 'pill-row' }, el('b', { textContent: name }), el('div', { className: 'choices' }, ...options.map(([value, label], i) => el('label', {}, el('input', { type: 'radio', name: `pick-${id}`, value, checked: (data.typed[id] ?? options[0][0]) === value, onchange() { data.typed[id] = value; keep(); changed(); } }), el('span', { textContent: label })))));
	const result = (big, ...small) => el('div', { className: 'panel' }, ...(big ? [el('p', { className: 'result', textContent: big })] : []), ...small.filter(Boolean).map(textContent => el('p', { textContent })));
	const problem = text => [result('', text)];
	function showTool(id) {
		data.typed.tool = TOOLS[id] ? id : Object.keys(TOOLS)[0];
		keep();
		names.value = data.typed.tool;
		const { about, fields } = TOOLS[data.typed.tool];
		$('tool-about').textContent = about;
		$('tool-fields').replaceChildren(...fields());
		showAnswer();
	}
	function showAnswer() {
		const { answer, after } = TOOLS[data.typed.tool];
		$('tool-answer').replaceChildren(...answer());
		if (after) after();
	}

	// ── Tabs ─────────────────────────────────────
	function showView(name) { if (name !== view) leave(); const tab = document.querySelector(`[name="view"][value="${name}"]`); if (!tab.checked) { tab.checked = true; showTab(); tab.dispatchEvent(new Event('change', { bubbles: true })); } }
	function showTab() { const picked = document.querySelector('[name="view"]:checked').value; for (const name of ['learn', 'practice', 'tools']) $(`view-${name}`).hidden = name !== picked; view = picked; }
	$('tabs').addEventListener('change', event => { if (!event.isTrusted) return showTab(); leave(); showTab(); goBack(); });  // not trusted: showView or remember.js switched it, not a tap

	// Progress from other devices, if this guide has the guides' progress.js. What comes in later shows without moving the page
	let progress = null;
	function follow() {
		if (typeof GuideProgress === 'undefined') return;
		const titles = (list, name) => Object.fromEntries(list.map(one => [one.id, one[name]]));
		progress = GuideProgress.follow({ key, data, keep, guide: document.title.replace(/ Guide$/, ''), lessons: titles(Lessons.LIST, 'title'), problems: titles(KINDS, 'name'),
			changed() { if (!Lessons.find(data.lesson)) { const top = scrollY; showLessons(); if (view === 'learn') scrollTo(0, top); } showKinds(); } });
	}

	function start(tools) {
		TOOLS = tools;
		follow();
		names.replaceChildren(...Object.entries(TOOLS).map(([value, { name }]) => el('option', { value, textContent: name })));
		names.addEventListener('change', () => showTool(names.value));
		showLessons();
		newProblem();
		showTool(data.typed.tool);
		showTab();
	}
	return { $, el, data, keep, start, number, isIn, box, pasteBox, pills, result, problem, showTool, showAnswer, showView };
}
