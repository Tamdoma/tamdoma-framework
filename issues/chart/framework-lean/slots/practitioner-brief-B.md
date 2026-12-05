# Practitioner research brief (slots B and C)

Do this after your map return. Keep your map file as it is.

## Operator words, verbatim (2026-12-03)

"Find the best human expert way to resolve this problem in agentic engineering. Only last 3-4 months of data. You can take it into account. Tell the consulants to also find this. WE need to spend time and consult with real human research on this to solve it in the most elegant way."

Later the same day, verbatim:

"Also, look at this discussion on X: [Image #2]. I'd rather have fewer key e2e headless tests that are fast and cheap to prove something, than thousands of pointless tests. Deterministic code and tests where it's actually needed, like we discussed. BUt kept to minimum and for important things like linting, etc."

Weigh this in item 4: practitioners who run a few fast, cheap headless end-to-end tests as the main proof, with deterministic tests kept to a minimum for things like lint and type checks.

The operator pointed at this X post (transcribed in INTAKE.md, eleventh message; image /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/sources/x-peter-albert-2026-12-01.png): headless end-to-end tests against stateful "digital twin" mock servers of every integrated service, seeded per test, with unit tests mostly dropped. Find practitioners who confirm, qualify or contradict this, and say where it fits this framework (Google, Cloudflare, Formspark, DataForSEO, portal integrations).

The thread replies (sources/x-peter-albert-replies-2026-12-01.png, transcribed in INTAKE.md twelfth message): UI end-to-end tests stay for client-side behavior; agents write a high-level end-to-end test per feature and bug fix into a growing library; agents fix or remove flaky tests. The operator added: "but only when needed so tokens aren't wasted for non-important things."

## The problem

An agent framework grew by patching each failure: walk control of about 10,500 lines with completion logic in two places, about 180 deterministic gate entries and check scripts some of which judge quality by proxy, a test estate that is 86% of all changed lines with 257 MB of recorded transcripts and 48% red verify runs, near-copy blueprints and batch skills, and long skill text. The operator wants it simpler and scalable, with the core shape kept (workspaces, blueprints, phases, skills, subroutines loaded by subcommand) and deterministic code only where it objectively recognizes something (classification, yes/no, exists or not).

## Task

Find how named human practitioners solved this kind of problem, from material published 2026-08-03 to 2026-12-03. Tier rules: a named person or team with a stated track record, in a case study, talk, long-form post, first-hand write-up or primary paper. Listicles, vendor marketing without numbers, and AI summaries do not count. Cover:

1. Removing or ablating harness parts as models improve (system prompt, tools, skills, subagents): who did it, how they proved nothing broke, numbers.
2. Deterministic guardrails versus model judgment: where practitioners put the line, and how they retire checks that block valid work.
3. Agent workflow state and completion (state machines, durable execution, event logs): the simplest shapes that hold up in production.
4. Test and eval estates for agent systems: golden traces, recorded replays versus live runs, how they keep the suite small and true.
5. Skill and instruction design at scale: progressive disclosure, one source per rule, how text is kept short.
6. Parallel fan-out over independent units (many articles or pages): how they keep it fast without per-batch overhead.

For each source: person or team, why they are worth hearing, title, URL, date (read from the page), the finding, the conditions that flip their advice, and which chart or fork it moves (walk control, tests and verify, checks by class, deterministic-code rule, duplicates, skill text, fan-out, deliverable record). Then one paragraph of synthesis: where they agree, where they disagree. List searches that found nothing. Only open sources you cite; mark any number taken from a summary rather than the page.

## Reading rule

Read process text by named section with bounded output, read held content at most once, name sections never line ranges.

## Report step

1. Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/slots/practitioners-<X>.md, where <X> is your slot letter (B or C).
2. Run: hc send t4vv "done <X>: <return path>"
