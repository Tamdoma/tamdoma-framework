# Plan: resume-gate-skill-lane (slot B, direct synthesis — debate off)

## Decisions

- **D1 — Call-site placement.** In `.claude/hooks/pretool/pretool-skill.ts`, immediately after `const invocation = normalizeInvocation(toolName, toolInput)` and before the declared-output-directory creation loop, call `validateResumeDispatch(invocation.handoffPath, skillName)` via lazy `require('../validation/validate-orchestrator-work')`. On `allowed: false`, `console.error(result.message || '[tamdoma][BLOCK][resume-dispatch] Skill dispatch blocked by Workspace Resume State freshness gate')` then `exitBlock()`. Rationale: satisfies the design's "after the handoff is normalized and before enforcement runs", and placing it before dir creation means a blocked dispatch creates no output directories. `skillName` is the `toolInput.skill` value already read at pretool-skill.ts:38, per design.
- **D2 — No exemption code at the call site.** The `admin-create-resume-state` exemption already lives inside `validateResumeDispatch` (validate-orchestrator-work.ts:363). The call site passes the skill name and nothing else. `pretool-agent.ts` and `validate-orchestrator-work.ts` carry no diff (criterion 5).
- **D3 — Owner test file.** Create `.claude/hooks/tests/pretool-skill.test.ts`. Under the merged remaining-module-tests owner rule (its plan D2: one `<module>.test.ts` per exercised source module), `pretool-skill.test.ts` is the owner for `pretool/pretool-skill.ts`; no such file exists today. bun:test, `spawnSync('bun', [hookPath])` with `cwd: tempRoot` — never the checkout (lesson 2026-09-12: a hook spawned against the live worktree destroys it) — env `CLAUDE_PROJECT_DIR=tempRoot`, `TAMDOMA_TEST_SPEC_ROOT=tempRoot/.spec`, `TAMDOMA_TEST_MODE=true`.
- **D4 — Fixture shape (verified empirically against this checkout).** Temp root needs: `.claude/skills/test-resume-gate/SKILL.md` (minimal registered fixture: `name`, `version`, `description`, `output-type: log`); `.claude/skills/admin-create-resume-state/SKILL.md` copied from source; `.claude/schemas/{resume-state,state-workspace,operator-invariant}.schema.yaml` copied; `.spec/config.md` (`mode: direct`); `.spec/orchestrator/state.md` (`workspace: website`); `.spec/workspaces/website/orchestrator/state.md` (`workflow_state`, `resume_state_path`, `last_updated`); parked handoff at `.spec/workspaces/website/orchestrator/handoffs/next-phase.json`; `resume-state.md` with `prepared_at` ≥ `last_updated` and `next_phase_handoff_digest` = `sha256:` of the parked file. Probe result: this shape exits 0 through full pre-enforcement; flipping `workflow_state` to `awaiting_operator_resume` with the artifact missing makes `validateResumeDispatch` return the `resume_state_artifact` block.
- **D5 — Test cases map 1:1 to criteria 1–4.** (a) `awaiting_operator_resume` + missing resume-state → exit 2, stderr contains `[tamdoma][BLOCK][resume-dispatch]` and `resume_state_artifact` — message text asserted, not only exit code. (b) Fresh valid artifact → exit 0. (c) `admin-create-resume-state` with stale artifact → exit 0; its handoff must carry all required inputs (`workspace`, `next_phase_handoff_path`, `parked_handoff_role`) or the handoff-schema rule blocks it downstream of the gate. (d) `workflow_state: ready` + missing artifact → exit 0.
- **D6 — Checksums.** Regenerate `.claude/hooks/checksums.json` with `bun .claude/hooks/scripts/generate-checksums.ts` after the edits (it pins `pretool/pretool-skill.ts` and every test file). Per the merged lesson, regenerate again after any rebase at merge time.

## Read first

