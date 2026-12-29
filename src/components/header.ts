import { track } from '../lib/track';
// Same order as gen.pro's own header: the stored token first, then the cookie session.
const API = 'https://api.gen.pro/v1';
const signedIn = async () => {
	const token = localStorage.getItem('auth_jwt');
	if (token) {
		const legacy = await fetch(`${API}/session`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).then((r) => (r.ok ? r.json() : null), () => null);
		if (legacy?.user_id) return true;
	}
	const response = await fetch(`${API}/gendynamic/session`, { credentials: 'include' });
	return response.ok && (await response.json()).authenticated === true;
};
// A failed check keeps what the hint painted; only a clear answer changes the header.
if (location.hostname === 'gen.pro') signedIn().then((yes) => document.documentElement.toggleAttribute('data-signed-in', yes), () => {});
document.querySelectorAll<HTMLElement>('[data-track]').forEach((link) => link.addEventListener('click', () => track(link.dataset.track!, { cta_location: 'header' })));
