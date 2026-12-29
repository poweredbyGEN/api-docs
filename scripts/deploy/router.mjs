// Puts the api.gen.pro Worker in step with operations/gen-api-docs-router.mjs.
// Only the script content is replaced; its route, bindings and settings stay as configured.
import { readFile } from "node:fs/promises";
const { CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_EMAIL, CLOUDFLARE_API_KEY } = process.env;
const NAME = "gen-api-docs-router.mjs";
const url = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/workers/scripts/gen-api-docs-router/content`;
const headers = { "X-Auth-Email": CLOUDFLARE_EMAIL, "X-Auth-Key": CLOUDFLARE_API_KEY, "User-Agent": "gen-edge-deploy/1" };
const source = await readFile(new URL(`../../operations/${NAME}`, import.meta.url), "utf8");

async function live() {
  const response = await fetch(`${url}/v2`, { headers });
  if (!response.ok) throw new Error(`DOCS_ROUTER_UNREADABLE HTTP ${response.status}`);
  return (await response.text()).includes(source.trim());
}

if (await live()) {
  console.log("[api-docs] router already current");
} else {
  const form = new FormData();
  form.set("metadata", new Blob([JSON.stringify({ main_module: NAME })], { type: "application/json" }));
  form.set(NAME, new Blob([source], { type: "application/javascript+module" }), NAME);
  const response = await fetch(url, { method: "PUT", headers, body: form });
  if (!response.ok) throw new Error(`DOCS_ROUTER_REFUSED HTTP ${response.status} ${(await response.text()).slice(0, 300)}`);
  if (!(await live())) throw new Error("DOCS_ROUTER_NOT_LIVE the uploaded router does not read back");
  console.log("[api-docs] router updated");
}
