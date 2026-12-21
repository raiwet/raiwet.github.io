// Optional choices
// ----------------
// A row of pill choices (radio buttons) marked data-unpick is optional: tapping the one
// that's picked, or pressing Space on it, unpicks it, so nothing is picked. The tool hears
// a "change" as usual. Choices that always need an answer (units, a view) aren't marked.
//   <div class="choices" data-unpick>…radio pills…</div>
// Works for pills the tool adds later too.
(function () {
	let wasPicked = null;
	const optional = el => el && el.closest && el.closest('[data-unpick]');
	const radioOf = el => {
		if (!el || !el.closest) return null;
		if (el.matches('input[type="radio"]')) return el;
		const label = el.closest('label');
		return label && label.querySelector('input[type="radio"]');
	};
	const unpick = r => {
		r.checked = false;
		r.dispatchEvent(new Event('input', { bubbles: true }));
		r.dispatchEvent(new Event('change', { bubbles: true }));
	};
	// Note whether it was already picked before the tap picks it (again)
	document.addEventListener('pointerdown', e => {
		const r = optional(e.target) && radioOf(e.target);
		wasPicked = r && r.checked ? r : null;
	}, true);
	document.addEventListener('click', e => {
		const r = optional(e.target) && radioOf(e.target);
		if (!r || r !== wasPicked) return;
		if (e.target !== r) return;  // the label's click goes on to the radio; act once, there
		wasPicked = null;
		setTimeout(() => unpick(r), 0);  // after the browser's own handling of the click
	}, true);
	document.addEventListener('keydown', e => {
		if (e.key !== ' ' || !optional(e.target) || !e.target.matches('input[type="radio"]') || !e.target.checked) return;
		e.preventDefault();
		unpick(e.target);
	});
})();
