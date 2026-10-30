# Review B: transcript-positions

Date: 2026-10-29. Phase: check.review. Verdict: **fix**.

Base: `dbeb9a1de9af1debb099c1b2defd47e2971e4d54`.
Reviewed head: `329db720af9a15d9b54854091f4174b0a83af9fe`.
Reviewed the complete initial diff against brief, design, plan, implementation report and affected callers. No peer review was read or requested. No product code or commits were changed.

## Fix findings

### F1 — P1: a repeated phase close bypasses a denial conflict

Location: `.claude/hooks/infrastructure/hook-state-tracking.ts:1137`.

Source: an inline dispatch with `forked: false` and a host denial, followed by a close of a parallel phase. This is the existing phase-advance conflict fixture and the ordinary close/retry path. Apply moves `scan_position` past the denial but retains neither its kind nor a reusable conflict result. The next collect returns no hit. `checkManifestRule` then excuses a unitless never-forked record that the first close refused as a conflict.

Observed at the actual `withLeaseLock` / `withProgression` / `decide` boundary: the first identical close returned `refused` with `denial-conflict`, the second returned `advanced` to `review`. No intervening user resolution occurred. This violates brief criterion 1 and design Q1's explicit conflict-retention requirement. Persist conflict observation independently of scan advancement and retirement eligibility. Evidence E2 and E3.

### F2 — P1: apply changes records that were not collected, without checking their identity or position

Location: `.claude/hooks/infrastructure/hook-state-tracking.ts:1126`; the bootstrap mutation at `reconcile-transcript-positions.ts:140` has the same missing snapshot check.

Source: after upgrade, a legacy unpositioned dispatch and a newly positioned dispatch share the calling session's transcript. Collect skips the legacy record, but apply iterates every live record on any collected path. It stamps the legacy record at the newer record's EOF, permanently skipping its historical denial. The same-key refusal now treats it as reconciled, bypassing the required outside-hook bootstrap. Observed: the legacy record gained byte 322 despite having no collected position.

The unlocked collection also races with admission: replacing the transcript and admitting a replacement attempt before apply caused the replacement's valid position to be overwritten with the previous inode. The bootstrap similarly applies saved keys/outcomes to current records and claims without verifying the saved attempt/claim identity. This violates criteria 4–6, design Q1 and plan D2/D8. Carry the collected record/claim identity and original position into apply and modify only an unchanged collected candidate. Evidence E2 and source trace E6.

### F3 — P2: a pathless claim still triggers an unbounded scan and early release

Location: `.claude/hooks/infrastructure/hook-state-tracking.ts:629`.

Source: a claim was admitted without `transcript_path`, and a later normal admission on the same slot supplies one. The fallback reads that later transcript from byte zero and releases the held claim when it finds its result. Observed: a fresh null-path claim for `held` was replaced by `next`, without an occupied refusal.

Criterion 6 explicitly says a claim made without a transcript path stores that absence and is released only by existing expiry. This path both breaks that result and reintroduces a whole-transcript hook read. Keep the null/absent-path claim on its expiry-only path. Evidence E2 and E6.

### F4 — P2: expired unpositioned claims never reach expiry pruning

Location: `.claude/hooks/infrastructure/hook-state-tracking.ts:619`.

Source: an orphan/legacy claim has aged beyond the existing claim TTL and has a recorded transcript path but no valid position. A user retries its slot. The new pre-lock position refusal throws before `pruneSlotDispatches` runs, so the expired claim remains and every collision asks for reconstruction.

Observed with `claimed_at: 1`: collision threw the reconcile-command refusal instead of replacing the expired claim. This regresses the existing expiry contract and blocks an admission whose expired claim can no longer affect it, contrary to criterion 5's scoped blocking. Preserve expiry before refusing an unreconciled live collision. Evidence E2 and E6.

### F5 — P2: bootstrap cannot repair a position invalidated by shrink

Location: `.claude/hooks/scripts/reconcile-transcript-positions.ts:155`, combined with `hook-state-tracking.ts:1142`.

Source: the shrink scenario expressly named by criteria 4 and 6. Bootstrap selects the stale dispatch, but only initializes an absent `scan_position`; shared apply takes `Math.max(oldByte, tail.nextByte)` even though the old offset is invalid.

Observed through the real reconcile CLI: a file shrank from 14,800 to 148 bytes. The command exited 0 and reported one position written, but the stored byte remained 14,800. `positionHolds` therefore still fails and the next same-key retry still asks for the same command. Reconstruct an invalid scan offset from the new file rather than retaining its stale byte. Evidence E2 and E6.

### F6 — P2: bootstrap invents an admission position and can make a legacy inline interval undiscoverable

Location: `.claude/hooks/scripts/reconcile-transcript-positions.ts:46`, `:152`, `:181`.

Source: explicit reconstruction of legacy dispatch/pending-inline state after the transcript has shrunk or been replaced, with the call's result still present but its tool_use entry absent. The command treats the first substring mention, including a tool_result, as the admission line, then copies its end offset into the pending entry. Forward parsing starts after the result that opens the interval.

Observed through the real bootstrap CLI followed by `findInlineInterval`: the complete legacy result → next-Skill interval became open with `end: null`. Plan D8 explicitly prohibits inventing an admission stamp, and criterion 6 copies admission positions only where one exists. Preserve the immutable admission position when known and retain the no-position locate behavior when it is unknown. Evidence E2 and E6.

