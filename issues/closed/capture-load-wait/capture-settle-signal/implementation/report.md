# Implementation report: capture-settle-signal

Base: `287a6d5c228e65218c84907efec5166bf1762a59` (origin/main). Head: `48237645d` — initial head `635efdf58` (+ test commit `f1f2107fe`) plus check.repair commits `8571448b8`/`70ed013e7` (B, host-side settle timer) and `ef709120e`/`48237645d` (B, commit-scoped `loaded` reset). Serial-solo run (every wave one unit); A implemented the plan itself.

## Changed files

- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (`f1f2107fe`, planning pass): five criterion cases beside the capture tests.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (`635efdf58`): `CaptureSource.settleTimeout` (default 30 s) passed to `captureRoute`; pending accounting on `request`/`requestfinished`/`requestfailed`; commit-boundary prune for nav-abandoned requests via `framenavigated` gated on a main-frame document nav; `settleFor` loop (load wait + snapshot→page-task→recheck under one deadline); timeout error naming route, width and unfinished URLs; `Execution context was destroyed` joins the nav-away width skip; header comment updated.

No other files changed. No doc outside the file's own comments names the wait mechanism.

## Proof results

| Criterion | Proof | Result |
|---|---|---|
| C1 | `check c1-ping-base: 1` (red, base — `networkidle` TimeoutError 30000ms at unchanged-output.ts:677); `check c1-ping-green: 0` on the fix | red→green |
| C2 | `check c2-chained-base: 0` (green on base, as predicted); `check c2-chained-loadonly: 1` deliberate break `networkidle`→`load` red (chained `/b` missed); `check c2-c3-green`/`check c1234-green: 0` | green; deliberate break red |
| C3 | `check c3-bound-base: 1` (red — TimeoutError names no route/width/URL); `check c2-c3-green: 0`, `check c1234-green: 0` — bound honored at 1s, message names `"/"`, `390`, hung URL; default-bound case elapsed 30,024ms, message names `30000` and URL | red→green |
| C4 | `check c4-no-quiet-wait: 0` — `grep -n networkidle unchanged-output.ts` empty; T1 green proves finish without quiet | green |
| C5 | `check c5-deploy-suite: 0` — 573 pass, 0 fail on the committed head (`bun run test:cf-workers-deploy`) | green |
| C6 | This report's C6 line below | recorded |

`akrogon verify` on head `635efdf58`: **green** (fresh checkout, all configured `checks`).

## In-branch repair during implementation

First full-suite run (`check c5-deploy-suite: 1`) caught a live race the seq-based D3 cutoff missed: a viewport-resize srcset re-pick (`hero-1400.png`) emits `request` between the next document's nav request and its `framenavigated` commit, then emits no terminal event (~1/50; the join-prep emdash test hung 30s). Repaired by pruning all pending entries except the nav request at main-frame commit, gated on a document nav having been seen since the previous commit so `pushState` cannot drop in-flight requests. 200 consecutive looped fixture captures passed after the fix; the seq variant reproduced the hang at attempt 35–60. Recorded as an Implementation note in `plan.md` (D3 mechanism corrected, contract unchanged).

## Commands run

- `bun test --isolate --timeout=120000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern <criterion>` — per-criterion, logs cited above.
- `bun run test:cf-workers-deploy` — twice: red run `check-c5-deploy-suite-1793190230070-600374.log` (srcset race), green run `check-c5-deploy-suite-1793190597764-633320.log` [71.56s].
- `akrogon verify` — green at `635efdf58`.

Wall time: full suite ~72s; per-criterion bundle ~34s; verify several minutes.

## check.fix round 1

Review findings: review-A F1 (`loaded` not epoch-scoped — my own finding) and review-B F1 (deadline checked only between page tasks, so page work could hold the capture past `settleTimeout`) were both repaired by B in check.repair: reproduction tests `8571448b8`/`ef709120e`, product fixes `70ed013e7` (host timer races the whole post-commit block including `nav.text()`) and `48237645d` (`loaded = false` at the main-frame commit inside `onFramenav`). B's final-head reruns: C1–C3 green, `test:cf-workers-deploy` 575 pass / 0 fail, `akrogon verify` green at `48237645d` (`check b-repair-c1..c5`, `check b-f1-planned-bound` logs).

Handed to A — F2, proof-command correction under the `plan.synthesis` proof-command rule:

- Old commands (C1–C3 rows in `plan.md`): `bun test --isolate --timeout=120000 .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern <selector>` — bun 1.4.4 treats a bare path without `./` as a test-name pattern, matching zero files (`check b-f1-bound-red: 1`, "no matching test files").
- New commands: same invocations with `./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — the form every green run in this leaf used (`check c1-ping-green`, `check c1234-green`, `check b-repair-c1..c3`), and the configured `test:cf-workers-deploy` script's own `./.` prefix form.
- Reason: departures from the repo's runner semantics — the plan's literal command ran no tests at all; the criterion results themselves held.
- Equivalence guard: identical file, identical `--isolate --timeout` flags and `--test-name-pattern` selectors, so the same tests and cases run; the deliberate break still fails under the corrected command — `check c2-chained-loadonly: 1` was run with the `./` form (chained `/b` missed, expected-digest assertion failed). Correction widens no live or paid action.

No leaf code changed in this pass; `akrogon verify` receipt stands at `48237645d` (green).

## C6 — historical stall

The historical stall's cause (Tamdoma/tamdoma-framework#470) was not reproduced and stays unproven. The srcset race found here is a plausible member of the same class (a request that never emits a terminal event under interception makes any wait-for-quiet or wait-for-completion hang), but it was found through the new settle error, not linked to the original incident; no diagnosis step was mandated by the design (Q4).

## Known limitations

- A page whose requests never end still costs `settleTimeout` per width (fail-closed, unchanged budget); the error now names route, width and each unfinished URL.
- Requests first started after settlement (timer-driven work) are not captured — by design, on both sides of the gate alike.
- The `load`-wait stage runs while a pending request exists; a request that never ends fails at the bound naming its URL even when it blocks `load` (criterion 3, T3a).
