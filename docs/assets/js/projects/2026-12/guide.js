// The Guide: contents on the left, the topic on the right
// -------------------------------------------------------
// Turns a tool's Guide pop-up (dialog#guide, a .dialog-body of sections that each start
// with an <h3>) into two panes: a list of the topics you can tap, and the topics
// themselves, each scrolling on its own. The topic you're reading is marked in the list.
// It's the same size as Settings. In a narrow window the list drops down under the
// header, inside the same pop-up, from a menu button beside the title; tapping a topic
// or anywhere outside it puts it away.
// Load it after the page (defer), on any tool with a Guide.
(function () {
	const guide = document.getElementById('guide');
	const body = guide && guide.querySelector('.dialog-body');
	const head = guide && guide.querySelector('.dialog-head');
	if (!body || !head) return;
	const topics = [...body.querySelectorAll('h3')];
	if (topics.length < 2) return;

	const style = document.createElement('style');
	style.textContent = `
		dialog#guide.with-toc { height: min(calc(100% - 1.5rem), calc(var(--vh, 100dvh) - 1.5rem)); }  /* as tall as it can be, like Settings */
		@media (min-width: 960px) { dialog#guide.with-toc { width: min(62rem, calc(100% - 3rem)); height: min(calc(100% - 7rem), calc(var(--vh, 100dvh) - 7rem)); } }  /* on a computer: room above and below */
		dialog#guide.with-toc .dialog-body { columns: auto; scroll-behavior: smooth; }
		dialog#guide.with-toc .part { break-inside: auto; margin: 0 0 1.8rem; }
		dialog#guide.with-toc .dialog-body h3 { scroll-margin-top: 1rem; }
		.guide-wrap { position: relative; flex: 1 1 auto; min-height: 0; display: grid; grid-template-columns: 15rem minmax(0, 1fr); overflow: hidden; }
		.guide-toc { overflow-y: auto; overscroll-behavior: contain; padding: 0.9rem 0.6rem 1.4rem; border-right: 2px solid var(--pill-bg); background: var(--bg); }
		.guide-toc ol { margin: 0; padding: 0; list-style: none; }
		.guide-toc li + li { margin-top: 2px; }
		dialog#guide .guide-toc a { text-decoration: none !important; border: 0 !important; box-shadow: none !important; background-image: none !important; }
		.guide-toc a { display: block; padding: 0.45rem 0.8rem; border-radius: 12px; color: var(--text); font-size: 0.95rem; line-height: 1.35; text-decoration: none; }
		.guide-toc a:hover { background: color-mix(in srgb, var(--brand) 10%, transparent); }
		.guide-toc a[aria-current="true"] { background: var(--pill-bg); color: var(--brand); font-weight: 600; }
		.guide-toc a:focus-visible { outline: 2px solid var(--brand); outline-offset: -2px; }
		.guide-title { display: flex; align-items: center; gap: 0.6rem; min-width: 0; }
		.guide-menu { display: none !important; }
		.guide-scrim { display: none; }
		.guide-menu svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; }
		@media (max-width: 959px) {
			.guide-wrap { grid-template-columns: minmax(0, 1fr); }
			.guide-menu { display: inline-flex !important; align-items: center; justify-content: center; width: 40px; min-height: 38px !important; padding: 0 !important; }
			.guide-toc { position: absolute; inset: 0 0 auto 0; z-index: 2; max-height: 78%; box-sizing: border-box; padding: 0.5rem 0.8rem 0.9rem; border-right: 0; border-bottom: 2px solid var(--pill-bg); box-shadow: 0 12px 24px -8px rgb(0 0 0 / 0.25); transform: translateY(-102%); visibility: hidden; transition: transform 0.2s, visibility 0s 0.2s; }
			.guide-wrap.open .guide-toc { transform: none; visibility: visible; transition: transform 0.2s; }
			.guide-scrim { display: block; position: absolute; inset: 0; z-index: 1; background: rgb(0 0 0 / 0.3); opacity: 0; pointer-events: none; transition: opacity 0.2s; }
			.guide-wrap.open .guide-scrim { opacity: 1; pointer-events: auto; }
		}
		@media (prefers-reduced-motion: reduce) { .guide-toc, .guide-scrim { transition: none !important; } dialog#guide.with-toc .dialog-body { scroll-behavior: auto; } }
	`;
	document.head.append(style);

	// Two panes: the list, and the topics as they were
	guide.classList.remove('two-col');
	guide.classList.add('with-toc');
	const wrap = document.createElement('div'), toc = document.createElement('nav'), list = document.createElement('ol'), scrim = document.createElement('div');
	wrap.className = 'guide-wrap';
	toc.className = 'guide-toc';
	toc.id = 'guide-toc';
	toc.setAttribute('aria-label', 'Topics');
	scrim.className = 'guide-scrim';
	const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
	const links = topics.map(h => {
		if (!h.id) h.id = 'guide-' + slug(h.textContent);
		const a = document.createElement('a'), li = document.createElement('li');
		a.href = '#' + h.id;
		a.textContent = h.textContent.trim();
		a.addEventListener('click', e => {
			e.preventDefault();
			pinned = h;  // stays marked even if the topic can't scroll all the way to the top
			h.scrollIntoView({ block: 'start' });
			mark(h);
			close();
		});
		li.append(a);
		list.append(li);
		return a;
	});
	toc.append(list);
	body.before(wrap);
	wrap.append(toc, body, scrim);

	// The menu button, left of the title (shown only in a narrow window)
	const title = head.querySelector('h2'), group = document.createElement('div'), menu = document.createElement('button');
	group.className = 'guide-title';
	menu.type = 'button';
	menu.className = 'guide-menu';
	menu.setAttribute('aria-label', 'Topics');
	menu.setAttribute('aria-controls', 'guide-toc');
	menu.setAttribute('aria-expanded', 'false');
	menu.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
	title.before(group);
	group.append(menu, title);
	const narrow = matchMedia('(max-width: 959px)');
	const open = () => { wrap.classList.add('open'); menu.setAttribute('aria-expanded', 'true'); const a = toc.querySelector('[aria-current="true"]') || links[0]; a.focus(); };
	function close() { if (!wrap.classList.contains('open')) return; wrap.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); if (narrow.matches) menu.focus(); }
	menu.addEventListener('click', () => wrap.classList.contains('open') ? close() : open());
	scrim.addEventListener('click', close);
	// Escape puts the list away first, then closes the Guide
	guide.addEventListener('cancel', e => { if (wrap.classList.contains('open')) { e.preventDefault(); close(); } });
	guide.addEventListener('close', () => { pinned = null; wrap.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); });

	// The topic you're reading, marked in the list as you scroll
	function mark(h) {
		links.forEach(a => a.setAttribute('aria-current', String(a.hash === '#' + h.id)));
		const a = links.find(x => x.hash === '#' + h.id);
		if (a && !narrow.matches) { const r = a.getBoundingClientRect(), t = toc.getBoundingClientRect(); if (r.top < t.top || r.bottom > t.bottom) a.scrollIntoView({ block: 'nearest' }); }
	}
	let ticking = false, pinned = null;
	// Scrolling yourself (not a tapped topic scrolling into view) lets the list follow again
	for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown']) body.addEventListener(ev, () => { pinned = null; }, { passive: true });
	const spy = () => {
		ticking = false;
		if (pinned) return mark(pinned);
		const top = body.getBoundingClientRect().top + 40;
		let current = topics[0];
		for (const h of topics) if (h.getBoundingClientRect().top <= top) current = h;
		if (body.scrollTop + body.clientHeight >= body.scrollHeight - 4) current = topics.filter(h => h.getBoundingClientRect().top < body.getBoundingClientRect().bottom).pop() || current;  // at the end: the last topic in view
		mark(current);
	};
	body.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(spy); } });
	new MutationObserver(() => { if (guide.open) requestAnimationFrame(spy); }).observe(guide, { attributes: true, attributeFilter: ['open'] });
	mark(topics[0]);
})();
