// Turns the two generated contracts into everything the reference needs: nav,
// pages, parameter trees and request samples. No endpoint, model or option is
// named here; add it in Rails and it appears (public/openapi.yaml comes from
// scripts/sync-from-backend.mjs, .generated/models.json from the same run).
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv/dist/2020.js';
import yaml from 'js-yaml';

const root = process.cwd();
const modelsFile = path.join(root, '.generated/models.json');
if (!existsSync(modelsFile)) {
	throw new Error('DOCS_CONTRACT_MISSING .generated/models.json: run `GEN_API_KEY=... npm run sync` first');
}
export const spec = yaml.load(readFileSync(path.join(root, 'public/openapi.yaml'), 'utf8'));
const catalog = JSON.parse(readFileSync(modelsFile, 'utf8'));

const METHODS = ['get', 'post', 'put', 'patch', 'delete'];
export const slugify = (text) =>
	text.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-|-$/g, '');

function resolve(node) {
	let seen = 0;
	while (node?.$ref && seen++ < 20) node = node.$ref.slice(2).split('/').reduce((at, key) => at?.[key], spec);
	return node ?? {};
}

/** Follow refs and fold allOf so a schema reads as one object. */
export function normalize(raw) {
	const schema = resolve(raw);
	if (!schema.allOf) return schema;
	return schema.allOf.map(normalize).reduce(
		(all, part) => ({
			...all, ...part,
			...(all.properties || part.properties ? { properties: { ...all.properties, ...part.properties } } : {}),
			...(all.required || part.required ? { required: [...new Set([...(all.required ?? []), ...(part.required ?? [])])] } : {}),
		}),
		{ ...schema, allOf: undefined },
	);
}

export function typeOf(raw) {
	const schema = normalize(raw);
	const options = schema.oneOf ?? schema.anyOf;
	if (options) {
		// An option that only adds a constraint has no type of its own to show.
		const types = [...new Set([...(schema.type ? [schema.type].flat() : schema.properties ? ['object'] : []), ...options.flatMap((o) => typeOf(o).split(' | '))])].filter((t) => t !== 'any');
		return types.join(' | ') || 'any';
	}
	if ('const' in schema) return typeof schema.const;
	if (schema.type === 'array') return `${typeOf(schema.items ?? {})}[]`;
	if (Array.isArray(schema.type)) return schema.type.join(' | ');
	if (schema.type) return schema.type;
	if (schema.properties) return 'object';
	if (schema.enum) return [...new Set(schema.enum.map((v) => (v === null ? 'null' : typeof v)))].join(' | ');
	return 'any';
}

/** The object whose fields a reader can expand under this one, if any. */
export function childSchema(raw) {
	const schema = normalize(raw);
	if (schema.properties && Object.keys(schema.properties).length) return schema;
	if (schema.type === 'array' && schema.items) return childSchema(schema.items);
	for (const option of schema.oneOf ?? schema.anyOf ?? []) {
		const child = childSchema(option);
		if (child) return child;
	}
	return null;
}

export function sample(raw, name = '', depth = 0) {
	const schema = normalize(raw);
	if (schema.example !== undefined) return schema.example;
	if (schema.examples?.length) return schema.examples[0];
	if (schema.default !== undefined) return schema.default;
	if ('const' in schema) return schema.const;
	if (schema.enum) return schema.enum[0];
	const options = schema.oneOf ?? schema.anyOf;
	if (options) return sample(options.find((o) => normalize(o).type !== 'null') ?? options[0], name, depth);
	const type = Array.isArray(schema.type) ? schema.type.find((t) => t !== 'null') : schema.type;
	if (type === 'array') return depth > 4 ? [] : [sample(schema.items ?? {}, name, depth + 1)];
	if (type === 'object' || schema.properties) {
		if (depth > 4) return {};
		return Object.fromEntries(Object.entries(schema.properties ?? {}).map(([key, value]) => [key, sample(value, key, depth + 1)]));
	}
	if (type === 'integer' || type === 'number') return Math.max(schema.minimum ?? 1, 1);
	if (type === 'boolean') return true;
	if (schema.format === 'date-time') return '2026-01-15T10:30:00Z';
	if (schema.format === 'date') return '2026-01-15';
	if (schema.format === 'uri' || /url$/i.test(name)) return 'https://example.com/file.mp4';
	if (/(^|_)id$/.test(name)) return `YOUR_${name.toUpperCase()}`;
	return 'string';
}

