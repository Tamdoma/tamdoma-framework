# Slot B: leaf draft gaps

Draft paths below are relative to the supplied `scratchpad/form-uploads-drafts/form-uploads/` directory. Repository paths and line numbers refer to the inspected base, read 2026-10-15.

## F1 — L3: the real model proof needs a prerequisite, not a doc-only substitute

**Draft:** `drawing-uploads/upload-form-declaration/brief.md:19`: “one real run of the existing forms-provision proof runner ... with two new cases”; `design.md:107`: “whether two case rows and one field assertion ... count as using it or extending it.”

Choose the real run. Literal doc checks cannot prove that the model chooses an attachment field or refuses ambiguity. The existing runner's `FormKeyExpect` has only key, form_id and routes, and `verifyFormKeys` does not inspect `file_upload_field` (`.claude/workflow/scripts/run-formspark-build-wiring-proof.ts:237-280`). Seeds and cases are also compiled into that runner (`:407-463,691-700`). Adding cases using an already-supported shape is ordinary test data, but adding the required output expectation/check extends proof machinery. It is not merely running two existing cases.

**Change:** under standing-design's explicit no-extension rule, put the minimal runner capability in a prerequisite leaf and add it to L3's blocked-by, or obtain an explicit exception before handoff. Keep its existing sessions/pool, prove the extension with accepted and deliberately broken output, then run L3's two cases concurrently and retain the real output for downstream checks. Populate L3 readiness inputs/grants/retained fixtures and trusted roots. Its current empty arrays do not describe that required live run. Doc-only proof is valid only if the operator explicitly narrows the promised model behavior and overrides the standing real-call requirement.

## F2 — L4/L6: the proposed guard location is already after a write

**Draft:** `drawing-uploads/upload-scope-guards/design.md:66`: “runPrep after the preserved projection is read”; `brief.md:16`: “before any write.” L4 `upload-deploy-record/design.md:145` also promises the stale-record halt “before any write.”

`deploy-core.ts:1896-1899` creates `public/` and writes `_headers` before reading the preserved projection at `:1902`. Placing either guard immediately after today's read violates both criteria. Join context also writes hub-check evidence before entering join prep (`:1540`).

**Change:** explicitly move the projection/declaration reads and refusals before the first project mutation. Define whether “any write” excludes diagnostic evidence and failure logs. Test an EmDash/stale-record handoff with `dist_root` and existing `_headers`, not just a handoff that skips the writing branch. L4 should own the reordered reads and L6 consume them.

## F3 — L4/L5: required TypeScript and evidence-schema changes have no owner

**Draft:** L4 `upload-deploy-record/design.md:150` names only the project JSON schema for `worker.uploads`. L5 `upload-deploy-config/design.md:125` adds variants of `static_config_proof`, but its owned-surface list omits the type and log schema.

`dev-cf-workers-deploy/scripts/libraries/contracts.ts:88` defines the worker config type. Its review-off evidence at `:589-592` requires `{main_absent: true, assets_binding_absent: true}`. `data/deploy-log.schema.json:19-27` requires those same constants and forbids extra properties. The proposed upload proof cannot be emitted through that unchanged contract.

**Change:** assign the optional upload record type to L4 and the upload review-off evidence union plus JSON-schema alternative to L5. Keep the plain alternative unchanged. Include validation of an actual emitted upload evidence record, not only the renderer object.

## F4 — L4: the named fixtures do not prove config or commit-list identity

**Draft:** `drawing-uploads/upload-deploy-record/brief.md:21`: “every rendered config and every commit list byte-identical ... shown with the existing test/fixtures/unchanged-output/ fixtures.”

Those fixtures contain live/candidate built pages and resources. Their consumer compares site captures using `compareSites` (`dev-cf-workers-deploy/test/deploy-core.test.ts:7855-7878`), not project config serialization or Git commit arguments.

**Change:** use the existing deploy-core phase fixtures and injected commit/deploy dependencies to compare the plain project config and commit lists. L5 owns rendered-config identity when it changes those renderers. Keep unchanged-output fixtures only for the site-output property they actually exercise. No new runner is needed.

## F5 — L5: Join Mode has no config-render step to modify

**Draft:** `drawing-uploads/upload-deploy-config/design.md:129`: “runJoinBringUp keeps the hub's upload fields when it renders the hub config.”

`deploy-core.ts:1750-1821` checks candidate HEAD, polls the deployment and checks routes. It does not render a hub config. The approved Taken requires the committed config to retain upload fields, not a new join renderer.

**Change:** replace this instruction with preservation/validation of the candidate commit's hub config and a join test that exercises that existing path. State how a candidate that drops the entry or bindings fails. Do not add a render/deploy operation to Join Mode to satisfy the mistaken description.

## F6 — L2/L3: finish the shared HTTP contract

**Draft:** `drawing-uploads/upload-kit/design.md:94`: “multipart/form-data with one file part”; L3 `upload-form-declaration/brief.md:11` describes the browser script without specifying the request encoding or part name.

L2's JSON `{url}` response is explicit, but the request field name and treatment of extra parts are not. The original raw-body prototype in `issues/chart/form-uploads/INTAKE.md:261-267` cannot simply be reused against this new multipart contract. A successful scratch multipart probe does not specify the final client/handler interface.

**Change:** name the single file part and require L3 to send that shape. Define rejection of a missing file, multiple files or unexpected parts, and clarify that the 15 MiB cap measures file bytes. Add a small client-to-real-kit boundary test so two separately stubbed implementations cannot disagree while their tests pass. This can use the existing test runtime, without proof machinery.

## F7 — L3: pending and partial-upload behavior remains an acceptance decision

**Draft:** `drawing-uploads/upload-form-declaration/design.md:109`: “What submit does while an upload is still running. A partial link list must never be sent silently.” `brief.md:24` proves success and isolated failures but not a submit during upload or success followed by failure.

The prototype explicitly counts pending uploads and re-enables submit in `finally` (`issues/chart/form-uploads/INTAKE.md:257-277`). The draft leaves the consequential behavior to planning, while standing-design requires consequential negative/edge cases to be done-criteria at charting.

**Change:** settle and test that submit cannot proceed while uploads are pending. Define whether a failed selection clears all links or retains earlier successes with an explicit visible partial-success message. The current “without files” wording and “partial ... never ... silently” do not select the same unambiguous outcome. Add the chosen mixed-result case to criterion 6.

## F8 — L5: local config assertion is described as deployed-config proof

**Draft:** `drawing-uploads/upload-deploy-config/brief.md:19`: “fails when any of them is missing from the deployed config.”

`assertStaticReviewOffConfig` checks an in-memory candidate (`deploy-core.ts:2759-2775`). `proveReviewOffDeployment` waits for the build and probes widget absence (`:2814-2855`), but does not read back the deployed config. An upload POST/GET probe demonstrates working behavior, not the presence of every configured rate-limit binding or exact path array.

**Change:** distinguish the two guarantees: validate the committed/rendered config structurally, then prove the deployed upload/download behavior after the matching build. If exact deployed binding/routing read-back is intended, name its API, evidence fields and failure test explicitly. Do not label a local assertion as remote proof.
