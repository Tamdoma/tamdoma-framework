# Review B — 2026-12-02

Base: `c87d6f386fb81877da6bb54c757ae6ac1918ef42`.
Reviewed head: `9a385dd4bf2c3139daff6dc1b21f36c69c44bf6a`.
Verdict: **fix**.

Initial review of the whole diff, independently of slot A. Read brief, design, plan, implementation report, affected production paths and tests, the live residue-triage operator page, and the skill references. No branch changes or commits. No paid sessions or external live operations.

## Fixes

### F1 — Source-path locations collapse distinct video-use complaints

Location: `.claude/hooks/validation/validate-video-intake.ts:167`.

Realistic source: `video-uses.json` can declare two different `use_id` values for the same source video. The existing optimizer regression `B-F3: rejecting an unchanged output does not delete it before map publication` in `.claude/hooks/tests/video-intake-optimizer.test.ts:369` already exercises exactly this supported content. `readUses` preserves both declarations, and `runVideoIntake` emits separate per-use holds. This is a real integration path, not an arbitrary state shape.

The changed `leftoversFor` now assigns both holds the same source-path location, constant `video-intake-convert` obligation, and source-byte revision. `triageProblemId` hashes only kind, location, obligation and revision (`hook-state-core.ts:279`), so both holds receive the same ID. `applyTriageProblems` overwrites the first with the second. The gate later checks the same acceptance twice.

Consequence today: a complaint disappears from the operator's report, and one answer accepts both uses. This breaks the live contract to sync one problem per map hold (`validate-video-intake.ts:177`) and the operator page's requirement that `good enough` accepts one problem and never skips unrelated obligations. Introduced by the additional video-intake repair, not by the pre-existing acceptance-currency bug.

Concrete proof: ran the real optimizer on a locally supplied corrupt `same.mp4`, declared as uses `first` and `second`, using its normal ffprobe path and no model callback. The optimizer produced two distinct unreadable-source holds. The real gate returned `approved: false` but stored only ID `8a7788e4460102d8`, whose effect named `second`. Applying one `good enough` answer through `applyAnswerToState` made the gate return `approved: true` for both holds. The source path is therefore valid for byte currency but insufficient for complaint identity.

Evidence:

```text
check review-b-video-collision: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/accepted-complaints-survive-edits/accepted-complaints-survive-edits/implementation/check-review-b-video-collision-1796210890535-300253.log
```

Exit 0 means the diagnostic completed, not that the behavior is correct. Read back through `akrogon log`. Temporary probe script and project were removed on exit. Dependency setup was first run under the configured install lock (`check review-b-setup: 0`, `implementation/check-review-b-setup-1796210868965-295513.log`).

Required repair: retain distinct use identity while binding artifact currency to the real source bytes. Add a regression at the video approval/triage boundary proving both holds remain separately reportable and answering one leaves the other unresolved. None of the unchanged tests catches this collision.

## Verification and criterion review

- Criteria 1–2: write/read manifest binding removal agrees with the design. Stored objects retain their manifest field and hashes. The evaluator binding stays. Read `check-final-c1c2-1796210560725-138543.log`: 34 pass, 0 fail, including manifest edit, stored hash, remaining-attempt drift and other-skill admission. Planning C1/C2 red logs show the old manifest mechanism failing those cases.
- Criteria 3–4: refusal precedes every state write, follows artifact/artifacts/attempt/evaluator/build order, and leaves pending entries and earlier acceptances untouched. Re-entry and stored-hash restamping remain curable. CLI classification already handles refusal. Read `check-final-c3c4c5-1796210561135-138545.log`: 42 pass, 0 fail. Planning C3 red and C4 intentional-break logs confirm the old recording behavior and the rejected disposition-based refusal, respectively.
- Criterion 5: only orphan retirement bypasses the entry window. Same skill/gate/phase, current run and unit coverage remain enforced, and produced keys stay unretired. The pending path retains its original scope/time behavior. The final C3/C4/C5 run is green. Read the planning natural red and ignore-coverage deliberate-break logs as well. The C5 planned-test correction restores the design's explicit rule that a unit-scoped run cannot retire an unattributed orphan.
- Configured checks: inspected verify receipt `/home/ivan/.akrogon/verify-passes/0aaaa2c6-6a4e-483a-bbc4-f6599072eaab/record.yaml` and its green output, which name the reviewed head, base and `bun run framework:verify:cheap`. Read its kept cheap log. No missing current configured check and no known-red cover.
- Additional final selftest evidence: `check-final-selftest-1796210649005-139642.log` ends with **6213 pass, 8 skip, 0 fail**, 6221 total across 402 files. These are existing skips, not skipped planned criterion tests. Final proof runs follow the last test/product changes. Reused the current evidence rather than rerunning the suites without a new concern about those proofs.

