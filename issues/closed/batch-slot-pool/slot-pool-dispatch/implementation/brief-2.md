# Brief 2: slot claim, mapping, identity resolution, occupancy release

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/slot-pool-dispatch`

## 1. Goal

Session-scoped slot occupancy and slot→worker identity resolution in the hooks: claim at PreToolUse:Skill, resolve the worker name at the rule boundary and inside `completeDispatch`, release only inside that completion path. Plan decisions D4, D5; brief done-criteria 3 and 4.

## 2. Numbered acceptance criteria

1. `HookStateData` gains `slot_dispatches?: Record<string, SlotDispatch>` keyed `${session_id}:${slot}` with `{session_id, slot, worker, handoff_path, tool_use_id?, claimed_at}`; `preserveStrictOwnedState` preserves the key across a legacy `writeHookState` (same pattern as `skill_dispatches`).
2. `hook-state-tracking.ts` exports `SLOT_SKILL_PATTERN = /^meta-batch-slot-\d+$/`, `isSlotSkillName`, `claimSlotDispatch` (throws naming the slot when the key exists), `releaseSlotDispatch` (deletes the key, no-op when absent), `resolveDispatchIdentity(sessionId, invokedSkill)` (mapped slot → worker; anything else → invokedSkill); all exported through `hook-state.ts`. Records prune at `claimed_at + DECLARED_OUTPUT_WINDOW_TTL_MS` inside the strict mutations that touch the map.
3. `pretool-skill.ts`: inside the existing `try` immediately before `runEnforcement` (currently :109), when `isSlotSkillName(skillName) && invocation.handoff && typeof sessionId === 'string' && sessionId !== ''`, call `claimSlotDispatch({session_id: sessionId, slot: skillName, worker: invocation.handoff.skill ?? '', handoff_path: invocation.handoffPath, tool_use_id})`. On `!result.allowed` and in the enforcement `catch`, call `releaseSlotDispatch(sessionId, skillName)` before `exitBlock`. A second dispatch on an occupied slot in the same session exits 2 with the slot name in the error text.
4. `rules/handoff-schema.ts` passes `resolveDispatchIdentity(ctx.sessionId, invocation.skillName)` as the `invokedSkill` argument to `validateHandoffSchema` (resolve once into a local at the top of `run`; `ctx` is currently `_ctx` — rename). `rules/phase-sequence.ts` resolves `invocation.skillName` once at the top of `run` and uses the resolved name for `phaseRequest` and `skillPhaseDeclarationError`.
5. `skill-completion.ts`: at the top of `completeDispatch`, `skillName = resolveDispatchIdentity(dispatch?.session_id ?? null, dispatch?.skill || ctx.skillName)` — rebind the destructured local so `getSkillByName`, gates, `processVerifiedSkillCompletion`, `recordSkillHalt` and the notice line all use the worker. `finalizeDispatchRecord` calls `releaseSlotDispatch(dispatch.session_id, dispatch.skill)` after `finalizeDispatch` when `dispatch.skill` is a slot name — covering both terminal exits (killed-run early return and normal finalize).
6. New `.claude/hooks/tests/slot-dispatch.test.ts` (temp-root spawn pattern copied from `subagent-stop-completion.test.ts`) covers: claim → resolve returns worker; second claim same slot/session throws naming the slot; release frees; unmapped slot resolves to itself; TTL prune; `preserveStrictOwnedState` keeps the key. Plus spawn-level: pretool Skill on `meta-batch-slot-1` with a valid `write-batch` handoff and a `session_id` exits 0 and writes the `slot_dispatches` record; the same dispatch again exits 2 naming the slot; a slot dispatch with no `session_id` in stdin exits 2 on the handoff skill mismatch (unmapped → slot name ≠ `write-batch`).
7. `pretool-skill-baseline.json` parity fixtures gain cases: slot dispatch allowed with `state_contains` matching `slot_dispatches` (`<session>:meta-batch-slot-1` → `worker: write-batch`); occupied slot blocked; unmapped slot blocked. Red evidence: run the new test file before implementing and paste the failure.

## 3. Read-first list

- `.claude/hooks/infrastructure/hook-state-core.ts` — `HookStateData` :122, `SkillDispatch` :97, `preserveStrictOwnedState` :363-384.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — strict-mutation pattern :34-64, prune pattern :66-91, `DECLARED_OUTPUT_WINDOW_TTL_MS` :23.
- `.claude/hooks/infrastructure/hook-state.ts` — facade export list :58-90.
- `.claude/hooks/pretool/pretool-skill.ts` — claim site :109, release sites :113-114 and :129-133; `sessionId`/`tool_use_id` in scope.
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` — `validateHandoffSchema` call :59.
- `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` — `phaseRequest` :19-33, `run` :58-79.
- `.claude/hooks/posttool/skill-completion.ts` — `completeDispatch` :49-93, `finalizeDispatchRecord` :95-107.
- `.claude/hooks/tests/subagent-stop-completion.test.ts` — temp-root spawn-harness pattern to copy.
- `.claude/hooks/tests/harness/fixtures/pretool-skill-baseline.json` — fixture shape (`repo_files`, `state_contains`, `session_id` in input).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

