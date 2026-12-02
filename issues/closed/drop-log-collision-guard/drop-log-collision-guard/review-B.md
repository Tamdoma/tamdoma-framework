# Review B: drop-log-collision-guard

Date: 2026-12-02. Phase: check.review. Verdict: **ready**.

Base: `650ef456267dd88c9f4ff160bf20ce7f11358bc0`.
Reviewed head: `2f64facc29811facfaa6abe810039686bfff95f6`.

Read the brief, design, plan, implementation report, check-issue references and complete branch diff. Reviewed independently without reading or contacting the other seat. No Fixes, Nits or operator actions.

## Behavior and scope

The only product-code change deletes the declared-log collision block and its unused imports/constants from `pretool-skill.ts`. The remaining admission rules, output authority and posttool completion logic are unchanged. `openDeclaredOutputAuthority` still refuses unfinished blueprint records and replaces completed ones. `completeDispatchResult` still claims a dispatch before evaluating it, rejects an unproven log with `NO_LOG`, and skips progression on that result. `isStaleLog` checks both the log and an existing facts sidecar. Retired completion notices still feed `completionNoticeRecords`/`takeCompletionNotices`; `replayCommand` retains its other callers.

Opened `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, `.claude/docs/validation.md` and `.claude/workflow/orchestrator/invoke-contract.md`. The invoke contract's admission and completion section still describes the implementation, including NO_LOG for a run that did not write its log and single completion of a passed record. No documented behavior changed. No AREA file changed, and history under `issues/` and `learnings/` is untouched.

The script and fixture-capture changes are comments only. The additional `client-voice-spine/scripts/capture-verify.ts` comment correction falls under criterion 4 and changes no capture behavior. No tests, checks or runner configuration were skipped, filtered or disabled by the implementation.

## Verification evidence

Read the kept evidence with `akrogon log`; confirmed final exit statuses in the repository's `issues/timings.jsonl`.

| Proof | Result and kept evidence under `implementation/` |
| --- | --- |
| C1: DONE-log admission | `crit1-final: 0`, 48 pass, 0 fail, `check-crit1-final-1796207386172-2367223.log`. The real pretool CLI admits the dispatch and creates its declared directory. Natural red before deletion: `check-crit1-admission-red-1796201739076-1488747.log`, exit 2 at the deleted guard. |
| C2: stale completion and one advance | `crit2-final: 0`, 30 pass, 0 fail, `check-crit2-final-1796207382164-2367221.log`. T-C2a asserts blocked/NO_LOG, no step commit and phase-a unchanged. T-C2b rewrites the log, passes, advances to phase-b and stays there after re-completion. Both tests naturally failed admission before deletion in `check-crit2-admission-red-1796204696490-1697653.log`. The deliberate `unprovenLog = false` break in `check-crit2-violation-red7-1796204511646-1682658.log` makes T-C2a fail as the stale log advances the phase. The break is absent from the reviewed diff. |
| C3: shared block ledger | `crit3-final: 0`, 9 pass, 0 fail, `check-crit3-final-1796207383726-2367529.log`. The real PreToolUse resume-dispatch refusal from the linked worktree and registered checkout appends to the same ledger. The effort-guard case remains green. |
| C4: removed emitter and comments | `crit4-final: 0`, `check-crit4-final-1796207399262-2368918.log`: no matching code/comment/doc reference and hooks typecheck passes. Independent review search likewise found no `log-collision` occurrence in the relevant `.claude/` source and Markdown files. |

The proof commands preserve the plan's test files, isolation and timeout arguments. The combined final criterion-4 command performs the same grep and typecheck as the two planned commands. No changed proof drops cases or broadens an assertion. Final criterion runs follow the rebased test/product commits. The later trailer-only commit has the identical tree, so this evidence covers the reviewed head.

The saved regression runs are green: `regression-unit-verdict` (9 tests), `regression-phase-replays` (56), `regression-gate-runs` (30), and `regression-design-prep2` (92). Read their kept logs, including the final post-rebase design-prep run. The report's `akrogon verify` ran setup and the configured cheap check on `7faaa081450526900df1b52234aef815ac31cef1`; setup and cheap completed with exit 0. Read `check-setup-1796207404834-2369460.log` and `check-cheap-1796207428370-2369460.log`. No tree changes follow that verification. No missing evidence or specific concern warrants rerunning checks in this review. No paid or covered live operations ran.

## Test-Change trailers

Listed from `650ef456267dd88c9f4ff160bf20ce7f11358bc0..HEAD`, using the installed `src/test-files.ts` path rule, which includes test directories and fixture scripts.

`ed3020ec38d739abe606e073797e19110bf9ec0d`:

- `Test-Change: .claude/hooks/tests/pretool-skill.test.ts replace six DONE-log collision refusal/carve-out/vacuous tests with the criterion-1 admission test`
- `Test-Change: .claude/hooks/tests/dispatch-outcome.test.ts add T-C2a/T-C2b stale-log completion protection tests and the schemas the real pretool admission needs`
- `Test-Change: .claude/hooks/tests/block-ledger.test.ts move the cross-worktree ledger case from the deleted collision block to the surviving resume-dispatch block`
- `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts delete the collision-refusal replay test as a false expectation after the guard removal`
- `Test-Change: .claude/hooks/tests/unit-verdict-blocks.test.ts delete T-I0, whose premise was the guard's blocked-owner carve-out`
- `Test-Change: .claude/hooks/tests/gate-runs-outside-hooks.test.ts reword the admitPlain comment to the posttool staleness rule; behavior unchanged`

