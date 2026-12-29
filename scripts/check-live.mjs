#!/usr/bin/env node
// Is the published site built from the contract Rails serves now?
// Prints current|stale; any unreadable side fails the run instead of passing.
const site = process.env.DOCS_URL ?? "https://api.gen.pro";
const contracts = process.env.GEN_CONTRACTS_URL ?? "https://api.gen.pro/v1/contracts";
const key = process.env.GEN_API_KEY;
if (!key) throw new Error("GEN_API_KEY is required");
const read = async (url, headers = {}) => {
  const response = await fetch(url, { headers: { ...headers, "Cache-Control": "no-cache" }, signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`${url} HTTP ${response.status}`);
  return response.json();
};
const live = await read(contracts, { "X-API-Key": key });
const published = await read(`${site}/contract.json?t=${Date.now()}`).catch((error) => {
  if (/HTTP 404/.test(error.message)) return null; // first publish
  throw error;
});
const current = published?.version === live.version;
process.stdout.write(current ? "current\n" : "stale\n");
