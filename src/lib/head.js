// Inlined in <head>, before paint. Runs only on gen.pro, so previews never report.
(function () {
	// The app's own signed-in hint picks the header before paint; header.ts then checks the real session.
	try {
		if (localStorage.getItem('gen_signed_in') === '1' || localStorage.getItem('auth_jwt') || localStorage.getItem('auth_api_key')) document.documentElement.dataset.signedIn = '';
	} catch (e) { /* storage blocked: the session check decides */ }
	// gen.pro and the app share one theme choice in this cookie; dark until someone picks light. Starlight reads its own key next.
	var root = document.documentElement;
	var chosen = function () {
		var cookie = document.cookie.match(/(?:^|; )gen-theme=(light|dark)(?:;|$)/);
		try { return (cookie && cookie[1]) || (/^(light|dark)$/.exec(localStorage.getItem('gen-theme')) || [])[1] || 'dark'; } catch (e) { return cookie ? cookie[1] : 'dark'; }
	};
	var follow = function () {
		var theme = chosen();
		try { localStorage.setItem('starlight-theme', theme); } catch (e) { /* storage blocked: the attribute below still shows it */ }
		root.dataset.theme = theme;
		document.querySelectorAll('starlight-theme-select select').forEach(function (select) { select.value = theme; });
	};
	follow();
	document.addEventListener('DOMContentLoaded', follow);
	// Coming back after changing it in the app or on another gen.pro page.
	window.addEventListener('pageshow', follow);
	document.addEventListener('visibilitychange', function () { if (!document.hidden) follow(); });
	// A choice made here is the choice everywhere. The cookie holds light or dark, so "auto" saves what it shows now.
	document.addEventListener('change', function (event) {
		if (!event.target.closest || !event.target.closest('starlight-theme-select')) return;
		var picked = event.target.value;
		if (picked !== 'light' && picked !== 'dark') picked = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
		var where = /(^|\.)gen\.pro$/.test(location.hostname) ? '; Domain=gen.pro; Secure' : '';
		['gen-theme', 'gen-theme-resolved'].forEach(function (name) { document.cookie = name + '=' + picked + '; Path=/; Max-Age=31536000; SameSite=Lax' + where; });
		try { localStorage.setItem('gen-theme', picked); } catch (e) { /* the cookie is enough */ }
		follow();
	});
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