### F7 — P2: positioned inline reconciliation still reads and parses everything after the interval

Location: `.claude/hooks/infrastructure/effort-evidence.ts:785`.

Source: an older pending inline completion is reconciled after the session has accumulated later Skill calls, such as an operator running the reconcile command later. `readTranscriptTail` materializes the entire remaining file, then `.map(parseTranscriptEntry)` parses every line before the loop checks the first closing boundary.

Observed: a 386-byte interval with a stored admission position caused 2,980,387 bytes to be read from a 2,980,536-byte transcript. The closing Skill boundary was returned correctly, but cost still grew with later transcript history. This breaks design Q2 / plan D7's interval-sized forward scan. Stop reading/parsing at the first interval close. Evidence E2 and E6.

### F8 — P2: the effort reconcile CLI drops the pending position and takes the old whole-file parser

Location: `.claude/hooks/scripts/effort-evidence-reconcile.ts:213`; also inspect the planned input propagation in `posttool/skill-completion.ts:866` and legacy `rebuildInput`.

Source: the existing `bun .claude/hooks/scripts/effort-evidence-reconcile.ts` operator action on a pending entry that already carries `start_position`. `reconcilePendingEntry` constructs an inline input without it. `findInlineInterval` distinguishes undefined from null, and undefined selects `readTranscriptEntries`, which reads and parses the whole file. The CLI and skill-completion files named in plan D7 were not changed by this leaf.

Observed using the real CLI and a read spy: a positioned entry caused one whole-transcript `readFileSync`. Criterion 7 and the design's three required threading sites are incomplete. Thread the saved admission position through every named construction site, including an explicit no-position input for legacy reconstruction. Evidence E4 and E6.

### F9 — P2: previously unavailable records can bootstrap from byte zero inside hooks

Location: `.claude/hooks/infrastructure/hook-state-tracking.ts:1043`.

Source: admission could not stamp a temporarily unreadable transcript, so `openDeclaredOutputAuthority` wrote `transcript_unavailable: true`; that file becomes readable before the next admission. Collect deliberately chooses byte zero for this record. The implementation report describes this as a limitation, but plan D1 says such records are exempt from reconciliation and the design forbids bootstrap history reads in hooks.

Observed: ordinary admission collection read all 2,940,000 bytes of the now-readable transcript for an unavailable-marked record with no position. This restores the growth term the leaf removes and violates criteria 2/5 and the explicit outside-hook reconstruction contract. Do not license a history scan with the unavailable marker. Evidence E5 and E6.

## Verification evidence

All red review cases have a direct cause in changed code or exercise a named done scenario. They are not base-red infrastructure failures. No known-red waiver applies.

- E1: `check tp-b-planned-tests: 0 implementation/check-tp-b-planned-tests-1793266459463-3440570.log`. Current-head run of all seven criterion-mapped suites, including `effort-evidence-reconcile.test.ts`: **247 pass, 0 fail**. Command: `bun test --isolate ./.claude/hooks/tests/transcript-positions.test.ts ./.claude/hooks/tests/slot-dispatch.test.ts ./.claude/hooks/tests/phase-advance-decisions.test.ts ./.claude/hooks/tests/close-attempt-records.test.ts ./.claude/hooks/tests/effort-evidence.test.ts ./.claude/hooks/tests/posttool-skill.test.ts ./.claude/hooks/tests/effort-evidence-reconcile.test.ts`.
- E2: `check tp-b-scenarios: 1 implementation/check-tp-b-scenarios-1793266360544-3433178.log`. Eight focused review scenarios failed: conflict retention, skipped shared-file candidate, replacement-attempt snapshot, pathless claim release, expired stale claim, interval-sized reading, shrink bootstrap, legacy inline bootstrap. The log records their inputs, actual values and failed assertions.
- E3: `check tp-b-repeated-close-fixed: 1 implementation/check-tp-b-repeated-close-fixed-1793266419763-3436818.log`. Added one temporary case to a scratch copy of the existing phase-advance fixture, preserving its real recorded p5 denial and module/state boundaries. Identical close: first refused, second advanced. The earlier `tp-b-repeated-close` run failed to resolve `js-yaml` from the scratch directory and is not product evidence; this run corrected only that scratch import.
- E4: `check tp-b-cli-position: 1 implementation/check-tp-b-cli-position-1793266503004-3455862.log`. Real effort-reconcile CLI with positioned pending entry: `review-whole-file-reads=1`, expected 0.
- E5: `check tp-b-unavailable: 1 implementation/check-tp-b-unavailable-1793266549298-3470837.log`. Ordinary collection over unavailable-marked record: bytes read = file size = 2,940,000, expected 0.
- E6: `check tp-b-final-source: 0 implementation/check-tp-b-final-source-1793266606039-3511324.log`. Line-numbered source trace for the findings and clean `git diff --check`.
- E7: `check tp-b-context: 0 implementation/check-tp-b-context-1793266159399-3368150.log`. Clean worktree, base/head diff inventory, commits and exact Test-Change trailers.

Every cited log above was read back with `akrogon log`. Scratch runtime state was isolated under TMPDIR and removed by the proofs. Scratch helper sources are removed after review. No credentials, paid runs, external mutations or grant-covered operations were needed.

