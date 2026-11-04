# Review B: recorded-citation-refresh

Date: 2026-11-02. Slot B, initial `check.review`. Verdict: **fix**.

Base: `ce0774c7fc3f7e734f6db91de0899c80176faafa`.
Reviewed head: `6e5c22aff784c2170cc525dc4d8b788f5d8c4f83`.

Read the brief, design, plan, implementation report, reference index, skills area, changed scripts/tests/docs, relevant fit/facts producers and contracts, and the sibling recorded-fit-pages design. Reviewed the entire diff independently. No peer review was read. No code was changed or committed. No AREA.md is changed.

## Fixes

### F1: Keep the config binding aligned with the evidence producers

Location: `.claude/skills/arch-discover-providers/scripts/build-pools.ts:854` and `:865`, plus `factsVerdict` at `:763`.

Actual source: the supported update workflow edits a non-identity config field such as `strategy.audit_evidence_ttl_days`, then refreshes citations and refreezes fit/facts. The runbook describes that field and distinguishes allowed update drift from identity/domain edits. The existing `an update --check after a non-identity edit still sizes pools from the ledger seed` case already constructs this state with a recorded plan and an open cycle.

The new verdicts expect the ledger's original `seedHash` as the evidence config binding. The real producers still write the live config hash: `boundFitInput` calls `fitInput(configRaw, ...)`, whose `binding.config_sha256` is `configHash(configRaw)` in `dilutor-contract.ts:186`; `boundFactsInput` inherits that binding. The draw seed and the artifact config binding therefore differ after an allowed edit.

Consequence today: append succeeds, but a complete producer-bound refreeze leaves `build-pools --check` at exit 4, `STALE config`, forever while that config remains. Before refreezing, the changed gate also accepts the old config binding instead of reporting it stale. Matching network-plan's seed does not repair this producer/consumer mismatch. Changing topic-facts binding is explicitly excluded by this leaf's design.

Evidence: `check review-b-refresh-drift-executed: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/recorded-plan-fit/recorded-citation-refresh/implementation/check-review-b-refresh-drift-executed-1793658879659-1682842.log`, read back with `akrogon log`. One actual named test ran and failed with `Expected: 0`, `Received: 4`, stdout `STALE config`.

Reproduction used a temporary copy of the existing pool-parity test, resolving its relative imports and fixture directory to the unchanged worktree. In the existing non-identity-edit case, immediately after its successful drifted `checkPools()` assertion, it added:

```ts
const refreshPath = join(net00, 'refresh-observations.json');
writeCitationsOnlyObservations(refreshPath, [NEW_CITATION]);
const appended = await buildPools(refreshPath);
expect(appended.code, appended.stderr).toBe(0);
await writeAllEligible(configPath, net00, ledgerPath, NOW);
const refreshed = await checkPools();
expect(refreshed.code, refreshed.stdout + refreshed.stderr).toBe(0);
```

Command: `akrogon run-check --name review-b-refresh-drift-executed -- bun test --isolate <temporary-copy.test.ts> -t 'an update --check after a non-identity edit'`. The temporary file and its sandbox were removed. This exercises the existing supported edit and the real CLI main/build path and producer composition, not a mocked verdict. The failure is directly caused by the changed config-axis comparisons, so no unrelated-red retry or known-red filing applies.

Contract hit: C1/C4's successful check after current fit/facts, including the recorded update workflow, and the design's unchanged topic-facts binding. Keep ledger seeding for page selection while comparing evidence against the binding its producers actually write. Cover the post-edit append/refreeze sequence in a regression test.

### F2: Make the recorded refresh route executable in the skill instructions

Location: `.claude/skills/arch-discover-providers/SKILL.md:121`, `:151`, and `subroutines/discovery/search-pools-citations.md:9`; the same unconditional preflight exit remains in `finalize/build-pools-file.md` and `kit/quickref.md`.

