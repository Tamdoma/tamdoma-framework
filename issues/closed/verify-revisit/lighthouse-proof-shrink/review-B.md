# Review B

Date: 2026-10-24. Phase: check.review. Verdict: fix.

Base: `448d255fe1a0069d19fccc562582b290376f595e`.
Reviewed head: `c1c52adafa4ebd410e9880bab5d16f914937a2f1`.

## Fixes

### F1: Correct and record the launch-budget proof command

Source: `plan.md:48` tells the criterion-1 verifier to run `bun test --timeout=240000 ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts -t 'launches exactly'`. That real invocation filters out the two tests that populate `realLaunches` in `lighthouse-floor.test.ts:82`, then executes its dependent assertion at line 218. The result today is exit 1, expected 2, received 0, with six tests filtered out.

Evidence: `check review-b-launch-proof: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/lighthouse-proof-shrink/implementation/check-review-b-launch-proof-1792866166991-1986503.log`, read back with `akrogon log`. This failure is caused by the new counter and planned filter, so the unrelated-red retry rule does not apply.

Consequence: the prescribed launch-budget proof cannot pass on the correct implementation. The full-suite green log proves the specific criterion outcome, but `implementation/report.md:12,20` substitutes that invocation without the proof-command correction record required by plan-issue's plan.synthesis rule. This is a material verification-contract gap, not a product failure.

Required resolution: A records the old command, replacement command, filtering cause, and equivalence evidence showing that the same tests/cases run and a deliberate break still fails. Prefer the existing configured `bun run test:lighthouse-floor` invocation. Its existing current-head green log can be reused where applicable. No production change is requested. This proof-command correction belongs to A under the check.repair exception.

## Verification and scope

- Inspected the whole five-file diff, gate callers, registry entry, fixture provenance and capture helper. Selection and evaluation were extracted without changing their decisions or successful CLI formatting. The direct `process.execPath` script invocation in `skill-completion.ts:1593` remains compatible with the import guard.
- Read back the current-head full-suite log `implementation/check-lighthouse-floor-after-1792866037696-1866019.log`: seven passes, zero failures, 49 assertions, two real-run tests and the launch-budget assertion green, 42.49 seconds. The kept before log `implementation/check-lighthouse-floor-before-1792865468041-538377.log` shows five passes and 160.49 seconds. The report records revisions and host load. The after full merge verify remains merge-owned as the brief requires.
- Read back `implementation/check-lh-break-selection-1792865982962-1861563.log` and `implementation/check-lh-break-floor-1792865985173-1862434.log`: the selected-page reduction and inverted floor comparison respectively fail the intended tests. These run after the test-first commit, and the later full-suite green run covers the restored current implementation.
- Read back the configured cheap-check log `implementation/check-cheap-1792866081850-1875810.log` supporting the report's green `akrogon verify` on this head. No code changed during review, so the completed full suite and configured checks were reused.
- Kept diff evidence: `check review-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/lighthouse-proof-shrink/implementation/check-review-b-diff-1792866128782-1955144.log`, read back with `akrogon log`.
- No documented behavior changed. Opened `.claude/docs/browser-default.md` and `verification-gates.json`: the real Lighthouse exception, floor 85, five-page selection and blocking registration remain applicable. No AREA.md or lesson file changed. Debate is disabled, so missing positions/rebuttal files are expected. No live grants, external operations or operator actions are required.

## Test-Change trailers

`448d255fe1a0069d19fccc562582b290376f595e..HEAD` contains one trailer, in `d64a4b571c58b8726c3cac43572e90dc64b38a1f`:

> Test-Change: .claude/skills/dev-build-astro/test/lighthouse-floor.test.ts brief lighthouse-proof-shrink done-criteria 1-5: real-launch tests shrink to one pass + one failure run; selection and verdict move below the runner to new gate exports; fixture provenance and launch budget tests added

Accepted against brief criteria 1–5 and design cut-rules 2a/3a. The changed existing test file matches `src/test-files.ts`; the other test-directory files are new. Registry coverage survives in the same file, selection moves to the actual selector, and verdict checks consume committed real Lighthouse reports. The named survivors and planted-defect logs justify removal of duplicate real launches.

No additional Fixes or retained Nits.

## 2026-10-24 check.repair

Read both initial reviews for `c1c52adafa4ebd410e9880bab5d16f914937a2f1`. A has no Fixes. B's F1 is the only blocking finding and falls under the explicit proof-command correction exception. No B-owned repairs, commits or operator actions remain. A's unused-import Nit has no behavior consequence and is not promoted or changed.

Head remains the reviewed head and the worktree is clean: `check repair-b-handoff-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/lighthouse-proof-shrink/implementation/check-repair-b-handoff-state-1792866248131-2061098.log`, read back with `akrogon log`. No proof inputs changed, so existing green evidence is retained. No checks were rerun for this handoff.

### Handed to A

- F1: correct the criterion-1 launch-budget proof command and record old/new commands, cause and equivalence evidence in `implementation/report.md`; exception: proof-command corrections belong to A under plan-issue plan.synthesis. The existing Bun runner and full-suite green log are available. No new machinery or product change is needed.

## 2026-10-24 check.review after check.fix

Verdict: ready. F1 resolved. No new findings or retained Nits.

