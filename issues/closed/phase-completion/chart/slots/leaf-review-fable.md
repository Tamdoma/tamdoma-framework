# Review: phase-completion drafts (Fable, C2) at HEAD e12399723

Verdict. The three core mechanisms are right: a compare-and-set on the dispatch's own phase, one sticky lease per checkout, one private directory per fork with a hook-enforced write rule. The drafts wrap each one in machinery that the two review rounds added to close wording gaps, and most of that machinery guards a fragile part instead of removing it. Twenty gaps came from four design choices, listed below as F1, F5, F8 and F9. Fix those four and about half of the done-criteria disappear.

Line numbers are HEAD. Host claims were checked against the installed Claude Code 2.1.280 binary and a live Bash subprocess, not only the docs.

## 1. Per-leaf mechanism

### phase-advance

F1. The `advance-phase` evidence contract is the hook-side unit ledger that round 1 rejected, and it re-implements the terminal-state engine that Q18 foreclosed.
- Problem: `design.md` "Evidence contract" scans `handoffs/`, scans `effort-evidence.jsonl`, adds `dispatch_opened_at` to every evidence record, ranks completions per unit by opened time, refuses equal ticks, and re-applies the log predicates (`HALT:`, residue, `status: failed`) in the CLI. That is a second outcome store built from files plus a second copy of the terminal logic.
- Evidence: the terminal predicates live once at `.claude/hooks/posttool/skill-completion.ts:96-125` and run only after the claim at :78-83. `issues/chart/batch-and-bash-lane` gate-repairs `design.md:6` records Q18 "18a" as foreclosing "a second terminal-state engine (reuse skill-completion.ts:96-125 for dispatch outcome)". `slots/round1-merged.md` Q24: "the gate, not the hook, is acceptance ... a hook-side unit ledger would advance on coverage". The draft's ledger advances on qualified generation, which is coverage plus provenance, so it lands on the same rejected shape with more rules.
- Smaller fix: the close command checks signals hook state already holds and never derives an outcome from a log.
  - `--from <phase>` equals the current phase (the CAS).
  - No open dispatch record names this phase and blueprint (`skill_dispatches` entries without `completed_at`, `.claude/hooks/infrastructure/hook-state-core.ts:125-141`, handoff parsed from `handoff_path`). This is the "still running" check.
  - No `pending_verification_gate`, no `effort_failures` for this phase, no `pending_log_reads`. These already block the next dispatch (`.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts:25,49`), so they are the existing failure signal.
  - Category from `ParsedPhase` (`.claude/hooks/infrastructure/phase-actor.ts:46-58`): `checkpoint` refuses. `parallelizable` execution closes when the manifest's units are all complete under the existing coverage rule (`parallel.md:96`, the batch-lane `sync`). `repairs_with` closes on the envelope bound to the gate handoff with `repairs: []`. Every other phase refuses with "this phase advances from its completion", because the hook already advances it (`posttool-core.ts:398-407`).
  - The orchestrator passes the one artifact the category needs (`--manifest <path>` or `--gate-handoff <path>`). No directory scan, no ranking, no new evidence field.
- What this drops: `dispatch_opened_at`, the qualification and ambiguity rules, the "any other phase" category, and eleven of the fourteen replay bullets under criterion 12 (Close contract, Qualification, Running units, Gate kinds, Create then repair, Inputs, Identity).

F2. Docs are not a writer removal. Criterion 11 only tells the orchestrator to stop editing the counter.
- Evidence: the Write/Edit hook already runs a state.md transition check (`.claude/hooks/index.ts:89-93`) but it validates only `workflow_state` (`.claude/hooks/validation/validate-state-transition.ts:53-54`). Nothing refuses a frontmatter edit of `current_phase_index` or `phase`. The #48 workaround was exactly that edit (`INTAKE.md`, "Workaround in use").
- Smaller fix: in that existing check, block a Write or Edit to an existing state.md that changes `current_phase_index` or `phase`, and name `advance-phase`. A fresh file (initialization, no previous state) passes. This is the only change that makes "no other code path writes the counter" true.

F3. `phase_entered_at` is a guard for a case that F2 removes, and the draft spreads it across six surfaces.
- Evidence: a dispatch that opened before the current phase was entered can only exist after a backward move. Backward moves come from hand edits (removed by F2) or blueprint re-selection while forks are live (`.claude/skills/admin-select-blueprint/SKILL.md:79-95`, operator error). The draft carries it into the template, select-blueprint, the snapshot, `SkillCompletionInput`, deferred entries and evidence records (brief criteria 1-3, design :91-97).
- Recommendation: keep the check because it is cheap once F1 removes the evidence field. Its whole footprint is then one frontmatter field written by the one advance function and the init template, one parsed field on the snapshot, and `dispatch.opened_at` passed from `completeDispatch` (which already holds the record, `skill-completion.ts:78,125`) into progression and the deferred entry (:119). If the operator prefers fewer parts, drop it and accept the re-selection edge.

