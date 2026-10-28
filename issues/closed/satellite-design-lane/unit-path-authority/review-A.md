# review-A — unit-path-authority

Base: `8d960a461` (origin/main merge-base). Reviewed head: `d33babf79`.
Files changed: `unit-outcomes.ts` (+24/−22), `design-prep.ts` (+7/−5), `unit-path-authority.test.ts` (new, +458).

## Verification read

- Planned tests all run and green on head: `check upa-tests: 0` (`implementation/check-upa-tests-1793134018511-1503053.log`, post-rebase head) — 5/5 covering criteria 1–5, including the real `design-prep` subprocess, evaluator, tamper/restore and `advance-phase` e2e.
- `hooks:typecheck` green; `akrogon verify` green on `d33babf79`.
- Report honest: one `inconsistent` regression (`phase-advance-decisions` "no current phase is recorded") is suite-order blueprint-cache pollution, green standalone twice (`check-upa-retry-phase-advance` ×2); not filed as base red (a green retry exempts filing, per rule).
- `Test-Change:` trailer present on `0cf570914`, correctly sourced (worker U1's mismatch evidence — the fixture network id contains `decoy`, assert unsatisfiable). Other commits touch product files only; test file `e03bfa283` is a planning-era addition.
- Docs: `.claude/skills/AREA.md` (unit-outcomes description still accurate), `design-satellite-homepage/SKILL.md` (route table names fields, not spellings) — no documented behavior changed; one line recorded.

## Judged findings

None blocking. The diff does what Q1 locks: manifest unit is the sole identity authority; `path` joins under `resolveOutputDir`/absolute `output_dir` once; the absoluteness heuristic and item overlay are gone; `kindFor`/`familyEvidence`/`inputPathsOf` read `manifestUnit`; producer builds manifest and item `spec_path` from one expression. Old records stay dead through request identity — no migration, per Q1 correction.

Traced resolution parity for non-design-prep producers: `/`-leading `output_dir` keys hit `isAbsolute` → verbatim join (old code produced the same `/key/path` string); absolute dirs verbatim; relative/non-string keys via `resolveOutputDir` identical to old — only the resolution source changed, matching the criterion.

## Nits

- **N1 — `unitPathBody.includes('item')` is wording-brittle** (`unit-path-authority.test.ts` ~L457). Any future comment naming "item" inside `unitPathOf` breaks the test without a behavior change. Deferred: fails only on a cosmetic edit; the behavioral poison test beside it is the real guard. Promote to Fix if wording-coupled source asserts start failing in unrelated edits.
- **N2 — `isAbsolute(outputDir)` is an absoluteness check on `output_dir`** (`unit-outcomes.ts` ~L254). A strict reading of criterion 5 ("no code path decides a unit path's base from whether the string is absolute") could argue routing everything through `resolveOutputDir` is cleaner; the arm exists to preserve declared key spellings for `/`-leading and OS-absolute `output_dir` under `resolveDeclaredPath`. Deferred: it cannot decide the *unit* path's base differently (the join is unconditional), and removing it would change artifact key spellings for existing producers. Would be promoted only by a producer emitting an `output_dir` that resolves differently under the two arms — none exists (`/x` is repo-absolute under both).
- **N3 — T3's `live.disposition` assert is near-tautological** (`toBe(outcomes[0].disposition)`). It proves the store round-trips, not that the live record is complete — acceptable because the criterion pins staleness, not completeness, and a stronger `toBe('complete')` would fail on the pre-fix tree it intentionally doesn't model. Promote only if the case grows a completeness claim.

## Verdict

`nits` — implementation matches plan, criteria proven on head, no Fixes.

Evidence: this diff + `implementation/report.md` + cited check logs; live read of `unitPathOf`, `evaluateUnits`, `revisionsMatch`, `readOutcomes`, `unfinishedUnits`, `resolveOutputDir`, `resolveDeclaredPath`, both `renderManifest` call sites, `siteHandoff`/`planHandoff`.
