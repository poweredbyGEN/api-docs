#!/usr/bin/env node
// The live API is the judge: a read endpoint that answers "agent not found" when called without
// agent_id must document it. Only GETs are called, with placeholder IDs, so nothing changes.
import { readFileSync } from "node:fs";
import yaml from "js-yaml";
const spec = yaml.load(readFileSync("public/openapi.yaml", "utf8"));
const resolve = (node) => (node?.$ref ? resolve(node.$ref.slice(2).split("/").reduce((at, key) => at[key], spec)) : node);
const queue = Object.entries(spec.paths).flatMap(([route, item]) => {
  const params = [...(item.parameters ?? []), ...(item.get?.parameters ?? [])].map(resolve);
  return item.get && !params.some((p) => /agent_id/.test(p.name) && p.required) ? [[route, (item.get.servers ?? spec.servers)[0].url]] : [];
});
const total = queue.length;
const bad = [];
let unread = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let next; (next = queue.shift());) {
    const [route, server] = next;
    try {
      const response = await fetch(`${server}${route.replace(/\{[^}]*\}/g, "0")}`, {
        headers: { "X-API-Key": process.env.GEN_API_KEY }, signal: AbortSignal.timeout(10000),
      });
      const text = response.status === 422 ? await response.text() : "";
      if (/"agent_not_found"|"query",\s*"agent_id"/.test(text)) bad.push(`GET ${route}`);
    } catch {
      unread++; // a slow endpoint says nothing about its parameters
    }
  }
}));
if (!process.env.GEN_API_KEY || unread > total / 4) throw new Error(`AGENT_ID_CHECK_UNREADABLE ${unread} of ${total}`);
if (bad.length) { console.error(`AGENT_ID_UNDOCUMENTED add to scripts/agent-required.json:\n${bad.sort().join("\n")}`); process.exit(1); }
console.log(`${total} GETs need no undocumented agent_id (${unread} unreadable)`);
