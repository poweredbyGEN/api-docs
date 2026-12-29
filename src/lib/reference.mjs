// Turns the two generated contracts into everything the reference needs: nav,
// pages, parameter trees and request samples. No endpoint, model or option is
// named here; add it in Rails and it appears (public/openapi.yaml comes from
// scripts/sync-from-backend.mjs, .generated/models.json from the same run).
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv/dist/2020.js';
import yaml from 'js-yaml';
import { words } from './wording.mjs';

const root = process.cwd();
const modelsFile = path.join(root, '.generated/models.json');
if (!existsSync(modelsFile)) {
	throw new Error('DOCS_CONTRACT_MISSING .generated/models.json: run `GEN_API_KEY=... npm run sync` first');
}
export const spec = yaml.load(readFileSync(path.join(root, 'public/openapi.yaml'), 'utf8'));
const catalog = JSON.parse(readFileSync(modelsFile, 'utf8'));

const functions = JSON.parse(readFileSync(path.join(root, '.generated/functions.json'), 'utf8'));
const jobSpecs = JSON.parse(readFileSync(path.join(root, '.generated/user-job-enums.json'), 'utf8')).user_jobs;
const functionCopy = JSON.parse(readFileSync(path.join(root, 'scripts/function-copy.json'), 'utf8'));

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
	if (name === 'style') return 'lo-fi jazz, mellow';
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

