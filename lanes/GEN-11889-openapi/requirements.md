# Build OpenAPI from Rails live (GEN-11889, GEN-9536)

## Problem and current behaviour
scripts/sync-from-backend.mjs:742 reads scripts/backend/public-contract.json; scripts/sync_mcp_surface.py:1625 reads the same copy. The JS generator rewrites retired pages and renders the two OpenAPI files independently. Production public_contract returns 404 contract_part_not_found on 2026-11-05.

## Owning layer and architecture
api-docs build layer. Architecture: gen-backend-v2/docs/architecture/creation-cards-single-source.md; epic GEN-8083. Existing paths: sync-from-backend.mjs -> shared sync_mcp_surface.py renderer; Rails ContractRegistry -> PublicContract.document. This lane supersedes historical GEN-9536 requirements to update llms/pages or retire all copies: mav limits this lane to OpenAPI and keeps the bot for other consumers.

## Happy path
Given authenticated live public_contract and characters_api_schema parts, when the existing generator builds, then it renders Rails catalog and Vidsheet wire shapes, writes one byte-identical output to both OpenAPI paths, and leaves retired pages unchanged.
Given changed live bytes, when the generator runs again, then it re-reads the parts and updates the output without reading committed Rails snapshots.

## Failure contract
### Q1 Lost reply and retry
T2: each invocation reads current content again; check writes zero files.
### Q2 Retries
T4: a refused read fails with DOCS_CONTRACT_UNAVAILABLE naming the part; no retry or committed-copy substitution.
### Q3 Restart and ownership
T1/T2: no persistent contract cache; restart reads the served source again.
### Q4 Billing on failure
N/A: this build only reads global contract metadata and starts no jobs, charges or generations.
### Q5 Wrong user or tenant
T4: HTTP 401 fails the build; no tenant content is requested.
### Q6 Malformed, late or missing output
T3/T4: missing values fail DOCS_CONTRACT_VALUE_MISSING with their path; malformed JSON and missing parts fail DOCS_CONTRACT_UNAVAILABLE with the part name.
### Q7 Deadline
T4: fetch deadline is bounded; network errors produce DOCS_CONTRACT_UNAVAILABLE.
### Q8 Cancel
N/A: no durable asynchronous job is created; process termination ends the build.
### Q9 Concurrency
N/A: existing Pages workflow serializes publication; generator tests use isolated directories.

## Corner cases
T3 exercises missing top-level sections, empty required populations, missing row values, and missing character requests. T5 adds a new model and option and checks exact output. T6 checks a changed Vidsheet request shape overrides stale seeded fields. T7 covers an unavailable credential before any reads.

## Test cases (merge gate)
| ID | Input / action | Expected result (exact) | Counts | Test file | Fails if |
|----|----------------|-------------------------|--------|-----------|----------|
| T1 | GET fixture public_contract and characters_api_schema with Bearer fixture-token; poisoned scripts/backend; differing well-known input | exit 0, live-model in CreationCardModel; outputs byte-identical; sentinel retired page unchanged | exactly 1 GET each, 0 snapshot reads | scripts/__tests__/model-regions.test.mjs | live read replaced with snapshot |
| T2 | generate; change live model to next-model; --check; regenerate; --check | first check exit 1 DOCS_OUTPUT_STALE, zero output writes; next generation includes next-model; last check exit 0 | 1 GET per part per invocation | scripts/__tests__/model-regions.test.mjs | cache or check writes |
| T3 | remove each required fixture section/row field or characters requests | exit 1 DOCS_CONTRACT_VALUE_MISSING with full part/value path; output bytes unchanged | 0 output writes | scripts/__tests__/model-regions.test.mjs | required-value validation deleted |
| T4 | parts answer 401,404,503; invalid JSON; refused connection | exit 1 DOCS_CONTRACT_UNAVAILABLE naming source part; outputs unchanged | 0 retries, 0 output writes | scripts/__tests__/model-regions.test.mjs | error substitutes older body |
| T5 | add fresh-model with ratio allowed [1:1], default 1:1 and label Fresh Model | exact model enum and matrix example match live document including rules/defaults/label | 1 GET each, 0 output writes to retired pages | scripts/__tests__/model-regions.test.mjs | published catalog omitted |
| T6 | public_contract POST /v1/vidsheet/{id}/columns/{column_id}/generate request requires fresh_field | requestBody exactly live schema, no stale_field from committed operation schema | 1 GET each, 0 snapshot reads | scripts/__tests__/model-regions.test.mjs | seed overrides live wire request |
| T7 | invoke without GEN_API_KEY | exit 1 DOCS_CONTRACT_VALUE_MISSING GEN_API_KEY | 0 HTTP requests, 0 output writes | scripts/__tests__/model-regions.test.mjs | missing credential accepted |

## Out of scope
gen.pro/docs, /api and skill.md are the sibling lane. No provider/pricing publication, endpoint, dependency, bot, page, push, PR, merge or deploy. Unpublished route facts remain audit gaps, never invented values. No live regeneration until Rails ships. Retain legacy bot/copies needed by other consumers; report them.

## Open decisions
None for this lane. Release owner must wire the existing Rails post-deploy hook to existing api-docs deploy.yml workflow_dispatch and provision its contract-read credential.
