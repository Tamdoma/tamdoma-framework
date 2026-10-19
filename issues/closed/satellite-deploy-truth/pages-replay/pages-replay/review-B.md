# Review B

2026-10-18. Initial blind review. Verdict: **fix**.

Base: `dc1c6286aaba1a799c334d393aaf267ef5e86ec4`.
Reviewed head: `9c7ba5f19e43f0f3b480da84aea0b543ccdc435e`.
Code was inspected only in the pages-replay worktree. No code changes or commits made.

## Fixes

### F1 — failed answers commit successful world mutations

Location: `.claude/skills/dev-cf-pages-deploy/test/_helpers/wrangler-replay.ts:190`, `:211`, `:244`, `:272`.

Actual source: the committed criterion-4 test `a changed recorded versions deploy exit code halts and pending holds the uploaded version id` in `test/redeploy-reconcile.test.ts:590` passes `wrangler_answers` with `versions deploy` exit code 1. The dispatcher checks the original recording's successful exit, writes the deployment, then applies the failure override inside `finish`. The committed upload-failure and override-purity tests exercise the same ordering for uploads. Direct deploy has the same ordering.

Consequence today: the criterion-4 failure scenario activates the uploaded version despite reporting failure. Retries append more successful deployments, and a subsequent reconciliation sees an activation the injected failure was supposed to prevent. The world's state therefore contradicts the answer delivered to production. This violates plan U1's requirement that world updates occur on exit 0 and undermines the causal world retained by the design.

Evidence: `check review-failed-world: 0 implementation/check-review-failed-world-1792284061254-3400602.log` (read back with `akrogon log`). Replayed the same upload/deploy argv and exit-only override used by the committed criterion-4 test. Output: `exit:1`, uploaded `ver-2`, previous active `old-version`, resulting active `ver-2`. The probe's world was removed in `finally`.

Repair: derive the final answer before committing any world mutation, and gate each mutating command on its final exit code. Cover this using the existing failure scenarios and read-back of unchanged world state.

### F2 — the kill self-test passes on an unrelated crash

