# Fork notes brief: admission, 2026-10-16

Task: write blind fork notes for the fork "Admission", following "Blind peer exchange" in /home/ivan/.claude/skills/chart-issues/assets/questions.md (five parts per question). Research on your own, practitioners first, then primary docs or code. Give the tier, source and date for each piece of evidence.

Permitted context:
- Intake, operator principles and earlier operator corrections, all verbatim: /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/map-brief.md
- Current fork, Question and Carries sections only (not Findings): /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/forks/admission.md
- Chart destination, forks taken and open, fog: /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/CHART.md
- Taken sections of the settled forks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/forks/pilot.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/forks/file-shapes.md
- The shared opening map: /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/map-merged.md, and the related fork /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/forks/check-retirement.md (Question and Carries only)
- Carried locks, their Taken sections: /home/ivan/Work/infra/tamdoma/framework/issues/chart/shared-contracts/forks/systemic-structure.md and step-checks.md in the same folder, and /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run/forks/review-deploy-route.md
- Repository code: /home/ivan/Work/infra/tamdoma/framework/.claude/ (skills, hooks, workflow), issues/open, issues/closed, learnings/

Answer each of the fork's three questions.
- Q1: walk one real handoff from the orchestrator into a pilot skill (network-plan or a content step of `.claude/workspaces/seo/blueprints/satellite-network-v2.md`). Name every check that runs before the skill does work today (hook, validator, schema, manifest rule), with file:line. For each check, say whether it keeps, moves to its point of use, or goes, and which defect it prevents. Identity, target, approval and state checks before a protected action stay on in both pilot rule sets (pilot Taken 3a). Say how the pilot switches the new rules on.
- Q2: name what a skill reports at the end today and what the completion hook does with it (`posttool/skill-completion.ts` and its callers). Say what the end report must hold, how results are accepted, and how completion runs an agent writer's check that uses the reader's parser (file-shapes 1.4, `chrome.json` as the example).
- Q3: a loader stop is an ordinary step failure, never `HALT: MISSING_INPUT`, with no automatic recovery (file-shapes 1.7). Say what the orchestrator does on a failed step today and what it should do. Say how the `pending-halt` gate is set (skill output text) and how it should clear, given that `clearPendingHalt` has no production caller (`.claude/hooks/infrastructure/hook-state-gates.ts:75`). Say how an existing repair owner (content-verify `repairs_with`) keeps its repair and budget.
- For each mechanism, say which defect it prevents, one valid variation it must accept, and how it is removed if it stops earning its place (operator principles "Elegance first" and "Function over form").

Read-only: change no code and no chart file. Never open, print or grep `.env` or `.env.*` files. Use `--include` filters or `--exclude='.env*'` on every grep. Do not read `.spec/orchestrator`.

Return path: /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/admission-<your slot letter>.md (B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/admission-B.md, C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/admission-C.md). Edit no other file.
