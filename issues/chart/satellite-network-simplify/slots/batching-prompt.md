Follow-up for the same chart pass (same rules: independent, research only, do not read batching-A.md / batching-B.md / batching-fable.md).

Operator, verbatim, 2026-09-25: "Also check the batching process and how it works. Consult with both."

Explain the framework's batching process end to end as it works at HEAD 58f525efb, then judge its fit for satellite writing (and any other satellite phase). Cover, with file:line:
1. Who decides to batch and how: parallelizable + unit_execution flags, unit-evidence mandate (skill-shape-contract.md:125-135), parallel.md, batching.md.
2. How work.items and batch handoffs are produced (make-batch-handoffs.sh and its callers, allowed_prep such as prep/extract-unit-specs, prep/init-manifest, unit specs, manifest.yaml), units_per_agent_per_round, parallel_max, batch-slot-pool.json and meta-batch-slot-1..5.
3. What a batch worker receives (inject-context.ts batch branch: parent kit, batch.libraries, only mapped unit and repair subroutines, batch.reads) and what it writes.
4. Rounds: create, review, repair (reads.create/review/repair), how repair items are formed, how many rounds.
5. Completion: parallel-worker-done, pending units, when the phase advances, log/checkpoint handling, halt and resume of one unit.
6. What is broken today: #55 (issues/seeds/55-*.md), #56 (56-*.md), #48, and anything else you find; is any blueprint running batching end to end successfully at HEAD (evidence)?
7. Fit for satellite: items per network, grouping pages per site, voice isolation, subscription usage per 10-site network, what must exist first (which #55/#56 fixes), and whether batching also fits deterministic phases or only model work.
Short, concrete. Write to the exact output path given. Reply only with that path.