Reviewed base remains `448d255fe1a0069d19fccc562582b290376f595e`; prior and current head both equal `c1c52adafa4ebd410e9880bab5d16f914937a2f1`. No branch refresh or repair commits occurred, so no range-diff is needed. Scope was the corrected plan/report and new proof evidence. The code diff since the prior reviewed head is empty and the worktree is clean: `check review-b-recheck-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/lighthouse-proof-shrink/implementation/check-review-b-recheck-state-1792866385288-2131084.log`, read back with `akrogon log`. No additional Test-Change trailers exist.

The plan now names `bun run test:lighthouse-floor` for criterion 1. The report records the old filtered command, replacement, counter dependency and equivalence evidence beside that criterion. Accepted under plan-issue plan.synthesis: the replacement retains the budget case and includes both real-run producers rather than filtering them out. No acceptance outcome or live-action scope changes.

Read back `implementation/check-lh-plant-extra-launch-1792866354264-2098532.log`: the configured full-suite command executes a planted third real launch, and the budget assertion fails with expected 2, received 3. The plant is absent from the clean, unchanged reviewed head. Read back `implementation/check-lighthouse-floor-after-1792866037696-1866019.log` again: the same configured command on that head passes all seven original cases, including the two real runs and budget assertion. The earlier green run remains applicable because no committed test, helper, fixture, configuration or product input changed. The previously reviewed green configured-check receipt also remains applicable. No rerun is needed for this proof-command correction.

No documented product behavior changed. No operator actions remain. Merge owns the full merge verification and after-wall recording required by the brief.

## 2026-10-24 merge attempt fab055eb-bbc2-4ded-a482-1ca529d569be

Rebase target: `9095fdc4417cc612f93d8c309d36aef2cf560daf`. Prior reviewed head: `c1c52adafa4ebd410e9880bab5d16f914937a2f1`. Applied/tested top: `d4ed84c1c4b2b78847c96d12a2a328476e64654d`. Worktree clean. Range-diff shows both leaf commits unchanged after rebase (`d64a4b571` → `81c93e5a6`, `c1c52adaf` → `d4ed84c1c`). Evidence: `check merge-b-applied-state: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/lighthouse-proof-shrink/implementation/check-merge-b-applied-state-1792873205957-4036577.log`, read back with `akrogon log`.

Initial automatic merge verify `bfc84459-b19b-43de-bd5c-30192d705b07` ran `bun run framework:verify`, exit 1. Receipt records start `2026-10-24T20:11:37.956Z`, end `2026-10-24T20:19:37.236Z`. Read its log via `akrogon log implementation/check-verify-1792873176374-2962319.log` (absolute leaf implementation path). Actual failing output:

- `test:audit-design-impeccable`: `runParity is importable, injects one browser, and never launches its own`, expected subprocess status 0, received 11, stderr empty.
- `test:render-satellite`: `an ignored freeze output can be corrected and retried without a partial freeze`, timed out after 120000ms.
- `test:emdash-kit`: unnamed beforeEach/afterEach hook timeout.
- `test:satellite-network`: `assemble parity (criterion 4) > assembled pages and evidence drafts are byte-identical to the pre-extraction assembler`, timed out after 60000ms.
- `hooks:selftest`: `effort runner receipts remain checkable after exporting state and removing scratch consumers`, expected 0, received null; plus unnamed beforeEach/afterEach hook timeout in `satellite-live-replay-cases.test.ts`.

Judgment: these suites have no causal change in the leaf's five-file Lighthouse-only diff. The leaf suite itself passed all seven tests in 43.81s, including both real runs and the launch budget. No product or expectation repair is justified. Started the required one unchanged-head retry with `akrogon verify --attempt fab055eb-bbc2-4ded-a482-1ca529d569be`.

Read the default-browser policy's existing Lighthouse exception and confirmed it remains applicable. Flaky intake inspected: `check merge-b-flaky: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/lighthouse-proof-shrink/implementation/check-merge-b-flaky-1792873232121-4039471.log`; matching prior flips include variant-parity, effort export, freeze retry, unnamed cases and assemble parity. No new code change made.

Unchanged-head retry passed: verify receipt `39175351-3d3a-44a6-85b1-aed0fba1c2d5`, `bun run framework:verify`, exit 0, log `implementation/check-verify-1792873639959-4038716.log`, read back with `akrogon log`. Receipt start `2026-10-24T20:20:20.415Z`, end `2026-10-24T20:27:20.505Z` (420.090s including setup). Initial red and green retry are classified inconsistent, with both logs retained above. No known-red comparison is needed. Lighthouse passed all seven cases in 43.77s in the green full merge run.

Host-load observation during the retry: 41.60/38.06/45.66 at local 22:22:01. Evidence: `check merge-b-host-load: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-revisit/lighthouse-proof-shrink/implementation/check-merge-b-host-load-1792873321306-111027.log`, read back with `akrogon log`. Full green run lane times: rest-a 269.95s, rest-b 238.23s, rest-c 282.07s, rest-d 383.17s. Rest-d remains the longest lane; no chart-wide speedup is claimed from this host-loaded run. Other expensive members include cf-workers-deploy 207.45s, render-satellite 173.28s and hooks:selftest 141.39s. The chart's later cost/lanes work retains ownership of those costs.

`akrogon phase lighthouse-proof-shrink merged --slot B --check --attempt fab055eb-bbc2-4ded-a482-1ca529d569be` returned `ok` for the tested top. No trailer or receipt refusal remains. No code changes or commits were made at merge.
