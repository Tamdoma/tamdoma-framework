# framework-update-clean forks, merged A and B (2026-10-17, HEAD ef896529d)

Inputs: forks-A.md, forks-B.md (same folder). Tags name the slots that wrote each line.

## Stray rule files
- Mechanism: load each registered rule from `rules/<id>.ts`, choose paths from the registry before any require, never import a stray file, and keep the throw for a missing directory, a missing registered file, a load failure, a wrong id or a missing run function (A,B). The framework's tests compare the shipped `rules/` folder with the registry both ways, with a planted extra file failing (A,B).
- Authority (B, new to A): `issues/chart/agent-latitude/forks/check-retirement.md` Taken 2a, operator 2026-10-16: "the operator decides every change to what blocks; nothing changes by itself". A confirmed block on valid work (#283) is one of that decision's review triggers. Moving the unexpected-file refusal out of every Skill call changes what blocks.
- A's pick after B's evidence: keep the current refusal in this chart and propose the change to the operator at pass end under 2a. Reason: the authority is the operator's, and the retired-files rule below removes every unedited leftover, including all four #283 rules (each was shipped by release history and is absent from the current release, `git log --first-parent origin/release`, 2026-10-17). What stays exposed is a locally edited retired rule file, which the refusal names so the agent can delete it.
- Pitfalls: filtering after import still runs stray code (B). A canonical file exporting another id (B). A producer test that only counts loaded rules (B). A rebase restoring `pending-halt` (B). Each is removed by the mechanism above if the operator takes the change.
- Differ: none on mechanism. A moved from "change now" to "propose" on B's authority evidence.

## Retired files
- Pick: one idempotent rule on every update, markerless or stamped, with no separate repair pass and no migration state (A,B). A path is removed when it is tracked at HEAD, unchanged in the worktree, absent from the incoming release, outside the protected and shared paths, and its exact path, mode and blob was shipped by a release on the first-parent chain from genesis to incoming (A,B).
- A path whose content no release shipped is kept and named in the preview as an unresolved retired path. `--overwrite` does not remove it (A,B).
- Existing installed-owned removal, local-edit stop and `--overwrite` behavior stay as they are (`retirement.fixtures.ts:26,61,99`) (B).
- The rule's removals are plan operations, so the no-op exit (`run-factory-update.ts:912`) cannot skip them (A, checking B's E8).
- Amends the closed first-adoption "removes nothing retired" lock only. The ban on trusting main history stays (A,B).
- Evidence: `run-factory-update.ts:325-343` (owned set), `:368-370` (markerless skip), `:404-412` (installed removal), `:555-611` (release-history tuples) (A,B). `test/markerless-pre-adoption-untouched.fixtures.ts:2-6` pins the defect: the leftover "sits outside every installed/incoming union forever" (A).
- #283 coverage: the four named rules were shipped and then dropped by releases, so unedited copies match a shipped tuple whatever the consumer's marker state (A). B's R10 asked for the consumer's marker and tuples. A answers it from release history, and the consumer's own copies stay unseen.
- Pitfalls and removers: same bytes at another path, or mode ignored, removed by full-tuple matching at the same path (B). Edited or repurposed files, kept and reported (A,B). A stamped repo or a same-release rerun skipping repair, removed by an end-to-end case that stamps after a markerless adoption, reruns against the same release, then reruns again with no change (B). Missing release ancestry, removed by the existing unshallow step and a failure before any write (A,B). A consumer still using a retired file verbatim, removed by the preview listing and git history (A). Proof through a producer-built release and the real updater, never hand-typed planner inputs alone (B).
- Differ: none.

## Release workflow
- Pick: strip exactly `.github/workflows/release-branch.yml` from the release index next to `issues`, keeping it on main (A,B). Amends the closed strip-list lock for this one file (A,B).
- One definition of the strip list (A,B): today it is written three times, in `.github/workflows/release-branch.yml:39`, `test/release-publisher.ts:36` and `test/replay-consumer.ts:244`, so the tests can stay green while publishing the wrong set. The workflow and both test builders read one definition.
- Proof: the release tree lacks the file while main keeps it (A,B). Installed copies retire through ownership, and markerless-origin copies through the retired-files rule (A,B). A consumer that deleted it by hand stays clean with no local edit (`run-factory-update.ts:404-407`) (A,B).
- A drops its own "no path under `.github/workflows/` ever ships" test, because it would forbid a future consumer-facing workflow, which B's narrow amendment keeps possible (B over A).
- Local proof (A, 2026-10-17): the strip commands with the extra path on a throwaway clone of ef896529d gave a tree without `.github` or `issues`, one file fewer than HEAD without `issues`.
- Differ: none left.

## Lens pull-asset
- A: not a framework defect. `gh api repos/Tamdoma/tamdoma-framework/commits/76b36b75f` returned HTTP 422 "No commit found" on 2026-10-17, so the commit is in no branch or pull request of the framework repo. The local registered consumer repos lack it too.
- B: hold until the source and repository of `76b36b75f` are supplied, because local absence cannot prove provenance. B made no outside lookup.
- Both: writing or registering it in the framework now is rejected, because there is no source and registration alone imports a missing file (A,B).
- A's handling: record #249 under Off route as not a framework defect. Closing a GitHub issue that nothing delivered is outside the door's autopilot close rule, so the close is offered to the operator at pass end.
- Differ: provenance. A's new GitHub evidence answers B's Q5 for the framework repo. Which consumer repo holds the commit stays unknown.

## After B's rebuttal (forks-rebuttal-B.md, 2026-10-17)
- R1, A concedes: the four #283 rules are in no release tree from genesis `b8026b2b4` on. A's "#283 coverage" line above is wrong, because A's `git log --first-parent origin/release` walked below genesis into main. #283 and the stray-rule fork move to a new chart, stray-rule-loading, which waits on the operator under check-retirement 2a.
- R2: B concedes the move to an operator proposal. A concedes that an edited stale rule is kept and reported, not deleted on a loader error.
- R3, R4 and R5, A concedes: candidates exclude installed-owned paths, the dirty refusal stays, the unresolved report covers only paths known to release history without an exact tuple, and losing a verbatim retired file a consumer still uses is an accepted cost.
- R6: B concedes the shared builder if the proof runs the operation the workflow runs. A concedes that the line tagged B above overstated B's notes.
- R7: B holds on #249. A keeps its pick and records B's dissent.