The implementation's final 288-test run and green cheap verification are after the last test change on reviewed head. I read those logs. No configured tests were skipped, disabled or removed by the diff. The full configured check set was not repeated because the reviewed code did not change. The planned isolation adjustment matches the repository's configured isolated runner and preserves the named files/cases. This review supplied the missing current run of the planned effort-reconcile suite. The original structural-red receipts do not cover the repeated-state, shared-file or CLI-position failures above. Those failures need regression coverage with their repairs.

## Documentation and scope

Opened `docs/reference-index.md`, the hooks/workflow AREA entry points, hooks README, validation docs and the affected close/inline consumers. No documented behavior changed in those pages. No AREA.md or documentation/index file is in the diff. No lesson removal is in the diff. `learnings/LESSONS.md` was not used as review input.

## Test-Change trailers

Applied the existing-file rule from akrogon's `src/test-files.ts`. All changed existing test files have trailers. The new transcript-position test and read counter did not need old-file trailers. The following is the complete trailer list in base..HEAD, newest first.

- `329db720af` — `Test-Change: .claude/hooks/tests/transcript-positions.test.ts lint noImplicitAnyLet: uninitialized let report bindings typed; no expectation changed`
- `37e402eba7` — `Test-Change: .claude/hooks/tests/admission-tail-reads.test.ts rebase conflict with sibling admission-reads leaf: its reclaim tests seeded unpositioned records, which this leaf correctly refuses naming the reconcile command before the blueprint path; seeds now carry a valid scan_position (transcript_unavailable for the unreadable case); no expectation changed`
- `414ef81991` — `Test-Change: .claude/hooks/tests/close-attempt-records.test.ts plan.md D5 collect/apply split plus real resolution: dispatchRecord seeds transcript_path/scan_position on the resolved calling transcript (agent-lane records bind the derived agent file); no existing expectation changed`
- `414ef81991` — `Test-Change: .claude/hooks/tests/effort-evidence.test.ts wrong bound corrected: the positioned tail read includes the one-byte line-boundary probe in transcript-position.ts; bound now size-position+1`
- `414ef81991` — `Test-Change: .claude/hooks/tests/slot-dispatch.test.ts wrong seed corrected: the unpositioned record's opened_at: 1000 expired under the TTL prune before the refusal path; now Date.now()`
- `414ef81991` — `Test-Change: .claude/hooks/tests/transcript-positions.test.ts wrong fixtures corrected: held claims need claimed_at inside the TTL, the same-key refusal needs a blueprint handoff on disk, and the claim-stamp test needs the call's tool_use line present like a real admission`
- `7ccaa84c6f` — `Test-Change: .claude/hooks/tests/close-attempt-records.test.ts design.md Q1 collect/apply split: dispatchRecord seeds scan_position on the calling transcript; reconcile calls pass collectDeniedDispatches() output; no expectation changed`
- `7ccaa84c6f` — `Test-Change: .claude/hooks/tests/effort-evidence.test.ts added positioned/fallback findInlineInterval cases for brief criterion 7; no existing expectation changed`
- `7ccaa84c6f` — `Test-Change: .claude/hooks/tests/failure-path-close.test.ts design.md D5: runDecide passes collectDeniedDispatches() to decide; no expectation changed`
- `7ccaa84c6f` — `Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts design.md Q1/D5: runDecide passes collected reads, seedDeniedRecord stamps scan_position; no expectation changed`
- `7ccaa84c6f` — `Test-Change: .claude/hooks/tests/phase-aware-residue.test.ts design.md D5: runDecide passes collectDeniedDispatches() to decide; no expectation changed`
- `7ccaa84c6f` — `Test-Change: .claude/hooks/tests/posttool-skill.test.ts added pending-inline start_position cases for brief criterion 7; no existing expectation changed`
- `7ccaa84c6f` — `Test-Change: .claude/hooks/tests/slot-dispatch.test.ts claims now carry transcript_path per brief criterion 6 claim stamping, race test seeds pre-result scan_position, two criterion-5 refusal cases added; no existing expectation changed`

Judgments against the cited sources:

- T1 (`7ccaa84c6`): collect/apply signature changes follow design Q1/D5. Inline and position cases follow criterion 7. Claim-time path stamps follow criterion 6. No original assertion or regression scenario was removed.
- T2 (`414ef8199`): resolved agent-lane fixture paths match the calling-lane implementation contract. The one-byte boundary probe is a real byte-read cost, so the +1 assertion correction is justified. Fresh TTL seeds and a real tool_use line make the new scenarios reachable. These fixture corrections do not excuse F4's expired-claim regression or F7's unbounded suffix read.
- T3 (`37e402eba`): the sibling admission-tail seeds need a valid position to exercise their prior reclaim/refusal branch under the new blocking contract. The unavailable marker is a valid representation of an unreadable admission, but its product handling is defective as F9 explains.
- T4 (`329db720a`): annotating uninitialized report bindings changes no expected behavior. The final suite and configured cheap runs postdate it.

## Nits and operator actions

None. No reusable Nit is retained and no operator action gates this pass. All nine Fixes are implementation defects or missing implementation propagation within the locked design.


## 2026-10-29 check.repair B

