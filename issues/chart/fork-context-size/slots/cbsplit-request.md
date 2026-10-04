# Round request: component-build split (fork-context-size)

Independent view. Do not read slots/cbsplit-A.md or the other peer's answer. Write slots/cbsplit-<your slot letter>.md.

Fork file: forks/component-build-split.md (Q9, Q10, Q11 and carries). Taken: forks/routeless-phases.md (7a), forks/overflow.md, forks/delivery.md. Prior evidence: slots/routeless-merged.md, routeless-rebuttal-B.md, routeless-rebuttal-C.md.

Answer Q9-Q11 with evidence:
- Q9: a table of the 15 jobs (10 existing subroutines, 5 to extract: Setup, Tailwind setup, Content Collections, Layouts, Islands). For each: owning blueprint phase, position in that phase's route, inputs it needs, what later phases depend on it, and behaviour on fresh, resumed and offer-scoped runs. Use real run logs and handoffs for development-component-build in consumer repos under ~/Work (execution logs record the chosen plan and steps), and read finalize/page-assembly-finalize and finalize/content-extraction-finalize for jobs they already repeat. Say which jobs would be done twice or never under your table.
- Q10: does the component-build handoff carry `mockup_path`? Check the blueprint inputs and real handoffs.
- Q11: verification-gates: split, or route only the applicable part? Name the parts.
- Propose the resulting routes (ordered subroutines) per phase with measured sizes, and the extraction boundaries in whole-skill-default.md (line ranges) for the 5 new subroutines. Moving text only, no rewording (rewording belongs to skill-model-rewrite).
- Pitfalls, missing forks, locks.

Verbatim operator answers since the last request (2026-10-04): "12a | 13a | 14a | 15a |" (overflow fork). Earlier on this fork: "7a - make sure that all those are individual subroutines, too. That is too many steps for one thing."
