# PLAN
1. Serve GOAL.md line 2: OpenAPI stays current from Rails. Apply R-API-1/2, R-ARCH-2, R-BILL-1 (no billing changes), R-WORK-2.
2. Extend scripts/sync-from-backend.mjs and the existing scripts/sync_mcp_surface.py path renderer. Rails PublicContract.document owns catalog/user_jobs/actions/vidsheet_operations; ContractRegistry owns served parts. No new registry or endpoint. Scope reaches generator callers in package.json and existing deploy/CI workflows, generator tests, path renderer tests. Old model-page tests must change because those pages are retired.
3. No new product steps, questions, confirmations or flow changes. Keep legacy pages, docs/, operations/ and DOCS_STANDARD.md untouched. Keep sync bot and report its remaining responsibilities.

Research: OpenAPI 3.1 uses JSON Schema 2020-12 (https://spec.openapis.org/oas/v3.1.0); retain existing renderer. GitHub documents dispatch of an existing workflow (https://docs.github.com/en/rest/actions/workflows#create-a-workflow-dispatch-event); reuse deploy.yml workflow_dispatch. Grok live-search research is in research-grok.md. Work-context unavailable: installed symlink points to absent /root/work-context. Main checkout graph is from September and graphify-drift points to missing agent-infra checkout, so source searches establish current paths.

Status: audit and strict cases before implementation. Nothing pushed, merged or deployed.
