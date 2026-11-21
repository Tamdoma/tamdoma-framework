# Slot B rebuttal, 2026-11-21

## Fork 1

**Waiting for the operator on O2.** none. Running the release runner directly on an old tree replaces Q6’s one-last-run route. The October 1 next-step decision concerned a notice *after* the legacy merge. O2’s line on a *pre-merge* refusal occurs at a different point. The conflict with October 1 is replacing its accepted manual crossover. That is sufficient reason to wait on O2.

- **R1. M1 overstates how the note reached the consumer.** #780 reports following the note. The named consumer’s orchestrator at `50cfe2b` has no such note, and its `admin-fetchmerge/SKILL.md` (Fetch and Merge) never reads a document from the fetched ref. Where the reporter saw it is unknown. O3 can correct advice for readers who see it. It cannot steer the first invocation in that checkout or promise the manual merge keeps history out.
- **R2. Fork 1 combines the consequences of two routes.** Both history merges make main ancestors reachable. Only the main tip contains `issues/` and the release workflow in the compared trees. Release `aaf6343a92` drops both and retains `learnings/`. A workflow can be `unresolved-retired` only if a differing formerly shipped file is present at consumer HEAD. The reported push rejection followed the main merge. Release ancestry demonstrates exposure, not a second observed rejection. Evidence: `release-build.ts:buildReleaseCommit`, `RELEASE_DROPS`, release genesis `b8026b2b44`, and `run-factory-update.ts:planUpdate`.
- **R3. O2 needs a narrower instruction before operator consideration.** An unmatched path can hold the consumer’s own settings or code. Committing its deletion and rerunning makes it absent at HEAD, so `planUpdate` schedules the incoming version. For example, this consumer’s `.claude/settings.json` blob `6bf7886c35` occurs in none of the 971 published snapshots through `b47623a034`. That proves lack of provenance, not permission to discard its contents. Review each collision and preserve needed consumer changes. A tracked-files difference also includes ordinary project files. It cannot identify dead skills. R1 in the merged map overstates the dirty check: `refuseWorktreeClashes` checks proposed operations. A clean index is required separately. Unrelated dirty files do not by themselves require a commit.
- **R4. M5 needs the collision preconditions.** The rejected replacement fails for *this* legacy blob. Markerless adoption accepts absent, identical or exact previously shipped entries. The marker-backed `consumer-path` refusal requires a path present at HEAD, absent from installed, and present in incoming, even if its bytes equal incoming. `run-factory-update.ts:planUpdate` tests that collision before equality.

## Fork 2

**O1 over O2.** none.

- **R5. M7 infers ownership from a warning.** A consumer can alter a shipped SKILL.md outside the framework write hook, including through Git. A folder at a shipped path can therefore produce the same warning. `skill-registry.ts:skillInfoFromFrontmatter` examines current frontmatter and never consults release ownership. The reason to remove the scan warning is already sufficient: `enforcement/rules/handoff-schema.ts:run` refuses the selected invalid skill by name, and `skill-registry.ts:runSelfTest` checks the whole catalog explicitly. Write-time validation is additional coverage on the writes it sees. A second WARN at dispatch adds nothing.

## Fork 3 and #783 completion

**Close #783 through the Fork 2 leaf with its folder request explicitly off route.** none. The completion claim is quiet unrelated dispatch and resolver lookup, with selected invalid Skill dispatch still refused. Native slash entries may remain visible.

- **R6. Fork 3’s exact-tuple-only statement applies to historical leftovers outside installed/incoming ownership.** For an installed-owned path dropped by the next release, `planUpdate` schedules removal even when its blob differs from installed, marks it as a local edit, and permits the ordinary explicit overwrite. The distinction preserves the existing policy. For the consumer’s unmatched fetchmerge entry, removing or moving just its confirmed obsolete SKILL.md out of discovery is enough. Deleting its directory can also remove the still-shipped `scripts/run-root-artifact-merge.ts` forward.
