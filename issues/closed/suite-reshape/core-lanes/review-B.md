# Review B: core-lanes

Date: 2026-10-19. Phase: check.review. Verdict: **fix**.
Base: `23fc28a6ab9d6e89556de0b1e8e78313fc856320`.
Reviewed head: `98c545d54491de3ded9f83ec5a320702a6a7ac7e`.
Initial blind review. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review read. No code edited or committed.

## F1 — Fix: new guards require a permanently pre-change baseline

Locations: `.claude/hooks/tests/verify-aliases.test.ts:531–568`, with baseline selection at lines 9 and 232.

Real source: the public `bun run framework:verify` command runs fast → hooks:selftest → this test file. Outside akrogon, AKROGON_BASE is normally absent and the existing reader uses HEAD. On this committed head, the new remnant test reads the already-split rest-b as its original inventory, finds only rest-b holding those members, and incorrectly demands both rest-b and rest-c. The new script-name test computes an empty delta and incorrectly demands a newly added rest-c. After this leaf merges, future akrogon runs with a merge-base containing the split encounter the same errors.

Consequence today: normal verification fails in fast before core, despite valid lane membership. This violates C3's unchanged verdicts and the public verify contract. The green leaf proof hides this because akrogon injects the older base.

Reproduction on the reviewed head, after the configured locked setup:
`akrogon run-check --name review-B-head-baseline -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && env -u AKROGON_BASE bun test ./.claude/hooks/tests/verify-aliases.test.ts'`.

Evidence: `check review-B-head-baseline: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/suite-reshape/core-lanes/implementation/check-review-B-head-baseline-1792425012692-2923630.log` (read back with akrogon log). 18 pass, 2 fail, precisely the two new baseline-dependent tests. No retry: both failures are directly caused by added assertions. Entrypoint trace: `check review-B-live-entrypoint: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/suite-reshape/core-lanes/implementation/check-review-B-live-entrypoint-1792425029613-2959933.log` (read back).

Required outcome: guards retain the criterion checks when the comparison base includes the split and when AKROGON_BASE is absent. Keep the existing dynamic closure-preservation baseline contract. Demonstrate the tests green both against the leaf base and against HEAD. This finding changes test expectations, so check.repair's exception routes that correction to A.

## N1 — Nit: predicted lane totals in the report are inaccurate

The report says final rest-b ≈116s and rest-c ≈129s. Summing the exact base-log times for the committed members gives **135.336s** and **122.614s**.

Evidence: `check review-B-timing: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/suite-reshape/core-lanes/implementation/check-review-B-timing-1792424989448-2903545.log` (read back). This reads both original logs through akrogon log and sums package.json's actual lane members.

Deferred because the exact source log and individual weights remain available, the actual split is sufficiently balanced, and the measured after lanes are 164.95s/159.63s. This bookkeeping error does not change correctness or the verified improvement. Evidence that the incorrect weights caused a materially unbalanced layout or invalidated C4 would promote it to a Fix.

## Scope, contracts and proof

- C1: meta is a direct core member once and absent from rest lanes.
- C2: the 44 remaining members are split 20/24 into sequential rest-b/rest-c. Backlink promotion stays in rest-b. Emdash unit precedes e2e in rest-c. Correct base weights are recorded above.
- C3: package.json changes only core, rest-b and the new rest-c. Every original member remains, and fast, cheap and rest-a are unchanged, including cheap's duplicate promotion run. Playback coverage derives the lane list from core. F1 blocks the unchanged-verdict requirement.
- C4: original logs, read through akrogon log, show base core 417.8s exit 0 and after core 222.3s exit 0. The timing evidence above records every direct core member for both runs. No owning lane failed under the new layout. Nested negative-control FAIL output is expected self-test output, not a failed lane.

No documented behavior changed: opened docs/reference-index.md, .claude/hooks/AREA.md, .claude/skills/AREA.md and .claude/guides/testing.md. Their entrypoint and fixture-wiring descriptions remain true. No AREA.md is changed or deleted, so no changed-area path inventory is required. No lesson removal, capture change, new dependency, grant, live mutation or operator action appears in this diff.

