// The built site must be whole: every internal link resolves, search has its files, no page is unstyled.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import { exposed } from './lib/private.mjs';
const root = path.resolve('dist');
const files = readdirSync(root, { recursive: true }).filter((file) => file.endsWith('.html'));
const bad = new Set();
for (const file of ['docs/api/pagefind/pagefind.js', 'docs/api/openapi.yaml', 'docs/api/contract.json']) {
	if (!existsSync(path.join(root, file)) || statSync(path.join(root, file)).size < 100) bad.add(`EMPTY ${file}`);
}
for (const file of files) {
	const html = readFileSync(path.join(root, file), 'utf8');
	for (const leak of exposed({ pages: { [file]: html } })) bad.add(`PRIVATE ${leak}`);
	for (const [, href] of html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
		if (href.startsWith('//')) continue;
		const target = path.join(root, decodeURI(href));
		if (!href.startsWith('/docs/api/') || !(existsSync(target) && (statSync(target).isFile() || existsSync(path.join(target, 'index.html'))))) bad.add(`${href} (in ${file})`);
	}
	const text = html.replace(/<(code|pre|textarea|script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ');
	if (/\bvidsheets?\b(?![_/-])/i.test(text.replace(/\S*[_/]\S*/g, ' '))) bad.add(`WORDING ${file}: ${text.match(/.{0,30}\bvidsheets?\b.{0,20}/i)?.[0].replace(/\s+/g, ' ')}`);
}
const published = existsSync(path.join(root, 'docs/api/openapi.yaml')) ? readFileSync(path.join(root, 'docs/api/openapi.yaml'), 'utf8') : '';
const spec = yaml.load(published) ?? {};
for (const [, ref] of published.matchAll(/["']#\/([\w/]+)["']/g)) if (!ref.split('/').reduce((value, name) => value?.[name], spec)) bad.add(`BROKEN REF ${ref}`);
for (const leak of exposed({ specs: { 'openapi.yaml': spec }, pages: { 'openapi.yaml': published } })) bad.add(`PRIVATE ${leak}`);
if (published.includes('x-schema-status: missing')) bad.add('an operation has no schema');
if (files.length < 200) bad.add(`only ${files.length} pages`);
if (bad.size) { console.error(`DOCS_DIST_INVALID ${bad.size}\n${[...bad].slice(0, 25).join('\n')}`); process.exit(1); }
console.log(`${files.length} pages, links, schemas, search and wording OK`);
