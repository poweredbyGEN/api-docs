// The api.gen.pro edge: API traffic reaches its backend untouched, files stay
// on api.gen.pro, and every page moves to gen.pro/docs/api.
import test from "node:test";
import assert from "node:assert/strict";
import router from "./gen-api-docs-router.mjs";

const DOCS = "https://gen.pro/docs/api";
const FILES = "https://gen-api-docs.pages.dev/docs/api";

async function respond(path, { method = "GET", body } = {}) {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const request = input instanceof Request ? input : new Request(input, init);
    calls.push({ url: request.url, method: request.method, host: request.headers.get("x-forwarded-host"), body: await request.text() });
    return new Response("ORIGIN");
  };
  try {
    const response = await router.fetch(new Request(`https://api.gen.pro${path}`, { method, body }));
    return { status: response.status, location: response.headers.get("location"), calls };
  } finally {
    globalThis.fetch = realFetch;
  }
}

test("API traffic keeps its backend, method, query and body", async () => {
  const cases = [
    ["/v1/me?a=1", {}, "https://origin-app1.gen.pro/v1/me?a=1"],
    ["/v1/vidsheet/actions", { method: "POST", body: '{"actions":[]}' }, "https://origin-app1.gen.pro/v1/vidsheet/actions"],
    ["/up", {}, "https://origin-app1.gen.pro/up"],
    ["/auth/x", {}, "https://origin-app1.gen.pro/auth/x"],
    ["/v1/schedule/platforms", {}, "https://python.gen.pro/schedule/platforms"],
    ["/v1/social/posts?b=2", {}, "https://python.gen.pro/social/posts?b=2"],
  ];
  for (const [path, init, url] of cases) {
    const { status, calls } = await respond(path, init);
    assert.equal(status, 200, path);
    assert.deepEqual(calls, [{ url, method: init.method ?? "GET", host: "api.gen.pro", body: init.body ?? "" }], path);
  }
});

test("files programs fetch stay on api.gen.pro, from the new build", async () => {
  for (const path of ["/openapi.yaml", "/.well-known/openapi.yaml", "/contract.json", "/robots.txt", "/guides/claude-code.md", "/reference/publishing.md"]) {
    const { status, calls } = await respond(path);
    assert.equal(status, 200, path);
    assert.deepEqual(calls.map((call) => call.url), [`${FILES}${path}`]);
  }
});

test("pages redirect to the same path on the docs site, never to an origin", async () => {
  const cases = {
    "/": `${DOCS}/`,
    "/guides/mcp/?utm=1": `${DOCS}/guides/mcp/?utm=1`,
    "/reference/cards/text": `${DOCS}/reference/cards/text`,
    "/reference/cards/text.md": `${DOCS}/reference/cards/text/`,
    "/guides/example.md": `${DOCS}/`,
    "/unknown/": `${DOCS}/unknown/`,
    "/guides/example/": `${DOCS}/`,
    "/guides/typescript-sdk": `${DOCS}/`,
    "/llms.txt": "https://gen.pro/llms.txt",
    "/llms-full.txt?source=test": "https://gen.pro/llms.txt?source=test",
  };
  for (const [path, location] of Object.entries(cases)) {
    assert.deepEqual(await respond(path), { status: 301, location, calls: [] }, path);
  }
});
