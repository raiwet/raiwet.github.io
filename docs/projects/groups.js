// ─────────────────────────────────────────────
// The descriptions of each group of projects, kept in one place. They show
// on the Projects page and at the top of each group's own page, wherever a
// page has an element like <p data-group="work"></p>.
// ─────────────────────────────────────────────

const groups = {
	personal: 'My playlists and blog, a journal, and trackers for reading, spending, subscriptions, weight and workouts.',
	work: 'Tools for geology in the field, a CPD tracker, and my resume.',
	tools: 'Small tools for everyday things, like passwords, links, QR codes and text.',
};

document.querySelectorAll('[data-group]').forEach(el => {
	el.textContent = groups[el.dataset.group] || '';
});