Reviewed repair source: both initial reviews at `329db720af9a15d9b54854091f4174b0a83af9fe`.
Base remains `dbeb9a1de9af1debb099c1b2defd47e2971e4d54`.
Committed handoff head: `6de1ab0e958f4d7ef0d80a4cfebce92f835b1860`. No branch refresh or rebase occurred in this pass.

All nine B product defects and A-F1 are repaired. Each Fix has its own reproduction test commit, shown red before product repair, followed by separate product commits. F1 and F2 extend their single reproductions for watermark progress and shrink between collect/apply. No original test assertion or fixture was corrected by B.

| Finding | Reproduction commits | Product commits | Result |
|---|---|---|---|
| F1 | `6ea6b3db50, ecbc873f45` | `f7b8dae801, f9616926c2, 6de1ab0e95` | Retain denial decisions independently of the advancing watermark. Repeated close keeps refusing and later complete lines still advance the watermark. |
| F2 | `2f68e51832, 0093c29db3` | `fb5bd02a7f, e5b4701011, 1c981399e6` | Collect exact candidates and original positions. Revalidate dispatch/claim identity, file identity and consumed-byte extent under the mutation. Skipped records and replacements stay untouched, including shrink after collection. |
| F3 | `4a2ad1a643` | `64aa7121ab` | Remove the later-transcript fallback for claims with no saved path. They remain expiry-only and read no transcript history. |
| F4 | `9ce6e5311d` | `2b2bbd56db` | Skip obsolete position inspection on expired claims so existing pruning can release them. The old expired-claim test expectation is handed to A below. |
| F5 | `de44242508` | `fb4dc39fed` | Replace invalid scan offsets with the consumed complete-line end of the reconstructed file. Following admission reads zero historical bytes. |
| F6 | `e59edc39e4` | `37a07a9926` | Never invent immutable admission positions during bootstrap. Unknown pending positions remain null and use id locate. |
| F7 | `a7dbe7eb8a` | `1271c31318` | Share a complete-line generator between tail collection and forward inline parsing. Inline parsing closes the reader at the first boundary, with at most one 64 KiB read window of lookahead. |
| F8 / A-F1 | `ca5809be7f` | `92109b0b80` | Thread pending/dispatch admission positions at every planned evidence input site. Legacy input uses explicit null and id locate, never the old whole-file parser. |
| F9 | `d62d3ba39c` | `466788b7c7` | Exclude unavailable-marked records from hook reconciliation. Becoming readable later does not authorize bootstrap in admission. |

### Repair evidence

Every cited log here was read back with `akrogon log` in `tp-repair-log-readback`. The red commands failed for the named product behavior, not an unrelated base failure. All nine final reproductions pass in the current full planned run.

- F1: `check tp-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f1-red-1793266935843-3664161.log` → `check tp-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f1-green-1793266945301-3664597.log`.
- F2: `check tp-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f2-red-1793267038024-3749049.log` → `check tp-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f2-green-1793267069110-3784865.log`.
- F3: `check tp-f3-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f3-red-1793267087092-3806444.log` → `check tp-f3-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f3-green-1793267087539-3806879.log`.
- F4: `check tp-f4-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f4-red-1793267125917-3864280.log` → `check tp-f4-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f4-green-1793267126316-3864950.log`.
- F5: `check tp-f5-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f5-red-1793267162567-3882749.log` → `check tp-f5-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f5-green-1793267162940-3883166.log`.
- F6: `check tp-f6-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f6-red-1793267200997-3901458.log` → `check tp-f6-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f6-green-1793267201351-3901704.log`.
- F7: `check tp-f7-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f7-red-1793267292959-3999332.log` → `check tp-f7-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f7-green-1793267293387-4000165.log`.
- F8: `check tp-f8-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f8-red-1793267388728-4071482.log` → `check tp-f8-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f8-green-1793267398076-4075647.log`.
- F9: `check tp-f9-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f9-red-1793267414779-4081489.log` → `check tp-f9-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f9-green-1793267415167-4081821.log`.

- F1 watermark-progress extension: `check tp-f1-progress-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f1-progress-red-1793267646299-4125682.log` → `check tp-f1-progress-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f1-progress-green-1793267646669-4125875.log`.
- F2 post-collection shrink extension: `check tp-f2-shrink-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f2-shrink-red-1793267573736-4120944.log` → `check tp-f2-shrink-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f2-shrink-green-1793267574049-4121141.log`.
- Existing retirement suite, unchanged by B: `check tp-f1-retirement-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-f1-retirement-green-1793267696327-4130613.log`, 11 pass.
- Current planned suites: `check tp-repair-current-planned: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-repair-current-planned-1793267706069-4130814.log`, **295 pass / 1 fail across 10 files** on `6de1ab0e958f4d7ef0d80a4cfebce92f835b1860`. The only red is the existing expired fixture below. Every newly added reproduction passes, and every other planned case ran. No test was filtered, skipped or disabled in this run.

Exact current proof command:

```sh
bun test --isolate ./.claude/hooks/tests/transcript-positions.test.ts ./.claude/hooks/tests/slot-dispatch.test.ts ./.claude/hooks/tests/phase-advance-decisions.test.ts ./.claude/hooks/tests/close-attempt-records.test.ts ./.claude/hooks/tests/effort-evidence.test.ts ./.claude/hooks/tests/posttool-skill.test.ts ./.claude/hooks/tests/effort-evidence-reconcile.test.ts ./.claude/hooks/tests/failure-path-close.test.ts ./.claude/hooks/tests/phase-aware-residue.test.ts ./.claude/hooks/tests/admission-tail-reads.test.ts
```