Accepted against brief criteria 1–3 and design's explicit deletion/moved-ledger decisions. Refusal assertions contradict criterion 1; guard-only allow/carve-out cases no longer test a surviving log reader. The added completion cases exercise the real admission and completion boundary without mocking the unit under test. The trailer's deletion count is imprecise, but the listed mechanism and design authorize the actual batch of deletions, with no material verification gap.

`7faaa081450526900df1b52234aef815ac31cef1`:

- `Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts reword three comments off the deleted guard; no expectation or fixture changed`

`2f64facc29811facfaa6abe810039686bfff95f6`:

- `Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-verify.ts comment reworded off the deleted guard; no capture behavior or expectation changed`
- `Test-Change: .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts comment reworded off the deleted guard; no capture behavior or expectation changed`
- `Test-Change: .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts comment reworded off the deleted guard; no capture behavior or expectation changed`

Accepted against brief criterion 4 and design's comment-only correction decision. Inspection confirms no expectation, fixture recording or script behavior changed in these four paths. Every changed path classified as a test has a trailer.

## Verdict

**ready**. All four done-criteria have current evidence. No repair or reusable Nit remains.

## 2026-12-02 check.repair: red merge exit

Merge exit: `red`. Run: `1a36af9f-ff32-4beb-a85e-bbd66ff274b3`. Rejected top and current head: `2f64facc29811facfaa6abe810039686bfff95f6`. The run record names base `650ef456267dd88c9f4ff160bf20ce7f11358bc0`. `refusal` and `base_verdict` were not supplied in the prompt or merge-exit state.

Read both initial reviews: neither has a Fix. A's cosmetic N1 does not require repair and provides no reusable mechanism to record.

Read the merge run record and its kept logs with `akrogon log`:

- **F1**: `implementation/check-verify-1796208992500-2579427.log`, the command-owned `bun run framework:verify`, completed with exit 1. Its EmDash suite reported 740 passes and three failures in `add-offer.test.ts`: the ENTRY_ID_CONFLICT case failed during local hub startup after a font fetch failed; the stopped-run group's setup hit the local dev server's 240000 ms deadline, followed by its teardown accessing the unassigned hub. These failures precede the assertions being tested.
- **F2**: `implementation/check-verify-1796208992684-2579427.log`, the automatic `bun run framework:rerun`, failed to map `resume from a stopped run > (unnamed)` to a test script. It ran no replacement test proof. B therefore selected the actual named test and the stopped-run group's real tests directly, including their setup and teardown.
- **F3**: the narrow rerun passed all three selected tests, including the formerly failing group's setup and teardown: `check repair-emdash-resume: 0 implementation/check-repair-emdash-resume-1796209149325-3189820.log`. Read this log back with `akrogon log`: 3 pass, 26 unrelated tests filtered out, 0 fail, 60.09 seconds.

Setup ran first through the configured install lock and frozen-lockfile command. Exact proof command:

```sh
akrogon run-check --name repair-emdash-resume -- bun test --isolate --timeout=900000 ./.claude/skills/dev-build-emdash/test/add-offer.test.ts -t '^(resume an entry on the hub that the receipt does not record stops with ENTRY_ID_CONFLICT|resume from a stopped run )'
```

