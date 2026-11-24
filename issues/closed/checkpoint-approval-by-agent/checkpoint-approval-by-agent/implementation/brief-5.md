# Brief 5 — U4b: prompt-hook test updates (plan D10/D11, criteria 3–5)

## 1. Goal

Update the tests that exercised the removed word match, deleted states or the old `resolveCheckpointGate` call contract.

## 2. Numbered acceptance criteria

1. `checkpoint-approval-skill.test.ts`: the generic-approve prompts (`Approve`, `A`, `approved.`) no longer refuse — they now only stamp the gate and print nothing checkpoint-related; rewrite the cases to assert: gate stays `awaiting_user`, phase unchanged, `prompt_stamp` holds the prompt text, and NO refusal line about the owning skill. Add the script-level refusal: `bun .claude/workflow/scripts/approve-checkpoint.ts --phase network-human-gate` on an `approval_skill` gate exits non-zero naming `admin-satellite-approve` (assert stderr/stdout contains the owner). The SKIP cases (~225, ~246) keep meaning: SKIP on the `approval_skill` gate is still refused naming the owning skill (the resolver now produces that refusal — same assertion).
2. `checkpoint-skip.test.ts`: every `runPrompt('APPROVE')` approval becomes prompt-to-stamp + script run (pattern from `checkpoint-approval-by-agent.test.ts` `runApproveScript`); `APPROVE with no live gate` stays a no-op prompt (no gate, nothing written). Assertions otherwise identical — `origin: 'user-command'` on skipped outcomes must be asserted where outcomes are checked.
3. `userprompt-deliverable-gate.test.ts`: each `runPrompt('A')`/`runPrompt('APPROVE')` approval becomes stamp+script; the deliverable-failure refusal now comes from the SCRIPT (exit non-zero, line names phase + failing path, state.md unchanged) — update those cases accordingly; the notice-drain case keeps its prompt-only drain assertions.
4. `userprompt-controls.test.ts`, `pretool-bash-lease.test.ts`: update for the stamp behavior and the new lease refusal (add/adjust a case: forked `approve-checkpoint.ts` command refused — check what exists first).
5. All files pass once U1's code exists.

## 3. Read-first list

The five owned test files, `.claude/hooks/tests/checkpoint-approval-by-agent.test.ts` (patterns for `runApproveScript`, gate seeding, deliverable-failure seeding), `.claude/hooks/tests/checkpoint-skip.test.ts` harness, `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

New behaviors to test against (lands with U1): `gate.prompt_stamp` `{key, at, text}` on `CheckpointGateState`; script `.claude/workflow/scripts/approve-checkpoint.ts --phase <phase>` (spawn `bun` with `cwd: TEMP_ROOT`, `env: childEnv()`); `resolveCheckpointGate` approve takes `phase`/`owner`; `review`/`changes` actions and `reviewing`/`changes_requested` statuses are gone; pretool-bash-lease refuses `agent_id` + `approve-checkpoint.ts` commands; deliverable failure now refuses inside the resolver (SKIP keeps its own refusals for stopped/approval_required).

Owned paths: `checkpoint-approval-skill.test.ts`, `checkpoint-skip.test.ts`, `userprompt-deliverable-gate.test.ts`, `userprompt-controls.test.ts`, `pretool-bash-lease.test.ts`.

Prerequisite: U1 (code must exist — write now, green after U1 lands). Shared resource: temp project roots only.

## 5. Do-not, reasons and exceptions

- Do NOT change assertions' meaning except where the deleted states/word match made them impossible; a deleted-status seed swaps to `awaiting_user` and keeps the rest.
- Do NOT edit product files.
- Do NOT `git stash` — commit WIP and `git reset --soft <creation commit>` before returning, then commit once.
- Red that remains only because U1's code is absent is expected: report as blocked-on-U1 with output.
- Restated: mismatch → return it with evidence; only a revised brief authorizes scope change; never stash; edits confined to the five owned files.

## 6. Ordered steps

1. `checkpoint-approval-skill.test.ts` rewrite (stamp assertions + script refusal). 2. `checkpoint-skip.test.ts` approve-call sites. 3. `userprompt-deliverable-gate.test.ts` refusal cases → script. 4. `userprompt-controls.test.ts`, `pretool-bash-lease.test.ts`. 5. Run the five files; expect failures only where U1 is absent.
Size: 5 files, ~30 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/checkpoint-approval-skill.test.ts ./.claude/hooks/tests/checkpoint-skip.test.ts ./.claude/hooks/tests/userprompt-deliverable-gate.test.ts ./.claude/hooks/tests/userprompt-controls.test.ts ./.claude/hooks/tests/pretool-bash-lease.test.ts`

Keep output via `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

AC1–5; blocked-on-U1 failures reported verbatim. Commits end with `Test-Change:` trailers per file, e.g. `Test-Change: .claude/hooks/tests/checkpoint-skip.test.ts approve prompts now stamp then approve-checkpoint.ts runs under checkpoint-approval-by-agent`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
