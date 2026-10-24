# Review B: lifecycle-prune-references

Date: 2026-10-22
Base: `4a579e31bf1518e7e51631661a5745365ff64a89`
Reviewed head: `d8caf5aa85cb1d1d0758bd137232e2f92ec57fa6`
Verdict: **fix**

## Fixes

### F1: Criterion 2 has no proof of transitive retention

Location: `.claude/hooks/tests/lifecycle-prune.test.ts:135` and the criterion 2 proof map in `plan.md`.

Criterion 2 explicitly requires retaining entries reachable transitively. Every new lifecycle fixture has only a parent and direct children, or dispatch references to entries with empty `launched_agents`. The replay fixture likewise has only direct children. No existing test covers pruning an expired grandchild through an expired retained child. The existing p12 grandchild replay tests stop ordering without aging the intermediate entries past the TTL.

Consequence today: the claimed C2 proof cannot distinguish transitive retention from retaining only direct children of the initial roots. A direct-only implementation would satisfy the current fixtures while violating this named outcome. This is a missing done-criterion proof, not a demonstrated defect in the current closure algorithm, which appears correct.

Required change: add one case using the existing lifecycle harness and `claimDispatch` pruning boundary. Keep only the root fresh, expire both child and grandchild, and assert both survive. Insert the grandchild and child before the root so a single traversal cannot accidentally prove closure. Show the case green on the final head and red when retention is deliberately restricted to one pass. No new machinery is needed. Under check.repair's missing-case rule, hand this to A.

Trace: `check review-B-transitive-coverage: 0 implementation/check-review-B-transitive-coverage-1792697011962-2677129.log`, read back with `akrogon log`; whole changed tests and existing p12 scenario inspected.

## Verification evidence

- `check review-B-diff: 0 implementation/check-review-B-diff-1792696983694-2662705.log`, read back with `akrogon log`: clean worktree, two leaf commits, three changed files, no runner changes or removed expectations.
- Read back `implementation/check-lifecycle-prune-1792696751498-2610341.log`: red before product change, including expected terminal / received suspended. Read back `implementation/check-lifecycle-prune-1792696847435-2621863.log`: final proofs 6 pass, 0 fail.
- Read back `implementation/check-lifecycle-prune-replay-1792696771071-2614528.log`: replay exit 1, latest recorded stop suspended. Read back `implementation/check-lifecycle-prune-replay-1792696850046-2622154.log`: final planned filtered replay 1 pass, 0 fail. Filtering is explicitly planned, not introduced to bypass a test.
- Read back `implementation/check-phase-advance-replays-1792696897931-2629941.log`: full replay file 39 pass, 0 fail, including the added case.
- Read back `implementation/check-hooks-typecheck-1792696861131-2623363.log`: planned hooks typecheck. Report records exit 0.
- Read back `implementation/check-cheap-1792696935880-2632573.log`: configured cheap check from the reported successful `akrogon verify` on the reviewed head. No changed proof input follows these recorded runs. No reason to repeat the same checks during review.

The implementation matches D1–D4: fresh entries and surviving dispatch agents/callers are roots, the finite retained set reaches closure through session-scoped child keys, expired unreachable entries are deleted, and missing children are never synthesized. Dispatch pruning still precedes lifecycle pruning. TTL, stop rule and effort-evidence logic are unchanged. The comment accurately describes the retention rule. C1 and C4 have appropriate fail-before/pass-after evidence. C2's other named outcomes are covered.

## Test-Change trailers

`9539b17aaab552659ea34eb173f23c51881b55ea`:

`Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts added one case: lifecycle-prune #361-shape deferred replay; no existing expectation changed`

Accepted: brief criterion 4 is the cited outcome and the diff only extends the import and adds that replay case. The path matches `src/test-files.ts`. The other test file is newly added and requires no existing-file trailer.

## Docs and scope

Opened `docs/reference-index.md`, `.claude/hooks/AREA.md` and `.claude/hooks/README.md`. No documented behavior changed outside the function comment required by criterion 3. No AREA.md is changed or deleted. No lesson removal, dependency change, live action or operator action is present. Debate is off, so B position/rebuttal artifacts are not expected. No peer review was read.

## Nits

None.

## 2026-10-22 check.repair

Read both initial reviews for `d8caf5aa85cb1d1d0758bd137232e2f92ec57fa6`: A has no Fixes; B has F1 only. No operator actions are open.

`check repair-B-state: 0 implementation/check-repair-B-state-1792697072793-2744130.log` (read back through `akrogon log`) confirms the head is unchanged and the worktree is clean. No product defect needs repair by B, so no code, tests or commits were changed and existing green evidence remains current. No checks were repeated for this handoff.

## Handed to A

- F1: Brief criterion 2 lacks the transitive-retention case. Use the existing `lifecycle-prune.test.ts` harness, lifecycle recorders/seeder and `claimDispatch` prune tick to prove a fresh root retains an expired child and expired grandchild, with descendant entries inserted before the root. Record green on the final head and red with a deliberate single-pass break. Exception: check.repair routes a missing proof case supported by existing runner/helpers to A; no new machinery or locked decision change is required.

