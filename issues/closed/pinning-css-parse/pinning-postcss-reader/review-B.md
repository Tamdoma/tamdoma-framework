# Review B

Date: 2026-11-05. Phase: check.review. Verdict: **nits**.

Base: `e429308afb88cc067e2d299964a9519a8dd02725`.
Reviewed head: `8b7c83995586c8be20ce199107898ec885076114`.

## Scope and contract

Read brief, design, plan, implementation report, configured checks, reference index, skills AREA, testing guide, renderer SKILL and quickref, the live caller, installed PostCSS parser/list implementation, and the whole three-file diff. No peer review was read. Production changes stay inside `checkPackagePinning` and its import. No AREA file changed. Frozen prepare code, renderer bundles, safety/font readers, rule text and dependencies are untouched.

No documented public behavior changed beyond the brief's corrected CSS parsing. The existing `SITE_PACKAGE_PINNING` rule still describes existence-based header matching, and the renderer documentation's save-check command remains accurate.

## Verification

All cited logs were read through `akrogon log`. Existing proof is current, so the planned suites were not repeated.

- `check review-b-diff: 0 implementation/check-review-b-diff-1793874969425-4129057.log` records the complete diff, commits and changed paths. No existing assertion, fixture or expectation was changed or deleted. Only the two test files and library changed.
- `check lib-pinning-green: 0 implementation/check-lib-pinning-green-1793874859210-4023356.log`: the planned full library command, 29 pass, 0 fail. Covers comment-before-rule, commented-out declarations, comment/list splitting, `:is()`, conditional at-rules, declaration case, matcher rejection, independent source parse failures and early returns.
- `check cli-pinning-green: 0 implementation/check-cli-pinning-green-1793874884106-4028321.log`: the planned full CLI command, 42 pass, 0 fail. Includes both new real-caller cases and both committed-package acceptance tests.
- Before/after proof checked: `check lib-pinning-red2: 1 implementation/check-lib-pinning-red2-1793874719444-3935799.log` has five natural failures on the regex reader. `check cli-apollo-red: 1 implementation/check-cli-apollo-red-1793874671670-3916529.log` shows the #552 shape returning 1 under sticky. `check cli-parse-red3: 1 implementation/check-cli-parse-red3-1793874719851-3935945.log` shows the corrupt stylesheet wrongly returning 0 under a declared spec. The catch, early-return and media deliberate-break logs were also read and fail in the intended cases.
- `check pinning-baseline: 0 implementation/check-pinning-baseline-1793874457748-3725659.log` and `check pinning-baseline-2: 0 implementation/check-pinning-baseline-2-1793874470948-3742008.log` establish the base fixture/pinning results.
- Required verification has a completed green leaf receipt: `22af68f4-030f-4674-8294-f3361e2856ff`, head above, tree `748a8d0d0b7a4b3b4f93c953a9453244e79a9f85`, setup 0, cheap 0. Read `implementation/check-cheap-1793874916991-4063209.log`. No blocked command or known-red disposition.
- `check review-b-proof-audit: 0 implementation/check-review-b-proof-audit-1793875043790-4160822.log` records the receipt and timings. Latest test change is `cb10c91468091f81be46c9d2cc506fd92763bd2b`, before both full green runs. No later helper, fixture, runner or configuration change invalidates them. No planned proof was filtered, skipped or replaced. The planned CLI placement uses the existing fixture that reaches the real caller, as already recorded in plan D10.

Criteria 1–5 have acceptance coverage at the library or CLI boundary. The exact matcher and header resolution are preserved. Every CSS source is parsed before the verdict, and only `CssSyntaxError` becomes a source-specific violation. No live or paid operations were planned or launched (`grants: []`), and the kept logs/timings show local checks only.

## Test-Change trailers

Both trailers occur in `cb10c91468091f81be46c9d2cc506fd92763bd2b`:

```text
Test-Change: .claude/skills/_shared/libraries/site-design.test.ts adds the checkPackagePinning CSS parsing describe (comma-comment selectors, commented-out declarations, :is() and comment list splitting, conditional at-rules, case-insensitive decls, matcher-rejected selectors, per-source parse violations, early returns) covering brief criteria 1-4; each new case shown red on the base regex reader per plan.md; no existing expectation changed
Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts adds the #552 comment-before-rule regression and the unparseable-stylesheet declared/undeclared-spec case covering brief criteria 1 and 4; shown red on the base regex reader per plan.md; no existing expectation changed
```

Both paths match `src/test-files.ts`. The additions implement the cited brief outcomes and #552 source. The diff confirms no old expectation was altered. Natural reds and the documented deliberate breaks support the batch, followed by current full green runs.

## Fixes

None.

## Nits

**N1 — A trailing declaration comment can leave whitespace in PostCSS's value.** At `.claude/skills/_shared/libraries/site-design.ts:839`, the exact lowercased comparison misses `header { position: sticky /* header */; }`: PostCSS exposes `value: "sticky "`. A scratch copy using the committed site-1 manifest returns a sticky violation and passes static for that constructed stylesheet, while the same declaration without the comment has the opposite results.

Evidence: `check review-b-parser-boundary: 0 implementation/check-review-b-parser-boundary-1793875081010-4178925.log` and `check review-b-inline-comment: 0 implementation/check-review-b-inline-comment-1793875117036-4186001.log`. The probe uses the real installed parser and `checkPackagePinning`, not a mock. Scratch files were removed in `finally`.

Deferred because no actual package using this trailing-comment form was found, and the brief's named comment scenarios concern selectors and wholly commented-out declarations. This is a handcrafted reproduction, which does not meet the skill's realistic-source bar. A real authored/generated package using this form, traced to the save check, would promote it to a Fix. No test or issue was added for it.

The reusable judgment lesson is recorded, uncommitted for the operator, in the registered checkout's `learnings/history/2026-11-05-postcss-value-normalization.md` and active lessons list. It concerns an assumed parser guarantee, not a fixed-pattern lifecycle violation, so no intake was filed.

## Operator actions

None.
