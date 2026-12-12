# Brief: systemic-problem-offer

## What

The framework's instructions tell the main agent to judge, when a run hits a framework problem, whether it is systemic, and if so to offer the operator a report while it is fresh. It files one with `/seed-issue` only on their yes. The agent is told to reread those instructions after its chat is compacted.

## Why

Framework bugs met in client runs go unreported unless someone remembers to ask (Tamdoma/tamdoma-framework#1051). The operator chose a few lines of instructions over #1051's end-of-run review, and only problems that will keep causing harm.

## Done-criteria

1. `.claude/workflow/orchestrator.md` has the `Framework Problems` section from the design, directly after `Core Responsibilities`. The reviewing seat reads it and confirms it holds the trigger, the three questions, the systemic verdict, the offer that does not stop the run, and the yes before `/seed-issue`.
2. `.claude/workflow/orchestrator/parallel.md`, paragraph `Exits by cause`, offers a proven checker mismatch to the operator and files it with `/seed-issue` only on their yes, keeping the framework fix, the rerun and the sanction rule.
3. `CLAUDE.md`, inside its framework markers, tells the agent to read the orchestrator file at session start and after the conversation is compacted.
4. The repo's `cheap` check, `bun run framework:verify:cheap`, passes.
