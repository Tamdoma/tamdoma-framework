# Brief: opening map, verify-red-tests, slot B

You are slot B, consultant to the chart-issues door (slot A, hc terminal t1xr). Repo: /home/ivan/Work/infra/tamdoma/framework (main). Work alone; do not read map-A.md or other slots' map files. Edit no file except your return file. Do not start agents. You may run single test files read-only (for example `bun test ./.claude/hooks/tests/<file>`), never the full suite and never a paid or live model run.

Reading rule: read process text by named section for the step you answer. Locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges.

## Intake and locks

- Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-red-tests/INTAKE.md (seeds #747 and #751, verbatim). #751's "Decisions (lead agent, delegated ...)" heading is not a lock: it is the starting recommendation (signposts 3a).
- Locks: none in this chart.
- Session signposts (A's picks): /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-red-tests/forks/signposts.md section Taken. Signposts 5a: recorded evidence stays tied to its captured inputs; changed behavior is proven separately; no paid run at charting.
- Live surfaces on main: .claude/hooks/tests/driver-failure-mode.test.ts (expectNoNewEntries), .claude/hooks/tests/internal-gate-function.test.ts (gate-text drift lane) and its fixtures/recordings, .claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md and pre-page-gate.md, the #734 rule (search issues/closed for leaves sourcing Tamdoma/tamdoma-framework#734, and .claude/workflow/scripts/contracts-verify.ts), learnings/LESSONS.md lines naming recordings, drift or pin-equality, issues/verify-runs.jsonl for how often each test fails.
- Consumer evidence (read only): Buffalo Exterminators at "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators"; `git -C "<that path>" diff 23134dc50 HEAD -- .claude/hooks/tests/internal-gate-function.test.ts` shows the local #751 patch.

## Task

Map this chart independently: for each seed, the current state on main (does it reproduce; cite file and function), the stocks, flows and loops it sits in (what it blocks, what feeds it), the material forks whose answer changes the outcome (options, what each could break or invite later), pitfalls over the work's lifetime and what removes each, the proposed leaf split with real dependencies only, other charts of this session whose leaves would trip these tests (see the signposts list), and every external operation or pre-existing key part a done-criterion would rest on (what must be observed before handoff, and whether it costs a paid model launch).

## Return

Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-red-tests/slots/map-B.md, under 1200 words, cite paths. Then run: hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-red-tests/slots/map-B.md"