Judgment: **inconsistent**, with no cause in this leaf. The failing tests, their hub helper, the EmDash scripts, the rerun helper and package configuration have no changes in the leaf diff. The hub helper calls the conversion/local server code directly and does not invoke the changed pretool admission. No persistent defect in the exercised fixture path was established; the manual narrow rerun supplies the result the automatic selector could not obtain. There is no base receipt establishing an uncovered main red. No paid launch or external write occurred.

No branch file changed and no commit was made. Existing done-criterion evidence remains current. No Fix, operator action, handed-off item or reusable Nit remains. Return the unchanged rejected top to `merge` under check-issue's inconsistent-red rule, without a leaf verify or full merge-suite rerun.

## 2026-12-02 check.repair: second red merge exit

Merge exit: `red`. Run: `588f4f04-8129-40b0-93fa-09118d8ac59b`. Rejected top and current head: `2f64facc29811facfaa6abe810039686bfff95f6`. The run record names base `650ef456267dd88c9f4ff160bf20ce7f11358bc0`. No `refusal` or `base_verdict` was supplied in the prompt or merge-exit state. The initial reviews still contain no Fix.

- **F4**: read `implementation/check-verify-1796209724147-3209002.log` with `akrogon log`. The command-owned `bun run framework:verify` completed with exit 1 after 32 file workers crashed with SIGKILL across seven suites: EmDash conversion (8), Cloudflare Workers deployment (3), satellite audit unit tests (5), network planning (4), homepage design (3), hooks (8), and satellite rendering (1). There is no named assertion failure. This differs from the previous merge failure, and a killed worker is not the same named test title under the repeated-red rule. No cause of the kills was established, so this review does not attribute them to memory pressure or any other unproven cause.
- **F5**: reran exactly the 32 crashed files through `akrogon run-check`, serially with isolation and no test-name filter. Setup used the configured install lock and frozen-lockfile command first. The runner waited for audit-ttl-reader's land lock before starting; that wait was not a failed attempt. No paid launch or external write occurred. Final result: `check repair-crashed-workers: 0 implementation/check-repair-crashed-workers-1796211511152-3784655.log`, 1,218 pass, 0 fail across all 32 files in 1,082.52 seconds. Read the kept log back with `akrogon log` and confirmed the completed result.
- **F6**: judgment is **inconsistent**, with no demonstrated leaf cause or uncovered main red. The original run supplies only killed file workers, and every affected file completed green on the unchanged head. The narrow rerun also covers this leaf's phase-advance-replays and design-prep changes. Neither suite configuration nor process management is changed by the leaf. No base verdict establishes a main-green/leaf-red named test, and no main-code defect causing these kills was traced.

Exact rerun command:

```sh
akrogon run-check --name repair-crashed-workers -- bun test --isolate --timeout=900000 ./.claude/skills/dev-build-emdash/test/json-ld-route-map.test.ts \
  ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts \
  ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts \
  ./.claude/skills/dev-build-emdash/test/fill-local.test.ts \
  ./.claude/skills/dev-build-emdash/test/static-parity.test.ts \
  ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts \
  ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts \
  ./.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts \
  ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts \
  ./.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts \
  ./.claude/skills/_shared/libraries/page-measure-full-id.test.ts \
  ./.claude/skills/_shared/libraries/page-measure-text-style.test.ts \
  ./.claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts \
  ./.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts \
  ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts \
  ./.claude/skills/_shared/scripts/check-site-design-state-contrast.test.ts \
  ./.claude/hooks/tests/hook-state.test.ts \
  ./.claude/hooks/tests/pruned-child-replay.test.ts \
  ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts \
  ./.claude/hooks/tests/phase-advance-replays.test.ts \
  ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts \
  ./.claude/skills/dev-build-emdash/test/content-update.test.ts \
  ./.claude/skills/dev-build-emdash/test/import.test.ts \
  ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts \
  ./.claude/skills/_shared/scripts/check-site-design.test.ts \
  ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts \
  ./.claude/skills/_shared/libraries/page-measure.test.ts \
  ./.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts \
  ./.claude/hooks/tests/media-intake-spine.test.ts \
  ./.claude/hooks/tests/page-data-build-entry.test.ts \
  ./.claude/hooks/tests/fork-terminal-stop.test.ts \
  ./.claude/hooks/tests/default-browser-policy.test.ts
```

No source or test was edited, no commit was made, and no Fix, handed-off item, operator action or reusable Nit remains. Existing criterion evidence remains current. Return this unchanged rejected top to merge under the inconsistent-red rule, which explicitly applies on a repeated red too. No leaf verify or full merge-suite rerun is needed in this pass.
