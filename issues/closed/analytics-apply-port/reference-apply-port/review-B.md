# Slot B review

- Pass `check.review`, 2026-11-22.
- Base `a17c7e8269094bc4eb5b4bc65db38e470828f4ef`.
- Reviewed head `cee46488af87ab5c0f8fb2f4b04dca1143acfec8`.
- Verdict `fix`.

## Fixes

**F1. Applying analytics can publish a client's unpublished GTM edit.** A GTM approver can edit an existing tag, for example pause it, and save the workspace with Create Version without publishing it. On a first apply to that container, or when the intended tracking differs from live, `buildOnLive` compares only resource kinds and names. The live and draft lists match even when tag settings differ. The script builds on the draft, preserves that unrelated tag, publishes the new snapshot, and reports `readback.matched: true` because the content check covers the intended analytics resources. The client's draft becomes live without their publish approval. Buffalo commit `f187d5f13` added the guard. This is the publish-over-client-edits gap the chart says `UNPUBLISHED_VERSION_AHEAD` closes (analytics-port map, “Publish over client hand edits”). [Guard and publish path](/home/ivan/.akrogon/worktrees/framework/reference-apply-port/.claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts:393), [Google's tag pause behavior](https://support.google.com/tagmanager/answer/7679308?hl=en), [Google's save-without-publishing workflow](https://support.google.com/tagmanager/answer/6107163?hl=en), [Google's workspace snapshot contract](https://developers.google.com/tag-platform/tag-manager/api/reference/rest/v2/accounts.containers.workspaces/create_version).

The local diagnostic reused the port's stateful Tag Manager fake and the clarity-disabled import. Live v1 had the client's tag active. Draft v2 paused that same tag. `runApply` published v3 with the client tag paused and returned `readback.matched: true` (one publish call). `check review-b-unpublished-tag: 0 implementation/check-review-b-unpublished-tag-1795373352164-3594262.log` confirms the observation.

The copied tests cover added tag names and identical empty snapshots. The guard needs to refuse a changed unpublished snapshot before publishing, with a proof that a same-name change leaves the live version unchanged. C1 locks this file to the Buffalo R1 blob. Slot A needs to settle the correction against that lock before the default publish path lands.

## Docs and scope

- Opened the [analytics tracking guide](/home/ivan/.akrogon/worktrees/framework/reference-apply-port/.claude/docs/analytics-tracking.md), linked from `.claude/README.md:38`, and traced the changed OAuth setup and both GTM arms to the three website blueprints, `api/check-credentials.md`, `apply/execute-run.md`, and the two scripts. The OAuth setup path exists. The shared catalog drops the two deleted connector rows. No `AREA.md` is in the diff.
- The guide's older overview still claims the apply provisions containers and properties. Its setup section at lines 759–768 already tells readers to supply existing IDs, and each supported website blueprint collects those IDs before preflight. This predates the port. A supported workflow that relies on the overview to supply those IDs would make the mismatch blocking.
- The diff matches the plan's scope for the Search Console connector and reference index. The design assigns stale per-run outputs and the paid execute-branch runner to `apply-proves-its-run`, and live readback to `buffalo-live-readback`. No live or paid command ran in this review. The leaf has no grants or budget reservations. The implementation's interrupted wiring run has its clearance record and a completed green rerun.

## Verification

- The exact reviewed head has a green `akrogon verify` leaf receipt `d93e92cb-b2f5-4330-b40f-98dffda2d7a9`, exit 0 for `cheap` in `implementation/check-cheap-1795372620913-1266093.log`.
- C1's kept implementation log `check-c1-byte-identity-final-1795371736159-207374.log` records 157 byte-identical copies and 9 removals against the rebased base. C2's regeneration check `check-u4-coverage-check-lane-1795364297567-3990012.log` passed. The template merge has the saved `check-u3-envexample-1795364158256-3891330.log` proof.
- C3's named runners match the plan. Read back each of the eleven named results, including `prepare-offer-import.js --self-test` with `[PASS]`. The cheap receipt supplies current `contracts:verify`, both typechecks, the secret-env index verifier, `test:open-event-items` and `test:wiring-checks`. The four other self-test/gate inputs and the prepare-offer-import script have no later changes.
- C4's frozen install passed (`check-c4-frozen-install-1795370329644-3188276.log`). `zod` is declared and locked. `test:analytics-config` is in cheap and ran 43 tests across three files there. Its one ignored file ran independently in the same cheap invocation via `test:open-event-items` with 8 passes. Those two invocations cover all four current `SK/test/` files and new files still join the directory run. The earlier unscoped command failed the single-reach check on `open-event-items.test.ts` (`check-c3-wiring-checks-1795367649453-1568324.log`). The scoped command passed that check, preserving the planned cases (`check-c3-wiring-checks-1795368828891-365085.log` and the cheap receipt).
- C5's kept search `check-c5-removed-names-final-1795364329150-4140180.log` returned zero references.

- Independent C1, C2 and C5 reread on the committed head confirmed all 157 blob hashes and 9 deletions, 13 exact three-way merge results, the resolved catalog with 18 entries and four columns, and zero tracked references to the nine removed paths. The nine lines flagged in A's general merge marker log all belong to the prescribed catalog resolution. `check review-b-port: 0 implementation/check-review-b-port-1795373356046-3367151.log`.
- The two changed analytics hook test files outside the cheap runner passed with 12 tests on the committed head. `check review-b-analytics-hooks: 0 implementation/check-review-b-analytics-hooks-1795373354133-3323174.log`.

## Test-Change trailers

All 108 modified or removed paths matched by the installed `test-files.ts` rule have a trailer. The 27 extra trailers are for R1 additions. The 132 copies cite the R1 blobs, which the C1 hashes verify; those fixtures and tests carry the corresponding serializer, gate and default-election contract changes as a batch. The two hook test merges remove references and exemptions for the deleted procedures while keeping unrelated framework assertions. The coverage trailer cites the scanner and the matching `--check` result above.

`02e500c288` · merged R0..R1 hunks from Buffalo reference 12d61837f onto framework drift (no expectations hand-edited)

- `.claude/hooks/tests/analytics-config-contracts.test.ts`
- `.claude/hooks/tests/validate-handoff-schema.test.ts`

`02e500c288` · regenerated by bun .claude/hooks/tests/scan-context-loading.ts after subroutine removals

- `.claude/hooks/tests/context-loading-coverage.md`

`542f769e9d` · copied byte-identical from Buffalo reference R1 12d61837f

- `.claude/hooks/tests/analytics-preflight-election.test.ts`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply/configured-pass/analytics-apply-branch.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply/configured-pass/analytics-config.yaml`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply/configured-pass/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply/configured-pass/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply/configured-pass/outputs.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply/configured-wrong-target-fail/analytics-apply-branch.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply/configured-wrong-target-fail/analytics-config.yaml`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply/configured-wrong-target-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply/configured-wrong-target-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply/configured-wrong-target-fail/outputs.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply/declined-gtm-import-pass/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply/declined-gtm-import-pass/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/analytics-apply/declined-gtm-missing-import-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/SCHEMA.md`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/apply-elected-gtm-pass/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/apply-elected-gtm-pass/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/bare-array-consent-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/bare-array-consent-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/clarity-disabled-pass/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/clarity-disabled-pass/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/dropped-resource-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/dropped-resource-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/duplicate-import-id-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/duplicate-import-id-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/duplicate-resource-name-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/empty-clarity-constant-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/empty-clarity-constant-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/internal-field-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/internal-field-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/literal-filter-arg-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/literal-filter-arg-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/missing-consent-key-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/missing-consent-key-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/missing-container-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/missing-container-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/missing-import-file-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/missing-import-input-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/missing-import-intent-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/missing-import-intent-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/noncanonical-type-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/noncanonical-type-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/structural-pass/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/structural-pass/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/unresolved-trigger-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/unresolved-trigger-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/unresolved-variable-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/unresolved-variable-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/unsupported-version-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/unsupported-version-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-clean-add-pass/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-clean-add-pass/gtm-export-after.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-clean-add-pass/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-missing-after-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-missing-after-fail/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-missing-before-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-missing-before-fail/gtm-export-after.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-missing-import-fail/gtm-export-after.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-missing-import-fail/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-missing-preview-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-missing-preview-fail/gtm-export-after.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-missing-preview-fail/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-other-offer-changed-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-other-offer-changed-fail/gtm-export-after.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-other-offer-changed-fail/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-planned-missing-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-planned-missing-fail/gtm-export-after.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-planned-missing-fail/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-resource-deleted-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-resource-deleted-fail/gtm-export-after.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-resource-deleted-fail/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-shared-ref-reuse-pass/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-shared-ref-reuse-pass/gtm-export-after.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-shared-ref-reuse-pass/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-undeclared-add-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-undeclared-add-fail/gtm-export-after.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-undeclared-add-fail/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-wrong-measurement-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-wrong-measurement-fail/gtm-export-after.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-wrong-measurement-fail/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-wrong-trigger-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-wrong-trigger-fail/gtm-export-after.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/diff-wrong-trigger-fail/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/gate-clean-pass/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/gate-clean-pass/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/gate-name-missing-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/gate-name-missing-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/gate-params-missing-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/gate-params-missing-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/gate-path-missing-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/gate-path-missing-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/gate-shared-drift-fail/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/gate-shared-drift-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/prepare-clarity-enabled/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/prepare-first-offer/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/prepare-missing-clarity/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/prepare-missing-measurement/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/prepare-missing-public-id/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/prepare-rerun-idempotence/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/prepare-second-offer/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/prepare-second-offer/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-config-id-drift-fail/expected-error.txt`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-config-id-drift-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-config-id-drift-fail/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-config-id-drift-fail/offer-slug.txt`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-constant-config-kept/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-constant-config-kept/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-constant-config-kept/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-constant-config-kept/offer-slug.txt`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-destination-config-kept/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-destination-config-kept/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-destination-config-kept/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-destination-config-kept/offer-slug.txt`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-drifted-shared-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-drifted-shared-fail/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-first-offer-empty/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-first-offer-empty/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-legacy-config-kept/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-legacy-config-kept/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-legacy-config-kept/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-legacy-config-kept/offer-slug.txt`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-name-missing-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-path-missing-fail/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-second-offer/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-second-offer/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-second-offer/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-shared-ref-reuse/gtm-container-import.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-shared-ref-reuse/gtm-desired-state.json`
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-shared-ref-reuse/gtm-export-before.json`
- `.claude/skills/arch-create-analytics-config/test/apply-gtm-api.test.ts`
- `.claude/skills/arch-create-analytics-config/test/click-selector.test.ts`
- `.claude/skills/arch-create-analytics-config/test/declined-import.test.ts`

## check.repair · 2026-11-22

Reviewed both slots on `cee46488af87ab5c0f8fb2f4b04dca1143acfec8`. Slot A recorded two nits and no Fixes. Slot B recorded F1. The worktree is clean and the existing criterion proofs still apply. The saved local reproduction for F1 shows that v3 inherited the paused tag from draft v2, made one publish call, and reported a successful readback. Evidence is in `implementation/check-review-b-unpublished-tag-1795373352164-3594262.log`.

### Handed to A

- **F1 — Unpublished GTM edit goes live.** Locked brief C1 and the design's copy rule require the Buffalo R1 bytes. Both `scripts/apply-gtm-api.ts` and `test/apply-gtm-api.test.ts` match their R1 blobs, so changing the guard or adding the regression there needs the byte-identity decision resolved first. The existing stateful fake can prove that a saved, same-name tag edit leaves the live version in place and makes zero publish calls.

Slot B made no code changes or commits. Requested phase `check.fix`.

## check.review · 2026-11-23

- Previous base and reviewed head `a17c7e8269094bc4eb5b4bc65db38e470828f4ef` and `cee46488af87ab5c0f8fb2f4b04dca1143acfec8`.
- Handed-off base and head `1c80d8e70ca98723831ffe14400546ac5b89950d` and `5e53202c1e6b9321aa5d5dc33ef522dc4a2ee851`.
- The independent range-diff matched all eight port commits and isolated the new repair `5e53202c1e`. The repair diff is limited to the guard and the added regression. Its `Test-Change:` trailer identifies the exact test path and the saved same-name GTM edit from the F1 scenario. The amended brief C1 and design D10 O1 authorize these two changes.
- The repaired head’s `akrogon verify` receipt `e1688f9d-9f1c-4f09-ba63-d26e07bf343a` passed `cheap`. The kept log `implementation/check-cheap-1795419812691-2233852.log` shows 44 passed across the three analytics files, including the paused-tag regression. The case proves the halt and zero GTM writes. GA4 key-event handling still precedes the guard.

- The paused-tag regression failed on the exact Buffalo R1 script blob and passed on the repaired head. Reclassified against the refreshed base, 155 copied blobs matched and 9 deletes were absent. Direct diff inspection confirmed only the authorized guard and regression differ in the two exceptions. `check review-b-f1-recheck: 0 implementation/check-review-b-f1-recheck-1795420585033-2145862.log`.
- C2's scanner, C3's five checks outside cheap, and the C5 removed-path search passed on the repaired head. `check review-b-current-criteria: 0 implementation/check-review-b-current-criteria-1795420585928-2608559.log`.
- Added trailer on `5e53202c1e`: `Test-Change: .claude/skills/arch-create-analytics-config/test/apply-gtm-api.test.ts appends the same-name draft regression case (fails on R1 blob, passes with the guard)`. The red and green runs substantiate the trailer.

### F1 follow-up

The pause case is fixed. The publish-over-draft defect still applies to template-only changes. A client can edit an existing custom tag template in the Template Editor and save a version without publishing. GTM's version response stores the template separately in `customTemplate[]`; the tag using it can keep its ID and all settings. The repaired `resourceContent` compares only the `variable`, `trigger` and `tag` collections and reports equality for those versions. GTM versions a workspace from the latest snapshot, so the analytics publish carries the unapproved template update onto the live site. This is the same F1 outcome and the amended C1 content guard still needs to prevent it. [Template editing](https://developers.google.com/tag-platform/tag-manager/templates), [save without publishing](https://support.google.com/tagmanager/answer/6107163?hl=en), [version response](https://developers.google.com/tag-platform/tag-manager/api/reference/rest/v2/accounts.containers.versions), [workspace version creation](https://developers.google.com/tag-platform/tag-manager/api/reference/rest/v2/accounts.containers.workspaces/create_version).

The local diagnostic ran the repaired `runApply` against the existing stateful fake with a template in both snapshots and revised template data only in v2. It observed one publish call, live v3 carrying the v2 template, and `readback.matched: true`. `check review-b-unpublished-template: 0 implementation/check-review-b-unpublished-template-1795420582219-2336625.log` is the completed reproduction. A regression for the same draft should leave live v1 in place with zero publish calls.

The OAuth guide names `UNPUBLISHED_VERSION_AHEAD` and links to the apply script. The repair changes no documentation or `AREA.md`. No live or paid operation ran.

Verdict `fix`. F1 remains open.

## check.repair · 2026-11-23

F1 is repaired on `639a79303ab20344bbd065b97db8bc804c2e6442` (base `1c80d8e70ca98723831ffe14400546ac5b89950d`).

- The earlier fix reused the import readback comparison over tags, triggers and variables. GTM puts custom templates and other version resources in separate collections. `buildOnLive` now compares every nonempty resource collection in the live and latest snapshots. The comparison disregards collection order and preserves nested list order. Searched tracked JS and TS for `UNPUBLISHED_VERSION_AHEAD`, `version_headers:latest`, `tagmanager.googleapis.com`, `:create_version` and `:publish`. This is the only foreign-draft comparison. The readback comparator checks the expected analytics import and has a separate contract. [GTM version schema](https://developers.google.com/tag-platform/tag-manager/api/reference/rest/v2/accounts.containers.versions).
- Regression commit `c9ceffeee4`, followed by guard commit `639a79303a`. The new test saves a template edit while leaving its tag unchanged. The previous guard resolved instead of rejecting. The repaired guard halts `UNPUBLISHED_VERSION_AHEAD`, makes zero GTM writes and leaves v1 live. The same test invocation was red then green. `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1795420718716-3384187.log` and `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1795420829393-3612667.log`.
- Both regressions also failed when run against the exact R1 script blob, as amended C1 requires. That subrun is in `implementation/check-repair-b-f1-port-1795420899307-3758501.log`. The scope check in the same command flagged a removed R1 comment. The final commit preserves it. C1's copy check found 155 identical copies and 9 absent deletions. The separate scope check passed for the two authorized exceptions, direct diff inspection confirmed their scope, and the C5 search found zero references. The Bun equality check confirmed the collection and nested list ordering semantics. `check repair-b-final-criteria: 0 implementation/check-repair-b-final-criteria-1795420955368-3866861.log`.
- `akrogon verify` receipt `73c551fb-0598-42d7-a93c-e2123b1672a6` is green on the final commit. The planned analytics runner passed 45 tests, including both regressions, and the typechecks passed. Log `implementation/check-cheap-1795420978106-3867366.log`. The guard and its test are the only product files changed since the re-check. C2 and C3's separate gate self-tests exercise the scanner, docs and fixtures proof paths, which did not change. No live or paid operation was used.
