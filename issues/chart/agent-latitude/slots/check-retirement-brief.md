# Fork notes brief: check retirement, 2026-10-16

Task: write blind fork notes for the fork "Check retirement", following "Blind peer exchange" in /home/ivan/.claude/skills/chart-issues/assets/questions.md (five parts per question). Research on your own, practitioners first, then primary docs or code. Give the tier, source and date for each piece of evidence.

Permitted context:
- Intake, operator principles and earlier operator corrections, all verbatim: /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/map-brief.md
- Current fork, Question and Carries sections only (not Findings): /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/forks/check-retirement.md
- Chart destination, forks taken and open, fog: /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/CHART.md
- Taken sections of the settled forks: /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/forks/pilot.md, file-shapes.md and admission.md in the same folder
- The shared opening map: /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/map-merged.md
- The lesson rule (akrogon-owned, installed copy): /home/ivan/.akrogon/current/skills/lesson-rule.md, and the Checkable definition it cites in /home/ivan/.akrogon/current/skills/learn-issues/SKILL.md
- Repository code and records: /home/ivan/Work/infra/tamdoma/framework/.claude/ (hooks, skills, workflow), learnings/ (LESSONS.md and history/), issues/log.jsonl, issues/merge-attempts.jsonl, issues/open, issues/closed

Answer each of the fork's three questions, plus the carried proposals.
- Q1: how a blocking check records the defect it prevents and when it last caught a real one. Name where blocks are recorded today (hook refusals, contracts-verify findings, run logs, `issues/log.jsonl`, triage and residue acceptances), with file:line, and the smallest record that lets someone tell a real catch from a block on valid work. Say who writes it and when. The pilot already labels each repair round with a cause word through a separate reviewer (pilot Taken 1a, 4a).
- Q2: who reviews a check that has caught nothing for a while, on what evidence, and what the outcomes are (keep, turn into a note for the reviewing agent, retire). Say what a "while" is, and how a rare but dangerous protection (approval, identity, target) is kept from being retired for being quiet. Changing what blocks stays an operator decision unless you argue otherwise with evidence.
- Q3: the lesson rule's Retire clause removes a lesson line only when a leaf lands a running mechanical guard on every reachable path. Say whether that should change to "the cheapest thing that stops the mechanism" (for example a reader that fails loudly, or a review note), and how. Any change to the lesson rule is seeded in akrogon, not edited in this repository.
- Carried from admission: (a) the `pending-log-read` call-count block (`.claude/hooks/infrastructure/enforcement/rules/pending-log-read.ts`, warns at 3 tool calls and blocks at 5 without a log read); (b) output directories created before admission passes (`.claude/hooks/infrastructure/enforcement/pretool-skill.ts:315`). Say keep, change or remove for each, with the defect it prevents.
- For each mechanism you propose, say which defect it prevents, one valid variation it must accept, and how it is removed if it stops earning its place (operator principles "Elegance first" and "Function over form").

Read-only: change no code and no chart file. Never open, print or grep `.env` or `.env.*` files. Use `--include` filters or `--exclude='.env*'` on every grep. Do not read `.spec/orchestrator`.

Return path: /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/check-retirement-<your slot letter>.md (B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/check-retirement-B.md, C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/agent-latitude/slots/check-retirement-C.md). Edit no other file.
