#!/usr/bin/env node
// Is the published site built from what Rails, the Python services, the MCP and gen-ui serve now?
// Prints current|stale; any unreadable side fails the run instead of passing.
import { request } from "./lib/fetch.mjs";
import { functionsVersion, readMcp } from "./lib/mcp.mjs";
import { servicesVersion } from "./lib/services.mjs";
import { themeVersion } from "./lib/theme.mjs";
const site = process.env.DOCS_URL ?? "https://gen.pro/docs/api";
const contracts = process.env.GEN_CONTRACTS_URL ?? "https://api.gen.pro/v1/contracts";
const key = process.env.GEN_API_KEY;
if (!key) throw new Error("GEN_API_KEY is required");
const read = async (url, headers = {}) => {
  const response = await request(url, { headers: { ...headers, "Cache-Control": "no-cache" } });
  if (!response.ok) throw new Error(`${url} HTTP ${response.status}`);
  return response.json();
};
const live = await read(contracts, { "X-API-Key": key });
const published = await read(`${site}/contract.json?t=${Date.now()}`).catch((error) => {
  if (/HTTP 404/.test(error.message)) return null; // first publish
  throw error;
});
const [functions, theme, services] = await Promise.all([readMcp(key).then(functionsVersion), themeVersion(), servicesVersion()]);
const now = { version: live.version, functions, theme, services };
const differs = Object.keys(now).filter((name) => published?.[name] !== now[name]);
if (differs.length) process.stdout.write(`differs: ${differs.join(", ")}\n`);
process.stdout.write(differs.length ? "stale\n" : "current\n");
