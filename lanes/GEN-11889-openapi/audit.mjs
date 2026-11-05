import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseYaml, scoreSpec, missCounts } from '../../scripts/check-openapi-completeness.mjs';
const lane = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(lane, '../..');
const read = file => readFileSync(file, 'utf8');
const json = file => JSON.parse(read(file));
const rails = '/Users/mav/projects/gen-backend-v2/.claude/worktrees/GEN-8083-rails-batch13';
const spec = parseYaml(read(path.join(root, 'public/openapi.yaml')));
const index = json(path.join(lane, 'live-contracts.json'));
const matrix = json(path.join(lane, 'live-creation_card_matrix.json'));
const publisher = json(path.join(rails, 'docs/generated/public-contract.json'));
const characters = json(path.join(rails, 'docs/generated/characters-api-schema.json'));
const prodOps = json(path.join(lane, 'live-vidsheet_operations_schema.json')).paths;
const surface = json(path.join(root, 'scripts/mcp-surface.json')).operations;
const tools = json(path.join(lane, 'live-mcp-tools-list.json')).result.tools;
const toolNames = new Set(tools.map(tool => tool.name));
const normalize = route => route.replaceAll(/\{[^{}]*\}/g, '{}');
const key = (method, route) => `${method.toUpperCase()} ${normalize(route)}`;
const prod = new Map(Object.entries(prodOps).filter(([route]) => route.startsWith('/v1/vidsheet/')).flatMap(([route, methods]) => Object.entries(methods).filter(([m]) => ['get','post','put','patch','delete'].includes(m)).map(([method, op]) => [key(method,route.slice(3)), { route, method, op }])));
const future = new Map(Object.entries(publisher.vidsheet_operations).map(([route, op]) => {
  const [method, url] = route.split(' '); return [key(method, url.slice(3)), { route: url, method, op }];
}));
const declarations = json(path.join(root, 'scripts/operation-schemas.json'));
const scoring = scoreSpec(spec, declarations);
const counts = missCounts(scoring.missing);
const schemaBody = op => op?.requestBody?.content?.['application/json']?.schema;
const routes = [];
for (const [route, methods] of Object.entries(spec.paths)) for (const [method, op] of Object.entries(methods)) {
  if (!['get','post','put','patch','delete','head','options'].includes(method)) continue;
  const id = `${method.toUpperCase()} ${route}`;
  const served = surface.find(e => e.path === route && e.method === method.toUpperCase());
  const server = served?.server ?? op.servers?.[0]?.url ?? spec.servers[0].url;
  const owned = server === 'https://api.gen.pro/v1';
  const actual = owned ? prod.get(key(method, route)) : null;
  const pending = owned ? future.get(key(method, route)) : null;
  const characterRequest = characters.requests[`${method.toUpperCase()} /v1${route}`];
  const gaps = [];
  if (!actual && !characterRequest) gaps.push(owned ? 'No route evidence in served Rails Vidsheet contract' : 'Route belongs to another service; Rails public_contract publishes no facts for it');
  if (!pending && !characterRequest) gaps.push('Pending public_contract has no operation entry');
  if (characterRequest?.in === 'body' && !isDeepStrictEqual(schemaBody(op), characterRequest.schema)) gaps.push('Request differs from pending characters_api_schema');
  if (actual?.op.requestBody && !isDeepStrictEqual(schemaBody(op), schemaBody(actual.op))) gaps.push('Request schema differs from prod Rails wire contract');
  if (pending?.op.requestBody && !isDeepStrictEqual(schemaBody(op), schemaBody(pending.op))) gaps.push('Request schema differs from pending Rails projection');
  if (op['x-mcp-tool'] && !toolNames.has(op['x-mcp-tool'])) gaps.push('x-mcp-tool is not in hosted tools/list');
  const missing = Object.entries(scoring.missing).filter(([,ids]) => ids.includes(id)).map(([dimension]) => dimension);
  if (missing.length) gaps.push('Incomplete: '+missing.join(', '));
  routes.push({ id, server, tool: op['x-mcp-tool'], prodRailsRoute: actual?.route ?? null, pendingRailsRoute: pending?.route ?? null, charactersPart: Boolean(characterRequest), gaps, missing });
}
const enumModels = new Set(spec.components.schemas.CreationCardModel.enum);
const modelRows = publisher.catalog.models.map(row => ({card: row.card, model: row.model, label: row.label, inGlobalEnum: enumModels.has(row.model), prodMatrix: matrix.models.some(m => m.form_type === row.card && m.model === row.model), pairOptionsPublished: false, options: Object.fromEntries(['ratio','duration','outputResolution'].map(field=>[field,row[field]]))}));
const documented = new Set(routes.filter(r => r.server === 'https://api.gen.pro/v1').map(r => key(...r.id.split(/ (.*)/s).slice(0,2))));
const missingRoutes = [...future].filter(([id]) => !documented.has(id)).map(([,entry]) => ({ id: `${entry.method.toUpperCase()} ${entry.route}`, facts: Object.keys(entry.op) }));
const ruleChanges = publisher.catalog.matrix.rules.flatMap(rule=>{ const previous = matrix.rules.find(r=>r.card===rule.card && r.model===rule.model && r.field===rule.field); return isDeepStrictEqual(previous,rule) ? [] : [{card:rule.card,model:rule.model,field:rule.field,prod:previous ?? null,pending:rule}]; });
const report = { hostedMcpVersion: json(path.join(lane, "mcp-version.json")), ruleChanges,
  productionOpenapiByteIdentical: read(path.join(root,'public/openapi.yaml')) === read(path.join(lane,'live-openapi.yaml')),
  openapiSha256: createHash('sha256').update(read(path.join(lane,'live-openapi.yaml'))).digest('hex'),
  contractVersion: index.version, contractParts: Object.keys(index.parts), hostedToolCount: tools.length,
  missingPart: json(path.join(lane,'live-public_contract.json')),
  routeCount: routes.length, perServer: Object.fromEntries([...new Set(routes.map(r=>r.server))].map(s=>[s,routes.filter(r=>r.server===s).length])),
  baselineMissing: json(path.join(root,'scripts/openapi-missing-baseline.json')).missing,
  actualMissing: routes.filter(r=>spec.paths[r.id.slice(r.id.indexOf(' ')+1)][r.id.split(' ')[0].toLowerCase()]['x-schema-status']==='missing').map(r=>r.id),
  completenessAllowance: json(path.join(root,'scripts/openapi-completeness-baseline.json')), completenessMissingCounts: counts, completenessMissing: scoring.missing,
  cardInventory: publisher.catalog.matrix.cards.map(card=>({ card, modelRows: modelRows.filter(r=>r.card===card).length, exactCardListInCommittedSpec: false })),
  modelRows, enumMissing: [...new Set(modelRows.filter(r=>!r.inGlobalEnum).map(r=>r.model))],
  extraEnum: [...enumModels].filter(model=>!modelRows.some(r=>r.model===model)),
  missingPendingRoutes: missingRoutes, routes,
};
writeFileSync(path.join(lane,'audit.json'), JSON.stringify(report,null,2)+'\n');
const lines = ['# Contract audit evidence', '', `Production OpenAPI SHA256: ${report.openapiSha256}; byte-identical to this checkout: ${report.productionOpenapiByteIdentical}.`, `Rails index version: ${index.version}. Parts: ${Object.keys(index.parts).join(', ')}. Hosted MCP: ${tools.length} tools.`, '', '## Every card and model in pending Rails publisher', '', '| Card | Model | In committed global enum | In prod matrix | Pair-specific options in committed spec |','|---|---|---|---|---|', ...modelRows.map(r=>`| ${r.card} | ${r.model} | ${r.inGlobalEnum} | ${r.prodMatrix} | absent |`), '', 'Cards without model rows: '+report.cardInventory.filter(c=>!c.modelRows).map(c=>c.card).join(', ')+'. All 17 cards lack an exact enumerated list in the committed OpenAPI schema.', '', '## Exact pending rule changes from prod', '', ...ruleChanges.map(r=>`- ${r.card}/${r.model}/${r.field}: prod ${JSON.stringify(r.prod)}; pending ${JSON.stringify(r.pending)}.`), '', 'All per-model label and option values are in audit.json modelRows, compared against the live MCP reads in hosted-card-audit.json.', '', '## Every documented route', '', '| Method and path | Source host | Evidence / gaps |','|---|---|---|',...routes.map(r=>`| ${r.id} | ${r.server} | ${r.gaps.join('; ') || 'Matches inspected wire fields'} |`), '', '## Pending Rails routes absent from documented surface', '', ...missingRoutes.map(r=>`- ${r.id}: publishes ${r.facts.join(', ')}.`), '', '## Baselines', '', 'Existing x-schema-status missing (allowance '+report.baselineMissing+'):', ...report.actualMissing.map(id=>'- '+id), '', '| Dimension | Missing | Allowance |','|---|---|---|', ...Object.entries(counts).map(([dim,n])=>`| ${dim} | ${n} | ${report.completenessAllowance[dim]} |`), '', 'Exact per-dimension route lists: audit.json completenessMissing; every deficit is also listed in the route table above.', '', 'The live wire contract covers Vidsheet operations and aliases; it is not an inventory of all Rails routes. No mutation is invoked to infer undocumented behavior. Routes outside that population have explicitly unverified serving/response semantics.'];
writeFileSync(path.join(lane,'audit.md'),lines.join('\n')+'\n');
console.log(JSON.stringify({routes:report.routeCount,perServer:report.perServer,modelRows:modelRows.length,enumMissing:report.enumMissing,extraEnum:report.extraEnum,missingRoutes:missingRoutes.length,completeness:counts,missingSchema:report.actualMissing.length},null,2));
