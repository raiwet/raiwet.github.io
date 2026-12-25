// A copy button at the right end of a box: <input data-copy>. It shows when you point at the box
// (always, on touch screens, which can't point), and only when there's something to copy. Long text
// still uses the box's full width; the button sits over its end in the box's own colour.
// A tick shows once it's copied. Works on boxes that are saved and locked too.
//   <script src="/projects/assets/js/2026-12-25-2/copy.js" defer></script>

(function () {
	'use strict';
	const COPY = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/></svg>';
	const DONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
	const style = document.createElement('style');
	style.textContent = `@layer parts {  /* see tool.css */
		.copy-wrap { position: relative; display: block; }
		.tool .copy-wrap button.copy-btn { position: absolute; top: 50%; right: 6px; transform: translateY(-50%); display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; min-height: 0; padding: 0; border: 0; border-radius: 10px; background-color: var(--copy-bg, var(--bg)); color: var(--text-muted); opacity: 0; transition: opacity 0.12s, color 0.12s; cursor: pointer; }
		.tool .copy-wrap:hover button.copy-btn, .tool .copy-wrap button.copy-btn:focus-visible, .tool .copy-wrap button.copy-btn.done { opacity: 1; }
		.tool .copy-wrap button.copy-btn:hover { color: var(--brand); background-image: linear-gradient(color-mix(in srgb, var(--brand) 10%, transparent), color-mix(in srgb, var(--brand) 10%, transparent)); }  /* a tint over the field's colour */
		.tool .copy-wrap button.copy-btn.done { color: var(--brand); }
		@media (hover: none) { .tool .copy-wrap button.copy-btn { opacity: 1; } }
		.copy-wrap.empty > button.copy-btn { display: none; }
		.copy-btn svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
		}
	`;
	document.head.append(style);

	const value = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');

	async function copy(text) {
		try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
		// Older browsers: copy from a hidden box
		const t = document.createElement('textarea');
		t.value = text;
		t.setAttribute('readonly', '');
		t.style.cssText = 'position: fixed; opacity: 0; pointer-events: none';
		document.body.append(t);
		t.select();
		let ok = false;
		try { ok = document.execCommand('copy'); } catch (e) {}
		t.remove();
		return ok;
	}

	function enhance(input) {
		if (input.dataset.copyReady) return;
		input.dataset.copyReady = '1';
		const wrap = document.createElement('span'), button = document.createElement('button');
		wrap.className = 'copy-wrap';
		Object.assign(button, { type: 'button', className: 'copy-btn', innerHTML: COPY });
		const name = () => (input.labels && input.labels[0] ? input.labels[0].textContent.replace(/\s*\(.*\)\s*$/, '').trim() : 'this');
		button.setAttribute('aria-label', `Copy ${name()}`);
		button.title = 'Copy';
		input.parentNode.insertBefore(wrap, input);
		wrap.append(input, button);
		// The button covers the end of long text, so it takes the field's own colour (saved and editable boxes differ)
		const paint = () => button.style.setProperty('--copy-bg', getComputedStyle(input).backgroundColor);
		const check = () => { wrap.classList.toggle('empty', !value.get.call(input).trim()); paint(); };
		wrap.addEventListener('pointerenter', paint);
		input.addEventListener('focus', paint);
		new MutationObserver(paint).observe(input, { attributes: true, attributeFilter: ['class', 'readonly', 'disabled'] });
		// Notice the page filling it in, not just typing
		Object.defineProperty(input, 'value', { configurable: true, get() { return value.get.call(this); }, set(v) { value.set.call(this, v); check(); } });
		input.addEventListener('input', check);
		check();
		let timer = 0;
		button.addEventListener('click', async () => {
			if (!(await copy(value.get.call(input).trim()))) return;
			button.innerHTML = DONE;
			button.classList.add('done');
			button.setAttribute('aria-label', 'Copied');
			clearTimeout(timer);
			timer = setTimeout(() => { button.innerHTML = COPY; button.classList.remove('done'); button.setAttribute('aria-label', `Copy ${name()}`); }, 1500);
		});
	}

	function start() { document.querySelectorAll('input[data-copy]').forEach(enhance); }
	if (window.ToolStore) ToolStore.afterStart(start); else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
