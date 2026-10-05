# Probe 6a: repair the prototype and re-measure

Operator 2026-10-05 chose 1a, 2a, 3a, 4a, 6a (`../forks/conservation-proof.md`, Answer). Scratch only, nothing committed.

Worktree: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/8e8cf4d5-1e9b-4954-996d-c030958f1adc/scratchpad/proto-ia-repair` (framework HEAD debdc6494 with `proto-arch-create-ia/rewrite.patch` applied). Edit only `.claude/skills/arch-create-ia/` there.

1. Repair the rewrite to rule 1a: every proposition stays (rule, condition, number, example, reason). A reason may shrink to one clause. Force words keep their strength. Use `ledger-audit-B.md` F1-F24, F35-F40 (losses), F25 (the 14 checklists: keep a verify step on every subroutine, shortened is fine), F26-F30 (restore the original meaning). Also re-check the hunks the audit marked preserved. Keep source contradictions C1-C8 as they are in the source (side choice is a later fork). Keep every compression that loses nothing.
2. Measure per 3a in JavaScript string length: whole skill before (HEAD) and after, per file, and each route rendered by `inject-context.ts` before and after (default, ecommerce, national-brand, targeted). Moved text is not a saving.
3. Run the test set from `proto-arch-create-ia/report.md` (Tests) in the worktree and record pass/fail.
4. Write `slots/probe-repair.patch` (full diff of arch-create-ia vs HEAD, `git -C <worktree> diff -- .claude/skills/arch-create-ia`) and `slots/probe-repair-C.md`: numbers table, which audit findings you restored and where, any you could not restore and why, test results.

Then also do the final-shape check in `slots/run-shape-request.md`, output `slots/run-shape-C.md`.

Write only those three files and edit only the worktree.
