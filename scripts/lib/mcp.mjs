// Functions come from what the public MCP serves, never from a list kept here.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { request } from "./fetch.mjs";

const URL_ = process.env.GEN_MCP_URL ?? "https://mcp.gen.pro/mcp";
const DOMAINS = ["generate", "analyze"];
// Functions of the other tools that have no REST call to document, so they get a page of their own. Everything else
// those tools do already has an endpoint page. One that leaves the public MCP drops out by itself.
const MORE = Object.entries(JSON.parse(readFileSync(new URL("../function-copy.json", import.meta.url), "utf8")).more ?? {})
  .flatMap(([tool, actions]) => Object.keys(actions).map((action) => ({ tool, action })));

async function rpc(key, method, params) {
  const response = await request(URL_, {
    method: "POST", timeout: 60000,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!response.ok) throw new Error(`DOCS_MCP_UNREADABLE HTTP ${response.status}`);
  const text = await response.text();
  const data = JSON.parse(text.match(/^data: (.*)$/m)?.[1] ?? text);
  if (data.error || data.result?.isError) throw new Error(`DOCS_MCP_REFUSED ${JSON.stringify(data.error ?? data.result.content).slice(0, 300)}`);
  return data.result;
}

async function discover(key, args) {
  const result = await rpc(key, "tools/call", { name: "gen_discover", arguments: args });
  const raw = result.structuredContent?.result ?? result.content[0].text;
  const value = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (!value.branches?.length && !value.fields) throw new Error(`DOCS_MCP_EMPTY ${JSON.stringify(args)}`);
  return value;
}

const hash = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

const branchesOf = (key, domain) => discover(key, { domain, view: "actions" });

// One reading of what the public MCP advertises, shared by the version, the function pages and the public check.
// Branches it answers to but never lists (old names, staff and phone automation) are private, so only a listed one
// makes an API call public. gen_vidsheet_action lists card actions instead of branches; gen_discover lists its
// domains, and says nothing of the views inside them (the route check in services.mjs covers a retired view).
export async function readMcp(key) {
  const tools = (await rpc(key, "tools/list", {})).tools.sort((a, b) => (a.name < b.name ? -1 : 1));
  const domains = tools.map(({ name }) => name.match(/^gen_(?!vidsheet|upload|discover)(\w+?)(_action)?$/)).filter((match) => match && (match[2] || ["characters", "generate", "analyze", "ask"].includes(match[1])));
  const branches = Object.fromEntries(await Promise.all(domains.map(async ([tool, domain]) => [tool, (await branchesOf(key, domain)).branches])));
  return {
    served: tools, branches, tools: tools.map(({ name }) => name),
    listed: Object.fromEntries(Object.entries(branches).map(([tool, list]) => [tool, list.map((branch) => branch.action).sort()])),
    domains: tools.find(({ name }) => name === "gen_discover")?.inputSchema?.properties?.domain?.enum?.toSorted(),
  };
}

/** The MCP owners of this operation that are still advertised; an operation with none is not public. */
export function advertised({ mcp_owners: owners = [] }, { tools, listed, domains }) {
  return owners.filter(({ tool, branch }) => {
    if (!tools.includes(tool)) return false;
    if (tool === "gen_discover") return !domains || branch.split("|").some((view) => domains.includes(view.trim().split(".")[0]));
    if (!listed[tool]) return true;
    // "schedule_post_<platform>" stands for one branch per platform.
    return (branch.match(/[a-z][a-z0-9_]+/g) ?? []).some((name) => listed[tool].some((live) => live === name || (name.endsWith("_") && live.startsWith(name))));
  });
}

/** Changes whenever the MCP adds, removes, re-specifies or re-describes a function. */
export function functionsVersion({ served: all, branches, listed, domains }) {
  const main = DOMAINS.map((d) => `gen_${d}`);
  const served = all.filter(({ name }) => main.includes(name) || MORE.some(({ tool }) => tool === name));
  if (served.filter(({ name }) => main.includes(name)).length !== DOMAINS.length) throw new Error("DOCS_MCP_TOOLS_MISSING");
  const actions = served.flatMap(({ name }) => (branches[name] ?? []).map((b) => JSON.stringify([name, b.action, b.summary, b.lifecycle?.spends_credits ?? null])));
  return hash([listed, domains, served.map(({ name, description, inputSchema }) => [name, description, inputSchema]), actions.sort()]);
}

export async function readFunctions(key, mcp) {
  const version = functionsVersion(mcp);
  const list = [];
  const queue = [
    ...DOMAINS.flatMap((domain) => mcp.branches[`gen_${domain}`].map((branch) => ({ tool: `gen_${domain}`, branch }))),
    ...MORE.flatMap(({ tool, action }) => (mcp.branches[tool] ?? []).filter((branch) => branch.action === action).map((branch) => ({ tool, branch }))),
  ];
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let next; (next = queue.shift());) {
      const { tool, branch } = next;
      const detail = await discover(key, { domain: tool.match(/^gen_(\w+?)(_action)?$/)[1], view: "actions", target: branch.action });
      if (detail.action !== branch.action || !Array.isArray(detail.fields)) throw new Error(`DOCS_MCP_SCHEMA_MISSING ${branch.action}`);
      const schema = {
        type: "object", required: detail.required,
        properties: Object.fromEntries(detail.fields.map((field) => [field.name, field.schema])),
      };
      list.push({ tool, action: branch.action, summary: branch.summary, schema, spends_credits: (branch.lifecycle ?? detail.lifecycle)?.spends_credits ?? null, ...(detail.call?.op ? { op: detail.call.op } : {}) });
    }
  }));
  return { version, list: list.sort((a, b) => a.action.localeCompare(b.action)) };
}
