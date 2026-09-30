# Merged opening map: factory-update intake (#106, #107, #108)

Sources: slots/map-A.md, slots/map-B.md. Tags name the agreeing slots. Refs 2026-09-30: origin/main 42b90cbc, origin/release c4e29e0d (moves often). Stopsol `3bef508e` and reported release `2ea28369` are not in this clone; Stopsol is local at `/home/ivan/Work/personal/Stopsol`, HEAD ec6fdf455, marker 2ea28369 (manual workaround applied), workspace `website` still at `info-gathering` phase_active.

## F1 · #106 is real at main and release (A,B)
`user-phase-gate.ts:23,31,43,48` blocks every Skill call when the selected workspace phase actor is user, with no regard to skill identity. Positional argument kind skips handoff validation, not this gate (`handoff-schema.ts:39`). B reproduced the block with an in-memory rule probe. Running `bun run framework:update` from Bash avoids this Skill-only rule (A,B).
- (A) Claude Code docs (code.claude.com/docs/en/hooks-guide, read 2026-09-30): a user-typed slash command fires `UserPromptExpansion`, not PreToolUse `Skill`. The framework registers PreToolUse `Skill` and `UserPromptSubmit` only (`.claude/settings.json:47,80`). So an operator typing `/admin-factory-update` may not hit the gate at the current release; model-initiated Skill calls do. The reported block came through the old updater's nested Skill crossing to admin-fetchmerge. Unproven until a live run.

## F2 · #107 shim positional failure is real (A,B)
Forward passes all args (`run-root-artifact-merge.ts:8,10`); runner accepts one ref (`run-factory-update.ts:100-104`). B reproduced "Too many positionals" with two synthetic SHAs.
- Two legacy generations call it with `"$pre_merge_sha" "$upstream_sha"`: (B) `fe45d4f0` fetchmerge merges `tamdomasource/release`; (A) older consumers (clinique-la-roya `admin-fetchmerge/SKILL.md:39-57`) merge `tamdomasource/main`.
- (A) After arity, `handleUnfinishedOp` (`run-factory-update.ts:172-188`) aborts the paused legacy merge only when MERGE_HEAD equals incoming. The older generation's MERGE_HEAD is a main SHA, so it exits "Unfinished git operation in progress" unless incoming is that same SHA.
- (B) Mapping the second arg (upstream) to the ref makes MERGE_HEAD match and abort run. Taking the first (pre-merge HEAD) would pick the wrong tree. Arity alone does not fix provenance after abort restores the old HEAD.

## F3 · #107 markerless refusal is real; the 614 count is unverified (A,B)
Provenance accepts a differing HEAD entry only when its exact path/mode/blob occurs on release first-parent history from incoming back to genesis `b8026b2b` (`run-factory-update.ts:16,493-543,683-723,306-322`). Refusals exit before `--overwrite` (`:724`). B reproduced refusal and acceptance in an in-memory planner probe.
- (B) Correction to the report: genesis need not be an ancestor of consumer HEAD. Blobs matter, not ancestry.
- (A) Blast radius: 7 local consumers still on legacy fetchmerge with no marker and no `tamdomasource` remote: Arimed, flexadur, 360Wellness, corporate-site, north-fork-radiance, clinique-la-roya, SafiraMD (last commits 2026-02 to 2026-09). 3 consumers already have a marker (Stopsol, tamdoma/website, mdcny-website).
- (B) The transition fixture adopts with a test-selected genesis and calls the shim with zero args (`test/transition-five.fixtures.ts:120-138`), so it never exercised the reported route.

## F4 · #108 resolver/validator mismatch is real but no longer on the updater path (A,B)
Resolver never drafts outputs and never counts them missing (`handoff-resolver.ts:612,623,861,924`); validator requires them (`validate-handoff-schema.ts:1239,1301`). Reproduced with `admin-project-status` (A) and `cast-draft-changelog` (B). The current updater is positional and needs no handoff, so this is a general drafting defect (A,B).
- (A,B) The drafting contract already forbids guessing outputs: "Mark missing unless the path came from existing handoff, overlay, or explicit phase contract" (`handoff-drafting.md:84`). Output fields are locked (`issues/closed/skill-lane-rebuild/chart/forks/handoff-outputs.md`, Taken 2026-09-12). A drops its earlier "derive from prefix category" option.
- (A) Stale example: `input-resolution.md:203` still shows removed `outputs.deliverable_path`.

## Material forks
- D1 · #106 admission: park/restore root selection (operator's stated preference, needs an owner that runs before Skill admission and restores on every exit, outside the spec-blind runner) vs narrow exemption of the updater identity from the gate. (B) recommends park given the stated preference, if an owner exists. (A) recommends exemption: no spec writes, no restore failure mode, and the gate's purpose (stop AI doing the human's info-gathering) does not apply to a framework file update. Both: never exempt all `admin-*` or all positional skills (admin-satellite-* do real work).
- D2 · #107 legacy args: adapt the two-SHA call at the shim (map upstream SHA to the ref, drop pre-merge SHA) (A,B), vs withdraw the old-caller route, which reopens the locked Q6 transition.
- D3 · #107 first adoption: extend trusted provenance to a bounded authoritative history, keeping exact tuple matching (A,B). (A) proposes `tamdomasource/main` first-parent history restricted to owned paths, since release is main without issues/ and both legacy generations installed main-lineage blobs. (B) requires the operator to approve the source range; never weaken `--overwrite` or fabricate a marker (A,B). Alternative: declare pre-genesis consumers unsupported and route them through an attended manual migration, which reopens the no-bootstrap lock.
- D4 · #108: resolver reports missing outputs as `missing_fields` with next steps, returns MISSING instead of RESOLVED, keeps supplied valid outputs and the log-only exemption (A,B). Validator unchanged (A,B).

## Split
Three independent issues, no ordering (A,B). (A) proposes three charts so the fast ones hand off without waiting on #107: `update-phase-gate` (#106), `legacy-update-adoption` (#107), `handoff-draft-outputs` (#108). (B) proposed one chart with three issues. Keep #107's two failures in one leaf's acceptance (B), since shim repair alone does not deliver the transition.

## Fog
- G1 (B): Stopsol's pre-update tree is gone from HEAD but its history is local; the exact refusal inventory needs a read-only replay on a throwaway copy.
- G2 (A,B): D3's history walk cost over ~4400 main commits is unmeasured.
- G3 (A): whether a typed `/admin-factory-update` reaches the gate at the current release (F1 note).

## External operations to prove before handoff
- E1 (A,B): canonical remote add/validate, `git fetch tamdomasource`, ref resolution, with the real identity.
- E2 (A,B): full legacy transition (legacy fetchmerge step 1-6 through the shim) on a throwaway copy of one pre-release consumer per generation. Never on the source repo.
- E3 (B): a published release contains the fix and the consumer default path gets it.
