# Slot B review, 2026-11-23

- Base and target (`origin/main`) `31ce50938fd8fb4aa9e284ebd3fdde64528ed6c5`
- Reviewed head `4f2ce15b096c4ed360c26112f130b56387fbd122`
- Verdict `fix`

## Fixes

### F1. Batch handoffs lose their declared directory at close

The shipped `seo/satellite-network-v2` blueprint sends `content-verify` repairs to `write-satellite-batch`. The documented repair lane emits these handoffs through `batch-lane.ts` and `batchHandoffJson` (`.claude/skills/_shared/scripts/batch-size-fit.ts:56`). Each has both `outputs.deliverable_dir` and `work.items`. This gate closes through `advance-phase --gate-handoff`, so there is no `--manifest` root to cover the gap (`.claude/workflow/orchestrator/parallel.md`, Repair Lane, and `advance-phase.ts:1109`).

`closingRecordRoots` (`.claude/hooks/infrastructure/hook-state-checkpoint.ts:1051`) uses the admission baseline, which `captureStepBaseline` builds from the item paths whenever the handoff has items. The no-baseline branch uses the same item rules. A probe using the shipped batch handoff writer, the actual baseline capture and close helpers committed `service.md` and left sibling `notes.md` untracked under the declared directory. This violates the brief and Q5's directory sweep. P1 has no `work.items`, and P5 lets `--manifest` supply the directory. Derive the sweep root from the handoff's `outputs.deliverable_dir` and cover a batch close through `--gate-handoff` or a non-manifest advance.

### F2. A staged rename leaves the source deletion behind

An operator can run `git mv` to rename a tracked output inside the declared root before approval. Git then emits a single rename entry. `parsePorcelainPath` (`.claude/hooks/infrastructure/git-ops.ts:101`) keeps the destination only, so `commitPhaseClose` (`.claude/hooks/infrastructure/step-commit.ts:616`) commits the new path and reports success while leaving the old path's deletion staged. The kept probe ran the real helper after `git mv out/old.md out/new.md`. HEAD contained only `A out/new.md` and `git status --porcelain -- out` still printed `D  out/old.md`. The close must enumerate both in-root changes as required by the brief. Cover an in-root staged rename and preserve the root boundary for moves across it.

### F3. Two existing sweep tests fail against the changed return contract

`.claude/hooks/tests/close-attempt-records.test.ts:120` and `:154` invoke the real `deleteBlueprintPhaseRecords` and still expect a list of deleted dispatch keys. The leaf changes the return value to roots; both cases receive `[]`. The report's test command omits this affected suite. Update the obsolete return assertions under the cited plan D2 contract or preserve the old return contract, while retaining the assertions for dispatch and attempt deletion, entered-slot retention, and idempotence. Both failures are caused by this diff.

### F4. No positive proof of direct-mode same-handoff retry transfer

Brief criterion 4 requires Git evidence that a direct-mode same-handoff retry commits the predecessor's pages. The implementation cites `step-commit-retry-ownership.test.ts`. Its positive unchanged-page case T1 at line 255 is in blueprint mode and checks the files in HEAD after the phase advances. The new sweep also reads the same item paths, so that final commit can satisfy T1 if the retry transfers nothing. The direct-mode T7 case checks the negative case where the predecessor never finished. The direct-mode case in `close-attempt-records.test.ts:330` checks receipt retention, with no Git assertion. The current proof cannot detect a regression of the required behavior. Keep a positive direct-mode boundary case that fails when retry transfer is disabled and preserves the step-level ownership assertions in the changed tests.

## Verification

