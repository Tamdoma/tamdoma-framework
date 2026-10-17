# Review B — 2026-10-15

Verdict: ready. No Fixes, Nits, or operator actions.

Base: `efb654cb7efd57fe2f6f46929003f6652df19ec3`.
Reviewed head: `b6c7bfa2923185b2f02c57fca5cde09620d25c4a`.
Initial blind review of the whole leaf diff. Debate is off, so no positions or rebuttals apply. No code was edited or committed during review.

## Scope and behavior

- F1: Writer contributions meet criterion 1. All declared forms receive form-action `self`; Botpoison contributes unpkg only to script-src and api.botpoison.com to connect-src. Writer and checker share the exported API constant. Imports do not execute the writer CLI because its entry point is guarded by `import.meta.main`.
- F2: The checker collects the keyed form's API fetch and both return targets through the existing URL and policy evaluator. The CLI tests exercise blocked and allowed policies, including both foreign return targets. The recorded red results in plan.md establish the original collector omissions. The corrected criterion-2a policy preserves that reproduction while explicitly declaring the real broken connect-src shape.
- F3: Canonical fill logic and its three fixture mirrors replace host and protocol while retaining path, query, and fragment. The Chromium proof uses a foreign emitted HTTPS origin and an HTTP loopback origin with an assigned port. Its actual POST includes the rewritten absolute fields, receives HTTP 302, and lands on `/thank-you/?form=fixture-contact` without CSP violations. The stub limitation is explicit and consistent with the design's charting proof references and empty grants.

Opened the Formspark INDEX, emission subroutine, CSP security guide and changed validation guidance. Their behavior descriptions match the change. The changed AREA.md's concrete repository paths were listed from the repository root and all exist. Template names and emitted dossier/business-data paths describe patterns and outputs, not missing repository files. Existing reference-index and subroutine pointers remain valid. No lesson removal, skipped test, disabled runner, added dependency, live mutation, or exclusion violation occurs in this diff.

## Verification

Reused the final-head implementation evidence instead of repeating green checks:

- Criterion 1: `check csp-compiler: 0 implementation/check-csp-compiler-1792098436822-3522921.log`, 18 pass.
- Criterion 2: `check csp-effective: 0 implementation/check-csp-effective-1792098437414-3522925.log`, 40 pass.
- Required checks: report records `akrogon verify` on the reviewed head, `verify cheap: 0`, backed by `implementation/check-cheap-1792098496418-3620679.log`. The log identifies the reviewed head and the configured cheap command. No planned check was replaced or filtered.

Read those retained logs. The installed CLI does not implement the skill's `akrogon log` command (usage error), so logs were read directly and their relevant results retained in `check review-b-evidence-read: 0 implementation/check-review-b-evidence-read-1792098583108-4143456.log`.

Reran criterion 3 because the design requires tracing and the existing green run did not establish a trace capture:

`akrogon run-check --name review-b-formspark-trace -- env TAMDOMA_DIAGNOSTIC_RERUN=1 bunx playwright test --config .claude/skills/_shared/subroutines/validation/fixtures/formspark/playwright.config.ts --project=chromium`

`check review-b-formspark-trace: 0 implementation/check-review-b-formspark-trace-1792098606650-99025.log` — 5 passed, after locked frozen setup (`check review-b-setup: 0 implementation/check-review-b-setup-1792098605120-97879.log`). Both criterion traces are saved in `implementation/review-B-traces/`. The trace's network record shows POST `https://submit-form.com/test-form-id`, response 302 and Location `http://127.0.0.1:39801/thank-you/?form=fixture-contact`. Retention and network inspection: `check review-b-trace-retain: 0 implementation/check-review-b-trace-retain-1792098628492-289762.log`.

Diff and commit evidence: `check review-b-diff: 0 implementation/check-review-b-diff-1792098550623-3965411.log`. AREA path listing: the evidence-read log above. Caller and URL-resolution review: `check review-b-integration: 0 implementation/check-review-b-integration-1792098598523-64796.log`.

An inspection command, `review-b-final-context`, exited 2 because it also searched the nonexistent root `test-results` directory. The configured fixture output directory exists and contains the retained traces. This was a file-location inspection, not a failed product test or configured check. An earlier stdin-based Python inspection produced no content and was replaced by the evidence-read command.

## Test-Change trailers

Checked the installed `src/test-files.ts` rule: test/fixture path segments and test/spec basenames match these changed old files. All old matched files have trailers. The new origins page did not require one when introduced.

Trailers in base..HEAD, grouped by commit (paths relative to repository root):