F4. The critical section is right, the "unlocked variants" are not needed.
- Evidence: `setCheckpointGate`, `initCohortTracker` and `recordCohortPhaseCompletion` each take the hook-state lock (`hook-state-checkpoint.ts:132`, `hook-state-tracking.ts:688,704`). `mutateHookStateStrict` (`hook-state-core.ts:493-508`) hands the state object to one callback under the lock, and the state.md write is a plain `fs.writeFileSync` (`hook-state-checkpoint.ts:350`).
- Smaller fix: `withProgression` is one `mutateHookStateStrict` callback that re-reads state.md, runs the CAS, sets `state.checkpoint_gate` or the cohort entry inline (three lines each), writes state.md, and returns the transition. Git signals run after the callback returns. No new helper variants.

### session-lease

F5. The CLI session identity, and everything built on it, is unnecessary. The undocumented env var it needs is real but the drafts cite a doc that does not list it.
- Evidence: `CLAUDE_CODE_SESSION_ID` is set in Bash tool subprocesses (binary 2.1.280, env builder `{CLAUDECODE:"1",CLAUDE_CODE_SESSION_ID:e.sessionId,CLAUDE_CODE_CHILD_SESSION:"1",...}`, and a live `env` in this session shows it equal to the session id). The env-vars doc page fetched 2026-09-26 does not list it, so `design.md` "Claude Code environment variables doc, `CLAUDE_CODE_SESSION_ID`" is wrong as a citation.
- Why it is unnecessary: `advance-phase` is idempotent by the CAS and refuses on missing evidence, so a stale session running it can only perform the advance the owner would perform. Checkpoint approval scripts are operator actions. Takeover does not need to know the new owner: a `release-session-lease.ts` that clears the file is enough, since the next workflow Skill admission takes the free lease through the normal path.
- Drops: phase-advance criterion 8 and its share of 10 and 13, session-lease criterion 8's identity rules, the "CLI identity" replays, and the env var check inside the live scripts.

F6. `lease_scoped: true` on the dispatch record is a stored copy of a value the record already determines.
- Evidence: the record carries `skill` and `handoff_path` (`hook-state-core.ts:125-141`). Eligibility is `isSlotSkillName(skill)` or (`getSkillByName(skill).argumentKind === 'handoff'` and `handoff_path !== ''`). At binding, `posttool-skill.ts:96-104` already has the receipt's skill and parsed handoff.
- Smaller fix: one pure `isLeaseScoped(skill, hasHandoff)` computed where needed. No field, no "recorded value" rule in criterion 2, no preservation-list concern.

F7. Root file plus root lock is the right deviation from "lease in hook state" (26a), because hook state is workspace-scoped (`hook-state-core.ts:187-190`, `paths.ts:67-68`). Keep it. Two notes: refresh on every hook event must be a read plus a conditional write (write only when `last_seen` is older than about a minute), not a lock take per tool call. And the eligibility rule leaves `admin-activate-workspace` (`argument-kind: positional`, SKILL.md:19) outside the lease, so a second session can still switch the checkout's active workspace under the owner. Either add that skill to eligibility or state the hole.

### dispatch-scratch

