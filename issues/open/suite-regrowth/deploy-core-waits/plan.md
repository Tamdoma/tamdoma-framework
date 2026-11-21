# Plan: deploy-core-waits

## Trace result (done-criterion 1's required cause)

The join-prep failure-path test `join prep hands the live candidate dist to the check and discards it after failure` (`deploy-core.test.ts`, added by `f54bb4c100`) pays about **105-117 s** because it awaits `expect(...).rejects.toMatchObject` on a `runPrep` promise whose work includes Playwright launches and captures. Measured in this worktree, solo, bun-printed times:

- Original `.rejects.toMatchObject({ code: "FORM_DELIVERY_FAILED" })` shape: **105.07 s, 106.14 s, 104.11 s, 107.02 s, 108.08 s, 107.13 s** across runs; merge-run log shows 117.30 s (7-of-7 logs per the brief).
- Identical test body with `await runPrep(...)` inside try/catch + `expect(thrown).toMatchObject({ code: "FORM_DELIVERY_FAILED" })`: **0.92 s** (check `join-prep-rewrite2`) and **0.51 s** in an earlier untimed trial.
- `expect(runPrep(...)).resolves.toBeDefined()` on the twin pass test (same product path, resolved): **109.09 s** — so the cost is the async-expect wrapper, not rejection.
- `.rejects.toBeInstanceOf(DeployHalt)`: **108.08 s** — not the matcher.
- Instrumented marks showed no single hung request; every async step inside the promise was uniformly inflated (disk-fulfilled asset captures ~1 s each vs ~20 ms; `browser.newContext` ~2.5 s vs ~50 ms; `context.close` ~1-3 s vs ~10 ms). Plain-promise, plain-browser, routed-browser, spawn, `mock.module` and `captureSite` minimal reproductions under `.rejects` did **not** reproduce the inflation, so the exact bun-internal trigger is unisolated; what is proven is that bun's async-expect on this browser-heavy promise multiplies per-await cost ~50-100x.
- The fault is **test-side**: sibling join-prep halt tests (`FORM_RECEIPT_MISSING`, `UNCHANGED_OUTPUT_FAILED`, `FORM_DELIVERY_FAILED with owning offers`, emdash cases) all use the try/catch + `toMatchObject` shape and run 0.28-2.2 s. `f54bb4c100` wrote this one test and test 8801 (receipt-missing bring-up `.rejects`, 0.28 s, early halt) with `.rejects`; only 8674 wraps a browser-capture promise.
- `expect().rejects` on `runReviewDeploy` (line ~1062) and other `.rejects` runPrep tests are cheap because those promise bodies halt before the capture stage; no change needed there.

## Decisions