The final commands run the planned test files without narrowing their case sets. No runner configuration, lockfile, planned test or helper was skipped or disabled by the diff. No proof-command replacement needs an equivalence correction. Test corrections do not weaken the criterion: the first successful answer already removed the pending entry, so a refused re-answer correctly asserts the pending map remains unchanged.

## Test-Change trailers

All changed existing test paths match the installed `src/test-files.ts` rule and have trailers. The complete trailers in base..head follow.

### `0d9081289c`

- `Test-Change: .claude/hooks/tests/residue-gate-runner.test.ts added the c1 case; no existing expectation changed`
- `Test-Change: .claude/hooks/tests/residue-verdicts.test.ts added the criterion-5 orphan cases; flipped the B-F2 A-F1 orphan expectation per brief criterion 5 (orphans retire with no pending record)`
- `Test-Change: .claude/hooks/tests/residue-triage.test.ts added the criterion-2 stored-manifest case; flipped the manifest mutation expectation per brief criteria 1-2 (a stored manifest binding no longer voids) and dropped the vacuous missing-manifest entries`
- `Test-Change: .claude/workflow/scripts/check-residue-acceptance.test.ts added the criterion-3 refusal and criterion-4 re-answer cases; no existing expectation changed`

### `aec1d0224f`

- `Test-Change: .claude/hooks/tests/residue-verdicts.test.ts corrects the criterion-5 main case against real scope semantics: an unattributed orphan cannot be covered by a unit-scoped run, so it retires under a later unscoped run; the u1 orphan retires under the covering unit-scoped run`
- `Test-Change: .claude/workflow/scripts/check-residue-acceptance.test.ts corrects the criterion-3 re-answer case against real CLI output: the first accepted answer deletes the pending entry in the same operation, so the refused re-answer is proven by the pending map staying exactly unchanged`

### `aa9bb8ee88`

- `Test-Change: .claude/hooks/tests/unit-dispatch-signal-close.test.ts drops the ctx.manifest assertions per the accepted-complaints-survive-edits design (the input manifest is never a currency binding), keeping the evaluator and store-read assertions`

### `e18289af83`

- `Test-Change: .claude/hooks/tests/phase-aware-residue.test.ts replaces the post-rebuild acceptViaCli with a direct acceptance seed against the pre-rot bindings, because brief criterion 'a refused re-answer never takes effect' makes the CLI refuse a good-enough answer whose build binding no longer matches; the history record the test needs is the one the original pre-rot answer left`

### `9a385dd4bf`

- `Test-Change: .claude/hooks/tests/validate-video-intake.test.ts expects the artifact-path location per the leftover contract in hook-state-core.ts (the location of the artifact whose evidence_revision anchors it)`

Trailer judgments: planning additions/flips cite criteria 1–5 and the ignored manifest binding. The two planned-test corrections cite actual pending-map behavior and the design's unit-coverage semantics. Removing `ctx.manifest` assertions follows the explicit design while evaluator/store-read checks remain. Seeding the walk-history acceptance directly preserves that test's history scenario after stale CLI answers correctly become refused. The video location assertion cites the artifact-currency contract, but fails to protect the per-use identity contract identified in F1.

## Documentation and scope

Read `.claude/workflow/orchestrator/residue-triage.md`, including the unchanged per-problem acceptance contract. The added manifest, refusal, re-entry and orphan-retirement statements match the planned implementation. No `AREA.md` changed, no lesson line was removed, and no index update is required by these changes. The extra video-intake change is necessary to avoid refusing every existing use-id-based acceptance, but its identity regression must be repaired. No other blocking finding or retained Nit.

## Phase request

Request `check.repair` with verdict `fix` for F1. The phase command's actual aggregation result follows below.

`akrogon phase accepted-complaints-survive-edits check.repair --slot B --verdict fix` returned `recorded`. B's Fix verdict is saved, awaiting the other initial review. No movement to repair is claimed.


## check.repair — 2026-12-02

Head remains `9a385dd4bf2c3139daff6dc1b21f36c69c44bf6a`; worktree clean. Read both reviews for that head. A has no Fixes or operator actions. B-F1 is the only Fix. A's N1/N2 are Nits and receive no repair work.

### Handed to A

- **B-F1 — Distinct video uses collapse into one complaint.** This needs a product change plus a new regression proving independent triage/acceptance for two uses of one source. No unchanged proof accepts that repair: the existing AC2+AC3 gate case has only one use, and optimizer B-F3 tests output publication rather than triage identity. The diagnostic already records the faulty behavior, but is not an unchanged regression that catches it. Under check-issue's code-plus-proof routing rule, A owns both the reproduction and fix. Extend the existing `.claude/hooks/tests/validate-video-intake.test.ts` approval/triage harness, show the new case red on this reviewed head, commit the reproduction first with its source trailer, then repair identity while retaining source-byte currency and show it green. Prove two separately reportable complaints, one answer leaving the other unresolved, and both answers releasing the gate. Retain the single-use acceptance and artifact-drift behavior.