This preserves the plan's recorded isolation choice and adds only affected sibling suites. No new runner, model call, live action or dependency was needed. The configured checks were run only through `akrogon verify`, and no merge_checks command was run. The final verify returned green on the committed handoff head. That receipt does not waive the red done-criterion proof.

The intermediate `tp-repair-final-planned` run caught a `denial_kind` shorthand typo introduced in the F1 progress follow-up. Commit `6de1ab0e95` fixes it, the unchanged retirement suite passes, and the current planned run above supersedes that intermediate result. The earlier verify on `e5b4701011` is superseded by the final verify.

F2's instance search covered normal collect/apply, collision release, bootstrap record updates, unavailable marking and bootstrap claim release. The same snapshot and file checks now protect those paths. The extra shrink reproduction demonstrated why checking only the original offset missed truncation of already-collected result bytes. F1's follow-up keeps scan progress separate from the cached denial decision so a conflict does not create a growing reread window.

### Handed to A

- F4 remaining test correction, under the skill's test-expectation exception: `.claude/hooks/tests/slot-dispatch.test.ts:1042` seeds `claimed_at: 1000`, yet lines 1050–1053 expect status 2 and the held claim to survive as a live unpositioned collision. With the expiry bug repaired, this old claim correctly expires and the command returns status 0. Correct the original scenario/fixture so it exercises a live claim, or correct its outdated expected outcome while preserving live-claim coverage. B's new F4 reproduction separately proves expired-claim release. Re-run the full planned command above and `akrogon verify` after the correction. This is a caused-by-repair expectation conflict, not a base-red or flaky result.

No locked brief/design change or operator action is required. No reusable Nit is retained, and no lesson file was changed. Existing documentation/index authorship stays with A. All test-created scratch roots are cleaned by their harnesses, and the worktree is clean.

Destination requested: `check.fix` for A's test correction, not merge.


## 2026-10-29 check.review B re-check after check.fix

Verdict: **ready**.

Original reviewed base/head: `dbeb9a1de9af1debb099c1b2defd47e2971e4d54` / `329db720af9a15d9b54854091f4174b0a83af9fe`.
Prior B repair handoff head: `6de1ab0e958f4d7ef0d80a4cfebce92f835b1860`.
Refreshed base/reviewed head: `ff57722f3be05ed151c1a18a588079aba23ac9cd` / `860f6c498ef230727713ebeac7f4b5901044c940`.

Re-check scope is the repair commits and rebase conflict resolutions. I computed both range-diffs myself:

- `check tp-recheck-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-recheck-range-1793268104977-89318.log`: `git range-diff dbeb9a1de9af1debb099c1b2defd47e2971e4d54..329db720af9a15d9b54854091f4174b0a83af9fe ff57722f3be05ed151c1a18a588079aba23ac9cd..860f6c498ef230727713ebeac7f4b5901044c940` identifies the added repair commits and changed test import context.
- `check tp-recheck-handoff-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-recheck-handoff-range-1793268104984-89320.log`: `git range-diff dbeb9a1de9af1debb099c1b2defd47e2971e4d54..6de1ab0e958f4d7ef0d80a4cfebce92f835b1860 ff57722f3be05ed151c1a18a588079aba23ac9cd..860f6c498ef230727713ebeac7f4b5901044c940` confirms that the B product patches are unchanged. The rebase retains the `collectDeniedDispatches` import alongside upstream `parseBlueprintPhases`, and relocates the F1 reproduction after the retained upstream refusal tests. A adds one fixture correction in `860f6c498e`.

Main's commits were not reviewed as repair. Source checks confirm both upstream refusal tests and the leaf's complete F1 reproduction remain present. No product code changed during A's test correction.

### Findings disposition

F1–F9 and duplicate A-F1 are closed by the recorded B repair commits, retained through the refresh and covered by the current 303-test proof. The last F4 handoff is closed: `.claude/hooks/tests/slot-dispatch.test.ts:1042` now stamps `claimed_at: Date.now()`, so the original test exercises a live unpositioned claim and asserts the intended refusal. B's separate F4 test still proves that an expired unpositioned claim is replaced. No assertion was weakened or deleted, and no test or runner configuration was filtered, skipped or disabled.

No new Fix, retained Nit or operator action was found. The previous `Handed to A` entry is resolved. No work remains for check.fix.

### Current proof and receipt

- `check tp-fix-redcheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-fix-redcheck-1793268008296-22631.log`: the complete slot-dispatch file passes, 40/0, including the corrected live-claim scenario.
- `check tp-fix-planned: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-fix-planned-1793268023699-54624.log`: the exact ten-file isolated planned command recorded in the repair handoff passes **303/0** after the fixture correction and rebase. All nine F1–F9 reproductions pass. The added upstream cases account for the increase from the earlier 296 cases. The proof postdates the latest relevant test changes.
- A's `akrogon verify` receipt is green on `860f6c498ef230727713ebeac7f4b5901044c940`. I read its kept configured-check log `/home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-cheap-1793268047241-64965.log`, which identifies this same head and includes successful hook and state-fixture typechecks.
- `check tp-recheck-evidence-index: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hook-budget/transcript-positions/implementation/check-tp-recheck-evidence-index-1793268104946-89319.log` records the one-line fixture diff, current commit messages/trailers, documentation read and clean diff check.

