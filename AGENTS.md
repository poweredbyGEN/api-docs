# api-docs — agent notes

Public docs for the GEN API and hosted MCP. Page style lives in `DOCS_STANDARD.md`.

## Generated files: edit the generator, not the output

Rails is the single source of truth. `npm run build` reads `GET /v1/contracts/*` live (needs
`GEN_API_KEY`) and generates everything below; no contract file is copied into this repo for the build.

- `public/openapi.yaml` and `public/.well-known/openapi.yaml`
- `.generated/` (gitignored): model catalogue, enums, contract version
- every page under `/api/` and `/models/`, their nav, code samples and examples (`src/lib/reference.mjs`)

Never hand-write an endpoint, model, option or limit in a guide; link to the generated page.
`scripts/backend/*` is a frozen fixture for the Python tests, not an input to the site.
Still hand-kept until Rails declares them: `scripts/openapi-operations.json` and
`scripts/operation-schemas.json`. Shrink them, never grow them.

## Which operations are public (mav 2026-12-29)

`scripts/lib/services.mjs` enforces this on every build. An operation is documented only when all hold:

1. The public MCP calls it (`scripts/mcp-surface.json`) through a branch it advertises. A branch it answers to
   but never lists (old names, staff tools, phone automation) is private: never name one in a page.
2. The live service still serves it. A 404 or 410 route drops out by itself; more than 3 at once fails the build.
3. It accepts a customer's own API key. A route that asks for the internal secret is private, whoever calls it.

Four guards hold this rule, so nobody has to remember it:

- Each Python service has `tests/fixtures/published_routes.txt`. A new route fails its CI until it is listed there
  or hidden.
- `gen-mcp-server` pins its private actions (`PRIVATE_ACTIONS`). Its CI fails on a new hidden action, on one that is
  not tied to an agent, and on a private name in anything a customer reads.
- `scripts/check-dist.mjs` refuses to publish a page that names a private route or action (`scripts/lib/private.mjs`).
- Every hour `scripts/check-live.mjs` reads the live services and MCP, and a leak goes to Slack `#errors` at once.

A public call can still take private fields. A request field is published only when the docs already cover
it, the call requires it, or the service describes it for callers without naming internals (tickets, Rails,
workers), at every depth, and the same holds for new fields in an answer. Everything else is held back and listed in the build output. To publish one, describe it in the
service; until then, in `scripts/operation-schemas.json`.

Schemas for agent, agent-core and python come from each service's live `/openapi.json`; the committed
`public/openapi.yaml` is rendered offline and may still mark some as missing. The published one may not.

Agent discovery is canonical at `https://gen.pro/llms.txt`. api.gen.pro does not publish its own
`llms.txt`; the retired `/llms.txt` and `/llms-full.txt` paths 301 to the canonical file at the
`gen-api-docs-router` Cloudflare Worker, and api.gen.pro keeps `openapi.yaml` for developers.
That Worker's source and tests live in `operations/`; every publish uploads it
(`scripts/deploy/router.mjs`). Never edit it in Cloudflare.

`scripts/sync-from-backend.mjs` writes them (the OpenAPI `paths:` body comes from
`scripts/sync_mcp_surface.py`). Text outside the `gen:<name>:start` / `gen:<name>:end` markers
is hand-written and survives a regeneration. To change generated content, change gen-backend-v2
or the generator script.

## How the site stays current

The site publishes `/contract.json` with the Rails contract version it was built from.
gen-deployd (target `api-docs`) runs `scripts/deploy/publish.sh` when `main` moves: build, `npm test`,
Cloudflare Pages project `gen-api-docs`, proof on `gen.pro/docs/api`, router. It does not wait for CI
(`checks: mode: none`): the script tests before it publishes, and a red CI run once froze the docs.
Every hour `api-docs-freshness.timer` (units in `scripts/deploy/systemd/`) runs `scripts/deploy/freshness.sh`:
stale or failed docs are republished; if that does not help within 20 minutes, `scripts/deploy/alert.py`
posts to Slack #errors and repeats every 3 hours. A good check pings Uptime Kuma, which alerts when the
pings stop. No sync bot, no GitHub.

## Public docs rules

- No prices or credit amounts. Say "uses credits".
- No internal hosts, ticket numbers or vendor internals.

## Site shape (mav 2026-12-28)

- Lives at `gen.pro/docs/api` (`src/lib/base.mjs` owns the base). `gen.pro/api` is the app's API keys page: never take it.
- Models tab lists image and video model names by default. Each such model shows the creation card first, the direct call (`POST /v1/user_jobs`) second. Job types come from the live `creation_card_matrix.jobs`.
- Functions come from the live public MCP (`scripts/lib/mcp.mjs`). `scripts/function-copy.json` only words or hides them; a new function appears without an edit.
  Functions of other tools that have no REST call are listed under `more`, with the fields we show; `find_music` stays out (kept only for existing callers).
- Say "video editor", never "Vidsheet", in prose. `src/lib/wording.mjs` applies it; paths and field names keep their real spelling.
- Colours come only from gen-ui (`scripts/lib/theme.mjs`). Local build: `GEN_UI_DIR=<gen-ui checkout> npm run build`; CI uses `GITEA_NPM_TOKEN`.
- Light or dark is gen.pro's own choice: the shared `gen-theme` cookie, dark until someone picks (`src/lib/head.js`).
- `scripts/check-dist.mjs` fails the build on a broken link, missing search files or old wording.
