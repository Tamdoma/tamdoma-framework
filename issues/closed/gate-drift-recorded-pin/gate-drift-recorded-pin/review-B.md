# Slot B review

2026-11-20 · `check.review`

- Base `a8273211f12d53f47994605bdde7d6e57bdc582b` (`AKROGON_BASE` and `origin/main`)
- Reviewed head `0fcd62085240a1f5f77fed87e975f4f33b045459`
- Verdict `fix`

## Fix

**F1. Criterion 4's recorded repository-wide search gives the opposite result on the reviewed head.** The committed historical review at `issues/closed/media-delivery/site-media-publisher/review-B.md:163` quotes the old name in a prior failure report. The planned grep exits 0 with that match, whereas `plan.md` and `implementation/report.md` record exit 1 and no output. This invalidates the recorded C4-grep proof and contradicts D2's premise that the history under `issues/` is outside the committed tree.

The command should preserve the historical quote and prove the intended rename across live files. The sole unscoped match is the historical quote. The search outside `issues/` still finds the old declaration at base and finds only the new declaration at head. Route the proof-command correction to A to record the old and corrected commands, the reason, and the base/head evidence under the plan.synthesis equivalence rule. The source diff's rename and header already meet the live behavior.

- `check B-C4-tracked-reference: 0 implementation/check-B-C4-tracked-reference-1795200856469-2276192.log` — `git grep -n -F 'gate text matches the recorded hash' HEAD` found the historical quote.
- `check B-C4-live-reference: 0 implementation/check-B-C4-live-reference-1795200856585-2276193.log` — the old name is absent outside `issues/` (grep exit 1), and the new name resolves to the test at line 388.

## Verification

- C1. `check C1a-base-fidelity: 1 implementation/check-C1a-base-fidelity-1795200581091-1718070.log` and `check C1b-base-prepage: 1 implementation/check-C1b-base-prepage-1795200584700-1718391.log` each fail only the targeted digest comparison after the one-byte edit. On the reviewed head, `check I1-head-fidelity: 0 implementation/check-I1-head-fidelity-1795200705976-1733853.log` and `check I2-head-prepage: 0 implementation/check-I2-head-prepage-1795200710520-1734474.log` each show 21 passes for the corresponding edit.
- C2. `check I3-head-missing: 1 implementation/check-I3-head-missing-1795200712917-1734985.log` fails only the existence case and names `.claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md`.
- C3. `check I4-head-exit: 1 implementation/check-I4-head-exit-1795200715684-1736244.log` fails only the fidelity replay on expected exit 1 versus actual 0. Independently, `check I5-head-marker: 1 implementation/check-I5-head-marker-1795200718778-1754748.log` fails only the marker assertion. The static lane, replay lane, metadata checks and committed recordings are unchanged. The capture driver still hashes the recorded source revision.
- C4. `check I6-head-control: 0 implementation/check-I6-head-control-1795200723669-1781637.log` shows 21 passes, including both renamed cases. The header accurately states the existence check and re-record planning rule. See F1 for the grep proof.
- The Bun cases ran through the planned test file and `akrogon run-check`. The amended head's runs supersede the earlier head-side proofs. The retained setup misses for `js-yaml` precede completed runs on prepared copies. The one-file diff leaves runner configuration and case selection intact.
- The configured verify receipt `e6c3bf23-4872-487a-a77c-e4ad6ee1fbf9` records setup 0 and `check cheap: 0 implementation/check-cheap-1795200760090-1855422.log` for the reviewed SHA. Read back with `akrogon log`.
- No documented behavior changed outside the test header. The reference index leads to `.claude/hooks/AREA.md` and the hook testing docs, whose runner descriptions still apply.
- The 19 planning and implementation check logs match the completed rows in `issues/timings.jsonl`. The check records and commands show no covered launches.

## Test-Change trailer

`Test-Change: .claude/hooks/tests/internal-gate-function.test.ts design Q2 2b — drift lane drops the live-hash equality, keeps the gate-file existence check; live gate edits no longer fail the replay`

The path matches the existing-test rule in akrogon's `src/test-files.ts`. The cited Q2 2b explicitly drops the obsolete equality assertion and retains the existence check. The chart's P3 confirms the removed assertion alone failed on Buffalo's real gate edit from #751. The two base/head pairs verify the outcome for both gate files. No other existing test file changed.

## check.repair · 2026-11-20

Both initial reviews cover `0fcd62085240a1f5f77fed87e975f4f33b045459`. F1 is the only Fix. It requires a proof-command correction. The worktree is clean at the reviewed head, so the Bun proofs and verify receipt still apply.

### Handed to A

- F1 (criterion 4, proof-command correction under plan.synthesis). Use `git grep` to prove the old live reference disappeared while preserving the committed historical quote. Excluding that one historical review is sufficient. Record the old command, corrected command, reason and base/head equivalence evidence in `implementation/report.md`. The existing `B-C4-tracked-reference` and `B-C4-live-reference` logs identify the false positive and the renamed declaration.

## check.review re-check · 2026-11-20

Verdict `ready`. Base `a8273211f12d53f47994605bdde7d6e57bdc582b`, head `0fcd62085240a1f5f77fed87e975f4f33b045459`. The worktree is clean and the range-diff shows the same commit. The repair is in the plan and implementation report.

F1 resolved. The old command searched the sparse worktree, which excludes `issues/`. The corrected command searches the specified Git tree and excludes only the historical review that quotes the old name. The implementation report records both commands, the reason for the change, and the equivalence evidence. The corrected proof still catches the old declaration at base and confirms the rename at head. No Bun test or case was skipped or changed by the repair.

- `check F1-C4-old-name-base: 0 implementation/check-F1-C4-old-name-base-1795201005385-2552420.log` finds the old declaration at line 384. `check F1-C4-old-name-head: 1 implementation/check-F1-C4-old-name-head-1795201000772-2552109.log` has no matches.
- `check F1-C4-new-name-head: 0 implementation/check-F1-C4-new-name-head-1795201001253-2552213.log` finds the new declaration at line 388. `check F1-C4-historical-kept: 0 implementation/check-F1-C4-historical-kept-1795201005522-2552512.log` confirms the historical quote is intact.
- Read back all four logs through `akrogon log` and matched them to the completed `check.fix` rows in `issues/timings.jsonl`. These were local Git searches. The existing Bun proofs and green configured-check receipt `e6c3bf23-4872-487a-a77c-e4ad6ee1fbf9` apply to the same head.
