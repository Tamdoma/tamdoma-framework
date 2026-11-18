# Review A: satellite-command-set

Base `2f1ce72a0d4d544b6ef000ca03840a94aa4585e4`, reviewed head `ceb4afd6813051c0ff6e10a39a349a132f3dd791`. Diff: 3 files, +94/−50 (`git diff 2f1ce72a0d..HEAD` read whole).

## Criterion check

- C1 — `check blueprint-rebased: 0` (log `implementation/check-blueprint-rebased-1795007813415-2438554.log`, 18 result lines): `admin-satellite-skills` public list holds `admin-satellite-republish` among 12; `operator-header-parity` lists 12 primary aliases incl. `satellite-republish`, `missing=`/`extra=` empty. Hand lists gone from the diff. Proven.
- C2 — break (a) `check break-new-skill: 1`: `missing=satellite-planbreak` and the synthetic skill entered `public=`; break (b) `check break-header-only: 1`: `extra=satellite-headeronly`; restore confirmed by `check blueprint-restored: 0`. Breaks ran on `61b8775969`, identical file content to `f5a4b1e1e5` (rebase changed hashes only; no input to these runs differed). Proven.
- C3 — LESSONS.md line gone (verified in diff); `Applied 2026-11-18 by f5a4b1e1e5: the blueprint test derives satellite commands from skill front matter` appended, hash resolves to the leaf's rebased test commit. The lesson's mechanism (a copy of the command set in the test) is removed — a new skill can no longer be missed by a list that does not exist. Retire accepted.

## Contract check

- Derived set: `readdirSync` + `extractFrontmatter` + `user-invocable === true` matches the locked definition; the decommission worker is excluded by its absent flag. `admin-satellite-skills` keeps `name === folder` and names malformed/missing files — plan's D2 widening over all `admin-satellite-*` folders, consistent with the design's exclusion of a silent skip.
- Parity: private `operatorCommands` judged only through the rendered nav; `extra=`/`missing=` fail by command name in both directions; `unresolved=`/`ambiguous=` fail by skill name. Registry row 4 keeps its name and now consumes the same Result (`!headerParity.pass`), preserving the row contract with the stronger two-way rendered check the design names.
- `discoverability` still proves each primary alias resolves through `getSkillByName`; help-file assertion correctly dropped (design exclusion).
- No model-choice step, no live/paid operation, no AREA.md in the diff, no test-file-path-rule match (basename has no `.test.`/`fixture`/`spec` segment) → `Test-Change` trailer correctly absent.
- Docs: no documented behavior changed outside the two learnings files.

## Findings

- N1 (Nit): `run()` calls `satelliteSkills()` twice — once filtered for `publicSkills`, once whole for `validateSkills` — a second 13-file readdir+parse per run. No correctness impact today (≈13 small reads, milliseconds); promotion evidence would be a measurable run cost or a second caller needing a shared snapshot.
- N2 (Nit): `unresolved=` in `operator-header-parity` means "public skill has zero `satellite-*` aliases" while the same label in `discoverability` means "primary alias failed registry resolution"; the two meanings are close enough to confuse a reader of a future FAIL line. Cosmetic only.

Verdict: **nits**.
