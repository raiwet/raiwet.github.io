// The Projects page (raiwet.ca/projects/): everything you've made, in groups.
//
//   raiwet.ca/projects/          the groups
//   raiwet.ca/projects/?p=work   the projects in one group
//
// GROUPS: one line per group, in the order shown: A to Z, with Archive last once it's used.
//   id      what goes after ?p= in the address, and in each project's `group`
//   icon    an icon name from the list at the bottom (see guides/icons.md)
//   A group with no projects is hidden until it has one.
//
// PROJECTS: one line per project, in any order: they show A to Z.
//   group   the id of the group it's in. To move a project, change this.
//   href    where it goes. Start with / for pages on this site.
//   icon    its picture. Leave it out for a tool: its own assets/svg/icon.svg is used.
//   newTab  true = open in a new tab
//
// To hide a line without deleting it, put // at the start.

const groups = [
	{ id: "education", title: "Education", icon: "graduation-cap", text: "A library of books and poems, and guides for learning math, the sciences, most branches of geology, computers, logic, philosophy, history, politics and Canada." },
	{ id: "personal", title: "Personal", icon: "user", text: "My blog and playlists, a contacts organizer, a journal, and trackers for reading, spending, subscriptions, weight and workouts." },
	{ id: "tools", title: "Tools", icon: "wrench", text: "Small tools for everyday things, like dates, links, passwords, QR codes, text and units." },
	{ id: "work", title: "Work", icon: "briefcase", text: "Certificate and CPD trackers, a coordinate converter, rock classifier and mineral identifier for the field, and my resume." },
	{ id: "archive", title: "Archive", icon: "box-archive", text: "Things I've retired." },
];

