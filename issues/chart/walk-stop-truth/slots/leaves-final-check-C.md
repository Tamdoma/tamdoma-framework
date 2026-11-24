# Final correction check — Slot C

Two minor problems in the revised drafts; all other corrections (`close-commit/phase-close-commit`, `step-halts/halt-record`, `phase-admission/admission-reads-phase`, `path-check/path-segment-check`, `EPIC.md`, and both dated `## Taken` corrections except the two points below) hold at HEAD with no problem.

1. **`shell-stall/shell-stall-notice` (`brief.md` Criterion 1; `design.md` `Standing design` and `Open for the plan`) — no committed recorded fixture has a handed-back stop with a running shell.**
   - **Evidence:** `.claude/hooks/tests/fixtures/fork-terminal-stop/events-p10.jsonl` has shell `b8d6j46tp` running only on line 4 (`SubagentStop` before line 7 `SubagentHandback`); line 8's post-handback `SubagentStop` lists only the subagent in `background_tasks`. `events-p6.jsonl`, `events-p11.jsonl`, and `events-p12.jsonl` launch no background shell. Replaying unmodified `events-p10.jsonl` stays silent at stop 1 and completes directly at stop 2, never queuing a shell notice.
   - **Smallest fix:** State in Criterion 1 and `design.md` that the test derives its sequence from `events-p10.jsonl`'s recorded payloads (placing `SubagentHandback` before the `shell-running` stop, followed by the shell-gone stop for stale-notice clearing).

2. **`gate-approval/gate-approval-one-rule` (`brief.md` Criterion 5; `design.md` `Leaf architecture`) — type-check scope for `// @ts-expect-error` and `tsconfig.skills.json`.**
   - **Evidence:** `package.json:206-207` runs both `hooks:typecheck` (`tsconfig.hooks.json`, which includes `.claude/hooks/**/*.ts` including `.claude/hooks/tests/`) and `skills:typecheck` (`tsconfig.skills.json`, which type-checks `.claude/skills/**/*.ts` directly, not "through imports only", but excludes `.claude/**/*.test.ts` and `.claude/**/test/**`). Putting Criterion 5's `// @ts-expect-error` in a skill test would go unchecked.
   - **Smallest fix:** In Criterion 5 specify `in an existing hooks test` (`.claude/hooks/tests/`), and fix the `tsconfig.skills.json` note in `design.md`.
