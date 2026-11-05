import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { parseYaml } from '../../scripts/check-openapi-completeness.mjs';
const lane = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(lane, '../..');
const rails = '/Users/mav/projects/gen-backend-v2/.claude/worktrees/GEN-8083-rails-batch13';
const out = path.join(lane, 'artifact-build');
mkdirSync(out, { recursive: true });
for (const file of ['scripts/sync-from-backend.mjs', 'scripts/sync_mcp_surface.py', 'scripts/mcp-surface.json', 'scripts/openapi-operations.json', 'scripts/operation-schemas.json', 'public/openapi.yaml', 'public/.well-known/openapi.yaml']) {
  mkdirSync(path.dirname(path.join(out, file)), { recursive: true }); cpSync(path.join(root, file), path.join(out, file));
}
const parts = { public_contract: 'public-contract.json', characters_api_schema: 'characters-api-schema.json' };
const requests = [];
const server = createServer((req, res) => {
  assert.equal(req.headers.authorization, 'Bearer artifact-verification');
  const name = req.url.split('/').at(-1); requests.push(name);
  res.setHeader('Content-Type', 'application/json');
  res.end(readFileSync(path.join(rails, 'docs/generated', parts[name])));
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
try {
  const run = args => new Promise((resolve, reject) => execFile(process.execPath, [path.join(out, 'scripts/sync-from-backend.mjs'), ...args], {
    env: { ...process.env, GEN_API_KEY: 'artifact-verification', GEN_CONTRACTS_URL: `http://127.0.0.1:${server.address().port}/v1/contracts` }, maxBuffer: 4 * 1024 * 1024,
  }, (error, stdout, stderr) => error ? reject(new Error(stdout + stderr)) : resolve(stdout)));
  console.log(await run([])); console.log(await run(['--check']));
  const a = readFileSync(path.join(out, 'public/openapi.yaml'), 'utf8');
  assert.equal(a, readFileSync(path.join(out, 'public/.well-known/openapi.yaml'), 'utf8'));
  const spec = parseYaml(a); const contract = JSON.parse(readFileSync(path.join(rails, 'docs/generated/public-contract.json')));
  assert.deepEqual(spec.components.schemas.CreationCardModel.enum, [...new Set(contract.catalog.models.map(row => row.model))]);
  assert.deepEqual(spec.components.schemas.CreationCardMatrix.example, contract.catalog.matrix);
  assert.doesNotMatch(a, /siray|apipod/i);
  assert.deepEqual(requests, ['public_contract', 'characters_api_schema', 'public_contract', 'characters_api_schema']);
  let wireChecks = 0;
  for (const [key, published] of Object.entries(contract.vidsheet_operations)) {
    const [method, route] = key.split(' ');
    const normalized = value => value.replaceAll(/\{[^{}]*\}/g, '{}');
    const matched = Object.keys(spec.paths).find(candidate => normalized(candidate) === normalized(route.slice(3)) && spec.paths[candidate][method.toLowerCase()]);
    if (!matched) continue;
    const operation = spec.paths[matched][method.toLowerCase()];
    if (published.requestBody) assert.deepEqual(operation.requestBody, published.requestBody);
    if (published.parameters) {
      const names = Object.fromEntries([...route.matchAll(/\{([^{}]+)\}/g)].map((match, i) => [match[1], [...matched.matchAll(/\{([^{}]+)\}/g)][i][1]]));
      assert.deepEqual(operation.parameters, published.parameters.map(param => param.in === 'path' ? {...param, name: names[param.name]} : param));
    }
    wireChecks++;
  }
  console.log('matched wire operations checked:', wireChecks);
  console.log(JSON.stringify({ modelRows: contract.catalog.models.length, cards: contract.catalog.matrix.cards.length, bytes: Buffer.byteLength(a), requests, checks: 5, wireChecks }));
  writeFileSync(path.join(lane, 'artifact-verification.json'), JSON.stringify({ modelRows: contract.catalog.models.length, cards: contract.catalog.matrix.cards.length, bytes: Buffer.byteLength(a), requests, checks: 5, wireChecks }, null, 2) + '\n');
} finally { await new Promise(resolve => server.close(resolve)); }
