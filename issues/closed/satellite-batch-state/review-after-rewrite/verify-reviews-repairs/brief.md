# Brief: verify-reviews-repairs

## What

Consumes `copy-review-record`'s seal, reader and scoped `record`/`check`, and `assembly-brief-recorded`'s recorded-brief function.

- `prepare-briefs.ts` creates an empty `00-network/copy-review.json` when none exists. It is the only creator.
- Phase keys `reviews_with` and `reviews_route` are declared in `blueprint.schema.yaml`. `phase-actor.ts` `phaseAdmitsSkill` admits the `reviews_with` skill, and `phaseRouteForSkill` returns `reviews_route` for it. `satellite-network-v2.md` declares `reviews_with: write-review-copy` and `reviews_route: satellite` on `content-verify`. `repairs_with` stays one string. (B,C)
- `verify-network.ts` calls the reader after `networkTextFindings` and before `loadCopyCycle`. When `buckets.size === 0` and a page is due, it halts `VERIFY_COPY_REVIEW_DUE`, naming each page and printing the `unit_ids`. `phases/verify.md` dispatches the scoped review under `content-verify`, then reruns the gate.
- `advance-phase.ts` `checkGateRule` refuses while a `reviews_with` record opened in this phase entry is unfinished, and prints the latest-record branch's hints. `repairAcceptedByGateRerun` skips `reviews_with` records.
- `verify-network.ts` writes each page's finding items (judge `direction`, colliding passages) into its repair brief, with a new `page-brief.schema.json` field. `lanes/satellite.md` adds one rule: do not restore what an item removed, and flag a conflict with the writer brief without editing.
- `render-sites.ts` halts `SATELLITE_COPY_REVIEW_DUE: site=<id> page=<slug> rebind=content-review` beside `assertBodyBindings`, before any ledger write.
- One helper runs `record`, `check`, a `DONE` log and the seal through the real CLIs for a review that a caller skips. It is used by `run-satellite-update-replay.ts` (both legs), `run-satellite-cadence-capture.ts` (update leg), `record-fixture-weave.ts`, `record-satellite-write-stage.ts`, and the six test files that run prep and then verify. (B)
- `run-satellite-live-replay.ts` records an expected review-due halt as a failed event with no receipt gate and dispatches the review between the halted gate and the accepted one. `check-satellite-live-replay.ts` accepts that sequence.

## Why

Pages rewritten by content-verify repairs reached the build unreviewed (Tamdoma/tamdoma-framework#868). The review runs inside the phase whose close consumes its seal, so a blocked review stops the close. The walk stays in one phase entry, so the copy cycle's rounds and accepts survive.

## Done-criteria

1. Under `content-verify`, a `write-review-copy` handoff with no `route` passes handoff validation, and direct-mode `inject-context.ts write-review-copy <handoff>` resolves the satellite lane. A phase without `reviews_with` does not admit the skill. `satellite-network-v2.md` passes blueprint frontmatter validation with both keys. Proof: deterministic tests at the validator and inject-context boundaries, red first. (B,C)
2. Take a network with a record where one page was reassembled after its seal. Once its script findings are clear, `verify-network.ts` halts `VERIFY_COPY_REVIEW_DUE` naming that page, printing its `unit_ids` and writing no `repairs.json`, and `copy-judgment-state.json` stays byte-equal. After a seal of that page the run proceeds. With no record the gate runs as today. Proof: one deterministic test at the script boundary, red first.
3. These `content-verify` cycles close: failed gate, repair, halted gate, clean review, clean gate. So does the same cycle with a failed repair (red first). The close refuses after a failed review, an effort-failed review and an unfinished review, and the unfinished refusal prints the running-worker and replay hints. Proof: deterministic cases at the `advance-phase.ts` boundary. (B)
4. A repair brief written for a page with copy findings carries each finding's `direction` and colliding passages and passes `page-brief.schema.json`. Proof: the criterion 2 test.
5. `network-build` halts `SATELLITE_COPY_REVIEW_DUE` on a due page with no ledger change, and renders when the record is absent. Proof: one deterministic test at the `renderSites` boundary.
6. Prep creates the empty record once and leaves an existing record unchanged. The fixture-weave recorder passes real verify with the record present, red first without the helper. The six test flows that run prep and then verify pass with the record present. Proof: deterministic tests at the prep and recorder boundaries. (B)
7. `check-satellite-live-replay.ts` accepts a content-verify sequence of failed gate, repair, review-due halt, scoped review and accepted gate, with three receipt gates, and refuses the old sequence. Proof: the checker's deterministic fixture cases, red first. (B)
