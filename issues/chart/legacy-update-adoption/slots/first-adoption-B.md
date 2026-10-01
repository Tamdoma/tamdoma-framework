# First adoption · B

**D1: Keep published-release provenance.** Recommend producer-published legacy snapshots for verifiable pre-genesis framework versions, delivered behind one final adoption-release tip. Do not trust raw main merely because more tuples match. Automatic adoption is conditional on exact shipped tuples and a reachable transition entrypoint. The evidence does not support promising it for every old generation.

## Read-only measurements

**F1:** Pinned framework main `1e3356b7`, release `f99e03f3`, genesis `b8026b2b`. Counts below cover differing HEAD path/mode/blob tuples at incoming ordinary owned paths. They exclude the six shared roots and protected paths, following `run-factory-update.ts:239,306,724` and `root-files.ts:14`. They are provenance measurements, not successful updater runs.

Exact roots: `/home/ivan/Work/mutual/{Arimed,flexadur}` and `/home/ivan/Work/personal/MDConsultingNY/{360Wellness,corporate-site,north-fork-radiance,clinique-la-roya,SafiraMD}`.

| Consumer / measured HEAD | Differing | Release matches | Main first-parent matches | Unmatched in both |
|---|---:|---:|---:|---:|
| Arimed `98b4add5` | 419 | 7 | 396 | 23 |
| flexadur `6728ca8c` | 806 | 42 | 805 | 1 |
| 360Wellness `6844aefd` | 253 | 3 | 71 | 182 |
| corporate-site `d25faddd` | 827 | 45 | 827 | 0 |
| north-fork-radiance `d500d823` | 746 | 439 | 741 | 5 |
| SafiraMD `d75345ef` | 351 | 4 | 109 | 242 |
| clinique-la-roya `b4f6faef` | 736 | 441 | 659 | 77 |
| Stopsol `3bef508e` | 746 | 439 | 723 | 23 |

**F2:** All six currently legacy consumers target **main**, not release. Clinique now has marker `38c8e3a8` (`clinique-la-roya/.claude/installed-release:1`). Its table row uses the last markerless first parent of update commit `c6572613`. Stopsol uses its reported pre-update tree, not migrated HEAD.

**F3:** Full recursive `ls-tree -r -z` walks took **0.73 s / 139 release snapshots** and **16.04 s / 3,654 main first-parent commits**, reading 103 MB and 2.17 GB respectively. Bounding main at genesis's main parent `11f7bf66` gives **13.52 s / 3,344 commits**, with identical main-match counts above. Its oldest available snapshot is compacted root `1b47c6a2`, dated 2026-04-20. February consumers therefore lack their earlier source history in this chain. These timings exclude fetch/unshallow, commit reads, blob loading and shared-root planning.

At the original Stopsol incoming `2ea28369`, the same comparison finds **711 differing ordinary tuples, 404 shipped matches, 307 distinct refusals**. Combined streams would show **614 lines**, because `printRefusalsAndExit` calls `failBoth` (`run-factory-update.ts:622-624,48-51`). This explains the reported number if both streams were counted.

## Options per generation

| Generation | Automatic route and cost |
|---|---|
| **G1: Plain main merge**, Arimed, flexadur, 360Wellness, SafiraMD | O1 becomes possible after their existing merge installs new code, but they never call the connector. O2 cannot fix that missing hook. Cost: a transition-entry solution or an explicitly narrower guarantee. Sources: `Arimed/.claude/skills/admin-fetchmerge/SKILL.md:24-31`, `360Wellness/.claude/skills/admin-fetchmerge/SKILL.md:24-26`, `SafiraMD/.claude/skills/admin-fetchmerge/SKILL.md:24-26`. |
| **G2: Factory wrapper, completed main merge**, corporate-site | Prefer O1: a post-merge forward could adopt the corresponding published release using equality. O2 adds unnecessary old-tuple recognition for this route. Cost: restore a reachable continuation and prove the invocation. Its wrapper next calls `run-delta-scan.ts`, absent in incoming. Source: `corporate-site/.claude/skills/admin-factory-update/SKILL.md:43-60`. |
| **G3: Paused main merge + two-SHA connector**, north-fork-radiance, historical Clinique and Stopsol | O1 leaves the measured refusals. Prefer O2 where source proof exists: select release, validate/abort only the captured main transaction, then recognize restored HEAD from published snapshots. Cost: shim contract plus provenance publication. Main incoming refuses before merge handling (`run-factory-update.ts:642-647`). Source: `north-fork-radiance/.claude/skills/admin-fetchmerge/SKILL.md:39-57`. |
| **G4: Paused release merge + connector**, framework generation `fe45d4f0` | Map the upstream SHA to incoming. Existing published history works only when all differing tuples were shipped. Pre-genesis copies still need published provenance. Cost: smallest adapter change plus a real transition fixture. Source: `fe45d4f0:.claude/skills/admin-fetchmerge/SKILL.md:36,55`. |

## Trusted-history choice

1. **O1: Existing releases only.** Lowest cost and already implemented. Every markerless table row still has refusals. Keep this for already shipped versions.
2. **O2: Publish verified legacy source snapshots. Recommended for pre-genesis support.** Build sanitized snapshots from independently verified canonical source commits, append them as first-parent ancestors of one final current adoption release, and publish only that final tip atomically. Preserve genesis and existing history. Consumers consume one release, not a two-release migration. Cost: producer work, bounded historical tree walks, and recovery of authoritative older archives. Current main alone cannot supply every unmatched tuple. Never publish consumer HEAD as proof of ownership.
3. **O3: Add raw main history to the runner.** Modest code cost but broader trust and incomplete coverage. Reject under locked Q37: main-only, never-published content must refuse (`issues/closed/update-ownership/file-ownership/design.md:10-11,90-97`; `markerless-main-only.fixtures.ts:55-67`).

**R1:** A published legacy snapshot does not solve G1's missing execution hook or G3's wrong incoming ref. **R2:** Unmatched tuples may be consumer edits, branch-only source versions or missing old history. Do not classify them as owned without independent publication evidence. **R3:** Retired files remain on first adoption, shared roots and dirty/clash checks can still stop it, and `--overwrite` must never clear ownership refusals (`file-ownership/design.md:88-100`).

Keep Q6's last-current-updater route and no bootstrap (`snapshot-updater/design.md:10`). Prove each claimed generation end to end before declaring universal adoption. The existing transition fixture uses a test-selected genesis and zero-argument forward calls (`transition-five.fixtures.ts:125,136-138`), so it provides no such proof.
