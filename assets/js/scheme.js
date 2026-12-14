// Daily colour scheme
// -------------------
// Picks one scheme per day from the list below. Everyone sees the same
// scheme on a given day, and it changes at the visitor's local midnight.
//
// Preview any scheme by adding ?scheme=NAME to the address, e.g.
//   https://raiwet.ca/?scheme=ocean
//
// Used by raiwet.ca and raiwet.ca/resume, so both always match.
// To add, remove or reorder schemes, edit this list and the matching
// blocks in assets/css/schemes.css. The order is the order the days cycle in.
(function () {
	var schemes = ['violet', 'prairie', 'ocean', 'ember', 'forest', 'dusk',
	               'coral', 'graphite', 'canola', 'midnight', 'clay', 'aurora'];

	var pick = new URLSearchParams(location.search).get('scheme');
	if (schemes.indexOf(pick) === -1) {
		var d = new Date();
		var day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
		pick = schemes[day % schemes.length];
	}
	document.documentElement.setAttribute('data-scheme', pick);
})();
