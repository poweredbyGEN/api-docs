import './panels.ts';
import { track } from '../../lib/track';
// Creation card or direct call. "#direct" opens the second one, so it can be linked.
const pick = (id: string) => document.querySelectorAll<HTMLElement>('[data-way]').forEach((way) => (way.hidden = way.dataset.way !== id));
if (location.hash === '#direct' && document.querySelector('[data-way="direct"]')) pick('direct');
document.querySelectorAll<HTMLElement>('[data-way-pick]').forEach((button) => button.addEventListener('click', () => {
	const id = button.dataset.wayPick!;
	pick(id);
	track('docs_way_select', { way: id });
	history.replaceState(null, '', id === 'direct' ? '#direct' : location.pathname);
	document.querySelector<HTMLElement>(`[data-way="${id}"] [data-way-pick="${id}"]`)!.focus();
}));
document.querySelectorAll<HTMLElement>('[data-copy-page]').forEach((button) => button.addEventListener('click', async () => {
	const way = button.closest<HTMLElement>('[data-way]')!;
	const text = [way.querySelector<HTMLElement>('.way-main')!.innerText, ...[...way.querySelectorAll('[data-tabpanel]:not([hidden]) code')].map((c) => c.textContent)].join('\n\n');
	await navigator.clipboard.writeText(text);
	track('docs_copy_page');
	const label = button.querySelector('span:last-child')!;
	label.textContent = 'Copied';
	setTimeout(() => (label.textContent = 'Copy page'), 1500);
}));
