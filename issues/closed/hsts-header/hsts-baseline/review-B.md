# Review B: hsts-baseline

Date: 2026-10-21
Base: `43537173fcfcdb17c4ab0fb893d2c1a4d0ea6a35`
Reviewed head: `aee2701bf63d4e3403ce916699cc8cb2d4645b5c`
Verdict: **fix**

## Findings

F1 (Fix). `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:8` names the four baseline headers but its header comment never states the HSTS value `max-age=31536000`. Brief done-criterion 5 explicitly requires that value in this comment as well as the two guide surfaces. The CLI's source-level usage documentation therefore remains incomplete against that criterion, although the runtime constant and both guide surfaces are correct. Add the value to the header comment and record a fresh manual inspection of criterion 5. No prose assertion test is needed.

Trace: `check review-b-c5-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hsts-header/hsts-baseline/implementation/check-review-b-c5-evidence-1792587028274-541932.log`, read back with `akrogon log`. It captures the entire header comment and the correct guide paragraphs. The implementation's `check-c5-docs-1792586894463-426599.log` is empty and does not demonstrate the missing comment content. This finding cites the named done outcome, not a requirement for exact prose or grep wording.

## Scope and contracts

Reviewed the whole seven-file diff, plan, brief, design, report, reference index and linked skills/hooks area entry points. Debate is disabled, so no positions/rebuttal artifacts exist. No AREA.md or lesson files changed.

The shared baseline adds HSTS after X-Frame-Options with the binding host-only note. `mergeSecurityHeaders`, `renderHeaders` and reserved names remain unchanged. Traced static generation through renderHeaders, EmDash generation through Object.fromEntries(mergeSecurityHeaders(headers)), the worker map application outside /_emdash, and freshness through its whole-file comparison. The guide now documents static HSTS, the host-only value, and client opt-in for includeSubDomains. Excluded worker paths and consumer deployments are untouched. No other wrong documented behavior found.

## Verification

Read the following saved logs through `akrogon log`. All green criterion runs follow the final test commit and product commit, and no subsequent test, helper, fixture, runner or configuration change invalidates them. Commands match plan.md without proof-command corrections, skipped planned tests or disabled runners.

| Outcome | Red evidence | Green evidence |
| --- | --- | --- |
| Criterion 1, default ordered static headers and workers.dev noindex | `check-c1-headers-shape-1792586735681-327229.log`: 2 fail, missing HSTS | `check-c1-headers-shape-1792586880386-422306.log`: 2 pass |
| Criterion 2, canonical case-insensitive HSTS override | `check-c2-hsts-override-1792586743790-338606.log`: 1 fail, lowercase addition | `check-c2-hsts-override-1792586880376-422308.log`: 1 pass |
| Criterion 3, EmDash default and override maps | `check-c3-emdash-map-1792586761540-352571.log` and `check-c3-emdash-map-1792586752050-338609.log`: default absent and lowercase override | `check-c3-emdash-map-1792586890059-422930.log`: 2 pass |
| Criterion 4, pre-HSTS shipped headers rejected as drift | `check-c4-prehsts-drift-1792586769349-367940.log`: missing-HSTS fixture cannot differ before baseline addition | `check-c4-prehsts-drift-1792586885133-422928.log`: 1 pass |

These logs are under the leaf's `implementation/`. The saved pre-product red runs and current green runs demonstrate the deliberate break for the new behavior. Criterion 2's position is also supported by the unchanged baseline-order merge implementation and criterion 1's complete ordered output assertion.

Required verification receipt reported by implementation: `verify cheap: 0`, head `aee2701bf63d4e3403ce916699cc8cb2d4645b5c`, green. Read back `implementation/check-cheap-1792586938602-427372.log`. No new code change, missing runtime evidence or specific runtime concern warrants repeating the checks. No merge checks, live actions, grants or external fixtures were needed.

Own inspection evidence, also read back with `akrogon log`:

- `check review-b-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hsts-header/hsts-baseline/implementation/check-review-b-diff-1792586997018-495820.log`: clean worktree, reviewed head, full diff and commit trailers.
- `check review-b-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hsts-header/hsts-baseline/implementation/check-review-b-trace-1792587004293-506583.log`: generator and worker consumers, fixture-driven response assertions, test-file path rule.

## Test-Change trailers

Commit `0bd8454e9acc39a5675bda526016f71aacb2eaef` contains all four required trailers. Judged against `src/test-files.ts`, each changed test or fixture path is covered:

- `Test-Change: .claude/hooks/tests/csp-compiler.test.ts brief hsts-baseline criteria 1+2: four baseline headers added; new case names the added strict-transport-security override and changes no existing expectation beyond the fourth line`
- `Test-Change: .claude/hooks/tests/csp-headers-freshness.test.ts brief hsts-baseline criterion 4: new case names the added pre-HSTS drift scenario; no existing expectation changed`
- `Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts brief hsts-baseline criterion 3: four baseline headers added to the default and override map expectations`
- `Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/security-headers.json brief hsts-baseline design: committed fixture gains the HSTS pair to match the conversion output`

