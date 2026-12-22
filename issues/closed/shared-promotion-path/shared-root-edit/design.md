# Design: shared-root-edit

## Binding decisions, verbatim

### Signposts (issues/chart/shared-promotion-path/forks/signposts.md `## Taken`)


A's picks under Full autopilot, 2026-12-18, not operator words: 1a 2a 3a 4a 5a.

1a and 2a by the evidence. 3a, 4a and 5a by the earlier record's answers and the standing values (removing over adding, function over form). Rejected: 1b, 2b, 3b, 4b, 5b for the costs above.

Traps avoided: 1a unrelated forks in one chart; 2a a blocked handoff waiting on noise; 3a one more regex per spelling; 4a a parser branch per off-contract file; 5a heavy tests and leftovers.

Nothing dropped.

### shared-spelling (issues/chart/shared-promotion-path/forks/shared-spelling.md `## Taken`)

A's pick under Full autopilot, 2026-12-18, not operator words: a. Decided by signpost 3a and the evidence (M1, M7).

Binding parts:
- Only `promoteSharedDeliverableForHandoff` learns the shared spelling. `deriveSharedDeliverableRoots`, verification, checkpoint verification and the archive script keep their behaviour.
- A shared declaration returns already promoted only when the shared root exists, its record's `original_path` names this workspace's local root, the local root holds no payload or strays, and every obligation is present at shared, resolved with the handoff's output roots as verification resolves them (M6). It repairs a missing marker.
- Every other state refuses with the reason and moves nothing: missing shared root, absent, unreadable or foreign record, local payload beside the shared edit (naming both roots), missing obligation, no active workspace. No first move, replace, record rewrite or archive advice from a shared declaration.

Rejected: b (new guards around two destructive branches), c (no legal in-place edit).

Correction 2026-12-18, A at leaf review 1 (slots/leaf-review-1-B.md F1, F5; skipped batch, seat B): the obligation part reads "every obligation is present under the shared root: a relative declared output is resolved against the handoff's `inputs.output_path` or `output_dir` as verification resolves it, and counts only when the resolved path lies under the shared root". Verification's own candidate list also tries the bare repo path, so a same-named repo file could satisfy it. This applies to shared declarations only; the workspace-spelling already-promoted check stays as it is.

### Standing design

/home/ivan/.akrogon/releases/e4a87d1efc3fc89763cbde21d5485540f4d1f4c8/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the results above are locked; the means are open. Criteria 1 to 6 are new behaviour or refusals with one right answer each. The charting probe `issues/chart/shared-promotion-path/direct/shared-spelling-probe.ts` showed only the path refusal on main; its log is a plain body list, which deliverable verification reads as unresolved log facts, so it is no completion proof. The leaf makes its own recorded runs through `akrogon run-check` against its base and its head, using a script kept outside the worktree (the probe may be adapted) with a valid log as the brief defines it, and quotes the decisive lines. Prefer steps added to the kept files `.claude/hooks/tests/shared-promotion.test.ts` and `.claude/hooks/tests/promotion-recheck.test.ts` over a new file; note that `promotion-recheck.test.ts` uses a synthetic `test-promote` blueprint, so criterion 2 needs a direct `design-create-design-system` dispatch set up in that file's way. Keep reason: a later edit to root derivation or the already-promoted branch can block in-place shared edits again, or move local output over a shared edit, and no kept test uses a shared declaration. Criterion 6's step seeds an existing unrecorded shared root with bytes; the existing archive case names a missing directory, which a widened resolver would also pass. Criterion 7 is the kept workspace-spelling cases, unchanged and green. No build, boot or browser run.

## Leaf architecture

Owned surfaces:
- `.claude/hooks/infrastructure/shared-promotion.ts`: `promoteSharedDeliverableForHandoff` and any private helper it needs to map a shared path to its `<category>/<name>` local counterpart with the nested suffix. `deriveSharedDeliverableRoots` stays local-only and exported as it is.
- For a shared declaration only, the obligation check resolves each relative declared output against the handoff's `inputs.output_path` or `output_dir` as verification does (`outputRootsOf` in `.claude/hooks/infrastructure/deliverable-verification.ts`, exported if needed) and counts it only when the resolved path lies under the shared root, so a same-named file at the repo root never satisfies it. Deliverable verification and the workspace-spelling already-promoted check, which calls `obligationSatisfied` without output roots, stay as they are.
- Payload and stray judgement on the local root reuses `localSubtreeHoldsOutput` and `localEntriesOutsideRel` unchanged.
- Steps in `.claude/hooks/tests/shared-promotion.test.ts` and `.claude/hooks/tests/promotion-recheck.test.ts`.

Interfaces kept: `PromotionResult` fields; refusal messages stay plain text with the roots named. `alreadyPromoted: true` is what posttool (`evaluateVerificationDisposition` in `.claude/hooks/posttool/posttool-core.ts`) and `recheck-completion.ts` read to finish.

Consumers of the changed state:
- `evaluateVerificationDisposition` and checkpoint verification (`.claude/hooks/infrastructure/hook-state-checkpoint.ts`) call `validatedPromotionRoots`, which returns null on a shared declaration, so verification reads the declared shared files directly. Unchanged.
- The conflict emit in `evaluateVerificationDisposition` calls `deriveSharedDeliverableRoots`; null on a shared declaration, so no emit. Unchanged.
- `.claude/hooks/scripts/archive-unrecorded-shared-root.ts` calls `deriveSharedDeliverableRoots` and refuses a shared declaration. Unchanged, proven by criterion 5.
- `writeForwardingMarker` repairs a missing marker on the already-promoted path as today.
- Effective ownership gates the branch as today: promotion returns before any path work when ownership is not shared, so the satellite route of the same skill, which is workspace-owned, never reaches it.
- Open for the plan: whether the shared-path mapping lives beside `deriveSharedDeliverableRoots` as a private function or inline in the promotion function.

Exclusions:
- A shared root promoted from another workspace keeps its "record names a different origin" refusal.
- Handoff validation and the write window for `deliverable_dir` are unchanged.
- First promotion, record writing and archive advice are never reached from a shared declaration.
