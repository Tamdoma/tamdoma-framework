# Implementation report: suite-lanes

Serial-solo implement (plan: one wave, one unit). Base `e928553897` (origin/main at refresh; upstream moved past the measured run's `0e1b6a481b` with sitemap/pagespeed commits touching nothing this leaf owns), initial head `1db4c3a86b` and first repair head `a668fcca4`. Land rebased onto `429efe7c9`. The merge-red repair was `25fa3c64d`. The current head is `5383461ec4` on base `b0014b809`.

## Changed files

- `package.json` (`f5879ea2a` → rebased `1db4c3a86b`):
  - `test:audit-satellite-network` is now the composition alias `bun run --sequential --no-exit-on-error test:audit-satellite-network:fixtures test:audit-satellite-network:unit` (the `test:cf-domain-purchase` pattern; keeps `missingNames` and the exactly-once checks green).
  - New `test:audit-satellite-network:fixtures` = the alias's old first `&&` segment verbatim (`run-fixtures.ts`).
  - New `test:audit-satellite-network:unit` = the alias's old second `&&` segment verbatim plus `--parallel=4`.
  - `framework:verify:core`: `test:audit-satellite-network` → the two halves in place; `test:sb-hero-first-paint` appended as direct member. Runner of `test:sb-hero-first-paint` (`node …/hero-first-paint/run.js`) unchanged, no pool.
  - `--parallel=4` added to `test:satellite-network-plan` and `test:homepage-design`; `--parallel=3` to `test:cf-workers-deploy` (spawns Wrangler). `a668fcca4` dropped the attempted EmDash flag because the Astro fixtures release their port probes before their servers bind. `25fa3c64d` restored the serial `test:satellite-network` runner after three cases timed out under merge load with four workers.
  - `framework:verify:rest-a..d` rebalances 127 members using the merge-run `Done in` values. `b443bd39e` restored `test:redirect-continuity` to rest-b to satisfy the existing merge check. Pins preserved: `test:emdash-kit` before `test:e2e:emdash-kit` (rest-a), `test:factory-update` before `test:factory-update-proofs` (rest-b), `test:variant-parity` not in rest-b, no new `framework:verify*` keys.
- `.claude/hooks/tests/verify-aliases.test.ts` (`b414f4edfa`, plan-pass commit, `Test-Change` trailer): new pin case asserting `:fixtures`, `:unit` and `test:sb-hero-first-paint` are direct core members and in no rest lane.

## Measured input (criterion 3 source)

Merge run `fb4aa0b6-37d1-4731-af5e-a8db68c2bc5d` from `issues/verify-runs.jsonl` — `bun run framework:verify` exit 0 on `0e1b6a481b` (deploy-core-waits, last of the five blocking leaves to land). Log read via `akrogon log issues/open/suite-regrowth/deploy-core-waits/implementation/check-verify-1795307095611-2375560.log`: `verify-stage framework:verify:cheap wall_time=22.9s`, `verify-stage framework:verify:core wall_time=541.7s`, run wall 567.7s → **run time outside the cheap and core stages ≈ 3.1s**.

## Done-criterion proof

**1. Halves pass solo; halves + hero-first-paint are direct core members.**

- `check impl-c1-audit-fixtures-solo: 0 implementation/check-impl-c1-audit-fixtures-solo-1795309533955-377370.log` — `bun run test:audit-satellite-network:fixtures`, 45.83s, green.
- `check impl-c2-audit-unit-flagged: 0 implementation/check-impl-c2-audit-unit-flagged-1795309194989-52569.log` — `bun run test:audit-satellite-network:unit`, 331 pass / 24 files, green.
- `check impl-c1-hero-first-paint-solo: 0 implementation/check-impl-c1-hero-first-paint-solo-1795309641563-399677.log` — `bun run test:sb-hero-first-paint`, ~1.8 min, green.
- Membership pin: `verify-aliases.test.ts` new case, red at plan (`check-plan-pins-red` exit 1, `Expected: 1 Received: 0`), green in the initial and final cheap runs below.

**2. Each `--parallel` script green solo and faster solo than before the flag** (all run in this worktree on the same test bodies, using Bun’s elapsed totals):

| script | before (serial) | after (`--parallel`) | kept |
|---|---|---|---|
| `test:satellite-network` | 321.55s (`impl-c2-satellite-network-baseline`) | 109.69s (`impl-c2-satellite-network-flagged`) | Dropped after merge red |
| `test:audit-satellite-network:unit` | 132.47s (`impl-c2-audit-unit-baseline`, unflagged body) | 111.43s (`impl-c2-audit-unit-flagged`) | `--parallel=4` |
| `test:satellite-network-plan` | 140.55s (`impl-c2-satellite-network-plan-baseline`) | 101.39s (`impl-c2-satellite-network-plan-flagged`) | `--parallel=4` |
| `test:homepage-design` | 88.41s (`impl-c2-homepage-design-baseline`) | 48.27s (`impl-c2-homepage-design-flagged`) | `--parallel=4` |
| `test:cf-workers-deploy` | 60.22s (`impl-c2-cf-workers-deploy-baseline-retry`; first attempt red at 376.31s, judged inconsistent — see below) | 36.03s (`impl-c2-cf-workers-deploy-flagged`) | `--parallel=3` |
| `test:emdash-kit` | 270.12s (`impl-c2-emdash-kit-baseline`) | 98.68s (`impl-c2-emdash-kit-flagged`) | Dropped in repair |

All four retained flags passed solo and improved on their serial timings.

**3. Longest core member/rest list before vs after, from the named merge run** (all inputs that log's `Done in` lines; `--parallel` scripts at serial `Done in`, audit:unit at bun-printed 147.36s, audit:fixtures at the 300.16−147.36=152.80s remainder):

- Before: `framework:verify:rest-b` was longest at **541.65s** (member sum 541.628s).
- After: rest-a 437.965s, rest-b **442.414s**, rest-c 437.964s and rest-d 433.511s. The largest non-rest member is `test:satellite-network` at 334.03s serial. Rest-b remains longest, **99.236s shorter** than the old longest lane. The restored redirect check contributes 4.45s to rest-b. The estimate uses the recorded serial times for EmDash and satellite-network, so removing their flags leaves the estimate unchanged.
- Run time outside cheap and core stages from that log: **3.1s** (567.7s wall − 22.9s cheap − 541.7s core).

**4. `bun run framework:verify:cheap` passes** including reach-exactly-once:

- `check impl-c4-cheap-early: 0 implementation/check-impl-c4-cheap-early-1795308969732-4112757.log` (pre-measure, on the new layout).
- `check impl-c4-cheap-final: 0 implementation/check-impl-c4-cheap-final-1795309668029-433869.log` (post-edit head).
- `akrogon verify` on head `1db4c3a86b`: **green** — `check cheap: 0 implementation/check-cheap-1795309737350-471961.log` (fresh-checkout run of the configured check).
- `akrogon verify` on repaired head `a668fcca4` passed the configured cheap check, including the new pin and reach-exactly-once checks. Receipt `deea4031-3da4-4240-a7d0-231efc62b3a1`. [Configured cheap log](check-cheap-1795310274699-844874.log).

**5. Parallel-only reds.** All flagged solo runs passed. Repair dropped `test:emdash-kit --parallel=3` after the flagged run confirmed that Astro startup cases from two files overlapped. Both select an available port and release it before their child starts, which lets one worker claim the other’s requested port. The repaired head ran `bun run test:emdash-kit` serially. All 145 cases passed in 173.53s. [Serial rerun](check-repair-b-emdash-serial-1795310234640-793333.log). The CF deploy failure occurred on the serial baseline and retried green at 60.22s.

## Merge red and repair

Merge run `427f0fca-0c3d-496b-8c41-b911ffe0565d` ran `bun run framework:verify` on base `429efe7c9ddb2856ab690b333aca3485d04ec0a6` and head `cf001880290ef4028961ae5b075cf78aba0367a8`. Cheap passed. Core failed on three satellite-network timeout cases and one unnamed EmDash teardown timeout in the cache-response file. The completed merge run for the exact base (`824ac09d-0acd-4a08-aaff-16e379e3d595`) passed those cases and the EmDash suite. [Rejected merge log](check-verify-1795311350328-1234104.log).

Repair `25fa3c64dc49d5801c8ab312b908e4955bd82daa` restores the base’s serial satellite-network command. The three failed cases passed with the serial runner in a targeted run. The cache-response file also passed all three cases and its cleanup when run alone. EmDash remains serial and starts in the same rest lane as on base. The retry under merge load will check whether removing the additional workers resolves both symptoms. [Satellite rerun](check-repair-b-satellite-timeouts-1795311463329-1727932.log), [EmDash rerun](check-repair-b-emdash-cache-cleanup-1795311493174-1727884.log).

`akrogon verify` passed on the repaired head with receipt `66e77a6f-3bb7-4710-b95a-1755b7b986e5`. [Configured cheap log](check-cheap-1795311541105-1774007.log).

The rebase onto `b0014b809` kept main’s `test:open-event-items` entry in cheap and preserved the leaf’s core layout. `akrogon verify` passed the configured cheap check on `5383461ec4`. Receipt `60a48909-19f5-4b09-97a0-4cf5363d0347`. [Rebased check log](check-cheap-1795312033688-2040605.log).

## Known-red / inconsistent record

- `impl-c2-cf-workers-deploy-baseline` exit 1, retried green same command (`impl-c2-cf-workers-deploy-baseline-retry`, 60.22s) → `inconsistent`. Cause pattern (shared-browser timeout cascade) matches the `capture-review` load flake already tracked in `akrogon flaky` per deploy-core-waits; not filed again since the retry is green and it predates the flag.

## Known limitations

- Criterion-3 arithmetic uses merge-run `Done in` values (loaded); solo serial times are lower, e.g. `test:cf-workers-deploy` 210.00s in the run vs 60.22s solo here.
- `--parallel` gains measured solo; behavior under a full core load is shown by this leaf's merge run.
- `test:sb-hero-first-paint` solo took ~1.8 min vs 141.49s in the merge run; no runner change, move only.

## Wall times

- Setup `bun install`: <1 min. Six serial baselines ≈ 17 min sequential. Six flagged runs ≈ 8.5 min. Cheap runs ≈ 0.4 min each. `akrogon verify` ≈ 4.5 min.
