import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseYaml } from "../check-openapi-completeness.mjs";
import { advertised } from "../lib/mcp.mjs";
import { serviceEntry } from "../lib/services.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUTPUTS = ["public/openapi.yaml", "public/.well-known/openapi.yaml"];
const PAGE = "src/content/docs/reference/cards/text.mdx";
const ROUTE = "/vidsheet/{id}/columns/{column_id}/generate";
const wire = { type: "object", required: ["fresh_field"], properties: { fresh_field: { type: "string" } } };
const read = (dir, file) => readFileSync(path.join(dir, file), "utf8");
const put = (dir, file, value) => { mkdirSync(path.dirname(path.join(dir, file)), { recursive: true }); writeFileSync(path.join(dir, file), value); };
const json = (dir, file, value) => put(dir, file, JSON.stringify(value));

function contract() {
  const model = { card: "video-from-text", model: "live-model", label: "Live Model", status: "active", ratio: ["1:1"], duration: [5], outputResolution: ["720p"] };
  return {
    catalog: { models: [model], ruleFields: ["ratio"], matrix: {
      cards: ["video-from-text"], models: [{ form_type: model.card, model: model.model, label: model.label }],
      rules: [{ card: model.card, model: model.model, field: "ratio", allowed: ["1:1"], default: "1:1" }],
      limits: [{ card: model.card, model: model.model, prompt_required: true }], song_max_duration_seconds: {},
    } },
    user_jobs: { video_generation: { model: { enum: [model.model] } } },
    actions: { path: "/v1/vidsheet/actions", request_projection: { type: "object", properties: { actions: { type: "array", items: { type: "object" } } } }, response_schema: { type: "object", properties: { ok: { type: "boolean" } } } },
    vidsheet_operations: { [`POST /v1${ROUTE}`]: { operationId: "generate", requestBody: { required: true, content: { "application/json": { schema: wire } } }, parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }, { name: "column_id", in: "path", required: true, schema: { type: "string" } }] } },
  };
}