- The implementation's `akrogon verify` receipt `044d27fd-0f3d-4692-8c28-286104178ecc` is green, with `hooks:typecheck` passing. It ran on `491bb88b8c`; the reviewed trailer-only commit has the same tree `0c9372dd288c5b61e79dc56e110cc0207173b2af`. Log `implementation/check-cheap-1795468892939-3858018.log`.
- The implementation's final isolated run passed 223 tests. Its tested replacement for the nonexistent `hook-state-rewind.test.ts` was `manual-phase-close.test.ts`. That file runs the real `rewindChecked` and includes RW3's hold-staging assertion. It preserves the planned rewind observation, and the retry and P1–P5 cases still ran. The planning logs have the pre-change reds and P2's deliberate outside-root commit red. Logs `implementation/check-leaf-tests-1795468859880-3849255.log`, `implementation/check-plan-red-1795467252406-773049.log`, and `implementation/check-plan-red-t2-1795467291538-790295.log`.
- `check review-b-criteria` exit 0, 206 pass. I ran the five named criterion and regression files plus `manual-phase-close.test.ts` with the planned `bun test --isolate --timeout=30000`. Log `implementation/check-review-b-criteria-1795469197257-4094204.log`.
- `check review-b-planned` exit 1, 235 pass and two failures in `close-attempt-records.test.ts`. This rerun added the affected existing suite to the implementation's seven files. Log `implementation/check-review-b-planned-1795469155280-4063608.log`.
- `check review-b-batch-roots` exit 1 and `check review-b-staged-rename` exit 1. The final clean-status assertions reproduced F1 and F2 in disposable local repositories. Logs `implementation/check-review-b-batch-roots-1795469228821-4116875.log` and `implementation/check-review-b-staged-rename-1795469169293-4079353.log`.
- `git diff --check` passed. No covered operation or paid run was used. The budget ledger showed no matching reservation.

## Docs and test citations

`.claude/workflow/orchestrator/invoke-contract.md` still describes the live held-file listing correctly. `.claude/docs/phase-lifecycle.md` still describes the same checkpoint and verification conditions. The handoff schema defines `deliverable_dir` as a directory even for item batches, which supports F1. No `AREA.md` changed.

All five changed test paths match akrogon's `src/test-files.ts`, and all have branch trailers in `origin/main..HEAD`.

| Commit | `Test-Change` path | Source judgment |
|---|---|---|
| `cb19de40db` | `.claude/hooks/tests/phase-close-commit.test.ts` | The brief and #802 justify the new close tests. The planning logs demonstrate their red cases. |
| `668470f109` | `.claude/hooks/tests/phase-advance-decisions.test.ts` | Brief criterion 4 and plan D2/D6 justify replacing close-time hold assertions with roots and empty holds. The test exercises the decision; P5 separately verifies a commit at the CLI. |
| `491bb88b8c` | `.claude/hooks/tests/step-commit-retry-ownership.test.ts` | Q5 supports committing held pages under a declared directory at close. The citation does not establish that fixture-only item paths are declared directories, or that checking the final close commit preserves the original retry proof. See F1 and F4. |
| `4f2ce15b09` | `.claude/hooks/tests/held-files.test.ts` | Brief criterion 4 and plan D6 justify removal of the `commit pending at phase close` assertions; the tests retain the completion hold reason and record deletion checks. |
| `4f2ce15b09` | `.claude/hooks/tests/step-commit-baseline.test.ts` | Brief criteria 1 and 4 justify clean-root and no-new-hold assertions at close. The changed tests still check step ownership or hold evidence at the boundary where distinction matters. |

## check.repair, 2026-11-23

Slot A found no Fixes. Slot B split the four findings on reviewed head `4f2ce15b096c4ed360c26112f130b56387fbd122`.

### F3. Corrected sweep return expectations

Commit `bcb7339a98`. Under design Q5 and plan D2, replaced the two `[dispatchKey]` expectations with `[]` for the log-only record and `['out/units']` for an explicitly declared output directory. The repeat sweep still returns `[]`. Direct lookup by the full dispatch and attempt keys verifies deletion even when the keys contain dots. Entered-slot retention still has its original checks.

