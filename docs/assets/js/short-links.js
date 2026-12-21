// Old addresses. GitHub Pages shows /404.html for any address that doesn't exist;
// this runs there, and if the address is an old one, sends you on to where it is
// now. Anything else gets the "Page not found" page.
(function () {
	const tools = ['cpd-tracker', 'coordinate-converter', 'journal', 'weight-tracker', 'workout-tracker',
		'link-cleaner', 'password-generator', 'qr-code-maker', 'text-cleaner'];  // each is its own repo, at raiwet.ca/<name>
	const links = {
		'tools': '/projects/',  // the old Tools address, from before it was renamed Projects
	};

	// /tools/cpd-tracker/ and /projects/work/cpd-tracker/ go to /cpd-tracker/; so does /CPD-Tracker
	const parts = location.pathname.toLowerCase().split('/').filter(Boolean), last = parts[parts.length - 1];
	let to = null;
	if (parts.length === 1 && links[last]) to = links[last];
	else if (parts.length === 1 && tools.includes(last) && location.pathname !== '/' + last + '/') to = '/' + last + '/';
	else if (parts.length >= 2 && (parts[0] === 'tools' || parts[0] === 'projects') && tools.includes(last)) to = '/' + last + '/';
	else if (parts.length === 2 && parts[0] === 'tools') to = '/projects/';
	if (to) {
		document.documentElement.style.visibility = 'hidden';  // no flash of "not found" on the way
		location.replace(to + location.search + location.hash);  // keeps things like ?plain
	}
})();
