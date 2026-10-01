# first-adoption, slot A

Measured 2026-10-01, read-only. Framework origin/main 1e3356b7d, origin/release f99e03f3d. Script: the scratchpad `adoption-measure2.ts` (deleted after transfer). It compares each consumer HEAD tuple (path, mode, blob) on owned release paths against tuple sets built from first-parent history. Owned paths are the release tree minus `.spec/`, `issues/`, the marker and SHARED_ROOT_PATHS (`root-files.ts:14`).

## Walk cost (resolves Fog G2)
- Release first-parent to genesis b8026b2b: 139 commits, 10,274 tuples, 24 ms.
- Main first-parent full history: 3,654 commits (not ~4,400), 48,395 tuples, 113 ms, using one `git log --first-parent --diff-merges=first-parent --raw` pass plus the root tree.
- The runner's per-commit `ls-tree` loop (`run-factory-update.ts:520-545`) would be slower but stays bounded.

## History trim
- Framework main starts at `1b47c6a21 2026-04-20 chore: compact local history`. Older history is not published.
- A local bundle holds it: `/home/ivan/Work/infra/tamdoma/framework-pre-history-trim-20260420-092217.bundle`. It contains 596 first-parent commits from 2025-12-04 and 7,524 tuples.

## Six markerless consumers (clinique-la-roya now has a marker and is out)
| Consumer | Last commit | Differing owned | Release match | Main match | Pre-trim only | Unmatched |
|---|---|---|---|---|---|---|
| Arimed | 2026-04-16 | 419 | 7 | 396 | 23 | 0 |
| flexadur | 2026-06-22 | 806 | 42 | 805 | 0 | 1 |
| 360Wellness | 2026-02-12 | 253 | 3 | 71 | 182 | 0 |
| corporate-site | 2026-08-27 | 827 | 45 | 827 | 0 | 0 |
| north-fork-radiance | 2026-09-14 | 746 | 439 | 741 | 0 | 5 |
| SafiraMD | 2026-02-25 | 351 | 4 | 109 | 242 | 0 |

- All six fetchmerge skills merge `tamdomasource/main`, so every remaining local consumer belongs to the main generation. None is on the release-merging fe45d4f0 generation (Stopsol was, and it is already migrated).
- The 6 unmatched files are consumer commits that edited framework files:
  - flexadur `deploy-core.ts`: 36029c04 "feat(deploy): add Lens widget…"
  - north-fork-radiance: 5 skill and hook files in cf74a3d9 "north-fork-radiance: project init, intake data…"
  - Refusing them is correct ownership behavior.
- Stopsol's pre-update inventory (Fog G1) is superseded: Stopsol is migrated, and the six live consumers are measured directly.

## Options
- O1 (A recommends): trust main first-parent history walked live, plus one shipped manifest of the pre-trim-only tuples on release paths (1,827 tuples, about 150 KB). It is generated once from the bundle and kept only through the transition window.
  - All six consumers then match except their 6 real local edits.
  - Exact tuple matching stays, and the marker and `--overwrite` are untouched.
  - Q37 holds because the tuples ship inside a published release.
- O2: main history only. Four consumers adopt. 360Wellness and SafiraMD (Feb 2026) need the documented manual migration.
- O3: one shipped manifest for main plus pre-trim (16,364 tuples, about 1.5 MB). No live main walk and no dependency on main being fetched, at the cost of size.
- O4: no automatic adoption, with a documented manual migration. This reopens the Q6 no-bootstrap lock.

## Pitfalls
- A real local edit refuses with `unmatched-overlap`, and `--overwrite` does not clear it (`run-factory-update.ts:724`). The operator restores that file from release, or commits it elsewhere, before rerunning. The refusal message should say so.
- The main walk needs main fetched. The runner currently fetches only the ref it updates to, so the main generation's `tamdomasource` remote must also fetch `main`.
- The pre-trim bundle is a local file. Its manifest is generated once in the framework repo and committed. Consumers never read the bundle.
- The main generation hits `issues/` reserved refusal before paused-merge handling (`run-factory-update.ts:642-647`). That is the shim fork's question.
