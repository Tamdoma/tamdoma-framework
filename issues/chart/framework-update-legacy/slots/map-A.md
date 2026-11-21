# Map, slot A: framework-update-legacy

Written blind to map-B.md and map-D.md, 2026-11-21. Framework main 23bfdb55d0, origin/release aaf6343a92 then its child (fetched during the map).

## Findings

- A1 Population. 39 consumer repos under /home/ivan/Work/personal hold `.claude/skills`; 6 carry `.claude/installed-release`, 33 are markerless and hold a legacy `.claude/skills/admin-fetchmerge/SKILL.md` whose step 2 is `git merge tamdomasource/main --allow-unrelated-histories` (5 without `-X theirs`, blob 8480cb28 like New Beauty; 28 with `-X theirs`; 3 of those carry the 09-18 forward script). Tier better-than-training, shell survey 2026-11-21. The 2026-10-01 chart counted six markerless consumers (legacy-update-adoption slots/first-adoption-merged.md M2). The crossover is the main population, not an edge.
- A2 Every legacy route imports main's development history. `tamdomasource` is Tamdoma/tamdoma-framework (consumer `git remote -v`). Release commits are two-parent: parent 1 the previous release, parent 2 the main commit (`git cat-file -p origin/release`). `git rev-list origin/release -- .github/workflows` finds 5 commits, so merging `release` instead of `main` also pushes workflow commits and needs `workflow` scope. Only the snapshot updater avoids it: it writes files and makes a plain commit (`run-factory-update.ts`, the `git commit -F` step), so nothing from framework history reaches the consumer's pushed history.
- A3 No trusted record of a January copy exists in framework history. New Beauty's last framework merge e05e69b (2026-01-28) has second parent 8705263 (2026-01-27); that object is absent from the framework repo, whose history starts at 1b47c6a21b "chore: compact local history" (2026-04-20). The release genesis is b8026b2b44 (2026-09-18, `RELEASE_GENESIS`). Answers needs row N7: tamdomasource history on this machine does not hold it; only the consumer's own history does, and Q37 trusts published releases only.
- A4 Locks in force. Q6 (snapshot-updater design, Transition): each consumer runs its current updater one last time, no bootstrap, forwards one more release. Q37 (file-ownership design, Markerless rules): recognition from published release snapshots back to the fixed genesis, exact tuples, an unmatched overlap gets the clash refusal, nothing retired deleted on the markerless run, the operator never writes or selects the marker. 2026-10-01 (legacy-update-adoption first-adoption.md, shim-arguments.md): no per-consumer migration, G0 has no automatic route (M10), #107 closed not planned, manual workaround stays the documented crossover.
- A5 #781 is the M10 limit, not a new code defect. `planUpdate` markerless branch refuses an owned path whose HEAD blob differs from incoming and is not a shipped tuple; with A3 no shipped tuple can ever match a pre-genesis copy. An adopt flag would let the operator select ownership, which Q37 forbids.
- A6 #780 has two parts. The merge-main part is Q6 itself (A2). The "retired skill stays invocable" part: `admin-fetchmerge/SKILL.md` is in the genesis tree (blob f67eac29, b8026b2b44) and was removed at 8496da527b (2026-09-18); main commit 806ac400d1 "fetchmerge merges tamdomasource/release" is the generation that merged release. The consumer blob differs from f67eac29, so the retired loop in `planUpdate` keeps it as `unresolved-retired`. Kept by design (#255).
- A7 #783: the 23 folders were never on the release chain after genesis, so `shippedPaths` lacks them and the retired loop never sees them. `skill-registry.ts` emits `registry-argument-kind-invalid` WARN for each on every load; `enforcement/rules/handoff-schema.ts` refuses a Skill call whose argument-kind is invalid, so a hooked Skill dispatch of a dead skill is refused already (to verify: does Claude Code still list them and can an agent read and follow the text). The warning is true signal about a foreign folder; silencing it hides it.
- A8 Leftovers after any legacy merge: main's tree paths the release never ships (issues/, learnings/, other dev folders) and pre-release folders stay forever, since the updater neither owns nor retires paths outside the release chain. To verify per path class in the merged consumer state the seed describes.

## Forks

- F1 Crossover route for markerless consumers (#780, #781). O1 keep Q6/Q37 and the 2026-10-01 answer: no framework change, the transition note gains nothing; cost: 33 consumers each hit A2 and A8. O2 snapshot-only crossover: the transition never merges; a markerless run treats unmatched overlaps as the local-edit stop that `--overwrite` completes (reviewable list, commit body names every overwritten path); contradicts Q37's clash line and the 2026-10-01 foreclosure of an ownership bypass, so it needs the operator. O3 publish pre-genesis snapshots: impossible for January copies (A3). A's lean: the useful outcome needs O2 or another change to an operator lock; under autopilot A does not change an operator lock, so this is a finding with evidence for the operator.
- F2 Dead skill folders (#783, #780 second part). O1 nothing (manual delete, all consumers are the operator's). O2 updater preview line for skill folders the release does not ship (preview only, no deletion; a consumer-authored skill would also be listed). O3 a release-shipped literal list of retired framework skill names, previewed or removed. O4 registry change. A's lean: depends on F1; under O1 of F1 the folders are part of the documented manual crossover.
- F3 Split: F1 and F2 share no consumed output unless F2 removes folders only after adoption.

## Pitfalls

- P1 Any instruction that says "merge release" instead of "merge main" still imports workflow commits (A2).
- P2 A literal retired-name list is a hand-copied list of another source's entries; it drifts and deletes or lists a consumer skill that reuses a name.
- P3 Removing a non-matching blob loses a consumer edit; #255 kept them for that reason.

## Questions the seeds miss

- Q-a Does the operator want the 2026-10-01 "not planned" answer to stand given A1 to A3?
- Q-b Does pushing need `workflow` scope on the operator's usual token, or was New Beauty's token unusual?
