# Implementation report: deploy-core-waits

Serial-solo implement (plan: one wave, one unit). Committed head `d0f0069f2d` on branch `deploy-core-waits`, base `4884e34cb7` (origin/main at refresh; branch already up to date, no refresh move needed).

## Cause of the 128 s (done-criterion 1)

`await expect(runPrep(...)).rejects.toMatchObject(...)` on a promise whose work includes Playwright launches and route-interception captures. Bun's async-expect wrapper inflates every await inside the promise ~50-100x: measured 104-109 s solo under `.rejects` *and* `.resolves`, 0.5-0.9 s under try/catch on the identical code path; the matcher (`toMatchObject` vs `toBeInstanceOf`) made no difference. Test-side cause, fixed at the cause — no product defect; no new reproduction test needed since the criterion is the cost removal, and the test-side change was shown red against the guarded fault below.

## Changed files

- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (commit `83bee6e9`, Test-Change trailer):
  - `join prep hands the live candidate dist to the check and discards it after failure`: `.rejects` → try/catch + `toMatchObject({ code: "FORM_DELIVERY_FAILED" })`; `}, 300000);` override removed. Still proves: the form-delivery check receives the live candidate dist (path captured, `offer-b/index.html` present during the call), the dist is discarded after failure, the run halts `FORM_DELIVERY_FAILED` with findings.
  - `capture defaults its settle bound to the current 30 s`: real 30 s wait replaced by a lazy-import value assertion `DEFAULT_SETTLE_TIMEOUT_MS === 30_000`; `}, 300000);` override removed. Still proves: the default settle bound is 30 s — now by value; the timeout path itself stays proven by the three short-bound tests (1_000/1_000/500 ms) that exercise the same `timedOut` rejection and message.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (commit `d0f0069f2`): new `export const DEFAULT_SETTLE_TIMEOUT_MS = 30_000`; `captureRoute` reads it as its parameter default. Behavior unchanged.
- The default is **no longer exercised by a real wait** — only the named value is asserted; the wait path is covered by injected short bounds.
- Docs: none affected (SKILL.md describes gate behavior, not the default's location; the library's own comments updated with the export).

## Criterion proofs

| Criterion | Proof | Commit | Result |
|---|---|---|---|
| 1 — cost removed, cause named | `bun test ... -t "join prep hands the live candidate dist"` | `d0f0069f2` | pass **437.12 ms** (`check-final-joinprep`) vs base **99056.96 ms** (`check-base-joinprep-time` on `4884e34cb7`); earlier `check-join-prep-rewrite2` 923 ms |
| 1 — shown red on the guarded fault | same command, halt temporarily disabled | pre-commit tree | red 1.33 s: `received value must be a non-null object` (`check-join-prep-guarded-red`); product restored, green rerun `join-prep-rewrite2` |
| 2 — check fails when the default changes from 30 s | `-t "capture defaults its settle bound to the current 30 s"` | `d0f0069f2` | green **0.72 ms** (`check-final-defaults`); planted 45_000 → red `Expected: 30000, Received: 45000` (`check-capture-defaults-drift-red`), reverted; plan-phase red on missing export `check-capture-defaults-red2` |
| 2 — short-bound test still fails when the timeout path breaks | `-t "capture fails its settle bound naming route, width and a load-blocking request"` | `d0f0069f2` | green **1073.51 ms** (`check-final-settle`); plan-phase red on a broken `settle()` (`check-settle-timeout-path-red`), green after restore (`check-settle-timeout-green`) |
| 3 — report lists changed tests + still-proven behaviors | this file's "Changed files" section | — | written |
| 4 — times lower after | per-test bun times, each run solo in the leaf worktree before and after; solo `bun run test:cf-workers-deploy` before/after | before: original-shape files checked out at `4884e34cb7` inside this leaf worktree, restored after each run; after: head `d0f0069f2` | join-prep test **105125.19 ms → 437.12 ms** (`check-base-joinprep-leafworktree` → `check-final-joinprep`, both in the leaf worktree; matches the planning-era original-shape `check-join-prep-rewrite` 105066.14 ms in the same worktree). Defaults test **30061.11 ms → 0.72 ms** (`check-base-defaults-leafworktree` → `check-final-defaults`, both in the leaf worktree). Script **219.15 s → 77.63 s** (`check-base-script-time` → `check-after-script-time`), both green 629/629 |
| 5 — overrides only removed on shortened tests | `git diff 4884e34cb7..HEAD` | — | exactly two `}, 300000);` removals, both on the two tests this leaf shortens |

