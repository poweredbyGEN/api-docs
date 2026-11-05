# Contract audit evidence

Production OpenAPI SHA256: ef2416e082b794a3744be9bf15e55743ad0b0c794f328897741bf9c5fd7965b2; byte-identical to this checkout: true.
Rails index version: 076a84d11b643d1565e240810b47c178911dc6b833c5d29ad10bee26e1946e44. Parts: creation_card_branches, creation_card_matrix, model_capabilities, user_job_enums, vidsheet_action_schema, vidsheet_operations_schema. Hosted MCP: 19 tools.

## Every card and model in pending Rails publisher

| Card | Model | In committed global enum | In prod matrix | Pair-specific options in committed spec |
|---|---|---|---|---|
| video-motion-control | seedance-2.5-real-face | true | true | absent |
| video-edit | h3-akatz-v1.5 | true | true | absent |
| image-from-text | gemini_2 | true | true | absent |
| image-from-text | gemini_2_lite | true | true | absent |
| image-from-text | gemini_pro | true | true | absent |
| image-from-text | gpt-image-2 | true | true | absent |
| image-from-text | gpt-image-2.5-flare | true | true | absent |
| image-from-text | gpt-image-2.5-sunburst | true | true | absent |
| image-from-text | grok | true | true | absent |
| image-from-text | midjourney | true | true | absent |
| image-from-text | seedream-4.0 | true | true | absent |
| image-from-text | seedream-4.5 | true | true | absent |
| image-from-text | seedream-5.0-pro-less-restriction | true | true | absent |
| video-from-text | gemini-omni-1.1-flash | true | true | absent |
| video-from-text | grok | true | true | absent |
| video-from-text | minimax-h3-max | true | true | absent |
| video-from-text | kling-v3 | true | true | absent |
| video-from-text | seedance-2.0 | true | true | absent |
| video-from-text | seedance-2.0-less-restriction | true | true | absent |
| video-from-text | seedance-2.0-fast | true | true | absent |
| video-from-text | seedance-2.5 | true | true | absent |
| video-from-text | seedance-2.5-less-restriction | true | true | absent |
| video-from-image | gemini-omni-1.1-flash | true | true | absent |
| video-from-image | grok | true | true | absent |
| video-from-image | kling-v2-6 | true | true | absent |
| video-from-image | kling-v3 | true | true | absent |
| video-from-image | minimax-h3-max | true | true | absent |
| video-from-image | seedance-2.0 | true | true | absent |
| video-from-image | seedance-2.0-less-restriction | true | true | absent |
| video-from-image | seedance-2.0-fast | true | true | absent |
| video-from-image | seedance-2.5 | true | true | absent |
| video-from-image | seedance-2.5-less-restriction | true | true | absent |
| video-from-ingredients | wan-3.0-less-restriction | true | true | absent |
| video-from-ingredients | wan-3.0-prime-less-restriction | true | true | absent |
| video-from-ingredients | gemini-omni-1.1-flash | true | true | absent |
| video-from-ingredients | grok | true | true | absent |
| video-from-ingredients | kling-v3 | true | true | absent |
| video-from-ingredients | seedance-2.0 | true | true | absent |
| video-from-ingredients | seedance-2.0-less-restriction | true | true | absent |
| video-from-ingredients | seedance-2.0-fast | true | true | absent |
| video-from-ingredients | seedance-2.5 | true | true | absent |
| video-from-ingredients | seedance-2.5-less-restriction | true | true | absent |
| video-from-talking-avatar | gen | true | true | absent |
| video-from-talking-avatar | seedance-2.5-less-restriction | true | true | absent |
| song | suno-v5-beta | true | true | absent |
| song | suno-v4.5plus-beta | true | true | absent |
| song | suno-v5.5-beta | true | true | absent |

Cards without model rows: captions, lip-sync, lip-sync-trim, media, raw-text, speech-from-text, text, text-overlay, video-from-image-from-text. All 17 cards lack an exact enumerated list in the committed OpenAPI schema.

