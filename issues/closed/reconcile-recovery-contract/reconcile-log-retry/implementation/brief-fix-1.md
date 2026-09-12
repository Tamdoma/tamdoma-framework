# Implementation brief: reconcile-log-retry — fix round 1

## 1. Goal

Repair review finding F1: `pending_log_reads` must key to the log path the skill actually wrote (the `Log:` line), not the declared `handoff.outputs.log_path`, because a no-mutation reconcile run now writes only the `-no-mutations` suffixed path while the handoff declares the mutation form.

## 2. Acceptance criteria

1. `resolveSkillLogPath` (posttool-skill.ts) and `agentLogPath` (posttool-agent.ts) prefer the `Log:`-line path from tool output when present, falling back to declared `log_path`.
2. A parity fixture proves the divergence: declared `log_path` in mutation form, tool output `Log:` in `-no-mutations` form → `pending_log_reads` is keyed to the suffixed path.
3. `bun run hooks:parity` passes with no regressions in existing log-path fixtures.

## 3. Read-first

- `.claude/hooks/posttool/posttool-skill.ts` — `resolveSkillLogPath` (:46-51), its call site (:454).
- `.claude/hooks/posttool/posttool-agent.ts` — `agentLogPath` (:225-228), `extractLogPath` (:97-107), `LOG_PATH_PATTERNS` (:37-43), pending-log write (:370-376).
- `.claude/hooks/tests/harness/fixtures/posttool-agent-contract-pending-log.json` — the fixture shape to extend (`repo_files` handoff setup, `state_contains` on `pending_log_reads`).
- `.claude/hooks/tests/enforcement-parity.test.ts` — how fixtures run.
- This skill folder's `ponytail.md` (at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

### `posttool-skill.ts`

`resolveSkillLogPath` becomes:

```ts
function resolveSkillLogPath(handoff: ParsedHandoff | null, toolOutput: string | undefined): string | null {
  return toolOutput?.match(/Log:\s*(\/?.spec\/[^\s]+\.md)/i)?.[1]
    || (typeof handoff?.outputs?.log_path === 'string' ? handoff.outputs.log_path : null);
}
```

### `posttool-agent.ts`

`agentLogPath` becomes:

```ts
function agentLogPath(handoff: ParsedHandoff | null, toolOutput: string): string | null {
  return extractLogPath(toolOutput)
    || (typeof handoff?.outputs?.log_path === 'string' ? handoff.outputs.log_path : null);
}
```

### `posttool-agent-contract-pending-log.json`

Add a case `task_completion_prefers_printed_log_path`: same shape as the existing case, but the handoff's `outputs.log_path` is `/.spec/testing/logs/posttool-pending-log.md` while `tool_output` is `DONE\nLog: /.spec/testing/logs/posttool-pending-log-no-mutations.md`; `state_contains.pending_log_reads` expects the `-no-mutations` key and path. Keep the existing equal-path case unchanged.

## 5. Do-not, reasons and exceptions

- Do not change `run-reconcile.ts`, the fixtures, or SKILL.md from the landed commit — F1 is a consumer-side contract gap; the design mandates the suffixed file and the producer cannot know the outcome when declaring.
- Do not touch `declared-output-window.ts` or the evidence-gate `log_path` fallback — the declared path still grants write authority and no gated skill diverges today; widening is scope creep.
- Do not weaken the `Log:` regexes or add new patterns — existing extractors already cover the printed form.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: exclusions exist because the defect is only the pending-log key; any conflict is a mismatch return, not a local fix.

## 6. Ordered steps

1. Add the new fixture case first; run `bun run hooks:parity` for red evidence (the new case fails before the flip). (criterion 2)
2. Flip both functions per section 4; rerun parity for green. (criteria 1, 3)
3. Run the commands in section 7; paste results.

Advisory size: 3 files, under ~12 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/reconcile-log-retry
bun run hooks:parity
bun run hooks:typecheck
bun run test:apply-framework-update-reconcile
```

## 8. Done-when, evidence and report

All three acceptance criteria hold with pasted command output; the new parity case is the defect evidence.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
