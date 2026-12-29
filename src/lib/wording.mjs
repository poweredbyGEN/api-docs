// Readers know it as the video editor. Endpoint paths and field names keep their real spelling,
// so this touches prose only: never code, never URLs.
const RULES = [
	[/\b(an?|the|your|this|that|each|every|one|new|existing|existed|same|whole|entire|source|parent|target|current|another) (?:vid)?sheet\b(?! (?:editor|action))/gi, '$1 video'],
	[/\bVidsheet actions?\b/g, 'video editor actions'], [/\bVidsheets\b/g, 'videos'], [/\bvidsheets\b/g, 'videos'],
	[/\bVidsheet\b/g, 'video editor'], [/\bvidsheet\b/g, 'video editor'],
];
export const words = (text) => {
	if (typeof text !== 'string') return text;
	const out = text.split(/(`[^`]*`|\S*[/_]\S*)/).map((part, i) => (i % 2 ? part : RULES.reduce((t, [from, to]) => t.replace(from, to), part))).join('');
	return /^[A-Z]/.test(text) ? out.replace(/^[a-z]/, (c) => c.toUpperCase()) : out;
};
export const rehypeWords = () => (tree) => {
	const visit = (node) => {
		if (['code', 'pre'].includes(node.tagName) || ['code', 'pre'].includes(node.name)) return;
		if (node.type === 'text') node.value = words(node.value);
		for (const a of node.attributes ?? []) if (['title', 'description', 'label'].includes(a.name)) a.value = words(a.value);
		node.children?.forEach(visit);
	};
	visit(tree);
};
