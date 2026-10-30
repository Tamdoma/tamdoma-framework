# Review B: capture-settle-trace

Date: 2026-10-30. Phase: check.review. Verdict: **ready**.

Base: `be6bb957cf3881891699c27e267f612c89b69d20`.
Reviewed head: `37a3263d573c5cbb693b703eefd9892b7b9eb0c7`.

Reviewed independently without reading the peer review. No Fixes, Nits or operator actions.

## Scope and contracts

Read the brief, design, plan, implementation report, ponytail guidance, reference index, skills area, deployment skill page and quick reference. Traced the actual `captureSite` → `captureRoute` lifecycle in `unchanged-output.ts` against both changed cases.

Only `deploy-core.test.ts` changes. Both fixtures and all six expected digests are preserved. The chained case gains the existing context-spy pattern, both cases attach the same helper before capture listeners, and the previous-document wrapper preserves both real navigations. One page serves both widths, then `context.close()` emits the close marker before `captureSite` resolves. The helper remains attached through that close. Its post-close filter follows plan D5 and does not suppress the second width, which runs on the same still-open page.

No documented behavior changed. No AREA.md changes or lesson removals occur in the diff. No test runner, configuration, fixture or planned selection was changed, skipped or disabled. No proof-command correction was needed. No reusable Nit remains to record.

## Verification

Existing evidence was read back with `akrogon log`; no code change or missing outcome justified rerunning it. Paths below are relative to this leaf.

- E1, criterion 1 before tracing: `check capture-trace-break-before: 1 implementation/check-capture-trace-break-before-1793320457506-3212404.log`. Both real capture cases fail with missing digests and no trace under the uncommitted early-settle break.
- E2, criterion 1 with tracing: `check capture-trace-break: 1 implementation/check-capture-trace-break-1793320519070-3213516.log`. Both failures retain `Expected` digest / `Received: undefined`, list timestamped events in arrival order through both width navigations, and end with `page close` followed by `captureSite returned`. The previous-document trace includes `/previous` before each current navigation. The shown assertion locations match the reviewed test file. This deliberate failure proves the requested diagnostic behavior, rather than representing a failed required check.
- E3, criteria 1 and 2 after restoration: `check capture-trace-green-head: 0 implementation/check-capture-trace-green-head-1793320688805-3218347.log`. The planned exact selection runs both cases on the committed head: 2 pass, 0 fail, 6 assertions, no `capture trace` text. The earlier restored run is also green: `check capture-trace-green: 0 implementation/check-capture-trace-green-1793320558124-3214471.log`. These proofs follow the latest test/helper changes; the break log already shows the reviewed assertions and final trace tail.
- E4, required checks: implementation records `akrogon verify` green on the reviewed head. Read `implementation/check-cheap-1793320709218-3218661.log` back and confirmed the completed configured cheap suite. The report uses the plan's targeted `bun test` command for the capture criteria, because cheap does not run these cases. No required red or incomplete run remains.
- E5, criterion 3 and final state: `check review-B-context: 0 implementation/check-review-B-context-1793320750212-3231394.log` records the full commit diff. `check review-B-final-audit: 0 implementation/check-review-B-final-audit-1793320804306-3233207.log` confirms a clean worktree, clean diff check and exactly one changed test file. Product code is unchanged. Lifecycle tracing is kept in `check review-B-proof-inventory: 0 implementation/check-review-B-proof-inventory-1793320762363-3231962.log`.

## Test-Change trailers

The sole commit in base..HEAD carries:

> Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts — adds the captureTrace helper and wires it into the two capture-settle cases (chained gains a newContext spy); ordered Node-side visit events print as the digest-expect message only when a digest is missing, per brief criteria 1-2 for #495.

Accepted. The path matches `src/test-files.ts`'s test-file rule. Brief criteria 1–2 directly authorize the diagnostic additions. Existing fixtures and expected values remain intact, and no past regression assertion is removed or weakened. #495 remains outside leaf sources as the design requires.
