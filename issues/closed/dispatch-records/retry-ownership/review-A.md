# review-A — retry-ownership

- Base: `fabb2d1bed3e57b2d58f9ebb597f219176c9b0e9`
- Reviewed head: `14fbf2a798b9e5e4e25e1e3ab4ef5dc3d08cc35a` (trailer-only amend of `b47905e7c`; identical tree)
- Verdict: `nits`

## Evidence

- `akrogon verify` green on the pre-amend head (identical diff): `check-cheap-1792271463084-1157512.log`
- Criterion suite 12/12: `check retry-ownership-criterion-tests: 0` → `implementation/check-retry-ownership-criterion-tests-1792271402506-1139315.log`
- `bun run hooks:typecheck` clean.
- Test-Change trailers in `fabb2d1be..HEAD`: one line on `14fbf2a79` for `.claude/hooks/tests/step-commit-retry-ownership.test.ts` citing the real cause (record deleted by phase advance; AR exists only after the retry's admit). Judged against the cited source: accurate.

## Walk-through vs plan and criteria

- Identity stamped at admission (`workIdentityFor`) with sorted units; equality by canonical JSON — D1, criterion 8 (T8 exercises `phase_entered_at` skew).
- Snapshot on blocked only, in `finalizeDispatchRecord`, roots from `recordDeclaredRoots`; errored/empty scan → `error` → ineligible — D2, criterion 7 (T7 unfinished AR has no snapshot).
- `verified_units` stamped before `processVerifiedSkillCompletion` because the freeze inside the step commit reads it; cleared on blocked — D3, criterion 9 (T9).
- `preserveAttemptRecord` copies baseline/snapshot/identity/outcome and prefers identity units — D4, criterion 6 (T1 AR assertions).
- Transfer precedence in `resolveRetryTransfers` matches D5's table exactly, including the `claimed by multiple attempts` check before eligibility and the admission-sha rule (baseline entry when present, else current hash). Merge order classify → transfers → overlap — D5, criteria 1–5, 9 (T1–T5).
- `commitSourcesFor`, `advance-phase.ts`, `bindDispatchAgent`, `resolveCheckpointGate` unchanged — D6/D7; T4 exercises the checkpoint approval path.
- Deleted-file semantics check: a `null` snapshot entry (deleted under roots) can only transfer when the retry's admission/current bytes are also absent; `commitStepOutputs` stages `sha256: null` candidates as deletions — consistent.
- `hooks:typecheck` clean; no import cycles (`residue-triage`/`handoff` do not import step-commit).
- Docs: no AREA.md in the diff; no doc page names retry ownership — no documented behavior changed.

## Findings

### N1 — `attemptDeclaredRoots` duplicates `recordDeclaredRoots`

`step-commit.ts:attemptDeclaredRoots` reimplements the exported `recordDeclaredRoots` fallback (`baseline.roots` else `resolveStepOutputs(parseHandoffFile(handoff_path))`) for `AttemptRecord`, which carries the same two fields — `recordDeclaredRoots(ar)` would work verbatim.

- Reproduction/concern: six lines of duplicated logic; a future change to the fallback rule must be applied twice.
- Deferred because: both copies are identical today, single leaf-owned consumer each, and unifying them across the tracking/step-commit module boundary buys little.
- Promoted to Fix if: the fallback rule needs to change on only one side.

### N2 — failed extra claimant scan silently narrows hold coverage

In `resolveRetryTransfers`, when a claimant's declared roots sit outside the retry's roots, the extra `git status` runs; on failure the code proceeds with the un-augmented set, so a changed page under a no-snapshot predecessor's roots outside the retry's roots produces no hold line at all (vs `'predecessor has no terminal snapshot'`).

- Reproduction: git transient failure exactly during that scan; handcrafted only — I have no real output showing this path failing.
- Deferred because: the same git call succeeding a line earlier is the overwhelming common case, and the consequence is a missing hold line for a page that also cannot commit, not a wrong commit.
- Promoted to Fix if: a run produces the failed scan alongside a silently-passed phase close.

No Fixes. All 9 done-criteria have a green proof on the reviewed head.
