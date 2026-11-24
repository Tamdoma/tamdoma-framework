# Slot B review

- Phase reviewed `check.review`
- Base `ebf3f03b6c184a52714fa132c8d12d8f5e7ac58b`
- Head `1bf2e7ef54c0cb4560a40dcae6d4ca6e31493714`
- Verdict `fix`

## Fix

**F1. The early-stop drain queues a shell notice for a worker that has already resumed.** The host's `SubagentStart` hook records the resume under the same agent ID, as recorded in p10 events 4 and 6. A suspended stop arriving before the Skill receipt holds its conditions and the handback fact in `.claude/hooks/posttool/subagentstop-skill.ts:93–104`. When the Skill receipt binds after the resume, `noStartAfterStop` makes `stillLatest` false in `.claude/hooks/posttool/posttool-skill.ts:173–175`. The fallback at lines 256–258 still takes the populated `held.conditions` before consulting `stillLatest`. Lines 272–274 then queue the old shell condition when the held stop had a handback. The orchestrator can receive a stall and replay command for the superseded stop on its next prompt (`.claude/hooks/userprompt/userprompt-controls.ts:193–206`). This breaks plan D1 and criterion 1's C1d guard.

The superseded-stop test at `.claude/hooks/tests/fork-terminal-stop.test.ts:626–645` puts handback after the stop, so the frozen handback gate keeps it green even though the drain reuses the old conditions. The logged planning mutation changed both the conditions and the handback source, so it did not isolate this guard. In a temporary snapshot I reordered the same recorded p10 payloads to `[1, 2, 7, 4, 6]` and checked the held handback and shell condition before the receipt. The real receipt hook queued the notice for `b8d6j46tp`. The revised case expected `notice_pending` false and received true. The other four cases passed. Gate the shell notice on the existing `stillLatest` result and make the superseded-stop test exercise handback before the held stop.

Kept diagnostic `check review-b-superseded-shell: 1` [log](implementation/check-review-b-superseded-shell-1795472391714-767620.log), run `b3c48000-aa21-4a5a-af11-0916d12913b9`. The branch was untouched.

## Verification

- The report used the planned `akrogon run-check --name shell-stall-criteria -- bun test -t 'shell-stall' ./.claude/hooks/tests/fork-terminal-stop.test.ts` on the committed head. [Current log](implementation/check-shell-stall-criteria-1795472189647-64999.log) shows 5 pass. [Planning red](implementation/check-shell-stall-criteria-1795471956679-3713486.log) shows both positive cases fail when the feature is absent. The planned cases and runner configuration remain enabled. The current result covers the live notice and completion, the held notice, and pre-handback silence. F1 explains why it misses the handed-back resume case.
- The full-file `p12-missing-list` red had no cause in the leaf diff. The first green retry in the report ran only that test, per the [one-test log](implementation/check-fork-terminal-stop-file-1795472172705-8842.log). The subsequent same-scope [full-file run](implementation/check-fork-terminal-stop-file-1795472211174-67423.log) passed all 30 on the reviewed head, clearing the [earlier full-file red](implementation/check-fork-terminal-stop-file-1795472161298-4165068.log) as inconsistent.
- Configured `cheap` passed on this head in receipt `d0b1c286-d1c4-4382-8fed-49b7b20758f2`. [Kept log](implementation/check-cheap-1795472242438-218999.log). `git diff --check` passed. The proofs use recorded payloads and local hooks. The report and leaf artifacts show zero paid sessions.
- `.claude/workflow/orchestrator/invoke-contract.md:120` documents the existing delivery surface for the new handed-back shell notice. The Hooks reference-index link and the invoke-contract links resolve. No AREA file changed. Normal dispatch completion supplies a replacement notice in `.claude/hooks/posttool/skill-completion.ts:834–847`, and completed records reject late suspension notices.

## Test-Change trailers

- `cedcc104068d79cd572be76c44a70e587c058918` includes `Test-Change: .claude/hooks/tests/fork-terminal-stop.test.ts new tests prove the leaf's done-criteria (plan.md); replay gains an order option for the required payload reorder.` The path matches `src/test-files.ts`. Brief criteria 1 and 2 and plan D6 support the added recorded-payload tests and reorder option. Default replay still processes the same events in the same order. The p10 fixture is unchanged. F1 covers the superseded-case proof gap.

