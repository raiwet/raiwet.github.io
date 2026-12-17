// The Contact page's "Copy address" button: copies the email address and
// says so for a moment.
(function () {
	const button = document.getElementById('copy-email');
	if (!button) return;
	const label = button.textContent;
	button.addEventListener('click', async () => {
		try {
			await navigator.clipboard.writeText(document.getElementById('email-address').textContent.trim());
			button.textContent = 'Copied';
		} catch (err) {
			button.textContent = 'Couldn’t copy';
		}
		setTimeout(() => { button.textContent = label; }, 1800);
	});
})();