No product/test edits, commits, dependency changes or proof reruns by B. Existing evidence is unchanged. No missing machinery, widened live action or operator-only blocker. No `akrogon verify` run because this pass hands the pair to `check.fix`, as the skill requires.

Request `check.fix --slot B`; actual phase result follows.

`akrogon phase accepted-complaints-survive-edits check.fix --slot B` returned `moved check.fix`. B-F1 and its reproduction are handed to implement-issue A.


## check.review re-check — 2026-12-02

Verdict: **ready**. B-F1 is resolved. No new Fixes or retained B Nits.

Prior reviewed base/head: `c87d6f386fb81877da6bb54c757ae6ac1918ef42` / `9a385dd4bf2c3139daff6dc1b21f36c69c44bf6a`.
Handed-off base/head: `db45017f0ad43b9ee86a9cfb05b3b343b11d7f91` / `4582ea625b9504daa2ebca515f546af424965859`.

Computed the required range diff myself through `akrogon run-check`: all five previously reviewed commits are patch-equivalent after rebase. Only reproduction `e6172d184b327181a48c7bc083b2aba460065bcd` and product repair `4582ea625b9504daa2ebca515f546af424965859` are added. Reviewed their complete diff from rebased prior head `eede8969545225ee5ccd16ac3fa6acf812d97248`. Main's log-collision changes are outside this repair review.

```text
check review-b-repair-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/accepted-complaints-survive-edits/accepted-complaints-survive-edits/implementation/check-review-b-repair-range-1796212569437-1182862.log
```

### F1 confirmation

The product fix changes only the video complaint obligation to `video-intake-convert:<use_id>`. Source path and source-byte revision stay intact. Distinct supported use ids now yield distinct problem ids and acceptance records even when their source is shared. The gate derives ids from those same leftover fields, so producer and consumer agree. Searched the production consumers: none matches the previous constant obligation value, and generic triage readers carry the obligation as a string.

The new approval-boundary regression creates two holds for one source, requires two distinct complaints, checks both source-byte revisions, answers the first, observes the gate still held and the second complaint open, then answers the second and observes approval. It exercises the real checkpoint and triage functions without mocking them. The original single-use and retained-candidate/caption checks remain.

Read back `implementation/check-fix-repro-red-2-1796211409863-390059.log` through `akrogon log`: the reproduction fails before the product fix because only one complaint is stored. The two revised obligation assertions also fail against the previous constant. Read back `implementation/check-fix-video-final-1796212352155-998125.log`: all 12 tests pass after the fix on the rebased head. The reproduction is committed before the product change, and the final run follows the latest test/helper/product changes.

### Repair Test-Change trailer

`e6172d184b327181a48c7bc083b2aba460065bcd`:

> Test-Change: .claude/hooks/tests/validate-video-intake.test.ts adds the two-uses-one-source regression and corrects the two obligation pins against the defect B proved with real optimizer output (implementation/report.md): two use_ids of one source video collapsing into one complaint, so the use identity belongs in the use-scoped obligation, not the shared constant

Accepted: the cited real optimizer integration and B-F1 establish why the old identity was wrong. The corrected assertions check the repaired obligation keys, retain the original cases and preserve the single-use release behavior. No case is deleted, skipped or filtered. Earlier trailers remain covered by the initial review and the patch-equivalent range diff.

### Current verification

Read the following kept logs through `akrogon log`:

- `check-fix-c1c2-1796212390459-1013086.log`: 34 pass, 0 fail.
- `check-fix-c3c4c5-1796212391155-1013088.log`: 54 pass, 0 fail, including the 12 video gate tests.
- `check-fix-typecheck-1796212488221-1123096.log`: hooks typecheck completes successfully.
- `check-fix-selftest-1796212476213-1014154.log`: 6207 pass, 8 skip, 0 fail, 6215 total across 402 files. No planned criterion is skipped.

Inspected verify receipt `/home/ivan/.akrogon/verify-passes/895e1a98-4b28-4c43-b983-cd6028611dce/record.yaml` and output: reviewed head `4582ea625b9504daa2ebca515f546af424965859`, refreshed base `db45017f0ad43b9ee86a9cfb05b3b343b11d7f91`, setup 0, cheap 0, leaf green. Read the current cheap log. No missing current check, known-red claim or proof-command correction. Reused current proof instead of rerunning green suites without a new concern.

Re-read the operator's per-problem acceptance contract in `.claude/workflow/orchestrator/residue-triage.md`; the repair restores it. No documented behavior changes in this repair, no AREA or index edits, no lessons removed. No branch edits/commits, paid sessions, external live operations or operator blockers during re-check. Worktree clean at the reviewed head.

Request `merge --slot B --verdict ready`; actual phase result follows.

`akrogon phase accepted-complaints-survive-edits merge --slot B --verdict ready` exited 0 with `moved merge`. The command owns the land run.
