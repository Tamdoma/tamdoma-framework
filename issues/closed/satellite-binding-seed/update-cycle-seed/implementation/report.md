# implementation report — update-cycle-seed

Serial-solo pass; all four units landed in one seat, no workers.

## Base and head

- Base: `89cec7291` (AKROGON_BASE at refresh; still current at check.fix)
- Head: `eabe84341` on `update-cycle-seed`
- Prior commit `900537181` holds the planned tests (plan.synthesis red evidence in plan.md).

## Changed files

- `.claude/skills/_shared/scripts/site-draws.ts` — new exported `drawSeedHash(ledger, liveConfigHash, ledgerPath)`: null ledger → live hash; non-string `config_hash` → `HALT: LEDGER_CONFIG_HASH_INVALID`; else ledger hash.
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` — `CONFIG_HASH_MISMATCH` drift halt only when the ledger records no update cycle; `LEDGER_CONFIG_HASH_INVALID` when cycles exist and `config_hash` is missing/non-string.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `CONFIG_HASH_MISMATCH` gated on `cycles.length === 0`; `planSites` seeds all draws from `drawSeedHash`; new per-site pre-mutation refusal `HALT: PLAN_UPDATE_INPUT_REFUSED: <site>: <binding|persona|domain>` comparing recorded `persona_id`/binding hash/ledger domain (canonical hostnames) to derived values; missing recorded input never passes.
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` — dropped the `CONFIG_HASH_MISMATCH` ledger-vs-live assert; `UPDATE_CYCLE_OPEN` and binding checks unchanged.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `parityGate` seeds `planSites` from `drawSeedHash`; bound-fit preview likewise; previews gain no new halt.
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` — `boundFitInput` preview `config_hash` from `drawSeedHash`.
- `.claude/skills/arch-plan-satellite-network/SKILL.md`, `.claude/workspaces/seo/satellite-network/runbook.md` — wording matches new halt scoping and refusal classes (D7).
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — implement-time corrections, committed with `Test-Change:` trailer on `0f098a954`.

## Commands and results

- `bun run hooks:typecheck` — clean, direct run.
- `check green-init: 0` (`check-green-init-1792846368023-2028589.log`) — 34/34 on `0f098a954`.
- `check green-network-plan: 0` (`check-green-network-plan-1792846365310-2010805.log`) — 56/56 on `0f098a954`.
- `check green-dilutor-fit: 0` (`check-green-dilutor-fit-1792846370330-2029313.log`) — 3/3.
- `check green-pool-parity: 0` (`check-green-pool-parity-1792846372694-2029644.log`) — 8/8.
- `check green-run-fixture: 0` (`check-green-run-fixture-1792846397721-2040770.log`) — "drip fixture smoke: ok".
- `check green-run-real-inputs: 0` (`check-green-run-real-inputs-1792846408658-2062256.log`) — c1–c5 replay blocks all ok; minutes-scale replay.
- `check cheap: 0` (`check-cheap-1792846495218-2138228.log`) — configured cheap checks.
- `akrogon verify` — `verify leaf 0f098a95498abbfcb6bfba4c3f1ab826ee5719b9: green` (`check-cheap-1792846545299-2199420.log`).

Superseded same-name logs (earlier failing probes and a wrong-filter `run-fixture`/`run-real` run that matched no file) remain in `implementation/`; the cited logs above are the ones that count.

## Implement-time test corrections (`Test-Change:` on 0f098a954)

1. Kept-site recorded-cell divergence case retargeted from `PLAN_DRAW_MISMATCH` to `PLAN_UPDATE_INPUT_REFUSED` + `site-1` + `binding` — the new refusal fires first by design.
2. Drift replan case baseline switched from pre-cycle `pristine` to the unedited rerun output — an unedited rerun legitimately rewrites affected sites; fixed points are the cycle payload and byte-identical artifacts.
3. Identity-refusal case: persona arm moved to `target_city` change on snapshotless site-2 (industry edits break draws); probe slug/neighborhood pools staged then fully reverted — a leftover non-empty `chicago-illinois` neighborhoods file feeds site-1's redraw (`min(pool, count)` picks per kind) and legitimately drifts its sitemap; criterion 7 now compares artifacts byte-identical against the canonical-domain rerun.

## 2026-10-24 check.fix

B's F1 and F2 handed over as missing proof cases on existing runners; no product defect. Both added, each shown red under a deliberate product break, then green.

- F1 (criterion 2): `run-fixture.ts` update-cycle-seed block now applies `--apply --force` under the edited `internal_link_count_per_quarter: [0,1]` after the `[0,0]` CAP_OVERFLOW arm, asserting the committed cycle, `internal_links === 3` emissions and the byte-identical recorded hash. Red: `check red-cadence-apply: 1 implementation/check-red-cadence-apply-1792847340673-3027390.log` — the restored `CONFIG_HASH_MISMATCH` assert fires first. Green: `check green-fix-run-fixture: 0 implementation/check-green-fix-run-fixture-1792847373489-3042855.log`.
- F2 (criterion 6): new test `an update run refuses a region override before the first mutation` on a kept local_qa site asserts `PLAN_UPDATE_INPUT_REFUSED` + `site-1` + `binding`, no artifact writes, then reverts and replans the open cycle. Red under a deliberate break deriving the binding with the network region: `check red-region-arm2: 1 implementation/check-red-region-arm2-1792847324489-3019363.log`. Green: `check green-fix-network-plan: 0 implementation/check-green-fix-network-plan-1792847398239-3064400.log` (57 pass).
- Commit `eabe84341` (tests only, `Test-Change:` trailers per file). `akrogon verify` on `eabe84341`: green (`check-cheap-1792847455875-3085253.log`).

## 2026-10-24 check.fix — merge-repair pass (rejected run f0a77405-2466-4d35-866d-55946f0e89bc)

The merge command rebased the leaf during its raced push: base is now `aed2348e2`, head `e890806a8` (range-diff: all three leaf commits unchanged; the tree delta vs `eabe84341` is only `issues/` artifacts from the new base commit). Refresh: `origin/main` already equals `aed2348e2`; no rebase needed.

Rejected-run record: command `akrogon run-check --name 'verify' -- sh -c 'flock … bun install … && akrogon guard own-modules && sh -c 'bun run framework:verify''` was red twice on `e890806a8` (runs `3d290197`, `4df46479`; logs `check-verify-1792850518943-1139946.log`, `check-verify-1792851090110-1556981.log`) and `--known-red` returned fail (base log `check-verify-1792851625122-2174787.log`). Failing units on the head run: `capture-failure-mode.test.ts` second-prepareRun (120s timeout), `phase-capture.test.ts` hook timeout, `check-shape-inline-trace.test.ts` shallow clone (30s timeout), `satellite-live-replay-cases.test.ts` hook timeout, `freeze-renderer.test.ts` freeze retry (120s timeout), `variant-parity-shared-browser.test.ts` runParity (subprocess status 11). None of these paths is in the leaf diff (`git diff aed2348e2…HEAD` touches only the six skill scripts/tests, two docs).

Reproducing commands (narrowest red-on-rejected-head units), run serially on `e890806a8` in the leaf worktree:

- `check fixrepro-hooks-1: 0 implementation/check-fixrepro-hooks-1-1792851939007-3206762.log` — `bun test --timeout=30000` on the four hooks files: 23 pass, 0 fail in 87.3s.
- `check fixrepro-render: 0 implementation/check-fixrepro-render-1792851949595-3255380.log` — `freeze-renderer.test.ts`: pass in 7.2s.
- `check fixrepro-parity: 0 implementation/check-fixrepro-parity-1792851956646-3260211.log` — `variant-parity-shared-browser.test.ts`: pass in 5.2s.

All narrow reproducing commands are green; no repair needed on the product. The rejected-run failures are consistent with parallel-run contention (operator confirmed host load ~86 on 32 cores from simultaneous full suites; the same timeouts recur across heads and base). Operator serialized full-suite runs: this leaf's whole-recorded-command rerun is queued third under the watch (after undersized-photo-hold and cover-image-sizes); the in-flight rerun `f0432bb0` was stopped by instruction, not a red result.

Pending at pass interrupt: rerun of the recorded verify command on `e890806a8`, then `akrogon verify` (cheap checks receipt) and report finalization.

## 2026-10-24 check.fix — resumed (watch GO, serialized slot)

Refresh before rerun: `origin/main` moved to `2e5311f9` (`chore(issues): drop emdash-live-adoption chart and G7b emdash-forms`, issues-only). Rebased clean; base now `2e5311f9`, head `10f5f098c` (prior reviewed/rejected base `aed2348e2`, rejected head `e890806a8`; the three leaf commits replay unchanged).

First stop of my verify by the watch (run `f0432bb0`) is not a red result; it produced no log.

Recorded-command rerun on `10f5f098c`: `check verify: 1 implementation/check-verify-1792854892393-2844948.log` — red. Failures: 11 hooks:selftest timeouts/hook timeouts (incl. `recorded skill source replays` 30s clone timeout, `a failing second prepareRun` 197s vs 120s limit), `freeze-renderer` 150s vs 120s, `ahrefs-env-runner` 5s timeouts, `emdash-kit` hook timeout, `variant-review` probe failures `A blepsis browser is already running`, `script-execution-gate` `browser_launch_failed`. None of these paths is in the leaf diff.

Causality judgment: no cause in the leaf diff (`git diff 2e5311f9…10f5f098c` touches only the six skill files and two docs). The failures are cross-suite contention: my run overlapped another leaf's full verify (`verify-1637846a-*`, a detached verify worktree observed running from ~16:35 through my run's whole window) — the blepsis singleton conflicts and browser launch failures require a second concurrent browser-owning suite — plus the undersized-photo-hold verify earlier in the window. Host load stayed ~56–79 on 32 cores.

Next per protocol: one retry of the same recorded command through `akrogon run-check` is the permitted step, but it is a full suite and therefore gated on the watch's serialization — a fresh GO on a host with no other full suite running.

## 2026-10-24 check.fix — green rerun under host-wide serialization

Refresh before retry: `origin/main` moved to `5da0bfe6` (`config: mark the full suite so it runs one at a time host-wide`). Rebased clean; base now `5da0bfe6`, head `36a31caad` (prior base `2e5311f9`, prior head `10f5f098c`; leaf commits replay unchanged again).

- `akrogon verify` on `36a31caad`: `verify leaf 36a31caadc7146c77beea92dd2b5ddcc9a45b803: green`, `check verify cheap: 0 implementation/check-cheap-1792860492912-197553.log` (~4 min wall).
- Recorded-command retry on `36a31caad`, run under the new host-wide full-suite queue: `check verify: 0 implementation/check-verify-1792861094309-220828.log` — `framework:verify:core` green in 562.9s, every lane 0 fail. Confirms the two prior reds were contention artifacts; no product defect in the leaf.

Rejected-run record: command `akrogon run-check --name 'verify' -- sh -c 'flock … bun install … && akrogon guard own-modules && sh -c 'bun run framework:verify''`, rejected head `e890806a8` on base `aed2348e2`, failing output = hooks/render/parity timeouts and the runParity status-11 crash (logs `check-verify-1792850518943-1139946.log`, `check-verify-1792851090110-1556981.log`). Narrow repros of all six failing units were green on the rejected head (previous section). This pass contributes no repair commit; the two queued reds and this green constitute the red→green rerun evidence for the recorded command on the current rebased head.

## Known limitations

- None outstanding; every done-criterion proof ran green on the committed head.
