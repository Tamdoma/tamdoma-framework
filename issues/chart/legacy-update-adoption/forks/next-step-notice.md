# Next step notice

## Question
Q1: After the legacy merge, how does the operator learn to run `/admin-factory-update`?

### Carries
- Operator 2026-10-01: no per-consumer switching. Fixes live in the framework only.
- Lock Q6: current updater one last time, no bootstrap.

## Findings
slots/first-adoption-A.md P7: the old `admin-fetchmerge/SKILL.md` survives the legacy merge (ours-only file, no merge base) and rerunning it changes nothing. Plain-merge consumers (G1) never call any forward, so no script can print the next step for them.

## Taken
Operator 2026-10-01: "o1". Not fixed. Every failure is on the one-time legacy-to-snapshot crossover, and all known legacy consumers belong to the operator. #107 closes as not planned. Its manual workaround stays the documented crossover. The lasting test gap goes to learnings/LESSONS.md.
