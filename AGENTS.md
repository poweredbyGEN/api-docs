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

Agent discovery is canonical at `https://gen.pro/llms.txt`. api.gen.pro does not publish its own
`llms.txt`; the retired `/llms.txt` and `/llms-full.txt` paths 301 to the canonical file at the
`gen-api-docs-router` Cloudflare Worker, and api.gen.pro keeps `openapi.yaml` for developers.
That Worker's tracked source, reviewed settings, acceptance tests and deploy order live in
`operations/`; `apply-api-worker.py` uploads it.

`scripts/sync-from-backend.mjs` writes them (the OpenAPI `paths:` body comes from
`scripts/sync_mcp_surface.py`). Text outside the `gen:<name>:start` / `gen:<name>:end` markers
is hand-written and survives a regeneration. To change generated content, change gen-backend-v2
or the generator script.

## How the site stays current

The site publishes `/contract.json` with the Rails contract version it was built from.
`.github/workflows/deploy.yml` compares it with Rails every 15 minutes, rebuilds only when they
differ, and fails if the new version is not live afterwards. No sync bot is involved.

## Public docs rules

- No prices or credit amounts. Say "uses credits".
- No internal hosts, ticket numbers or vendor internals.