Every cited log above was read back with `akrogon log` through `tp-recheck-log-evidence`. Existing valid current-head proofs were reused. No test rerun or code commit was needed during this re-check. There is no red merge handoff or proof-command correction to audit in this pass.

Opened the reference index, hooks AREA entry point and hooks README. No documented behavior changed. No AREA.md, lesson or index file is changed by the repair. No reusable Nit is retained, so no lesson entry is required.

### Test-Change trailers on the refreshed branch

The following is the complete trailer list in the refreshed base..HEAD. Original implementation trailers retain the judgments from the initial review. Repair trailers cite F1–F9's traced user paths or named brief criteria and add the corresponding reproductions. The F1/F2 extensions add the recorded progress/truncation conditions without weakening their earlier assertions. A's new F4 trailer is accepted against the expiry behavior and the specific handoff above. Every changed existing test file is covered by the path rule in akrogon's `src/test-files.ts`.

- `860f6c498e` — `Test-Change: .claude/hooks/tests/slot-dispatch.test.ts F4 repair consequence handed to A: expired claims now prune before the position refusal, so the seed needs claimed_at: Date.now() to keep exercising a live unpositioned claim; expected status 2 refusal restored, no assertion shape changed`
- `81d3bc5179` — `Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts review-B F1 and criterion 2: extend the repeated-close reproduction to later activity after a retained denial conflict`
- `4da1a80c1f` — `Test-Change: .claude/hooks/tests/transcript-positions.test.ts review-B F2 and criterion 4: extend the snapshot reproduction to a transcript truncated after collection before the state lock applies it`
- `42b8763bb5` — `Test-Change: .claude/hooks/tests/transcript-positions.test.ts review-B F9: a transcript unreadable at admission can become readable later without licensing a whole-history hook scan`
- `22e2bbc945` — `Test-Change: .claude/hooks/tests/effort-evidence-reconcile.test.ts review-A F1 and review-B F8: the operator reconcile command must resume a stamped pending inline entry after its transcript prefix`
- `88fdafd4a6` — `Test-Change: .claude/hooks/tests/effort-evidence.test.ts review-B F7: delayed reconciliation of an older pending interval must have interval-sized cost despite later session history`
- `2ebd8d28b8` — `Test-Change: .claude/hooks/tests/transcript-positions.test.ts review-B F6: legacy pending state after transcript shrink/replacement has no known admission and must locate the surviving result instead of inventing a stamp`
- `246ced429a` — `Test-Change: .claude/hooks/tests/transcript-positions.test.ts review-B F5 and brief criteria 4/6: reconstruct a shrunk transcript position and prove the following admission reads no history`
- `98c5018793` — `Test-Change: .claude/hooks/tests/transcript-positions.test.ts review-B F4: a retry after the existing claim TTL must reach expiry pruning even without a transcript position`
- `4f2a77761a` — `Test-Change: .claude/hooks/tests/transcript-positions.test.ts review-B F3 and brief criterion 6: a claim admitted without a transcript must remain expiry-only on a later collision`
- `7464ebb99b` — `Test-Change: .claude/hooks/tests/transcript-positions.test.ts review-B F2: upgraded sessions share transcripts across legacy and positioned dispatches and concurrent admission replaces the collected attempt`
- `e4a1bdc3e4` — `Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts review-B F1: real phase-close retry must keep refusing the recorded p5 denial conflict`
- `cc794b38d8` — `Test-Change: .claude/hooks/tests/transcript-positions.test.ts lint noImplicitAnyLet: uninitialized let report bindings typed; no expectation changed`
- `d733290b86` — `Test-Change: .claude/hooks/tests/admission-tail-reads.test.ts rebase conflict with sibling admission-reads leaf: its reclaim tests seeded unpositioned records, which this leaf correctly refuses naming the reconcile command before the blueprint path; seeds now carry a valid scan_position (transcript_unavailable for the unreadable case); no expectation changed`
- `751fbc2922` — `Test-Change: .claude/hooks/tests/close-attempt-records.test.ts plan.md D5 collect/apply split plus real resolution: dispatchRecord seeds transcript_path/scan_position on the resolved calling transcript (agent-lane records bind the derived agent file); no existing expectation changed`
- `751fbc2922` — `Test-Change: .claude/hooks/tests/effort-evidence.test.ts wrong bound corrected: the positioned tail read includes the one-byte line-boundary probe in transcript-position.ts; bound now size-position+1`
- `751fbc2922` — `Test-Change: .claude/hooks/tests/slot-dispatch.test.ts wrong seed corrected: the unpositioned record's opened_at: 1000 expired under the TTL prune before the refusal path; now Date.now()`
- `751fbc2922` — `Test-Change: .claude/hooks/tests/transcript-positions.test.ts wrong fixtures corrected: held claims need claimed_at inside the TTL, the same-key refusal needs a blueprint handoff on disk, and the claim-stamp test needs the call's tool_use line present like a real admission`
- `d99704ead0` — `Test-Change: .claude/hooks/tests/close-attempt-records.test.ts design.md Q1 collect/apply split: dispatchRecord seeds scan_position on the calling transcript; reconcile calls pass collectDeniedDispatches() output; no expectation changed`
- `d99704ead0` — `Test-Change: .claude/hooks/tests/effort-evidence.test.ts added positioned/fallback findInlineInterval cases for brief criterion 7; no existing expectation changed`
- `d99704ead0` — `Test-Change: .claude/hooks/tests/failure-path-close.test.ts design.md D5: runDecide passes collectDeniedDispatches() to decide; no expectation changed`
- `d99704ead0` — `Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts design.md Q1/D5: runDecide passes collected reads, seedDeniedRecord stamps scan_position; no expectation changed`
- `d99704ead0` — `Test-Change: .claude/hooks/tests/phase-aware-residue.test.ts design.md D5: runDecide passes collectDeniedDispatches() to decide; no expectation changed`
- `d99704ead0` — `Test-Change: .claude/hooks/tests/posttool-skill.test.ts added pending-inline start_position cases for brief criterion 7; no existing expectation changed`
- `d99704ead0` — `Test-Change: .claude/hooks/tests/slot-dispatch.test.ts claims now carry transcript_path per brief criterion 6 claim stamping, race test seeds pre-result scan_position, two criterion-5 refusal cases added; no existing expectation changed`