async function fixture(t) {
  const dir = mkdtempSync(path.join(tmpdir(), "openapi-live-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const file of ["scripts/sync-from-backend.mjs", "scripts/sync_mcp_surface.py", "scripts/operation-titles.json", "scripts/lib", "scripts/check-openapi-completeness.mjs"]) {
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true }); cpSync(path.join(ROOT, file), path.join(dir, file), { recursive: true });
  }
  const spec = "openapi: 3.1.0\ninfo:\n  title: Fixture\n  version: '1'\npaths:\n  # gen:mcp-surface-paths:start\n  # gen:mcp-surface-paths:end\ncomponents:\n  schemas:\n    # gen:backend-creation-card-schemas:start\n    # gen:backend-creation-card-schemas:end\n  responses:\n";
  for (const file of OUTPUTS) put(dir, file, spec + (file.includes("well-known") ? "# stale secondary file\n" : ""));
  put(dir, PAGE, "retired page sentinel\n");
  for (const file of ["public-contract.json", "characters-api-schema.json", "user-job-enums.json", "mcp-tools.json"]) put(dir, `scripts/backend/${file}`, "poisoned snapshot");
  json(dir, "scripts/mcp-surface.json", { operations: [{ method: "POST", path: ROUTE, operationId: "generate", tag: "Vidsheet", summary: "Generate", mcp_tool: "gen_vidsheet_action", mcp_branch: "generate", server: "https://api.gen.pro/v1" }] });
  json(dir, "scripts/openapi-operations.json", { paths: [] });
  json(dir, "scripts/agent-required.json", []);
  json(dir, "scripts/function-copy.json", { more: { gen_content_action: { create_ideas: {} } } });
  json(dir, "scripts/operation-schemas.json", { [`POST ${ROUTE}`]: { requestBody: { type: "object", properties: { stale_field: { type: "string" } } }, response: { type: "object" } } });
  json(dir, "scripts/openapi-missing-baseline.json", { missing: 1 });
  const characters = Object.fromEntries(["summary", "detail", "create", "look", "talking_character", "talking_character_create"].map(key => [key, { type: "object" }]));
  characters.requests = { "GET /v1/characters": { in: "query", schema: { type: "object", properties: {} } } };
  const f = { dir, parts: { public_contract: contract(), characters_api_schema: characters, contracts: { version: "v1", source_sha: "abc", catalogue_revision: "1" }, creation_card_branches: { cards: [{ card_type: "video-from-text", status: "active", branches: [] }] }, user_job_enums: {} }, requests: [], status: 200, raw: null };
  f.parts.creation_card_matrix = { jobs: [{ card: "video-from-text", model: "live-model", user_job_type: "video_generation", fields: { model: "model" } }], limits: [] };
  f.functions = { dub_video: [{ name: "video", schema: { type: "integer" } }], search_posts: [{ name: "keyword", schema: { type: "string" } }] };
  for (const [name, theme] of [["tokens-all", "dark"], ["theme-light", "light"]]) put(dir, `gen-ui/src/styles/${name}.generated.css`, `[data-theme='${theme}'] { --g-surface-page: #000; --g-text-accent: #fff; }`);
  const mcp = ({ method, params }) => {
    if (method === "tools/list") return { tools: ["gen_generate", "gen_analyze", ...(f.more ? ["gen_content_action"] : [])].map(name => ({ name, description: "", inputSchema: {} })) };
    const { domain, target } = params.arguments; const tool = `gen_${domain}`; const action = domain === "generate" ? "dub_video" : "search_posts";
    if (domain === "content") return { structuredContent: { result: target ? { tool: `${tool}_action`, action: target, required: [], call: { op: target }, fields: [{ name: "wish", schema: { type: "object" } }] } : { tool: `${tool}_action`, branches: f.more.map(name => ({ action: name, summary: "x" })) } } };
    return { structuredContent: { result: target ? { tool, action: target, required: [], fields: f.functions[target] } : { tool, branches: [{ action, summary: f.summary ?? "x" }] } } };
  };
  const server = createServer(async (req, res) => {
    if (req.url === "/mcp") {
      let body = ""; for await (const chunk of req) body += chunk;
      res.writeHead(f.mcpStatus ?? 200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ result: mcp(JSON.parse(body)) }));
    }
    if (!req.headers.authorization) { // the public-route question: no key sent
      const [status, body] = f.route ?? [401, { error_code: "unauthorized" }];
      res.writeHead(status, { "Content-Type": "application/json" }); return res.end(JSON.stringify(body));
    }
    f.requests.push({ path: req.url, auth: req.headers.authorization });
    res.writeHead(f.status, { "Content-Type": "application/json", ETag: '"fixture-etag"' });
    res.end(f.raw === null ? JSON.stringify(f.parts[req.url.split("/").at(-1)]) : f.raw);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  f.url = `http://127.0.0.1:${server.address().port}/v1/contracts`;
  f.before = () => OUTPUTS.map(file => read(dir, file));
  f.run = (args = [], env = {}) => new Promise(resolve => execFile(process.execPath, ["scripts/sync-from-backend.mjs", ...args], {
    cwd: dir, env: { ...process.env, GEN_CONTRACTS_URL: f.url, GEN_API_KEY: "fixture-token", GEN_MCP_URL: f.url.replace("/v1/contracts", "/mcp"), GEN_UI_DIR: path.join(dir, "gen-ui"), ...env }, timeout: 20000,
  }, (error, stdout, stderr) => resolve({ status: error ? error.code : 0, stdout, stderr })));
  return f;
}

// Strict xfail before the builder commit: an unexpected pass is a failure.
const caseTest = (name, body) => test(name, async t => {
  if (process.env.STRICT_XFAIL !== "1") return body(t);
  await assert.rejects(() => body(t), { name: "AssertionError" }, "strict xfail unexpectedly passed");
});

// intent: live parts are the only Rails input, and both published paths share one render.
caseTest("T1 live reads replace poisoned snapshots and preserve retired pages", async t => {
  const f = await fixture(t); const r = await f.run();
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(f.requests, ["contracts", "contracts/public_contract", "contracts/characters_api_schema", "contracts/creation_card_branches", "contracts/user_job_enums", "contracts/creation_card_matrix"].map(part => ({ path: `/v1/${part}`, auth: "Bearer fixture-token" })));
  assert.deepEqual(parseYaml(read(f.dir, OUTPUTS[0])).components.schemas.CreationCardModel.enum, ["live-model"]);
  assert.equal(read(f.dir, OUTPUTS[0]), read(f.dir, OUTPUTS[1]));
  assert.equal(read(f.dir, PAGE), "retired page sentinel\n");
});

