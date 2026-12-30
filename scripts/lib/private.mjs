// The last guard against a private API reaching customers. The services' own tests stop a leak before it merges;
// this reads what they serve right now, every hour and at every publish.
import { request } from "./fetch.mjs";

const SPECS = ["https://agent.gen.pro/openapi.json", "https://agent-core.gen.pro/openapi.json", "https://python.gen.pro/openapi.json"];
export const PRIVATE_ROUTE = /\/(internal|admin|webhooks?|ip-whitelist|allowlist|cloudphones|debug[\w-]*)(\/|$)|^\/health\/deep/;
// MCP actions that answer when named but are never shown (PRIVATE_ACTIONS in gen-mcp-server's tests).
export const PRIVATE_ACTION = /\b(aura_(cancel|create|delete|get|list|pause|pre|resume|run|set|targeted|update|user)\w*|run_research|update_agent_profile|deliver_result|author_content_refusal)\b/g;

const routes = (name, spec) => Object.keys(spec?.paths ?? {}).filter((path) => PRIVATE_ROUTE.test(path)).map((path) => `${path} in ${name}`);
const actions = (name, value) => [...new Set(JSON.stringify(value).match(PRIVATE_ACTION) ?? [])].map((action) => `${action} in ${name}`);

/** Every private route or action in what customers can read; empty is healthy. */
export function exposed({ specs = {}, mcp = {}, pages = {} }) {
  return [
    ...Object.entries(specs).flatMap(([name, spec]) => routes(name, spec)),
    ...(mcp.served ?? []).flatMap((tool) => actions(`the MCP tool ${tool.name}`, tool)),
    ...Object.entries(mcp.branches ?? {}).flatMap(([tool, list]) => actions(`the ${tool} action list`, list)),
    ...Object.entries(pages).flatMap(([name, text]) => actions(name, text)),
  ];
}

export async function liveSpecs() {
  return Object.fromEntries(await Promise.all(SPECS.map(async (url) => {
    const response = await request(url, { headers: { "Cache-Control": "no-cache" } });
    const spec = response.ok ? await response.json() : null;
    if (!Object.keys(spec?.paths ?? {}).length) throw new Error(`DOCS_SPEC_UNREADABLE ${url} HTTP ${response.status}`);
    return [url, spec];
  })));
}
