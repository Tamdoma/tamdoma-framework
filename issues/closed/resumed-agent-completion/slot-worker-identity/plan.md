# Plan: slot-worker-identity

Synthesis for slot A. `debate: no`, so this plan derives from brief + locked design against the live checkout. The design names no credentials; `akrogon status` shows no `Missing:` lines.

## Decisions

- D1: `resolveDispatchIdentity` resolves a slot dispatch's worker from its handoff only, never from `slot_dispatches`. New signature: `resolveDispatchIdentity(invokedSkill: string, source: ParsedHandoff | string | null): string`. A `ParsedHandoff` is read directly; a string is a `handoff_path` passed through `parseHandoffFile`; `null` parses nothing. Non-slot names and slot calls whose handoff carries no non-empty `skill` return `invokedSkill` unchanged — the same fallback today's missing-record path produces, and the fallback the design keeps for unpinned handoffs. `sessionId` is dropped: a handoff file is one dispatch's durable identity, so session scoping is irrelevant.
- D2: `slot_dispatches` keeps only the live-slot count. `SlotDispatch.worker` has no reader after D1 (`resolveDispatchIdentity` was the sole consumer; `releaseAttemptSlotClaim` matches on `session_id` + `tool_use_id`, `claimSlotDispatch` counts by `session_id`) and is removed: the interface field, `claimSlotDispatch`'s input and record write, and pretool's `worker:` argument. Answers the design's "Open for the plan" on the field.
- D3: Each identity resolution site feeds D1 the handoff its caller already has: `skill-completion.ts completeDispatchResult` passes `handoff ?? dispatch?.handoff_path` (falls back to the dispatch's own path for record-less contexts); `handoff-schema.ts` and `phase-sequence.ts` pass `invocation.handoff ?? invocation.handoffPath`; `pretool-skill.ts reconcileOneInline` and `effort-evidence-reconcile.ts metaFromPending` pass `taken/entry.ctx.argsPath` (their `handoff_path`, parsed inside). `recheck-completion.ts` changes nothing: its replay paths already pass `match.handoff` / `dispatch.handoff_path` through `completeDispatchResult`'s ctx.
- D4: Unpinned-handoff refusal confirmed, no new guard: `validateHandoffSkillMatch` refuses `h.skill` ≠ resolved skill; for a slot call with no `handoff.skill` the resolved name is the slot name itself and the guard is skipped only when `h.skill` is absent — pretool already refuses an unpinned slot worker at `workerName === null` in `buildGuardContext`, so the resolver's slot-name fallback is unreachable for real dispatches and kept only for pathless contexts. Answers the design's second open item.
- D5: Criterion-3 proof is a contract test: `validateLogRoute` on a slot-dispatch log carrying `skill: <worker>` resolves its context via `logFactsContextForLogPath` → `handoff.skill` = `<worker>` and allows the write; the post-fix completion names the same `<worker>`, so the repair suggestion is accepted. This case is expected green even at base (the edit hook was never the broken side); it guards the shared-source invariant.

## Read-first

- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`resolveDispatchIdentity` ~L545, `claimSlotDispatch` ~L507, `releaseSlotDispatch` ~L537, `releaseAttemptSlotClaim` ~L826)
- `.claude/hooks/infrastructure/hook-state-core.ts` (`SlotDispatch` ~L554, `PendingInlineCompletion` ~L310)
- `.claude/hooks/posttool/skill-completion.ts` (`completeDispatchResult` ~L185, identity call ~L209)
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` ~L50, `phase-sequence.ts` ~L74
- `.claude/hooks/scripts/effort-evidence-reconcile.ts` (`metaFromPending` ~L101), `.claude/hooks/scripts/recheck-completion.ts` (completion contexts ~L340-460)
- `.claude/hooks/pretool/pretool-skill.ts` (`buildGuardContext` ~L210, slot claim ~L418, `reconcileOneInline` ~L130)
- `.claude/hooks/infrastructure/log-facts.ts` (`contextFromHandoff` ~L415, `logFactsContextForLogPath` ~L429, `checkContext` ~L178), `.claude/hooks/validation/validate-log-route.ts`
- `.claude/hooks/tests/slot-dispatch.test.ts`, `.claude/hooks/tests/validate-log-route.test.ts` (window-seeding pattern `dispatchLog`), `.claude/hooks/tests/promotion-recheck.test.ts` (spawned-recheck fixture pattern)
- `docs/reference-index.md`, `learnings/LESSONS.md` (no lesson hits this surface)

## Needed interfaces

- `resolveDispatchIdentity(invokedSkill: string, source: ParsedHandoff | string | null): string` — signature change; facade re-export unchanged.
- `claimSlotDispatch(input: { session_id: string; slot: string; handoff_path: string; tool_use_id?: string }): void` — `worker` removed.
- `SlotDispatch`: `{ session_id; slot; handoff_path; tool_use_id?; claimed_at }` — `worker` removed.

## Implementation checklist

Serial-solo: one unit, implemented by A directly (implement-issue serial-solo rule). The resolver change and every call site move in one coherent edit; splitting leaves the tree unbuildable between landings. Tests are committed first at plan.synthesis.

- W1/U1 — product change (lands after the test-first commit):
  - `.claude/hooks/infrastructure/hook-state-tracking.ts` — D1 resolver body/signature; `claimSlotDispatch`/`SlotDispatch` record write (D2)
  - `.claude/hooks/infrastructure/hook-state-core.ts` — `SlotDispatch` interface field removal (D2)
  - `.claude/hooks/posttool/skill-completion.ts` — `completeDispatchResult` identity call (D3)
  - `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts`, `phase-sequence.ts` — invocation-sourced calls (D3)
  - `.claude/hooks/scripts/effort-evidence-reconcile.ts` — `metaFromPending` argsPath source (D3)
  - `.claude/hooks/pretool/pretool-skill.ts` — `reconcileOneInline` argsPath source + `claimSlotDispatch` worker drop (D2, D3)
  - verify: `bun run hooks:typecheck` clean; `bun test ./.claude/hooks/tests/slot-dispatch.test.ts` green; `bun run framework:verify:cheap` via the configured `cheap` check

## Tests written at plan.synthesis (committed before product code)

All in `.claude/hooks/tests/slot-dispatch.test.ts`, which already owns the slot fixtures (`TEMP_ROOT`, `writeSkill`, `writeHandoff`, pool seed) — one file, `Test-Change` trailer:

- `test('a resumed slot dispatch completes against its handoff worker, not the released slot record')` — seed `skill_dispatches` with a claimed slot record (`skill: meta-batch-slot-1`, handoff `skill: write-batch`, `claimed_at` stale), `slot_dispatches` empty (released/expired before completion), worker log on disk carrying `skill: write-batch`; call the real `completeDispatchResult(dispatch, { skillName: SLOT, handoff: parsed, recheck: true })`. Expect `outcome: 'passed'`, `result.skill === 'write-batch'`. **Base-red:** resolves `meta-batch-slot-1` → `readLogFacts` context skill check throws → `blocked` `LOG_FACTS_UNRESOLVED` naming the slot.
- `test('recheck-completion replays a released slot dispatch to the worker identity')` — same seeded shape written to `.hook-state.json` in a spawned real `bun .claude/hooks/scripts/recheck-completion.ts --step meta-batch-slot-1` (stale `claimed_at` → eligible; promotion-recheck pattern: `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, `TAMDOMA_TEST_MODE`, seeded `session-lease.json`). Expect stdout `completed`/`verified` without `unresolved`, and the record's `notice_line` naming `write-batch`. **Base-red:** `unresolved: Skill meta-batch-slot-1 blocked: LOG_FACTS_UNRESOLVED`.
- `test('the log-route gate and the completion check name the same skill for one slot log')` — `openDeclaredOutputWindow` + `skill_dispatches` seed so `logFactsContextForLogPath` resolves the slot dispatch's log; `validateLogRoute(logPath, facts(skill: write-batch))` → `allowed`. D5 guard case: green expected even at base.
- Resolver unit cases (rewritten for D1 signature; replace the state-fixture cases): handoff object returns `handoff.skill`; `handoff_path` string parses and returns `skill`; missing/unparseable path and a handoff without `skill` return the slot name; a non-slot name returns itself.
- Claim bookkeeping calls updated to the D2 signature (`worker` dropped); the `'worker preserved'` / `'worker recorded'` assertions deleted since the field no longer exists.

