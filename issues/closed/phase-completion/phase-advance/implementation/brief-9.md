# Brief 9: check.fix round 1 — mixed-cohort defect, missing replays, nits

## 1. Goal

Repair review-A F1 (mixed-cohort bypass/deadlock), add review-B F1/F2/N1/N2 criterion-14 replays, and apply the cheap nits (B-N3/N4, A-N1/N3/N4). No criterion weakened; A-N2 (dead wrappers) stays untouched.

## 2. Numbered acceptance criteria

1. Mixed cohort correct in both orders: a cohort slot with one ordinary member and one `parallelizable` member never advances from hook completions alone; the ordinary member's hook completion records (waiting), the parallelizable member's hook completion records nothing and advances nothing, and `advance-phase --from <par> --manifest` with coverage advances the slot exactly once. A replay proves both completion orders.
2. Dual-flag gate replays: a `parallelizable` plus `repairs_with` phase is refused with full coverage and no accepted envelope, and refused with an accepted envelope and incomplete coverage, each naming its reason.
3. Pending-gate close replay: `advance-phase` close on a `parallelizable` phase with a `pending_verification_gate` for that phase is refused naming the gate. (Category checks precede pending checks, so the phase must be parallelizable to reach the refusal.)
4. R4 single-dispatch replay: three completions on a declared single-dispatch phase show the first advancing and the late two advancing nothing.
5. TTL-old success replay: a completed generation record and a superseding repair record both older than the TTL still close successfully.
6. `enter-blueprint --at` with no value exits 2 with usage (no silent index 0).
7. `parallel-worker-done` INFO names the `advance-phase --from <phase> --manifest` close command.
8. One `advanceFromChecked` call in `checkedProgression` (early missing-time guard instead of the probe call); behavior unchanged.
9. Pre-leaf deferred entries documented: a comment at the `DeferredProgression` shape or `applyDeferredProgression` noting entries written before this leaf lack `opened_at` and must drain (delete) before the close can pass; no invented time.
10. Entry `managedFields` restores `_schema_version: "1.1.1"` and `_created_with: "tamdoma-framework/1.0.0"` so entered state validates in current mode.
11. Full `bun run hooks:verify` green; checksums surgically updated for any further touched hook `.ts` file.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/posttool/posttool-core.ts` (`checkedProgression` near :349, cohort block plus parallel/repairs returns)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/tests/phase-advance-replays.test.ts` (harness plus cohort/registry/gate patterns)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/workflow/scripts/enter-blueprint.ts` (arg parse) and `advance-phase.ts` (`decide()` order)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/infrastructure/hook-state-checkpoint.ts` (entry `managedFields`)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-completion/phase-advance/review-A.md` (F1 defect analysis) and `review-B.md` (F1/F2/N1-N4)
- Copy pattern: existing `cohort:` and `registry:` replay blocks for temp-repo setup.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `posttool-core.ts`: move the `parallelizable`/`repairs_with` returns above the cohort-tracker write in `checkedProgression` (after the check and checkpoint branches); collapse the two `advanceFromChecked` calls into one with an early `phaseEnteredAt === null` missing-time guard; update the `parallel-worker-done` message to name the close command.
- `phase-advance-replays.test.ts`: extend the blueprint helper with a mixed cohort (ordinary plus parallelizable member) and a dual-flag phase; add criteria 1-5 replays driving real entry points on temp repos, asserting on state/records/exit codes/refusal strings only.
- `enter-blueprint.ts`: `--at` without a following value throws usage (exit 2).
- `hook-state-checkpoint.ts`: two managedFields lines (`_schema_version`, `_created_with`).
- `effort-evidence-reconcile.ts` or `hook-state-core.ts`: one comment for criterion 9 (comment only, no behavior change).
- `checksums.json`: surgical via exported `generateChecksum` for touched entries, last write.

## 5. Do-not, reasons and exceptions

- Do not change check, advance, bind, registry, guard, resolver, manifest/gate rule, or CLI category semantics; this round fixes branch order plus coverage only. Exception: revised brief from B.
- Do not delete `advancePhase`/`advancePhaseFromSnapshot` wrappers (A-N2 stays). Exception: none.
- Do not invent `opened_at` for pre-leaf deferred entries; comment only. Exception: none.
- Do not weaken any existing assertion to fit the reorder; all-parallelizable and ordinary cohorts must behave exactly as before. Exception: none, return a mismatch with the failing output.
- Do not run beyond section 7 plus targeted `./`-prefixed test files and one final `hooks:verify`. Exception: none.
- Reasons restated: narrow repair scope, locked behaviors stay, and the suite belongs to B after this worker. Exceptions restated: revised brief authorizes change; otherwise return a mismatch.

## 6. Ordered steps

1. `posttool-core.ts` reorder plus message plus single call (criteria 1, 7, 8): move the returns, collapse the probe, update the message; run the cohort and posttool-progression tests first to confirm no behavior shift for existing shapes.
2. Mixed-cohort replay both orders (criterion 1): fail-first against the old order if still reproducible, else green with order-swapped blocks.
3. Dual-flag, pending-gate, R4-single, TTL-old replays (criteria 2-5).
4. `--at` usage, managedFields, deferred comment (criteria 6, 9, 10).
5. Checksums surgical last, then section 7 plus one `hooks:verify` (criterion 11).
- Advisory size: about 5 files and under 16 turns.

## 7. Commands

Run from `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance` only:

```sh
export AKROGON_BASE=d45be551ada54b2d95f87196f4ef8e0b94f25254
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted runs use `./`-prefixed paths. One final `bun run hooks:verify` is authorized for this repair unit.

## 8. Done-when, evidence and report

Done when criteria 1-11 hold, targeted plus final `hooks:verify` outputs are pasted, and touched checksums entries are listed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
