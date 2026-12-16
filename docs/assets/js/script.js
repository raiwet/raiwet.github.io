// Share button: opens the phone's share sheet, or copies the link where
// sharing isn't supported (most desktop browsers).
const shareData = {
	title: 'Michael Raiwet',
	url: 'https://raiwet.ca'
};

const shareButton = document.querySelector('.share-button');

if (shareButton) {
	shareButton.addEventListener('click', async () => {
		try {
			if (navigator.share) {
				await navigator.share(shareData);
			} else {
				await navigator.clipboard.writeText(shareData.url);
				shareButton.lastChild.textContent = 'Link copied';
			}
		} catch (err) {
			// Share sheet was closed without sharing: nothing to do.
		}
	});
}