Criterion 4 has no new test: the existing `mixed-group claims admit to the session cap and refuse the next with no record` case proves `claimSlotDispatch` still enforces the per-session live-slot limit after `worker` removal.

## Done-criterion proofs

| Criterion | Observation proving it | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1. Released/expired slot record: log with `skill: <worker>` passes log-facts; fails on base | `completeDispatchResult` return `{outcome:'passed', skill:'write-batch'}` on a claimed slot dispatch with empty `slot_dispatches`; catches a completion that resolves the slot name and throws `LOG_FACTS_UNRESOLVED` | `akrogon run-check --name c1-resumed-completion -- bun test -t "resumed slot dispatch completes" ./.claude/hooks/tests/slot-dispatch.test.ts` | seconds | any change to `resolveDispatchIdentity`, `completeDispatchResult`, or `checkContext`; no model-facing inputs |
| 2. `recheck-completion.ts` resolves the worker skill | real spawned script's report is `completed`/`verified` and `notice_line` names `write-batch`, run against the same released-claim state | `akrogon run-check --name c2-recheck-worker -- bun test -t "recheck-completion replays a released slot dispatch" ./.claude/hooks/tests/slot-dispatch.test.ts` | seconds | changes to recheck replay paths or D1 |
| 3. Edit hook and completion check name the same skill | `validateLogRoute` allows the same log bytes (`skill: write-batch`) the passing completion consumed — the identity repair suggestion is writable | `akrogon run-check --name c3-same-skill -- bun test -t "log-route gate and the completion check name the same skill" ./.claude/hooks/tests/slot-dispatch.test.ts` | seconds | changes to `logFactsContextForLogPath`, `contextFromHandoff`, or D1 |
| 4. Live-slot limit still refuses | sixth `claimSlotDispatch` in one session throws naming the cap; no record written | `akrogon run-check --name c4-claim-cap -- bun test -t "session cap" ./.claude/hooks/tests/slot-dispatch.test.ts` | seconds | changes to `claimSlotDispatch` or the pool read |

