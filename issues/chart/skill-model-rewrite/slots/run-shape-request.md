# Final-shape check: model runs (answer 5a)

Read `../forks/conservation-proof.md` (Answer section). Operator 2026-10-05, verbatim: "5a - but make sure the tests are small cheap and effective".

Proposed final shape. Return disagreements only, with file:line evidence, to the exact path in your prompt. Keep it short.

1. Set: arch-create-ia, the 14 Sonnet-pinned skills, dev-build-astro, one Opus batch parent with its Sonnet worker. A member is run only when its own rewrite lands.
2. Small: one fixed input per member. It is the smallest real input that reaches the routes and facts the 4a diff audit marked changed or moved. Reuse existing fixtures first. Prefer a direct route or targeted subroutine run over a blueprint phase. dev-build-astro runs one narrow route on a tiny fixture site, never a full build.
3. Cheap: the 3 before-runs happen once per member and are reused while its source blobs are unchanged. Pinned model and effort from frontmatter. Print mode. No `--dangerously-skip-permissions`. Tokens, cost and minutes recorded per run. A run over its recorded cap stops and is reported, not retried.
4. Effective: the judge is an existing deterministic gate run on the output (test:content-quality, test-verify gates, verify-* scripts, the render-ready-core slug set). Pass: after-runs pass the gate at least as often as before-runs, and no new failure type appears. The input is chosen so it touches at least one fact per changed-hunk group from the 4a audit. A member with no existing gate is dropped from the set and named.
5. One runner script, built once in the first leaf, reused by all leaves, following the existing run-/check- trace pattern (`run-satellite-live-replay.ts`, `run-batch-lane-trace`).

Answer also, with evidence: which existing gate judges each of the 14 Sonnet skills (name any with none), the cheapest valid input for each member, and whether 3+3 is enough or too many.

Write only your output file.
