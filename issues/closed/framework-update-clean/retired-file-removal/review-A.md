# Review A: retired-file-removal

Base: `e5c0d452d` — Reviewed head: `73109e718` (tests `e81701704`, product `9a0a161be`, trailer-only `73109e718`).

## Scope checked

- `run-factory-update.ts` diff: candidate computation in `runUpdateWithGenesis`, candidate loop in `planUpdate`, `unresolvedRetired` field, `unresolved-retired:` preview lines.
- Callers: `ownedPaths`/`loadReleaseTrees` imported by `.claude/hooks/infrastructure/default-browser-policy.ts` are unchanged; `planUpdate` has no outside callers; `UpdatePlan` extension is additive.
- Fixtures: flip of `markerless-pre-adoption-untouched`, new `retired-leftover`/`retired-unresolved`, runner migrations per plan D8, expectation corrections in `consumer-path`/`ownership-files`/`root-check`/`transition-five`.
- SKILL.md `--check` bullet updated; no `AREA.md` in the diff (AREA check not applicable). No other doc describes preview lines.

## Semantics verified against the criteria

- Candidate = HEAD-tracked, `!owned`, `!isProtected`. `owned` implies non-incoming and non-protected, matching design 1.1 exactly; installed-owned paths keep the `n===undefined && i!==undefined` rule (criterion 6 intact).
- Removal only on exact path+mode+blob tuple match; unmatched kept + previewed (criteria 1, 3).
- `refuseWorktreeClashes` already refuses dirty op paths; dirty matched candidate stops exit 1 pre-write, dirty unmatched kept (criterion 4 + the design clarification).
- Same-release rerun: planned `remove` op defeats the no-op exit; rerun after removal no-ops (criterion 2). Proven: `retired-leftover-final` green.
- `--check` prints `remove:` + `unresolved-retired:` before any write, exit 0, tree unchanged (criterion 7).
- Stamped runs walk only when candidates ∪ differing paths is nonempty; markerless semantics preserved (all 49 fixtures green).
- Preview placement (`unresolved-retired:` after `local-edit:`, before `shared:`) is deterministic; `root-check` case C's exact-output `want` pins it.
- Fail-before evidence: three intended reds recorded in `plan.md`; greens on head: `check retired-leftover-final: 0`, `check retired-unresolved-final: 0`, `check pre-adoption-flip-final: 0`, `check factory-update-final: 0` (49/49), `verify leaf 9a0a161be: green`.
- Report evidence is complete and current: every criterion proof ran on the committed head; the trailer commit changed no content.

## Findings

### Nits

- N1: `runUpdateWithGenesis` builds `blobCache` (one `git cat-file blob` per distinct walked blob) whenever the walk runs, then only reads it inside `installedTree === null`. On stamped runs with candidates the cache loop is pure waste. Deferred: bounded by walked tuples (~one spawn per candidate path), measured walk cost ~13ms end-to-end on a 2-release chain. Promotes to Fix if a real consumer reports slow stamped updates with many candidates.
- N2: `ownedPaths` is computed twice per run (once for `retiredCandidates`, once inside `planUpdate`). Cost is two Set passes over three maps; extracting a shared result would merge planner and orchestrator state for no behavioral gain. Deferred: cosmetic.

### Fixes

None.

## Verdict

`ready` — every done-criterion has a green, current, criterion-level proof; behavior matches the locked design; the only deltas are cosmetic.
