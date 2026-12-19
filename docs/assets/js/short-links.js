// Short links: raiwet.ca/cpd-tracker and the like.
// GitHub Pages shows /404.html for any address that doesn't exist; this runs there,
// and if the address is one of these, sends you on to the real page. Anything else
// gets the "Page not found" page. To add a short link, add a line below.
(function () {
	const links = {
		// Work
		'cpd-tracker': '/projects/work/cpd-tracker/',
		'coordinate-converter': '/projects/work/coordinate-converter/',
		// Personal
		'journal': '/projects/personal/journal/',
		'weight-tracker': '/projects/personal/weight-tracker/',
		'workout-tracker': '/projects/personal/workout-tracker/',
		// Tools
		'link-cleaner': '/projects/tools/link-cleaner/',
		'password-generator': '/projects/tools/password-generator/',
		'qr-code-maker': '/projects/tools/qr-code-maker/',
		'text-cleaner': '/projects/tools/text-cleaner/',
		// The old Tools address, from before it was renamed Projects
		'tools': '/projects/',
	};

	// /CPD-Tracker/, /cpd-tracker, and the old /tools/cpd-tracker/ all count
	const parts = location.pathname.toLowerCase().split('/').filter(Boolean);
	let to = null;
	if (parts.length === 1) to = links[parts[0]];
	else if (parts.length === 2 && parts[0] === 'tools') to = links[parts[1]] || '/projects/';
	if (to) {
		document.documentElement.style.visibility = 'hidden';  // no flash of "not found" on the way
		location.replace(to + location.search + location.hash);  // keeps things like ?plain
	}
})();
