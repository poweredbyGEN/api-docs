# PLAN
1. Serve GOAL.md line 2: OpenAPI stays current from Rails. Apply R-API-1/2, R-ARCH-2, R-BILL-1 (no billing changes), R-WORK-2.
2. Extend scripts/sync-from-backend.mjs and the existing scripts/sync_mcp_surface.py path renderer. Rails PublicContract.document owns catalog/user_jobs/actions/vidsheet_operations; ContractRegistry owns served parts. No new registry or endpoint. Scope reaches generator callers in package.json and existing deploy/CI workflows, generator tests, path renderer tests. Old model-page tests must change because those pages are retired.
3. No new product steps, questions, confirmations or flow changes. Keep legacy pages, docs/, operations/ and DOCS_STANDARD.md untouched. Keep sync bot and report its remaining responsibilities.

Research: OpenAPI 3.1 uses JSON Schema 2020-12 (https://spec.openapis.org/oas/v3.1.0); retain existing renderer. GitHub documents dispatch of an existing workflow (https://docs.github.com/en/rest/actions/workflows#create-a-workflow-dispatch-event); reuse deploy.yml workflow_dispatch. Grok live-search research is in research-grok.md. Work-context unavailable: installed symlink points to absent /root/work-context. Main checkout graph is from September and graphify-drift points to missing agent-infra checkout, so source searches establish current paths.


# Result
Implementation committed locally: `ebfeb33` (full SHA: ebfeb33755e53730258b3b9dfdc9ba28bd0fca5e). Strict cases: `335a1cc`. Worktree `/Users/mav/projects/api-docs/.claude/worktrees/GEN-11889-openapi`, branch `agent/GEN-11889-openapi`, base `origin/main` `54b7889`, host `static.38.23.41.114.cyberlynk.net`.

This is a local build migration and audit, not verified production parity. No push, PR, merge, deploy, paid generation, FE change or change to either frozen repo. The committed YAML remains unchanged and **must be regenerated after Rails ships**.

# What changes
- `sync-from-backend.mjs` reads authenticated `/v1/contracts/public_contract` and `/v1/contracts/characters_api_schema` at build time. One GET per part per invocation, no persistent cache and no committed Rails input. Fresh requests use `Cache-Control: no-cache`; no cached body is reused.
- Required values fail `DOCS_CONTRACT_VALUE_MISSING <part.value.path>`; HTTP/JSON/transport failures fail `DOCS_CONTRACT_UNAVAILABLE <part>`. No retry, stale-body substitution or partial output on these failures.
- The existing Python path renderer receives the live parts on stdin. Published Vidsheet request bodies and parameters replace seeded values, including removal; parameter names match the rendered path template. Character request/response facts use the live character part. Other handwritten operation content remains the legacy source described below.
- Model IDs come from Rails. The exact matrix is an OpenAPI example, preserving all cards, models, labels, options, defaults and limits; Rails does not publish a matrix JSON Schema, so the old sample-based type inference is removed.
- Render once from `public/openapi.yaml`; write those identical bytes to both output paths. `--check` compares both and writes neither. Retired pages are untouched.
- `npm run build` reads Rails before Astro. Existing Pages workflow uses that command. Existing backend-drift CI runs the targeted generator cases instead of comparing retired page regions to vendored copies. Existing affected legacy tests retain their assertions; obsolete vendor-mode cases are removed. No new dependency or CI job.

# Audit and evidence
Complete route-by-route findings: [audit.md](audit.md). Machine-readable findings and exact per-dimension missing lists: [audit.json](audit.json). Focused hosted MCP reads: [hosted-card-audit.json](hosted-card-audit.json).

1. Production OpenAPI is byte-identical to this branch's unchanged `public/openapi.yaml`. SHA256: ef2416e082b794a3744be9bf15e55743ad0b0c794f328897741bf9c5fd7965b2.
2. Prod Rails serves six parts: `creation_card_branches`, `creation_card_matrix`, `model_capabilities`, `user_job_enums`, `vidsheet_action_schema`, `vidsheet_operations_schema`. All six bodies match the index's SHA256 versions. Version: 076a84d11b643d1565e240810b47c178911dc6b833c5d29ad10bee26e1946e44. `public_contract`, `characters_api_schema` and `avatars_api_schema` are absent from that index. A real invocation of the new generator against prod fails **`DOCS_CONTRACT_UNAVAILABLE public_contract: HTTP 404`**, exit 1; both output hashes remain unchanged ([prod-build-refusal.json](prod-build-refusal.json)).
3. All **17 cards, 47 card/model rows and 28 unique model IDs** were inventoried. The current global enum has no missing or extra model IDs. It omits exact card membership, per-model labels/options/defaults/limits as values. The generated matrix example supplies those published facts; it does not pretend to be runtime validation of all generation inputs.
4. Hosted MCP `/version` reports SHA `4a2db50744563e27c8b93f3e3f7d46baff281b62`, contracts version `1.6.4`; `tools/list` returns **19 tools**. Every documented `x-mcp-tool` names one of them. Focused `gen_discover` calls for all 17 cards match live Rails model membership, labels and rules, and all **68 branch schemas** match. Four cards return model IDs in a different order; membership is identical. No paid tool was invoked. Pending Rails matrix rules match prod for every rule.
5. Every **185 documented operation** was inspected: 118 Rails, 39 agent service, 18 agent-core, 10 publishing service. Nine character operations have an additional pending Rails character schema source. For other non-Vidsheet routes, the served contract does not prove route existence, inputs or responses. No mutation was invoked merely to probe a route.
6. Seven documented Vidsheet request schemas differ from the served Rails wire schema: row create, column create, cell update, set-default-job, layer create, layer update, layer duplicate. The shared live overlay fixes the request fields for documented operations; artifact verification checks all **26** mapped Vidsheet operations, including exact request bodies and path parameter schemas.
7. **31 canonical Vidsheet operations** in the pending Rails projection are outside the existing MCP-derived route surface (each listed in audit.md). Rails publishes their operation IDs/parameters/request bodies, but not enough public response/description/MCP-mapping facts to add them without invention. This lane reports them; it does not expose extra operations based on a guess.
8. Baseline allowances are actual remaining deficits, not completeness: **16** operations marked `x-schema-status: missing`; missing description **104**, request schema **7**, request example **93**, response schema **14**, response example **160**, error response **0**, error code **180**. Every affected route is named in audit.md/audit.json. Baselines are unchanged.
9. The pending `public_contract` contains only `catalog`, `user_jobs`, compact `actions` and `vidsheet_operations`. It does not publish a complete HTTP contract for all public routes: canonical Vidsheet operation responses/descriptions/examples/error enums, a route inventory for other Rails controllers or services, full action request branches (the summary intentionally has object items), or a typed matrix schema. Existing seeded descriptions/responses and `operation-schemas.json` remain legacy facts; **full live-only OpenAPI parity is blocked on those missing authoritative facts**. No new values for them are hard-coded here.

# Cases, sabotage and checks
Numbered requirements are in [requirements.md](requirements.md) and posted on GEN-11889 and GEN-9536 before implementation. `check_requirements.py`: PASS.

| Evidence | Result |
|---|---|
| Cases before build, plain Node run | 7 failures |
| `STRICT_XFAIL=1 node --test scripts/__tests__/model-regions.test.mjs` before build | 7 expected failures, strict unexpected-pass guard |
| QA repo runner `npm run test:openapi` | 25 passed, 0 failed, 0 skipped |
| QA `python -m pytest tests/test_mcp_surface.py -q` | 18 passed, 1 existing skip |
| Sabotage T1–T7 | 7/7 mutants killed; source restored byte-for-byte |
| Read-only Rails artifact HTTP build + check | 5 checks passed; 17 cards, 47 model rows; 26 mapped wire operations checked |
| Real prod build refusal | typed 404 failure; 0 output writes |
| `git diff --check` | PASS |

The Python skip is `test_derived_servers_match_the_mcp_source`: QA has no `GEN_MCP_PATH` source checkout. No new skip or xfail remains in normal runs. Fixture inputs are minimal handwritten values; no new schema dump fixture is added. The real artifact verification reads the specified Rails worktree, unchanged, via a local HTTP server; it does not run Rails generation or alter its checkout. Output is only in ignored `artifact-build/`.

Sabotage mutations: T1 wrong auth header; T2 write instead of check; T3 remove required-value refusal; T4 accept non-2xx input; T5 drop matrix facts; T6 disable live request overlay; T7 omit credential validation. See [sabotage.json](sabotage.json). The strict test file is unchanged after its cases commit.

Failed approaches: `work-context` is a broken symlink to absent `/root/work-context`; graph is stale and contains no generator nodes. Native and initial QA Python lacked pytest; the existing QA runner then used a private test venv with the same pytest 8.3.5 pin as CI (18 passed). Artifact verification first exposed valid null-model card-wide rules, then loss of literal matrix keys with colons/empty arrays in the old YAML fragment formatter. Null scopes are preserved; the matrix example now uses JSON flow syntax, valid YAML, with exact structural equality. No formatter fork or source fixture dump was added. Raw read-only responses/logs remain local under this lane and are excluded from commits.

# Rebuild path and sync bot
The existing production path is `gbv2-production` in gen-deployd -> `scripts/deploy/deploy_from_github.sh production <sha> deploy` -> exact-SHA verification/smoke. Its current registry is disabled/manual; this lane does not alter that hold. `api-docs` already publishes via `.github/workflows/deploy.yml` on mirrored-main push or **`workflow_dispatch`**.

After Rails exact-SHA verification and successful smoke, the release owner must dispatch the **existing** Pages workflow on `poweredbyGEN/api-docs`, `deploy.yml`, ref `main` (GitHub's workflow-dispatch API). That build runs `npm run build`, reads deployed Rails and publishes the static artifact. No new bot, endpoint, page or publishing workflow. The deployed Rails wrapper has no docs-dispatch hook today: **automatic post-deploy wiring is not installed by this repo-only lane**. The existing workflow now maps its `GEN_API_KEY` secret to the generator; presence/access of that secret remains unverified and no credential was created or modified.

The sync bot is **not retired**. Read deployed `/opt/agent-infra/ops/contract-sync/contract-sync.sh` and README on QA: it still serves gen-mcp-server, gen-agentic and limitless-fe. Its api-docs sequence currently (1) refreshes `scripts/mcp-tools-snapshot.json` offline, (2) invokes `sync-from-backend.mjs --backend <clone> --mcp-repo <clone>`, (3) derives route server provenance, and (4) runs the offline Python renderer, producing bot PRs. The new live publisher does not accept those old vendor flags. **Before integrating this lane, change that existing bot's api-docs step so it cannot invoke the retired vendor command or overwrite live output with its final offline render.** Other consumers keep their bot. No bot service/config/repo is edited here.

# Leftovers for mav
Unchanged, neither updated nor deleted:
- Astro pages/components, `src/content/docs/**`, `src/pages/**`, `astro.config.mjs`.
- `docs/`, `operations/`, `DOCS_STANDARD.md`.
- `scripts/backend/*`, its SHA pin, `scripts/mcp-tools-snapshot.json`, snapshot/enum freshness checks and legacy offline Python CLI. Other checks still depend on these; they are not the live generator's Rails source.
- `scripts/mcp-surface.json`, `scripts/openapi-operations.json`, `scripts/operation-schemas.json`: legacy route mapping/prose/response facts remain until their owning services publish replacements. The bot's provenance refresh does not discover new routes.
- The 31 unprojected routes and every baseline deficit above.

# Blockers and release handoff
1. Ship the Rails publisher first; then regenerate the committed YAML from prod and run the existing publication build. Committed YAML is deliberately unchanged now.
2. Wire the existing Rails deploy success path to existing Pages workflow dispatch; verify the workflow's contract-read credential.
3. Coordinate the existing bot's api-docs caller migration, retaining the service for other consumers. Historical vendor-dependent CI checks/copies remain a cleanup dependency. This repo has no committed diff-to-test selector; integrating its test-map convention is release-owner work, not a new gate added by this lane.
4. Obtain missing authoritative public route/response/action-branch facts before claiming complete Rails/MCP/OpenAPI parity. The 185-route audit is evidence of known gaps, not a claim that every endpoint's serving behavior was exercised.

Skipped full suite, Astro site build, paid generations and deployment. Risk: merging this before Rails, rebuild wiring and bot coordination would leave publication failing or stale.
