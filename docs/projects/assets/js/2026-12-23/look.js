// Two looks for every tool
// ------------------------
// Opened from raiwet.ca (like the Tools page): the site's nav and the day's
// colours. Opened any other way (typed, shared, a home-screen icon): the
// tool's own colours, name and icon, with no nav.
//
// Each tool's page is written as its own look. This script adds the site's
// look on top, so a tool still works if this file or the main site is missing.
(function () {
	var fromSite = false;
	try { fromSite = new URL(document.referrer).origin === location.origin; } catch (e) {}
	if (!fromSite) return;

	document.title += ' • Michael Raiwet';
	document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach(function (link) { link.remove(); });

	// Written in while the page loads, so the other look never flashes up first
	document.write(
		'<link rel="stylesheet" href="/assets/css/schemes.css">' +
		'<script src="/assets/js/scheme.js"><\/script>' +
		// In a layer below the tool's own styles, so nothing here restyles the tool (see tool.css)
		'<style>@layer defaults, site, base, parts, tool, states; @import url("/assets/css/main.css") layer(site); @import url("/assets/css/nav.css") layer(site);</style>' +
		'<script src="/assets/js/nav.js" defer><\/script>' +
		'<link rel="icon" type="image/x-icon" href="/assets/ico/favicon.ico">' +
		'<link rel="apple-touch-icon" sizes="180x180" href="/assets/png/apple-touch-icon.png">'
	);
})();