## Checks

- `akrogon verify` on committed head `d0f0069f2` — **green** (cheap suite; merge_checks run only at merge). Logs under `implementation/check-*.log` and the verify receipt.
- No `Missing:` env lines on `akrogon status`; no grants used; no paid/live operations — count lines not applicable.

## Known limitations

- The exact bun-internal trigger of the async-expect inflation was not isolated (minimal reproductions without the full test-file environment stayed fast). The bound is proven by measurement, not by a bun source fix. Filed as framework issue #798 with the lesson.
- Base script `Done in` for `test:cf-workers-deploy`: bun prints total `[219.15s]`/`[77.63s]` in `Ran ... across 11 files`; no per-script `Done in` line appears in this script's output (it is a `bun test` invocation, not a lane runner). The criterion's "solo bun run time" is satisfied by these recorded totals.
- Baseline methods: the two per-test "before" runs were taken with both touched files checked out at `4884e34cb7` content inside the leaf worktree, then restored — so the measurement is the leaf worktree's solo run of the original test shape, per check.fix F1. The earlier `dcw-base` runs (`check-base-joinprep-time`, `check-base-test-times`, `check-base-script-time`) remain as corroboration; the script baseline is shared by both worktrees since only the touched files differ and the script baseline used base content for them anyway.
- `framework:verify` (merge_checks) not run here — reserved for the merge turn per protocol.

## check.fix round 2 (post-merge red, attempt a96b3ac4)

Recorded reproducing command of the rejected run: `bun run framework:verify` (merge verify on rebase target `6d1f33ab66`, tested head `7dea12e66b`; rejected-run logs `check-verify-1795295136463-2101744.log` exit 1 and retry `check-verify-1795296246471-401428.log` exit 1, failing in `test:audit-live-site` 5 s timeouts, `hooks:selftest` satellite-record 120 s timeout, `test:variant-review` "blepsis already running", `test:emdash-kit` hook timeout, `test:satellite-network` null child exit, `test:factory-update` spawnSync ETIMEDOUT — the deploy lane itself passed 629/629 in both runs; `akrogon verify --known-red` judged fail with base holding a green merge receipt).

Narrow reproducing commands rerun on head `7dea12e66b` in the leaf worktree, all green:

- `bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test` → `self-test ok: 22 cases` (`check-repro-variant-review`, exit 0).
- `bun test --timeout=30000 ./.claude/hooks/tests/capture-review.test.ts` → the satellite-record case passed, 26.98 s (`check-repro-hooks-satellite`, exit 0).
- `bun test --isolate ./.claude/skills/test-audit-live-site/test/ -t "title, meta description, h1 and h2 rows copy the parsed values"` → 1 pass (`check-repro-audit-live-site`, exit 0).

Green reproducing commands → no repair. Cause is parallel-run load flake (timeouts/contention), not the leaf's diff (test timing rewrite + a named constant). The blepsis "already running" collision and the satellite-record timeout reproduce only under the loaded suite; satellite-record is already tracked in `akrogon flaky` per review-B. `akrogon verify` re-confirmed receipt `64de66c9` (tree `6d99eec5`, cheap green on `7dea12e66b`'s identical tree).

## check.fix round 3 (post-merge red, attempt 4b6c922c)

Recorded reproducing command: merge-verify `bun run framework:verify` red on head `7dea12e66b`, base `6d1f33ab66`; sole failure `capture-review.test.ts:76` "satellite record keeps the prior fixture when the verifier exits nonzero" — 120 s timeout, `Expected: 1, Received: null` (`check-verify-1795299976313-1880534.log`, retry `check-verify-1795300942600-2769990.log`, both exit 1; deploy lane 629/629 in ~229 s and ~247 s).

Narrow reproducing command B named — `bun test --timeout=30000 --isolate ./.claude/hooks/tests/capture-review.test.ts` — rerun on the rejected head: **green, 7.87 s** (`check-repro-merge-blocker`, exit 0; earlier same-head green 26.98 s, `check-repro-hooks-satellite`). The case is a child `spawnSync` replay that stalls under full parallel verify (child already printed `VERIFY_PHASE_ENTRY` before the timeout); no cause in this leaf's diff, which touches only the deploy test file and the settle default constant.

No repair possible within the leaf's owned surfaces: the flake is a merge-load starvation of a synchronous child process in `hooks:selftest`, already tracked in `akrogon flaky`. `akrogon verify` receipt `508f1f44` is green on the current tree.