No model or outside stage: all proofs replay committed fixtures through `bun test`; no new proof machinery (`bun test`, spawned `bun` script, and the existing `openDeclaredOutputWindow`/`mutateHookStateStrict` seeds all exist at `AKROGON_BASE`).

## Expected base-red outputs

Recorded under `akrogon run-check` in this pass on base `5ccdda904`:

- C1: `check c1-resumed-completion: 1` — `implementation/check-c1-resumed-completion-1792570872196-2281405.log`; the completion is `blocked` `LOG_FACTS_UNRESOLVED` on `field: skill`, `skill: "write-batch" but the dispatched skill is "meta-batch-slot-1"`.
- C2: `check c2-recheck-worker: 1` — `implementation/check-c2-recheck-worker-1792570855245-2279446.log`; the spawned recheck reports `unresolved: Skill meta-batch-slot-1 blocked: LOG_FACTS_UNRESOLVED`.
- Resolver cases: `check c1-resolver-cases: 1` — `implementation/check-c1-resolver-cases-1792570889695-2290154.log`; `resolveDispatchIdentity(SLOT, …)` is undefined at the new signature (old signature resolves `null`, a signature error).
- C3 (contract guard): `check c3-same-skill: 0` — green at base as expected; the edit hook was never the broken side.
- C4: `check c4-claim-cap: 0` — the existing cap test proves the kept invariant.

## Notes for review

- Brief vs design: no conflict. Design excludes `advance-phase.ts` (late-failure-supersede is a sibling leaf) — untouched.
- `handoff-fit.test.ts` doc note stays accurate: an unresolved slot still reaches the fit branch under the bare slot name.
- Open limitation preserved: identity resolution now trusts `handoff.skill` at the path the record names; a handoff rewritten between admission and completion resolves to whatever the file says at completion time (same source the edit hook already trusts).
- No doc affected: grep finds no human/agent doc naming `slot_dispatches` or `resolveDispatchIdentity` outside this issue's folder; `.claude/hooks/AREA.md` describes surfaces generically.

## Implementation notes

- 2026-10-21: `pretool-skill.ts runAdmission` refuses a slot dispatch carrying no `session_id` (code `slot-unattributable`) before the claim block. Refines D1: with identity no longer record-sourced, `resolvedSkillName` equals `handoff.skill`, which removed the incidental `handoff-schema` `Handoff skill mismatch` block for sessionless slot calls; without the explicit refusal those calls would be admitted with a declared-output window and no claim record, bypassing the session cap.
- 2026-10-21: `slot-render-fit.test.ts` and `subagent-stop-handler.test.ts` call sites were updated to the D1/D2 signatures; the plan's test list omitted them (resolver call now passes the parsed handoff object; `claimSlotDispatch` calls drop `worker`).
