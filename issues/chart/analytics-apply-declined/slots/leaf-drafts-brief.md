# Leaf draft review (slots B and C)

You are an implementer reading three draft task contracts before they are handed off. Find what would make you guess, contradict the code, or fail to pass. Read only. Do not edit the drafts or any repo file.

## Drafts
Folder: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/aad-leaves

- analytics-apply-run/ISSUE.md
- analytics-apply-run/preflight-inputs/{brief.md,design.md,readiness.yaml,state.yaml}
- analytics-apply-run/execute-entry/{brief.md,design.md,readiness.yaml,state.yaml}
- gate-path-binding/ISSUE.md
- gate-path-binding/declared-type-binding/{brief.md,design.md,readiness.yaml,state.yaml}

## Context
- Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined (CHART.md, INTAKE.md, forks/*.md Taken sections). The Taken text is the operator's decision. Do not reopen it.
- Standing design rules: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- Repo at d8815709c: /home/ivan/Work/infra/tamdoma/framework

## Check each leaf for
1. A done-criterion that cannot be proven as written, or that a correct implementation could fail.
2. A What line or criterion that contradicts the Taken text or the code (cite path:line).
3. A gap the implementer must guess at that is not listed under Open for the plan.
4. A live-run criterion that the existing machinery cannot run (`.claude/workflow/scripts/lib/session-trace.ts`, `.claude/workflow/scripts/lib/context-acceptance-consumer.ts`, precedent `run-apply-change-proof.ts`).
5. A conflict between leaves: two leaves changing the same behavior in different ways, or one leaf needing another's result while both are marked parallel.

## Return
Write to exactly this path, and do not overwrite any other file:
- Slot B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined/slots/leaf-drafts-B.md
- Slot C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined/slots/leaf-drafts-C.md

Format: one line per disagreement, coded F1, F2 and so on, each naming the draft file and line, what is wrong, the evidence (path:line), and the change you propose. If you find nothing, write "No disagreement." Keep it short.

## Limits
- Never open, print, grep or list `.env` or `.env.*` files. Use `--exclude='.env*'` on any grep.
- Do not read `.spec/orchestrator`.
- Make no outside calls, no Google calls and no commits.
