# Implementation brief 3: outcome-evaluator extraction-review removal (U3a)

Worktree: `/home/ivan/.akrogon/worktrees/framework/remove-agent-extraction-u3` (all reads/edits here only). Leaf branch base commit: `1977de2d90e481b02f133f42171f20ced49d4033`.

## 1. Goal

Remove the `extraction-review` unit kind and every website-extraction proof path from the outcome evaluator spine (leaf plan decision D5, criterion 5). The kind exists only to record review-of-script-extracted-data units in the deleted website extraction lane; the kept landing/offer `dev-extract-batch` lane never dispatches `review_only` extraction units, so the kind is unreachable. All other kinds (`ordinary`, `satellite-update`, `rendered-review`, `rendered-variety`) and their evidence stay byte-for-byte. Also migrate the two `batch-lane-rewrite.test.ts` tests that replay the committed website extraction recording so they exercise the same `sync --units` semantics on synthetic writer state instead (the fixture recording itself is deleted by a later unit — do not delete it).

## 2. Numbered acceptance criteria

1. `.claude/skills/_shared/scripts/unit-outcomes.ts`: `UnitKind` is `'ordinary' | 'satellite-update' | 'rendered-review' | 'rendered-variety'`; `kindFor` no longer has the `dev-extract-batch`+`review_only` arm; `domainCheck` no longer names `extraction-review`. All remaining logic unchanged.
2. `.claude/skills/_shared/scripts/batch-lane.ts`: CORRECTED by A — the carve-out at line ~543-558 (`skill !== 'dev-extract-batch'`) stays byte-for-byte verbatim. The locked pin test asserts its exact presence, and the kept landing/offer lane still dispatches dev-extract-batch units that legitimately need the exemption (extraction is the producer of what other skills read). Only if the comment text cites the deleted WEBSITE lane specifically may the comment wording change; otherwise do not touch batch-lane.ts at all. Report what you found in one line.
3. `.claude/workflow/scripts/run-unit-outcome-proof.ts`: the `extraction-review` row is gone from the kinds table (doc header and `EXPECTED_KINDS`-equivalent), `seedExtraction`/`extractWriterPage`/`EXTRACT_*` constants and the whole extraction seed section are deleted; the driver seeds and proves exactly `satellite-update` and `rendered-review`. Nothing else in the driver changes.
4. `.claude/workflow/scripts/run-extract-worker-reads-proof.ts` is deleted entirely if it exists only to prove website extraction worker reads (verify by reading its header/docstring first; if it proves the kept lane's worker reads, return a mismatch with evidence instead).
5. Test migrations (you edit these test files, each commit carrying a `Test-Change:` trailer citing "leaf remove-agent-extraction brief criterion N: extraction-review kind deleted" plus, where an expectation changes, what changed):
   - `.claude/hooks/tests/unit-outcomes.test.ts` line ~753 (`expect(outcome.kind).toBe('extraction-review')`) and any fixture/input driving a review_only dev-extract-batch unit: remove the kind-specific cases; keep every case about `ordinary`/`satellite-update`/`rendered-*` kinds. If a case tests shared machinery THROUGH an extraction-review unit, migrate the case to use a `satellite-update` unit with equivalent shape rather than deleting it.
   - `.claude/hooks/tests/unit-outcome-spine.test.ts` line ~56: drop `'extraction-review'` from the kinds list.
   - `.claude/workflow/scripts/check-unit-outcome-proof.test.ts`: drop the extraction-review entries (lines ~45-52, 530-573) and the replay of `fixtures/unit-outcome/extraction-review/`.
   - Delete the fixture directory `.claude/hooks/tests/fixtures/unit-outcome/extraction-review/`.
   - `.claude/hooks/tests/reader-consistency.test.ts`: remove/adapt only the extraction-extraction lines; grep it first.
6. `batch-lane-rewrite.test.ts` tests 7 and 8 (`sync --units ...` on the recorded website extraction state, using `fixtures/client-voice-spine/website` via `recordedExtraction()`): migrate both onto the synthetic writer fixture machinery already in the same file (`buildFixture`), so `sync --units` selection filtering and refusal validation are tested against a writer manifest + synthetic outcome state. The semantic assertions must stay equivalent: scoped sync re-evaluates only selected rows (test 7), dangling/duplicate/empty ids are refused without writing (test 8). The key difference from the recording: you must construct staleness synthetically (e.g. record complete outcomes, then modify an untouched unit's input or artifact so a whole sync would void it — copy the mechanism the recording exercised: finalize write-back on untouched pages). Delete the `recordedExtraction()` helper and the `RECORDING`/`SITE_REL`/`EXTRACT_*` constants from the test file. Do NOT delete the fixture directory `fixtures/client-voice-spine/` — another unit owns that.
7. `.claude/hooks/tests/removal-pins.test.ts` pins for criterion 5 (`UnitKind` union members, no extraction-review proof seeds, batch-lane carve-out) flip green; pins other units own stay red and are not your concern.
8. Every test suite that passed on base and does not test the deleted kind still passes: `unit-outcomes.test.ts`, `unit-outcome-spine.test.ts`, `check-unit-outcome-proof.test.ts`, `batch-lane-rewrite.test.ts`, `batch-lane.test.ts` (if present), `sync-manifest` / `evaluate-attempt` suites you find by grepping for the files you touched.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/remove-agent-extraction/implementation/scout-outcomes-proofs.md` and `scout-detail-2.md` (read-only, outside the worktree) — line-level inventory.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` (the whole file — understand `kindFor`, `domainCheck`, `reviewArtifactPath`, `evaluateAttempt` before editing).
- `.claude/skills/_shared/scripts/batch-lane.ts` lines 500-620.
- `.claude/workflow/scripts/run-unit-outcome-proof.ts` (whole file).
- `.claude/hooks/tests/batch-lane-rewrite.test.ts` (whole file — the fixture machinery you reuse for tests 7-8).
- `.claude/hooks/tests/removal-pins.test.ts` (read-only green target).

## 4. Change list and needed interfaces

Owned paths: `unit-outcomes.ts`, `batch-lane.ts` (only the carve-out region), `run-unit-outcome-proof.ts`, `run-extract-worker-reads-proof.ts`, `.claude/hooks/tests/unit-outcomes.test.ts`, `unit-outcome-spine.test.ts`, `batch-lane-rewrite.test.ts`, `batch-lane.test.ts` if it exists, `reader-consistency.test.ts` (extraction lines only), `.claude/workflow/scripts/check-unit-outcome-proof.test.ts`, `.claude/hooks/tests/fixtures/unit-outcome/extraction-review/`. Do NOT edit: `fixtures/client-voice-spine/` (later unit), `writer-proof.test.ts` (later unit), `check-extracted-entries.js` or its corpus, blueprints, `parallel.md`, `package.json`, emdash tree, render-paragraph library.

Chunks that must land first: none. Shared test resources: none (scratch repos are per-test temp dirs).

Every commit touching an existing test file carries `Test-Change: <exact path> <source and reason>` per file in the final trailer block.

## 5. Do-not, reasons and exceptions

- Do not alter behavior of the surviving kinds or the sync machinery — the kept lanes depend on it byte-for-byte. batch-lane.ts is verbatim-frozen per corrected criterion 2. Exception: none.
- Do not delete `fixtures/client-voice-spine/` or `writer-proof.test.ts` — a later wave unit owns them; deleting early collides. Exception: none.
- Do not weaken `sync --units` coverage when migrating tests 7-8: the same selection/refusal behaviors must be asserted. Exception: the exact staleness mechanism differs (synthetic vs recorded) — that is the migration itself.
- Do not run `git stash`; WIP-commit then `git reset --soft 1977de2d90e481b02f133f42171f20ced49d4033` and recommit before returning. Exception: none.
- Return a mismatch with evidence instead of changing scope, interfaces or test semantics beyond what the criteria state. Exception: a revised brief from A.

Restating: exclusions prevent lane regressions and wave collisions; only A authorizes deviation.

## 6. Ordered steps

1. Read scout inventories and the owned source files fully. Map every `extraction-review` / extraction-seed occurrence.
2. Skip former step 2 (carve-out examination): corrected criterion 2 freezes batch-lane.ts.
3. Remove the kind from `unit-outcomes.ts` and the seed/driver machinery from `run-unit-outcome-proof.ts`; delete `run-extract-worker-reads-proof.ts` if criterion 4 confirms.
4. Migrate the test files (criterion 5) and `batch-lane-rewrite.test.ts` tests 7-8 (criterion 6).
5. Delete `fixtures/unit-outcome/extraction-review/`.
6. Run targeted commands; iterate to green.
7. Commit(s) with Test-Change trailers, soft-reset squash if needed, report.

Advisory size: about 10-14 files, under 70 turns. Beyond that, mismatch with evidence.

## 7. Commands

Via `akrogon run-check --name <label> -- <cmd>`, citing printed `check <label>: <exit> <path>` lines:

```
akrogon run-check --name u3-unit-outcomes -- bun test --isolate .claude/hooks/tests/unit-outcomes.test.ts
akrogon run-check --name u3-spine -- bun test --isolate .claude/hooks/tests/unit-outcome-spine.test.ts
akrogon run-check --name u3-checkproof -- bun test --isolate .claude/workflow/scripts/check-unit-outcome-proof.test.ts
akrogon run-check --name u3-rewrite -- bun test --isolate .claude/hooks/tests/batch-lane-rewrite.test.ts
akrogon run-check --name u3-reader -- bun test --isolate .claude/hooks/tests/reader-consistency.test.ts
akrogon run-check --name u3-pins -- bun test --isolate .claude/hooks/tests/removal-pins.test.ts
```

Criterion-5 pins in removal-pins must flip green; other red pins are other units'.

## 8. Done-when, evidence and report

Done when criteria 1-8 hold, targeted commands green, commits on worktree HEAD. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results, with check-label log citations>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