// intent: every build reads current bytes; check is read-only and detects either stale output.
caseTest("T2 re-read changed bytes; --check reports drift without writing", async t => {
  const f = await fixture(t); assert.equal((await f.run()).status, 0);
  f.parts.public_contract.catalog.models[0].model = "next-model";
  f.parts.public_contract.catalog.matrix.models[0].model = "next-model";
  const before = f.before(); const stale = await f.run(["--check"]);
  assert.equal(stale.status, 1); assert.match(stale.stderr, /DOCS_OUTPUT_STALE/); assert.deepEqual(f.before(), before);
  assert.equal((await f.run()).status, 0); assert.equal((await f.run(["--check"])).status, 0);
  assert.equal(f.requests.length, 18);
  assert.deepEqual(parseYaml(read(f.dir, OUTPUTS[0])).components.schemas.CreationCardModel.enum, ["next-model"]);
  put(f.dir, OUTPUTS[1], "stale secondary"); const secondary = f.before();
  assert.equal((await f.run(["--check"])).status, 1); assert.deepEqual(f.before(), secondary);
});

// intent: incomplete contracts never erase docs or substitute labels/defaults from another source.
caseTest("T3 missing values fail by full name before output writes", async t => {
  const f = await fixture(t); const original = structuredClone(f.parts); const before = f.before();
  for (const key of ["catalog", "catalog.models", "catalog.matrix", "catalog.matrix.cards", "catalog.matrix.models", "catalog.matrix.rules", "catalog.matrix.limits", "catalog.ruleFields", "actions", "actions.request_projection", "actions.response_schema", "vidsheet_operations", "user_jobs", "catalog.models.0.model", "catalog.models.0.label", "catalog.models.0.card", "catalog.models.0.status", "catalog.matrix.rules.0.allowed", "catalog.matrix.rules.0.default"]) {
    f.parts = structuredClone(original); const names = key.split("."); const last = names.pop();
    delete names.reduce((o, name) => o[name], f.parts.public_contract)[last];
    const r = await f.run(); assert.equal(r.status, 1, key); assert.ok(r.stderr.includes(`DOCS_CONTRACT_VALUE_MISSING public_contract.${key}`), r.stderr); assert.deepEqual(f.before(), before);
  }
  f.parts = structuredClone(original); delete f.parts.characters_api_schema.requests;
  const r = await f.run(); assert.equal(r.status, 1); assert.match(r.stderr, /DOCS_CONTRACT_VALUE_MISSING characters_api_schema.requests/);
  assert.deepEqual(f.before(), before);
});

// intent: refusal, malformed JSON and transport failure cannot publish committed or partial data.
caseTest("T4 unavailable parts fail typed without retry or writes", async t => {
  const f = await fixture(t); const before = f.before();
  for (const status of [401, 404, 503]) {
    f.status = status; f.requests = []; const r = await f.run();
    assert.equal(r.status, 1); assert.match(r.stderr, /DOCS_CONTRACT_UNAVAILABLE contracts/); assert.equal(f.requests.length, 1); assert.deepEqual(f.before(), before);
  }
  f.status = 200; f.raw = "invalid json"; assert.match((await f.run()).stderr, /DOCS_CONTRACT_UNAVAILABLE contracts/);
  assert.match((await f.run([], { GEN_CONTRACTS_URL: "http://127.0.0.1:1/v1/contracts" })).stderr, /DOCS_CONTRACT_UNAVAILABLE contracts/);
  assert.deepEqual(f.before(), before);
});

// intent: future Rails rows reach the public enum and exact matrix without another copied list.
caseTest("T5 new model and exact option/default/label facts reach OpenAPI", async t => {
  const f = await fixture(t); const c = f.parts.public_contract;
  c.catalog.models.push({ ...c.catalog.models[0], model: "fresh-model", label: "Fresh Model" });
  c.catalog.matrix.models.push({ form_type: "video-from-text", model: "fresh-model", label: "Fresh Model" });
  c.catalog.matrix.rules.push({ card: "video-from-text", model: "fresh-model", field: "ratio", allowed: ["1:1"], default: "1:1" });
  assert.equal((await f.run()).status, 0);
  const schemas = parseYaml(read(f.dir, OUTPUTS[0])).components.schemas;
  assert.deepEqual(schemas.CreationCardModel.enum, ["live-model", "fresh-model"]);
  assert.deepEqual(schemas.CreationCardMatrix.example, c.catalog.matrix);
});

