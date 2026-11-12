# Rebuttal, slot C: log-path-owner (disagreement only)

Evidence: better-than-training, live code at HEAD aeb0b7f825 and a `validateSpecPath` probe run 2026-11-12 from /tmp.

## D1 Judges at dispatch: against the merged "both judges (B,C)" line (my blind pick, withdrawn)

`validateWritePath` (`validate-orchestrator-work.ts:360-375`) returns allowed when a `decideSkillOutputPath` block meets a non-empty agent id and a declared-output window covering the path, and the window covers the declared `log_path`. So for a forked worker's declared log the skill judge never blocks; only the spec-path lane (`hooks/index.ts:83`, no lift) does. Running both at dispatch therefore refuses paths the write allows. Probe today: `logs/testing/admin-add-business-records/2026-11-12-x.md` (registered category, wrong for the folder skill) ALLOW and `logs/writing/write-batch/2026-01-27-batch-003.md` (batch parent folder) ALLOW under `validateSpecPath`, while the skill judge blocks both shapes. My "complementary" claim was wrong where it matters: the undated case is already refused by the spec lane alone (probe: malformed structured logs path). Dispatch calls the exported `validateSpecPath` wrapper only (A,D).

## D2 Date and slug: against "UTC (A,B,C)" and my slug chain (withdrawn, with one condition)

`logBasename` (`batch-size-fit.ts:39-40`) is the one runtime producer: local date plus sanitized id. The UTC examples are proof fixtures whose dates nothing compares, so D wins on one rule, and my phase/batch/unit slug chain is extra branches beside the id that is already unique. Condition: relocate `logBasename` and `localToday` (`batch-size-fit.ts:31-40`) to the builder's home and make `batch-size-fit.ts` import them (shared scripts already import hook infrastructure, `batch-lane.ts:35`). The resolver must not require `batch-size-fit.ts` itself: it imports `context-build`, `context-pages` and an untyped require of dev-build-astro modules (its lines 10-20), which pulls slot-rendering machinery into drafting.

## D3 Batch producer to the builder: against "move batchHandoffJson's folder (B,C)" (withdrawn)

The batch log folder is a caller-supplied positional (`batch-lane.ts create … <log-dir> …`, passed through as `logDirRel`, `batch-size-fit.ts:76`); it names the parent grouping, not the handoff's slot skill (probe: the `write-batch` folder passes the spec lane). A builder keyed on the handoff skill gives the wrong folder (D), and a builder keyed on a caller-passed skill only re-derives a category the dispatch spec judge now checks anyway. Leave the folder with the caller; only the basename rule is shared, per D2.

## D4 Leaves: against "one leaf (A,B,D)" (held)

N4 invites a reply "per item or all as recommended", and its dispatch-contract item as written covers only the resolver fill. One leaf consuming both items hands off only when both are answered yes; a per-item no or a delay on the new dispatch-judge item strands the producer fix that removes the reported class on the normal route. D's reason (the second leaf is one call, too small for its own proof) answers size, not approval coupling, and undersizes leaf 2 after Q5: its proof carries the `.md` scope inventory, the test-fixture path fixes and the no-folder-created test. Two leaves, producer first.

## Q5 Scope: against my (iii) canonical-shape-only; (ii) `.md` only (A) is right

Probe today: `.spec/test/logs/path-policy.md` and an undated canonical-folder `.md` both BLOCK in `validateSpecPath`, so a worker declaring either fails at its Write, and (iii) would miss the first at dispatch. Only (ii) covers every `.md` path the spec lane refuses while leaving script-written `.json` logs (probe: `broadcasting/logs/client-changelog/run.json` BLOCKs in the lane but its script never meets it) as today. On A's two open sub-questions: the `.spec/orchestrator/logs` default sits in `batch-lane.ts` fit/default paths, and an emitted handoff carrying it already fails at the worker's Write under the spec lane (probe BLOCK, and that lane has no window lift), so (ii) changes its timing, not its outcome. A grep of skill scripts reading `outputs.log_path` found readers and no script writing a non-canonical `.md` log for a dispatched handoff; the leaf's inventory done-criterion stays the remover for anything that grep missed.
