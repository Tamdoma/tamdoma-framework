# Sub-brief 1: code surgery (plan D1–D9 code parts)

## 1. Goal

Remove every Agent-lane code path from `.claude/hooks/` and `.claude/settings.json` per `../plan.md` D1–D9. Tests are handled by brief-2; docs by brief-3. Leave the tree compiling: `bun run hooks:typecheck` must pass at the end of this unit.

## 2. Acceptance criteria

1. Deleted files absent: `.claude/hooks/pretool/pretool-agent.ts`, `.claude/hooks/posttool/posttool-agent.ts`, `.claude/hooks/infrastructure/enforcement/rules/{library-injection,spawn-gate,mode-drift,haiku-model-guard}.ts`, `.claude/hooks/subagentstart/` (whole dir), `.claude/hooks/validation/{validate-mode-source,validate-skill-invocation}.ts`.
2. `.claude/settings.json` has no `SubagentStart` block and no `Agent` PreToolUse/PostToolUse matcher.
3. `grep -rn 'intent_gates\|authorized_handoffs\|provisional_spawn_admissions\|spawn_grant\|spawn_override\|spawn_gate\|issueIntentGate\|confirmIntentGate\|setSpawnGate\|setSpawnOverride\|setSpawnGrant\|recordProvisionalSpawnAdmission\|finalizeProvisionalSpawnAdmission\|getAuthorizedHandoff\|last_task_artifact\|parallel_phase_tracker\|reentry_reference' .claude/hooks` returns nothing (test files may still match — brief-2 owns them; report any non-test match).
4. `bun run hooks:typecheck` exits 0.
5. Surviving behavior intact: pending_halt, parallel_override, checkpoint, compact-boundary, task-notification handlers, `armed_gate`/`empty` park roles.

## 3. Read-first list

- `../plan.md` decisions D1–D9 (authoritative; follow them exactly).
- `.claude/hooks/infrastructure/hook-state-gates.ts`, `hook-state-core.ts`, `hook-state-tracking.ts`, `hook-state.ts`, `gates.ts`, `types/index.ts` — state surgery.
- `.claude/hooks/infrastructure/enforcement/{engine,normalize,index}.ts` + `rules/` — rule registry, appliesTo, Agent branches.
- `.claude/hooks/userprompt/userprompt-controls.ts`, `posttool/posttool-skill.ts`, `pretool/pretool-skill.ts`, `pretool/declared-output-window.ts`.
- `.claude/hooks/validation/{freshness-predicates,validate-orchestrator-work,validate-spec-path}.ts`, `infrastructure/validation-profile.ts`, `infrastructure/skill-registry.ts`.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Per plan D1–D9, verbatim:

- D1: delete the 9 files + `subagentstart/` dir listed in criterion 1.
- D2: `settings.json` — remove `SubagentStart` block, `PreToolUse` `Agent` matcher block, `PostToolUse` `Agent` matcher block only.
- D3: `engine.ts` — remove `'library-injection'`, `'spawn-gate'`, `'mode-drift'`, `'haiku-model-guard'` from `RULE_PRIORITIES`. Surviving rules: drop `'Agent'` from `appliesTo.tools` (checkpoint-gate, context-embed, handoff-schema, manifest-enforcement, parallel-execution, pending-halt, pending-log-read, phase-sequence, user-phase-gate, verification-gate-failure); delete `handoff-schema.ts` `tool === 'Agent'` handoff-required block, `checkpoint-gate.ts` taskPrompt Phase/Scope fallback, `parallel-execution.ts` `tool === 'Agent'` taskContent arm.
- D4: `normalize.ts` — delete `case 'Agent'`, `detectSkillNameFromText`, `isAllowedSkillSubagentType`; drop their exports and `enforcement/index.ts` re-exports. Keep `skillNameFromText`, `taskPrompt`, `subagentType`, `model` fields on `NormalizedInvocation`.
- D5: `hook-state-gates.ts` — delete every function/type listed in plan D5; keep pending-halt and parallel-override sets and `PENDING_HALT_TTL_MS`, `PARALLEL_OVERRIDE_TTL_MS`.
- D6: `hook-state-core.ts` — delete the 10 state fields, 7 types, 3 normalizers, matching `preserveStrictOwnedState` arms per plan D6. `hook-state-tracking.ts` — delete the 5 functions listed. `hook-state.ts` — drop deleted exports + `last_task_artifact` doc lines. `gates.ts` — remove `spawn_gate` from `GATE_TYPES`/`TIMING_DEFAULTS` + consumed special-case. `types/index.ts` — drop `'spawn_gate'` from `GateType`, `'SubagentStart'` from `HookEventName`.
- D7: `userprompt-controls.ts` — delete `handleSpawnGrant`, `handleSpawnOverride`, `handleProceed`, `handleAcceptedProceed`, `parseProceedPrompt`, `ProceedPromptResult`, `stripTokenPunctuation`, `damerauLevenshteinDistance` + dispatch arms; keep everything else. `posttool-skill.ts` — remove `setSpawnGate` import + call. `pretool-skill.ts` — reword "Agent lane" comment to Skill lane.
- D8 (code parts only): `freshness-predicates.ts` — remove `reentry_reference` arm in `predicateParkedHandoffRole` + the two ledger imports; `validate-orchestrator-work.ts` — remove the `reentry_reference` re-dispatch block + `matchesParkedReentryHandoff`. Schema/skill/doc parts belong to brief-3.
- D9: `validate-spec-path.ts` — delete `.libraries.md` sidecar lane entry. `validation-profile.ts` — remove `'library-injection'` from all three profiles + `VALIDATOR_CATEGORIES`. `skill-registry.ts` — update the comment naming library-injection. `declared-output-window.ts` — reword "blocking Agent dispatch" emit message to Skill dispatch.

Interfaces: `runEnforcement` signature unchanged; `getApplicableRules('Skill','pre')` returns the surviving rules; `predicateParkedHandoffRole` accepts only `armed_gate`/`empty` after this unit.

## 5. Do-not, reasons and exceptions

- Do not touch `.claude/hooks/tests/` or fixtures — brief-2 owns them; stale test imports failing typecheck are expected mid-flight, so run `tsc` scoped if needed but the full `hooks:typecheck` must pass only after brief-2. Report typecheck state honestly.
- Do not touch docs, skills, schemas, `.claude/agents/`, `issues/` — brief-3 or out of scope.
- Do not add fallbacks, shims, or deprecation stubs — this is a deletion leaf.
- Do not weaken surviving gates listed in criterion 5.
- Mismatch (plan says X, code shows Y) → return a mismatch with evidence to B; do not improvise. Exception: a revised brief from B.

Reasons restated: test files are another unit's scope; stubs would violate the deletion mandate; surviving gates are the Skill lane's only enforcement.

## 6. Ordered steps

1. Delete the 9 files + `subagentstart/` (criterion 1).
2. `settings.json` edits (D2).
3. `engine.ts` + rule `appliesTo`/Agent branches (D3).
4. `normalize.ts` + `enforcement/index.ts` (D4).
5. State surgery: `hook-state-gates.ts`, `hook-state-core.ts`, `hook-state-tracking.ts`, `hook-state.ts`, `gates.ts`, `types/index.ts` (D5, D6).
6. `userprompt-controls.ts`, `posttool-skill.ts`, `pretool-skill.ts` (D7).
7. `freshness-predicates.ts`, `validate-orchestrator-work.ts` (D8 code).
8. `validate-spec-path.ts`, `validation-profile.ts`, `skill-registry.ts`, `declared-output-window.ts` (D9).
9. Run the criterion-3 grep and `bun run hooks:typecheck`; fix non-test fallout.

Advisory size: ~20 files, under 90 turns.

## 7. Commands

```text
AKROGON_BASE=7ea1523ee72e1c01cf3346fb73c6fa7ec8c9f1f4 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Parity may fail on stale test imports until brief-2 lands — report the actual output; contracts must pass.

## 8. Done-when, evidence and report

Criteria 1–5 verified with pasted grep/typecheck/command output. Limitations explicit (e.g., parity red on stale tests is expected and must be named).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