Ready for merge. No outstanding findings or handoffs.


## 2026-10-29 merge wake=red, attempt 88960f61-140a-4eeb-b579-3a1419f1b4d6

Applied top and current HEAD: `860f6c498ef230727713ebeac7f4b5901044c940`.
Rebase target / recorded built_on: `ff57722f3be05ed151c1a18a588079aba23ac9cd`.
Worktree is clean; the recorded top descends from the recorded target. No fetch, rebase or code change was made.

The land-run verification `66d3a51a-8b07-4c21-aa3f-5dc2ea4fba51` failed its configured `verify` command. Kept log: `implementation/check-verify-1793268477118-107359.log`, read with `akrogon log`.

Failing invocation: `bun run framework:verify`; inside it, `bun run test:satellite-network` failed case `recapture checks changed package fonts even when a recording trio exists` at `.claude/workspaces/seo/satellite-network/test/chain-capture-refresh.test.ts:42`. Expected error `CHAIN_FONT_REFUSED`; actual error `connectOverCDP: Target page, context or browser has been closed`, websocket disconnect code 1006. That test suite reported 184 pass / 1 fail.

Cause judgment: no cause in this leaf's diff. The unchanged test renders a package, launches a browser through blepsis and attaches Playwright in `capture-chain-evidence.ts:193`. Its direct browser/capture dependencies are unchanged; the leaf changes transcript-state enforcement and inline evidence parsing. This is an infrastructure/browser lifecycle failure outside the leaf's changed path. The Shared endings rule therefore requires one unchanged-head retry of `akrogon verify --attempt 88960f61-140a-4eeb-b579-3a1419f1b4d6`, now running as `b491a825-6777-4fda-acda-df014a3ebbe9`. No unrelated browser code or test expectation was changed.


### Merge retry remained red; base comparison required

The unchanged-head retry `b491a825-6777-4fda-acda-df014a3ebbe9` returned exit 1. Exact wrapper invocation: `akrogon verify --attempt 88960f61-140a-4eeb-b579-3a1419f1b4d6`. Configured command: `bun run framework:verify`. Kept result: `verify verify: 1 implementation/check-verify-1793268794480-319302.log`, read with `akrogon log`.

The first failing refresh-font case passed on this retry, but the same `test:satellite-network` command failed a different case: `font gate at the browser boundary > a valid font face the page text never uses refuses` in `.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts:110`. Expected `Unused Sans`; actual error `send: Target page, context or browser has been closed`. This suite again reported 184 pass / 1 fail.

The verify command is still red, so this is not a green/inconsistent disposition. No cause is present in the leaf diff for the unchanged font test or its browser capture path. Under merge Shared endings, `akrogon verify --attempt 88960f61-140a-4eeb-b579-3a1419f1b4d6 --known-red` is running as `8543237d-ee3a-4c30-9858-c3201c7bea4f` on the same head, comparing the recorded base before any merge or repair phase decision. No base-red claim or issue filing has been made yet.


### Merge comparison result and check.fix handoff

`akrogon verify --attempt 88960f61-140a-4eeb-b579-3a1419f1b4d6 --known-red` returned **1**. Its run ID was `8543237d-ee3a-4c30-9858-c3201c7bea4f`. It reused completed base verify `bb9d37ba-8a2a-42ed-8373-4a973cb253be` for `ff57722f3be05ed151c1a18a588079aba23ac9cd`, whose kept log is `/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-validity/single-close-contract/implementation/check-verify-1793267476693-3908216.log`. I read that log with `akrogon log`: it identifies the exact compared base and both font cases pass. Output ends `verify merge ff57722f3be05ed151c1a18a588079aba23ac9cd: green` and `verify known-red 860f6c498ef230727713ebeac7f4b5901044c940: fail`.

Judgment agrees with the rejection: the runner is complete and names real tests, but neither head failure is reproduced on the compared base. There is no supported base-red waiver, so no seed-issue lifecycle filing is made. A passing earlier cheap check and passing transcript criterion proofs do not replace the red merge verification. No further verify retry, mechanical repair, merge gate or push was attempted.

