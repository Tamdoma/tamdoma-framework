# Final-shape check: seed drafts (slots B and C)

You are a consultant seat for the chart-issues door (A). Slot letter is in your prompt. Work alone: do not read the other slot's return file until you have written yours.

Read: `forks/regrowth.md` (`## Taken`, all three entries, and `## Seed shape`), then `slots/seeds-draft.md` (SD1, SD2, SD3), and akrogon's `/home/ivan/Work/infra/akrogon/skills/seed-issue/SKILL.md` from `## Report` on. Paths are under /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/.

Check only:
1. Each `## Operator decision` section holds only what the operator's words decided (seed-issue: "never the agent's own advice"). Name any line that is A's advice, and any operator decision missing.
2. A's reading of the operator's 2b words ("we need to make sure this is tested e2e small scale, so we stop the agents from creating tests uncontrollably"): proven by a small end-to-end test in akrogon, deterministic for the gate, recorded run for the planner's choice. Is the reading fair, and is the Done when line within the operator's words?
3. Facts: every number, quote and path in the drafts against its source (framework git, akrogon files, slots/research-regrowth.md, your seed file). Name wrong ones.
4. What any seed could break or invite that the drafts leave out.
Do not reopen taken decisions. Under 800 words.

Limits: read-only, change no file except your return file. File no seed. No paid model calls.

Return: `slots/seeds-check-<your slot letter>.md`, then run `hc send t4vv "done <your slot letter>: <return path>"`.