1. T1 — `024177036`: `.claude/hooks/tests/csp-compiler.test.ts` added criterion-1 policy case; `.claude/hooks/tests/csp-effective-policy.test.ts` added criterion-2 collector cases; `.claude/skills/_shared/subroutines/validation/fixtures/formspark/formspark.spec.ts` added criterion-3 origins cases; `.claude/skills/_shared/subroutines/validation/fixtures/formspark/playwright.config.ts` repaired ESM dirname resolution. Sources: brief criteria 1–3 and plan D11. Accepted.
2. T2 — `a7d4dc219`: `.claude/skills/dev-build-astro/test/mpa-navigation/src/layouts/BaseLayout.astro` and `.claude/skills/_shared/subroutines/validation/fixtures/formspark/static-botpoison.html` mirrored the canonical origin rewrite. Source: design's canonical snippet change and plan D12. Accepted.
3. T3 — `eaa27e636`: `.claude/hooks/tests/csp-compiler.test.ts` changed old grants to the required policy; `.claude/hooks/tests/csp-spine.test.ts` changed the form-action expectation and added the API assertion; `.claude/hooks/tests/csp-build-materialization.test.ts` updated the representative CSP literal. Sources: binding Taken 1a/2a and plan D14. Existing assertions retain their purpose under the newly required shape. Accepted.
4. T4 — `4deb9e938`: `.claude/hooks/tests/csp-effective-policy.test.ts` corrected the input policy to include the actual broken connect-src shape so the finding names connect-src rather than its default-src fallback. Source: real writer output and the existing directive-chain contract, recorded in the commit and report. It retains the missing-API failure and granted pass. Accepted.
5. T5 — `b6c7bfa29`: `.claude/skills/_shared/subroutines/validation/fixtures/formspark/static-botpoison-origins.html` mirrored the canonical origin rewrite. Source: canonical snippet and criterion 3, not a weakened expectation. Accepted.

All green criterion evidence follows the latest changes to its test, fixture, configuration and product inputs on the reviewed head. The traced review rerun supplies the design-required browser recording. No reusable Nit remains to record as a lesson.

## check.repair — 2026-10-15

Read both initial reviews for head `b6c7bfa2923185b2f02c57fca5cde09620d25c4a`, together with the current brief, design, plan and implementation report. The head is unchanged and the worktree is clean. A-F1 is the only blocking finding. No operator action is open.

Confirmed A-F1 in the current source: `form-archetype.spec.ts` asserts the localhost constants against rendered input values, while the fixture layout now rewrites those values to the served origin. The changed runtime behavior is required by the brief and design. Correcting the assertions belongs to A under the skill's test-expectation exception, so B made no code changes or commits. Evidence: `check repair-b-handoff-context: 0 implementation/check-repair-b-handoff-context-1792098680713-528579.log`.

### Handed to A

- A-F1: Correct `.claude/skills/dev-build-astro/test/mpa-navigation/e2e/form-archetype.spec.ts` expectations for `_redirect` and `_error` to use the served origin with the existing paths and query. Exception: correction of a test expectation. Preserve the emitted localhost fixture values and the required runtime rewrite. Run the affected suite after the correction and record current evidence.

No B-repairable Fix remains. Earlier criterion proofs remain applicable because no inputs changed during this pass. No merge verification was run because this pass hands the outstanding Fix to A rather than moving to merge. A's N1 concerns a historical capture, not a required current writer-output fixture; B holds no reusable Nit from it.

## Repair re-check — 2026-10-15

Verdict: ready. A-F1 is resolved. No new Fix, Nit, or operator action.

Prior reviewed base/head: `efb654cb7efd57fe2f6f46929003f6652df19ec3` / `b6c7bfa2923185b2f02c57fca5cde09620d25c4a`.
Refreshed base: `53a93507b89424e4944dbd2e598c2748d3634c34`.
Reviewed repair head: `449ffcc4549d86b53816ba8b1ee803ff708130ea`.

Computed `git range-diff efb654cb7..b6c7bfa29 53a93507b..449ffcc45`: all seven original leaf commits are unchanged replays. The only added commit is `449ffcc45`. Inspected its full diff from replayed head `52525a8e1`; only `mpa-navigation/e2e/form-archetype.spec.ts` changes. Main's commits were excluded from repair review. Worktree is clean.

The repair derives the expected origin from the loaded page and retains the exact thank-you path, form query and error path. The emitted localhost values remain unchanged in `FormsparkForm.astro`. The corrected assertions therefore exercise the intended runtime rewrite instead of requiring the obsolete origin. No documented behavior changed in this repair; the existing Formspark control-fields contract describes the behavior it now asserts.

New trailer accepted: `Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/e2e/form-archetype.spec.ts corrected the _redirect/_error expectations to the served origin per real output (127.0.0.1:<port> vs localhost) — leaf behavior is intended`. Its source is A-F1's real browser output and the brief's required rewrite. No tests were skipped, removed or filtered.

