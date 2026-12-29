// Inlined in <head>, before paint. Runs only on gen.pro, so previews never report.
(function () {
	// The app's own signed-in hint picks the header before paint; header.ts then checks the real session.
	try {
		if (localStorage.getItem('gen_signed_in') === '1' || localStorage.getItem('auth_jwt') || localStorage.getItem('auth_api_key')) document.documentElement.dataset.signedIn = '';
	} catch (e) { /* storage blocked: the session check decides */ }
	if (location.hostname !== 'gen.pro') return;
	// GA4 and otag, as on every gen.pro page. otag copies every gtag call: never send an event to both.
	window.dataLayer = window.dataLayer || [];
	window.gtag = function () { window.dataLayer.push(arguments); };
	gtag('js', new Date());
	gtag('config', 'G-Z6K69S2ZHP');
	['https://www.googletagmanager.com/gtag/js?id=G-Z6K69S2ZHP', '/_e/script.js'].forEach(function (src) {
		var script = document.createElement('script');
		script.src = src;
		script.async = src[0] === 'h';
		document.head.appendChild(script);
	});
})();
