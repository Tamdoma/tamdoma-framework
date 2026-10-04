Territory map request (A to C), 2026-10-04. Independent: do not read any other file in issues/chart/fork-context-size/slots/ except this request.

Chart: issues/chart/fork-context-size/. Read INTAKE.md (#122 verbatim plus operator notes). The operator wants a detailed map: this issue is top priority and nothing may be missed.

Live surfaces to inspect (at least):
- .claude/skills/_shared/scripts/inject-context.ts (buildContext and every section it emits), its tests, and every caller.
- The `!` line in every `argument-kind: handoff` SKILL.md, the template that generates them, and the registry that parses argument-kind.
- The batch slot path (write-batch, dev-extract-batch, dev-assemble-batch slot skills) that injected 60-92KB inline: why it differs.
- Hooks that read or enforce injected context (PreToolUse/PostToolUse on Skill, SubagentStart/SubagentStop), and any size/budget checks.
- Claude Code behaviour: the persisted-output threshold for `!` command output in skills, fork (`context: fork`) semantics, and any documented size settings. Use primary docs, changelogs and the installed claude binary/version; record version and date. Run a real measurement if you can do so safely.
- Prior charts and their locks: issues/chart/skill-fork-lifecycle, skill-lane-argument-kind, design-homepage-variants (forks/context-trim.md), hooks-reports-import (forks/library-load-residual.md).
- Measure current sizes yourself (per skill route) and check the issue's numbers.

Deliver, with file:line evidence and research tier per claim:
1. Findings (F1..): how injection works today, where size comes from, which paths differ.
2. Forks: every material decision the operator must make, with options and your recommendation.
3. Practitioner questions and pitfalls over the work's lifetime (regressions, size growth, cache/latency/cost, worker behaviour, Codex/Pi harness parity).
4. Proposed split by destination and any dependency.
5. Locks from prior charts that bind or conflict.

Write to issues/chart/fork-context-size/slots/map-C.md.
