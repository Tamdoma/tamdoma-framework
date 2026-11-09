# Review A: recorded-pair-rederive

Reviewed: base `737a3c5c43`, head `e051323b1f` (3 commits: tests, criterion-4 expectation fix, feature + SKILL.md). Diff read in full.

## Judgment against plan/design/brief

- **D1 derive-then-compare**: `derived()` is the fresh-path call sequence verbatim (same `eligibility.get`, `preservedDilutors` fallback, `allocateEligibleDilutors` under `maySiteTakeUrl(dilutorTally,…)`, `allocateSiteLinks` with the same placement/anchor/effective-target args). The recorded pair is loaded only after deriving — read for the compare/keep decision, never an allocation input or fallback. Matches design "literal behavior" and "never falls back".
- **D2 masked compare**: `maskPlanTimestamps` removes `generated_at`/`verified_at` at any depth, `stableJsonForHash` canonical string equality, array order kept. One shared verdict over both files; a mismatch in either replaces both — the "replaced together" requirement.
- **D3 tally**: `admitDilutorUrls(dilutorTally, siteId, dilutorsUrlSet(dilutors))` reads the surviving `dilutors` binding at the same position a fresh run admits — matches a fresh run's tally by induction over config order. Confirmed the staged `dilutors` object is the one admitted (no split representation).
- **D4 refusal semantics**: `allocateEligibleDilutors` throws inside the phase-A loop; renames happen only in phase B after every site stages; `runPlan`'s catch appends `failed`. Criterion 4's test observes `INSUFFICIENT_AUTHORITIES` + untouched `artifactBytes()` + no completed entry.
- **Keep-bytes-verbatim**: equality stages `readFileSync` bytes, so a non-canonical on-disk serialization also survives — a strict improvement over reserialization, matching "the recorded bytes stay".
- **D5 exclusions**: `updateRun` branch, fit gate, appended-page block, `applyDilutorSwaps`, `checkDrift`, `preservedDilutors` all untouched. `staged*Bytes` is set only inside the cycle-free recorded branch where `emitted`/`swaps` are empty, so post-processing cannot diverge the staged bytes — invariant holds.
- **Missing/invalid recorded pair**: loaders run inside the recorded branch with the same `ArtifactLoadStop` → halt-code mapping as before; behavior preserved.
- **Deployed cycle-free site**: a differing pair now surfaces through `checkDrift` as `PLAN_DRIFT` — consistent with "checkDrift keeps today's behavior", recorded as a plan limit.
- **Docs**: SKILL.md's new sentence accurately describes derive/mask/keep/replace. No other doc names this behavior — the plan's one-line doc scope holds.
- **Tests**: four new cases in `network-plan.test.ts`, one in `pool-parity.test.ts` reusing the `replan-fit-selection` fixture helpers. Every done-criterion has a catching test; criterion 6 maps to existing `PLAN_DRIFT` and `dilutor-fit` criterion-5a/5b tests, all green on head. Criterion 4's expectation fix (snapshot after the fit reseed) is a justified correction with the real output cited in its `Test-Change` trailer.
- **Report**: `implementation/report.md` records base/head, per-criterion commands with check-log citations, verify receipt `verify leaf e051323b1fcc9d18464105ec4163bd7896a441fd: green`. Claims match observed outputs.
- **Checks**: `checks.cheap` green (`check rederive-cheap: 0`); typecheck clean; `akrogon verify` green on head.
- **Grants/paid**: none used, none needed.

## AREA.md check

No `AREA.md` in the diff. Doc claim audit: the one SKILL.md sentence verified against the diff's actual behavior; no documented behavior changed beyond it.

## Findings

None at the Fix bar. Residual style nits not recorded: `planPairEquals`'s four-parameter signature; the link-plan masking also strips `verified_at` keys that type cannot hold (harmless, keeps the mask field set uniform).

## Verdict

ready
