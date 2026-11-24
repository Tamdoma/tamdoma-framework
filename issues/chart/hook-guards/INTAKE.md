# Intake: hook-guards

## Scope

K7: hooks keep hard safety and spend guards only: checkpoint approval without the word-match ceremony, no effort failure from the caller's effort on TaskStop; #830 and #831 verified fixed on main and closed.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#796
- GitHub: Tamdoma/tamdoma-framework#822
- GitHub: Tamdoma/tamdoma-framework#830
- GitHub: Tamdoma/tamdoma-framework#831
- Operator: 2026-11-22 /chart-issues message in door t1xr

## Source: Tamdoma/tamdoma-framework#796

# Checkpoint approval is a word match on the whole prompt (A/APPROVE), so an "approve" meant for something else clears the open checkpoint and advances the blueprint

Source: Tamdoma/tamdoma-framework#796
URL: https://github.com/Tamdoma/tamdoma-framework/issues/796

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-21)

- Checkpoint approval no longer depends on a fixed letter or word. The deterministic approval ceremony (the `A` / `APPROVE` match and the A/B/C/D option menu it serves) is removed.
- Any word of approval counts. It is enough that the agent recognizes the operator approved.
- Approval is still required at every checkpoint. Only the ceremony goes.
- This applies across the framework.

Not in scope: changing this on the Buffalo Exterminators project. It is for future projects.

## Observation

Buffalo Exterminators, local-business-website blueprint, 2026-11-21. The blueprint was paused at the manual checkpoint `site-client-review` (index 55), waiting for the client's Lens review.

While that checkpoint was open, the agent ran an unrelated approval: it presented a 23-phase mini-blueprint plan (`admin-design-mini-blueprint`, handoff `dd2d7d81-265c-4a32-a132-e7b09ecef32d`) and asked the operator to reply "approve". The operator replied `approve`, meaning the plan.

The UserPromptSubmit hook answered `Checkpoint approved for "site-client-review"; next phase may proceed.` and `state.md` moved to `phase: deployment-go-live`, `current_phase_index: 56`. The client review had not happened.

The agent saw the hook message, ran `.claude/workflow/scripts/rewind-phase.ts --to site-client-review` (output: `rewound deployment-go-live -> site-client-review (index 55 ...)`, `pruned: 1`) and re-armed the checkpoint. Nothing was deployed.

## Location

- `.claude/hooks/userprompt/userprompt-controls.ts:90-104` `checkpointDecision`: `/^(A|APPROVE|APPROVED?)[.!]?$/i` approves; `B|REVIEW`, `C|CHANGES?|REVISE|REVISION` and `D|STOP` set the other states.
- `.claude/hooks/userprompt/userprompt-controls.ts:140-170` `handleCheckpoint`: applies the match to the whole prompt whenever a gate is `awaiting_user`, `reviewing` or `changes_requested`.
- `.claude/workflow/orchestrator/interaction-checkpoints.md:254-276` (A/B/C/D menu) and `:281` ("Clears ONLY on explicit user approval (A/Approve)").

## Reproduction

1. Reach any `checkpoint: true` phase so the gate is `awaiting_user`.
2. Ask the operator to approve something else (a plan, a mini-blueprint, a design choice).
3. The operator replies `approve` or `A`.
4. The open checkpoint is resolved and the blueprint advances.

Seen once on this project. The same match caused #515 on a satellite gate.

## Expected behavior

Not provided beyond the operator decision above.

## Urgency

High. A one-word reply meant for something else can advance a blueprint past a client review toward a go-live or a purchase. The only guard is the agent noticing the hook message and rewinding. Workaround: never ask the operator to reply with a checkpoint word while a checkpoint is open, and rewind with `rewind-phase.ts` when it happens.

## Suspected cause

