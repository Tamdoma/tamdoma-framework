# Review A: held-file-list

Base `be597f3f52`, reviewed head `e08bb7c7fa` (6 commits over base). Verified against brief done-criteria, design Taken/H1–H7/L1–L5, plan D1–D8 and the criterion→proof table.

## Verification evidence

- `check proof-held-files-2: 0` — 10/10 (C1–C6)
- `check proof-baseline-2: 0` — 13/13 (incl. C2b two-record checkpoint sweep)
- `check proof-decisions: 0` — 128/128 (C2 decide sweep)
- `check proof-checkpoint-skip: 0` — 16/16 (C6 checkpoint output + empty silence)
- `check proof-step-commit-suite: 0` — 18/18; `check proof-typecheck: 0`
- `verify leaf e08bb7c7fa: green` (cheap receipt); earlier head `15be2f9270` red on three lint errors in leaf files, all repaired in `e08bb7c7fa` — leaf-caused, correctly not covered.
- `check-u1-*` logs from the prior pass cover the U1 unit proofs.

## Judgment

- D1–D8 implemented as written: strict-owned `held_files` with preserve clause, pure `applyHeldFiles`, funnel `finally` write on every exit, sweep in `deleteBlueprintPhaseRecords` with `loadGitConfig().enabled` and `replace:false`, pruning reader with two batched git calls outside the lock, four print points + reader script, `printHolds` gone.
- `commitStepOutputs` never-throws and its `StepCommitResult` contract hold; the disabled early-return correctly bypasses `finally`. No caller runs it inside `mutateHookStateStrict`, so the record write nests no lock.
- Liveness rule matches H4/H5: file drops on tracked+HEAD+clean, missing-once on untracked-delete, roots on porcelain-empty or missing-once; stored-state prune confirmed by the committed-then-edited case.
- Both doc lines (`admin-project-status` Process step 5, `invoke-contract` relay line) verified against the live reader output format and print points. No stale doc references to stderr `held:` lines remain.
- Test-Change trailers (5 in range) each cite a real source or the added-case form; the C2 committed-file correction matches plan D5.
- AREA.md check: none in the diff.

## Nits

- N1 `held-files.test.ts:129` — `captureStderr` defined, never called (left over from moving stderr assertions to state reads). Deferred: unused test helper, no consequence today; evidence to a Fix would be a lint rule or a caller breaking on it.
- N2 `readLiveHeldFiles().entries` declared `HeldFileEntry[]` but entries carry `path` — consumers can't see `.path` in the type. Deferred: all four print points consume `.lines` only; the test reads `.path` through `any`. A Fix needs a caller that actually needs the typed field.

## Verdict: nits
