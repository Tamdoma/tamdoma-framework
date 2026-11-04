# Slot B final-shape check

Checked 2026-11-03. Only marked corrections reviewed.

## stale-dispatch-close

2. Holds within the explicitly accepted residual risk. Directory-holder evidence adds the missing owner check. It still does not prove termination of a descendant that closes inherited descriptors, as the proposed design now states. Keep that limitation attached to the closure claim.

## copy-bound-accept

3. Holds. The added boundary criterion distinguishes the normal decision-bearing replacement dispatch from an extra dummy closing dispatch and preserves unrelated failures.

## network-spread

4. Holds. Current floor coverage no longer claims to explain the historical consumer run; the branch-search statement is corrected.
5. Holds for the marked deterministic-proof correction. Handwritten fixtures can prove validation and wiring without claiming changed model behavior. This does not revisit the unmarked ratio decision.
6. Holds. The about-composition subproblem remains explicitly uncovered and #536 remains open.

## about-titles

8. Holds for new allocations, with the already picked preservation of frozen titles.

## content-unit-change

9. Concrete defect: a new manifest path alone does not prevent predecessor proof from satisfying successor status reads when both manifests share a directory/store.
- Evidence, better-than-training, 2026-11-03: `.claude/skills/_shared/scripts/unit-outcomes.ts:172` keeps a request live while its original manifest still matches. `:701` implements `unitStatus` by scanning every request for that unit ID, without selecting the successor request. `.claude/skills/_shared/scripts/batch-lane.ts:664` uses that lookup to write manifest status. By contrast, `.claude/skills/_shared/scripts/unit-outcomes.ts:685` scopes `unfinishedUnits` to the requested manifest.
- What breaks: retain `manifest-v1.yaml` and write `manifest-v2.yaml` beside it. A retained unit gets a new spec path in v2, so its old proof is correctly not transferred. If its old spec/artifact remain unchanged, the v1 proof stays current. Syncing v2 can nevertheless mark that unit complete from v1, contradicting the promised pending successor state and disagreeing with `unfinishedUnits`.
- Required correction: ensure successor consumers select successor-request proof, or explicitly isolate predecessor records from the successor's status store while preserving history. Add this same-ID, changed-spec-path case to the existing transfer/sync boundary proof. Do not rely on merely leaving the old manifest readable at another filename.
