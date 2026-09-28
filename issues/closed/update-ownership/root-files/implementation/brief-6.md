# Brief-6: repair F1 verbatim-shipped markerless refusal (R7)

## 1. Goal

Fix review-A F1 (leaf `root-files`, reviewed head `63d38d556`): a markerless consumer holding a verbatim old-release shared file is refused instead of adopted, because the `shippedTexts` build skips the HEAD blob even when that blob is a shipped tuple. Implements plan note R7 without weakening any criterion or failing test.

## 2. Numbered acceptance criteria

1. `run-factory-update.ts` `shippedTexts` build drops the HEAD-blob and incoming-blob skips: every walked tuple blob is read once via the existing cache and stored deduped per shared path (R7).
2. Red then green: a new `root-markerless` verbatim case (consumer `package.json` byte-identical to older release v1, consumer `CLAUDE.md` byte-identical to older release v0, incoming v2, three-release walk) exits 1 with the two false refusals before the fix and adopts after (block replaced byte-exact, `scripts.build` takes incoming).
3. Never-shipped refusals still fire: existing `root-markerless` never-shipped block and key cases stay exit 1 (a never-shipped blob has no release tuple, so the dropped skips cannot admit it).
4. No regressions: `genesis`, `lifecycle-first-adoption`, all `markerless-*`, both `transition-*`, all `root-*`, `check-output`, `install`, `marker-atomicity`, `recovery`, `lifecycle-edits`, `lifecycle-clean`, `check-mode` pass; `bun run skills:typecheck` and the §7 command pass.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/root-files/plan.md` (D2, D5, A12, R5-R7)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/root-files/review-A.md` (F1 with live reproduction, N2)
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (shippedTexts build near `readShippedTuples`)
- `.claude/skills/admin-factory-update/test/root-markerless.fixtures.ts` (three-release pattern to copy for criterion 2)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (smallest diff; delete the skip, add one case)

## 4. Change list and needed interfaces

Files relative to `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/root-files`:

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (R7 only: delete the blob-skip condition; keep the walk set, cache and dedupe untouched).
- `.claude/skills/admin-factory-update/test/root-markerless.fixtures.ts` (append the criterion-2 case; keep existing cases green).

Binding facts:

- Quoted failure (review-A, reproduced live): markerless run exits 1 with `refusal: CLAUDE.md … block differs` and `refusal: package.json scripts.build consumer value never shipped` for verbatim v0/v1 files. Per D5/A12 the block must be replaced byte-exact and the script must take incoming.
- Why the skips are safe to drop: tuples come only from release history, so a never-shipped consumer blob has no tuple and still refuses; equal head/incoming blocks short-circuit `unchanged` via R5 before provenance; key matching consults provenance only when H differs from N, so the incoming blob can never falsely match.
- The verbatim case shape: `setupPair({marker:"none", frameworkBase: v0, frameworkUpdate: v1})`, consumer keeps verbatim v0/v1 shared bytes, manual framework v2 commit + `publishRelease` + fetch, run with `runRunnerWithGenesis(dir, args, pair.oldReleaseSha)`. Assert exit 0, `CLAUDE.md` block replaced byte-exact, `scripts.build` takes incoming, marker written, one commit.
- Interfaces, output lines and refusal wordings are frozen; this repair changes rule behavior only where F1 proves it wrong.

## 5. Do-not, reasons and exceptions

- Do not touch any other prod or fixture file: the defect is one skip condition plus one missing case. Anything more returns a mismatch with conflict, code evidence and the smallest correction. Exception: a revised brief from B.
- Do not weaken any criterion or existing assert to go green (no `--overwrite` additions, no expectation edits outside the new case). A green run that required weakening is a failed repair, not a pass.
- Do not change the walk set, the file-ownership `shipped` matching, R5 or R6: they are correct and pinned by green fixtures.
- Do not run the whole `run-fixtures.ts` suite: B reruns it after this unit. Run only §7 plus the §6 file set.
- Do not commit, do not write under `issues/` in the worktree, do not open or write `.env*`, delete scratch and stop every registry before finishing.
- Restated: two files only (skip deletion plus one case); criteria frozen (weaken nothing); walk and R5/R6 frozen (mismatch, not drift); targeted files only (full suite is B's); no commits, no worktree `issues/`, no `.env`, no leftover scratch or listeners.

## 6. Ordered steps

1. Append the verbatim case to `root-markerless.fixtures.ts`, run it, record the red output (criterion 2).
2. Delete the blob-skip condition in the `shippedTexts` build (criterion 1); rerun to green and confirm never-shipped cases still refuse (criteria 2-3).
3. Run the criterion-4 file set with `bun <file>` from the test dir, then `bun run skills:typecheck` and §7.

Advisory size: about 2 files, under 20 turns.

## 7. Commands

Changed-test command (run with this exact base):

```bash
export AKROGON_BASE=d7d4d0b4f4ba948e6e2f1b0a6d80b0673a9084d7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted verification for this unit (not the full suite): the §6 file set plus `bun run skills:typecheck`.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted red/green outputs for the verbatim case, never-shipped refusal evidence and results for every §6 file, typecheck and changed-test output. Keep limitations and unverified criteria explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