Actual source: an operator follows the newly documented `PREDEPLOY_NO_CANDIDATES` or `REBALANCE_NO_CANDIDATES` remedy to collect new citations on a recorded network. Fit can be current and have enough eligible URLs per page while all those URLs are at the carrier cap, so its pool preflight can return 0.

The table now says recorded citation collection needs no EMPTY, but Process step 2 still orders exit 0 to complete with no session/write, and the validation checklist still permits pools WebSearch only after EMPTY. Exit 4 likewise routes directly to existing evidence rather than providing an explicit requested-refresh exception. The search subroutine's new block ends at appending citations and never states fit, topic-facts, then rerunning the remedy. Only the runbook spells out that full sequence.

Consequence today: the skill's operative process stops the exact refresh the runbook requests, or its checklist rejects it. This is a conflicting execution contract, not a preference about prose. The explicit C7 scenario also requires SKILL.md and the search subroutine to state the full refresh order.

Evidence: `check review-b-doc-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/recorded-plan-fit/recorded-citation-refresh/implementation/check-review-b-doc-trace-1793658906056-1683284.log`, read back with `akrogon log`, records the conflicting live lines. C7 is reviewed as instructed, with no prose-matching test requested.

Repair: give an explicitly requested recorded citation refresh a consistent route through search, citation append, fit, facts, and rerunning the remedy. Align the preflight/checklist instructions and state that order in the search subroutine too, without rerunning provider research/build.

## Verification

- Read the plan-time red log: `check recorded-tests-red: 1 implementation/check-recorded-tests-red-1793657929629-1641544.log`. All four new recorded cases ran red on the pre-product-change head with the reported size/build/probe failures.
- Read `implementation/check-provider-discovery-full-1793658673142-1668273.log`: `check provider-discovery-full: 0`, 99 tests pass, including all four recorded cases, existing unplanned coverage, and the corrected update case. This run follows the latest test/helper changes. No planned tests or runner configuration were skipped, filtered out of the full run, or disabled by the diff. No proof-command correction was recorded or needed.
- Confirmed the current-head leaf verify receipt `774d24c7-d7a9-4015-94d5-fbc30128a8ee`: setup 0 and `cheap` (`bun run framework:verify:cheap`) exit 0, completed 2026-11-02T22:31:42.936Z. Evidence: `check review-b-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/recorded-plan-fit/recorded-citation-refresh/implementation/check-review-b-receipt-1793658879807-1682925.log`. Read back that log and its cited current-head `implementation/check-cheap-1793658702934-1668626.log`. No reason to rerun the full configured check during review.
- Before the dependency-using diagnostic, ran the configured setup under its install lock: `check review-b-setup: 0 implementation/check-review-b-setup-1793658859429-1682495.log`.
- An initial `review-b-refresh-drift` capture exited 0 without executing tests because run-check did not forward the Python heredoc's stdin. It proves nothing. The separately created temporary test and `review-b-refresh-drift-executed` log above are the actual diagnostic evidence.

## Test-Change trailers

Evidence: `check review-b-trailers: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/recorded-plan-fit/recorded-citation-refresh/implementation/check-review-b-trailers-1793658932117-1683842.log`, read back with `akrogon log`. The path rule in akrogon's `src/test-files.ts` matches both changed old files through their `test` directory segment.

1. `d24a16bd20`, `Test-Change: .claude/skills/arch-discover-providers/test/pool-parity.test.ts`: rewrites the old update rebuild case to recorded append/verdict behavior. Accepted source: this leaf's locked design explicitly calls for that rewrite, and plan D7 specifies it. Existing unplanned cases remain.
2. `d24a16bd20`, `Test-Change: .claude/skills/arch-discover-providers/test/fit-helpers.ts`: splits eligibility-only writing from the existing combined fit/facts seed. Accepted source: C4 requires observing the intermediate fit-current/facts-stale state. Existing combined callers retain the same behavior.
3. `6e5c22aff`, `Test-Change: .claude/skills/arch-discover-providers/test/pool-parity.test.ts`: adds a post-plan `writeAllEligible` to the non-identity-edit case. Accepted source: the sibling recorded-fit-pages design's 2026-11-02 correction explicitly says pre-plan evidence can become `STALE pages` after planning and requires a recorded refit. This justifies the reseed, but does not justify the separate config-axis change in F1.