/** `empty`: the call answers 204, so there is no JSON to read. */
export function codeSamples({ method, url, body, headers = {}, empty = false }) {
	const extra = Object.entries(headers);
	const verb = method.toUpperCase();
	const json = body === undefined ? null : JSON.stringify(body, null, 2);
	return [
		{
			label: 'cURL', lang: 'bash',
			// The body is coloured as JSON; copying joins the two parts back into one command.
			...((parts) => ({ code: parts.map((part) => part.code).join('\n'), parts }))([
				{
					lang: 'bash',
					code: [
						...(verb === 'GET' ? [`curl "${url}"`] : [`curl -X ${verb}`, `  "${url}"`]),
						`  -H "X-API-Key: $GEN_API_KEY"`,
						...extra.map(([name, value]) => `  -H "${name}: ${value}"`),
						...(json ? ['  -H "Content-Type: application/json"', "  -d '"] : []),
					].join(' \\\n'),
				},
				...(json ? [{ lang: 'json', code: `${json.replaceAll("'", "'\\''")}'` }] : []),
			]),
		},
		{
			label: 'Python', lang: 'python',
			code: `import os\nimport requests\n\nresponse = requests.${method}(\n    "${url}",\n    headers={"X-API-Key": os.environ["GEN_API_KEY"]${extra.map(([name, value]) => `, "${name}": "${value}"`).join('')}},${json ? `\n    json=${indent(python(body), '    ')},` : ''}\n)\nresponse.raise_for_status()${empty ? '' : '\nprint(response.json())'}`,
		},
		{
			label: 'JavaScript', lang: 'js',
			code: `const response = await fetch("${url}", {\n  method: "${verb}",\n  headers: {\n    "X-API-Key": process.env.GEN_API_KEY,${extra.map(([name, value]) => `\n    "${name}": "${value}",`).join('')}${json ? '\n    "Content-Type": "application/json",' : ''}\n  },${json ? `\n  body: JSON.stringify(${indent(json, '  ')}),` : ''}\n});\n\nif (!response.ok) throw new Error(await response.text());${empty ? '' : '\nconsole.log(await response.json());'}`,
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
		const answers = responsesOf(operation);
		const empty = !answers.some((r) => r.status.startsWith('2') && r.schema);
		const headers = Object.fromEntries(parameters.filter((p) => p.in === 'header' && p.required).map((p) => [p.name, p.name === 'Idempotency-Key' ? 'YOUR_UNIQUE_KEY' : sample(p.schema ?? {}, p.name)]));
		return {
			kind: 'operation', tag, method, route, server, parameters, body,
			slug: `${slugify(tag)}/${slugify(operation.operationId)}`,
			title: words(operation.summary), description: operation.description,
			deprecated: operation.deprecated, bodySchema: bodyContent?.schema,
			responses: answers,
			samples: codeSamples({ method, url: `${server}${route}${search ? `?${search}` : ''}`, body, headers, empty }),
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
function mergeVariants(variants) {
	const all = {};
	for (const { schema } of variants) for (const [name, value] of Object.entries(schema.properties)) {
		const seen = all[name];
		if (!seen) all[name] = value;
		else if ('const' in value && ('const' in seen || seen.enum)) {
			const { const: first, ...rest } = seen;
			all[name] = { ...rest, enum: [...new Set([...(seen.enum ?? [first]), value.const])] };
		}
	}
	return all;
}
// Wording from the design for inputs Rails sends without a description.
const FIELD_COPY = {
	model: 'The model to run.', prompt: 'What to make.', ratio: 'The shape of the result.', duration: 'Length in seconds.',
	images: 'Reference images. Use the ID of a file you own, or a GEN media URL.', outputResolution: 'The resolution of the result.',
	autoGenerate: 'Run this card automatically when its inputs are ready.', nativeAudio: 'Let the model make sound with the video.', removeBackground: 'Remove the background from the result.',
	removeSilence: 'Cut the silent parts.', enhanceVoice: 'Make the voice clearer.', script: 'What to say.', voice: 'The voice to use.',
	syncOutputAspectRatio: 'Also change the video in the same row to this shape. Set to false to keep the row as it is.',
};
const describe = (properties) => Object.fromEntries(
	['model', ...Object.keys(properties)].filter((name, i, all) => properties[name] && all.indexOf(name) === i)
		.map((name) => [name, name === 'syncOutputAspectRatio' || !properties[name].description ? { ...properties[name], ...(FIELD_COPY[name] ? { description: FIELD_COPY[name] } : {}) } : properties[name]]),
);
const cardResponses = (type) => actions.responses.map((r) => (r.status.startsWith('2')
	? { ...r, example: { change_set_id: 'YOUR_CHANGE_SET_ID', results: [{ index: 0, result: { card_type: type, user_job_id: 123456 } }] } } : r));
const cardPages = catalog.cards.flatMap((card) =>
	card.branches.map((branch) => {
		const row = catalog.models.find((m) => m.card === card.type && m.model === branch.model);
		if (branch.model && !row) return null;
		// Ways to choose an avatar or a voice are options on one page, not pages of their own.
		const variants = card.branches.filter((other) => other.model === branch.model);
		if (variants[0] !== branch) return null;
		const properties = Object.fromEntries(
			Object.entries(mergeVariants(variants))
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
		const name = row?.label ?? card.label;
		return {
			kind: 'model', card: card.label, cardType: card.type, model: branch.model,
			title: name,
			slug: [card.type, branch.model && slugify(branch.model)].filter(Boolean).join('/'),
			description: catalog.descriptions.find((d) => d.card === card.type && d.model === branch.model)?.description,
			method: 'post', route: actions.route, server: actions.server, body,
			parameters: [{ ...idempotency, required: true, description: 'A new value per request. A retry with the same value returns the original result instead of generating again.' }],
			inputSchema: { type: 'object', properties: describe(properties), required: (branch.schema.required ?? []).filter((field) => variants.every((v) => v.schema.required?.includes(field))) }, conditional,
			responses: cardResponses(card.type),
			samples: codeSamples({ method: 'post', url: `${actions.server}${actions.route}`, body, headers: { 'Idempotency-Key': 'YOUR_UNIQUE_KEY' } }),
		};
	}).filter(Boolean),
).filter((page) => page.body.actions[0].target.kind !== 'global_value');
if (invalid.length) throw new Error(`DOCS_EXAMPLE_INVALID\n${invalid.join('\n')}`);

// The endpoint's own page shows a request Rails accepts, not an empty action.
actions.body = cardPages.find((page) => page.cardType === 'image-from-text').body;
actions.samples = codeSamples({ method: 'post', url: `${actions.server}${actions.route}`, body: actions.body, headers: { 'Idempotency-Key': 'YOUR_UNIQUE_KEY' } });

const groupBy = (list, key) => list.reduce((map, item) => map.set(key(item), [...(map.get(key(item)) ?? []), item]), new Map());


// ---- Direct calls: the same models without the video editor (POST /v1/user_jobs) ----
const DIRECT = { method: 'post', route: '/user_jobs', server: actions.server };
const JOB_ACCEPTED = [
	{ status: '201', description: 'Accepted. Use the ID to get the result.', example: { user_job_id: 123456 } },
	...actions.responses.filter((r) => !r.status.startsWith('2')),
];
const DIRECT_CARDS = ['image-from-text', 'video-from-text', 'video-from-image', 'video-from-ingredients', 'video-edit', 'motion-graphics', 'song'];
// GPT Image jobs name the shape instead of giving a ratio.
const FORMAT = { '1:1': 'square', '9:16': 'portrait', '16:9': 'landscape' };
// Rails refuses media the agent does not own for several models, so every example uses an uploaded file.
const media = (kind, ext) => ({ value: `https://cdn.gen.pro/YOUR_FILE.${ext}`, mediaType: kind });
const mediaSchema = (kind, description) => ({
	type: 'object', description, required: ['value', 'mediaType'],
	properties: { value: { type: 'string', description: `The URL of ${kind === 'image' ? 'an image' : `a ${kind}`} uploaded to GEN, from its content resource.` }, mediaType: { const: kind } },
});
const headers = { 'Idempotency-Key': 'YOUR_UNIQUE_KEY' };
const onceHeader = { ...idempotency, required: true, description: 'A new value per request. A retry with the same value returns the original result instead of generating again.' };

function directCall(jobType, data, inputSchema) {
	const body = { agent_id: 'YOUR_AGENT_ID', user_job_type: jobType, data };
	return { ...DIRECT, jobType, body, inputSchema, parameters: [onceHeader], responses: JOB_ACCEPTED, samples: codeSamples({ method: 'post', url: DIRECT.server + DIRECT.route, body, headers }) };
}

function directFor(page) {
	if (!DIRECT_CARDS.includes(page.cardType)) return null;
	const row = catalog.direct.find((r) => r.card === page.cardType && r.model === page.model);
	const job = row && jobSpecs[row.user_job_type];
	if (!job) throw new Error(`DOCS_DIRECT_JOB_MISSING ${page.cardType}/${page.model}`);
	const has = (name) => job.properties.includes(name);
	const [properties, data] = [{}, {}];
	const promptCap = page.inputSchema.properties.prompt && catalog.limits.find((l) => l.card === page.cardType && l.model === page.model)?.prompt_max_utf16;
	if (has('prompt')) {
		properties.prompt = { type: 'string', description: page.cardType === 'song' ? 'The lyrics to sing.' : 'What to make.', ...(promptCap ? { maxLength: promptCap } : {}) };
		data.prompt = page.cardType === 'song' ? 'Coffee in the morning, sun on the floor' : SAMPLE_PROMPT[page.cardType] ?? 'A ceramic mug on a wooden table, soft morning light';
	}
	for (const [cardField, field] of Object.entries(row.fields)) {
		const source = page.inputSchema.properties[cardField];
		if (!source || !has(field) || properties[field]) continue;
		const schema = field === 'format' ? { type: 'string', enum: source.enum.map((r) => FORMAT[r]), default: FORMAT[source.default] } : normalize(source);
		properties[field] = field === 'model' ? { type: 'string', enum: [page.model] } : schema;
		if (field === 'model') data.model = page.model;
		else if (schema.default !== undefined && schema.default !== null) data[field] = schema.default;
		else if (job.required.includes(field)) data[field] = validInput(cardField, source, { type: page.cardType });
	}
	if (page.cardType === 'video-edit') { properties.video = mediaSchema('video', 'The video to change.'); data.video = media('video', 'mp4'); }
	const takesFrames = page.cardType === 'video-from-image';
	if (takesFrames && has('image')) { properties.image = mediaSchema('image', 'The first frame.'); data.image = media('image', 'jpg'); }
	if (takesFrames && has('image_tail') && page.inputSchema.properties.lastFrame) properties.image_tail = mediaSchema('image', 'The last frame.');
	if ((!takesFrames || !has('image')) && has('images') && page.cardType !== 'video-from-text') {
		properties.images = { type: 'array', description: 'Reference images.', items: mediaSchema('image') };
		if (page.cardType === 'video-from-ingredients' || takesFrames || job.required.includes('images')) data.images = [media('image', 'jpg')];
	}
	if (has('number_of_images')) properties.number_of_images = { type: 'integer', minimum: 1, default: 1, description: 'How many images to make.' };
	const required = [...new Set([...job.required, 'model', ...(data.image ? ['image'] : []), ...(data.video ? ['video'] : []), ...(data.images ? ['images'] : [])])].filter((name) => properties[name]);
	for (const name of job.required) if (!(name in data)) throw new Error(`DOCS_DIRECT_FIELD_MISSING ${page.cardType}/${page.model} ${name}`);
	return directCall(row.user_job_type, data, { type: 'object', properties, required });
}
const SAMPLE_PROMPT = {
	'video-from-text': 'A barista pours latte art in a sunlit cafe, slow push in', 'video-from-image': 'The camera slowly pushes in as steam rises',
	'video-from-ingredients': 'The product from the reference image on a kitchen counter, slow orbit', 'video-edit': 'Replace the person in the video with the person in the reference image', 'motion-graphics': 'An animated title that says Fresh every morning',
};
export const models = cardPages.map((page) => ({ ...page, direct: directFor(page) }));

// ---- Functions the public MCP serves ----
const internal = /\bgen_|\bMCP\b|\bDW\b|\bRails\b|UUID|GEN-\d/;
// Service notes sit at any depth, so every description is checked, not only the field's own.
const clean = (raw) => {
	if (Array.isArray(raw)) return raw.map(clean);
	if (!raw || typeof raw !== 'object') return raw;
	return Object.fromEntries(Object.entries(raw)
		.filter(([key, value]) => !(key === 'description' && typeof value === 'string' && internal.test(value)))
		.map(([key, value]) => [key, key === 'properties' ? Object.fromEntries(Object.entries(value).map(([name, field]) => [name, clean(field)])) : clean(value)]));
};
// Our own words for one field ("wish.count"), or null to leave the field out.
const reword = (properties, at, text) => {
	const [name, ...rest] = at.split('.');
	const field = properties?.[name];
	if (!field) return; // the live function no longer has it
	if (rest.length) reword(childSchema(field)?.properties, rest.join('.'), text);
	else if (text === null) delete properties[name];
	else field.description = text;
};
const ONLY_API = {
	dub_video: { data: { video: 123, target_language: 'es', lip_sync: false }, job: 'dub_video' },
	erase_video_object: { data: { video: { value: 123, mediaType: 'video' }, target: 'white logo in the top corner' }, job: 'erase_video_object' },
};
const EXAMPLES = {
	swap_character: { prompt: 'Replace the man on the left with {{image_1}}', video: 123, reference_images: [456] },
	create_song_mix: { tracks: [{ title: 'Song one' }, { title: 'Song two' }] }, sounds: { view: 'trending_sounds' },
	search_posts: { keyword: 'cold brew' }, video_analysis: { video_url: 'https://www.tiktok.com/@gendotpro/video/123' }, tiktok_shop_products: { market: 'us', keyword: 'coffee' },
	analyze_account: { platform: 'tiktok', username: 'gendotpro' }, research_web: { query: 'cold brew trends' }, research_scrape: { source: 'web', input: { url: 'https://example.com' } },
	transcribe: { platform: 'tiktok', video_ids: ['123'] }, comments: { query: 'cold brew' }, collect: { targets: [{ platform: 'tiktok', scope: 'hashtag', target: 'coldbrew' }] },
	clip_moments: { sources: ['https://example.com/video.mp4'] }, import_urls: { platform: 'tiktok', videos_urls: ['https://www.tiktok.com/@gendotpro/video/123'] },
	analytics: { view: 'aggregate' }, chart: { type: 'bar', title: 'Views by day', data: { labels: ['Mon', 'Tue'], values: [120, 340] } }, comment_mining: { target: 'https://www.tiktok.com/@gendotpro/video/123' },
	analyze_socials: { platform: 'tiktok' }, creators: { query: 'coffee' }, hooks: { query: 'coffee' }, trends: { query: 'coffee' }, web_asset_scrape: { url: 'https://example.com' }, comments_online: { video_ids: ['123'] },
};
const humanize = (action) => action.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase());
export const functionPages = functions
	// The social transcript and the owned-file transcript share a name; the second is an endpoint of its own.
	.filter((f) => !functionCopy.hidden[f.action] && !(f.action === 'transcribe' && f.tool === 'gen_generate'))
	.map((f) => {
		// A function added to the MCP today shows up with its own summary until someone words it better.
		// A function of another tool shows only the fields we worded: its live list is shared by every action of that tool.
		const own = functionCopy.more[f.tool]?.[f.action];
		const [group, title, description] = own ? [own.group, own.title, own.description] : functionCopy.copy[f.action] ?? ['research', humanize(f.action), f.summary.split(/[.;]/)[0] + '.'];
		const shown = (name) => (own ? name in own.fields || f.schema.required?.includes(name) : !functionCopy.hiddenFields.includes(name));
		const properties = Object.fromEntries(Object.entries(f.schema.properties).filter(([name]) => shown(name)).map(([name, value]) => [name, clean(value)]));
		for (const [at, text] of Object.entries(own?.fields ?? {})) if (text) reword(properties, at, text);
		for (const at of own?.hide ?? []) reword(properties, at, null);
		const required = (f.schema.required ?? []).filter((name) => properties[name]);
		const input = own?.example ?? EXAMPLES[f.action] ?? Object.fromEntries(required.map((name) => [name, sample(properties[name], name, 1)]));
		for (const [name, value] of Object.entries(input)) {
			if (!properties[name] || !ajv.validate(properties[name], value)) throw new Error(`DOCS_EXAMPLE_INVALID ${f.action}.${name}: ${ajv.errorsText()}`);
		}
		for (const name of required) if (!(name in input)) throw new Error(`DOCS_EXAMPLE_INVALID ${f.action} needs ${name}`);
		// Most tools take a list of actions; one with an `op` takes its fields directly.
		const call = { agent_id: 'YOUR_AGENT_ID', ...(f.op ? { op: f.op, ...input } : { actions: [{ action: f.action, ...input }] }) };
		const mcp = { label: 'MCP', lang: 'json', code: JSON.stringify({ name: f.tool, arguments: call }, null, 2) };
		const api = ONLY_API[f.action];
		const direct = api && directCall(api.job, api.data, null);
		return {
			kind: 'function', group, title, description, action: f.action, tool: f.tool, slug: f.action.replaceAll('_', '-'),
			credits: own?.credits ?? Boolean(f.spends_credits), viaMcp: !api, inputsAt: api ? 'data' : f.op ? undefined : 'actions[]',
			...(direct ?? { method: 'mcp', server: 'https://mcp.gen.pro', route: '/mcp', parameters: [], responses: [] }),
			inputSchema: { type: 'object', properties: Object.fromEntries(Object.entries(properties).filter(([n]) => n !== 'idempotency_key')), required },
			samples: [...(direct?.samples ?? []), mcp],
		};
	});

// ---- Left menu: model names first, then everything else GEN can do ----
const link = (page, kind) => ({ label: page.title, link: `/${kind}/${page.slug}/` });
const card = (type) => models.filter((m) => m.cardType === type).map((m) => link(m, 'models'));
const fn = (group) => functionPages.filter((f) => f.group === group).map((f) => link(f, 'functions'));
const tagged = (tag, only) => {
	const found = operations.filter((op) => op.tag === tag && (!only || only.test(op.title)));
	if (!found.length) throw new Error(`DOCS_NAV_EMPTY ${tag}`);
	return found.map((op) => link(op, 'endpoints'));
};
const VIDEO_CARDS = { 'video-from-text': 'From text', 'video-from-image': 'From image', 'video-from-ingredients': 'From ingredients', 'video-edit': 'Edit a video', 'video-motion-control': 'Motion control' };
const videoModels = [...groupBy(models.filter((m) => VIDEO_CARDS[m.cardType]), (m) => m.title)]
	.sort(([a], [b]) => a.localeCompare(b))
	.map(([label, pages]) => (pages.length === 1 ? { ...link(pages[0], 'models'), label } : { label, collapsed: true, items: pages.map((m) => ({ ...link(m, 'models'), label: VIDEO_CARDS[m.cardType] })) }));
const single = (type, label) => card(type).map((item) => ({ ...item, label }));
const folder = (label, items) => ({ label, collapsed: true, items });
export const capabilities = [
	{ id: 'images', label: 'Image models', items: card('image-from-text') },
	{ id: 'videos', label: 'Video models', items: videoModels },
	{ id: 'ideas', label: 'Ideas and storyboards', items: fn('ideas') },
	{ id: 'characters', label: 'Characters and talking avatars', items: [folder('Talking avatar', card('video-from-talking-avatar')), ...single('lip-sync', 'Lipsync'), ...single('lip-sync-trim', 'Lipsync with trim'), ...fn('characters'), folder('Create characters', tagged('Characters'))] },
	{ id: 'voices', label: 'Voices and speech', items: [...single('speech-from-text', 'Speech from text'), ...fn('voices'), folder('Clone and design voices', tagged('Agent Voice'))] },
	{ id: 'music', label: 'Music', items: [...card('song'), ...fn('music'), ...tagged('Song Mixes', /match|recommended|librar/i)] },
	{ id: 'captions', label: 'Captions, transcripts and dubbing', items: [...single('captions', 'Captions'), ...tagged('Generations', /^Transcribe/), ...fn('captions')] },
	{ id: 'edit', label: 'Edit video', items: [{ label: 'Video editor', link: '/step-4-edit/anatomy/' }, ...single('motion-graphics', 'Motion graphics'), ...single('text-overlay', 'Text overlay'), ...single('media', 'Your own media'), ...single('video-from-image-from-text', 'Image, then video'), folder('Text', card('text')), ...fn('edit'), folder('Templates', tagged('Templates'))] },
	{ id: 'research', label: 'Social data and research', items: fn('research') },
	{ id: 'publish', label: 'Publish and automate', items: [folder('Publishing', tagged('Publishing')), folder('Content ideas and agent chat', tagged('Agent Chat')), folder('Recurring jobs', tagged('Recurring Jobs')), folder('Watchlists', tagged('Watchlists'))] },
].filter(({ items }) => items.length);
export const modelsSidebar = capabilities.map(({ label, items }) => ({ label, items }));
// The API reference by what people come to do. A tag not placed here still shows, under "More".
const AREAS = [
	['Generate', ['Generations', 'Characters', 'Agent Voice', 'Song Mixes']],
	['Video editor', ['Sheets', 'Rows', 'Columns', 'Cells', 'Layers', 'Variables', 'Templates']],
	['Ideas and agents', ['Agents', 'Agent Core', 'Agent Chat', 'Agent Profile', 'Recurring Jobs', 'Watchlists', 'Content Monitoring']],
	['Publishing', ['Publishing']],
	['Files', ['Content Resources', 'Asset Libraries', 'Direct Upload', 'Proof of Genesis']],
	['Account', ['Discovery', 'Organizations', 'API Keys', 'Billing']],
];
export const TAG_LABELS = { Sheets: 'Video editor files' };
const byTag = groupBy(operations, (op) => op.tag);
const placed = new Set(AREAS.flatMap(([, tags]) => tags));
export const apiAreas = [...AREAS, ['More', [...byTag.keys()].filter((tag) => !placed.has(tag))]]
	.map(([label, tags]) => [label, tags.filter((tag) => byTag.has(tag))]).filter(([, tags]) => tags.length);
export const apiSidebar = apiAreas.map(([label, tags]) => ({ label, items: tags.map((tag) => folder(TAG_LABELS[tag] ?? tag, byTag.get(tag).map((op) => link(op, 'endpoints')))) }));
