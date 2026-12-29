/**
 * api.gen.pro edge router (Cloudflare Worker `gen-api-docs-router`, route api.gen.pro/*).
 *
 *   /v1/schedule, /v1/social      -> gen-backend-python
 *   other API paths               -> Rails (unproxied hostname, so the Worker does not loop into itself)
 *   openapi.yaml and other files  -> the docs site build on Cloudflare Pages
 *   every other page              -> 301 to the same path under https://gen.pro/docs/api
 *
 * scripts/deploy/publish.sh uploads this file after each docs publish. Never edit it in Cloudflare.
 */

// Every human page lives at one address. The docs site keeps all old paths, so no table is needed here.
const DOCS_SITE = 'https://gen.pro/docs/api';
const DOCS_ORIGIN = 'https://gen-api-docs.pages.dev/docs/api';
const MOVED = new Map([
  ['/llms.txt', 'https://gen.pro/llms.txt'],
  ['/llms-full.txt', 'https://gen.pro/llms.txt'],
  ['/guides/example', `${DOCS_SITE}/`],
  ['/guides/typescript-sdk', `${DOCS_SITE}/`],
]);
// Files that programs fetch by URL keep answering 200 on api.gen.pro.
const FILES = new Set([
  '/openapi.yaml', '/contract.json', '/robots.txt', '/favicon.png', '/favicon.svg', '/logo.svg',
  '/mcp-clients/claude.svg', '/mcp-clients/codex.svg', '/mcp-clients/manus.svg',
]);
// Text copies of the hand-written pages. The other reference pages are generated and have none, so they redirect to the page.
const NO_TEXT_COPY = /^(\/reference\/(?!creation-cards|publishing).*|\/guides\/example)\.md$/;
const isFile = (pathname) => !NO_TEXT_COPY.test(pathname)
  && (FILES.has(pathname) || pathname.startsWith('/.well-known/') || pathname.endsWith('.md'));

const API_PREFIXES = [
  '/v1',
  '/up',
  '/users',
  '/rails',
  '/cable',
  '/admin',
  '/sidekiq',
  '/auth',
];

// Rails origin. Uses the existing UNPROXIED (grey-cloud) backend hostname
// `origin-app1.gen.pro` (-> 5.161.246.2) so the Worker reaches Rails directly
// without re-entering the api.gen.pro/* route. (`api.gen.pro` itself is a proxied
// CNAME to this same host.)
const RAILS_ORIGIN = 'https://origin-app1.gen.pro';

// gen-backend-python origin (app-2). `python.gen.pro` (-> 87.99.137.182) is an
// UNPROXIED (grey-cloud) hostname, so the Worker reaches it directly. These
// paths are exposed publicly under the /v1 convention (api.gen.pro/v1/schedule,
// api.gen.pro/v1/social) but gen-backend-python mounts them WITHOUT the /v1
// prefix, so we strip it before forwarding.
const PYTHON_ORIGIN = 'https://python.gen.pro';
const PYTHON_V1_PREFIXES = ['/v1/schedule', '/v1/social'];

function pythonPathFor(pathname) {
  for (const p of PYTHON_V1_PREFIXES) {
    if (pathname === p || pathname.startsWith(p + '/') || pathname.startsWith(p + '?')) {
      // Strip the leading /v1 so /v1/schedule/... -> /schedule/... on app-2.
      return pathname.slice('/v1'.length);
    }
  }
  return null;
}

function isApiPath(pathname) {
  return API_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(p + '/') || pathname.startsWith(p + '?'),
  );
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    // --- gen-backend-python surface (/v1/schedule, /v1/social) -> app-2 ---
    // Checked BEFORE the Rails /v1 rule (these prefixes are a subset of /v1).
    const pythonPath = pythonPathFor(url.pathname);
    if (pythonPath !== null) {
      const originUrl = new URL(PYTHON_ORIGIN);
      originUrl.pathname = pythonPath; // /v1-stripped
      originUrl.search = url.search;

      const pyReq = new Request(originUrl.toString(), request);
      pyReq.headers.set('Host', 'python.gen.pro');
      pyReq.headers.set('X-Forwarded-Host', 'api.gen.pro');
      pyReq.headers.set('X-Forwarded-Proto', 'https');
      return fetch(pyReq);
    }

    // --- API traffic -> Rails (unchanged behavior) ---
    if (isApiPath(url.pathname)) {
      const originUrl = new URL(RAILS_ORIGIN);
      originUrl.pathname = url.pathname;
      originUrl.search = url.search;

      const apiReq = new Request(originUrl.toString(), request);
      // Preserve the public Host so Rails routing/cookies/CORS behave identically.
      apiReq.headers.set('Host', 'api.gen.pro');
      apiReq.headers.set('X-Forwarded-Host', 'api.gen.pro');
      apiReq.headers.set('X-Forwarded-Proto', 'https');
      return fetch(apiReq);
    }

    if (isFile(url.pathname)) {
      return fetch(new Request(`${DOCS_ORIGIN}${url.pathname}${url.search}`, {
        method: request.method, headers: request.headers, redirect: 'manual',
      }));
    }

    const page = url.pathname.replace(/\.md$/, '/');
    const moved = MOVED.get(page.replace(/\/$/, ''));
    return Response.redirect(`${moved ?? DOCS_SITE + page}${url.search}`, 301);
  },
};