## Remaining disposition

No Nits or operator actions. No live or paid operation was required (`grants: []`). The runbook's remedy order is correct, but C7 remains blocked by F2. Existing green checks do not cover F1's append/refreeze after an allowed config edit. Request `check.repair` with verdict `fix`.

## 2026-11-02 check.repair

Read both initial reviews on `6e5c22aff784c2170cc525dc4d8b788f5d8c4f83`, and re-read the skill, ponytail reference, brief, design, plan and implementation report. The finding references below are qualified by review slot because both reviews use F1.

Repair head: `cc29a1831e5cfa5114a9d7417ccdd5eec3d17321`. No branch refresh or rebase. No operator actions or live operations were needed.

### Repaired A/F1: validate the frozen citation input before use

- Reproduction commit: `65bad7499e4e07fc0e065b6d73a5bc7018b76e2c`. Adds one regression test at the existing build-pools main boundary for parseable invalid `citations` and `sources`, asserting the named halt and unchanged network files. The `Test-Change` trailer cites review-A F1's operator/tool-write source. No old test expectation changed.
- Fix commit: `9524d04da70be6b931860919626690a0c7afbd35`. Reuses `checkPoolFile(frozen, 'FROZEN_POOLS_INVALID')` immediately after reading the frozen file, before mapping citations, spreading sources, or returning a no-op. No new validator or fallback. This also removes A/N2's invalid-duplicate no-op path through the same existing uniqueness rule.
- Before: `check repair-b-frozen-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/recorded-plan-fit/recorded-citation-refresh/implementation/check-repair-b-frozen-red-1793659075960-1686420.log`. The new test fails with `TypeError: frozen.body.citations.map is not a function` before the product fix.
- After: `check repair-b-frozen-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/recorded-plan-fit/recorded-citation-refresh/implementation/check-repair-b-frozen-green-1793659085487-1686789.log`. Both malformed input cases return the named halt with zero writes. Both logs were read back with `akrogon log`.

### Repaired B/F2: make the requested refresh route explicit

Commit: `cc29a1831e5cfa5114a9d7417ccdd5eec3d17321`. Changes only the skill, search/build subroutines and quick reference named in B/F2. Requested recorded citation refreshes continue after preflight exit 0 or 4, collect citations only, append, refreeze fit then facts, and rerun the named remedy. Provider search/build belongs to initial discovery. The fallback plan and checklist now admit that refresh. Exit 1 still halts. The already-correct runbook is untouched.

Before evidence: the initial review's `check review-b-doc-trace: 0 implementation/check-review-b-doc-trace-1793658906056-1683284.log` records unconditional exit-0 completion and the EMPTY-only checklist. After evidence: `check repair-b-final-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/recorded-plan-fit/recorded-citation-refresh/implementation/check-repair-b-final-diff-1793659188360-1688833.log`. Reviewed the final diff against C7: both required skill/search surfaces now name the complete order and explicit refresh exception. No prose-matching test was added.

### Verification after repair

- Setup under the configured install lock: `check repair-b-setup: 0 implementation/check-repair-b-setup-1793659054022-1685932.log`.
- Planned proof authored by A, not B: `akrogon run-check --name repair-b-provider-proof -- bun test --isolate ./.claude/skills/arch-discover-providers/test/` on the committed product fix passes 100 tests (`check repair-b-provider-proof: 0 implementation/check-repair-b-provider-proof-1793659121983-1687519.log`). This includes the original C1-C6 proof cases, not just B's reproduction.
- After the docs changed, reran that planned command because the suite reads search instructions: `check repair-b-final-provider-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/recorded-plan-fit/recorded-citation-refresh/implementation/check-repair-b-final-provider-proof-1793659174746-1688502.log`, 100 pass, 0 fail, 822 assertions on the final repair head. Read back with `akrogon log`. This covers every affected C1-C6 case and the new reproduction. C7 is the manual diff review above.
- `check repair-b-final-state: 0 implementation/check-repair-b-final-state-1793659188426-1688832.log` records a clean worktree, no whitespace errors and the three repair commits. No temporary files were created in this pass.
- No configured check or merge suite was run: the required destination is `check.fix`, whose move runs no verification. A must run the affected proofs again after the remaining config repair, and the configured check belongs to the subsequent merge move.