## Existing verification evidence inspected

Read back each cited implementation log with akrogon log. All green results postdate the latest test/product changes on the reviewed head:

- `check verify-aliases: 0 .../implementation/check-verify-aliases-1792424558132-1914253.log`: 20 pass with leaf base injected.
- `check playback-lane: 0 .../implementation/check-playback-lane-1792424557988-1914255.log`: 3 pass.
- `check promotion-map: 0 .../implementation/check-promotion-map-1792424558131-1914383.log`: 4 pass.
- `check merge-wiring: 0 .../implementation/check-merge-wiring-1792424562659-1914780.log`: 1 pass.
- `check root-state-guard: 0 .../implementation/check-root-state-guard-1792424564777-1914853.log`: 35 pass.
- `check verify-after: 0 .../implementation/check-verify-after-1792424873222-1915485.log`: both stage exits 0, core 222.3s. Exact framework:verify consumer run; merge will still run its own configured check.
- `check cheap: 0 .../implementation/check-cheap-1792424914873-2542650.log`: configured akrogon verify evidence, retained rather than rerun without a new concern in cheap.

All abbreviated paths above are under `/home/ivan/Work/infra/tamdoma/framework/issues/open/suite-reshape/core-lanes`. Red-first logs also read: verify-aliases-criteria (17 pass/3 fail before product change) and playback-lane-broken (2 pass/1 fail for the deliberate duplicate). No planned command was skipped, filtered or disabled. F1 identifies a missing ordinary-baseline scenario in that otherwise current proof.

## Test-Change trailers

Commit `7dc26f5b0a9a4e5ce95f438af9dc44f52a0a049d` contains both trailers in base..HEAD:

1. `Test-Change: .claude/hooks/tests/verify-aliases.test.ts added three cases for core-lanes layout; no existing expectation changed` — existing expectations are unchanged and the new cases map to C1–C3. F1 identifies invalid baseline assumptions in two new cases.
2. `Test-Change: .claude/hooks/tests/playback-lane.test.ts replaced the hand-written lane list with core-derived lanes; no existing expectation changed` — justified by design's explicit new-lane coverage requirement and C3. This broadens the checked lane set and preserves the existing playback invariant. Deliberate-break evidence is present.

Both paths match akrogon's src/test-files.ts rule, inspected directly. No old test assertion, fixture or recorded output was removed. No other commit changes a test file.

## Operator actions

None.

## 2026-10-19 check.repair

Read both initial reviews for head `98c545d54491de3ded9f83ec5a320702a6a7ac7e`: A has no Fixes, B has F1. The worktree remains clean at that reviewed head. Evidence: `check repair-B-handoff-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/suite-reshape/core-lanes/implementation/check-repair-B-handoff-state-1792425091599-2967635.log`, read back with akrogon log.

No Fix is eligible for B to repair: F1 requires correcting test expectations. No product code changed, no commits were made, and existing proof was retained without rerunning unchanged checks. N1 remains a nonblocking report arithmetic Nit. No operator action or missing proof machinery is involved.

### Handed to A

- F1: correct the two baseline-dependent expectations in verify-aliases.test.ts, preserving C1–C3 and the dynamic closure-preservation baseline. Exception: check-issue check.repair assigns every correction of a test expectation to A. Existing tool: bun test through akrogon run-check. Required proof: green against the original leaf base and against HEAD, including AKROGON_BASE absent; the existing red command and log are recorded under F1 above.

## 2026-10-19 check.review after check.fix

Verdict: **nits**. F1 is resolved. N1 remains nonblocking.

Prior reviewed head: `98c545d54491de3ded9f83ec5a320702a6a7ac7e`.
Reviewed repair head: `7aeed8d5496301af2a45ba3852f83a2f7366ca28`.
Base remains `23fc28a6ab9d6e89556de0b1e8e78313fc856320`.
No branch refresh is reported; inspected only the single repair commit, not the initial implementation again. The worktree is clean. No code edited or committed by B.

### Repair and evidence