## Exact pending rule changes from prod


All per-model label and option values are in audit.json modelRows, compared against the live MCP reads in hosted-card-audit.json.

## Every documented route

| Method and path | Source host | Evidence / gaps |
|---|---|---|
| GET /me | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: error_codes |
| GET /workspaces | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| POST /x402_credit_purchase | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: request_example, response_schema, response_example, error_codes |
| GET /agents | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| POST /agents | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| GET /agents/{agent_id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| PATCH /agents/{agent_id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| DELETE /agents/{agent_id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: error_codes |
| PUT /agents/{agent_id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| GET /agents/{agent_id}/avatars | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| POST /agents/{agent_id}/avatars | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: request_example, error_codes |
| DELETE /agents/{agent_id}/avatars/{id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: error_codes |
| GET /persisted_tokens | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| POST /persisted_tokens | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| PATCH /persisted_tokens/{id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| DELETE /persisted_tokens/{id}/revoke | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: error_codes |
| DELETE /persisted_tokens/revoke_all | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| POST /vidsheet | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| GET /vidsheet/{sheet_id} | https://api.gen.pro/v1 | Incomplete: response_example, error_codes |
| POST /vidsheet/{sheet_id}/clone | https://api.gen.pro/v1 | Incomplete: request_example, response_example, error_codes |
| GET /vidsheet/{sheet_id}/rows | https://api.gen.pro/v1 | Incomplete: description, response_example, error_codes |
| POST /vidsheet/{sheet_id}/rows | https://api.gen.pro/v1 | Request schema differs from prod Rails wire contract; Request schema differs from pending Rails projection; Incomplete: description, request_example, response_example, error_codes |
| GET /vidsheet/{sheet_id}/rows/{row_id} | https://api.gen.pro/v1 | Incomplete: description, response_example, error_codes |
| POST /vidsheet/{sheet_id}/rows/{row_id}/duplicate | https://api.gen.pro/v1 | Incomplete: request_example, response_example, error_codes |
| PUT /vidsheet/{sheet_id}/rows/update_positions | https://api.gen.pro/v1 | Incomplete: description, request_example, response_example, error_codes |
| GET /vidsheet/{sheet_id}/columns | https://api.gen.pro/v1 | Incomplete: description, response_example, error_codes |
| POST /vidsheet/{sheet_id}/columns | https://api.gen.pro/v1 | Request schema differs from prod Rails wire contract; Request schema differs from pending Rails projection; Incomplete: description, request_example, response_example, error_codes |
| POST /vidsheet/{sheet_id}/columns/{column_id}/duplicate | https://api.gen.pro/v1 | Incomplete: description, request_example, response_example, error_codes |
| PATCH /vidsheet/{sheet_id}/columns/update_positions | https://api.gen.pro/v1 | Incomplete: description, request_example, error_codes |
| GET /vidsheet/{sheet_id}/cells/{cell_id} | https://api.gen.pro/v1 | Incomplete: description, response_example, error_codes |
| PATCH /vidsheet/{sheet_id}/cells/{cell_id} | https://api.gen.pro/v1 | Request schema differs from prod Rails wire contract; Request schema differs from pending Rails projection; Incomplete: request_example, response_example, error_codes |
| PATCH /vidsheet/{sheet_id}/cells/{cell_id}/set_default_user_job | https://api.gen.pro/v1 | Request schema differs from prod Rails wire contract; Request schema differs from pending Rails projection; Incomplete: request_example, response_example, error_codes |
| POST /vidsheet/{sheet_id}/cells/{cell_id}/layers | https://api.gen.pro/v1 | Request schema differs from prod Rails wire contract; Request schema differs from pending Rails projection; Incomplete: request_example, response_example, error_codes |
| GET /vidsheet/{sheet_id}/cells/{cell_id}/layers/{layer_id} | https://api.gen.pro/v1 | Incomplete: description, response_example, error_codes |
| PATCH /vidsheet/{sheet_id}/cells/{cell_id}/layers/{layer_id} | https://api.gen.pro/v1 | Request schema differs from prod Rails wire contract; Request schema differs from pending Rails projection; Incomplete: description, request_example, response_example, error_codes |
| DELETE /vidsheet/{sheet_id}/cells/{cell_id}/layers/{layer_id} | https://api.gen.pro/v1 | Incomplete: description, error_codes |
| POST /vidsheet/{sheet_id}/cells/{cell_id}/layers/{layer_id}/duplicate | https://api.gen.pro/v1 | Request schema differs from prod Rails wire contract; Request schema differs from pending Rails projection; Incomplete: description, request_example, response_example, error_codes |
| PUT /vidsheet/{sheet_id}/cells/{cell_id}/layers/update_positions | https://api.gen.pro/v1 | Incomplete: description, request_example, error_codes |
| POST /vidsheet/{sheet_id}/cells/{cell_id}/generate | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| POST /vidsheet/{sheet_id}/cells/{cell_id}/layers/{layer_id}/generate | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| GET /generations/{generation_id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| POST /generations/{generation_id}/stop | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| POST /generations/{generation_id}/continue | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| POST /transcriptions | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| POST /vidsheet/{sheet_id}/cells/{cell_id}/render | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| GET /vidsheet/{sheet_id}/global_variables | https://api.gen.pro/v1 | Incomplete: response_example, error_codes |
| POST /user_jobs | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: error_codes |
| GET /user_jobs | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| GET /user_jobs/{id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: error_codes |
| PUT /user_jobs/{id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: request_example, error_codes |
| POST /schedule/with-post | https://python.gen.pro | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: response_example |
| GET /schedule/posts | https://python.gen.pro | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| GET /schedule/post/{post_id} | https://python.gen.pro | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| PATCH /schedule/post/{post_id} | https://python.gen.pro | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| DELETE /schedule/post/{post_id} | https://python.gen.pro | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| PATCH /schedule/post/{post_id}/published | https://python.gen.pro | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry |
| DELETE /schedule/post/{post_id}/published | https://python.gen.pro | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| GET /templates/projects | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| GET /templates/projects/{slug} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| POST /templates/spreadsheets/{slug}/clone | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| GET /organizations | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| POST /organizations | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| GET /organizations/{organization_id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| PATCH /organizations/{organization_id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| DELETE /organizations/{organization_id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: error_codes |
| GET /content_resources | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| POST /content_resources | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| GET /content_resources/{id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| PATCH /content_resources/{id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, error_codes |
| DELETE /content_resources/{id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, error_codes |
| GET /asset_libraries | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| POST /direct_upload | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| POST /agent/run | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| POST /audio/mixes | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| GET /agent/runs/{run_id} | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| POST /agent/runs/{run_id}/approve | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| POST /agent/runs/{run_id}/stop | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: error_codes |
| GET /agent/conversations | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| GET /agent/conversations/{id} | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| GET /agent/conversations/{id}/pending | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry |
| PATCH /agent/conversations/{id}/pending/{pending_id} | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry |
| DELETE /agent/conversations/{id}/pending/{pending_id} | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry |
| GET /agent/conversations/{id}/session-preferences | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| PATCH /agent/conversations/{id}/session-preferences | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| POST /ideas/{idea_id}/expand | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: request_schema, request_example, response_schema, response_example, error_codes |
| GET /agent/ideas | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| PUT /agent/ideas/{id}/status/{status} | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: request_schema, request_example, response_example, error_codes |
| GET /agents/{agent_id}/core | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| PATCH /agents/{agent_id}/core | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| DELETE /agents/{agent_id}/core | https://agent-core.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| GET /agents/{agent_id}/proof-of-genesis/backups | https://agent-core.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| POST /agents/{agent_id}/proof-of-genesis/backups | https://agent-core.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| DELETE /agents/{agent_id}/proof-of-genesis/backups/{backup_id} | https://agent-core.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| GET /agents/{agent_id}/watchlists | https://agent-core.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| POST /agents/{agent_id}/watchlists | https://agent-core.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| GET /agents/{agent_id}/watchlists/{watchlist_id} | https://agent-core.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| PATCH /agents/{agent_id}/watchlists/{watchlist_id} | https://agent-core.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| DELETE /agents/{agent_id}/watchlists/{watchlist_id} | https://agent-core.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: response_example, error_codes |
| POST /agents/{agent_id}/watchlists/{watchlist_id}/sources | https://agent-core.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: request_example, response_example, error_codes |
| DELETE /agents/{agent_id}/watchlists/{watchlist_id}/sources | https://agent-core.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| DELETE /agents/{agent_id}/watchlists/{watchlist_id}/sources/{source_id} | https://agent-core.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| GET /agents/{agent_id}/recurring-jobs | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| POST /agents/{agent_id}/recurring-jobs | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| PATCH /agents/{agent_id}/recurring-jobs | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| DELETE /agents/{agent_id}/recurring-jobs | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_schema, response_example, error_codes |
| POST /agents/{agent_id}/recurring-jobs/defaults | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: request_schema, request_example, response_example, error_codes |
| GET /agents/{agent_id}/recurring-jobs/{job_id} | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| PATCH /agents/{agent_id}/recurring-jobs/{job_id} | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| DELETE /agents/{agent_id}/recurring-jobs/{job_id} | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_schema, response_example, error_codes |
| POST /agents/{agent_id}/recurring-jobs/{job_id}/pause | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_schema, request_example, response_example, error_codes |
| POST /agents/{agent_id}/recurring-jobs/{job_id}/resume | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_schema, request_example, response_example, error_codes |
| GET /agent/ideas/{idea_id} | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_schema, response_example, error_codes |
| POST /agents/{agent_id}/core/complete-profile | https://agent-core.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_example, response_schema, response_example, error_codes |
| POST /agents/{agent_id}/core/linked-accounts | https://agent-core.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| DELETE /agents/{agent_id}/core/linked-accounts/{linked_account_id} | https://agent-core.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_schema, response_example, error_codes |
| POST /agents/{agent_id}/core/reference-images | https://agent-core.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| DELETE /agents/{agent_id}/core/reference-images | https://agent-core.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| GET /agents/{agent_id}/monitoring/effective | https://agent-core.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_schema, response_example, error_codes |
| POST /agents/{agent_id}/recurring-jobs/{job_id}/duplicate | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| POST /agents/{agent_id}/recurring-jobs/{job_id}/test-run | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_schema, request_example, response_example, error_codes |
| POST /analyze/clip_moments | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_example, response_schema, response_example, error_codes |
| GET /analyze/jobs/{job_id} | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| POST /analyze/research | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| POST /analyze/synthesis | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| POST /analyze/trends | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| POST /audio_matching_jobs | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| GET /aura/proxy-locations/cities | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| GET /aura/proxy-locations/countries | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| GET /characters | https://api.gen.pro/v1 | Incomplete: response_example, error_codes |
| POST /characters | https://api.gen.pro/v1 | Incomplete: request_example, response_example, error_codes |
| POST /characters/{character_id}/looks | https://api.gen.pro/v1 | Incomplete: request_example, response_example, error_codes |
| POST /characters/{character_id}/talking_characters | https://api.gen.pro/v1 | Incomplete: request_example, response_example, error_codes |
| GET /characters/{character_id}/talking_characters/{id} | https://api.gen.pro/v1 | Incomplete: response_example, error_codes |
| GET /characters/{id} | https://api.gen.pro/v1 | Incomplete: response_example, error_codes |
| PATCH /characters/{id} | https://api.gen.pro/v1 | Incomplete: request_example, response_example, error_codes |
| DELETE /characters/{id} | https://api.gen.pro/v1 | Incomplete: response_schema, response_example, error_codes |
| POST /characters/{id}/copy | https://api.gen.pro/v1 | Incomplete: request_example, response_example, error_codes |
| POST /content_resources/from_url | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| GET /credit_balance | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| GET /credit_plans | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| GET /credit_transactions | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| POST /eleven_labs_job | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| POST /generate_voice_description | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| POST /generate_voice_sample | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| POST /hume_ai_sample | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| GET /hume_ai_sample/status | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| GET /ideas/directions | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| POST /ideas/generate | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_example, response_schema, response_example, error_codes |
| GET /ideas/jobs/{job_id} | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| POST /ideas/preferences | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| DELETE /ideas/preferences | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| POST /ideas/recreate | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_schema, response_example, error_codes |
| POST /ideas/reimagine | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_schema, response_example, error_codes |
| POST /ideas/{idea_id}/create-video | https://agent.gen.pro/v1 | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_schema, request_example, response_schema, response_example, error_codes |
| GET /organizations/{organization_id}/user_organizations | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| POST /organizations/{organization_id}/user_organizations | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, error_codes |
| DELETE /organizations/{organization_id}/user_organizations/{id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, error_codes |
| POST /payment | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| PUT /platform/disconnect/{platform} | https://python.gen.pro | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| POST /platform/get_authorization_url | https://python.gen.pro | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| POST /platform/get_oauth_account | https://python.gen.pro | Route belongs to another service; Rails public_contract publishes no facts for it; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| PUT /projects/{id}/set_project_share | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| GET /recommended_sounds | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| POST /seat_checkout | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| GET /sound_libraries | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| POST /subscription_upgrade | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| POST /user_jobs/estimate | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| POST /user_shared_agents | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, error_codes |
| GET /user_shared_agents/{id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| PUT /user_shared_agents/{id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, error_codes |
| DELETE /user_shared_agents/{id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, error_codes |
| GET /user_voice_resources | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| POST /user_voice_resources | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| GET /user_voice_resources/{voice_id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| DELETE /user_voice_resources/{voice_id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, error_codes |
| POST /video_recreate_job | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| POST /vidsheet/actions | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |
| GET /vidsheet/{id}/generations | https://api.gen.pro/v1 | Incomplete: description, response_example, error_codes |
| GET /vidsheet/{sheet_id}/cells/{cell_id}/available_variables | https://api.gen.pro/v1 | Incomplete: description, response_example, error_codes |
| GET /vidsheet/{sheet_id}/operations | https://api.gen.pro/v1 | Incomplete: description, response_example, error_codes |
| GET /vidsheet/{sheet_id}/operations/last | https://api.gen.pro/v1 | Incomplete: description, response_example, error_codes |
| POST /vidsheet/{sheet_id}/validate_video_layout | https://api.gen.pro/v1 | Incomplete: description, request_example, response_example, error_codes |
| GET /voice_resources | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| GET /voice_resources/{voice_id} | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, response_example, error_codes |
| POST /x402_credit_purchase/settle | https://api.gen.pro/v1 | No route evidence in served Rails Vidsheet contract; Pending public_contract has no operation entry; Incomplete: description, request_example, response_example, error_codes |

## Pending Rails routes absent from documented surface

- DELETE /v1/vidsheet/{id}: publishes operationId, parameters.
- DELETE /v1/vidsheet/{vidsheet_id}/columns/{id}: publishes operationId, parameters.
- DELETE /v1/vidsheet/{vidsheet_id}/global_variables/{id}: publishes operationId, parameters.
- DELETE /v1/vidsheet/{vidsheet_id}/rows/{id}: publishes operationId, parameters.
- GET /v1/vidsheet/action_schema: publishes operationId.
- GET /v1/vidsheet/build_quote: publishes operationId, requestBody.
- GET /v1/vidsheet/global_variables_template: publishes operationId.
- GET /v1/vidsheet/{vidsheet_id}/rows/delta: publishes operationId, parameters.
- PATCH /v1/vidsheet/{id}: publishes operationId, parameters, requestBody.
- PATCH /v1/vidsheet/{vidsheet_id}/columns/{id}: publishes operationId, parameters, requestBody.
- PATCH /v1/vidsheet/{vidsheet_id}/global_variables/{id}: publishes operationId, parameters, requestBody.
- PATCH /v1/vidsheet/{vidsheet_id}/rows/{id}: publishes operationId, parameters, requestBody.
- POST /v1/vidsheet/card_from_job: publishes operationId.
- POST /v1/vidsheet/from_idea: publishes operationId.
- POST /v1/vidsheet/validate_card: publishes operationId, requestBody.
- POST /v1/vidsheet/{id}/ask: publishes operationId, parameters, requestBody.
- POST /v1/vidsheet/{id}/import_global_variables: publishes operationId, parameters.
- POST /v1/vidsheet/{vidsheet_id}/global_variables: publishes operationId, parameters, requestBody.
- POST /v1/vidsheet/{vidsheet_id}/operations/redo: publishes operationId, parameters.
- POST /v1/vidsheet/{vidsheet_id}/operations/undo: publishes operationId, parameters.
- POST /v1/vidsheet/{vidsheet_id}/rows/duplicate_last: publishes operationId, parameters.
- POST /v1/vidsheet/{vidsheet_id}/rows/seed_test_data: publishes operationId, parameters.
- PUT /v1/vidsheet/{id}: publishes operationId, parameters, requestBody.
- PUT /v1/vidsheet/{vidsheet_id}/cells/mass_update: publishes operationId, parameters, requestBody.
- PUT /v1/vidsheet/{vidsheet_id}/cells/{id}: publishes operationId, parameters, requestBody.
- PUT /v1/vidsheet/{vidsheet_id}/cells/{spreadsheet_cell_id}/layers/{id}: publishes operationId, parameters, requestBody.
- PUT /v1/vidsheet/{vidsheet_id}/columns/mass_update: publishes operationId, parameters, requestBody.
- PUT /v1/vidsheet/{vidsheet_id}/columns/{id}: publishes operationId, parameters, requestBody.
- PUT /v1/vidsheet/{vidsheet_id}/global_variables/{id}: publishes operationId, parameters, requestBody.
- PUT /v1/vidsheet/{vidsheet_id}/rows/mass_update: publishes operationId, parameters, requestBody.
- PUT /v1/vidsheet/{vidsheet_id}/rows/{id}: publishes operationId, parameters, requestBody.

## Baselines

Existing x-schema-status missing (allowance 16):
- POST /ideas/{idea_id}/expand
- PUT /agent/ideas/{id}/status/{status}
- DELETE /agents/{agent_id}/recurring-jobs
- POST /agents/{agent_id}/recurring-jobs/defaults
- POST /agents/{agent_id}/recurring-jobs/{job_id}/pause
- POST /agents/{agent_id}/recurring-jobs/{job_id}/resume
- GET /agent/ideas/{idea_id}
- POST /agents/{agent_id}/core/complete-profile
- DELETE /agents/{agent_id}/core/linked-accounts/{linked_account_id}
- GET /agents/{agent_id}/monitoring/effective
- POST /agents/{agent_id}/recurring-jobs/{job_id}/test-run
- POST /analyze/clip_moments
- POST /ideas/generate
- POST /ideas/recreate
- POST /ideas/reimagine
- POST /ideas/{idea_id}/create-video

| Dimension | Missing | Allowance |
|---|---|---|
| description | 104 | 104 |
| request_schema | 7 | 7 |
| request_example | 93 | 93 |
| response_schema | 14 | 14 |
| response_example | 160 | 160 |
| error_responses | 0 | 0 |
| error_codes | 180 | 180 |

Exact per-dimension route lists: audit.json completenessMissing; every deficit is also listed in the route table above.

The live wire contract covers Vidsheet operations and aliases; it is not an inventory of all Rails routes. No mutation is invoked to infer undocumented behavior. Routes outside that population have explicitly unverified serving/response semantics.
