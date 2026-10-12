# Brief: recording-consumers

## What
Every script that records real sessions or runs a live proof inside a consumer project under `.temp/proof-34b/<lane>` builds that consumer through the one existing builder (`createAcceptanceConsumer` in `.claude/workflow/scripts/lib/context-acceptance-consumer.ts`) and deletes the lane's consumer when the run ends, after its evidence is saved.
- The builder's archive excludes `issues/`.
- composition-spine capture.ts stops rsyncing into its consumer and uses the builder.
- Deletion, and any sweep of a crashed run's consumer, holds that lane's flock while deciding and removing.
- Lane paths stay as they are, so Claude's path-keyed trust in ~/.claude.json keeps working.
- The builder removes a partly built consumer itself while still holding the lane lock, when archive extraction or install fails (B).
- An abandoned-lane sweep (take each lane flock non-blocking; when it is free, delete that lane's consumer contents) runs at every builder start and on every run of `.claude/hooks/scripts/run-with-root-state-guard.ts` (B).
- Captures run from a committed HEAD: the builder refuses an uncommitted tree (`context-acceptance-consumer.ts:41,:173`), so composition-spine capture.ts loses its working-tree rsync and needs a commit first (C).

## Why
proof-34b holds 6.54 GiB exclusive. Every run already wipes and rebuilds its consumer at start, so a consumer kept between runs caches nothing. About 3.3 GiB of it is copies of `issues/`, which no consumer uses. The operator's rule: no gigabytes on disk for no reason.

## Done-criteria
1. After any recording or proof driver finishes, on success or failure, its lane's consumer folder holds no files. Its evidence is at the path the driver reports.
2. A consumer built by the builder contains no `issues/` folder.
3. No driver reads a later stage's input from the consumer path; every stage input resolves under the tracked recordings dir. (C)
4. A consumer is removed only by the process holding that lane's flock. While one driver holds a lane, a second driver or a sweep cannot remove that lane's consumer.
5. A driver started after cleanup passes the builder's read-only trust check on the same lane path without a new trust approval.
6. When the builder fails during extraction or install, the lane's consumer folder holds no files afterwards and the lane lock is released. (B)
7. A lane consumer left by a killed driver is emptied by the next builder start or the next run of the root-state guard wrapper, and never while another process holds that lane's flock. (B)