All citations match the brief or design and justify the changed existing expectations. No test is deleted, weakened, or replaced by a mock of the unit under test.

## Disposition

No Nits or operator actions. F1 is a small documentation repair within the existing criterion. No code edits or commits made during review.

## 2026-10-21 check.repair

F1 repaired in `fdd0a3b4abc9c076eee17048c704ea3d0fbfa2c2` (`docs: state HSTS baseline value in writer header comment`). Only the header comment changed. Both initial reviews were read. A recorded no Fixes. No handoff, operator action or reusable Nit remains.

Before: the header comment listed `Strict-Transport-Security` without its value. After: it lists `Strict-Transport-Security: max-age=31536000`. Criterion 5's planned grep commands now show the value in the comment, setup paragraph and guide. Manual inspection confirms that the guide's includeSubDomains mentions describe the omitted default directive and client opt-in. No prose assertion test was added.

Evidence (each log read back with `akrogon log`):

- `check repair-b-before: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hsts-header/hsts-baseline/implementation/check-repair-b-before-1792587101545-615033.log`
- `check repair-b-commit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hsts-header/hsts-baseline/implementation/check-repair-b-commit-1792587107720-619275.log`
- `check repair-b-c5: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hsts-header/hsts-baseline/implementation/check-repair-b-c5-1792587116422-624383.log`

Replayed all four planned runtime proofs because their source input file changed, after the configured locked setup. All passed on the committed repair head. Tests, helpers, fixtures and proof commands were unchanged:

- `check repair-b-c1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hsts-header/hsts-baseline/implementation/check-repair-b-c1-1792587122284-630747.log` (2 pass)
- `check repair-b-c2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hsts-header/hsts-baseline/implementation/check-repair-b-c2-1792587122282-630748.log` (1 pass)
- `check repair-b-c3: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hsts-header/hsts-baseline/implementation/check-repair-b-c3-1792587129545-630746.log` (2 pass)
- `check repair-b-c4: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hsts-header/hsts-baseline/implementation/check-repair-b-c4-1792587122286-630750.log` (1 pass)

`akrogon verify` completed on the committed repair head: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hsts-header/hsts-baseline/implementation/check-cheap-1792587158395-633605.log`; `verify leaf fdd0a3b4abc9c076eee17048c704ea3d0fbfa2c2: green`. Read back the saved log. No merge checks ran.

Final inspection: `check repair-b-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/hsts-header/hsts-baseline/implementation/check-repair-b-final-1792587179729-651943.log`, read back, confirms a clean worktree, passing diff check, and only the intended comment in the repair commit. F1 is closed. All criteria pass. Ready for merge.

## 2026-10-21 merge attempt 70aa5825-bad9-46c9-8d3e-bd0f4669ee26

Applied top and tested head: `fdd0a3b4abc9c076eee17048c704ea3d0fbfa2c2`. Rebase target: `43537173fcfcdb17c4ab0fb893d2c1a4d0ea6a35`. No fetch, rebase or code edit performed by B.

The command-owned land run handed over red run `741bcf3d-82f0-42c9-9218-7d9fd99de5e2`. Read `implementation/check-verify-1792587502698-652771.log` through `akrogon log`. Failing configured command, exactly as configured:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Failure: `test:meta-content-coverage | (fail) (unnamed) [5380.01ms]`, followed by `a beforeEach/afterEach hook timed out for this test.` That suite finished with 69 pass and 1 fail. The failure followed the spaced-checkout tests and preceded spec-contracts.test.ts. Its cleanup hooks and runner configuration are untouched by this leaf, whose diff only adds the HSTS baseline, aligned expectations/fixture and documentation. No plausible causal link to the timeout was found. This is not a failed HSTS assertion or a reason to change an existing expectation. One unchanged-head full merge verification retry was started with `akrogon verify --attempt 70aa5825-bad9-46c9-8d3e-bd0f4669ee26`.

Retry completed green on the identical head: `verify merge fdd0a3b4abc9c076eee17048c704ea3d0fbfa2c2: green`, exit 0. Kept retry log: `implementation/check-verify-1792587837626-993731.log`, read with `akrogon log`. The original timeout is **inconsistent**: red first run and green full retry with no source changes. No repair or known-red exemption was needed. `akrogon phase hsts-baseline merged --slot B --check --attempt 70aa5825-bad9-46c9-8d3e-bd0f4669ee26` returned `ok`. Completion owner's ISSUE.md and sole leaf brief were gathered. Ready to land the tested head.
