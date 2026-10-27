# Review A: output-dir-identity

Base `472a63ed`, reviewed head `4dbf4a2d` (2 commits: `658fba19f` tests red-first, `4dbf4a2d` fix). Diff inspected in full: 4 files, +340/−21.

## Evidence

- Plan D1–D9 all landed as written: `resolveOutputDir` + `normalizeOutputDirKey` in `unit-outcomes.ts`; `batch-lane.ts resolveOutdir` delegates (rule deleted); `outdirRel` trailing-`/` collapse at both derivation sites; `requestIdFor` hashes the normalized string key only; `unitPathOf`, `resolveDeclaredPath` and the log-output rebase collapse `/` runs before comparing; dead `resolvePath(outputDir)` host branch dropped; `batch-size-fit.ts` and `check-gate-run-receipts.ts` untouched per D6/D9.
- All 6 done-criteria green on the reviewed head: `check criteria-all: 0` (`implementation/check-criteria-all-1792918650026-62593.log`, 27 tests) and `check batch-adjacent: 0` (`implementation/check-batch-adjacent-1792918665257-63222.log`, 135 tests). Red proofs before product code are kept (`check-c1-c2-c4-c6-cli-1792918557808-52124.log`, `check-c3-c5-c6-reader-1792918560748-52846.log`).
- `akrogon verify` green on `4dbf4a2d` (receipt `check-cheap-1792918699862-67360.log`); every proof ran after the latest change to the tests it exercises.
- `Test-Change` trailers present on both commits for the two touched test paths, single-line, correctly citing the new-file proofs and the criterion-2 fixture repair.
- No documented `output_dir` behavior changed; `parallel.md`, SKILL.md frontmatter and schemas describe envelope fields only, nothing about slash handling — no doc affected, matching the plan checklist.
- Report records commands, criterion→proof mapping, base/head and limitations accurately; the criterion-2 fixture repair is disclosed in both commit and report.

## Findings

Verdict: **nits**.

### N1 — `//` collapse also widens host-absolute binding

`resolveDeclaredPath` and `unitPathOf` collapse `/` runs before the host-absolute check, so a declared `//home/…/file` now resolves to the host file when one exists; on the pre-fix head it fell to a repo-rooted (nonexistent) join. Source needed to promote: a real producer or manifest that declares `//<host-absolute>` — create's emitted `//` paths are always repo-rooted (`outdirRel` starts with a repo marker or `.temp`-style path, never `//`), so no live flow produces `//host` spellings. Deferred: the new behavior is exactly the leaf's own identity rule (`//x` must resolve like `/x`, and `/x` already bound host-if-exists on main), `resolveDeclaredArtifact` in `repo-paths` still diverges by keeping repo confinement for `//` spellings, and the consequence is a read-only hash of a host file. Promotes to a Fix if a producer or handoff is shown emitting `//<host path>`.

## Confirmation

- Criterion 5's legacy-handoff proof is realistic: the fixture handoff spells `work.items[].path` exactly as the pre-fix `create` emitted it (`outdirRel` ending in `/` joined to the unit path).
- Report's known limitations (old stores keyed by the un-normalized request id, third output_dir copy out of scope) match the diff and plan non-goals.
- No operator action, no env requirement, no failed check open.