// intent: authoritative live wire fields replace stale seeded request bodies.
caseTest("T6 live Vidsheet request overrides the old operation schema", async t => {
  const f = await fixture(t); assert.equal((await f.run()).status, 0);
  const operation = parseYaml(read(f.dir, OUTPUTS[0])).paths[ROUTE].post;
  assert.deepEqual(operation.requestBody.content["application/json"].schema, wire);
  assert.deepEqual(operation.parameters, f.parts.public_contract.vidsheet_operations[`POST /v1${ROUTE}`].parameters);
});

// intent: a credential is required before any network request or output write.
caseTest("T7 absent credential fails explicitly", async t => {
  const f = await fixture(t); const before = f.before(); const r = await f.run([], { GEN_API_KEY: "" });
  assert.equal(r.status, 1); assert.match(r.stderr, /DOCS_CONTRACT_VALUE_MISSING GEN_API_KEY/); assert.equal(f.requests.length, 0); assert.deepEqual(f.before(), before);
});

// intent: MCP functions and the shared theme are live build inputs, and losing either publishes nothing.
caseTest("T7 functions and theme come live from the MCP and gen-ui", async t => {
  const f = await fixture(t); json(f.dir, "scripts/agent-required.json", [`POST ${ROUTE}`]); assert.equal((await f.run()).status, 0);
  const list = JSON.parse(read(f.dir, ".generated/functions.json"));
  assert.deepEqual(list.map(({ tool, action }) => [tool, action]), [["gen_generate", "dub_video"], ["gen_analyze", "search_posts"]]);
  assert.deepEqual(list[0].schema.properties, { video: { type: "integer" } });
  assert.match(read(f.dir, ".generated/theme.css"), /data-theme='light'/);
  assert.equal(read(f.dir, OUTPUTS[0]).split("#/components/parameters/AgentId").length, 2, "a listed route documents agent_id once");
  const functions = () => JSON.parse(read(f.dir, ".generated/contract.json")).functions; const first = functions();
  f.summary = "reworded"; assert.equal((await f.run()).status, 0); assert.notEqual(functions(), first, "a reworded function is a new version");
  const before = f.before(); f.parts.public_contract.catalog.models[0].model = "next-model"; f.parts.public_contract.catalog.matrix.models[0].model = "next-model";
  f.mcpStatus = 503; const down = await f.run(); assert.equal(down.status, 1); assert.match(down.stderr, /DOCS_MCP_UNREADABLE/); assert.deepEqual(f.before(), before);
  f.mcpStatus = 200; const bare = await f.run([], { GEN_UI_DIR: "", GITEA_NPM_TOKEN: "" }); assert.equal(bare.status, 1); assert.match(bare.stderr, /GITEA_NPM_TOKEN is required/); assert.deepEqual(f.before(), before);
});

// intent: a function without a REST call gets a page while the MCP advertises it; the tool's other actions do not.
caseTest("T7 a function of another tool is published only when we list it and the MCP serves it", async t => {
  const f = await fixture(t); json(f.dir, "scripts/agent-required.json", [`POST ${ROUTE}`]);
  const read_ = () => JSON.parse(read(f.dir, ".generated/functions.json")).map(({ action }) => action);
  const version = () => JSON.parse(read(f.dir, ".generated/contract.json")).functions;
  f.more = ["create_ideas", "find_music"]; assert.equal((await f.run()).status, 0); const first = version();
  assert.deepEqual(read_(), ["create_ideas", "dub_video", "search_posts"]);
  assert.equal(JSON.parse(read(f.dir, ".generated/functions.json"))[0].op, "create_ideas", "the call shape the tool declares reaches the page");
  f.more = ["find_music"]; assert.equal((await f.run()).status, 0);
  assert.deepEqual(read_(), ["dub_video", "search_posts"]); assert.notEqual(version(), first);
});

// intent: a call is documented only while customers can make it with their own key.
test("a private or retired route leaves the docs; a login or a missing record keeps it", async t => {
  const has = f => read(f.dir, OUTPUTS[0]).includes(`${ROUTE}:`);
  const f = await fixture(t);
  assert.equal((await f.run()).status, 0); assert.ok(has(f));
  f.route = [404, { error_code: "project_not_found" }]; assert.equal((await f.run()).status, 0); assert.ok(has(f));
  for (const [route, why] of [[[401, { error_code: "internal_secret_key_required" }], "private"], [[404, {}], "gone"], [[410, {}], "gone"]]) {
    f.route = route; const r = await f.run();
    assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, new RegExp(`\\(${why}\\)`)); assert.ok(!has(f), why);
  }
});