Evidence inspected:

- E1: `check review-b-repair-diff: 0 implementation/check-review-b-repair-diff-1792098814378-1118464.log` retains the computed range-diff, repair diff, trailer and reviewed SHA.
- E2: `check mpa-navigation: 0 implementation/check-mpa-navigation-1792098739323-800149.log` (recorded by A) shows 10 Playwright tests passing, including the corrected wiring test, followed by `mpa-navigation: ok`. The later diagnostic messages are intentional negative-fixture outputs. Read-back: `check review-b-repair-results: 0 implementation/check-review-b-repair-results-1792098825207-1186000.log`.
- E3: A's post-repair criterion runs show csp-compiler 18/18, csp-effective 40/40 and Formspark Playwright 5/5. Required `akrogon verify` records cheap exit 0 in `implementation/check-cheap-1792098789070-952746.log`, whose recorded head matches the repair head. Read-back: `check review-b-repair-evidence: 0 implementation/check-review-b-repair-evidence-1792098820343-1146275.log` and E2's read-back. As established earlier, this installed CLI lacks `akrogon log`, so retained logs were read directly.

Reused current green evidence without additional test runs. Earlier traced criterion-3 evidence still applies to the unchanged Formspark proof inputs. This handoff did not originate from a rejected merge run. No reusable Nit remains to record.

## Merge attempt — 2026-10-15

Attempt: `5042d2f4-d3cf-4c00-a18b-a4d78dae405e`, no members.
Built on: `53a93507b89424e4944dbd2e598c2748d3634c34`.
Tested head: `449ffcc4549d86b53816ba8b1ee803ff708130ea` (clean worktree, unchanged from review). The command supplied the applied top, so B did not fetch or rebase.

First `akrogon verify --attempt 5042d2f4-d3cf-4c00-a18b-a4d78dae405e` returned red. Configured failing command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Retained log: `implementation/check-verify-1792099462475-1563731.log`, exit 1. Failure: `test:emdash-kit`, `(fail) (unnamed) [15973.51ms]`, `a beforeEach/afterEach hook timed out for this test`; suite result 115 pass / 1 fail. The log identifies `dev-build-astro/test/emdash-kit/e2e.spec.ts` immediately after the hook failure.

Judgment: no cause in the leaf diff. The EmDash suite, its setup and runner inputs are not changed by this leaf; the leaf's changed fill-script fixture is a separate mpa-navigation site. The diff contains no EmDash path or plausible cause for this setup timeout. Read-back and changed-path evidence: `check merge-red-diagnosis: 0 implementation/check-merge-red-diagnosis-1792099473630-955180.log`; timeout context and unchanged head: `check merge-timeout-context: 0 implementation/check-merge-timeout-context-1792099479728-993964.log`. The installed CLI lacks `akrogon log`, as established earlier, so kept logs were read directly.

The skill-required single retry of the same `akrogon verify --attempt` command passed on the unchanged head: `verify merge 449ffcc4549d86b53816ba8b1ee803ff708130ea: green`, exit 0, retained log `implementation/check-verify-1792099853502-996385.log`. No code repair was attempted. The first timeout is classified inconsistent, with both full logs retained above. `akrogon phase botpoison-csp-origins merged --slot B --check --attempt 5042d2f4-d3cf-4c00-a18b-a4d78dae405e` returned `ok`, confirming the tested top and trailers.

Completion context gathered: this leaf's brief and parent `botpoison-csp/ISSUE.md` cover the form protection and return-origin fix. The encompassing form-uploads epic still has other leaves and is not complete. No members were included in this attempt. Push and owner closure are delegated to the final `akrogon phase ... merged` call.

The final merged call returned `rerun tested=449ffcc4549d86b53816ba8b1ee803ff708130ea pushed=f7ecb51192c6bcdbf10337e003899fe3797f18ed`: the remote advanced, so the command rebuilt the top. No completion was reported. New built-on base is `3bbc65b06aa272572764b9ec1e0600712948c788`; the worktree is clean at the returned top. Evidence: `check merge-restack-head: 0 implementation/check-merge-restack-head-1792099907376-3254445.log`. Started `akrogon verify --attempt 5042d2f4-d3cf-4c00-a18b-a4d78dae405e` for this new top under the same attempt.

Updated-top verification passed: `verify merge f7ecb51192c6bcdbf10337e003899fe3797f18ed: green`, exit 0, log `implementation/check-verify-1792100246025-3248218.log`. The same-attempt `merged --check` returned `ok`. Final `merged` returned `moved merged` and `deployed 3bbc65b06aa2..f7ecb51192c6`. The command pushed the tested top successfully. No `issue complete` or `epic complete` line was printed, so no broadcast was triggered.
