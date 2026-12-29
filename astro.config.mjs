// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import redirects from './src/lib/redirects.json' with { type: 'json' };
import { BASE, at, rehypeBase } from './src/lib/base.mjs';
import { readFileSync } from 'node:fs';
import { rehypeWords } from './src/lib/wording.mjs';
import { apiSidebar, modelsSidebar } from './src/lib/reference.mjs';

// https://astro.build/config
export default defineConfig({
	site: 'https://gen.pro',
	base: BASE,
	trailingSlash: 'always',
	outDir: './dist/docs/api',
	markdown: { rehypePlugins: [rehypeBase, rehypeWords] },
	redirects: {
		// Hand-written copies of what the generated reference now shows.
		...Object.fromEntries(Object.entries(redirects).map(([from, to]) => [from, at(to)])),
		'/guides/claude-code/': at('/guides/mcp/'),
		'/guides/claude-code.md': at('/guides/mcp.md'),
	},
	integrations: [
		starlight({
			title: 'GEN API',
			favicon: '/favicon.png',
			head: [
				{ tag: 'script', content: readFileSync('./src/lib/head.js', 'utf8') },
				{
					tag: 'script',
					content: `if (!localStorage.getItem('starlight-theme')) { localStorage.setItem('starlight-theme', 'dark'); }`,
				},
				{
					tag: 'link',
					attrs: { rel: 'alternate', type: 'text/plain', href: 'https://gen.pro/llms.txt', title: 'Agent discovery (canonical)' },
				},
				{
					tag: 'meta',
					attrs: { name: 'ai-content-declaration', content: 'API documentation for developers. Agent discovery is canonical at https://gen.pro/llms.txt.' },
				},
			],
			tableOfContents: false,
			customCss: ['./.generated/theme.css', './src/styles/custom.css'],
			components: {
				Header: './src/components/Header.astro',
				PageFrame: './src/components/PageFrame.astro',
				Footer: './src/components/Empty.astro',
				PageTitle: './src/components/PageTitle.astro',
				Sidebar: './src/components/Sidebar.astro',
			},
			// Models and API reference come from the Rails contract; only guides are listed by hand.
			sidebar: [
				{
					label: 'Guides',
					items: [
						{ label: 'Get started', items: [
							{ label: 'Build with GEN', slug: '' },
							{ label: 'Quick start', slug: 'guides/quickstart' },
							{ label: 'Authentication', slug: 'guides/authentication' },
							{ label: 'Errors and retries', slug: 'guides/errors' },
						] },
						{ label: 'Connect', items: [
							{ label: 'Connect over MCP', slug: 'guides/mcp' },
							{ label: 'Use with n8n', slug: 'guides/n8n' },
						] },
						{ label: 'Core concepts', items: [
							{ label: 'How GEN works', slug: 'journey' },
							{ label: 'Video editor', slug: 'step-4-edit/anatomy' },
							{ label: 'Edit and generate', slug: 'guides/vidsheet-actions' },
							{ label: 'Creation cards', slug: 'reference/creation-cards' },
							{ label: 'Regenerate', slug: 'step-4-edit/regenerate' },
							{ label: 'Credits', slug: 'step-5-export/credits' },
						] },
						{ label: 'Build', items: [
							{ label: 'Set up an agent', slug: 'step-1-setup/overview' },
							{ label: 'Generate content ideas', slug: 'guides/content-ideas' },
							{ label: 'Refine ideas', slug: 'step-2-ideas/refine' },
							{ label: 'Research', slug: 'step-2-ideas/research' },
							{ label: 'Content preferences', slug: 'step-2-ideas/preferences' },
							{ label: 'Conversations', slug: 'step-2-ideas/conversations' },
							{ label: 'Start from a template', slug: 'step-3-convert/start-from-template' },
							{ label: 'Clone a template', slug: 'step-3-convert/clone-template' },
							{ label: 'Render and download', slug: 'step-5-export/download' },
							{ label: 'Publish to social', slug: 'reference/publishing' },
							{ label: 'Monitor accounts', slug: 'guides/monitoring-quickstart' },
						] },
						{ label: 'Changelog', items: [
							{ label: 'Avatars are characters', slug: 'changelog/2026-10-05-avatars-are-characters' },
							{ label: 'Session refresh and verified writes', slug: 'changelog/2026-09-29-mcp-session-refresh-and-verified-writes' },
							{ label: 'MCP catalog', slug: 'changelog/2026-09-22-mcp-catalog-collapse' },
						] },
					],
				},
				{ label: 'Models', items: modelsSidebar },
				{ label: 'API reference', items: apiSidebar },
			],
		}),
	],
});
