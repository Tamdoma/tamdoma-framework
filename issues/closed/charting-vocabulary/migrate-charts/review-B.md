# Review B: migrate-charts

Base: `1b0334310` (origin/main before the leaf). Reviewed head: `03ebe7b09`, which is now origin/main itself — the leaf was pushed directly to main per the operator-step path, so the branch diff vs target is empty and this review inspects the commit content.

## Criteria verification

1. `find issues/chart issues/closed -type d -name decisions` → 0 results. All 12 folders renamed to `forks/` (66 files, rename-only diffs R096–R099).
2. `grep -rlE "^## (Decisions So Far|Open Decisions|Not Yet Specified|Out Of Scope|Resolution)" issues/chart issues/closed/*/chart` → 0 results.
3. Replicated the command's counter logic on the migrated tree: taken counts 5/5, 4/4, 6/6, 8/8, 1/1, 4/4, 7/7, 7/7 — all match the D1 snapshot including the sanctioned `handoff-contract-gaps` drift (0/0→6/6 from forks added on main). Fog: all 0 — `handoff-contract-gaps` fog went 1→0 because main rewrote that section to a non-bullet line pre-rebase (kept verbatim under the new heading); `- None.` bullets are excluded by the command's `none|nothing` filter. `route-source.md` counts via its plain `## Taken`; `## Taken (partial)` correctly does not match `/^## Taken\s*\n\s*\S/` but the file is counted anyway.
4. Filtered diff: every changed line is a `## ` heading or `](decisions/`→`](forks/` link; all 78 paths under `issues/chart/` or `issues/closed/*/chart/`. No `](decisions/` links remain in any chart file (remaining hits are the leaf's own plan/brief/report artifacts, correctly untouched).

## Checks

- `bun run hooks:selftest` — 1328 pass, 0 fail (B, pre-push).
- `AKROGON_BASE=d873a5e8b bun run hooks:parity && bun run contracts:verify` — green (worker).

## Observations (not findings)

- Bare `decisions/` prose references remain in CHART.md bodies, fork bodies, slots and INTAKE.md — dead pointers, but explicitly sanctioned by the locked design ("bodies otherwise byte-identical"; literal interface names only `](decisions/` links).
- `issues/chart/legacy-lifecycle-residue/` migrated on main while its issue folder no longer exists; the operator's staged deletion of the old paths in the registered checkout needs re-staging against `forks/` paths or dropping.
- Review ran post-merge: `requireCodeOnly` makes an `issues/`-only leaf unreviewable pre-merge. Process limitation, recorded in the report.

## Verdict: ready
