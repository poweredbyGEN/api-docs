import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const lane = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(lane, '../..');
const scratch = path.join(lane, 'sabotage-work');
const files = ['scripts/sync-from-backend.mjs','scripts/sync_mcp_surface.py','scripts/check-openapi-completeness.mjs','scripts/__tests__/model-regions.test.mjs','scripts/lib'];
const sha = file => createHash('sha256').update(readFileSync(path.join(root,file))).digest('hex');
const sources = files.filter(f=>!f.endsWith('/lib'));
const before = sources.map(sha);
mkdirSync(scratch,{recursive:true});
for (const file of files) { mkdirSync(path.dirname(path.join(scratch,file)),{recursive:true}); cpSync(path.join(root,file),path.join(scratch,file),{recursive:true}); }
const mutations = [
 ['T1','scripts/sync-from-backend.mjs','`Bearer ${key}`','`Bearer wrong-token`'],
 ['T2','scripts/sync-from-backend.mjs','if (args.includes("--check")) {','if (false) {'],
 ['T3','scripts/sync-from-backend.mjs','if (!predicate(value)) throw','if (false) throw'],
 ['T4','scripts/sync-from-backend.mjs','if (!response.ok) throw','if (false) throw'],
 ['T5','scripts/sync_mcp_surface.py','json.dumps(contract["catalog"]["matrix"], ensure_ascii=False)','json.dumps({}, ensure_ascii=False)'],
 ['T6','scripts/sync_mcp_surface.py','if live:\n','if False:\n'],
 ['T7','scripts/sync-from-backend.mjs','const key = required(process.env.GEN_API_KEY, "GEN_API_KEY", text);','const key = process.env.GEN_API_KEY;'],
];
const results=[];
try {
 for (const [id,file,old,next] of mutations) {
  const original=readFileSync(path.join(root,file),'utf8'); assert.ok(original.includes(old),id+' missing mutation target');
  writeFileSync(path.join(scratch,file),original.replace(old,next));
  const r=spawnSync(process.execPath,['--test','--test-name-pattern',`^${id} `,path.join(scratch,'scripts/__tests__/model-regions.test.mjs')],{encoding:'utf8',timeout:60000,env:{...process.env,STRICT_XFAIL:'0'}});
  writeFileSync(path.join(lane,`sabotage-${id}.log`),r.stdout+r.stderr);
  assert.equal(r.status,1,id+' mutation did not cause failure'); assert.match(r.stdout,new RegExp(`not ok.*${id} `));
  writeFileSync(path.join(scratch,file),original); assert.equal(readFileSync(path.join(scratch,file),'utf8'),original);
  results.push({id,mutation:old+' -> '+next,killed:true});
 }
 assert.deepEqual(sources.map(sha),before,'source bytes changed');
 writeFileSync(path.join(lane,'sabotage.json'),JSON.stringify({cases:results.length,killed:results.length,sourceByteExact:true,results},null,2)+'\n');
 console.log(`${results.length}/${results.length} mutants killed; source byte-exact`);
} finally { rmSync(scratch,{recursive:true,force:true}); }
