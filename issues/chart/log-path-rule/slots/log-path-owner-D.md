# log-path-owner, slot D, blind notes

Evidence tier: E1 = pure-function probe run 2026-11-12 at HEAD aeb0b7f825 (scratch script, deleted with the session). E2 = code read 2026-11-12. E3 = Haiku inventory 2026-11-12, cited lines spot-checked where marked E2.

## Q1 producer and dispatch

Pick: (a), narrowed. One builder; the resolver fills when the caller gives none; dispatch runs `decideSpecPath` only on a `.spec/` log path and names the builder's path in the refusal; `outputOverlayError` is deleted and the resolver calls the exported `validateOutputPaths`. Cost: one new function, one judge call, about 10 doc edits. Removes: one duplicate check, the hand-spelled paths.

Why not both judges: for a forked worker the write refusal of a declared log path is `decideSpecPath` alone. `validateWritePath` lifts the `decideSkillOutputPath` block when the caller has an agent id and the path is in the declared-output window (validate-orchestrator-work.ts:369-393, E2). So running `decideSkillOutputPath` at dispatch is a new block, not an earlier one. E1: `.spec/testing/logs/admin-add-business-records/2026-11-12-x.md` (registered wrong category) gives spec allowed, skill blocked. Today that write succeeds in a fork. It also breaks batch handoffs: batch-lane's default log dir is `/.spec/orchestrator/logs` (batch-lane.ts:397,831, E2), which `decideSkillOutputPath` blocks and the window admits.