1. `.claude/hooks/pretool/pretool-skill.ts` — edit target; gate goes after `normalizeInvocation`, before the `invocation.handoff` dir-creation block.
2. `.claude/hooks/pretool/pretool-agent.ts:37-42` — the call-site pattern being mirrored.
3. `.claude/hooks/validation/validate-orchestrator-work.ts:343-391` — `validateResumeDispatch`, the `:363` exemption, `formatResumeDispatchBlock` (emits + returns the block string).
4. `.claude/hooks/validation/freshness-predicates.ts` — `evaluateResumeReadiness` predicate order; the fixture must satisfy every predicate for the allowed case.
5. `.claude/hooks/tests/pretool-agent.test.ts` `resume-state-contract` describe — fixture writers to mirror (`writeRootState`, `writeWorkspaceState`, `writeHandoff`, `writeResumeState`, `sha256Digest`).
6. `.claude/hooks/infrastructure/enforcement/normalize.ts` — Skill case: `handoffPath = toolInput.args`, `skillName = toolInput.skill`.
7. `.claude/hooks/infrastructure/hook-logger.ts` — `exitBlock(message?)` prints to stderr and exits 2.
8. `issues/open/hook-test-consolidation/remaining-module-tests/plan.md` — D2 owner rule.
9. `.claude/hooks/tests/harness/index.ts` — `resetHookState()` for cache/state reset between cases.

## Required interfaces

- `validateResumeDispatch(handoffPath: string | null, skillName: string | null): { allowed: boolean; type?: string; message?: string }` — lazy `require`, matching the pretool-agent pattern.
- `exitBlock(message?: string): never`, `exitAllow(): never` — already imported in pretool-skill.ts.
- `NormalizedInvocation.handoffPath` — `toolInput.args` for Skill; `null` when no args.
- Test env: `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, `TAMDOMA_TEST_MODE`; `resetHookState()` from `./harness/index.ts`.

## Ordered checklist

- [ ] 1. Edit `pretool-skill.ts`: add the `validateResumeDispatch` call after `normalizeInvocation`, before the declared-output-dir loop (D1).
- [ ] 2. Create `.claude/hooks/tests/pretool-skill.test.ts` with the D4 fixture and the four D5 cases.
- [ ] 3. Regenerate `.claude/hooks/checksums.json` (D6).
- [ ] 4. `bun test --isolate .claude/hooks/tests/pretool-skill.test.ts` exits 0.
- [ ] 5. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` exit 0.
- [ ] 6. `git diff` on `pretool-agent.ts` and `validate-orchestrator-work.ts` is empty (criterion 5).

## Acceptance criteria (from brief)

1. `awaiting_operator_resume` + missing/schema-invalid/digest-mismatched `resume-state.md` → Skill call with a handoff path blocked; block output contains the `validateResumeDispatch` message; test asserts message text.
2. Fresh valid resume-state → same Skill call allowed.
3. `admin-create-resume-state` Skill call allowed regardless of artifact state.
4. Outside `awaiting_operator_resume` the gate is inactive on the Skill lane.
5. No diff in `pretool-agent.ts` or `validate-orchestrator-work.ts`.
6. Tests live in `pretool-skill.test.ts` on bun:test, spawning no hook against the checkout cwd.
7. `hooks:selftest`, `hooks:parity`, `contracts:verify` exit 0.

## Open limitation

The gate sits after the non-framework-skill early exit (`if (!skill && browserDecision.status !== 'blocked') exitAllow()`), so a Skill call naming an unregistered skill bypasses the resume gate entirely; on the Agent lane every dispatch is gated. This follows the design's placement (the gate needs `invocation.handoffPath`, which only exists after `normalizeInvocation`, which runs after the registry check) and is acceptable because only registered framework skills carry handoffs. Flagged for review.

## Dependency

`remaining-module-tests` is merged in this worktree's history (07ec49da8); it settled the owner-file convention this plan applies in D3. No ordering constraint remains.