### Handed to A

- B/F1, config binding: exception is **correction of an existing test expectation**. Restoring live producer-aligned evidence axes changes the existing non-identity-edit test's pre-refreeze expectation from exit 0 to exit 4/`STALE config`; B cannot make that correction under check.repair. Repair both fit and facts comparisons while preserving the ledger draw seed and unchanged producer bindings. C1/C4 also need the post-edit append/refreeze case already exercised by `review-b-refresh-drift-executed`; the existing `bun test --isolate` runner, `pool-parity.test.ts` sandbox, `writeCitationsOnlyObservations`, `writeEligibilityOnly` and `writeAllEligible` provide all machinery. Add the case using those helpers and rerun the planned discovery proof. A's initial explanation about network-plan's seed does not remove the demonstrated mismatch with the unchanged live-hash producers.

No other Fix remains for A. B holds no reusable Nit. A/N1 requests no change, and A/N2 is removed by validation before the no-op. Request `check.fix` with the config-binding finding still open.

## 2026-11-02 check.review after check.fix

Verdict: **ready**.

Original base: `ce0774c7fc3f7e734f6db91de0899c80176faafa`.
Prior reviewed head: `6e5c22aff784c2170cc525dc4d8b788f5d8c4f83`.
B repair handoff: `cc29a1831e5cfa5114a9d7417ccdd5eec3d17321`.
Reviewed repair head: `09e80803763418b4852c06ad7fbd353df3fb4a66`.

Re-read the skill and ponytail reference, brief, design, plan and latest implementation report. Reviewed only the repair diff from the prior reviewed head, including B's preceding repairs and A's two check.fix commits. The branch stayed on the same base, so no range-diff or merge-rejection proof was required. Evidence: `check recheck-b-repair-diff: 0 implementation/check-recheck-b-repair-diff-1793659362547-1702843.log` and `check recheck-b-repair-commits: 0 implementation/check-recheck-b-repair-commits-1793659362691-1702902.log`.

### Earlier findings

- A/F1 is resolved: the frozen citation file passes the existing validator before any typed use or no-op return. The reproduction remains in the final suite and proves named halts with zero writes for invalid citation/source shapes.
- B/F1 is resolved by `09e8080376`: eligibility expects the live config hash and facts expects the producer's own config binding. The ledger seed still controls page selection. The corrected case in `8fabe8b585` checks `STALE config` after the supported edit, appends a citation, then refreezes through the unchanged producers and reaches exit 0. It exercises the failure demonstrated during initial review without changing producer bindings.
- B/F2 is resolved: the live skill, search/build subroutines and quick reference explicitly admit a requested recorded refresh after preflight exit 0 or 4, gather citations only, append, run fit then facts, and rerun the remedy. Reopened the unchanged runbook remedy paragraphs to confirm the same order. No AREA.md or index changed.

### Current evidence