`check recheck-B-repair-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/suite-reshape/core-lanes/implementation/check-recheck-B-repair-diff-1792425251514-3662680.log` (read back) records the complete repair diff, commit trailer and unchanged testing guide. Only verify-aliases.test.ts changes. No documented behavior changed, and no AREA.md changes. The repair removes the two assumptions that the comparison base must predate rest-c. Structural assertions retain both sequential core lanes, disjoint membership and promotion-map ownership. Existing closure-preservation, exactly-once and emdash tests remain unchanged.

F1's red-before proof remains the original review-B-head-baseline log. B ran both baseline scenarios on the final committed repair because A's earlier absent-baseline log predates the last test-title edit:

`akrogon run-check --name recheck-B-baselines -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test ./.claude/hooks/tests/verify-aliases.test.ts && env -u AKROGON_BASE bun test ./.claude/hooks/tests/verify-aliases.test.ts'`.

`check recheck-B-baselines: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/suite-reshape/core-lanes/implementation/check-recheck-B-baselines-1792425274660-3765743.log` (read back): **20 pass / 0 fail in each scenario**, injected leaf base and absent AKROGON_BASE/HEAD. Setup was run under the configured install lock.

Also read back A's current `check aliases: 0` log `implementation/check-aliases-1792425176113-3257058.log` (20 pass), deliberate-break `check aliases-broken-lane: 1` log `implementation/check-aliases-broken-lane-1792425172592-3247281.log` (17 pass/3 fail, including both corrected tests), and configured verification `check cheap: 0` log `implementation/check-cheap-1792425232182-3300036.log` on head `7aeed8d5496301af2a45ba3852f83a2f7366ca28`. All relative paths here are under this leaf. No runner filtering, disabled check or new product change appears. Existing unchanged C4 and other proof remains applicable; merge still performs its configured verification.

Repair Test-Change trailer: `Test-Change: .claude/hooks/tests/verify-aliases.test.ts corrected two new-case expectations that required a pre-change baseline, per review-B F1 red output (check-review-B-head-baseline log: 2 fail when base is HEAD); no existing expectation changed`. Accepted: it cites F1's real public-verification source and observed failure, and the two corrected expectations are precisely the changes shown. The initial trailers remain assessed above.

### Remaining N1

A corrected the report's deviation paragraph to rest-b 135.3s/rest-c 122.6s, matching B's recomputation. Its preceding per-lane bullets still label their totals ≈116.0s/≈129.0s. N1 remains a report transcription inconsistency with the same deferral and promotion conditions already recorded. This specific arithmetic typo supplies no additional reusable Nit or lesson to record. There are no remaining Fixes, operator actions or handoffs.

## 2026-10-19 merge verification

Attempt `70ac00ae-1a97-4136-91eb-9d5dc9b75bac`, supplied top and tested head `7aeed8d5496301af2a45ba3852f83a2f7366ca28`. Applied-top route: no fetch, rebase or repair needed.

`akrogon verify --attempt 70ac00ae-1a97-4136-91eb-9d5dc9b75bac` completed green. Receipt `bad0848b-62ea-4249-8808-0b73fb26467c`, tree `ec05f5565bf73ff1923ab2e220ca0d14d3b30e3a`, setup exit 0, merge command `bun run framework:verify` exit 0. Cheap is covered by the configured merge check. No advisory commands or failures.

Receipt read-back: `check merge-B-receipt: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/suite-reshape/core-lanes/implementation/check-merge-B-receipt-1792425658215-395366.log`. The verifier's own log `/home/ivan/Work/infra/tamdoma/framework/issues/open/suite-reshape/core-lanes/implementation/check-verify-1792425644988-4018370.log` was read through akrogon log. A second verify invocation reused this same receipt and did not repeat the suite. No code or test expectation changed during merge. Completion context gathered from the suite-reshape owner and both leaf briefs.

Final stage results: fast 96.6s exit 0, core 209.4s exit 0 (base core 417.8s). Direct measured lanes: rest-a 209.44s, meta 196.42s, rest-b 152.72s, rest-c 136.92s. `akrogon phase core-lanes merged --slot B --check --attempt 70ac00ae-1a97-4136-91eb-9d5dc9b75bac` returned `ok`.
