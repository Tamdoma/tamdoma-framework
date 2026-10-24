# Review B: cover-image-sizes

Date: 2026-10-24
Base: `89cec7291cc8107c3fcca6f66991a64593c8451c`
Reviewed head: `ee59d19637082af51f54b6f0826c6f29a2cb4c12`
Verdict: **fix**

## Findings

### F1 — Template usage note repeats the sizing rule

Location: `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro:211`.

The note ends with `(object-fit: cover uses painted width, not box width)`. This is a second definition of the rule, despite brief done-criterion 1 and plan D2 requiring this note to point to the named section and state no rule of its own. The actual source is the kit template read and copied during image wiring. It currently delivers sizing guidance in two owned locations, preserving the duplicate-definition maintenance problem the binding design expressly removes. The implementation report incorrectly describes this note as carrying no rule.

Remove the parenthetical rule and keep the pointer to `libraries/performance-checklist.md`, "OptimizedImage Component (Recommended)". Verify by reviewing the resulting note and checklist, without a prose-presence test. No design or test expectation change is needed.

Trace: `check review-b-contracts: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cover-image-sizes/cover-image-sizes/implementation/check-review-b-contracts-1792844154200-79914.log` records the live numbered note. The full diff is in `check review-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cover-image-sizes/cover-image-sizes/implementation/check-review-b-diff-1792844137888-75470.log`.

## Criteria and evidence

- Criterion 1: the checklist provides the painted-width formula, real layout height constraint, active-source aspect, worked tall-cell expression, no DPR multiplication, contained-image box width and the 1920px intake limit. The intake implementation still uses `.resize({ width: 1920, withoutEnlargement: true })`. Quick Wins is a pointer. Template note 6 fails the pointer-only requirement as F1 records. Reviewed the live checklist section describing the changed behavior and the complete component, not only the diff.
- Criterion 2: adding the source width before the existing filter, deduplication and sort preserves every prior candidate. Only the local branch changes. Emitted dimensions and `src` still use the existing values. The fixture exercises `width=640` against its 1600px source, reads source metadata via sharp, checks the full-width candidate and retains the prior Local/remote assertions.
- Current proof: `check remote-image: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cover-image-sizes/cover-image-sizes/implementation/check-remote-image-1792844025744-4187303.log`, read back with `akrogon log`. Both the injected-fetch negative control and ordinary fixture run completed. Ordinary CoverLocal output includes 400/640/800/1200/1280/1600w, all source-width checks pass, and the harness reports all assertions passed. The injected-fetch FAIL is expected and asserted by the unchanged proxy-control runner.
- Red proof: `check remote-image: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/cover-image-sizes/cover-image-sizes/implementation/check-remote-image-1792843552195-4011005.log`, read back with `akrogon log`, shows the actual fixture srcset ending at 1280w versus source 1600. Baseline `check remote-image-baseline: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cover-image-sizes/cover-image-sizes/implementation/check-remote-image-baseline-1792843562773-4012015.log` also read back. The test-only commit precedes the product change, so this provides the required red-before/green-after evidence without another mutation.
- Required checks: implementation records `akrogon verify` on the reviewed head, `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cover-image-sizes/cover-image-sizes/implementation/check-cheap-1792844095876-20107.log`; read back using `akrogon log`. No check runner, package configuration, helper, fixture or test changed after that proof. No rerun needed for this review. Merge checks remain the merge seat's responsibility.
- Planned proof command is unchanged and was run as planned. No test was skipped, filtered or disabled. Existing assertions and fixtures are preserved. No AREA.md or lesson removal occurs in this diff. Excluded finished-site review, capture, remote widths and intake behavior remain untouched.

## Test-Change trailers

Commit `dd5080d0f7aaf654d01bcbe262ad71658540375a` has both trailers below. Both paths match the installed `src/test-files.ts` rule through their `test` segment. Their claims match the diff: additions only, with no prior expectation changed. The new case directly proves brief criterion 2.

```text
Test-Change: .claude/skills/dev-build-astro/test/remote-image/site/src/pages/index.astro added the CoverLocal usage; no existing expectation changed.
Test-Change: .claude/skills/dev-build-astro/test/remote-image/run.js added the CoverLocal srcset-at-source-width assertions; no existing expectation changed.
```

No other implementation commit changes a test file. No Nits or operator actions.

## 2026-10-24 — check.repair

Repaired F1 in commit `f00fcbc5d3d2fb4e2826bdbcb1af6394424cdd1e`. A's review contained no Fixes. The only repair changes template usage note 6 to a pointer, removing the repeated rule.

Before: `6. sizes: follow the painted-width rules in libraries/performance-checklist.md, "OptimizedImage Component (Recommended)" (object-fit: cover uses painted width, not box width).`

After: `6. sizes: follow libraries/performance-checklist.md, "OptimizedImage Component (Recommended)".`

Criterion 1's planned prose review passes: the checklist still contains the complete rule and worked example, Quick Wins names the section, and template note 6 now states no rule. Before/after diff and live checklist evidence: `check repair-b-commit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cover-image-sizes/cover-image-sizes/implementation/check-repair-b-commit-1792844230727-95248.log`, read back with `akrogon log`. No prose-presence test added.

