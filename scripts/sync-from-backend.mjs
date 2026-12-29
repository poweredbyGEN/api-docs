#!/usr/bin/env node
// Rails owns public contract facts. Every build reads the served parts afresh;
// missing live input is an error, never permission to use scripts/backend/.
// The retired pages and the transitional sync bot are outside this publisher.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { request } from "./lib/fetch.mjs";
import { readFunctions, readMcp } from "./lib/mcp.mjs";
import { readServices } from "./lib/services.mjs";
import { readTheme } from "./lib/theme.mjs";
import { parseYaml } from "./check-openapi-completeness.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUTS = ["public/openapi.yaml", "public/.well-known/openapi.yaml"];

function required(value, name, predicate = value => value !== undefined && value !== null) {
  if (!predicate(value)) throw new Error(`DOCS_CONTRACT_VALUE_MISSING ${name}`);
  return value;
}
const readJson = file => JSON.parse(readFileSync(path.join(ROOT, file), "utf8"));
const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const text = value => typeof value === "string" && value.trim().length > 0;
const array = Array.isArray;
const population = value => array(value) && value.length > 0;

async function readPart(base, name, key) {
  try {
    const response = await request(`${base}/${name}`, {
      headers: { Authorization: `Bearer ${key}`, "User-Agent": "gen-openapi-build", "Cache-Control": "no-cache" },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const value = await response.json();
    required(value, name, object);
    return value;
  } catch (error) {
    throw new Error(`DOCS_CONTRACT_UNAVAILABLE ${name}: ${error.message}`);
  }
}

function validate(contract, characters) {
  const check = (key, predicate) => required(key.split(".").reduce((value, name) => value?.[name], contract), `public_contract.${key}`, predicate);
  for (const key of ["catalog", "catalog.matrix", "user_jobs", "actions", "actions.request_projection", "actions.response_schema", "vidsheet_operations"]) check(key, object);
  for (const key of ["catalog.models", "catalog.matrix.cards", "catalog.matrix.models"]) check(key, population);
  for (const key of ["catalog.matrix.rules", "catalog.matrix.limits", "catalog.ruleFields"]) check(key, array);
  contract.catalog.models.forEach((model, i) => {
    for (const field of ["card", "model", "label", "status"]) required(model[field], `public_contract.catalog.models.${i}.${field}`, text);
  });
  contract.catalog.matrix.models.forEach((model, i) => {
    for (const field of ["form_type", "model", "label"]) required(model[field], `public_contract.catalog.matrix.models.${i}.${field}`, text);
  });
  contract.catalog.matrix.rules.forEach((rule, i) => {
    for (const field of ["card", "field"]) required(rule[field], `public_contract.catalog.matrix.rules.${i}.${field}`, text);
    // Null model means a card-wide rule; Rails publishes that scope explicitly.
    required(rule.model, `public_contract.catalog.matrix.rules.${i}.model`, value => value === null || text(value));
    required(rule.allowed, `public_contract.catalog.matrix.rules.${i}.allowed`, array);
    // A null default is an explicit Rails fact; an absent default is not.
    required(rule.default, `public_contract.catalog.matrix.rules.${i}.default`, () => Object.hasOwn(rule, "default"));
  });
  for (const field of ["summary", "detail", "create", "look", "talking_character", "talking_character_create", "requests"]) required(characters[field], `characters_api_schema.${field}`, object);
}

// Rails publishes matrix values, not a matrix JSON Schema. Preserve those values
// as an example; do not infer field types or defaults from samples.
function openapiSchemaRegion(catalog) {
  return [
    "    CreationCardModel:",
    "      type: string",
    "      description: A model id accepted by a creation card. See the matrix for its card and options.",
    "      enum:",
    ...[...new Set(catalog.models.map(row => row.model))].map(model => `        - ${JSON.stringify(model)}`),
    "    CreationCardMatrix:",
    "      type: object",
    "      description: Creation cards, models, labels, options, defaults and limits.",
  ];
}

// One page per card and model comes from the branches Rails enforces, so a model
// row added, renamed or retired in Rails changes the site with no docs edit.
// The file is a build input (gitignored), not a vendored copy.
async function writeModels(base, key, contract, index, theme, functions, services) {
  const branches = await readPart(base, "creation_card_branches", key);
  required(branches.cards, "creation_card_branches.cards", population);
  const jobs = await readPart(base, "user_job_enums", key);
  // Which job a direct call runs for each card and model, and what each field is called there.
  const { jobs: direct, limits } = await readPart(base, "creation_card_matrix", key);
  required(direct, "creation_card_matrix.jobs", population);
  const { matrix, models } = contract.catalog;
  const cards = branches.cards.filter(card => card.status === "active").map(card => ({
    type: card.card_type, label: card.label, surfaces: card.surfaces, produces: card.produces,
    branches: card.branches.map(({ branch_path, model, label, selectors, schema }) => ({ branch_path, model, label, selectors, schema })),
  }));
  const active = models.filter(model => model.status === "active");
  mkdirSync(path.join(ROOT, ".generated"), { recursive: true });
  const { version, source_sha, catalogue_revision } = index;
  writeFileSync(path.join(ROOT, ".generated/contract.json"), JSON.stringify({ version, source_sha, catalogue_revision, theme: theme.version, functions: functions.version, services, built_at: new Date().toISOString() }));
  writeFileSync(path.join(ROOT, ".generated/user-job-enums.json"), JSON.stringify(jobs));
  writeFileSync(path.join(ROOT, ".generated/models.json"), JSON.stringify({
    cards, models: active, rules: matrix.rules, direct, limits,
    descriptions: matrix.models.map(({ form_type, model, description }) => ({ card: form_type, model, description })),
  }));
  writeFileSync(path.join(ROOT, ".generated/functions.json"), JSON.stringify(functions.list));
  writeFileSync(path.join(ROOT, ".generated/theme.css"), theme.css);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--help")) {
    process.stdout.write("usage: GEN_API_KEY=... [GEN_CONTRACTS_URL=https://api.gen.pro/v1/contracts] node scripts/sync-from-backend.mjs [--check]\n");
    return;
  }
  if (args.some(arg => arg !== "--check")) throw new Error(`DOCS_BUILD_OPTION_INVALID ${args.join(" ")}`);
  const key = required(process.env.GEN_API_KEY, "GEN_API_KEY", text);
  const base = (process.env.GEN_CONTRACTS_URL ?? "https://api.gen.pro/v1/contracts").replace(/\/$/, "");
  // Read the version BEFORE the parts: a Rails deploy mid-build then leaves an
  // older stamp, so the next check rebuilds. Read after, it would hide the gap.
  const index = await readPart(base.replace(/\/contracts$/, ""), "contracts", key);
  for (const field of ["version", "source_sha"]) required(index[field], `contracts.${field}`, text);
  const contract = await readPart(base, "public_contract", key);
  const characters = await readPart(base, "characters_api_schema", key);
  const checking = args.includes("--check");
  const mcp = await readMcp(key);
  const [theme, functions] = checking ? [] : await Promise.all([readTheme(), readFunctions(key, mcp)]);
  validate(contract, characters);
  const current = readFileSync(path.join(ROOT, OUTPUTS[0]), "utf8");
  // Reuse the path renderer, passing live values in memory. Render once from the
  // canonical file; .well-known is a byte copy, never another rendering path.
  const services = await readServices(readJson("scripts/mcp-surface.json").operations, {
    rails: base.replace(/\/contracts$/, ""), ours: readJson("scripts/operation-schemas.json"), documented: parseYaml(current), mcp,
  });
  if (services.dropped.length) process.stdout.write(`Not public any more, left out: ${services.dropped.join(", ")}\n`);
  if (services.held.length) process.stdout.write(`Fields the services accept but do not describe for callers, not published:\n  ${services.held.join("\n  ")}\n`);
  const next = execFileSync("python3", [path.join(ROOT, "scripts/sync_mcp_surface.py"), "--render-live"], {
    input: JSON.stringify({ contract, characters, services, text: current, schemas: openapiSchemaRegion(contract.catalog) }),
    encoding: "utf8", maxBuffer: 32 * 1024 * 1024,
  });
  if (!args.includes("--check")) await writeModels(base, key, contract, index, theme, functions, services.version);
  const changed = OUTPUTS.filter(file => readFileSync(path.join(ROOT, file), "utf8") !== next);
  if (args.includes("--check")) {
    if (changed.length) throw new Error(`DOCS_OUTPUT_STALE ${changed.join(", ")}`);
  } else {
    for (const file of changed) writeFileSync(path.join(ROOT, file), next);
  }
  process.stdout.write(`OpenAPI: ${changed.length} changed output(s), Rails live\n`);
}

main().catch(error => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