- Read back `implementation/check-fix-a-drift-red-1793659303398-1691018.log`: `check fix-a-drift-red: 1`. The corrected existing case runs red before the product fix because the old seed comparison returns `OK 1 files pass` after the config edit.
- Read back `implementation/check-fix-a-drift-green-1793659311989-1691411.log`: `check fix-a-drift-green: 0`. The same case reaches the repaired post-refreeze success.
- Read back `implementation/check-fix-a-provider-full-1793659316941-1691506.log`: `check fix-a-provider-full: 0`, 100 tests, 827 assertions. This planned command runs after the latest test/product changes and covers the original criterion cases, frozen-input regression and updated refresh case. No planned case or runner was skipped or disabled. No proof-command correction was needed.
- `akrogon verify` exited 0 and reused current-head receipt `a69b43ca-ea16-4909-92c5-a7e160087cd2`, tree `d1c13f9afa5c7acdd5cedd08ba007749e14e8d39`. The receipt has setup 0 and `cheap` (`bun run framework:verify:cheap`) exit 0, completed 2026-11-02T22:42:25.855Z. Kept receipt evidence: `check recheck-b-current-receipt: 0 implementation/check-recheck-b-current-receipt-1793659399439-1703501.log`. Read it back and read the cited `implementation/check-cheap-1793659345852-1692033.log`. This is current-head evidence, not the original pre-repair green receipt.
- `check recheck-b-clean: 0 implementation/check-recheck-b-clean-1793659399697-1703562.log` confirms the reviewed head, clean worktree and no whitespace errors. No code edits, commits, paid/live operations or temporary files in this re-check.

### Repair Test-Change trailers

The three initial trailers remain judged above. The repair range adds two trailers, both matching the existing `src/test-files.ts` path rule through the `test` directory:

1. `65bad7499e`, `Test-Change: .claude/skills/arch-discover-providers/test/pool-parity.test.ts`: adds the malformed-frozen-input reproduction. Accepted against A/F1's actual operator/tool-write source and recorded red-before/green-after evidence. Changes no prior expectation.
2. `8fabe8b585`, `Test-Change: .claude/skills/arch-discover-providers/test/pool-parity.test.ts`: corrects the non-identity-edit expectation and adds append/refreeze observations. Accepted against B/F1's traced producer binding, initial failing diagnostic and explicit handoff to A. The old exit-0 expectation contradicted the live producer binding after an allowed config edit. Existing unplanned coverage remains intact.

No new defect introduced by the repair, open Fix, operator action or reusable Nit remains. Request `merge` with verdict `ready`.

## 2026-11-02 merge: inconsistent browser timing check

Attempt: `57e02c2f-7b7d-4c4a-b1a5-7cfd63e8a07e`. Rebase target: `ce0774c7fc3f7e734f6db91de0899c80176faafa`. Tested top and unchanged retry head: `09e80803763418b4852c06ad7fbd353df3fb4a66` (tree `d1c13f9afa5c7acdd5cedd08ba007749e14e8d39`). The command already applied this top; B did not fetch, rebase, edit code or commit. A repeated identical merge prompt resumed the same running retry.

Initial merge verify run `2aeaf3cd-383d-43b3-911f-1d36646d8558` ran `bun run framework:verify` and exited 1. Read its receipt and `implementation/check-verify-1793659709174-1705199.log` with `akrogon log`. Its only failed test was `capture enforces its settle bound while a load handler blocks page tasks`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10275`: elapsed 2404 ms versus an expected bound below 1800 ms. The failing unit is wired through `test:cf-workers-deploy`; the narrow reproducer, if needed, is `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'capture enforces its settle bound while a load handler blocks page tasks'`.

Judgment: no cause in this leaf's diff. The diff touches only discovery code/tests/docs and the runbook, not the browser capture implementation or timing test. Kept source trace: `check merge-b-cause: 0 implementation/check-merge-b-cause-1793659755103-1901276.log`, read back with `akrogon log`.

Ran the one permitted unchanged-head retry: `akrogon verify --attempt 57e02c2f-7b7d-4c4a-b1a5-7cfd63e8a07e` exited 0, `verify merge 09e80803763418b4852c06ad7fbd353df3fb4a66: green`. The same full command `bun run framework:verify` passed: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/recorded-plan-fit/recorded-citation-refresh/implementation/check-verify-1793660018697-1901386.log`. Read the green log back; the previously failing browser case passes in 697.72 ms. Both runs completed. Disposition: **inconsistent**, cleared by the green retry. No known-red claim or base-red issue filing applies.

Gathered the completion owner's three leaf briefs: recorded-fit-pages, recorded-citation-refresh and fair-share-candidates. Proceeding to the current-attempt merge gates and command-owned push.
