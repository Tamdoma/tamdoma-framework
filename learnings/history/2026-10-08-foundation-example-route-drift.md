# Prose examples can retain invalid dispatch routes

Date: 2026-10-08
Case: foundation-check-split, review A N1 retained by B during check.repair.

Evidence: `.claude/workflow/orchestrator/parallel.md:386-389` illustrates `development-foundation-verify` with `route: foundation-verify`. The live test-verify route map declares `foundation`, `foundation-data` and `foundation-component`, not `foundation-verify`. This example was already wrong at the leaf base. No runtime reader consumes it, so it remains a Nit. A reader using it to build a handoff, or a functional scan showing it breaks dispatch, would promote it to a Fix.

Mechanism: frontmatter route checks validate declared executable configuration, while prose examples can teach a different route without participating in those checks.

Learning: when reviewing a route change, follow its authoring examples and compare command/route references with the actual resolver contract. Judge stale prose by a concrete reader consequence instead of adding wording assertions.