Supported hypothesis (agent). The checkpoint gate is cleared by a word match on the prompt text alone. The match has no link to what the operator was answering, so any bare approval word resolves whichever gate is open. Contributing: the orchestrator also asks for approvals outside checkpoints (mini-blueprint plan approval in `mini-blueprint-plan.md` `## Plan Approval`), and those use the same words.

Whose view: operator and agent. The agent's own wording ("Reply approve") triggered it here.

Files read: `.claude/hooks/userprompt/userprompt-controls.ts`, `.claude/workflow/orchestrator/interaction-checkpoints.md`, `.claude/workflow/orchestrator/mini-blueprint-plan.md`, `.claude/workflow/scripts/rewind-phase.ts` (header). Not inspected: the B/C/D consumers, `CHECKPOINT OVERRIDE: SKIP`, and the `approval_skill` route added after #515; which record `rewind-phase.ts` pruned.

Related reports:
- Tamdoma/tamdoma-framework#515 (closed): same `checkpointDecision` match advanced a satellite gate on a bare "Approve". Its fix routes that gate through an approval skill. It does not cover other gates or remove the match.
- Tamdoma/tamdoma-framework#773 (closed): checkpoint approval wrote the next phase into the wrong `phase:` key. Different defect, same approval path.
- Searched `Tamdoma/tamdoma-framework`, all states: "checkpoint approve" (limit 10) and the filing account's reports since 2026-11-19 (limit 40).

## Source: Tamdoma/tamdoma-framework#822

# TaskStop on a finished pinned-effort fork records hook-effort-mismatch from the calling session's effort and blocks every later dispatch

Source: Tamdoma/tamdoma-framework#822
URL: https://github.com/Tamdoma/tamdoma-framework/issues/822

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

## Observation

Buffalo Exterminators, client-review mini-blueprint, 2026-11-22.

- A test-verify fork (verify-render, handoff `a616f23a-587b-4573-ae22-517edf3c8e9e.json`, skill pin `effort: medium`) finished its review, wrote its log and sent its hand-back. It then sat "waiting on its own background work", so the orchestrator stopped it with TaskStop.
- TaskStop wrote effort record `8e7cf6e0-1ef3-47aa-ba05-eee9585bb847` in `.spec/workspaces/website/orchestrator/effort-evidence.jsonl` with `status: mismatch`, `reason: hook-effort-mismatch` and `source: taskstop`.
- The same record shows every one of the fork's 172 assistant entries ran on `claude-opus-5-5` at effort `medium`, which matches the pin. Its only mismatched field is `hook_effort_level: high`, the calling session's level.
- The resulting `effort_failures` entry blocks every later Skill dispatch: `[BLOCK][effort-failure] Effort failure for test-verify (...): mismatch. Re-run skill "test-verify" phase "direct-mode" to clear.` 8 of 17 extraction batches were refused (`ext-mb-r8-b8`, `b11` to `b17`).
- `bun .claude/hooks/scripts/effort-evidence-reconcile.ts` printed `"reconciled": 0` and the failure stayed.
- The only way to clear it is to rerun the whole browser review (about 40 minutes and 260k tokens), even though the stopped run had no effort fault.

## Location