- Old expectations red on the reviewed head, two failures in `implementation/check-review-b-planned-1795469155280-4063608.log`.
- With dispatch deletion deliberately disabled, both corrected cases failed. The first found the live key and the second got the same root back on the repeat sweep. `implementation/check-repair-b-f3-break-sweep-1795469407231-493497.log`.
- With the deletion restored, all 14 cases passed with unchanged runner and scope. `implementation/check-repair-b-f3-sweep-1795469410453-496263.log`.

### F4. Added the positive direct-mode retry proof

Commit `d5d40042e8c3a077dc9c7487085d00b2da808aa4`. Brief criterion 4 now has a positive case in the existing `step-commit-retry-ownership.test.ts` suite. The case uses real admission and completion against a temporary Git repository. A blocked attempt leaves a page and no commit. A verified retry of the same handoff leaves the page untouched, then Git HEAD contains its exact bytes. Existing test expectations are unchanged.

- With `resolveRetryTransfers` bypassed at its sole call, the old T1 case still passed via the blueprint close sweep. The new direct case failed because the retry committed nothing. `implementation/check-repair-b-f4-break-transfer-1795469912184-565659.log`.
- With the original product code restored, the new case, the corrected close-record cases, P1–P5, and the existing rewind and retry suites passed under `bun test --isolate --timeout=30000`. All 238 tests passed across the eight files used in the expanded review run. `implementation/check-repair-b-criteria-1795469925563-2394557.log`.
- `bun run hooks:typecheck` passed. `implementation/check-repair-b-typecheck-1795469928516-2394560.log`.

The repair commits contain test changes only. The reviewed base was `31ce50938fd8fb4aa9e284ebd3fdde64528ed6c5`. During these proofs, `origin/main` advanced; the two repair commits are on the reviewed branch. The `check.fix` pass owns its branch refresh and verification.

### Handed to A

- F1 needs a product change and a new close regression. Use the handoff's `outputs.deliverable_dir` for sweep roots; cover a batch handoff with both a directory and item paths on a close without `--manifest`. Existing fixtures in `held-files.test.ts` and `phase-advance-decisions.test.ts` seed roots through the baseline. The retry-ownership suite has blueprint fixtures with item paths and no directory. Update those fixtures or expectations as needed for the declared-root contract, including the distinction between the retry's step commit and the later close commit.
- F2 needs a product change and a new Git-boundary regression. Cover both sides of a staged rename inside a declared root and keep any changed path outside the declared roots out of the commit.

## check.review after repair, 2026-11-23

- Prior review `31ce50938fd8fb4aa9e284ebd3fdde64528ed6c5..4f2ce15b096c4ed360c26112f130b56387fbd122`.
- Rebased handoff `889c3e2cb7fae6e482f129572d34971189d2a90b..6ba2d6bba7`. I ran the report's range comparison. All seven original patches match and both B repair commits append. A second range comparison through `a160eb7cefef9efdd433ea101b36becce1c8d149` matches the two B repairs and shows exactly four A repair commits. No conflict changes appeared.
- Reviewed head `a160eb7cefef9efdd433ea101b36becce1c8d149`.
- Verdict `fix`.

### F1. The repaired batch sweep still takes roots from step items

R6 now commits a sibling in the declared directory. The implementation adds that directory to `record.baseline.roots` or `resolveStepOutputs(handoff)` in `hook-state-checkpoint.ts:1054`. Those inputs contain item paths. An item outside the directory makes itself a sweep root, so F2's boundary filter also accepts it. When the directory is absent, the function returns item roots instead of an empty set. This leaves brief criterion 2 and design Q5 open. The phase-close scope is the handoff's declared directory plus the manifest root where applicable. Keep step ownership and its item roots on the step commit path.

The boundary probe used the batch handoff constructor with a declared directory and a step item outside it, then captured the real admission baseline and ran the collector and commit helpers. The output-dir validators accepted `seo/network/output/`; Git HEAD recorded both its `notes.md` and the outside operator draft `seo/other-draft/page.md`. This directly violates criterion 2. `implementation/check-recheck-b-root-boundary-1795471620849-1631826.log`.

