// What makes an operation public, and where its schema comes from (AGENTS.md, "Which operations are public").
// 1. The public MCP calls it (scripts/mcp-surface.json) through a branch it advertises. 2. The live service still serves it.
// 3. It takes a customer's own API key: a route behind the internal secret is private, whatever calls it.
// The Python services publish their schemas at /openapi.json; Rails publishes its own through /v1/contracts.
import { createHash } from "node:crypto";
import { request } from "./fetch.mjs";
import { advertised } from "./mcp.mjs";

const PYTHON = {
  "https://agent.gen.pro/v1": ["https://agent.gen.pro", "/v1"],
  "https://agent-core.gen.pro/v1": ["https://agent-core.gen.pro", "/v1"],
  "https://python.gen.pro": ["https://python.gen.pro", ""],
};
// More than this many calls vanishing at once is a broken deploy or a bad read, not a retirement.
const MOST_DROPPED = 3;
const NOBODY = "00000000-0000-0000-0000-000000000000";
const shape = (route) => route.replace(/\{[^}]+\}/g, "{}");
const keyOf = ({ method, path }) => `${method} ${path}`;

// Service descriptions are written for engineers. A sentence that names a ticket, a service or a class is dropped.
const PRIVATE_WORDS = /\bGEN-\d+|\bRails\b|\bagent-core\b|\bgen-(agentic|workflow|mcp)\b|\bMCP\b|\binternal|\blegacy\b|\bFE\b|\bBE\b|\bworkers?\b|\bDW\b|\bGEN-owned\b|\bqueue row\b|__\w+__|\b[A-Z][a-z]+[A-Z]\w+|\w+\.py\b/;
export function publicText(text) {
  return text.replace(/``/g, "`").replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/).filter((line) => !PRIVATE_WORDS.test(line)).join(" ");
}

