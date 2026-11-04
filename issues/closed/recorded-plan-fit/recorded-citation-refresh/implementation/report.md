# Implementation report: recorded-citation-refresh

Base: `ce0774c7fc` (origin/main at refresh; branch was already current — no rebase moved). Head after check.fix: `09e8080376`.

Prior reviewed head: `6e5c22aff` on the same base.

## check.fix repairs (2026-11-02)

B's review returned `fix` with two repaired items (A/F1 frozen validation in `9524d04da7`, B/F2 docs route in `cc29a1831e`, plus B's reproduction test `65bad7499e`) and one Handed-to-A item: B/F1, the verdict config axes compared against `seedHash` while `dilutor-fit`/`topic-facts` freezes stamp `config_sha256` from the live config bytes — a post-edit refreeze could never clear `STALE config` under the seed comparator.

- `8fabe8b585` (test, B's permitted case): `pool-parity.test.ts`'s non-identity-edit case now asserts the post-edit `STALE config`, the recorded append, and the refit settling the check. Shown red on the pre-fix head: `check fix-a-drift-red: 1` — `OK 1 files pass`, the drift hidden (`implementation/check-fix-a-drift-red-1793659303398-1691018.log`). `Test-Change` trailer cites review-B's handoff.
- `09e8080376` (product): `evidenceVerdict` and `factsVerdict` compare `configHash`/`bound.binding.config_sha256` (the live, producer-stamped hash) again; `seedHash` still seeds only the draw and its needs. Green: `check fix-a-drift-green: 0` (`implementation/check-fix-a-drift-green-1793659311989-1691411.log`); full suite `check fix-a-provider-full: 0`, 100 tests (`implementation/check-fix-a-provider-full-1793659316941-1691506.log`).

No Nits were handed over; A/N1 stands unchanged, A/N2 was removed by B's frozen-validation repair.

## Changed files and reasons

- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (worker U2, cherry-picked `6924fb72e2`):
  - `isPlanRecorded(preLedger)` evaluated once in `main` after the ledger read; `planSites`/`expectedFiles` compute only on the unplanned path (D1).
  - `runRecordedCheck`: `readPoolFile` + `checkPoolFile('FROZEN_POOLS_INVALID')` + `assertPoolsSmellClean` on `citations.json` only, then `parityGate` mode `check`; success prints `OK 1 files pass`; no EMPTY branch (D2).
  - `parityGate` `cycles.length > 0` early return deleted (D3). The verdicts' `config` axes compare against `seedHash` (the ledger's recorded `config_hash`), matching `network-plan.ts`'s `assertFitCurrent({configHash: seedHash})`; comparing the live hash would make the pools check disagree with the plan's own gate whenever config drifts post-init. Effect on unplanned ledgered networks: an evidence/facts artifact bound under the ledger seed stays bound when the live config drifts — the same bound the plan gate computes; live-hash behavior is unchanged pre-init (no ledger → seedHash is the live hash).
  - `citationsPoolFile(outputDir, citations)` extracted; `buildFiles` and `runRecordedBuild` share it (D4).
  - `runRecordedBuild`: same `readJsonFile`/`validateObservations`/`network_id`/`checkObservationsNonEmpty` preamble; frozen `citations.json` read via `readPoolFile`; filter to URLs absent case-insensitively before `assertCitationsAccepted` (duplicates are skipped, never probe-gated); merged `{citations, sources (deduped), item_sources}` validated by `checkPoolFile('POOLS_SCHEMA_INVALID')` + `assertPoolsSmellClean`; atomic tmp+rename write of `citations.json` only; zero fresh URLs prints `citations.json unchanged: no new citations` and writes nothing (D5).
  - `main` catch gains the `HALT:`-prefixed Error clause from `dilutor-fit.ts` so `recordedFitSites` sitemap halts exit 1 with a halt line instead of crashing (D6).
