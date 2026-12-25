// A month as a heat map: darker for more, and tapping a day shows what's in it (tap again to close).
// Load it after tracker.js:
//   <script src="/projects/assets/js/2026-12-25-2/calendar.js"></script>
//
//   const calendar = Tracker.monthCalendar({
//     month(from, to)   the month's days and total: { days: { '2026-12-22': { amount, about, title, className } }, total }
//                       about is read out for the day; title shows when you point at it
//     details(date)     what to show under the calendar for the day you tapped
//     dayName           how to write a date (niceDate if you don't say)
//     week: format      adds a column on a computer with each week's total, written with format
//   });
//   calendar.draw()     whenever something changes
//
// The page has #calendar, #calendar-title, #calendar-total, #calendar-previous, #calendar-next and
// #calendar-day. The look is in tool.css.
(function () {
	'use strict';
	const { $, el, today, niceDate, monthName } = window.Tracker;

	function monthCalendar({ month, details, dayName = niceDate, week }) {
		let showing = today().slice(0, 7), picked = '';
		const dateOf = day => `${showing}-${String(day).padStart(2, '0')}`;
		const blank = () => el('span', { className: 'day blank' });

		function draw() {
			const [year, number] = showing.split('-').map(Number), last = new Date(year, number, 0).getDate(), before = new Date(year, number - 1, 1).getDay();
			const { days, total } = month(dateOf(1), dateOf(last)), most = Math.max(0, ...Object.values(days).map(day => day.amount));
			const cells = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(name => el('span', { className: 'weekday', textContent: name }));
			if (week) cells.push(el('span', { className: 'weekday week-total', textContent: 'Week' }));
			let weekAmount = 0;
			const endWeek = () => { if (week) cells.push(el('span', { className: 'week-total', textContent: weekAmount ? week(weekAmount) : '' })); weekAmount = 0; };
			for (let i = 0; i < before; i++) cells.push(blank());
			for (let i = 1; i <= last; i++) {
				const date = dateOf(i), day = days[date] || { amount: 0 };
				const heat = day.amount ? Math.round(12 + 58 * Math.sqrt(day.amount / most)) : 0;  // square root, so small days still show
				const button = el('button', {
					type: 'button', title: day.title || '',
					className: ['day', date === today() && 'today', date === picked && 'picked', heat > 45 && 'hot', day.className].filter(Boolean).join(' '),
					onclick: () => { picked = picked === date ? '' : date; draw(); },
				}, el('span', { className: 'day-number', textContent: i }));
				button.style.setProperty('--heat', heat + '%');
				button.setAttribute('aria-label', `${dayName(date)}: ${day.about || 'nothing'}`);
				cells.push(button);
				weekAmount += day.amount;
				if ((before + i) % 7 === 0) endWeek();
			}
			const over = (before + last) % 7;
			if (over) { for (let i = over; i < 7; i++) cells.push(blank()); endWeek(); }
			$('calendar').replaceChildren(...cells);
			$('calendar-title').textContent = monthName(showing);
			$('calendar-total').textContent = total;
			$('calendar-day').replaceChildren(...(picked.startsWith(showing) ? details(picked) : []));
		}
		const move = by => { const [year, number] = showing.split('-').map(Number); showing = new Date(year, number - 1 + by, 15).toLocaleDateString('en-CA').slice(0, 7); draw(); };
		$('calendar-previous').addEventListener('click', () => move(-1));
		$('calendar-next').addEventListener('click', () => move(1));
		return { draw };
	}

	window.Tracker.monthCalendar = monthCalendar;
})();