### F2. A quoted rename origin now aborts the whole close commit

R7 passes for the ASCII in-root rename and outbound boundary move. The new index-absent parser in `.claude/hooks/infrastructure/git-ops.ts` assumes the rename origin can be JSON-decoded. Default Git porcelain uses C quoting and emits UTF-8 bytes as octal escapes. A normal operator rename `git mv out/café.md out/menu.md` yields `R  "out/caf\303\251.md" -> out/menu.md`. The parser keeps the octal escapes as backslashes, then path normalization converts them to separators. The new source pathspec `out/caf/303/251.md` makes `git commit --only` refuse the whole commit, including the ASCII destination that the earlier code had been able to enumerate. The repo stays dirty after close, contrary to the brief's all-changed-paths contract. The direct Git reproduction is `implementation/check-recheck-b-quoted-rename-1795471191554-1550606.log`. A NUL-delimited status read with rename detection disabled can expose the deletion and addition as independent raw paths and remove the new quoting parser.

### Verified repairs and evidence

- F3 and F4 remain green on the rebased head. The 240-test isolated run includes both corrected sweep cases, the positive direct retry, P1–P5, R6/R7 and rewind hold staging (RW3). `implementation/check-fix-suite-1795471062891-1189789.log`.
- The R6 and R7 fail-before runs show the expected dirty-root failures. The final tests, including the added destination-directory setup, both pass. `implementation/check-repro-r67-1795470186541-3076065.log` and `implementation/check-repro-r67-1795471045619-1152051.log`.
- Verify receipt `33fe7d25-82d8-40dc-89cc-050aafb018dd` is exit 0 on this exact head and tree `433780bb1a90e73bdbc1639945f230fcb137e689`. Cheap includes hooks typecheck. The targeted failures contradict behavior beyond the existing green tests. No paid run was used.
- Repair trailers for `.claude/hooks/tests/phase-close-commit.test.ts` are present on `f81db8eb95` and `a160eb7cef`. The former adds the two named review reproductions. The latter adds a missing directory required by Git before the outbound rename. No existing case was removed or filtered from the 240-test run. No `AREA.md` changed.

## check.repair round 2, 2026-11-23

Reviewed head `a160eb7cefef9efdd433ea101b36becce1c8d149`. Both fixes require a product change and regression coverage for inputs missing from the existing suite. The 240-test green run and the two red review probes establish that the unchanged suite passes with both defects present. The probes were written by B in this leaf. Under the repair split, both code-and-test pairs go to A.

F1 repeated because the first repair added the directory to the step's roots, and R6 exercises only an item inside the directory. The source search found one shared `closingRecordRoots` helper called by both collection paths at all three advance sites. The manual `--manifest` path adds its own root separately. F2 reached a previously untested input because R7 uses ASCII filenames. The new `gitStatusIndexAbsent` parser has one caller, the close commit. Keep the phase-close path change scoped there so existing step-level Git behavior and retry proofs are preserved.

### Handed to A

- F1 needs code and a regression. Collect dispatch roots solely from `outputs.deliverable_dir`, with zero dispatch roots when it is absent, as brief criterion 2 and design Q5 require. Preserve manifest root collection. Add a close test with an outside item and an in-directory sibling, and cover the no-directory result. Update baseline-only fixtures where they need to declare a directory to exercise a close, while preserving the separate step ownership assertions. Red evidence `implementation/check-recheck-b-root-boundary-1795471620849-1631826.log`.
- F2 needs code and a regression. Exercise a real `git mv` from a non-ASCII name with Git's path quoting enabled, and keep the existing ASCII and across-boundary rename cases. Use raw paths for both sides, for example a single NUL-delimited status read with rename detection disabled, so a quoted source cannot abort the close commit. Red evidence `implementation/check-recheck-b-quoted-rename-1795471191554-1550606.log`.

## check.review after repair round 2, 2026-11-23

