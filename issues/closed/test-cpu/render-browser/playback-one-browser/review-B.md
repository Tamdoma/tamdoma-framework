# Review B — 2026-10-14

Base: `3008d9008bf73b20cba2d208b96dd3b945db2534`
Reviewed head: `094961175c2b881e06869d5c6ba44d8acdbfa7b3`
Phase: `check.review` (initial, blind)
Verdict: **ready**

## Scope and contracts

Read brief, design, plan including the revised no-cap criterion, implementation report and retained logs. Debate is off, so positions/rebuttal artifacts are absent as expected. Reviewed the complete two-file diff, the page-measure context/tab interfaces, static server, playback probe and existing context-isolation test. No code changes or commits made.

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the skill page and `subroutines/phases/rendered-variant-review.md` playback contract. No documented behavior changed. No AREA.md or index files changed.

## Verification evidence

- **E1 — Context isolation:** every probe invocation and the manual persist flow enter `withProbe`, which creates a fresh context and disposes it in `finally`. `openBlankTab` carries the context ID into `Target.createTarget`. Existing `page-measure-case-browser.test.ts` checks cookies, localStorage, service workers and disposal at the real browser boundary. The latest `check-probe-green-1792005730827-1074225.log` has 4 pass, 0 fail and 23 assertions on the reviewed head.
- **E2 — Original regression:** `implementation/reentry-red.log` shows the persist case failing at the added `out.resumed` assertion with the original geometry-only measure restored: expected false, received undefined. The final-head green run above follows that test change and the product reversion. The old callback assertions remain. This satisfies criterion 2's original-bug outcome without claiming the assertion catches every possible early-return implementation.
- **E3 — Missing binary:** the first launch-failure case invokes the real CLI once, preserves binary/error/exit-code and cleanup assertions, and no longer reruns the probe test file. Tests 2 and 3 retain their bodies. `check-launch-failure-1792005089975-305954.log` has 3 pass, 0 fail and 17 assertions. No launch-failure file, product, helper or fixture changed after that run.
- **E4 — Shared launch and server:** one launch and one server in `beforeAll`, teardown in `afterAll`; the final-head probe log contains one runtime creation and its removal. Report baseline has four launches. The report records the same `time bun run test:playback-probe` command at 46.05 s base and 44.12 s leaf. No wall-time cap is an acceptance criterion. Shared request history is safe here: `reducedMotionPass` records the array length before navigation and counts only the subsequent slice, and the cases run sequentially.
- **E5 — Required checks:** report records `akrogon verify` green on the reviewed head; `check-cheap-1792005762909-1132125.log` records that same base/head and completed cheap lanes. Package runner/configuration and planned test selection are unchanged. `git diff --check <base>...HEAD` passes and the worktree is clean. Existing current evidence is sufficient, so checks were not repeated.

## Test-Change trailers

Both changed paths match `src/test-files.ts` by their `.test.ts` basename. All existing assertions are retained, with one criterion-driven addition. Each commit includes the required trailer:

1. `042bc9e0b`: `Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts rewrite per plan D1-D3: shared browser+server, per-case openCaseBrowser context (leaf done-criterion 1 and 4)` — grounded in brief criteria 1/4 and design's shared-browser architecture.
2. `0a896773d`: `Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts rewrite per plan D4: one CLI probe launch proves missing-binary failure (leaf done-criterion 3)` — grounded in criterion 3 and the design's explicit replacement of the whole-file spawn.
3. `094961175`: `Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts leaf criterion 2 proof: reintroduced F2 geometry-only measure stayed green (resumed undefined absorbed by the 3s read poll); added resumed === false assertion, shown red on the bug, green after revert` — grounded in the retained red log and final-head green run.

The plan's statement that these rewrites did not require trailers is incorrect, but the actual commits include them and satisfy the rule.

## Findings

No Fixes, Nits or operator actions. The shared-browser death limitation is explicitly accepted by the plan. No reusable Nit remains to record.

## Merge — 2026-10-14

Attempt: `44d9afc9-8a6c-46b5-b789-7855ae5b7e0a`.
Rebase target: `41561944b24ed555379ec1d065b3845cbcbc613a`.
Reviewed merge head: `96e0b9d35aa7c55ba28562f9ae8aa92c7411c5d2`.

`git range-diff 3008d9008bf73b20cba2d208b96dd3b945db2534..094961175c2b881e06869d5c6ba44d8acdbfa7b3 96e0b9d35aa7c55ba28562f9ae8aa92c7411c5d2~3..96e0b9d35aa7c55ba28562f9ae8aa92c7411c5d2` shows all three commits unchanged (`=`). Worktree clean; no repair required.

`akrogon verify --attempt 44d9afc9-8a6c-46b5-b789-7855ae5b7e0a` exited 0 and printed `verify merge 96e0b9d35aa7c55ba28562f9ae8aa92c7411c5d2: green`. Required merge verification ran the configured full framework verify. Setup log: `implementation/check-setup-1792006017154-1432820.log`; check output: `implementation/check-verify-1792006464453-1432820.log`. No advisory failure or inconsistent retry.

`akrogon phase playback-one-browser merged --slot B --check --attempt 44d9afc9-8a6c-46b5-b789-7855ae5b7e0a` exited 0 with `ok`. Gathered test-cpu EPIC.md, render-browser ISSUE.md and all twelve available epic leaf briefs before the final merge call.