- `.claude/hooks/posttool/posttool-taskstop-skill.ts:92-99,112,176`: `effortLevelOf` reads `effort.level` from the TaskStop hook payload and passes it as the fork's `hookEffortLevel`.
- `.claude/hooks/infrastructure/effort-evidence.ts:311-325`: when models, efforts and host versions all match, `mismatchReason` still falls through to `hook-effort-mismatch`.
- `.claude/hooks/scripts/effort-evidence-reconcile.ts:1-17`: reconcile only targets dispatches with an open pending inline completion or deferred progression, so a TaskStop record is never re-read.
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts:18-21`: the open failure blocks every unmatched spawn.

## Reproduction

1. Dispatch a skill with a pinned effort (for example test-verify, `effort: medium`) as a background fork from a session running at another effort (here `high`).
2. Let it finish its work and hand back, but leave it waiting on a background child.
3. Stop it with TaskStop.
4. Any later Skill dispatch is refused with `effort-failure ... mismatch`.

Seen once. Not repeated on purpose.

## Expected behavior

A fork whose transcript shows the pinned model and effort on every assistant entry is not recorded as an effort mismatch because the stopping session runs at another effort. A false record like this can be cleared without rerunning the whole skill.

## Urgency

High during a walk. One stop of a finished fork blocks all dispatch until the full skill is rerun. Workaround: rerun the same skill on the same handoff.

## Suspected cause

- Supported hypothesis (agent): the TaskStop hook payload's `effort.level` is the calling session's level, not the stopped fork's. The fork's transcript efforts are correct, but the classifier treats the session level as fork evidence and the reconcile script cannot revisit TaskStop records.
- Files read: the four files above, the effort record, `hook-state-tracking.ts:2226-2240,2389-2410`.
- Not inspected: the host's TaskStop payload contract (whether `effort.level` is ever the fork's level), and whether a SubagentStop for the same fork would record `verified`.
- Related reports: #104 (inline pinned skill, a different path), #86 (synchronous fork completion), #688 (synthetic assistant turn), #324 (several failures block reruns). All closed, none covers the TaskStop path. Searched Tamdoma/tamdoma-framework, all states, queries "effort TaskStop", "hook-effort-mismatch" and "effort-failure", limit 5 to 8.

## Source: Tamdoma/tamdoma-framework#830

# UserPromptSubmit still appends the whole held-file list, 179 lines and about 46 KB, to every prompt after #699 closed

Source: Tamdoma/tamdoma-framework#830
URL: https://github.com/Tamdoma/tamdoma-framework/issues/830

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

## Observation

Buffalo Exterminators orchestrator session, 2026-11-22.

- Every completion notice and prompt in the session carried about 46 KB of hook context, saved to disk by Claude Code because it is over the inline limit. 55 such saves in the session.
- Of the last one's lines, 99 were `held: overlapping dispatch` and 80 were `held: changed since baseline: dirty-tracked`, one line per file.
- #699 reported the same list (363 lines, 114 KB) and is closed. The current code still prints one line per held file with no grouping or limit.
- Both consultants flagged it (Claude Fable bv29 F336, F341; AGY Neon bv29 F312, F315).

## Location

- `.claude/hooks/infrastructure/step-commit.ts:689`: one line per held entry.
- `.claude/hooks/userprompt/userprompt-controls.ts:192-194,282-284` and `.claude/hooks/infrastructure/hook-state-tracking.ts:1018-1019`: the whole list is joined into the prompt context.

## Reproduction

1. Run a walk that leaves many files held (uncommitted outputs or overlapping dispatches).
2. Each later prompt and completion notice carries the full list.

Every turn while files are held.

## Expected behavior

The held list costs a few lines per prompt whatever the number of files, and the full list stays available on demand.

## Urgency

Low to medium. Claude Code moves it to disk, so the inline cost is a preview, but every notice repeats it and it buries the one line that matters (pass or blocked). Workaround: none.

## Suspected cause

- Supported hypothesis (agent and both consultants): the #699 fix did not reach these paths, or a later release restored the full list.
- Files read: the files above and one saved hook output.
- Not inspected: the #699 change itself.
- Related reports: closed #699 (same symptom, fixed or not delivered here), #802 (held files after a satellite walk, a different trigger). Searched Tamdoma/tamdoma-framework, all states, query "held files hook", limit 6.

## Source: Tamdoma/tamdoma-framework#831

# Gate input hashes cover the whole project folder, so a data write by a parallel worker voided 18 of 19 passing dist gates

Source: Tamdoma/tamdoma-framework#831
URL: https://github.com/Tamdoma/tamdoma-framework/issues/831

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

## Observation

Buffalo Exterminators, site round 6, 2026-11-22.

- All 19 gates ran and passed on the final build. The runner then exited 1: 18 records went stale because another worker changed `website/src/data` during the run, which did not change the built dist (`.spec/workspaces/website/logs/development/dev-build-astro/2026-11-22-be23f022-b155-4ee0-a351-a71c465b86e7.md:103`).
- The gates had to run again in the next build-verify.
- AGY Neon flagged it (bv29 F314, F316).

## Location

- `.claude/hooks/infrastructure/verification-gates.ts:495-515`: a gate's inputs are the resolved path arguments, and `${project_path}` resolves to the whole site folder, source data included.
- `.claude/skills/dev-build-astro/verification-gates.json`: the dist gates take `${project_path}` arguments.

## Reproduction

1. Run build-verify gates while another dispatch writes under `website/src/data`.
2. Passing gate records go stale though the dist they judged did not change.

Seen once, under parallel copy and site rounds.

## Expected behavior

A gate that judges the built dist goes stale only when the dist or the gate's own code changes.

## Urgency

Low to medium. It costs a full gate rerun and blocks parallel rounds. Workaround: run no writer while gates run.

## Suspected cause

- Supported hypothesis (agent and AGY Neon): input hashing follows the gate's path arguments, which name the project root instead of the dist root.
- Files read: the files above and the build log.
- Not inspected: which of the 19 gates read source files as well as dist.
- Related reports: #812 (apply-change binds no gate, a different defect). Searched Tamdoma/tamdoma-framework, all states, queries "verification gates hash" and "gate stale concurrent", limit 6.

## Source: operator 2026-11-22 /chart-issues

I just pulled a bunch of issues. Right now, we're only going to focus on the ones that are coming from the Buffalo Exterminators repository. These are the systemic framework issues. You need to get all of them, consolidate them, and categorize them, find the actual systemic problems, and then chart them out. You will use two consultants. Slot B will be Claude Code Fable 5.2 High Effort, and Slot C will be AGY Neon High Effort. Your task and the consultant's task is to find systemic problems, simplify the bad parts, and make sure that the framework is as efficient, as cheap, and as fast as possible. Full autopilot mode, even the signposts. After every chart, nudge the w-framework watcher agent to start the process.

## Agent findings

See CHART.md and the opening map under the page-data-by-script chart, slots/map-A.md, map-B.md, map-C.md (2026-11-22).

Found by one-home-per-fact, 2026-11-22 (A under autopilot; issues/chart/one-home-per-fact/forks/review-guards.md correction): `hooks/validation/validate-orchestrator-work.ts` `validateWritePath` admits a worker's Write or Edit through any live declared-output window, not the caller's own, so a write-review-copy worker could edit SEO planning's `meta-mapping.md` while that skill's window was live (Tamdoma/tamdoma-framework#808, Buffalo review `2dd69f69`). `SkillDispatch` already holds `window_key` and `agent_id` (`hooks/infrastructure/hook-state-core.ts`). Proposed for this chart's map: bind the window to its caller, a repair of a safety guard under signpost 4a. #808's completion owner is the leaf that delivers it; one-home-per-fact's review leaf carries no source. The same binding would let `admin-amend-business-records` run beside a writer batch (`businessReadDecision` reads every live window).

Correction 2026-11-22 (one-home-per-fact, A under autopilot, after issues/chart/one-home-per-fact/slots/leaves-review-B.md): caller binding would not have stopped #808. The Buffalo review worker changed `meta-mapping.md` through Bash and made no Write or Edit call. #808's completion owner is now one-home-per-fact's review-edit-guards leaf, through a record and check hash. The caller-unbound window above stays an observation for this chart's map. The window opens with `agent_id: null` until the Skill receipt binds it (`pretool-skill.ts`, `posttool-skill.ts` `persistForkedSkillReceipt`), and nested Agent workers have their own ids (B). Binding would also let `admin-amend-business-records` run beside a writer batch.