Location: `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts:208` (generated helper's ID parse and deploy argv).

Actual source: the planned full Pages suite runs `kill_parent_after kills the spawning deploy process after the command succeeds`. This leaf changes world version IDs to `ver-N`, but that helper still parses `[0-9a-f-]+`. The regex returns null and throws before `versions deploy`. Its next command also lacks the now-required `--message` pair, so fixing only the parse would still fail before the kill operation.

Consequence today: `stdout` contains `upload 0`, lacks the survival marker, and the helper exits nonzero from TypeError, satisfying every assertion. The suite reports the kill proof as passing without reaching its target command. This is a broken regression check caused by the changed ID/argv contract, contrary to plan D5 and the suite-regression proof.

Evidence: `check review-current-suite: 0 implementation/check-review-current-suite-1792284082626-3403238.log` (read back). It logs `TypeError: null is not an object` at `up.stdout.match(/Worker Version ID: ([0-9a-f-]+)/)[1]`, immediately followed by the passing kill test. The same false pass appears in A's full-suite and latest recheck logs.

Repair: parse the actual emitted ID, send the full production deploy argv, and distinguish the intended kill from an unrelated helper error. Keep the existing kill regression.

## Verification and criteria

- `check review-current-suite: 0 implementation/check-review-current-suite-1792284082626-3403238.log`: ran the plan's full Pages command on the reviewed head after locked setup, then its satellite-update fixture command. Pages: 140 pass, 0 fail, 1 credential-gated smoke skip. Replay fixtures: 17 pass, 0 fail. This refreshes the suite evidence after the dispatcher narrowing change. F2 explains why the green suite is insufficient.
- Existing `implementation/check-cheap-1792284005606-3368396.log` was read with `akrogon log`. No new code change or concern requiring another complete configured check run was introduced during review.
- C1/C2: dispatch routes through shared replay and rejects removed commands. C3: current absent-worker reconciliation and authentication-failure tests pass. A's kept red reconcile log shows the new cases failing before implementation. C4/C5: current tests pass, but F1 breaks failure-state fidelity.
- A's extra end-to-end satellite replay attempt failed before Wrangler at `first-build` due to a missing session dispatch receipt (`implementation/check-sat-replay-run-1792283887711-3202423.log`, read back). It is not a planned checks command or a leaf done-criterion. It supplies no end-to-end AC8 evidence. The planned fixture suite and Pages kill/reconcile integration tests pass.
- No planned test or runner was skipped, filtered, or disabled by the diff. No AREA.md changed. Opened `docs/reference-index.md`, the deploy skill, its quickref, and the recording README. No documented behavior changed beyond the brief's absent-worker reconciliation correction, consistent with the documented pending-reconciliation flow.

## Test-Change trailers

Inspected `<target>..HEAD` and the path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`. The rule includes test helpers and offline fixtures.

- `7cb5a489c`: `self-test.test.ts` removal of whoami/delete success expectations cites stub recordings 1a. `redeploy-reconcile.test.ts` activated-ID and status/view assertions cite the same source. Both match the brief/design.
- `e4b129ca1`: free-text trailer says the upload kill probe gains `--message` to match the recorded production shape. The source is correct, but the complete probe remains broken as F2 records.
- `fc27d45de`: exact-path trailers for `site-fixture.ts`, `wrangler-shim.mjs`, and `offline-cloudflare/index.ts` cite recording-backed answers, fixture scenario selection, overrides, and kill controls. These changes are authorized by the brief and plan D1–D5. The fixture trailer's D6 label is imprecise, but its substantive source is the specified fixture replay scenario contract.
- `9c7ba5f19`: exact-path trailers for new `wrangler-replay.ts` and the self-test upload argv cite dispatcher decisions and the production command shape. These are valid sources, subject to F1/F2.
- `177a03434`: narrowing-only declaration adjustment in the newly added helper. No prior expectation changed.

No Nits or operator actions. No lesson changes in this diff. The installed skill's relative `../lesson-rule.md` reference is absent, but no lesson retirement or Nit recording is needed for this verdict.

## 2026-10-18 check.repair

Input reviewed head: `9c7ba5f19e43f0f3b480da84aea0b543ccdc435e`.
Repaired head: `30013be61b808c1800ce5c4489b9d24f1778ea1a`.
Read both initial reviews. A F1 and B F1 describe the same defect and are repaired together. No operator actions exist.

### Repaired F1 (both reviews)

- Reproduction commit `ad569e983084520aa524a02ef8e9a1feea1ca795`: one test drives the spawned offline binary through failed deploy, upload, activation, and an environment-derived deploy failure, checking that persisted state stays unchanged. Its fixture is removed in `finally`.
- Fix commit `30013be61b808c1800ce5c4489b9d24f1778ea1a`: centralized persistence in `finish`, after correlated substitution and the final controls/env transformation. All three mutating branches pass their candidate state there. Overrides and fail-once counters run once per answer. The only remaining `saveState(ctx, ...)` caller is this final-success gate.
- Red: `check repair-f1-red: 1 implementation/check-repair-f1-red-1792284302178-3481768.log`. A failed deploy appended a version and deployment, contradicting unchanged persisted state.
- Green, same command: `check repair-f1-green: 0 implementation/check-repair-f1-green-1792284312440-3487689.log`. One test, nine assertions, including all three mutating commands and the env fault.
- Planned proofs written by A also pass on the repaired head: `check repair-planned-proofs: 0 implementation/check-repair-planned-proofs-1792284334143-3490551.log`. Exact plan commands: `bun test --timeout=60000 ./.claude/skills/dev-cf-pages-deploy/test/` and `bun test ./.claude/workflow/scripts/fixtures/satellite-update-replay/`, after locked setup. Results: 141 pass / 0 fail / 1 credential-gated smoke skip, then 17 pass / 0 fail. All C1–C5 proofs affected by the shared dispatcher change ran in the complete Pages suite. The pre-existing criterion-4 pending-ID proof and both kill/reconcile integrations passed.
- `akrogon verify` on committed head `30013be61b808c1800ce5c4489b9d24f1778ea1a`: green. `verify cheap: 0 implementation/check-cheap-1792284354952-3492694.log`. No merge checks run.
- `check repair-final-diff: 0 implementation/check-repair-final-diff-1792284343791-3500575.log`: clean worktree, scoped diff, both commits carry exact-path Test-Change trailers citing the review's real source. Cited reproduction, green, planned-proof, and diff logs were read back with `akrogon log`.

### Handed to A

- B F2 — correction of a test expectation, explicitly excluded from B's repair scope by check-issue. In `test/offline-cloudflare/self-test.test.ts`, parse `ver-N` upload IDs, supply `--message` on the versions-deploy probe, and replace the generic nonzero-exit success condition with evidence of the intended kill. The current planned-proof log still shows the TypeError followed by a false pass. Preserve the kill regression and show that an unrelated helper crash fails it. No changes to this test were made by B.

The repair remains incomplete until F2 is corrected. Destination: `check.fix` for slot A.

## 2026-10-18 check.review after check.fix

Verdict: **ready**. F1 and F2 resolved. No new Fixes, Nits, or operator actions.

Prior reviewed base/head: `dc1c6286aaba1a799c334d393aaf267ef5e86ec4` / `9c7ba5f19e43f0f3b480da84aea0b543ccdc435e`.
Current base/head: `8ce4ac0ff` / `4004b5d2bdeb56de2dfaba0350b2768797e94332`.

### Repair scope and findings

Computed `git range-diff dc1c6286a..9c7ba5f19 8ce4ac0ff..4004b5d2b` myself. All five initial commits compare equal after rebase. Only the two F1 repair commits and A's F2 commit are added. No changed original commits or conflict resolutions need further review. Main's commits were excluded.

- F1: rebased reproduction `b14633a3c` and fix `a1c94cc66` preserve B's completed repair. A direct file diff against `30013be61` confirms both the dispatcher and reproduction test are unchanged. Current full-suite evidence includes the passing unchanged-world regression.
- F2: `4004b5d2b` fixes the generated helper's escaped `\S+` parser, supplies `--message`, and requires a recorded versions-deploy call. The previously observed TypeError occurs before that call and now fails the added assertion. If the deploy returns without killing the helper, the survival marker fails the existing assertion. Current self-test and full-suite logs contain no helper TypeError. The existing regression remains present.
- Test-Change trailers for the three added repair commits name the exact affected test/helper paths and cite F1/F2's real source. The F2 expectation change follows the reported false pass and plan D5. Previously reviewed trailers remain unchanged by the rebase.

### Evidence

- `check recheck-repair-diff: 0 implementation/check-recheck-repair-diff-1792284486619-3539005.log`: computed range-diff, A's complete repair diff, commit trailers, clean worktree and reviewed head.
- `check recheck-repair-context: 0 implementation/check-recheck-repair-context-1792284496883-3540204.log`: F1 file equivalence, current kill-test helper and stub control flow, quickref. No documented behavior changed. No AREA.md changed in the repair.
- A's `check f2-kill: 0 implementation/check-f2-kill-1792284406057-3520920.log`: 6 self-tests pass, without the former TypeError.
- A's `check fix-suite: 0 implementation/check-fix-suite-1792284424232-3521815.log`: 141 pass, 0 fail, 1 credential-gated smoke skip. All planned Pages proofs run, including both fixes and the reconcile integrations.
- A's `check fix-sat-fixtures: 0 implementation/check-fix-sat-fixtures-1792284425638-3525155.log`: 17 pass, 0 fail.
- A's `akrogon verify` on current head is green, with `implementation/check-cheap-1792284453196-3525241.log`.

All cited logs were read back with `akrogon log`. The full-suite and verification evidence follows the final test change. No planned command or runner was disabled or filtered. Existing current evidence suffices, so no checks were repeated and no code was changed during re-review. No reusable Nit remains to record.

## 2026-10-18 merge attempt 14c07018-39f1-46d5-96a0-c02683b68c4a

Applied stack: holder `pages-replay`, member `shown-prop-coverage`.
Rebase target/built-on: `f465760d67b9ba0cf902d66c6c735edbff2f662d`.
Tested top: `fb6c02eb524aa8e2a8ab8d38f86c3ba9bb4fdd91`.
Confirmed clean worktree at the prompted top. No fetch, rebase, code edit, commit, or push performed by this seat.

`akrogon verify --attempt 14c07018-39f1-46d5-96a0-c02683b68c4a` exited 1. Setup passed. Merge check `verify` failed:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Evidence: `verify verify: 1 implementation/check-verify-1792305795887-2149667.log`, read back using `akrogon log`.

Failing unit: `.claude/hooks/tests/prereq-fails.test.ts:150`, `real-cloudflare.test.ts leaves merge coverage with the reason recorded > test:cf-pages-deploy lists every test file except the smoke file, never the directory or smoke path`.
Output: expected the script to contain `wrangler-replay.test.ts`; the actual `test:cf-pages-deploy` command lists the other nine Pages test files and omits that new file. Hooks self-tests: 4237 pass, 1 fail. The top-level framework verification exits 1.

Cause is in this stack: pages-replay adds `test/wrangler-replay.test.ts` but does not register it in the explicit `package.json` test script. This is a real merge-suite coverage omission, not an unrelated baseline failure or a reason to weaken the assertion. No unchanged-head retry or known-red run applies. Required correction: add the new replay test to the explicit Pages command while keeping the live smoke excluded.

`check merge-red-cause: 0 implementation/check-merge-red-cause-1792305820804-2291502.log` traces the failing assertion, added path and unchanged explicit package script. The full verification log was read before attributing the failure.

Gathered every leaf brief under both completion owners, `satellite-deploy-truth` and `forms-wiring`, plus their epic summaries (`check merge-owner-briefs: 0 implementation/check-merge-owner-briefs-1792305719692-2151996.log`, read back). No owner completion or broadcast occurred.

Because this top has a member, no repair can be committed here. Returning through `check.fix --attempt` records the rejected heads and restores the holder for a solo merge turn, as prescribed by merge-issue's shared endings.

## 2026-10-18 merge attempt b54d02ac-41eb-42fb-9866-5ddd067ccfe0

Memberless applied top: `1b20a7a878bce4d7de44b225c9e6952bd26fdbb2`.
Built-on: `f465760d67b9ba0cf902d66c6c735edbff2f662d`.
Confirmed the prompted top and clean worktree, with `batch.members: []`. No fetch or rebase by this seat.

The previous attempt already proved the explicit Pages test command omitted the replay test. Mechanical repair `acae84db0` adds only `./.claude/skills/dev-cf-pages-deploy/test/wrangler-replay.test.ts` to that command in `package.json`. No assertion, fixture, or test expectation changed, and the credential-gated smoke stays excluded. This repair is permitted on a memberless top by merge-issue.

Evidence: `check merge-register-replay: 0 implementation/check-merge-register-replay-1792305878852-2338769.log`, read back with `akrogon log`. The scoped commit passed `git diff --check`.

Gathered the satellite-deploy-truth epic summary and all four leaf briefs again for completion context (`check merge-solo-owner-briefs: 0 implementation/check-merge-solo-owner-briefs-1792305886254-2346605.log`).

`akrogon verify --attempt b54d02ac-41eb-42fb-9866-5ddd067ccfe0` passed on repaired head `acae84db0f90b94df7db2088421b380662c79c48`.
Evidence: `verify verify: 0 implementation/check-verify-1792306654380-2339145.log`, read back through `akrogon log`. The configured full framework check completed green. Its Pages command includes `wrangler-replay.test.ts` and reports 144 pass, 0 fail across 10 files, including the unchanged-world regression. The long-running rest-b group completed in 691.68 seconds. No advisory failures.

`akrogon phase pages-replay merged --slot B --check --attempt b54d02ac-41eb-42fb-9866-5ddd067ccfe0` returned `ok`, accepting the green receipt and trailers for this head. Proceeding with the command-owned push.
