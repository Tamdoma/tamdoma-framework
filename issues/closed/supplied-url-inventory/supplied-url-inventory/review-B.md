# Review B: supplied-url-inventory

Date: 2026-11-12. Phase: check.review, initial review.

Base: `a64b41c5bb5ef6b91eb67df066e62b2d89e8d43e`.
Reviewed head: `26983ebfd2e54848fdcb747b89c21209c58b0a92`.
Verdict: **fix**.

## Scope

Read the brief, design, plan, readiness evidence and implementation report. Reviewed the complete 12-file diff, the inventory CLI and schema, proposal/freeze/emission/verifier consumers, and handoff admission tests. Read the changed behavior's subroutine, skill and extension documentation, plus the reference index and affected area entry points. No AREA.md changed. No lesson removal or runner/configuration change occurs in the diff. The worktree was clean at the reviewed head. No peer review was read.

## Verification evidence

Reused current committed-head evidence rather than repeating passing checks. Read the kept logs with `akrogon log` and matched their completion records in `issues/timings.jsonl`:

- `check final-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/supplied-url-inventory/supplied-url-inventory/implementation/check-final-suite-1794511479302-3884874.log`. `bun run test:redirect-continuity` ran typechecking and the complete planned fixture script, 47 passed / 0 failed. This exercises C1–C7, including the real two-run proposal/freeze/emission/verification chain.
- `check final-handoff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/supplied-url-inventory/supplied-url-inventory/implementation/check-final-handoff-1794511485147-3889670.log`. The complete handoff test file ran, 294 passed / 0 failed, including C8's first-run/rerun and crawl/list-only handoffs.
- `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/supplied-url-inventory/supplied-url-inventory/implementation/check-cheap-1794511517118-3895397.log`. The `akrogon verify` record `6f8717a3-d270-40b8-b1cb-f9c7f0605f53` records this reviewed head and base, the configured cheap command, `pending: false`, and exit status 0.

Both final criterion runs followed the latest changes to their tests, helpers and product inputs, including the implementation rebase. The package command expands to the planned whole fixture script plus typechecking. The unfiltered handoff invocation includes every planned case. Neither substitutes a narrower test selection or changes runner semantics, so neither needs a proof-command correction. Earlier partial-worker reds are superseded by these complete current-head green runs. No check was skipped, filtered out or disabled by the diff.

The recorded planning breaks cover existing crawl query-collision, off-origin and canonical-disagreement behavior. They do not break the new list behavior after it exists, as required below.

## Fixes

### F1 — Supply the planned deliberate-break proof for the new behavior

The design's Standing design requires a deliberate break for new behavior and gives disabling the www fold as its example. The plan's condition checks also reserve deliberate-break evidence for implementation, including C1's no-crawl condition and C3's query/slash fold. The implementation report and kept run inventory contain no such new-behavior break. Their new-case red evidence is from before implementation, when the CLI rejected list-only runs for missing `--target-url`; their deliberate breaks exercise only retained crawl rules.

Consequence today: the pass has current green outcomes but has not supplied the required evidence that an implemented list-rule regression turns its intended test red. The generic missing-feature reds cannot establish that. This is a material verification gap against the design and plan, not an asserted production defect or a request for another test suite.

Use the existing planned fixture command to record a targeted deliberate break of the new behavior, such as disabling www folding, identify the intended new test failing for that break, restore the code, and record the same command green on the restored reviewed implementation. Keep both runs through `akrogon run-check` and cite them in the report. No new test or proof machinery is needed.

## Test-Change trailer audit

`git log a64b41c5bb5ef6b91eb67df066e62b2d89e8d43e..HEAD` contains these two trailers, both on `c880ae2be31697de109d4790be483f511c8bb1fb`:

1. `Test-Change: .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts supplied-url-inventory plan.synthesis: ...` cites the new inventory shape, list/prior-map/chain cases, and same-canonical crawl-collision extension. The brief explicitly removes the old emitted fields and timestamp, and C5 explicitly retains crawl behavior with updated entry sources. Existing assertion changes follow that source, while the same-canonical arm strengthens the retained collision guard. Accepted. This basename does not match the installed `src/test-files.ts` path rule, but its voluntarily supplied trailer is consistent with the diff.
2. `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts supplied-url-inventory plan.synthesis: ...` cites the new scope and supplied-list handoffs. C8 and the design explicitly require these changes. The existing write-destination input gains the new scope, and the new tests exercise absent/present optional paths without weakening existing destination checks. Accepted. This path matches the installed test-file rule, and the required trailer is present.

No other commit changes an existing test file. No old regression case is removed. No unsupported expectation correction was found.

## Grants and operator actions

`grants: []`. No paid or live operation was launched. Earlier logs and timing records show local fixture/check activity, consistent with the report. No launch count is applicable. No environment value was accessed. No operator action is required.

## Nits

None held.

## 2026-11-12 check.repair — slot B

Read both initial reviews, the current brief/design/plan and implementation report. A reports no Fixes. B's F1 is the only Fix and remains open. Head is still `26983ebfd2e54848fdcb747b89c21209c58b0a92`, base `a64b41c5bb5ef6b91eb67df066e62b2d89e8d43e`, and the worktree is clean.

F1 needs a missing deliberate-break recording using existing tests and the planned runner, not a product repair, test-expectation change or new proof machinery. The check.repair rule assigns such proof-only work to A. No code, tests, plan or design were changed, no commit was made, and no check was rerun. Existing green evidence remains applicable to the unchanged implementation. No operator actions are open and no covered operation was launched.

### Handed to A

- F1 — C2's new list-folding behavior lacks its deliberate-break recording. Existing tool: `akrogon run-check --name <label> -- bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts`. Temporarily disable www folding, record the existing folding test red for that cause, restore the implementation, record the same command green, and cite both logs and the temporary change in `implementation/report.md`. Exception: a criterion proof lacks only a case/capture/recording the existing runner can execute. No new test or live crawl is needed.

Disposition: request `check.fix` for A to complete F1. No Fix was repaired by B in this pass.

## 2026-11-12 check.review — re-check after check.fix round 1

Verdict: **ready**. F1 is resolved. No open Fixes, operator actions or Nits held by B remain.

Prior and current reviewed head: `26983ebfd2e54848fdcb747b89c21209c58b0a92`. Base remains `a64b41c5bb5ef6b91eb67df066e62b2d89e8d43e`. The report records no product/test changes or new commits in check.fix. Independently confirmed the repair diff is empty, HEAD is unchanged, and the worktree is clean. No check.fix branch refresh occurred, so no range-diff is required. No documented behavior changed in this repair.

Read both new kept logs with `akrogon log` and matched their completed runs in `issues/timings.jsonl`:

- `check fix-break-wwwfold: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/supplied-url-inventory/supplied-url-inventory/implementation/check-fix-break-wwwfold-1794511842353-4043241.log`. The planned whole fixture script completed with 46 passing and exactly one failing test: `list rows fold http, https and the www twin into the origin and offenders stop the run`. Its CLI rejected `https://www.example.com/a` as an offender, matching the report's temporary change making `apexOf` return the host unchanged. This is the intended C2 deliberate-break failure, not an unrelated runner error.
- `check fix-green-wwwfold: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/supplied-url-inventory/supplied-url-inventory/implementation/check-fix-green-wwwfold-1794511850510-4046623.log`. The same whole fixture script completed with 47 passing and no failures after restoration. Independently confirmed the live `apexOf` implementation again removes the leading `www.`.

The report now identifies the temporary change, intended failure, restoration and green result. This supplies precisely the proof recording handed to A for F1, using existing tests without changing expectations or proof commands. No defect was introduced by the repair.

Earlier typecheck, C8 handoff and configured cheap-check evidence remains applicable to this identical committed tree. Reconfirmed verify record `6f8717a3-d270-40b8-b1cb-f9c7f0605f53` names this head/base and completed with status 0. No rerun is needed. There are no repair commits or new Test-Change trailers to audit. No covered operation was launched, and no environment values were accessed.
