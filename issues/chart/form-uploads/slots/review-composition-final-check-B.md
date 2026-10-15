# Slot B final-shape check

## R1 — HEAD-only comparison does not detect edited deployment files

A kit file can match the framework in HEAD while its working copy differs. Bring-up deploys the working tree, and `commitExactFiles` stages working copies. A HEAD-only check can therefore approve different bytes from those actually deployed or committed. Check the working files before local deploy or staging, then check the resulting committed kit before the remote build. Include review deploy in the check points, as the operator asked for every deploy. Name the existing source-commit step that must include the kit before bring-up for sites that never enter review. Prep copying files alone cannot satisfy a committed-HEAD check.

Evidence: **direct repository source**, read 2026-10-15. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2627-2629` runs local Wrangler from the project root. `scripts/libraries/repo-provision.ts:183-202` stages and commits the declared working files. `review-composition-merged.md`, final rebuttal paragraph, says bring-up only pushes HEAD. The proposed final brief omits review deploy from its check-point list despite including it in the commit inventory.

## R2 — The review error needs explicit non-JSON handling

The prototype calls `response.json()` before checking `response.ok`. An empty or HTML ASSETS error rejects there. Its `finally` re-enables submit, but the visible message remains “uploading.” Require the generated browser script to show an upload failure for non-JSON HTTP errors and network failures while allowing attachment-free submission. Verify this through the actual Lens configuration, not only an upload-handler JSON error fixture.

The review POST status is asset-dependent, not the upload handler's JSON 405. Cloudflare's current source resolves the asset intent before rejecting non-GET/HEAD methods: an asset intent yields 405, and an unresolved path yields 404. Authored redirects run earlier. Thus the deployed site's asset output and redirects matter. No deployed review POST was performed in this check, so an exact observed status remains a probe result to record.

Evidence: **direct repository source**, read 2026-10-15. `issues/chart/form-uploads/INTAKE.md:259-277` contains the JSON-before-status code and `finally`. `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs:29-35` forwards the original request to ASSETS and returns non-HTML responses unchanged. **Better-than-training, first-party implementation**, read 2026-10-15: Cloudflare [asset handler](https://raw.githubusercontent.com/cloudflare/workers-sdk/main/packages/workers-shared/asset-worker/src/handler.ts), `getResponseOrAssetIntent` and `noIntent`, and [response types](https://raw.githubusercontent.com/cloudflare/workers-sdk/main/packages/workers-shared/utils/responses.ts). These are source-derived expectations, not deployed evidence.

## R3 — Specify the pre-DNS host and cover review-already-off

Use `config.worker.workers_dev_url` for the upload POST and returned-link GET, with the POST's `Origin` equal to that URL's origin. Keep workers.dev reachable through this proof. “Production upload config” must mean the production entry and bindings with the pre-cutover host settings, not premature application of final domain routes or `workers_dev: false`.

Run the capability check and upload proof before the first DNS mutation even when review is already off or was never enabled. Putting them only inside the review-off transition misses those paths.

Evidence: **direct repository source**, read 2026-10-15. `deploy-core.ts:627-649` distinguishes pre-cutover static config from final domain/worker-host settings. `:2814-2833` waits for the production build and probes `config.worker.workers_dev_url`. `:2863` returns immediately when review is not on. `:3144-3150` places that transition immediately before the DNS work. `storage-abuse.md`, Taken Q4, retains the same-origin Origin check.

## R4 — “No review links exist” overstates the phase guarantee

The proposed bring-up config enables uploads before review, and the review-off probe deliberately creates a workers.dev link before DNS cutover. The same hostname therefore can issue links outside Lens review mode. Replace the claim with “uploads are unavailable while Lens review mode is on.” Retain the test-only and save-real-files instruction for submissions on workers.dev outside that mode, because disabling workers.dev still breaks those links. This requires no additional runtime mode.

Evidence: **direct proposed contract and settled requirements**, read 2026-10-15. The final-check brief enables production upload handling in bring-up and review-off and requires a pre-DNS upload. `storage-abuse.md`, Taken Q3, covers links lost when workers.dev is disabled. `deploy-core.ts:641-649` applies the configured post-go-live workers.dev setting.