Reran criterion 2's existing planned proof because the template file is an input, after the configured locked setup. `check remote-image: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cover-image-sizes/cover-image-sizes/implementation/check-remote-image-1792844236460-95894.log`, read back with `akrogon log`: source-width candidate PASS, proxy negative control accepted, ordinary fixture all assertions passed. No test, fixture, helper or expectation was changed.

`akrogon verify` on the committed repair head passed: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/cover-image-sizes/cover-image-sizes/implementation/check-cheap-1792844274177-97528.log`, read back with `akrogon log`; `verify leaf f00fcbc5d3d2fb4e2826bdbcb1af6394424cdd1e: green`. Final status is clean and repair diff passes `git diff --check`.

No items handed to A, operator actions or reusable Nits held by B. A's N1 remains deferred as reviewed. Ready for merge.

## 2026-10-24 — merge attempt 94cd905c-0f9f-484f-b0aa-1f03b88ee0af

Command-applied top and tested head: `f00fcbc5d3d2fb4e2826bdbcb1af6394424cdd1e`. Rebase target: `89cec7291cc8107c3fcca6f66991a64593c8451c`. Worktree is clean; no rebase or code repair performed by B.

Initial automated merge verify run `f7bea185-fb65-470c-9d4f-01d0b3b7aaf3` was red. Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/cover-image-sizes/cover-image-sizes/implementation/check-verify-1792844703605-107048.log`, read with `akrogon log`. Its actual failing unit was `hooks:selftest`, invoked as `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json ./.claude/hooks/tests`.

```text
(fail) recorded skill source replays in a fresh shallow checkout without the source commit [30011.58ms]
^ this test timed out after 30000ms.
4576 pass
1 fail
```

The assertion at `.claude/hooks/tests/check-shape-inline-trace.test.ts:238` expected the local shallow git clone to exit 0 and received null at timeout. The leaf only changes the image template, checklist and remote-image fixture. It changes none of this test, its checker, git cloning, runner or timeouts. No plausible leaf cause. Applied the required unchanged-head retry using `akrogon verify --attempt 94cd905c-0f9f-484f-b0aa-1f03b88ee0af` (run `4cd882c3-1123-45a0-a37b-6c8c87c61867`).

The retry also exited 1 on the unchanged head. Its configured command and arguments are identical to the initial run above. Log `/home/ivan/Work/infra/tamdoma/framework/issues/open/cover-image-sizes/cover-image-sizes/implementation/check-verify-1792845232182-516405.log` was read using `akrogon log`. `hooks:selftest` reported 4560 pass and 17 fail: the same shallow-clone timeout (30013.20ms), 15 handoff-schema route/output-provenance cases, and `a failing second prepareRun still removes the first scratch root` (150138.65ms, expected injected failure but received `Command failed: git status --porcelain --ignored`). A representative schema error was `expected errors to contain "phase-route-unknown", got: ["Missing outputs.deliverable_dir (required unless the skill output-type is log)"]`. These tests exercise synthetic route fixtures and capture-run setup, with no touched code or plausible path through this leaf's image sizing changes.

Started the required comparison with `akrogon verify --attempt 94cd905c-0f9f-484f-b0aa-1f03b88ee0af --known-red`, run `79b4638f-4486-4cac-8091-582df06e5837`, before deciding the merge outcome.

### Merge result: return to check.fix

The comparison exited 1 with `verify known-red f00fcbc5d3d2fb4e2826bdbcb1af6394424cdd1e: fail`. Base was the fresh merge-base `89cec7291cc8107c3fcca6f66991a64593c8451c`; head remains `f00fcbc5d3d2fb4e2826bdbcb1af6394424cdd1e`. Base log `/home/ivan/Work/infra/tamdoma/framework/issues/open/cover-image-sizes/cover-image-sizes/implementation/check-verify-1792845748413-983941.log` was read with `akrogon log`, alongside the head retry log above. The base ran the identical configured verify command and actual named tests, so runner completeness is established.

Base `hooks:selftest` had three failures: capture-failure-mode's second-prepareRun cleanup test, plus setup/teardown timeouts in phase-capture and satellite-live-replay-cases. Base also failed `test:cf-workers-deploy`'s `join prep keeps wrangler.jsonc and hub fields byte-identical and records the candidate`. The capture-failure-mode test reproduces the head's `Command failed: git status --porcelain --ignored` and timeout. However, the head's shallow-clone test passes on base (25220.47ms), and the head's handoff route/provenance cases pass there too. Thus the head/base failing test names do not sufficiently match to accept these runs as known-red passing evidence. This is not a proven image-sizing defect, but the required merge check remains red and cannot be waived.

No merge repair, push or broadcast performed. No product files changed. A must investigate the recorded failing tests and restore valid green merge evidence, preserving the image criteria and existing expectations. Reproduction is the exact configured verify command above through `akrogon verify`; the rejected attempt, base, head, arguments and failing output are recorded here for the check.fix report and re-check. No further retries in this merge pass.
