# Review A: blueprint-identity-progression

- Base: `a61f027e0`; reviewed head: `41c9d14f8` (commits `6ededdd21` tests, `41c9d14f8` fix).
- Verified: `akrogon verify` green at implement; criterion proof `check criterion-proof: 0 implementation/check-criterion-proof-1793228296240-2037348.log` (109 pass).
- Docs: no documented behavior changed — orchestrator docs describe advance-phase mechanics, not the compare rule. No `AREA.md` in the diff.

## Findings

### Fix 1 — stale seam fixture: `failed window supersedes its break once its units prove complete` red on head

- Realistic source: the leaf diff itself — `recordSupersededByRerun` now requires `typeof other.handoff.blueprint === 'string' && sameBlueprintIdentity(...)` per locked plan D2.
- Consequence today: `.claude/hooks/tests/residue-disposition-branches.test.ts` fails on the head; `hooks:selftest` (inside `framework:verify:core`, reached via `merge_checks`' `akrogon verify` at merge) would go red and block merge.
- Evidence: `check review-residue: 1 implementation/check-review-residue-1793228379340-2101136.log` — `close branch > failed window supersedes its break once its units prove complete` returns `triage hard-break exec-problem-2` instead of clearing it.
- Mechanism: `closeRefusals` in that file passes `PhaseRecord` literals whose `handoff` objects omit `blueprint` (`h/old.json`, `h/sup-new`). Under the old `===` compare `undefined === undefined` matched, so the h/new rerun superseded h/old's failure and `supersededWindows` cleared the break. Under D2 the absent field never matches, `recordSupersededByRerun` returns false, the break stays blocking. Production `decide()` can never build such an entry — `blueprintPhaseRecords` (D1) filters records to string blueprints — so the literal is inconsistent with the invariant the diff now guarantees.
- Repair: add `blueprint: 'residue'` to both seam literal handoffs (matching the `blueprint: 'residue'` the `h-sup-new` handoff file on disk already carries). `sameBlueprintIdentity('residue','residue')` short-circuits on `===`; no fixture package needed. No expectation changes; `Test-Change` trailer required on the commit citing this finding.
- Criterion hit: regression in existing suite caused by the leaf diff (blocking check on the merge path).

### Nits

- Nit 1 — `blueprintsMatch` also rejects equal non-string non-absent values (`null`/`null`, `42`/`42`) where the old `!==` compare matched. Reachable only through malformed handoff JSON (`parseHandoffFile` does not schema-validate); no realistic producer writes such handoffs today, and matching them was accidental. Promotion evidence: a real handoff file carrying a non-string blueprint that must match.
- Nit 2 — `entry.handoff.blueprint!` in the supersede compares relies on the D1 filter upstream; a future seam that bypasses `blueprintPhaseRecords` with a string candidate and absent entry blueprint crashes `ref.trim()`. Deferred: no reachable production path (all call sites pass filtered `records`), and the type assertion documents the invariant at the call site. Promotion evidence: a new call site feeding unfiltered `PhaseRecord`s into these functions.

## Verification of planned work

- Plan D1–D3 implemented verbatim; D4 exclusion held (no write-time normalization, `hook-state-checkpoint`/`posttool-core` untouched; the four compares in `hook-state-checkpoint` already used the helper).
- All 13 `blueprint-identity:` tests green on head; violation-shown reds recorded in `plan.md` match the observed logs (`v-select-any`, `v-sup-any`, `v-sup-absent`, `v-residue-drop`, `v-residue-defined`, `v-crash`).
- Seam sweep for the regression class: `phase-aware-residue`, `phase-close-obligations`, `residue-verdicts`, `manual-gate-entry`, `retirement-signals`, `foundation-split-acceptance`, `phase-advance-replays` — 88 pass, 0 fail (`check review-seams: 0 implementation/check-review-seams-1793228446028-2212321.log`).

## Verdict

`fix` — one Fix (fixture repair to match the diff's locked invariant).
