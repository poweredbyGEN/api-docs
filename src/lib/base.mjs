// The site lives at gen.pro/docs/api. Pages write links from the site root ("/models/"); this adds the base once.
export const BASE = '/docs/api';
export const at = (href) => (/^\/(?!\/)/.test(href) && !href.startsWith(`${BASE}/`) ? BASE + href : href);
/** The same rule for links written in Markdown and MDX. */
export const rehypeBase = () => (tree) => {
	const visit = (node) => {
		for (const key of ['href', 'src']) if (typeof node.properties?.[key] === 'string') node.properties[key] = at(node.properties[key]);
		for (const attribute of node.attributes ?? []) if (['href', 'src'].includes(attribute.name) && typeof attribute.value === 'string') attribute.value = at(attribute.value);
		node.children?.forEach(visit);
	};
	visit(tree);
};