/** A request shows only what must be sent; optional fields are in the table. */
function requestSample(raw) {
	const schema = normalize(raw);
	if (schema.example !== undefined) return schema.example;
	const required = schema.required?.length ? schema.required : Object.keys(schema.properties ?? {}).slice(0, 4);
	return Object.fromEntries(required.map((key) => [key, sample(schema.properties?.[key] ?? {}, key, 1)]));
}

const indent = (text, by) => text.split('\n').join(`\n${by}`);
const python = (value) =>
	JSON.stringify(value, null, 4).replace(/(?<=[:[,]\s*|^\s*)(true|false|null)(?=,?$)/gm, (v) => ({ true: 'True', false: 'False', null: 'None' })[v]);

export function codeSamples({ method, url, body, headers = {} }) {
	const extra = Object.entries(headers);
	const verb = method.toUpperCase();
	const json = body === undefined ? null : JSON.stringify(body, null, 2);
	return [
		{
			label: 'cURL', lang: 'bash',
			code: [
				`curl ${verb === 'GET' ? '' : `-X ${verb} `}"${url}"`,
				`  -H "X-API-Key: $GEN_API_KEY"`,
				...extra.map(([name, value]) => `  -H "${name}: ${value}"`),
				...(json ? ['  -H "Content-Type: application/json"', `  -d '${json.replaceAll("'", "'\\''")}'`] : []),
			].join(' \\\n'),
		},
		{
			label: 'Python', lang: 'python',
			code: `import os\nimport requests\n\nresponse = requests.${method}(\n    "${url}",\n    headers={"X-API-Key": os.environ["GEN_API_KEY"]${extra.map(([name, value]) => `, "${name}": "${value}"`).join('')}},${json ? `\n    json=${indent(python(body), '    ')},` : ''}\n)\nresponse.raise_for_status()\nprint(response.json())`,
		},
		{
			label: 'JavaScript', lang: 'js',
			code: `const response = await fetch("${url}", {\n  method: "${verb}",\n  headers: {\n    "X-API-Key": process.env.GEN_API_KEY,${extra.map(([name, value]) => `\n    "${name}": "${value}",`).join('')}${json ? '\n    "Content-Type": "application/json",' : ''}\n  },${json ? `\n  body: JSON.stringify(${indent(json, '  ')}),` : ''}\n});\n\nif (!response.ok) throw new Error(await response.text());\nconsole.log(await response.json());`,
		},
	];
}

const jsonContent = (node) => Object.entries(resolve(node).content ?? {}).find(([type]) => /json/.test(type))?.[1];

function responsesOf(operation) {
	return Object.entries(operation.responses ?? {}).map(([status, raw]) => {
		const response = resolve(raw);
		const content = jsonContent(response);
		const example = content?.example ?? Object.values(content?.examples ?? {})[0]?.value ?? (content?.schema && sample(content.schema));
		return { status, description: response.description, schema: content?.schema, example };
	});
}

const tagOrder = (spec.tags ?? []).map((tag) => tag.name);
export const operations = Object.entries(spec.paths).flatMap(([route, item]) =>
	METHODS.filter((method) => item[method]).map((method) => {
		const operation = item[method];
		const server = (operation.servers ?? spec.servers)[0].url;
		const parameters = [...(item.parameters ?? []), ...(operation.parameters ?? [])].map(resolve);
		const query = parameters.filter((p) => p.in === 'query' && p.required);
		const bodyContent = operation.requestBody && jsonContent(operation.requestBody);
		const body = bodyContent?.schema && (bodyContent.example ?? requestSample(bodyContent.schema));
		const search = query.map((p) => `${p.name}=${sample(p.schema ?? {}, p.name)}`).join('&');
		const tag = operation.tags?.[0] ?? 'Other';
		return {
			kind: 'operation', tag, method, route, server, parameters, body,
			slug: `${slugify(tag)}/${slugify(operation.operationId)}`,
			title: operation.summary, description: operation.description,
			deprecated: operation.deprecated, bodySchema: bodyContent?.schema,
			responses: responsesOf(operation),
			samples: codeSamples({ method, url: `${server}${route}${search ? `?${search}` : ''}`, body }),
		};
	}),
);

const actions = operations.find((op) => op.method === 'post' && op.route === '/vidsheet/actions');
if (!actions) throw new Error('DOCS_CONTRACT_VALUE_MISSING POST /vidsheet/actions');

const idempotency = actions.parameters.find((p) => p.in === 'header' && p.name === 'Idempotency-Key');
if (!idempotency) throw new Error('DOCS_CONTRACT_VALUE_MISSING POST /vidsheet/actions Idempotency-Key');

const ajv = new Ajv({ strict: false, allErrors: true, validateFormats: false });
const SAMPLE_TEXT = {
	image: 'A ceramic mug on a wooden table, soft morning light',
	video: 'A slow push-in on a ceramic mug as steam rises',
	other: 'Three quick tips for better morning coffee',
};

const isMedia = (node) => Boolean(node.properties?.key && node.properties?.value);
const textInput = (card) => {
	const text = SAMPLE_TEXT[card.type.startsWith('image') ? 'image' : card.type.startsWith('video') ? 'video' : 'other'];
	return { activeMode: 'manual', manual: { text, var: [] } };
};

/** Every reasonable value for an input, simplest first; the schema picks. */
function* candidates(raw, name, card, depth = 0) {
	const node = normalize(raw);
	if ('const' in node) return yield node.const;
	if (node.enum) return yield* node.default != null ? [node.default] : node.enum.filter((v) => v !== null && v !== '');
	if (isMedia(node)) {
		const kinds = node.properties.mediaType?.enum ?? ['image', 'video', 'audio'];
		for (const kind of [...kinds].sort((x, y) => Number(name.toLowerCase().includes(y)) - Number(name.toLowerCase().includes(x)))) {
			yield { key: kind, mediaType: kind, value: '123456' };
		}
		return;
	}
	if (node.properties?.activeMode) return yield textInput(card);
	if (node.type === 'array') {
		for (const item of candidates(node.items ?? {}, name, card, depth + 1)) yield [item];
		return;
	}
	const options = node.oneOf ?? node.anyOf;
	if (options && !node.properties) {
		for (const option of options) yield* candidates(option, name, card, depth);
		return;
	}
	if (node.properties) {
		const keys = Object.keys(node.properties);
		const first = (key) => candidates(node.properties[key], key, card, depth + 1).next().value;
		const pick = (list) => Object.fromEntries(list.map((key) => [key, first(key)]).filter(([, v]) => v !== undefined));
		if (node.required?.length) yield pick(node.required);
		for (const option of node.anyOf ?? node.oneOf ?? []) yield pick([...(node.required ?? []), ...(option.required ?? [])]);
		for (const key of keys) for (const value of candidates(node.properties[key], key, card, depth + 1)) yield { ...pick(node.required ?? []), [key]: value };
		return yield pick(keys);
	}
	if (typeOf(node).includes('number') || typeOf(node).includes('integer') || node.minimum !== undefined) yield* [node.minimum, 5, 10, node.maximum].filter((v) => v !== undefined);
	yield sample(node, name, 1);
	yield* [5, true, 'string'];
}

function validInput(name, schema, card) {
	for (const value of candidates(schema, name, card)) if (ajv.validate(schema, value)) return value;
	throw new Error(`DOCS_EXAMPLE_INVALID ${card.type}.${name}: no candidate satisfies ${JSON.stringify(normalize(schema)).slice(0, 300)}`);
}

/** Some fields are required only for certain choices; add what the schema asks for. */
function completeInputs(inputs, schema, properties, card, depth = 0) {
	if (ajv.validate(schema, inputs)) return inputs;
	if (depth > 4) return null;
	const errors = ajv.errors;
	const missing = errors.filter((e) => e.keyword === 'required' && e.instancePath === '').map((e) => e.params.missingProperty);
	for (const name of new Set(missing)) {
		if (name in inputs || !properties[name]) continue;
		const found = completeInputs({ ...inputs, [name]: validInput(name, properties[name], card) }, schema, properties, card, depth + 1);
		if (found) return found;
	}
	for (const error of errors.filter((e) => e.keyword === 'required' && /^\/\w+$/.test(e.instancePath))) {
		const [field, name] = [error.instancePath.slice(1), error.params.missingProperty];
		const nested = childSchema(properties[field] ?? {})?.properties?.[name];
		if (!nested || !inputs[field] || name in inputs[field]) continue;
		const value = candidates(nested, name, card).next().value;
		const found = completeInputs({ ...inputs, [field]: { ...inputs[field], [name]: value } }, schema, properties, card, depth + 1);
		if (found) return found;
	}
	return null;
}

/** Options and defaults live in the Rails rules table, not in the branch schema. */
function ruleFor(card, model, field) {
	const rules = catalog.rules.filter((rule) => rule.card === card && rule.field === field);
	return rules.find((rule) => rule.model === model) ?? rules.find((rule) => rule.model === null);
}

const invalid = [];
/** `myAvatars · designVoice` reads as `my avatars, design voice`. */
const variantLabel = (text) => text.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replaceAll(' · ', ', ');
export const models = catalog.cards.flatMap((card) =>
	card.branches.map((branch) => {
		const row = catalog.models.find((m) => m.card === card.type && m.model === branch.model);
		if (branch.model && !row) return null;
		const properties = Object.fromEntries(
			Object.entries(branch.schema.properties)
				.filter(([, value]) => !value['x-gen-ui-hidden'])
				.map(([name, value]) => {
					const rule = ruleFor(card.type, branch.model, name);
					return [name, rule?.allowed?.length ? { ...value, type: value.type ?? typeof rule.allowed[0], enum: rule.allowed, default: rule.default ?? undefined } : value];
				}),
		);
		const inputs = Object.fromEntries(
			['model', ...(branch.schema.required ?? [])]
				.filter((name, i, all) => properties[name] && all.indexOf(name) === i)
				.map((name) => [name, name === 'model' && branch.model ? branch.model : validInput(name, properties[name], card)]),
		);
		if (properties.ratio?.default) inputs.ratio = properties.ratio.default;
		// An example Rails would refuse must never be published.
		const complete = completeInputs(inputs, branch.schema, properties, card);
		if (!complete) invalid.push(`${card.type} ${branch.branch_path}: ${ajv.errorsText()} ${JSON.stringify(inputs)}`);
		const conditional = Object.keys(complete ?? {}).filter((name) => !(name in inputs));
		const kind = card.surfaces.includes('cell') ? 'cell' : card.surfaces[0];
		const body = {
			agent_id: 'YOUR_AGENT_ID',
			actions: [{ action: 'generate', target: { kind, vidsheet_id: 'YOUR_VIDSHEET_ID', id: 123 }, card: { type: card.type, inputs: complete } }],
		};
		const variants = card.branches.filter((other) => other.model === branch.model);
		const variant = variants.length > 1 ? Object.entries(branch.selectors).filter(([key]) => key !== 'model').map(([, value]) => value).join(' · ') : '';
		const name = row?.label ?? card.label;
		return {
			kind: 'model', card: card.label, cardType: card.type, model: branch.model, variant,
			title: variant ? `${name} (${variantLabel(variant)})` : name,
			slug: [card.type, branch.model && slugify(branch.model), variant && slugify(variant)].filter(Boolean).join('/'),
			description: catalog.descriptions.find((d) => d.card === card.type && d.model === branch.model)?.description,
			method: 'post', route: actions.route, server: actions.server, body,
			parameters: [{ ...idempotency, required: true, description: 'A new value per request. A retry with the same value returns the original result instead of generating again.' }],
			inputSchema: { type: 'object', properties, required: branch.schema.required }, conditional,
			responses: actions.responses,
			samples: codeSamples({ method: 'post', url: `${actions.server}${actions.route}`, body, headers: { 'Idempotency-Key': 'YOUR_UNIQUE_KEY' } }),
		};
	}).filter(Boolean),
).filter((page) => page.body.actions[0].target.kind !== 'global_value');
if (invalid.length) throw new Error(`DOCS_EXAMPLE_INVALID\n${invalid.join('\n')}`);

const groupBy = (list, key) => list.reduce((map, item) => map.set(key(item), [...(map.get(key(item)) ?? []), item]), new Map());

export const modelsSidebar = [...groupBy(models, (m) => m.card)].map(([label, pages]) => pages.length === 1 ? { label, link: `/models/${pages[0].slug}/` } : ({
	label, collapsed: pages[0].cardType !== 'image-from-text',
	items: pages.map((page) => ({ label: page.title, link: `/models/${page.slug}/` })),
}));

export const apiSidebar = [...groupBy(operations, (op) => op.tag)]
	.sort(([a], [b]) => (tagOrder.indexOf(a) + 1 || 99) - (tagOrder.indexOf(b) + 1 || 99))
	.map(([label, ops], i) => ({
		label, collapsed: i > 1,
		items: ops.map((op) => ({
			label: op.title, link: `/api/${op.slug}/`,
			badge: { text: op.method === 'delete' ? 'DEL' : op.method.toUpperCase(), class: `verb verb-${op.method}` },
		})),
	}));