Rejected:
- (b) fill only. Hand-written and batch paths keep the late failure (closed #24, LESSONS 2026-09-19). E1: undated path and `logs/admin/` both pass dispatch today.
- (c) remove the field. Readers of `outputs.log_path` that would move (E2): required key (validate-handoff-schema.ts:1128-1143), window exact paths (hook-state-tracking.ts:195), dispatch record (declared-output-window.ts:73), log-collision (pretool-skill.ts:389-434), folder creation (pretool-skill.ts:517), completion and NO_LOG (skill-completion.ts:284,303,411,769,895,906), evidence-gate default (verification-gates.ts:497,647), phase DONE (validate-phase-sequence.ts:342), userprompt-controls.ts:113, recheck-completion.ts:761, effort-evidence-reconcile.ts:269, every worker Step 0, about 30 proof scripts, stored handoffs. The worker reads its log path from the handoff file, so admission would have to rewrite the file or inject the path. More parts, not fewer. Batch and gate handoffs log outside the canonical lane on purpose (see Q3), so the field must stay expressible.

N4: `decideSpecPath` at dispatch blocks nothing the fork's Write would not block. It is the same refusal run earlier. It still changes when a block fires, so the row should name it. `decideSkillOutputPath` at dispatch would be a real change to what blocks. Keep it out.

Pitfalls:
- P1 `validateSpecPath` resolves workspace as `activeWorkspace() ?? packageWorkspaceOf(path)` and builds the category set from the registry (validate-spec-path.ts:684-690). Dispatch must call `validateSpecPath`, not re-derive those arguments. Removed by: call the exported wrapper.
- P2 `pretool-skill.ts:517-529` creates the log folder for any declared path. Removed by: validation already runs first (validate-handoff-schema.ts:1512), so a refused path never reaches mkdir. Leaf test: refused handoff leaves no folder.
- P3 `.temp/` paths return "Not a .spec/ path" from the write hook. They stay exempt with no new code. `.spec/testing/gate-runs/…md` and control-root `*.log.json` return allowed with advisory (E1), so gate handoffs keep working.
- P4 Refusal text must carry the builder's path for this skill, or the caller repeats the guess.

## Q2 builder parts

Pick:
- Layout: `activeWorkspace()` set gives the workspace form, else root. Same function the judges use. E1: a `workspaces/seo/…` path under active `website` is refused, so `--workspace`, `inputs.workspace` and frontmatter `workspace:` must not feed it.
- Category: `getSkillByExactName(skill).category`. E1: `admin-add-business-records` gives `administration`.
- Basename: reuse the existing exported `logBasename(id)` (batch-size-fit.ts:39-40, E2): local date, lowercase, runs outside `a-z0-9` to one hyphen. Move it beside the builder; batch-size-fit imports it. Same slug rule the #585 leaf wrote by hand.
- Date: local. The only runtime producer is local (`localToday`, batch-size-fit.ts:33). UTC appears only in proof scripts. No judge compares the date to today, and the worker writes the declared string, so there is no midnight flip between resolver and worker. One real mismatch exists: run-formspark-build-wiring-proof.ts:1223-1224 rebuilds a batch name with UTC (E3). It should read the name from the handoff.
- Task: the handoff `id`. The resolver already has it (`existing.id || randomUUID()`, handoff-resolver.ts:769). Batch ids already use the id as slug. With a phase: `<phase>-<id first 8>`. Reason: log-collision refuses a path holding a DONE log, so same-skill same-day runs need distinct names without the caller.
- Caller-chosen slug stays possible: a supplied `outputs.log_path` wins, then meets the dispatch judge. Needed by batch handoffs, gate logs and the mini-blueprint crash-resume lookup, which finds the plan log by request slug.

Rejected: UTC (splits from the runtime producer); slug from mode or a unit input (not unique, differs per skill); frontmatter `workspace:` (mixed values, no reader).

Pitfalls:
- P5 Leading slash. Collision and record lookups compare `record.log_path === declaredLogPath` as strings (pretool-skill.ts:408,419). The builder emits one form (`/.spec/…`, as docs and batch-lane do).
- P6 Builder for a skill with `outputType` null (inline). E1: `.spec/administration/logs/admin-project-status/…` is blocked by `decideSkillOutputPath`. The resolver only fills when `getRequiredOutputKeys` names `outputs.log_path`, so the builder is not asked for those. Leaf states it.
- P7 Proof scripts (about 30, E3) and `validate-write-lane-reachability.ts:164` build paths by hand. Only the lint and scripts that build a canonical skill-lane path should call the builder. Do not sweep fixtures in this leaf. The lint calling the builder is the cheap proof that builder and judges agree for every registered skill.

## Q3 another skill's folder

Pick: accept, as the write hook does. Reason: it is the normal batch case. A batch handoff's skill is the slot or batch worker and its log sits in the parent's folder (prepare-briefs.ts:1046 `writing/logs/<parent skill>`, E2; parallel.md:171). A refusal would be a new rule and would break batching. The fill removes the accidental case, since the builder always names the dispatched skill.
Rejected: refuse (new block under N4, breaks batch logs, protects nothing the collision gate does not).
Pitfall: P8 a caller copies another handoff's path. Removed by: log-collision already refuses a path with a DONE log.

## Q4 leaves

Pick: one leaf. With the dispatch check cut to a single `validateSpecPath` call in `validateOutputPaths`, it is a few lines in the files the producer already edits, and one test proves both (wrong category refused at dispatch naming the built path, draft with no log path resolves with none missing). I split it in my map when the check was two judges and a new rule. That reason is gone.
Rejected: two leaves (same files, second leaf too small to carry its own proof).
Order: N4 answer first. If the operator says no to the earlier refusal, the leaf ships fill plus docs and the judge call is cut, named in the handoff review.

## Docs (what replaces the spellings)

E3, lines spot-checked for halt.md:118 (E2). Wrong today: halt.md:118 (`/.spec/admin/logs/…`, the #594 path), batching.md:116 (`/.spec/[workspace]/logs/[workspace]/[skill]/`), handoff-schema.md:750 (no category), input-resolution.md:209, `_shared/common-boilerplate.md:160`, `_shared/subroutines/logging/execution-log.md:19` and `_template/SKILL.md:350` (no category, match no judge pattern). Replace each rule sentence with: omit `outputs.log_path`, the resolver fills it. Keep one display pattern, the judge's own `displayPattern` (validate-spec-path.ts:129,245). JSON examples in handoff-schema.md that already pass may stay. mini-blueprint-plan.md `## Planner Log Location` (from #585) shrinks to: the resolver fills it, resume reads the path from the dispatch record or handoff.

Out of this leaf, seed instead: skill docs that name alias folders (`logs/design/mockup/`, `logs/testing/technical-seo/`, about 10 files); phase-actor.ts:709 category array (7 entries, `administration` missing, checks skill folders not logs); the copied map in unit-execution-lanes.test.ts:30.

## Questions the fork does not ask

- QD1 Should the declared-output window stop lifting `decideSkillOutputPath` for log paths? Two write rules disagree on the same path today. Not this chart, but it is why "run both judges" is wrong.
- QD2 Mini-blueprint crash resume finds the plan log by request slug. If the fill uses the handoff id, resume must read the path from the dispatch record. Confirm with the #585 leaf owner before the section shrinks.
- QD3 batch-lane's default `/.spec/orchestrator/logs` has no category or skill and is reachable only through the window. Keep, or make callers pass the dir? Separate intake.