test("a call is public only through a branch the MCP advertises", () => {
  const mcp = { tools: ["gen_task_action", "gen_publish_action", "gen_discover"], listed: { gen_task_action: ["pause"], gen_publish_action: ["schedule_post_x"] }, domains: ["agent"] };
  const via = (tool, branch) => advertised({ mcp_owners: [{ tool, branch }] }, mcp).length > 0;
  assert.ok(via("gen_task_action", "resume | pause") && via("gen_publish_action", "schedule_post_<platform>") && via("gen_discover", "agent.list"));
  assert.ok(!via("gen_task_action", "deliver_result") && !via("gen_gone_action", "pause") && !via("gen_discover", "aura.list"));
});

test("a service schema is inlined, keeps property names and loses engineering notes", () => {
  const spec = { components: { schemas: { Out: { title: "Out", type: "object", properties: { title: { type: "string", title: "Title" }, note: { anyOf: [{ type: "string" }, { type: "null" }], description: "Shown to viewers. Added for GEN-123." }, next: { $ref: "#/components/schemas/Out" } } } } } };
  const operation = { parameters: [{ name: "name", in: "query", required: true, schema: { type: "string" } }], responses: { 202: { content: { "application/json": { schema: { $ref: "#/components/schemas/Out" } } } } } };
  const entry = serviceEntry(operation, spec);
  assert.equal(entry.responseStatus, "202"); assert.equal(entry.noRequestBody, true); assert.equal(entry.parameters[0].name, "name");
  assert.deepEqual(entry.response, { type: "object", properties: { title: { type: "string" }, note: { type: ["string", "null"], description: "Shown to viewers." }, next: { type: "object" } } });
  assert.equal(serviceEntry({ responses: { 204: {} } }, spec).noContent, true);
  // intent: a public call can take fields meant for our own services; those are held back, not published.
  const live = { type: "object", required: ["message"], properties: { message: { type: "string" }, billing_exempt: { type: "boolean" }, run_group: { type: "string", description: "Key; Rails owns it." }, webhook_url: { type: "string", description: "Where to send the result." }, tone: { type: "string", maxLength: 9 } } };
  const taken = serviceEntry({ requestBody: { content: { "application/json": { schema: live } } }, responses: { 200: {} } }, spec, { requestBody: { type: "object", properties: { tone: { type: "string", description: "Our words." }, gone: { type: "string" } } } });
  assert.deepEqual(Object.keys(taken.requestBody.properties).sort(), ["message", "tone", "webhook_url"]);
  assert.deepEqual(taken.requestBody.properties.tone, { type: "string", description: "Our words.", maxLength: 9 });
  assert.deepEqual(taken.held, ["billing_exempt", "run_group"]);
  const nested = { type: "object", required: ["delivery"], properties: { delivery: { type: "object", required: ["email"], properties: { email: { type: "string" }, billing_exempt: { type: "boolean", description: "Internal worker only." } } } } };
  const inside = serviceEntry({ requestBody: { content: { "application/json": { schema: nested } } }, responses: { 200: {} } }, spec);
  assert.deepEqual(Object.keys(inside.requestBody.properties.delivery.properties), ["email"]); assert.deepEqual(inside.held, ["delivery.billing_exempt"]);
  assert.equal(serviceEntry({ responses: { 410: {} } }, spec), null);
});

test("a private route or action in anything customers read is reported", async () => {
  const { exposed } = await import("../lib/private.mjs");
  const specs = { agent: { paths: { "/v1/agent/run": {}, "/v1/internal/x": {}, "/v1/admin": {}, "/integrate/webhook": {}, "/debug-sentry": {} } } };
  const mcp = { served: [{ name: "gen_analyze", description: "collect | aura_user_stats (emails)" }], branches: { gen_task_action: [{ action: "deliver_result" }] } };
  assert.equal(exposed({ specs, mcp }).length, 6);
  assert.deepEqual(exposed({ specs: { a: { paths: { "/v1/agents/{agent_id}/administrators": {} } } }, mcp: { served: [{ name: "gen_publish_action", description: "aura_phone" }] }, pages: { p: "research and create" } }), []);
});
