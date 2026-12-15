# Removal set: which drop entries the updater removes, and by what authority

## Question

Q1. Which RELEASE_DROPS entries become framework-reserved dev roots that the updater removes from a consumer's HEAD in full (never-shipped files, shipped files with other bytes, and consumer additions alike), and what makes that removal safe?

- O1 Reserved roots by namespace: one self-contained constant beside run-factory-update.ts, spread into RELEASE_DROPS by release-build.ts, holding every literal drop that sits inside a framework namespace: `.claude/scoreboard`, `.claude/hooks/tests`, `.claude/test-growth`, every skill, workflow, workspace and `integrations` test dir, the workflow record and capture scripts, CONSUMER_EXCLUDED_RELS and the framework fixture and recording dirs of CONSUMER_EXCLUDED_DIRS. Out: `issues`, `learnings`, root `fix-A-report.md`, `.github/workflows/release-branch.yml`, the test glob. getting-started.md beside its `.spec` line (:67) states the reservation: files a consumer adds under these roots are removed by the next update. Cost: a docs line and one constant; later additions reserve retroactively.
- O2 O1 plus the two root files (`fix-A-report.md`, `.github/workflows/release-branch.yml`). Cost: both sit in consumer-writable places (repo root, .github) with names a consumer could reuse.
- O3 Exact identity attestation: release metadata lists the dropped files' path, mode and blob; the updater removes only exact matches. Cost: a second provenance store, metadata churn on every dev change, excluded names disclosed, and it misses consumer additions and edits under dev roots, which keep failing the typecheck.
- O4 All literal drops minus `issues` and `learnings`, no docs line. Cost: consumer files under the root-level entries removed without warning.

### Carries

- Locks: signposts 2a (fix at cause, fewest new parts), 3a (updater removes only release-defined dev paths after showing them in --check; no name guess on consumer files), 4a (small kept tests, in-memory or scratch runs).
- Chart Destination: issues/chart/update-dropped-paths/CHART.md `## Destination`.
- Map: slots/merged/map.md with its map-rebuttal section.

## Findings

- Merged notes and rebuttal: slots/merged/removal-set-notes-1.md (skipped batch, seat B). Map: slots/merged/map.md.
- B, measured in memory (e47a8577eb -> f8ffd00413 through the real planner): 37 silent and 9 of 10 unresolved leftovers fall inside O1's literals, no incoming file does, the exception is `.github/workflows/release-branch.yml`. Diagnostics: 6 with all leftovers, 0 with none; 0 with O1 applied is inferred (the workflow is outside tsconfig.hooks.json:16-29 inputs).
- B: only `integrations/tests` among integration dirs is framework-exclusive (integrations/_internal/registry.ts:11, package.json:89).
- B: marker case, an installed edited deletion yields remove plus local edit today (run-factory-update.ts:477-484, :1277-1284); reserved paths must apply without `--overwrite`.
- Release workflow: kept and listed as `unresolved-retired` (U:1218-1220). Its push trigger has no repository guard (release-branch.yml:3-5): different mechanism, Off route and seed-issue.
- No standing dissent.

## Charting proofs

- Pinned trees exist locally: `printf '%s\n' e47a8577eb f8ffd00413 cc876206c6 | git cat-file --batch-check='%(objectname) %(objecttype)'` (corrected at leaf review 1, F9) in /home/ivan/Work/infra/tamdoma/framework, identity local git, 2026-12-14, result `commit` for each, cleanup none, limits: proves the leaf's recorded run can read both trees, nothing about the plan.
- Clean release control (B, map batch, 2026-12-14): TypeScript no-emit over `f8ffd00413` files with tsconfig.hooks.json inputs and installed dependencies reported 0 diagnostics; release plus all 47 leftovers 6; release plus the 37 silent 1. Planner replayed in memory with `planUpdate` on the pinned trees. Identity local, cleanup none (in memory). Limits: no install or checkout simulated; the O1 survivor set (release plus `.github/workflows/release-branch.yml`) was inferred, not run; the exact replay script was not kept.

## Taken

A's pick under Full autopilot, 2026-12-14T18:47:15Z, not operator words: O1, decided by signposts 3a (the drop list as the framework's definition of dev-only, removal shown in --check, no name guess on consumer files) and 2a (fewest new parts).

Shape: one self-contained constant beside run-factory-update.ts listing the reserved literals (directories matched at a slash boundary, scripts exactly): `.claude/scoreboard`, `.claude/hooks/tests`, `.claude/test-growth`, the skill, workflow, workspace and `integrations/tests` test dirs, the workflow record and capture scripts, CONSUMER_EXCLUDED_RELS and the framework fixture and recording dirs of CONSUMER_EXCLUDED_DIRS. release-build.ts spreads it into RELEASE_DROPS. run-factory-update.ts never imports release-build.ts or consumer-exclusions.ts. The planner removes every tracked HEAD path under a reserved literal that is absent from incoming, once, outside the shipped set, without `--overwrite` and with no local-edit stop, keeping staged, dirty and clash refusals. getting-started.md beside :67 states that these paths are framework-reserved and that files a consumer adds there are removed by the next update. Out of the set: `issues`, `learnings`, `fix-A-report.md`, `.github/workflows/release-branch.yml`, the test glob; they keep today's behaviour.

Rejected: O2 (root names a client can own, not needed for the outcome), O3 (second provenance store, keeps the additions that break the typecheck), O4 (root-file removal without notice).
