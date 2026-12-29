import { words } from '../../lib/wording.mjs';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
const processor = await createMarkdownProcessor({ syntaxHighlight: false });
const cache = new Map();
/** Spec descriptions are Markdown; render once per distinct text. */
export async function marked(text) {
	if (!cache.has(text)) cache.set(text, (await processor.render(words(text))).code);
	return cache.get(text);
}