// `gate(path)` decides each property of a request; without it every field passes.
export function inline(node, spec, open = [], gate = null, at = "") {
  if (Array.isArray(node)) return node.map((item) => inline(item, spec, open, gate, at));
  if (!node || typeof node !== "object") return node;
  if (node.$ref) {
    if (open.includes(node.$ref)) return { type: "object" };
    const target = node.$ref.replace(/^#\//, "").split("/").reduce((value, name) => value?.[name], spec);
    if (!target) throw new Error(`DOCS_SERVICE_REF_MISSING ${node.$ref}`);
    return inline(target, spec, [...open, node.$ref], gate, at);
  }
  // Pydantic writes an optional field as anyOf [X, null].
  if (node.anyOf?.length === 2 && node.anyOf.some((arm) => arm.type === "null")) {
    const { anyOf, ...rest } = node;
    const arm = inline(anyOf.find((item) => item.type !== "null"), spec, open, gate, at);
    const own = inline(rest, spec, open);
    return typeof arm.type === "string" ? { ...arm, ...own, type: [arm.type, "null"], ...(arm.enum ? { enum: [...arm.enum, null] } : {}) } : { ...own, anyOf: [arm, { type: "null" }] };
  }
  const out = {};
  for (const [name, value] of Object.entries(node)) {
    if (name === "title" && typeof value === "string") continue;
    if (name === "description" && typeof value === "string") { if (node.properties) continue; const text = publicText(value); if (text) out.description = text; continue; } // on an object it is the class docstring
    if (name === "default" && value === null) continue;
    // Property names are data: a field called "title" or "description" stays.
    out[name] = ["properties", "$defs"].includes(name) ? Object.fromEntries(Object.entries(value).filter(([field, schema]) => !gate || !at || name !== "properties" || gate(`${at}.${field}`, schema, node.required?.includes(field)))
        .map(([field, schema]) => [field, inline(schema, spec, open, gate, at ? `${at}.${field}` : field)])) : inline(value, spec, open, gate, at);
  }
  return out;
}

const typed = (schema) => Boolean(schema && (schema.properties || schema.items || schema.oneOf || schema.anyOf || schema.allOf));
const jsonSchema = (holder) => holder?.content?.["application/json"]?.schema;
// Every field a schema can take, through its alternatives.
const collect = (schema) => ({ ...Object.assign({}, ...["allOf", "anyOf", "oneOf"].flatMap((name) => (schema?.[name] ?? []).map(collect))), ...schema?.properties });
// A documented schema that points at nothing is out of date, not an error: the live one replaces that part.
const resolve = (schema, site) => { try { return inline(schema, site); } catch { return null; } };
const LIMITS = ["enum", "minimum", "maximum", "minLength", "maxLength", "minItems", "maxItems"];

// Which request fields are public. A public call can still take fields meant only for our own services, so a field
// is published when the docs already cover it, the call requires it, or the service describes it for callers in
// words free of internals. Anything else is held back and named in the build output, never guessed.
const admits = (schema, required) => !schema.deprecated && (required || (Boolean(schema.description) && publicText(schema.description) === schema.description.replace(/``/g, "`").replace(/\s+/g, " ").trim()));
const rawFields = (schema, spec, seen = []) => {
  if (!schema) return {};
  if (schema.$ref) return seen.includes(schema.$ref) ? {} : rawFields(schema.$ref.slice(2).split("/").reduce((value, name) => value?.[name], spec), spec, [...seen, schema.$ref]);
  const arms = ["allOf", "anyOf", "oneOf"].flatMap((name) => schema[name] ?? []).map((arm) => rawFields(arm, spec, seen));
  const own = Object.fromEntries(Object.entries(schema.properties ?? {}).map(([name, field]) => [name, admits(field, schema.required?.includes(name))]));
  return Object.assign({}, ...arms, own);
};

function requestBody(live, spec, ours, documented, site, held) {
  // The same rule holds inside a field: gate() sees every nested one.
  const inner = new Set();
  const liveFields = collect(inline(live, spec, [], (path, field, required) => admits(field, required) || (inner.add(path), false)));
  const admitted = rawFields(live, spec);
  const written = ours ?? documented; const known = collect(resolve(written, site));
  // A shared definition is spelled out here only when the service takes more than it says.
  const base = written?.$ref ? resolve(written, site) : written;
  // Broken references hide a documented body's fields; its own list still says which ones were reviewed.
  const listed = new Set([...Object.keys(known), ...Object.keys(base?.properties ?? {})]);
  const fresh = Object.keys(liveFields).filter((name) => !listed.has(name));
  const added = fresh.filter((name) => admitted[name]); held.push(...fresh.filter((name) => !admitted[name]));
  if (base && !base.properties) return undefined; // composed by hand; the build output shows what it lacks
  if (written?.$ref && !added.length) return undefined;
  const taken = (name) => { held.push(...[...inner].filter((path) => path.startsWith(`${name}.`))); return liveFields[name]; };
  const properties = {};
  for (const [name, field] of Object.entries(base?.properties ?? {})) {
    if (!liveFields[name]) { if (live.additionalProperties === true) properties[name] = field; continue; }
    const limits = Object.fromEntries(LIMITS.filter((limit) => liveFields[name][limit] !== undefined).map((limit) => [limit, liveFields[name][limit]]));
    properties[name] = resolve(field, site) ? (field.$ref ? field : { ...field, ...limits }) : taken(name);
  }
  for (const name of added) properties[name] = taken(name);
  const required = inline(live, spec).required ?? base?.required;
  return { ...base, type: "object", ...(required ? { required: required.filter((name) => properties[name]) } : {}), properties };
}

// One operation as the service declares it, in the form sync_mcp_surface.py merges.
export function serviceEntry(operation, spec, ours, documented, site) {
  const [status, success] = Object.entries(operation.responses ?? {}).find(([code]) => /^2/.test(code)) ?? [];
  if (!status) return null;
  const held = []; const entry = { live: true, responseStatus: status, held };
  const known = new Set((documented?.parameters ?? []).map((item) => inline(item, site).name));
  const query = (operation.parameters ?? []).filter((item) => item.in === "query" && !known.has(item.name) && !(ours?.parameters ?? []).some((own) => own.name === item.name));
  const added = query.filter((item) => admits({ ...item.schema, description: item.description ?? item.schema?.description }, item.required));
  held.push(...query.filter((item) => !added.includes(item)).map((item) => `?${item.name}`));
  if (added.length) entry.parameters = [...(ours?.parameters ?? []), ...added.map((item) => inline(item, spec))];
  if (status === "204") entry.noContent = true;
  const live = jsonSchema(operation.requestBody);
  if (live) {
    const body = requestBody(live, spec, ours?.requestBody, jsonSchema(documented?.requestBody), site, held);
    if (body && Object.keys(body.properties).length) entry.requestBody = body;
  } else if (!operation.requestBody) entry.noRequestBody = true;
  const response = inline(jsonSchema(success), spec);
  if (typed(response)) {
    // The request rule holds for answers too: once the docs describe a call, a new field that nobody described for
    // callers is held back. A call documented for the first time shows its whole answer.
    const shown = [ours?.response, ...Object.entries(documented?.responses ?? {}).filter(([code]) => /^2/.test(code)).map(([, item]) => jsonSchema(item))].map((item) => collect(resolve(item, site)));
    const words = Object.assign({}, ...shown);
    const admitted = rawFields(jsonSchema(success), spec); const hidden = new Set();
    const strip = (schema) => {
      for (const arm of ["allOf", "anyOf", "oneOf"].flatMap((name) => schema[name] ?? [])) strip(arm);
      for (const [name, field] of Object.entries(schema.properties ?? {})) {
        if (Object.keys(words).length && !words[name] && !admitted[name]) { delete schema.properties[name]; schema.required = schema.required?.filter((item) => item !== name); hidden.add(`<${name}`); }
        else if (words[name]?.description) field.description ??= words[name].description;
      }
      return schema;
    };
    entry.response = strip(JSON.parse(JSON.stringify(response)));
    held.push(...hidden);
    // Our own success schema stays while it agrees with the service. One that promises a field the service never
    // returns, or lacks one of its alternatives, is replaced.
    const returned = collect(entry.response); const seeded = shown.at(-1) ?? {};
    entry.replaceResponse = Object.keys(returned).length > 0 && (Object.keys(seeded).some((name) => !returned[name]) || Object.keys(returned).some((name) => !words[name]));
  }
  return entry;
}

const ownKey = (operation) => Boolean(operation.security?.length) || (operation.parameters ?? []).some((item) => item.in === "header" && item.name.toLowerCase() === "x-api-key");

async function readSpec(origin) {
  const response = await request(`${origin}/openapi.json`);
  if (!response.ok) throw new Error(`DOCS_SERVICE_UNREADABLE ${origin} HTTP ${response.status}`);
  const text = await response.text();
  const spec = JSON.parse(text);
  if (!spec.paths) throw new Error(`DOCS_SERVICE_INVALID ${origin}`);
  return { spec, text };
}

const readSpecs = (servers) => Promise.all([...servers].sort().map(async (server) => ({ server, ...(await readSpec(PYTHON[server][0])) })));
const versionOf = (specs) => createHash("sha256").update(specs.map(({ text }) => text).join("\n")).digest("hex");
export const servicesVersion = async () => versionOf(await readSpecs(Object.keys(PYTHON)));

// Rails has no service description to read, so ask the route itself, without a key and with an id nobody owns.
// A public route asks for a login; a private one asks for the internal secret; a retired one is not there.
export async function askRoute(base, { method, path }) {
  const response = await request(base + path.replace(/\{[^}]+\}/g, NOBODY), {
    method, headers: { "Content-Type": "application/json", "User-Agent": "gen-api-docs" }, ...(["GET", "DELETE"].includes(method) ? {} : { body: "{}" }),
  });
  const code = await response.json().then((body) => body?.error_code ?? "", () => "");
  if (response.status >= 500 && !/internal_api_secret/.test(code)) throw new Error(`DOCS_ROUTE_UNREADABLE ${method} ${path} HTTP ${response.status}`);
  if (/internal_(api_)?secret/.test(code)) return "private";
  if ((response.status === 404 && !code) || response.status === 410) return "gone";
  return "public";
}