## 2026-11-23 check.repair

Both reviews cover head `1bf2e7ef54c0cb4560a40dcae6d4ca6e31493714`. F1 is the sole Fix. A's finding about held stops persisted before deployment is a Nit.

### Handed to A

- **F1** needs the drain to suppress the shell notice when `stillLatest` is false and the superseded-stop test to exercise handback before the held stop. The current test passes because it freezes handback as false, so the pair belongs to A under the repair rule for code changes that require a changed proof. Reuse recorded p10 order `[1, 2, 7, 4, 6]` and the real Skill receipt hook. [Red replay on reviewed product](implementation/check-review-b-superseded-shell-1795472391714-767620.log).

## 2026-11-23 check.review after repair

- Prior base and head `ebf3f03b6c184a52714fa132c8d12d8f5e7ac58b` and `1bf2e7ef54c0cb4560a40dcae6d4ca6e31493714`.
- Rebased base and reviewed head `09f2d80419d1aeaadcacd8564580c910320ebd3b` and `7aaf8a3cb98ec47ca5859038d40d0771f97a5786`.
- Verdict `ready`.

**F1 resolved.** The Skill receipt drain now requires `stillLatest` as well as the frozen handback before it queues a shell notice. The revised p10 case puts handback before the held stop and resumes the same worker before binding. Its notice assertion fails before the fix and passes on the reviewed head. The live notice, held notice without a resume, and pre-handback silence also pass.

