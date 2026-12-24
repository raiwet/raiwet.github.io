// What a guide's drawings, problems and tools have in common (raiwet.ca/math-guide, /physics-guide,
// /chemistry-guide, /biology-guide, /logic-guide, /history-guide and others). Goes with learn.js and learn-parts.css. Load it before the guide's own
// scripts. Nothing here touches the page until a tool asks for it.
//
//   Draw        makes SVG: path, line, arrow, text, rect, dot, svg. Writes numbers: say, whole, power, scientific.
//               Draw.figures has drawings any guide can use. Spread them into Figures. For numbers: graph, bars and
//               ladder. For facts and ideas: timeline, flow, cells, crowd and chamber
//   Problems    helps make practice problems: anyOf, between, mixed, words, numbers. For facts: asked, which, earliest
//   ToolParts   the pieces tools are built from: figure, pair, trio, note, table, select, example, unread
//
// Colours are classes. Lines: look-main, look-second, look-third, look-faint. Shapes: fill-main, fill-second,
// fill-third, fill-soft, fill-faint
const Draw = (function () {
	const fixed = value => (Math.abs(value) < 0.05 ? 0 : value).toFixed(1);
	const safe = words => String(words).replace(/[&<>"]/g, sign => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[sign]);
	const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
	const path = (points, name, closed) => `<path d="M${points.map(([x, y]) => `${fixed(x)} ${fixed(y)}`).join('L')}${closed ? 'Z' : ''}" class="${name}"/>`;
	const line = (x1, y1, x2, y2, name) => path([[x1, y1], [x2, y2]], name);
	const text = (x, y, words, name = '') => `<text x="${fixed(x)}" y="${fixed(y)}" class="${name}">${safe(words)}</text>`;
	const rect = (x, y, wide, tall, name, round = 0) => `<rect x="${fixed(x)}" y="${fixed(y)}" width="${fixed(Math.max(0, wide))}" height="${fixed(Math.max(0, tall))}" rx="${round}" class="${name}"/>`;
	const dot = (x, y, name, size = 5) => `<circle cx="${fixed(x)}" cy="${fixed(y)}" r="${fixed(size)}" class="${name}"/>`;
	const svg = (wide, tall, label, inside) => `<svg viewBox="0 0 ${wide} ${tall}" role="img" aria-label="${safe(label)}">${inside}</svg>`;
	// Words broken into lines of about so many letters, and those lines drawn
	const wrap = (words, letters) => String(words).split(' ').reduce((all, word) => { if (all.length && `${all.at(-1)} ${word}`.length <= letters) all[all.length - 1] += ` ${word}`; else all.push(word); return all; }, []);
	const lines = (x, y, words, letters, name = '', high = 15) => wrap(words, letters).map((line, i) => text(x, y + i * high, line, name)).join('');
	function arrow(x1, y1, x2, y2, name) {
		const long = Math.hypot(x2 - x1, y2 - y1), size = Math.min(9, long * 0.6);
		if (long < 1) return '';
		const [across, down] = [(x2 - x1) / long, (y2 - y1) / long], head = side => [x2 - size * across + side * size * 0.55 * down, y2 - size * down - side * size * 0.55 * across];
		return line(x1, y1, x2, y2, `series ${name}`) + path([head(1), [x2, y2], head(-1)], `series ${name}`);
	}

	// ── Numbers, as people write them ──
	const raised = count => String(count).replace(/./g, sign => ({ '-': '\u207b', 0: '\u2070', 1: '\u00b9', 2: '\u00b2', 3: '\u00b3' })[sign] ?? String.fromCharCode(0x2070 + Number(sign)));
	const lowered = count => String(count).replace(/\d/g, sign => String.fromCharCode(0x2080 + Number(sign)));
	const commas = new Intl.NumberFormat('en-CA', { maximumFractionDigits: 10 }), round = new Intl.NumberFormat('en-CA', { maximumFractionDigits: 0 });  // made once: they're slow to make
	const power = count => `10${raised(count)}`;
	function scientific(value, digits = 3) {
		if (value === 0) return '0';
		const [front, back] = value.toExponential(digits - 1).split('e');
		return `${front.replace(/\.?0+$/, '').replace('-', '\u2212')} \u00d7 ${power(Number(back))}`;
	}
	// To so many digits that matter, with commas. Very big and very small ones are written with a power of ten
	function say(value, digits = 3) {
		if (value === 0) return '0';
		const rounded = Number(value.toPrecision(digits)), size = Math.floor(Math.log10(Math.abs(rounded)));
		if (size >= 7 || size < -4) return scientific(value, digits);
		return commas.format(rounded).replace('-', '\u2212');
	}
	const whole = value => round.format(value).replace('-', '\u2212').replace(/^\u22120$/, '0');

	// Even steps for an axis: 1, 2 or 5 times a power of ten
	function steps(from, to, count = 5) {
		const rough = (to - from) / count, size = 10 ** Math.floor(Math.log10(rough)), step = [1, 2, 5, 10].map(times => times * size).find(step => step >= rough * 0.999), all = [];
		for (let i = Math.ceil(from / step - 1e-9); i * step <= to + step * 1e-6; i++) all.push(Number((i * step).toPrecision(12)));
		return all;
	}

	// ── Drawings any guide can use ──
	// A graph. x and y are { from, to, name, ticks }: ticks is a list, or left out for even ones, or [] for none
	//   lines   [{ points: [[x, y]], look }]      areas  [{ points, look }]     dots  [{ x, y, look, name, side }]
	//   marks   [{ x or y, name }]: a dashed line all the way across           arrows  [{ from: [x, y], to: [x, y], look, name }]
	function graph({ label, x, y, lines = [], areas = [], dots = [], marks = [], arrows = [], tall = 236, square = false }) {
		const wide = 340, left = 44, right = wide - 14, top = 24;
		if (square) tall = top + 38 + (right - left) * (y.to - y.from) / (x.to - x.from);
		const bottom = tall - 38, X = at => left + (at - x.from) / (x.to - x.from) * (right - left), Y = at => bottom - (at - y.from) / (y.to - y.from) * (bottom - top), isIn = at => at >= y.from - 1e-9 && at <= y.to + 1e-9;
		// A line that runs off the top or bottom stops at the edge
		function cut(points) {
			const pieces = [[]], edge = ([x1, y1], [x2, y2]) => { const at = y1 > y.to || y2 > y.to ? y.to : y.from; return [x1 + (x2 - x1) * (at - y1) / (y2 - y1), at]; };
			points.forEach((point, i) => {
				const last = points[i - 1], good = Number.isFinite(point[1]) && isIn(point[1]), wasGood = last && Number.isFinite(last[1]) && isIn(last[1]);
				if (good && last && !wasGood && Number.isFinite(last[1])) pieces.at(-1).push(edge(last, point));
				if (good) pieces.at(-1).push(point);
				if (!good && wasGood) { if (Number.isFinite(point[1])) pieces.at(-1).push(edge(last, point)); pieces.push([]); }
			});
			return pieces.filter(piece => piece.length > 1);
		}
		const across = x.ticks ?? steps(x.from, x.to), up = y.ticks ?? steps(y.from, y.to, 4), shown = tick => Array.isArray(tick) ? tick : [tick, say(tick)], at = points => points.map(([a, b]) => [X(a), Y(b)]);
		return svg(wide, tall, label, across.map(shown).map(([value, name]) => line(X(value), top, X(value), bottom, 'grid') + text(Math.min(X(value), wide - 2 - String(name).length * 3), bottom + 15, name, 'small')).join('')
			+ up.map(shown).map(([value, name]) => line(left, Y(value), right, Y(value), 'grid') + text(left - 6, Y(value) + 4, name, 'small at-end')).join('')
			+ (x.from < 0 && x.to > 0 ? line(X(0), top, X(0), bottom, 'axis') : line(left, top, left, bottom, 'axis')) + (y.from < 0 && y.to > 0 ? line(left, Y(0), right, Y(0), 'axis') : line(left, bottom, right, bottom, 'axis'))
			+ areas.map(({ points, look = 'fill-soft' }) => path(at(points), look, true)).join('')
			+ marks.map(({ x: over, y: up, name = '' }) => over !== undefined ? line(X(over), top, X(over), bottom, 'marker') + text(clamp(X(over), 70, wide - 60), top + 12, name, 'over marker-name') : line(left, Y(up), right, Y(up), 'marker') + text(right - 2, Y(up) - 5, name, 'over marker-name at-end')).join('')
			+ lines.flatMap(({ points, look = 'look-main' }) => cut(points).map(piece => path(at(piece), `series ${look}`))).join('')
			+ arrows.map(({ from, to, look = 'look-main', name = '' }) => arrow(X(from[0]), Y(from[1]), X(to[0]), Y(to[1]), look) + (name ? text((X(from[0]) + X(to[0])) / 2, (Y(from[1]) + Y(to[1])) / 2 - 7, name, 'over strong') : '')).join('')
			+ dots.map(({ x: over, y: up, look = 'fill-second', name = '', side = over > (x.from + x.to) / 2 ? 'left' : 'right' }) => dot(X(over), Y(up), `spot ${look}`, 6) + (name ? text(X(over) + (side === 'left' ? -10 : 10), Y(up) - 9, name, `over strong ${side === 'left' ? 'at-end' : 'at-start'}`) : '')).join('')
			+ text(4, 13, y.name ?? '', 'at-start') + text(right, tall - 5, x.name ?? '', 'at-end'));
	}

	// Named bars. rows: [{ name, value, look, note }]. note is written in place of the number
	function bars({ rows, unit = '', most = Math.max(...rows.map(({ value }) => value), 1e-9), label = 'Bars' }) {
		const wide = 340, high = 44, long = 250;
		return svg(wide, rows.length * high + 4, `${label}: ${rows.map(({ name, value, note }) => `${name} ${note ?? say(value) + unit}`).join(', ')}`, rows.map(({ name, value, look = 'fill-main', note }, i) => {
			const y = i * high, size = clamp(value / most, 0, 1) * long;
			return text(4, y + 15, name, 'bar-name at-start') + rect(4, y + 21, long, 14, 'fill-faint', 7) + (size > 0.5 ? rect(4, y + 21, Math.max(size, 6), 14, look, Math.min(7, Math.max(size, 6) / 2)) : '') + text(long + 12, y + 33, note ?? `${say(value)}${unit}`, 'bar-value');
		}).join(''));
	}

	// Things side by side on a scale that goes up ten times at each step. rows: [{ name, value, note, picked }], values above zero
	function ladder({ rows, unit = '', label = 'Sizes' }) {
		const wide = 340, high = 27, all = rows.map(({ value }) => Math.log10(value)), low = Math.floor(Math.min(...all)), most = Math.ceil(Math.max(...all) + 1e-9), X = value => 118 + (Math.log10(value) - low) / Math.max(1, most - low) * 196, step = Math.max(1, Math.ceil((most - low) / 5)), tall = rows.length * high + 26;
		return svg(wide, tall, `${label}: ${rows.map(({ name, value, note }) => `${name} ${note ?? say(value) + unit}`).join(', ')}`, Array.from({ length: Math.floor((most - low) / step) + 1 }, (_, i) => low + i * step).map(tick => line(X(10 ** tick), 2, X(10 ** tick), tall - 22, 'grid') + text(X(10 ** tick), tall - 7, power(tick), 'small')).join('')
			+ rows.map(({ name, value, picked }, i) => text(108, i * high + 19, name, `bar-name at-end${picked ? ' strong' : ''}`) + line(118, i * high + 14, X(value), i * high + 14, `series ${picked ? 'look-second' : 'look-faint'}`) + dot(X(value), i * high + 14, `spot ${picked ? 'fill-second' : 'fill-main'}`, 6)).join(''));
	}

	// Things in time, top to bottom, spaced to scale. events: [{ name, at, to, picked, note }]. to makes it a stretch of time.
	// note is written in place of the year, and when() says how years are written
	const year = at => at < 0 ? `${commas.format(-at)} BCE` : String(at);
	function timeline({ events, from = Math.min(...events.map(({ at }) => at)), to = Math.max(...events.map(({ at, to = at }) => to)), when = year, label = 'Timeline' }) {
		const high = 23, tall = Math.max(150, events.length * high + 26), top = 14, bottom = tall - 14, Y = at => top + (clamp(at, from, to) - from) / Math.max(1e-9, to - from) * (bottom - top), sorted = [...events].sort((a, b) => a.at - b.at), rows = sorted.map(({ at }) => Y(at)), written = ({ at, to, note }) => note ?? (to === undefined ? when(at) : `${when(at)}\u2013${when(to)}`);
		rows.forEach((_, i) => { if (i) rows[i] = Math.max(rows[i], rows[i - 1] + high); });  // names never sit on each other
		if (rows.at(-1) > bottom) { rows[rows.length - 1] = bottom; for (let i = rows.length - 2; i >= 0; i--) rows[i] = Math.min(rows[i], rows[i + 1] - high); }
		return svg(340, tall, `${label}: ${sorted.map(event => `${event.name}, ${written(event)}`).join('; ')}`, line(16, top - 8, 16, bottom + 8, 'series look-faint')
			+ sorted.map((event, i) => { const y = Y(event.at), look = event.picked ? 'second' : 'main'; return (event.to === undefined ? '' : rect(12, y, 8, Math.max(3, Y(event.to) - y), `fill-${look}`, 3)) + path([[16, y], [30, y], [40, rows[i]], [48, rows[i]]], `grid`) + dot(16, y, `spot fill-${look}`, event.picked ? 7 : 5); }).join('')
			+ sorted.map((event, i) => `<text x="52" y="${fixed(rows[i] + 4)}" class="bar-name at-start${event.picked ? ' strong' : ''}"><tspan class="${event.picked ? 'marker-name' : 'strong'}">${safe(written(event))}</tspan> ${safe(event.name)}</text>`).join(''));
	}

	// Boxes one after another, top to bottom. steps: [{ name, note, picked, look }]. join is drawn between them: an arrow, or words
	function flow({ steps, join = '', label = 'Steps' }) {
		let y = 2; const wide = 340, made = steps.map(({ name, note = '', picked, look = picked ? 'fill-second' : 'fill-soft' }, i) => {
			const names = wrap(name, 42), notes = note ? wrap(note, 50) : [], tall = names.length * 16 + notes.length * 14 + 14, at = y; y += tall + (join ? 26 : 22);
			return rect(6, at, wide - 12, tall, picked ? 'fill-none outline-picked' : look, 9) + names.map((line, j) => text(wide / 2, at + 19 + j * 16, line, 'strong')).join('') + notes.map((line, j) => text(wide / 2, at + 18 + names.length * 16 + j * 14, line)).join('') + (i === steps.length - 1 ? '' : join ? text(wide / 2, at + tall + 17, join, 'small') : arrow(wide / 2, at + tall + 3, wide / 2, at + tall + 19, 'look-faint'));
		}).join('');
		return svg(wide, y - (join ? 24 : 20), `${label}: ${steps.map(({ name, note }) => note ? `${name} (${note})` : name).join('; ')}`, made);
	}

	// A small table, drawn. picked is the rows to point out, and the last column is bold when strong is set
	function cells({ heads, rows, picked = [], strong = false, label = 'Table' }) {
		const wide = 340, high = 24, long = heads.map((head, i) => Math.max(3, String(head).length, ...rows.map(row => String(row[i]).length)) + 1.5), all = long.reduce((a, b) => a + b, 0), ends = long.map((_, i) => long.slice(0, i).reduce((a, b) => a + b, 0) / all * wide), middle = i => ends[i] + long[i] / all * wide / 2;
		return svg(wide, (rows.length + 1) * high + 6, `${label}. ${rows.map(row => row.map((cell, i) => `${heads[i]}: ${cell}`).join(', ')).join('; ')}`, picked.map(row => rect(1, (row + 1) * high + 2, wide - 2, high, 'fill-soft', 6)).join('') + heads.map((head, i) => text(middle(i), 17, head, 'strong')).join('') + line(0, high + 1, wide, high + 1, 'axis')
			+ rows.map((row, r) => row.map((cell, i) => text(middle(i), (r + 1) * high + 18, cell, `bar-name${strong && i === row.length - 1 ? ' strong' : ''}`)).join('') + (r ? line(0, (r + 1) * high + 1, wide, (r + 1) * high + 1, 'grid') : '')).join(''));
	}

	// Dots, one for each. groups: [{ many, look, name }]
	function crowd({ groups, across = 20, label = 'Dots' }) {
		const wide = 340, step = wide / across, all = groups.flatMap(({ many, look = 'fill-faint' }) => Array(many).fill(look)), rows = Math.ceil(all.length / across), size = Math.min(6, step * 0.36), named = groups.filter(({ name, many }) => name && many);
		return svg(wide, rows * step + 8 + named.length * 20, `${label}: ${named.map(({ many, name }) => `${many} ${name}`).join(', ')}`, all.map((look, i) => dot((i % across + 0.5) * step, (Math.floor(i / across) + 0.5) * step, look, size)).join('') + named.map(({ many, look = 'fill-faint', name }, i) => dot(12, rows * step + 16 + i * 20, look, 6) + text(26, rows * step + 20 + i * 20, `${whole(many)} ${name}`, 'bar-name at-start')).join(''));
	}

	// Seats in a parliament. parties: [{ name, seats, look }], left to right. need is written in the middle, if given
	function chamber({ parties, need, label = 'Seats' }) {
		const wide = 340, all = parties.flatMap(({ seats, look }) => Array(seats).fill(look)), rows = clamp(Math.round(Math.sqrt(all.length / 3.2)), 1, 11), low = 62, high = 152, radii = Array.from({ length: rows }, (_, i) => rows === 1 ? 110 : low + (high - low) * i / (rows - 1)), total = radii.reduce((a, b) => a + b, 0);
		const counts = radii.map(radius => Math.floor(all.length * radius / total)); for (let i = rows - 1, left = all.length - counts.reduce((a, b) => a + b, 0); left > 0; left--, i = (i + rows - 1) % rows) counts[i]++;
		const places = radii.flatMap((radius, i) => Array.from({ length: counts[i] }, (_, j) => { const turn = counts[i] === 1 ? 0.5 : j / (counts[i] - 1); return [turn, 170 - radius * Math.cos(Math.PI * turn), 162 - radius * Math.sin(Math.PI * turn)]; })).sort((a, b) => a[0] - b[0]), size = clamp((high - low) / Math.max(1, rows - 1) * 0.42, 3, 9), named = parties.filter(({ seats }) => seats);
		return svg(wide, 178 + Math.ceil(named.length / 2) * 20, `${label}: ${named.map(({ name, seats }) => `${name} ${seats}`).join(', ')}`, places.map(([, x, y], i) => dot(x, y, all[i], size)).join('') + (need ? text(170, 146, String(need), 'chamber-need') + text(170, 163, 'for a majority', 'small') : '')
			+ named.map(({ name, seats, look }, i) => dot(12 + i % 2 * 172, 186 + Math.floor(i / 2) * 20, look, 6) + text(24 + i % 2 * 172, 190 + Math.floor(i / 2) * 20, `${name}: ${seats}`, 'bar-name at-start')).join(''));
	}

	return { fixed, safe, clamp, path, line, text, rect, dot, svg, arrow, wrap, lines, raised, lowered, power, scientific, say, whole, steps, year, figures: { graph, bars, ladder, timeline, flow, cells, crowd, chamber } };
})();

const Problems = (function () {
	const anyOf = (random, list) => list[Math.floor(random() * list.length)];
	const between = (random, from, to, step = 1) => Number((from + step * Math.floor(random() * (Math.floor((to - from) / step + 1e-9) + 1))).toFixed(6));
	const mixed = (random, list) => { const all = [...list]; for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } return all; };
	// The right answer, and wrong ones as [text, why]. The same words twice are left out
	function words(random, right, wrong) {
		const kept = [{ text: right, right: true, why: '' }];
		for (const [text, why] of wrong) if (kept.length < 4 && kept.every(other => other.text !== text)) kept.push({ text, right: false, why });
		return mixed(random, kept);
	}
	// The same for numbers: up to three wrong ones as [value, why], none too close to another. write says how a number is shown
	function numbers(random, right, wrong, write, apart = 0.1) {
		const kept = [{ value: right, right: true, why: '' }], alike = (a, b) => write(a) === write(b) || (a * b > 0 && Math.abs(Math.log(a / b)) <= apart);
		for (const [value, why] of wrong) if (Number.isFinite(value) && kept.length < 4 && !kept.some(other => alike(other.value, value))) kept.push({ value, right: false, why });
		return mixed(random, kept).map(({ value, ...rest }) => ({ text: write(value), ...rest }));
	}

	// ── For facts and ideas ──
	// One question from a list of [ask, right, [[wrong, why]], worked]
	const asked = (random, list) => { const [ask, right, wrong, worked] = anyOf(random, list); return { ask, choices: words(random, right, mixed(random, wrong)), worked }; };
	// Which one? The wrong answers are others from the same list. ask, name, why and worked each take an item and give words
	function which(random, items, { ask, name = item => item.name, why, worked = why, from = items }) {
		const right = anyOf(random, from), others = mixed(random, items.filter(item => item !== right && name(item) !== name(right)));
		return { item: right, ask: ask(right), choices: words(random, name(right), others.map(item => [name(item), why(item)])), worked: worked(right) };
	}
	// Which came first? events: [{ name, at }]. They're at least apart years from each other
	function earliest(random, events, { apart = 1, when = Draw.year, ask = 'Which came first?' } = {}) {
		const picks = []; for (const event of mixed(random, events)) if (picks.length < 4 && picks.every(other => Math.abs(other.at - event.at) >= apart)) picks.push(event);
		picks.sort((a, b) => a.at - b.at);
		return { ask, choices: words(random, picks[0].name, picks.slice(1).map(({ name, at }) => [name, `That was ${when(at)}.`])), worked: picks.map(({ name, at }) => `${name}: ${when(at)}`).join('. ') + '.', after: { timeline: { events: picks.map((event, i) => ({ name: event.name, at: event.at, note: event.note, picked: !i })), when } } };
	}
	return { anyOf, between, mixed, words, numbers, asked, which, earliest };
})();

// learn is what Learn() gave back
function ToolParts({ el, data, keep, number, showTool, showAnswer }) {
	const typed = (id, first = '') => data.typed[id] ?? first;
	const figure = spec => { const [name] = Object.keys(spec); return el('figure', { className: 'figure', innerHTML: Figures[name](spec[name]) }); };
	const pair = (...boxes) => el('div', { className: 'pair' }, ...boxes), trio = (...boxes) => el('div', { className: 'pair pair-3' }, ...boxes);
	const note = textContent => el('p', { className: 'muted', textContent });
	const table = (heads, rows) => el('div', { className: 'table-wrap' }, el('table', {}, ...(heads ? [el('thead', {}, el('tr', {}, ...heads.map(textContent => el('th', { textContent }))))] : []), el('tbody', {}, ...rows.map(row => el('tr', {}, ...row.map(textContent => el('td', { textContent })))))));
	// options: [[value, name]]. changed runs after a pick, if the boxes themselves have to change
	function select(id, name, options, first = options[0][0], changed = showAnswer) {
		const made = el('select', { id: `box-${id}`, onchange() { data.typed[id] = this.value; keep(); changed(); } }, ...options.map(([value, textContent]) => el('option', { value, textContent })));
		made.value = typed(id, first);
		return el('div', {}, el('label', { htmlFor: `box-${id}`, textContent: name }), made);
	}
	const example = (tool, values) => el('div', { className: 'row' }, el('button', { type: 'button', className: 'example', textContent: 'Fill in an example', onclick() { Object.assign(data.typed, values); keep(); showTool(tool); } }));
	const unread = ids => ids.some(id => number(id) !== null && !Number.isFinite(number(id)));
	return { typed, figure, pair, trio, note, table, select, example, unread, UNREAD: 'One of those numbers can\u2019t be read.' };
}
