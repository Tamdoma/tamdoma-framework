# Map merged: framework-update-legacy

Sources: slots/map-A.md, slots/map-B.md, slots/map-D.md (2026-11-21). Main moved 23bfdb55d0 to ea587806d7 and release aaf6343a92 to 8c990cf301 during the map; no cited function changed (D).

## Agreed facts

- M1 (A,D) Stock: 33 markerless consumers under /home/ivan/Work/personal hold a legacy `admin-fetchmerge/SKILL.md` that merges `tamdomasource/main` (A counts both client folders, D counts MDConsultingNY only: 28). The 2026-10-01 chart counted six. Agents in consumer sessions follow the release's note (#780).
- M2 (A,B,D) Every merge route imports main's history. Release commits have main as second parent (`buildReleaseCommit`), so merging `release` reaches the same 5 workflow commits as merging `main`. Only the snapshot updater's plain commit keeps framework history out of the consumer's pushed history.
- M3 (A,B,D) No trusted record of a January copy exists (needs row N7): main history starts 2026-04-20 (1b47c6a21b), the consumer's merged 8705263 is not in the framework repo, 136 of 189 refused tuples exist nowhere in main history (D). Trusting main history would not adopt this consumer.
- M4 (A,B,D) #781 is the first-adoption M6 symptom: the release updater was run on the pre-crossover tree. 378 lines are 189 refusals printed twice (D). Q37 holds. No adopt flag (breaks Q37's clash line, the Off route on ownership bypass, `markerless-consumer-authored` and `markerless-main-only` fixtures).
- M5 (B,D) A shipped superseding `admin-fetchmerge/SKILL.md` is refused on both run kinds (`unmatched-overlap` markerless, `consumer-path` with a marker) and `--overwrite` clears neither. Rejected.
- M6 (A,B,D) Of the 23 folders, 2 have a SKILL.md path in genesis (kept as `unresolved-retired` by the #255 rule), 21 never shipped and are silent. No retired-name list (drifts, can hit a consumer's own skill, 18 of 21 names are not derivable from git, the 2026-10-17 retired-file-removal design excludes a maintained list). No name-based removal.
- M7 (A,B,D) `skill-registry.ts` `skillInfoFromFrontmatter` emits `registry-argument-kind-invalid` on every scan for every folder lacking a valid kind and still registers it with a null kind. Every release skill declares `argument-kind` (D), and `validate-yaml-frontmatter.ts` refuses a SKILL.md write without it (skill.schema.yaml requires it; A). So the scan-time WARN can only describe folders the framework does not ship. `handoff-schema.ts` already refuses a Skill dispatch of a null-kind skill with `argument-kind-invalid` naming it (A,B).
- M8 (B,D) Invocability in the host's slash list ends only when the file is deleted; no framework rule reaches it.
- M9 (A,B,D) The crossover and the registry warning share no consumed output. No open leaf owns these files.

## Fork 1, crossover route (#780, #781): differs

- Finding (A,D; B agrees on the facts, M2): Q6 ("each consumer runs its current updater one last time ... no bootstrap") and the 2026-10-01 answer ("Its manual workaround stays the documented crossover", a hand merge of a release sha) both route each consumer through a history merge. Consequence: pushes need `workflow` scope, main's `issues/` (23,888 files, protected, never owned or retired) and CI land in client repos, and the workflow blob is kept as `unresolved-retired` (D F2).
- O1 keep the locks: no framework change; #780 and #781 close not planned. (none pick)
- O2 updater-only text route (D): the Transition section says never merge; run the release's updater from the fetched tree; delete or move each refused path in a consumer commit; rerun; then one `git ls-files` versus `git ls-tree <installed-release>` listing for leftovers. Plus one closing line on markerless refusals naming where the route is written. Zero new mechanism; Q37 untouched. Narrows Q6 and reverses the 2026-10-01 next-step-notice answer. (D)
- O3 qualify the text and point plain-main consumers to the manual crossover (B). Keeps Q6 and 2026-10-01; the manual crossover is still a history merge (M2).
- A: O2 is the best design and needs the operator, since it changes two operator answers. Under autopilot A does not change an operator answer, so this fork waits for the operator with one notice; the rest of the chart goes on.

## Fork 2, registry warning (#783 noise): differs in placement

- O1 remove the scan-time emit; keep the null kind, registry membership, the `handoff-schema.ts` dispatch refusal and the `--self-test` `argument_kind_coverage` (B). (A,B)
- O2 move the WARN from scan time to `pretool-skill.ts` for the dispatched skill (D). A: duplicates the `handoff-schema.ts` refusal, which already names the dispatched skill.
- Rejected by all: skip invalid folders at discovery (unknown skills would then pass `pretool-skill.ts`), block at a new point, an updater preview of unowned skills, nothing.

## Fork 3, dead folders (#783 folder half, #780 invocability half): agreed

- The updater gains nothing: exact-tuple removal stays the only removal (Q37, #255, retired-file-removal design). Deleting a dead folder is the consumer owner's step. A leftover listing, if any, belongs to Fork 1's text. (A,B,D)

## Pitfalls

- R1 (D) A dirty consumer worktree refuses `dirty`; the text route says commit first (Fork 1).
- R2 (D) Fixture wording checks break on the next edit; assert fixed references only.
- R3 (B,D) Removing the scan WARN loses incidental notice of a consumer's own typo skill; the dispatch refusal names it at the point of use.

## Open questions

- Q1 (D) Retire the 09-18 forward and superseded-notice skills? Not in the seeds; recorded only.
- Q2 (D) Legacy consumers keep a pushable `tamdomasource` URL; recorded only (autopilot files nothing new).
- Q3 (D) Print `unresolved-retired` on real runs too? Travels with Fork 1.