- Prior review `889c3e2cb7fae6e482f129572d34971189d2a90b..a160eb7cefef9efdd433ea101b36becce1c8d149`.
- Rebased handoff `ebf3f03b6c184a52714fa132c8d12d8f5e7ac58b..073dbe0dbd6c7fbe8ea2b57e2db0fb41b6faa32b`. The prescribed range comparison matched all 13 prior patches. The repair adds five commits without conflict changes.
- Reviewed head `3a061ec931614e94b792db195e0cab08b4f3a7b3`.
- Verdict `fix`.

### Verified repairs

- F1 code now collects only `outputs.deliverable_dir`. The declared-directory half of R8 keeps the outside draft dirty and commits the inside sibling. Manifest coverage P5, completed coverage P3 and direct retry coverage remain green.
- F2 replaces the quoting parser with one NUL-delimited status read with rename detection disabled. R9 commits both sides of the staged `café.md` rename. R7 still covers ASCII and the outbound boundary. The repro log shows R8 and R9 failing before the product fixes. `implementation/check-repro-r89-1795471851426-3443121.log`.
- The final eight-file run is green with 242 tests, including F3, F4 and RW3. `implementation/check-fix-suite-1795472266289-448999.log`. Verify receipt `14593f99-ec37-4971-8ae3-d8fcbb49bf3c` is green on the exact head and tree `cabc8db364ac009d46664a4cc427cef99ae6b025`, including hooks typecheck.
- The four changed test paths have trailers in `7faaf4c354`, `ae34064436` and `3a061ec931`. The new cases cite the review probes. The seed updates follow Q5's directory-only rule and preserve assertions for deletion, retention and step retry ownership. No `AREA.md` changed or paid run was used.

### F5. The new no-directory assertion cannot detect fallback sweep roots

The fixture added in R8's no-directory half names the exact item path `out-r8items/only.md`. The per-step commit consumes its only change before approval. The assertion checks `out-r8items/side.md`, which would remain untracked even if the close swept the exact item path. Temporarily returning `resolveStepOutputs(handoff)` when the directory is absent made R8 pass and left all 242 affected tests green. This leaves the brief's explicit no-root outcome and criterion 2 unguarded. Keep an item dirty into the close, with the step commit excluded or prevented from taking those bytes, and verify the item remains outside the close commit. This is a test-only correction. The product change was restored and the worktree is clean.

Probe logs `implementation/check-recheck-b-no-directory-proof-1795472380097-714085.log` and `implementation/check-recheck-b-no-directory-suite-1795472415954-786937.log`.

## check.repair round 3, 2026-11-23

F5 repaired in `09f2d80419d1aeaadcacd8564580c910320ebd3b`. Brief criterion 2 and design Q5 require an undeclared item to stay outside the close commit. The old R8 assertion observed a sibling Git could never enumerate from the exact item path. The revised checkpoint fixture edits the exact item after completion, advances by approval, and verifies the edit remains dirty while HEAD holds the completed bytes. The outside-directory half of R8 and all other cases still run. The product source is unchanged by this commit.

- With the old fallback restored temporarily, the old assertion passed all 242 tests. `implementation/check-recheck-b-no-directory-suite-1795472415954-786937.log`.
- The same fallback made revised R8 fail after the checkpoint advanced. Git status became clean because the close committed the undeclared edit. The eight-file run had 241 passes and one failure. `implementation/check-repair-b-f5-break-boundary-1795472508052-964740.log`.
- With the production implementation restored, all 242 tests passed over the same eight files and cases. `implementation/check-repair-b-f5-criteria-1795472522767-1002480.log`.
- `akrogon verify` passed on commit `09f2d80419d1aeaadcacd8564580c910320ebd3b`, tree `80d3ded79ed351f86a4ee0a4d4ec1d4d93bf47af`, receipt `bf4eff07-f468-4299-9feb-d8e14b179f08`. The configured cheap check includes hooks typecheck. `implementation/check-cheap-1795472551382-1016735.log`.

F5 is closed. No fixes remain for A.