## 2026-10-22 check.review after check.fix

Prior reviewed base: `4a579e31bf1518e7e51631661a5745365ff64a89`
Prior reviewed head: `d8caf5aa85cb1d1d0758bd137232e2f92ec57fa6`
Handed-off base: `4a579e31bf1518e7e51631661a5745365ff64a89`
Reviewed repair head: `591c19a0522b851c2b1874767076467b3c5db56a`
Verdict: **ready**

F1 is closed by `591c19a05`. C2f seeds the expired grandchild, then its expired child, then the fresh root. The existing recordAgentLaunch call preserves the child's grandchild link while leaving it expired. The real claimDispatch prune tick is followed by assertions that both expired descendants survived. The descendant-first order requires another closure traversal, so the test distinguishes transitive retention from a single pass.

Computed `git range-diff 4a579e31bf1518e7e51631661a5745365ff64a89..d8caf5aa85cb1d1d0758bd137232e2f92ec57fa6 4a579e31bf1518e7e51631661a5745365ff64a89..591c19a0522b851c2b1874767076467b3c5db56a`: both original commits are unchanged and only the repair test commit is added. The repair diff adds C2f only, with no modified existing expectations, product changes or runner changes. Worktree is clean.

Evidence, each log read back with `akrogon log`:

- `check review-B-repair-diff: 0 implementation/check-review-B-repair-diff-1792697221646-2988410.log`: independent range-diff, repair diff, current head and trailer inspection.
- `implementation/check-lifecycle-prune-break-1792697123457-2815842.log`: deliberate single-pass break gives 6 pass / 1 fail, failing C2f at the grandchild assertion with `Received: undefined`.
- `implementation/check-lifecycle-prune-1792697137276-2831490.log`: planned lifecycle-prune command on the repair head gives 7 pass / 0 fail, including C2f. This run follows the latest test edit and restoration of the deliberate break.
- `implementation/check-hooks-typecheck-1792697157094-2847938.log`: planned typecheck, reported exit 0 on the repair head.
- `implementation/check-cheap-1792697195933-2850976.log`: configured cheap suite from the reported successful `akrogon verify` on the repair head. No remaining failed required check is recorded. The deliberate-break failure is intentional proof, not a failing final check.

Repair trailer accepted:

`Test-Change: .claude/hooks/tests/lifecycle-prune.test.ts added one case: transitive expired-grandchild retention (check.fix F1, review-B.md); no existing expectation changed`

It names the changed existing test file, F1 and the added case required by brief criterion 2. The original trailer remains accepted from initial review. C4's replay inputs are unchanged, so its earlier green evidence remains valid. No repeat checks were necessary. No documented behavior changed in this repair. No new Fixes, Nits, operator actions or reusable lessons remain.

## 2026-10-22 merge attempt 1acea439-d9e8-4a92-bee3-e4b1e43eaa47

Rebase target: `f3beea6df57764467245b25459d6cfb049a746cb`
Prior reviewed head: `591c19a0522b851c2b1874767076467b3c5db56a`
Applied/tested top: `49a5afdc7b3ce130368315da982acdf3713e79f3`
Initial red verify run: `df60ea4e-f046-4a78-8430-56b437a73fe2`.

`check merge-B-state: 0 implementation/check-merge-B-state-1792698113560-1097521.log`, read back through `akrogon log`, confirms clean worktree and an independently computed range-diff showing all three reviewed commits unchanged by the applied rebase. No fetch, rebase or repair was performed by B.

Configured failing merge command, exactly as configured:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Read `implementation/check-verify-1792698088010-364278.log` through `akrogon log`. The command exits 1. Two failing units:

- `hooks:selftest`: `a failing second prepareRun still removes the first scratch root` timed out after 120000ms. Expected the forced second-setup error, received `Command failed: git status --porcelain --ignored`. Other hooks: 4551 pass / 1 fail.
- `test:remote-image`: `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443`.

Judgment: neither unit has a plausible cause in the leaf diff. The cleanup test uses git status and the capture runner, and remote-image builds its Astro fixture behind a recording proxy. The leaf only alters lifecycle pruning and its two test files, with no edits to these consumers, fixture installations, package/lockfile, capture code or image template. Rerunning `akrogon verify --attempt 1acea439-d9e8-4a92-bee3-e4b1e43eaa47` on the unchanged top under the unrelated-red rule. Retry run: `8208992c-572e-46b3-a6cd-b42af5216218`.

Retry `8208992c-572e-46b3-a6cd-b42af5216218` stayed red (verify exit 1) on unchanged `49a5afdc7b3ce130368315da982acdf3713e79f3`. Read `implementation/check-verify-1792698465528-1099603.log` through `akrogon log`. The configured command above and its arguments were unchanged. Remote-image again reports `CONNECT cdn.shopify.com:443`. The original capture cleanup test now passes (109397ms), making that unit inconsistent. Hooks instead reports two fixture-hook timeouts: `phase-capture captureStage > (unnamed)` in `phase-capture.test.ts` (39739ms), and `(unnamed)` in `satellite-live-replay-cases.test.ts` (46096ms). Neither path nor its fixture helpers is changed by the leaf.