```ts
// hook-state-core.ts
slot_dispatches?: Record<string, SlotDispatch>;
interface SlotDispatch { session_id: string; slot: string; worker: string;
  handoff_path: string; tool_use_id?: string; claimed_at: number; }

// hook-state-tracking.ts (exported via hook-state.ts)
const SLOT_SKILL_PATTERN = /^meta-batch-slot-\d+$/;
isSlotSkillName(name: string): boolean;
claimSlotDispatch(input: {session_id: string; slot: string; worker: string;
  handoff_path: string; tool_use_id?: string}): void;   // throws `slot <name> occupied` when key exists
releaseSlotDispatch(sessionId: string, slot: string): void;
resolveDispatchIdentity(sessionId: string | null, invokedSkill: string): string;
```

Files: `hook-state-core.ts`, `hook-state-tracking.ts`, `hook-state.ts`, `pretool-skill.ts`, `rules/handoff-schema.ts`, `rules/phase-sequence.ts`, `skill-completion.ts`, new `tests/slot-dispatch.test.ts`, `tests/harness/fixtures/pretool-skill-baseline.json`.

## 5. Do-not, reasons and exceptions

- Do not rewrite `invocation.skillName` in `pretool-skill.ts` or `normalize.ts` — the dispatch record must keep the invoked (slot) name; resolution happens at the rule boundary and in `completeDispatch` only.
- Do not edit `posttool-core.ts`, `validate-handoff-schema.ts`, or `validate-phase-sequence.ts` — resolved names reach them through call sites; `validate-handoff-schema.ts` is brief-3's surface.
- Do not release the slot anywhere except `finalizeDispatchRecord` — release is owned by the completion path; a blocked dispatch releases in pretool only because no dispatch exists.
- Do not claim when `invocation.handoff` is null or `sessionId` is empty — records are session-keyed; a null session cannot own one.
- Do not add a separate emit/BLOCK path for occupied slots — the thrown error becomes exit 2 through the existing catch.
- Do not edit files under `issues/`.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. These exclusions exist because the design fixes where identity resolves (one resolver, rule boundary, completion path) and who owns release; scattering either breaks the occupancy invariant.

## 6. Ordered steps

1. Write `.claude/hooks/tests/slot-dispatch.test.ts` and the three new parity fixture cases; run red, paste output (criterion 7).
2. `hook-state-core.ts`: `SlotDispatch`, `slot_dispatches`, `preserveStrictOwnedState` entry (criterion 1).
3. `hook-state-tracking.ts` + `hook-state.ts`: helpers, prune, exports (criterion 2).
4. `pretool-skill.ts`: claim/release wiring (criterion 3).
5. `rules/handoff-schema.ts`, `rules/phase-sequence.ts`: boundary resolution (criterion 4).
6. `skill-completion.ts`: worker resolution + release in `finalizeDispatchRecord` (criterion 5).
7. Run the new test green; run the changed-test command.

Advisory size: about 9 files, under 45 turns.

## 7. Commands

Changed-test command (from the worktree root):

```bash
AKROGON_BASE=8284ddabb129923a551c79e477beb897c2d8ad6d bun run hooks:parity && bun run contracts:verify
```

Plus the unit's own test: `bun test --isolate ./.claude/hooks/tests/slot-dispatch.test.ts` (`./` prefix required).

## 8. Done-when, evidence and report

All seven criteria pass with pasted output: red-then-green test evidence, the changed-test command result, and a manual spawn or fixture run showing the occupied-slot block naming the slot.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