F8. Keying scratch by `session_id + tool_use_id` creates the correlation problem that the SubagentStart hook, the allocation map, the binding carry-through and the measurement exist to solve. Keying by `agent_id` has no correlation problem.
- Evidence: every fork tool payload carries `agent_id` and `scratchpad_dir` together (`.claude/hooks/tests/fixtures/window-caller-identity/worker-interactive.json:5,8`), and the Write/Edit hook already receives both (`hook-logger.ts:141-156`, `index.ts`). The host cannot give SubagentStart the Skill `tool_use_id`: the binary builds its input as `{...common, hook_event_name:"SubagentStart", agent_id, agent_type}` with a generated `toolUseID`, so two forks dispatched in one message (the #51 shape) are ambiguous inside the handler. Criterion 1(b) will fail for that case and criterion 2 then stops the leaf. `additionalContext` on SubagentStart does exist in 2.1.280 but is skipped for isolated-context agents, another host variable the leaf would have to measure.
- Smaller fix: the fork's directory is `<scratchpad_dir>/<agent_id>/`. The rule in the existing Write/Edit hook: payload has `agent_id`, target resolves under `scratchpad_dir`, target is not under `<scratchpad_dir>/<agent_id>/`, block and name that directory. Main-session writes are untouched. Containment on resolved paths stays (criterion 8).
- Drops: pretool allocation, the strict-owned allocation map, `scratch_dir` on the record, binding carry-through, `resolveDispatchByAgent` dependence, the SubagentStart hook registration, the `<os.tmpdir()>/tamdoma/<repo-key>` namespace and its retention policy, criteria 1-4, and the live measurement.

F9. Delivery by block message is delivery before the first write, and it is the only delivery that reaches every fork the same way.
- Evidence: the fork does not know its `agent_id` (no env var carries it, `env` in a live fork shows only the session id), and `inject-context.ts` runs inside the fork, so no injected line can print the directory. The block on the first shared-scratch write names the directory, the write never lands, and the fork's later Bash and Read calls use the path it was told. The draft's "no block-message-only delivery" (brief criterion 2) came from review round B item 9, not from the chart.
- Bash writes stay uncovered, as 25a states.

## 2. Moving parts to cut across the three leaves

| Part | Draft | After F1-F9 |
|---|---|---|
| New locks | lease lock | lease lock |
| New files | lease json, 3 live-verify scripts, 2 CLIs | lease json, `advance-phase.ts`, `release-session-lease.ts` |
| New hooks registered | SubagentStart | none |
| New record fields | `lease_scoped`, `scratch_dir`, allocation map, `dispatch_opened_at`, `opened_at` on completion input and deferred entry, `phase_entered_at` | `phase_entered_at` on state.md, `opened_at` passed as an argument |
| Env var dependency | `CLAUDE_CODE_SESSION_ID` (undocumented) | none |
| Terminal logic copies | 2 | 1 |

Live verification. The standing design asks for an end-to-end command on user-visible flows. None of these three touches one beyond a block message, and the hook replays drive the real entry points with recorded host payloads, which is the "real invocation" the standing design names for non-browser flows. After F5 and F8 no criterion depends on unmeasured host behaviour, so the three `verify-*-live.ts` scripts and their subscription cost can go. If the operator wants one, keep session-lease's two-session refusal.

## 3. Taken decisions to revisit

D1. Q18 "18a" foreclosure versus phase-advance `design.md` evidence contract (F1). The draft contradicts the foreclosure. Resolve by F1.

D2. Q25 "25a" says keyed by `session_id + tool_use_id` and stored on the dispatch record. The key was a means to uniqueness. `agent_id` is unique per fork and present in the fork's own payloads, so the storage clause and the delivery measurement become moot (F8). The operator should amend 25a's key and storage clause. Its purpose, enforced private scratch per fork with Bash uncovered, is unchanged.

D3. Q24 "24a" `phase_entered_at`. Not wrong, but its reason (same-name restart) is mostly produced by the hand edit that 24a itself removes. Keep in the small form of F3 or drop. Operator's call.

D4. Q26 "26a" "lease in hook state". The draft's root file is the correct reading (F7). No amendment needed beyond noting it.

D5. Review-round additions that are not chart decisions and should not bind the implementer: the no-block-message rule (F9), CLI session identity (F5), `lease_scoped` (F6), the three live scripts.

## 4. What an implementer would still have to guess

Q1. Cohort close. `advance-phase --from <phase>` on a phase inside a `parallel_with` slot: the satellite blueprint pairs two parallelizable phases per slot (`satellite-network.md:20-25,37-42`) and the advance function moves by slot (`hook-state-checkpoint.ts:327-337`). The draft does not say whether one member's close advances the slot. Answer: the CLI records the member through the existing cohort tracker (`hook-state-tracking.ts:687-718`) and advances only when all members are recorded, the same rule `waitForCohort` applies to hook completions (`posttool-core.ts:353-367`).

Q2. Which `opened_at` is "original" for a replacement record. `bindDispatchAgent`'s replacement branch sets `opened_at: now` at bind time (`hook-state-tracking.ts:169-177`), while the pretool record sets it at dispatch (`:61`). Criterion 3 says never substitute a replacement's dispatch but does not say which time the replacement carries. Say: the pretool time is the dispatch time and the replacement branch is a completion-time record, so it never qualifies.

Q3. Lease and `admin-activate-workspace` (F7). State whether a workspace switch is lease-scoped.

Q4. Dropped by the fixes above: `repo-key`, the retained-directory namespace rule, the "acting session" of each CLI, the manifest resolver for mixed create and repair histories, and the "latest by opened time" tie rule.

## Smaller shape, in one paragraph each

phase-advance. One advance function with a CAS on the dispatched phase, run inside one `mutateHookStateStrict` callback that also sets the gate or cohort entry and writes the counter. The Write/Edit hook refuses counter edits on an existing state.md. `advance-phase --from <phase>` with one evidence argument, checking only signals hook state already holds plus manifest coverage or the bound repairs envelope. Replays R1-R4, restart, races, and the close refusals (missing manifest, running dispatch, pending gate, effort failure, checkpoint, duplicate, wrong phase, cohort member).

session-lease. Root lease file with its own lock, taken at workflow Skill admission before `pretool-skill.ts:230`, checked once inside `withProgression` and at binding of an eligible receipt, refreshed by a throttled write on owner events, released by a command or after 30 idle minutes. Eligibility is a pure function of skill and handoff presence. Replay R5 with an injected clock.

dispatch-scratch. `<scratchpad_dir>/<agent_id>/` per fork, enforced by one containment rule in the existing Write/Edit hook, delivered by the block message. Replay R6 for Write and Edit across path aliases, same-name and distinct-name forks, main-session writes allowed, and the stated Bash gap.