Started the required `akrogon verify --attempt 1acea439-d9e8-4a92-bee3-e4b1e43eaa47 --known-red` on the same head. Comparison run `6b0476dd-7a00-4ca9-9b19-3e4e17c4c44f` is running the base fresh. Acceptance still requires matching actual failed units and complete runners, not merely a shared nonzero exit.

### Merge disposition: check.fix required

`akrogon verify --attempt 1acea439-d9e8-4a92-bee3-e4b1e43eaa47 --known-red` exited 1 and printed `verify known-red 49a5afdc7b3ce130368315da982acdf3713e79f3: fail`.

Head evidence remains `implementation/check-verify-1792698465528-1099603.log` on `49a5afdc7b3ce130368315da982acdf3713e79f3`. Fresh base evidence is `implementation/check-verify-1792698796290-2075361.log` on the merge-base `f3beea6df57764467245b25459d6cfb049a746cb`. Read both with `akrogon log`, including failing units and runner totals.

Base runner was complete: hooks ran 4544 tests across 299 files, 4544 pass / 0 fail. Both phase-capture and satellite-live-replay-cases executed their named cases successfully. Capture cleanup also passed. Therefore the head's two fixture-hook timeouts are not matching named failures on the base, and known-red cannot clear the head's hooks failure. Remote-image does fail on both: base reports `no network attempts during build: GET /; GET /; CONNECT cdn.shopify.com:443`; head reports `CONNECT cdn.shopify.com:443`. Base additionally fails `runParity is importable, injects one browser, and never launches its own` in the audit-design-impeccable suite, which is not a matching head failure. A shared nonzero result of the aggregate command does not establish causal fit for its distinct failed units.

Judgment: no product defect in this leaf has been established by these failures. The repeated full merge check remains red and the known-red comparison fails the required acceptance rule. Route to A under merge-issue Shared endings to resolve the red verification/proof, preserving the exact configured command and arguments above. No expectations were changed, no mechanical repair was attempted, and nothing was pushed. A must record the rejected base/head and failing commands/output plus the current rerun evidence in implementation/report.md as required by check.fix after a red merge ending.

## 2026-10-22 check.review after red-merge check.fix (round 2)

Prior merge-reviewed base and current base: `f3beea6df57764467245b25459d6cfb049a746cb`
Rejected head and reviewed head: `49a5afdc7b3ce130368315da982acdf3713e79f3`
Verdict: **ready**

`check review-B-round2-diff: 0 implementation/check-review-B-round2-diff-1792699366521-2907568.log`, read back with `akrogon log`, confirms a clean worktree, no repair diff and identical commits in the independently computed range-diff from the merge-reviewed base/head to the handed-off base/head. No commits, product repairs, proof-command changes or new Test-Change trailers exist in this round. Earlier F1 remains closed. Previously accepted trailers remain unchanged.

The implementation report records the exact rejected configured command and arguments, its head/base, both failed head logs and fresh base log, then the same command's successful rerun on the same head/base. It also records the current configured cheap receipt. No red-before product-repair proof or proof-command correction record is required because neither product nor command changed.

Evidence read back with `akrogon log`:

- `implementation/check-verify-1792699268186-2468530.log`: full recorded configured command rerun, reported exit 0. Hooks completes 4552 tests across 300 files with 0 failures, including capture cleanup. This clears the earlier inconsistent hook timeouts on the unchanged head.
- `implementation/check-hooks-red-units-1792698909422-2420545.log`: the two fixture-timeout files run 10 tests, 0 failures. Supplementary diagnosis only; the full command above is the required green proof.
- `implementation/check-lifecycle-prune-1792699284424-2808591.log`: planned lifecycle command, 7 pass / 0 fail including transitive retention.
- `implementation/check-lifecycle-prune-replay-1792699284473-2808593.log`: planned filtered replay command, 1 pass / 0 fail.
- `implementation/check-hooks-typecheck-1792699287063-2808595.log`: planned typecheck, reported exit 0.
- `implementation/check-cheap-1792699327262-2810221.log`: successful configured cheap command from the reported green `akrogon verify` on the current head.

### Correction to merge analysis

Withdraw the earlier classification of remote-image's printed FAIL as a failed unit, and supersede the report's description of it as a network-deny flake. The actual command is `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`. The control injects a build-time fetch, forwards the child's stderr and asserts that child status is 1. The normal run then succeeds. The full rerun log shows `remote-image proxy control: attempted fetch rejected`, `[PASS] no network attempts during build` and `remote-image: all assertions passed`. Its later buffered stderr FAIL is expected negative-control output. This is neither a product failure nor swallowed error handling. Earlier hook timeout failures were real; the complete current run clears them. No report correction is material to acceptance beyond this recorded clarification.

Matched the existing expected-negative-control-output lesson and appended this recurrence to the registered checkout's `learnings/history/2026-10-18-expected-negative-control-output.md`, left for the operator to commit. No new active lesson line or issue was added. No Nits, operator actions or unresolved Fixes remain. No documented behavior changed, and no additional checks are necessary on this unchanged, verified head.