- **D1** — Rewrite the failure-path assertion to the file's existing sibling shape: `let thrown: unknown; try { await runPrep(...) } catch (error) { thrown = error; } expect(thrown).toMatchObject({ code: "FORM_DELIVERY_FAILED" })`. Assertions preserved exactly (thrown code, `captured` non-empty, candidate page present during the call, `existsSync(captured) === false` after). Keep a one-paragraph comment naming the cost so the pattern is not re-added here. The test's own `}, 300000);` override is removed: its path shortened, and Q5(b') allows removing an override only on a test this leaf shortens — this qualifies. Default bun `--timeout=30000` now bounds it at 30 s, about 30x its ~1 s time.
- **D2** — The `capture defaults its settle bound to the current 30 s` test becomes a value assertion on a new named export `DEFAULT_SETTLE_TIMEOUT_MS` (ms, `30_000`) added to `scripts/libraries/unchanged-output.ts`, which `captureRoute` reads as its parameter default (`settleTimeout: number = DEFAULT_SETTLE_TIMEOUT_MS` replacing `= 30_000`). The test lazily imports the module inside the test body — same precedent as `formFindingOwner` in this file — so a missing export fails this test without masking the file's other 466 tests (a static named import throws at module load and fails the whole file; measured). It asserts `DEFAULT_SETTLE_TIMEOUT_MS` `toBe(30_000)`, and the `}, 300000);` override is removed (test this leaf shortens; now ~1 ms). The real-wait server/`captureSite` call and the `elapsed >= 29_000` / `30000`-in-message assertions go; the timeout path keeps full coverage through the three short-bound tests (`settleTimeout: 1_000` ×2, `500` ×1) which exercise the same `timedOut` rejection and message format.
- **D3** — No other test, package.json line, or `deploy-core.ts` change. The form-halt product code is untouched; `runJoinPrep` semantics are unchanged. `captureSite`'s `source.settleTimeout` plumbing is untouched — it already passes `undefined` through to `captureRoute`'s default.
- **D4** — Report requirements land in `implementation/report.md`: the traced cause (this plan's trace section), each changed test with the behavior it still proves, before/after bun-printed times for the two changed tests and solo `bun run test:cf-workers-deploy` before/after, and the statement that the default is no longer exercised by a real wait.

## Read-first paths

- `docs/reference-index.md` (grounding index — present at repo root; `akrogon config` shows no `grounding.index` key, but `issues/config.yaml` has `grounding.index: docs/reference-index.md`)
- `learnings/LESSONS.md` — relevant: 2026-09-18 `as unknown` casts on fixtures, 2026-09-18 playwright shim; no `.rejects` lesson exists.
- `.claude/guides/testing.md` — cheaper-proof rule: a moved check names its cheaper replacement and is shown failing on a planted defect.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — tests ~line 8674 (this leaf), ~8695, 8583; capture block ~10659-10890; `joinFormReport`/`joinFormFinding` helpers ~8415; `formFindingOwner` lazy import ~8647.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runJoinPrep` form-halt at ~2206; `runPrep` catch/`writeFailure` at ~2411+.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — `captureRoute` default at ~596, `timedOut`/`settle` ~859-940, `captureSite` ~1025-1061, `CaptureSource` ~96-103.
- Merge log evidence: `issues/open/sitemap-child-files/sitemap-child-member/implementation/check-verify-1795286589055-605733.log` (117.30 s recorded time, per-test times for all join-prep tests).

## Interfaces needed

- `unchanged-output.ts`: `export const DEFAULT_SETTLE_TIMEOUT_MS = 30_000;` — read by `captureRoute`'s parameter default and by the test's lazy `import()`.
- No changes to `runPrep`/`runJoinPrep` signatures; `PrepDependencies.verifyFormDelivery` injection already exists.
- `bun test -t "<name>"` for solo criterion runs; `bun run test:cf-workers-deploy` for script-level times.

## Waves (serial-solo)

Single unit, no workers: **U1** owns `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (done at plan: D1/D2 committed) and `scripts/libraries/unchanged-output.ts` (the export + default read). Shared test resources: none. Every wave holds one unit → serial-solo; A implements.

## File/criterion checklist

- [x] Trace the 128 s cost: `expect().rejects`/`resolves` wrapper on a browser-heavy promise, test-side, not product code (D1). Evidence below.
- [x] D1 test rewrite + override removal — committed `83bee6e9` on `deploy-core-waits`.
- [x] D2 test rewrite + override removal — committed `83bee6e9`; shown red (missing export) below.
- [ ] `DEFAULT_SETTLE_TIMEOUT_MS` named export in `unchanged-output.ts`, `captureRoute` reads it as default — implement, turns the committed red green.
- [ ] `implementation/report.md`: cause, changed tests + still-proven behaviors, before/after times (tests and script), "default no longer exercised by a real wait" statement.
- Doc line: no agent or human doc affected — `SKILL.md` describes the unchanged-output gate behavior, not the settle default's value location; `unchanged-output.ts`'s own header comments stay accurate (default is still 30 s, still the historical bound).

## Verification

| Criterion | Proof | Command | Observed |
|---|---|---|---|
| 1 — failure-path test no longer pays the traced cost; cause named | bun-printed test time | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "join prep hands the live candidate dist"` | **0.92 s** pass (`join-prep-rewrite2`, exit 0, `check-join-prep-rewrite2-1795288853489-1299075.log`) vs 105 s before (`join-prep-rewrite`, exit 0, `check-join-prep-rewrite-1795288841407-1214754.log`; original-shape solo 106.14 s) |
| 1 — test-side change shown red against the guarded fault | temporary product break, reverted: `if (false && formReport !== null && ...)` on the findings halt | same command | **Red**, 1.33 s: `expect(thrown).toMatchObject` fails — `received value must be a non-null object` because no halt thrown (`join-prep-guarded-red`, exit 1, `check-join-prep-guarded-red-1795288860777-1307418.log`). Product restored; green re-run above. |
| 2 — check fails when the named default changes | new test, value assertion | `bun test ... -t "capture defaults its settle bound to the current 30 s"` | **Red now** (missing export): `Expected: 30000, Received: undefined`, 1.31 ms (`capture-defaults-red2`, exit 1, `check-capture-defaults-red2-1795288733792-1213989.log`). First attempt with a static named import failed the whole file at load (`capture-defaults-red`, `SyntaxError: Export named ... not found`), which is why the test uses the file's lazy-import precedent. |
| 2 — short-bound test still fails when the timeout path breaks | temporary product break, reverted: early `return` inside `settle()`'s while loop | `bun test ... -t "capture fails its settle bound naming route, width and a load-blocking request"` | **Red**, 85 ms: `captureSite resolved despite the hung image` (`settle-timeout-path-red`, exit 1, `check-settle-timeout-path-red-1795288869198-1317309.log`). Green after restore: 1.09 s (`settle-timeout-green`, exit 0, `check-settle-timeout-green-1795288874326-1320147.log`). |
| 3 — report lists changed tests + still-proven behaviors | report content vs D1/D2 list | implementation writes `implementation/report.md` | minutes; reviewed at check |
| 4 — changed tests' solo bun times lower; script solo time recorded | rerun both `-t` commands after product change; `bun run test:cf-workers-deploy` solo before/after | same `-t` commands; `bun run test:cf-workers-deploy` | test times measured in this pass (105 s→0.9 s; ~30 s→~1 ms); script `Done in` before/after recorded in report — before ~290 s under suite load, solo value to be measured at implementation (minutes) |
| 5 — no override removed except on shortened tests | `git diff` shows exactly two `}, 300000);` removals, both on tests this leaf shortens | `git --no-pager diff` on the leaf branch | seconds; verified in committed diff |

Size: minutes total (the export + report); the only heavy step is the script-level `test:cf-workers-deploy` before/after recordings (~4-5 min each). Rerun trigger: any edit to the two test bodies or `unchanged-output.ts` reruns the two `-t` commands; a package.json or verify-layout change (out of scope) would rerun the script measurement.

## Condition trace (per-criterion, per the synthesis rule)

- Criterion 2's "check fails when the named default settle bound changes from 30 s" — traced: `captureRoute` parameter default ← `DEFAULT_SETTLE_TIMEOUT_MS` ← asserted value. Case: the committed red (missing export → undefined ≠ 30000). A planted drift at the product value (e.g. 45_000) is the same assertion's failure path; implementation may record one plant run showing red on the wrong value as extra evidence, discarding the edit. Recorded beside the criterion above.
- Criterion 2's "the short-bound test still fails when the timeout path breaks" — the `timedOut` timer + `settle()` loop are the timeout path; a break that makes capture resolve early is shown red above (`settle-timeout-path-red`). The break that *skips* the bound (timer never armed) is the same code site — covered by the same red demonstration since the hung-request outcome is what the test asserts.
- Criterion 1's "no longer pays the traced cost" — the cost lived in the assertion wrapper, not in any state kept between runs; the green rerun timing (0.92 s) is the proof. No reachable break remains in the rewritten shape: a future `.rejects` re-add would reintroduce the cost — guarded by the in-test comment and the new lesson below; a mechanical guard is noted as checkable in the lesson seed.
- No other done-criterion states a freshness/retry/refusal condition reachable by these decisions.

## Notes for review

- Brief-vs-design: no conflict found; plan answers the design's one `Open for the plan` question (the 128 s cause: async-expect wrapper, test-side, fixed at the cause).
- D2's lazy import: chosen over a static named import because Bun throws `SyntaxError: Export named ... not found` at module load, failing all 467 tests in the file rather than one — the `formFindingOwner` precedent in this file exists for exactly this reason.
- Removing the `}, 300000);` on the capture-defaults test is a removal on a test the leaf shortens (allowed); the 30 s-script default now bounds it.

## Count lines

No grants, paid or live launches, or env values touched in this pass. `env_names: []`; `akrogon status` printed no `Missing:` lines. All check output kept under `implementation/check-*.log` via `akrogon run-check` (paths cited above).

## Lesson

Reusable lesson recorded in the registered repo's `learnings/` per the lesson rule — see `learnings/history/2026-11-21-async-expect-browser-promise.md` and the `LESSONS.md` line. It is checkable (a lint could flag `.rejects`/`.resolves` wrapped around a browser-launching promise); per the seed clause this history links a filed report when one is created.
