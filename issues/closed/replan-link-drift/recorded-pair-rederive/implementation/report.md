# Implementation report: recorded-pair-rederive

Serial-solo run (plan's single unit U1). Base `737a3c5c43`, head `e051323b1fcc`.

## Refresh

- `git fetch origin` + `git rebase origin/main`: branch already up to date on `737a3c5c43`; no movement. `AKROGON_BASE` confirmed `737a3c5c43215e3f69b9fd4c3aa648b274a91e44`.
- `bun install --frozen-lockfile --backend=copyfile` ran before the first check (2026-10-05 leaf-worktree lesson; the first planning run-check failed on missing `js-yaml`).

## Changed files

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — the `!updateRun && isPlanRecorded(ledger)` branch in pass 2 phase A now derives the pair through the identical call sequence the fresh path uses (`eligibility.get` → `preservedDilutors` fallback or `allocateEligibleDilutors` under `maySiteTakeUrl(dilutorTally, …)`, then `allocateSiteLinks`), loads the recorded pair through the existing loaders, and compares canonical documents with `generated_at` and every `verified_at` masked (new `maskPlanTimestamps` + `planPairEquals` helpers). Equal keeps the recorded objects and stages the recorded file bytes verbatim (`stagedLinkPlanBytes`/`stagedDilutorsBytes`); mismatch stages the derived pair. Existing `admitDilutorUrls` admits the surviving pair's URLs once per site in config order — positionally identical to a fresh run's tally (plan D3). Update-run branch, fit gate, appended pages, swaps, `checkDrift`, `preservedDilutors` untouched.
- `.claude/skills/arch-plan-satellite-network/SKILL.md` — one sentence on the rerun re-derive/keep/replace behavior in the `network-plan` paragraph (plan D6).
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — `recorded-pair-rederive` describe, criteria 1–4 (committed at planning).
- `.claude/skills/arch-discover-providers/test/pool-parity.test.ts` — criterion 5 case (committed at planning).

## Commits

- `f8040cb1d` test: criterion cases (planning pass).
- `9432d243d` test: criterion 4 snapshot moved after the fit reseed — wrong-expectation correction, real output `no final file is renamed before the halt: 00-network/dilutor-eligibility.json` (`Test-Change` trailer).
- `e051323b1` feat: derive-then-compare + SKILL.md line.

## Done-criteria proofs (all through `akrogon run-check`, all green on head `e051323b1`)

| Criterion | Command | Result |
|---|---|---|
| 1–4 | `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'recorded-pair-rederive'` | 4 pass — `check rederive-criteria-green2: 0 …/check-rederive-criteria-green2-1794154500040-3712915.log` |
| 5 | `bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts -t 'recorded-pair-rederive criterion 5'` | 1 pass — `check rederive-c5-green: 0 …/check-rederive-c5-green-1794154505480-3720559.log` |
| 6 (drift leg) | `bun test …/network-plan.test.ts -t 'PLAN_DRIFT'` | 3 pass — `check rederive-c6-drift: 0 …/check-rederive-c6-drift-1794154508370-3723475.log` |
| 6 (update leg) | `bun test …/dilutor-fit.test.ts -t 'criterion 5'` | 2 pass — `check rederive-c6-update: 0 …/check-rederive-c6-update-1794154511578-3725874.log` |

## Suites and checks

- `bun test ./.claude/skills/arch-plan-satellite-network/test/` — 233 pass, 0 fail (58s) — `check rederive-suite-network: 0 …/check-rederive-suite-network-1794154571522-3729663.log`
- `bun test ./.claude/skills/arch-discover-providers/test/` — 108 pass, 0 fail (7s) — `check rederive-suite-providers: 0 …/check-rederive-suite-providers-1794154580772-3785770.log`
- `bun run hooks:typecheck` — clean — `check rederive-typecheck: 0 …/check-rederive-typecheck-1794154586745-3794298.log`
- `checks.cheap` (configured `cheap`) — green — `check rederive-cheap: 0 …/check-rederive-cheap-1794154608470-3800640.log`
- `akrogon verify` on committed head `e051323b1` — `verify leaf e051323b1fcc9d18464105ec4163bd7896a441fd: green`

## Limitations

- A deployed cycle-free site whose pair would change still halts `PLAN_DRIFT` under `checkDrift` before the rewrite lands (unchanged guard; criteria 2/3 scenarios are pre-deploy).
- `stagedLinkPlanBytes`/`stagedDilutorsBytes` stage recorded bytes verbatim; the block is unreachable when emitted pages or swaps exist (update-run only), so no post-processing can diverge the staged bytes.
- No paid, live or model stage used; no grant-bound operation ran, so no count lines.

## Known reds

None. All run-checks exit 0; no known-red filing needed.