const projects = [
	// Education
	{ name: "Biology Guide", group: "education", href: "/biology-guide/", text: "Learn biology from scratch, practise it, and use it: cells, energy, genes, evolution, bodies and ecology." },
	{ name: "Canada Guide", group: "education", href: "/canada-guide/", text: "Learn about Canada from scratch, practise it, and look things up: the land, the people, the history, and how it’s run." },
	{ name: "Chemistry Guide", group: "education", href: "/chemistry-guide/", text: "Learn chemistry from scratch, practise it, and use it: weighing a formula, balancing a reaction, pH, solutions and gases." },
	{ name: "Commodity Guide", group: "education", href: "/commodity-guide/", text: "What gets mined and why: how it’s dug up, refined, priced and sold, and what a mine really gets paid. Lessons, practice, and 37 commodities to look up." },
	{ name: "Computer Science Guide", group: "education", href: "/cs-guide/", text: "Learn computer science from scratch, practise it, and use it: binary, gates, code, sorting, the internet, secrets and AI." },
	{ name: "Deposit Guide", group: "education", href: "/deposit-guide/", text: "How ore deposits form, what each kind looks like, and where each metal comes from. Lessons, practice, and pages to look things up." },
	{ name: "Geochemistry Guide", group: "education", href: "/geochemistry-guide/", text: "Learn geochemistry from scratch, practise it, and use it: drill intercepts, spider plots, alteration, lab checks and more." },
	{ name: "Geology Guide", group: "education", href: "/geology-guide/", text: "Learn geology from scratch, practise it, and use it: plates, rocks, deep time, maps, and what’s under Saskatchewan. A good place to start." },
	{ name: "Geomorphology Guide", group: "education", href: "/geomorphology-guide/", text: "Learn why land looks the way it does, practise it, and use it: slopes, rivers, wind, coasts, ice, and reading maps and lidar." },
	{ name: "Geophysics Guide", group: "education", href: "/geophysics-guide/", text: "Learn geophysics from scratch, practise it, and use it: picking a survey, magnetics, gravity, seismic, well logs and lag." },
	{ name: "Glacial Guide", group: "education", href: "/glacial-guide/", text: "Teaches you to read glacial deposits: till, outwash, lake beds and more. What to look at, what each clue means, how to write it up, and cases to practise on." },
	{ name: "History Guide", group: "education", href: "/history-guide/", text: "Learn world history from scratch, practise it, and use it: how we know, the long view, empires, revolutions and wars." },
	{ name: "Library", group: "education", href: "/library/", text: "Books and poems worth keeping, easy to read, with notes and a random passage." },
	{ name: "Logic Guide", group: "education", href: "/logic-guide/", text: "Learn logic from scratch, practise it, and use it: arguments, truth tables, proofs, fallacies and weighing evidence." },
	{ name: "Math Guide", group: "education", href: "/math-guide/", text: "Learn math from scratch, practise it, and use it: percents, equations, triangles, statistics, calculus and linear algebra." },
	{ name: "Mineralogy Guide", group: "education", href: "/mineralogy-guide/", text: "Learn mineralogy, crystallography and optical mineralogy from scratch, practise them, and use them: silicates and clays, X-ray lines, thin sections and formulas." },
	{ name: "Philosophy Guide", group: "education", href: "/philosophy-guide/", text: "Learn philosophy from scratch, practise it, and use it: knowing, minds, free will, right and wrong, and how to live." },
	{ name: "Physics Guide", group: "education", href: "/physics-guide/", text: "Learn physics from scratch, practise it, and use it: motion, slopes, pressure, waves, light, circuits and half-lives." },
	{ name: "Political Science Guide", group: "education", href: "/political-science-guide/", text: "Learn political science from scratch, practise it, and use it: power, ideologies, voting systems, polls, coalitions and games." },
	{ name: "Structure Guide", group: "education", href: "/structure-guide/", text: "Learn structural geology from scratch, practise it, and use it: stereonets, core angles, true thickness and more." },

	// Personal
	{ name: "Contacts Organizer", group: "personal", href: "/contacts-organizer/", text: "Keeps your contacts in groups you choose, with vCard files in and out." },
	{ name: "Dischorus", group: "personal", href: "https://dischorus.com", icon: "/projects/assets/svg/dischorus.svg", newTab: true, text: "My blog." },
	{ name: "Journal", group: "personal", href: "/journal/", text: "A line or two a day." },
	{ name: "Playlists", group: "personal", href: "/playlists/", icon: "/projects/assets/svg/playlists.svg", text: "My playlists, with links to listen on Apple Music, Spotify and YouTube." },
	{ name: "Reading Tracker", group: "personal", href: "/reading-tracker/", text: "What you're reading, what's up next, and what you've read, with covers and ratings." },
	{ name: "Spending Tracker", group: "personal", href: "/spending-tracker/", text: "Records what you spend each day, with daily, monthly and yearly totals." },
	{ name: "Subscription Tracker", group: "personal", href: "/subscription-tracker/", text: "Keeps track of your subscriptions and when they renew, and adds each renewal to your spending." },
	{ name: "Weight Tracker", group: "personal", href: "/weight-tracker/", text: "Tracks your weight, BMI and goal." },
	{ name: "Workout Tracker", group: "personal", href: "/workout-tracker/", text: "Logs workouts and charts your progress." },

	// Tools
	{ name: "Date Calculator", group: "tools", href: "/date-calculator/", text: "Counts the days between dates, adds or takes away time, and counts down." },
	{ name: "Link Cleaner", group: "tools", href: "/link-cleaner/", text: "Takes the tracking out of links before you share them." },
	{ name: "Password Generator", group: "tools", href: "/password-generator/", text: "Makes passwords from random words. Runs entirely on your device." },
	{ name: "QR Code Maker", group: "tools", href: "/qr-code-maker/", text: "Makes codes for links, Wi-Fi, contacts and more, as SVG or PNG." },
	{ name: "Text Cleaner", group: "tools", href: "/text-cleaner/", text: "Trims, changes case, sorts lists, and finds and replaces." },
	{ name: "Text Compare", group: "tools", href: "/text-compare/", text: "Shows what changed between two versions of some text." },
	{ name: "Unit Converter", group: "tools", href: "/unit-converter/", text: "Converts everyday units, and the ones used on a well site." },

	// Work
	{ name: "Certificate Tracker", group: "work", href: "/certificate-tracker/", text: "Keeps certificates and tickets in one place, and shows what expires next." },
	{ name: "Coordinate Converter", group: "work", href: "/coordinate-converter/", text: "Converts between LSD, latitude/longitude and UTM, with map links." },
	{ name: "CPD Tracker", group: "work", href: "/cpd-tracker/", text: "Logs APEGS continuing professional development, tracks banked credits, and prints a year's record." },
	{ name: "Mineral Identifier", group: "work", href: "/mineral-identifier/", text: "For hand samples and core. Pick what you see, and it narrows down which mineral it is, how to be sure, and what to test next." },
	{ name: "Resume", group: "work", href: "/resume/", icon: "/projects/assets/svg/resume.svg", text: "My work history in geology." },
	{ name: "Rock Classifier", group: "work", href: "/rock-classifier/", text: "Names a rock from its minerals or its chemistry, with the chart, a description and the names it could nearly be." },

	// Archive
	{ name: "PDF Toolkit", group: "archive", href: "/pdf-toolkit/", text: "Merges, splits, reorders, turns and removes the pages of PDFs, and unlocks them." },
	{ name: "Photo Cleaner", group: "archive", href: "/photo-cleaner/", text: "Shrinks photos, turns HEIC into JPG, and takes out hidden details like location." },
];


// ── Nothing below needs editing (except to add an icon) ──────────