- `.claude/skills/arch-discover-providers/test/pool-parity.test.ts` + `test/fit-helpers.ts` (tests committed at plan time, `d24a16bd20`): four recorded cases + `writeEligibilityOnly`.
- `.claude/skills/arch-discover-providers/test/pool-parity.test.ts` (`6e5c22aff`, A's one-expectation correction): `'an update --check after a non-identity edit still sizes pools from the ledger seed'` gains a post-`runPlan` `writeAllEligible`. Its evidence was frozen pre-plan and bound to the drawn preview; the recorded gate binds the recorded sitemap set, so `STALE pages` is the correct verdict — recorded-fit-pages design states a pre-plan freeze goes `STALE pages` and the recorded refit repairs it. The reseed performs that refit; the drifted-config ledger-seed signal is unchanged. `Test-Change` trailer cites the reason.
- Docs (worker U3, cherry-picked `a6b475df0b`, D9): `SKILL.md` (subroutine-table use-when + Process steps 2/4), `subroutines/discovery/search-pools-citations.md` (new Recorded network block), `subroutines/finalize/build-pools-file.md` (recorded readings for check exit-1 and build), `kit/quickref.md` (flow line), `.claude/workspaces/seo/satellite-network/runbook.md` (`rebalance_dilutors` widen order; `predeploy_dilutor_swap` `PREDEPLOY_NO_CANDIDATES` remedy order: citations → `finalize/dilutor-fit` → `finalize/topic-facts` → rerun).

## Commands and results

- `akrogon run-check --name recorded-tests-red -- bun test --isolate ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts -t 'recorded'` → `check recorded-tests-red: 1` — plan-time red proofs, four new tests failing for the stated reasons (`implementation/check-recorded-tests-red-1793657929629-1641544.log`).
- Worker U2: `akrogon run-check --name build-pools-recorded -- bun test --isolate ./.claude/skills/arch-discover-providers/test/` → `check build-pools-recorded: 1` — 98/99 green; the one fail was the pre-plan-seeded expectation corrected above (`implementation/check-build-pools-recorded-1793658409179-1650102.log`). Worker also ran `framework:verify:cheap` → `check framework-verify-cheap: 0` (`implementation/check-framework-verify-cheap-1793658546564-1652278.log`).
- Worker U3: `bun test --isolate ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` → 35/0 in its worktree.
- `akrogon run-check --name pool-parity-full -- bun test --isolate ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts` → `check pool-parity-full: 0` — 11/11 green on head `6e5c22aff` including the corrected case (`implementation/check-pool-parity-full-1793658657598-1667833.log`).
- `akrogon run-check --name provider-discovery-full -- bun test --isolate ./.claude/skills/arch-discover-providers/test/` → `check provider-discovery-full: 0` — 99/99 green on `6e5c22aff` (`implementation/check-provider-discovery-full-1793658673142-1668273.log`).
- `akrogon verify` on `6e5c22aff` → `verify leaf 6e5c22aff784c2170cc525dc4d8b788f5d8c4f83: green` (covers `framework:verify:cheap`, the blocking check the plan names).

## Criterion proofs

- C1: `'a recorded network with undersized frozen pools passes --check on citations and evidence'` — green; red-on-main output `HALT: FROZEN_POOLS_INVALID: qa-questions.json: size 0 below need 38` (the reported failure).
- C2+C4: `'a recorded build appends only new citations, then --check names fit then facts'` — green; proves case-insensitive dedupe, byte-identical `pools/`/peer artifacts, single-file write, then exit-4 `STALE citations` (fit) → eligibility-only reseed → exit-4 `STALE citations` (facts) → 0.
- C3: `'a recorded build gates probes on new urls only and writes nothing on reject'` — green; `POOLS_SOURCE_REJECTED` names only the new URL, frozen-bad-probe duplicate skipped, `citations.json` bytes unchanged on halt.
- C5: `'a recorded network under an open cycle reports the fit verdict and appends citations without touching pools or peers'` — green; `STALE citations` then `MISSING dilutor-eligibility.json` under an open cycle where the old early return printed 0.
- C6: all five pre-existing unplanned `pool-parity.test.ts` cases and `build-pools.test.ts` (35 tests) green — unplanned check/build, size needs and redraw unchanged.
- C7: doc diffs in `a6b475df0b` — five files state the recorded refresh order; review judges the wording.

## Wall time

- Provider-discovery suite (~3s), pool-parity file (~2s), `akrogon verify` (~14m wall, green). Worker U2 lane ~9m, worker U3 lane ~6m, run concurrently in one wave.

## Known limitations

- `dilutor-fit.ts --check` still compares its config axis against the live hash (its own contract, unchanged); `build-pools --check` now agrees with `network-plan`'s gate (`seedHash`). Recorded paths bind through `boundFitInput`/`boundFactsInput`, which are untouched.
- The `cycles` early return's removal means an unplanned ledgered network with a stale artifact now gets `STALE`/`MISSING` where it got 0 — this is the criterion-5 contract; unplanned non-cycle behavior is unchanged.

## Unverified criteria

None.
