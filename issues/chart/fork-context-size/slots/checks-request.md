# Request: checks and acceptance (last open fork)

2026-10-04, HEAD 89714d0ae. Independent view. Do not read slots/checks-A.md or the other peer's file. Write your answer to the exact path given in your prompt.

## Question
Which checks prove this chart's fix works and keeps working, where does each run, and what live acceptance runs must pass before the leaves are called done?

## Intake
issue #122: forked skills lose injected context over ~30K. Destination in CHART.md.

## Carries (already decided, do not reopen)
- delivery 3a/4a (forks/delivery.md): 10 page lines x 28,000, 280K max, loud failure. Commit test: every route and batch case under the limit (and near-limit warning), pages 1..10 joined equal one full build. Each page rebuilds from live files, no snapshot. "The live check compares the delivered prompt to one fresh build."
- overflow 12a-15a (forks/overflow.md): reason words, handoff-validation check plus every page, slot release via PostToolUseFailure proven by hook test plus one live run, batch prep regroups by size, commit test that no injected source line exceeds a page.
- routeless 5a (forks/routeless-phases.md): contracts-verify commit check that every blueprint phase names a route, inside hooks:verify. Handoff validation refusal.
- scope 18a/19a (forks/scope.md): Claude Code only, floor 2.1.280 refused pre-launch. "The live delivered-prompt check stays, and names `disableSkillShellExecution` and a `bashOutputMaxChars` below 28,000 when they cause a failure."
- component-build split 9a-16a, Direct 20a/21a, extension 22a/23a, leftover owners 24a 25a 27a 29c 30a: each needs its own tests, and the changed data-extraction-prep route needs a fresh-project run.
- Map K4 (static plus live regression check), K7 (installed-host acceptance: heavy ordinary route, heavy slot, both sides of the limit, oversize handoff, late-section-dependent behaviour, not only a marker). slots/map-merged.md.
- Lock L3: one completion path on SubagentStop (`.claude/hooks/posttool/subagentstop-skill.ts`).

## Proofs owed (CHART.md), may fold into acceptance
- Slot occupancy back to zero after a page failure through PostToolUseFailure.
- Permission behaviour of the 10 page commands inside the framework's permission mode and hooks.
- One fork prompt near 280,000 arrives whole (largest proven 232,440).

## What I need
1. The live first-prompt check: where it runs, how it reads the child's first prompt, what it compares (full text vs hash vs markers), what happens on mismatch, and how it avoids false failures if an injected file changes during the run (4a: no snapshot).
2. Static gate: what is already covered by carries, and what is missing.
3. Acceptance runs: which project(s), which routes and slots, how many runs, who runs them, what counts as pass. Include cost.
4. Which proofs owed fold into acceptance vs stay separate before handoff.
5. Options per material question, simplest first, one recommendation each, with file:line evidence. Pitfalls. Missing forks.
