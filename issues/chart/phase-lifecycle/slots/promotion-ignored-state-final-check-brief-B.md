# Focused check brief, slot B: promotion-ignored-state, operator alternative

You are slot B. Read-only: no repo edits, no writing akrogon commands, no GitHub mutations.

Context: /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/slots/promotion-ignored-state-merged.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/slots/promotion-ignored-state-rebuttal-B.md.

## Operator reply, verbatim (2026-10-12)
"1 - it's fine to remove that folder from .gitignore if it poses a problem, the only reason why I had it was because sometimes big videos and images are in there, and I don't know if Github will accept them. Consult with slot B"

## Task
Assess the alternative: stop ignoring `.spec/` (whole folder or the shared deliverables part only, e.g. `.spec/shared/`), so promotion's `git add` succeeds and promoted results can be versioned. Investigate:
1. What lives under `.spec/` in the framework and in consumers (runtime hook state, orchestrator state, tokens or secrets, workspaces, deliverables, large media). Check this repo's `.spec/` contents and sizes (`du`, file types), and any consumer checkout you can find under /home/ivan/Work read-only, reporting largest files.
2. Who ships the ignore rule (framework `.gitignore`, consumer marker block `.claude/skills/admin-factory-update/scripts/root-files.ts`), and what changing it does to every consumer on update.
3. Whether step commits (`step-commit.ts:31` blocklist) or any other writer would then commit `.spec` content, and whether promotion staging without a commit means anything.
4. A narrower variant: un-ignore only promoted shared deliverables, keep runtime state ignored, with media handled by size or type rules.
5. Your pick between: filesystem-only promotion (current recommendation 1a), un-ignore `.spec/shared/` only, or un-ignore all of `.spec/`, with reason and cost.

Return in the five-part blind-note shape from /home/ivan/.claude/skills/chart-issues/assets/questions.md, kept short.

Write once, when finished, to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/slots/promotion-ignored-state-final-check-B.md
