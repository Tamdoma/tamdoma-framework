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

## Known limitations

- None outstanding; every done-criterion proof ran green on the committed head.
