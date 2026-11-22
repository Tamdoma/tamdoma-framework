---
phase: check.review
slot: A
status: complete
verdict: ready
base: 008cc396383522df9389de72bd87e676183e1326
head: e2d7f119c3
---

# Review A: checker-command

## Scope

Judged the full `008cc39638..e2d7f119c` diff (checker, fixture runner,
`coverage.md`, `mixed-cohort`/`offer-census` fixtures) against plan
D1–D7, the brief done-criterion and design signposts 2a/4a/5a/6a.
Buffalo repo untouched (signpost 6a holds).

## Contract traces

- D1: per-unit `context_paths` scan picks the first existing `.json`
  parsing to `sections`/`contentArea.sections` — `meta-lookup.json`
  cannot match; key-present-without-composition halts `INVALID_INPUT`;
  key-absent falls back to `--composition`. Matches plan verbatim.
- D2: `unit-outcomes.json` resolves beside `dirname(--manifest)` —
  confirmed against `unit-outcomes.ts:3` (`<manifest-dir>/unit-outcomes.json`)
  and `batch-lane.ts` contract; website manifests at `output_path`,
  offer manifests under `.spec`, both beside their assignments file
  (compute-content-batch-assignments.md:106,268). `log_path` runs through
  `resolveRepoPathField`, the outcome writer's own convention.
- D3: `loadCensus` signature `{manifest:{units},secondaryUnitIds}`
  verified at family-membership.ts:243-259; unit `path` is the census
  filename joined under `--writer`; legal-page ids flow to
  `secondaryUnits`. Census errors halt `INVALID_INPUT`.
- `--secondary` is mandatory-safe: composition-validator.md:102 requires
  `_secondary-units.txt` written every run, so coverage.md's
  unconditional `--secondary` flag is satisfiable.
- `parseLogFacts().units` always defined (`parseUnitsFact` returns `[]`
  on absent). `readJson` halts on malformed outcomes file.

## Verification evidence

- `check checker-command-final: 0`
  (`implementation/check-checker-command-final-1795247330709-1604975.log`)
  — whole suite green including `mixed-cohort` and `offer-census`.
- `check checker-command-red-final: 1`
  (`implementation/check-checker-command-red-final-1795247129503-1565887.log`)
  — pre-fix halts reproduced (`missing --composition`,
  `missing --writer-manifest`).
- `akrogon verify` green at `89669c7abb`; re-verified green at the
  citation-only head via phase move.
- Seat spot-check: manual rerun of the `output-missing-media` run
  emitted exactly `services-sanitation missing-unit
  log:no-outcome-record` + `services-plumbing gallery unresolved-ref`,
  matching `expectIncludes`/`expectCount: 2`.

## Findings

None. The stated command's every flag binds a declared input; the
checker resolves compositions from `context_paths` and logs from the
outcome store; census mode replaces the writer manifest on offer runs.
Every existing fixture (manifests without `context_paths`, explicit
`--log`) stays green through the fallback arms.

Nits (informational, non-blocking): fixture writer image refs use the
published `/public/` form while data entries use `/media/` — the gap
lands as non-blocking `unbound-unit` EVIDENCE lines only; and
`--secondary` passed alongside `--landing-census` is silently ignored
(documented "replaces" wording covers the reading).

## Verdict

`ready` — no Fixes.
