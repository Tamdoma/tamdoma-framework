# Implementation brief: resume-gate-skill-lane

## 1. Goal

Add the Workspace Resume State freshness gate to the Skill lane: `pretool-skill.ts` calls `validateResumeDispatch` so a Skill dispatch carrying a handoff path is blocked exactly as Agent dispatch is today. Plan decisions D1–D6.

## 2. Acceptance criteria

1. With workspace `workflow_state: awaiting_operator_resume` and a missing, schema-invalid or digest-mismatched `resume-state.md`, a Skill call carrying a handoff path exits 2 and stderr contains the `validateResumeDispatch` message (`[tamdoma][BLOCK][resume-dispatch]` + predicate). Assert message text, not only exit code.
2. With a fresh, valid resume-state artifact the same Skill call exits 0.
3. A Skill call for `admin-create-resume-state` exits 0 regardless of artifact state.
4. With `workflow_state` not `awaiting_operator_resume` (e.g. `ready`) and no artifact, the same Skill call exits 0.
5. `git diff` on `.claude/hooks/pretool/pretool-agent.ts` and `.claude/hooks/validation/validate-orchestrator-work.ts` is empty.
6. Tests live in `.claude/hooks/tests/pretool-skill.test.ts` on bun:test; every spawn uses `cwd: tempRoot`, never the checkout.
7. `.claude/hooks/checksums.json` regenerated after the edits.

## 3. Read-first list

- `.claude/hooks/pretool/pretool-skill.ts` — edit target.
- `.claude/hooks/pretool/pretool-agent.ts:37-42` — the call-site pattern to copy.
- `.claude/hooks/validation/validate-orchestrator-work.ts:343-391` — `validateResumeDispatch`; the `admin-create-resume-state` exemption is inside it at :363.
- `.claude/hooks/validation/freshness-predicates.ts` — `evaluateResumeReadiness`; the fixture must satisfy every predicate for the allowed case.
- `.claude/hooks/tests/pretool-agent.test.ts` `describe('resume-state-contract')` — fixture writers to mirror: `writeRootState`, `writeWorkspaceState`, `writeHandoff`, `writeResumeState`, `sha256Digest`.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` — Skill case: `handoffPath = toolInput.args`, `skillName = toolInput.skill`.
- `.claude/hooks/infrastructure/hook-logger.ts` — `exitBlock(message?)` prints to stderr, exits 2.
- `.claude/hooks/tests/harness/index.ts` — `resetHookState()`.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

**`.claude/hooks/pretool/pretool-skill.ts`** — after `const invocation: NormalizedInvocation = normalizeInvocation(toolName, toolInput);` and before the `if (invocation.handoff)` dir-creation block, add:

```ts
const { validateResumeDispatch } = require('../validation/validate-orchestrator-work');
const resumeDispatchResult = validateResumeDispatch(invocation.handoffPath, skillName);
if (!resumeDispatchResult.allowed) {
  console.error(resumeDispatchResult.message || '[tamdoma][BLOCK][resume-dispatch] Skill dispatch blocked by Workspace Resume State freshness gate');
  exitBlock();
}
```

`skillName` is the const already read at line 38. `exitBlock` is already imported. Placement before dir creation means a blocked dispatch creates no directories.

**`.claude/hooks/tests/pretool-skill.test.ts`** — new owner test file. Fixture (verified against this checkout):

- `tempRoot` via `fs.mkdtempSync`; `.claude/skills/test-resume-gate/SKILL.md` minimal fixture (`name`, `version`, `description`, `output-type: log`); `.claude/skills/admin-create-resume-state/SKILL.md` copied from source; `.claude/schemas/{resume-state,state-workspace,operator-invariant}.schema.yaml` copied; `.spec/config.md` (`mode: direct`); `.spec/orchestrator/state.md` (`workspace: website`, `last_updated: null`); `.spec/workspaces/website/orchestrator/state.md` (`workflow_state`, `resume_state_path: .spec/workspaces/website/orchestrator/resume-state.md`, `last_updated: 2026-05-24T10:00:00.000Z`); parked handoff `.spec/workspaces/website/orchestrator/handoffs/next-phase.json` (handoff-v1, `skill: test-resume-gate`, `mode: direct`, `outputs.log_path`, `user_confirmation.proceed: true`); `resume-state.md` with `_schema_version: "1.0.0"`, `prepared_at: 2026-05-24T10:01:00.000Z`, `last_green_verdicts: []`, `next_phase_handoff_path`, `next_phase_handoff_digest` = `sha256:` of the parked file bytes, `open_items_register: []`, `operator_authorizations_carried_forward: []`, `mini_blueprints_completed: []`.
- Spawn: `spawnSync('bun', [pretoolSkillPath], { cwd: tempRoot, input: JSON.stringify({tool_name:'Skill', tool_input:{skill, args: handoffPath}}), env: {...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_SPEC_ROOT: path.join(tempRoot,'.spec'), TAMDOMA_TEST_MODE:'true'}, timeout: 15000 })`.
- Criterion-3 handoff `admin-create-resume-state.json` must carry all required inputs (`workspace`, `next_phase_handoff_path`, `parked_handoff_role`) plus `verified_inputs`, or the handoff-schema rule blocks it downstream of the gate.
- `resetHookState()` + fixture reset per test; `afterAll` removes tempRoot.

**`.claude/hooks/checksums.json`** — regenerate with `bun .claude/hooks/scripts/generate-checksums.ts` after the edits.

## 5. Do-not, reasons and exceptions

- Do not edit `pretool-agent.ts` or `validate-orchestrator-work.ts` — criterion 5 requires zero diff; the agent-lane call site is deleted by a sibling leaf, not this one.
- Do not add exemption logic at the call site — `validateResumeDispatch` already exempts `admin-create-resume-state`; duplicating it forks the rule.
- Do not spawn any hook with `cwd` = the checkout — the 2026-09-12 lesson: a hook run against the live worktree mutates the tree mid-test.
- Do not touch schemas, predicates, the skill, or the runbook — this leaf adds only the call site.
- If any requirement here conflicts with the live code, return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1. Write `pretool-skill.test.ts` first (criteria 1–4, 6). Run it: criterion-1 test must fail red today (gate absent → exit 0, not 2).
2. Edit `pretool-skill.ts` per section 4. Rerun the test file: all four cases green.
3. Regenerate `checksums.json` (criterion 7).
4. Confirm criterion 5: `git diff -- .claude/hooks/pretool/pretool-agent.ts .claude/hooks/validation/validate-orchestrator-work.ts` empty.

Advisory size: 2 files plus regenerated checksums, under 20 turns.

## 7. Commands

```
: "${AKROGON_BASE:=247b6640fd6f451674a077d95c322cecfb74ac40}" && bun test --isolate .claude/hooks/tests/pretool-skill.test.ts && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All seven criteria verified with pasted command output; red-then-green evidence for criterion 1; `git diff` output for criterion 5.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
