import { track } from '../../lib/track';
// Code tabs and copy buttons. The chosen language follows the reader across pages.
const key = 'gen-docs-lang';
const select = (panel: Element, label: string) => {
	if (!panel.querySelector(`[data-tab="${CSS.escape(label)}"]`)) return;
	panel.querySelectorAll<HTMLElement>('[data-tab]').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === label)));
	panel.querySelectorAll<HTMLElement>('[data-tabpanel]').forEach((p) => (p.hidden = p.dataset.tabpanel !== label));
};
document.querySelectorAll<HTMLElement>('[data-panel]').forEach((panel) => {
	const saved = panel.dataset.group && localStorage.getItem(key);
	if (saved) select(panel, saved);
	panel.addEventListener('click', async (event) => {
		const button = (event.target as HTMLElement).closest('button');
		if (button?.dataset.tab) {
			if (!panel.dataset.group) return select(panel, button.dataset.tab);
			localStorage.setItem(key, button.dataset.tab);
			document.querySelectorAll(`[data-group="${panel.dataset.group}"]`).forEach((other) => select(other, button.dataset.tab!));
		}
		if (button?.hasAttribute('data-copy')) {
			await navigator.clipboard.writeText([...panel.querySelectorAll('[data-tabpanel]:not([hidden]) code')].map((c) => c.textContent).join('\n'));
			button.setAttribute('aria-label', 'Copied');
			button.classList.add('done');
			track('docs_copy_code', { language: panel.querySelector<HTMLElement>('[data-tab][aria-selected="true"]')?.dataset.tab ?? '' });
			setTimeout(() => { button.setAttribute('aria-label', 'Copy code'); button.classList.remove('done'); }, 1500);
		}
	});
});
