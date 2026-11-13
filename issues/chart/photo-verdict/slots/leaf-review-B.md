# Slot B disagreements

1. **F1: The writer's schema is missing from ownership, and legacy parsing needs an explicit contract.**

   Evidence: draft `photo-verdict-carry/design.md`, “Owned surfaces”, assigns the new fields to `satellite-review-records.ts` but omits `.claude/skills/_shared/libraries/site-review.schema.json`. `writeSiteReview` passes that schema to `writeJsonAtomic`. Its `properties.photos.items` has `additionalProperties: false` and permits neither `input_key` nor `failure`, so criterion 4's output is rejected. `parsePhotoVerdicts` currently reconstructs verdicts, dropping both fields. Also, `verifyRenderedReview` parses before calling `requirePhotoVerdicts` and maps parser failures to `SITE_REVIEW_INVALID`. Requiring the new fields during parsing would prevent criterion 5's specified `PHOTO_VERDICTS_INVALID` and legacy re-run message.

   Exact correction: add `site-review.schema.json` to owned surfaces and state: “The persisted verdict schema permits `input_key` and `failure`. `parsePhotoVerdicts` preserves them when present and accepts their absence on older reviews. `requirePhotoVerdicts` owns the missing-key and missing-failure refusals under `PHOTO_VERDICTS_INVALID`, including the legacy re-run message. Prep rejects legacy verdicts for carry with its stated reason.” Keep writer-output validation consistent with the stamped record.

2. **F2: Adding the carry file to `batch.reads` has no named handoff-field producer.**

   Evidence: draft design, binding Q2 step 2 and “Owned surfaces”, requires the carry file in Turn 1 and `batch.reads`. `.claude/skills/_shared/scripts/check-batch-reads.ts` `checkItems` requires every declared key on every item of that mode. `context-build.ts` `buildContext` also refuses a missing key. Prep's `unitFor` and `varietyUnit` currently emit no carry-input field. The live proof independently constructs its item in `.claude/workflow/scripts/run-unit-outcome-proof.ts` `renderedCaseSeed`, so changing `seedRenderedReviewCase` alone cannot supply that field. The same reads lists serve both site and network-variety units.

   Exact correction: name the existing `context_paths` field as the carry-input interface, add it to both create/review read lists, and name all producers: prep's `unitFor` emits the carry path in `context_paths`, `varietyUnit` emits `context_paths: []`, and `renderedCaseSeed` emits the seeded carry path when present or `[]` for a case without photos. Add `run-unit-outcome-proof.ts` `renderedCaseSeed` to ownership for this handoff wiring, and require committed case manifests to carry the same field. State that this is input-contract wiring through the existing runner, with no new execution or replay mechanism. If the leaf's “no machinery extension” exclusion forbids even that wiring, the current criterion cannot be fulfilled within its ownership and must be resolved before handoff.

3. **F3: Criterion 7 omits the existing case loader's required peer.**

   Evidence: draft `brief.md`, criterion 7, specifies “one anonymized fixture site”. `.claude/workflow/scripts/lib/rendered-review-case.ts` `loadRenderedReviewCase` refuses a case with zero peers, requires every configured site's directory and capture manifest, and checks its referenced PNG and measured files. P3/P4 reached the stub case with peers. They do not establish a single-site case as runnable.

   Exact correction: describe criterion 7's input as “one reviewed anonymized fixture site plus one anonymized peer required by the existing case loader”. In the design, explicitly include the peer's directory, capture manifest and referenced capture files in the new committed case. The peer is fixture input and does not add a judging session.

4. **F4: The changed-state consumer audit is deferred instead of supplied.**

   Evidence: draft design, “Changed state and its consumers”, leaves “list every reader” and whether STATUS/approval/design-request readers depend on photo findings open for planning. Existing consumers can already be named: `.claude/skills/_shared/scripts/unit-outcomes.ts` `parseReviewArtifact`, `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` `gatherSiteReview`, `.claude/workflow/scripts/check-satellite-live-replay.ts` `checkReview`, and `verify-rendered-review.ts` `verifyRenderedReview`/`mergeVarietyFindings`. The design names none of the first three functions. This leaves the implementer to establish the compatibility boundary of the record change.

   Exact correction: replace those open-plan sentences with the named consumer audit. Record that `parseReviewArtifact` uses the parsed review and capture binding, `gatherSiteReview` reports P1 failures, `checkReview` checks bindings/freshness and the envelope result, and the design-request merge consumes design findings. None requires a relevance fail to have a matching photo finding. Preserve those behaviors. Name `parsePhotoVerdicts`, `requirePhotoVerdicts` and `mergeReviewFindings` as the consumers whose photo-field behavior changes.

5. **F5: Criterion 7 puts a session count in a done-criterion.**

   Evidence: draft `brief.md`, criterion 7, begins “One real rendered-review worker session”. `/home/ivan/.claude/skills/chart-issues/assets/shapes.md`, “Preflight and validation”, explicitly refuses a live-run done-criterion naming a session count and assigns that count to the handoff review line. The fresh-session reason is already supplied and need not change.

   Exact correction: start criterion 7 with “A fresh rendered-review worker at its own pin (`meta-batch-slot-1`, Opus 5.5 medium), launched through the existing …” and retain its observable output requirements and fresh-session reason. Keep the intended single judging session in the design/handoff review line and the invocation/session limits in readiness, where they already belong.
