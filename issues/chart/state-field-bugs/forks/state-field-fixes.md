# State field fixes

## Question

1. #631: how does `assignSiteAnchors` count peers' spent anchors, and what happens when peers overspent a type?
2. #634: who owns the rewrite of a recorded satellite page unit, and what stops finalize from publishing with units pending?
3. #649: what is a batch unit for a template family, and how do schema facts reach it?
4. #652: what tells the completion hook and verification gates that a handoff dispatched batch units?
5. #673: how does `resolveRepoPath` treat an absolute path inside the repo?

### Carries

- Session signposts (forks/signposts.md, Taken): 2a delete over repair, 3a new check needs owner, evidence, failure and recovery, 4a gate tests prove one correct and one broken case, 6a reproduce at head, 7a one leaf per mechanism; hard limit: client repos read-only.
- Related: issues/closed/framework-model-judgment/judgment-unit-close (merged; done-log and judgment contract in batch completion); open leaves satellite-proxies/satellite-research-counts (edits network-plan.test.ts) and satellite-proxies/satellite-spread-copy (owns verify-network.ts, write-satellite-content SKILL.md, kit/quickref.md, context-build.ts).
- Lesson: learnings/history/2026-10-29-seeded-handoff-path-must-be-repo-relative.md (#673 source).

## Findings

Merged blind maps with slot attribution: [slots/state-field-fixes-merged.md](../slots/state-field-fixes-merged.md). Maps: slots/map-{A,B,C,D,E}.md. Rebuttals: slots/state-field-fixes-rebuttal-{B,C,D,E}.md. Final-shape checks: slots/state-field-fixes-final-check-{B,C,D,E}.md (round 1), slots/state-field-fixes-final-check-r2-{B,C,D,E}.md (round 2). Rounds 3 and 4: slots/state-field-fixes-final-check-r3-{B,C,D,E}.md and slots/state-field-fixes-final-check-r4-{B,C,D,E}.md. The binding shape is slots/state-field-fixes-final-shape-adopted.md.

Research (all better-than-training, read 2026-11-17 at head 84fd038548): Q1 `network-plan.ts` `assignSiteAnchors`, `peerState`, `runPlan`; Q2 `finalize-network.ts` main, `hashOf`, `bodyOf`, `assemble-page.ts`, `unit-outcomes.ts` `evaluateUnits`, `revisionsMatch`, `unfinishedUnits`; Q3 `batch-lane.ts` `validatePartition`, `fit`, page-assembly `#### Named Template Types`; Q4 `unit-outcomes.ts` `handoffUnitItems`, `evaluateAttempt`, `verification-gates.ts` `problemRecordContext`, `advance-phase.ts` `manifestDirForRecords`, parallel.md review overlay; Q5 `handoff.ts` `resolveRepoPath`, `repo-paths` `specBaseDir`, `batch-lane.ts` `emitHandoffs`.

Exchange note: the map briefs asked each seat for the fork-note parts (pick and reason, rejected options, evidence, pitfalls, open questions) for these exact questions, blind, so the maps stand as the fork's blind notes and no second notes exchange ran.

Charting observations, 2026-11-18. Identity: door A local shell (t1xr). Target: framework main checkout at f6d78babaa. All runs are read-only with no cleanup needed. Limits: each proves only that the suite passes at head before the leaves land.
- `bun test`: network-plan.test.ts 109/0; finalize-network.test.ts 18/0; v2-entry-phases.test.ts 6/0; rework-content-review.test.ts 3/0; client-voice-spine.test.ts 188/0; expected-work.test.ts 7/0; content-batch-negative.test.ts 5/0; batch-lane-rewrite.test.ts 8/0; schema-spine.test.ts 33/0; unit-outcome-spine.test.ts 44/0; unit-outcomes.test.ts 23/0; unit-path-authority.test.ts 6/0; handoff-resolver.test.ts 125/0; handoff.test.ts 7/0.
- `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts`: exit 0.
- Seed reproductions at 84fd038548 by B, C, D and E (slots/state-field-fixes-merged.md, first paragraph). Consultant checks: B ran `evaluateAttempt` on `stage-7/worker-handoff.json` and got "handoff carries no inputs.manifest_path", and ran `checkManifestRule` with a review record and got "record review names manifest crawl.json". C reported that `enter-blueprint.ts --at content-writing` fails with `ENTRY_PHASE_NOT_DECLARED`, from reading `resolveBlueprintEntryIndex`. D read `batch-lane.ts` `selectUnits`, which accepts pending unit ids.

## Taken

A's picks under full autopilot, not operator words: `1a 2a 3a 4a 5a`.

- 1a: decided by `peerState` (a peer reaching the allocator has always drawn) and the seed reproduction. Rank and footer halts stay, home sites cycle as today, and the halt names the `anchor_distribution` recovery. Rejected 1b: the drift has no reader. Standing dissent: E would drop the `peerCapacity.home === 0` clause, and C's evidence (config can shift after peers drew) keeps it.
- 2a: decided by one writer per recorded file and signpost 5a (named recovery, no dead end). Finalize stops assembling pages and halts before any write on an unstamped keep-set page, naming the recovery for each group of pages. Manifest units are re-dispatched with `batch-lane.ts rewrite` after re-entry at content-writing, which joins `entry_phases`. Retained pages get `assemble-page.ts` when their drafts exist, or restore or update-cycle when they do not. The completion-side stamp check and the post-sync `unfinishedUnits` refusal were cut over rounds 2 to 4. Both added machinery, and existing code already catches each failure: `verify-network.ts` catches a stale stamp, and `coverageMissingUnits` catches pending units at phase advance. Rejected 2b: finalize would become a second recorder. Standing dissent: E keeps 2b.
- 3a: decided by one writer per file and `validatePartition` staying intact. The worker never reads the facts file. Rejected 3b: the parallel workers would race on the route file.
- 4a: decided by `handoffUnitItems` reading only `work.items`. The predicate also needs `manifest_path`. Its users are `skill-completion.ts`, the store lookups in `verification-gates.ts`, and `manifestDirForRecords` and `checkManifestRule` in `advance-phase.ts`. Rejected 4b: it fixes one skill only. E withdrew its shape gate. No dissent.
- 5a: decided by `emitHandoffs` printing absolute paths that readers take directly. Containment checks the root that matched. Rejected 5b: it adds code with no failing case behind it. No dissent.

Leaf split: five independent leaves in one issue, with no blocked-by. The shared `unit-outcomes.ts` file is a merge-order matter only.

Correction 2026-11-18 (A, autopilot, after the leaf review slots/leaf-review-{B,C,D,E}.md):
- Split: four standalone issues of one leaf each, and each leaf's `sources` names only its own seed, so each report closes when its fix completes (B F7, D G1). This replaces the five-leaf single issue.
- 3a is parked, not handed off. The family-route-unit leaf changes the `dev-assemble-batch` worker instructions that `schema-spine` recordings captured in real `claude -p` sessions (D R1). Under standing design, a changed model-facing input needs a fresh recorded run, which is a paid launch that no grant covers (needs N2 none, and N1 raises only existing bounds). It is recorded as late need N7 and moved off route with its open review points. #649 stays open on GitHub.