#### Handed to A — merge verification

M1: resolve the merge verification red under the check.fix workflow. Rejected rebase target/base: `ff57722f3be05ed151c1a18a588079aba23ac9cd`. Rejected/tested head remains `860f6c498ef230727713ebeac7f4b5901044c940`, unchanged throughout this merge pass.

Exact rejected wrapper: `akrogon verify --attempt 88960f61-140a-4eeb-b579-3a1419f1b4d6`.
Configured command: `bun run framework:verify`.
Narrowest failing child command already observed in both full runs: `bun run test:satellite-network`, which invokes `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/` in the repo's package-script environment. Reproduce that child through `akrogon run-check`, never the whole configured merge suite. The two observed failures are:

- Initial run `66d3a51a-8b07-4c21-aa3f-5dc2ea4fba51`: `chain-capture-refresh.test.ts:42`, `recapture checks changed package fonts even when a recording trio exists`; expected `CHAIN_FONT_REFUSED`, received `connectOverCDP: Target page, context or browser has been closed` with websocket disconnect code 1006. Kept log `implementation/check-verify-1793268477118-107359.log`.
- Retry `b491a825-6777-4fda-acda-df014a3ebbe9`: `chain-capture-font-gate.test.ts:110`, `font gate at the browser boundary > a valid font face the page text never uses refuses`; expected `Unused Sans`, received `send: Target page, context or browser has been closed`. Kept log `implementation/check-verify-1793268794480-319302.log`. The initial failing case passed on this retry, but the child command still returned red (184 pass / 1 fail).

The read-only source trace reaches `capture-chain-evidence.ts:193` and its browser gate. These files are outside the transcript-position diff, and B made no source or test changes. A must record the red reproduction, any repair or proof-command correction under the applicable rule, and the current green rerun with its arguments/base/head before re-check. No operator-only action is identified. No merge occurred and no completion broadcast is due.


## 2026-10-29 check.review B re-check after merge-red check.fix

Verdict: **ready**, with M1's narrow reproducing command recorded as **inconsistent**.

Rejected and currently reviewed head: `860f6c498ef230727713ebeac7f4b5901044c940`.
Rejected/current base: `ff57722f3be05ed151c1a18a588079aba23ac9cd`.
No repair commit, rebase, changed file or new Test-Change trailer exists since the prior merge rejection. `git diff --exit-code 860f6c498ef230727713ebeac7f4b5901044c940 HEAD` passes and the worktree is clean, recorded in `check tp-m1-recheck-scope: 0 implementation/check-tp-m1-recheck-scope-1793269431565-972447.log`. The complete refreshed-branch trailer list and judgments from the preceding re-check remain current. No range-diff is needed because this pass did not refresh the branch.

### M1 evidence and disposition

A's implementation report records the rejected full command, both failing excerpts, rejected base/head, narrow reproducing command and green retry on the same head. I read both current proof logs with `akrogon log`:

- `check tp-merge-repro: 1 implementation/check-tp-merge-repro-1793269183608-608324.log`: `bun run test:satellite-network` invokes the unchanged package script `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/`. It completed 185 tests, 181 pass / 4 fail. Failing font cases show lost CDP sessions, an already-running browser, refused connections and browser target timeouts. Both font cases named by the original full merge rejection passed in this narrower red run.
- `check tp-merge-retry: 0 implementation/check-tp-merge-retry-1793269349390-798971.log`: same command, arguments, scope and pinned Bun revision on the unchanged head; completed **185 pass / 0 fail**, with the same 1,632 assertions. All four preceding failures and both originally rejected cases pass. No test was skipped, filtered, weakened or disabled.

This satisfies the documented green-retry disposition for an unrelated red: **inconsistent**, not known-red. No product repair or proof-command correction was made, so no invented repair or deliberate-break evidence is required. The original compared base passed, and this green retry excludes base-red filing. The unchanged-head scope and source trace support the existing judgment that the browser lifecycle failures are outside the transcript-position diff.

The earlier configured cheap receipt on this exact head remains valid; its log `implementation/check-cheap-1793268047241-64965.log` was read back. Earlier transcript criterion proofs remain current because none of their inputs changed. The red full merge receipt is not waived by this narrow green result: the merge phase must obtain a new passing full verification before landing. B did not rerun the whole merge suite from check.review.

### Re-check result

M1's check.fix handoff is resolved by the complete narrow red/green retry record. F1–F9 and A-F1 retain their previously confirmed disposition. No new defect was introduced, no blocking report gap remains and no operator action is open. No reusable Nit is retained, so no lesson write is required.

Read-only evidence: `check tp-m1-recheck-context: 0 implementation/check-tp-m1-recheck-context-1793269400175-940601.log`, `check tp-m1-recheck-proofs: 0 implementation/check-tp-m1-recheck-proofs-1793269431317-972037.log`, and `check tp-m1-recheck-scope: 0 implementation/check-tp-m1-recheck-scope-1793269431565-972447.log`. Cited source logs were read through `akrogon log`; the package script, unchanged font assertions and clean diff were inspected directly. No documented behavior changed. No AREA.md, index, lesson or code file changed during this pass.

Ready to return to merge for a fresh full verification.
