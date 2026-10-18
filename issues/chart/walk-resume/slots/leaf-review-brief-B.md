# Slot B: leaf review

Review each leaf draft below as the implementer who will receive it. Drafts: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/wr/<leaf>/{brief.md,design.md,readiness.yaml}` and `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/wr/ISSUE.md`. Leaves: residue-verdicts, phase-reconcile, manual-phase-close, gate-input-sources, forked-decisions. Binding decisions are the Taken sections in `issues/chart/walk-resume/forks/*.md` and the chart is `issues/chart/walk-resume/CHART.md`. Main is `e5c0d452d`.

Check for each leaf:
1. Each done-criterion is an observable outcome a test or check can prove, with no test file, assertion or command named in it.
2. The brief and design match the binding Taken. Flag anything that narrows, widens or contradicts it.
3. Owned surfaces cover what the criteria need, including own-test files, and the proof route uses existing machinery on main.
4. Cited file:line evidence is correct at main.
5. No hidden dependency between leaves, and no criterion an implementer would have to guess at.

Return disagreements only, each with file:line evidence and the fix you want. Say "no disagreement" for a leaf with none. Do not edit drafts or code, run tests, or make outside calls. Do not read `.env*` files or `.spec/orchestrator`, and pass `--exclude='.env*'` to grep.

Write your answer to `issues/chart/walk-resume/slots/leaf-review-B.md`.
