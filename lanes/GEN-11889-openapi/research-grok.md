I'll look up published patterns for build-time OpenAPI publication, ETag revalidation, fail-closed builds, and deploy-triggered docs rebuilds.
Published patterns exist for each piece, but not as one pipeline. The combination you described has four real gaps.

**Build-time OpenAPI publication.** What worked is generate or fetch the description in CI, lint it, render once, deploy the static artifact. [freeCodeCamp + Redocly + Pages](https://www.freecodecamp.org/news/how-to-automate-api-documentation-updates-with-github-actions-and-openapi-specifications/), [HOTOSM reusable `openapi_build`](https://www.hotosm.org/openapi_build/), and [`msayson/openapi-github-pages-action`](https://github.com/marketplace/actions/openapi-github-pages-documentation) all do that on `workflow_dispatch` plus push. Remote fetch with auth is supported by [`openapi-typescript`](https://openapi-ts.dev/cli) (`--auth`, URL input). What failed as a source of truth is hitting the live API: Stripe snapshots a canonical description at release and publishes `spec3.json` for consumers to fetch, not an authenticated production route ([stripe/openapi](https://github.com/stripe/openapi), [how changes flow](https://stripe.dev/blog/how-api-changes-flow-into-stripes-developer-products)). [github/docs `sync-openapi.yml`](https://github.com/github/docs/blob/main/.github/workflows/sync-openapi.yml) syncs from a spec repo on `workflow_dispatch` and `repository_dispatch`, not from a running service.

**Fail-closed, no snapshots.** OAS 3.1 requires `openapi` and `info`, and at least one of `paths`, `components`, or `webhooks`; the published schema sets `unevaluatedProperties: false` ([OAS 3.1 schema](https://spec.openapis.org/oas/3.1/schema/2026-08-03), [spec text](https://github.com/OAI/OpenAPI-Specification/blob/main/versions/3.1.0.md)). Redocly `recommended-strict` turns warnings into errors and exits non-zero ([rules](https://redocly.com/docs/cli/rules)). Renderers do not do this: Redoc will publish an incomplete document. A typed parse (that schema, or equivalent) has to run before render and fail the job. ETag equality is not that check.

**ETag revalidation.** [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110) `If-None-Match` uses weak comparison and a match on `GET` is `304` with no body. [RFC 9111 §3.5](https://www.rfc-editor.org/rfc/rfc9111) forbids a shared cache from storing a response to an `Authorization` request unless `Cache-Control` explicitly allows it. CI runners are ephemeral, so a `304` has nothing to render unless you kept the previous body, which is a snapshot. A stable incomplete contract also 304s forever. Use ETag only to skip an unchanged republish after a successful typed parse, not as the gate.

**Deploy-triggered rebuild.** The call that matches an existing `workflow_dispatch` is `POST /repos/{owner}/{repo}/actions/workflows/{workflow_id}/dispatches` with required `ref`; `workflow_id` may be the filename. Fine-grained tokens need **Actions: write**. Current docs return **200** with the run id ([REST](https://docs.github.com/en/rest/actions/workflows#create-a-workflow-dispatch-event)). The workflow file is only dispatched if it is on the **default branch** ([events](https://docs.github.com/en/actions/using-workflows/events-that-trigger-workflows#workflow_dispatch)). `GITHUB_TOKEN` can fire this only from Actions in the same repo ([changelog](https://github.blog/changelog/2022-09-08-github-actions-use-github_token-with-workflow_dispatch-and-repository_dispatch/)); a Rails process cannot. [`render-examples/webhook-github-action`](https://github.com/render-examples/webhook-github-action) is the published deploy-ended → dispatch shape. [`peter-evans/repository-dispatch`](https://github.com/peter-evans/repository-dispatch) is the other endpoint and will not hit a workflow that only listens for `workflow_dispatch`. [WarpBuild](https://warpbuild.com/guides/cross-repository-workflows-github-actions) documents the failure mode: empty success, 403 on the wrong permission, 404 if the token cannot see the repo, and no run if the file is not on the default branch. Kamal `post-deploy` hooks that create a GitHub Deployment ([Visuality](https://www.visuality.pl/posts/kamal-hooks---how-to-track-kamal-deployments-on-github)) do not start this workflow.

**Well-known path.** OAS recommends the entry document be named `openapi.json` or `openapi.yaml`, and allows a multi-document description via `$ref` ([3.1.0](https://github.com/OAI/OpenAPI-Specification/blob/main/versions/3.1.0.md)). `/.well-known/openapi.json` is not registered. [OAI #2540](https://github.com/OAI/OpenAPI-Specification/issues/2540) asked for it and was closed toward #724 and #2128. [RFC 8615](https://www.rfc-editor.org/rfc/rfc8615) reserves `/.well-known/`. The standards-track discovery document is `/.well-known/api-catalog` ([RFC 9727](https://www.rfc-editor.org/rfc/rfc9727)), which should **link** to the OpenAPI definition, not be it. Copy one **dereferenced** file into the Pages artifact (for example `openapi.json`); do not invent a well-known path for the HTML.

**Gaps in this plan.** No typed gate before the existing renderer, so a 200 with a missing part still publishes. ETag revalidation cannot implement fail-closed and fights both auth and “no snapshots.” Rails must call the workflow-dispatch endpoint with a default-branch `ref` and an Actions: write credential that is not the contract bearer token; a 200 only means a run was created, so poll that run or a failed docs build stays invisible. The hook can race a process that is not yet serving `/v1/contracts/public_contract`. One copied file is wrong if the payload is still a multi-document description. No X thread turned up that solves this combination.
SRC https://stripe.dev/blog/how-api-changes-flow-into-stripes-developer-products
SRC http://iana.org/go/rfc9111
SRC https://github.com/orgs/community/discussions/144719
SRC https://www.apimatic.io/blog/2022/09/docs-as-code-made-easy-using-apimatic-and-github-actions
SRC https://github.com/marketplace/actions/workflow-dispatch-with-logs
SRC https://www.freecodecamp.org/news/how-to-automate-api-documentation-updates-with-github-actions-and-openapi-specifications/
SRC https://docs.render.com/deploy-hooks
SRC https://spec.openapis.org/oas/
SRC https://github.com/oai/openapi-specification/blob/main/versions/3.1.0.md
SRC https://specification.website/spec/well-known/api-catalog/
SRC https://dev.to/kengo_hakomori_1116/publishing-oas-based-api-doc-on-github-pages-2gb6
SRC https://redocly.com/docs/cli/configuration
SRC https://redocly.com/redocly-cli
SRC https://ones.com/blog/template-for-tracking-owners-and-revalidation-actions-after-a-consumer-driven-contract-test-failure/
SRC https://github.blog/changelog/2022-09-08-github-actions-use-github_token-with-workflow_dispatch-and-repository_dispatch/
SRC https://pkg.go.dev/github.com/kausys/openapi/cache
SRC https://archive.ph/2025.12.08-113234/https://swagger.io/specification/
SRC https://tristandunn.com/articles/deploy-rails-template-with-kamal
SRC https://github.com/github/docs/blob/main/.github/workflows/sync-openapi.yml
SRC https://redocly.com/docs/cli/rules
SRC https://www.hotosm.org/openapi_build/
SRC https://github.com/render-examples/webhook-github-action
SRC https://qiita.com/disk1112/items/0b5a851d15ec3d30ad07
SRC https://github.com/marketplace/actions/openapi-github-pages-documentation
SRC https://apis.io/schemas/openapi/openapi-document/
SRC https://github.com/joho/7XX-rfc
SRC https://docs.github.com/actions/using-workflows/triggering-a-workflow
SRC https://oneuptime.com/blog/post/2025-12-20-repository-dispatch-github-actions/view
SRC https://github.com/orgs/community/discussions/26622
SRC https://apidog.com/blog/api-caching-etag-cache-control/
SRC https://datatracker.ietf.org/doc/rfc9110/
SRC https://github.com/boundary/wireshark/blob/master/epan/dissectors/packet-e212.c
SRC https://docs.github.com/api/article/body?pathname=/de/rest/actions/workflows
SRC https://learn.microsoft.com/en-us/training/modules/github-actions-automate-tasks/2c-configure-github-actions-workflow
SRC https://github.com/peter-evans/repository-dispatch
SRC https://github.com/benc-uk/workflow-dispatch/blob/master/README.md
SRC https://docs.github.com/actions/using-workflows/events-that-trigger-workflows
SRC https://http.dev/etag
SRC https://www.powerduck.com/blog/openapi-etag-optimistic-concurrency-if-match/
SRC https://authsome.ai/blog/github-token-hygiene-for-ai-agents-pats-fine-grained-tokens-github-apps-and-oauth
SRC https://github.com/PaloAltoNetworks/docusaurus-openapi-docs/blob/main/.github/workflows/release.yaml
SRC https://github.com/josephndevv/openapi-typescript/blob/master/README.md
SRC https://github.com/opennextjs/opennextjs-cloudflare/issues/1263
SRC https://docs.github.com/en/rest/actions/workflows#create-a-workflow-dispatch-event
SRC https://github.com/github/docs/blob/main/content/rest/actions/workflows.md
SRC https://www.speakeasy.com/openapi/references
SRC https://www.rfc-editor.org/info/rfc9111
SRC https://github.com/vercel/repository-dispatch/blob/main/packages/repository-dispatch/README.md
SRC https://github.com/httpwg/http-core/blob/main/rfc9110.html
SRC https://warpbuild.com/guides/cross-repository-workflows-github-actions
SRC https://hjp.at/doc/rfc/rfc9727.html
SRC https://abdulkadersafi.com/blog/openapi-typescript-stop-hand-writing-your-api-types
SRC https://x.com/i/status/2117944611100643725
SRC https://iotools.cloud/journal/etag-and-304-conditional-requests-how-browsers-revalidate-without-re-downloading/
SRC https://github.com/cirosantilli/bitcoin-inscription-indexer/blob/master/data/in/0728.txt
SRC https://www.npmjs.com/package/openapi-fetch?activeTab=versions
SRC https://redocly.com/docs/cli/guides/configure-rules
SRC https://www.howtogeek.com/devops/how-to-trigger-github-actions-remotely-using-webhooks/
SRC https://www.rfc-editor.org/info/rfc9110/
SRC https://rfcinfo.com/rfc-8615/
SRC https://redocly.com/docs/platform/project/lint
SRC http://gitmemories.com/drwpow/openapi-typescript/issues/2155
SRC https://github.com/OAI/OpenAPI-Specification/issues/2540
SRC https://redocly.com/docs/resources/ref-guide/
SRC https://github.com/OAI/OpenAPI-Specification/blob/main/versions/3.1.0.md?plain=1
SRC https://spec.openapis.org/oas/3.1/schema/2026-08-03.html
SRC https://github.com/oai/openapi-specification/blob/main/versions/3.1.0.md?plain=1
SRC https://blog.blazingcdn.com/en-us/etag-headers-explained-cache-validation-that-actually-works
SRC https://www.gitmemories.com/stripe/openapi
SRC https://learn.openapis.org/referencing/overview.html
SRC https://docs.github.com/rest/pages/pages
SRC https://github.com/stripe/openapi/actions/workflows/publish.yml
SRC https://www.visuality.pl/posts/kamal-hooks---how-to-track-kamal-deployments-on-github
SRC https://runebook.dev/en/docs/http/rfc9111/section-3.5
SRC https://raw.githubusercontent.com/stripe/openapi/master/README.md
SRC https://doi.org/10.17487/rfc9727
SRC https://zenn.dev/takumi/articles/799337d8aaf9fa
SRC https://docs.github.com/en/free-pro-team@latest/articles/configuring-a-publishing-source-for-your-github-pages-site
SRC https://openapi-ts.dev/cli