(function () {
	const icons = {
		'user': '<svg class="fa fa-user" viewBox="0 0 448 512" aria-hidden="true"><path d="M224 256Q278 255 314 219Q351 182 352 128Q351 74 314 37Q278 1 224 0Q170 1 133 37Q97 74 96 128Q97 182 133 219Q170 255 224 256ZM178 304Q103 306 52 357Q2 407 0 482Q1 495 9 503Q17 512 30 512H418Q431 512 439 503Q448 495 448 482Q446 407 395 357Q345 306 270 304H178Z"/></svg>',
		'graduation-cap': '<svg class="fa fa-graduation-cap" viewBox="0 0 640 512" aria-hidden="true"><path d="M320 40Q328 40 335 43L624 151Q640 158 640 172Q640 186 624 193L335 301Q328 304 320 304Q312 304 305 301L16 193Q0 186 0 172Q0 158 16 151L305 43Q312 40 320 40ZM128 270L294 332Q320 341 346 332L512 270V384Q512 416 450 440Q392 464 320 464Q248 464 190 440Q128 416 128 384ZM584 236L616 224V400Q616 416 600 416Q584 416 584 400Z"/></svg>',
		'briefcase': '<svg class="fa fa-briefcase" viewBox="0 0 512 512" aria-hidden="true"><path d="M184 48H328Q335 49 336 56V96H176V56Q177 49 184 48ZM128 56V96H64Q37 97 19 115Q1 133 0 160V256H512V160Q511 133 493 115Q475 97 448 96H384V56Q383 33 367 17Q351 1 328 0H184Q161 1 145 17Q129 33 128 56ZM512 288H320V320Q319 335 304 336H208Q193 335 192 320V288H0V416Q1 443 19 461Q37 479 64 480H448Q475 479 493 461Q511 443 512 416V288Z"/></svg>',
		'wrench': '<svg class="fa fa-wrench" viewBox="0 0 512 512" aria-hidden="true"><path d="M352 320Q420 318 465 273Q510 228 512 160Q512 137 506 116Q503 108 495 106Q488 105 482 111L405 187Q400 192 393 192H336Q321 191 320 176V119Q320 112 325 107L402 30Q407 24 406 17Q404 9 396 6Q375 0 352 0Q284 2 239 47Q194 92 192 160Q192 189 202 215L20 396Q0 416 0 444Q1 473 20 492Q39 511 68 512Q96 512 116 492L298 311Q323 320 352 320ZM80 408Q102 410 104 432Q102 454 80 456Q58 454 56 432Q58 410 80 408Z"/></svg>',
		'box-archive': '<svg class="fa fa-box-archive" viewBox="0 0 512 512" aria-hidden="true"><path d="M32 32H480Q512 32 512 64V96Q512 128 480 128H32Q0 128 0 96V64Q0 32 32 32ZM32 160H480V416Q480 480 416 480H96Q32 480 32 416V160ZM176 224Q160 224 160 240Q160 256 176 256H336Q352 256 352 240Q352 224 336 224Z"/></svg>',
	};
	const backArrow = '<svg class="fa fa-chevron-left" viewBox="0 0 320 512" aria-hidden="true"><path d="M9 233Q0 243 0 256Q0 269 9 279L201 471Q211 480 224 480Q237 480 247 471Q256 461 256 448Q256 435 247 425L77 256L247 87Q256 77 256 64Q256 51 247 41Q237 32 224 32Q211 32 201 41L9 233Z"/></svg>';

	const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

	const page = document.getElementById('projects');
	if (!page) return;

	const inGroup = id => projects.filter(project => project.group === id);

	// ?p=work shows that group. No ?p=, or one that isn't a group, shows them all.
	const id = new URLSearchParams(location.search).get('p');
	const group = groups.find(g => g.id === id);

	if (group) {
		document.title = `${group.title} • Projects • Michael Raiwet`;
		document.body.className = 'wide-page-body';
		page.className = 'wide-page';
		page.innerHTML = `
			<a class="back-link" href="/projects/">${backArrow}All projects</a>
			<h1>${esc(group.title)}</h1>
			<p class="lede">${esc(group.text)}</p>
			${inGroup(group.id)
				.sort((a, b) => a.name.localeCompare(b.name, 'en'))
				.map(project => `
					<section class="project">
						<img src="${esc(project.icon || project.href + 'assets/svg/icon.svg')}" alt="" width="52" height="52">
						<div>
							<h2><a href="${esc(project.href)}"${project.newTab ? ' target="_blank" rel="noopener"' : ''}>${esc(project.name)}</a></h2>
							<p>${esc(project.text)}</p>
						</div>
					</section>`)
				.join('')}`;
	} else {
		page.innerHTML = `
			<h1>Projects</h1>
			<p class="lede">Things I've made, for work and for everyone.</p>
			${groups
				.filter(g => inGroup(g.id).length)
				.map(g => `
					<section>
						<h2><a href="/projects/?p=${encodeURIComponent(g.id)}">${icons[g.icon] || ''}${esc(g.title)}</a></h2>
						<p>${esc(g.text)}</p>
					</section>`)
				.join('')}`;
	}
})();
