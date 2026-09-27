# Brief 3: completion outcome, bind rule, registry, deferred replay

## 1. Goal

Wire dispatch identity and outcome into the checked path. Plan D5 (`opened_at` plumbing), D6 (one outcome evaluator), D7 (`BindResult`), D8 (registry lifetime).

## 2. Numbered acceptance criteria

1. `completeDispatch` records `failure_evidence` via `recordDispatchFailure` in this order and skips gates plus progression for each: missing log (killed run, clears pending entries for both candidate paths); residue coverage, `HALT:`, or `status: failed`; failed verification gate. Reading the log clears the pending read and never clears the failure.
2. `SkillCompletionInput` carries `opened_at: number | null` from the admission record passed to `completeDispatch`; the deferred entry stores `{skillName, logPath, handoff_path, opened_at}`; `opened_at` is copied nowhere else. Missing record yields `null` and the hook check cannot pass.
3. Effort `unverified` stays in `deferred_progressions`, effort mismatch in `effort_failures`; neither becomes `failure_evidence`; `applyDeferredProgression` replays the stored `opened_at` through the same checked completion.
4. Blueprint-mode `bindDispatchAgent` returns `BindResult` (`bound` with record, else `rejected` with `missing`|`claimed`|`identity-mismatch`): binds only when the record exists, has no `claimed_at`, and `session_id` plus `tool_use_id` equal the receipt's; sets only `agent_id`/`task_id`, never `opened_at`; each rejection emits one WARN naming the handoff and changes no record. Replacement and create branches stay for non-blueprint dispatches, which always return `bound`.
5. `posttool-skill.ts` forked-receipt path: on `rejected` never calls `completeDispatch` for the held stop; on `bound` passes the returned record to `completeDispatch` instead of re-resolving by handoff path.
6. Pretool admission of a blueprint-mode handoff whose key holds a record without `completed_at` is refused naming the handoff and the open record; `pruneSkillDispatches` never deletes a blueprint-mode record whose handoff phase is the current phase or a member of the current slot (completed or not); a later admission on the same key replaces a completed record; all other handoffs keep the existing TTL. Unfinished means `completed_at` undefined.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/posttool/skill-completion.ts` (`completeDispatch` near :77, input near :276)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/infrastructure/hook-state-tracking.ts` (admission near :39, prune near :71, bind near :157, `recordDispatchFailure`, effort plus deferred helpers)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/posttool/posttool-skill.ts` (receipt near :112)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance/.claude/hooks/scripts/effort-evidence-reconcile.ts` (`applyDeferredProgression` near :144)
- Copy pattern: existing outcome predicates in `skill-completion.ts` (`logHasResidueCoverage`, HALT plus failed regex) reused in place, not duplicated.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `skill-completion.ts`: ordered evaluator per criterion 1; thread `dispatch?.opened_at ?? null` into `SkillCompletionInput` and the deferred entry; replace brief-1 deferred placeholders with the real value.
- `hook-state-tracking.ts`: `export type BindResult = {status:'bound'; record: SkillDispatch} | {status:'rejected'; reason:'missing'|'claimed'|'identity-mismatch'}`; blueprint test reads the handoff file at the window key (`mode === 'blueprint'`); prune exemption resolves current phase plus slot via `phase-actor` snapshot and slot helpers (read-only here; deletion on exit lives in brief-2).
- `posttool-skill.ts`: consume `BindResult` per criterion 5.
- `effort-evidence-reconcile.ts`: pass stored `opened_at` into the replayed completion.
- WARN/INFO strings name the handoff path and reason; no new fields on effort records.

## 5. Do-not, reasons and exceptions

- Do not touch `posttool-core.ts`, `hook-state-checkpoint.ts`, CLIs, guard, resolver, or docs; other units own them. Exception: revised brief.
- Do not reparse logs in any new helper; the evaluator in `completeDispatch` is the single owner. Exception: none.
- Do not change `claimDispatch` semantics or terminal predicate shapes. Exception: none.
- Do not run the full suite; section 7 only. Exception: none.
- Reasons restated: split ownership avoids collisions, one evaluator is locked (Q18), claim plus predicates are excluded, and the full suite belongs to B. Exceptions restated: revised brief authorizes change; otherwise return a mismatch.

## 6. Ordered steps

1. `skill-completion.ts` evaluator plus `opened_at` (criteria 1-3): write a fail-first test for killed-run and residue-run recording `failure_evidence` with no progression, show red then green.
2. `hook-state-tracking.ts` bind plus registry (criteria 4, 6): bind rule first with its three rejection cases, then admission refusal plus prune exemption.
3. `posttool-skill.ts` plus reconcile wiring (criteria 3, 5): consume the return, replay the stored time.
4. Run section 7, paste output.
- Advisory size: about 4 files and under 16 turns.

## 7. Commands

Run from `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-advance` only:

```sh
export AKROGON_BASE=d45be551ada54b2d95f87196f4ef8e0b94f25254
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, fail-first red/green evidence is pasted, and section 7 output is pasted. List the exact `BindResult` export path for the hook-check unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