- `check review-b-repair-range: 0` matched both original commits after the rebase and identified only the test correction `159db321f0` and the drain guard `7aaf8a3cb9` as repair commits. [Range diff](implementation/check-review-b-repair-range-1795473154842-2752549.log).
- The test correction's `Test-Change: .claude/hooks/tests/fork-terminal-stop.test.ts criterion 1's superseded-stop case now exercises handback before the held stop (review-B F1); expectation unchanged, shown red on the current head.` trailer names the test path and matches F1 and plan D1/C1d. The fixture, assertions and runner scope are preserved.
- The planned `shell-stall-criteria` command produced 4 pass and 1 fail with the corrected test before the fix. On the reviewed head it produced 5 pass and the full file produced 30 pass. [Red](implementation/check-shell-stall-criteria-1795472558312-1047724.log) · [Planned green](implementation/check-shell-stall-criteria-1795473055769-2342416.log) · [Full file](implementation/check-fork-terminal-stop-file-1795473081359-2349236.log).
- Configured `cheap` passed on the reviewed head in receipt `894df31d-1643-4181-a4a3-0bdddc10cc66`. `git diff --check` passed. The repair leaves the documented notice delivery contract accurate. [Kept check log](implementation/check-cheap-1795473110799-2434088.log).

## 2026-11-23 check.repair after red merge

- Merge exit `red`, run `f566f3e1-be71-4d95-87f2-4fd8bc2d8dbd`, rejected top `7aaf8a3cb98ec47ca5859038d40d0771f97a5786`, receipt base `09f2d80419d1aeaadcacd8564580c910320ebd3b`. The exit carries no gate refusal or base-verdict ID.
- `bun run framework:verify` exited 1. Full hooks selftest showed `c3-protections` and `p12-missing-list` red. The merge's named retry passed `p12-missing-list` and still failed `c3-protections`. [Full log](implementation/check-verify-1795473620168-2782782.log) · [Merge retry](implementation/check-verify-1795473624672-2782782.log).

**F2 repaired in `6e20f0c02991c1693d6a3df547fb74861169fad0`.** The `c3-protections` setup defaults to a delivered handback and puts the worker's running own shell in the stop snapshot. Its old `notice_pending === false` assertion contradicted brief criterion 1, design Q4, and the invoke contract. The corrected shell case expects a pending notice naming its shell ID and checks that the child is absent from the notice. All four original cases still assert suspension, no completion, and no recovered-child proof. The other three cases still assert silence. The commit's `Test-Change:` trailer cites criterion 1.

- On the rejected head, `bun test --timeout=30000 --isolate -t '^(c3-protections:|p12-missing-list:)' ./.claude/hooks/tests/crashed-child-stop.test.ts ./.claude/hooks/tests/fork-terminal-stop.test.ts` reproduced the old shell assertion, expected false and received true. [Narrow rerun](implementation/check-merge-red-narrow-1795473682710-208038.log).
- The corrected test failed when the live shell notice call was removed in a temporary snapshot, expected true and received false. The same `bun test --timeout=30000 --isolate ./.claude/hooks/tests/crashed-child-stop.test.ts` command passed all 9 tests on the correction commit. The planned shell-stall proof passed all 5 cases. [Deliberate break](implementation/check-merge-red-c3-deliberate-break-1795473803216-707524.log) · [Corrected green](implementation/check-merge-red-c3-corrected-1795473845345-819217.log) · [Criterion proof](implementation/check-shell-stall-criteria-1795473845282-819215.log).

**Main blocker.** `p12-missing-list` passed both narrow head retries, but the original test on the exact merge base produced 19 pass and 1 fail over 20 repetitions. The failure matched land: expected `suspended`, received `completed`. A base replay logging ledger events on failure captured four cases where the child resumed in the same millisecond as the parent stop, after an earlier terminal stop. The parent stop was initially recorded as suspended. During re-judgment `.claude/hooks/infrastructure/hook-state-tracking.ts:1929` filters by `event.at < beforeAt`, drops the already-recorded resume, and accepts the earlier terminal stop. The leaf diff changes neither the cutoff nor the child re-judgment. This reproduces the main race with the recorded p12 sequence and the existing test's missing-child snapshot. [Unchanged base test](implementation/check-merge-red-p12-base-1795473734570-247886.log) · [Base event trace](implementation/check-merge-red-p12-events-1795473853895-807536.log).

The merge's retry cleared the symptom and left the main defect uncovered. Stop this leaf in `failed` for the main repair. The branch contains the test-only F2 correction.

## 2026-11-24 check.review after main repair

- Rejected merge run `f566f3e1-be71-4d95-87f2-4fd8bc2d8dbd`, base `09f2d80419d1aeaadcacd8564580c910320ebd3b`, head `7aaf8a3cb98ec47ca5859038d40d0771f97a5786`.
- Reviewed base `e1782b2552b50018f0fb567d2512516d560d29a3`, head `c2c4d71be9161f48cb196ce4f0538d052c6f6b89`. Verdict `ready`.

**F1 and F2 pass on the rebased head.** The range diff matched the four previously reviewed commits and showed only the F2 test correction, whose stable patch ID matches `6e20f0c029`. Its `Test-Change:` trailer still names `.claude/hooks/tests/crashed-child-stop.test.ts` and cites brief criterion 1. All four cases remain in the C3 test. The invoke contract remains accurate. [Range diff](implementation/check-review-b-merge-repair-range-1795487017612-877703.log).

**The blocker on main is resolved.** The rebased leaf includes `e1782b2552`, which preserves the ledger position of child events at the worker stop. The deterministic regression on the reviewed head passed all four cases, including the same-millisecond resume in both ledger modes. [Ledger-order regression log](implementation/check-review-b-main-race-regression-1795487042960-969622.log).

- The implementation report records the rejected command and failing logs and the matching narrow rerun with its arguments and repaired base/head. Both formerly red units passed in that rerun. The planned shell-stall proof passed 5/5. The full fork terminal and crashed-child files passed 30/30 and 9/9. [Narrow rerun](implementation/check-merge-red-repro-1795486212561-1878370.log) · [Criterion proof](implementation/check-shell-stall-criteria-1795486218785-2267193.log) · [Fork terminal file](implementation/check-fork-terminal-stop-file-1795486240213-2267878.log) · [Crashed-child file](implementation/check-crashed-child-file-1795486240807-2298925.log).
- Configured `cheap` passed on the reviewed head in receipt `f4d481a6-45d6-48ec-bda5-693e7b2a0600`. `git diff --check` passed. [Check log](implementation/check-cheap-1795486266260-2302130.log).