export async function readServices(surface, { rails, ours, documented, mcp }) {
  const entries = {}; const dropped = {}; const owners = {};
  const servers = [...new Set(surface.map((item) => item.server))].filter((server) => PYTHON[server]);
  const read = await readSpecs(servers);
  const specs = Object.fromEntries(read.map(({ server, spec }) => [server, spec]));
  const waiting = [];
  for (const item of surface) {
    const live = item.mcp_owners ? advertised(item, mcp) : [{ tool: item.mcp_tool, branch: item.mcp_branch }];
    if (!live.length) { dropped[keyOf(item)] = "not in the public MCP"; continue; }
    // Never name a branch that left the MCP when another one still serves the call.
    if (!live.some(({ tool }) => tool === item.mcp_tool)) owners[keyOf(item)] = { mcp_tool: live[0].tool, mcp_branch: live[0].branch };
    else if (live.length < (item.mcp_owners?.length ?? 1)) owners[keyOf(item)] = { mcp_tool: item.mcp_tool, mcp_branch: live.filter(({ tool }) => tool === item.mcp_tool).map(({ branch }) => branch).join(" | ") };
    const spec = specs[item.server];
    if (!spec) { waiting.push(item); continue; }
    const path = Object.keys(spec.paths).find((name) => shape(name) === shape(PYTHON[item.server][1] + item.path) && spec.paths[name][item.method.toLowerCase()]);
    const operation = path && spec.paths[path][item.method.toLowerCase()];
    const entry = operation && serviceEntry(operation, spec, ours[keyOf(item)], documented.paths?.[item.path]?.[item.method.toLowerCase()], documented);
    if (!entry) dropped[keyOf(item)] = "gone";
    else if (!ownKey(operation)) dropped[keyOf(item)] = "private";
    else entries[keyOf(item)] = entry;
  }
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let item = waiting.shift(); item; item = waiting.shift()) {
      const answer = await askRoute(rails, item);
      if (answer !== "public") dropped[keyOf(item)] = answer;
    }
  }));
  const names = Object.entries(dropped).map(([name, why]) => `${name} (${why})`);
  if (names.length > MOST_DROPPED) throw new Error(`DOCS_ROUTES_VANISHED ${names.join(", ")}`);
  const held = Object.entries(entries).filter(([, entry]) => entry.held.length).map(([name, entry]) => `${name}: ${entry.held.join(", ")}`);
  return { entries, owners, held, dropped: names, keys: Object.keys(dropped), version: versionOf(read) };
}
